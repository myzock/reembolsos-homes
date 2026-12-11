import { json, safeEq, makeToken, hashPin, checkPin, latestStateText, readPins, writePins } from './_lib.js';

const DEFAULT_ADMINS = ['Sophi', 'May', 'Charly'];
const LOCK_AFTER = 8, LOCK_MS = 15 * 60 * 1000;

async function admins() {
  const t = await latestStateText();
  if (!t) return DEFAULT_ADMINS;
  try { const s = JSON.parse(t); const a = (s.people || []).filter(p => p.admin).map(p => p.name); return a.length ? a : DEFAULT_ADMINS; } catch { return DEFAULT_ADMINS; }
}

export async function GET() {
  const [names, pins] = await Promise.all([admins(), readPins()]);
  return json({ names: names.map(n => ({ name: n, hasPin: !!(pins[n] && pins[n].hash) })) });
}

export async function POST(request) {
  let b; try { b = await request.json(); } catch { return json({ error: 'json' }, 400); }
  const pin = String(b.pin || '');
  if (!/^\d{4}$/.test(pin)) return json({ error: 'pin_formato' }, 400);
  const pins = await readPins();
  const meta = pins._meta || { fails: 0, lockedUntil: 0 };

  if (b.action === 'setup') {
    const name = String(b.name || '');
    if (!(await admins()).includes(name)) return json({ error: 'nombre' }, 403);
    // Primera vez: sin clave. Para reemplazar un PIN que ya existe hace falta la clave del sector.
    if (pins[name] && pins[name].hash) {
      const expected = process.env.CLAVE_SUPERVISORAS || '';
      if (!expected || !safeEq(b.clave || '', expected)) return json({ error: 'clave' }, 401);
    }
    if (Object.entries(pins).some(([n, r]) => n !== '_meta' && n !== name && r.hash && checkPin(pin, r.hash))) return json({ error: 'pin_repetido' }, 409);
    pins[name] = { hash: hashPin(pin) };
    await writePins(pins);
    return json({ token: makeToken(name), name });
  }

  if (b.action === 'login') {
    if (meta.lockedUntil > Date.now()) return json({ error: 'bloqueado', until: meta.lockedUntil }, 429);
    const names = await admins();
    const hit = Object.entries(pins).find(([n, r]) => n !== '_meta' && names.includes(n) && r.hash && checkPin(pin, r.hash));
    if (!hit) {
      meta.fails = (meta.fails || 0) + 1;
      if (meta.fails >= LOCK_AFTER) { meta.lockedUntil = Date.now() + LOCK_MS; meta.fails = 0; }
      pins._meta = meta; await writePins(pins);
      return json({ error: meta.lockedUntil > Date.now() ? 'bloqueado' : 'pin' }, meta.lockedUntil > Date.now() ? 429 : 401);
    }
    if (meta.fails || meta.lockedUntil) { pins._meta = { fails: 0, lockedUntil: 0 }; await writePins(pins); }
    return json({ token: makeToken(hit[0]), name: hit[0] });
  }
  return json({ error: 'accion' }, 400);
}
