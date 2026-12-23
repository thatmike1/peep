// the page itself, printed from the same blocks the answers come from: whole as text or markdown, its outline, one section, or
// every place where a literal text stands. each block has an id that holds as long as the saved copy does.
const pad = b => '  '.repeat(Math.min(b.depth || 0, 6));
export const bullet = b => b.kind === 'li' ? pad(b) + '- ' : '';
export const line = b => bullet(b) + (b.kind === 'pre' ? (b.prose ? b.text.replace(/^[ \t]+/gm, '') : b.text).replace(/\n\s*\n+/g, '\n') : b.text);

// a page may hold characters that move the cursor or turn the text around. they are not text
export const clean = s => s.replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, '');

// what is the page about, and what stands around it: menus, forms, footers, hidden parts, and whatever is outside <main>.
// a page that is one big form, or that marks next to nothing as its main part, is taken whole
export function parts(blocks) {
  const size = f => blocks.reduce((n, b) => n + (f(b) ? b.text.length : 0), 0), seen = b => !b.hidden && !b.data, all = size(seen), open = size(b => seen(b) && !b.edge), main = size(b => seen(b) && !b.edge && b.main);
  // the main part has to be the larger half, or a page's worth: some pages mark only a banner
  const how = open < all * .15 ? 'whole' : main >= 500 || main > open * .5 ? 'main' : 'open';
  const isMain = b => seen(b) && (how === 'whole' || !b.edge && (how === 'open' || b.main));
  return { isMain, left: size(b => !isMain(b)), size: size(isMain) };
}

// "k3f9:121" or "k3f9:121+800": block 121 of copy k3f9, from its 800th character on
export const parseId = s => { const m = /^(?:([a-z\d]+):)?(\d+)(?:\+(\d+))?$/.exec(s || ''); return m && { copy: m[1] || '', at: +m[2], skip: +(m[3] || 0) }; };
const under = (B, i) => { for (let j = i; j >= 0; j--) if (B[j].kind === 'h') return j; return -1; };
// the section a block stands in, or the one a heading opens, with everything below that heading
export function section(B, i) {
  const h = under(B, i), a = h < 0 ? 0 : h; let z = a; if (h < 0) { while (B[z + 1] && B[z + 1].kind !== 'h') z++; return [a, z]; }
  const own = B[i].kind === 'h'; while (B[z + 1] && !(B[z + 1].kind === 'h' && (!own || B[z + 1].level <= B[h].level))) z++;
  return [a, z];
}
export const headOf = (B, i) => under(B, i);

