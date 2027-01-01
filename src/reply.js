// answers a question from a page: each part of it gets the passages that cover it, in the order of the page and with where they stand, and a
// word on how sure that is. every line is copied from the page, "…" marks a cut. exit code: 0 it is there, 3 it may be, 1 it is not
import { includeOwners, passagePath, reserve, saidWhen, sameScope, subheadings, surroundings, wideRows } from './context.js';
import { fitItems, includeQualifiers } from './qualifiers.js';
import { RESTRICTS } from './price-cards.js';
import { nobody, ofNeighbour, unkind, unmet, wordy } from './doubts.js'; import { against } from './opposites.js'; import { atWork, distant, excerpt, leadOf, pieces, plainCase, rest as restOf, sameThing, sameTopic, second } from './second.js';
import { asks, foreign, notTheirs } from './owner.js';
import { inRow } from './ask.js';
import { asksProof, columnOfAnswer, intersection, withTableFollowUp } from './intersection.js';
import { days, months } from './agree.js';
import { beside, defaultOf, lostWith, ofElse, ofOthers, otherTime, unheld } from './asked.js';
import { indexOf, termsOf, wordsOf, gives, kindOf, wantsName, namesSomebody, eitherOf, degree } from './seek.js';
import { answer as slowly } from './answer.js';
import { without } from './words.js';
import { settle, SIZES } from './compose.js';
import { reranker } from './rerank.js';
import { wants, whole, parts as partsOf, menu } from './overview.js';
import { absent, arrange, pictures, dataBlocks, stated } from './layers.js';
import { sentences, together, closed, rivals, KINDS } from './lex.js';
import { narrows } from './concepts.js';
import { between, fromTo, ordered, partFor } from './order.js';
import { casesOf, inCase, besides, onDay, onDate, sinceVersion, forFree, offDate } from './cases.js';
import { offered, priceless, PRICE, rateWithRule } from './offers.js';
import { elsewhere, strangers } from './namesake.js';
import { further, READ_ON } from './further.js';
import { clauses, traits, usage, spelled, sinceRead, views, ideas, code, suits, leadsOn, linkTo } from './facets.js';
import { KIND_NAME, personal } from './evidence.js';
import { line, bullet, guard, passageBreak } from './view.js';
import { STALE, belongings, conditions } from './unit.js';
import { detailOfMeasure, eaten, listedMeasure, measured, mustSay, notOf, required, stillThere, unmeasured } from './measures.js';
import { whys } from './why.js';
import { laterWords } from './thread.js';
import { forAll, moved, strained } from './sense.js';
import { named as named_parts, listing, pointer, pointing } from './pointers.js';
import { spheresOf } from './spheres.js';
import { nearest } from './nearest.js';
import { astray, barred, coined, confined, counted, meets, parted, shutNow, timely, turns, unbased, unrated, unrelated } from './turns.js';
import { around, aside, crossing, ofAnother, strays, subject, tileOf, uncoded } from './subject.js';
import { attributedPost, datedSpeech, furniture, outcome, saidBy } from './speaker.js';
import { ageProof, agesOf, asksSection, dayOff, earlier, elseThere, entries, fits, flagInCall, fuller, lacking, listedUnder, listedValue, parallelEntry, nearer, repeatedSection, signature, tooWide, trouble } from './entries.js';

// how sure an answer has to be was learned on pages of 37 statements and more. on a smaller one the careful reader has the last word.
// from where on an answer is given as sure: where both readers point at one place, where only the search has a view, against a doubt of the
// careful reader. and below what the page is said to have none
export const BOTH = .35, SURE = .45, OVER = .55, GONE = .08, FEW = 37, MORE = [{ room: 6000, most: 14, least: 14 }];
// "what is it and when does it end" is two questions. two things that are asked of in one breath stay one: they are found together
const SPLIT = /(?:\s*[;?]\s+(?:and\s+)?|,?\s+(?:and|und|et|y|a|plus)\s+(?:also\s+)?)(?=(?:for |from |until |by |at |to |in )?(?:what|how|who|when|where|why|which|whose|is|are|does|do|did|can|kdy|kde|kdo|kolik|jak|proč|co|wie|wann|wo|warum|was|wer|combien|quand|où|comment|pourquoi|qui|quel|cuándo|dónde|cómo|cuánto|qué|quién)(?!\p{L}))/iu;
export function split(question) { const p = inRow(question).replace(/[?？.!\s]+$/u, '').split(SPLIT).map(s => s.trim()).filter(Boolean); return p.length > 1 && p.length < 5 && p.every(x => (x.match(/\p{L}{3,}/gu) || []).length > 2 || (x.match(/\p{L}{4,}/gu) || []).length > 1 && x.split(/\s+/).length > 2) ? p : [question.trim()]; }

