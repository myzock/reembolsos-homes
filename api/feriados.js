// Feriados nacionales de Argentina. Primero intenta la fuente oficial (datos.gob.ar);
// si no encuentra el año, usa ArgentinaDatos como respaldo.
const TIMEOUT = 8000;

async function getText(url) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), TIMEOUT);
  try { const r = await fetch(url, { signal: ctl.signal, headers: { accept: '*/*' } }); if (!r.ok) throw new Error(r.status); return await r.text(); }
  finally { clearTimeout(t); }
}

function toIso(v) {
  v = String(v || '').trim();
  let m = v.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/); if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return '';
}

function parseCsv(text) {
  const first = text.split(/\r?\n/)[0] || '';
  const sep = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : ',';
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const head = (rows.shift() || []).map(h => h.trim().toLowerCase().replace(/^﻿/, ''));
  return rows.filter(r => r.some(Boolean)).map(r => Object.fromEntries(head.map((h, i) => [h, (r[i] || '').trim()])));
}

function fromRecords(recs, year) {
  const out = [];
  for (const r of recs) {
    const keys = Object.keys(r);
    const dk = keys.find(k => /fecha|date|dia/.test(k) && toIso(r[k])) || keys.find(k => toIso(r[k]));
    const d = dk ? toIso(r[dk]) : '';
    if (!d || !d.startsWith(String(year))) continue;
    const nk = keys.find(k => /motivo|nombre|feriado|descrip|evento/.test(k) && k !== dk);
    const tk = keys.find(k => /tipo/.test(k));
    const tipo = tk ? String(r[tk]).toLowerCase() : '';
    if (/no laborable|optativo|puente/.test(tipo)) continue;
    out.push({ d, n: nk ? r[nk] : '', tipo });
  }
  return out;
}

async function oficial(year) {
  const s = JSON.parse(await getText('https://datos.gob.ar/api/3/action/package_search?q=feriados&rows=10'));
  const pkgs = (s.result && s.result.results || []).filter(p => /feriado/i.test(p.title || p.name || ''));
  for (const p of pkgs) {
    const res = (p.resources || []).filter(r => /csv|json/i.test(r.format || r.url || ''));
    const pick = res.filter(r => String(r.name + ' ' + r.url).includes(String(year))).concat(res);
    for (const r of pick) {
      try {
        const text = await getText(r.url);
        const recs = /json/i.test(r.format || r.url) ? [].concat(JSON.parse(text)) : parseCsv(text);
        const items = fromRecords(recs, year);
        if (items.length) return { source: 'datos.gob.ar', resource: r.url, items };
      } catch { /* probar el siguiente recurso */ }
    }
  }
  return null;
}

async function respaldo(year) {
  const list = JSON.parse(await getText(`https://api.argentinadatos.com/v1/feriados/${year}`));
  const items = list.map(x => ({ d: toIso(x.fecha), n: x.nombre || '', tipo: String(x.tipo || '').toLowerCase() }))
    .filter(x => x.d && !/no laborable|optativo|puente/.test(x.tipo));
  return items.length ? { source: 'argentinadatos.com', items } : null;
}

export async function GET(request) {
  const year = Number(new URL(request.url).searchParams.get('anio')) || new Date().getFullYear();
  if (year < 2000 || year > 2100) return new Response(JSON.stringify({ error: 'anio' }), { status: 400 });
  let out = null, errs = [];
  try { out = await oficial(year); } catch (e) { errs.push('oficial: ' + e.message); }
  if (!out) { try { out = await respaldo(year); } catch (e) { errs.push('respaldo: ' + e.message); } }
  const body = out ? { year, ...out } : { year, items: [], error: 'sin_datos', detail: errs };
  return new Response(JSON.stringify(body), {
    status: out ? 200 : 502,
    headers: { 'content-type': 'application/json', 'cache-control': out ? 'public, s-maxage=86400' : 'no-store' },
  });
}
