import { put, del } from '@vercel/blob';
import { json, readToken, stateVersions, latestStateText } from './_lib.js';

const KEEP = 30;

export async function GET(request) {
  if (!readToken(request)) return json({ error: 'sesion' }, 401);
  const text = await latestStateText();
  if (!text) return new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });
  return new Response(text, { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
}

export async function PUT(request) {
  if (!readToken(request)) return json({ error: 'sesion' }, 401);
  let data;
  try { data = await request.json(); } catch { return json({ error: 'json' }, 400); }
  if (!data || !Array.isArray(data.people) || typeof data.weeks !== 'object') return json({ error: 'formato' }, 400);
  const name = 'state/' + new Date().toISOString().replace(/[:.]/g, '-') + '.json';
  await put(name, JSON.stringify(data), { access: 'private', contentType: 'application/json', addRandomSuffix: false });
  const old = (await stateVersions()).slice(KEEP).map(b => b.url);
  if (old.length) await del(old);
  return json({ ok: true, saved: name });
}
