// a second reader. it knows nothing of the first one, of its reasons or its rules: it looks at every statement of the page and asks how well each word of the
// question is met, at the best place there is for it: in the statement, in its block, in the label, the headings, the line that leads in to a list, the head of a
// table, the lines beside it. what it finds first is what a reply points at. the numbers were set once and are not fitted: fitting them to one set of pages made
// them worse on two others
import { termsOf, wordsOf, kindOf, gives, degree, headsOf, namesKind } from './seek.js';
import { otherEntry } from './owner.js';
import { sameScope, surroundings } from './context.js';
import { isLight } from './doubts.js';
import { sentences } from './lex.js';
import { elsewhere, passed } from './turns.js';
const AT = { block: .6, label: .8, last: .7, path: .5, lead: .8, head: .6, before: .3, after: .2 }, PLACES = ['label', 'last', 'path', 'lead', 'head', 'before', 'after'], NONE = new Set();
const bagOf = t => t ? new Set(wordsOf(t)) : NONE, memo = new WeakMap();
// the line that leads in to a list, or to what stands right under it: "you pay more if:"
export function leadOf(B, i) {
  let k = i - 1; if (B[i].kind === 'li') while (k >= 0 && B[k].kind === 'li' && i - k < 30) k--;
  return B[k] && B[k].kind !== 'h' && B[k].text && !B[k].cells && B[k].under === B[i].under && (/[:…]\s*$/.test(B[k].text) || B[i].kind === 'li' && k === i - 1 && B[k].kind === 'p') ? k : -1;
}
function around(ix, i) {
  let all = memo.get(ix); if (!all) memo.set(ix, all = new Map()); let v = all.get(i); if (v) return v; const { B, table } = ix, b = B[i], P = b.path || [], lead = leadOf(B, i), beside = j => B[j] && B[j].kind !== 'h' && B[j].under === b.under ? B[j].text.slice(0, 500) : '';
  all.set(i, v = [b.label || '', P.at(-1) || '', P.slice(0, -1).join('\n'), lead >= 0 && /[:…]\s*$/.test(B[lead].text) ? B[lead].text : '', b.cells && table.has(b.table) ? B[table.get(b.table)].text : '', beside(i - 1), beside(i + 1)].map(bagOf)); return v;
}
// the blocks of the page, the likeliest first: { i, s: how likely, k: the statement of it, has: how well each word is met in the statement itself }
export function second(ix, question, most = 8) {
  const T = termsOf(ix, question).filter(t => !t.kind), kind = kindOf(question), all = T.reduce((a, t) => a + t.idf, 0); if (!all) return []; const best = new Map();
  for (const s of ix.S) {
    const b = ix.B[s.i]; if (b.kind === 'h' && !/\d/.test(b.text)) continue; const C = around(ix, s.i); let sum = 0, own = 0; const has = [];
    for (const t of T) { const mine = degree(t, x => s.at.has(x)); let m = mine; if (m < 1) { const y = degree(t, x => ix.bag(s.i).has(x)) * AT.block; if (y > m) m = y; for (let j = 0; j < 7; j++) if (C[j].size && AT[PLACES[j]] > m) { const z = degree(t, x => C[j].has(x)) * AT[PLACES[j]]; if (z > m) m = z; } } has.push(mine); sum += t.idf * m; own += t.idf * mine; }
    // a row that only its column heads speak for is any row of that table
    if (!sum || b.cells && !has.some(Boolean) && !(kind && gives(kind, s.text))) continue; const v = (sum + .3 * own) / all + (kind && gives(kind, s.text) ? .25 : 0) - (s.nav ? .5 : 0) - (s.ref ? .4 : 0) - (b.edge ? .1 : 0) - (s.size > 60 ? .05 * (s.size / 60 - 1) : s.size < 4 ? .2 : 0), had = best.get(s.i);
    if (!had || v > had.s) best.set(s.i, { i: s.i, s: v, k: s, has, also: had && had.s > .8 * v ? had.k : null }); else if (v > .8 * had.s && !(had.alsoAt >= v)) { had.also = s; had.alsoAt = v; }
  }
  return [...best.values()].sort((a, b) => b.s - a.s || a.i - b.i).slice(0, most);
}
// a price was asked for, and the line has none and not a word of the question, nor has its label or the heading right over it. that a heading further up or a line
// beside it has such a word makes it no place to look
export function distant(ix, question, x) {
  const kind = kindOf(question), b = ix.B[x.i]; if (!kind || gives(kind, b.text)) return false; const C = around(ix, x.i), near = [ix.bag(x.i), C[0], C[1], C[3], C[4]]; return !termsOf(ix, question).some(t => !t.kind && near.some(w => degree(t, y => w.has(y)) > .5));
}
// keep a second section when at least one of its own words or labels
// identifies the topic. "over" plus a loose synonym for "hardware" could
// otherwise attach a display specification to a network requirement.
export function sameTopic(ix, question, matches) {
  if (matches.length < 2) return matches;
  const T = termsOf(ix, question).filter(t => !t.kind), kind = kindOf(question);
  const primary = matches[0], light = T.map(t => isLight(t.word));
  if (!light.some(Boolean) || !primary.has.some((v, j) => v >= .85 && !light[j])) return matches;
  return matches.filter(x => {
    if (!x.has.some((v, j) => v >= .85 && light[j]) || sameScope(ix.B[primary.i], ix.B[x.i])) return true;
    if (kind && gives(kind, ix.B[x.i].text)) return true;
    const C = around(ix, x.i), local = [ix.bag(x.i), C[0], C[1], C[3], C[4]];
    return T.some((t, j) => !light[j] && local.some(bag => degree(t, w => bag.has(w)) >= .85));
  });
}
// a long block is given as the statement that was found and what stands right around it, and as a second place in it that fits nearly as well
export function excerpt(ix, x, most = 700) {
  const b = ix.B[x.i]; if (b.text.length <= most || b.cells) return null; const L = (ix.byBlock[x.i] || []).map(n => ix.S[n]), at = [x.k, x.also].map(k => k ? L.indexOf(k) : -1).filter(n => n >= 0); if (!at.length || L.length < 2) return null; const keep = new Set(at); let size = at.reduce((n, k) => n + L[k].text.length, 0); if (size > most * 2 && keep.size > 1) { keep.delete(at[1]); size = L[at[0]].text.length; }
  for (let go = true; go;) { go = false; for (const k of [...keep]) for (const j of [k + 1, k - 1]) if (L[j] && !keep.has(j) && size + L[j].text.length < most * .7) { keep.add(j); size += L[j].text.length + 1; go = true; } }
  return pieces(b.text, [...keep].map(k => L[k].text));
}
// parts of a text in their order, as they stand there, with a mark for what is left out. null where one of them does not stand there like that
export function pieces(text, parts) {
  const at = []; for (const p of parts) { const i = text.indexOf(p); if (i < 0) return null; at.push([i, i + p.length]); } at.sort((a, b) => a[0] - b[0]); const run = []; for (const [a, z] of at) { const last = run.at(-1); if (last && (a <= last[1] || !text.slice(last[1], a).trim())) last[1] = Math.max(last[1], z); else run.push([a, z]); }
  return (run[0][0] ? '… ' : '') + run.map(([a, z]) => text.slice(a, z).trim()).join(' … ') + (text.slice(run.at(-1)[1]).trim() ? ' …' : '');
}
// a line that is no whole statement needs the one after it: what "skip it with" leads to, and the rows under the first row of a table
export function rest(ix, i, kind = '') {
  const { B } = ix, b = B[i], n = B[i + 1], with_ = j => B[j] && B[j].under === b.under && B[j].kind !== 'h' && B[j].text, out = []; if (!n || !with_(i + 1)) return out;
  if (b.table !== undefined) { if (B[i - 1]?.table !== b.table) for (let j = i + 1, size = 0; with_(j) && B[j].table === b.table && out.length < 4 && (size += B[j].text.length) < 700; j++) if (!ix.table.has(b.table) || kind && gives(kind, B[j].text)) out.push(j); return out; }
  if (b.kind === 'pre' || b.text.length > 300 || /[.!?…。)"”]\s*$/.test(b.text)) return out; if (n.kind === 'pre' && n.text.length < 700) out.push(i + 1); else if (n.kind === 'li' && b.kind !== 'li') for (let j = i + 1, size = 0; with_(j) && B[j].kind === 'li' && out.length < 8 && (size += B[j].text.length) < 500; j++) out.push(j);
  return out;
}
// two identically named rows can have different owners.
function localLabel(B, i) {
  const b = B[i];
  if (!b.table && !b.list) return b.label || '';
  const { caption, part, intro } = surroundings(B, i);
  return [b.label, caption?.text, part?.cells[0], intro?.text].filter(Boolean).join('\n');
}
// what else the page says of the same thing and in the same measure: "the winter wash costs 15 on sundays" was found, and under its own heading stands 34. every
// statement with such a value that has all the words of the question that the answer has, itself or over it. nothing is asked of what else it says
const BACK = /(?<!\p{L})(?:deposit|we hold|hold back|refund\p{L}*|kauce|záloh\p{L}*|kaution|pfand|caution|fianza|dépôt)(?!\p{L})/iu;
const COUNTED = new Set(['money', 'time', 'duration', 'number', 'length', 'weight', 'bytes']);
export function sameThing(ix, question, given, most = 4) {
  const { B } = ix, kind = kindOf(question); if (!COUNTED.has(kind)) return []; const T = termsOf(ix, question).filter(t => !t.kind && t.n && !gives(kind, '1 ' + t.word) && ![t.key, ...t.forms.keys()].some(f => namesKind(kind, f))), all = T.reduce((a, t) => a + t.idf, 0); if (!all) return [];
  const over = i => [localLabel(B, i), ...headsOf(ix, i), B[i].cells ? B[i].cells[0] || '' : '', leadOf(B, i) >= 0 ? B[leadOf(B, i)].text : ''].join('\n'), parts = i => B[i].cells ? [B[i].text] : (ix.byBlock[i] || []).map(n => ix.S[n].text), has = (i, s) => { const bag = bagOf(s + '\n' + over(i)); return T.filter(t => degree(t, x => bag.has(x)) >= .7); }, nums = t => t.match(/\d+(?:[.,]\d+)*/g) || [];
  let mine = [], top = 0; const told = new Set(); for (const i of given) if (B[i]?.text) for (const s of parts(i)) if (gives(kind, s) || B[i].cells) { nums(s).forEach(n => told.add(n)); const c = has(i, s), v = c.reduce((a, t) => a + t.idf, 0); if (v > top) { top = v; mine = c; } }
  // a heading was given and the lines under it are what it stands for
  if (!top) for (const i of given) if (B[i]?.text) { const c = has(i, B[i].text), v = c.reduce((a, t) => a + t.idf, 0); if (v > top) { top = v; mine = c; } }
  if (top < .5 * all && !(mine.length && mine.length === T.filter(t => !/^\p{Ll}/u.test(t.word) || t.n > 1).length)) return [];
  const out = []; for (const x of ix.S) { const b = B[x.i]; if (given.includes(x.i) || b.kind === 'h' || b.kind === 'pre' || b.head || b.edge || b.hidden || b.by || x.nav || x.ref && (mine.length < 2 || /^\s*[\^↑[]/.test(b.text)) || x.text.length > 400 || out.some(y => y.i === x.i) || !gives(kind, x.text) || !passed(question) && passed(x.text) || nums(x.text).every(n => told.has(n))) continue; const c = has(x.i, x.text); if (mine.every(t => c.includes(t)) && !otherEntry(ix, question, given, x.i) && !(kind === 'money' && !BACK.test(question) && sentences(x.text).flatMap(s => s.split(/[,;|]\s/)).filter(s => gives(kind, s)).every(s => BACK.test(s)))) { const under = elsewhere(ix, question, given, x.i, x.text); out.push({ i: x.i, s: x.text, how: 'also', its: !under, ...(under ? { under } : {}) }); } }
  return out.length > most ? [] : out;
}
// "how do i use threshold rules": the page tells what they give, and in another place it has one at work. one such example, a piece of code with the line right beside it that
// names the very thing. what the line does not name itself has to stand in the headings over it, and the answer has to name the thing as well. that is how it is done, and
// so both are part of the answer
const HOWTO = /^\W*(?:how (?:do|does|can|could|should|would|to)|jak|wie|comment|cómo)(?!\p{L})/iu;
export function atWork(ix, question, given) {
  const { B } = ix; if (!HOWTO.test(question) || kindOf(question) || given.some(i => B[i]?.kind === 'pre')) return []; const T = termsOf(ix, question).filter(t => !t.kind && !isLight(t.word)), has = (t, text) => { const w = bagOf(text); return degree(t, x => w.has(x)) >= .7; }, told = given.map(i => B[i]?.text || '').join('\n'), open = b => b?.text && !b.hidden && !b.edge && !b.data && !b.by;
  for (let i = 0; i < B.length; i++) if (open(B[i]) && B[i].kind === 'pre' && B[i].text.length < 400) for (const j of [i + 1, i - 1]) {
    const b = B[j]; if (!open(b) || !/^(?:p|li|dd)$/.test(b.kind) || b.under !== B[i].under || b.text.length > 500 || given.includes(j)) continue; const heads = (b.path || []).join('\n'), own = T.filter(t => !has(t, heads)); if (own.length && own.every(t => has(t, b.text) && has(t, told)) && T.filter(t => has(t, b.text)).length > 1) return [i, j].sort((x, y) => x - y).map(k => ({ i: k, s: B[k].text, how: 'also', shows: true })); }
  return [];
}
// a special case has a heading of its own, inside the part that has the plain one: "an extra 440 a year", and right above it what everybody pays. the lines of that
// outer part that give what was asked for, where they are few
export function plainCase(ix, question, i) {
  const { B } = ix, kind = kindOf(question), h = B[i]?.under, P = B[i]?.path || []; if (!kind || !(h >= 0) || P.length < 2 || !B[h]) return []; let up = -1; for (let j = h - 1; j >= 0; j--) if (B[j].kind === 'h' && B[j].text === P.at(-2)) { up = j; break; } if (up < 0) return [];
  const L = []; for (let j = up + 1; j < h && B[j].kind !== 'h'; j++) if (B[j].text && !B[j].hidden && gives(kind, B[j].text)) L.push(j); return L.length && L.reduce((n, j) => n + B[j].text.length, 0) < 600 ? L.slice(0, 8) : [];
}