// text that would turn into markup in a markdown reader is kept as text
const esc = s => s.replace(/\\(?=[\\`*_{}[\]()#+.!|<>~&-])/g, '\\\\').replace(/</g, '\\<').replace(/&(?=#?\w+;)/g, '\\&').replace(/\]\(/g, ']\\(').replace(/^(\s*)(#{1,6}\s|>|[-+*]\s|={3,}|-{3,}|`{3,}|~{3,})/gm, '$1\\$2').replace(/^(\s*\d+)([.)]\s)/gm, '$1\\$2');
const flow = s => s.replace(/\s*\n\s*/g, ' '), cell = s => flow(esc(s || '')).replace(/\|/g, '\\|');
const fence = (t, lang = '') => { const f = '`'.repeat(Math.max(3, ...[...t.matchAll(/`{3,}/g)].map(m => m[0].length + 1))); return f + lang + '\n' + t + '\n' + f; };
// what a block says, with the text that was struck out and the line ends its author gave it
const full = b => b.raw || b.lay || b.text;
// what is left of a block that was cut inside
const rest = (b, from, to) => ({ ...b, kind: b.kind === 'pre' || (!from && !b.cells) ? b.kind : 'p', cells: null, raw: '', lay: '', table: 0, text: full(b).slice(from, to) });
const row = (cells, wide) => '| ' + Array.from({ length: wide }, (_, x) => cell(cells[x])).join(' | ') + ' |';
const ruled = (b, wide) => row(b.cells.length > 1 && b.text === b.cells[0] ? [b.text] : b.cells, wide);
// a term explained inside the explanation of another one is set in under it
const piece = (b, md) => { const s = block(b, md); if (!b.deep) return s; const d = Math.min(b.deep, 6); return md && b.kind === 'dt' ? '    '.repeat(d - 1) + '- ' + s : s.replace(/^(?=.)/gm, (md ? '    ' : '  ').repeat(d)); };
function block(b, md) {
  const t = full(b);
  if (!md) return b.kind === 'pre' ? b.text : b.kind === 'li' && b.n ? pad(b) + b.n + '. ' + t : bullet(b) + t;
  if (b.kind === 'h') return '#'.repeat(b.level) + ' ' + esc(flow(t));
  if (b.kind === 'pre') return b.prose ? esc(b.text.replace(/^[ \t]+/gm, '')) : fence(b.text, b.lang);
  // four spaces, so that an item also stays under a numbered one
  const deep = '    '.repeat(Math.min(b.depth || 0, 6)); if (b.kind === 'li') return deep + (b.n ? b.n + '. ' : '- ') + esc(flow(t));
  if (b.kind === 'dt' || b.kind === 'summary' || b.kind === 'caption') return '**' + esc(flow(t)) + '**';
  // columns set with spaces only hold in a code block
  if (b.lay && !b.raw) return /^[ \t]|\S {2,}\S|\t/m.test(b.lay) ? fence(b.lay) : esc(b.lay);
  return (b.list ? deep + '    ' : '') + esc(flow(t));
}
// blocks as one text. limit counts characters: what does not fit is not printed, and `next` says where it goes on
export function print(B, ids, { md, limit = Infinity, skip = 0 } = {}) {
  let out = '', last = null; const width = new Map(); if (md) for (const b of B) if (b.cells) width.set(b.table, Math.max(width.get(b.table) || 0, b.cells.length));
  for (let n = 0; n < ids.length; n++) {
    const i = ids[n], b = n || !skip ? B[i] : rest(B[i], skip), wide = width.get(b.table); let s;
    if (md && b.cells) { s = ruled(b, wide);
      // markdown wants a head on every table. one that has none gets an empty one, and one taken up in the middle gets its own again
      if (last?.table !== b.table) { const line = '\n|' + ' --- |'.repeat(wide), heads = b.head ? [] : B.slice(0, i).filter(x => x.table === b.table && x.head).map(h => ruled(h, wide)); s = b.head ? s + line : [(heads[0] || row([], wide)) + line, ...heads.slice(1), s].join('\n'); }
    } else s = piece(b, md);
    const tight = last && ((b.list && last.list && b.lists?.[0] === last.lists?.[0]) || (b.cells && last.table === b.table) || (!md && (last.kind === 'dt' || last.kind === 'caption'))), sep = !last ? '' : tight ? '\n' : '\n\n';
    if (out.length + sep.length + s.length > limit) {
      if (out) return { text: out, next: { at: i, skip: 0 }, shown: n };
      // the first one is cut inside, at a space, so that every call gets on
      const all = full(B[i]), end = near(all, skip, limit); if (end >= all.length) return { text: s, next: ids[n + 1] === undefined ? null : { at: ids[n + 1], skip: 0 }, shown: 1 };
      return { text: piece(rest(B[i], skip, end), md), next: { at: i, skip: end }, shown: 1 };
    }
    out += sep + s; last = b;
  }
  return { text: out, next: null, shown: ids.length };
}
const near = (t, from, limit) => { let z = from + limit; if (z >= t.length) return t.length; const s = Math.max(t.lastIndexOf(' ', z), t.lastIndexOf('\n', z)); if (s > from + limit / 2) return s + 1; return /[\ud800-\udbff]/.test(t[z - 1]) ? z - 1 : z; };
// the same for programs: whole records as long as they fit
export function records(B, ids, id, isMain, { limit = Infinity, skip = 0 } = {}) {
  const out = []; let used = 0;
  for (let n = 0; n < ids.length; n++) {
    const i = ids[n], all = full(B[i]), from = n ? 0 : skip, r = record(B, i, id, isMain), size = all.length - from;
    if (used + size > limit) { if (out.length) return { blocks: out, next: { at: i, skip: 0 } }; const end = near(all, from, limit); if (end < all.length) return { blocks: [part(r, all, from, end)], next: { at: i, skip: end } }; }
    out.push(from ? part(r, all, from, all.length) : r); used += size;
  }
  return { blocks: out, next: null };
}
const part = ({ cells, with_struck, ...r }, all, from, to) => ({ ...r, text: all.slice(from, to), from, of: all.length });

// every heading with how much stands under it
export const outline = (B, ids) => { const size = i => { const [a, z] = section(B, i); let n = 0; for (let j = a + 1; j <= z; j++) n += B[j].text.length; return n; }; return ids.filter(i => B[i].kind === 'h').map(i => ({ at: i, level: B[i].level, text: B[i].text, chars: size(i) })); };

// the literal text, whatever its case and however its spaces fall
export function find(B, ids, what) {
  const squeeze = s => s.normalize('NFC').replace(/\s+/g, ' '), w = squeeze(what.trim()).toLowerCase(), out = []; if (!w) return out;
  for (const i of ids) { const t = squeeze(B[i].text), low = t.toLowerCase(); if (low.length !== t.length) { if (low.includes(w)) out.push({ at: i, count: low.split(w).length - 1, text: t.slice(0, 240) + (t.length > 240 ? ' …' : '') }); continue; }
    let p = low.indexOf(w); if (p < 0) continue; const count = low.split(w).length - 1; let a = Math.max(0, p - 100), z = Math.min(t.length, p + w.length + 140); if (a) a = t.indexOf(' ', a) + 1 || a; if (a > p) a = p; if (z < t.length) { const s = t.lastIndexOf(' ', z); if (s > p + w.length) z = s; }
    out.push({ at: i, count, text: (a ? '… ' : '') + t.slice(a, z) + (z < t.length ? ' …' : '') }); }
  return out;
}

// the same block for programs
const KIND = { h: 'heading', p: 'paragraph', li: 'item', tr: 'row', pre: 'code', dt: 'term', dd: 'definition', caption: 'caption', summary: 'summary', blockquote: 'quote' };
export const record = (B, i, id, isMain) => { const b = B[i], h = b.kind === 'h' ? -1 : under(B, i); return { id: id(i), kind: b.kind === 'pre' && b.prose ? 'paragraph' : KIND[b.kind] || 'paragraph', ...(isMain(b) ? {} : { part: 'rest' }), ...(b.level ? { level: b.level } : {}), ...(h >= 0 ? { section: id(h) } : {}), ...(b.label ? { label: b.label } : {}), ...(b.depth || b.deep ? { depth: b.depth || b.deep } : {}), ...(b.parent >= 0 ? { parent: id(b.parent) } : {}), ...(b.n ? { number: b.n } : {}), ...(b.table ? { table: b.table, header: !!b.head, cells: b.cells } : {}), ...(b.of ? { table: b.of } : {}), ...(b.lang ? { language: b.lang } : {}), ...(b.page ? { page: b.page } : {}), ...(b.ids?.length ? { anchor: b.ids.at(-1) } : {}), ...(b.hidden ? { hidden: true } : {}), text: b.lay || b.text, ...(b.raw ? { with_struck: b.raw } : {}) }; };
// where a block can be opened in a browser: the address of the page, at the nearest anchor of its section
const anchor = (B, h, address) => { const a = h >= 0 && B[h].ids?.at(-1); return address.replace(/#.*$/, '') + (a ? '#' + encodeURI(a) : ''); };
export const placeOf = (B, i, id, address) => { const h = under(B, i); return { section: h < 0 ? null : id(h), path: h < 0 ? [] : [...B[h].path, B[h].text], address: anchor(B, h, address) }; };
// an answer as data: per part of the question its state, what is missing and why, and the lines with their ids and roles
const STATE = { full: 'answered', partial: 'partial', none: 'not_found' };
export const evidence = (units, B, id, address) => units.map(u => ({ question: u.part, state: STATE[u.state], missing: u.missing, why: u.why, not_on_page: u.unsaid, cut: u.cut || null, passages: u.passages.map(p => ({
  id: p.id === undefined ? null : id(p.id), ...(p.id === undefined ? { section: null, path: p.place, address: address.replace(/#.*$/, '') } : placeOf(B, p.id, id, address)),
  lines: p.lines.map(l => ({ id: l.id === undefined ? null : id(l.id), from: l.from, role: l.role, text: l.text, cut: l.cut })) })) }));
