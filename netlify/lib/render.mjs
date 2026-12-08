import { slugify, CATEGORIES } from './store.mjs';

export const SITE_URL = 'https://sukriomar.pemudapasselangor.com';
const SITE_NAME = 'Ustaz Sukri Omar';
const PUBLISHER_LOGO = SITE_URL + '/images/avatar-512.jpg';
const DEFAULT_OG = SITE_URL + '/images/og-sukri-omar.jpg';

export const esc = (s) =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const abs = (u) => (!u ? '' : u.startsWith('http') ? u : SITE_URL + u);

const BULAN = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'];
export function tarikh(iso) {
  const d = new Date(iso);
  // Display in Malaysia time
  const m = new Date(d.getTime() + 8 * 3600e3);
  return `${m.getUTCDate()} ${BULAN[m.getUTCMonth()]} ${m.getUTCFullYear()}`;
}
const readMins = (words) => Math.max(1, Math.round((words || 0) / 200));
export const tagUrl = (t) => `/berita/tag/${slugify(t)}`;
export const catUrl = (c) => `/berita/kategori/${slugify(c)}`;

function layout({ title, description, canonical, image, type = 'website', jsonld = [], body, noindex = false, lang = 'ms', extraHead = '' }) {
  return `<!DOCTYPE html>
<html lang="${lang === 'en' ? 'en-MY' : 'ms-MY'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="${noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1'}">
<meta name="theme-color" content="#071121">
${canonical ? `<link rel="canonical" href="${esc(canonical)}">` : ''}
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="${SITE_NAME}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
${canonical ? `<meta property="og:url" content="${esc(canonical)}">` : ''}
<meta property="og:image" content="${esc(abs(image) || DEFAULT_OG)}">
<meta property="og:locale" content="${lang === 'en' ? 'en_MY' : 'ms_MY'}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${esc(abs(image) || DEFAULT_OG)}">
${extraHead}
<link rel="alternate" type="application/rss+xml" title="Berita ${SITE_NAME}" href="${SITE_URL}/berita/feed.xml">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Source+Serif+4:opsz,wght@8..60,400;8..60,600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/styles.css">
<link rel="stylesheet" href="/news.css">
${jsonld.map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, '\\u003c')}</script>`).join('\n')}
</head>
<body>
<a class="skip" href="#main">Langkau ke kandungan</a>
<header class="top">
  <div class="wrap">
    <a class="brand" href="/" aria-label="${SITE_NAME}"><span class="mk">SO</span><span>Sukri Omar<small>Pemuda PAS Selangor</small></span></a>
    <nav id="nav" aria-label="Navigasi utama">
      <ul>
        <li><a href="/#profil">Profil</a></li>
        <li><a href="/#perjalanan">Perjalanan</a></li>
        <li><a href="/berita" aria-current="page">Berita</a></li>
        <li><a href="/#hubungi">Hubungi</a></li>
      </ul>
    </nav>
    <div class="actions">
      <div class="lang" role="group" aria-label="Bahasa / Language"><span aria-current="true">BM</span><a href="/en/" hreflang="en" lang="en">EN</a></div>
      <button class="menu-btn" aria-controls="nav" aria-expanded="false" aria-label="Menu">☰</button>
    </div>
  </div>
</header>
<main id="main">
${body}
</main>
<footer>
  <div class="wrap">
    <span>© ${new Date().getFullYear()} Mohamed Sukri Omar. Hak cipta terpelihara.</span>
    <span><a href="/berita">Berita</a> · <a href="/berita/feed.xml">RSS</a> · <a href="/">sukriomar.pemudapasselangor.com</a></span>
  </div>
</footer>
<script>
(function(){var b=document.querySelector('.menu-btn'),n=document.getElementById('nav');b.addEventListener('click',function(){var o=n.classList.toggle('open');b.setAttribute('aria-expanded',o)});
document.querySelectorAll('[data-copy]').forEach(function(x){x.addEventListener('click',function(e){e.preventDefault();navigator.clipboard&&navigator.clipboard.writeText(x.dataset.copy).then(function(){x.textContent='Pautan disalin ✓'})})});})();
</script>
</body>
</html>`;
}

function card(s, big = false) {
  return `<article class="ncard${big ? ' big' : ''}">
  <a href="/berita/${esc(s.slug)}" class="nimg">${s.cover ? `<img src="${esc(s.cover)}" alt="${esc(s.coverAlt || s.title)}" loading="${big ? 'eager' : 'lazy'}" decoding="async">` : '<span class="ph">SO</span>'}</a>
  <div class="nbody">
    <a class="ncat" href="${catUrl(s.category || 'Berita')}">${esc(s.category || 'Berita')}</a>
    <h${big ? 2 : 3}><a href="/berita/${esc(s.slug)}">${esc(s.title)}</a></h${big ? 2 : 3}>
    ${big || s.excerpt ? `<p>${esc(s.excerpt)}</p>` : ''}
    <div class="nmeta"><time datetime="${esc(s.publishedAt)}">${tarikh(s.publishedAt)}</time> · ${readMins(s.words)} min bacaan</div>
  </div>
