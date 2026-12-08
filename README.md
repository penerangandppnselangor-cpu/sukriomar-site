# sukriomar.pemudapasselangor.com

Bilingual (BM / EN) personal branding site for Ustaz Mohamed Sukri Omar, with a news section (`/berita`) and an editorial admin (`/admin`).

## Structure
- `src/content.mjs`, `src/styles.css`, `build.mjs` — the profile site (BM at `/`, EN at `/en/`), built to `dist/`
- `public/` — images, `news.css`, the admin app (`public/admin/`)
- `netlify/functions/public.mjs` — server-rendered news pages, tag/category pages, RSS, `sitemap.xml`, `sitemap-news.xml`, `/media/*`, `/api/latest`
- `netlify/functions/admin-api.mjs` — admin API: login, articles CRUD, approve, media upload, Facebook fetch, import
- `netlify/edge-functions/ai-rewrite.mjs` — streams a Claude rewrite of a Facebook post into a news report
- Storage: Netlify Blobs (stores `berita` and `media`) — no external database

## Environment variables (Netlify → Site configuration → Environment variables)
| Name | Required | Purpose |
|---|---|---|
| `ADMIN_PASSWORD` | yes | Admin login (user `admin`) |
| `ADMIN_USERS` | optional | Several editors: `nama:katalaluan,nama2:katalaluan2` |
| `SESSION_SECRET` | recommended | Signs admin session cookies |
| `ANTHROPIC_API_KEY` | for AI | Claude API key (console.anthropic.com) |
| `FB_PAGE_ID` | for Facebook | Page ID of Dewan Pemuda PAS Negeri Selangor |
| `FB_PAGE_TOKEN` | for Facebook | Long-lived Page access token (`pages_read_engagement`, `pages_read_user_content`) |
| `FB_KEYWORDS` | optional | Comma-separated filter; default matches "Sukri Omar", "Ustaz Sukri", "USO", … |
| `FB_GRAPH_VERSION` | optional | Default `v23.0` |

## Editorial workflow
1. Admin → **Import Facebook + AI** → "Tarik & tulis semula 5 hantaran terkini".
2. Each post is rewritten as a news report (headline, dek, body, category, tags, SEO title, meta description, focus keyword) and saved as **Menunggu Semakan**.
3. Admin → **Semakan**: compare with the original post, then **Lulus & Terbit** (goes live immediately) or **Padam** (never re-imported).
