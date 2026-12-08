# sukriomar.pemudapasselangor.com

Bilingual (BM / EN) personal branding site for Ustaz Mohamed Sukri Omar.

- `src/content.mjs` — all text, both languages (edit here)
- `src/styles.css` — design
- `public/` — images, favicon, manifest, 404
- `build.mjs` — zero-dependency build → `dist/` (BM at `/`, EN at `/en/`, plus `sitemap.xml`, `robots.txt`)

Build locally: `node build.mjs`. Netlify runs it automatically (see `netlify.toml`).

To swap the hero photo, replace `public/images/sukri-omar-hero.webp` and `.jpg` (960×1091, portrait).
