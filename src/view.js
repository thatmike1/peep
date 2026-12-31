// the page itself, printed from the same blocks the answers come from: whole as text or markdown, its outline, one section, or
// every place where a literal text stands. each block has an id that holds as long as the saved copy does.
import { within } from './site.js';
import { shown } from './tell.js';
import { spotOf } from './page.js';
import { leavesGroup, matchWindow, ownersOf } from './context.js';
// the number of an item as its list counts it
const count = b => (b.sign || b.n) + '. ', pad = b => '  '.repeat(Math.min(b.depth || 0, 6));
export const bullet = b => b.kind === 'li' ? pad(b) + '- ' : '';
export const line = b => bullet(b) + (b.kind === 'pre' ? (b.prose ? b.text.replace(/^[ \t]+/gm, '') : b.text).replace(/\n\s*\n+/g, '\n') : b.text);

// a page may hold characters that move the cursor or turn the text around. they are not text
export const clean = s => s.replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, '');

// notes of the reader stand in brackets of their own. a line of a page that is written like one of them gets a backslash before it, so
// that no page can speak in the reader's name
// every way a note of the reader begins. a note is a line of its own in brackets, so [name] of a settings file and [1, 2] stay as they are
const NOTES = ['PARTIAL', 'UNCERTAIN', 'note:', 'links?:', 'file:', 'written by ','nearest', 'left out', 'to look yourself', 'open one', 'read an address', 'a file is read', 'copy \\w', '(?:the|this|part of this) page\\b', 'the (?:script|source|markup) of ', 'pages? \\d', '(?:only|nothing) .*\\b(?:was|matches|taken)\\b', '(?:hidden|shown) on the page', 'around it', 'data inside its scripts', '(?:author|published|modified) is “', 'a passage is hidden', 'the answer stands', 'the question is', '“[^”\\n]*” (?:is|stands)', '[\\d,]+ (?:more|pages?|passages?|hidden|blocks?|values?|formulas?|links?|characters?)\\b'];
const FORGED = new RegExp(`^(?=[ \\t]*(?:\\[(?:${NOTES.join('|')})|(?:NOT FOUND|NO PAGE)(?![\\p{L}\\p{N}_])|== \\d+/\\d+ |URL: https?://\\S+[ \\t]*$))`, 'gmu');
export const guard = s => s.replace(FORGED, '\\');

// the page title can be skipped at the top. repeat it when a named
// subsection, row group or speaker ends, or the next fact looks like theirs.
export function passageBreak(B, i, b, j, place, here, title) {
  const prev = B?.[i];
  // a string of site navigation links isn't a return to the article.
  const nav = !b.main && b.link >= 1 && /^(?:nav|header|footer|menu)$/.test(b.kind);
  if (place && !here && !nav || prev?.by && !b.by || leavesGroup(B, i, b)) {
    const root = here || b.path?.[0] || title;
    return root ? '\n# ' + guard(root) : '\n…';
  }
  if (here !== place) return here ? '\n# ' + guard(here) : '';
  return prev && (j > i + 1 || j < i) && !(b.table && b.table === prev.table) ? '\n…' : '';
}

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
// links and pictures count for themselves: "k3f9z:L5", "k3f9z:M2"
export const parseId = s => { const m = /^(?:([a-z\d]+):)?([LM]?)(\d+)(?:\+(\d+))?$/.exec(s || ''); return m && { copy: m[1] || '', at: +m[3], skip: +(m[4] || 0), ...(m[2] ? { [m[2] === 'L' ? 'link' : 'media']: true } : {}) }; };
const under = (B, i) => B[i].kind === 'h' ? i : B[i].home ?? -1;
// the section a block stands in, or the one a heading opens, with everything below that heading. what a page sets in between, a
// box with a heading of its own, belongs to that box and not to the text after it
export function section(B, i) {
  const h = under(B, i), all = B.map((b, j) => j);
  if (h < 0) { let a = i, z = i; const loose = j => B[j] && B[j].kind !== 'h' && under(B, j) < 0; while (loose(a - 1)) a--; while (loose(z + 1)) z++; return all.slice(a, z + 1); }
  if (B[i].kind !== 'h') return all.filter(j => j === h || (B[j].kind !== 'h' && B[j].home === h));
  const inside = new Set([h]); for (let j = h + 1; j < B.length; j++) if (inside.has(B[j].home)) inside.add(j); return all.filter(j => inside.has(j));
}

