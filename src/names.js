// a name inside a longer one is another thing: "Night Ticket" is not told of by what stands under "Night Ticket Family". the passage is
// shown all the same, and with it which of the two it is about
import { stem, WORD } from './lex.js';

const FLAT = s => s.replace(/[’‘]/g, "'").replace(/["“”„«»]/g, '').replace(/\s+/g, ' ').trim();
// what is added to a name to say what a place tells about it, and is no name of its own
const ABOUT = /^(?:prices?|pricing|costs?|fees?|rates?|tariffs?|overview|details?|information|info|hours|opening|times?|timetable|schedule|features?|plans?|tickets?|pass(?:es)?|faqs?|guide|terms|conditions|about|description|specifications?|specs?|options?|reviews?|history|location|address|contact|support|help|services?|products?|facts?|summary|limits?|requirements?|usage|installation|release|notes|changes|new|the|and|or|of|in|at|a|an|is|are|cen[ay]|ceník|otevírací|doba|popis|podrobnosti|informace)$/iu;
const NAMELIKE = /^(?:\p{Lu}[\p{L}\p{N}'+-]*|\p{Lu}|\d+(?:\.\d+)*|[IVX]+|\+)$/u, SMALLER = /^(?:the|a|an|of|and|for|de|la|le|von|van|du|der|das|die)$/i;
const words = s => s.match(/[\p{L}\p{N}][\p{L}\p{N}'’+.-]*[\p{L}\p{N}+]|[\p{L}\p{N}+]/gu) || [];
// the names a question asks about: in quotes, or written with capitals
function namesIn(q) {
  const out = [...q.matchAll(/["“„«]([^"“”„«»]{2,60})["”“»]/g)].map(m => m[1]), W = words(FLAT(q)); let run = [];
  const end = () => { while (run.length && SMALLER.test(run.at(-1))) run.pop(); if (run.filter(w => !SMALLER.test(w)).length) out.push(run.join(' ')); run = []; };
  W.forEach((w, i) => { if (i && /^\p{Lu}/u.test(w) || run.length && NAMELIKE.test(w) || run.length && SMALLER.test(w) && /^\p{Lu}/u.test(W[i + 1] || '') && !/^(?:and|the|a|an)$/i.test(w)) run.push(w); else end(); }); end();
  return [...new Set(out.map(s => FLAT(s).replace(/^(?:the|a|an)\s+/i, '')).filter(Boolean))];
}
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function otherName(ix, f) {
  if (f.state !== 'full' || !f.ev || f.listed || f.part.side) return ''; const { B } = ix, q = FLAT(f.part.text), ask = new Set((q.match(WORD) || []).map(stem)), b = B[f.ev.at], short = s => s && s.length < 90 && words(s).length < 9;
  // a page that is about it as a whole is not told apart by its title
  const top = B.find(x => x.kind === 'h' && x.level === 1)?.text, heads = [...(b.path || [])].reverse().filter(h => h !== top && h !== ix.title && short(h)), labels = [...(b.cells ? [b.cells[0]] : []), b.label && !heads.includes(b.label) ? b.label : '', ...heads].filter(short);
  const lines = [...f.ev.lines].filter(([j]) => B[j].kind !== 'h' && !B[j].cells && !f.ev.side?.has(j)).map(([, l]) => FLAT(l));
  // a number after it is a version or an amount of the same thing
  const news = w => w && !/^\d/.test(w) && !ABOUT.test(w) && !ask.has(stem(w));
  // names written with capitals or in quotes: how they stand in the headings, the first cell and the sentences that were found
  for (const name of namesIn(f.part.text)) { if ([top, ix.title].some(t => t && FLAT(t).toLowerCase().replace(/^the /, '') === name.toLowerCase())) continue;
    const re = new RegExp(`(?<![\\p{L}\\p{N}])${esc(name).replace(/ /g, '\\s+')}(?![\\p{L}\\p{N}])(?:(\\s+|\\s*\\()([\\p{L}\\p{N}][\\p{L}\\p{N}'+.-]*|\\+))?`, 'giu'); let longer = '', alone = false;
    for (const [i, s] of [...labels.map(FLAT), ...lines].entries()) for (const m of s.matchAll(re)) { const label = i < labels.length, next = m[2]?.replace(/[.,]$/, ''), before = label ? words(s.slice(0, m.index)).at(-1) : '', wider = next && news(next) && (NAMELIKE.test(next) || label && name.includes(' ') && /^(?:for|with|without|plus)$/i.test(next)) ? s.slice(m.index).match(new RegExp(`^${esc(name).replace(/ /g, '\\s+')}(?:\\s+[\\p{L}\\p{N}(][\\p{L}\\p{N}'+.)-]*){1,3}`, 'iu'))?.[0] : before && news(before) && NAMELIKE.test(before) ? s : ''; if (wider) longer ||= label ? s : m[0]; else alone = true; }
    if (longer && !alone) return `it is about “${longer.replace(/[.,;:]$/, '')}”, and the question is about “${name}”`;
  }
  // the same without capitals: "the night ticket", under a heading written like a name
  if (!namesIn(f.part.text).length) for (const s of labels.slice(0, 2).map(FLAT)) { const L = words(s), low = L.map(w => w.toLowerCase()), Q = words(q.toLowerCase()); let best = null; for (let i = 0; i < L.length; i++) for (let n = L.length - i; n > 1; n--) { const run = low.slice(i, i + n).join(' '); if ((' ' + Q.join(' ') + ' ').includes(' the ' + run + ' ') && (!best || n > best.n)) best = { i, n, run }; } if (!best || best.n === L.length || low.slice(best.i, best.i + best.n).filter(w => !SMALLER.test(w)).length < 2) continue; const next = L[best.i + best.n]; if (next && news(next) && NAMELIKE.test(next) && /^\p{Lu}/u.test(L[best.i])) return `it is about “${s}”, and the question is about “${best.run}”`; }
  return '';
}
