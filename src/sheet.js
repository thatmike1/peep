// a printed page has no tables and no headings, only words that stand somewhere. where they stand tells what they are: figures under each
// other are a column, a line that comes back on every page is no part of the text, large letters are a heading and small raised ones a power.
// this works on the positions pdftotext gives and changes no word. whatever is not clear stays the plain text it was
const LEVEL = 0, PAGE = 1, FLOW = 2, BLOCK = 3, LINE = 4, LEFT = 6, TOP = 7, WIDE = 8, HIGH = 9, TEXT = 11;
// how the text is marked for the parser: a row of a table and its head, the border of two cells, a cell that is the one before it reaching on,
// a line that repeats on every page, a heading with its rank, a line that is none
export const MARK = { row: '\x1e', head: '\x1d', cell: '\x1f', same: '\x1a', edge: '\x0e', title: '\x01', plain: '\x0f' };
const median = L => { const s = [...L].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; };

// pages of flows of lines of words
export function wordsOf(tsv) {
  const pages = []; let line = null, was = ''; for (const row of tsv.split('\n')) { const c = row.split('\t'); if (c[LEVEL] === '1') { pages.push({ wide: +c[WIDE], high: +c[HIGH], lines: [] }); was = ''; continue; } if (c[LEVEL] !== '5' || !pages.length) continue; const text = c.slice(TEXT).join('\t').trim(); if (!text) continue;
    const key = `${c[FLOW]}.${c[BLOCK]}`, own = `${key}.${c[LINE]}`, w = { x: +c[LEFT], y: +c[TOP], w: +c[WIDE], h: +c[HIGH], text }; if (own !== was) { line = { block: key, words: [] }; pages.at(-1).lines.push(line); was = own; } line.words.push(w); }
  for (const p of pages) for (const l of p.lines) { l.h = median(l.words.map(w => w.h)); l.x = Math.min(...l.words.map(w => w.x)); l.right = Math.max(...l.words.map(w => w.x + w.w)); l.y = median(l.words.map(w => w.y)); l.turned = l.words.some(w => w.text.length > 2) && l.words.filter(w => w.text.length > 2).every(w => w.h > w.w * 1.15); if (l.turned) l.h = median(l.words.map(w => w.w)); }
  // a raised figure is at times handed over as a line of its own. it goes back to the figure it stands on
  for (const p of pages) for (let i = p.lines.length - 1; i >= 0; i--) { const l = p.lines[i], w = l.words[0]; if (l.words.length > 1 || !/^[-−–]?\d{1,3}$/.test(w.text)) continue; const on = p.lines.find(x => { const z = x.words.at(-1); return x !== l && /\d$/.test(z.text) && Math.abs(w.x - z.x - z.w) < 1.5 && w.h < z.h * .85 && w.y < z.y + z.h * .3 && w.y + w.h > z.y && w.y + w.h < z.y + z.h * .88; }); if (on) { on.words.push(w); on.right = Math.max(on.right, w.x + w.w); p.lines.splice(i, 1); } }
  // the number of a section often stands apart from its name, on the same line
  for (const p of pages) for (let i = p.lines.length - 1; i >= 0; i--) { const a = p.lines[i]; if (a.words.length !== 1 || a.turned || !/^(?:\d+|[A-Z])(?:\.\d+)*\.?$/.test(a.words[0].text)) continue; const b = p.lines.find(b => b !== a && !b.turned && Math.abs(a.y + a.h / 2 - b.y - b.h / 2) < a.h * .3 && b.x > a.right && b.x - a.right < a.h * 3 && Math.abs(a.h - b.h) < a.h * .1 && /^\p{Lu}/u.test(b.words[0].text) && b.words.length < 14 && !p.lines.some(c => c !== a && c !== b && Math.abs(a.y - c.y) < a.h * .5 && c.x > a.x)); if (b) { b.words = [...a.words, ...b.words]; b.x = a.x; p.lines.splice(i, 1); } }
  return pages;
}
// words that touch are one. a figure raised beside another figure is a power: 10 with a small 20 above it is not 1020
const join = L => { let out = ''; L.forEach((w, i) => { const p = L[i - 1]; if (!p) { out = w.text; return; } const gap = w.x - (p.x + p.w), power = (/\d$/.test(p.text) && /^[-−–]?\d{1,3}$/.test(w.text) || /(?:^|[\s(·*/+−-])(?:\p{L}|[kcdm]m|ft)$/u.test(p.text) && /^[-−–]?\d$/.test(w.text)) && w.h < p.h * .85 && w.y + w.h < p.y + p.h - p.h * .12 && gap < p.h * .2; out += power ? '^' + w.text : (gap < Math.min(p.h, w.h) * .08 && gap > -p.h ? '' : ' ') + w.text; }); return out; };
export const textOf = l => l.turned ? l.words.map(w => w.text).join(' ') : join(l.words);

const AMOUNT = /^[(−–-]?\p{Sc}?\d[\d.,]*%?\)?$/u;
// pieces of a line that stand apart from each other. two amounts side by side are two, also where a narrow table leaves little room
function pieces(line) { const out = []; for (const w of line.words) { const p = out.at(-1); if (p && w.x - p.right < Math.max(w.h, p.h) * (AMOUNT.test(p.words.at(-1).text) && AMOUNT.test(w.text) ? .42 : 1.1)) { p.words.push(w); p.right = Math.max(p.right, w.x + w.w); } else out.push({ words: [w], x: w.x, right: w.x + w.w, y: w.y, h: w.h, line }); } for (const p of out) { p.y = median(p.words.map(w => w.y)); p.h = median(p.words.map(w => w.h)); p.text = join(p.words); } return out; }
const lap = (a, b) => Math.min(a.right, b.right) - Math.max(a.x, b.x);
// what stands at the same height
function rowsOf(P) { const out = []; for (const p of [...P].sort((a, b) => a.y + a.h / 2 - b.y - b.h / 2)) { const mid = p.y + p.h / 2, r = out.at(-1); if (r && Math.abs(mid - r.mid) < Math.min(p.h, r.h) * .45) { r.P.push(p); r.mid = (r.mid * (r.P.length - 1) + mid) / r.P.length; r.h = Math.max(r.h, p.h); } else out.push({ P: [p], mid, h: p.h }); } for (const r of out) { r.P.sort((a, b) => a.x - b.x); r.y = Math.min(...r.P.map(p => p.y)); r.end = Math.max(...r.P.map(p => p.y + p.h)); } return out; }
const FIGURE = /^[(\[−–-]?\s*(?:\p{Sc}|[A-Z]{3}\s)?\s*[−–-]?\d[\d.,\s]*(?:[·×x]\s*10(?:\^[-−]?\d+)?)?\s*(?:%|\p{Sc}|[a-zA-Z]{1,3})?[)\]*†‡]*$|^(?:[—–-]|n\/a|N\/A|[✓✔✗✘●•■xX\ue000-\uf8ff])$/u;

// the borders that stay free all the way down
function columns(rows) {
  const ends = [...new Set(rows.flatMap(r => r.P.flatMap(p => [p.x, p.right])))].sort((a, b) => a - b), most = Math.floor(rows.length * .2), cols = []; let from = null, free = 0;
  for (let i = 0; i + 1 < ends.length; i++) { const x = ends[i], right = ends[i + 1], n = rows.filter(r => r.P.some(p => p.x < right - .01 && p.right > x + .01)).length; if (n > most) { if (from === null || free >= 1.5) { if (from !== null) cols.push(from); from = { x, right }; } else from.right = right; free = 0; } else free += right - x; } if (from) cols.push(from);
  // a border counts where it is free from top to bottom but for those few, and what lies between two of them is one column
  return cols;
}
const lined = (L, off) => { const m = median(L); return L.filter(v => Math.abs(v - m) <= off).length / L.length; };
function tableOf(run) {
  // heads often reach over several columns, so the borders are taken from the rows below them. how many rows those are is tried out
  for (let top = 0; top <= Math.min(4, run.length - 3); top++) {
    const body = run.slice(top), full = body.filter(r => r.P.length > 1); if (full.length < 3) return null; const cols = columns(full); if (cols.length < 2 || cols.length > 24) continue; const n = cols.length;
    const at = p => cols.map((c, i) => lap(p, c) > Math.min(2, (p.right - p.x) / 2) ? i : -1).filter(i => i >= 0), grid = full.map(r => { const g = Array(n).fill(null); for (const p of r.P) for (const i of at(p)) g[i] = g[i] ? { ...g[i], text: g[i].text + ' ' + p.text } : p; return g; });
    const held = cols.map((_, i) => grid.map(g => g[i]).filter(Boolean)); if (held.some(L => L.length < Math.max(2, full.length * .3))) continue; if (grid.filter(g => g.filter(Boolean).length > n / 2).length < grid.length * .6) continue;
    // each column keeps to a line, at its left, its right or its middle
    if (held.some(L => Math.max(lined(L.map(p => p.x), 2.5), lined(L.map(p => p.right), 2.5), lined(L.map(p => (p.x + p.right) / 2), 3)) < .6)) continue;
    // columns of running text are a page set in columns, and a mark before a line is a list
    const words = held.map(L => median(L.map(p => p.text.split(/\s+/).length))), figures = held.map(L => L.filter(p => FIGURE.test(p.text)).length / L.length), prose = held.map((L, i) => words[i] >= 5 && figures[i] < .3 && median(L.map(p => (p.right - p.x) / (cols[i].right - cols[i].x))) > .7);
    if (prose.filter(Boolean).length > 1 || words.some(w => w > 14)) continue; const heading = full[0].P.length >= n && full[0].P.every(p => /\p{L}{2}/u.test(p.text) && !/\d/.test(p.text));
    if (n === 2 && !heading && held[0].filter(p => /^(?:[•▪◦●■○*–—-]|\[?\(?(?:\d{1,3}|[a-z]|[ivx]+)[\].):]{0,2})$/i.test(p.text)).length >= held[0].length * .6) return null;
    // the boxes of a drawing stand in line as well: half of the places empty, or the same word in all of them
    const filled = grid.flat().filter(Boolean).length / (grid.length * n), echo = grid.filter(g => { const T = g.filter(Boolean).map(p => p.text.replace(/\d+/g, '#')); return T.length > 1 && new Set(T).size === 1 && !FIGURE.test(T[0]); }).length; if (!figures.some(f => f >= .5) && (filled < .7 || echo > grid.length * .3)) continue; if (grid.flat().some(p => p && /\.{5}|(?:\. ){4}|…{2}/.test(p.text))) return null;
    // two columns without a figure in the second are more often a form or a pair of lists than a table
    if (!figures.some(f => f >= .5) && (n < 3 || full.length < 4 || prose.some(Boolean) || words.some(w => w > 5))) continue;
    return { cols, at, top, rows: run };
  }
  return null;
}
// cells of several lines: the lines of one row stand closer to each other than to the next row. where two rows of figures would run into
// one, the wider steps only set groups of rows apart, and nothing is put together
function whole(rows, at) {
  const steps = rows.slice(1).map((r, i) => r.y - Math.max(...rows.slice(0, i + 1).slice(-4).map(x => x.end))), S = [...steps].sort((a, b) => a - b), h = median(rows.map(r => r.h)); let k = -1, jump = h * .3; for (let i = 0; i + 1 < S.length; i++) if (S[i + 1] - S[i] > jump) { jump = S[i + 1] - S[i]; k = i; } if (k < 0 || S.length - k - 1 < 2) return null; const wall = (S[k] + S[k + 1]) / 2, out = [];
  rows.forEach((r, i) => { if (i && steps[i - 1] < wall) out.at(-1).push(r); else out.push([r]); });
  for (const g of out) { const first = g.filter(r => r.P.some(p => at(p)[0] === 0)).length, twice = new Map(); for (const r of g) for (const p of r.P) if (FIGURE.test(p.text)) for (const i of at(p)) if (i) twice.set(i, (twice.get(i) || 0) + 1); if (g.length > 8 || first > 1 && [...twice.values()].some(v => v > 1)) return null; }
  return out.map(g => ({ P: g.flatMap(r => r.P), y: g[0].y, end: Math.max(...g.map(r => r.end)), h, parts: g.length }));
}
// "$10,000 - $20,000 - $30,000 -" over three columns: every part stands over its own
function cut(p, cols, at) { const L = at(p); if (L.length < 2) return [p]; const parts = L.map(() => []); for (const w of p.words) { const mid = w.x + w.w / 2; let k = 0; while (k < L.length - 1 && mid > (cols[L[k]].right + cols[L[k + 1]].x) / 2) k++; parts[k].push(w); } if (parts.some(q => !/^[(−–-]?\p{Sc}?\d[\d.,]*%?\)?(?:\s*[-–—])?$/u.test(join(q)))) return [p]; return parts.map((words, k) => ({ ...p, words, x: Math.max(words[0].x, cols[L[k]].x), right: Math.min(words.at(-1).x + words.at(-1).w, cols[L[k]].right), text: join(words) })); }
// what a name in the head stands over: also the column it only touches, when most of it lies in the gap between two
const over_ = (cols, at) => p => { const L = at(p), wide = p.right - p.x; if (L.length > 1) return L; const next = cols.findIndex(c => c.x > (p.x + p.right) / 2), k = L[0] ?? -1; if (k >= 0) { const c = cols[k]; if (k + 1 < cols.length && p.right - c.right > wide * .5 && p.right > cols[k + 1].x - (cols[k + 1].x - c.right) * .5) return [k, k + 1]; if (k > 1 && c.x - p.x > wide * .5 && p.x < cols[k - 1].right + (c.x - cols[k - 1].right) * .5) return [k - 1, k]; return L; } return next > 1 ? [next - 1, next] : L; };
// the columns one cell of the table belongs to. a value set in the middle of two columns is one for both of them. a long one that only runs
// over the edge of its own column says nothing of the next
const reach_ = (cols, at, rows) => { const held = cols.map((_, i) => rows.flatMap(r => r.P).filter(p => { const L = at(p); return L.length === 1 && L[0] === i; })), left = held.map(L => median(L.map(p => p.x))), right = held.map(L => median(L.map(p => p.right)));
  return p => { const L = at(p), wide = p.right - p.x, mid = (p.x + p.right) / 2, midst = (a, z) => Math.abs(mid - (cols[a].x + cols[z].right) / 2) <= Math.max(3, Math.min(8, wide * .1));
    if (L.length > 1) { const a = L[0], z = L.at(-1); if (midst(a, z) || L.every(i => lap(p, cols[i]) >= (cols[i].right - cols[i].x) * .6)) return L; if (Math.abs(p.x - left[a]) <= 2.5) return [a]; if (Math.abs(p.right - right[z]) <= 2.5) return [z]; const most = L.reduce((x, i) => lap(p, cols[i]) > lap(p, cols[x]) ? i : x); return lap(p, cols[most]) >= wide * .7 ? [most] : L; }
    if (L.length && lap(p, cols[L[0]]) >= wide * .6) return L; const k = cols.findIndex((c, i) => i && i + 1 < cols.length && c.x <= mid && mid <= cols[i + 1].right && midst(i, i + 1)); return k > 0 ? [k, k + 1] : L; }; };
function build({ cols, at, top, rows }) {
  let lines = whole(rows, at); if (lines && !lines.some((r, i) => i && r.parts > 1 && lines.slice(0, i).reduce((a, x) => a + x.parts, 0) > top)) lines = null; if (lines) { rows = lines; top = Math.min(top, 1); } rows = rows.map(r => ({ ...r, P: r.P.flatMap(p => cut(p, cols, at)) }));
  const reach = reach_(cols, at, rows.slice(top)), n = cols.length, out = rows.map((r, k) => { const c = Array(n).fill(''), own = Array(n).fill(false); for (const p of r.P) { let L = k < top ? over_(cols, at)(p) : reach(p); if (!L.length) { const mid = (p.x + p.right) / 2; L = [cols.reduce((a, x, i) => Math.abs((x.x + x.right) / 2 - mid) < Math.abs((cols[a].x + cols[a].right) / 2 - mid) ? i : a, 0)]; } L.forEach((i, j) => { if (j && !c[i]) { c[i] = MARK.same; } else if (!j || c[i] !== MARK.same) c[i] = c[i] && c[i] !== MARK.same ? c[i] + ' ' + p.text : p.text; own[i] = true; }); } return { c, r, k }; });
  // the head goes as far as nothing below the first column is a figure
  let h = out.findIndex(x => x.c.slice(1).some(t => FIGURE.test(t)) && x.c.slice(1).filter(t => t && t !== MARK.same).filter(t => FIGURE.test(t) && !/^(?:19|20)\d\d$/.test(t)).length >= Math.max(1, x.c.slice(1).filter(t => t && t !== MARK.same).length / 2)); const names = !!out[0].c.every(Boolean) && !out[0].c.some(t => /\d{2}/.test(t)); if (lines) h = h === 0 ? 0 : names ? 1 : 0; else if (h < 0) h = Math.max(top, 1); else if (h > 4) h = names ? 1 : 0;
  const flat = c => c.map((t, i) => { let k = i; while (c[k] === MARK.same) k--; return c[k]; }), heads = out.slice(0, h), body = out.slice(h), res = [];
  // a head of several lines is one head: what stands over a column, from the top down
  if (heads.length) { const L = heads.map(x => flat(x.c)); res.push({ head: true, c: cols.map((_, i) => L.map(c => c[i]).filter((t, k, a) => t && t !== a[k - 1]).join(' ')) }); }
  for (const x of body) { const p = res.at(-1), empty = !x.c[0] && x.c.some(Boolean); // a cell that goes on in the next line, closer to it than one row is to another
    if (empty && p && !p.head && x.r.y - p.end < x.r.h * .35 && !x.c.some(t => FIGURE.test(t)) && x.c.every((t, i) => !t || t !== MARK.same && p.c[i] && p.c[i] !== MARK.same)) { x.c.forEach((t, i) => { if (t) p.c[i] += ' ' + t; }); p.end = x.r.end; continue; } res.push({ c: x.c, end: x.r.end }); }
  // a second line of a head, over some of the columns only
  while (res.length > 3 && res[0].head && !res[1].c[0] && res[1].c.every(t => !t || t !== MARK.same && !/\d/.test(t) && t.split(' ').length < 3)) { res[1].c.forEach((t, i) => { if (t) res[0].c[i] += ' ' + t; }); res.splice(1, 1); }
  // sentences cut up line by line are no rows. then the plain text, cell after cell, is the better reading
  const rest = res.filter(r => !r.head), odd = rest.filter(r => { const full = r.c.filter(t => t && t !== MARK.same); return (!r.c[0] || full.length < 2 && n > 2) && !full.some(t => FIGURE.test(t)); }).length; if (rest.length < 2 || odd > rest.length * .15 || median(rest.flatMap(r => r.c.slice(1).filter(t => t && t !== MARK.same).map(t => t.length))) > 110 || rest.filter(r => r.c.some((t, i) => i && /^\p{Ll}/u.test(t) && t.includes(' ') && !r.c[0])).length > 1) return null;
  return res;
}
// the tables of a page, each with the lines it is made of
function tablesOf(page) {
  const P = page.lines.filter(l => !l.edge && !l.turned && l.right - l.x > 0).flatMap(pieces), rows = rowsOf(P), out = []; let run = [], single = 0;
  const end = () => { while (run.length && run.at(-1).P.length < 2) run.pop(); while (run.length && run[0].P.length < 2) run.shift(); let L = run; run = []; single = 0; if (L.length < 3) return;
    // what is no table as a whole may have one in it, below some lines that only look like its head
    for (let from = 0; from <= Math.min(12, L.length - 3); from++) { const t = L[from].P.length > 1 && tableOf(L.slice(from)); if (t) { // a name over several columns, alone on its line above the head
      const over = rows[rows.indexOf(L[from]) - 1], q = over?.P[0]; if (over?.P.length === 1 && !/\d|[.:;,]$/.test(q.text) && L[from].y - over.end < over.h * .8 && q.x > t.cols[0].right && over_(t.cols, t.at)(q).length > 1) { t.rows = [over, ...t.rows]; t.top++; } const built = build(t); if (built) out.push({ ...t, built }); return; } } };
  rows.forEach((r, i) => { const p = rows[i - 1]; if (run.length && r.y - p.end > Math.max(r.h, p.h) * 1.9) end(); if (r.P.length > 1) { run.push(r); single = 0; } else if (run.length) { if (++single > 2) end(); else run.push(r); } }); end(); return out;
}
// what comes back at the same place on page after page: the title of the work, a date, the number of the page
function repeated(pages) {
  if (pages.length < 3) return; const seen = new Map(); pages.forEach((p, n) => { for (const l of p.lines) { const y = l.y / p.high; if (y > .11 && y < .89 && l.right - l.x > l.h * 1.5 || y > .11 && y < .89 && l.x > p.wide * .08 && l.right < p.wide * .92) continue; const t = textOf(l), key = `${Math.round(y * 60)}|${t.replace(/\d+|\b[ivxl]+\b/g, '#')}`; if (t.length > 160) continue; let x = seen.get(key); if (!x) seen.set(key, x = { on: new Set(), L: [] }); x.on.add(n); x.L.push(l); } });
  for (const [key, x] of seen) if (x.on.size >= Math.max(3, Math.min(pages.length * .25, 12))) for (const l of x.L) l.edge = true;
}
// the whole text again, with marks where the place says more than the words do. nothing at all where the two readings do not agree
export function sheets(tsv) {
  const pages = wordsOf(tsv); if (!pages.length) return null; repeated(pages);
  const sizes = new Map(); for (const p of pages) for (const l of p.lines) if (!l.edge) { const h = Math.round(l.h * 2) / 2; sizes.set(h, (sizes.get(h) || 0) + l.words.length); } const usual = [...sizes].sort((a, b) => b[1] - a[1])[0]?.[0] || 0, large = l => !l.edge && !l.turned && l.h >= usual * 1.12, all = pages.reduce((n, p) => n + p.lines.length, 0), big = pages.reduce((n, p) => n + p.lines.filter(large).length, 0);
  // the sizes that headings come in, those that hardly differ taken as one
  const ranks = []; for (const h of [...new Set(pages.flatMap(p => p.lines.filter(large).map(l => l.h)))].sort((a, b) => b - a)) if (!ranks.length || h < ranks.at(-1) * .93) ranks.push(h); const rank = h => Math.min(4, 1 + Math.max(0, ranks.findLastIndex(r => h <= r * 1.001)));
  let tables = 0; const out = pages.map(p => { const T = tablesOf(p), of = new Map(); T.forEach(t => { for (const r of t.rows) for (const q of r.P) of.set(q.line, t); }); const done = new Set(), L = []; let block = null, part = null; const close = () => { if (part) L.push(part); part = null; block = null; };
    for (const l of p.lines) { const t = of.get(l); if (t) { if (!done.has(t)) { close(); done.add(t); tables++; L.push(t.built.map(r => (r.head ? MARK.head : MARK.row) + r.c.join(` ${MARK.cell} `)).join('\n')); } continue; } const text = textOf(l); if (l.edge) { close(); L.push(MARK.edge + text); continue; }
      const how = large(l) && big < all * .3 ? 'title' : l.turned || l.h < usual * .94 ? 'plain' : ''; if (part && l.block === block && how === part.how) { part.L.push(l); continue; } close(); block = l.block; part = { how, L: [l], h: l.h }; } close();
    // a table of contents is made of headings that head nothing there
    const near = x => typeof x !== 'string' && (x.how === 'title' || x.L.every(l => /^(?:Appendix\s)?(?:\d+|[A-Z])(?:\.\d+)*\.?\s+\S/.test(textOf(l)) && textOf(l).length < 100)), own = L.filter(x => typeof x !== 'string' || !x.startsWith(MARK.edge)), many = own.filter(near); if (many.reduce((n, x) => n + x.L.length, 0) >= 8 && many.length >= own.length * .6) return L.flatMap(x => typeof x === 'string' ? x : x.how === 'title' && many.filter(y => y.how === 'title').length < many.length * .4 ? MARK.title + rank(x.h) + x.L.map(textOf).join(' ') : near(x) ? x.L.map(l => MARK.plain + textOf(l)) : x.L.map(textOf).join('\n')).join('\n\n');
    return L.map(x => { if (typeof x === 'string') return x; const t = x.L.map(textOf).join('\n'), short = t.length < 160 && x.L.length < 4 && /\p{L}{3}/u.test(t) && /^[^\p{L}]*(?:\p{Lu}|\p{Lo})/u.test(t); if (x.how === 'title' && short && !/[.,;]$/.test(t)) return MARK.title + rank(x.h) + t.replace(/\n/g, ' '); return (x.how === 'plain' ? MARK.plain : '') + t; }).join('\n\n'); });
  return { body: out.map(t => (t ? t + '\n' : '') + '\f').join(''), tables, usual };
}
