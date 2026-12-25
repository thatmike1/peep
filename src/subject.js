// what a line is about. a page tells of several things side by side: rows with a name in front, parts with a heading, tiles that lead to other
// pages, and the one thing the page itself is about. where a question names one of them, a line that stands with another one is about that
// other one, however well its words fit. this is settled from the build of the page alone, before anything is ranked: no kind of page, of
// thing or of question is known here
import { wordsOf, termsOf, degree } from './seek.js';
import { stem } from './lex.js';
import { line } from './view.js';

const PLAIN = new Set('a an the of to in on at by for from with and or not no is are how what when where which who why your our my its this that all more other new'.split(' ').map(stem));
// asked for the others, or for one out of all of them: then nothing on the page is somebody else's
const OPEN = /(?<!\p{L})(?:which|whichever|compar\p{L}*|alternatives?|others?|another|else|instead|similar|related|differ\p{L}*|versus|vs|than|cheap\p{L}*|best|(?:most|least) \p{L}+|every|each|all|any of|list|který|která|které|kteří|jin[éáýí]\p{L}*|ostatní|podobn\p{L}*|srovn\p{L}*|porovn\p{L}*|nejlevněj\p{L}*|nejlepší\p{L}*|welche[rsnm]?|ander\p{L}*|vergleich\p{L}*|günstig\p{L}*|quel(?:le)?s?|autres?|compar\p{L}*|cuál(?:es)?|otr[oa]s?)(?!\p{L})/iu;
const ID = /\d/;
const nameWords = t => [...new Set(wordsOf(t))].filter(w => !PLAIN.has(w));
// a call by its own name, "push(item)" is push
const plain = t => { const m = /^\s*`?([\p{L}_$][\p{L}\p{N}_$.:-]*)\s*[(<]/u.exec(t); return m ? m[1] : t; }, isCall = t => /^\s*`?[\p{L}_$][\p{L}\p{N}_$.:-]*\s*(?:<[^>]*>)?\(/u.test(t);
// the forms of the short things said in a part, with every figure left open: "£#", "from # years", "dries in # hours"
const shapes = (B, own) => { const out = new Set(); for (const i of own) { const b = B[i]; if (b.kind === 'h' || !shown(b)) continue; const t = b.text.toLowerCase().replace(/\d+(?:[.,:]\d+)*/g, '#'); if (!t.includes('#')) continue; if (t.length < 26) out.add(t.replace(/\s+/g, ' ').trim()); const W = t.match(/#|\p{L}+/gu) || []; W.forEach((w, k) => { if (w !== '#') return; if (k > 1) out.add(W.slice(k - 2, k + 1).join(' ')); else if (W[k - 1]) out.add(W.slice(0, k + 1).join(' ')); if (W[k + 1] && W[k + 2]) out.add(W.slice(k, k + 3).join(' ')); }); } return out; };
const shown = b => b.text && !b.hidden && !b.data && b.stated === undefined && b.kind !== 'button' && b.kind !== 'option';
// a part named for an occasion, a surcharge or a discount tells what changes for the others and is none of them: "Holidays" is no rival of "Studio hire"
const WHEN = /^(?:(?:on|in|for|during|at|o|v|ve|na|an|am|im|zu|en|le|les|los|las|el|la) )?(?:the )?(?:(?:public|bank|school|national|group|student|senior|early|late|státní|školní|skupinov\p{L}*|studentsk\p{L}*|jours|días) )?(?:holidays?|vacations?|weekends?|weekdays?|week days|summer|winter|spring|autumn|fall|christmas|easter|high season|low season|off[- ]season|season|january|february|march|april|may|june|july|august|september|october|november|december|(?:mon|tues|wednes|thurs|fri|satur|sun)days?|groups?|discounts?|surcharges?|extras?|extra (?:costs?|charges?|fees?)|supplements?|exceptions?|svátk\p{L}*|prázdnin\p{L}*|víkend\p{L}*|lét\p{L}|zim\p{L}|sezón\p{L}*|slev\p{L}*|příplatk\p{L}*|výjimk\p{L}*|feiertage?n?|wochenenden?|sommer|winter|ferien|rabatte?|zuschläge?|ausnahmen?|fériés|vacances|réductions?|suppléments?|festivos|descuentos?|suplementos?)(?: \d{4})?$/iu;
const memo = new WeakMap();
// the things of a page: groups of siblings, each with its name and the blocks that are its own
export function things(ix, doc) {
  if (memo.has(ix)) return memo.get(ix); const { B } = ix, groups = new Map(), put = (key, kind, it) => { let g = groups.get(key); if (!g) groups.set(key, g = { kind, items: [] }); const had = g.items.find(x => x.name === it.name); if (had) for (const i of it.own) had.own.add(i); else g.items.push({ ...it, own: new Set(it.own), words: nameWords(plain(it.name)) }); };
  const kids = new Map(); B.forEach((b, i) => { const u = b.up ?? -1; if (u >= 0) { const L = kids.get(u); if (L) L.push(i); else kids.set(u, [i]); } }); const below = h => { const out = [h], go = u => { for (const j of kids.get(u) || []) if (j > u) { out.push(j); if (B[j].kind === 'h') go(j); } }; go(h); return out; };
  const at = new Map(B.map((b, i) => [b.id, i]).filter(([id]) => id !== undefined)), leads = new Map(); for (const l of doc.links || []) { const i = at.get(doc.page?.[l.at]?.id ?? l.at), t = (l.label || '').replace(/\s+/g, ' ').trim(); if (i === undefined || !t || t.length > 70 || !l.href || /^(?:#|javascript:|mailto:|tel:)/i.test(l.href) || leads.has(i)) continue; if (B[i].text.replace(/\s+/g, ' ').startsWith(t)) leads.set(i, t); }
  B.forEach((b, i) => {
    if (!shown(b) || b.edge) return;
    if (b.kind === 'h') { if (b.level > 1 || B.filter(x => x.kind === 'h' && x.level === 1 && !x.edge).length > 1) put(`h${b.up}/${b.level}`, 'part', { name: b.text, at: i, own: below(i) }); return; }
    if (b.table !== undefined && b.cells?.length > 1 && !b.head && !b.group && ix.table.has(b.table)) { const name = b.cells.find(c => c) || ''; if (name.length < 80) put('t' + b.table, 'row', { name, at: i, own: [i] }); return; }
    if (b.kind === 'dt' && b.dl !== undefined) { const own = [i]; for (let j = i + 1; B[j]?.dl === b.dl && B[j].kind !== 'dt'; j++) own.push(j); put('d' + b.dl, 'term', { name: b.text, at: i, own }); return; }
    // a tile: it opens with a link to another page and goes on to tell something of what is there
    if ((b.kind === 'li' || b.kind === 'p' || b.kind === 'dd') && !b.by && b.text.length < 400 && leads.has(i) && b.link < .85 && /\p{Lu}|\d/u.test(leads.get(i)) && leads.get(i).split(' ').length < 9) put('l' + b.up, 'tile', { name: leads.get(i), at: i, own: [i] });
  });
  // tiles whose name is a heading of their own
  const out = [...groups.values()].filter(g => g.kind === 'tile' || g.items.length > 1), h1 = B.filter(b => b.kind === 'h' && b.level === 1 && shown(b) && !b.edge); let page = null;
  if (h1.length === 1 || !h1.length && doc.title) { const own = new Set(B.keys()), name = h1[0]?.text || doc.title.split(/\s+[|–—-]\s+/)[0]; page = { name, at: h1.length ? B.indexOf(h1[0]) : -1, own, words: nameWords(name) }; } memo.set(ix, { groups: out, page }); return memo.get(ix);
}
// how much of a name the question says, and in which words
function hits(it, T) { const M = new Set(); for (const w of it.words) if (T.some(t => (t.forms.get(w) || 0) >= .75 && !(ID.test(w) && t.forms.get(w) < 1))) M.add(w); return M; }
const within = (a, b) => [...a].every(x => b.has(x));
// a page about one thing often ends in tiles that lead to others of its kind. asked about this one, "this lamp", "which of these pages' lamps",
// they are not read at all. asked for others, or for one of them by name, they are
const ELSE = /(?<!\p{L})(?:alternatives?|others?|another|else|instead|similar|related|than|also|jin[éáýí]\p{L}*|ostatní|podobn\p{L}*|ander\p{L}*|ähnlich\p{L}*|autres?|similaires?|otr[oa]s?)(?!\p{L})/iu, THESE = /(?<!\p{L})(?:this|these|those|its?|compar\p{L}*|t(?:ento|ato|oto|yto|ěchto)|srovn\p{L}*|porovn\p{L}*|diese[rsmn]?|vergleich\p{L}*|ce(?:tte|t|s)?|est[eao]s?)(?!\p{L})/iu;
// the word a name is about: the last one before "for", "in", a dash or a comma
const headOf = name => nameWords(name.split(/\s+(?:[–—|-]|for|with|of|in|on|from|by|für|mit|von|im|pro|na|ve?|pour|de|en|avec|para|con)\s+|[,(:|–—]/iu)[0] || name).filter(w => !ID.test(w)).at(-1);
// the tiles of a page that is about one thing: what it tells comes first, and they lead on to others
function tiles(ix, doc) {
  const { groups, page } = things(ix, doc), { B } = ix; if (!page || page.at < 0) return null; const G = groups.filter(g => g.kind === 'tile' && g.items.every(y => y.name !== page.name && B[y.at].up !== page.at && B[y.at].up > page.at)); if (!G.length) return null;
  const own = new Set(G.flatMap(g => g.items.flatMap(y => [...y.own]))), first = Math.min(...own), before = B.filter((b, i) => i > page.at && i < first && shown(b) && !b.edge && b.kind !== 'h').length, after = B.filter((b, i) => i > Math.max(...own) && shown(b) && !b.edge && b.kind !== 'h').length; return before < 2 || after > before ? null : { page, G, own };
}
export const around = (ix, doc) => tiles(ix, doc)?.own;
// is a tile named: by most of its name, or by the word it is about. "the drill light" on the page of a drill is a light of that drill, though
// a work light stands among the tiles
function called(y, T, q, page) { const N = hits(y, T); if (!N.size) return N; if (N.size / y.words.length >= .5 && !y.words.some(w => ID.test(w) && !N.has(w))) return N; const h = headOf(y.name), t = T.find(t => (t.forms.get(h) || 0) >= .75), top = T.find(t => (t.forms.get(headOf(page.name)) || 0) >= .75); return !N.has(h) || t && top && new RegExp(`(?<!\\p{L})${top.word}(?:['’]s)?\\s+${t.word}(?!\\p{L})`, 'iu').test(q) ? new Set() : N; }
export function aside(ix, doc, q) {
  if (ELSE.test(q)) return null; const s = tiles(ix, doc); if (!s) return null; const { page, G, own } = s, T = termsOf(ix, q), M = hits(page, T);
  const named = G.some(g => g.items.some(y => { const N = called(y, T, q, page); return N.size && (!within(N, M) || N.size > M.size || N.size === M.size && y.words.every(w => N.has(w))); })); return !named && (M.size && (M.size / page.words.length >= .5 || M.has(headOf(page.name))) && !page.words.some(w => ID.test(w) && !M.has(w) && T.some(t => ID.test(t.word) && t.word.length === w.length)) || THESE.test(q)) ? own : null;
}
// lines that all stand in tiles nobody asked for: whose they are
// the tiles nobody asked for, where some of the lines stand in them and some do not
export function strays(ix, doc, q, L) { if (OPEN.test(q) || ELSE.test(q)) return null; const s = tiles(ix, doc); if (!s || !L.some(i => s.own.has(i)) || L.every(i => s.own.has(i))) return null; const T = termsOf(ix, q); return s.G.some(g => g.items.some(y => called(y, T, q, s.page).size)) ? null : s.own; }
export function tileOf(ix, doc, q, L) {
  if (OPEN.test(q) || ELSE.test(q) || !L.length) return ''; const s = tiles(ix, doc); if (!s || !L.every(i => s.own.has(i))) return ''; const T = termsOf(ix, q), Y = s.G.flatMap(g => g.items).filter(y => L.some(i => y.own.has(i))); return Y.some(y => called(y, T, q, s.page).size) ? '' : Y[0].name;
}
// "exit code 1" where the codes are 0, 2 and 3: the list has no such row, and no row of it is the answer
const CODE = /^\p{L}{0,3}[-_ ]?\d+[\p{L}\d.]*$/u;
export function uncoded(ix, doc, q) {
  const { B } = ix; for (const g of things(ix, doc).groups) { if (g.kind !== 'row' || g.items.length < 3 || !g.items.every(y => CODE.test(y.name.trim()))) continue; const at = g.items[0].at, head = ix.table.get(B[at].table), H = [...wordsOf(B[head]?.cells?.[0] || ''), ...wordsOf(B[B[at].up]?.text || '')].filter(w => w.length > 2 && !PLAIN.has(w)); if (!H.length) continue;
    for (const m of q.matchAll(/(\p{L}{3,})\s+(?:(?:no|nr|number|č)\.?\s*|#)?(\p{L}{0,3}[-_]?\d+[\p{L}\d]*(?:\.\d+)*)(?![\p{L}\d])/giu)) { if (!wordsOf(m[1]).some(w => H.includes(w) || H.includes(stem(w)))) continue; const id = m[2].toLowerCase(); if (g.items.some(y => y.name.trim().toLowerCase() === id || y.name.trim().toLowerCase().endsWith(id) && !/\d/.test(y.name.trim().toLowerCase().slice(0, -id.length).at(-1) || ''))) return null; return { id: m[2], own: new Set(g.items.flatMap(y => [...y.own])), names: g.items.map(y => y.name.trim()), what: m[1] }; } } return null;
}
// { name, own, rest, foreign, of } : the thing a question names, the blocks that are its own, and those that belong to something else beside it
export function subject(ix, doc, q) {
  if (OPEN.test(q)) return null; const { groups, page } = things(ix, doc), { B } = ix, T = termsOf(ix, q); if (!T.length) return null; const picks = [], foreign = new Map();
  // parts of a page are things of one sort where their names are built alike or where they tell the same of themselves. "Paying" beside three
  // courses is no fourth course, and what it says holds for all of them
  const alike = (x, y) => WHEN.test(x.name.trim()) === WHEN.test(y.name.trim()) && (isCall(x.name) && isCall(y.name) || x.words.some(w => y.words.includes(w)) || [...(x.shapes ||= shapes(B, x.own))].some(k => (y.shapes ||= shapes(B, y.own)).has(k)));
  // "Vesta 9" is not the Vesta 9 Mini. and where both are asked about, neither is beside the point
  const twice = (X, y) => { const W = X.words, L = wordsOf(q); for (let i = 0; i + W.length <= L.length; i++) if (W.every((w, k) => L[i + k] === w)) { const rest = new Set([...L.slice(0, i), ...L.slice(i + W.length)]); return y.words.every(w => rest.has(w)); } return false; }, longer = (X, M, y, N) => N.size === M.size && M.size === X.words.length && y.words.length > X.words.length;
  const beside = (X, M, items, part) => { for (const y of items) { if (y === X || part && !alike(X, y)) continue; const N = hits(y, T); if ((N.size < M.size || longer(X, M, y, N)) && within(N, M) && !twice(X, y)) for (const i of y.own) if (i !== X.at && !(X.own !== page?.own && X.own.has(i)) && !foreign.has(i)) foreign.set(i, { y, X, M, N }); } };
  const home = (w, it) => { let a = 0, z = 0; for (const n of ix.posts.get(w) || []) { const i = ix.S[n].i; if (B[i].edge || B[i].kind === 'h' && B[i].level === 1) continue; if (it.own.has(i)) a++; else z++; } return a >= z && a > 0; };
  for (const g of groups) {
    const L = g.items.map(it => ({ it, M: hits(it, T) })).filter(x => x.M.size).sort((a, b) => b.M.size - a.M.size || b.M.size / b.it.words.length - a.M.size / a.it.words.length); if (!L.length) continue; const { it, M } = L[0], ids = it.words.filter(w => ID.test(w));
    // a name counts as said when most of it is, and every figure in it. two that are named equally well leave it open
    if (M.size / it.words.length < .5 || ids.some(w => !M.has(w)) || L[1] && L[1].M.size === M.size && L[1].M.size / L[1].it.words.length === M.size / it.words.length) continue;
    // of half a name that word has to be at home there: "train" on the pages of a railway does not mean the night train
    if (M.size < it.words.length && ![...M].some(w => ID.test(w) || home(w, it))) continue;
    picks.push({ it, M, kind: g.kind, g }); beside(it, M, g.items, g.kind === 'part');
  }
  // the page's own subject against the tiles on it, which are other pages' subjects
  if (page) { const M = hits(page, T), ids = page.words.filter(w => ID.test(w)), tile = picks.find(p => p.kind === 'tile' && p.M.size > M.size && within(M, p.M)), all = groups.filter(g => g.kind === 'tile').flatMap(g => [...g.items].flatMap(y => [...y.own]));
    // asked about one of the others: what the page says outside the tiles, it says of its own subject
    if (tile && M.size && !within(new Set(page.words), M)) { const N = M; for (const i of B.keys()) if (!all.includes(i) && B[i].kind !== 'h' && !B[i].edge && !foreign.has(i)) foreign.set(i, { y: page, X: tile.it, M: tile.M, N }); }
    if (M.size && M.size / page.words.length >= .5 && !ids.some(w => !M.has(w))) { const tiles = groups.filter(g => g.kind === 'tile').flatMap(g => g.items).filter(y => y.name !== page.name); if (tiles.length && !tiles.some(y => { const N = hits(y, T); return N.size && (!within(N, M) || N.size >= M.size); })) { for (let k = picks.length - 1; k >= 0; k--) if (picks[k].kind === 'tile') picks.splice(k, 1); picks.push({ it: page, M, kind: 'page' }); beside(page, M, tiles); } } }
  if (!picks.length) return null;
  // a line that says itself that it is about the thing is about it, wherever it stands. so is one inside a smaller thing that was named
  const said = (i, X, M, N) => { const rare = [...M].filter(w => !N.has(w)); if (!rare.length) return false; const bag = new Set(wordsOf([B[i].text, B[i].label || ''].join('\n'))), top = rare.sort((a, b) => (ix.posts.get(a)?.length || 0) - (ix.posts.get(b)?.length || 0))[0], t = T.filter(t => rare.some(w => (t.forms.get(w) || 0) >= .75)), n = rare.filter(w => bag.has(w) || t.some(x => (x.forms.get(w) || 0) >= .75 && degree(x, y => bag.has(y)) >= .75)); return n.includes(top) && n.length >= rare.length / 2; };
  for (const [i, f] of [...foreign]) if (said(i, f.X, f.M, f.N) || picks.some(p => p.kind !== 'page' && p.it !== f.X && p.it.own.has(i) && p.it.own.size < f.y.own.size)) foreign.delete(i);
  return { picks, foreign, T };
}
// a sentence that names another thing of the page and not the one that was asked for, in whatever part it stands: "the bakery stays shut" and the mill
export function ofAnother(ix, doc, q) {
  const s = subject(ix, doc, q), G = (s?.picks || []).filter(p => p.g); if (!G.length) return () => false; return i => { const bag = ix.bag(i), full = y => y.words.length > 0 && y.words.every(w => bag.has(w)); return G.some(p => !full(p.it) && p.g.items.some(y => y !== p.it && !p.it.words.some(w => y.words.includes(w)) && full(y) && !hits(y, s.T).size)); };
}
// a row that is named in full, in a table with a column the question names too, is no "not found", though its cells hold bare figures
export function crossing(ix, q, doc) {
  const s = subject(ix, doc, q), { B } = ix, row = s?.picks.find(p => p.kind === 'row' && p.M.size === p.it.words.length), i = row?.it.at, h = row && ix.table.get(B[i].table); if (h === undefined) return null; const head = new Set(wordsOf(B[h].text));
  return s.T.some(t => !t.kind && ![...row.M].some(w => (t.forms.get(w) || 0) >= .75) && degree(t, w => head.has(w)) >= .75) ? { at: [i], lines: new Map([[h, line(B[h])], [i, line(B[i])]]), sure: false, doubt: `the row of “${row.it.name}” does not say in words what its figures are` } : null;
}
