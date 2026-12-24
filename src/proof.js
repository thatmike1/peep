// the last look at a passage that seems to answer all of it. words may stand together and still say something else: another thing with
// a longer name, a price for another unit, the closing time instead of the opening one, the weekdays instead of the weekend, the one
// who gives instead of the one who gets. so what the question demands is taken apart, and one single printed statement has to meet
// every demand by itself. what a statement leaves open is no matter here, only what it says otherwise. returns why it fails, or ''
import { sentences, WORD, stem, sameFamily, KINDS, counted } from './lex.js';
import { lemma, isVerb } from './core.js';
import { isKind } from './rank.js';
import { daysOf, figureAt } from './frame.js';
import { acts, bind, ofPart } from './bind.js';

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), NOT = '(?<![\\p{L}\\p{N}])', END = '(?![\\p{L}\\p{N}+#])';
// names that are only right to the letter: whatever stands in quotes, and a name with a sign in it, like lake+ or c#
export const labels = q => [...new Set([...[...q.matchAll(/[“"„«]([^”"“»]{1,90})[”"“»]/g)].map(m => m[1].trim().replace(/[?,;]+$/, '')), ...[...q.matchAll(/(?<![\p{L}\p{N}])[\p{L}\p{N}]+[+#]+(?![\p{L}\p{N}])/gu)].map(m => m[0])])].filter(Boolean);
const flat = s => s.replace(/[’‘]/g, "'").replace(/\s+/g, ' ');
export const holdsLabel = (label, text) => new RegExp(NOT + esc(flat(label)).replace(/ /g, '\\s+') + END, 'iu').test(flat(text));

// what a price or a count is meant for: "per person", "a night", "each car"
const TIME = { hourly: 'hour', daily: 'day', nightly: 'day', night: 'day', weekly: 'week', monthly: 'month', mo: 'month', yearly: 'year', annually: 'year', annual: 'year', annum: 'year', hr: 'hour' }, SPAN = /^(?:hour|day|week|month|year)$/, HEAD = 'person|people|adult|child|head|guest|visitor|member|player|student|room|cabin|pitch|table|ticket|seat|car|vehicle|bike|boat|bag|item|piece|parcel|order|user|unit|page|kilo|litre|liter|mile|night|day|hour|week|month|year|trip|ride|lesson|session|group|family|household|site|device';
const one = w => { const l = w.toLowerCase(); return TIME[l] || (l === 'people' ? 'person' : l.replace(/s$/, '')); };
export const unitsOf = t => new Set([...[...t.matchAll(/(?<!\p{L})per\s+(\p{L}{2,})/giu)].map(m => one(m[1])), ...[...t.matchAll(new RegExp(`(?:\\p{Sc}\\s?[\\d.,]+|\\d[\\d.,]*\\s?\\p{Sc}|\\d(?:\\s?\\p{L}{1,7})?|cost\\p{L}*|price|rate|fee|pay|much)\\s*(?:for\\s+)?(?:/\\s?|(?:an?|each|every|one)\\s+)(${HEAD})(?!\\p{L})`, 'giu'))].map(m => one(m[1])), ...[...t.matchAll(/(?<!\p{L})(hourly|daily|nightly|weekly|monthly|yearly|annual(?:ly)?)(?!\p{L})/giu)].map(m => one(m[1]))]);
// how it is paid is not how it is reckoned: "$12 per month, billed annually"
const PAID = /(?<!\p{L})(?:bill\p{L}*|pa(?:y|ys|id|ying)|charg\p{L}*|invoic\p{L}*|commit\p{L}*)\s+(?:(?:on an?|in|by the|every|per|for an?|once an?|each)\s+)?(monthly|annual(?:ly)?|yearly|weekly|quarterly|daily|month|year|week|quarter|day)(?!\p{L})|(?<!\p{L})(monthly|annual|yearly|weekly|quarterly)\s+(?:billing|payments?|commitment|instal\p{L}*|contract|subscription)(?!\p{L})/giu;
const paid = t => new Set([...t.matchAll(PAID)].map(m => { const w = (m[1] || m[2]).toLowerCase(); return w.startsWith('quarter') ? 'quarter' : one(w); }));

// one happens where the other ends. a question for the one is not met by the other
const EVENT = [['open\\p{L}*|otev[íř]\\p{L}*|otvír\\p{L}*', 'clos\\p{L}*|shuts?|zav[íř]\\p{L}*'], ['start\\p{L}*|beg[iau]n\\p{L}*|začín\\p{L}*|začát\\p{L}*', 'end|ends|ended|ending|finish\\p{L}*|stops?|konč\\p{L}*|konec'], ['arriv\\p{L}*|přij\\p{L}*', 'depart\\p{L}*|leav\\p{L}*|odj\\p{L}*'], ['check[- ]?in', 'check[- ]?out'], ['first|earliest|první', 'the last|latest|last (?=\\p{L})|poslední'], ['sunrise|východ\\p{L}*', 'sunset|západ\\p{L}*']];
const MEASURE = [['minimum|at least|minimální\\p{L}*|nejméně', 'maximum|at most|maximální\\p{L}*|nejvýše'], ['buy\\p{L}*|purchase', 'sell\\p{L}*|sold'], ['upload\\p{L}*', 'download\\p{L}*'], ['deposit\\p{L}*', 'withdraw\\p{L}*'], ['inbound|incoming', 'outbound|outgoing']];
const has = (s, t) => new RegExp(`(?<!\\p{L})(?:${s})(?!\\p{L})`, 'iu').test(t);
function opposed(q, s, kind) {
  const events = /^(?:time|date|either|duration)$/.test(kind || ''), L = events ? EVENT : /^(?:money|number|bytes|length|weight)$/.test(kind || '') ? MEASURE : [];
  // "how long is it open" and "until when" take the other end as well
  if (events && /(?<!\p{L})(?:until|till|how long|how late|hours|do kdy|do kolika|jak dlouho)(?!\p{L})/iu.test(q)) return '';
  for (const p of L) for (const [x, y] of [p, [p[1], p[0]]]) if (has(x, q) && !has(y, q) && has(y, s) && !has(x, s)) return `it says when the other of the two is, not “${new RegExp(`(?<!\\p{L})(?:${x})(?!\\p{L})`, 'iu').exec(q)[0]}”`;
  return '';
}

// who does it to whom. "which club does ridge sponsor" wants ridge in front of the verb, "who sponsors ridge" behind it
const capital = t => [...t.matchAll(/(?<![\p{L}\p{N}])\p{Lu}[\p{L}\p{N}'’-]*(?:\s+\p{Lu}[\p{L}\p{N}'’-]*)*/gu)].map(m => m[0]);
function sides(s, verb) {
  const W = [...s.matchAll(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu)], at = W.flatMap((m, i) => i > 0 && (stem(m[0]) === verb || sameFamily(stem(m[0]), verb) || lemma(m[0]) && stem(lemma(m[0])) === verb) ? [m] : []);
  // where the verb comes twice, each has its own part of the sentence
  return at.map((m, i) => { const from = i ? at[i - 1].index + at[i - 1][0].length : 0, before = s.slice(from, m.index), cut = i ? Math.max(0, ...[...before.matchAll(/[;,]\s|(?<!\p{L})(?:and|but|while|whereas|a|ale)\s/giu)].map(x => x.index + x[0].length)) : 0; return side(before.slice(cut), m[0], s.slice(m.index + m[0].length, at[i + 1]?.index)); });
}
function side(a, word, z) {
  const by = /^\s+(?:\p{L}+ly\s+)?by\s+/iu.exec(z); return by && /(?<!\p{L})(?:is|are|was|were|be|been|being)(?:\s+\p{L}+ly)?\s+$/iu.test(a) || by && /(?:ed|en|wn|nt|pt|ld)$/iu.test(word) ? { doer: z.slice(by[0].length), done: a } : { doer: a, done: z };
}
function roles(q) {
  let m = /(?<!\p{L})(?:[Dd]oes|[Dd]o|[Dd]id)\s+((?:the\s+)?\p{Lu}[\p{L}\p{N}'’ -]*?)\s+(\p{Ll}{3,})\W*(?:$|\s)/u.exec(q); if (m) return { name: m[1].replace(/^the\s+/i, ''), verb: stem(m[2]), side: 'doer' };
  m = /^\W*(?:who|(?:which|what)\s+\p{Ll}+(?:\s+\p{Ll}+)?)\s+(\p{Ll}{3,})\s+(?:the\s+)?(\p{Lu}[\p{L}\p{N}'’ -]*?)\W*$/iu.exec(q); if (m && /^\p{Lu}/u.test(m[2]) && !/^(?:is|are|was|were|can|could|will|would|does|did|has|have|must|may|should)$/i.test(m[1])) return { name: m[2], verb: stem(m[1]), side: 'done' }; return null;
}
function turnedRound(q, s) {
  const r = roles(q), P = r ? sides(s, r.verb) : []; if (!P.length) return ''; const other = r.side === 'doer' ? 'done' : 'doer', word = t => new RegExp(NOT + esc(r.name).replace(/ /g, '\\s+') + END, 'iu').test(t);
  // both places have to be taken by a name before one can say that they were changed
  return !P.some(p => word(p[r.side])) && P.some(p => word(p[other]) && capital(p[r.side]).some(n => !/^(?:The|A|An|In|On|At|It|This)$/.test(n))) ? `it says it the other way round` : '';
}

// "the maple van" is not "the maple xl van"
function longer(q, s, kind) {
  for (const m of q.replace(/^\s*\S+/, x => ' '.repeat(x.length)).matchAll(/(?<![\p{L}\p{N}])(\p{Lu}[\p{L}\p{N}'’-]*)\s+(\p{Ll}[\p{L}'’-]{2,})(?!\p{L})/gu)) { const [, a, b] = m, base = `${NOT}${esc(a)}\\s+`; if (new RegExp(`${base}${esc(b.replace(/s$/, ''))}`, 'iu').test(s)) continue; const x = new RegExp(`${base}((?:\\p{Lu}[\\p{L}\\p{N}+-]*|\\d+)(?:\\s+(?:\\p{Lu}[\\p{L}\\p{N}+-]*|\\d+))?)\\s+${esc(b.replace(/s$/, ''))}`, 'u').exec(s); if (x) return `it is about “${x[0]}”`; }
  // "how much is the arden", and there is only an arden pro: that may be the one that is meant, and may be another
  const only = kind === 'money' && /(?<!\p{L})(?:costs?|prices?|how much (?:is|are|for)|fees?|fares?|stojí|cena)(?!\p{L})/iu.test(q) ? capital(q.replace(/^\s*\S+/, '')) : []; if (only.length === 1) {
    const n = only[0], next = [...s.matchAll(new RegExp(`${NOT}${esc(n)}(?:\\s+((?:\\p{Lu}[\\p{L}\\p{N}+-]*|\\d{1,4})(?![\\p{L}\\p{N}]|[.,:]\\d|\\s?(?:\\p{Sc}|%|(?:EUR|USD|GBP|CZK|Kč|euros?|dollars?|pounds?|crowns?)(?!\\p{L})))))?`, 'giu'))].map(m => m[1] && (/^(?:\p{Lu}|\d)/u.test(m[1])) && !new RegExp(NOT + esc(m[1]) + END, 'iu').test(q) ? m[1] : ''); if (next.length && next.every(Boolean)) return `it is about “${n} ${next[0]}”`; }
  // a name with a sign after it is another name than the one without
  for (const n of capital(q.replace(/^\s*\S+/, ''))) { const w = n.split(/\s+/).at(-1); if (new RegExp(`${NOT}${esc(w)}[+#]`, 'iu').test(q)) continue; if (new RegExp(`${NOT}${esc(w)}[+#]`, 'iu').test(s) && !new RegExp(NOT + esc(w) + END, 'iu').test(s)) return `it is about “${w}${/[+#]+/.exec(s.slice(s.toLowerCase().indexOf(w.toLowerCase())))?.[0] || '+'}”`; }
  return '';
}

const SUBJECT = /^\W*(?:the|our|your)\s+((?:\p{Ll}[\p{L}'’-]*\s+){1,3}?)(?:is|are|was|were|opens?|closes?|starts?|begins?|ends?|runs?)(?!\p{L})/iu;
// a sentence may tell two things of two subjects. each clause answers for its own
export const clauses = s => s.split(/(?<=[.!?](?:\[[^\]]{1,20}\])+)\s+(?=\p{Lu})/u).flatMap(clausesOf);
const clausesOf = s => s.split(/[ěščřžýáíéúůďťň]/i.test(s) ? /\s*;\s+|,?\s+(?:ale|zatímco|kdežto|a|nebo)\s+/iu : /\s*;\s+|,?\s+(?:but|while|whereas|and|or(?!\s+(?:older|over|more|above|younger|under|less|later|earlier)))\s+|,\s+(?=(?:the|a|an)\s)/iu).filter(c => /\p{L}|\d/u.test(c));
const FILL = /^(?:the|an?|on|in|at|from|to|of|for|by|it|its|they|their|this|that|these|those|also|then|only|both|all|our|your|we|you|and|or|but|is|are|was|were|be|will|can|not|every|each|na|v|ve|je|jsou|od|do|za|se)$/i;
function bound(part, s, q, title) {
  // "coats and patterns", "Pride and Prejudice": a piece that tells nothing by itself belongs to what stands beside it
  const verbs = part.terms.map((t, k) => k).filter(k => part.terms[k].role === 'verb' || part.terms[k].verb), says = m => /^\d/.test(m) || verbs.some(k => part.match(m)[k] >= .7) || EVENT.concat(MEASURE).flat().some(e => has(e, m)), tells = c => isKind(part, c) || (c.match(/\p{L}[\p{L}\p{N}'’+#-]*/gu) || []).some(says);
  const C = []; let at = 0, open = false; for (const c of clauses(s)) { const from = s.indexOf(c, at), to = from + c.length; if (open || C.length && !tells(c)) C[C.length - 1] = s.slice(s.indexOf(C.at(-1), 0), to); else C.push(c); open = !tells(C.at(-1)); at = to; }
  if (C.length < 2) return opposed(q, s, part.kind); const V = C.map((c, i) => ({ c, i })).filter(({ c }) => isKind(part, c)); if (!V.length) return opposed(q, s, part.kind);
  // what the whole page is about is the subject of every clause
  const whole = part.match(title), subj = part.terms.map((t, k) => k).filter(k => whole[k] < .7 && !verbs.includes(k) && !part.terms[k].soft && !part.terms[k].byKind && !part.terms[k].num && !daysOf(part.terms[k].word));
  // what stands before the verb or the figure
  const lead = c => { const W = [...c.matchAll(/[\p{L}\p{N}][\p{L}\p{N}'’+#-]*/gu)], z = W.findIndex(m => says(m[0])); return z < 0 ? c : c.slice(0, W[z].index); };
  let first = ''; for (const { c, i } of V) {
    let no = opposed(q, c, part.kind); if (!no) { const L = lead(c), own = (L.match(WORD) || []).filter(w => w.length > 2 && !FILL.test(w) && !/^\d/.test(w) && !daysOf(w)), here = part.match(c); // "leaves Brodick at 9:20 and Ardrossan at 11:05": a clause with no other name in it than the asked one goes on with the same subject
      if (own.length && !own.every(w => part.match(w).some(x => x >= .7)) && !/(?<!\p{L})(?:it|them|they|he|she|this|these)(?!\p{L})/iu.test(c)) { const lost = subj.find(k => here[k] < .55 && C.some((x, j) => j !== i && part.match(lead(x))[k] >= .7)); if (lost !== undefined) no = `it tells that of “${L.trim().slice(0, 80)}”`; } }
    if (!no) return ''; first ||= no; }
  return first;
}
// "with lunch" and "without lunch" are two prices
const WITH = /(?<!\p{L})(with(?:out)?|including|includes?|excluding|excludes?|incl\.?|excl\.?|s|se|bez|včetně)\s+(?:(?:the|an?|any|your)\s+)?(\p{L}{3,})/giu, OUT = /^(?:without|exclud|excl|bez)/i;
function apartFrom(q, s) {
  // "can i pay with cash" is answered by "no cash" as well
  if (/^\W*(?:can|could|may|is|are|do|does|did|must|should|will|lze|můžu|mohu|je|jsou|musím)(?!\p{L})/iu.test(q)) return '';
  for (const m of q.matchAll(WITH)) { const w = stem(m[2]), wants = !OUT.test(m[1]), said = clauses(s).flatMap(c => { const W = [...c.matchAll(/\p{L}[\p{L}'’-]*/gu)], at = W.findIndex(x => stem(x[0]) === w); if (at < 0) return []; const before = c.slice(0, W[at].index).split(/\s+/).slice(-5).join(' '), after = c.slice(W[at].index + W[at][0].length);
      return [!(/(?<!\p{L})(?:without|exclud\p{L}*|excl\.?|no|not|minus|except|bez|kromě)(?!\p{L})[^.;]*$/iu.test(before) || /^\s+(?:(?:is|are|costs?|comes?)\s+)?(?:not\s+includ|exclud|extra(?!\p{L})|sold separately|separate)/iu.test(after))]; });
    if (said.length && !said.includes(wants)) return wants ? `it is told without ${m[2]}` : `it is told with ${m[2]}`; }
  return '';
}
const QUANTITY = [[/^pressures?$/i, /\d\s?(?:m?bar|psi|[khm]?pa|atm|mmhg)(?![\p{L}])/iu, 'pressure'], [/^voltages?$/i, /\d\s?(?:[mk]?v|volts?)(?!\p{L})/iu, 'voltage'], [/^(?:power|wattage)$/i, /\d\s?(?:[mk]?w|watts?|kilowatts?|hp|horsepower)(?!\p{L})/iu, 'power'], [/^(?:frequency|frequencies)$/i, /\d\s?[kmg]?hz(?!\p{L})|(?<!\p{L})(?:every|each|per|daily|weekly|hourly|monthly)(?!\p{L})/iu, 'frequency'], [/^speeds?$/i, /\d\s?(?:km\/h|kmh|kph|mph|m\/s|knots?|kn|[kmg]bit|[kmg]b\/s|[kmg]bps|rpm)(?!\p{L})/iu, 'speed']];
// "how many crates", and there it only says how heavy, how long or how dear. a figure with a measure to it counts no things, unless the
// measure itself is what is counted
const MEASURES = ['weight', 'length', 'duration', 'bytes', 'percent', 'temperature', 'currency', 'time'], measured = t => MEASURES.find(k => KINDS[k](t)), SORT_OF = { weight: 'a weight', length: 'a length', duration: 'a stretch of time', bytes: 'a size', percent: 'a share', temperature: 'a temperature', currency: 'a price', time: 'a time' };
function uncounted(q, L) {
  const m = /(?<!\p{L})(?:how many|number of|kolik)\s+((?:\p{L}+\s+){0,2}?\p{Ll}{3,})(?!\p{L})/iu.exec(q); if (!m || m[1].split(/\s+/).some(w => measured('5 ' + w) || /^(?:times?|kolikrát|hour|minut|day)/i.test(w))) return '';
  const said = L.flatMap(t => [...t.matchAll(/(?:\p{Sc}\s?)?(?<![\p{L}\d.,:])(?:\d[\d.,:]*(?:\s?(?:\p{L}+\.?(?:\/\p{L}+)?|\p{Sc}|%|°\p{L}?))?|(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|thirty|forty|fifty|hundred|dozen|several|unlimited|none|no)(?:\s+\p{L}+)?(?!\p{L}))/giu)].map(x => measured(x[0].replace(/^(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|thirty|forty|fifty|hundred|dozen)/i, '5'))));
  return said.length && said.every(Boolean) ? `it gives ${SORT_OF[said[0]]}, not how many` : '';
}
// "the deposit for a long kayak", and this is the one for a short kayak: what sorts one of them from another belongs to the thing it stands
// with. it counts where the page itself tells the asked sort apart somewhere, so a word that only colours the question asks for nothing
const COUNTED = /^(?:first|second|third|fourth|fifth|next|last|further|additional|extra|single|prvn\p{L}*|druh\p{L}*|třet\p{L}*|další\p{L}*|posledn\p{L}*)$/iu;
const PLAIN_ = /^(?:the|an?|my|your|our|their|its|his|her|this|that|these|those|any|some|all|every|each|both|no|one|two|three|only|also|just|not|own|new|whole|other|another|same|such|by|with|via|through|for|from|to|at|in|on|into|under|over|of|without|after|before|near|between|during|until|about|as|per|than|and|or|nor|but|if|when|while|so|then|is|are|was|were|be|been|can|could|may|must|should|will|would|do|does|did|has|have|had|how|much|many|what|which|who|where|why|i|you|we|they|he|she|it|there|here|cost\p{L}*|na|v|ve|pro|za|od|do|z|ze|s|se|je|jsou|a|i|nebo|jak\p{L}*|kter\p{L}*|kolik)$/iu;
const words_ = s => [...s.matchAll(/[\p{L}\p{N}][\p{L}\p{N}'’+#-]*/gu)].map(m => ({ w: m[0], at: m.index, end: m.index + m[0].length, key: stem(m[0]) })), beside = (s, W, i) => W[i + 1] && /^[ \u00a0]$/.test(s.slice(W[i].end, W[i + 1].at)) && !PLAIN_.test(W[i].w) && !/^\d/.test(W[i].w);
export const sortsOf = text => { const W = words_(text); return W.flatMap((w, i) => beside(text, W, i) && !PLAIN_.test(W[i + 1].w) ? [{ by: w, of: W[i + 1] }] : []); };
function otherSort(ix, part, scopes, whole) {
  const asked = new Set(words_(part.text).map(x => x.key)), pairs = sortsOf(part.text).filter(({ by, of }) => part.terms.some(t => t.key === of.key && !t.verb && t.role !== 'verb') && (!isVerb(by.w) || /(?<!\p{L})(?:the|an?|your|for|of|per|each|every)\s+$/iu.test(part.text.slice(0, by.at)))); if (!pairs.length) return '';
  ix.sorts ||= new Map(); const sorts = i => { if (!ix.sorts.has(i)) ix.sorts.set(i, sortsOf(ix.B[i].text)); return ix.sorts.get(i); };
  for (const { by, of } of pairs) { if (new Set(words_(whole).map(x => x.key)).has(by.key)) { if (!scopes.every(s => !words_(s[0]).some(x => x.key === by.key))) continue; }
    const other = scopes.map(L => { for (const s of L) { const W = words_(s); if (W.some(x => x.key === by.key)) return null; const x = sortsOf(s).filter(x => x.of.key === of.key); if (x.length) { const y = x.find(y => !asked.has(y.by.key)); // "checked bags" stands over it, so its first bag is a checked one. a fixed pole under "folding poles" is still a fixed one
      return y && !(COUNTED.test(y.by.w) && L.slice(L.indexOf(s) + 1).some(h => sortsOf(h).some(z => z.by.key === by.key && z.of.key === of.key) && !words_(h).some(z => z.key === y.by.key))) ? y : null; } if (W.some(x => x.key === of.key)) return null; } return null; });
    if (!other.length || !other.every(Boolean)) continue; if (ix.B.some((b, i) => !b.hidden && b.text.length < 4000 && sorts(i).some(x => x.by.key === by.key && x.of.key === of.key))) return `it is about the “${other[0].by.w} ${other[0].of.w}”, not the “${by.w} ${of.w}”`; }
  return '';
}
const MADE_OF = /(?<!\p{L})(?:made|built)\s+(?:out\s+)?(?:of|from)\W*$/iu, MADE = /(?<!\p{L})(?:made|built|consists?|materials?|composed|comprises?|\p{L}{3,}en(?=\s+\p{L}))(?!\p{L})/iu;
export function proof(ix, part, ev) {
  const { B } = ix, q = part.text, b = B[ev.at], lines = [...ev.lines].filter(([j]) => B[j].kind !== 'h'), all = [...lines.map(([, l]) => l), ...ev.path, b.label || '', ix.title].join('\n');
  // in a discussion the words count for the one who wrote them
  if (part.author && b.by && !new RegExp(NOT + esc(part.author) + END, 'iu').test(b.text)) { if (b.by.author !== part.author) return b.by.author ? `${b.by.author} wrote it, not ${part.author}` : `the page does not say who wrote it`; }
  if (part.author && b.byline && b.by?.author === part.author && !/^(?:date|time|either)$/.test(part.kind || '')) return `it has only the name of ${part.author}`;
  if (b.by && !b.by.author && /^\W*(?:who|whose|kdo)(?!\p{L})/iu.test(q)) return 'the page does not say who wrote it';
  // a name that has to be right to the letter, and that the page has
  for (const l of labels(q)) if (!holdsLabel(l, all) && B.some(x => holdsLabel(l, x.text))) return `it does not name “${l}”`; else if (/[+#]$/.test(l) && !holdsLabel(l, all)) return `it does not name “${l}”`;
  // "how much is rapid", and it stands under "rapid one", while the page has a place of its own for rapid
  { const top = b.path.at(-1) || '', low = top.toLowerCase(); for (const n of capital(q.replace(/^\s*\S+/, ''))) { const l = n.toLowerCase(); if (!low.startsWith(l + ' ') || low === l || new RegExp(NOT + esc(top) + END, 'iu').test(q) || !/^\p{Lu}|^\d|^\+/u.test(top.slice(n.length + 1)) || holdsLabel(n, [...ev.lines].filter(([j]) => B[j].kind !== 'h').map(([, x]) => x).join('\n').replace(new RegExp(esc(top), 'giu'), ' '))) continue; // the two have to stand side by side. what "westland pier" says is said of westland, where it is a part of that
      const over = B.find(x => x.kind === 'h' && x.text === top && b.path.slice(0, -1).every((h, i) => h === x.path[i])); if (b.path.slice(0, -1).some(h => h.trim().toLowerCase() === l) || top === ix.title) continue; if (B.some(x => x.kind === 'h' && x.text.trim().toLowerCase() === l && (!over || x.level === over.level))) return `it is about “${top}”, and “${n}” has a section of its own`; } }
  // "structures taller than the arden tower" is a list of others
  { const heads_ = [...b.path, b.label || '', ...B.filter(x => b.table && x.of === (b.root || b.table)).map(x => x.text)], own_ = lines.map(([, l]) => l).join('\n'); for (const n of capital(q.replace(/^\s*\S+/, ''))) { const re = new RegExp(`(?<!\\p{L})(?:than|besides|other than|unlike|similar to|compared (?:to|with)|except|near|inspired by|než|kromě|podobn\\p{L}* jako)\\s+(?:the\\s+)?${esc(n)}${END}`, 'iu'), h = heads_.find(h => re.test(h)); if (h && !re.test(q) && !holdsLabel(n, own_)) return `it stands under “${h.slice(0, 80)}”, so it is about others`; } }
  // "a child of 9" is not met by "$9"
  const coin = n => new RegExp(`\\p{Sc}\\s?${esc(n)}(?![\\d]|[.,]\\d)|(?<![\\d.,])${esc(n)}\\s?(?:\\p{Sc}|(?:EUR|USD|GBP|CZK|Kč|euros?|dollars?|pounds?|crowns?|cents?|korun\\p{L}*)(?!\\p{L}))`, 'giu');
  for (const t of part.terms) if (t.num && /^\d+$/.test(t.word) && !coin(t.word).test(q)) { const rest = all.replace(coin(t.word), ' '); if (rest !== all && !new RegExp(`(?<![\\d.,])${t.word}(?!\\d|[.,]\\d)`).test(rest)) return `it has ${t.word} only as a price`; }
  // a row has the thing, but no column of it has what was asked for: the fare of a station, from the table of travel times
  const heads_ = b.cells && ev.heads?.length ? ev.heads.map(h => h.text) : null, want = !part.kind && heads_ && /^\W*what(?:['’]s|\s+(?:is|are|was|were))\s+(?:the\s+)?((?:\p{L}+\s+){0,2}?\p{L}+)\s+(?:for|of|at|in|from|to|on)\s/iu.exec(q)?.[1].match(WORD)?.at(-1);
  if (want) { const k = part.terms.findIndex(t => t.key === stem(want)); if (k >= 0 && !part.terms[k].soft && !(part.match([all, ...heads_, ...B.filter(x => x.of === (b.root || b.table)).map(x => x.text)].join('\n'))[k] >= .55)) return `it gives no “${want}”`; }
  // the statement that has most of what was asked for is the one that has to hold
  const best = L => { const n = L.map(s => part.match(s.text + '\n' + s.over).reduce((a, h, k) => a + (h >= .7 && !part.terms[k].soft ? part.terms[k].weight : 0), 0)), top = Math.max(...n, 0); return L.filter((s, i) => top && n[i] >= top * .95); };
  const strict = part.kind && part.strict && part.kind !== 'reason', heads = b.cells && ev.heads?.length ? ev.heads : [], S = [];
  for (const [j, l] of lines) { const x = B[j]; if (x.head || x.group || x.kind === 'dt' || x.kind === 'summary' || x.kind === 'caption' || x.asks) continue; if (x.cells) { if (b.cells && x.table !== b.table) continue; S.push({ j, text: l, over: x.cells.map((c, k) => heads.map(h => h.cells[k] || '').join(' ')).join('\n'), cells: x.cells }); } else for (const s of x.kind === 'pre' && !x.prose ? [l] : sentences(l).flatMap(counted)) S.push({ j, text: s, over: '' }); }
  const able = strict ? S.filter(s => isKind(part, s.text) || s.cells) : best(S); if (!able.length) return '';
  // "the sauna is open daily" says nothing about the gym, which only the title of the page names
  const mine = part.terms.map((t, k) => k).filter(k => !part.terms[k].soft && !part.terms[k].light && !part.terms[k].byKind && part.terms[k].role !== 'verb'), others = s => { const m = SUBJECT.exec(s.text); if (!m || s.cells || !strict || !/^(?:time|date|either)$/.test(part.kind)) return ''; const near = part.match([B[s.j].label || '', B[s.j].path.at(-1) || ''].join('\n')), own = part.match(s.text); return !part.match(m[1]).some((x, k) => x >= .5 && !part.terms[k].soft) && mine.some(k => own[k] < .55 && near[k] < .55) ? `it is told of “${m[1].trim()}”` : ''; };
  const wants = unitsOf(q), pays = paid(q), days = daysOf(q); let first = '';
  const why = s => {
    const near = [B[s.j].label || '', B[s.j].path.at(-1) || ''].join('\n'), own = s.text + '\n' + s.over, no = longer(q, s.text, part.kind) || others(s) || turnedRound(q, s.text) || apartFrom(q, s.text) || ((strict || /^(?:date|time|either)$/.test(part.kind || '')) && !s.cells ? bound(part, s.text, q, ix.title) : opposed(q, s.text, part.kind)); if (no) return no;
    if (wants.size && /^(?:money|number|bytes)$/.test(part.kind || '')) { const bare = unitsOf(own.replace(PAID, ' ')), said = bare.size ? bare : unitsOf(own); for (const w of wants) { const t = SPAN.test(w), same = [...said].filter(u => SPAN.test(u) === t); if (same.length && !same.includes(w)) return `it is given per ${same.join(' and per ')}, not per ${w}`; } }
    if (!s.cells) { const x = ofPart(part, s.text, ix.title); if (x) return x; }
    // how old one has to be is not how old somebody is
    if (part.kind === 'age' && /(?<!\p{L})(?:must|have to|has to|should|need to) be (?:at least |over |under |older than )?\d/iu.test(s.text) && !/(?<!\p{L})(?:must|have|has|need|should|can|may|allowed|minimum|required)(?!\p{L})/iu.test(q)) return 'it tells how old one has to be';
    if (pays.size) { const said = paid(own); if (said.size && ![...pays].some(p => said.has(p))) return `it is paid by the ${[...said].join(' or ')}, not by the ${[...pays].join(' or ')}`; }
    if (days && !/(?<!\p{L})(?:except|excluding|other than|apart from|but not|kromě|mimo)(?!\p{L})/iu.test(own)) { const said = daysOf(own) || daysOf(near); if (said && ![...days].every(d => said.has(d))) return 'it is told of other days'; }
    return ''; };
  // "what pressure" is answered by so many bar, and by no other figure
  const asked = /^\W*(?:(?:at|with|under|on)\s+)?(?:what|which)\s+(?:\p{L}+\s+)??(\p{L}+)\s+(?:do|does|did|is|are|was|were|can|could|may|must|should|will|has|have)(?!\p{L})/iu.exec(q)?.[1] || '', sort = !part.kind && QUANTITY.find(([re]) => re.test(asked)); if (sort && !sort[1].test(all) && !(all.match(WORD) || []).some(w => sort[0].test(w))) return `it gives no ${sort[2]}`;
  { const no = part.kind === 'number' && !b.cells ? uncounted(q, able.map(s => s.text)) : ''; if (no) return no; }
  // "survey date: march 2012" does not say when it was submitted: a date under a name of its own tells of that, and one by itself of nothing
  if (part.kind === 'date' && !b.cells && /(?<!\p{L})(?:was|were|did|byl\p{L}?)(?!\p{L})/iu.test(q)) { const verb = part.terms.find(t => (t.verb || t.role === 'verb') && !t.said && !t.df && !t.soft && !t.light); if (verb && able.length && able.every(s => { const at = s.text.search(/\p{Lu}\p{Ll}{2,}\.?\s+(?:\d{1,2},?\s+)?(?:1[5-9]|20)\d\d|\d/u), before = s.text.slice(0, Math.max(0, at)); return /\p{L}[^:]{0,60}:\s*$/u.test(before) || !acts(s.text).length; })) return `it does not say when it was ${verb.word}`; }
  // "what is the owner of it": what was asked for is nowhere on the page, under that word or a like one
  const head = !part.kind && /^\W*(?:what|who)(?:['’]s|\s+(?:is|are|was|were))\s+(?:(?:the|an?|its|their)\s+)?(\p{L}[\p{L}\p{N}'’ +-]*?)(?:\s+(?:for|of|on|at|in|from|to|with|by|per|during|after|before|under|over|when|if|and|or)(?!\p{L})[^]*)?\W*$/iu.exec(q)?.[1].match(WORD)?.at(-1), t = head && part.terms.find(t => t.word.toLowerCase() === head.toLowerCase()); if (t && !t.said && !t.df && !t.soft && !t.name && !t.id && !t.num && !holdsLabel(t.word, all)) return `it does not say “${t.word}”`;
  // the box that asks for a password does not tell it
  { const asked_ = /^\W*(?:what|which)(?:['’]s|\s+(?:is|are|was|were))\s+(?:(?:the|an?|my|your|its)\s+)?([\p{L}\p{N}'’ -]+?)\W*$/iu.exec(q)?.[1]; if (b.field && asked_ && lines.every(([j]) => B[j].field || B[j].kind === 'summary') && (b.text.match(WORD) || []).some(w => stem(w) === stem((asked_.match(WORD) || ['']).at(-1)))) return 'that is a field to fill in, and not what stands in it'; }
  // "what is the case made of", and it only tells what the case weighs
  if (MADE_OF.test(q) && !S.some(s => MADE.test(s.text) && part.match(s.text + '\n' + ix.title).some((h, k) => h >= .7 && !part.terms[k].soft && !part.terms[k].light)) && !b.cells) return 'it does not say what it is made of';
  // the words have to be told in one statement, of one another
  if (!b.cells && !(b.kind === 'pre' && !b.prose)) { const no = bind(part, S.filter(s => !s.cells).map(s => [B[s.j].kind === 'pre' && !B[s.j].prose ? s.text : B[s.j].text, [B[s.j].label || '', ...B[s.j].path].join('\n')]).filter(([t], i, L) => L.findIndex(x => x[0] === t) === i), ix.title, s => (!strict || isKind(part, s)) && (!MADE_OF.test(q) || MADE.test(s))); if (no) return no; }
  // insurance for the junior ones in one line, a day with the adult ones in the next, and asked is insurance for the adult ones: every
  // word is there, and no line has them together
  if (strict && !b.cells) { const head = /^\W*(?:what|how much|how many \p{L}+|how long|how old|kolik)\s+(?:does|do|did|is|are|was|were|stojí|je)\s+(?:(?:the|an?|your|its|their)\s+)?(\p{L}{3,})/iu.exec(q)?.[1], k = head ? part.terms.findIndex(t => t.key === stem(head) && !t.soft && !t.light && !t.byKind) : -1;
    if (k >= 0 && able.every(s => !s.cells && part.match([s.text, B[s.j].label || '', ...B[s.j].path, ix.title].join('\n'))[k] < .55 && !/^\W*(?:it|they|this|these|both|each|all)(?!\p{L})/iu.test(s.text)) && B.some((x, j) => x.under === b.under && Math.abs(j - ev.at) < 30 && !x.cells && !x.hidden && x.kind !== 'h' && sentences(x.text).some(t => isKind(part, t) && part.match(t.slice(0, Math.max(0, figureAt(t))))[k] >= .7))) return `“${part.terms[k].word}” is told of something else there`; }
  { const no = otherSort(ix, part, able.map(s => [s.text, ...(s.cells ? [] : [B[s.j].label || '', ...[...B[s.j].path].reverse()])]), all); if (no) return no; }
  for (const s of able) { const no = why(s); if (!no) return ''; first ||= no; }
  return first;
}
