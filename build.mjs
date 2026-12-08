// Zero-dependency static build: node build.mjs  ->  dist/
import { mkdirSync, writeFileSync, readFileSync, cpSync, rmSync } from 'node:fs';
import { SITE, LANGS } from './src/content.mjs';

const OUT = 'dist';
const today = new Date().toISOString().slice(0, 10);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const abs = (p) => SITE.url + p;

const ICONS = {
  youth: '<path d="M16 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm13 9v-1a4 4 0 0 0-3-3.9M16 4.1a3 3 0 0 1 0 5.8"/>',
  data: '<path d="M3 3v18h18M7 15l4-4 3 3 6-6"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5v14Zm0 0A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
  net: '<circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="18" r="2.5"/><circle cx="19" cy="18" r="2.5"/><path d="M12 7.5v4M12 11.5l-5.5 4.5M12 11.5l5.5 4.5"/>',
};
const icon = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k]}</svg>`;

function jsonLd(code, L) {
  const page = abs(L.path);
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        '@id': SITE.url + '/#person',
        name: SITE.fullName,
        alternateName: [SITE.name, 'Sukri Omar', 'Mohamed Sukri bin Omar', SITE.nativeName],
        honorificPrefix: 'Ustaz',
        birthDate: SITE.birthDate,
        birthPlace: { '@type': 'Place', name: 'Beserah, Kuantan, Pahang, Malaysia' },
        nationality: { '@type': 'Country', name: 'Malaysia' },
        jobTitle: L.jobTitle,
        description: L.description,
        image: abs(SITE.images.hero + '.jpg'),
        url: SITE.url + '/',
        sameAs: [SITE.officialSite],
        knowsLanguage: ['ms', 'en', 'ar'],
        alumniOf: [
          { '@type': 'CollegeOrUniversity', name: 'Universiti Teknologi Malaysia' },
          { '@type': 'CollegeOrUniversity', name: 'Universitas Ibnu Chaldun' },
        ],
        memberOf: [
          { '@type': 'PoliticalParty', name: 'Parti Islam Se-Malaysia (PAS)' },
          { '@type': 'Organization', name: 'Dewan Pemuda PAS Negeri Selangor', url: SITE.orgSite },
          { '@type': 'Organization', name: 'Perikatan Nasional' },
        ],
      },
      {
        '@type': 'WebSite',
        '@id': SITE.url + '/#website',
        url: SITE.url + '/',
        name: SITE.name,
        inLanguage: ['ms-MY', 'en-MY'],
        about: { '@id': SITE.url + '/#person' },
      },
      {
        '@type': 'ProfilePage',
        '@id': page + '#page',
        url: page,
        name: L.title,
        inLanguage: L.htmlLang,
        isPartOf: { '@id': SITE.url + '/#website' },
        mainEntity: { '@id': SITE.url + '/#person' },
        dateModified: today,
      },
    ],
  });
}

function render(code) {
  const L = LANGS[code];
  const other = code === 'ms' ? 'en' : 'ms';
  const O = LANGS[other];
  const N = L.nav;
  const pic = (base, alt, w, h, eager) => `<picture>
          <source srcset="${base}.webp" type="image/webp">
          <img src="${base}.jpg" alt="${esc(alt)}" width="${w}" height="${h}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">
        </picture>`;

  return `<!DOCTYPE html>
