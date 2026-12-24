// "what amounts does part 2 give for pupils and for other relatives": two sums, each with its own subject. a long form speaks of both a
// dozen times, in instructions, in worksheets, in lines that only point back to where they stand. the place that is meant is the one
// where a clause about the one has a sum in it and a clause about the other has one too
import { WORD, stem, sentences, counted } from './lex.js';

const NOUN = /(?<!\p{L})(?:multipliers?|factors?|amounts?|rates?|figures?|percentages?|sums?|numbers?|values?|credits?|prices?|fees?|costs?|charges?|fares?|discounts?|bonus(?:es)?|allowances?|limits?|částky?|sazby?|ceny?)(?!\p{L})|(?<!\p{L})(?:how much|by how much|how many|kolik)(?!\p{L})/iu;
const PAIR = /(?<!\p{L})(?:for|of|per|to|multiply|charges?|give|pro|za|na)\s+((?:(?!\s(?:for|per|and)\s).)+?)(?:,?\s+and|(?<=[ěščřžýáíéúůďťň][^]*)\s+a)\s+(?:(?:for|of|per|to|by|pro|za|na)\s+)?((?:(?!\sand\s).)+?)\W*$/iu;
const SMALL = /^(?:the|an?|of|in|on|at|to|for|by|per|each|every|any|all|with|under|over|who|which|that|are|is|age|aged|years?|old|number|count|people|persons?|ones?|step|part|line|does|do|use[sd]?|give[sn]?|show[sn]?)$/i;
const SUM = /\p{Sc}\s?\d[\d.,]*|\d[\d.,]*\s?(?:%|\p{Sc}|(?:percent|eur|usd|gbp|czk|kč|euros?|dollars?|pounds?|crowns?|points?)(?!\p{L}))|(?:(?<!\p{L})(?:by|times|is|are|at|of)|[×=:])\s+\d[\d.,]*(?![\d(])/giu;
const group = s => (s.replace(/\s+(?:in|on|under the|according|does|do|from|at)\s+.*$/iu, '').match(WORD) || []).filter(w => w.length > 1 && !SMALL.test(w));

export function pairOf(question) {
  if (!NOUN.test(question) || /\?.*\p{L}.*\?/u.test(question) || /(?<!\p{L})(?:who|when|where|why|kdo|kdy|kde)(?!\p{L})/iu.test(question)) return null; const m = PAIR.exec(question); if (!m) return null; const A = group(m[1]), Z = group(m[2]);
  if (!A.length || !Z.length || A.length > 6 || Z.length > 6 || [m[1], m[2]].some(x => NOUN.test(x.replace(/^\s*(?:the\s+)?numbers?\s+of\s/iu, '')))) return null; return { A, Z, names: [m[1], m[2]].map(x => x.replace(/^(?:the\s+)?numbers?\s+of\s+/iu, '').trim()) };
}
// what each statement of a block has a sum for. the figures that came with the question are no answer to it
export function amounts(ix, parts, question) {
  const p = pairOf(question); if (!p) return null; const { B } = ix, near = parts.flatMap(x => [x, ...(x.each || [])]).flatMap(x => x.terms), given = new Set(question.match(/\d[\d.,]*/g) || []);
  const has = (set, w) => { const k = stem(w); return set.has(k) || near.some(t => t.key === k && [...t.near].some(([s, c]) => c >= .8 && set.has(s))); }, all = (set, W) => W.every(w => has(set, w)), own = new Set([...p.A, ...p.Z].map(stem));
  // the rest of the question says where: "step 3". it stands in the passage or right beside it
  const scene = near.filter(t => !t.soft && !own.has(t.key) && (t.num || t.id || t.name || t.scene)).map(t => t.word), out = [];
  B.forEach((b, i) => { if (b.hidden || b.data || b.kind === 'h' || b.cells) return; const C = sentences(b.text).flatMap(counted).map(c => ({ set: ix.wordSet(c), sums: [...c.matchAll(SUM)].filter(x => !given.has(x[0].replace(/^[^\d]+|[^\d]+$/g, ''))).length })), a = C.filter(c => all(c.set, p.A)), z = C.filter(c => all(c.set, p.Z)); if (!a.length || !z.length) return;
    const sa = a.filter(c => c.sums), sz = z.filter(c => c.sums), both = sa.some(x => sz.some(y => x !== y || x.sums > 1)), around = ix.wordSet(B.slice(Math.max(0, i - 3), i + 3).map(x => x.text).join('\n') + '\n' + b.path.join('\n')); out.push({ at: i, both, one: sa.length ? 0 : sz.length ? 1 : -1, scene: scene.length ? scene.filter(w => has(around, w)).length / scene.length : 1, len: b.text.length }); });
  if (!out.length) return null; const rank = x => (x.both ? 4 : x.one >= 0 ? 2 : 0) + x.scene, best = out.sort((x, y) => rank(y) - rank(x) || x.len - y.len)[0];
  if (best.both) { const other = out.find(x => x !== best && x.both && x.scene >= best.scene && B[x.at].text !== B[best.at].text); return { at: best.at, also: other ? [other.at] : [], doubt: other ? 'the page gives them more than once, and not in the same words' : best.scene < 1 ? 'it may not be the place the question names' : '' }; }
  if (best.one >= 0) return { at: best.at, also: [], doubt: `it gives an amount for “${p.names[best.one]}” and none for “${p.names[1 - best.one]}”` };
  return { at: -1, doubt: 'it gives no amount for either' };
}