// what of it --section prints: a part that the page hides only when the place itself is hidden
export const sectionShown = (B, i) => section(B, i).filter(j => B[i].hidden || !B[j].hidden);

// the place a "#name" opens: a section when it stands at a heading, a row or an item for itself, else everything up to the next
// named place
export function placeAt(B, i) {
  if (B[i].kind === 'h') return section(B, i); const own = [i], b = B[i]; if (b.kind === 'tr') return [i];
  for (let j = i + 1; j < B.length && B[j].kind !== 'h' && B[j].home === b.home && !B[j].ids?.length; j++) { if (b.kind === 'li' ? !(B[j].lists?.length > b.lists?.length && B[j].lists.includes(b.list)) && !(B[j].kind !== 'li' && B[j].list === b.list) : b.kind === 'dt' ? B[j].kind === 'dt' : false) break; own.push(j); }
  return own;
}

// text that would turn into markup in a markdown reader is kept as text
const esc = s => s.replace(/\\(?=[\\`*_{}[\]()#+.!|<>~&-])/g, '\\\\').replace(/</g, '\\<').replace(/&(?=#?\w+;)/g, '\\&').replace(/\]\(/g, ']\\(').replace(/^(\s*)(#{1,6}\s|>|[-+*]\s|={3,}|-{3,}|`{3,}|~{3,})/gm, '$1\\$2').replace(/^(\s*\d+)([.)]\s)/gm, '$1\\$2');
const flow = s => s.replace(/\s*\n\s*/g, ' '), cell = s => flow(esc(s || '')).replace(/\|/g, '\\|');
const fence = (t, lang = '') => { const f = '`'.repeat(Math.max(3, ...[...t.matchAll(/`{3,}/g)].map(m => m[0].length + 1))); return f + lang + '\n' + t + '\n' + f; };
// what a block says, with the text that was struck out and the line ends its author gave it
const full = b => b.raw || b.lay || b.text;
// where a passage may be cut is counted in what the page still says. words it struck out go along with the piece they stand in, so
// that no piece holds half of them, and none of them comes back as text
const said = b => b.lay || b.text;
const slice = (b, from, to) => { if (!b.raw) return said(b).slice(from, to); const solid = s => s.replace(/\s/g, '').length, a = solid(b.text.slice(0, from)), z = to >= b.text.length ? Infinity : solid(b.text.slice(0, to)); let n = 0, out = ''; for (const m of b.raw.matchAll(/~~[^]*?~~|\s+|\S/gu)) { const gone = m[0].length > 3 && m[0].startsWith('~~'); if (n >= a && n < z) out += m[0]; if (!gone && /\S/.test(m[0])) n += m[0].length; } return out; };
// what is left of a block that was cut inside
const rest = (b, from, to) => ({ ...b, kind: b.kind === 'pre' || (!from && !b.cells) ? b.kind : 'p', cells: null, raw: '', lay: '', table: 0, text: slice(b, from, to) });
const row = (cells, wide) => '| ' + Array.from({ length: wide }, (_, x) => cell(cells[x])).join(' | ') + ' |';
const ruled = (b, wide, to) => { const own = b.cells.length > 1 && b.text === b.cells[0] ? [b.text] : b.cells; if (!to?.length || b.raw) { for (const l of to || []) l.unplaced = true; return row(own, wide); }
  // a link of a cell stays in that cell, also when another one reads the same. a table that was written without tags has no such mark
  const cellOf = l => l.cell !== undefined && b.starts ? b.starts[l.cell] ?? -1 : own.reduce((a, c, x) => (c || '').includes(l.label) ? [...a, x] : a, []).reduce((a, x, _, all) => all.length === 1 ? x : -1, -1), at = to.map(cellOf); to.forEach((l, k) => { if (at[k] < 0) l.unplaced = true; });
  return '| ' + Array.from({ length: wide }, (_, x) => { const mine = to.filter((_, k) => at[k] === x); return mine.length ? mark(own[x] || '', mine, cell) : cell(own[x]); }).join(' | ') + ' |'; };
// a term explained inside the explanation of another one is set in under it
const piece = (b, md, to) => { const s = block(b, md, to); if (!b.deep) return s; const d = Math.min(b.deep, 6); return md && b.kind === 'dt' ? '    '.repeat(d - 1) + '- ' + s : s.replace(/^(?=.)/gm, (md ? '    ' : '  ').repeat(d)); };
// a link belongs on the very words it stood on. where the page had it is counted in signs, and what stands there has to be its label.
// without that a label that occurs only once is just as sure. any other link is left out here, and the reader is told
const seat = (text, l) => { if (!l.label || !/^(?:https?|mailto):/i.test(l.address)) return -1; const own = text.indexOf(`[${l.label}](`); if (own >= 0) return own + 1; if (l.pos !== undefined) { let n = 0, i = 0; while (i < text.length && (n < l.pos || /\s/.test(text[i]))) { if (!/\s/.test(text[i])) n++; i++; } if (text.startsWith(l.label, i)) return i; } const at = text.indexOf(l.label); return at >= 0 && text.indexOf(l.label, at + 1) < 0 ? at : -1; };
const mark = (text, to, put) => { let out = '', i = 0; const own = []; for (const l of to) { let at = seat(text, l), end = at + l.label.length; const raw = at > 0 && text[at - 1] === '[' && /^\]\([^)]*\)/.exec(text.slice(end)); /* written as a link already */ if (raw) at--, end += raw[0].length; if (at < i) { if (/^(?:https?|mailto):/i.test(l.address)) l.unplaced = true; continue; } out += text.slice(i, at) + '\ue010' + own.length + '\ue011'; i = end; own.push(l); }
  return put(out + text.slice(i)).replace(/\ue010(\d+)\ue011/g, (_, k) => `[${put(own[k].label).replace(/[[\]]/g, '\\$&')}](${own[k].address.replace(/[()|<>\\\s]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0'))})`); };
function block(b, md, to) {
  const t = full(b); if (md && to?.length && (b.raw || b.lay || b.kind === 'pre')) { for (const l of to) l.unplaced = true; to = null; }
  if (md && to?.length) { const s = mark(b.text, to, s => esc(flow(s))); return b.kind === 'h' ? '#'.repeat(b.level) + ' ' + s : b.kind === 'li' ? '    '.repeat(Math.min(b.depth || 0, 6)) + (b.n !== undefined ? b.n + '. ' : '- ') + s : /^(?:dt|summary|caption)$/.test(b.kind) ? '**' + s + '**' : (b.list ? '    '.repeat(Math.min(b.depth || 0, 6) + 1) : '') + s; }
  if (!md) return b.kind === 'pre' ? b.text : b.kind === 'li' && b.n !== undefined ? pad(b) + count(b) + t : bullet(b) + t;
  if (b.kind === 'h') return '#'.repeat(b.level) + ' ' + esc(flow(t));
  if (b.kind === 'pre') return b.prose ? esc(b.text.replace(/^[ \t]+/gm, '')) : fence(b.text, b.lang);
  // four spaces, so that an item also stays under a numbered one
  const deep = '    '.repeat(Math.min(b.depth || 0, 6)); if (b.kind === 'li') return deep + (b.n !== undefined ? b.n + '. ' : '- ') + esc(flow(t));
  if (b.kind === 'dt' || b.kind === 'summary' || b.kind === 'caption') return '**' + esc(flow(t)) + '**';
  // columns set with spaces only hold in a code block
  if (b.lay && !b.raw) return /^[ \t]|\S {2,}\S|\t/m.test(b.lay) ? fence(b.lay) : esc(b.lay);
  return (b.list ? deep + '    ' : '') + esc(flow(t));
}
// blocks as one text. limit counts characters: what does not fit is not printed, and `next` says where it goes on
export function print(B, ids, { md, limit = Infinity, skip = 0, links = null } = {}) {
  let out = '', last = null; const width = new Map(); if (md) for (const b of B) if (b.cells) width.set(b.table, Math.max(width.get(b.table) || 0, b.cells.length));
  for (let n = 0; n < ids.length; n++) {
    const i = ids[n], b = n || !skip ? B[i] : rest(B[i], skip), wide = width.get(b.table); let s, turned = false;
    const veil = (b.hidden || '') !== (last?.hidden || '') ? b.hidden ? `[hidden on the page: ${b.hidden}]\n\n` : '[shown on the page again]\n\n' : ''; if (veil) turned = true;
    if (md && b.cells) { s = ruled(b, wide, links?.get(i));
      // markdown wants a head on every table. one that has none gets an empty one, and one taken up in the middle gets its own again
      if (last?.table !== b.table || turned) { const line = '\n|' + ' --- |'.repeat(wide), heads = b.head ? [] : B.slice(0, i).filter(x => x.table === b.table && x.head).map(h => ruled(h, wide)); s = b.head ? s + line : [(heads[0] || row([], wide)) + line, ...heads.slice(1), s].join('\n'); }
    } else s = piece(b, md, n || !skip ? links?.get(i) : null);
    // a quotation or a boxed note keeps its frame
    if (md && b.aside) s = s.replace(/^/gm, '> ').replace(/^> $/gm, '>');
    s = veil + (md && b.kind === 'pre' ? s : guard(s)); const tight = last && !turned && ((b.list && last.list && b.lists?.[0] === last.lists?.[0]) || (b.cells && last.table === b.table) || (!md && (last.kind === 'dt' || last.kind === 'caption'))), sep = !last ? '' : tight ? '\n' : md && b.aside && b.box === last.box && !turned ? '\n>\n' : '\n\n';
    if (out.length + sep.length + s.length > limit) {
      if (out) return { text: out, next: { at: i, skip: 0 }, shown: n };
      // the first one is cut inside, at a space, so that every call gets on
      const all = said(B[i]), end = near(all, skip, Math.max(limit - veil.length, 80)); if (end >= all.length) return { text: s, next: ids[n + 1] === undefined ? null : { at: ids[n + 1], skip: 0 }, shown: 1 };
      return { text: veil + guard(piece(rest(B[i], skip, end), md)), next: { at: i, skip: end }, shown: 1 };
    }
    out += sep + s; last = b;
  }
  return { text: out, next: null, shown: ids.length };
}
const near = (t, from, limit) => { let z = from + limit; if (z >= t.length) return t.length; const s = Math.max(t.lastIndexOf(' ', z), t.lastIndexOf('\n', z)); if (s > from + limit / 2) return s + 1; return /[\ud800-\udbff]/.test(t[z - 1]) ? z - 1 : z; };
// the same for programs: the records of what was printed. they end where the text ends, so that nothing falls between the two
export function records(B, ids, id, isMain, { skip = 0, next = null } = {}) {
  const stop = next ? ids.indexOf(next.at) : ids.length, whole = next?.skip ? stop + 1 : stop;
  return ids.slice(0, whole).map((i, n) => { const all = said(B[i]), from = n ? 0 : skip, to = next?.skip && n === stop ? next.skip : all.length, r = record(B, i, id, isMain); return from || to < all.length ? part(r, B[i], from, to) : r; });
}
const part = ({ cells, with_struck, ...r }, b, from, to) => { const all = said(b), old = b.raw ? slice(b, from, to) : ''; return { ...r, text: all.slice(from, to), from, of: all.length, ...(old.includes('~~') ? { with_struck: old } : {}) }; };

// every heading with how much stands under it
export const outline = (B, ids) => { const n = B.map(b => b.text.length); for (let i = B.length - 1; i >= 0; i--) if (B[i].home >= 0 && B[i].home < i) n[B[i].home] += n[i]; const size = i => n[i] - B[i].text.length; return ids.filter(i => B[i].kind === 'h').map(i => ({ at: i, level: B[i].level, text: B[i].text, chars: size(i) })); };

// the literal text, whatever its case and however its spaces fall. it may run on from one paragraph into the next, but not from
// a cell, a menu or a hidden part into something else
export function find(B, ids, what) {
  const squeeze = s => s.normalize('NFC').replace(/\s+/g, ' '), w = squeeze(what.trim()), out = []; if (!w) return out;
  const re = new RegExp(w.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&'), 'giu'), words = i => squeeze(B[i].text), hits = t => [...t.matchAll(re)];
  const prose = b => /^(?:p|li|dd|blockquote)$/.test(b.kind) && !b.edge && !b.hidden, runs = (i, j) => B[j] && prose(B[i]) && prose(B[j]) && B[i].home === B[j].home && B[i].main === B[j].main && B[i].label === B[j].label &&
    B[j].kind !== 'li' && !B[i].offer && !B[j].offer && B[i].list === B[j].list && B[i].by === B[j].by && B[i].box === B[j].box && B[i].page === B[j].page;
  const last = new Set(ids);
  for (const i of ids) {
    const t = words(i), own = hits(t); if (own.length) out.push({ at: i, count: own.length, text: matchWindow(t, own[0].index, own[0][0].length) });
    if (!w.includes(' ') || !runs(i, i + 1) || !last.has(i + 1)) continue;
    // what begins here and ends further on
    let long = t, j = i; const ends = [t.length]; while (runs(j, j + 1) && last.has(j + 1) && long.length < t.length + w.length + 1 && j < i + 12) { long += ' ' + words(++j); ends.push(long.length); }
    const over = hits(long).find(m => m.index < t.length && m.index + m[0].length > t.length + 1); if (!over) continue;
    const to = ends.findIndex(e => e >= over.index + over[0].length), marked = Array.from({ length: to + 1 }, (_, k) => words(i + k)).join(' ¶ '), shift = to * 2;
    out.push({ at: i, through: i + to, count: 1, text: matchWindow(marked, over.index, over[0].length + shift) });
  }
  return out;
}

// the same block for programs
const KIND = { h: 'heading', p: 'paragraph', li: 'item', tr: 'row', pre: 'code', dt: 'term', dd: 'definition', caption: 'caption', summary: 'summary', blockquote: 'quote' };
export const record = (B, i, id, isMain) => { const b = B[i], h = b.kind === 'h' ? -1 : under(B, i); return { id: id(i), kind: b.kind === 'pre' && b.prose ? 'paragraph' : KIND[b.kind] || 'paragraph', ...(isMain(b) ? {} : { part: 'rest' }), ...(b.level ? { level: b.level } : {}), ...(b.by ? { comment: b.by } : {}), ...(h >= 0 ? { section: id(h) } : {}), ...(b.label ? { label: b.label } : {}), ...(b.depth || b.deep ? { depth: b.depth || b.deep } : {}), ...(b.parent >= 0 ? { parent: id(b.parent) } : {}), ...(b.n !== undefined ? { number: b.n } : {}), ...(b.sign ? { marker: b.sign } : {}), ...(b.table ? { table: b.table, header: !!b.head, cells: b.cells } : {}), ...(b.of ? { table: b.of } : {}), ...(b.lang ? { language: b.lang } : {}), ...(b.page ? { page: b.page } : {}), ...(b.ids?.length ? { anchor: b.ids.at(-1) } : {}), ...(b.hidden ? { hidden: true, hidden_by: b.hidden } : b.collapsed ? { collapsed: true } : {}), text: b.lay || b.text, ...(b.raw ? { with_struck: b.raw } : {}) }; };
// where every link leads, worked out from the address the page really came from and its own <base>
export function linksOf(doc, final) {
  const base = baseOf(doc, final), here = final.replace(/#.*$/, '');
  return (doc.links || []).map(l => kindOf(l)).map(l => { const s = shown(l.address); return s === l.address ? l : { ...l, address: s, secret: true }; });
  function kindOf(l) { const u = to(l.href, base); if (!u) return { ...l, address: l.href, kind: 'none' };
    if (u.hash && u.href.replace(/#.*$/, '') === here) return { ...l, address: u.href, kind: 'here', target: spotOf(doc.page, u.hash.slice(1)) };
    if (!/^https?:$/.test(u.protocol)) return { ...l, address: u.href, kind: 'none' }; return { ...l, address: u.href, kind: /^file:/.test(final) ? 'other_site' : within(final, u) && !u.username && !u.password ? 'page' : 'other_site' }; }
}
const to = (href, base) => { try { return new URL(href, base); } catch { return null; } }, baseOf = (doc, final) => (doc.base && to(doc.base, final)?.href) || final;
export function mediaOf(doc, final) {
  const base = baseOf(doc, final), go = s => !s ? '' : /^data:/i.test(s) ? `${s.slice(0, 40).split(/[;,]/)[0]} (inside the page, ${s.length} characters)` : shown(to(s, base)?.href || s), all = L => L.map(({ src, ...v }) => ({ address: go(src), ...v }));
  return (doc.media || []).filter(m => !m.mute).map(m => ({ ...m, address: go(m.src), ...(m.variants?.length ? { variants: all(m.variants) } : { variants: undefined }), ...(m.poster ? { poster: go(m.poster) } : { poster: undefined }), ...(m.files?.length ? { files: all(m.files) } : { files: undefined }), ...(m.tracks?.length ? { tracks: all(m.tracks) } : { tracks: undefined }) })).map(m => Object.fromEntries(Object.entries(m).filter(([, v]) => v !== undefined)));
}
// where a block can be opened in a browser: the address of the page, at the nearest anchor of its section
const anchor = (B, h, address) => { const a = h >= 0 && B[h].ids?.at(-1); return address.replace(/#.*$/, '') + (a ? '#' + encodeURI(a) : ''); };
export const placeOf = (B, i, id, address) => { const h = under(B, i); return { section: h < 0 ? null : id(h), path: h < 0 ? [] : [...B[h].path, B[h].text], address: anchor(B, h, address) }; };
// an answer as data: per part of the question its state, what is missing and why, and the lines with their ids and roles
const STATE = { full: 'answered', partial: 'partial', none: 'not_found' };
// a line that stands in another section than the passage it came with says where it stands, whatever its role. where it only bears on an
// answer and answers another part of the
// question it is told there, and not under this one as well
// for whoever reads the data no line of a part that is not answered is called the answer: the likeliest ones are the closest, a place to look and no proof
export const pointers = parts => parts.map(p => p.state === 'answered' ? p : { ...p, passages: p.passages.map(x => ({ ...x, lines: x.lines.map(l => l.role === 'answer' ? { ...l, role: 'closest' } : l) })) });
export const evidence = (units, B, id, address, links = [], related) => {
  let owner;
  const about = l => {
    if (l.id === undefined || l.picture >= 0 || !B[l.id]) return {};
    const b = B[l.id], details = (owner ||= ownersOf(B))(l.id);
    if (details.columns && !l.cut && !b.head && !b.group && b.text === l.text &&
        b.cells.length === details.columns.length && b.cells.length <= 32 && b.text.length <= 900) details.cells = b.cells;
    const targets = l.applies || related?.get(l.id);
    if (targets?.every(i => i !== undefined)) details.applies_to = targets.map(i => id(i));
    return details;
  };
  const tells = new Set(units.flatMap(u => u.passages.flatMap(p => p.lines.filter(l => (l.role === 'answer' || l.role === 'closest') && l.id !== undefined).map(l => l.id)))), away = (p, l) => p.id !== undefined && l.id !== undefined && !(l.picture >= 0) && B[l.id]?.kind !== 'h' && under(B, l.id) !== under(B, p.id); return units.map(u => ({ question: u.part, state: STATE[u.state], missing: u.missing, why: u.why, not_on_page: u.unsaid, cut: u.cut || null, passages: u.passages.map(p => ({
  id: p.picture >= 0 ? id('M' + p.picture) : p.id === undefined ? null : id(p.id), ...(p.id === undefined ? { section: null, path: p.place, address: address.replace(/#.*$/, '') } : placeOf(B, p.id, id, address)),
  lines: p.lines.filter(l => !(l.role === 'qualified' && tells.has(l.id) && away(p, l))).map(l => ({ ...(away(p, l) ? (({ path, address }) => ({ path, address }))(placeOf(B, l.id, id, address)) : {}), id: l.picture >= 0 ? id('M' + l.picture) : l.id === undefined ? null : id(l.id), from: l.from, ...(l.hidden ? { hidden: true, hidden_by: l.hidden } : l.collapsed ? { collapsed: true } : {}), ...(l.unseen ? { unseen: l.unseen } : {}), role: l.role, text: l.text, cut: l.cut, ...about(l), ...(k => k.length ? { links: k } : {})(l.id === undefined || l.picture >= 0 ? [] : links.filter(x => x.at === l.id).slice(0, 20).map(({ id, label, address }) => ({ id, label, address }))) })) })) })); };
