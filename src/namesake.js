// whose figure it is. "Low Tide ... was sold for 4,000 francs. High Tide hangs in Paris": asked what High Tide sold for, the page has that name
// and has a price, and the price is the other one's. two names that share a word are told apart here, and only where each figure of the kind
// that was asked for stands with a name that is not the one in the question
import { gives, kindOf } from './seek.js';
import { sentences } from './lex.js';
import { leans } from './unit.js';
import { KIND_NAME } from './evidence.js';

const NAME = /(?<![\p{L}\p{N}])\p{Lu}[\p{L}\p{N}'’-]*(?:\s+(?:\p{Lu}|\d)[\p{L}\p{N}'’-]*)+(?![\p{L}\p{N}])/gu, OPENS = /^(?:how|what|when|where|who|which|why|is|are|was|were|do|does|did|can|could|will|has|have|the|a|an|and|in|on|for|kolik|co|kdy|kde|kdo|jak|wie|was|wann|quand|combien)$/i;
const names = t => (t.match(NAME) || []).map(n => { const W = n.split(/\s+/); while (W.length && OPENS.test(W[0])) W.shift(); return W.join(' ').replace(/['’]s$/, ''); }).filter(n => /\s/.test(n));
// a page may have thousands of names: the pattern of each is made once, and only tried on a text that has all of its words
const known = new Map(), of_ = n => { let k = known.get(n); if (!k) { if (known.size > 9000) known.clear(); known.set(n, k = { W: n.match(/[\p{L}\p{N}]+/gu) || [], re: null }); } return k; };
const holds = (t, n) => { const k = of_(n); for (const w of k.W) if (!t.includes(w)) return false; return (k.re ||= new RegExp(`(?<![\\p{L}\\p{N}])${n.replace(/[^\p{L}\p{N}\s]/gu, '.').replace(/\s+/g, '\\s+')}(?![\\p{L}\\p{N}]|\\s+(?:\\p{Lu}|\\d))`, 'u')).test(t); };
// the one name of a question and the names on the page that share a word with it, or null
function rivalry(ix, q) {
  let N = [...new Set(names(q))]; if (!N.length) N = [...new Set(q.trim().split(/\s+/).slice(1).map(w => w.replace(/['’]s$|[?.!,]+$/gu, '')).filter(w => /^\p{Lu}[\p{L}\p{N}-]{2,}$/u.test(w) && !OPENS.test(w)))]; if (N.length !== 1) return null; const mine = N[0], words = new Set(mine.toLowerCase().split(/\s+/)), seen = ix.B.filter(b => b.text && !b.hidden); if (!seen.some(b => holds(b.text, mine) || holds(b.label || '', mine)) || holds(ix.doc.title || '', mine)) return null;
  const one = words.size === 1, akin = n => n !== mine && (one ? n.startsWith(mine + ' ') : n.split(/\s+/).length === mine.split(/\s+/).length && n.toLowerCase().split(/\s+/).some(w => words.has(w))), rivals = [...new Set(seen.flatMap(b => names(b.text)).filter(akin))]; return rivals.length ? { mine, rivals, seen } : null;
}
// what to say, or '' where the figure may be the one that was asked for
export function elsewhere(ix, q) {
  const kind = kindOf(q), r = kind && kind !== 'reason' && rivalry(ix, q); if (!r) return ''; const { mine, rivals, seen } = r;
  let other = ''; for (const b of seen) { if (b.kind === 'button' || b.edge) continue; const over = [...(b.path || []), b.label || ''], S = b.cells ? [b.text] : sentences(b.text); let of = over.some(t => holds(t, mine)) ? mine : rivals.find(n => over.some(t => holds(t, n))) || ''; for (const s of S) { const here = holds(s, mine) ? mine : rivals.find(n => holds(s, n)) || ''; if (here) of = here; else if (!leans(s) && !over.some(t => of && holds(t, of))) of = ''; if (!gives(kind, s)) continue; if (!of || of === mine) return ''; other = of; } }
  return other ? `${mine} is named on the page without ${KIND_NAME[kind] || 'such a figure'}. the one there belongs to ${other}.` : '';
}
// of the shown blocks those that speak of the other name alone, where one that speaks of the right name gives what was asked for
export function strangers(ix, q, shown) {
  const kind = kindOf(q), r = kind && rivalry(ix, q); if (!r) return []; const { B } = ix, has = (j, n) => [B[j].text, B[j].label || '', ...(B[j].path || [])].some(t => holds(t, n)); if (!shown.some(j => has(j, r.mine) && gives(kind, B[j].text))) return []; return shown.filter(j => B[j].kind !== 'h' && !B[j].head && !has(j, r.mine) && r.rivals.some(n => has(j, n)));
}