<html lang="${L.htmlLang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(L.title)}</title>
<meta name="description" content="${esc(L.description)}">
<meta name="keywords" content="${esc(L.keywords)}">
<meta name="author" content="${esc(SITE.fullName)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="theme-color" content="#071121">
<link rel="canonical" href="${abs(L.path)}">
<link rel="alternate" hreflang="${L.htmlLang.slice(0, 2)}" href="${abs(L.path)}">
<link rel="alternate" hreflang="${O.htmlLang.slice(0, 2)}" href="${abs(O.path)}">
<link rel="alternate" hreflang="x-default" href="${abs('/')}">
<meta property="og:type" content="profile">
<meta property="og:site_name" content="${esc(SITE.name)}">
<meta property="og:title" content="${esc(L.title)}">
<meta property="og:description" content="${esc(L.description)}">
<meta property="og:url" content="${abs(L.path)}">
<meta property="og:image" content="${abs(SITE.images.og)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="${L.ogLocale}">
<meta property="og:locale:alternate" content="${O.ogLocale}">
<meta property="profile:first_name" content="Mohamed Sukri">
<meta property="profile:last_name" content="Omar">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(L.title)}">
<meta name="twitter:description" content="${esc(L.description)}">
<meta name="twitter:image" content="${abs(SITE.images.og)}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${SITE.images.avatar}">
<link rel="manifest" href="/site.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="preload" as="image" href="${SITE.images.hero}.webp" type="image/webp">
<link rel="stylesheet" href="/styles.css">
<link rel="stylesheet" href="/news.css">
<link rel="alternate" type="application/rss+xml" title="Berita Ustaz Sukri Omar" href="${SITE.url}/berita/feed.xml">
<script type="application/ld+json">${jsonLd(code, L)}</script>
</head>
<body>
<a class="skip" href="#main">${code === 'ms' ? 'Langkau ke kandungan' : 'Skip to content'}</a>
<header class="top">
  <div class="wrap">
    <a class="brand" href="${L.path}" aria-label="${esc(SITE.name)}">
      <span class="mk">SO</span>
      <span>Sukri Omar<small>${code === 'ms' ? 'Pemuda PAS Selangor' : 'Selangor PAS Youth'}</small></span>
    </a>
    <nav id="nav" aria-label="${code === 'ms' ? 'Navigasi utama' : 'Main navigation'}">
      <ul>
        <li><a href="#profil">${N.about}</a></li>
        <li><a href="#perjalanan">${N.journey}</a></li>
        <li><a href="#akademik">${N.education}</a></li>
        <li><a href="#agenda">${N.vision}</a></li>
        <li><a href="/berita">${N.news}</a></li>
        <li><a href="#hubungi">${N.contact}</a></li>
      </ul>
    </nav>
    <div class="actions">
      <div class="lang" role="group" aria-label="Bahasa / Language">
        ${code === 'ms' ? `<span aria-current="true">BM</span><a href="/en/" hreflang="en" lang="en" title="${esc(L.switchTitle)}" data-lang="en">EN</a>`
                        : `<a href="/" hreflang="ms" lang="ms" title="${esc(L.switchTitle)}" data-lang="ms">BM</a><span aria-current="true">EN</span>`}
      </div>
      <button class="menu-btn" aria-controls="nav" aria-expanded="false" aria-label="Menu">☰</button>
    </div>
  </div>
</header>

<main id="main">
  <section class="hero grid-bg">
    <div class="wrap">
      <div>
        <span class="eyebrow">${L.hero.eyebrow}</span>
        <h1><span class="n">Ustaz Mohamed Sukri Omar</span>${L.hero.title1}<br><span class="g">${L.hero.title2}</span></h1>
        <p class="lead">${L.hero.lead}</p>
        <div class="btns">
          <a class="btn p" href="#profil">${L.hero.cta1} →</a>
          <a class="btn s" href="#hubungi">${L.hero.cta2}</a>
        </div>
      </div>
      <div class="portrait">
        <div class="frame">
        ${pic(SITE.images.hero, L.heroAlt, 960, 1091, true)}
        </div>
        <div class="chip a"><i></i>${code === 'ms' ? 'Ketua Pemuda PAS Selangor' : 'Selangor PAS Youth Chief'}</div>
        <div class="chip b">${L.hero.badge}</div>
      </div>
    </div>
  </section>

  <div class="stats">
    <ul class="wrap">
      ${L.stats.map((s) => `<li><b>${s.n}</b><span>${s.l}</span></li>`).join('\n      ')}
    </ul>
  </div>

  <section class="s" id="profil">
    <div class="wrap">
      <p class="kicker">${L.about.kicker}</p>
      <h2>${L.about.title}</h2>
      <div class="about">
        <div class="reveal">${L.about.p.map((p) => `<p>${p}</p>`).join('')}</div>
        <dl class="facts reveal">
          ${L.about.facts.map((f) => `<div><dt>${f.k}</dt><dd>${f.v}</dd></div>`).join('\n          ')}
        </dl>
      </div>
    </div>
  </section>

  <section class="s grid-bg" id="perjalanan" style="background:var(--bg2)">
    <div class="wrap">
      <p class="kicker">${L.journey.kicker}</p>
      <h2>${L.journey.title}</h2>
      <ol class="tl">
        ${L.journey.items.map((i) => `<li class="reveal"><span class="y">${i.y}</span><div><h3>${i.t}</h3><p>${i.d}</p></div></li>`).join('\n        ')}
      </ol>
    </div>
  </section>

  <section class="s" id="akademik">
    <div class="wrap">
      <p class="kicker">${L.education.kicker}</p>
      <h2>${L.education.title}</h2>
      <div class="edu">
        ${L.education.items.map((e, n) => `<article class="reveal"><span class="ix">0${n + 1}</span>${e.now ? `<span class="now">${code === 'ms' ? 'Sedang' : 'Ongoing'}</span>` : ''}<h3>${e.t}</h3><p>${e.p}</p></article>`).join('\n        ')}
      </div>
    </div>
  </section>

  <section class="s" id="agenda" style="padding-top:0">
    <div class="wrap">
      <p class="kicker">${L.vision.kicker}</p>
      <h2>${L.vision.title}</h2>
      <div class="vis">
        ${L.vision.items.map((v) => `<article class="reveal">${icon(v.i)}<h3>${v.t}</h3><p>${v.d}</p></article>`).join('\n        ')}
      </div>
    </div>
  </section>

  <section class="s" style="padding-top:0">
    <div class="wrap">
      <div class="voice reveal">
        ${pic(SITE.images.speaking, L.voice.alt, 1200, 840, false)}
        <div class="tx">
          <p class="kicker">${L.voice.kicker}</p>
          <h2>${L.voice.title}</h2>
          <p>${L.voice.p}</p>
        </div>
      </div>
    </div>
  </section>

  <section class="s" id="berita-terkini" hidden>
    <div class="wrap">
      <div class="latest-head">
        <div><p class="kicker">${L.news.kicker}</p><h2>${L.news.title}</h2></div>
        <a class="btn s" href="/berita">${L.news.all}</a>
      </div>
      <div class="ngrid" id="latest"></div>
    </div>
  </section>

  <section class="s contact grid-bg" id="hubungi" style="background:var(--bg2)">
    <div class="wrap">
      <p class="kicker">${L.contact.kicker}</p>
      <h2>${L.contact.title}</h2>
      <p class="sub">${L.contact.p}</p>
      <div class="links">
        <a href="${SITE.officialSite}" rel="me noopener" target="_blank"><small>${L.contact.l1}</small><b>ustazsukriomar.com ↗</b></a>
        <a href="${SITE.orgSite}" rel="noopener" target="_blank"><small>${L.contact.l2}</small><b>pemudapasselangor.com ↗</b></a>
      </div>
    </div>
  </section>