</article>`;
}

const breadcrumbLd = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: SITE_URL + it.url })),
});

export function renderList({ items, page, perPage = 12, heading, sub, basePath, canonicalPath, crumbs, allCats = true }) {
  const total = items.length;
  const pages = Math.max(1, Math.ceil(total / perPage));
  const slice = items.slice((page - 1) * perPage, page * perPage);
  const [first, ...rest] = slice;
  const isMain = basePath === '/berita';
  const pageQ = (p) => (p === 1 ? basePath : `${basePath}?halaman=${p}`);
  const canonical = SITE_URL + (page > 1 ? pageQ(page) : canonicalPath || basePath);

  const body = `
<section class="nhead grid-bg">
  <div class="wrap">
    <nav class="crumbs" aria-label="Breadcrumb">${crumbs.map((c, i) => (i < crumbs.length - 1 ? `<a href="${c.url}">${esc(c.name)}</a><span>/</span>` : `<span aria-current="page">${esc(c.name)}</span>`)).join('')}</nav>
    <h1>${esc(heading)}</h1>
    <p class="sub">${esc(sub)}</p>
    ${allCats ? `<div class="chips">${['Semua', ...CATEGORIES].map((c) => (c === 'Semua' ? `<a href="/berita"${isMain ? ' class="on"' : ''}>Semua</a>` : `<a href="${catUrl(c)}"${basePath === catUrl(c) ? ' class="on"' : ''}>${esc(c)}</a>`)).join('')}</div>` : ''}
  </div>
</section>
<section class="wrap nlist">
  ${!first ? '<p class="empty">Tiada artikel buat masa ini. Sila kembali semula.</p>' : ''}
  ${first && page === 1 ? card(first, true) : first ? card(first) : ''}
  <div class="ngrid">${rest.map((s) => card(s)).join('')}</div>
  ${pages > 1 ? `<nav class="pager" aria-label="Halaman">${page > 1 ? `<a rel="prev" href="${pageQ(page - 1)}">← Sebelum</a>` : '<span></span>'}<span>Halaman ${page} / ${pages}</span>${page < pages ? `<a rel="next" href="${pageQ(page + 1)}">Seterusnya →</a>` : '<span></span>'}</nav>` : ''}
</section>`;

  return layout({
    title: page > 1 ? `${heading} — Halaman ${page} | ${SITE_NAME}` : `${heading} | ${SITE_NAME}`,
    description: sub,
    canonical,
    extraHead: `${page > 1 ? `<link rel="prev" href="${SITE_URL + pageQ(page - 1)}">` : ''}${page < pages ? `<link rel="next" href="${SITE_URL + pageQ(page + 1)}">` : ''}`,
    jsonld: [
      breadcrumbLd(crumbs),
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: heading,
        url: canonical,
        inLanguage: 'ms-MY',
        isPartOf: { '@id': SITE_URL + '/#website' },
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: slice.map((s, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE_URL}/berita/${s.slug}` })),
        },
      },
    ],
    body,
  });
}

