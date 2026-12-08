import { getStore } from '@netlify/blobs';

import { CATEGORIES } from './categories.mjs';
export { CATEGORIES };

const articles = () => getStore({ name: 'berita', consistency: 'strong' });
export const media = () => getStore({ name: 'media', consistency: 'strong' });

export function slugify(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' dan ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/g, '');
}

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export async function readIndex() {
  const idx = await articles().get('index', { type: 'json' });
  return idx || { items: [], fbSeen: [] };
}
async function writeIndex(idx) {
  await articles().setJSON('index', idx);
}

const summary = (a) => ({
  id: a.id,
  slug: a.slug,
  title: a.title,
  excerpt: a.excerpt,
  cover: a.cover?.url || '',
  coverAlt: a.cover?.alt || '',
  category: a.category,
  tags: a.tags || [],
  author: a.author,
  status: a.status,
  publishedAt: a.publishedAt,
  createdAt: a.createdAt,
  updatedAt: a.updatedAt,
  source: a.source?.type || 'manual',
  fbId: a.source?.fbId || null,
  words: a.words || 0,
});

export async function getArticle(id) {
  return articles().get('a/' + id, { type: 'json' });
}

export async function getBySlug(slug) {
  const idx = await readIndex();
  const s = idx.items.find((i) => i.slug === slug);
  return s ? getArticle(s.id) : null;
}

/** Ensure slug is unique across articles (other than `id`). */
export function uniqueSlug(idx, wanted, id) {
  let base = slugify(wanted) || 'artikel';
  let slug = base, n = 2;
  while (idx.items.some((i) => i.slug === slug && i.id !== id)) slug = `${base}-${n++}`;
  return slug;
}

export async function saveArticle(a) {
  const idx = await readIndex();
  a.slug = uniqueSlug(idx, a.slug || a.title, a.id);
  a.updatedAt = new Date().toISOString();
  await articles().setJSON('a/' + a.id, a);
  const s = summary(a);
  const i = idx.items.findIndex((x) => x.id === a.id);
  if (i >= 0) idx.items[i] = s;
  else idx.items.unshift(s);
  if (s.fbId && !idx.fbSeen.includes(s.fbId)) idx.fbSeen.push(s.fbId);
  await writeIndex(idx);
  return a;
}

export async function deleteArticle(id) {
  const idx = await readIndex();
  const s = idx.items.find((x) => x.id === id);
  idx.items = idx.items.filter((x) => x.id !== id);
  // Keep the Facebook id in fbSeen so a deleted post is not imported again.
  if (s?.fbId && !idx.fbSeen.includes(s.fbId)) idx.fbSeen.push(s.fbId);
  await writeIndex(idx);
  await articles().delete('a/' + id);
  return s;
}

export async function markFbSeen(ids) {
  const idx = await readIndex();
  for (const id of ids) if (!idx.fbSeen.includes(id)) idx.fbSeen.push(id);
  await writeIndex(idx);
}

export const isLive = (s, now = Date.now()) =>
  s.status === 'published' && s.publishedAt && new Date(s.publishedAt).getTime() <= now;

export async function liveItems() {
  const idx = await readIndex();
  const now = Date.now();
  return idx.items
    .filter((s) => isLive(s, now))
    .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
}
