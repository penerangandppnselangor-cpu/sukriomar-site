import { liveItems, getBySlug, getArticle, media, slugify, CATEGORIES } from '../lib/store.mjs';
import { renderList, renderArticle, renderNotFound, renderRss, renderSitemap, renderNewsSitemap } from '../lib/render.mjs';
import { readSession } from '../lib/auth.mjs';

// Pages are cached at Netlify's CDN and purged by tag whenever an article changes.
const CDN = {
  'Cache-Control': 'public, max-age=0, must-revalidate',
  'Netlify-CDN-Cache-Control': 'public, durable, max-age=300, stale-while-revalidate=86400',
  'Netlify-Cache-Tag': 'berita',
};
const html = (body, status = 200, extra = {}) =>
  new Response(body, { status, headers: { 'content-type': 'text/html; charset=utf-8', ...CDN, ...extra } });
const xml = (body, type = 'application/xml') => new Response(body, { headers: { 'content-type': `${type}; charset=utf-8`, ...CDN } });

export default async (req) => {
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, '') || '/';

  // ---- media files -------------------------------------------------------
  if (path.startsWith('/media/')) {
    const key = decodeURIComponent(path.slice(7));
    const r = await media().getWithMetadata(key, { type: 'stream' });
    if (!r) return new Response('Not found', { status: 404 });
    return new Response(r.data, {
      headers: {
        'content-type': r.metadata?.contentType || 'image/webp',
        'cache-control': 'public, max-age=31536000, immutable',
      },
    });
  }

  const items = await liveItems();

  if (path === '/sitemap.xml') return xml(renderSitemap(items));
  if (path === '/sitemap-news.xml') return xml(renderNewsSitemap(items));
  if (path === '/berita/feed.xml') return xml(renderRss(items), 'application/rss+xml');

  // ---- latest for homepage widget ---------------------------------------
  if (path === '/api/latest') {
    const n = Math.min(12, parseInt(url.searchParams.get('n') || '3', 10) || 3);
    return new Response(JSON.stringify(items.slice(0, n).map(({ id, slug, title, excerpt, cover, coverAlt, category, publishedAt, words }) => ({ id, slug, title, excerpt, cover, coverAlt, category, publishedAt, words }))), {
      headers: { 'content-type': 'application/json; charset=utf-8', ...CDN },
    });
  }

  const page = Math.max(1, parseInt(url.searchParams.get('halaman') || '1', 10) || 1);
  const crumbsBase = [{ name: 'Utama', url: '/' }, { name: 'Berita', url: '/berita' }];

  if (path === '/berita') {
    return html(renderList({
      items, page, basePath: '/berita',
      heading: 'Berita & Artikel',
      sub: 'Liputan terkini aktiviti, kenyataan dan pandangan Ustaz Mohamed Sukri Omar, Ketua Dewan Pemuda PAS Negeri Selangor.',
      crumbs: crumbsBase,
    }));
  }

  let m;
  if ((m = path.match(/^\/berita\/tag\/([^/]+)$/))) {
    const slug = m[1];
    const list = items.filter((s) => (s.tags || []).some((t) => slugify(t) === slug));
    if (!list.length) return html(renderNotFound(), 404);
    const name = list[0].tags.find((t) => slugify(t) === slug);
    return html(renderList({
      items: list, page, basePath: `/berita/tag/${slug}`, allCats: false,
      heading: `#${name}`,
      sub: `Semua berita bertag "${name}" daripada Ustaz Sukri Omar.`,
      crumbs: [...crumbsBase, { name: `#${name}`, url: `/berita/tag/${slug}` }],
    }));
  }

  if ((m = path.match(/^\/berita\/kategori\/([^/]+)$/))) {
    const slug = m[1];
    const name = CATEGORIES.find((c) => slugify(c) === slug) || items.find((s) => slugify(s.category) === slug)?.category;
    if (!name) return html(renderNotFound(), 404);
    const list = items.filter((s) => slugify(s.category || 'Berita') === slug);
    return html(renderList({
      items: list, page, basePath: `/berita/kategori/${slug}`,
      heading: name,
      sub: `Berita kategori ${name} — Ustaz Sukri Omar, Dewan Pemuda PAS Negeri Selangor.`,
      crumbs: [...crumbsBase, { name, url: `/berita/kategori/${slug}` }],
    }));
  }

  // ---- admin preview (never cached, never indexed) -----------------------
  if ((m = path.match(/^\/berita\/pratonton\/([a-z0-9]+)$/))) {
    if (!(await readSession(req))) return new Response('Log masuk diperlukan', { status: 401 });
    const a = await getArticle(m[1]);
    if (!a) return new Response('Tiada', { status: 404 });
    return new Response(renderArticle(a, [], { preview: true }), {
      headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' },
    });
  }

  if ((m = path.match(/^\/berita\/([a-z0-9-]+)$/))) {
    const live = items.find((s) => s.slug === m[1]);
    if (!live) return html(renderNotFound(), 404);
    const a = await getBySlug(m[1]);
    if (!a) return html(renderNotFound(), 404);
    const related = items
      .filter((s) => s.id !== a.id)
      .map((s) => ({ s, score: (s.tags || []).filter((t) => (a.tags || []).includes(t)).length * 2 + (s.category === a.category ? 1 : 0) }))
      .sort((x, y) => y.score - x.score || new Date(y.s.publishedAt) - new Date(x.s.publishedAt))
      .slice(0, 3)
      .map((x) => x.s);
    return html(renderArticle(a, related));
  }

  return html(renderNotFound(), 404);
};

export const config = {
  path: ['/berita', '/berita/*', '/sitemap.xml', '/sitemap-news.xml', '/api/latest', '/media/*'],
};
