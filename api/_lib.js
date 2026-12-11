import { put, get, list } from '@vercel/blob';
import { createHmac, timingSafeEqual, scryptSync, randomBytes } from 'node:crypto';

export const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
});

export const safeEq = (x, y) => { const a = Buffer.from(String(x)), b = Buffer.from(String(y)); return a.length === b.length && timingSafeEqual(a, b); };

const secret = () => process.env.SESSION_SECRET || '';
const b64 = s => Buffer.from(s).toString('base64url');
const sign = s => createHmac('sha256', secret()).update(s).digest('base64url');

export function makeToken(name) {
  const body = b64(JSON.stringify({ n: name, exp: Date.now() + 30 * 864e5 }));
  return body + '.' + sign(body);
}
export function readToken(request) {
  const t = request.headers.get('x-token') || '';
  const [body, mac] = t.split('.');
  if (!body || !mac || !secret() || !safeEq(mac, sign(body))) return null;
  try { const d = JSON.parse(Buffer.from(body, 'base64url').toString()); return d.exp > Date.now() ? d.n : null; } catch { return null; }
}

export const hashPin = (pin, salt = randomBytes(16).toString('hex')) => salt + ':' + scryptSync(pin, salt, 32).toString('hex');
export const checkPin = (pin, stored) => { const [salt] = String(stored).split(':'); return safeEq(hashPin(pin, salt), stored); };

async function readBlob(pathname) {
  const f = await get(pathname, { access: 'private' }).catch(() => null);
  return f ? JSON.parse(await new Response(f.stream).text()) : null;
}

export async function stateVersions() {
  const out = []; let cursor;
  do { const p = await list({ prefix: 'state/', cursor, limit: 1000 }); out.push(...p.blobs); cursor = p.hasMore ? p.cursor : undefined; } while (cursor);
  return out.sort((x, y) => (x.pathname < y.pathname ? 1 : -1));
}
export async function latestStateText() {
  const [latest] = await stateVersions();
  if (!latest) return null;
  const f = await get(latest.pathname, { access: 'private' });
  return f ? await new Response(f.stream).text() : null;
}

export async function readPins() {
  const { blobs } = await list({ prefix: 'auth/pins' });
  if (!blobs.length) return {};
  return (await readBlob('auth/pins.json')) || {};
}
export const writePins = pins => put('auth/pins.json', JSON.stringify(pins), { access: 'private', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true, cacheControlMaxAge: 60 });