const near = (a, b = 90) => a.length > b ? a.slice(0, a.lastIndexOf(' ', b) > 40 ? a.lastIndexOf(' ', b) : b).replace(/[\s,;:|–—-]+$/, '') + ' …' : a, short = t => near(t);
// the page in layers: what everybody sees, then what its pictures are said to show, what it hides, and what only its scripts hold. a deeper
// layer is only read when the ones above it do not settle the question, and an answer from there says so
function layers(doc) {
  const all = doc.blocks, open = all.some(b => b.hidden) ? arrange(all, b => !b.hidden) : all, pics = pictures(doc, open), out = [() => ({ ...doc, blocks: open })];
  if (pics.size) out.push(() => ({ ...doc, blocks: arrange(open, () => true, pics) })); if (open !== all) out.push(() => ({ ...doc, blocks: all }));
  if (doc.desc && !all.some(b => b.text === doc.desc) || doc.data?.length) out.push(() => { const extra = dataBlocks({ data: doc.data || [] }); return { ...doc, blocks: [...(doc.desc ? [{ kind: 'p', text: doc.desc, path: [], main: true }] : []), ...open.map(b => ({ ...b })), ...extra] }; }); return out;
}
const bar = (heard, g) => heard && heard[0] !== 0 && g.ix?.N < FEW ? 2 : heard?.[0] === 3 ? OVER : heard?.[0] === 0 && g.f.oldSame ? BOTH : SURE;
// the page with what it states of itself beside its text. the same page stays the same object, so nothing is measured twice
const withOwn = new WeakMap(), own = (doc, q) => { const d = stated(doc, q); if (d === doc) return doc; const key = d.blocks.slice(doc.blocks.length).map(b => b.stated + b.text).join('\n'), had = withOwn.get(doc) || new Map(); withOwn.set(doc, had); if (!had.has(key)) had.set(key, d); return had.get(key); };
// one cell under several columns: its value holds for all of them, and whoever asked for one of the columns is told so
export function shared(B, i, q) {
  const b = B[i]; if (!b?.cells || !b.starts || b.starts.length >= b.cells.length || b.head || b.group) return ''; const heads = B.filter(x => x.head && x.table === b.table), name = x => [...new Set(heads.map(h => h.cells?.[x] || '').filter(Boolean))].join(' '), asked = new Set(wordsOf(q)), fits = b.cells.map((_, x) => new Set(wordsOf(name(x)).filter(w => asked.has(w))).size), most = Math.max(...fits.slice(1)), out = [];
  b.starts.forEach((s, k) => { const z = b.starts[k + 1] ?? b.cells.length, names = [...new Set(Array.from({ length: z - s }, (_, n) => name(s + n)).filter(Boolean))]; if (s < 1 || !/[\p{L}\p{N}]/u.test(b.cells[s]) || names.length < 2) return; const W = names.map(n => new Set(wordsOf(n))), own = W.map((w, n) => [...w].filter(x => !W.every(o => o.has(x)))); if (fits.slice(s, z).includes(most) && own.some(w => w.some(x => asked.has(x)))) out.push(`${b.cells[s]} is one value for ${names.map(n => `“${n}”`).join(' and ')}`); }); return out.join('; ');
}
// "CTO" on a page that writes "chief technology officer", and the other way round: read as the page has it
function asWritten(doc, q) {
  const text = doc.blocks.filter(b => !b.hidden && b.text).map(b => b.text), all = text.join('\n'), first = t => t.split(/[\s-]+/).map(w => w[0]).join('').toUpperCase();
  let out = q.replace(/(?<![\p{L}\p{N}.])\p{Lu}{3,5}(?![\p{L}\p{N}])/gu, w => { if (new RegExp(`(?<!\\p{L})${w}(?!\\p{L})`, 'iu').test(all)) return w; const re = new RegExp(`(?<!\\p{L})${[...w].map(c => `${c}\\p{L}{2,}`).join('[\\s-]+')}(?!\\p{L})`, 'giu'), L = new Set((all.match(re) || []).map(x => x.toLowerCase())); return L.size === 1 ? [...L][0] : w; });
  const long = out.match(/(?<!\p{L})\p{L}{3,}(?:[\s-]+\p{L}{3,}){2,4}(?!\p{L})/gu) || []; for (const run of long) { const W = run.split(/[\s-]+/); for (let n = Math.min(5, W.length); n > 2; n--) for (let a = 0; a + n <= W.length; a++) { const part = W.slice(a, a + n), short = first(part.join(' ')); if (part.some(w => /^(?:the|and|for|does|what|who|which|how|when|where|why|this|that|with|from|are|was|will|can|you|have|has)$/i.test(w)) || !new RegExp(`(?<!\\p{L})${short}(?!\\p{L})`, 'u').test(all) || new RegExp(part.join('[\\s-]+'), 'iu').test(all) || part.every(w => new RegExp(`(?<!\\p{L})${w}`, 'iu').test(all))) continue; return out.replace(new RegExp(part.join('[\\s-]+'), 'u'), short); } } return out;
}
const kept = new WeakMap(), layerOf = doc => { let l = kept.get(doc); if (!l || l.of !== doc.blocks) { l = { of: doc.blocks, get: layers(doc), made: [] }; kept.set(doc, l); } return l; };
function find(doc, q, o) {
  const L = layerOf(doc), local = reranker(); let best = null;
  for (let k = 0; k < L.get.length; k++) {
    const d = L.made[k] ||= L.get[k](), ix = indexOf(d), g = settle(ix, q, { ...o, local: local?.score ? local : null }); g.ix = ix; const b = g.used[0] && ix.B[g.used[0].i], deep = b && (b.hidden || b.data || b.picture >= 0 || b.id === undefined);
    // the same page with a little more on it: only a passage of that layer, and a clearly better one, takes the place of what is seen
    if (!best || deep && g.p > best.p + .1) best = Object.assign(g, { here: Math.max(g.here, best?.here ?? 0) }); else best.here = Math.max(best.here, g.here); if (best.p >= bar(o.second, best)) break;
  }
  // not sure: everything that came close is worth more than a short guess
  if (best.p < bar(o.second, best) && best.wide !== best) { const { here, ix } = best; best = Object.assign(best.wide, { here, ix }); }
  // the author of this page has no place beside a line about somebody else
  const { B } = best.ix; if (best.used[0] && !B[best.used[0].i].stated) { best.used = best.used.filter(r => B[r.i].stated !== 1); for (const j of [...best.lines.keys()]) if (B[j].stated === 1) best.lines.delete(j); } return best;
}
// asked about the page itself, and a field of it says so: that is the answer, with what the careful reader is sure of beside it
function pinned(g, second) {
  const { B } = g.ix, at = B.map((b, i) => b.stated === 2 ? i : -1).filter(i => i >= 0).slice(0, 4); if (!at.length) return null; const lines = new Map(at.map(i => [i, line(B[i])])), ids = new Map(B.map((b, i) => [b.id, i])); if (second?.[0] === 0) for (const [id, t, role] of second[2]) { const j = ids.get(id); if (id !== undefined && j !== undefined && role === 'answer' && at.some(i => B[i].path[0] === 'page data' && !lacks(g.q, t) && (g.thing !== 'person' || /(?<!\p{L})(?:by|authors?|writers?|written)(?!\p{L})/iu.test(t) && namesSomebody(t, g.q)) || t.length < 200 && t.includes(B[i].cells[1]))) lines.set(j, t); }
  return Object.assign(g, { lines, used: at.map(i => ({ i, p: 1, lines: new Map([[i, lines.get(i)]]) })), bound: new Map(), heard: new Map(), lost: [], f: { ...g.f, kindGone: 0 }, p: 1, here: 1, same: false, pinned: true, text: [...lines.values()].join('\n') });
}
// what a shown answer lacks, whoever found it: somebody's name for "who wrote it", and one of the two for "open or closed"
const PAST = /^\W*(?:(?:and )?when (?:was|were|did)|(?:in |on )?(?:what|which) (?:year|date|day|month) (?:was|were|did))(?!\p{L})/iu, DAY = /(?<!\d)(?:1\d|20)\d\d(?!\d)|(?<![\d.])\d{1,2}[./]\s?\d{1,2}[./](?:\s?\d{2,4})?(?![\d.])|(?<!\p{L})(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:\p{Ll}*day|uary|ruary|ch|il|e|y|ust|t?ember|ober)?(?!\p{Ll})|(?<!\p{L})(?:ago|today|yesterday|century|centuries|\d+(?:st|nd|rd|th)|after|before|during|until|since|when|while|spring|summer|autumn|winter|age|aged|bc|ad)(?!\p{L})|[年月日]/iu;
const FAMILY = w => new RegExp(`(?<!\\p{L})${w.replace(/(?:ed|e|d|s)$/, '')}\\p{L}{0,4}(?!\\p{L})`, 'iu');
function lacks(q, text, by) { if (wantsName(q) && !by && !namesSomebody(text, q)) return 'it does not name anybody'; if (PAST.test(q) && !DAY.test(text)) return 'it does not give a date'; const two = eitherOf(q); return two && !two.some(w => FAMILY(w).test(text)) && !/(?<!\p{L})(?:yes|no|not|neither|both)(?!\p{L})/iu.test(text) ? `it does not say “${two[0]}” or “${two[1]}”` : ''; }
// "Published: June 2022" is no answer to where
const WHERE = /^\W*(?:and )?(?:where|kde|kam|wo|wohin|où|dónde)(?!\p{L})/iu, undone = (q, text) => WHERE.test(q) && KINDS.date(text) && text.length < 80 && !KINDS.place(text) ? 'the line about it gives a day and no place' : '';
const NTH = /(?<!\p{L})(?:last|final|first|second|third|fourth|fifth|sixth|\d+(?:st|nd|rd|th)|poslední\p{L}*|první\p{L}*|druh[áýé]\p{L}*|třetí\p{L}*|\d+\.|letzte\p{L}*|erste\p{L}*|zweite\p{L}*|dernière?|premi[eè]re?)(?!\p{L})/iu;
const LACKING = /^(?:“[^”]*”: )?(?:it does not name anybody|it does not give a date|it does not say “[^”]*” or “|the line about it gives a day and no place)/;
// it arranges the blocks of a page anew while it reads, so it is given a page of its own to do that on: the next question finds the page as it was
// the line that the page says of itself is among the lines already, or was left out for this question, so it is not put on top again
const own_ = new WeakMap(), careful = (doc, q, o) => { let d = own_.get(doc); if (!d) own_.set(doc, d = { ...doc, desc: '' }); d.blocks = doc.blocks; return without(() => slowly(d, q, o)); };
const JOIN = (a, or = 'or') => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ` ${or} ` + a.at(-1);
const WORDY = /^(?:it (?:does not mention|has .+ but (?:not|no|none)|does not stand in)|not in (?:it|them))/;
// any page has a figure, a day or a price of something
const COMMON = /^(?:number|money|time|date|duration|percent)$/;
const FIGURED = /^(?:money|number|percent|weight|bytes|temperature|length|duration)$/;
const PLAIN_KIND = /^(?:money|time|version|email|phone|license|temperature|percent|weight|bytes)$/;
const KINDLY = new RegExp(`^it (?:has|does not mention) (?:${Object.values(KIND_NAME).join('|')})(?!\\p{L})`, 'u');
// asked what one person says, nobody else's words are part of the answer. who of those that write on this page is named in the question
function namedIn(B, q) {
  const asked = new Set(q.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []), all = [...new Set(B.map(b => b.by?.author).filter(Boolean))], of = a => a.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [], share = new Map(); if (all.length < 2) return []; for (const a of all) for (const w of new Set(of(a))) share.set(w, (share.get(w) || 0) + 1);
  return all.filter(a => of(a).length && (of(a).every(w => asked.has(w)) || of(a).some(w => w.length > 2 && asked.has(w) && share.get(w) === 1 && new RegExp(`(?<!\\p{L})\\p{Lu}${w.slice(1)}(?!\\p{L})`, 'u').test(q))));
}
function speakers(g, q) {
  const { B } = g.ix, named = namedIn(B, q); if (!named.length) return; const other = j => B[j].by?.author && !named.includes(B[j].by.author), left = g.used.filter(r => !other(r.i)); if (left.length) { g.used = left; for (const j of [...g.lines.keys()]) if (other(j)) g.lines.delete(j); }
}
// words that say which one or what sort of offer, and name nothing
const LOOSELY = /^(?:cheap(?:est|er)?|lowest|highest|smallest|largest|biggest|basic|least|most|expensive|priciest|best|average|usual|normal|regular|standard|current|plans?|tiers?|subscriptions?|packages?|offers?|options?|deals?|prices?|pric(?:ed|ing)|costs?|fees?|rates?|charges?|amount|start\p{L}*|begin\p{L}*|entry|per|each|nejlevněj\p{L}*|nejdraž\p{L}*|tarif\p{L}*|cen\p{L}*|günstigst\p{L}*|teuerst\p{L}*|preis\p{L}*|moins|cher|prix)$/iu;
const CODED = /(?<![\p{L}\p{N}_.-])[`"“']?((?:--?)?[\p{L}_$][\p{L}\p{N}_$.-]*)[`"”']?(?:\(\))?\s+(?:parameter|param|option|setting|flag|argument|field|property|attribute|variable|key|directive|environment variable)(?!\p{L})|(?<!\p{L})(?:parameter|param|option|setting|flag|argument|field|property|attribute|variable|directive)\s+[`"“']((?:--?)?[\p{L}_$][\p{L}\p{N}_$.-]*)[`"”']|(?<![\p{L}\p{N}_./:@-])((?:--)?[\p{Ll}][\p{Ll}\p{N}]*(?:[._][\p{Ll}\p{N}]+)+)(?![\p{L}\p{N}_./@-])/gu, NO_NAME = /^(?:the|an?|this|that|which|what|each|every|any|all|some|no|one|two|its|their|your|my|main|first|second|last|new|only|other|same|required|optional|default|global|string|boolean|integer|number|named|positional|config\p{L}*|command[- ]line|query|url|path|function|method|environment|available|supported|common|important|best|right|cheapest)$/iu;
// names a question gives in code: before "parameter" or "option", in quotes after it, or with a dot or a low line in them
const coded = q => [...q.matchAll(CODED)].map(m => m[1] || m[2] || m[3]).filter(w => w && !NO_NAME.test(w) && !/^(?:e\.g|i\.e|\p{L}\.\p{L})$|\.(?:com|org|net|io|dev|cz|de|html?|pdf)$/iu.test(w));
function weigh(doc, g, q, heard) {
  const { ix, f } = g, { B } = ix, text = g.text, asks = q.toLowerCase(), doubts = [], gaps = g.lost.map(t => t.word), main = g.used[0] && B[g.used[0].i];
  if (!main) return { state: 'none', doubts, gaps };
  if (main.hidden) doubts.push(`it is hidden on the page (${main.hidden})`); if (main.unseen) doubts.push('it may not be seen on the page');
  if (main.stated === 1) doubts.push(OTHER);
  if (g.pinned) return { state: 'full', doubts, gaps: [], said: [] };
  const place = [...main.path.slice(-2), main.label || ''].filter(t => t.length < 90).join('\n'); if (STALE.test(place) && !STALE.test(asks)) doubts.push(`it stands under “${short(main.path.at(-1) || main.label)}”`);
  if (doc.cut && [...g.lines.keys()].some(j => B[j].torn)) doubts.push(`the page breaks off ${doc.cut} right there`);
  if (g.kind && f.kindGone && !(heard?.[0] === 0 && f.oldSame)) doubts.push(`it does not give ${KIND_NAME[g.kind] || 'what was asked for'}`);
  // that a word of the question is missing is a reason the search may overrule: it was right in four of five such cases. that something was
  // called off, is planned, holds for others or stands under another name is not, and stays a doubt
  if (heard?.[0] === 3) doubts.push(...heard[3].filter(w => !WORDY.test(w) || KINDLY.test(w) && (/^it has/.test(w) || !gives(g.kind || 'place', main.text))));
  // nor when a name or a word that picks one case out of several is missing, "the evening cruise" where only a cruise is told of, or when
  // what was asked for stands beside the first passage and not in it. a verb the page does not use is only remarked
  const first = g.used[0], own = [main.label || '', main.text].join('\n'), picks = t => t.name || t.id || closed(t.key) || !!rivals(t.key) || narrows(t.key), lost = g.lost.filter(t => !t.kind);
  if (heard && heard[0] !== 0) { const none = lost.filter(t => !t.n && picks(t)).map(t => t.word), names = lost.filter(t => t.n && (t.name || t.id)).map(t => t.word); if (none.length) doubts.push(`the page does not mention ${JOIN(none)}`); else if (names.length) doubts.push(`it does not say this of ${JOIN(names)}`); else if (g.kind && !gives(g.kind, own) || (g.thing === 'person' || g.thing === 'place') && !first.f?.[g.thing]) doubts.push(`the line about it does not give ${KIND_NAME[g.kind || g.thing] || 'what was asked for'}`); }
  const astray = undone(q, own); if (astray) doubts.push(astray);
  const open = personal(ix, main, { terms: g.T }) ? '' : lacks(q, [...g.lines].filter(([j]) => B[j].kind !== 'h').map(([j, t]) => t).join('\n'), [...g.lines.keys()].some(j => B[j].by)); if (open && !doubts.includes(open)) doubts.push(open);
  // a word that only a tag or a menu has is no word of the text: "Outage" as a link says nothing of what caused it
  const linked = j => B[j].kind !== 'h' && (B[j].edge && !B[main ? first.i : j].edge || B[j].link > .9 && B[j].text.length < 60), said = [...g.lines.keys()].filter(j => !linked(j)), prose = new Set(said.flatMap(j => [...ix.bag(j), ...wordsOf([...B[j].path, B[j].label || ''].join('\n'))])), tag = said.length < g.lines.size && g.T.find(t => !t.kind && !g.lost.includes(t) && !ix.title.has(t.key) && ![...t.forms].some(([x, y]) => y >= .5 && prose.has(x)));
  if (tag) doubts.push(`“${tag.word}” only stands in a link or a menu here`);
  if (heard?.[4] && !doubts.length) return { state: 'partial', doubts, gaps: [], trimmed: `${heard[4]}, --more` };
  if (g.p >= bar(heard, g) && !doubts.length) return { state: 'full', doubts, gaps: [], said: gaps, remark: heard?.[0] === 3 ? lost.filter(t => !t.n).map(t => t.word) : [] };
  // "the cheapest plan" on a page with prices: which one is not said in that word, and the prices are there, so that is no absence. "a sauna"
  // is, however many prices the page has
  const near = PLAIN_KIND.test(g.kind || '') && lost.length && lost.every(t => LOOSELY.test(t.word) || /^\d/.test(t.word) || ['bytes', 'weight', 'length', 'duration', 'money'].some(k => KINDS[k]('1 ' + t.word))) && ix.S.some(s => !s.nav && !s.ref && !B[s.i].hidden && gives(g.kind, s.text));
  // no price stands anywhere on the page, nor a word for one: whatever else it says of the thing, it cannot say what it costs, unless a
  // figure stands beside the thing in a way that is not known here. nor can somebody
  // be quoted on a figure who gives none or does not write here, and a small page that never names what was asked about says nothing of it
  const bare = t => ![...t.forms].some(([x, y]) => y >= .7 && ix.posts.get(x)?.length), somewhere = has => ix.S.some(has), by = g.kind ? namedIn(B, q) : [], talk = new Set(B.map(b => b.by?.author).filter(Boolean)).size > 1;
  const none = heard?.[0] === 1 && (by.length ? !somewhere(x => by.includes(B[x.i].by?.author) && gives(g.kind, x.text)) : talk && lost.filter(t => t.name && !t.n).length > 1 || ix.N < FEW && !near && lost.some(t => !t.n && (t.name || t.id)) || (g.kind === 'number' || PLAIN_KIND.test(g.kind || '') && lost.some(bare) || g.T.some(t => t.kind && bare(t))) && !somewhere(x => gives(g.kind, x.text) || FIGURED.test(g.kind || '') && /\d/.test(x.text) && g.T.some(t => !t.kind && degree(t, w => x.at.has(w)) >= .7)));
  // "the retries parameter", "proxy.cache": a name in code is written one way only. where it is nowhere on the page, others like it are no answer
  const manual = () => ix.B.some(b => b.kind === 'pre' && !b.prose || (b.cells || [b.text]).some(t => /^(?:parameters?|params|options?|settings?|arguments?|flags?|properties|attributes?|keys?|fields?)\W*$/i.test(t))), absent = coded(q).filter(w => (/[-_.]|\p{Lu}/u.test(w) || manual()) && !ix.B.some(b => b.text.toLowerCase().includes(w.toLowerCase()))); if (absent.length && (!heard || heard[0] === 1)) return { state: 'none', doubts: [], gaps: absent };
  // a page of a few lines was read whole: there "none" stands, unless one sentence has every word of the question
  const says = main.kind === 'h' ? [] : sentences(first.s?.text || main.text).map(x => new Set(wordsOf(`${main.label || ''}\n${x}`))), brief = heard?.[0] === 1 && ix.N < 8 && !near && g.T.length > 0 && !says.some(W => g.T.every(t => t.kind || [...t.forms].some(([x, y]) => y >= .55 && W.has(x))));
  if (none || brief) return { state: 'none', doubts: [], gaps };
  // how unlikely an answer has to be before there is said to be none. less is asked for where the careful reader finds none either and
  // nothing of the question is anywhere on the page in that word or another one that is known, or on a small page most of it
  const wide = heard?.[0] === 1 && lost.length > 0 && (g.T.filter(t => !t.kind).every(t => !t.n) || ix.N < FEW && f.gone > .45), low = !wide ? GONE : ix.N >= FEW || g.kind && !COMMON.test(g.kind) && gives(g.kind, main.text) ? .16 : .3;
  if (g.here < low && (!heard || heard[0] === 1) && !near) return { state: 'none', doubts: [], gaps };
  return { state: 'partial', doubts: doubts.length || gaps.length ? doubts : ['it is close to the question and may not settle it'], gaps };
}
// once the row that was meant is found, its neighbours that say less of what was asked for are somebody else's: the price of another plan
function neighbours(g) {
  const { B } = g.ix, rows = [...g.lines.keys()].filter(j => B[j].cells && !B[j].head && !B[j].group && B[j].cells.length > 2 && g.ix.table.has(B[j].table)).map(j => { const bag = new Set(wordsOf(B[j].text)); return { j, table: B[j].table, has: g.T.filter(t => degree(t, x => bag.has(x)) >= .9) }; });
  const less = new Set(rows.filter(x => x.j !== g.used[0].i && rows.some(y => y.table === x.table && y.has.length > x.has.length && x.has.every(t => y.has.includes(t)))).map(x => x.j)); for (const j of less) g.lines.delete(j); g.used = g.used.filter(r => !less.has(r.i));
}
// "prices exclude VAT" below the last box is said of the set, so it is shown without the name of that box, and without its price
function lift(p) { const { ix } = p.g, { B } = ix, main = p.g.used.flatMap(r => B[r.i]?.kind === 'h' ? [r.i, ...[...p.g.lines.keys()].filter(j => B[j].under === r.i && B[j].kind !== 'h')] : [r.i]), over = new Map(); for (const i of main.slice(0, 4)) if (B[i]?.under >= 0 && B[i].kind !== 'h') for (const j of conditions(B, i)) if (p.g.lines.has(j) && B[j].under !== B[i].under && !main.some(m => B[m].under === B[j].under) && (B[j].path || []).length === (B[i].path || []).length) over.set(j, B[j].path.slice(0, -1)); if (over.size) { p.g.over = over; const boxes = new Set([...over.keys()].map(j => B[j].under)); for (const j of [...p.g.lines.keys()]) if (!over.has(j) && (boxes.has(B[j].under) || boxes.has(j)) && !main.includes(j) && PRICE.test(B[j].text)) p.g.lines.delete(j); } return over.size > 0; }
// a question that wants more than one line: a comparison, a list, the steps, what changed, what is said for and against it
const BROAD = /(?<!\p{L})(?:compar\p{L}+|differen\p{L}+|versus|vs|pros and cons|for and against|advantages?|drawbacks?|list|all|every|each|steps?|changes|changed|what['’]?s new|new in|options|features|arguments?|opinions?|(?:dis)?agree\p{L}*|objections?|overview|summar\p{L}+|explain|describe|tell me about|reasons|requirements|examples?|porovn\p{L}+|rozdíl\p{L}*|seznam|všechn\p{L}*|kroky|vergleich\p{L}*|unterschied\p{L}*|alle|différences?|tous|toutes|diferencias?|todos|todas)(?!\p{L})/iu;
// the page as a whole: what it says of itself and its first lines, its parts by name, or where it leads
function tour(doc, text, what) {
  const d = layerOf(doc), ix = indexOf(d.made[0] ||= d.get[0]()), { B } = ix, w = whole(ix, what === 'name' ? 900 : 1700), g = { ix, lines: new Map(), used: [], bound: new Map(), list: [], T: [], lost: [], kind: null, f: { mass: 1 }, p: 1, here: 1, text: '' }, take = (i, t) => { g.lines.set(i, t); g.used.push({ i, p: 1, lines: new Map([[i, t]]) }); }, part = { text, g, state: 'full', doubts: [], gaps: [], tail: '' };
  const named = (l, how) => l.list.map(how).join(''), toc = partsOf(ix, w.heads, what === 'parts' ? 3000 : 900), more = n => n ? `\n[${n} more, --outline prints all]` : '';
  // a page without headings may name its parts in a list: the handbook that is only its contents, the menu of a manual. a single heading with
  // nothing but such a list right under it, of two names or more, says no more than that there is one, so it is given with the names below it. a
  // heading that has a text of its own, or a list that stands elsewhere, is left as it is
  let names = what === 'parts' && toc.list.length < 2 ? named_parts(ix) : []; if (names.length && toc.list.length) { const under = []; for (let j = toc.list[0].i + 1; B[j]?.kind === 'li'; j++) under.push(j); names = under.every(j => names.includes(j)) ? under : []; }
  if (names.length > (toc.list.length ? 1 : 2)) { for (const i of names.slice(0, 40)) take(i, line(B[i])); if (names.length > 40) part.entries = toc.list.length ? names : B.map((b, i) => i).filter(i => B[i].kind === 'li' && B[i].text && !B[i].edge && !B[i].hidden && !B[i].data); }
  else if (what === 'parts' && toc.list.length) { const low = Math.min(...toc.list.map(x => x.level)); for (const x of toc.list) { g.lines.set(x.i, ''); g.used.push({ i: x.i, p: 1, lines: new Map([[x.i, x.t]]) }); } part.tail = named(toc, x => `\n${'  '.repeat(Math.min(3, x.level - low))}- ${guard(x.t)}`) + more(toc.more); part.listed = true; }
  else if (what === 'map' && menu(ix).length) { const m = menu(ix); m.slice(0, 80).forEach(i => take(i, B[i].text)); part.tail = m.slice(0, 80).map(i => `\n- ${guard(B[i].text)}`).join('') + `\n[${m.length > 80 ? `${m.length - 80} more. ` : ''}these are the names on its menus and lists, --links prints the addresses]`; part.listed = true; }
  else { for (const [i, t] of w.lines) take(i, t); if (toc.list.length > 1 && what !== 'name') part.tail = `\n\nSections: ${toc.list.map(x => guard(x.t)).join(' · ')}${toc.more ? ` (${toc.more} more, --outline)` : ''}`; if (!w.lines.size) { part.state = toc.list.length ? 'partial' : 'none'; part.doubts = ['it has no running text to go by']; if (toc.list.length) take(toc.list[0].i, B[toc.list[0].i].text); } }
  // the first post is not what a discussion comes to: everybody who answered has a word, or it is said how many are left out
  if (what === 'whole') { const posts = [], met = new Set(), signs = b => b.by.author && b.text.includes(b.by.author) && b.text.length < b.by.author.length + 70; B.forEach((b, i) => { if (!b.by || met.has(b.by) || b.hidden || b.edge || b.kind === 'h' || b.kind === 'button' || b.aside === 'quote' || !b.text || signs(b) || /^\W*(?:\[|\()?(?:deleted|removed|hidden|comment (?:deleted|removed))(?!\p{L})/iu.test(b.text) || !/\p{L}{2}.*\s\p{L}{2}/su.test(b.text)) return; met.add(b.by); posts.push({ by: b.by, i }); }); for (const i of [...g.lines.keys()]) if (B[i].by && B[i].kind !== 'h' && signs(B[i])) { g.lines.delete(i); g.used = g.used.filter(x => x.i !== i); } if (posts.length > 2 && new Set(posts.map(x => x.by.author)).size > 1) { let left = 2600, more = 0; for (const p of posts) { if (g.lines.has(p.i)) continue; const S = sentences(B[p.i].text), t = S.length > 2 || B[p.i].text.length > 320 ? near(S.slice(0, 2).join(' '), 320) + (S.length > 2 ? ' …' : '') : line(B[p.i]); if (t.length > left) { more++; continue; } left -= t.length; take(p.i, t); } part.tail = part.tail.replace(/^\n\nSections: .*$/s, ''); if (more) { part.state = 'partial'; part.doubts = [`${more} more comments are not in it, --thread prints all`]; } } }
  g.text = [...g.lines.values()].join('\n'); return part;
}
// the latest or the oldest of what the page lists. where it has such a list and does not say which one is meant, an answer from it stays open
function inOrder(doc, text) {
  const d = layerOf(doc), ix = indexOf(d.made[0] ||= d.get[0]()), r = ordered(ix, text); if (!r?.at) return r; const used = r.at.map(i => ({ i, p: 1, lines: new Map([[i, r.lines.get(i)]]) }));
  return { text, state: r.soft ? 'partial' : 'full', doubts: r.soft ? ['a later one may say it in other words'] : [], gaps: [], tail: '', note: r.note, light: !r.whole, g: { ix, lines: r.lines, used, bound: new Map(), list: [], T: [], lost: [], kind: null, f: { mass: 1 }, p: 1, here: 1, text: [...r.lines.values()].join('\n') } };
}
// lines that were found by what they are and not by a search, as a part of the answer. what limits or prices them is brought along
// a sum that is charged for every one of something else on the page
const theirs = (ix, q, given, i) => kindOf(q) === 'money' && !ix.B[i].cells && sentences(ix.B[i].text).every(s => gives('money', s) && confined(ix, q, given, i, s));
// `near`: where it is not sure, the lines it stands on are the closest there are, and the data says so of them
function made(ix, text, r) {
  const { B } = ix, lines = new Map(r.lines), bound = new Map(), attached = [];
  let spare = 900;
  for (const main of r.at.slice(0, 8)) {
    const b = B[main];
    const own = b.kind === 'h' || b.kind === 'dt' ? [...r.lines.keys()].filter(j =>
      j > main && B[j].kind !== 'h' && PRICE.test(B[j].text) &&
      (b.kind === 'h' ? B[j].under === main : B[j].dl === b.dl && B[j].label === b.text)).slice(0, 2) : [main];
    for (const i of own) for (const { at, how } of belongings(B, i, r.prices)) {
      if (B[at].kind === 'h' || !/^(?:corrected|denied|footnote|unit|qualified)$/.test(how)) continue;
      if (!lines.has(at)) {
        if (B[at].text.length > spare || theirs(ix, text, r.at, at)) continue;
        spare -= B[at].text.length;
        lines.set(at, line(B[at]));
        bound.set(at, how);
      }
      if (r.at.length > 1 && bound.has(at)) attached.push([at, main]);
    }
  }
  const used = r.at.map(i => ({ i, p: 1, lines: new Map([[i, lines.get(i)]]) })); return { text, plans: r.plans, state: r.sure ? 'full' : 'partial', doubts: r.sure ? [] : [r.doubt || 'it is close to the question and may not settle it'], gaps: r.gaps || [], tail: '', note: r.note || '', made: true, g: { ix, lines, used, bound, attached, prices: r.prices, list: [], T: [], lost: [], kind: null, f: { mass: 1 }, p: 1, here: 1, text: [...lines.values()].join('\n'), ...(r.near && !r.sure ? { heard: new Map(r.at.map(i => [i, 'answer'])) } : {}) } };
}
// where the page answers by its form: the line of a scale that the asker's own figure falls on, or the prices of all it sells side by side
const PRICES = /^\W*(?:see )?(?:our )?(?:pricing|prices?|plans?|ceník|preise|tarifs?|precios)(?: (?:and|&) \p{L}+)?\W*$/iu;
function formed(doc, text, known) { const d = layerOf(doc), ix = indexOf(d.made[0] ||= d.get[0]()), r = defaultOf(ix, text) || saidBy(ix, text) || outcome(ix, text) || between(ix, text) || partFor(ix, text) || flagInCall(ix, text) || required(ix, text) || ageProof(ix, text) || inCase(ix, text) || onDay(ix, text) || onDate(ix, text) || listedMeasure(ix, text) || listedValue(ix, text) || intersection(ix, text) || parallelEntry(ix, text) || offered(ix, text) || forFree(ix, text) || sinceVersion(ix, text) || [measured, stillThere, eaten].map(f => f(ix, text)).find(x => x && (known ? !x.weak && x.sure : x.sure || ix.N < FEW)); if (!r && !known) { const no = elsewhere(ix, text) || priceless(ix, text) && ['No price stands on this page', linkTo(ix, doc, PRICES)].map(x => x && (x.href ? `, it links to “${x.label.trim()}” ${x.href}` : x)).filter(Boolean).join('') + '.'; if (no) return { ...made(ix, text, { at: [], lines: new Map(), sure: false }), state: 'none', doubts: [], tells: no }; } return r && !(r.weak && known) && made(ix, text, r); }
// lines around a passage, inside its section, for the one who asked to read on
function widen(B, g) { let left = 3400; for (const r of g.used.slice(0, 3)) { let a = r.i, z = r.i; for (let go = true; go && left > 0;) { go = false; for (const j of [z + 1, a - 1]) if (B[j] && B[j].kind !== 'h' && B[j].under === B[r.i].under && together(B[j], B[r.i]) && B[j].text.length < left) { left -= B[j].text.length; g.lines.set(j, line(B[j])); if (j > z) z = j; else a = j; go = true; } } } }
// fit a second alternative only if there is room for its labels and conditions.
// count common notes once. if even the first group is too long, the usual
// line-by-line cut below keeps as much of that one as possible.
function fitTogether(g, main, kept, left) {
  if (main.length < 2 || !g.applies?.size) return { left, lost: 0 };
  const groups = new Map(main.map(i => [i, [i]])), { B } = g.ix;
  for (const [j, owners] of g.applies) if (g.lines.has(j)) {
    for (const i of owners) groups.get(i)?.push(j);
  }
  if (main.some(i => !g.lines.has(i))) return { left, lost: 0 };
  let lost = 0, cutFirst = false;
  for (const [i, rows] of groups) {
    const remaining = cutFirst ? null : reserve(B, g.lines, rows, kept, left);
    if (remaining !== null) left = remaining;
    else if (i === main[0]) cutFirst = true;
    else { g.lines.delete(i); lost++; }
  }
  for (const [j, owners] of g.applies) if (![...owners].some(i => g.lines.has(i))) g.lines.delete(j);
  return { left, lost };
}

// an answer in so many characters and no more: whole lines, the statement first, then what belongs to it. what had to go is said
function fit(parts, max) {
  let left = max; const kept_ = new Set(); for (const p of parts) if (p.g) {
    const { B } = p.g.ix, main = p.g.used.map(r => r.i), rank = j => j === main[0] ? 0 : main.includes(j) ? 2 : B[j].head ? 1 : 3;
    let lost;
    ({ left, lost } = fitTogether(p.g, main, kept_, left));
    const item = fitItems(B, p.g.lines, main);
    for (const j of [...p.g.lines.keys()].sort((a, b) => rank(a) - rank(b) || a - b)) {
      const t = p.g.lines.get(j);
      if (t == null || B[j].kind === 'h' || kept_.has(j)) continue;
      const rest = item?.(j, kept_, left);
      if (rest === null) { lost++; continue; }
      if (rest !== undefined) { left = rest; continue; }
      if (t.length < left) { left -= t.length + 1; kept_.add(j); continue; } let cut = ''; if (rank(j) === 0 && left > 30) { if (B[j].kind === 'pre' && !B[j].prose) { const z = t.lastIndexOf('\n', left - 3); if (z > 0) cut = t.slice(0, z) + '\n…'; } else if (!B[j].cells) { const s = t.slice(0, left - 3), z = Math.max(...[...s.matchAll(/[.!?…](?=\s)/g)].map(m => m.index + 1), 0) || s.lastIndexOf(' '); if (z > 0) cut = s.slice(0, z) + ' …'; } } lost++; if (cut) { p.g.lines.set(j, cut); left -= cut.length + 1; kept_.add(j); } else p.g.lines.delete(j); }
    // asked for one of a list, its name is the answer and the lines below it are extra
    if (lost && !p.light) { p.trimmed = `cut to ${max} characters of page text`; if (p.state === 'full') p.state = 'partial'; } }
}
const ROLE = { corrected: 'corrected', denied: 'denied', qualified: 'qualified', related: 'qualified', footnote: 'footnote', announced: 'announced', unit: 'qualified' };
// keep explicit links first. some readers also supply a flat set of headings
// and nearby lines. group those by their own section before using a fallback.
function passageGroups(g) {
  const { B } = g.ix, picked = new Map(), main = new Map(), groups = new Map(), sections = new Map();
  for (const r of g.used) {
    if (main.has(r.i)) continue;
    main.set(r.i, r);
    groups.set(r, []);
    for (const j of r.lines?.keys() || []) if (!picked.has(j)) picked.set(j, r);
    const section = B[r.i].kind === 'h' ? r.i : B[r.i].under;
    if (!sections.has(section)) sections.set(section, []);
    sections.get(section).push(r);
  }
  for (const j of [...g.lines.keys()].sort((a, b) => a - b)) {
    const b = B[j], owners = g.applies?.get(j);
    let r = owners ? g.used.find(x => owners.has(x.i)) : main.get(j) || picked.get(j);
    if (!r && !owners) {
      const section = b.kind === 'h' ? j : b.under;
      const candidates = sections.get(section);
      if (candidates) r = candidates.find(x => b.kind === 'h' || B[x.i].kind === 'h' || sameScope(b, B[x.i]));
      r ||= g.bound.has(j) ? g.used[0] : g.used.at(-1);
    }
    if (r) groups.get(main.get(r.i)).push(j);
  }
  return { groups, main };
}
function passagesOf(p) {
  const { g } = p;
  if (p.state === 'none' || !g || !g.used.length) return [];
  const { B } = g.ix, { groups, main } = passageGroups(g);
  return [...groups].filter(([, rows]) => rows.length).map(([r, rows]) => {
    const head = B[r.i];
    const lines = rows.map(j => {
      const b = B[j], raw = g.lines.get(j), t = raw.startsWith(bullet(b)) ? raw.slice(bullet(b).length) : raw;
      const weak = p.second?.[0] === 0 && g.f.oldSame || r.p < g.used[0].p * .3 && r !== g.used[0];
      const role = main.has(j) ? p.state !== 'full' ? 'other' : weak ? 'context' : 'answer' :
        ROLE[g.bound.get(j)] || (b.kind === 'h' ? 'heading' : 'context');
      return {
        block: j, id: b.id,
        ...(g.applies?.get(j)?.size > 1 ? { applies: [...g.applies.get(j)].map(i => B[i].id) } : {}),
        ...(b.kind !== 'h' && b.path.join('\n') !== head.path.join('\n') ? { place: b.path } : {}),
        ...(b.picture >= 0 ? { picture: b.picture } : {}),
        ...(b.hidden ? { hidden: b.hidden } : b.collapsed ? { collapsed: true } : {}),
        ...(b.unseen ? { unseen: b.unseen } : {}),
        ...(b.aside === 'quote' && b.by ? { quoted: true } : {}),
        from: b.data ? 'page data' : b.picture >= 0 ? 'image description' : b.id === undefined ? 'description' : b.hidden ? 'hidden part' : 'text',
        role: g.heard?.get(j) || role, text: t, cut: t.replace(/\s+/g, '').length < b.text.replace(/\s+/g, '').length,
      };
    });
    return { at: r.i, id: head.id, ...(head.picture >= 0 ? { picture: head.picture } : {}), place: head.path, lines };
  });
}
function unitsOf(parts) {
  return parts.map(p => ({
    part: p.text, state: p.state, missing: p.state === 'full' ? [] : [...new Set(p.gaps)],
    why: p.state === 'full' ? [] : p.doubts, unsaid: p.state === 'full' ? p.said || [] : [],
    cut: [p.trimmed, leftOver(p)].filter(Boolean).join('; '), ...(p.asked ? { asked: p.asked } : {}),
    passages: passagesOf(p),
  }));
}
// how many entries of a long list the answer does not show, counted when all cuts are made. they may stand in several lists
const leftOver = ({ entries: L, g }) => { const n = L ? L.filter(i => !g.lines.has(i)).length : 0; return n ? `${n} more ${L.at(-1) - L[0] < L.length ? 'in this list' : 'entries'}, --text prints all` : ''; };
function print(doc, parts) {
  const title = short(doc.title || ''), all = new Map(); for (const p of parts) if (p.g && p.state !== 'none') for (const [j, t] of p.g.lines) { const b = p.g.ix.B[j], key = b.id ?? 'x' + p.g.ix.B.length + ':' + j, had = all.get(key); if (!had || had.t.length < t.length) all.set(key, { b, t, j, B: p.g.ix.B, path: p.g.over?.get(j) }); }
  const first = parts.find(p => p.first)?.first, turn = x => first?.get(x.b.id) ?? 99, L = [...all.values()].sort((a, b) => (first ? turn(a) - turn(b) : 0) || a.j - b.j), top = new Set(L.map(x => [...x.b.path, ...(x.b.kind === 'h' ? [x.b.text] : [])][0])), twice = (h, k) => { const t = doc.title || ''; return !k && top.size < 2 && (t === h || t.startsWith(h) && /^\s*(?:[|–—:·•,(/-]|$)/.test(t.slice(h.length))); };
  let text = doc.named ? '' : guard(title), place = null, prev = null, by = null;
  const labels = subheadings(L), paired = wideRows(L);
  for (const x of L) {
    const { b, j } = x;
    if (paired.get(b) === null) continue;
    const t = paired.get(b) ?? x.t, here = passagePath(b, x.path, labels.get(b)).filter((h, k) => !twice(h, k)).join(' > ');
    text += passageBreak(prev?.B, prev?.j, b, j, place, here, title);
    if (b.by !== by && b.by && (saidWhen(b.by) || b.by.reply_to || !b.by.author)) text += `\n[written by ${[(b.by.author ? short(b.by.author) : b.by.maybe ? b.by.maybe.map(short).join(' or ') + ', which the page does not settle' : 'somebody the page does not name') + (saidWhen(b.by) ? ', ' + short(saidWhen(b.by)) : ''), ...(b.by.reply_to ? ['in reply to ' + short(b.by.reply_to)] : [])].join(', ')}]`; by = b.by;
    place = here; prev = x; if (b.kind !== 'h' && b.offsetInOffer !== 0 && labels.get(b) !== b) text += '\n' + (b.aside === 'quote' && b.by ? guard(t).replace(/^(?!>)/gm, '> ') : guard(t)); }
  return text;
}
// an answer that stands somewhere, but maybe not where it was looked for
const unsure = (r, why) => r.exit === 0 ? { ...r, exit: 3, status: 'uncertain', text: `${r.text}\n[UNCERTAIN: ${why}]`, units: r.units.map(u => ({ ...u, state: u.state === 'none' ? 'none' : 'partial', why: [...u.why, why] })) } : r.exit === 3 ? { ...r, text: r.text.replace(/\]$/, `; ${why}]`), units: r.units.map(u => ({ ...u, why: [...u.why, why] })) } : r;
// both readers agree on one paragraph or a paragraph and its own restriction.
// extra keyword hits in other sections are useful only when they add evidence.
function samePassage(doc, texts, simple, wide) {
  if (texts.length !== 2 || simple.exit !== 3 || wide.exit !== 3 || simple.units?.length !== 2 ||
    wide.units?.length !== 2 || simple.text.length >= wide.text.length || texts.some(t => BROAD.test(t))) return false;
  const ids = [];
  for (const r of [simple, wide]) for (const [k, u] of r.units.entries()) {
    const answers = linesIn(u).filter(l => l.role === 'answer');
    if (u.state === 'none' || answers.length !== 1 || answers[0].cut || answers[0].id == null) return false;
    if (r === simple) ids.push(answers[0].id);
    else if (ids[k] !== answers[0].id) return false;
  }
  const d = layerOf(doc), ix = indexOf(d.made[0] ||= d.get[0]()), i = ix.B.findIndex(b => b.id === ids[0]), b = ix.B[i];
  if (!b || b.kind !== 'p' || b.by || b.hidden || b.aside || b.data || b.edge || !b.path.length) return false;
  const own = ix.bag(i), terms = texts.map(t => termsOf(ix, t).filter(x => x.n));
  if (ids[0] === ids[1]) {
    if (!terms[1].some(t => t.n === 1 && own.has(t.key)) || terms.flat().some(t => t.n <= 3 && !own.has(t.key))) return false;
  } else {
    const next = ix.B[i + 1];
    if (next?.id !== ids[1] || next.home !== b.home || next.kind !== 'p' || next.by || next.aside ||
        !linesIn(simple.units[0]).some(l => l.id === ids[1] && l.role === 'qualified') ||
        !terms.every((T, k) => T.some(t => t.n === 1 && ix.bag(i + k).has(t.key)))) return false;
  }
  const kept = simple.units.flatMap(linesIn), byId = new Map(ix.B.map((s, j) => [s.id, j]));
  return wide.units.flatMap(linesIn).every(l => {
    if (kept.some(k => k.id === l.id && !k.cut && k.text === l.text)) return true;
    if (l.role !== 'other' && l.role !== 'context' || l.cut) return false;
    const j = byId.get(l.id), other = ix.B[j];
    if (other?.home === b.home || other?.by || /\b(?:must|unless|except|required|only|in advance|pouze|jen|nelze)\b/iu.test(l.text)) return false;
    return !RESTRICTS.test(l.text) || other && !terms[0].some(t => t.n <= 3 && ix.bag(j).has(t.key));
  });
}

// a list price can be a question about a single option. prefer the shorter reading if
// both chose exactly that option, and it keeps every qualification from the longer one.
function sameVariant(doc, question, simple, wide) {
  if (!wide.shared || simple.units?.length !== 1 || wide.units?.length !== 1 ||
      simple.text.length >= wide.text.length || BROAD.test(question.replace(/\blist price\b/i, 'price'))) return false;
  const lines = r => r.units[0].passages.flatMap(p => p.lines), a = lines(simple), b = lines(wide);
  const answers = L => L.filter(l => l.role === 'answer'), x = answers(a), y = answers(b);
  if (x.length !== 1 || y.length !== 1 || x[0].id === undefined || x[0].id !== y[0].id || x[0].cut) return false;
  const row = doc.blocks.find(b => b.id === x[0].id);
  if (row?.cells?.length !== 2 || row.head || !PRICE.test(row.cells[1]) || !a.some(l => l.role === 'caption')) return false;
  const name = row.cells[0]?.trim(), unit = name?.match(/^\d+(?:[.,]\d+)?\s*(\p{L}+)$/u)?.[1];
  if (!unit ||
      !(' ' + wordsOf(question).join(' ') + ' ').includes(' ' + wordsOf(name).join(' ') + ' ')) return false;
  const kept = new Set(a.map(l => l.id)), byId = new Map(doc.blocks.map(t => [t.id, t]));
  if (doc.blocks.some(t => t !== row && t.cells?.[0] === name)) return false;
  return b.every(l => {
    if (kept.has(l.id)) return true;
    const t = byId.get(l.id);
    if (!t || l.role !== 'context' || l.cut || l.hidden || t.by || RESTRICTS.test(t.text)) return false;
    if (t.cells) return t.table === row.table && t.cells.length === 2 && PRICE.test(t.cells[1]) &&
      t.cells[0]?.replace(/^\d+(?:[.,]\d+)?\s*/, '') === unit;
    return t.kind === 'p' && t.home !== row.home && t.text.length < 80 && !PRICE.test(t.text);
  });
}
const UNTOLD = 'it does not say in so many words whether that is required';
// a question that asks several things, in parts that are each answered for themselves. null where it is one thing, or where the two readers
// have to see it whole
function apart(doc, question, slow) {
  const ix = indexOf(layerOf(doc).made[0] ||= layerOf(doc).get[0]()); if (offered(ix, question)?.plans) return null; const h1 = ix.B.find(b => b.kind === 'h' && b.level === 1 && !b.edge)?.text || '', names = new Set(`${doc.title || ''} ${h1}`.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []);
  const c = clauses(question, names); if (c) return c; const t = traits(question); if (!t) return null; return t.length > 2 || !/^\W*(?:what|which|jak|was|quel|cuál)/iu.test(question) || slow().exit !== 0 ? t : null;
}
// one part the careful reader is sure of on a small page, in its own words
function trusted(doc, text, second, any) {
  if (second?.[0] !== 0) return null; const d = layerOf(doc), ix = indexOf(d.made[0] ||= d.get[0]()); if (ix.N >= FEW && !any) return null; const at = new Map(ix.B.map((b, i) => [b.id, i]).filter(([id]) => id !== undefined)), L = second[2].map(([id, t, role]) => [at.get(id), t, role]).filter(([i]) => i !== undefined), main = L.filter(x => x[2] === 'answer').map(x => x[0]); if (!main.length) return null;
  return made(ix, text, { at: main, lines: new Map(L.map(([i, t]) => [i, ix.B[i].text === t ? line(ix.B[i]) : t])), sure: true });
}
// one thing people ask of a whole page: its ideas, its example code, where it leads, what it costs
function aspect(doc, c) {
  if (c.what === 'views') { const t = tour(doc, c.text, 'whole'); return { ...t, state: 'partial', doubts: ['this is what each of them wrote, who agrees with whom is not worked out', ...t.doubts] }; }
  if (c.what === 'whole') return tour(doc, c.text, 'whole'); const d = layerOf(doc), ix = indexOf(d.made[0] ||= d.get[0]()), none = { text: c.text, state: 'none', doubts: [], gaps: [], tail: '', g: made(ix, c.text, { at: [], lines: new Map(), sure: false }).g };
  if (c.what === 'not' || c.what === 'who') { const p = suits(ix, c.what === 'not'); if (p) return made(ix, c.text, p); return c.what === 'who' && !c.alone ? tour(doc, c.text, 'whole') : { ...none, label: c.what === 'who' ? 'whom it is for' : 'when not to use it' }; }
  if (c.what === 'links') { const L = leadsOn(ix, doc); if (!L.length) return none; const p = made(ix, c.text, { at: L.map(l => l.at), lines: new Map(L.map(l => [l.at, ''])), sure: true }); return { ...p, listed: true, tail: `\n\nLinks: ${L.map(l => `${guard(l.t)} ${guard(l.u)}`).join(' · ')}` }; }
  if (c.what === 'price') { const p = formed(doc, 'What does it cost?'); if (p && p.state !== 'none') return { ...p, text: c.text }; const l = linkTo(ix, doc, PRICES); return { ...none, text: c.text, label: 'what it costs', away: l && `the prices stand on another page, “${l.label.trim()}” ${l.href}` }; }
  const r = c.what === 'ideas' ? ideas(ix, doc) : code(ix); if (r) return { ...made(ix, c.text, r), ...(r.away ? { light: true } : {}) }; return { ...none, label: c.what === 'ideas' ? 'its concepts' : 'example code' };
}
// the careful reader's answer, held against what the question cannot do without
const OTHER = 'the page says it of itself, and may not say it of what was asked about';
const checked = (doc, texts, ask) => x => {
  const r = ask(x); if (r.exit !== 0) return r; const many = r.units.length > 1, U = r.units.map(u => [[u], many && u.part || texts[0]]);
  const found = U.map(([units, q]) => { const L = units.flatMap(u => u.passages.flatMap(p => p.lines)), said = L.filter(l => l.role === 'answer'); if (said.length && said.every(l => doc.blocks.some(b => b.stated === 1 && b.text === l.text))) return OTHER; const by = L.some(l => l.id !== undefined && doc.blocks.find(b => b.id === l.id)?.by) || wantsName(q) && said.some(l => { const ix = indexOf(layerOf(doc).made[0] ||= layerOf(doc).get[0]()), b = ix.B.find(b => b.id === l.id && b.id !== undefined); return b && personal(ix, b, { terms: termsOf(ix, q) }); }); return lacks(q, L.map(l => l.text).join('\n'), by) || (said.length && said.every(l => undone(q, l.text)) ? undone(q, said[0].text) : ''); }), k = found.findIndex(Boolean); if (k < 0) return r;
  const out = unsure(r, many ? `“${U[k][1].replace(/\?$/, '')}”: ${found[k]}` : found[k]); return many ? { ...out, units: r.units.map((u, n) => found[n] ? { ...u, state: 'partial', why: [...u.why, found[n]] } : u) } : out;
};
// what the careful reader says to one part: its exit code, the blocks it takes for the answer, all it shows, its doubts, and what it had to cut
// "no passage matched for: how long is it", and "it takes 75 minutes" stands right above. a value of the kind that a part asks for, which no other part asked for, is
// a place to look at for it. that it could not be tied to the question is said, and not that there is none
const NAMES = new Set(Object.values(KIND_NAME)), named = w => w.split(/ or |, /).every(x => NAMES.has(x)) || /^(?:long|much|many|big|large|far|old|often|high|tall|deep|wide|heavy|late|early|soon|fast)$/i.test(w);
function tied(r) {
  if (r.exit !== 3 || !(r.units?.length > 1)) return r; const kinds = r.units.map(u => kindOf(u.part)), P = r.units.flatMap(u => u.passages); let text = r.text;
  const units = r.units.map((u, k) => {
    const kind = kinds[k]; if (u.state !== 'none' || !kind || kinds.some((x, n) => n !== k && x === kind) || (u.missing || []).some(w => !named(w))) return u;
    const p = P.find(p => p.lines.some(l => l.role !== 'heading' && gives(kind, l.text))), l = p?.lines.find(l => l.role !== 'heading' && gives(kind, l.text)); if (!l) return u;
    const part = u.part.replace(/\?$/, ''), why = `${KIND_NAME[kind] || 'a value'} is given there, and whether it is of what was asked was not settled`; let done = false;
    for (const head of [`PARTIAL: no passage matched for ${part}`, `PARTIAL: nothing on the page answers for “${part}”`]) { const i = text.lastIndexOf(head); if (i >= 0) { text = text.slice(0, i) + `UNCERTAIN for “${part}”: ${why}` + text.slice(i + head.length).replace(/^(?: \(no [^)]*\)|, no mention of [^;\]]*)/, ''); done = true; break; } }
    return done ? { ...u, state: 'partial', missing: [], why: [why], passages: [{ ...p, lines: [{ ...l, role: 'answer' }] }] } : u; });
  return text === r.text ? r : { ...r, text, units, status: units.some(u => u.state === 'none') || /PARTIAL/.test(text.slice(text.lastIndexOf('\n['))) ? r.status : 'uncertain' };
}
// a part that asks of "it" is not answered by what the page gives of something else, and "how long is it" not by any length of time (asked.js). the lines stay for a look,
// and none of them is its answer
function itself(doc, question, r) {
  if (!r.units?.length || r.exit !== 0 && r.exit !== 3) return r; const many = r.units.length > 1, ix = indexOf(layerOf(doc).made[0] ||= layerOf(doc).get[0]()), at = new Map(ix.B.map((b, i) => [b.id, i]).filter(([id]) => id !== undefined));
  const W = r.units.map(u => { if (u.state !== 'full') return ''; const given = linesIn(u).filter(l => l.role === 'answer' && at.has(l.id)).map(l => at.get(l.id)), of = many && ofElse(ix, question, u.part, given); if (!of) return u.plans || u.position ? '' : otherTime(ix, question, many ? u.part : question, linesIn(u).filter(l => at.has(l.id)).map(l => at.get(l.id))); return of ? kindOf(u.part) === 'money' ? `it tells what “${of}” costs` : `it tells that of “${of}”` : ''; }); if (!W.some(Boolean)) return r;
  const note = r.units.map((u, k) => W[k] && `UNCERTAIN${many ? ` for “${u.part.replace(/\?$/, '')}”` : ''}: ${W[k]}`).filter(Boolean).join('; ');
  return { ...r, exit: 3, status: r.exit ? r.status : 'uncertain', text: r.exit && /\]$/.test(r.text) ? r.text.replace(/\]$/, `; ${note}]`) : `${r.text}\n[${note}]`, units: r.units.map((u, k) => W[k] ? { ...u, state: 'partial', why: [...u.why, W[k]], passages: u.passages.map(p => ({ ...p, lines: p.lines.map(l => l.role === 'answer' ? { ...l, role: 'other' } : l) })) } : u) };
}
function opinionOf(slow_, k, n) { const slow = tied(slow_), U = slow.units?.length === n ? [slow.units[k]] : slow.units || [], ids = [], lines = []; for (const u of U) for (const p of u.passages) for (const l of p.lines) if (l.id !== undefined) { if (l.role === 'answer') ids.push(l.id); lines.push([l.id, l.text, l.role]); } const S = U.map(u => u.state); const open = U.length > 1 && S.some(x => x !== 'none') ? U.filter(u => u.state === 'none' || u.state === 'partial' && !u.why.length).map(u => `${u.state === 'none' ? 'nothing answers' : 'it does not answer all of'} “${u.part.replace(/\?$/, '')}”`) : []; return [!S.length || S.every(x => x === 'none') ? 1 : S.every(x => x === 'full') ? 0 : 3, ids, lines, [...open, ...U.flatMap(u => u.why)], S.some(x => x !== 'full') ? U.map(u => u.cut).find(Boolean) || '' : '']; }
// two readers, one answer. the search below finds what the careful one overlooks, and that one sees what a search cannot: a price of last
// year, a fair that was called off, a rule for somebody else. where both take the same place for the answer it is given as the careful one
// words it. where they differ, both places are shown and the doubt is said
function reply(doc, question, o = {}, heard = null) {
  // no page knows when somebody was here last. the copy that was kept then does
  if (sinceRead(question)) return { found: false, exit: 1, status: 'not_found', near: [], units: [], debug: {}, why: () => [], text: `NOT FOUND on ${doc.title ? `"${short(doc.title)}"` : 'a page without a title'}. A page cannot say what is new since you read it, the copy kept then can.\n[--changes in place of the question asks now and shows the difference. in a project it is: changes ADDRESS --project NAME]` };
  const problem = reranker()?.problem, told = r => problem ? { ...r, told: [problem] } : r, texts = split(question), whats = texts.map(t => wants(t, doc)); if (whats.every(w => w && w !== 'name')) return compose(doc, question, o);
  const quantity = texts.length === 2 && (/^(?:how (?:many|much)|kolik)\s/iu.test(question) || /^(?:how many|kolik)\s/iu.test(texts[1]));
  if (!o.more && asksSection(texts)) {
    const d = layerOf(doc), ix = indexOf(d.made[0] ||= d.get[0]()), item = listedUnder(ix, texts);
    if (item) {
      const cut = texts.map((text, k) => ({ text, part: made(ix, text, { ...item, sure: k === 1 && item.explicit }) }));
      return told(compose(doc, question, { ...o, cut }));
    }
  }
  if (quantity || texts.length === 2 && (/^(?:when|kdy|is|does|platí)\s/iu.test(texts[1]) || asksProof(texts[1]))) {
    const d = layerOf(doc), ix = indexOf(d.made[0] ||= d.get[0]());
    const lookup = withTableFollowUp(ix, texts) || rateWithRule(ix, texts), item = lookup || quantity && listedMeasure(ix, texts[0]), detail = lookup || item && detailOfMeasure(ix, item, texts[1]);
    if (detail) return told(compose(doc, question, { ...o, cut: texts.map((text, i) => ({ text, part: made(ix, text, i ? detail : item) })) }));
  }
  if (/^(?:when|kdy|who|kdo)\b/iu.test(question) && doc.blocks.some(b => b.by)) {
    const d = layerOf(doc), ix = indexOf(d.made[0] ||= d.get[0]()), post = datedSpeech(ix.B, question);
    if (post) return told(compose(doc, question, { ...o, cut: [{ text: question, part: made(ix, question, post) }] }));
  }
  if (texts.every(views)) { const by = new Set(doc.blocks.map(b => b.by).filter(b => b?.author)); if (by.size > 2 && new Set([...by].map(b => b.author)).size > 1) return told(compose(doc, question, { ...o, cut: [{ text: question, what: 'views' }] })); }
  let first = null; const several = apart(doc, question, () => first ||= (heard || (x => careful(doc, question, x)))({})); if (several) return told(compose(doc, question, { ...o, cut: several.map(c => c.what ? c : { ...c, second: opinionOf(checked(doc, [c.text], x => careful(doc, c.text, x))({}), 0, 1) }) }));
  if (texts.length > 1 && formed(doc, question)?.plans) return told(compose(doc, question, { ...o, cut: [{ text: question }] }));
  const { max, ...rest } = o, ask = checked(doc, texts, heard || (x => careful(doc, question, x))), slow = ask(rest), said = () => max ? ask(o) : slow, deep = slow.exit === 0 && !slow.units.some(u => u.passages.some(p => p.lines.some(l => l.role === 'answer' && l.id !== undefined)));
  if (texts.length === 2 && slow.units?.length === 2 && slow.units[0].state === 'full') {
    const lead = linesIn(slow.units[0]).filter(l => l.role === 'answer');
    if (lead.length === 1 && !lead[0].cut) {
      const d = layerOf(doc), ix = indexOf(d.made[0] ||= d.get[0]());
      const match = columnOfAnswer(ix, texts, lead[0].id);
      if (match) {
        const doubt = match.empty ? 'the requested field is empty in this row' : 'the requested field has no recorded value in this row';
        const cut = texts.map((text, k) => ({ text, part: made(ix, text, { ...match.row, sure: !k || match.value, doubt }) }));
        return told(compose(doc, question, { ...o, cut }));
      }
    }
  }
  // both readers picked the same fare. the table lookup also knows which
  // price was asked for, so it can leave out the other columns' footnotes.
  if (!o.more && slow.exit === 0 && texts.length === 1 && slow.units?.length === 1 && kindOf(question) === 'money') {
    const lines = linesIn(slow.units[0]), answers = lines.filter(l => l.role === 'answer');
    if (answers.length === 1 && !answers[0].cut && lines.some(l => l.role === 'footnote') &&
        lines.every(l => ['answer', 'footnote', 'context'].includes(l.role))) {
      const d = layerOf(doc), ix = indexOf(d.made[0] ||= d.get[0]()), row = intersection(ix, question);
      if (row?.prices && ix.B[row.at[0]].id === answers[0].id) {
        const part = made(ix, question, { ...row, sure: true });
        return told(compose(doc, question, { ...o, cut: [{ text: question, part }] }));
      }
    }
  }
  const set = texts.some(t => formed(doc, t, slow.exit === 0));
  // "low tide" beside "high tide": what is said of the other one leaves an answer that has its own
  if (!set && slow.exit === 0 && texts.length === 1) { const heard1 = opinionOf(slow, 0, 1), p = trusted(doc, texts[0], heard1, true); if (p) { const shown = [...p.g.lines.keys()], out = strangers(p.g.ix, texts[0], shown), must = mustSay(p.g.ix, texts[0], shown.filter(j => p.g.ix.B[j].kind !== 'h')), more = [...besides(p.g.ix, texts[0], shown), ...(must?.more || [])]; if (must?.open) return told(unsure(said(), UNTOLD)); if (out.length || more.length || lift(p)) return told(compose(doc, question, { ...o, cut: [{ text: texts[0], second: heard1, without: out, and: more }] })); } }
  if (deep && !set) return told(said());
  // "the last field" was counted, and what was counted is not searched for
  if (slow.exit === 0 && slow.units.some(u => u.position) && NTH.test(question)) return told(said()); if (!set && slow.exit !== 1 && indexOf(layerOf(doc).made[0] ||= layerOf(doc).get[0]()).N < FEW && !doc.blocks.some(b => b.stated === 2) && !inOrder(doc, question)) return told(said());
  const mine = compose(doc, question, { ...o, slow }); // with little room the one line both point at is worth more than a cut through several
  if (set) return told(mine);
  if (!max && !o.more && samePassage(doc, texts, slow, mine)) return told(slow);
  const variant = !max && !o.more && slow.exit === 0 && mine.exit === 0 && !mine.agreed && sameVariant(doc, question, slow, mine);
  if (slow.exit === 0 && (mine.exit === 0 || max) && (mine.agreed || variant || max < 1200 && mine.shared) || mine.exit === 1) { const r = said(); return told({ ...r, debug: { ...r.debug, search: mine.debug.parts } }); } return told(mine);
}
// two questions read as one find the answer to the first again, and that says nothing to the second. it counts there where it has the words that only the second
// has. where it has none of them, but another line of the kind that was asked for ("and when is it available": "from May to September"), it is a place to look at
function adds(g, text, first) {
  const { B } = g.ix, had = new Set(termsOf(g.ix, first.text).map(t => t.key)), own = termsOf(g.ix, text).filter(t => !t.kind && !had.has(t.key)), kind = kindOf(text), L = [...g.lines.keys()].filter(i => B[i].kind !== 'h'), bag = new Set(L.flatMap(i => wordsOf([B[i].text, B[i].label || '', ...(B[i].path || []).slice(1)].join('\n')))), lacks = own.filter(t => degree(t, w => bag.has(w)) < .7), sum = X => X.reduce((a, t) => a + t.idf, 0);
  if (!own.length || sum(lacks) < .5 * sum(own)) return { lacks: [] }; return kind && L.some(i => !first.g?.lines.has(i) && gives(kind, B[i].text)) ? { lacks: lacks.map(t => t.word) } : null;
}
function compose(doc, question, { more, all, cap, max, slow, cut } = {}) {
  const parts = (cut || split(question).map(text => ({ text }))).map((c, k, L) => { const { text } = c; if (c.part) return c.part; if (c.what) return aspect(doc, c); const second = c.second || slow && opinionOf(slow, k, L.length); if (cut) { const p = formed(doc, text, second?.[0] === 0) || trusted(doc, text, second, c.without || c.and); if (p) { for (const j of c.without || []) p.g.lines.delete(j); for (const j of c.and || []) p.g.lines.set(j, line(p.g.ix.B[j])); p.g.used = p.g.used.filter(r => p.g.lines.has(r.i)); return { ...p, label: c.label }; } } const what = wants(text, doc), row = inOrder(doc, text); if (row?.g) return row; const form = formed(doc, text, second?.[0] === 0); if (form) return form; if (what && what !== 'name') return tour(doc, text, what); const g = find(doc, text, { second, ...(more ? { sizes: MORE } : BROAD.test(text) ? { sizes: SIZES.slice(1) } : {}) }); if (what && g.p < SURE) { const t = tour(doc, text, what); if (t.state === 'full') { for (const r of g.used.slice(0, 1)) if (!t.g.lines.has(r.i)) { t.g.used.push(r); for (const [i, l] of r.lines) if (!t.g.lines.has(i)) t.g.lines.set(i, l); } return t; } } return { text, label: c.label, g: pinned(g, second) || g, second, open: row?.open }; }), limit = all || max ? Infinity : more ? READ_ON : cap || 3400; let used = 0;
  // two questions in one: what the second one is about was often named in the first
  if (parts.length > 1 && !cut) for (const p of parts.slice(1)) { if (p.state) continue; const whole = find(doc, `${parts[0].text} ${p.text}`, {}), own = whole.p > p.g.p && adds(whole, p.text, parts[0]); if (own) { p.g = whole; p.loose = own.lacks; } }
  for (const p of parts) { if (!p.state) { Object.assign(p, weigh(doc, p.g, p.text, p.second)); if (p.state === 'none' && p.second?.[0] === 0) { const f = formed(doc, p.text, false); if (f && f.state !== 'none') { Object.assign(p, f); continue; } } if (p.state === 'full' && !p.g.pinned && !BROAD.test(p.text)) neighbours(p.g); if (p.state === 'full' && !p.g.pinned) for (const j of besides(p.g.ix, p.text, [...p.g.lines.keys()])) p.g.lines.set(j, line(p.g.ix.B[j])); if (p.state === 'full') { const must = mustSay(p.g.ix, p.text, [...p.g.lines.keys()].filter(j => p.g.ix.B[j].kind !== 'h')); for (const j of must?.more || []) p.g.lines.set(j, line(p.g.ix.B[j])); if (must?.open) { p.state = 'partial'; p.doubts = [UNTOLD]; } } if (p.state === 'full') speakers(p.g, p.text); if (p.second?.[0] === 3 && p.state === 'partial') { // what only its own lines lacked is not said of the lines of the search
    const text = [...p.g.lines].filter(([j]) => p.g.ix.B[j].kind !== 'h').map(([, t]) => t).join('\n'), fine = !lacks(p.text, text, [...p.g.lines.keys()].some(j => p.g.ix.B[j].by)); p.doubts = [...new Set([...p.doubts, ...p.second[3]])].filter(w => !fine || !LACKING.test(w) || WHERE.test(p.text)); if (!p.doubts.length) p.doubts = ['it is close to the question and may not settle it']; } } if (p.open && !p.g.pinned && p.state !== 'none') { p.state = 'partial'; p.doubts = [...p.doubts, `the page lists several, and which one is meant was not settled${p.open.length ? `: none is said to be “${p.open.join(' ')}”` : ''}`]; p.g.same = false; p.g.f = { ...p.g.f, oldSame: 0 }; } if (more && p.state !== 'none') widen(p.g.ix.B, p.g); }
  for (const p of parts) if (p.loose?.length && p.state === 'full') { p.state = 'partial'; p.doubts = [`it does not mention ${JOIN(p.loose)}`]; }
  for (const p of parts) if (p.g && p.state !== 'none' && !p.listed) {
    const { g } = p, primary = g.used.map(r => r.i), main = new Set(primary);
    // a shared note is printed once. retain the IDs of all its rows and
    // keep the note's own heading with the same passage.
    const attach = main.size < 2 ? null : (note, i) => {
      if (main.has(note)) return;
      const owners = main.has(i) ? [i] : g.applies?.get(i);
      if (!owners) return;
      g.applies ||= new Map();
      if (!g.applies.has(note)) g.applies.set(note, new Set());
      for (const owner of owners) g.applies.get(note).add(owner);
    };
    // restrictions added while collecting a passage belong to the same
    // statement even when other statements rank above it.
    if (attach) for (const [j, i] of g.attached || []) if (g.lines.has(j) && main.has(i)) attach(j, i);
    includeQualifiers(g.ix.B, g.lines, primary, g.bound ||= new Map(), { first: p.first, attach, prices: g.prices });
    includeOwners(g.ix.B, g.lines, p.first, attach);
  }
  if (max) fit(parts, max);
  // one long list or one endless sentence is cut like the rest
  if (!max && !all) for (const p of parts) if (p.g && p.state !== 'none' && [...p.g.lines.values()].reduce((a, t) => a + t.length, 0) > limit + 400) { fit([p], limit); if (p.trimmed) p.trimmed = `cut to ${limit} characters${limit >= READ_ON ? ', --text prints all' : ', --more prints more'}`; }
  // a note orphaned by a size limit does not migrate to the first surviving price.
  for (const { g } of parts) if (g?.applies?.size) for (const [j, owners] of g.applies) {
    for (const i of owners) if (!g.lines.has(i)) owners.delete(i);
    if (!owners.size) g.lines.delete(j);
  }
  const late = []; for (const p of parts) { if (p.state === 'none') continue; const n = [...p.g.lines.values()].reduce((a, t) => a + t.length, 0); if (used && used + n > limit) { late.push(p); continue; } used += n; }
  for (const p of parts) if (p.g && p.state !== 'none' && p.g.used.length) lift(p);
  const shown = parts.filter(p => !late.includes(p)), hits = shown.filter(p => p.state !== 'none'), B = parts[0].g.ix.B, units = unitsOf(parts), closest = [...new Set(parts.flatMap(p => p.g.list.slice(0, 6).map(r => p.g.ix.B[r.i].id)))].filter(i => i !== undefined);
  const why = () => whys(B, parts.map(p => ({ part: { text: p.text, terms: p.g.T.map(t => ({ word: t.word, key: t.key })), match: text => p.g.T.map(t => { const low = text.toLowerCase(); return [...t.forms].some(([x, f]) => f >= .7 && low.includes(x)) ? 1 : 0; }), tried: p.g.list.filter(r => r.p > .01).slice(0, 8).map(r => ({ at: r.i, score: r.score, state: 'partial', gaps: [], doubts: [] })) }, state: p.state, gaps: p.gaps, doubts: p.doubts, near: [], ev: p.state === 'none' ? null : { at: p.g.used[0].i, lines: p.g.lines, gaps: p.gaps, doubts: p.doubts, also: [] } })), doc.page || B);
  const debug = { parts: parts.map(p => ({ part: p.text, kind: p.g.kind, state: p.state, sure: +p.g.p.toFixed(3), mass: +p.g.f.mass.toFixed(2), terms: p.g.T.map(t => `${t.word}:${t.idf.toFixed(1)}:${t.n}`) })) };
  if (!hits.length) { const gone = [...new Set(parts.flatMap(p => p.g.T.filter(t => !t.exact && p.g.lost.includes(t)).map(t => t.word)))].filter(absent(doc)), heads = [...new Set(B.filter(b => b.kind === 'h' && !b.edge && b.level < 4).map(b => b.text))].slice(0, 6).join(' · ').slice(0, 220), title = short(doc.title || '');
    return { found: false, why, exit: 1, status: 'not_found', near: closest, units, debug, text: `NOT FOUND on ${title ? `"${title}"` : 'a page without a title'}.${gone.length ? ` No mention of: ${gone.join(', ')}.` : parts.some(p => p.tells) ? '' : ' No passage matches the question.'}${parts.filter(p => p.tells).map(p => ` ${p.tells}`).join('')}${heads ? `\nSections: ${heads}` : ''}` }; }
  const notes = [], say = p => parts.length > 1 ? ` for “${p.text.replace(/\?$/, '')}”` : '';
  const named = parts.filter(p => p.state === 'none' && p.label); if (named.length) notes.push(`PARTIAL: not stated on this page: ${named.map(p => p.label).join(', ')}`); for (const p of named) if (p.away) notes.push(p.away);
  for (const p of parts) { if (named.includes(p)) continue; if (late.includes(p)) notes.push(`PARTIAL: the passage${say(p)} did not fit, ${limit >= READ_ON ? '--text prints all' : '--more'}`); else if (p.state === 'none') notes.push(`PARTIAL: nothing on the page answers${say(p) || ' the rest'}${p.gaps.some(absent(doc)) ? `, no mention of ${JOIN([...new Set(p.gaps)].filter(absent(doc)))}` : ''}`); else { if (p.trimmed) notes.push(`PARTIAL: ${p.trimmed}${/prints more/.test(p.trimmed) || !max ? '' : ', --max prints more'}${say(p)}`); if (p.state === 'partial' && (!p.trimmed || p.gaps.length || p.doubts.length)) notes.push(`UNCERTAIN${say(p)}: ${p.g.used.length > 1 ? 'the closest passages' : 'the closest passage'}, not a sure answer${p.gaps.length ? `. not in ${p.g.used.length > 1 ? 'them' : 'it'}: ${JOIN([...new Set(p.gaps)])}` : ''}${p.doubts.length ? `. ${p.doubts.join(', ')}` : ''}`); } }
  const open = parts.some(p => p.state !== 'full') || late.length > 0; if (!open) { const none = [...new Set(parts.flatMap(p => p.remark || []))]; if (none.length) notes.push(`the page does not say “${none.join(', ')}”, at least not in ${none.length > 1 ? 'those words' : 'that word'}`); }
  for (const p of shown) if (p.note && p.state !== 'none') notes.push(p.note);
  return { found: true, agreed: parts.every(p => p.g.same), shared: parts.every(p => p.g.f.oldSame && p.g.p >= BOTH), why, exit: open ? 3 : 0, status: !open ? 'answered' : notes.some(n => n.startsWith('PARTIAL')) ? 'partial' : 'uncertain', near: closest, units, debug, text: (print(doc, shown.filter(p => !p.listed)) + shown.map(p => p.state === 'none' ? '' : leftOver(p) ? `\n[${leftOver(p)}]` : p.tail || '').join('') + (notes.length ? `\n[${[...new Set(notes)].join('; ')}]` : '')).replace(/^\n/, '') };
}
// an opinion is not given without what became of it: what the same person wrote later about it comes along, under its own name and day
function followed(doc, r, question, { max } = {}) {
  if (!r.units || r.exit === 1) return r; const B = doc.blocks, at = new Map(B.map((b, i) => [b.id, i])), L = r.units.flatMap(u => u.passages.flatMap(p => p.lines)).filter(l => l.id !== undefined && at.has(l.id)), shown = new Set(L.map(l => at.get(l.id))), given = L.filter(l => l.role === 'answer' || l.role === 'other').map(l => at.get(l.id)).filter(i => B[i].by?.author); if (!given.length) return r;
  const w = laterWords(B, given, question, max ? { most: max - L.reduce((n, l) => n + l.text.length, 0) } : {}), more = w.at.filter(i => !shown.has(i)), left = w.more ? `${w.more} more by the same person, --thread` : ''; if (!more.length && !left) return r;
  let text = '', by = null; for (const i of more) { const b = B[i]; if (b.by !== by) text += `\n# ${b.path.join(' > ')}\n[written by ${[short(b.by.author) + (saidWhen(b.by) ? ', ' + short(saidWhen(b.by)) : ''), 'later', ...(b.by.reply_to ? ['in reply to ' + short(b.by.reply_to)] : [])].join(', ')}]`; by = b.by; text += '\n' + guard(line(b)); }
  const end = /\n\[[^\n]*\]$/.exec(r.text)?.[0] || '', note = [...shown].some(i => B[i].text.trimEnd().endsWith(end.trim())) ? '' : end, head = r.text.slice(0, r.text.length - note.length); return { ...r, text: head + text + (!left ? note : note ? note.replace(/\]$/, `; ${left}]`) : `\n[note: ${left}]`),
    units: r.units.map((u, k) => k || !more.length ? u : { ...u, passages: [...u.passages, ...more.map(i => ({ at: i, id: B[i].id, place: B[i].path, lines: [{ block: i, id: B[i].id, from: 'text', role: 'qualified', text: B[i].text, cut: false }] }))] }) };
}
const NEWS = /^\W*(?:what|co|was)(?:['’]s| is| has| was| were| je| se| bylo| ist| hat sich| wurde)?(?: been)? (?:new|changed|removed|added|fixed|different|deprecated|nového|změnilo|odstraněno|neu|geändert|entfernt)(?:(?: \p{L}+){0,3})\W*$/iu, CHANGES = /(?<!\p{L})(?:releases?|released|change ?logs?|(?:version|release|revision) history|what['’]?s (?:new|changed)|new(?: in .*| features?)?\W*$|news(?!letter)|updates?|chang(?:es|ed)|migrat(?:ion|ing)|upgrading|added|removed|fix(?:es|ed)|deprecat(?:ed|ions?)|novink\p{L}*|změny|neu(?:erungen|es|igkeiten)|änderungen|nouveautés|novedades)(?!\p{L})/iu, STATED = /(?<!\p{L})(?:(?:changed|new|added|removed|fixed|deprecated) (?:in|since) (?:version |v)?\d|(?:has been|have been|was|were) (?:removed|replaced by|renamed|dropped)|(?:is|are) no longer|now (?:requires?|supports?|returns?))/iu;
const OLDER = /(?<!\p{L})(?:age[ds]?|ages|years? old|year-olds?|years? of age|adults?|child(?:ren)?|kids?|minors?|parents?|guardian|juniors?|seniors?|young\p{L}*|teen\p{L}*|students?|pupils?|pensioners?|bab(?:y|ies)|toddlers?|infants?|everyone|everybody|anyone|all visitors|years|věk\p{L}*|let|děti|dětí|dospěl\p{L}*|alter|jahre|kinder|erwachsene\p{L}*|ans|enfants?|adultes?|años|niños|adultos?)(?!\p{L})/iu;
const SOURCE = /^.{0,80}?[\^↑]|(?<!\p{L})(?:abgerufen|retrieved|accessed|archived|isbn|doi|navštíveno|citováno|consulté|consultado|archiviert|vgl\.)(?!\p{L})|(?<!\p{L})(?:In: |pp?\. ?\d|S\. ?\d)/iu;
const LASTS = /(?<!\p{L})how long\b.*(?<!\p{L})(?:supported|maintained|updated|patched)(?!\p{L})/iu, KEEPS = /(?<!\p{L})(?:support\p{L}*|maint\p{L}*|updat\p{L}*|fix(?:es|ed)?|patch\p{L}*|end[- ]of[- ]life|eol|retire\p{L}*|discontinu\p{L}*|lts)(?!\p{L})/iu, YEAR = /(?<!\d)(?:19|20)\d\d(?!\d)/;
// a message of a program pasted as it is, and words that say where one comes from or what to do about it
const MESSAGE = /(?<!\p{L})(?:errors?|err|fail(?:ed|s|ure)?|fatal|panic|exception|cannot|can['’]t|could not|couldn['’]t|unable|no such|timed out|aborted|crashed|segfault|chyba|nelze|fehler|fehlgeschlagen|erreur)(?!\p{L})|\p{L}(?:Error|Exception)(?!\p{L})/u, CODE = /(?<![\p{L}\d])(?:\p{Lu}{1,6}[-_]?\d{2,6}|0x[\da-f]{3,})(?![\p{L}\d])/u, TOLD = /(?<!\p{L})(?:logs?|says?|shows?|gets?|getting|got|see|seeing|prints?|reports?|messages?|errors?)(?: the| an?)?(?: error| message)? $/iu, MEANING = /^\W*what (?:does|do|is meant by) (?:the )?(.+?)(?: mean)?\W*$/iu, ASKING = /\?\s*$|^\W*(?:what|why|how|when|where|who|which|is|are|does|do|did|can|could|should|has|have|will|fix|solve|find|show|list|explain|co|proč|jak|kdy|kde|kdo|který|je|jsou|was|warum|wie|wann|wo|wer|kann|pourquoi|comment|por qué|cómo)(?!\p{L})/iu, REMEDY = /(?<!\p{L})(?:fix\p{L}*|solv\p{L}*|solution|resol\p{L}*|workaround|help(?:s|ed)|upgrad\p{L}*|updat\p{L}*|downgrad\p{L}*|install\p{L}*|reinstall\p{L}*|restart\p{L}*|run|set|use|add|remove|delete|enable|disable|turn|change|check|make sure|try|because|caused?|causes|due to|means?|happens|occurs|raised|thrown|returned|when(?:ever)?|if|unless|oprav\p{L}*|protože|znamená|pokud|když|weil|bedeutet|wenn|beheb\p{L}*|parce que|signifie|si)(?!\p{L})/iu, bared = t => ` ${t.normalize('NFKC').toLowerCase().replace(/[^\p{L}\d]+/gu, ' ').trim()} `;
// what a sure answer still has to have, whichever reader gave it
// a text that the page hides, right behind the line that answers: it has every word that the line shares with the question, and a price, a count or a limit that nothing on
// the page shows. it is not taken for true and not printed, but the line is not the whole of it. "free tool calls", and in the bubble beside it "the first 40 a day"
const LIMITS = /(?<!\p{L})(?:only|except|unless|until|first|after|but|not|excluding|up to|at most|jen|pouze|kromě|prvních|nejvýše|nur|außer|ersten|höchstens|sauf|seulement|premiers|jusqu|solo|sólo|salvo|primer\p{L}*|hasta)(?!\p{L})/iu;
function veiled(doc, question, r) {
  const B = doc.blocks, given = new Set(r.units.flatMap(linesIn).filter(l => l.role === 'answer' && l.id !== undefined).map(l => l.id)), nums = t => t.match(/\d+(?:[.,]\d+)*/g) || [];
  const pairs = B.map((b, i) => [b, B[i + 1]]).filter(([b, x]) => given.has(b.id) && !b.hidden && x?.hidden && x.text.length <= 600 && String(x.path) === String(b.path)); if (!pairs.length) return false;
  const T = termsOf(indexOf(layerOf(doc).made[0]), question).filter(t => !t.kind), shown = new Set(B.filter(b => !b.hidden).flatMap(b => nums(b.text))), has = b => { const bag = new Set(wordsOf(b.text)); return t => degree(t, w => bag.has(w)) >= .7; };
  return pairs.some(([b, x]) => { const both = T.filter(has(b)); return both.length > 1 && both.every(has(x)) && nums(x.text).some(n => !shown.has(n)) && (LIMITS.test(x.text) || gives('money', x.text)); });
}
function owing(doc, question, r) {
  const at = new Map(doc.blocks.map((b, i) => [b.id, i])), shown = r.units.flatMap(u => u.passages.flatMap(p => p.lines)).map(l => at.get(l.id)).filter(i => i !== undefined); if (!shown.length) return ''; const v = fromTo(question), ix = indexOf(layerOf(doc).made[0] ||= layerOf(doc).get[0]());
  // from one version to another, with no list to read it off: a part that is about just that step may answer it, any other line may not
  if (v && !between(ix, question)) { const both = t => v.every(x => new RegExp(`(?<![\\d.])${x.replace(/\./g, '\\.')}(?!\\d)`).test(t)); if (!both(doc.title || '') && !shown.some(i => both(doc.blocks[i].path.join('\n')) || doc.blocks[i].kind === 'h' && both(doc.blocks[i].text))) return `the page has no list of what came between ${v[0]} and ${v[1]}`; }
  if (veiled(doc, question, r)) return 'the page hides a text right beside it that limits it or names a price';
  // any page has a first paragraph, and only one that tells of changes says what is new
  const top = `${doc.title || ''}\n${ix.B.find(b => b.kind === 'h' && b.level === 1 && !b.edge)?.text || ''}`; if (NEWS.test(question) && !CHANGES.test(top) && !/(?<![\d.])v?\d+\.\d+(?:\.\d+)?(?![\d.])/.test(top) && !shown.some(i => STATED.test(doc.blocks[i].text) || [...doc.blocks[i].path, doc.blocks[i].kind === 'h' ? doc.blocks[i].text : ''].some(t => CHANGES.test(t)))) return 'the page has no list of what is new or changed';
  // an age is no figure to look for: a line that names none says nothing of who is that old
  const years = casesOf(question).find(c => c.d === 'age'); if (years && !shown.some(i => OLDER.test([doc.blocks[i].text, doc.blocks[i].label || '', ...doc.blocks[i].path].join('\n')))) return `it does not say whether that holds at ${years.text}`;
  // the title of a source is no word of the page on the matter
  const given = r.units.flatMap(u => u.passages.flatMap(p => p.lines)).filter(l => l.role === 'answer' && at.has(l.id)).map(l => at.get(l.id)); if (given.length && ix.B.length === doc.blocks.length && given.every(i => ix.byBlock[i]?.some(n => ix.S[n].ref) && SOURCE.test(ix.B[i].text)) && !/(?<!\p{L})(?:source|reference|cit(?:e|ed|ation)|footnote|bibliograph|quelle|beleg|zdroj|odkaz|fuente)/iu.test(question)) return 'it stands in the list of sources only';
  // "how long is it supported" wants the end of that, and not some other span of time beside the word
  if (LASTS.test(question) && !shown.some(i => doc.blocks[i].kind !== 'h' && (doc.blocks[i].cells || doc.blocks[i].kind === 'dd' ? [`${doc.blocks[i].label || ''} ${doc.blocks[i].text}`] : sentences(doc.blocks[i].text)).some(s => (/(?<![\d.,])(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve|eighteen)(?:[ -]more|[ -]full)?[ -](?:day|week|month|quarter|year)s?(?!\p{L})/iu.test(s) || YEAR.test(s) || /(?<!\p{L})(?:forever|indefinite\p{L}*|lifetime|always)(?!\p{L})/iu.test(s)) && (KEEPS.test([s, ...doc.blocks[i].path.slice(-1)].join('\n')) || /(?<!\p{L})(?:until|ends?)(?!\p{L})/iu.test(s) && YEAR.test(s))))) return 'no line there says until when';
  // whoever pastes a message knows that it was there. somebody else who had it too says nothing of why or what then
  const meant = /(?<!\p{L})mean/iu.test(question) && MEANING.exec(question)?.[1] || '', said = bared(meant || (ASKING.test(question) ? '' : question)), words = said.trim().split(' ').length;
  if (said.trim() && (meant ? CODE.test(meant) : words > 2)) { const B = doc.blocks, lines = shown.filter(i => B[i].kind !== 'h'), has = i => bared(B[i].text).includes(said), told = i => REMEDY.test(B[i].text) || B[i].cells || B[i].label || B[i].path.some(t => bared(t).includes(said)); if (lines.some(has) && (CODE.test(question) || MESSAGE.test(question) || lines.some(i => has(i) && TOLD.test(bared(B[i].text).split(said)[0] + ' '))) && lines.every(i => has(i) || B[i].text.length < 25) && !lines.some(told)) return meant ? 'it is only named there, and what it means is not said' : 'those words are only named there, with neither a cause nor a way out'; }
  return r.units.length === 1 && ix.B.length === doc.blocks.length ? notOf(ix, question, shown) : '';
}
// what is called missing is held against the lines that are given, once nothing is added to them or cut from them any more. until then the lists
// say what the reader that made them saw, and the steps before go by that. a part is held against its own passages and the headings over them: a
// word that stands beside another part is missing here all the same. a part without a passage says "no mention", which no line of the reply may
// belie. somebody else's price does not, so there only words count
// the list as it was goes along as "sought", for the choice of a link and for nothing that is printed or given out: goggles that are only named here
// are no longer missing, and the page about them is still the one to open
const CLOSE = 'it is close to the question and may not settle it', NOT = 'it does not mention ', BUT = ', but not in the statement that would answer', KIND_OF = new Map(Object.entries(KIND_NAME).map(([k, n]) => [n, k]));
// a word is there in any form that is that word. what is no word of the question is there where the lines give it ("a price"), or is let stand
function reads(T, q, text, only) {
  const W = new Set(wordsOf(text)); return (w, least = .9) => {
    const kinds = w.split(' or ').map(n => KIND_OF.get(n)); if (kinds.every(Boolean)) return !only && kinds.some(k => KINDS[k] && gives(k, text)); if (/\s/.test(w) && !q.toLowerCase().includes(w.toLowerCase())) return false;
    const own = wordsOf(w), t = T.find(t => t.word === w); return own.length > 0 && own.every(x => W.has(x)) || !!t && degree(t, x => W.has(x)) >= least; };
}
// "it does not mention pears, plums" beside a line with pears: they are there, and not where they would answer
function reworded(why, has, none) {
  const out = [], pairs = []; for (let k = 0; k < why.length; k++) {
    const y = why[k], L = y.startsWith(NOT) ? y.slice(NOT.length).split(', ') : [], there = L.filter(w => has(w)), gone = L.filter(w => !there.includes(w)), left = gone.length ? [NOT + gone.join(', ')] : []; if (!there.length) { out.push(y); continue; } if (none) { out.push(...left); continue; }
    const next = why[k + 1], more = next?.startsWith('it has ') && next.endsWith(BUT) ? next.slice(7, -BUT.length).split(', ') : []; left.push(`it has ${[...there, ...more].join(', ')}${BUT}`); out.push(...left); pairs.push([more.length ? `${y}, ${next}` : y, left.join(', ')]); if (more.length) k++;
  } return { out, pairs };
}
function squared(doc, question, r) {
  if (r.exit === 1 || !r.units?.some(u => u.asked || u.missing?.length || u.why?.some(y => y.startsWith(NOT)))) return r;
  const ix = indexOf(layerOf(doc).made[0] ||= layerOf(doc).get[0]()), T = termsOf(ix, question), title = new Set([doc.title, ix.B.find(b => b.kind === 'h' && b.level === 1)?.text]), given = P => P.flatMap(p => p.lines.flatMap(l => [...(l.place || p.place || []).filter(h => !title.has(h)), l.text])).join('\n'), all = given(r.units.flatMap(u => u.passages));
  let note = /\n\[[^\n]*\]$/.exec(r.text)?.[0] || ''; const head = r.text.slice(0, r.text.length - note.length);
  // what the last line says of one part goes from its question to the next part
  const tell = (part, pairs) => {
    let a = 0, z = note.length; if (r.units.length > 1) { const q = part.replace(/\?$/, ''), at = [` for “${q}”`, ...[':', ';', ']', ' (no '].map(x => ` for ${q}${x}`)].map(x => note.indexOf(x)).filter(i => i >= 0); if (!at.length) return; a = Math.min(...at); const n = note.slice(a).search(/; (?:UNCERTAIN|PARTIAL)(?!\p{L})/u); if (n > 0) z = a + n; }
    let own = note.slice(a, z); for (const [x, y] of pairs) { const i = own.indexOf(x); if (i >= 0) own = own.slice(0, i) + y + own.slice(i + x.length); } note = note.slice(0, a) + own + note.slice(z);
  };
  const units = r.units.map(({ asked, ...u }) => {
    const none = u.state === 'none', text = none ? all : given(u.passages); if (u.state === 'full' || !text) return u;
    // a word that was found in other words, and whose line was cut away again, is missing after all
    const has = reads(T, question, text, none), had = u.missing || [], missing = (asked || had).filter(w => !has(w, had.includes(w) ? .9 : .55)), { out: why, pairs } = reworded(u.why || [], has, none), bare = had.length > 0 && !missing.length && !why.length && !none && !u.cut; if (bare) why.push(CLOSE);
    if (had.length) for (const [x, or, z] of none ? [[' (no ', '', ')'], [', no mention of ', 'or', '']] : [['. not in them: ', 'or', ''], ['. not in it: ', 'or', '']]) { const list = L => x + (or ? JOIN(L) : L.join(', ')) + z; pairs.push([list(had), missing.length ? list(missing) : bare ? `. ${CLOSE}` : '']); }
    tell(u.part, pairs); return { ...u, missing, why, sought: had, wanted: asked || had };
  });
  // --why says it of one passage, so there it is held against that one
  const said = (x, u) => { const p = u?.passages.find(p => p.at === x.at); if (!p) return x; const has = reads(T, question, given([p])), why = x.why.flatMap(y => { if (!y.startsWith(NOT.slice(3))) return [y]; const gone = y.slice(NOT.length - 3).split(', ').filter(w => !has(w)); return gone.length ? [NOT.slice(3) + gone.join(', ')] : []; }); return { ...x, why: why.length || !x.why.length ? why : ['does not answer all of the question'] }; };
  return { ...r, text: head + note, units, ...(r.why ? { why: () => r.why().map((w, k) => ({ ...w, taken: w.taken.map(x => said(x, r.units[k])) })) } : {}) };
}
// lines that are said of a neighbour are no answer. where others remain, those are, unless the neighbour's line was the only one with a condition of the question: "in winter",
// or the day that was asked about. then it stays beside them, for whether the rest holds then has to be left open
const onADay = q => days(q).size > 0 || months(q).size > 0 || /\d{4}-\d\d/.test(q);
const saidOf = bad => `what stands under ${JOIN([...new Set(bad.map(x => `“${short(x.whose)}”`))], 'and')} is not said of what was asked`;
const linesIn = u => u.passages.flatMap(p => p.lines).filter(l => l.role !== 'heading');
function withoutOthers(doc, question, r, o, ix, at) {
  const L = linesIn(r.units[0]).filter(l => at.has(l.id)), given = L.filter(l => l.role === 'answer').map(l => at.get(l.id)), bad = ofOthers(ix, question, given); if (!bad.length) return r;
  const good = given.filter(i => !bad.some(x => x.i === i)), why = saidOf(bad); if (!good.length) return unsure(r, why);
  const lost = lostWith(ix, question, bad.map(x => x.i), good), day = onADay(question), open = day || lost.length > 0, lines = new Map(L.filter(l => open || !bad.some(x => x.i === at.get(l.id))).map(l => [at.get(l.id), l.text]));
  const doubt = `${why}, and ${day ? 'whether the rest holds on that day was not settled' : `the rest does not mention ${JOIN(lost, 'or')}`}`; return compose(doc, question, { ...o, cut: [{ part: made(ix, question, { at: good, lines, near: true, sure: !open, doubt }) }] });
}
// a sure answer has what was asked for and whose it is in one statement (asked.js). where another line has them, that one is the answer and what stood in its place
// goes. where none has, the reply is kept and is not sure
function rightful(doc, question, r, o) {
  if (r.exit !== 0 || !r.units?.length || o?.scope || o?.lost || r.units.some(u => u.plans || u.position || wants(u.part, doc))) return r;
  const d = layerOf(doc), ix = indexOf(d.made[0] ||= d.get[0]()), { B } = ix, at = new Map(B.map((b, i) => [b.id, i]).filter(([id]) => id !== undefined)), many = r.units.length > 1, given = u => linesIn(u).filter(l => l.role === 'answer' && at.has(l.id)).map(l => at.get(l.id));
  const found = r.units.map(u => {
    // the parts of a comparison have names of their own, that nobody asked in these words
    const L = linesIn(u); if (u.state !== 'full' || !L.length || L.some(l => !at.has(l.id))) return null; const asked = !many || question.toLowerCase().includes(u.part.replace(/\W+$/, '').toLowerCase()), x = asked ? unheld(ix, many ? u.part : question, given(u), L.map(l => at.get(l.id))) : null; if (x || !many) return x;
    // "and is it open then": what is asked about stands in the other part, so whose line it is goes by the whole question
    const bad = ofOthers(ix, question, given(u)); return bad.length ? { why: saidOf(bad) } : null;
  });
  if (!found.some(Boolean)) return many ? r : withoutOthers(doc, question, r, o, ix, at); if (many || !found[0].at?.length) return partly(r, found.map(f => f && (f.why || 'another line of the page fits it better')));
  const [x] = found, lost = x.sure ? lostWith(ix, question, given(r.units[0]).filter(i => !x.at.includes(i)), x.at) : []; if (lost.length) return unsure(r, `no line has “${lost.join(' ')}” together with the rest`);
  // what stood beside the old lines stays where it is of the same part of the page, and a row has its head
  const under = new Set(x.at.map(i => B[i].under)), kept = linesIn(r.units[0]).filter(l => l.role !== 'answer').map(l => at.get(l.id)).filter(i => under.has(B[i].under)), heads = x.at.map(i => B[i].cells ? ix.table.get(B[i].table) : undefined).filter(h => h !== undefined && h !== false);
  const lines = x.lines || new Map([...new Set([...heads, ...x.at, ...kept])].sort((a, b) => a - b).map(i => [i, line(B[i])])), out = compose(doc, question, { ...o, cut: [{ part: made(ix, question, { at: x.at, lines, near: true, sure: x.sure, doubt: x.why }) }] });
  return x.sought ? { ...out, units: out.units.map(u => ({ ...u, sought: x.sought })) } : out;
}
// a sure answer is given with the lines that change it, and a question that names such a change is answered by the ordinary line and that one
// together (turns.js). the ordinary line has to be a sure answer to the question without the change, and the other one has to name the very
// condition that was asked about, so neither is taken for more than it says
const surely = (doc, question, o) => { const r = rightful(doc, question, settled(doc, question, o), o), why = r.exit === 0 && r.units?.length ? owing(doc, question, r) : ''; return why ? unsure(r, why) : r; };
// "from when can i check in on christmas eve": the page says from when, and nothing of that evening. "not found" would hide the first. it is given
// with what it does not say, and it is never sure
function unknown(doc, question, r, o) {
  // "is it open on 29 december": the page has the hours, and that day in no line about it
  const on = onADay(question) && POLAR.test(question) && OPEN.test(question) && parted(question).find(x => onADay(x.cond) && !onADay(x.rest)); if (on) { const base = surely(doc, on.rest, o); if (base.exit === 0 && base.units.length === 1) return unsure(withTurns(doc, on.rest, base, o), `whether that holds ${on.cond.trim()} was not settled`); }
  const ix = indexOf(layerOf(doc).made[0] ||= layerOf(doc).get[0]()), gone = termsOf(ix, question).filter(t => !t.kind && !t.n).map(t => t.word); if (!gone.length) return r;
  for (const { rest, cond } of parted(question).reverse()) { const T = termsOf(ix, cond).filter(t => !t.kind), W = T.map(t => t.word); if (!kindOf(rest) || !timely(cond) || !T.length || T.some(t => t.n) || !gone.every(w => W.includes(w))) continue; const base = surely(doc, rest, o); if (base.exit === 0 && base.units.length === 1) return unsure(withTurns(doc, rest, base, o), `the page says nothing of “${cond.replace(/^\S+\s+(?:(?:the|an?)\s+)?/i, '')}”`); } return r;
}
// a reply that is printed in a way of its own gets further lines at its end, each place under its headings
function appended(ix, r, more, note) {
  const { B } = ix, set = new Map(more.flat().filter(x => x.was).map(x => [B[x.i].id, x])); let text = r.text.slice(0, r.text.length - note.length), place = ''; for (const { was, cut } of set.values()) text = text.replace(was, () => cut); more = more.map(L => L.filter(x => !x.was));
  for (const { i, cut } of more.flat()) {
    const here = (B[i].path || []).filter((h, k) => k || h !== ix.doc?.title && !B.some(b => b.kind === 'h' && b.level === 1 && b.text === h)).join(' > ');
    if (here !== place) text += passageBreak(B, -1, B[i], i, place, here, short(ix.doc?.title || ''));
    place = here;
    text += `\n${cut || line(B[i])}`;
  }
  const own = u => u.passages.map(p => ({ ...p, lines: p.lines.map(l => set.has(l.id) ? { ...l, text: set.get(l.id).cut } : l) }));
  return { ...r, text, units: r.units.map((u, k) => ({ ...u, passages: [...own(u), ...more[k].map(({ i, its, cut, shows }) => ({ at: i, id: B[i].id, place: B[i].path, lines: [{ block: i, id: B[i].id, from: 'text', role: shows ? 'answer' : its === false ? 'context' : 'qualified', text: cut || B[i].text, cut: !!cut }] }))] })) };
}
// one more remark in the closing line of a reply
const noted = (r, t) => !t ? r : { ...r, text: /\n\[[A-Z][^\n]*\]$/.test(r.text) ? r.text.replace(/\]$/, `; ${t}]`) : `${r.text}\n[${t}]`, units: r.units.map((u, k) => k ? u : { ...u, notes: [...(u.notes || []), t], cautions: [...(u.cautions || []), t] }) };
function withTurns(doc, question, r, o, whole_ = doc) {
  if (r.exit === 1 && !o?.scope && !o?.lost) return unknown(doc, question, r, o);
  // the same where only something near the condition was found, and not what the page does say
  if (r.exit === 3 && r.units?.length === 1 && !o?.scope && !o?.lost) { const u = unknown(doc, question, r, o); if (u !== r && !u.units[0].passages.flatMap(p => p.lines).filter(l => l.role === 'answer').every(l => r.text.includes(l.text))) return u; }
  if (!r.units?.length || r.exit === 1 || o?.scope || o?.lost || r.units.some(u => u.plans || u.position)) return r; const ix = indexOf(layerOf(doc).made[0] ||= layerOf(doc).get[0]()), { B } = ix, at = new Map(B.map((b, i) => [b.id, i]).filter(([id]) => id !== undefined));
  const linesOf = u => u.passages.flatMap(p => p.lines).filter(l => at.has(l.id)), whole = u => linesOf(u).length === u.passages.flatMap(p => p.lines).length;
  const build = (R, more, q) => { const parts = R.units.map((u, k) => { const L = linesOf(u), own = L.filter(l => l.role === 'answer').map(l => at.get(l.id)), add = more[k] || [], p = made(ix, q || u.part, { at: [...new Set([...own, ...add.map(x => x.i)])], lines: new Map(L.map(l => [at.get(l.id), bullet(B[at.get(l.id)]) + l.text])), sure: true }); p.g.lines = new Map([...L.map(l => [at.get(l.id), bullet(B[at.get(l.id)]) + l.text]), ...add.map(x => [x.i, x.cut || line(B[x.i])])].sort((a, b) => a[0] - b[0])); p.g.used = [...new Set([...own, ...add.filter(x => x.shows).map(x => x.i)])].map(i => ({ i, p: 1, lines: new Map([[i, p.g.lines.get(i)]]) })); p.g.bound = new Map([...L.filter(l => l.role === 'qualified').map(l => [at.get(l.id), 'qualified']), ...add.map(x => [x.i, x.its === false ? 'context' : 'qualified'])]); return { part: p }; }); return compose(doc, q || question, { ...o, cut: parts }); };
  // a sum that everybody pays elsewhere on the page came along with the answer: it goes again
  if (r.exit === 0 && kindOf(question) === 'money' && r.units.length === 1 && whole(r.units[0])) { const u = r.units[0], L = linesOf(u), given = L.map(l => at.get(l.id)), off = new Set(L.filter(l => l.role !== 'heading' && B[at.get(l.id)].kind !== 'h' && L.length > 1 && theirs(ix, question, given, at.get(l.id))).map(l => l.id)); if (off.size && L.some(l => l.role === 'answer' && !off.has(l.id))) r = build({ ...r, units: [{ ...u, passages: u.passages.map(p => ({ ...p, lines: p.lines.filter(l => !off.has(l.id)) })).filter(p => p.lines.length) }] }, []); }
  let loose = false; // only a change, and what it changes was not found: it may still be the condition that the question names
  if (r.exit === 0 && r.units.length === 1 && whole(r.units[0])) { const given = linesOf(r.units[0]).filter(l => l.role === 'answer').map(l => at.get(l.id)), had = linesOf(r.units[0]).map(l => at.get(l.id)), short = unrated(ix, question, had) || unrelated(ix, question, had); if (short) return unsure(r, short);
    // the lines say how much more or less it is, and what it is the page says elsewhere: that is looked for without them
    const alone = unbased(ix, question, given); if (alone.length) {
      const base = whole_ === doc && surely(less(doc, ix, alone), question, o), one = base && base.exit !== 1 && base.units.length === 1 && whole(base.units[0]) && base.units[0], sum = one && base.exit === 3 && counted(ix, question, one, at), main = one && base.exit === 0 ? linesOf(one).filter(l => l.role === 'answer').map(l => at.get(l.id)) : sum ? [sum.row] : [], add = main.length ? turns(ix, question, main) : [];
      if (main.length && alone.every(i => add.some(x => x.i === i))) { const all = [...new Set([...linesOf(one).map(l => at.get(l.id)), ...main.map(i => B[i].cells ? ix.table.get(B[i].table) : undefined).filter(h => h !== undefined)])].sort((a, b) => a - b); return build({ ...base, units: [{ ...one, passages: [{ ...one.passages[0], lines: all.map(i => ({ id: B[i].id, text: B[i].text, role: main.includes(i) ? 'answer' : 'context' })) }] }] }, [[...coined(ix, question, main), ...add].filter(x => !all.includes(x.i)).slice(0, 4)], question); }
      loose = true; } }
  if (r.exit === 0) { if (!r.units.every(whole)) return r; const shown = new Set(r.units.flatMap(linesOf).map(l => at.get(l.id))), more = r.units.map(u => { const own = linesOf(u).filter(l => l.role === 'answer').map(l => at.get(l.id)), seen = new Map(linesOf(u).filter(l => l.role !== 'heading' && l.text.length < B[at.get(l.id)].text.length).map(l => [at.get(l.id), l.text])); const q = r.units.length > 1 ? u.part : question; const also = sameThing(ix, q, own.length ? own : linesOf(u).map(l => at.get(l.id))), all = kindOf(q) && !own.some(i => gives(kindOf(q), B[i].text)) ? [...own, ...also.map(x => x.i)] : own; return [...(loose ? [] : [...coined(ix, q, own), ...turns(ix, q, all, { seen }), ...barred(ix, q, own)]), ...also, ...atWork(ix, q, own)].filter((x, k, A) => (x.was || !shown.has(x.i)) && A.findIndex(y => y.i === x.i) === k).slice(0, 4); }); if (!more.some(x => x.length)) return r; const note = /\n\[[^\n]*\]$/.exec(r.text)?.[0] || '', bare = build(r, []), now = bare.text === r.text.slice(0, r.text.length - note.length) ? build(r, more) : appended(ix, r, more, note); const under = [...new Set(more.flat().map(x => x.under).filter(Boolean))].slice(0, 2), all_ = noted({ ...r, ...now, text: now.text + (now.exit === 0 ? note : '') }, under.length && now.exit === 0 ? `what stands under ${JOIN(under.map(h => `“${h}”`), 'and')} may be said of that alone` : ''), either = more.flat().filter(x => x.its === false && !x.under && x.how !== 'also').slice(0, 2), all = noted(all_, either.length && now.exit === 0 ? `it is not clear what ${JOIN(either.map(x => `“${x.s.trim().replace(/[.!]$/, '')}”`), 'and')} ${either.length > 1 ? 'are' : 'is'} meant for` : ''); return shutNow(question, more.flat()) ? unsure(all, 'the page also says that it is closed for some time') : all; }
  // the figure of a row that is a price by what the page says of all its prices
  const sum = r.units.length === 1 && whole(r.units[0]) && counted(ix, question, r.units[0], at); if (sum) { const u = r.units[0], ids = new Set([...linesOf(u).map(l => at.get(l.id)), sum.head]), L = [...ids, sum.coin].filter((i, k, A) => A.indexOf(i) === k), own = { ...r, units: [{ ...u, passages: [{ ...u.passages[0], lines: L.map(i => ({ id: B[i].id, text: B[i].text, role: i === sum.row ? 'answer' : B[i].head ? 'context' : 'qualified' })) }] }] }; return build(own, [turns(ix, question, [sum.row]).filter(x => !L.includes(x.i)).slice(0, 3)], question); }
  // dropping the day and asking again cannot settle two competing timetables
  if (days(question).size && r.units.some(u => new Set(linesOf(u).flatMap(l => {
    const i = at.get(l.id);
    return B[i].list && surroundings(B, i).intro && days(l.text).size ? [B[i].list] : [];
  })).size > 1)) return r;
  for (const { rest, cond } of parted(question)) { const kind = kindOf(rest); if (!kind || kindOf(question) !== kind || !B.some(b => b.text && !b.edge && !b.cells && sentences(b.text).some(s => meets(ix, cond, s)))) continue; const base = surely(doc, rest, o); if (base.exit !== 0 || base.units.length !== 1 || !whole(base.units[0])) continue; const own = linesOf(base.units[0]).filter(l => l.role === 'answer').map(l => at.get(l.id)).filter(i => !unbased(ix, rest, [i]).length), add = turns(ix, rest, own).filter(x => meets(ix, cond, x.s)); if (add.length !== 1 || !add[0].its) continue; return build(base, [add.filter(x => !linesOf(base.units[0]).some(l => at.get(l.id) === x.i))], question); }
  return r;
}
// the closing note without the doubt about those parts, or null. what is left of it is said still
function undoubted(note, r, sure) {
  let left = note; const many = r.units.length > 1; for (const [k, u] of r.units.entries()) { if (!sure(k)) continue; const say = many ? ` for “${u.part.replace(/\?$/, '')}”` : ''; for (const head of [`UNCERTAIN${say}: the closest passages, not a sure answer`, `UNCERTAIN${say}: the closest passage, not a sure answer`, `UNCERTAIN${say}: closest passage`]) { const i = left.indexOf(head); if (i < 0) continue; let z = i + head.length; const eat = t => { if (t && left.startsWith(t, z)) z += t.length; }; for (const it of ['them', 'it']) if (u.missing?.length) eat(`. not in ${it}: ${JOIN([...new Set(u.missing)])}`); for (const sep of ['. ', ', ']) if (u.why?.length) eat(sep + u.why.join(', ')); left = left.slice(0, i) + left.slice(z).replace(/^; /, ''); break; }
    if (u.state === 'none') for (const head of [`PARTIAL: no passage matched for ${u.part.replace(/\?$/, '')}`, `PARTIAL: nothing on the page answers for “${u.part.replace(/\?$/, '')}”`]) { const i = left.indexOf(head); if (i >= 0) { left = left.slice(0, i) + left.slice(i + head.length).replace(/^(?: \(no [^)]*\)|, no mention of [^;]*)/, '').replace(/^; /, ''); break; } } }
  if (/UNCERTAIN|not a sure answer/.test(left)) return null; left = left.replace(/PARTIAL: (cut to \d)/g, '$1').replace(/; $/, ''); return /PARTIAL/.test(left) ? null : left;
}
// the second reader (second.js) looks at the page without knowing what the first one found. what it finds first is what the reply points at. an unsure
// reply is made of what both of them point at and little else, not of all that has a word of the question. a sure one gets the line it lacks
const POINTS = 3, SHORT = 6, BRIEF = 900, TIED = /^(?:qualified|corrected|denied|footnote|unit|announced|before)$/;
// of a reply to several questions only those are unsure that something speaks against. the others keep their answer
const partly = (r, W) => W.every(Boolean) ? unsure(r, [...new Set(W)].join('; ')) : { ...r, exit: 3, status: 'uncertain', text: `${r.text}\n[${r.units.map((u, k) => W[k] && `UNCERTAIN for “${u.part.replace(/\?$/, '')}”: ${W[k]}`).filter(Boolean).join('; ')}]`, units: r.units.map((u, k) => W[k] && u.state !== 'none' ? { ...u, state: 'partial', why: [...u.why, W[k]] } : u) };
// a sure value is one of the thing that was asked about, and not of the one beside it (owner.js)
function owned(doc, question, r) {
  if (r.exit !== 0 || !r.units?.length) return r; const ix = indexOf(layerOf(doc).made[0] ||= layerOf(doc).get[0]()), at = new Map(ix.B.map((b, i) => [b.id, i]).filter(([id]) => id !== undefined)), L = r.units.flatMap(u => u.passages.flatMap(p => p.lines)).filter(l => l.role !== 'heading' && at.has(l.id)), of = X => X.map(l => at.get(l.id)), of1 = X => of(X.filter(l => /^(?:answer|qualified)$/.test(l.role))), all_ = notTheirs(ix, question, of1(L), of(L)), n = r.units.length, each = !all_ || n < 2 ? null : asks(question).length === n ? r.units.map((u, k) => notTheirs(ix, question, of1(L), of(L), k)) : asks(question).length < n ? r.units.map(u => { const X = L.filter(l => u.passages.some(p => p.lines.includes(l))); return notTheirs(ix, u.part, of1(X), of(X)); }) : null, why = each ? '' : all_, of_ = !why && r.units.length === 1 && astray(ix, question, of(L)); if (each?.some(Boolean)) return partly(r, each); return why ? unsure(r, why) : of_ ? unsure(r, of_.whose ? `it is not clear whether “${of_.cond}” is meant for this one` : `the line about “${of_.cond}” could not be matched to this one`) : r;
}
const CLIPPED = /longer than what is shown/;
function pointed(doc, question, r, o = {}) {
  if (!r.units?.length || r.exit === 1 || r.exit === 2 || o.scope || o.all || o.lost || r.scope === 'section' || r.units.some(u => u.plans || u.position)) return r;
  const ix = indexOf(layerOf(doc).made[0] ||= layerOf(doc).get[0]()), at = new Map(ix.B.map((b, i) => [b.id, i]).filter(([id]) => id !== undefined)), many = r.units.length > 1, whole = u => u.passages.flatMap(p => p.lines), lines = u => whole(u).filter(l => at.has(l.id));
  // what the page says of itself in its head has no place among its lines. it goes where there are lines
  if (r.units.some(u => whole(u).some(l => l.quoted || l.id !== undefined && !at.has(l.id)) || whole(u).length && !lines(u).length)) return r;
  const found = r.units.map(u => {
    const q = many ? u.part : question;
    const matches = second(ix, q, SHORT * 2).filter(x => !foreign(ix, question, x.i) && !distant(ix, q, x)).slice(0, SHORT);
    return sameTopic(ix, q, matches);
  });
  if (r.exit === 0) return { ...r, units: r.units.map((u, k) => { const it = lines(u).find(l => at.get(l.id) === found[k][0]?.i); return !it || it.role === 'qualified' || !beside(ix, many ? u.part : question, lines(u).filter(l => l.role === 'answer').map(l => at.get(l.id)), at.get(it.id)) ? u : { ...u, passages: u.passages.map(p => ({ ...p, lines: p.lines.map(l => l === it ? { ...l, role: 'answer' } : l) })) }; }) };
  // a doubt that is about more than words, "5 kg fits two of these lines", chose its lines for that reason, and so did a reply of parts that found some of them. there
  // the likeliest line is marked and nothing else is touched
  const mark = () => ({ ...r, units: r.units.map((u, k) => { const L = lines(u); if (u.state !== 'partial' || L.some(l => l.role === 'answer')) return u; const it = found[k].map(x => L.find(l => at.get(l.id) === x.i && l.role !== 'heading')).find(Boolean) || L.find(l => l.role === 'other'); return !it ? u : { ...u, passages: u.passages.map(p => ({ ...p, lines: p.lines.map(l => l === it ? { ...l, role: 'answer' } : l) })) }; }) });
  // a reply that is short already loses nothing, and neither does one that was asked for more. a short one of several parts keeps each part's lines apart
  const brief = o.more || r.units.reduce((n, u) => n + lines(u).reduce((m, l) => m + l.text.length, 0), 0) < BRIEF;
  if (o.max || many && brief || r.units.some(u => u.state === 'none' && r.units.some(x => x.state === 'full')) || r.units.some(u => u.state !== 'full' && !wordy(u.why) || /more (?:lines|entries)/.test(u.cut || '')) || /not stated on this page/.test(r.text)) return mark();
  // nothing is in doubt but the end of a sentence that was too long to print: the place is the right one, and that it was clipped is what has to be said
  if (r.units.some(u => u.state === 'partial' && CLIPPED.test(u.cut || '') && !u.why.length && !u.missing.length)) return mark();
  // the first reader's lines stay as it gave them. of a long block that is new only the place that was found
  const told = new Map(); for (const F of found) for (const x of F) { const t = excerpt(ix, x); if (t) told.set(x.i, t); } // where the first reader gave another place of a long block than the ones that were found now, both are shown. the bare beginning of a page of data is no place
  for (const u of r.units) for (const l of lines(u)) if (l.role !== 'heading') {
    const i = at.get(l.id), x = found.flat().find(x => x.i === i), old = l.text.replace(/^… | …$/g, '').split(' … '), more = [x?.k, x?.also].filter(k => k && k.text.length < 600 && !old.some(t => t.includes(k.text))).map(k => k.text);
    if (told.has(i) && more.length) { if (l.text.length > 1500) continue; const both = pieces(ix.B[i].text, [...old, ...more]); if (both && both.length < 1800) { told.set(i, both); continue; } } told.set(i, l.text); }
  const P = r.units.map((u, k) => {
    const L = lines(u), F = found[k].filter((x, n) => !n || x.s > .35 * found[k][0].s), first = L.filter(l => l.role === 'other').slice(0, 3).map(l => at.get(l.id)), mine = L.filter(l => l.role === 'answer').map(l => at.get(l.id)); if (u.state === 'full') return { at: mine, u, keep: L.filter(l => l.role !== 'heading').map(l => at.get(l.id)) }; if (u.state === 'none' && !(F[0]?.s > .6)) return { u, at: [], keep: [] };
    const points = [...new Set([...mine.slice(0, 3), ...F.slice(0, POINTS).filter((x, n) => !n || x.s > .5 * F[0].s).map(x => x.i)])], keep = new Set([...points, ...F.map(x => x.i), ...first, ...L.filter(l => TIED.test(l.role)).map(l => at.get(l.id))]); const lead = F[0]?.i ?? points[0], limits = lead === undefined ? [] : plainCase(ix, many ? u.part : question, lead); for (const i of limits) keep.add(i); if (brief) for (const l of L) if (l.role !== 'heading') keep.add(at.get(l.id)); for (const i of points) for (const j of restOf(ix, i, kindOf(many ? u.part : question))) keep.add(j); for (const i of [...keep]) { const j = leadOf(ix.B, i); if (j >= 0) keep.add(j); if (ix.B[i].cells && ix.table.has(ix.B[i].table)) keep.add(ix.table.get(ix.B[i].table)); }
    return { u, at: points, limits, keep: [...keep] }; });
  // the likeliest place comes first, each place whole and in the order of the page. a place is what stands under one heading
  const first = new Map(), under = new Map(); P.forEach((p, k) => { const by = new Map(found[k].map((x, n) => [x.i, n * 2 + k])); for (const i of p.keep) { const h = ix.B[i].under ?? -1, n = Math.min(by.get(i) ?? 40, under.get(h) ?? 40); under.set(h, n); } }); for (const p of P) for (const i of p.keep) if (ix.B[i].id !== undefined) first.set(ix.B[i].id, under.get(ix.B[i].under ?? -1));
  const x = compose(doc, question, { ...o, cut: P.map(({ u, at: a, keep }) => { const of = [...new Set([...a, ...keep])].sort((m, n) => m - n), part = { ...made(ix, many ? u.part : question, { at: [...a].sort((m, n) => m - n), lines: new Map(of.map(i => [i, told.get(i) ?? line(ix.B[i])])), sure: u.state === 'full' }), text: u.part, first }; return { part: u.state === 'full' ? part : !a.length ? { ...part, state: 'none', doubts: u.why, gaps: u.missing } : { ...part, state: 'partial', doubts: u.why.length ? u.why : ['it is close to the question and may not settle it'], gaps: u.missing, asked: u.wanted, ...(CLIPPED.test(u.cut || '') ? { trimmed: u.cut.replace(/, --more$/, '') } : {}) } }; }) });
  if (x.exit !== 3) return r; const main = P.map(p => new Set([...p.at, ...(p.limits || [])].map(i => ix.B[i].id))); return { ...x, units: x.units.map((u, k) => ({ ...u, unsaid: r.units[k].unsaid, passages: u.passages.map(p => ({ ...p, lines: p.lines.map(l => main[k].has(l.id) && l.role !== 'heading' ? { ...l, role: 'answer' } : l.role === 'other' ? { ...l, role: 'context' } : l) })) })) };
}
// no sure answer is one that tells of the thing next to the one that was asked for, of the opposite, or nothing of the kind that was asked for
function warranted(doc, question, r) {
  if (r.exit !== 0 || r.units?.length !== 1) return r; const ix = indexOf(layerOf(doc).made[0] ||= layerOf(doc).get[0]()), at = new Map(ix.B.map((b, i) => [b.id, i]).filter(([id]) => id !== undefined)), L = answers(r, at), shown = r.units[0].passages.flatMap(p => p.lines).filter(l => at.has(l.id)).map(l => at.get(l.id)), none = unkind(ix, question, shown), word = unmet(ix, question, L, shown); const why = none || word ? `it does not mention ${none ? KIND_NAME[none] || none : word}` : nobody(ix, question, L) ? 'it does not mention who' : ofNeighbour(ix, question, L) ? 'it is said there of another thing than the one asked about' : against(question, L.map(i => [...(ix.B[i].path || []).slice(-1), ix.B[i].text].join('\n'))); return why ? unsure(r, why) : r;
}
// what a search with more room is not sure of is said where the first one was sure, too: its lines are added, and they do not go without its doubts. that it was
// cut short is no doubt about the answer
export function doubted(r, wide) {
  // a part that only the search with more room has a passage for is not one that nothing on the page answers
  if (wide?.units?.length === r.units?.length && r.exit !== 1 && wide.exit !== 1) r.units.forEach((u, k) => { if (u.state !== 'none' || wide.units[k].state === 'none') return; const said = `nothing on the page answers for “${u.part.replace(/\?$/, '')}”`, i = r.text.lastIndexOf(said), found = 'only a search with more room found a passage for it'; if (i < 0) return;
    const z = i + said.length, rest = r.text.slice(z).replace(/^, no mention of [^;\]]*/, ''); r = { ...r, text: `${r.text.slice(0, i)}only a search with more room found a passage${said.slice('nothing on the page answers'.length)}${rest}`, units: r.units.map((x, j) => j === k ? { ...x, state: 'partial', missing: [], why: [...new Set([found, ...(wide.units[k].why || [])])] } : x) }; });
  if (!wide?.units || !r.units?.length || r.exit === 1 || wide.exit === 0) return r; const same = wide.units.length === r.units.length, of = u => [...(u.missing?.length ? [NOT + [...new Set(u.missing)].join(', ')] : []), ...(u.why || [])], none = 'it found no passage for it';
  const all = wide.exit === 1 ? r.units.map(() => [none]) : same ? wide.units.map(u => u.state === 'none' ? [none] : of(u)) : r.units.map(() => wide.units.flatMap(of)), plain = y => y === none || y === CLOSE || y.startsWith(NOT) || y.endsWith(BUT);
  // where the first one was not sure either it has told which words it lacks, and only a doubt of another kind is new
  const fresh = r.units.map((u, k) => u.state === 'none' ? [] : [...new Set(all[k])].filter(y => u.state === 'full' || !(u.why?.length || u.missing?.length) || !plain(y) && !(u.why || []).includes(y)));
  if (!fresh.some(L => L.length)) return r; const said = fresh.map((L, k) => L.length ? `UNCERTAIN${r.units.length > 1 ? ` for “${r.units[k].part.replace(/\?$/, '')}”` : ''}: a search with more room was not sure. ${L.join(', ')}` : '').filter(Boolean).join('; ');
  return { ...r, exit: 3, status: r.exit === 0 ? 'uncertain' : r.status, text: r.exit === 3 && /\n\[[^\n]*\]$/.test(r.text) ? r.text.replace(/\]$/, `; ${said}]`) : `${r.text}\n[${said}]`, units: r.units.map((u, k) => fresh[k].length ? { ...u, state: u.state === 'full' ? 'partial' : u.state, why: [...(u.why || []), ...fresh[k]] } : u) };
}
// inside, the likeliest line of a doubt has the mark of an answer. whoever gets the reply is told that it is only the closest one
export function answer(doc, question, o) {
  const r = replied(doc, question, o); return r.exit !== 3 || !r.units ? r : { ...r, units: r.units.map(u => u.state === 'full' ? u : { ...u, passages: u.passages.map(p => ({ ...p, lines: p.lines.map(l => l.role === 'answer' ? { ...l, role: 'closest' } : l) })) }) };
}
function replied(doc, question, o) {
  // --more is about the reply that was given without it, so that one is made first, with room for all it had to say
  const { more, ...plain } = o || {}, less_ = more ? { ...plain, cap: READ_ON } : o, made_ = o => { let r = withTurns(doc, question, surely(doc, question, o), o); r = squared(doc, question, followed(doc, roomy(doc, question, r, o), question, o)); const told = owned(doc, question, warranted(doc, question, r)); r = pointed(doc, question, told, o); return tied(itself(doc, question, r === told ? r : { ...(r.exit === 3 ? squared(doc, question, r) : r), ...(told.why ? { why: told.why } : {}) })); };
  // the search with more room is made without --max: what it finds and what it doubts are held against the limit after that
  let r = made_(less_), wide = more ? made_({ ...plain, max: undefined, more }) : null; if (more && r.exit === 1) { r = plain.max ? made_(o) : wide; if (!plain.max) wide = null; }
  if (more) r = further(doc, doubted(r, wide), { print: (d, B, lines) => print(d, [{ g: { ix: { B }, lines } }]), wider: wide, max: plain.max }); r = squared(doc, question, r); if (!r.units || r.exit === 1) return r; const at = new Map(doc.blocks.map((b, i) => [b.id, i])), notes = [...new Set(r.units.flatMap(u => u.passages.flatMap(p => p.lines)).filter(l => l.role === 'answer' && at.has(l.id)).map(l => shared(doc.blocks, at.get(l.id), question)).filter(Boolean))].slice(0, 2); if (!notes.length) return r;
  return { ...r, text: /\n\[[A-Z][^\n]*\]$/.test(r.text) ? r.text.replace(/\]$/, `; ${notes.join('; ')}]`) : `${r.text}\n[${notes.join('; ')}]`, units: r.units.map((u, k) => k ? u : { ...u, unsaid: u.unsaid || [], notes }) };
}
// the thing in the question has to be the thing in the answer. where every line that was taken for the answer stands with another thing of the
// page, another row, another part, a tile that leads elsewhere, the question is read once more without what belongs to those
// where the search found nothing: a place that has a name of its own for it, a declaration, the row of an option, a heading that tells the
// same trouble. it is shown as what it is
function named_(doc, question, r, o) {
  if (!r.units?.length) { if (r.exit !== 1 || !r.units) return r; } const ix = indexOf(layerOf(doc).made[0] ||= layerOf(doc).get[0]()); if (r.exit === 0) {
    const at = new Map(ix.B.map((b, i) => [b.id, i]).filter(([id]) => id !== undefined)), L = [...new Set(r.units.flatMap(u => u.passages.flatMap(p => p.lines)).filter(l => at.has(l.id)).map(l => at.get(l.id)))].filter(i => ix.B[i].kind !== 'h'), all_ = forAll(ix, question, L) || moved(ix, question, L); if (all_ && L.length) return compose(doc, question, { ...o, cut: [{ part: made(ix, question, { at: [...L, ...all_.keys()].sort((a, b) => a - b), lines: new Map([...L.map(i => [i, line(ix.B[i])]), ...all_].sort((a, b) => a[0] - b[0])), sure: false, doubt: forAll(ix, question, L) ? 'everybody pays a further sum, it stands with it' : 'another line of the page moves it, both are shown' }) }] });
    const wide = tooWide(ix, question, L) || unmeasured(ix, question, L) || strained(ix, question, answers(r, at)); if (wide) return unsure(r, wide); // the row for adults is no answer about a girl of 12, where the row below it says "under 18"
    const old = L.length && !L.some(i => /\d/.test(ix.B[i].text)) && agesOf(ix, question); if (old && !old.at.some(i => L.includes(i))) return compose(doc, question, { ...o, cut: [{ part: made(ix, question, { ...old, at: [...L, ...old.at].sort((a, b) => a - b), lines: new Map([...L.map(i => [i, line(ix.B[i])]), ...old.lines].sort((a, b) => a[0] - b[0])) }) }] });
    const own = L.length && L.every(i => ix.B[i].table !== undefined) && fits(ix, question); if (own && own.at.every(i => ix.B[i].table === ix.B[L[0]].table) && !own.at.some(i => L.includes(i))) return compose(doc, question, { ...o, cut: [{ part: made(ix, question, own) }] });
    const x = r.units.length === 1 && !ix.B.some(b => b.by) ? fuller(ix, question, L, new Set([...(aside(ix, doc, question) || []), ...(subject(ix, doc, question)?.foreign.keys() || [])])) : null; if (!x) return r; const lines = new Map([...L, x.i].map(i => [i, line(ix.B[i])])); return compose(doc, question, { ...o, cut: [{ part: made(ix, question, { at: [x.i, ...L.slice(0, 3)], lines, sure: true }) }] }); }
  const ids = new Set(r.units.flatMap(u => u.passages.flatMap(p => p.lines)).map(l => l.id)), fresh = x => x && x.at.some(i => !ids.has(ix.B[i].id));
  if (r.exit === 3 && !o.more && r.units.length === 1 && !BROAD.test(question) &&
      !linesIn(r.units[0]).some(l => ['qualified', 'footnote', 'denied', 'corrected'].includes(l.role))) {
    const match = repeatedSection(ix, question);
    if (match && !fresh(match)) return compose(doc, question, { ...o, cut: [{ part: made(ix, question, match) }] });
  }
  const p = [signature, ...(r.exit === 1 ? [attributedPost, entries, fits, dayOff, offDate, agesOf, crossing, elseThere] : []), trouble].map(f => f(ix, question, doc)).find(fresh); if (!p || r.exit === 3 && !p.sure && !(p.part >= .6)) return r.exit === 3 && r.units.length === 1 && new Set(ix.B.map(b => b.by?.author).filter(Boolean)).size < 2 ? added(doc, question, r, o, ix) : r; const one = compose(doc, question, { ...o, cut: [{ part: made(ix, question, p) }] }); return one.exit === 3 && one.units.length === 1 ? added(doc, question, one, o, ix) : one;
}
const bare = new WeakMap(), words = (doc, q) => { if (WHEN.test(q)) return doc; let d = bare.get(doc); if (!d) { const F = furniture(doc.blocks); bare.set(doc, d = F.size ? { ...doc, full: indexOf(layerOf(doc).made[0] ||= layerOf(doc).get[0]()).N, blocks: arrange(doc.blocks, (b, i) => !F.has(i)) } : doc); } return d; };
// who wrote when, and how often, stands in the lines that are left out for every other question
const WHEN = /(?<!\p{L})(?:when|what (?:day|date|time)|how (?:many|long ago|old)|date|dates|joined|posts?|kdy|kolik|datum|wann|wie viele|quand|combien|cuándo|cuántos)(?!\p{L})/iu;
// the page without some of its blocks, and the lines that a reply gives as the answer
const less = (doc, ix, out) => { const ids = new Set([...out].map(i => ix.B[i].id)); return { ...doc, bound: true, full: ix.N, blocks: arrange(doc.blocks, b => !ids.has(b.id)) }; }, answers = (r, ids) => r.units.flatMap(u => u.passages.flatMap(p => p.lines)).filter(l => l.role === 'answer' && ids.has(l.id)).map(l => ids.get(l.id));
// "not found" with the reason, in the words that are printed and in the fields that a program reads
const told_ = (r, why) => ({ ...r, text: r.text.replace(/^(NOT FOUND on .*?(?:page without a title|"))\./, `$1. ${why[0].toUpperCase()}${why.slice(1)}.`), units: (r.units || []).map((u, k) => k ? u : { ...u, why: [...(u.why || []), why] }) });
// a code that the list of codes on the page does not have. a line about it elsewhere is shown, and so is one about "any other code"
function unlisted(doc, question, o, ix, u) {
  const { B } = ix, has = `the page lists ${u.names.length < 9 ? u.names.join(', ') : `${u.names.length} of them`}, and no ${u.what} ${u.id}`, drop = keep => ({ ...doc, bound: true, full: ix.N, blocks: arrange(doc.blocks, keep) }), ids = new Set([...u.own].map(i => B[i].id)), id = wordsOf(u.id);
  const r = bound(drop(b => !ids.has(b.id)), question, o), at = new Map(B.map((b, i) => [b.id, i])); if (!r.units) return r; if (r.exit !== 1 && r.units.some(x => x.passages.some(p => p.lines.some(l => at.has(l.id) && id.every(w => ix.bag(at.get(l.id)).has(w)))))) return unsure(r, has);
  const rest = B.map((b, i) => i).filter(i => !u.own.has(i) && B[i].text && B[i].kind !== 'h' && !B[i].edge && !B[i].hidden && B[i].text.length < 400 && OTHERS.test(B[i].text)); if (rest.length && rest.length < 3) return compose(doc, question, { ...o, cut: [{ part: made(ix, question, { at: rest, lines: new Map(rest.map(i => [i, line(B[i])])), sure: false, doubt: `${has}. this is said of the others` }) }] });
  const none = r.exit === 1 ? r : reply(drop(b => b.kind === 'h'), question, o); return none.exit === 1 ? told_(none, has) : unsure(r, has);
}
const OTHERS = /(?<!\p{L})(?:(?:any|all|every) others?|anything else|everything else|other (?:codes?|numbers?|errors?|values?|status(?:es)?|lines?)|(?:všechny |každ[ýáé] )?(?:ostatní|jin[ýáé])|alle anderen|jede[rs]? andere|sonstige|(?:tout|tous|toute) autres?|cualquier otr[oa]|los demás)(?!\p{L})/iu;
function bound(doc, question, o) {
  const all = doc; doc = words(doc, question); { const ix = indexOf(layerOf(doc).made[0] ||= layerOf(doc).get[0]()), own = aside(ix, doc, question); if (own) { const ids = new Set([...own].map(i => ix.B[i].id)); doc = { ...doc, full: ix.N, blocks: arrange(doc.blocks, b => !ids.has(b.id)) }; doc.beside = own.size; } else if (!doc.bound) { const u = uncoded(ix, doc, question); if (u) return unlisted(doc, question, o, ix, u); } } let r = reply(doc, question, o); if (r.exit === 1 && doc !== all) { const F = furniture(all.blocks), ids = new Set([...F].map(i => all.blocks[i].id)), wide = reply(all, question, o); if (wide.exit !== 1 && wide.units.some(u => u.passages.some(p => p.lines.some(l => l.role !== 'heading' && !ids.has(l.id))))) r = unsure(wide, 'it is close to the question and may not settle it'); } if (!r.units) return r; const ix = indexOf(layerOf(doc).made[0] ||= layerOf(doc).get[0]()), s = subject(ix, doc, question); if (r.exit === 0) { const ids = new Map(ix.B.map((b, i) => [b.id, i])), other = tileOf(ix, doc, question, answers(r, ids)); if (other) return unsure(r, `it is said of “${short(other)}”, which has a page of its own`); const more = strays(ix, doc, question, answers(r, ids)); if (more) { const own = reply(less(doc, ix, more), question, o); if (own.exit === 0) r = own; } } if (!s?.foreign.size && !s?.picks.some(p => p.kind === 'row')) return r;
  const at = new Map(ix.B.map((b, i) => [b.id, i]).filter(([id]) => id !== undefined)), taken = x => x.units.flatMap(u => u.passages.flatMap(p => p.lines)).filter(l => (l.role === 'answer' || l.role === 'other') && at.has(l.id)).map(l => at.get(l.id)).filter((i, n, L) => !ix.B[i].head && (ix.B[i].kind !== 'h' || L.every(j => ix.B[j].kind === 'h'))), astray = L => L.length > 0 && L.every(i => s.foreign.has(i)), A = taken(r);
  // a code or a number that a row is named by: an answer that has neither that row nor that number is about something else
  const key = s.picks.find(p => p.kind === 'row' && [...p.M].some(w => /\d/.test(w))), id = key && [...key.M].filter(w => /\d/.test(w)), missed = key && A.length > 0 && !A.some(i => key.it.own.has(i) || id.some(w => ix.bag(i).has(w)));
  if (!astray(A) && !missed) { // the thing itself answers for sure, and the lines of the others beside it are not needed
    if (r.exit !== 0 || !A.some(i => s.foreign.has(i))) return r; const own = reply(less(doc, ix, s.foreign.keys()), question, o); return own.exit === 0 ? own : r; }
  const again = reply(less(doc, ix, s.foreign.keys()), question, o), B = ix.B;
  const p = key || s.picks.toSorted((a, b) => a.it.own.size - b.it.own.size)[0], others = [...new Set(A.map(i => s.foreign.get(i)?.y.name).filter(Boolean))].slice(0, 2), whose_ = others.length ? `what fits the words is said of ${JOIN(others.map(n => `“${short(n)}”`), 'and')}, not of “${short(p.it.name)}”` : '', tell = (x, one) => one ? told_(x, whose_) : unsure(x, whose_);
  const hit = again.exit !== 1 && taken(again); if (hit && (!key || hit.some(i => key.it.own.has(i) || id.some(w => ix.bag(i).has(w))))) return again;
  // the entry of that code is what the page has to say of it, in whatever words the question was put
  const lines = new Map(), put = i => lines.set(i, line(B[i])), kind = kindOf(question); if (key) { const row = key.it.at, h = ix.table.get(B[row].table); if (h !== undefined) put(h); put(row); const full = !kind || kind === 'reason' || gives(kind, B[row].text); return compose(doc, question, { ...o, cut: [{ part: made(ix, question, { at: [row], lines, sure: full, doubt: `the entry for ${id.join(', ')} does not give ${KIND_NAME[kind] || 'what was asked for'}` }) }] }); }
  // a yes or no may stand there in other words, and what a page says of one thing is short: then these are its lines, for the reader to judge
  const mine = [...p.it.own].filter(i => i !== p.it.at && !s.foreign.has(i) && B[i].kind !== 'h' && B[i].kind !== 'button' && B[i].kind !== 'option' && !B[i].edge && !B[i].hidden && B[i].text && !(p.kind === 'page' && i < p.it.at)).sort((a, b) => a - b), size = mine.reduce((n, i) => n + B[i].text.length, 0);
  if (POLAR.test(question) && mine.length && size < 900) { for (const i of mine) put(i); return compose(doc, question, { ...o, cut: [{ part: made(ix, question, { at: mine, lines, sure: false, doubt: `${whose_}. these are its own lines` }) }] }); }
  return whose_ ? again.exit === 1 ? tell(again, true) : tell(again) : again;
}
// a short page that has nothing in the words of the question. where the reader has a reason to say that it is not there, that stands
const listed = (doc, question, r, o) => {
  if (r.units?.length !== 1 || r.units[0].plans || wants(question, doc)) return r; const ix = indexOf(layerOf(doc).made[0] ||= layerOf(doc).get[0]()), x = listing(ix, question, t => spheresOf(t, ix.doc.tongue || 'en')); if (!x || r.exit !== 1 && !x.sure) return r;
  const has = new Set(r.units.flatMap(u => u.passages.flatMap(p => p.lines)).map(l => l.id)); if (r.exit !== 1 && x.at.every(i => has.has(ix.B[i].id))) return r; if (r.exit === 0 && !x.at.some(i => has.has(ix.B[i].id)) && !x.items.some(i => has.has(ix.B[i].id))) return r;
  return compose(doc, question, { ...o, cut: [{ part: made(ix, question, { at: x.at, lines: new Map(x.items.map(i => [i, line(ix.B[i])])), sure: x.sure, doubt: `this is what stands under “${short(x.name)}”` }) }] });
};
const PLAINLY = /^NOT FOUND on [^\n]*\.(?: No mention of: [^\n]*\.| No passage matches the question\.)(?=\n|$)/;
function otherwise(doc, question, r, o) {
  if (r.exit !== 1 || r.units?.length !== 1 || r.units[0].why?.some(w => !/^it does not mention /.test(w)) || !PLAINLY.test(r.text)) return r; const ix = indexOf(layerOf(doc).made[0] ||= layerOf(doc).get[0]()); if (ix.N >= FEW || ix.B.some(b => b.by) || coded(question).some(w => !ix.B.some(b => b.text.toLowerCase().includes(w.toLowerCase())))) return r;
  const x = nearest(ix, question, new Set([...(aside(ix, doc, question) || []), ...(subject(ix, doc, question)?.foreign.keys() || [])])); if (!x) return r;
  // where a heading names the very thing and tells nothing of it, what stands under another heading is about something else
  const by = /^\W*how\s+(\p{L}+)/iu.exec(question)?.[1], T = termsOf(ix, question).filter(t => !t.kind && t.n && t.word !== by), names = s => { const W = new Set(wordsOf(s || '')); return T.every(t => degree(t, w => W.has(w)) >= .55); }; if (T.length && ix.B.some(b => b.kind === 'h' && names(b.text)) && !x.at.every(i => names(ix.B[i].path.at(-1)))) return r;
  return compose(doc, question, { ...o, cut: [{ part: { ...made(ix, question, { ...x, gaps: (r.units[0].missing || []).filter(w => { const t = termsOf(ix, question).find(t => t.word === w); return !t || !x.at.some(i => degree(t, y => ix.bag(i).has(y)) >= .55); }) }), asked: r.units[0].missing } }] });
}
// an answer that is only the name of another page, or says where to look. the page is read once more without such lines, for a list of contents
// often stands above the very thing. where nothing else tells it, the one line that leads there is shown, and that it leads there. what a
// picture is described with goes by the place of the line above it, and is no name
function led(doc, question, r, o) {
  if (r.exit !== 0 || !r.units?.length || wants(question, doc)) return r; const ix = indexOf(layerOf(doc).made[0] ||= layerOf(doc).get[0]()), at = new Map(ix.B.map((b, i) => [b.id, i]).filter(([id]) => id !== undefined)), told = u => u.passages.some(p => p.lines.some(l => l.role === 'answer' && (l.from || 'text') !== 'text')), found = r.units.map(u => { const L = answers({ units: [u] }, at); return u.state === 'full' && L.length && !told(u) ? pointing(ix, r.units.length > 1 && u.part || question, L) : null; }), k = found.findIndex(Boolean); if (k < 0 || r.units.some(u => u.plans || u.position)) return r;
  if (r.units.length > 1) return unsure(r, `“${r.units[k].part.replace(/\?$/, '')}”: ${found[k].why}`);
  const x = found[0], drop = new Set([...x.at, ...ix.B.map((b, i) => i).filter(i => ix.B[i].link > .9 && pointer(ix, question, i) && !x.at.includes(i) && ix.B[i].text.length < 90)]), again = bound(less(doc, ix, drop), question, o); if (again.exit === 0) { const own = answers(again, at); if (own.length && !pointing(ix, question, own)) return again; }
  const part = made(ix, question, { at: x.at.slice(0, 3), lines: new Map(x.at.slice(0, 3).map(i => [i, line(ix.B[i])])), sure: false, doubt: x.why }); return compose(doc, question, { ...o, cut: [{ part }] });
}
// a question in parts, one of which found nothing, on a page with little text: all of that text is shown, for it costs less than a second call.
// for every unsure answer on a short page it would be an eighth more to read, and it brought nothing but this
const ROOM = 1200;
function roomy(doc, question, r, o) {
  if (r.exit !== 3 || r.units.length < 2 || !r.units.some(u => u.state === 'none') || r.units.some(u => u.plans || u.unsaid?.length) || /not stated on this page/.test(r.text) || /[.!]\s+\p{Lu}/u.test(question)) return r; const ix = indexOf(layerOf(doc).made[0] ||= layerOf(doc).get[0]()), other = new Set([...(around(ix, doc) || []), ...(subject(ix, doc, question)?.foreign.keys() || [])]), M = ix.B.map((b, i) => i).filter(i => { const b = ix.B[i]; return b.text && !other.has(i) && !b.hidden && !b.edge && !b.data && !/^(?:h|button|option)$/.test(b.kind); }); if (!M.length || M.reduce((n, i) => n + ix.B[i].text.length, 0) > ROOM) return r;
  const at = new Map(ix.B.map((b, i) => [b.id, i])), own = answers(r, at), had = r.units.flatMap(u => u.passages.flatMap(p => p.lines)); if (!own.length || own.length >= M.length || had.some(l => l.role !== 'heading' && !M.includes(at.get(l.id)))) return r; const none = r.units.filter(u => u.state === 'none').map(u => `“${u.part}”`);
  const x = compose(doc, question, { ...o, cut: [{ part: made(ix, question, { at: [...new Set(own)].sort((a, b) => a - b), lines: new Map(M.map(i => [i, line(ix.B[i])])), sure: false, gaps: [...new Set(r.units.flatMap(u => u.missing || []))], doubt: `no passage matched for ${JOIN(none, 'and')}. the page is short, and this is all of it${other.size ? ' on this matter' : ''}` }) }] });
  // a part that was answered stays answered, for whoever reads the parts and not the text
  return !r.units.some(u => u.state === 'full') ? x : { ...x, units: r.units.map(u => u.state !== 'none' ? u : { ...u, passages: x.units[0].passages.map(p => ({ ...p, lines: p.lines.filter(l => !had.some(h => h.id === l.id)).map(l => l.role === 'heading' ? l : { ...l, role: 'context' }) })).filter(p => p.lines.length) }) };
}
// an unsure answer with the one place on the page that has a word it lacks
function added(doc, question, r, o, ix) {
  const [u] = r.units, at = new Map(ix.B.map((b, i) => [b.id, i]).filter(([id]) => id !== undefined)), L = u.passages.flatMap(p => p.lines).filter(l => at.has(l.id)); if (!L.length || L.length !== u.passages.flatMap(p => p.lines).length) return r; const given = L.map(l => at.get(l.id)), skip = new Set([...(aside(ix, doc, question) || []), ...(subject(ix, doc, question)?.foreign.keys() || [])]), rule = f => { const y = f(ix, question); return y && !given.some(k => y.at.includes(k)) && !y.at.some(k => skip.has(k)) ? { ...y, why: y.doubt } : null; }, x = earlier(ix, question, given) || rule(offDate) || rule(agesOf) || u.missing?.length && lacking(ix, question, u.missing, given, skip) || nearer(ix, question, given, skip); if (!x || x.at.some(ofAnother(ix, doc, question))) return r;
  const lines = new Map([...L.map(l => [at.get(l.id), l.text]), ...x.lines].sort((a, b) => a[0] - b[0])), own = L.filter(l => l.role === 'answer').map(l => at.get(l.id)); return compose(doc, question, { ...o, cut: [{ part: { ...made(ix, question, { at: [...new Set([...own, ...x.at])].sort((a, b) => a - b), lines, sure: false, gaps: (u.missing || []).filter(w => w !== x.word), doubt: [...u.why.filter(w => !/^it (?:does not mention|has )/.test(w)), x.why || `“${x.word}” stands in another place than the rest`].join('; ') }), asked: u.missing } }] });
}
const OPEN = /(?<!\p{L})(?:open|closed|shut|otevřen\p{L}*|zavřen\p{L}*|geöffnet|geschlossen|offen|ouvert\p{L}*|fermé\p{L}*|abiert\p{L}*|cerrad\p{L}*)(?!\p{L})/iu;
const POLAR = /^\W*(?:is|are|was|were|do|does|did|can|could|may|must|should|will|would|has|have|je|jsou|byl\p{L}*|má|mají|mohu|můžu|může|lze|dá se|umí|ist|sind|hat|haben|kann|darf|est-ce|peut-on|a-t-|es|está|tiene|hay|puede)(?!\p{L})/iu;
function settled(doc, question, { scope, lost, ...o } = {}) {
  // the careful reader puts what the page says of itself in one line at its top. here that is done before any line is counted by its place
  if (doc.desc && !doc.blocks.some(b => b.text === doc.desc)) doc.blocks.unshift({ kind: 'p', text: doc.desc, path: [], main: true }); question = usage(question) || spelled(question) || question; question = asWritten(doc, question);
  if (!scope) doc = own(doc, question);
  if (lost) return unsure(reply(doc, question, o), 'the link names a place that this page does not have, so this is from anywhere on it');
  if (!scope) return otherwise(doc, question, listed(doc, question, named_(doc, question, led(doc, question, bound(doc, question, o), o), o), o), o);
  // the careful reader knows what the headings above a place say of it, so it is asked about the place and not about a page made of it
  const inside = new Set(scope), heard = x => careful(doc, question, { scope, ...x }), first = heard({}); if (first.exit === 0 || first.scope === 'page' && first.exit === 3) return o.max ? heard(o) : first;
  const here = reply({ ...doc, desc: '', data: [], media: (doc.media || []).filter(m => inside.has(m.at)), blocks: arrange(doc.page, (b, i) => inside.has(i)) }, question, o, first.scope === 'section' ? heard : null); if (here.exit !== 1) return { ...here, scope: 'section' };
  const far = reply(own(doc, question), question, o); return { ...unsure(far, 'it stands outside the part of the page that was asked about'), scope: far.exit === 1 ? 'section' : 'page' };
}
