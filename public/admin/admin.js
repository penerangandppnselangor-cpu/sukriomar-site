/* Editorial admin — Ustaz Sukri Omar. Vanilla JS, no build step. */
(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const app = $('#app');
  const SITE = location.origin;
  const STATE = { user: null, categories: [], config: {}, items: [], tags: [] };
  const STATUS_LABEL = { draft: 'Draf', pending: 'Menunggu Semakan', published: 'Diterbitkan', scheduled: 'Dijadualkan', rejected: 'Ditolak' };

  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const slugify = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/&/g, ' dan ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80).replace(/-+$/, '');
  const fmt = (iso) => (iso ? new Date(iso).toLocaleString('ms-MY', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');
  const plain = (html) => { const d = document.createElement('div'); d.innerHTML = html || ''; return (d.textContent || '').replace(/\s+/g, ' ').trim(); };
  const words = (t) => (t.match(/\S+/g) || []).length;
  const effStatus = (a) => (a.status === 'published' && a.publishedAt && new Date(a.publishedAt) > new Date() ? 'scheduled' : a.status);

  function toast(msg, err = false) {
    const t = $('#toast');
    t.textContent = msg;
    t.className = 'show' + (err ? ' err' : '');
    clearTimeout(t._h);
    t._h = setTimeout(() => (t.className = ''), 3200);
  }

  async function api(path, opts = {}) {
    const r = await fetch('/api/admin/' + path, {
      method: opts.method || 'GET',
      credentials: 'same-origin',
      headers: { 'x-admin': '1', ...(opts.body && !(opts.body instanceof Blob) ? { 'content-type': 'application/json' } : {}), ...(opts.headers || {}) },
      body: opts.body instanceof Blob ? opts.body : opts.body ? JSON.stringify(opts.body) : undefined,
    });
    const data = await r.json().catch(() => ({}));
    if (r.status === 401 && path !== 'login') { STATE.user = null; location.hash = '#/login'; }
    if (!r.ok) throw new Error(data.error || 'Ralat ' + r.status);
    return data;
  }

  async function loadItems() {
    const d = await api('articles');
    STATE.items = d.items || [];
    const b = $('#pendingBadge');
    const n = STATE.items.filter((i) => i.status === 'pending').length;
    if (b) { b.textContent = n; b.style.display = n ? '' : 'none'; }
  }

  // ------------------------------------------------------------------ shell
  function shell(active, title, actions, content) {
    const pending = STATE.items.filter((i) => i.status === 'pending').length;
    const nav = [
      ['#/', 'Semua Artikel', 'list'],
      ['#/semakan', 'Semakan', 'review', `<span class="badge" id="pendingBadge" style="${pending ? '' : 'display:none'}">${pending}</span>`],
      ['#/baru', 'Tulis Baharu', 'new'],
      ['#/import', 'Import Facebook + AI', 'import'],
    ];
    app.innerHTML = `
<div class="shell">
  <aside class="side">
    <div class="brand"><span class="mk">SO</span><div>Editorial<small>Ustaz Sukri Omar</small></div></div>
    ${nav.map(([h, l, k, x = '']) => `<a class="nav${active === k ? ' on' : ''}" href="${h}"><span>${l}</span>${x}</a>`).join('')}
    <div class="sep"></div>
    <a class="nav${active === 'settings' ? ' on' : ''}" href="#/tetapan">Tetapan</a>
    <a class="nav" href="/berita" target="_blank" rel="noopener">Lihat laman berita ↗</a>
    <div class="foot">Log masuk sebagai <b>${esc(STATE.user)}</b><br><button id="logout">Log keluar</button></div>
  </aside>
  <div class="main">
    <div class="topbar"><h1>${title}</h1><div class="acts">${actions || ''}</div></div>
    <div class="page">${content}</div>
  </div>
</div>`;
    $('#logout').onclick = async () => { await api('logout', { method: 'POST' }).catch(() => {}); STATE.user = null; location.hash = '#/login'; };
  }

  // ------------------------------------------------------------------ login
  function viewLogin() {
    app.innerHTML = `
<div class="login"><form id="lf">
  <div class="mk">SO</div>
  <h1>Editorial Berita</h1><p>Laman berita Ustaz Sukri Omar</p>
  <label for="u">Nama pengguna</label><input class="in" id="u" autocomplete="username" value="admin">
  <label for="p">Kata laluan</label><input class="in" id="p" type="password" autocomplete="current-password" required>
  <button class="btn p" style="width:100%;justify-content:center;margin-top:20px;padding:11px">Log masuk</button>
  <div class="err" id="le"></div>
</form></div>`;
    $('#p').focus();
    $('#lf').onsubmit = async (e) => {
      e.preventDefault();
      const btn = $('#lf button'); btn.disabled = true; $('#le').textContent = '';
      try {
        await api('login', { method: 'POST', body: { user: $('#u').value, password: $('#p').value } });
        await boot(true);
        location.hash = '#/';
      } catch (err) { $('#le').textContent = err.message; btn.disabled = false; }
    };
  }

  // -------------------------------------------------------------- dashboard
  let listFilter = 'all', listQuery = '';
  async function viewList() {
    await loadItems();
    const items = STATE.items;
    const c = { all: items.length, published: 0, scheduled: 0, pending: 0, draft: 0 };
    items.forEach((i) => { const s = effStatus(i); if (c[s] !== undefined) c[s]++; });
    shell('list', 'Semua Artikel', '<a class="btn" href="#/import">⚡ Import Facebook</a><a class="btn p" href="#/baru">+ Tulis Artikel</a>', `
<div class="stats">
  <a class="stat" href="#/" data-f="published"><b>${c.published}</b><span>Diterbitkan</span></a>
  <a class="stat" href="#/semakan"><b style="color:var(--amber)">${c.pending}</b><span>Menunggu semakan</span></a>
  <a class="stat" href="#/" data-f="draft"><b>${c.draft}</b><span>Draf</span></a>
  <a class="stat" href="#/" data-f="scheduled"><b style="color:var(--blue)">${c.scheduled}</b><span>Dijadualkan</span></a>
</div>
<div class="toolbar-row">
  <div class="tabs" id="tabs">${[['all', 'Semua'], ['published', 'Diterbitkan'], ['scheduled', 'Dijadual'], ['pending', 'Semakan'], ['draft', 'Draf']].map(([k, l]) => `<button data-k="${k}" class="${listFilter === k ? 'on' : ''}">${l}<span class="n">${c[k]}</span></button>`).join('')}</div>
  <input class="in" id="q" placeholder="Cari tajuk, tag…" style="max-width:280px;margin-left:auto" value="${esc(listQuery)}">
</div>
<div id="tbl"></div>`);
    const draw = () => {
      const q = listQuery.toLowerCase();
      const rows = items
        .filter((i) => listFilter === 'all' || effStatus(i) === listFilter)
        .filter((i) => !q || (i.title + ' ' + (i.tags || []).join(' ') + ' ' + i.category).toLowerCase().includes(q))
        .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
      $('#tbl').innerHTML = rows.length ? `
<table class="list"><thead><tr><th></th><th>Tajuk</th><th class="hide-m">Kategori</th><th>Status</th><th class="hide-m">Tarikh</th><th></th></tr></thead><tbody>
${rows.map((i) => { const s = effStatus(i); return `<tr>
  <td style="width:70px">${i.cover ? `<img class="thumb" src="${esc(i.cover)}" alt="">` : '<span class="thumb"></span>'}</td>
  <td><a class="t" href="#/edit/${i.id}">${esc(i.title)}</a><span class="hint">${(i.tags || []).slice(0, 4).map((t) => '#' + esc(t)).join(' ')} ${i.source === 'facebook' ? '<span class="pill fb">Facebook</span>' : ''}</span></td>
  <td class="hide-m">${esc(i.category)}</td>
  <td><span class="pill ${s}">${STATUS_LABEL[s]}</span></td>
  <td class="hide-m" style="color:var(--mute);font-size:12.5px">${s === 'published' || s === 'scheduled' ? fmt(i.publishedAt) : 'Dikemas kini ' + fmt(i.updatedAt)}</td>
  <td style="text-align:right;white-space:nowrap">${s === 'published' ? `<a class="btn sm" href="/berita/${esc(i.slug)}" target="_blank">Lihat</a> ` : ''}<a class="btn sm" href="#/edit/${i.id}">Sunting</a></td>
</tr>`; }).join('')}
</tbody></table>` : `<div class="empty">Tiada artikel${listFilter !== 'all' ? ' dalam kategori ini' : ''}. <a href="#/baru">Tulis artikel pertama</a> atau <a href="#/import">import dari Facebook</a>.</div>`;
    };
    draw();
    $$('#tabs button').forEach((b) => (b.onclick = () => { listFilter = b.dataset.k; $$('#tabs button').forEach((x) => x.classList.toggle('on', x === b)); draw(); }));
    $$('.stat[data-f]').forEach((a) => (a.onclick = (e) => { e.preventDefault(); listFilter = a.dataset.f; viewList(); }));
    $('#q').oninput = (e) => { listQuery = e.target.value; draw(); };
  }

  // ----------------------------------------------------------------- review
  async function viewReview() {
    await loadItems();
    const pend = STATE.items.filter((i) => i.status === 'pending').sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    shell('review', 'Semakan', '<a class="btn" href="#/import">⚡ Tarik dari Facebook</a>', `
<p class="hint" style="margin:-8px 0 18px;font-size:13px">Artikel yang ditulis semula oleh AI menunggu kelulusan anda. <b>Lulus</b> akan terus menerbitkannya ke laman berita; <b>Padam</b> akan membuangnya (hantaran Facebook itu tidak akan diimport semula).</p>
<div class="rv" id="rv">${pend.length ? '<div class="empty">Memuatkan…</div>' : '<div class="empty">Tiada artikel menunggu semakan. 🎉<br><br><a class="btn p" href="#/import">Tarik 5 hantaran terkini dari Facebook</a></div>'}</div>`);
    if (!pend.length) return;
    const full = await Promise.all(pend.map((p) => api('articles/' + p.id).then((d) => d.article).catch(() => null)));
    $('#rv').innerHTML = full.filter(Boolean).map((a) => `
<div class="rv-card" data-id="${a.id}">
  <div class="rv-art">
    ${a.cover?.url ? `<img class="cv" src="${esc(a.cover.url)}" alt="">` : ''}
    <span class="pill pending">Menunggu Semakan</span> <span class="pill draft">${esc(a.category)}</span>
    <h2>${esc(a.title)}</h2>
    <p class="ex">${esc(a.excerpt)}</p>
    <div class="bd">${a.body}</div>
    <p class="hint" style="margin-top:12px">${(a.tags || []).map((t) => '#' + esc(t)).join(' ')} · ${a.words} perkataan · Kata kunci: <b>${esc(a.seo?.focusKeyword || '—')}</b></p>
  </div>
  <div class="rv-src">
    <b style="font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:var(--dim)">Hantaran asal ${a.source?.type === 'facebook' ? 'Facebook' : ''}</b>
    ${a.source?.url ? `<a href="${esc(a.source.url)}" target="_blank" rel="noopener" style="font-size:12.5px;color:var(--blue)">${a.source.postedAt ? fmt(a.source.postedAt) + ' · ' : ''}Buka hantaran ↗</a>` : ''}
    <div class="src">${esc(a.source?.originalText || '(tiada teks asal)')}</div>
    ${a.aiNotes ? `<div class="note"><b>Nota AI:</b> ${esc(a.aiNotes)}</div>` : ''}
    <div class="rv-act">
      <button class="btn p" data-act="approve">✓ Lulus & Terbit</button>
      <a class="btn" href="#/edit/${a.id}">Sunting dahulu</a>
      <button class="btn danger" data-act="delete">Padam</button>
    </div>
  </div>
</div>`).join('');
    $$('.rv-card').forEach((card) => {
      const id = card.dataset.id;
      $('[data-act=approve]', card).onclick = async (e) => {
        e.target.disabled = true;
        try { await api(`articles/${id}/approve`, { method: 'POST' }); toast('Diterbitkan ✓'); card.remove(); await loadItems(); if (!$('.rv-card')) viewReview(); }
        catch (err) { toast(err.message, true); e.target.disabled = false; }
      };
      $('[data-act=delete]', card).onclick = async (e) => {
        if (!confirm('Padam artikel ini? Tindakan ini tidak boleh diundur.')) return;
        e.target.disabled = true;
        try { await api('articles/' + id, { method: 'DELETE' }); toast('Dipadam'); card.remove(); await loadItems(); if (!$('.rv-card')) viewReview(); }
        catch (err) { toast(err.message, true); e.target.disabled = false; }
      };
    });
  }

  // ----------------------------------------------------------------- editor
  const blank = () => ({ id: null, title: '', slug: '', excerpt: '', body: '', cover: null, category: 'Berita', tags: [], author: 'Pasukan Media Ustaz Sukri Omar', lang: 'ms', status: 'draft', publishedAt: null, seo: { title: '', description: '', focusKeyword: '', canonical: '', noindex: false }, source: { type: 'manual' } });

  async function resizeImage(file, max = 1600) {
    const img = await createImageBitmap(file);
    const k = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return new Promise((res) => c.toBlob(res, 'image/webp', 0.84));
  }
  async function upload(file) {
    const blob = await resizeImage(file);
    const name = file.name.replace(/\.[^.]+$/, '');
    const d = await api('media?name=' + encodeURIComponent(name), { method: 'POST', body: blob, headers: { 'content-type': 'image/webp' } });
    return d.url;
  }
  const pickFile = () => new Promise((res) => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.onchange = () => res(i.files[0]); i.click(); });

  function seoAnalysis(a, bodyText) {
    const kw = (a.seo.focusKeyword || '').toLowerCase().trim();
    const title = (a.seo.title || a.title || '').toLowerCase();
    const desc = (a.seo.description || '').toLowerCase();
    const wc = words(bodyText);
    const tmp = document.createElement('div'); tmp.innerHTML = a.body;
    const firstP = (tmp.querySelector('p')?.textContent || bodyText.slice(0, 300)).toLowerCase();
    const heads = tmp.querySelectorAll('h2,h3').length;
    const links = [...tmp.querySelectorAll('a')].map((x) => x.getAttribute('href') || '');
    const internal = links.some((h) => h.startsWith('/') || h.includes(location.host));
    const occ = kw ? (bodyText.toLowerCase().split(kw).length - 1) : 0;
    const density = kw && wc ? (occ * words(kw) / wc) * 100 : 0;
    const sentences = bodyText.split(/[.!?]+\s/).filter((s) => s.trim());
    const avgSent = sentences.length ? wc / sentences.length : 0;
    const tLen = (a.seo.title || a.title).length;
    const dLen = (a.seo.description || '').length;
    const C = [];
    const add = (lvl, msg) => C.push({ lvl, msg });
    if (!kw) add('bad', 'Tetapkan kata kunci fokus.');
    else {
      add(title.includes(kw) ? 'ok' : 'bad', title.includes(kw) ? 'Kata kunci ada dalam tajuk SEO.' : 'Masukkan kata kunci dalam tajuk SEO.');
      add(desc.includes(kw) ? 'ok' : 'bad', desc.includes(kw) ? 'Kata kunci ada dalam deskripsi meta.' : 'Masukkan kata kunci dalam deskripsi meta.');
      add(firstP.includes(kw) ? 'ok' : 'warn', firstP.includes(kw) ? 'Kata kunci ada dalam perenggan pertama.' : 'Gunakan kata kunci dalam perenggan pertama.');
      add(a.slug.includes(slugify(kw)) ? 'ok' : 'warn', a.slug.includes(slugify(kw)) ? 'Kata kunci ada dalam slug URL.' : 'Masukkan kata kunci dalam slug URL.');
      add(density >= 0.5 && density <= 3 ? 'ok' : 'warn', `Kepadatan kata kunci ${density.toFixed(1)}% (${occ}×) — sasaran 0.5–3%.`);
    }
    add(tLen >= 30 && tLen <= 60 ? 'ok' : tLen > 60 ? 'warn' : 'bad', `Panjang tajuk SEO ${tLen} aksara (30–60).`);
    add(dLen >= 120 && dLen <= 160 ? 'ok' : dLen ? 'warn' : 'bad', dLen ? `Deskripsi meta ${dLen} aksara (120–160).` : 'Tulis deskripsi meta.');
    add(wc >= 300 ? 'ok' : wc >= 150 ? 'warn' : 'bad', `${wc} perkataan — sasaran sekurang-kurangnya 300.`);
    add(a.cover?.url ? (a.cover.alt ? 'ok' : 'warn') : 'bad', a.cover?.url ? (a.cover.alt ? 'Gambar utama dengan teks alt.' : 'Tambah teks alt pada gambar utama.') : 'Tambah gambar utama.');
    add(wc < 350 || heads ? 'ok' : 'warn', heads ? `${heads} subtajuk digunakan.` : wc < 350 ? 'Subtajuk tidak diperlukan untuk artikel pendek.' : 'Tambah subtajuk (H2) untuk artikel panjang.');
    add(a.tags.length >= 2 && a.tags.length <= 8 ? 'ok' : 'warn', `${a.tags.length} tag (sasaran 2–8).`);
    add(a.excerpt ? 'ok' : 'warn', a.excerpt ? 'Ringkasan (dek) ditulis.' : 'Tulis ringkasan artikel.');
    add(internal ? 'ok' : 'warn', internal ? 'Ada pautan dalaman.' : 'Tambah sekurang-kurangnya satu pautan dalaman (cth. artikel lain).');
    add(avgSent <= 25 ? 'ok' : 'warn', `Purata ${avgSent.toFixed(0)} perkataan setiap ayat (sasaran ≤ 25).`);
    const pts = C.reduce((s, c) => s + (c.lvl === 'ok' ? 1 : c.lvl === 'warn' ? 0.5 : 0), 0);
    return { score: Math.round((pts / C.length) * 100), checks: C, wc };
  }

  async function viewEditor(id) {
    let a = blank();
    if (id) {
      try { a = (await api('articles/' + id)).article; } catch (e) { toast(e.message, true); location.hash = '#/'; return; }
      a.seo = { ...blank().seo, ...(a.seo || {}) };
      a.tags = a.tags || [];
    }
    if (!STATE.tags.length) api('tags').then((d) => { STATE.tags = d.tags; drawSugg(); }).catch(() => {});
    let dirty = false, slugTouched = !!(id && a.slug), seoTitleTouched = !!a.seo.title, saving = false;

    const localKey = 'so-draft-' + (id || 'new');
    const backup = JSON.parse(localStorage.getItem(localKey) || 'null');

    const isLive = a.status === 'published';
    shell(id ? 'list' : 'new', id ? 'Sunting Artikel' : 'Artikel Baharu', `
<span id="dirtyMark"></span>
${id ? `<a class="btn" id="previewBtn" href="/berita/pratonton/${id}" target="_blank">Pratonton</a>` : ''}
${isLive ? `<a class="btn" href="/berita/${esc(a.slug)}" target="_blank">Lihat ↗</a>` : ''}
<button class="btn" id="saveDraft">${isLive ? 'Simpan sebagai draf' : 'Simpan draf'}</button>
${!isLive ? '<button class="btn dark" id="sendReview">Hantar untuk semakan</button>' : ''}
<button class="btn p" id="publish">${isLive ? 'Kemas kini' : 'Terbitkan'}</button>`, `
${backup && backup.savedAt > (a.updatedAt ? Date.parse(a.updatedAt) : 0) ? `<div class="note" style="margin:0 0 16px" id="restore">Terdapat salinan yang belum disimpan dari ${fmt(new Date(backup.savedAt).toISOString())}. <button class="btn sm" id="doRestore">Pulihkan</button> <button class="btn sm" id="noRestore">Abaikan</button></div>` : ''}
<div class="ed">
  <div class="ed-main">
    <textarea class="ed-title" id="title" rows="1" placeholder="Tajuk berita">${esc(a.title)}</textarea>
    <div class="slugrow"><span>${esc(location.host)}/berita/</span><input id="slug" value="${esc(a.slug)}" placeholder="slug-url-artikel"></div>
    <textarea class="ed-excerpt" id="excerpt" rows="2" placeholder="Ringkasan / dek — satu atau dua ayat yang menarik pembaca…">${esc(a.excerpt)}</textarea>
    <div class="rt-bar" id="bar">
      <button data-c="formatBlock" data-v="P" title="Perenggan">¶</button>
      <button data-c="formatBlock" data-v="H2" title="Subtajuk">H2</button>
      <button data-c="formatBlock" data-v="H3" title="Subtajuk kecil">H3</button>
      <span class="gap"></span>
      <button data-c="bold" title="Tebal (Ctrl+B)"><b>B</b></button>
      <button data-c="italic" title="Condong (Ctrl+I)"><i>I</i></button>
      <button data-c="underline" title="Garis bawah"><u>U</u></button>
      <span class="gap"></span>
      <button data-c="formatBlock" data-v="BLOCKQUOTE" title="Petikan">❝</button>
      <button data-c="insertUnorderedList" title="Senarai">•≡</button>
      <button data-c="insertOrderedList" title="Senarai bernombor">1≡</button>
      <span class="gap"></span>
      <button data-x="link" title="Pautan (Ctrl+K)">🔗</button>
      <button data-x="internal" title="Pautan ke artikel lain">↪</button>
      <button data-x="image" title="Masukkan gambar">🖼</button>
      <button data-x="embed" title="Benam YouTube">▶</button>
      <span class="gap"></span>
      <button data-c="removeFormat" title="Buang format">⌫</button>
      <button data-c="undo" title="Undur">↶</button>
      <button data-c="redo" title="Buat semula">↷</button>
    </div>
    <div class="rt" id="body" contenteditable="true" data-ph="Mula menulis berita di sini…">${a.body || ''}</div>
    <div class="wc" id="wc"></div>
  </div>

  <div class="ed-side">
    <div class="panel"><h3>Penerbitan <span class="pill ${effStatus(a)}" id="stPill">${STATUS_LABEL[effStatus(a)]}</span></h3><div class="pb">
      <label class="lb">Tarikh & masa terbit</label>
      <input class="in" type="datetime-local" id="pubAt" value="${a.publishedAt ? new Date(new Date(a.publishedAt).getTime() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16) : ''}">
      <div class="hint">Kosongkan untuk terbit serta-merta. Tarikh akan datang = dijadualkan.</div>
      <label class="lb">Penulis</label><input class="in" id="author" value="${esc(a.author)}">
      <label class="lb">Bahasa</label><select class="in" id="lang"><option value="ms"${a.lang !== 'en' ? ' selected' : ''}>Bahasa Melayu</option><option value="en"${a.lang === 'en' ? ' selected' : ''}>English</option></select>
      ${id ? `<div class="hint" style="margin-top:12px">Dicipta ${fmt(a.createdAt)}${a.createdBy ? ' oleh ' + esc(a.createdBy) : ''}<br>Dikemas kini ${fmt(a.updatedAt)}${a.updatedBy ? ' oleh ' + esc(a.updatedBy) : ''}</div>
      <div class="actrow">${isLive ? '<button class="btn sm" id="unpublish">Nyahterbit</button>' : ''}<button class="btn sm danger" id="del">Padam artikel</button></div>` : ''}
    </div></div>

    <div class="panel"><h3>Gambar utama</h3><div class="pb">
      <div class="cover" id="cover" style="margin-top:12px">${a.cover?.url ? `<img src="${esc(a.cover.url)}" alt="">` : 'Klik untuk muat naik (min. 1200px lebar)'}</div>
      <label class="lb">Teks alt (SEO & aksesibiliti)</label><input class="in" id="coverAlt" value="${esc(a.cover?.alt || '')}" placeholder="Huraikan gambar">
      <label class="lb">Kapsyen</label><input class="in" id="coverCap" value="${esc(a.cover?.caption || '')}" placeholder="Kapsyen / kredit foto">
      ${a.cover?.url ? '<button class="btn sm danger" id="coverRm" style="margin-top:10px">Buang gambar</button>' : ''}
    </div></div>

    <div class="panel"><h3>Kategori & Tag</h3><div class="pb">
      <label class="lb">Kategori</label><select class="in" id="cat">${STATE.categories.map((c) => `<option${c === a.category ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select>
      <label class="lb">Tag <span class="cnt" id="tagCnt"></span></label>
      <div class="chipsin" id="tagBox"><input id="tagIn" placeholder="Taip & tekan Enter"></div>
      <div class="sugg" id="sugg"></div>
    </div></div>

    <div class="panel"><h3>SEO <span id="seoScore"></span></h3><div class="pb">
      <label class="lb">Kata kunci fokus</label><input class="in" id="kw" value="${esc(a.seo.focusKeyword)}" placeholder="cth. Pemuda PAS Selangor">
      <label class="lb">Tajuk SEO <span class="cnt" id="stCnt"></span></label><input class="in" id="seoTitle" value="${esc(a.seo.title)}" placeholder="Lalai: tajuk artikel">
      <label class="lb">Deskripsi meta <span class="cnt" id="sdCnt"></span></label><textarea class="in" id="seoDesc" rows="3" placeholder="140–160 aksara, mengandungi kata kunci">${esc(a.seo.description)}</textarea>
      <div class="serp" id="serp"></div>
      <div id="checks"></div>
      <details style="margin-top:12px"><summary style="cursor:pointer;font-weight:600;font-size:12.5px">Lanjutan</summary>
        <label class="lb">URL kanonik (pilihan)</label><input class="in" id="canon" value="${esc(a.seo.canonical)}" placeholder="https://…">
        <label style="display:flex;gap:8px;align-items:center;margin-top:10px;font-size:13px"><input type="checkbox" id="noindex"${a.seo.noindex ? ' checked' : ''}> Jangan indeks (noindex)</label>
      </details>
    </div></div>

    <div class="panel"><h3>Pratonton media sosial</h3><div class="pb"><div class="social" id="social"></div></div></div>

    ${a.source?.originalText ? `<div class="panel"><h3>Sumber ${a.source.type === 'facebook' ? 'Facebook' : 'asal'}</h3><div class="pb" style="padding-top:12px">
      ${a.source.url ? `<a href="${esc(a.source.url)}" target="_blank" rel="noopener" style="color:var(--blue);font-size:12.5px">Buka hantaran asal ↗</a>` : ''}
      <div class="src" style="margin-top:8px">${esc(a.source.originalText)}</div>
      ${a.aiNotes ? `<div class="note"><b>Nota AI:</b> ${esc(a.aiNotes)}</div>` : ''}
    </div></div>` : ''}
  </div>
</div>`);

    const body = $('#body');
    const autoGrow = (el) => { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; };
    autoGrow($('#title')); autoGrow($('#excerpt'));

    const collect = () => {
      a.title = $('#title').value.trim();
      a.slug = slugify($('#slug').value || a.title);
      a.excerpt = $('#excerpt').value.trim();
      a.body = body.innerHTML.replace(/<p><br><\/p>/g, '').trim();
      a.author = $('#author').value.trim();
      a.lang = $('#lang').value;
      a.category = $('#cat').value;
      const pv = $('#pubAt').value;
      a.publishedAt = pv ? new Date(pv).toISOString() : a.status === 'published' ? a.publishedAt : null;
      a.cover = a.cover?.url ? { url: a.cover.url, alt: $('#coverAlt').value.trim(), caption: $('#coverCap').value.trim() } : null;
      a.seo = { title: $('#seoTitle').value.trim(), description: $('#seoDesc').value.trim(), focusKeyword: $('#kw').value.trim(), canonical: $('#canon').value.trim(), noindex: $('#noindex').checked };
      return a;
    };

    const cnt = (el, len, lo, hi) => { el.textContent = `${len} / ${hi}`; el.className = 'cnt ' + (len === 0 ? '' : len < lo ? 'warn' : len > hi ? 'bad' : 'ok'); };
    const refresh = () => {
      collect();
      const text = plain(a.body);
      const r = seoAnalysis(a, text);
      $('#wc').innerHTML = `<span>${r.wc} perkataan</span><span>${Math.max(1, Math.round(r.wc / 200))} min bacaan</span><span>${text.length} aksara</span>`;
      const col = r.score >= 80 ? 'var(--acc)' : r.score >= 55 ? 'var(--amber)' : 'var(--red)';
      $('#seoScore').innerHTML = `<span class="pill" style="background:${col};color:#fff">${r.score}/100</span>`;
      $('#checks').innerHTML = `<div class="score"><div class="ring" style="background:${col}">${r.score}</div><div><b>${r.score >= 80 ? 'Baik' : r.score >= 55 ? 'Boleh diperbaiki' : 'Perlu perhatian'}</b><div class="hint" style="margin:0">Skor SEO & kebolehbacaan</div></div></div>
        <ul class="checks">${r.checks.sort((x, y) => ({ bad: 0, warn: 1, ok: 2 }[x.lvl] - { bad: 0, warn: 1, ok: 2 }[y.lvl])).map((c) => `<li class="${c.lvl}"><i></i>${esc(c.msg)}</li>`).join('')}</ul>`;
      const st = a.seo.title || a.title || 'Tajuk artikel';
      const sd = a.seo.description || a.excerpt || text.slice(0, 155);
      $('#serp').innerHTML = `<div class="u"><i></i><span>Ustaz Sukri Omar<br><span style="color:#4d5156">${esc(location.host)} › berita › ${esc(a.slug || '…')}</span></span></div><div class="tt">${esc((st + ' | Ustaz Sukri Omar').slice(0, 65))}${(st + ' | Ustaz Sukri Omar').length > 65 ? '…' : ''}</div><div class="d">${esc(sd.slice(0, 160))}${sd.length > 160 ? '…' : ''}</div>`;
      $('#social').innerHTML = `<div class="im" style="background-image:url('${esc(a.cover?.url || '/images/og-sukri-omar.jpg')}')"></div><div class="tx"><div class="dm">${esc(location.host)}</div><div class="st">${esc(st)}</div><div class="sd">${esc(sd)}</div></div>`;
      cnt($('#stCnt'), (a.seo.title || a.title).length, 30, 60);
      cnt($('#sdCnt'), a.seo.description.length, 120, 160);
      $('#tagCnt').textContent = `${a.tags.length} / 8`;
    };

    const markDirty = () => {
      dirty = true;
      $('#dirtyMark').innerHTML = '<span class="dirty">● Belum disimpan</span>';
      clearTimeout(markDirty._t);
      markDirty._t = setTimeout(() => { collect(); localStorage.setItem(localKey, JSON.stringify({ ...a, savedAt: Date.now() })); }, 1500);
      clearTimeout(refresh._t); refresh._t = setTimeout(refresh, 250);
    };

    // tags
    const drawTags = () => {
      $$('.chip', $('#tagBox')).forEach((c) => c.remove());
      a.tags.forEach((t, i) => {
        const c = document.createElement('span');
        c.className = 'chip'; c.innerHTML = `#${esc(t)}<button title="Buang" aria-label="Buang tag ${esc(t)}">×</button>`;
        c.querySelector('button').onclick = () => { a.tags.splice(i, 1); drawTags(); drawSugg(); markDirty(); };
        $('#tagBox').insertBefore(c, $('#tagIn'));
      });
    };
    function drawSugg() {
      const el = $('#sugg'); if (!el) return;
      const q = ($('#tagIn')?.value || '').toLowerCase();
      const list = STATE.tags.filter((t) => !a.tags.includes(t.name) && (!q || t.name.toLowerCase().includes(q))).slice(0, 10);
      el.innerHTML = list.map((t) => `<button data-t="${esc(t.name)}">#${esc(t.name)} <span style="color:var(--dim)">${t.count}</span></button>`).join('');
      $$('button', el).forEach((b) => (b.onclick = () => addTag(b.dataset.t)));
    }
    const addTag = (t) => {
      t = t.trim().replace(/^#/, '').replace(/,$/, '');
      if (t && !a.tags.some((x) => x.toLowerCase() === t.toLowerCase()) && a.tags.length < 12) a.tags.push(t);
      $('#tagIn').value = ''; drawTags(); drawSugg(); markDirty();
    };
    $('#tagIn').onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag(e.target.value); }
      else if (e.key === 'Backspace' && !e.target.value && a.tags.length) { a.tags.pop(); drawTags(); markDirty(); }
    };
    $('#tagIn').oninput = drawSugg;
    $('#tagBox').onclick = () => $('#tagIn').focus();
    drawTags(); drawSugg();

    // title/slug coupling
    $('#title').oninput = (e) => { autoGrow(e.target); if (!slugTouched) $('#slug').value = slugify(e.target.value); markDirty(); };
    $('#slug').oninput = () => { slugTouched = true; markDirty(); };
    $('#slug').onblur = (e) => { e.target.value = slugify(e.target.value); markDirty(); };
    $('#excerpt').oninput = (e) => { autoGrow(e.target); markDirty(); };
    $('#seoTitle').oninput = () => { seoTitleTouched = true; markDirty(); };
    ['author', 'lang', 'cat', 'pubAt', 'coverAlt', 'coverCap', 'kw', 'seoDesc', 'canon', 'noindex'].forEach((k) => { $('#' + k).oninput = markDirty; $('#' + k).onchange = markDirty; });

    // rich text
    document.execCommand('defaultParagraphSeparator', false, 'p');
    body.oninput = markDirty;
    body.addEventListener('paste', (e) => {
      // Paste as clean paragraphs — strips Word/Facebook formatting junk.
      e.preventDefault();
      const t = (e.clipboardData || window.clipboardData).getData('text/plain');
      const html = t.split(/\n{2,}|\r\n\r\n/).map((p) => p.trim()).filter(Boolean).map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
      document.execCommand('insertHTML', false, html || esc(t));
    });
    if (!body.innerHTML.trim()) body.innerHTML = '';
    $$('#bar button').forEach((b) => (b.onmousedown = async (e) => {
      e.preventDefault();
      body.focus();
      if (b.dataset.c) { document.execCommand(b.dataset.c, false, b.dataset.v ? `<${b.dataset.v}>` : null); markDirty(); return; }
      const x = b.dataset.x;
      if (x === 'link') {
        const u = prompt('URL pautan (https://…)'); if (u) { document.execCommand('createLink', false, u); markDirty(); }
      } else if (x === 'internal') {
        await loadItems().catch(() => {});
        const pub = STATE.items.filter((i) => i.status === 'published' && i.id !== a.id).slice(0, 30);
        if (!pub.length) return toast('Belum ada artikel lain yang diterbitkan.');
        const choice = prompt('Pilih nombor artikel untuk dipautkan:\n' + pub.map((p, i) => `${i + 1}. ${p.title}`).join('\n'));
        const p = pub[parseInt(choice, 10) - 1];
        if (p) {
          const sel = window.getSelection();
          if (sel && sel.toString()) document.execCommand('createLink', false, '/berita/' + p.slug);
          else document.execCommand('insertHTML', false, `<a href="/berita/${esc(p.slug)}">${esc(p.title)}</a>`);
          markDirty();
        }
      } else if (x === 'image') {
        const range = window.getSelection().rangeCount ? window.getSelection().getRangeAt(0) : null;
        const f = await pickFile(); if (!f) return;
        toast('Memuat naik gambar…');
        try {
          const u = await upload(f);
          const cap = prompt('Kapsyen gambar (pilihan)') || '';
          body.focus(); if (range) { const s = window.getSelection(); s.removeAllRanges(); s.addRange(range); }
          document.execCommand('insertHTML', false, `<figure><img src="${esc(u)}" alt="${esc(cap || a.title)}">${cap ? `<figcaption>${esc(cap)}</figcaption>` : ''}</figure><p><br></p>`);
          markDirty(); toast('Gambar dimasukkan ✓');
        } catch (err) { toast(err.message, true); }
      } else if (x === 'embed') {
        const u = prompt('Pautan YouTube');
        const m = u && u.match(/(?:youtu\.be\/|v=|shorts\/)([\w-]{11})/);
        if (m) { document.execCommand('insertHTML', false, `<figure><iframe src="https://www.youtube-nocookie.com/embed/${m[1]}" width="560" height="315" title="YouTube" allowfullscreen frameborder="0"></iframe></figure><p><br></p>`); markDirty(); }
        else if (u) toast('Pautan YouTube tidak sah', true);
      }
    }));

    // cover
    $('#cover').onclick = async () => {
      const f = await pickFile(); if (!f) return;
      $('#cover').textContent = 'Memuat naik…';
      try {
        const u = await upload(f);
        a.cover = { url: u, alt: $('#coverAlt').value || a.title, caption: $('#coverCap').value };
        $('#cover').innerHTML = `<img src="${esc(u)}" alt="">`;
        if (!$('#coverAlt').value) $('#coverAlt').value = a.title;
        markDirty();
      } catch (err) { toast(err.message, true); $('#cover').textContent = 'Klik untuk muat naik'; }
    };
    if ($('#coverRm')) $('#coverRm').onclick = () => { a.cover = null; $('#cover').textContent = 'Klik untuk muat naik'; $('#coverRm').remove(); markDirty(); };

    // restore
    if ($('#doRestore')) {
      $('#doRestore').onclick = () => { localStorage.removeItem(localKey); const keep = a.id; Object.assign(a, backup, { id: keep }); $('#restore').remove(); viewEditorFrom(a); };
      $('#noRestore').onclick = () => { localStorage.removeItem(localKey); $('#restore').remove(); };
    }

    async function save(status) {
      if (saving) return;
      collect();
      if (!a.title) { toast('Sila isi tajuk.', true); $('#title').focus(); return; }
      if (status === 'published') {
        const r = seoAnalysis(a, plain(a.body));
        if (!a.body || r.wc < 50) { toast('Kandungan terlalu pendek untuk diterbitkan.', true); return; }
        if (!a.cover?.url && !confirm('Artikel tiada gambar utama. Terbitkan juga?')) return;
      }
      saving = true;
      $$('.topbar .btn').forEach((b) => (b.disabled = true));
      try {
        const payload = { ...a, status };
        const d = a.id ? await api('articles/' + a.id, { method: 'PUT', body: payload }) : await api('articles', { method: 'POST', body: payload });
        localStorage.removeItem(localKey);
        dirty = false;
        const st = effStatus(d.article);
        toast(st === 'published' ? 'Diterbitkan ✓' : st === 'scheduled' ? 'Dijadualkan ✓' : st === 'pending' ? 'Dihantar untuk semakan ✓' : 'Draf disimpan ✓');
        if (!a.id) { location.hash = '#/edit/' + d.article.id; return; }
        viewEditor(d.article.id);
      } catch (err) {
        toast(err.message, true);
      } finally {
        saving = false;
        $$('.topbar .btn').forEach((b) => (b.disabled = false));
      }
    }
    $('#saveDraft').onclick = () => save('draft');
    if ($('#sendReview')) $('#sendReview').onclick = () => save('pending');
    $('#publish').onclick = () => save('published');
    if ($('#unpublish')) $('#unpublish').onclick = () => confirm('Nyahterbit artikel ini? Ia akan hilang dari laman berita.') && save('draft');
    if ($('#del')) $('#del').onclick = async () => {
      if (!confirm('Padam artikel ini secara kekal?')) return;
      try { await api('articles/' + a.id, { method: 'DELETE' }); dirty = false; localStorage.removeItem(localKey); toast('Dipadam'); location.hash = '#/'; } catch (err) { toast(err.message, true); }
    };
    if ($('#previewBtn')) $('#previewBtn').onclick = (e) => { if (dirty) { e.preventDefault(); toast('Simpan dahulu untuk pratonton perubahan terkini.'); } };

    keyHandler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save(a.status === 'published' ? 'published' : a.status || 'draft'); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && document.activeElement === body) { e.preventDefault(); const u = prompt('URL pautan'); if (u) { document.execCommand('createLink', false, u); markDirty(); } }
    };
    leaveGuard = () => dirty;
    refresh();
    if (!id) $('#title').focus();

    function viewEditorFrom(obj) {
      // re-render editor with restored content
      $('#title').value = obj.title || ''; $('#slug').value = obj.slug || ''; $('#excerpt').value = obj.excerpt || '';
      body.innerHTML = obj.body || ''; $('#kw').value = obj.seo?.focusKeyword || ''; $('#seoTitle').value = obj.seo?.title || ''; $('#seoDesc').value = obj.seo?.description || '';
      a.tags = obj.tags || []; drawTags(); markDirty();
    }
  }

  // ----------------------------------------------------------------- import
  async function rewrite(text, meta, onProgress) {
    const r = await fetch('/api/ai-rewrite', {
      method: 'POST', credentials: 'same-origin',
      headers: { 'content-type': 'application/json', 'x-admin': '1' },
      body: JSON.stringify({ text, ...meta }),
    });
    if (!r.ok || !r.body) { const d = await r.json().catch(() => ({})); throw new Error(d.error || 'Ralat AI ' + r.status); }
    const reader = r.body.getReader();
    const dec = new TextDecoder();
    let buf = '', out = '', done = false, err = null;
    while (true) {
      const { value, done: end } = await reader.read();
      if (end) break;
      buf += dec.decode(value, { stream: true });
      let nl;
      while ((nl = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, nl); buf = buf.slice(nl + 1);
        if (!line.trim()) continue;
        const ev = JSON.parse(line);
        if (ev.t === 'delta') { out += ev.v; onProgress && onProgress(out); }
        else if (ev.t === 'done') done = ev.stop;
        else if (ev.t === 'error') err = ev.error;
      }
    }
    if (err) throw new Error(err);
    if (done === 'max_tokens') throw new Error('Jawapan AI terpotong. Cuba lagi.');
    try { return JSON.parse(out); } catch { throw new Error('Jawapan AI tidak lengkap. Cuba lagi.'); }
  }
  const headlineFrom = (partial) => { const m = partial.match(/"title"\s*:\s*"((?:[^"\\]|\\.)*)/); return m ? m[1].replace(/\\"/g, '"') : ''; };

  function viewImport() {
    const cfg = STATE.config;
    shell('import', 'Import Facebook + AI', '<a class="btn" href="#/semakan">Pergi ke Semakan →</a>', `
<div class="imp">
  <div class="panel"><h3>Facebook Dewan Pemuda PAS Selangor</h3><div class="pb" style="padding-top:14px">
    <p style="color:var(--mute)">Tarik <b>5 hantaran terkini</b> yang menyebut Ustaz Sukri Omar, kemudian AI menulis semula setiap satu sebagai laporan berita lengkap dengan tag & SEO. Hasilnya masuk ke <b>Semakan</b> untuk anda lulus atau padam.</p>
    ${!cfg.facebook ? '<div class="note">Facebook belum disambungkan. <a href="#/tetapan">Sambung di Tetapan →</a></div>' : ''}
    ${!cfg.ai ? '<div class="note">Kunci AI (ANTHROPIC_API_KEY) belum ditetapkan. Lihat <a href="#/tetapan">Tetapan</a>.</div>' : ''}
    <button class="btn p" id="fbGo" style="margin-top:16px;padding:12px 18px"${!cfg.facebook || !cfg.ai ? ' disabled' : ''}>⚡ Tarik & tulis semula 5 hantaran terkini</button>
    <div id="jobs" style="margin-top:16px"></div>
  </div></div>
  <div class="panel"><h3>Tulis semula dari teks</h3><div class="pb">
    <p style="color:var(--mute);margin-top:12px">Tampal teks hantaran Facebook, kenyataan media atau nota program. AI akan menghasilkan draf berita untuk disemak.</p>
    <label class="lb">Teks sumber</label><textarea class="in" id="mText" rows="9" placeholder="Tampal teks di sini…"></textarea>
    <label class="lb">Pautan sumber (pilihan)</label><input class="in" id="mUrl" placeholder="https://www.facebook.com/…">
    <label class="lb">URL gambar (pilihan)</label><input class="in" id="mImg" placeholder="https://…jpg">
    <label class="lb">Arahan tambahan kepada AI (pilihan)</label><input class="in" id="mIns" placeholder="cth. fokus pada isu banjir Shah Alam">
    <button class="btn dark" id="mGo" style="margin-top:14px"${!cfg.ai ? ' disabled' : ''}>✨ Tulis semula dengan AI</button>
    <div id="mJob" style="margin-top:12px"></div>
  </div></div>
</div>`);

    const jobRow = (state, title, sub) => `<div class="job ${state}"><span class="ico">${state === 'ok' ? '✓' : state === 'err' ? '!' : state === 'run' ? '✎' : '·'}</span><div><b>${esc(title)}</b><div class="sm">${sub}</div></div></div>`;

    $('#fbGo').onclick = async () => {
      const btn = $('#fbGo'); btn.disabled = true;
      const jobs = $('#jobs');
      jobs.innerHTML = jobRow('run', 'Menyemak Facebook…', 'Mencari hantaran terkini yang menyebut Ustaz Sukri Omar');
      let posts;
      try {
        const d = await api('fb/fetch', { method: 'POST', body: {} });
        posts = d.posts;
        if (!posts.length) { jobs.innerHTML = jobRow('ok', 'Tiada hantaran baharu', `${d.scanned} hantaran disemak — semuanya telah diimport atau tidak berkaitan.`); btn.disabled = false; return; }
      } catch (err) { jobs.innerHTML = jobRow('err', 'Gagal menyambung ke Facebook', esc(err.message)); btn.disabled = false; return; }
      const rows = posts.map((p) => ({ p, state: 'wait', title: p.message.split('\n')[0].slice(0, 90), sub: 'Menunggu giliran' }));
      const draw = () => (jobs.innerHTML = rows.map((r) => jobRow(r.state, r.title, r.sub)).join(''));
      draw();
      let ok = 0;
      for (const r of rows) {
        r.state = 'run'; r.sub = 'AI sedang menulis semula…'; draw();
        try {
          const ai = await rewrite(r.p.message, { url: r.p.url, date: r.p.createdTime }, (partial) => {
            const h = headlineFrom(partial);
            r.sub = h ? 'Tajuk: ' + esc(h) : `Menulis… ${partial.length} aksara`;
            const el = jobs.children[rows.indexOf(r)]; if (el) el.querySelector('.sm').innerHTML = r.sub;
          });
          await api('import', { method: 'POST', body: { post: r.p, ai } });
          r.state = 'ok'; r.title = ai.title; r.sub = 'Disimpan ke Semakan'; ok++;
        } catch (err) { r.state = 'err'; r.sub = esc(err.message); }
        draw();
      }
      await loadItems();
      jobs.insertAdjacentHTML('beforeend', `<div class="actrow"><a class="btn p" href="#/semakan">Semak ${ok} artikel →</a></div>`);
      btn.disabled = false;
    };

    $('#mGo').onclick = async () => {
      const text = $('#mText').value.trim();
      if (text.length < 40) return toast('Teks terlalu pendek.', true);
      const btn = $('#mGo'); btn.disabled = true;
      $('#mJob').innerHTML = jobRow('run', 'AI sedang menulis…', '');
      try {
        const ai = await rewrite(text, { url: $('#mUrl').value.trim(), instructions: $('#mIns').value.trim() }, (partial) => {
          const h = headlineFrom(partial);
          $('#mJob .sm').innerHTML = h ? 'Tajuk: ' + esc(h) : `${partial.length} aksara`;
        });
        const d = await api('import', { method: 'POST', body: { post: { message: text, url: $('#mUrl').value.trim(), image: $('#mImg').value.trim() }, ai } });
        await loadItems();
        toast('Draf dihasilkan ✓');
        location.hash = '#/edit/' + d.article.id;
      } catch (err) { $('#mJob').innerHTML = jobRow('err', 'Gagal', esc(err.message)); btn.disabled = false; }
    };
  }

  // --------------------------------------------------------------- settings
  async function viewSettings(query) {
    const c = STATE.config;
    const OK = 'background:var(--acc-l);border-color:#a7f3d0;color:#065f46';
    const row = (ok, name, desc) => `<div class="cfg"><div><b>${name}</b><div class="hint">${desc}</div></div><span class="pill ${ok ? 'published' : 'rejected'}">${ok ? 'Aktif' : 'Belum ditetapkan'}</span></div>`;
    let fbs = {};
    try { fbs = await api('fb/status'); } catch (e) { fbs = { error: e.message }; }
    const msgs = { ok: ['ok', 'Facebook berjaya disambungkan ✓'], pilih: ['ok', 'Pilih Page yang hendak disambungkan.'], dibatalkan: ['err', 'Sambungan dibatalkan di Facebook.'], 'ralat-state': ['err', 'Sesi sambungan tamat. Sila cuba lagi.'] };
    const q = new URLSearchParams(query || '').get('fb');
    const banner = q ? (msgs[q] || ['err', 'Ralat Facebook: ' + q.replace(/^ralat-/, '')]) : null;
    const scopes = (fbs.scopes || []).map((x) => '<code>' + esc(x) + '</code>').join(', ');

    const connected = `
  <p>Disambungkan ke Page <b>${esc(fbs.pageName || fbs.pageId || '')}</b> <span class="hint">(ID ${esc(fbs.pageId || '')})</span>${fbs.connectedAt ? `<br><span class="hint">oleh ${esc(fbs.by || '—')} pada ${fmt(fbs.connectedAt)}</span>` : ''}${fbs.source === 'env' ? '<br><span class="hint">Ditetapkan melalui FB_PAGE_ID / FB_PAGE_TOKEN di Netlify.</span>' : ''}</p>
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn" id="fbTest">Uji sambungan</button>${fbs.source !== 'env' ? '<a class="btn" href="/api/admin/fb/connect">Sambung semula</a><button class="btn danger" id="fbOff">Putuskan</button>' : ''}</div>
  <div id="fbTestOut" style="margin-top:12px"></div>`;

    const pick = fbs.pending && fbs.pending.length
      ? `<p><b>Pilih Page untuk disambungkan:</b></p><div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0 16px">${fbs.pending.map((x) => `<button class="btn" data-page="${esc(x.id)}">${esc(x.name)}</button>`).join('')}</div>`
      : '';

    const connectBtn = `
    <p style="color:var(--mute)">Klik butang di bawah, log masuk Facebook sebagai <b>admin Page Pemuda PAS Selangor</b>, pilih Page tersebut dan benarkan akses. Token Page kekal (tidak tamat tempoh) akan disimpan secara automatik di pelayan.</p>
    <a class="btn p" href="/api/admin/fb/connect" style="display:inline-block;margin-top:14px;padding:12px 18px">Sambung dengan Facebook</a>`;

    const setup = `
    <p style="color:var(--mute)">Persediaan sekali sahaja (±5 minit), dibuat oleh admin Page:</p>
    <ol style="margin:10px 0 0 20px;line-height:1.9;color:#334155">
      <li>Buka <a href="https://developers.facebook.com/apps/" target="_blank" rel="noopener" style="color:var(--blue)">developers.facebook.com/apps</a> → <b>Create App</b>. Pilih kegunaan yang memberi akses kandungan Page / <b>Facebook Login</b>. Biarkan app dalam mod <b>Development</b> — App Review tidak diperlukan kerana anda admin app dan Page.</li>
      <li>Produk <b>Facebook Login</b> → Settings → <b>Valid OAuth Redirect URIs</b>:<br><code id="ruri">${esc(fbs.redirectUri || '')}</code> <button class="btn sm" id="cpR">Salin</button></li>
      <li>App settings → Basic: salin <b>App ID</b> dan <b>App Secret</b>.</li>
      <li>Netlify → Site configuration → Environment variables: tambah <code>FB_APP_ID</code> dan <code>FB_APP_SECRET</code>, kemudian deploy semula.</li>
      <li>Kembali ke halaman ini dan klik <b>Sambung dengan Facebook</b>.</li>
    </ol>`;

    const paste = `
  <details style="margin-top:18px"><summary style="cursor:pointer;font-weight:600">Cara alternatif: tampal token dari Graph API Explorer</summary>
    <p class="hint" style="margin:8px 0">developers.facebook.com/tools/explorer → pilih app anda → <b>Get User Access Token</b> dengan kebenaran ${scopes} → salin token dan tampal di sini. Jika FB_APP_ID/SECRET ditetapkan, token ditukar kepada token Page kekal secara automatik; jika tidak, ia tamat dalam beberapa jam.</p>
    <div style="display:flex;gap:8px"><input class="in" id="fbTok" type="password" placeholder="EAAB…" autocomplete="off"><button class="btn dark" id="fbTokGo">Sambung</button></div>
  </details>`;

    shell('settings', 'Tetapan', '', `
${banner ? `<div class="note" style="max-width:820px;margin-bottom:16px;${banner[0] === 'ok' ? OK : ''}">${esc(banner[1])}</div>` : ''}
<div class="panel" style="max-width:820px"><h3>Sambungan Facebook — Page Pemuda PAS Selangor <span class="pill ${fbs.connected ? 'published' : 'rejected'}" style="margin-left:8px">${fbs.connected ? 'Disambungkan' : 'Belum disambungkan'}</span></h3><div class="pb" style="padding-top:14px">
${fbs.connected ? connected : pick + (fbs.appConfigured ? connectBtn : setup) + paste}
</div></div>

<div class="panel" style="max-width:820px;margin-top:18px"><h3>Konfigurasi (Netlify → Environment variables)</h3><div class="pb">
  ${row(true, 'ADMIN_PASSWORD / ADMIN_USERS', 'Log masuk editorial. ADMIN_USERS membolehkan beberapa editor: <code>nama:katalaluan,nama2:katalaluan2</code>')}
  ${row(c.ai, 'ANTHROPIC_API_KEY', 'Kunci API Claude untuk menulis semula hantaran sebagai berita.')}
  ${row(c.fbApp, 'FB_APP_ID + FB_APP_SECRET', 'App Meta untuk butang "Sambung dengan Facebook".')}
  <div class="cfg"><div><b>FB_KEYWORDS</b> <span class="hint">(pilihan)</span><div class="hint">Kata kunci penapis hantaran, dipisah koma. Lalai: Sukri Omar, Ustaz Sukri, Mohamed Sukri, USO, Ketua Pemuda PAS Selangor…</div></div></div>
</div></div>
<div class="panel" style="max-width:820px;margin-top:18px"><h3>Pautan SEO</h3><div class="pb">
  <div class="cfg"><span>Peta laman</span><a href="/sitemap.xml" target="_blank">${esc(SITE)}/sitemap.xml</a></div>
  <div class="cfg"><span>Peta laman Google News</span><a href="/sitemap-news.xml" target="_blank">${esc(SITE)}/sitemap-news.xml</a></div>
  <div class="cfg"><span>Suapan RSS</span><a href="/berita/feed.xml" target="_blank">${esc(SITE)}/berita/feed.xml</a></div>
  <p class="hint" style="margin-top:10px">Hantar kedua-dua peta laman di Google Search Console → Sitemaps.</p>
</div></div>`);

    const after = async (r) => {
      toast(r.connected ? 'Facebook disambungkan ✓ ' + (r.pageName || '') : r.choose ? 'Pilih Page' : 'Sambungan diputuskan');
      const me = await api('me').catch(() => null);
      if (me && me.config) STATE.config = me.config;
      history.replaceState(null, '', '#/tetapan');
      viewSettings('');
    };
    if ($('#cpR')) $('#cpR').onclick = () => navigator.clipboard.writeText($('#ruri').textContent).then(() => toast('Disalin'));
    $$('[data-page]').forEach((b) => (b.onclick = async () => { try { after(await api('fb/select', { method: 'POST', body: { pageId: b.dataset.page } })); } catch (e) { toast(e.message, true); } }));
    if ($('#fbTokGo')) $('#fbTokGo').onclick = async () => {
      const t = $('#fbTok').value.trim(); if (!t) return;
      $('#fbTokGo').disabled = true;
      try { after(await api('fb/token', { method: 'POST', body: { token: t } })); } catch (e) { toast(e.message, true); $('#fbTokGo').disabled = false; }
    };
    if ($('#fbOff')) $('#fbOff').onclick = async () => { if (!confirm('Putuskan sambungan Facebook?')) return; await api('fb/disconnect', { method: 'POST' }); after({ connected: false }); };
    if ($('#fbTest')) $('#fbTest').onclick = async () => {
      $('#fbTestOut').innerHTML = '<span class="hint">Menguji…</span>';
      try {
        const d = await api('fb/test', { method: 'POST' });
        $('#fbTestOut').innerHTML = `<div class="note" style="${OK}">Berjaya. ${d.posts.length} hantaran terkini:<br>${d.posts.map((x) => '• ' + fmt(x.at) + ' — ' + (esc(x.text) || '(tiada teks)')).join('<br>')}</div>`;
      } catch (e) { $('#fbTestOut').innerHTML = `<div class="note">${esc(e.message)}</div>`; }
    };
  }

  // ----------------------------------------------------------------- router
  let keyHandler = null, leaveGuard = null;
  document.addEventListener('keydown', (e) => keyHandler && keyHandler(e));
  window.addEventListener('beforeunload', (e) => { if (leaveGuard && leaveGuard()) { e.preventDefault(); e.returnValue = ''; } });

  let lastHash = location.hash;
  async function route() {
    if (leaveGuard && leaveGuard() && !confirm('Perubahan belum disimpan. Tinggalkan halaman?')) { history.replaceState(null, '', lastHash); return; }
    keyHandler = null; leaveGuard = null; lastHash = location.hash;
    const [h, query] = (location.hash.replace(/^#/, '') || '/').split('?');
    if (!STATE.user && h !== '/login') { location.hash = '#/login'; return; }
    if (h === '/login') return STATE.user ? (location.hash = '#/') : viewLogin();
    try {
      if (h === '/') await viewList();
      else if (h === '/semakan') await viewReview();
      else if (h === '/baru') await viewEditor(null);
      else if (h.startsWith('/edit/')) await viewEditor(h.slice(6));
      else if (h === '/import') viewImport();
      else if (h === '/tetapan') await viewSettings(query);
      else location.hash = '#/';
    } catch (e) { toast(e.message, true); }
    window.scrollTo(0, 0);
  }

  async function boot(fromLogin) {
    try {
      const r = await fetch('/api/admin/me', { credentials: 'same-origin' });
      if (r.ok) {
        const d = await r.json();
        Object.assign(STATE, { user: d.user, categories: d.categories, config: d.config });
        await loadItems().catch(() => {});
      }
    } catch {}
    if (!fromLogin) route();
  }
  window.addEventListener('hashchange', route);
  boot();
})();
