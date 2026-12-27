// words that stand against each other. a statement with the one is no answer about the other: "towels can be rented", asked what it costs to buy one
const r = w => new RegExp(`(?<!\\p{L})(?:${w})(?!\\p{L})`, 'iu');
const PAIRS = `open\\p{L}*~clos\\p{L}*|shut\\p{L}*
arriv\\p{L}*~leav\\p{L}*|left|depart\\p{L}*
buy\\p{L}*|bought|purchas\\p{L}*~rent\\p{L}*|hir(?:e|es|ed|ing)|borrow\\p{L}*|lend\\p{L}*|lent|leas\\p{L}*
sell\\p{L}*|sold~buy\\p{L}*|bought|purchas\\p{L}*
read|reads|reading~writ\\p{L}*|wrote
encod\\p{L}*~decod\\p{L}*
encrypt\\p{L}*~decrypt\\p{L}*
upload\\p{L}*~download\\p{L}*
import\\p{L}*~export\\p{L}*
install\\p{L}*~uninstall\\p{L}*
enabl\\p{L}*~disabl\\p{L}*
add(?:s|ed|ing)?~remov\\p{L}*|delet\\p{L}*|dropp?\\p{L}*
start\\p{L}*|begin\\p{L}*|began|begun~end|ends|ended|stop\\p{L}*|finish\\p{L}*
rais\\p{L}*|increas\\p{L}*~lower(?:s|ed|ing)?|reduc\\p{L}*|decreas\\p{L}*
large|big|bigger|larger|huge~small|smaller|little|tiny|mini
tall|taller|high|higher~short|shorter|low|lower
wide|wider~narrow|narrower
thick|thicker~thin|thinner
heavy|heavier~light|lighter|lightweight
hot|warm~cold|cool
double~single
full-time~part-time
minimum|min~maximum|max|at most
largest|biggest~smallest
highest~lowest
oldest~newest|youngest|largest|smallest|tallest
longest~shortest
cheapest~dearest|most expensive
winn\\p{L}*|won|wins?~los(?:t|e|es|ing|er|ers)
borrow\\p{L}*~lend\\p{L}*|lent
send\\p{L}*|sent~receiv\\p{L}*
born~died|dead
summer~winter
weekdays?~weekends?|sundays?|saturdays?
morning~evening|afternoon
north\\p{L}*~south\\p{L}*
east|eastern~west|western
upper~lower
public~private
employees?~employers?
tenants?~landlords?
parents?~children|child`.split('\n').map(l => l.split('~').map(x => r(x)));
const ENDS = ['open', 'start'], SPAN = /(?<!\p{L})(?:until|till)(?!\p{L})|(?<!\p{L})from\s+\d\S*\s+to\s+\d|\d(?:\s?[ap]\.?m\.?)?\s*(?:[–—-]|to|and)\s*\d{1,2}(?::\d\d|\s?[ap]\.?m)/iu;
// the word of the question that the statement has the opposite of, and does not have itself
export function opposed(q, s) {
  if (/(?<!\p{L})(?:how late|how long|until|till|hours)(?!\p{L})/iu.test(q)) return ''; // "open until" is told by when it closes
  if (/^\W*(?:(?:and|so|but)\s+)?(?:is|are|was|were|am|do|does|did|can|could|may|must|should|has|have|had|will|would|je|jsou|má|mají|můžu|mohu|lze|ist|sind|hat|kann|darf|est|sont|peut|es|está|puede)(?!\p{L})/iu.test(q)) return ''; // "closed on friday" answers whether it is open
  // "open from 10 to 17" and "open until 21:00" tell when it closes as well: a span has both ends. "closed until may" is no such word on when it opens in the morning
  const span = SPAN.test(s);
  for (const [a, b] of PAIRS) for (const [x, y] of span && ENDS.some(e => a.test(e)) ? [[a, b]] : [[a, b], [b, a]]) { const m = x.exec(q); if (m && !y.test(q) && y.test(s) && !x.test(s)) return m[0]; }
  return '';
}
export const doubt = (q, s) => { const x = opposed(q, s), y = x ? '' : otherPlace(q, s); return x ? `it tells of the opposite, and not of “${x.toLowerCase()}”` : y ? `it tells that of another place or name than in ${y}` : ''; };
// the same for every line of an answer
export const against = (q, L) => { const W = L.map(s => s.length < 300 ? doubt(q, s) : ''); return L.length && W.every(Boolean) ? W[0] : ''; };
// "leaves morrow at 9:15 and arrives in hask", asked when it arrives in morrow: the deed stands with another name there
const FIRST = /(?<!\p{L})(?:when|what|which|where|who|how|does|do|did|is|are|was|were|will|can|may|the)(?!\p{L})/iu;
export function otherPlace(q, s) {
  if (/(?<!\p{L})(?:der|die|das|ist|ein|eine|einem|einen|mit|und|für|auf|dem|den|wie|wann|wer|wo|nach|von|mein\p{L}*)(?!\p{L})/iu.test(q)) return ''; // every noun has a capital there
  for (const m of q.matchAll(/(?<![\p{L}-])(\p{Ll}{4,})\s+(?:(?:in|at|to|from|for|by)\s+)?(?:the\s+)?(\p{Lu}[\p{L}'-]{2,})/gu)) {
    if (FIRST.test(m[1])) continue; const stem = m[1].slice(0, Math.max(4, m[1].length - 2)), said = [...s.matchAll(new RegExp(`(?<!\\p{L})${stem}\\p{L}{0,4}\\s+(?:(?:in|at|to|from|for)\\s+)?(?:the\\s+)?(\\p{Lu}[\\p{L}'-]{2,})`, 'gu'))].map(x => x[1].toLowerCase());
    if (said.length && !said.includes(m[2].toLowerCase()) && s.toLowerCase().includes(m[2].toLowerCase())) return `“${m[0]}”`; }
  return '';
}
