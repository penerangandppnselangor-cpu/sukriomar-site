import sanitizeHtml from 'sanitize-html';
import { purgeCache } from '@netlify/cache';
import {
  readIndex, getArticle, saveArticle, deleteArticle, markFbSeen, media, newId, slugify, CATEGORIES,
} from '../lib/store.mjs';
import { env, adminUsers, safeEqual, createSession, sessionCookie, requireAdmin, readSession, json, signToken, verifyToken } from '../lib/auth.mjs';
import * as fb from '../lib/facebook.mjs';

const STATUSES = ['draft', 'pending', 'published', 'rejected'];

const clean = (htmlIn) =>
  sanitizeHtml(String(htmlIn || ''), {
    allowedTags: ['p', 'h2', 'h3', 'h4', 'strong', 'b', 'em', 'i', 'u', 's', 'a', 'ul', 'ol', 'li', 'blockquote', 'figure', 'figcaption', 'img', 'br', 'hr', 'iframe'],
    allowedAttributes: {
      a: ['href', 'target', 'rel'],
      img: ['src', 'alt', 'width', 'height', 'loading'],
      iframe: ['src', 'width', 'height', 'allow', 'allowfullscreen', 'frameborder', 'title'],
    },
    allowedIframeHostnames: ['www.youtube.com', 'www.youtube-nocookie.com', 'www.facebook.com'],
    allowedSchemes: ['https', 'http', 'mailto'],
    transformTags: {
      a: (tag, attribs) => {
        const ext = /^https?:\/\//.test(attribs.href || '') && !attribs.href.includes('sukriomar.pemudapasselangor.com');
        return { tagName: 'a', attribs: ext ? { ...attribs, target: '_blank', rel: 'noopener' } : attribs };
      },
      img: (tag, attribs) => ({ tagName: 'img', attribs: { ...attribs, loading: 'lazy' } }),
      b: 'strong',
      i: 'em',
    },
  });

const text = (h) => sanitizeHtml(h || '', { allowedTags: [], allowedAttributes: {} }).replace(/\s+/g, ' ').trim();
const wordCount = (h) => (text(h).match(/\S+/g) || []).length;
const str = (v, max = 500) => String(v ?? '').trim().slice(0, max);

async function purge() {
  try {
    await purgeCache({ tags: ['berita'] });
  } catch (e) {
    console.warn('purgeCache failed', e?.message);
  }
}

