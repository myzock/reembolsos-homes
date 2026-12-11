import { put, del, get } from '@vercel/blob';
import { json, readToken, stateVersions } from './_lib.js';

const KEEP = 30;
const noStore = extra => ({ 'cache-control': 'no-store', ...extra });

export async function GET(request) {
  if (!readToken(request)) return json({ error: 'sesion' }, 401);
  const [latest] = await stateVersions();
  const rev = latest ? latest.pathname : '';
  if (new URL(request.url).searchParams.get('rev')) return json({ rev });
  if (!latest) return new Response(null, { status: 204, headers: noStore({ 'x-rev': '' }) });
  const f = await get(latest.pathname, { access: 'private' });
  const text = f ? await new Response(f.stream).text() : '';
  if (!text) return new Response(null, { status: 204, headers: noStore({ 'x-rev': '' }) });
  return new Response(text, { headers: noStore({ 'content-type': 'application/json', 'x-rev': rev }) });
}

export async function PUT(request) {
  if (!readToken(request)) return json({ error: 'sesion' }, 401);
  let data;
  try { data = await request.json(); } catch { return json({ error: 'json' }, 400); }
  if (!data || !Array.isArray(data.people) || typeof data.weeks !== 'object') return json({ error: 'formato' }, 400);
  const [latest] = await stateVersions();
  const base = request.headers.get('x-base') || '';
  // Si alguien guardó después de que esta persona cargó los datos, no pisar su versión.
  if (latest && base !== latest.pathname) return json({ error: 'conflicto', rev: latest.pathname }, 409);
  const name = 'state/' + new Date().toISOString().replace(/[:.]/g, '-') + '.json';
  await put(name, JSON.stringify(data), { access: 'private', contentType: 'application/json', addRandomSuffix: false });
  const old = (await stateVersions()).slice(KEEP).map(b => b.url);
  if (old.length) await del(old);
  return json({ ok: true, rev: name });
}
