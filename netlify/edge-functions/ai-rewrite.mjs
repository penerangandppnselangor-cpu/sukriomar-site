// Rewrites a Facebook post (or pasted text) into a news report with Claude.
// Runs as an Edge Function so the response can stream for longer than a normal
// function's 30 s limit. Streams NDJSON lines to the admin UI:
//   {"t":"delta","v":"..."}  partial JSON text
//   {"t":"ping"}              keep-alive while the model is thinking
//   {"t":"done","stop":"end_turn"} | {"t":"error","error":"..."}
import Anthropic from '@anthropic-ai/sdk';
import { env, requireAdmin, json } from '../lib/auth.mjs';
import { CATEGORIES } from '../lib/categories.mjs';

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['title', 'slug', 'excerpt', 'body_html', 'category', 'tags', 'seo_title', 'meta_description', 'focus_keyword', 'image_alt', 'editor_notes'],
  properties: {
    title: { type: 'string', description: 'News headline, 50-90 characters, active voice.' },
    slug: { type: 'string', description: 'URL slug: lowercase words joined by hyphens, max 8 words, no stop words.' },
    excerpt: { type: 'string', description: 'Standfirst / dek, one or two sentences, max 220 characters.' },
    body_html: { type: 'string', description: 'Article body as HTML using only <p>, <h2>, <h3>, <blockquote>, <ul>, <li>, <strong>, <em>.' },
    category: { type: 'string', enum: CATEGORIES },
    tags: { type: 'array', items: { type: 'string' }, description: '3 to 6 short topic tags, Title Case, no # sign.' },
    seo_title: { type: 'string', description: 'SEO title, max 60 characters, contains the focus keyword.' },
    meta_description: { type: 'string', description: 'Meta description, 140-160 characters, contains the focus keyword.' },
    focus_keyword: { type: 'string', description: 'The main search phrase this article should rank for, 2-4 words.' },
    image_alt: { type: 'string', description: 'Alt text for the post photo, describing the likely scene in under 120 characters.' },
    editor_notes: { type: 'string', description: 'Short note to the human editor: anything unclear, unverified or worth checking before publishing. Empty string if none.' },
  },
};

const SYSTEM = `You are the senior news editor for the official website of Ustaz Mohamed Sukri Omar, Chief of the Selangor PAS Youth Wing (Ketua Dewan Pemuda PAS Negeri Selangor) and Head of PAS Shah Alam Division.

You receive a social-media post published by the Selangor PAS Youth Facebook page. Rewrite it as a professional news report for the website.

Rules:
- Write in standard Bahasa Melayu (Malaysian), formal news register, unless the source post is clearly in English — then write in English.
- Third person, journalistic. Refer to him as "Ustaz Mohamed Sukri Omar" on first mention, then "Sukri" or "beliau".
- Inverted pyramid: lead paragraph answers who, what, when, where; then context and detail.
- Use ONLY facts in the post. Never invent names, numbers, dates, places or quotes. If the post has his words, you may present them as a direct quote in <blockquote> or quotation marks; otherwise paraphrase with "menurut beliau" / "katanya".
- Length: about 1.5–3× the source, between 200 and 650 words. Do not pad with generic filler.
- Use 1–3 <h2> subheadings only when the article is longer than ~350 words.
- Strip hashtags, emojis and calls to "share" from the body; turn meaningful hashtags into tags instead.
- Neutral, credible tone suitable for Google News. No sensational wording.
- The focus keyword must appear in the title or SEO title, the meta description and the first paragraph.`;

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'POST sahaja' }, 405);
  const s = await requireAdmin(req);
  if (s instanceof Response) return s;

  const apiKey = env('ANTHROPIC_API_KEY');
  if (!apiKey) return json({ error: 'ANTHROPIC_API_KEY belum ditetapkan dalam Netlify.' }, 500);

  const { text = '', url = '', date = '', instructions = '' } = await req.json().catch(() => ({}));
  if (String(text).trim().length < 40) return json({ error: 'Teks sumber terlalu pendek.' }, 400);

  const userMsg = [
    date && `Tarikh hantaran: ${date}`,
    url && `Pautan hantaran: ${url}`,
    instructions && `Arahan tambahan editor: ${String(instructions).slice(0, 1000)}`,
    `Hantaran sumber:\n"""\n${String(text).slice(0, 15000)}\n"""`,
  ].filter(Boolean).join('\n\n');

  const client = new Anthropic({ apiKey });
  const enc = new TextEncoder();

  const body = new ReadableStream({
    async start(controller) {
      const send = (o) => controller.enqueue(enc.encode(JSON.stringify(o) + '\n'));
      try {
        const stream = client.beta.messages.stream({
          model: 'claude-opus-5-5',
          max_tokens: 16000,
          betas: ['server-side-fallback-2026-07-01'],
          fallbacks: 'default',
          output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMA } },
          system: SYSTEM,
          messages: [{ role: 'user', content: userMsg }],
        });
        let lastPing = 0;
        for await (const ev of stream) {
          if (ev.type === 'content_block_delta' && ev.delta.type === 'text_delta') {
            send({ t: 'delta', v: ev.delta.text });
          } else if (Date.now() - lastPing > 3000) {
            lastPing = Date.now();
            send({ t: 'ping' });
          }
        }
        const final = await stream.finalMessage();
        if (final.stop_reason === 'refusal') {
          send({ t: 'error', error: 'Model menolak untuk menulis semula hantaran ini. Sila tulis secara manual.' });
        } else {
          send({ t: 'done', stop: final.stop_reason });
        }
      } catch (e) {
        let msg = 'Ralat AI.';
        if (e instanceof Anthropic.AuthenticationError) msg = 'Kunci ANTHROPIC_API_KEY tidak sah.';
        else if (e instanceof Anthropic.RateLimitError) msg = 'Had kadar AI dicapai. Cuba lagi sebentar.';
        else if (e instanceof Anthropic.APIError) msg = `Ralat AI ${e.status}: ${e.message}`;
        else if (e?.message) msg = e.message;
        send({ t: 'error', error: msg });
      }
      controller.close();
    },
  });

  return new Response(body, {
    headers: { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store', 'x-accel-buffering': 'no' },
  });
};

export const config = { path: '/api/ai-rewrite' };