export function renderArticle(a, related = [], { preview = false } = {}) {
  const url = `${SITE_URL}/berita/${a.slug}`;
  const seoTitle = a.seo?.title || a.title;
  const desc = a.seo?.description || a.excerpt || '';
  const canonical = a.seo?.canonical || url;
  const img = a.cover?.url ? abs(a.cover.url) : DEFAULT_OG;
  const shareText = encodeURIComponent(a.title + ' ' + url);
  const crumbs = [
    { name: 'Utama', url: '/' },
    { name: 'Berita', url: '/berita' },
    { name: a.category || 'Berita', url: catUrl(a.category || 'Berita') },
  ];

  const ld = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    headline: a.title.slice(0, 110),
    description: desc,
    image: [img],
    datePublished: a.publishedAt,
    dateModified: a.updatedAt || a.publishedAt,
    inLanguage: a.lang === 'en' ? 'en-MY' : 'ms-MY',
    articleSection: a.category || 'Berita',
    keywords: (a.tags || []).join(', '),
    wordCount: a.words || undefined,
    author: [{ '@type': 'Person', name: a.author || 'Pasukan Media Ustaz Sukri Omar', url: SITE_URL + '/' }],
    publisher: { '@type': 'Organization', name: SITE_NAME, logo: { '@type': 'ImageObject', url: PUBLISHER_LOGO } },
    about: { '@id': SITE_URL + '/#person' },
  };

  const body = `
${preview ? '<div class="preview-bar">PRATONTON — artikel ini belum diterbitkan dan tidak diindeks.</div>' : ''}
<article class="post" itemscope itemtype="https://schema.org/NewsArticle">
  <header class="wrap post-head">
    <nav class="crumbs" aria-label="Breadcrumb">${crumbs.map((c) => `<a href="${c.url}">${esc(c.name)}</a><span>/</span>`).join('')}<span aria-current="page">Artikel</span></nav>
    <a class="ncat" href="${catUrl(a.category || 'Berita')}">${esc(a.category || 'Berita')}</a>
    <h1 itemprop="headline">${esc(a.title)}</h1>
    ${a.excerpt ? `<p class="dek">${esc(a.excerpt)}</p>` : ''}
    <div class="byline">
      <img src="/images/avatar-512.jpg" alt="" width="40" height="40">
      <div><b itemprop="author">${esc(a.author || 'Pasukan Media Ustaz Sukri Omar')}</b>
      <span><time itemprop="datePublished" datetime="${esc(a.publishedAt || '')}">${a.publishedAt ? tarikh(a.publishedAt) : 'Belum diterbitkan'}</time> · ${readMins(a.words)} min bacaan${a.updatedAt && a.publishedAt && new Date(a.updatedAt) - new Date(a.publishedAt) > 864e5 ? ` · Dikemas kini ${tarikh(a.updatedAt)}` : ''}</span></div>
    </div>
  </header>
  ${a.cover?.url ? `<figure class="wrap post-cover"><img src="${esc(a.cover.url)}" alt="${esc(a.cover.alt || a.title)}" fetchpriority="high" itemprop="image">${a.cover.caption ? `<figcaption>${esc(a.cover.caption)}</figcaption>` : ''}</figure>` : ''}
  <div class="wrap post-grid">
    <aside class="share" aria-label="Kongsi">
      <span>Kongsi</span>
      <a href="https://wa.me/?text=${shareText}" target="_blank" rel="noopener" aria-label="Kongsi ke WhatsApp">WA</a>
      <a href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}" target="_blank" rel="noopener" aria-label="Kongsi ke Facebook">FB</a>
      <a href="https://x.com/intent/post?text=${shareText}" target="_blank" rel="noopener" aria-label="Kongsi ke X">X</a>
      <a href="https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(a.title)}" target="_blank" rel="noopener" aria-label="Kongsi ke Telegram">TG</a>
      <a href="#" data-copy="${esc(url)}" aria-label="Salin pautan">🔗</a>
    </aside>
    <div class="prose" itemprop="articleBody">${a.body || ''}</div>
  </div>
  <footer class="wrap post-foot">
    ${(a.tags || []).length ? `<div class="tags"><span>Tag:</span>${a.tags.map((t) => `<a href="${tagUrl(t)}" rel="tag">#${esc(t)}</a>`).join('')}</div>` : ''}
    ${a.source?.type === 'facebook' && a.source.url ? `<p class="src">Sumber asal: <a href="${esc(a.source.url)}" target="_blank" rel="noopener nofollow">hantaran Facebook Dewan Pemuda PAS Negeri Selangor</a></p>` : ''}
    <div class="authorbox">
      <img src="/images/avatar-512.jpg" alt="Ustaz Sukri Omar" width="72" height="72" loading="lazy">
      <div><b>Ustaz Mohamed Sukri Omar</b><p>Ketua Dewan Pemuda PAS Negeri Selangor dan Yang Dipertua PAS Kawasan Shah Alam.</p><a href="/#profil">Kenali beliau →</a></div>
    </div>
  </footer>
</article>
${related.length ? `<section class="wrap related"><h2>Berita berkaitan</h2><div class="ngrid">${related.map((s) => card(s)).join('')}</div></section>` : ''}`;

  return layout({
    title: `${seoTitle} | ${SITE_NAME}`,
    description: desc,
    canonical: preview ? '' : canonical,
    image: img,
    type: 'article',
    noindex: preview || !!a.seo?.noindex,
    lang: a.lang,
    extraHead: [
      a.publishedAt ? `<meta property="article:published_time" content="${esc(a.publishedAt)}">` : '',
      a.updatedAt ? `<meta property="article:modified_time" content="${esc(a.updatedAt)}">` : '',
      `<meta property="article:section" content="${esc(a.category || 'Berita')}">`,
      ...(a.tags || []).map((t) => `<meta property="article:tag" content="${esc(t)}">`),
      a.seo?.focusKeyword ? `<meta name="keywords" content="${esc([a.seo.focusKeyword, ...(a.tags || [])].join(', '))}">` : '',
      a.cover?.url ? `<link rel="preload" as="image" href="${esc(a.cover.url)}">` : '',
    ].join('\n'),
    jsonld: preview ? [] : [ld, breadcrumbLd([...crumbs, { name: a.title, url: `/berita/${a.slug}` }])],
    body,
  });
}

