// whose value is it. a page that tells of several things of a kind, in rows, in a list, under headings or one sentence each, has a name for every one of them. a name that
// stands whole in the question is what was asked about, and a value that is given for sure has to be said of that one. where its own entry has no such value, the one that
// was found is its neighbour's. it is a check of place alone: no list of words, and it only ever takes a sure answer back
import { gives, kindOf, namesKind, wordsOf } from './seek.js';
import { sentences, WORD } from './lex.js';
import { isBound, isGeneral, subjectOf } from './holds.js';
import { ANY_OF } from './turns.js';

// "large" and "small" are no words to search for, and here they are what tells two things apart
const own = w => { const L = wordsOf(w); return L.length || !/\p{L}{3}/u.test(w) ? L : [w.toLowerCase()]; };
const COUNTED = new Set(['money', 'time', 'duration', 'number', 'length', 'weight', 'bytes']), memo = new WeakMap();
const keys = t => new Set((t.match(WORD) || []).filter(w => /\p{L}|\d/u.test(w) && (!isGeneral(w) || isBound(w))).flatMap(own)), every = t => new Set((t.match(WORD) || []).flatMap(own)), within = (a, b) => [...a].every(x => b.has(x)), LABEL = /^\W*([^.:!?]{2,60}):\s/;
// every name on the page: { words, i, text, set: which ones are of a kind with it, matter: it is said of several things, like "prices" over a list of them }
function namesOf(ix) {
  let L = memo.get(ix); if (L) return L; L = []; const { B } = ix, put = (t, i, set) => { const words = keys(t); if (words.size && words.size < 7 && /\p{L}{3}|\d/u.test(t)) L.push({ words, i, text: t.trim(), set }); };
  B.forEach((b, i) => { if (!b.text || b.hidden || b.edge) return; if (b.kind === 'h') { if (b.level > 1) put(b.text, i, `h${(b.path || []).slice(0, -1).join('>')}`); return; } if (b.cells) { if (!b.head) put(b.cells[0] || '', i, `t${b.table}`); return; } if (b.kind === 'dt') return put(b.text, i, `d${b.under}`); const m = LABEL.exec(b.text) || b.label && [0, b.label]; if (m) return put(m[1], i, `l${b.under}`); if ((b.kind === 'p' || b.kind === 'li') && b.text.length < 400) for (const s of sentences(b.text)) if (/\d/.test(s)) { const w = subjectOf(s); if (w.length && !w.some(x => [...COUNTED].some(k => k !== 'number' && gives(k, '2 ' + x)))) put(w.join(' '), i, `s${(b.path || []).slice(0, -1).join('>')}`); } });
  // two lists that tell of the same things, their prices and how long they take, are one row of things
  const of = new Map(); for (const x of L) if (/^[ltd]/.test(x.set)) (of.get(x.set) || of.set(x.set, new Set()).get(x.set)).add([...x.words].sort().join(' ')); const sets = [...of]; for (const [k, [a, A]] of sets.entries()) for (const [b, Z] of sets.slice(0, k)) if ([...A].filter(n => Z.has(n)).length >= Math.min(2, A.size, Z.size)) { for (const x of L) if (x.set === a) x.set = b; break; }
  for (const x of L) if (x.set[0] === 'h') x.matter = new Set(L.filter(y => y.set[0] !== 'h' && B[y.i].under === x.i).map(y => [...y.words].join(' '))).size > 1; memo.set(ix, L); return L;
}
// the parts of a question that each ask for a value: "how long does it take, and what does it cost"
const ASKS = /^(?:how|what|when|which|kolik|jak|co|kdy|jak[áýé]|wie|was|wann|welche[rs]?|combien|quel(?:le)?s?|quand|cu[áa]nt\p{L}*|qu[ée]|cu[áa]ndo)(?!\p{L})/iu;
export function asks(q) {
  const cut = [...q.matchAll(/,\s+(?:\p{L}{1,3}\s+)?|\s+(?:and|und|et|y|e|a|i)\s+/giu)].find(m => COUNTED.has(kindOf(q.slice(0, m.index))) && ASKS.test(q.slice(m.index + m[0].length))); if (!cut) return [q]; return [q.slice(0, cut.index), ...asks(q.slice(cut.index + cut[0].length))];
}
const lower = t => t.replace(/^\p{Lu}(?=\p{Ll})/u, c => c.toLowerCase()), missing = t => `it could not be matched to “${lower(t)}”`;
// "the short cut" beside "the long cut": the same word, and another one in front of it in both
function beside(ix, q, name) {
  const W = t => (t.match(WORD) || []).filter(w => /\p{L}|\d/u.test(w)), same = (a, b) => wordsOf(a).some(x => wordsOf(b).includes(x)), A = W(q), Z = W(name).filter(w => !isGeneral(w)); if (Z.length < 2) return false; const at = A.findIndex(w => same(w, Z.at(-1))), front = A[at - 1];
  // "to cancel membership", "can I cancel membership": a deed stands there, and no name of a thing
  if (/^(?:to|i|we|you|they|he|she|one|people)$/i.test(A[at - 2] || '')) return false;
  return at > 0 && !/^\d/.test(front) && front.length > 2 && !isGeneral(front) && !wordsOf(front).some(w => ix.posts.has(w)) && !Z.some(z => same(z, front)) && !Z.slice(0, -1).some(z => A.some(w => same(w, z)));
}
// the things that the question names, of those that the page has an entry for beside others
function askedOf(ix, q) {
  const { B } = ix, asked = keys(q), N = namesOf(ix), self = new Set([...ix.title, ...wordsOf(B.find(b => b.kind === 'h' && b.level === 1)?.text || '')]), hits = N.filter(x => !x.matter && within(x.words, asked) && !within(x.words, self) && N.some(y => y !== x && y.set === x.set && !within(y.words, asked))), top = hits.filter(x => !hits.some(y => y.words.size > x.words.size && within(x.words, y.words)));
  // "a large poster with express service": the poster has an entry, and "express" over another part is a condition
  const nearest = top.some(x => x.set[0] !== 'h') ? top.filter(x => x.set[0] !== 'h') : top; return nearest.filter((x, k) => nearest.findIndex(y => y.words.size === x.words.size && within(x.words, y.words)) === k);
}
// line i stands in the entry of a neighbour of what was asked about
export function foreign(ix, q, i) {
  const { B } = ix, things = askedOf(ix, q); if (!things.length || things.length > 3) return false; const of = namesOf(ix).filter(x => !x.matter && (x.i === i || B[x.i].kind === 'h' && x.i < i && (B[i].path || []).includes(B[x.i].text))); return of.length > 0 && of.some(x => things.some(t => t.set === x.set)) && !of.some(x => things.some(t => within(t.words, x.words))) && !things.some(t => within(t.words, every([B[i].text, B[i].label || '', ...(B[i].path || []).slice(1)].join('\n'))));
}
// the neighbour that line i names itself, where the line stands in its entry and not in that of the thing asked about, or ''
export function neighbour(ix, q, i) {
  if (!foreign(ix, q, i)) return ''; const { B } = ix, asked = keys(q), said = every(B[i].text), x = namesOf(ix).find(x => !x.matter && B[x.i].kind === 'h' && x.i < i && (B[i].path || []).includes(B[x.i].text) && within(x.words, said) && !within(x.words, asked)); return x ? x.text : '';
}
// the entry that line i belongs to is another one than those of lines `given`, in the same row of things, and the question does not name it
export function otherEntry(ix, q, given, i) {
  const { B } = ix, N = namesOf(ix), asked = keys(q), of = j => N.filter(x => !x.matter && (x.i === j || B[x.i].kind === 'h' && (B[j].path || []).includes(B[x.i].text) && x.i < j)), mine = given.flatMap(of);
  const text = every([B[i].text, B[i].label || '', ...(B[i].path || []).slice(1)].join('\n')); if (mine.some(y => within(y.words, asked) && within(y.words, text)) && !of(i).some(x => mine.some(y => y.set === x.set && x.words.size > y.words.size && within(y.words, x.words)))) return false;
  return of(i).some(x => mine.some(y => y.set === x.set && y.i !== x.i && !(within(x.words, y.words) && within(y.words, x.words))) && !(within(x.words, asked) && !mine.some(y => y.set === x.set && within(y.words, asked) && y.words.size >= x.words.size)));
}
// a part of a question is about the things that it names itself. "its warranty" is about the thing that another part names as well, and so is a part without a name
const LEANS = /(?<!\p{L})(?:it|its|they|them|their|jeho|její|jejich|seine?|ihre?|son|sa|ses|leurs?|sus?)(?!\p{L})/iu;
const named_ = (p, L, N) => { const own = keys(p), its = L.filter(x => within(x.words, own)); if (LEANS.test(p)) return L; if (its.length || !N) return its.length ? its : L; const else_ = N.filter(x => !x.matter && x.words.size > 1 && within(x.words, own)); return else_.length ? else_ : L; };
// "every kettle has a warranty of 4 years" is said of each of them, unless it is every one of a neighbour
const ofEach = (N, x, s, i) => { const of = ANY_OF.exec(s)?.slice(1).filter(Boolean).flatMap(own); return !!of?.length && !N.some(y => y.i !== i && y.set === x.set && [...y.words].some(w => !x.words.has(w) && of.includes(w))); };
// what speaks against the values in lines `given`, which stand among the lines that are `shown`, in words, or ''. with `only` for that one part of the question
export function notTheirs(ix, q, given, shown = given, only = -1) {
  const { B } = ix, P = asks(q); if (!COUNTED.has(kindOf(P[0])) || !given.length) return ''; const N = namesOf(ix), all_ = askedOf(ix, q); if (all_.length > 3) return '';
  const over = i => [B[i].label || '', ...(B[i].path || []).slice(1), B[i].cells ? B[i].cells[0] || '' : ''].join('\n'), said = (i, kind) => (B[i].cells ? [B[i].text] : sentences(B[i].text)).filter(s => (kind ? gives(kind, s) : /\d/.test(s)) || B[i].cells && /\d/.test(s)).map(s => every(`${LABEL.exec(B[i].text)?.[1] || ''}\n${over(i)}\n${s}`));
  for (const [n, p] of P.entries()) { if (only >= 0 && n !== only) continue; const things = named_(p, all_, P.length > 1 && N); const kind = COUNTED.has(kindOf(p)) ? kindOf(p) : '', real = L => L.filter(i => B[i]?.text && B[i].kind !== 'h' && !B[i].head), lines = real(shown), S = lines.flatMap(i => said(i, kind)); const sums = real(given); if (/^(?:duration|length|weight|bytes)$/.test(kind) && sums.length && P.length < 2 && sums.every(i => gives('money', B[i].text) && !['date', 'duration', 'length', 'weight', 'bytes'].some(k => gives(k, B[i].text)))) return things.length ? missing(things[0].text) : 'it gives a sum of money for it, and not what was asked'; if (!S.length) continue;
    if (!things.length) { const first = real(given), theirs = first.flatMap(i => N.filter(x => !x.matter && (x.i === i || B[x.i].kind === 'h' && B[i].under === x.i) && N.some(y => y !== x && y.set === x.set))); if (theirs.length && first.every(i => theirs.some(x => (x.i === i || B[i].under === x.i) && beside(ix, q, x.text)))) return `it stands there for “${lower(theirs[0].text)}”, and could not be matched to what was asked`; continue; }
    for (const x of things) if (!S.some(w => within(x.words, w)) && !lines.some(i => !B[i].cells && sentences(B[i].text).some(s => gives(kind || 'number', s) && ofEach(N, x, s, i))) && lines.filter(i => said(i, kind).length).every(i => N.some(y => y.set === x.set && (y.i === i || B[y.i].kind === 'h' && B[i].under === y.i)))) return missing(x.text);
    // the "long" of "how long" is the question and no measure
    // "the deposit for the long cut": the long cut has a price there and no deposit, and the deposits are those of others
    const measure = [...new Set((p.replace(/(?<!\p{L})how\s+\p{L}+/iu, ' ').match(WORD) || []).filter(w => w.length > 3).flatMap(wordsOf))].filter(w => !things.some(x => x.words.has(w)) && !namesKind(kind, w) && new Set(N.filter(y => !y.matter && said(y.i, kind).some(s => s.has(w) && within(y.words, s))).map(y => [...y.words].join(' '))).size > 1); if (measure.length && things.length === 1 && !S.some(w => within(things[0].words, w) && measure.every(m => w.has(m)))) return missing(things[0].text); }
  return '';
}