</main>

<footer>
  <div class="wrap">
    <span>© ${new Date().getFullYear()} ${SITE.fullName}. ${L.footer}</span>
    <span>sukriomar.pemudapasselangor.com</span>
  </div>
</footer>

<script>
(function(){
  var b=document.querySelector('.menu-btn'),n=document.getElementById('nav');
  b.addEventListener('click',function(){var o=n.classList.toggle('open');b.setAttribute('aria-expanded',o)});
  n.addEventListener('click',function(e){if(e.target.tagName==='A'){n.classList.remove('open');b.setAttribute('aria-expanded',false)}});
  document.querySelectorAll('[data-lang]').forEach(function(a){a.addEventListener('click',function(){try{localStorage.setItem('lang',a.dataset.lang)}catch(e){}})});
  fetch('/api/latest?n=3').then(function(r){return r.ok?r.json():[]}).then(function(items){
    if(!items.length)return;
    var esc=function(s){return String(s||'').replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
    document.getElementById('latest').innerHTML=items.map(function(a){return '<article class="ncard"><a class="nimg" href="/berita/'+esc(a.slug)+'">'+(a.cover?'<img src="'+esc(a.cover)+'" alt="'+esc(a.coverAlt||a.title)+'" loading="lazy">':'<span class="ph">SO</span>')+'</a><div class="nbody"><span class="ncat">'+esc(a.category)+'</span><h3><a href="/berita/'+esc(a.slug)+'">'+esc(a.title)+'</a></h3><p>'+esc(a.excerpt)+'</p><div class="nmeta">'+new Date(a.publishedAt).toLocaleDateString('${code === 'ms' ? 'ms-MY' : 'en-MY'}',{day:'numeric',month:'long',year:'numeric'})+' · '+Math.max(1,Math.round((a.words||0)/200))+' ${L.news.read}</div></div></article>'}).join('');
    document.getElementById('berita-terkini').hidden=false;
  }).catch(function(){});
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.12});
    document.querySelectorAll('.reveal').forEach(function(el){io.observe(el)});
  } else document.querySelectorAll('.reveal').forEach(function(el){el.classList.add('in')});
})();
</script>
</body>
</html>
`;
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT + '/en', { recursive: true });
cpSync('public', OUT, { recursive: true });
cpSync('src/styles.css', OUT + '/styles.css');
writeFileSync(OUT + '/index.html', render('ms'));
writeFileSync(OUT + '/en/index.html', render('en'));

writeFileSync(OUT + '/robots.txt', `User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\nDisallow: /berita/pratonton/\n\nSitemap: ${abs('/sitemap.xml')}\nSitemap: ${abs('/sitemap-news.xml')}\n`);
console.log('Built ->', OUT);
