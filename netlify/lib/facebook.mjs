// Facebook Page connection: OAuth login, long-lived token exchange, page selection.
// The Page token is stored server-side in Netlify Blobs and never sent to the browser.
import { getStore } from '@netlify/blobs';
import { env } from './auth.mjs';

const cfg = () => getStore({ name: 'config', consistency: 'strong' });
export const graphVersion = () => env('FB_GRAPH_VERSION', 'v23.0');
const G = (path) => `https://graph.facebook.com/${graphVersion()}/${path}`;
export const SCOPES = ['pages_show_list', 'pages_read_engagement', 'pages_read_user_content'];

export const appConfigured = () => !!(env('FB_APP_ID') && env('FB_APP_SECRET'));

async function graph(url) {
  const r = await fetch(url);
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.error) throw new Error(d.error?.message || `Facebook ${r.status}`);
  return d;
}

/** Page credentials: env vars win, otherwise the connection saved from the admin. */
export async function pageCredentials() {
  if (env('FB_PAGE_ID') && env('FB_PAGE_TOKEN')) {
    return { pageId: env('FB_PAGE_ID'), token: env('FB_PAGE_TOKEN'), pageName: '', source: 'env' };
  }
  const c = await cfg().get('facebook', { type: 'json' });
  return c?.pageToken ? { pageId: c.pageId, token: c.pageToken, pageName: c.pageName, source: 'admin', connectedAt: c.connectedAt, by: c.by } : null;
}

export async function connectionStatus() {
  const c = await pageCredentials();
  return c ? { connected: true, pageId: c.pageId, pageName: c.pageName, source: c.source, connectedAt: c.connectedAt || null, by: c.by || null } : { connected: false };
}

export function loginUrl(origin, state) {
  const u = new URL(`https://www.facebook.com/${graphVersion()}/dialog/oauth`);
  u.searchParams.set('client_id', env('FB_APP_ID'));
  u.searchParams.set('redirect_uri', origin + '/api/admin/fb/callback');
  u.searchParams.set('state', state);
  u.searchParams.set('scope', SCOPES.join(','));
  u.searchParams.set('response_type', 'code');
  return u.toString();
}

/** Short-lived user token -> long-lived (60 day) user token. Pages derived from it never expire. */
async function longLived(userToken) {
  if (!appConfigured()) return userToken;
  const u = new URL(G('oauth/access_token'));
  u.searchParams.set('grant_type', 'fb_exchange_token');
  u.searchParams.set('client_id', env('FB_APP_ID'));
  u.searchParams.set('client_secret', env('FB_APP_SECRET'));
  u.searchParams.set('fb_exchange_token', userToken);
  return (await graph(u)).access_token;
}

export async function exchangeCode(origin, code) {
  const u = new URL(G('oauth/access_token'));
  u.searchParams.set('client_id', env('FB_APP_ID'));
  u.searchParams.set('client_secret', env('FB_APP_SECRET'));
  u.searchParams.set('redirect_uri', origin + '/api/admin/fb/callback');
  u.searchParams.set('code', code);
  return longLived((await graph(u)).access_token);
}

/**
 * From a user token: list the Pages the user manages and keep them (with tokens) server-side
 * until an admin picks one. From a Page token: connect that Page directly.
 */
export async function ingestToken(token, by) {
  const me = await graph(G(`me?fields=id,name&access_token=${encodeURIComponent(token)}`));
  let pages = [];
  try {
    const user = await longLived(token).catch(() => token);
    const d = await graph(G(`me/accounts?fields=id,name,access_token,tasks&limit=100&access_token=${encodeURIComponent(user)}`));
    pages = (d.data || []).filter((p) => p.access_token);
  } catch {
    pages = [];
  }
  if (!pages.length) {
    // Probably a Page token already: it identifies as the Page itself.
    await graph(G(`${me.id}/posts?limit=1&access_token=${encodeURIComponent(token)}`));
    await savePage({ id: me.id, name: me.name, access_token: token }, by);
    return { connected: true, pageName: me.name };
  }
  await cfg().setJSON('facebook-pending', { pages: pages.map(({ id, name, access_token }) => ({ id, name, access_token })), at: Date.now(), by });
  const auto = pages.length === 1 ? pages[0] : null;
  if (auto) {
    await savePage(auto, by);
    return { connected: true, pageName: auto.name };
  }
  return { connected: false, choose: pages.map(({ id, name }) => ({ id, name })) };
}

export async function pendingPages() {
  const p = await cfg().get('facebook-pending', { type: 'json' });
  if (!p || Date.now() - p.at > 30 * 60e3) return [];
  return p.pages.map(({ id, name }) => ({ id, name }));
}

export async function selectPage(pageId, by) {
  const p = await cfg().get('facebook-pending', { type: 'json' });
  const page = p?.pages?.find((x) => x.id === String(pageId));
  if (!page) throw new Error('Senarai Page telah tamat tempoh. Sila sambung semula.');
  await savePage(page, by);
  return { connected: true, pageName: page.name };
}

async function savePage(page, by) {
  await cfg().setJSON('facebook', { pageId: page.id, pageName: page.name, pageToken: page.access_token, connectedAt: new Date().toISOString(), by });
  await cfg().delete('facebook-pending');
}

export async function disconnect() {
  await cfg().delete('facebook');
  await cfg().delete('facebook-pending');
}