export function renderNotFound() {
  return layout({
    title: `Artikel tidak ditemui | ${SITE_NAME}`,
    description: 'Artikel yang anda cari tidak wujud atau telah dialih keluar.',
    noindex: true,
    body: `<section class="wrap" style="padding:120px 24px;text-align:center"><p class="kicker">404</p><h1 style="font-size:40px">Artikel tidak ditemui</h1><p class="sub" style="margin:16px auto">Artikel ini mungkin telah dialih keluar.</p><p class="btns" style="justify-content:center"><a class="btn p" href="/berita">Semua berita</a></p></section>`,
  });
}

const xmlEsc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

export function renderRss(items) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
<channel>
  <title>Berita — ${SITE_NAME}</title>
  <link>${SITE_URL}/berita</link>
  <atom:link href="${SITE_URL}/berita/feed.xml" rel="self" type="application/rss+xml"/>
  <description>Berita dan artikel terkini Ustaz Mohamed Sukri Omar, Ketua Dewan Pemuda PAS Negeri Selangor.</description>
  <language>ms-my</language>
  ${items[0] ? `<lastBuildDate>${new Date(items[0].publishedAt).toUTCString()}</lastBuildDate>` : ''}
${items.slice(0, 30).map((s) => `  <item>
    <title>${xmlEsc(s.title)}</title>
    <link>${SITE_URL}/berita/${s.slug}</link>
    <guid isPermaLink="true">${SITE_URL}/berita/${s.slug}</guid>
    <pubDate>${new Date(s.publishedAt).toUTCString()}</pubDate>
    <category>${xmlEsc(s.category || 'Berita')}</category>
    <description>${xmlEsc(s.excerpt)}</description>
    ${s.cover ? `<media:content url="${xmlEsc(abs(s.cover))}" medium="image"/>` : ''}
  </item>`).join('\n')}
</channel>
</rss>`;
}

export function renderSitemap(items) {
  const alt = `
    <xhtml:link rel="alternate" hreflang="ms" href="${SITE_URL}/"/>
    <xhtml:link rel="alternate" hreflang="en" href="${SITE_URL}/en/"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE_URL}/"/>`;
  const last = items[0]?.publishedAt || new Date().toISOString();
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url><loc>${SITE_URL}/</loc><lastmod>${last.slice(0, 10)}</lastmod><priority>1.0</priority>${alt}
    <image:image><image:loc>${SITE_URL}/images/sukri-omar-hero.jpg</image:loc></image:image></url>
  <url><loc>${SITE_URL}/en/</loc><lastmod>${last.slice(0, 10)}</lastmod><priority>0.9</priority>${alt}</url>
  <url><loc>${SITE_URL}/berita</loc><lastmod>${last}</lastmod><changefreq>daily</changefreq><priority>0.9</priority></url>
${items.map((s) => `  <url><loc>${SITE_URL}/berita/${s.slug}</loc><lastmod>${s.updatedAt || s.publishedAt}</lastmod><priority>0.7</priority>${s.cover ? `
    <image:image><image:loc>${xmlEsc(abs(s.cover))}</image:loc></image:image>` : ''}</url>`).join('\n')}
</urlset>`;
}

export function renderNewsSitemap(items) {
  const cutoff = Date.now() - 2 * 864e5;
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${items.filter((s) => new Date(s.publishedAt).getTime() >= cutoff).map((s) => `  <url><loc>${SITE_URL}/berita/${s.slug}</loc>
    <news:news><news:publication><news:name>${SITE_NAME}</news:name><news:language>ms</news:language></news:publication>
    <news:publication_date>${s.publishedAt}</news:publication_date><news:title>${xmlEsc(s.title)}</news:title></news:news></url>`).join('\n')}
</urlset>`;
}