/** Build a stored article from editor input, keeping server-owned fields from `prev`. */
function normalise(input, prev, user) {
  const now = new Date().toISOString();
  const status = STATUSES.includes(input.status) ? input.status : prev?.status || 'draft';
  const body = clean(input.body);
  const tags = [...new Set((Array.isArray(input.tags) ? input.tags : []).map((t) => str(t, 40).replace(/^#/, '')).filter(Boolean))].slice(0, 12);
  let publishedAt = input.publishedAt ? new Date(input.publishedAt).toISOString() : prev?.publishedAt || null;
  if (status === 'published' && !publishedAt) publishedAt = now;
  return {
    ...(prev || {}),
    id: prev?.id || newId(),
    title: str(input.title, 200) || 'Tanpa tajuk',
    slug: slugify(input.slug || input.title),
    excerpt: str(input.excerpt, 400),
    body,
    words: wordCount(body),
    cover: input.cover?.url
      ? { url: str(input.cover.url, 500), alt: str(input.cover.alt, 200), caption: str(input.cover.caption, 300) }
      : null,
    category: CATEGORIES.includes(input.category) ? input.category : 'Berita',
    tags,
    author: str(input.author, 100) || 'Pasukan Media Ustaz Sukri Omar',
    lang: input.lang === 'en' ? 'en' : 'ms',
    status,
    publishedAt,
    seo: {
      title: str(input.seo?.title, 120),
      description: str(input.seo?.description, 320),
      focusKeyword: str(input.seo?.focusKeyword, 80),
      canonical: /^https:\/\//.test(input.seo?.canonical || '') ? str(input.seo.canonical, 300) : '',
      noindex: !!input.seo?.noindex,
    },
    source: prev?.source || { type: 'manual' },
    createdAt: prev?.createdAt || now,
    createdBy: prev?.createdBy || user,
    updatedBy: user,
    history: [...(prev?.history || []), { at: now, by: user, status }].slice(-30),
  };
}

// ---------------- Facebook (Graph API) ------------------------------------
async function fetchFacebook() {
  const creds = await fb.pageCredentials();
  if (!creds) return { error: 'Facebook belum disambungkan. Pergi ke Tetapan → Sambung dengan Facebook.' };
  const { token, pageId } = creds;
  const ver = fb.graphVersion();
  const keywords = env('FB_KEYWORDS', 'Sukri Omar,Ustaz Sukri,Mohamed Sukri,USO,Ketua Pemuda PAS Selangor,Ketua Dewan Pemuda PAS Negeri Selangor')
    .split(',').map((k) => k.trim().toLowerCase()).filter(Boolean);
  const fields = 'id,message,created_time,permalink_url,full_picture';
  let next = `https://graph.facebook.com/${ver}/${encodeURIComponent(pageId)}/posts?fields=${fields}&limit=50&access_token=${encodeURIComponent(token)}`;
  const idx = await readIndex();
  const seen = new Set(idx.fbSeen);
  const found = [];
  let scanned = 0;
  for (let pageNo = 0; pageNo < 4 && next && found.length < 5; pageNo++) {
    const r = await fetch(next);
    const data = await r.json();
    if (!r.ok) {
      const expired = data?.error?.code === 190;
      return { error: expired ? 'Token Facebook telah tamat atau dibatalkan. Sila sambung semula di Tetapan.' : 'Ralat Facebook: ' + (data?.error?.message || r.status) };
    }
    for (const p of data.data || []) {
      scanned++;
      const msg = (p.message || '').trim();
      if (!msg || msg.length < 80 || seen.has(p.id)) continue;
      const low = msg.toLowerCase();
      if (keywords.length && !keywords.some((k) => low.includes(k))) continue;
      found.push({ fbId: p.id, message: msg, createdTime: p.created_time, url: p.permalink_url, image: p.full_picture || '' });
      if (found.length >= 5) break;
    }
    next = data.paging?.next;
  }
  return { posts: found, scanned };
}

async function storeRemoteImage(src, key) {
  try {
    const r = await fetch(src);
    if (!r.ok) return '';
    const type = r.headers.get('content-type') || 'image/jpeg';
    if (!type.startsWith('image/')) return '';
    await media().set(key, await r.arrayBuffer(), { metadata: { contentType: type } });
    return '/media/' + key;
  } catch {
    return '';
  }
}

// ---------------- Router ----------------------------------------------------
export default async (req) => {
  const url = new URL(req.url);
  const route = url.pathname.replace(/^\/api\/admin\/?/, '').replace(/\/+$/, '');
  const method = req.method;

  if (route === 'login' && method === 'POST') {
    const users = adminUsers();
    if (!Object.keys(users).length) return json({ error: 'ADMIN_PASSWORD belum ditetapkan dalam Netlify.' }, 500);
    const { user = 'admin', password = '' } = await req.json().catch(() => ({}));
    const u = String(user).trim().toLowerCase() || 'admin';
    const ok = users[u] !== undefined && (await safeEqual(password, users[u]));
    if (!ok) {
      await new Promise((r) => setTimeout(r, 1200)); // slow down guessing
      return json({ error: 'Nama pengguna atau kata laluan salah.' }, 401);
    }
    return json({ ok: true, user: u }, 200, { 'set-cookie': sessionCookie(await createSession(u)) });
  }
  if (route === 'logout') return json({ ok: true }, 200, { 'set-cookie': sessionCookie('', 0) });

  if (route === 'me') {
    const s = await readSession(req);
    if (!s) return json({ user: null }, 401);
    return json({
      user: s.u,
      categories: CATEGORIES,
      config: { ai: !!env('ANTHROPIC_API_KEY'), facebook: (await fb.connectionStatus()).connected, fbApp: fb.appConfigured() },
    });
  }

  if (route === 'fb/callback' && method === 'GET') {
    const back = (q) => Response.redirect(url.origin + '/admin/#/tetapan?fb=' + q, 302);
    const st = await verifyToken(url.searchParams.get('state'));
    if (!st || st.purpose !== 'fb-oauth') return back('ralat-state');
    if (url.searchParams.get('error')) return back('dibatalkan');
    try {
      const userToken = await fb.exchangeCode(url.origin, url.searchParams.get('code') || '');
      const r = await fb.ingestToken(userToken, st.by);
      return back(r.connected ? 'ok' : 'pilih');
    } catch (e) {
      console.error('fb callback', e.message);
      return back('ralat-' + encodeURIComponent(e.message.slice(0, 120)));
    }
  }

  const s = await requireAdmin(req);
  if (s instanceof Response) return s;
  const user = s.u;

  // ---- Facebook connection ----
  if (route === 'fb/status' && method === 'GET') {
    return json({ ...(await fb.connectionStatus()), appConfigured: fb.appConfigured(), pending: await fb.pendingPages(), redirectUri: url.origin + '/api/admin/fb/callback', scopes: fb.SCOPES });
  }
  if (route === 'fb/connect' && method === 'GET') {
    if (!fb.appConfigured()) return json({ error: 'FB_APP_ID dan FB_APP_SECRET belum ditetapkan.' }, 400);
    const state = await signToken({ purpose: 'fb-oauth', by: user }, 0.25);
    return Response.redirect(fb.loginUrl(url.origin, state), 302);
  }
  if (route === 'fb/token' && method === 'POST') {
    const { token = '' } = await req.json().catch(() => ({}));
    if (String(token).trim().length < 20) return json({ error: 'Token tidak sah.' }, 400);
    try { return json(await fb.ingestToken(String(token).trim(), user)); }
    catch (e) { return json({ error: 'Facebook menolak token: ' + e.message }, 400); }
  }
  if (route === 'fb/select' && method === 'POST') {
    const { pageId } = await req.json().catch(() => ({}));
    try { return json(await fb.selectPage(pageId, user)); }
    catch (e) { return json({ error: e.message }, 400); }
  }
  if (route === 'fb/disconnect' && method === 'POST') {
    await fb.disconnect();
    return json({ ok: true });
  }
  if (route === 'fb/test' && method === 'POST') {
    const c = await fb.pageCredentials();
    if (!c) return json({ error: 'Belum disambungkan.' }, 400);
    const r = await fetch(`https://graph.facebook.com/${fb.graphVersion()}/${encodeURIComponent(c.pageId)}/posts?fields=id,message,created_time&limit=3&access_token=${encodeURIComponent(c.token)}`);
    const d = await r.json().catch(() => ({}));
    if (!r.ok) return json({ error: 'Ralat Facebook: ' + (d?.error?.message || r.status) }, 400);
    return json({ ok: true, posts: (d.data || []).map((p) => ({ at: p.created_time, text: (p.message || '').slice(0, 140) })) });
  }

  // GET /articles
  if (route === 'articles' && method === 'GET') {
    const idx = await readIndex();
    return json({ items: idx.items });
  }
  // POST /articles
  if (route === 'articles' && method === 'POST') {
    const a = await saveArticle(normalise(await req.json(), null, user));
    if (a.status === 'published') await purge();
    return json({ article: a });
  }

  let m;
  if ((m = route.match(/^articles\/([a-z0-9]+)(\/approve)?$/))) {
    const prev = await getArticle(m[1]);
    if (!prev) return json({ error: 'Artikel tidak ditemui.' }, 404);
    if (m[2] && method === 'POST') {
      const a = await saveArticle(normalise({ ...prev, status: 'published', publishedAt: prev.publishedAt && prev.status === 'published' ? prev.publishedAt : new Date().toISOString() }, prev, user));
      await purge();
      return json({ article: a });
    }
    if (method === 'GET') return json({ article: prev });
    if (method === 'PUT') {
      const a = await saveArticle(normalise(await req.json(), prev, user));
      if (a.status === 'published' || prev.status === 'published') await purge();
      return json({ article: a });
    }
    if (method === 'DELETE') {
      await deleteArticle(prev.id);
      if (prev.status === 'published') await purge();
      return json({ ok: true });
    }
  }

  // POST /media  (raw image body)
  if (route === 'media' && method === 'POST') {
    const type = req.headers.get('content-type') || '';
    if (!/^image\/(jpeg|png|webp|gif|avif)$/.test(type)) return json({ error: 'Format imej tidak disokong.' }, 400);
    const buf = await req.arrayBuffer();
    if (buf.byteLength > 5.5 * 1024 * 1024) return json({ error: 'Imej melebihi 5.5MB.' }, 413);
    const ext = type.split('/')[1].replace('jpeg', 'jpg');
    const name = slugify(url.searchParams.get('name') || 'imej').slice(0, 40) || 'imej';
    const key = `u/${new Date().toISOString().slice(0, 7)}/${name}-${newId()}.${ext}`;
    await media().set(key, buf, { metadata: { contentType: type, by: user } });
    return json({ url: '/media/' + key });
  }

  if (route === 'tags' && method === 'GET') {
    const idx = await readIndex();
    const counts = {};
    for (const it of idx.items) for (const t of it.tags || []) counts[t] = (counts[t] || 0) + 1;
    return json({ tags: Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([name, count]) => ({ name, count })) });
  }

  if (route === 'fb/fetch' && method === 'POST') {
    const r = await fetchFacebook();
    return json(r, r.error ? 400 : 200);
  }

  if (route === 'fb/skip' && method === 'POST') {
    const { fbIds = [] } = await req.json();
    await markFbSeen(fbIds.map(String));
    return json({ ok: true });
  }

  // POST /import  { post: {fbId,message,createdTime,url,image}, ai: {...} }
  if (route === 'import' && method === 'POST') {
    const { post = {}, ai = {} } = await req.json();
    const id = newId();
    const cover = post.image
      ? await storeRemoteImage(post.image, `fb/${slugify(post.fbId || id)}.jpg`)
      : '';
    const draft = normalise(
      {
        title: ai.title,
        slug: ai.slug,
        excerpt: ai.excerpt,
        body: ai.body_html,
        category: ai.category,
        tags: ai.tags,
        status: 'pending',
        publishedAt: null,
        cover: cover ? { url: cover, alt: ai.image_alt || ai.title, caption: '' } : null,
        seo: { title: ai.seo_title, description: ai.meta_description, focusKeyword: ai.focus_keyword },
      },
      null,
      user,
    );
    draft.id = id;
    draft.source = post.fbId
      ? { type: 'facebook', fbId: String(post.fbId), url: str(post.url, 500), originalText: str(post.message, 20000), postedAt: post.createdTime || null }
      : { type: 'ai', url: str(post.url, 500), originalText: str(post.message, 20000) };
    draft.aiNotes = str(ai.editor_notes, 1000);
    const a = await saveArticle(draft);
    return json({ article: a });
  }

  return json({ error: 'Laluan tidak ditemui.' }, 404);
};

export const config = { path: '/api/admin/*' };
