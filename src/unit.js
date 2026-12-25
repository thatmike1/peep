// the evidence unit: a statement together with everything the page says that changes what it means. it is built from the page
// alone, without looking at the question, so every way of printing an answer can share it. a unit knows its statement, where it
// stands, and what belongs to it: a line that announces it, a correction, a condition, an exception, a footnote.
import { sentences, together, WORD, stem } from './lex.js';
import { spotOf } from './page.js';

// a sentence that cannot be read without the one before it
export const LEANS = /^\W*(?:it|its|this|that|these|those|they|them|their|he|she|we|such|otherwise|if (?:this|so|not|it|they|you do)|in (?:this|that|such|these) cases?|then|here|for (?:this|that)|(?:default|maximum|minimum)(?:s|ed)?(?= (?:is|are|to|value)\b|:)|the (?:latter|former|same|above|reasons?|causes?|aim|purpose|result|default|maximum|minimum|limit|value|price|cost|fee|exceptions?|rest|others?|remaining|total)(?! (?:limit|size|of the|for the|weight|price|\p{L}+ (?:limit|size)))|also|to (?:this|do (?:this|so|that))|doing (?:so|this|that)|both|neither|either way|however|but|except|excluding|unless|only|although|though|yet|instead|provided|as long as|subject to|not (?:valid|applicable|available|included|for|on|in|during)|excludes?|applies|does not|toto|tato|tento|tyto|tím|tím to|to|ten|ta|v tom|však|ale|avšak|pouze|jen|kromě|s výjimkou|neplatí|jinak|pokud)(?![\p{L}])/iu;
// "on weekends it costs", "the new opening time is": the sentence opens with something else and still speaks of what came before
const OPENS = /^\W*(?:(?:on|in|at|during|from|between|after|before|for|until|till|outside|every|with|without|of|v|ve|na|od|do|během|po|před|při|o)\s+(?:[^\s,]+\s+){0,5}?[^\s,]+,?\s+)(?:it|they|this|these|that|those|you|ho|ji|je|to|the (?:fee|price|cost|rate|charge|limit|time|rule|offer|same))(?!\p{L})/iu;
const RENEWS = /^\W*(?:(?:the|its|their|our)\s+)?(?:new|current|updated|revised|corrected|actual|present|nov[áéý]|současn[áéý]|aktuální|opraven[áéý])\s+\p{L}/iu, ELSE = /(?<!\p{L})(?:otherwise|instead|either|as well|in that case|jinak|místo toho|rovněž)(?!\p{L})/iu;
export const leans = s => LEANS.test(s) || OPENS.test(s) || (RENEWS.test(s) && /\d/.test(s)) || (s.length < 200 && ELSE.test(s));
// what is said here is not so, or not any more: a figure in it answers nothing
export const LAPSED = /(?<!\p{L})(?:no longer|not any ?more|used to|formerly|previously|originally|until (?:recently|\d{4}|last)|was (?:once|then)|up to (?:last|\d{4})|už ne\p{L}+|již ne\p{L}+|dříve|původně)(?!\p{L})/iu;
// a label that says the thing is not the real one
export const MOCK = /(?<!\p{L})(?:sample|specimen|placeholder|dummy|mock-?up|demo|draft|illustrat\p{L}+|hypothetical|fictional|fictitious|imaginary|made[- ]up|for (?:example|illustration)|example(?:s)? only|not (?:real|actual|current|valid|in force)|out ?dated|obsolete|superseded|withdrawn|expired|previous|former|historical|archived?|old|ukázk\p{L}*|vzor(?:ov\p{L}+)?|příklad\p{L}*|návrh\p{L}*|neplatn\p{L}+|zastaral\p{L}+|smyšlen\p{L}+)(?!\p{L})/iu;
// a heading over what was so once
export const STALE = /(?<!\p{L})(?:archived?|superseded|withdrawn|obsolete|out ?dated|expired|former|previous|historical|legacy|old(?= (?:price|rate|fee|tariff|version|charge)s?\b)|(?:last|past) (?:year|season)(?:['’]s)?|archivní\p{L}*|archiv[uy]?|předchozí|minul\p{L}*|staré? (?:cen|sazb)\p{L}*)(?!\p{L})/iu;
// it narrows, conditions, forbids or takes back
const TURNS = /(?<!\p{L})(?:not|no|never|cannot|only|except|exception|excluding|excludes?|excluded|unless|until|must|required?|requires|have to|has to|need(?:s|ed)?|provided|as long as|subject to|limited|limit|does not apply|don['’]t|doesn['’]t|isn['’]t|aren['’]t|can['’]t|won['’]t|valid|void|if|when|during|before|after|within|at least|at most|instead|however|otherwise|removed|replaced|changed|ended|expired|cancelled|closed|charged?|fee|extra|longer|ne\p{L}+|není|pouze|jen|kromě|výjimk\p{L}*|musí|nutné|pokud|do|od)(?!\p{L})/iu;
// "correction:", "this is no longer true"
export const TAKES_BACK = /^\W*(?:corrections?|errat(?:um|a)|update|updated|edit(?:ed)?|retraction|oprava|aktualizace)\b\s*(?:\([^)]*\)|\d[\d./-]*)?\s*[:–—-]|(?<!\p{L})(?:(?:is|are|was|were|be) (?:no longer|not|un)\s?(?:true|valid|correct|accurate|current|the case|up to date)|no longer (?:true|valid|applies|apply|correct|holds|the case)|(?:is|are|was|were) (?:false|wrong|incorrect|outdated|obsolete|a (?:myth|misconception|mistake)|untrue)|(?:již|už) neplatí|není pravda|je nepravd\p{L}*)(?!\p{L})/iu;
// it says something about the text that follows
const AHEAD = /(?<!\p{L})(?:following|next|below|as follows|here(?:'s| is| are)|následující\p{L}*|níže)(?!\p{L})/iu;
const DENIES = /(?<!\p{L})(?:false|untrue|incorrect|wrong|not true|myths?|misconceptions?|outdated|obsolete|no longer|not valid|rumou?rs?|never|must not|do not|don['’]t|not allowed|prohibited|forbidden|nepravd\p{L}*|neplatí|mýt\p{L}*|zakázáno)(?!\p{L})/iu;
// a heading for what does not fit the rule above it
const APART = /^\W*(?:the )?(?:important |some |other |known )?(?:exceptions?|exclusions?|restrictions?|limitations?|conditions?|caveats?|requirements|corrections?|errat(?:a|um)|important(?: notes?)?|please note|notes?|warnings?|fine print|small print|terms(?: and conditions)?|výjimk[ay]|omezení|podmínky|upozornění|opravy?|pozor)(?:\s+(?:to|and|&|a)\s+[\p{L} ]{3,30})?\W*$/iu;
// "this permission does not apply during ...", a few lines further down
const POINTS = /^\W*(?:this|these|those|such|the (?:above|same)|tat[oy]|tento|tyto|toto)\s+\p{L}{3,}/iu;
const MARK = /(?:(?<=[\p{L}\p{N}).,%€$£”"’'])|^)(\*{1,4}|[†‡§¹²³⁴⁵⁶⁷⁸⁹]+)(?=$|[\s|.,;:)])/gu;
// a digit or a letter set small behind a figure or a word: "€15 1", "Forever2", "£45 (a)". it is taken for a mark only where a line begins
// with the same one. "3 m2" is a measure
const LITTLE = /(?<=(?:\p{Sc}\s?\d[\d.,]*|\d\s?\p{Sc})) \^?(\d{1,2})(?=$|[\s|.,;:)])|(?<=\p{L}{2}|[%”")])\^?(\d{1,2})(?=$|[\s|.,;:)])|(?<=\S)\s?(\(\p{Ll}\)|\[(?:\d{1,2}|\p{Ll})\])(?=$|[\s|.,;:)])/gu, POWER = /(?<!\p{L})(?:mm|cm|dm|km|m|ft|in|yd|mi|μm|nm)$/iu;
const littles = t => { const out = new Set(); for (const m of t.matchAll(LITTLE)) { const k = m[1] || m[2] || m[3]; if (m[2] && /^[23]$/.test(k) && POWER.test(t.slice(0, m.index))) continue; out.add(k); } return out; };
const noted = (b, k) => b.kind !== 'h' && b.kind !== 'tr' && b.kind !== 'pre' && b.text.length < 700 && (/^\d/.test(k) ? new RegExp(`^(?:${k}[.)]?|\\[${k}\\]|\\(${k}\\))\\s+[\\p{Lu}“"(]`, 'u').test(b.text) : b.text.startsWith(k + ' '));
const CITES = /^\W*↑|\b(?:doi|isbn|retrieved|archived from|et al|pp?\.\s?\d|vol\.|dostupné|cit\. \d)\b/i;

const fragment = b => b.kind !== 'pre' && b.text.length < 90 && !/[.!?…:]["”’')\]]*$/.test(b.text);
const plain = b => b && b.kind !== 'h' && b.kind !== 'tr' && b.kind !== 'pre';
// may what stands in block j be read together with block i, the one before it?
export function joined(B, i, j) {
  const a = B[i], b = B[j]; if (!a || !b || a.under !== b.under && b.under !== a.at || b.kind === 'h') return false;
  if (a.table && a.table === b.table) return false;
  if (/:\W*$/.test(a.text) || a.kind === 'dt' || a.kind === 'summary' || a.asks) return true;
  if (b.kind === 'pre' && !b.prose || a.kind === 'pre' && !a.prose) return true;
  if (leans(sentences(b.text)[0] || '')) return true;
  // pieces of one card: a name, a price, a few words. items of one list stand each for themselves
  if (a.list && a.list === b.list) return false;
  if (b.parent === i) return true;
  return fragment(a) || fragment(b);
}

const BLANKET = /(?<!\p{L})(?:all|every|everyone|everything|any|each|always|never|no|none|free|vš(?:echn\p{L}*|ichni)|každ\p{L}*|vždy|zdarma)(?!\p{L})/iu, AMOUNT = /[$€£¥]\s?\d|\d\s?(?:%|€|£|\$|Kč|USD|EUR|GBP)(?!\p{L})/u, DENIED = /(?<!\p{L})(?:no|not|never|cannot|except|excluded|only|unless|ne(?:lze|smí|platí|ní)|pouze|jen|kromě)(?!\p{L})/iu;
// a price, a time, an amount
const RATED = /[$€£¥]\s?\d|\d\s?(?:%|€|£|\$|Kč|USD|EUR|GBP|am|pm)(?!\p{L})|\d[:.]\d\d|(?<!\p{L})(?:free|costs?|charged?|zdarma|stojí)(?!\p{L})/iu;
// they, it, and what they must or may not do
const THEY = /(?<!\p{L})(?:they|them|it|its|their|he|she|this|these|ony?|je|ho|ji|jim|tyto)(?!\p{L})/iu, BOUND = /(?<!\p{L})(?:must|may not|cannot|can only|can['’]t|mustn['’]t|not|no|never|only|except|unless|until|outside|forbidden|banned|prohibited|closed|not allowed|have to|has to|musí|nesmí|smí jen|jen|pouze|kromě|zakázán\p{L}*|zavřeno)(?!\p{L})/iu, MANY = /^\W*(?!(?:in|on|at|from|during|between|please|bring|your|our|the|a|an|we|you|take|keep|do|don)(?!\p{L}))\p{L}+s\s+(?:are|can|may|must|have|need|cost)(?!\p{L})/iu;
const topics = s => new Set((s.replace(/^[-•*\s]+/, '').match(WORD) || []).filter(w => !SMALL.test(w)).slice(0, 4).map(stem));
// a line that says in what the figures of a table are given
const MONEY = 'prices?|costs?|rates?|fees?|charges?|fares?|tariffs?|premiums?|salar(?:y|ies)|cen[ay]|poplatk\\p{L}*|sazb\\p{L}*', IN = /[$€£¥]|(?<!\p{L})(?:dollars?|euros?|pounds?|crowns?|francs?|yen|kron\p{L}+|korun\p{L}*|kč|[A-Z]{3}(?=\s|[.,;)]|$)|per\s+(?:\p{L}+)|(?:hourly|daily|weekly|monthly|yearly|annual(?:ly)?)|(?:in|v)\s+(?:\p{L}+\s+)?(?:thousands?|millions?|billions?|hundreds?|tisíc\p{L}*|milion\p{L}*|percent|(?:kilo|centi|milli)?(?:met(?:re|er)s?|grams?|lit(?:re|er)s?)|inches|feet|miles|tonnes?|tons|hours?|minutes?|seconds?|days?|kg|g|mg|cm|mm|m|km|ml|l|lbs?|oz|[kmgt]i?b)|vat|tax(?:es)?|dph)(?!\p{L})/u;
const figuresIn = (s, heads) => { const m = new RegExp(`^\\W*(?:(?:all|the|these|our|listed|shown|všechny|uvedené)\\s+)*(?:\\p{L}+\\s+)?(?:(${MONEY})|(figures?|amounts?|values?|numbers?|units?|measurements?|dimensions?|údaje|hodnoty|částky)|(\\p{L}{4,}))(?:\\s+(?:in the table|below|above|listed|shown))?\\s*(?:are|is|in|per|include|exclude|shown|given|quoted|jsou|v|:)(?!\\p{L})`, 'iu').exec(s); if (!m || !IN.test(s.slice(m.index + m[0].length - 3))) return false; return m[2] ? true : m[1] ? !heads || new RegExp(`(?<!\\p{L})(?:${MONEY})(?!\\p{L})`, 'iu').test(heads) || !/\p{L}/u.test(heads) : (heads.match(WORD) || []).some(w => stem(w) === stem(m[3])); };
// everything that has to be read with block i. each entry: { at, how }
// "costs 470", with nothing to say 470 of what
const BARE = new RegExp(`(?<!\\p{L})(?:${MONEY}|costs?|stojí)(?!\\p{L})[^.;\\d]{0,24}?(?<![\\p{Sc}\\d.,])\\d[\\d.,]*(?!\\s?(?:\\p{Sc}|%|\\p{L})|[\\d.,]*\\d)`, 'iu'), EVERY = /(?<!\p{L})(?:all|every|any|throughout|on this (?:page|site)|everywhere|všechny|veškeré)(?!\p{L})/iu;
// "prices are in crowns" speaks of every price, "boat prices are in crowns" of some. it does so in a section on terms and the like. one
// under the name of a thing may mean that thing alone
const PLAIN = new RegExp(`^\\W*(?:(?:all|every|the|these|our|any|listed|shown|všechny|uvedené)\\s+)*(?:(?:${MONEY})|figures?|amounts?|ceny)(?:\\s+(?:here|below|above|listed|shown|quoted|and (?:${MONEY})))*\\s*(?:are|is|in|shown|given|quoted|jsou|v|:)(?!\\p{L})`, 'iu'), GENERAL = /(?<!\p{L})(?:terms?|conditions?|notes?|general|payments?|pay(?:ing)?|prices?|pricing|rates?|fees?|costs?|charges?|tariffs?|info(?:rmation)?|bookings?|book|good to know|before you|about|overview|intro(?:duction)?|polic(?:y|ies)|rules|details|currency|remarks?|legend|key|how to|podmínky|platb\p{L}*|ceny|ceník|informace|poznámk\p{L}*)(?!\p{L})/iu;
// "prices exclude VAT", "all prices are per user": beside figures that name their own currency it still says what they are the price of
const HOW = '(?:vat|gst|dph|mwst|ust|tva|iva|(?:sales )?tax(?:es)?|per\\s+(?!cent)\\p{L}+|billed|charged|paid (?:yearly|monthly|annually|upfront)|net|gross|renew\\p{L}*|deliver\\p{L}*|shipping|postage|service|installation|breakfast|first (?:year|month|term)|yearly|annual(?:ly)?|monthly|pro\\s+\\p{L}+|par\\s+\\p{L}+|za\\s+\\p{L}+)';
const COUNTED = new RegExp(`^\\W*(?:(?:all|every|the|these|our|any|listed|shown|všechny|uvedené|alle|tous|toutes|todos|les|die|los)\\s+)*(?:(?:${MONEY})|plans?|subscriptions?|ceny|preise|prix|tarifs|precios)(?!\\p{L})(?=\\s+(?:\\p{L}+\\s+){0,2}(?:are|is|do|does|in|ex\\p{L}*|incl\\p{L}*|per|apply|renew\\p{L}*|shown|given|quoted|jsou|neobsahují|verstehen|sind|sont|hors|son|no)(?!\\p{L})|\\W)(?=.*(?<!\\p{L})${HOW}(?!\\p{L}))`, 'iu'), MANY_PRICES = /(?<!\p{L})(?:prices|costs|rates|fees|charges|fares|tariffs|premiums|salaries|plans|subscriptions|ceny|sazby|poplatky|preise|prix|tarifs|precios|all|every|any)(?!\p{L})/iu;
// "then €22", "renews at €22 a year", "billed yearly": it stands in the same box as the price, on a line of its own, and changes it
const LATER = /(?<!\p{L})(?:then|afterwards|thereafter|renews?|renewal|after (?:the )?(?:first|intro\p{L}*|trial|\d+)|from (?:the )?(?:second|year two)|first (?:year|month|term|\d+ months)|introductory|regular(?:ly)? price|billed|minimum (?:term|contract)|poté|následně|danach|ensuite|después)(?!\p{L})/iu, PRICE = /\p{Sc}\s?\d|\d\s?(?:\p{Sc}|Kč|USD|EUR|GBP|CHF)(?!\p{L})/u;
// what the page says of all prices, wherever it reaches the one in block i: in its own section, in one around it, on the last line below a set
// of boxes, or under a heading for terms. "boat prices" and what stands under the name of another thing are left to that
export function conditions(B, i) {
  const b = B[i], out = [], starts = (a, z) => a.length <= z.length && a.every((p, k) => p === z[k]);
  for (let j = 0; j < B.length && out.length < 3; j++) {
    const x = B[j]; if (j === i || !plain(x) || x.table || x.hidden || x.data || x.edge !== b.edge || x.by !== b.by || x.text.length > 400 || b.list !== undefined && x.list === b.list) continue; const S = sentences(x.text), near = x.under === b.under, box = near && b.under >= 0 && !b.cells && x.text.length < 160 && Math.abs(j - i) < 6 && j > i && LATER.test(x.text) && (PRICE.test(x.text) || !/[.!?]\s/.test(x.text));
    const s = S.find(s => COUNTED.test(s)); if (!s) { if (box && !B.slice(Math.min(i, j) + 1, Math.max(i, j)).some(y => y.kind === 'h')) out.push(j); continue; }
    if (near || starts(x.path || [], b.path || [])) { out.push(j); continue; } if (!MANY_PRICES.test(s)) continue;
    // the last line of the last box of a row of boxes
    const h = x.under, own = b.under; if (h > own && own >= 0 && B[h].level === B[own].level && (B[h].path || []).join('\n') === (B[own].path || []).join('\n')) { const priced = []; for (let k = own; k < B.length && !(B[k].kind === 'h' && B[k].level < B[own].level); k++) if (B[k].kind === 'h' && B[k].level === B[own].level) priced.push(k); if (priced.at(-1) === h && !(B[j + 1] && B[j + 1].under === h && PRICE.test(B[j + 1].text)) && B.slice(h + 1, j).some(y => y.kind !== 'h' && y.text)) out.push(j); continue; }
    if (h >= 0 && GENERAL.test(B[h].text) || EVERY.test(s) && !B.some((y, k) => k !== j && y.under === h && y.kind !== 'h' && PRICE.test(y.text))) out.push(j);
  } return out;
}
const UNIT = /(?:^|[.\s])(?:units?|currency|currency_?code|jednotk[ay]|měna)\W*$/iu;
export function belongings(B, i) {
  const b = B[i], found = new Map(), add = (at, how) => { if (at !== i && !found.has(at)) found.set(at, how); };
  if (!b || b.kind === 'h') return []; const same = j => B[j] && B[j].under === b.under && together(B[j], b) && B[j].kind !== 'h' && B[j].by === b.by, len = () => [...found.keys()].reduce((n, j) => n + B[j].text.length, 0);
  // where the run of blocks this one is part of begins and ends: a list or a table is announced and qualified as a whole
  const outer = b.lists?.[0], mate = x => b.table ? x.table === b.table : outer !== undefined && x.lists?.[0] === outer;
  let a = i, z = i; while (same(a - 1) && mate(B[a - 1])) a--; while (same(z + 1) && mate(B[z + 1])) z++;
  // an item stands under the items above it, and the items under it say more about it
  for (let j = b.parent, n = 0; j >= 0 && n < 6 && B[j]; j = B[j].parent ?? -1, n++) add(j, 'parent');
  if (b.kind === 'li') for (let j = i + 1; B[j]?.lists && B[j].lists.length > b.lists.length && B[j].lists.includes(b.list); j++) add(j, 'nested');
  if (b.table) { const c = B.findIndex(x => x.of === (b.root || b.table)); if (c >= 0) add(c, 'caption'); }
  // "maxSize | 25" and in the same place "unit | MB": the figure is not whole without it
  if (b.cells?.length === 2 && /^\W*-?\d[\d.,\s]*(?:e[+-]?\d+)?\W*$/i.test(b.cells[1])) { const seat = s => s.replace(/[^.]*$/, ''); for (let j = a; j <= z; j++) if (B[j].cells?.length === 2 && UNIT.test(B[j].cells[0]) && seat(B[j].cells[0]) === seat(b.cells[0]) && /\S/.test(B[j].cells[1])) add(j, 'unit'); }
  // "all prices are in dollars per month", right over a table of bare figures: that is what the figures mean
  // the price in a sentence of its own, "the loft costs 90", is as bare as the one in a table
  const told = b.table ? !b.head && b.cells?.some(c => /^\W*\d[\d.,\s]*\W*$/.test(c)) : BARE.test(b.text) && !IN.test(b.text);
  if (told) { const top = B[a - 1]?.kind === 'caption' ? a - 2 : a - 1, heads = b.table ? B.slice(a, z + 1).filter(x => x.head).map(x => x.text).join('\n') : 'price'; for (const j of [top, z + 1]) if (same(j) && plain(B[j]) && !B[j].table && B[j].text.length < 300 && sentences(B[j].text).some(s => figuresIn(s, heads))) add(j, 'unit');
    // or it is said once for the whole page or chapter, and the figure stands in a section of it. what the section beside it says is its own
    const free = x => plain(x) && !x.table && !x.hidden && !x.edge && !x.data && x.by === b.by && x.text.length <= 300;
    if (![...found.values()].includes('unit') && !IN.test(heads) && !(b.cells || []).some(c => /\d/.test(c) && IN.test(c))) { for (let j = a - 1; j >= 0; j--) { const x = B[j]; if (!free(x) || x.path.length >= b.path.length || !x.path.every((p, k) => p === b.path[k])) continue; if (sentences(x.text).some(s => figuresIn(s, heads))) { add(j, 'unit'); break; } }
      // unless it says "all prices", and its section has no figures of its own that it could mean. two that differ settle nothing
      if (![...found.values()].includes('unit')) { const L = B.map((x, j) => j).filter(j => free(B[j]) && B[j].under !== b.under && sentences(B[j].text).some(s => EVERY.test(s) && figuresIn(s, heads)) && !B.some((x, k) => k !== j && x.under === B[j].under && x.kind !== 'h' && /\d/.test(x.text))), said = new Set(L.map(j => (B[j].text.match(new RegExp(IN.source, 'gu')) || []).join(' ').toLowerCase())); if (said.size === 1) add(L[0], 'unit');
        if (!said.size) { const P = B.map((x, j) => j).filter(j => free(B[j]) && B[j].under !== b.under && sentences(B[j].text).some(s => PLAIN.test(s) && figuresIn(s, heads)) && !B.some((x, k) => k !== j && x.under === B[j].under && x.kind !== 'h' && /\d/.test(x.text))); if (P.length === 1) add(P[0], GENERAL.test(B[B[P[0]].under]?.text || '') || B[P[0]].under < 0 ? 'unit' : 'perhaps'); } } } }
  if (!b.head && AMOUNT.test(b.text)) for (const j of conditions(B, i)) add(j, 'unit');
  // before it: "the following claim is false."
  const p = B[a - 1]; if (same(a - 1) && plain(p) && (/:\W*$/.test(p.text) || (AHEAD.test(p.text) && DENIES.test(p.text)))) { const s = sentences(p.text).at(-1); if (/:\W*$/.test(p.text) || AHEAD.test(s)) add(a - 1, DENIES.test(s) ? 'denied' : 'announced'); }
  // a statement that leans on the one before it is not read without it
  const start = sentences(b.text)[0] || ''; if (!b.table && !b.list && b.kind !== 'pre' && b.kind !== 'caption' && leans(start) && same(i - 1) && plain(B[i - 1]) && !found.has(i - 1)) add(i - 1, 'before');
  // right after it, as far as one leans on the other
  const about = b.text.length < 600 ? topics(start) : null, onSame = s => { const t = topics(s); return [...t].slice(0, 3).some(w => [...about].slice(0, 2).includes(w)); };
  let last = z; for (let j = z + 1; same(j) && plain(B[j]) && !B[j].asks && j <= z + 7; j++) {
    const first = sentences(B[j].text)[0] || '', back = TAKES_BACK.test(B[j].text);
    if (j === last + 1 && (back || (leans(first) && (TURNS.test(B[j].text) || B[j].text.length < 320)) || (/^\W*(?:notes?|important|warning|caution|exceptions?|pozn\p{L}*|upozornění|výjimk\p{L}*)\b\W/iu.test(first) && TURNS.test(B[j].text)))) { add(j, back ? 'corrected' : 'qualified'); last = j; continue; }
    // the next lines on the very same thing, with a limit or a figure of their own: "weekend parking costs $8"
    if (!b.table && !b.list && j <= z + 2 && first.length < 240 && (TURNS.test(first) || RATED.test(first)) && about && onSame(first)) { add(j, 'related'); continue; }
    // "in July and August they must stay outside": they are the ones spoken of above, also with a line about something else in
    // between, as long as that line speaks of nobody
    if (!b.table && first.length < 300 && THEY.test(first) && BOUND.test(first) && Array.from({ length: j - z - 1 }, (_, k) => B[z + 1 + k]).every(x => found.has(B.indexOf(x)) || !MANY.test(sentences(x.text)[0] || ''))) { add(j, 'qualified'); continue; }
    // the same thing named again with a limit to it
    if (!b.table && first.length < 300 && BOUND.test(first) && about && [...about].slice(0, 2).some(w => topics(first).has(w)) && !b.list) { add(j, 'related'); continue; }
    // a few lines further on: it has to point back and turn the meaning
    if (POINTS.test(first) && TURNS.test(first) && first.length < 300) add(j, back ? 'corrected' : 'qualified');
  }
  // the next section, when it is only about what does not fit this one
  const h = b.under >= 0 ? B[b.under] : null; let n = z + 1; while (B[n] && B[n].kind !== 'h' && B[n].under === b.under) n++;
  const next = B[n]; if (next?.kind === 'h' && APART.test(next.text) && (!h || next.level >= h.level || !APART.test(h.text)) && n - z < 14) { add(n, 'heading'); for (let j = n + 1, left = 1200; B[j] && B[j].under === n; j++) { if (left < 0) break; if (B[j].kind === 'pre' && !B[j].prose) continue; left -= B[j].text.length; add(j, 'qualified'); } }
  // "all orders ship free", and under a heading of its own "international orders cost $40 to ship": what is said of all is not
  // said without the part of them that is treated otherwise
  const flat = sentences(b.text).filter(s => s.length < 240 && BLANKET.test(s)); if (!b.table && flat.length && b.text.length < 700) {
    const core = s => new Set((s.match(WORD) || []).filter(w => !SMALL.test(w) && !BLANKET.test(w) && !/^(?:\d.*|is|are|was|were|be|been|can|will|may|has|have|je|jsou)$/i.test(w)).map(stem)), mine = flat.map(core), root = b.under >= 0 ? B[b.under].path?.length ?? 0 : 0; let n = 0;
    for (let j = z + 1; j < B.length && j < z + 60 && n < 3; j++) { const x = B[j]; if (x.kind === 'h') { if ((x.path?.length ?? 0) < root || (b.under >= 0 && (x.path?.length ?? 0) === root && root === 0)) break; continue; } if (x.under === b.under && j <= z + 2 || found.has(j) || x.data || x.edge !== b.edge || !!x.hidden !== !!b.hidden || x.kind === 'pre' || x.text.length > 400) continue;
      const s = sentences(x.text).find(s => (AMOUNT.test(s) || DENIED.test(s)) && !BLANKET.test(s.replace(/(?<!\p{L})(?:no|never)(?!\p{L})/giu, ' ')) && mine.some(m => { const o = core(s); return m.size > 0 && [...m].filter(w => o.has(w)).length >= Math.min(2, m.size); })); if (s) { add(j, 'qualified'); n++; } } }
  // "free*": the note under the same mark, or the one the mark links to
  const own = [b.text, ...(b.table ? B.filter(x => x.table === b.table && x.head).map(x => x.text) : [])].join('\n');
  for (const m of own.matchAll(MARK)) { const mark = m[1]; for (let j = z + 1; j < B.length && j < z + 400; j++) if (B[j].kind !== 'h' && B[j].text.startsWith(mark) && !/^[*†‡§¹²³⁴-⁹]/u.test(B[j].text.slice(mark.length)) && B[j].text.length < 900) { add(j, 'footnote'); break; } }
  for (const k of littles([own, b.label || ''].join('\n'))) for (let j = z + 1; j < B.length && j < z + 400; j++) if (!found.has(j) && noted(B[j], k)) { add(j, 'footnote'); break; }
  for (const id of b.notes || []) { const j = spotOf(B, id); if (j >= 0 && !CITES.test(B[j].text) && B[j].text.length < 900) add(j, 'footnote'); }
  // what belongs to it may itself be taken back
  for (const j of [...found.keys()]) if (found.get(j) === 'qualified' && same(j + 1) && plain(B[j + 1]) && TAKES_BACK.test(B[j + 1].text)) add(j + 1, 'corrected');
  return [...found].map(([at, how]) => ({ at, how })).sort((x, y) => x.at - y.at);
}
// the first word that a sentence is about, past articles and small words
const SMALL = /^(?:the|a|an|this|that|these|those|its?|their|your|our|my|his|her|in|on|at|for|with|by|from|of|to|as|and|or|but|if|when|while|once|after|before|during|since|until|each|every|all|any|both|some|most|many|no|not|only|there|you|we|they|i|he|she|it|please|v|ve|na|za|pro|po|při|od|do|z|ze|s|se|k|o|u|a|i|je|jsou)$/iu;
export const subject = s => (s.replace(/^[-•*\s]+/, '').match(WORD) || []).find(w => !SMALL.test(w)) || '';
