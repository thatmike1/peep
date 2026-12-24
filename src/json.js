// a page that is data. JSON.parse would round long numbers, drop a field that stands twice and move numbered ones to the front, so
// the text is read here as it stands: every number keeps its digits, every field its name, its place and its order.
class Broken extends Error { constructor(at, end) { super('not json'); this.at = at; this.end = end; } }
const DEEP = 200;
function tree(s) {
  let i = 0; const bad = () => { throw new Broken(i, i >= s.length); }, ws = () => { while (i < s.length && /[ \t\r\n]/.test(s[i])) i++; };
  const text = () => { const from = i++; while (i < s.length && s[i] !== '"') { if (s[i] < ' ') bad(); i += s[i] === '\\' ? 2 : 1; } if (i >= s.length) { i = s.length; bad(); } i++; const raw = s.slice(from, i); try { return { t: 'string', raw, v: JSON.parse(raw) }; } catch { i = from; bad(); } };
  const NUM = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y, WORDS = [['true', 'boolean', true], ['false', 'boolean', false], ['null', 'null', null]];
  // whatever was read before the text broke off stays in the tree
  const value = (depth, put) => { ws(); if (depth > DEEP || i >= s.length) bad(); const c = s[i];
    if (c === '"') return put(text());
    if (c === '{' || c === '[') { const obj = c === '{', end = obj ? '}' : ']', n = { t: obj ? 'object' : 'array', e: [] }; put(n); i++; ws(); if (s[i] === end) { i++; return; }
      for (;;) { ws(); if (i >= s.length) bad(); let key = n.e.length; if (obj) { if (s[i] !== '"') bad(); key = text().v; ws(); if (s[i] !== ':') bad(); i++; } value(depth + 1, x => n.e.push([key, x])); ws(); if (s[i] === ',') { i++; continue; } if (s[i] === end) { i++; return; } bad(); } }
    for (const [w, t, v] of WORDS) if (s.startsWith(w, i)) { i += w.length; return put({ t, raw: w, v }); } else if (i + w.length > s.length && w.startsWith(s.slice(i))) { i = s.length; bad(); }
    // "16." at the very end is a number that breaks off, and nobody knows what it would have been
    if (depth && s.length - i < 400 && /^-?(?:(?:0|[1-9]\d*)(?:\.\d*)?(?:[eE][+-]?\d*)?)?$/.test(s.slice(i))) { i = s.length; bad(); }
    NUM.lastIndex = i; const m = NUM.exec(s); if (!m) bad(); i += m[0].length; if (i >= s.length && depth) bad(); put({ t: 'number', raw: m[0], v: Number(m[0]) }); };
  let root = null; try { value(0, n => { root = n; }); ws(); if (i < s.length) bad(); } catch (e) { if (!(e instanceof Broken)) throw e; return { root, broken: e }; } return { root };
}
// the data of a page, or nothing when it is not data. several values, one a line, count as a list. data that breaks off at its end
// is read as far as it goes, and says so
export function jsonOf(body) {
  const s = (body || '').replace(/^\ufeff/, '').trim(); if (!/^[[{]/.test(s)) return null; const one = tree(s); if (!one.broken) return { root: one.root, cut: false };
  const lines = s.split('\n').filter(l => l.trim()); if (lines.length > 1 && lines.every(l => /^\s*[[{]/.test(l))) { const all = lines.map(tree); if (all.slice(0, -1).every(x => !x.broken) && (!all.at(-1).broken || all.at(-1).broken.end)) return { root: { t: 'array', e: all.map((x, i) => [i, x.root]).filter(([, x]) => x) }, cut: !!all.at(-1).broken, lines: true }; }
  // a text that only begins with a bracket is a text
  return one.broken.end && /^(?:\{\s*"(?:[^"\\]|\\.)*"\s*:|\[\s*[{["\d-])/.test(s) && one.root?.e.length ? { root: one.root, cut: true } : null;
}

export const isPlain = n => n.t !== 'object' && n.t !== 'array';
const NAME = /^[\p{L}_$][\p{L}\p{N}_$-]*$/u;
export const step = (path, key) => typeof key === 'number' ? `${path}[${key}]` : NAME.test(key) ? (path ? path + '.' : '') + key : `${path}[${JSON.stringify(key)}]`;
// how a value stands in the data, without the blanks around it
export const compact = n => isPlain(n) ? n.raw : n.t === 'array' ? '[' + n.e.map(([, x]) => compact(x)).join(', ') + ']' : '{' + n.e.map(([k, x]) => JSON.stringify(k) + ': ' + compact(x)).join(', ') + '}';
// the same without a loss where a program reads it: a number that would be rounded comes with its digits
export const plainOf = n => isPlain(n) ? n.v : n.t === 'array' ? n.e.map(([, x]) => plainOf(x)) : Object.fromEntries(n.e.map(([k, x]) => [k, plainOf(x)]));
export const exact = n => isPlain(n) ? n.t !== 'number' || same(n) : n.e.every(([, x]) => exact(x)) && (n.t === 'array' || new Set(n.e.map(([k]) => k)).size === n.e.length);
const same = n => { const digits = s => { const m = /^(-?)(\d+)(?:\.(\d+))?(?:e([+-]?\d+))?$/i.exec(s); if (!m) return s; let d = m[2] + (m[3] || ''), x = +(m[4] || 0) - (m[3] || '').length; const z = d.replace(/0+$/, ''); x += d.length - z.length; d = z.replace(/^0+/, ''); return d ? m[1] + d + 'e' + x : '0'; }; return Number.isFinite(n.v) && digits(n.raw) === digits(String(n.v)); };

// "plans[1].price", "plans[].price" for every plan, "prices.*" for every field, and names with other signs in quotes
export function pathOf(text) {
  const s = text.trim(), out = []; let i = 0; if (s === '.' || s === '') return s ? out : null;
  while (i < s.length) {
    if (s[i] === '[') { const m = /\[(?:(\d+)|(\*?)|("(?:[^"\\]|\\.)*"))\]/y; m.lastIndex = i; const g = m.exec(s); if (!g) return null; let key; try { key = g[1] !== undefined ? +g[1] : g[3] ? JSON.parse(g[3]) : null; } catch { return null; } out.push(key === null ? { every: true } : { key }); i += g[0].length; continue; }
    if (s[i] === '.') { if (!i) return null; i++; } else if (i) return null;
    const m = /[^.[\]"]+/y; m.lastIndex = i; const g = m.exec(s); if (!g) return null; out.push(g[0] === '*' ? { every: true } : { key: g[0] }); i += g[0].length;
  }
  return out;
}
// everything a path names, and every place on its way where the field is left out. nothing is guessed: a name that is not there
// is not there, whatever else sounds like it
export function pick(root, path) {
  let at = [{ path: '', n: root }]; const missing = [];
  for (const { key, every } of path) { const next = [];
    for (const { path: p, n } of at) { const own = isPlain(n) ? [] : every ? n.e : n.e.filter(([k]) => k === key); if (!own.length && !(every && !isPlain(n))) missing.push({ path: every ? p : step(p, key), at: p, type: n.t, names: isPlain(n) || n.t === 'array' ? [] : [...new Set(n.e.map(([k]) => k))], size: n.e?.length ?? null }); for (const [k, x] of own) next.push({ path: step(p, k), n: x }); } at = next; }
  return { found: at, missing };
}
// every field of the data once, with the kinds of value it has and in how many of its places it stands
export function fields(root) {
  const out = new Map(); let left = 4e5;
  const go = (n, path, seat) => { if (!left--) return; let f = out.get(path); if (!f) out.set(path, f = { path, types: new Map(), count: 0, seat, example: null }); f.count++; f.types.set(n.t, (f.types.get(n.t) || 0) + 1); if (f.example === null && isPlain(n) && n.t !== 'null') f.example = n.raw; f.size = (f.size || 0) + (n.e?.length || 0); if (n.e) for (const [k, x] of n.e) go(x, typeof k === 'number' ? path + '[]' : step(path, k), path); };
  go(root, '', null); return [...out.values()].map(f => { const seats = f.seat === null ? 1 : f.path.endsWith('[]') ? null : out.get(f.seat).types.get('object') || 0; return { path: f.path || '.', types: [...f.types.keys()], count: f.count, ...(seats === null ? {} : { of: seats }), ...(f.types.has('array') || f.types.has('object') ? { size: f.size } : {}), example: f.example }; });
}

// the data as a page, for questions and for reading: a list of alike records is a table, and what stands in an object is a list of
// names and values under the path that leads there. a field that is left out is an empty cell, a null is a null
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'), shown = n => n.t === 'string' ? n.v === '' ? '""' : n.v : compact(n), WIDE = 9, LONG = 700;
// one word for a whole list: "currency": "EUR" beside the prices it counts
const UNIT = /^(?:currency|currency_?code)$/i, units = (n, path) => n.e.filter(([k, x]) => typeof k === 'string' && UNIT.test(k) && x.t === 'string' && x.v).map(([k, x]) => [step(path, k), x.v]);
const NAMED = /^(?:name|title|label|id|key|slug|code|sku)$/i;
export function pageOf(root, title = 'data') {
  const out = []; const small = n => isPlain(n) || n.t === 'array' && n.e.every(([, x]) => isPlain(x)) && compact(n).length < 400 || !n.e.length;
  // what stands one level down in single values belongs to the record itself
  const flat = (n, pre = '') => { const cells = [], more = []; for (const [k, x] of n.e) { const p = step(pre, k); if (small(x)) cells.push([p, x]); else if (x.t === 'object' && p.split('.').length < 4) { const d = flat(x, p); cells.push(...d.cells); more.push(...d.more); } else more.push([p, x]); } return { cells, more }; };
  const row = (tag, l) => '<tr>' + l.map(c => `<${tag}>${esc(c)}</${tag}>`).join('') + '</tr>', join = (p, k) => !p ? k : k[0] === '[' ? p + k : p + '.' + k, called = n => n.e.find(([k, x]) => typeof k === 'string' && NAMED.test(k) && isPlain(x) && x.v !== null && x.v !== '');
  const head = (path, depth, name) => { out.push(`<h${Math.min(depth, 6)}>${esc((path || title) + (name || ''))}</h${Math.min(depth, 6)}>`); };
  const record = (n, path, depth, owner, of = []) => { of = [...of, ...units(n, path)]; const cells = n.e.filter(([, x]) => small(x)).map(([k, x]) => [step('', k), x]), more = n.e.filter(([, x]) => !small(x)).map(([k, x]) => [step('', k), x]), me = called(n), mine = me ? [step(path, me[0]), shown(me[1])] : owner; if (cells.length) out.push('<table>' + cells.map(([k, x]) => row('td', [k, shown(x)])).join('') + '</table>'); for (const [k, x] of more) go(x, join(path, k), depth + 1, mine, of); };
  const go = (n, path, depth, owner, of = []) => {
    if (n.t === 'object') { const me = path && called(n); head(path, depth, me ? `${step('', me[0]).replace(/^(?!\[)/, '.')}: ${shown(me[1])}` : ''); return record(n, path, depth, owner, of); }
    if (isPlain(n)) { out.push(`<p>${esc(shown(n))}</p>`); return; }
    const rows = n.e.map(([, x]) => x), recs = rows.length && rows.every(x => x.t === 'object');
    if (recs) { const f = rows.map(x => flat(x)), lead = [...(owner ? [owner] : []), ...of], names = [...new Set(f.flatMap(x => x.cells.map(c => c[0])))], long = f.some(x => x.cells.reduce((a, [, v]) => a + shown(v).length, 0) > LONG), twice = f.some(x => new Set(x.cells.map(c => c[0])).size < x.cells.length);
      if (names.length && names.length <= WIDE && !long && !twice) { head(path, depth); out.push('<table>' + row('th', [...lead.map(x => x[0]), ...names]) + f.map(x => row('td', [...lead.map(x => x[1]), ...names.map(k => { const c = x.cells.find(c => c[0] === k); return c ? shown(c[1]) : ''; })])).join('') + '</table>'); f.forEach((x, i) => { const me = called(rows[i]), at = step(path, i), mine = me ? [step(at, me[0]), shown(me[1])] : owner; for (const [k, v] of x.more) go(v, join(at, k), depth + 1, mine, [...of, ...units(rows[i], at)]); }); return; }
      if (path) head(path, depth); rows.forEach((x, i) => go(x, step(path, i), depth + (path ? 1 : 0), owner, of)); return; }
    head(path, depth); if (rows.every(small)) out.push('<ol start=0>' + rows.map(x => `<li>${esc(shown(x))}</li>`).join('') + '</ol>'); else rows.forEach((x, i) => go(x, step(path, i), depth + 1, owner, of));
  };
  go(root, '', 1, null); return out.join('\n');
}
