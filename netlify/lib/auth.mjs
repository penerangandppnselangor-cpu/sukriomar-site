// Shared by Netlify Functions (Node) and Edge Functions (Deno): Web Crypto only.

export function env(name, fallback = '') {
  const n = globalThis.Netlify?.env?.get?.(name);
  if (n !== undefined && n !== null && n !== '') return n;
  if (typeof process !== 'undefined' && process.env?.[name]) return process.env[name];
  return fallback;
}

const enc = new TextEncoder();
const b64url = (buf) =>
  btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64url = (s) => {
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
};

async function secretKey() {
  // SESSION_SECRET is preferred; fall back to a key derived from the admin credentials.
  const raw = env('SESSION_SECRET') || 'derived:' + env('ADMIN_USERS') + '|' + env('ADMIN_PASSWORD');
  return crypto.subtle.importKey('raw', enc.encode(raw), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

/** Users from ADMIN_USERS ("nama:katalaluan,nama2:katalaluan2") or ADMIN_PASSWORD (user "admin"). */
export function adminUsers() {
  const list = env('ADMIN_USERS');
  const users = {};
  if (list) {
    for (const pair of list.split(',')) {
      const i = pair.indexOf(':');
      if (i > 0) users[pair.slice(0, i).trim().toLowerCase()] = pair.slice(i + 1).trim();
    }
  }
  const pw = env('ADMIN_PASSWORD');
  if (pw) users.admin = pw;
  return users;
}

export async function safeEqual(a, b) {
  const k = await secretKey();
  const [x, y] = await Promise.all([
    crypto.subtle.sign('HMAC', k, enc.encode(String(a))),
    crypto.subtle.sign('HMAC', k, enc.encode(String(b))),
  ]);
  const u = new Uint8Array(x), v = new Uint8Array(y);
  let d = 0;
  for (let i = 0; i < u.length; i++) d |= u[i] ^ v[i];
  return d === 0;
}

/** Sign an object with an expiry; returns "payload.signature". */
export async function signToken(data, hours) {
  const payload = b64url(enc.encode(JSON.stringify({ ...data, exp: Date.now() + hours * 3600e3 })));
  const sig = b64url(await crypto.subtle.sign('HMAC', await secretKey(), enc.encode(payload)));
  return `${payload}.${sig}`;
}

/** Verify a token from signToken; returns its data or null. */
export async function verifyToken(token) {
  const [payload, sig] = String(token || '').split('.');
  if (!payload || !sig) return null;
  try {
    const ok = await crypto.subtle.verify('HMAC', await secretKey(), fromB64url(sig), enc.encode(payload));
    if (!ok) return null;
    const data = JSON.parse(new TextDecoder().decode(fromB64url(payload)));
    if (!data.exp || data.exp < Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}

export const createSession = (user, hours = 12) => signToken({ u: user }, hours);

export async function readSession(req) {
  const cookie = req.headers.get('cookie') || '';
  const m = cookie.match(/(?:^|;\s*)so_admin=([^;]+)/);
  const data = m ? await verifyToken(m[1]) : null;
  return data && data.u && !data.purpose ? data : null;
}

export const sessionCookie = (token, maxAge = 12 * 3600) =>
  `so_admin=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;

/** Returns the session or a 401/403 Response. Mutating requests must carry the X-Admin header (CSRF guard). */
export async function requireAdmin(req) {
  const s = await readSession(req);
  if (!s) return json({ error: 'Sesi tamat. Sila log masuk semula.' }, 401);
  if (req.method !== 'GET' && req.headers.get('x-admin') !== '1') return json({ error: 'Permintaan tidak sah.' }, 403);
  return s;
}

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });
}
