import { put, get, list, del } from '@vercel/blob';
import { timingSafeEqual } from 'node:crypto';

const PREFIX = 'state/';
const KEEP = 30;

function authorized(request) {
  const expected = process.env.CLAVE_SUPERVISORAS || '';
  const given = request.headers.get('x-clave') || '';
  if (!expected) return false;
  const a = Buffer.from(given), b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
});

async function versions() {
  const out = [];
  let cursor;
  do {
    const page = await list({ prefix: PREFIX, cursor, limit: 1000 });
    out.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return out.sort((x, y) => (x.pathname < y.pathname ? 1 : -1));
}

export async function GET(request) {
  if (!authorized(request)) return json({ error: 'clave' }, 401);
  const [latest] = await versions();
  if (!latest) return new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });
  const file = await get(latest.pathname, { access: 'private' });
  if (!file) return new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });
  const text = await new Response(file.stream).text();
  return new Response(text, { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
}

export async function PUT(request) {
  if (!authorized(request)) return json({ error: 'clave' }, 401);
  let data;
  try { data = await request.json(); } catch { return json({ error: 'json' }, 400); }
  if (!data || !Array.isArray(data.people) || typeof data.weeks !== 'object') return json({ error: 'formato' }, 400);
  const name = PREFIX + new Date().toISOString().replace(/[:.]/g, '-') + '.json';
  await put(name, JSON.stringify(data), { access: 'private', contentType: 'application/json', addRandomSuffix: false });
  const all = await versions();
  const old = all.slice(KEEP).map(b => b.url);
  if (old.length) await del(old);
  return json({ ok: true, saved: name });
}
