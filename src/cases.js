// the asker's own case: "I cancel 5 days before", "for 45 guests", "a 7 kg parcel". the page need not say that figure, it says between which
// limits it falls. so lines that stand side by side and each name a span of the same measure are read as one scale, and the line whose span
// holds the figure is the answer. nothing is worked out beyond that: a figure on two lines, or on none, gets the whole scale and a doubt
import { wordsOf, termsOf, degree, gives, kindOf } from './seek.js';
import { sentences, together } from './lex.js';
import { line } from './view.js';
import { months } from './agree.js';
import { surroundings } from './context.js';

const N = String.raw`\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?!\d)|\d{1,3}(?:,\d{3})+(?![\d,])|\d+(?:[.,]\d+)?`, SIGN = '[€$£¥]|Kč|CZK|EUR|USD|GBP|CHF|zł';
export const figure = s => { const t = s.replace(/(?<=\d)[ \u00a0\u202f](?=\d{3})/g, ''); return parseFloat(/^\d{1,3}(?:,\d{3})+$/.test(t) ? t.replace(/,/g, '') : t.replace(',', '.')); };
// measures: what a unit measures and how much of the smallest one it is
const DAY = 1, UNITS = [
  ['time', 1 / 1440, 'min(?:ute)?s?|minut\\p{L}*'], ['time', 1 / 24, 'h|hrs?|hours?|hodin\\p{L}*|stunden?|heures?|horas?'], ['time', DAY, 'days?|nights?|den|dn[íůyi]|dnech|tag(?:en?)?|jours?|días?'], ['time', 7, 'weeks?|týd\\p{L}*|wochen?|semaines?|semanas?'],
  ['time', 30.44, 'months?|měsíc\\p{L}*|monat(?:en?)?|mois|mes(?:es)?'], ['time', 365.25, 'years?|yrs?|years?[- ]olds?|rok[uy]?|roky|roků|let|jahren?|ans?|années?|años?'],
  ['weight', 1e-3, 'g|grams?'], ['weight', 1, 'kg|kgs|kilos?|kilograms?'], ['weight', 1e3, 't|tonnes?'], ['pound', 1, 'lbs?|pounds?'], ['length', 1e-3, 'mm'], ['length', 1e-2, 'cm'], ['length', 1, 'm|met(?:re|er)s?|metrů'], ['length', 1e3, 'km|kilomet(?:re|er)s?|kilometrů'], ['mile', 1, 'miles?|mi'],
  ['bytes', 1e-3, 'kb'], ['bytes', 1, 'mb'], ['bytes', 1e3, 'gb'], ['bytes', 1e6, 'tb'], ['money:€', 1, '€|eur|euros?'], ['money:£', 1, '£|gbp'], ['money:$', 1, '\\$|usd|dollars?'], ['money:kč', 1, 'kč|czk|korun\\p{L}*'], ['money:chf', 1, 'chf|francs?|franken'], ['percent', 1, '%|percent']].map(([d, k, r]) => ({ d, k, re: new RegExp(`^(?:${r})$`, 'iu') }));
