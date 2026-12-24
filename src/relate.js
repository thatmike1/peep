// what stands in which relation to what, settled before words are weighed: the entry of a table that a question names in full, the
// place that "where" asks for, the period a price is meant for. these hold or they do not. nothing here looks for similar words.
import { WORD, stem } from './lex.js';

// a sign at the end belongs to the name: lake+ is not lake
const NAMES = /[\p{L}\p{N}]+(?:[.'’-][\p{L}\p{N}]+)*[+#]*/gu, words = s => (s.match(NAMES) || []), key = w => { const l = w.toLowerCase().replace(/['’]s$/, ''), sign = /[+#]+$/.exec(l)?.[0] || ''; return stem(sign ? l.slice(0, -sign.length) : l) + sign; };
const LINK = /^(?:of|the|a|an|and|or|for|to|in|on|at|by|with|de|la|von|van|&)$/i;
// "Too Many Labels" in the question: where it stands and how long it is, and whether the name goes on there
function run(asked, name) {
  const n = name.length; if (!n || n > 9) return null;
  for (let i = 0; i + n <= asked.length; i++) if (name.every((w, j) => asked[i + j].key === w)) return { at: i, n }; return null;
}
const quotedIn = q => [...q.matchAll(/[“"„«]([^”"“»]{2,80})[”"“»]/g)].map(m => words(m[1]).map(key).join(' '));
// does the name in the question go on past what the page has? "Too Many Labels Again" is not "Too Many Labels"
function goesOn(asked, r, text) {
  const cap = i => asked[i] && /^\p{Lu}/u.test(asked[i].word) && i > 0 && !asked[i].stop, own = asked.slice(r.at, r.at + r.n).filter(w => !LINK.test(w.word)); if (!own.length || !own.every(w => /^[\p{Lu}\p{N}]/u.test(w.word))) return false;
  const gap = (a, b) => /^\s+$/.test(text.slice(asked[a].end, asked[b].from)); return (cap(r.at + r.n) && gap(r.at + r.n - 1, r.at + r.n)) || (r.at > 1 && cap(r.at - 1) && gap(r.at - 1, r.at));
}
// the entries of the page that the question names whole. in a table or a list of "name: value" where one is named, the others are
// about something else, however many words they share with it. { of: block -> 'named' | 'other' }
export function entries(B, question) {
  const out = new Map(), asked = [...question.matchAll(NAMES)].map(m => ({ word: m[0], key: key(m[0]), from: m.index, end: m.index + m[0].length })), quotes = quotedIn(question), groups = new Map();
  // "Cedar" is a name of its own where "Cedar Plus" stands beside it, and each of the two is another thing
  const longer = new Set(), firsts = new Map(); for (const b of B) if (b.cells && !b.head && !b.data) { const n = words(b.cells.find(Boolean) || '').map(key); if (n.length > 1 && n.length < 7) { if (!firsts.has(b.table)) firsts.set(b.table, new Set()); firsts.get(b.table).add(n[0]); } }
  const base = k => k.replace(/[+#]+$/, ''), signed = new Map(); for (const b of B) if (b.cells && !b.head && !b.data) { const n = words(b.cells.find(Boolean) || '').map(key); if (n.length === 1) { const k = b.table + ' ' + base(n[0]); signed.set(k, (signed.get(k) || new Set()).add(n[0])); } }
  for (const b of B) if (b.cells && !b.head && !b.data) { const n = words(b.cells.find(Boolean) || '').map(key); if (n.length === 1 && signed.get(b.table + ' ' + base(n[0])).size > 1 && asked.some(a => a.key === n[0])) longer.add(b); }
  for (const b of B) if (b.cells && !b.head && !b.data) { const c = b.cells.find(Boolean) || '', n = words(c).map(key); if (n.length === 1 && firsts.get(b.table)?.has(n[0]) && asked.some(a => a.key === n[0] && /^\p{Lu}/u.test(a.word) && /^\p{Lu}/u.test(c))) longer.add(b); }
  B.forEach((b, i) => { if (b.head || b.data) return; const id = b.cells ? 't' + b.table : b.list ? 'l' + b.list : null, own = b.cells ? b.cells : b.list ? [/^([^:\n]{2,70}?)\s*(?::|\s[–—-])\s+\S/.exec(b.text)?.[1]] : []; if (!id) return;
    let best = null; for (const c of own) { if (!c || c.length > 90) continue; const name = words(c).map(key), solid = name.filter(w => !LINK.test(w)); if (!solid.length) continue;
      const r = run(asked, name); if (r && (solid.length > 1 || longer.has(b) && c === b.cells.find(Boolean) || quotes.includes(name.join(' '))) && (!best || r.n > best.n)) best = { n: r.n, at: r.at, long: goesOn(asked, r, question), name: c }; }
    if (!groups.has(id)) groups.set(id, []); groups.get(id).push({ i, best }); });
  for (const list of groups.values()) { const all = list.filter(x => x.best).map(x => x.best); if (!all.length) continue; const inner = b => all.some(o => o.n > b.n && o.at <= b.at && o.at + o.n >= b.at + b.n), top = all.reduce((a, b) => b.n > a.n ? b : a); for (const x of list) out.set(x.i, x.best && !inner(x.best) ? { is: x.best.long ? 'shorter' : 'named', name: x.best.name } : { is: 'other', name: top.name }); }
  return out;
}

// "where is it": a statement answers that with a place, and not by naming the thing
const SPACE = String.raw`in|at|on|near|behind|beside|besides|besid|inside|outside|within|under|underneath|below|above|beneath|between|opposite|along|across|around|past|by|next to|in front of|close to|to|into|onto|from|through|via|off|v|ve|na|u|vedle|naproti|před|za|pod|nad|mezi|do|z|ze|při|poblíž|uvnitř|neben|hinter|vor|unter|auf|bei|beim|im|gegenüber|zwischen|derrière|devant|près|dans|sous|sur|chez|à|en|junto|detrás|delante|cerca|frente|entre`;
const TIMELY = /^(?:(?:the|a|an|this|that|next|last|early|late|each|every|first)\s+)*(?:\d{1,2}(?:[:.]\d\d)?(?:\s?[ap]\.?m)?(?!\p{L})|\d{4}(?!\p{L})|noon|midnight|night|morning|afternoon|evening|(?:mon|tues|wednes|thurs|fri|satur|sun)days?|january|february|march|april|may|june|july|august|september|october|november|december|spring|summer|autumn|winter|weekends?|weekdays?|holidays?|time|times|once|least|most|all|any time|first|last|present|request|advance|general|particular|total|average|addition|fact|order|case|person|use|euros?|cash|card|hours?|minutes?|days?|weeks?|months?|years?|poledne|půlnoci|partir|(?:(?:el|la|le|der|dem|den|das)\s+)?(?:precio|prix|preis|curso|caso|total|efectivo|cours|cas|kurs|fall)(?!\p{L})|(?:l['’])?(?:hiver|été|automne|printemps)|(?:el )?(?:invierno|verano|otoño|primavera)|(?:den? )?(?:winter|sommer|herbst|frühling|wochenende)|januar|februar|märz|mai|juni|juli|oktober|dezember|janvier|février|mars|avril|juin|juillet|août|septembre|octobre|novembre|décembre|enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre|\p{L}+ing)(?!\p{L})/iu;
const POINT = new RegExp(`(?<![\\p{L}\\p{N}])(?:${SPACE})\\s+(?=([^.;!?\\n|]{2,}))`, 'giu'), NAMED = /https?:\/\/|(?<![\w/])(?:~|\.{1,2})?\/[\w.-]+|(?<!\p{L})(?:here|there|online|upstairs|downstairs|nearby|address|street|road|avenue|lane|square|floor|building|room|suite|north|south|east|west|website|homepage|ulic\p{L}*|náměstí|patr\p{L}*|budov\p{L}*)(?!\p{L})|\S\s?(?:>|→|›)\s?\p{Lu}/iu;
export const placed = text => NAMED.test(text) || [...text.matchAll(POINT)].some(m => !TIMELY.test(m[1])) || /(?<!\p{L})(?:crosses|runs along|surrounds|adjoins|lies|leží|stojí|liegt|befinde[nt]|se trouve\p{L}*|situé\p{L}*|se encuentran?)(?!\p{L})/iu.test(text);
export const asksWhere = q => !/(?<!\p{L})(?:name|word|term|title|idea|expression|phrase|money|jméno|název|slovo)(?!\p{L}).*(?<!\p{L})(?:come|comes|came|originate\p{L}*|derive\p{L}*|pochází|vzal\p{L}*)(?!\p{L})/iu.test(q) && /^\W*(?:(?:and|so|also|then|a)\s+)?(?:where|kde|kam|odkud|wo|wohin|woher|(?:d['’])?où|(?:de |a)?d[oó]nde)(?!\p{L})/iu.test(q);

// for how long a price or a count is meant
const SPANS = [['hour', 'hourly|hour|hr|h|hodin\\p{L}*'], ['day', 'daily|day|night|nightly|den|denně|noc'], ['week', 'weekly|week|wk|týden|týdně'], ['month', 'monthly|month|mo|měsíc|měsíčně'], ['year', 'yearly|annual|annually|year|yr|annum|rok|ročně|roční']];
const EACH = SPANS.map(([n, w]) => [n, new RegExp(`(?:(?<!\\p{L})(?:per|a|an|each|every|for (?:a|one|the|each)|by the|za|na)\\s+|/\\s?)(?:${w})(?![\\p{L}])|(?<!\\p{L})(?:hourly|daily|nightly|weekly|monthly|yearly|annual(?:ly)?|měsíčně|ročně|denně|týdně|roční)(?!\\p{L})`, 'giu'), new RegExp(`(?<!\\p{L})(?:${w})(?!\\p{L})`, 'iu')]);
// "pricePerMonth" and "price_per_month" say it as well
export const spans = text => new Set((text = text.replace(/(\p{Ll})(?=\p{Lu}\p{Ll})/gu, '$1 ').replace(/(?<=\p{L})_(?=\p{L})/gu, ' '), EACH).filter(([, re, own]) => (text.match(re) || []).some(m => own.test(m))).map(([n]) => n));
export const spanName = s => 'per ' + s;