const measure = w => UNITS.find(u => u.re.test(w)); // "guests" and "people" are counted alike
const FOLK = /^(?:people|persons?|guests?|visitors?|passengers?|riders?|players?|delegates?|pax|attendees|participants?|adults?|osob\p{L}*|lid[íé]|hostů|personen|gäste?|personnes?|personas?|users?|seats?|members?|employees|staff|children|kids|pupils|students)$/iu;
const thing = w => FOLK.test(w) ? 'folk' : wordsOf(w)[0] || '';
const OPEN = '(?:under|below|less than|fewer than|up to|at most|no more than|within|maximum(?: of)?|max\\.?|until|<|≤|do|méně než|pod|nejvýše|maximálně|unter|bis(?: zu)?|weniger als|höchstens|moins de|jusqu[\'’]à|menos de|hasta)', FROM = '(?:over|above|more than|at least|from|after|longer than|older than|minimum(?: of)?|min\\.?|beyond|>|≥|nad|více než|od|po|alespoň|über|ab|mehr als|mindestens|nach|plus de|à partir de|après|más de|desde)';
const PAST_IT = /^(?:over|above|more than|after|longer than|older than|beyond|>|nad|více než|po|über|mehr als|nach|plus de|après|más de)$/iu, SHORT_OF = /^(?:under|below|less than|fewer than|<|méně než|pod|unter|weniger als|moins de|menos de)$/iu;
const U = `(?:${SIGN}|%|\\p{L}+(?:[- ]olds?)?)`, FIG = `(${SIGN})?\\s?(${N})\\s*(${U})?`;
const BOTH = new RegExp(`(?<![\\p{L}\\d.,])(?:from |between |od |mezi |von |zwischen |de |entre )?${FIG}\\s*(?:to|–|—|-|až|do|and|bis|und|à|a|et|y)\\s*${FIG}(?![\\d.,]*\\d)`, 'giu');
const UPTO = new RegExp(`(?<![\\p{L}])(${OPEN})\\s+${FIG}(?![\\d.,]*\\d)`, 'giu'), MORE = new RegExp(`(?<![\\p{L}])(${FROM})\\s+${FIG}(?![\\d.,]*\\d)`, 'giu'), TAIL = new RegExp(`(?<![\\p{L}\\d.,])${FIG}\\s*(\\+|(?:or|and|nebo|a|und|oder|et|y) (?:more|over|above|up|older|longer|larger|greater|více|starší|mehr|älter|plus|más)|(?:or|nebo|oder|ou|o) (?:less|under|younger|fewer|méně|mladší|weniger|moins|menos))(?!\\p{L})`, 'giu'), ONE = new RegExp(`(?<![\\p{L}\\d.,])${FIG}(?![\\d.,]*\\d)`, 'giu');
// a joining word is no unit: "2 to 10", "5 for each"
const JOIN = /^(?:to|and|or|for|from|per|a|an|in|on|at|of|the|is|are|with|as|by|do|od|až|za|na|nebo|bis|und|oder|von|et|ou|à|de|y|o)$/iu, unit = (sign, word) => { const w = word && !JOIN.test(word) ? word.toLowerCase().replace(/[- ]olds?$/, '') : '', m = measure((sign || w).toLowerCase()); return m ? { d: m.d, k: m.k } : sign ? null : w ? { d: 'count:' + thing(w), k: 1 } : { d: '', k: 1 }; };
// every span a text names: from, to, whether the ends belong to it, its measure and where it stands. what a head says counts for a bare one
const AGED = /(?<!\p{L})(?:aged?|ages|child(?:ren)?|kids?|juniors?|youths?|teens?|seniors?|adults?|pensioners?|persons|people|anyone|those|dět[íi]|dítě|žáci|žák|dospěl[ýí]|osob[yai]?|mládež|senioři|kinder|jugendliche|erwachsene|personen|enfants?|adultes?|niños?|adultos?)\s*[:(,-]?\s*$|(?<!\p{L})(?:aged?|ages)\s+(?:from|between|\p{L}+)?\s*$|(?<!\p{L})(?:drivers?|riders?|renters?|guests?|visitors?|members?|customers?|players?|participants?|applicants?|users?|everybody|everyone|you)\s+(?:must|have to|has to|need to|should)\s+be\s*$/iu, OLD = /^\s*(?:years?[- ]olds?|years? of age|let věku|jahre alt|ans? d'âge)/iu;
const WORDS = 'one two three four five six seven eight nine ten eleven twelve'.split(' ');
export const spell = t => t.replace(/(?<![\p{L}\p{N}])(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)(?= (?!of|or|and|more|to|day in)\p{L})/giu, w => String(WORDS.indexOf(w.toLowerCase()) + 1));
// "children from 5 to 7 years" are that old, and do not stay that long
// "my daughter is 12" tells an age
const KIN = /(?<!\p{L})(?:daughters?|sons?|child|kids?|baby|boys?|girls?|brother|sister|mother|father|mum|mom|dad|(?:grand|step)\p{L}+|husband|wife|partner|niece|nephew|cousin|aunt|uncle|friend|twins|dce[rř]\p{L}*|syn\p{L}*|dítě\p{L}*|manžel\p{L}*|mat\p{L}{1,3}|otec|otci|bab\p{L}{1,3}|děd\p{L}*|tochter|sohn|kind|mutter|vater|oma|opa|fille|fils|enfant|mère|père|hij[ao]|madre|padre)\s+(?:is|are|has turned|turned|je|ist|wird|a|tiene)\s*(?:now|only|just|already|teď|jen|už|erst|schon)?\s*$/iu;
const YOUNG = /(?<!\p{L})(?:child(?:ren)?|kids?|juniors?|boys|girls|pupils?|teen\p{L}*|youths?|adults?|seniors?|students?|pensioners?|toddlers?|infants?|senio\p{L}*|studen\p{L}*|důchod\p{L}*|rentner\p{L}*|retraités|jubilados|děti|dětí|dítě|žáci|žák|dospěl[ýí]|senioři|lid[ié]|osob[yam]*|kinder|jugendliche|leute|enfants|niños)\s+(?:(?:from|between|under|over|up to|below|above|of|od|do|von|ab|bis|unter|über|de|entre|desde)\s*)*$/iu;
export function spansIn(text, head = '') {
  const out = [], taken = [], free = m => !taken.some(([a, z]) => m.index < z && m.index + m[0].length > a), put = (m, a, z, u, o = {}) => { if (!u) return; const said = m[0].match(/\p{L}+[- ]olds?/iu) || OLD.test(text.slice(m.index + m[0].length - (/\p{L}*$/u.exec(m[0])[0].length))), unnamed = !u.d || u.d.startsWith('count:') && u.d !== 'count:folk'; if (said && u.d === 'time') { a /= 365.25; z /= 365.25; u = { d: 'age', k: 1 }; } else if (/^(?:ages?|aged|věk|alter|âge|edad)(?!\p{L})/iu.test(head) || unnamed && AGED.test(text.slice(0, m.index)) || u.d === 'time' && u.k > 300 && YOUNG.test(text.slice(0, m.index))) { if (u.d === 'time') { a /= 365.25; z /= 365.25; } u = { d: 'age', k: 1 }; } taken.push([m.index, m.index + m[0].length]); out.push({ a, z, d: u.d, at: m.index, end: m.index + m[0].length, text: m[0].trim(), ...o }); };
  const hd = head ? (head.match(/\p{L}+|[€$£%]/gu) || []).map(w => measure(w.toLowerCase())).find(Boolean) || { d: 'count:' + (thing((head.match(/\p{L}{3,}/gu) || []).find(w => !/^(?:number|amount|total|count|počet|anzahl|nombre)$/i.test(w)) || '')), k: 1 } : null, un = (s, w) => { const u = unit(s, w); return u && !u.d && hd ? { d: hd.d, k: hd.k } : u; };
  for (const m of text.matchAll(BOTH)) { if (!free(m)) continue; const z = un(m[4], m[6]), a = m[1] || m[3] && !JOIN.test(m[3]) ? un(m[1], m[3]) : z; if (!z || !a || a.d !== z.d) continue; const x = figure(m[2]) * a.k, y = figure(m[5]) * z.k; if (x < y) put(m, x, y, z); }
  for (const m of text.matchAll(TAIL)) if (free(m)) { const u = un(m[1], m[3] && /^(?:or|and)$/i.test(m[3]) ? '' : m[3]); if (u) /less|under|younger|fewer|méně|mladší|weniger|moins|menos/i.test(m[4]) ? put(m, -Infinity, figure(m[2]) * u.k, u) : put(m, figure(m[2]) * u.k, Infinity, u); }
  for (const m of text.matchAll(UPTO)) if (free(m)) { const u = un(m[2], m[4]); if (u) put(m, -Infinity, figure(m[3]) * u.k, u, { noZ: SHORT_OF.test(m[1]) }); }
  for (const m of text.matchAll(MORE)) if (free(m)) { const u = un(m[2], m[4]); if (u) put(m, figure(m[3]) * u.k, Infinity, u, { noA: PAST_IT.test(m[1]) }); }
  if (head) for (const m of text.matchAll(ONE)) if (free(m)) { const u = un(m[1], m[3]); if (u) put(m, figure(m[2]) * u.k, figure(m[2]) * u.k, u, { exact: true }); }
  return out.sort((x, y) => x.at - y.at);
}
export const holds = (s, v) => (s.noA ? v > s.a : v >= s.a) && (s.noZ ? v < s.z : v <= s.z);
// the figures a question gives of its own case. a year, a version and what is asked for itself are none: "how many days before"
const STAMP = /(?<!\p{L})(?:version|v|release|in|since|jan\p{L}*|feb\p{L}*|mar(?:ch)?|apr\p{L}*|may|june?|july?|aug\p{L}*|sep\p{L}*|oct\p{L}*|nov\p{L}*|dec\p{L}*|step|chapter|part|level|room|gate|page|no\.?|number|driver|windows|python|node|java)\s*$/iu;
// "studentovi je 22 let" gives the student's age, in either word order.
// ticket validity and delays do not have this form.
const PERSON = /^(?:mi|mu|jí|vám|jim|dítěti|dětem|žákovi|žákyni|studentovi|studentce|cestujícímu|cestující|synovi|dceři|vnukovi|vnučce|otci|matce|seniorovi|seniorce|návštěvníkovi|návštěvnici)$/iu;
const BE = /^(?:je|jsou|byl[oy]|bude|budou)$/iu;
const PASSENGER = new Map([
  ['dítěti', ['dítě', 'děti', 'dětí']], ['dětem', ['děti', 'dětí', 'dítě']],
  ['žákovi', ['žák', 'žáci']], ['žákyni', ['žákyně', 'žáci']],
  ['seniorovi', ['senior', 'senioři']], ['seniorce', ['seniorka', 'seniorky', 'senioři']],
]);
function agePair(before) {
  const pair = /(?<!\p{L})(\p{L}+)\s+(\p{L}+)(?:\s+(?:teď|už|právě|jen))?\s*$/iu.exec(before.slice(-64));
  if (!pair) return;
  const who = BE.test(pair[1]) ? pair[2] : BE.test(pair[2]) ? pair[1] : '';
  if (PERSON.test(who)) return { who: who.toLowerCase(), length: pair[0].length };
}
// in an age statement the passenger is in the dative. only use a label
// that's on the page, without adding synonyms to unrelated text searches.
function ageSubject(ix, before) {
  const pair = agePair(before);
  if (!pair) return before;
  const { who, length } = pair, prefix = before.slice(0, -length);
  if (/^(?:mi|mu|jí|vám|jim)$/u.test(who)) return prefix;
  return prefix + (PASSENGER.get(who)?.find(w => ix.posts.has(wordsOf(w)[0])) || who);
}
function ageInYears(before, word) {
  return /^(?:let|rok[uyů]?)$/iu.test(word) && !!agePair(before);
}
export function casesOf(q) {
  q = spell(q).replace(/(?<![\p{L}\p{N}])(\d{1,3})[-‑](years?|months?|weeks?|days?)[-‑]olds?\b/giu, '$1 $2 old');
  q = q.replace(/(?<![\p{L}\p{N}])(\d{1,3})[- ]?(jährig\p{L}*|letý|letá|leté\p{L}*|letém[uú]|letou)(?!\p{L})/giu, (_, n, w) => `${n} ${/^j/i.test(w) ? 'Jahre alt' : 'let věku'}`).replace(/(?<!\p{L})ve? (\d{1,3}) letech(?!\p{L})/giu, '$1 let věku').replace(/(?<=(?:kind\p{L}*|sohn|tochter|jugendliche\p{L}*|enkel\p{L}*) )(?:mit|von|ab) (\d{1,3}) jahren(?!\p{L})/giu, '$1 Jahre alt'); const out = []; out.q = q; for (const m of q.matchAll(ONE)) { const before = q.slice(0, m.index), v = figure(m[2]), whole = m[0]; if (STAMP.test(before) && !/(?<!\p{L})in\s*$/iu.test(before) || !m[1] && /^(?:19|20)\d\d$/.test(m[2]) && (!m[3] || JOIN.test(m[3])) || /^\s*[.:/]\d|^\s*(?:am|pm|st|nd|rd|th|h\d)(?!\p{L})/iu.test(q.slice(m.index + (m[1] || '').length + m[2].length)) || /\d[.:/]$/.test(before)) continue;
    const word = m[3] && !JOIN.test(m[3]) ? m[3] : '', u = unit(m[1], word); if (!u) continue; const aged = u.d.startsWith('count:') && /\baged?\s+$/iu.test(before) || /[- ]olds?$/i.test(word) || ageInYears(before, word) || OLD.test(q.slice(m.index + (m[1] || '').length + m[2].length)) || (!u.d || u.d === 'time' && u.k > 300) && (AGED.test(before) || /(?<!\p{L})(?:je (?:mi|mu|jí)|(?:mi|mu|jí|kter(?:ému|é)|jemuž|jíž) je)\s*$/iu.test(before)) || !u.d && /(?<!\p{L})(?:i am|i['’]m|(?:he|she) is|who is|je (?:mi|mu|jí)|(?:mi|mu|jí|kter(?:ému|é)|jemuž|jíž) je|ich bin|(?:er|sie|der|die) ist|(?:is|are) (?:he|she|they)|ist (?:er|sie))\s*$/iu.test(before) || !u.d && KIN.test(before); out.push({ v: aged ? u.d === 'time' ? v * u.k / 365.25 : v : v * u.k, d: aged ? 'age' : u.d, word, text: whole.trim(), at: m.index, end: m.index + whole.length }); } return out;
}
const kept = new WeakMap();
// the scales of a page: rows of one table by one of their columns, items of one list, the sentences of one paragraph, sections side by side
export function scales(ix) {
  if (kept.has(ix)) return kept.get(ix); const { B } = ix, out = [], groups = new Map(), put = (k, i) => { const g = groups.get(k); if (g) g.push(i); else groups.set(k, [i]); }, seen = b => b.text && !b.hidden && !b.data && b.stated === undefined;
  B.forEach((b, i) => { if (!seen(b)) return; if (b.kind === 'h') put('h' + b.level + '\n' + b.path.join('\n'), i); else if (b.table !== undefined && b.cells && !b.head && !b.group) put('t' + b.table, i); else if (b.list !== undefined && b.text.length < 400) put('l' + b.list, i); else if (b.kind === 'dt' && b.dl !== undefined) put('d' + b.dl, i); else if (b.kind === 'p' && b.text.length < 160) put('p' + b.up, i); });
  const scale = (kind, M, about) => { // one measure that most of the members name, each once
    const by = new Map(); M.forEach((m, k) => { for (const s of m.spans) { let g = by.get(s.d); if (!g) by.set(s.d, g = new Map()); if (!g.has(k)) g.set(k, s); } });
    for (const [d, g] of by) if (d && g.size > 1 && (kind === 's' || g.size >= M.length * .6 || kind === 'h' && g.size > 2)) { const L = [...g].map(([k, s]) => ({ i: M[k].i, t: M[k].t, s })); if (L.filter(x => !x.s.exact).length < 2 && !(kind === 't' && L.some(x => !x.s.exact))) continue; out.push({ kind, d, members: L, about, all: M.map(m => m.i) }); } };
  for (const [key, all] of groups) {
    const kind = key[0]; if (all.length < 2) continue; const b0 = B[all[0]];
    if (kind === 't') { const h = ix.table.get(b0.table), head = h !== undefined && h !== all[0] ? B[h].cells || [] : [], wide = Math.max(...all.map(i => B[i].cells.length)), cap = B.filter(x => x.kind === 'caption' && x.of !== undefined && x.of === (b0.root || b0.table)).map(x => x.text); for (let c = 0; c < wide; c++) { const spans = all.map(i => ({ i, spans: (B[i].cells[c] || '').length < 90 ? spansIn(B[i].cells[c] || '', head[c] || ' ') : [] })); if (spans.filter(x => x.spans.length).length > 1) { const n = out.length; scale('t', spans, [head.join(' '), ...cap, ...b0.path].join('\n')); for (const s of out.slice(n)) { s.col = c; s.head = h; } } } continue; }
    const under = i => { const T = [B[i].text]; if (kind === 'h' || kind === 'd') for (let j = i + 1; j < B.length && B[j].kind !== 'h' && !(kind === 'd' && B[j].kind === 'dt') && T.length < 14; j++) if (seen(B[j]) && B[j].text.length < 200) T.push(B[j].text); return T; };
    scale(kind, all.map(i => ({ i, spans: under(i).flatMap((t, k) => spansIn(spell(t), k && /^\W*(?:for |pro |für |pour )?\d+ \p{L}+\W*$/iu.test(spell(t)) ? ' ' : '')) })), b0.path.join('\n'));
  }
  B.forEach((b, i) => { if (!seen(b) || b.cells || b.kind === 'h' || b.kind === 'pre' || b.text.length > 1500) return; const S = sentences(b.text).flatMap(s => s.split(/(?<=;)\s+/)); if (S.length < 2 && !/,/.test(b.text)) return; const parts = S.length > 1 ? S : b.text.split(/(?<=,)\s+(?=\p{L}*\s*(?:\d|under|over|up to|from|children|adults|aged))/iu); scale('s', parts.map(t => ({ i, t, spans: spansIn(t) })), [...b.path, b.label || ''].join('\n')); });
  // one limit alone, "over 1 500 the delivery is free"
  B.forEach((b, i) => { if (!seen(b) || b.cells || b.kind === 'h' || b.kind === 'pre' || b.text.length > 900) return; for (const t of sentences(b.text)) { const X = spansIn(t); if (X.length === 1 && (X[0].a === -Infinity || X[0].z === Infinity) && !out.some(s => s.members.some(m => m.i === i && s.d === X[0].d))) out.push({ kind: '1', d: X[0].d, members: [{ i, t, s: X[0] }], about: [...b.path, b.label || ''].join('\n'), all: [i] }); } });
  kept.set(ix, out); return out;
}
// what the page adds to such a line in the words of the question, and takes back or limits: "saver tickets are never refunded"
const LIMITS = /(?<!\p{L})(?:not|no|never|only|except|unless|cannot|excluding|however|but|regardless|ne\p{L}*|pouze|jen|kromě|nicht|nur|außer|sauf|seulement|pas|salvo|solo)(?!\p{L})/iu;
function limits(ix, i, T) { const { B } = ix, b = B[i], out = []; for (let j = 0; j < B.length; j++) { const x = B[j]; if (x === b || x.up !== b.up || x.kind === 'h' || x.cells || x.hidden || x.edge !== b.edge || Math.abs(j - i) > 24 || !together(x, b) || x.text.length > 500 || b.list !== undefined && x.list === b.list) continue; if (sentences(x.text).some(s => { const bag = new Set(wordsOf(s)); return LIMITS.test(s) && T.some(t => degree(t, w => bag.has(w)) >= .7); })) out.push(j); } return out.slice(0, 3); }
const SAID = { folk: 'people' }, SMALL_TALK = /^(?:i|my|me|get|got|have|need|want|book|buy|order|take|do|pay|go|back|people|cost|price|much|many|after|before|over|under|above|below|within|than|more|less|old|year|kolik|stojí|stát|kosten|kostet|zaplatím|platí\p{L}*|coûte|cuesta|when|if|allow|possible)$/u;
// { at, lines, soft, doubt } for the question, or null where the page has no scale for it
const MAY = /(?<!\p{L})(?:can|may|could|am i|is|are|allowed|old enough|too (?:old|young|big|heavy|small)|můžu|smí\p{L}*|může|darf|kann|puis-je|peut|peux|puedo|puede)(?!\p{L})/iu;
// matching an age alone does not establish a fare class. a name that
// appears only on another band is a reason to leave the choice open.
function otherClass(B, s, selected, terms) {
  if (s.d !== 'age' || s.kind !== 't' || selected.length !== 1) return;
  const labels = m => {
    const cells = B[m.i].cells;
    return new Set(wordsOf([s.col > 0 ? cells[0] : '', cells[s.col].slice(0, m.s.at)].join(' ')));
  };
  const these = labels(selected[0]), others = new Set(s.members.flatMap(m => [...labels(m)]));
  return terms.find(t => degree(t, w => others.has(w)) >= .75 && degree(t, w => these.has(w)) < .75);
}
export function inCase(ix, q) {
  const C = casesOf(q); if (!C.length) return null; q = C.q; const { B } = ix, L = scales(ix), kind = kindOf(q), tops = new Set(L.length ? B.filter(x => x.kind === 'h' && x.level === 1).flatMap(x => wordsOf(x.text)) : []); let best = null;
  for (const c of C) {
    const left = q.slice(0, c.at), before = c.d === 'age' ? ageSubject(ix, left) : left;
    const rest = before + ' ' + q.slice(c.end), T = termsOf(ix, rest).filter(t => !t.kind && !SMALL_TALK.test(t.key) && !SMALL_TALK.test(t.word.toLowerCase()) && !/^\d/.test(t.key)), own = c.word ? termsOf(ix, c.word).map(t => t.key) : [];
    for (const s of L) {
      if (s.d !== c.d) continue;
      const V = [...new Set(s.members.map(m => m.i))], text = [s.about, ...V.map(i => [B[i].text, B[i].label || ''].join(' '))].join('\n'), bag = new Set(wordsOf(text)), near = { has: w => bag.has(w) || ix.title.has(w) || tops.has(w) }, hit = T.filter(t => !own.includes(t.key)).map(t => ({ t, d: degree(t, w => near.has(w)) })), W = hit.reduce((a, x) => a + x.t.idf, 0), got = hit.reduce((a, x) => a + x.t.idf * (x.d >= .5 ? 1 : 0), 0), cover = W ? got / W : 1, lost = hit.filter(x => x.d < .5);
      const alone = s.kind !== '1' && !(s.d === 'time' || !s.d || s.d === 'age' && kind !== 'money') && L.filter(x => x.d === s.d && x.kind !== '1').length === 1 && hit.every(x => x.d >= .5 || !x.t.n && !x.t.name && !x.t.id), sole = s.kind === '1' && s.d === 'age' && kind !== 'money' && L.filter(x => x.d === 'age').length === 1 && /(?<!\p{L})(?:can|may|could|am i|allowed|old enough|too (?:old|young)|můžu|smím|darf|kann|puis-je|peux|puedo)(?!\p{L})/iu.test(q) && hit.some(x => x.d >= .5) && !lost.some(x => x.t.name || x.t.id); if (!sole && (cover < (s.kind === '1' ? .7 : .45) && !alone || s.kind === '1' && hit.filter(x => x.d >= .5).length < 2 || lost.some(x => (x.t.name || x.t.id) && !x.t.n))) continue;
      const inside = s.members.filter(m => holds(m.s, c.v));
      // "from 10", "from 50": 60 pieces are over both limits, and the nearer one is meant
      let pick = inside; if (inside.length > 1) { const one = s.members.every(m => m.s.z === Infinity || m.s.exact) ? inside.filter(m => m.s.a === Math.max(...inside.map(x => x.s.a))) : s.members.every(m => m.s.a === -Infinity || m.s.exact) ? inside.filter(m => m.s.z === Math.min(...inside.map(x => x.s.z))) : inside; pick = one; }
      // rows that differ in something else the question names: "a small van for 5 days"
      if (pick.length > 1) { const most = m => { const w = new Set(wordsOf([m.t || B[m.i].text, B[m.i].label || ''].join(' '))); return hit.filter(x => degree(x.t, y => w.has(y)) >= .7).length; }, top = Math.max(...pick.map(most)), few = pick.filter(m => most(m) === top); if (few.length < pick.length) pick = few; }
      const says = i => { let t = [B[i].text, B[i].label || ''].join(' '); if (B[i].kind === 'h' || B[i].kind === 'dt') for (let j = i + 1; j < B.length && B[j].kind !== 'h' && B[j].kind !== 'dt'; j++) t += '\n' + B[j].text; return t; }, told = !kind || !pick.length || kind === 'date' || pick.some(m => gives(kind, says(m.i).replace(m.s.text, ' ')) || (kind === 'money' ? B[m.i].cells || B[m.i].kind === 'dd' || gives('percent', says(m.i)) : /^(?:number|percent|duration)$/.test(kind)) && /\d/.test(says(m.i).replace(m.s.text, ' ')) || kind !== 'money' && /(?<!\p{L})(?:no|none|not)(?!\p{L})/iu.test(says(m.i)) || /(?<!\p{L})(?:free|no (?:charge|fee|refund|cost)|nothing|not? \p{L}*refund\p{L}*|full|half|zdarma|kostenlos|gratuit\p{L}*|gratis|ask|request|talk to|contact|custom|quote|individual\p{L}*)(?!\p{L})/iu.test(says(m.i)));
      const score = cover + (told ? .5 : 0) + (pick.length === 1 ? .3 : 0) + (s.kind === 't' ? .1 : 0); if (!best || score > best.score) best = { score, s, c, pick, told, cover, lost: lost.map(x => x.t), T };
    }
  }
  if (!best) return null; const { s, c, pick, told, cover, lost, T } = best, lines = new Map(), at = pick.length && (told || pick.length > 1) ? [...new Set(pick.map(m => m.i))] : [...new Set(s.members.map(m => m.i))], put = i => { if (!lines.has(i)) lines.set(i, line(B[i])); };
  if (at.length > 14 || !pick.length && cover < .75) return null; if (s.kind === 't') { const cap = B.findIndex(x => x.kind === 'caption' && x.of !== undefined && x.of === (B[at[0]].root || B[at[0]].table)); if (cap >= 0) put(cap); if (s.head !== undefined) put(s.head); }
  for (const i of at) { if (B[i].kind === 'dd' && B[i].label) for (let j = i - 1; j >= 0 && B[j].dl === B[i].dl; j--) if (B[j].kind === 'dt') { put(j); break; } put(i); if (B[i].kind === 'h' || B[i].kind === 'dt') for (let j = i + 1, left = 500; j < B.length && B[j].kind !== 'h' && B[j].kind !== 'dt' && left > 0 && !B[j].edge; j++) { if (B[j].kind === 'button') continue; put(j); left -= B[j].text.length; } if (s.kind === 'p') for (let j = i + 1; j < B.length && B[j].kind !== 'h' && !B[j].edge && j < i + 3 && !s.members.some(m => m.i === j) && B[j].text.length < 200; j++) put(j); }
  for (const j of limits(ix, at[0], s.kind === 't' && s.head !== undefined ? [...T, ...termsOf(ix, B[s.head].text).filter(t => t.word.length > 3 || t.key === 'back')] : T)) put(j); const word = c.text, doubt = !pick.length ? s.kind === '1' ? `that is said of “${s.members[0].s.text}” and not of ${word}` : `none of these lines is said to hold for ${word}` : pick.length > 1 ? `${word} fits ${pick.length} of these lines` : !told ? `the line for ${word} does not give what was asked for` : lost.some(t => !t.n) ? `the page does not mention ${lost.filter(t => !t.n).map(t => t.word).join(', ')}` : '';
  // the limit of the very thing that was asked about settles it either way
  const other = otherClass(B, s, pick, T);
  if (other) return { at, lines, sure: false, near: true, doubt: `this row covers the age, but “${other.word}” matches another category` };
  const no = !!ix.doc.bound && !pick.length && s.kind === '1' && MAY.test(q); return { at, lines, doubt: no ? '' : doubt, sure: no || pick.length === 1 && told && cover >= .6, span: pick[0]?.s.text, score: best.score };
}
// "do I get my money back if I cancel", with no word on when: each line of such a scale is true for somebody, so one alone is no answer.
// what is missing beside the lines that are shown
export function besides(ix, q, shown) {
  const { B } = ix, C = casesOf(q), low = new Set(wordsOf(q)), out = new Set(); if (/(?<!\p{L})(?:at (?:most|least)|maxim\p{L}*|minim\p{L}*|(?:long|short|high|low|larg|small|old|young|earli|lat|cheap|great|bigg)est|most|least|first|last|up to|limit)(?!\p{L})/iu.test(q)) return []; for (const s of scales(ix)) {
    if (s.kind === 's' || s.kind === '1' || s.kind === 'p' || C.some(c => c.d === s.d) || s.members.length > 8 || s.members.length < s.all.length) continue; const M = [...new Set(s.members.map(m => m.i))], on = M.filter(i => shown.includes(i)); if (on.length === M.length) continue; const over = new Set([...wordsOf(s.about), ...ix.title]);
    // a column that is asked for by its name, "what do I get back" under "You get back"
    const named = s.head !== undefined && (B[s.head].cells || []).some((c, k) => { const W = wordsOf(c).filter(w => !/^(?:you|we|your|our|the|a|an|i|my|of|to|in)$/.test(w)); return k !== s.col && W.length > 1 && W.every(w => low.has(w)); }); if (!on.length && !(named && shown.some(j => B[j].up === B[M[0]].up))) continue;
    const T = termsOf(ix, q).filter(t => !t.kind && degree(t, w => over.has(w)) < .7), hit = i => { const w = new Set(wordsOf([B[i].text, B[i].label || ''].join(' '))); return T.filter(t => degree(t, x => w.has(x)) >= .7); }; if (on.length && T.some(t => on.some(i => hit(i).includes(t)) && M.some(i => !on.includes(i) && !hit(i).includes(t)))) continue;
    if (M.reduce((a, i) => a + B[i].text.length, 0) > 1400) continue; if (s.head !== undefined && !shown.includes(s.head)) out.add(s.head); for (const i of M) if (!shown.includes(i)) out.add(i);
  } return [...out];
}
// the days of the week a line holds for: "Mon to Sat", "Daily, not 25 December", "Weekends"
const WEEK = [['mon', 'po', 'lun'], ['tue', 'út', 'mar'], ['wed', 'st', 'mer'], ['thu', 'čt', 'jeu'], ['fri', 'pá', 'ven'], ['sat', 'so', 'sam'], ['sun', 'ne', 'dim']], NAMES = [/^(?:mon(?:days?)?|pondělí|pondělky?|po|montags?|lundis?|lunes)$/iu, /^(?:tue(?:s|sdays?)?|úterý|úterky?|út|dienstags?|mardis?|martes)$/iu, /^(?:wed(?:s|nesdays?)?|střed[auy]|st|mittwochs?|mercredis?|miércoles)$/iu, /^(?:thu(?:rs?|rsdays?)?|čtvrtk[uy]|čtvrtek|čt|donnerstags?|jeudis?|jueves)$/iu, /^(?:fri(?:days?)?|pátk[uy]|pátek|pá|freitags?|vendredis?|viernes)$/iu, /^(?:sat(?:urdays?)?|sobot[auy]|so|samstags?|samedis?|sábados?)$/iu, /^(?:sun(?:days?)?|neděl[eií]|ne|sonntags?|dimanches?|domingos?)$/iu];
const DAYWORD = '(?:mon|tue|wed|thu|fri|sat|sun)(?:s|rs?|days?|sdays?|nesdays?|rsdays?|urdays?)?|pondělí|úterý|střed[auy]|čtvrtek|čtvrtk[uy]|pátek|pátk[uy]|sobot[auy]|neděl[eií]|(?:mon|diens|donners|frei|sams|sonn)tags?|mittwochs?|(?:lun|mar|mercre|jeu|vendre|same)dis?|dimanches?', dayNo = w => NAMES.findIndex(r => r.test(w));
const DAYS = new RegExp(`(?<!\\p{L})(${DAYWORD})\\.?(?:\\s*(to|through|thru|until|–|—|-|až|bis|au|à)\\s*(${DAYWORD})\\.?)?(?!\\p{L})`, 'giu'), EACH = /(?<!\p{L})(?:daily|every ?day|all (?:week|days)|(?:7|seven) days(?: a week)?|24\/7|denně|každý den|täglich|tous les jours)(?!\p{L})/iu, WORKDAYS = /(?<!\p{L})(?:weekdays|working days|business days|všední dny|pracovní dny|werktags?|en semaine)(?!\p{L})/iu, WEEKEND = /(?<!\p{L})(?:weekends?|víkend\p{L}*|wochenende|week-ends?)(?!\p{L})/iu, BUT = /(?<!\p{L})(?:not|except|excluding|but not|apart from|kromě|mimo|außer|sauf)(?!\p{L})/iu;
export function daysIn(t) {
  const out = new Set(), cut = BUT.exec(t), say = cut ? t.slice(0, cut.index) : t; let any = false; if (EACH.test(say)) { any = true; for (let d = 0; d < 7; d++) out.add(d); } if (WORKDAYS.test(say)) { any = true; for (let d = 0; d < 5; d++) out.add(d); } if (WEEKEND.test(say)) { any = true; out.add(5); out.add(6); }
  for (const m of say.matchAll(DAYS)) { const a = dayNo(m[1]), z = m[3] ? dayNo(m[3]) : a; if (a < 0 || z < 0) continue; any = true; for (let d = a; ; d = (d + 1) % 7) { out.add(d); if (d === z) break; } } if (cut && any) for (const m of t.slice(cut.index).matchAll(DAYS)) { const a = dayNo(m[1]); if (!/^\W*(?:the )?(?:first|last|\d)/i.test(t.slice(cut.index + cut[0].length, cut.index + m.index))) out.delete(a); } return any ? out : null;
}
// "on a Saturday": the lines of a timetable or of opening hours that hold for that day, in the table or the section the question names
// a line about the day in another part of the page is about something else, unless it speaks of being open or of what was asked
const SHUT = /(?<!\p{L})(?:open\p{L}*|clos(?:e|es|ed|ing)|shut|hours|otev[řr]\p{L}*|zav[řr]\p{L}*|geöffnet|geschlossen|ouvert\p{L}*|fermé\p{L}*|abierto|cerrado)(?!\p{L})/iu;
export function onDay(ix, q) {
  const { B } = ix, asked = [...q.matchAll(DAYS)].filter(m => !m[3]).map(m => dayNo(m[1])), wanted = asked.length === 1 ? asked : !asked.length && WEEKEND.test(q) ? [5, 6] : []; if (!wanted.length) return null; const T = termsOf(ix, q.replace(DAYS, ' ').replace(WEEKEND, ' ')).filter(t => !t.kind && !SMALL_TALK.test(t.word.toLowerCase()) && !/^(?:day|days|time|times|open|opens|opening|opened|close|closes|closed|closing|hours?|otevřen\p{L}*|zavřen\p{L}*|run|runs|last|first|next|back|leave|leaves|depart\p{L}*|arrive\p{L}*|otevřeno|zavřeno|visit|come|get|start|starts|end|ends|january|february|march|april|may|june|july|august|september|october|november|december)$/iu.test(t.word) && !/^\d/.test(t.word));
  const groups = new Map();
  B.forEach((b, i) => {
    if (!b.text || b.hidden || b.data || b.edge || b.kind === 'h' || b.head || b.text.length > 220 || b.by) return;
    const d = daysIn(b.kind === 'dd' && b.label ? `${b.label}: ${b.text}` : b.text);
    // two labelled timetables under one heading have separate opening hours
    const intro = b.list && !b.dl && surroundings(B, i).intro;
    const key = b.table !== undefined ? 't' + b.table : b.dl !== undefined ? 'd' + b.dl : intro ? 'l' + b.list : 's' + b.up;
    let g = groups.get(key);
    if (!g) groups.set(key, g = { key, intro, all: 0, L: [] });
    g.all++;
    if (d && (b.table !== undefined || /\d[:.]?\d*|closed|zavřeno|geschlossen|fermé|cerrado/iu.test(b.text))) g.L.push({ i, d });
  });
  const out = [], opening = SHUT.test(q) && !/\d/.test(q) && ['date', 'time'].includes(kindOf(q));
  for (const g of groups.values()) {
    if (!g.L.length || g.key[0] === 't' && g.L.length < g.all * .6) continue;
    const b0 = B[g.L[0].i], intro = g.intro?.text || '';
    const cap = b0.table === undefined ? intro : B.filter(x => x.kind === 'caption' && x.of === (b0.root || b0.table)).map(x => x.text).join('\n');
    const about = [cap, ...b0.path].join('\n'), bag = new Set([...wordsOf(about), ...ix.title]), text = new Set(g.L.flatMap(x => wordsOf(B[x.i].text)));
    // a fully named timetable is useful even when it contains just one day
    const name = wordsOf(intro);
    g.named = opening && name.length && T.length && name.every(w => T.some(t => degree(t, x => x === w) >= .7)) &&
      T.every(t => degree(t, w => bag.has(w)) >= .7) && g.L.every(r => gives('time', B[r.i].text) || SHUT.test(B[r.i].text));
    if (g.L.length < 2 && !g.named) continue;
    const hit = T.filter(t => degree(t, w => bag.has(w)) >= .7).length, deep = T.filter(t => degree(t, w => bag.has(w) || text.has(w)) >= .7).length; // "from Aldmouth" and "to Aldmouth" are two tables
    let way = 0; for (const m of q.matchAll(/(?<!\p{L})(from|to|z|do|von|nach|de|à)\s+(\p{Lu}[\p{L}'’-]+)/gu)) { const at = about.indexOf(m[2]), to = about.search(/\s(?:to|do|nach|à|→|–|-)\s/); if (at < 0 || to < 0) continue; way += /^(?:from|z|von|de)$/i.test(m[1]) === at < to ? 1 : -1; } out.push({ g, hit, deep, way, cap, over: t => degree(t, w => bag.has(w)) >= .7, knows: t => degree(t, w => bag.has(w) || text.has(w)) >= .7 }); }
  if (!out.length) return null;
  const most = Math.max(...out.map(x => x.hit + x.way)), tied = out.filter(x => x.hit + x.way === most);
  const named = tied.filter(x => x.g.named), L = named.length ? named : tied;
  if (L.some(x => T.some(t => (t.name || t.id) && !x.knows(t))) || T.length && most <= 0 && !L.some(x => x.deep)) return null;
  // on a long page a day alone is no reason to take the first list that has one
  if (!T.length && out.length > 1 || T.length && Math.max(...L.map(x => x.deep)) < Math.ceil(T.length * .4)) return null; const lines = new Map(), at = [], put = i => { if (!lines.has(i)) lines.set(i, line(B[i])); };
  for (const x of L) { const need = T.filter(t => !x.over(t) && x.knows(t)), rows = x.g.L.filter(r => wanted.some(d => r.d.has(d)) && need.every(t => { const w = new Set(wordsOf(B[r.i].text)); return degree(t, y => w.has(y)) >= .7; })); if (!rows.length) continue; const b0 = B[rows[0].i]; if (b0.table !== undefined) { const c = B.findIndex(y => y.kind === 'caption' && y.of !== undefined && y.of === (b0.root || b0.table)); if (c >= 0) put(c); if (ix.table.has(b0.table)) put(ix.table.get(b0.table)); } for (const r of rows) { if (B[r.i].kind === 'dd') for (let j = r.i - 1; j >= 0 && B[j].dl === B[r.i].dl; j--) if (B[j].kind === 'dt') { put(j); break; } put(r.i); at.push(r.i); } }
  if (named.length) {
    // a missing day belongs to this timetable too. never fill it in from the next office.
    const absent = !at.length;
    if (absent) for (const { g } of named) for (const { i } of g.L) { at.push(i); put(i); }
    if (at.length > 14) return null;
    const complete = !absent && wanted.every(d => named.some(x => x.g.L.some(row => row.d.has(d))));
    return { at, lines, near: true, sure: complete && named.length === 1,
      doubt: !complete ? 'the named timetable is missing a requested day' : 'more than one timetable has that name' };
  }
  if (!at.length || at.length > 14) return null; for (const j of limits(ix, at[0], T)) put(j);
  // another line on that day, "on the last saturday of each month it stays shut", has to be weighed and not only listed
  const mine = new Set(at.map(i => B[i].up)); if (B.some((b, i) => !lines.has(i) && (mine.has(b.up) || SHUT.test(b.text) || T.some(t => degree(t, w => ix.bag(i).has(w)) >= .7)) && b.text && !b.hidden && !b.edge && !b.data && !b.by && b.kind !== 'h' && b.kind !== 'caption' && !out.some(x => x.g.L.some(r => r.i === i)) && b.table === undefined && (d => d && wanted.some(w => d.has(w)))(daysIn(b.text)))) return null;
  return { at, lines, weak: true, sure: L.length === 1, doubt: `${L.length} lists on this page hold for that day` };
}
// "for free": every line that gives something for nothing, since each may do it for somebody else. "step-free" and "free trial" are none
const GRATIS = /(?<![\p{L}-])(?:free(?: of charge| entry| admission)?|no charge|at no cost|zdarma|bezplatn\p{L}*|kostenlos|kostenfrei|gratuit\p{L}*|gratis)(?!\p{L}|[- ](?:trial|time|space|to |from |software|kick|market|will|speech|hand|range|account|plan|tier))/iu;
export function forFree(ix, q) {
  if (!/(?<!\p{L})(?:for free|free of charge|free (?:entry|admission|of cost)|(?:get|go) in free|zdarma|bezplatně|kostenlos|gratuitement|gratis)(?!\p{L})/iu.test(q) || !/^\W*(?:when|who|how|can|is|are|what|which|kdy|kdo|wann|wer|quand|qui)(?!\p{L})/iu.test(q)) return null; const { B } = ix, T = termsOf(ix, q.replace(GRATIS, ' ').replace(/(?<!\p{L})for free(?!\p{L})/iu, ' ')).filter(t => !t.kind && !SMALL_TALK.test(t.word.toLowerCase()) && !/^(?:free|enter|entry|visit|visitors?|in|admission|come|go|goes|see|charge|zdarma|ticket|tickets)$/iu.test(t.word) && !ix.title.has(t.key)); if (T.length) return null;
  const L = B.map((b, i) => i).filter(i => { const b = B[i]; return b.text && !b.hidden && !b.edge && !b.data && b.kind !== 'h' && b.kind !== 'dt' && b.kind !== 'button' && b.kind !== 'caption' && !b.by && b.text.length < 500 && (GRATIS.test(b.text) || GRATIS.test(b.label || '')); }); if (L.length < 2 || L.length > 6) return null;
  const lines = new Map(); for (const i of L) { if (B[i].kind === 'dd') for (let j = i - 1; j >= 0 && B[j].dl === B[i].dl; j--) if (B[j].kind === 'dt') { lines.set(j, line(B[j])); break; } if (B[i].table !== undefined && ix.table.has(B[i].table)) lines.set(ix.table.get(B[i].table), line(B[ix.table.get(B[i].table)])); lines.set(i, line(B[i])); } return { at: L, lines, sure: true };
}
// "on version 2.2": the page says from which version on something is there, and need not name the asker's
const FROM_VERSION = /(?<!\p{L})(?:needs?|requires?|required|since|from|as of|added in|new in|introduced in|available (?:in|from|since)|at least|minimum|starting (?:with|in|from)|removed in|dropped in|deprecated (?:in|since)|until|up to|before|older than|newer than|od|vyžaduje|potřebuje|ab|seit|depuis|desde)\s+(?:\p{L}+\s+){0,3}v?\d+(?:\.\d+)*|\d+(?:\.\d+)*\s*(?:\+|(?:or|and|nebo|oder|ou) (?:newer|later|above|higher|up|older|earlier|below|novější|vyšší|neuer|höher|plus|supérieur\p{L}*))/iu;
export function sinceVersion(ix, q) {
  const { B } = ix, m = /(?<![\p{L}\d.])(?:(?:version|verze|release|v)\s?(\d+(?:\.\d+)*)|(?:\p{Lu}[\p{L}.+#]*)\s+(\d+(?:\.\d+)+|\d{1,2})|(\d+(?:\.\d+)+))(?![\d\p{L}]|\.\d)/u.exec(q); if (!m || !/^\W*(?:can|could|does|do|is|are|will|may|what|which|how|funguje|můžu|lze|kann|läuft)(?!\p{L})/iu.test(q) || /(?<!\p{L})(?:new|changed?|chang\p{L}*|released?|between|from .* to|upgrad\p{L}*|migrat\p{L}*|differ\p{L}*)(?!\p{L})/iu.test(q)) return null; const v = m[1] || m[2] || m[3]; if (B.some(b => b.text && !b.hidden && new RegExp(`(?<![\\d.])${v.replace(/\./g, '\\.')}(?!\\d|\\.\\d)`).test(b.text))) return null;
  const T = termsOf(ix, q.replace(m[0], m[2] ? m[0].replace(m[2], ' ') : ' ')).filter(t => !t.kind && !SMALL_TALK.test(t.word.toLowerCase()) && !/^(?:use|run|runs|work|works|support\p{L}*|install|compatible|version|with|on|ok|okay|enough)$/iu.test(t.word) && !ix.title.has(t.key)); if (!T.length) return null; const L = [];
  B.forEach((b, i) => { if (!b.text || b.hidden || b.edge || b.data || b.kind === 'h' || b.by) return; for (const s of b.cells ? [b.text] : sentences(b.text)) { if (!FROM_VERSION.test(s)) continue; const w = new Set(wordsOf(`${s} ${b.label || ''}`)); if (T.every(t => degree(t, x => w.has(x)) >= .7)) { L.push(i); break; } } }); if (!L.length || L.length > 3) return null;
  const lines = new Map(); for (const i of L) { if (B[i].table !== undefined && ix.table.has(B[i].table)) lines.set(ix.table.get(B[i].table), line(B[ix.table.get(B[i].table)])); lines.set(i, line(B[i])); } return { at: L, lines, weak: true, sure: false, doubt: `${v} itself is not named on the page, the line says which versions it holds for` };
}
// "on 8 January": a line that says from which day to which something holds, and the day of the question falls between them
const MONTH = w => { if (!w) return -1; const m = [...months(w[0].toUpperCase() + w.slice(1).toLowerCase())]; return m.length === 1 ? m[0] : -1; }, DATE = String.raw`(\d{1,2})(?:st|nd|rd|th|\.)?(?:\s+(?:of\s+)?(\p{L}{3,}))?(?:,?\s+((?:19|20)\d\d))?`;
const RANGE = new RegExp(`(?<![\\d.:])${DATE}\\s*(?:to|until|till|–|—|-|and|až|a|do|bis|und|au|et)\\s*${DATE}(?![\\d:])`, 'giu'), ASKED_DAY = /(?<![\d.:])(\d{1,2})(?:st|nd|rd|th|\.)?\s+(?:of\s+)?(\p{L}{3,})(?:,?\s+((?:19|20)\d\d))?|(?<!\p{L})(\p{L}{3,})\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+((?:19|20)\d\d))?(?!\d)/iu;
// a day that no such span has in it: the spans are what the page says to that
export const offDate = (ix, q) => onDate(ix, q, true);
export function onDate(ix, q, off = false) {
  const m = ASKED_DAY.exec(q); if (!m) return null; const month = MONTH(m[2] || m[4]), day = +(m[1] || m[5]), year = +(m[3] || m[6] || 0); if (month < 0 || day < 1 || day > 31) return null; const { B } = ix, L = [], T = termsOf(ix, q.replace(m[0], ' ')).filter(t => !t.kind && !SMALL_TALK.test(t.word.toLowerCase()) && !/^(?:visit|come|go|enter|open|closed?|day|date|on)$/iu.test(t.word) && !ix.title.has(t.key));
  B.forEach((b, i) => { if (!b.text || b.hidden || b.edge || b.data || b.by || b.kind === 'h' || b.text.length > 900) return; for (const s of b.cells ? [b.text] : sentences(b.text)) for (const r of s.matchAll(RANGE)) { const z = MONTH(r[5] || ''), a = r[2] ? MONTH(r[2]) : z; if (z < 0 || a < 0) continue; const yz = +(r[6] || 0), ya = +(r[3] || 0) || (yz && a > z ? yz - 1 : yz); if (year && yz && (year < ya || year > yz)) continue; const at = month * 40 + day, from = a * 40 + +r[1], to = z * 40 + +r[4], inside = from <= to ? at >= from && at <= to : at >= from || at <= to, w = new Set([...wordsOf(s), ...wordsOf([...b.path, b.label || ''].join(' '))]), hit = T.filter(t => degree(t, x => w.has(x)) >= .7).length; if (T.length && hit < T.length) continue; L.push({ i, inside }); } });
  const on = L.filter(x => x.inside); if (off) { const at = [...new Set(L.map(x => x.i))]; return on.length || !at.length || at.length > 2 ? null : { at, lines: new Map(at.map(i => [i, line(B[i])])), sure: false, doubt: `${m[0].trim()} is not within what it says` }; } if (on.length !== 1 || L.length > 6) return null; const i = on[0].i, lines = new Map(); if (B[i].table !== undefined && ix.table.has(B[i].table)) { const h = ix.table.get(B[i].table); lines.set(h, line(B[h])); } lines.set(i, line(B[i])); return { at: [i], lines, weak: true, sure: true };
}
