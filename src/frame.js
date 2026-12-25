// what a question asks for, apart from the way it is put: "show me the number for x" and "which code matches x" want the same as
// "what is the number of x". and what a statement settles by its form, where the page has no need to repeat the verb of the
// question: a stretch of time tells when a thing opens and closes, "sleeps 40" counts people, "under 16" takes in a child of 12.
import { sentences, stem, synonyms, WORD } from './lex.js';

const WH = '(?:what|which|how|when|where|who|whom|whose|why)', DET = '(?:the|an?|its|their|your|our|my|all|every|each|this|that|[“"„\'‘]|\\p{Lu}{2,}|\\p{Lu}[\\p{L}]+(?:[\'’]s)?\\s)';
const TELL = new RegExp(`^\\s*(?:please\\s+)?(?:(?:could|can|would|will) you\\s+(?:please\\s+)?)?(?:show|give|tell|find|look up|get|fetch|state|say|print|return|report|extract|quote|provide|check|see)\\s+(?:(?:me|us|out|up)\\s+)*(?:please\\s+)?(?=(${WH}\\s)|(${DET}))`, 'iu');
const WISH = new RegExp(`^\\s*(?:please,?\\s+|(?:i|we)(?:['’]d| would) like to know\\s+|(?:i|we) (?:want|need) to know\\s+|do you know\\s+|i wonder\\s+)(?=${WH}\\s)`, 'iu');
const CZ = /^\s*(?:prosím,?\s+)?(?:řekni|řekněte|ukaž|ukažte|najdi|najděte|uveď|uveďte|napiš|napište|zjisti|zjistěte)\s+(?:(?:mi|nám)\s*,?\s*)?(?=((?:kolik|kdy|kde|kdo|co|jak\p{L}*|kter\p{L}*|proč|odkud|kam)\s)?)/iu;
export function plainly(q) {
  const cz = CZ.exec(q); if (cz) { const rest = q.slice(cz[0].length); return cz[1] ? rest : 'Jaká je ' + rest; }
  const w = WISH.exec(q); if (w) return q.slice(w[0].length); const t = TELL.exec(q); if (!t) return q; const rest = q.slice(t[0].length).replace(/[.\s]+$/, ''); if (!rest || rest.split(/\s+/).length < 2) return q;
  // "tell me what x is": the words of a question in another order do no harm
  return (t[1] ? rest : (/^(?:all|every|each)\s/i.test(rest) ? 'What are ' : 'What is ') + rest) + (/\?$/.test(rest) ? '' : '?');
}

// verbs that lay one thing beside its name, number or sign
const PAIRS = /^(?:match|correspond|stand|denot|represent|signif|belong|goe?|equal|assign|indicat|identif|refer|mean|carr|bear|odpovíd|znamen|označ|patř)/, CLASS = /^(?:items?|things?|objects?|goods|products?|materials?|ones?|stuff|kinds?|types?|sorts?|věci|věc|předměty|položky|položka)$/i;
export function loosen(q, terms) {
  const asks = /^\s*(?:\p{L}+\s+){0,2}?(?:what|which|kter|jak|co(?!\p{L}))/iu.test(q), light = t => { t.light = true; t.w = Math.min(t.w, .3); }, firm = t => !t.soft && !t.light && !t.verb && !t.want;
  // only where something else says what it is about: a name, a thing
  if (asks) for (const t of terms) if (!t.id && !t.num && !t.name && PAIRS.test(t.key) && (t.verb || t.role === 'verb' || /^(?:matches|corresponds|stands|denotes|represents|belongs|goes|means|refers|identifies|indicates)$/i.test(t.word)) && terms.some(x => x !== t && firm(x))) light(t);
  // "máte otevřeno", "co musím": who has or must it is the page and the reader
  for (const t of terms) if (/^(?:máte|máme|mám|mají|musím|musíme|můžu|můžeme|mohu)$/iu.test(t.word) && !t.soft && terms.some(x => x !== t && !x.soft && !x.light)) light(t);
  // "which items cannot be renewed" asks what cannot be renewed: the word for anything at all is no condition
  const c = /^\s*(?:what|which|kter\p{L}*|jak\p{L}*)\s+(?:(?:other|kind of|type of|sort of)\s+)?(\p{L}+)\s+(?=(?:is|are|can|cannot|can['’]t|may|must|should|will|do|does|has|have|need|se|si|je|jsou|lze|smí|nesmí|nelze|nejsou)(?!\p{L}))/iu.exec(q)?.[1];
  if (c && CLASS.test(c)) for (const t of terms) if (t.word.toLowerCase() === c.toLowerCase() && terms.some(x => x !== t && !x.soft && !x.light)) { light(t); t.want = false; t.soft = true; }
}

// a clock time or a day at either end: "10:00 – 17:00", "from 1 May to 20 September", "Mon-Fri 8 to 4"
const CLOCK = '(?:\\d{1,2}[:.]\\d\\d(?:\\s?[ap]\\.?m\\.?)?|\\d{1,2}\\s?[ap]\\.?m\\.?|noon|midnight|poledne|půlnoc\\p{L}*)', MONTH = '(?:january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec|led\\p{L}*|únor\\p{L}*|břez\\p{L}*|dub\\p{L}*|květ\\p{L}*|červ\\p{L}*|srp\\p{L}*|září|říj\\p{L}*|listopad\\p{L}*|prosin\\p{L}*)', DATE = `(?:\\d{1,2}\\.?\\s+${MONTH}|${MONTH}(?:\\s+\\d{1,2})?|\\d{1,2}\\.\\s?\\d{1,2}\\.)`;
const JOIN = '\\s*(?:[-–—]|to|till|until|through|and|do|až)\\s*', STRETCH = new RegExp(`(?:${CLOCK})${JOIN}(?:${CLOCK})|(?:${DATE})${JOIN}(?:${DATE})`, 'iu');
export const stretch = text => STRETCH.test(text);
// the hours stand there alone. "cleaning runs from 8:00 to 9:00" under the heading hall says nothing of when the hall opens, and
// "closed from 1 may" says the opposite. a word that is neither a time nor one of the question's own speaks of something else
const TIMES = new RegExp(`${CLOCK}|${DATE}|${DAY_()}|\\d+`, 'giu'), PLAIN = /^(?:open(?:s|ing|ed)?|hours?|times?|from|to|till|until|through|and|or|the|on|in|at|is|are|we|it|our|daily|every|each|day|days|week|weekdays?|weekends?|all|year|round|summer|winter|spring|autumn|season|public|bank|holidays?|except|am|pm|noon|midnight|hod\p{L}*|od|do|až|a|v|ve|o|je|jsou|máme|otevřen\p{L}*|otevír\p{L}*|denně|každý|den|dny|víkend\p{L}*|svát\p{L}*|zim\p{L}*|lét\p{L}*|sezón\p{L}*|provozní|doba|hodiny|i|také)$/iu;
function DAY_() { return '(?<!\\p{L})(?:(?:Mon|Tues?|Wed(?:nes)?|Thu(?:rs?)?|Fri|Sat(?:ur)?|Sun)(?:day)?s?|Po|Út|St|Čt|Pá|So|Ne|pondělí|úterý|střed\\p{L}*|čtvrt\\p{L}*|pát\\p{L}*|sobot\\p{L}*|neděl\\p{L}*)(?!\\p{L})'; }
export const bareStretch = (S, known) => S.some(s => STRETCH.test(s) && (s.replace(TIMES, ' ').match(/\p{L}+/gu) || []).every(w => PLAIN.test(w) || known(w)));
export const OPENS = /^(?:open|otev\p{L}*|otv\p{L}*)$/iu, ENDS = /^(?:open|start|begin|begun|end|finish|clos|stop|last|run|otev\p{L}*|otv\p{L}*|zavír\p{L}*|zavř\p{L}*|začín\p{L}*|začát\p{L}*|konč\p{L}*|trv\p{L}*)$/iu;
// "the hut sleeps 40", "the hall seats 300": the verb is followed by the figure alone, and what is counted goes without saying
const HEADS = /^(?:people|person|persons|guest|visitor|passenger|adult|lid|osob|host)/i;
export const countsHeads = (key, text) => HEADS.test(key) && /(?<!\p{L})(?:sleep|seat|accommodat|hous|fit|hold|tak|carr)\p{L}*\s+(?:(?:up to|about|around|only|as many as)\s+)?\d+(?!\s*(?:[.,:]\d|%|\p{Sc}|\p{L}))/iu.test(text);

// how old the person is that a question speaks of, and which ages a line takes in
// "pětileté dítě", "ein vierjähriges Kind", "do šesti let": the figure is a word, and in Czech and German a part of one
const COUNTED = Object.fromEntries('jedno 1 dvou 2 tří 3 tři 3 čtyř 4 pěti 5 šesti 6 sedmi 7 osmi 8 devíti 9 deseti 10 jedenácti 11 dvanácti 12 třinácti 13 čtrnácti 14 patnácti 15 šestnácti 16 sedmnácti 17 osmnácti 18 zwei 2 drei 3 vier 4 fünf 5 sechs 6 sieben 7 acht 8 neun 9 zehn 10 elf 11 zwölf 12 dreizehn 13 vierzehn 14 fünfzehn 15 sechzehn 16 achtzehn 18'.split(' ').map((w, i, L) => i % 2 ? null : [w, L[i + 1]]).filter(Boolean)), yearsOld = s => s.replace(/(?<!\p{L})(\p{L}{3,10}?)(?=let(?:ý|á|é|ého|ému|ém|ým|ou|ých|ým)(?!\p{L}))/giu, w => COUNTED[w.toLowerCase()] || w).replace(/(?<!\p{L})(\p{L}{3,9}?|\d{1,2})-?jährig\p{L}*/giu, (all, w) => (COUNTED[w.toLowerCase()] || (/^\d/.test(w) ? w : '')) ? `${COUNTED[w.toLowerCase()] || w}letý` : all);
export const ageIn = q => { q = yearsOld(q); q = q.replace(/\d+(?:[.,]\d+)?\s*(?:kg|kilos?|lbs?|cm|km|m|ft|months?|weeks?|days?|hours?|minutes?|%|\p{Sc}|měsíc\p{L}*|týdn\p{L}*|dn\p{L}*)(?!\p{L})/giu, ' '); const m = /(?<!\p{L})(?:(?:child|kid|boy|girl|son|daughter|person|somebody|someone|teenager|adult|toddler|dítě|syn|dcera)\s+(?:who is\s+|aged?\s+|of\s+|ve věku\s+)*(\d{1,2})(?!\d|[.,:]\d)|(\d{1,2})[- ]?years?[- ]?olds?|aged?\s+(\d{1,2})(?!\d)|i(?:['’]m| am)\s+(\d{1,2})(?!\d)|(\d{1,2})let\p{L}+)/iu.exec(q); return m ? +(m[1] ?? m[2] ?? m[3] ?? m[4] ?? m[5]) : null; };
export function ages(text) {
  const t = text.slice(0, 90), y = '\\s*(?:years?|yrs?|let|rok\\p{L}*)?', at = (s, f) => { const m = new RegExp(s, 'iu').exec(t); return m && f(m); };
  if (/[\p{Sc}]\s?\d+[^|:]*$/u.test(t.split(/[:|]/)[0]) || /(?:minutes?|hours?|days?|km|kg|people|persons|persons?)(?!\p{L})/iu.test(t.split(/[:|]/)[0])) return null;
  return at(`(?<!\\p{L})(?:od|von|from)\\s+(\\d{1,2})\\s+(?:do|bis|to)\\s+(\\d{1,2})(?![\\d%]|[.,:]\\d)`, m => +m[1] < +m[2] ? [+m[1], +m[2]] : null) || at(`(?<!\\p{L})(?:under|below|younger than|do|pod|unter|mladší(?:ch)? než)[ -](\\d{1,2})(?![\\d%]|[.,:]\\d)`, m => [0, +m[1] - (/^do/i.test(m[0]) ? 0 : 1)]) || at(`(?<!\\p{L})(?:up to|until)\\s+(?:age\\s+)?(\\d{1,2})(?![\\d%]|[.,:]\\d)`, m => [0, +m[1]])
    || at(`(?<![\\d.,:])(\\d{1,2})\\s*(?:[-–—]|to|až)\\s*(\\d{1,2})(?![\\d%]|[.,:]\\d)${y}`, m => +m[1] < +m[2] ? [+m[1], +m[2]] : null) || at(`(?<!\\p{L})(?:over|above|older than|nad)\\s+(\\d{1,2})(?![\\d%]|[.,:]\\d)`, m => [+m[1] + 1, 150]) || at(`(?<!\\p{L})(?:from|od)\\s+(\\d{1,2})(?![\\d%]|[.,:]\\d)|(?<![\\d.,:])(\\d{1,2})${y}\\s*(?:\\+|and (?:over|older|up|above)|or (?:over|older|above)|a (?:více|starší))`, m => [+(m[1] ?? m[2]), 150]);
}
// the lines of a table or a list that tell people apart by age: the one the asked age falls into, and those it does not
// "adults pay 140" is no price for a child of five
const GROWN = /^\W*(?:adults?|dospěl(?:í|ý|ých)|erwachsene|adultes?|adultos?)\s[^,;]*$/iu;
export const agesTold = s => ages(s.replace(/\p{Sc}\s?\d[\d.,]*|\d[\d.,]*\s?\p{Sc}/gu, ' ').replace(/(?<!\p{L})\p{Ll}{3,11}(?!\p{L})/gu, w => spelledAs(w) || COUNTED[w] || w));
export function byAge(B, n) {
  const groups = new Map(), out = new Map(), col = new Map(), AGED = t => { if (!col.has(t)) col.set(t, B.find(x => x.table === t && x.head)?.cells.findIndex(c => /^\W*(?:ages?|age (?:group|range)|years?|věk\p{L}*)\W*$/iu.test(c)) ?? -1); return col.get(t); };
  // "children under six travel free": a sentence of its own, with the figure as a word
  const prose = B.flatMap((b, i) => b.cells || b.list || b.hidden || b.data || b.kind === 'h' || b.kind === 'pre' || b.text.length > 600 ? [] : sentences(b.text).filter(s => AGE_OF.test(s) || n < 13 && GROWN.test(s)).map(s => ({ i, prose: true, r: GROWN.test(s) ? [18, 150] : agesTold(s) })).filter(x => x.r)); if (prose.length) groups.set('prose', prose);
  B.forEach((b, i) => { if (b.head || b.data || b.hidden) return; const id = b.cells ? 't' + b.table : b.list ? 'l' + b.list : null, r = id && (ages(b.cells ? b.cells.find(Boolean) || '' : b.text) || b.cells && ages(b.cells[AGED(b.table)] || '')); if (!r) return; if (!groups.has(id)) groups.set(id, []); groups.get(id).push({ i, r }); });
  // "10 to 20" may count parcels. the list, its head or its heading has to speak of people or of years
  const PEOPLE = /(?<!\p{L})(?:ages?|aged|years?|yrs?|child\p{L}*|kids?|adults?|teen\p{L}*|infants?|seniors?|youth|juniors?|students?|let|roky|věk\p{L}*|dět\p{L}*|dítě|dospěl\p{L}*|mladší\p{L}*|starší\p{L}*|senio\p{L}*)(?!\p{L})/iu;
  for (const [id, list] of groups) { if (id !== 'prose' && !PEOPLE.test(B.filter(b => (b.cells ? 't' + b.table : b.list ? 'l' + b.list : b.of ? 't' + b.of : null) === id).map(b => b.cells && !b.head ? b.cells.find(Boolean) : b.text).join('\n') + '\n' + (B[list[0].i].path?.at(-1) || ''))) continue; const mine = list.filter(x => n >= x.r[0] && n <= x.r[1]).sort((a, b) => a.r[1] - a.r[0] - b.r[1] + b.r[0]); /* under 5 goes before under 16 */ if (!mine.length || mine[1] && !(mine[0].r[0] >= mine[1].r[0] && mine[0].r[1] <= mine[1].r[1] && mine[0].r[1] - mine[0].r[0] < mine[1].r[1] - mine[1].r[0])) continue; if (id === 'prose') { out.set(mine[0].i, 'in'); continue; } for (const x of list) out.set(x.i, x === mine[0] ? 'in' : 'out'); } return out;
}
const AGE_OF = /(?<!\p{L})(?:child\p{L}*|kids?|under-?|infants?|teen\p{L}*|juniors?|youths?|seniors?|aged?|years?|dět\p{L}*|let|kinder|jahren?)(?!\p{L})/iu;

// what an asked value is worth against another one of its kind: "in 1790 surveyors put it at 4,350 m" is what somebody once found
const REPORT = /(?<!\p{L})(?:put|gave|estimat\p{L}*|measured|calculat\p{L}*|recorded|reported|believed|thought|listed|claimed|counted|was|were|had|naměřil\p{L}*|odhad\p{L}*|uváděl\p{L}*|byl\p{L}?|měl\p{L}?)(?!\p{L})/iu, NOW = /(?<!\p{L})(?:is|are|has|have|stands|rises|today|now|currently|je|jsou|má|měří|dnes)(?!\p{L})/iu;
export const onceSaid = s => REPORT.test(s) && !NOW.test(s);
export const figures = s => new Set([...s.matchAll(/\d[\d.,\u00a0 ]*\d|\d/g)].map(m => m[0].replace(/[^\d]/g, '')).filter(Boolean));

// the one who does it, before a colon and a name: "manager: ann cole" for who manages or runs it, "vedoucí: jana malá" for kdo vede.
// a role is named after its verb, or is the one a trade has for it
const ROLES = [[/^(?:run|lead|manag|head|direct|ved|řídí?|říd)/i, /^(?:manager|director|head|leader|principal|chief|coordinator|vedoucí|ředitel\p{L}*)$/iu], [/^(?:own|belong|vlastn|patř)/i, /^(?:owner|proprietor|landlord|majitel\p{L}*|vlastník)$/iu], [/^(?:treat|look)/i, /^(?:doctor|vet|physician|lékař\p{L}*)$/iu]];
export const doer = (verb, text) => { const v = verb.toLowerCase(), root = v.replace(/(?:es|s|ed|d|e|á|í|uje|je)$/u, ''); return root.length > 2 && [...text.matchAll(/(?<!\p{L})(\p{L}{4,})\s*[:–|-]\s*(?:(?:Dr|Mgr|Ing|Bc|Prof|Mrs?|Ms)\.?\s+)?\p{Lu}\p{Ll}+\s+\p{Lu}/gu)].some(m => { const w = m[1].toLowerCase(); return w.startsWith(root) && w.length > root.length && /(?:oucí|ouc|tel|telka|er|or|ant|ent|ce|ec|yně)$/u.test(w) || ROLES.some(([a, b]) => a.test(v) && b.test(w)); }); };
// "so 7:00–11:00", "mo-fr 9 to 5": a day in short, right before its hours, alone or inside a stretch of days
const DAYS = [/^(?:mon|po$|pond)/i, /^(?:tue|út$|úter)/i, /^(?:wed|st$|střed)/i, /^(?:thu|čt$|čtvrt)/i, /^(?:fri|pá$|pát)/i, /^(?:sat|so$|sobot)/i, /^(?:sun|ne$|neděl)/i], dayOf = w => DAYS.findIndex(d => d.test(w)), DAY = '(?:(?:Mon|Tues?|Wed(?:nes)?|Thu(?:rs?)?|Fri|Sat(?:ur)?|Sun)(?:day)?s?|Po|Út|St|Čt|Pá|So|Ne)', TOLD = new RegExp(`(?<!\\p{L})(${DAY})\\.?(?:\\s*(?:[-–—]|to|až|,|a|and|&)\\s*(${DAY})\\.?)?\\s*:?\\s+(?=\\d{1,2}(?:[:.]\\d\\d|\\s*(?:[-–—]|to|až|am|pm)))`, 'gu');
// kdo vede, who owns: the word right after it, also when it is too common to count
export const deed = q => /^\s*(?:who|kdo)\s+(?:(?:\p{L}+ly|také|also)\s+)?(\p{L}{3,})/iu.exec(q)?.[1] || '';
// the days a text speaks of, as a set from 0 for monday, or null when it names none
const WEEKDAY = `(?:mon|tues?|wed(?:nes)?|thu(?:rs?)?|fri|sat(?:ur)?|sun)(?:day)?s?|pondělí|pondělk\\p{L}*|úter\\p{L}*|střed\\p{L}*|čtvrt\\p{L}*|pát(?:ek|ku|ky|ků)|sobot\\p{L}*|neděl\\p{L}*`, DAYS_IN = new RegExp(`(?<!\\p{L})(${WEEKDAY})(?:\\s*(?:[-–—]|to|through|till|until|až)\\s*(${WEEKDAY}))?(?!\\p{L})`, 'giu'), ALLDAYS = /(?<!\p{L})(?:(?:seven|7) days a week|every ?day|each day|daily|all week|24\/7|any day|denně|každý den|celý týden)(?!\p{L})/iu;
const short = w => w.toLowerCase() === 'sun' || w.toLowerCase() === 'sat' || w.toLowerCase() === 'mon' || w.toLowerCase() === 'wed' || w.toLowerCase() === 'fri';
export function daysOf(text) {
  const out = new Set(); for (const m of text.matchAll(DAYS_IN)) { if (short(m[1]) && !m[2] && /^\p{Ll}/u.test(m[1])) continue; const a = dayOf(m[1]), z = m[2] ? dayOf(m[2]) : a; if (a < 0 || z < 0) continue; for (let d = a; ; d = (d + 1) % 7) { out.add(d); if (d === z) break; } }
  if (/(?<!\p{L})(?:weekdays?|working days?|všední\p{L}* dn\p{L}*|pracovní\p{L}* dn\p{L}*)(?!\p{L})/iu.test(text)) for (const d of [0, 1, 2, 3, 4]) out.add(d); if (/(?<!\p{L})(?:weekends?|víkend\p{L}*)(?!\p{L})/iu.test(text)) out.add(5).add(6);
  if (!out.size && ALLDAYS.test(text)) for (let d = 0; d < 7; d++) out.add(d); return out.size ? out : null;
}
export const dayTold = (word, text) => { const all = ALLDAYS.test(text) && !/(?<!\p{L})(?:except|closed|kromě|zavřeno)(?!\p{L})/iu.test(text); if (all && word.length > 2 && daysOf(word)) return true; const d = dayOf(word); return d >= 0 && word.length > 2 && [...text.matchAll(TOLD)].some(m => { const a = dayOf(m[1]), z = m[2] ? dayOf(m[2]) : a; return /[-–—]|to|až/.test(m[0].slice(m[1].length, m[0].lastIndexOf(m[2] || m[1]))) ? a <= z ? d >= a && d <= z : d >= a || d <= z : d === a || d === z; }); };
// which measure a question or a label speaks of
const SIZES = [/(?<!\p{L})(?:how )?(?:wide|width|breadth|šířk\p{L}*|širok\p{L}*)(?!\p{L})/iu, /(?<!\p{L})(?:how long(?! (?:does|do|did|is it|will|can|may|until))|length|délk\p{L}*|dlouh(?:ý|á|é))(?!\p{L})/iu, /(?<!\p{L})(?:high|tall|height|elevation|altitude|výšk\p{L}*|vysok\p{L}*)(?!\p{L})/iu, /(?<!\p{L})(?:deep|depth|hloubk\p{L}*|hlubok\p{L}*)(?!\p{L})/iu];
export const sizeIn = s => SIZES.findIndex(r => r.test(s));

// how many go in: the column that says it is headed beds, seats or capacity, and "how much does it hold" is told by its volume
const HOLDS = /(?<!\p{L})how (?:many|much)(?!\p{L}).*(?<!\p{L})(?:holds?|contains?|fits?|sleeps?|seats?|accommodates?|carry|carries)(?!\p{L})|(?<!\p{L})kolik\b.*(?:vejde|pojme|unese)/iu, ROOM = /(?<!\p{L})(?:capacity|seats?|seating|places|kapacita|míst\p{L}*)(?!\p{L})/iu, HEAD = /(?<!\p{L})(?:beds?|berths?|sleeps|persons?|people|guests?|passengers?|lůž\p{L}*|osob\p{L}*)(?!\p{L})/iu, VOLUME = /(?<!\p{L})(?:volume|litres?|liters?|objem|obsah)(?!\p{L})|\((?:l|ml|cl|gal|m³|m3)\)/iu;
export const holds = q => HOLDS.test(q) ? /(?<!\p{L})(?:how many|kolik) (?:people|persons?|guests?|passengers?|visitors?|adults?|lidí|osob|hostů)/iu.test(q) ? t => ROOM.test(t) || HEAD.test(t) : /(?<!\p{L})how much(?!\p{L})|pojme/iu.test(q) ? t => ROOM.test(t) || VOLUME.test(t) : null : null;
export const HOLD = /^(?:hold|contain|fit|sleep|seat|accommodat|carr|vejd|pojm|unes|person|people|guest|passeng|visitor|adult|lid|osob|host)/i;
// "made of" asks for the stuff and "made in" tells the place. the little word after the verb says which
const SIDES = [['of', 'from', 'out of', 'with'], ['in', 'at', 'on', 'near'], ['by'], ['for']], sideOf = w => SIDES.findIndex(s => s.includes(w.toLowerCase().replace(/\s+/g, ' ')));
export function turned(q, text) { const m = /(?<!\p{L})(\p{L}+(?:ed|en)|made|built|kept|sent|held|set|cut|run)\s+(of|from|out of|with|in|at|on|by|for)\W*$/iu.exec(q); if (!m) return ''; const all = [...text.matchAll(new RegExp(`(?<!\\p{L})${m[1]}\\s+(of|from|out of|with|in|at|on|near|by|for)(?!\\p{L})`, 'giu'))].map(x => x[1]); return all.length && all.every(w => sideOf(w) !== sideOf(m[2])) ? `it tells what it is ${m[1].toLowerCase()} ${all[0].toLowerCase()}, not ${m[1].toLowerCase()} ${m[2].toLowerCase()}` : ''; }

// a figure with its measure in a question, and the bands of a page it falls into: 3 kg into "2 to 5 kg", 70 kg into "60 to 90 kg"
const MEASURES = [['weight', { kg: 1, kilo: 1, kilos: 1, kilogram: 1, kilograms: 1, g: .001, grams: .001, gram: .001, t: 1000, tonne: 1000, tonnes: 1000 }], ['pound', { lb: 1, lbs: 1, pound: 1, pounds: 1, oz: .0625, ounces: .0625 }], ['length', { m: 1, metre: 1, metres: 1, meter: 1, meters: 1, cm: .01, mm: .001, km: 1000, kilometres: 1000, kilometers: 1000 }], ['miles', { mile: 1, miles: 1, mi: 1 }], ['feet', { ft: 1, feet: 1, foot: 1 }], ['time', { minute: 1, minutes: 1, min: 1, mins: 1, hour: 60, hours: 60, h: 60, day: 1440, days: 1440, night: 1440, nights: 1440, week: 10080, weeks: 10080, hodin: 60, minut: 1, dní: 1440, dny: 1440, týdny: 10080 }], ['bytes', { kb: 1, mb: 1e3, gb: 1e6, tb: 1e9 }], ['volume', { l: 1, litre: 1, litres: 1, liter: 1, liters: 1, ml: .001 }], ['heads', { people: 1, persons: 1, person: 1, guests: 1, guest: 1, passengers: 1, players: 1, visitors: 1, lidí: 1, osob: 1, osoby: 1 }], ['pieces', { items: 1, copies: 1, pieces: 1, units: 1, pages: 1, kusů: 1, stran: 1 }]];
const UNIT = MEASURES.flatMap(([, u]) => Object.keys(u)).sort((a, b) => b.length - a.length).join('|'), measure = u => { const l = u.toLowerCase(), m = MEASURES.find(([, x]) => Object.hasOwn(x, l)); return m && { of: m[0], by: m[1][l] }; }, NUM = '\\d+(?:[.,]\\d+)?', n_ = s => +s.replace(',', '.');
// "13 participants": any number of any thing. whether the page counts these things in bands shows in its columns and lines
function countAsked(q) { const L = [...q.matchAll(/(?<![\p{L}\d.,:\p{Sc}-])(\d{1,6})\s+(\p{Ll}{3,})(?!\p{L})/gu)].filter(m => !measure(m[2]) && !/^(?:and|or|to|in|on|at|for|per|the|percent|times|years?|old|months?|days?|am|pm|january|february|march|april|may|june|july|august|september|october|november|december)$/i.test(m[2])); return L.length === 1 ? { n: +L[0][1], of: 'heads', noun: L[0][2], words: [L[0][1]] } : null; }
const oneThing = (a, b) => { const x = stem(a), y = stem(b); return x === y || synonyms(x).has(y); };
// the words of the page for the thing that is counted, put in one way
function counting(text, noun, head) { if (!noun) return text; let t = text.replace(/(\d+)\s*(?:and|or)\s+(?:over|more|above|up|older)(?!\p{L})/giu, '$1+').replace(WORD, w => oneThing(w, noun) ? 'people' : w); if (head && (head.match(WORD) || []).some(w => oneThing(w, noun)) && !/people/.test(t)) t += ' people'; return t.replace(/(\d)\+\s*people/g, '$1 people+'); }
export function sizeAsked(q) { return sizeOf(q) || countAsked(q); }
// "three hours late" is 3 hours, and the word that was written is kept beside the figure
function sizeOf(q) { const said = new Map(), r = sizeIn_(q.replace(/(?<![\p{L}-])\p{L}{3,9}(?=[\s-](?:\p{L}))/gu, w => { const n = /^one$/i.test(w) ? '' : spelledAs(w); if (/^\d/.test(n)) { said.set(n, w.toLowerCase()); return n; } return w; })); if (r) for (const w of [...r.words]) if (said.has(w)) r.words.push(said.get(w)); return r; }
function sizeIn_(q) { const many = /(?<!\p{L})(?:group|party|team|class|family)\s+of\s+(\d{1,4})(?!\d|[.,]\d|\s*(?:\p{L}+\s+)?old)/iu.exec(q); if (many) return { n: +many[1], of: 'heads', words: [many[1], 'people', 'persons'] }; const m = [...q.matchAll(new RegExp(`(?<![\\p{L}\\d.,\\p{Sc}-])(${NUM})[\\s-]?(${UNIT})(?!\\p{L})`, 'giu'))]; if (m.length !== 1 || /(?:to|-|–|over|under|above|below|than|up to|do|nad|pod)\s*$/iu.test(q.slice(0, m[0].index)) || new RegExp(`${NUM}\\s*(?:to|-|–|až)\\s*$`, 'iu').test(q.slice(0, m[0].index))) return null; const u = measure(m[0][2]); return u && { n: n_(m[0][1]) * u.by, of: u.of, words: [m[0][1], m[0][2], m[0][0].replace(/\s+/g, '')].map(w => w.toLowerCase()) }; }
export function band(text, over = '') {
  const u0 = new RegExp(`(${UNIT})(?!\\p{L})`, 'iu'), tail = `(?:\\s*-?\\s*(${UNIT})(?!\\p{L}))?`, head = new RegExp(`(?:[([]\\s*|(?<!\\p{L})(?:in|v)\\s+)(${UNIT})(?:\\s*[)\\]]|\\W*$)`, 'iu').exec(over)?.[1], go = (re, f, k = -1) => { const m = new RegExp(re, 'iu').exec(text); if (!m) return null; const u = measure(m.at(k) || head || ''); if (!u) return null; const r = f(m, u); return r && { of: u.of, r }; };
  return go(`(?<![\\p{L}\\d.,\\p{Sc}])(${NUM})(?:\\s*(${UNIT}))?\\s*(?:[-–—]|to|up to|až)\\s*(${NUM})${tail}`, (m, u) => { const lo = m[2] ? n_(m[1]) * (measure(m[2])?.by || u.by) : n_(m[1]) * u.by, hi = n_(m[3]) * u.by; return lo < hi ? [lo, hi, 0, 0] : null; })
    || go(`(?<!\\p{L})(?:under|below|(?:less|lighter|shorter|smaller|narrower|lower|thinner|fewer|younger) than|pod|méně než)\\s+(${NUM})${tail}`, (m, u) => [0, n_(m[1]) * u.by, 0, 1]) || go(`(?<!\\p{L})(?:up to|at most|no more than|max(?:imum)?\\.?|until|do|nejvýše)\\s+(${NUM})${tail}`, (m, u) => [0, n_(m[1]) * u.by, 0, 0])
    || go(`(?<!\\p{L})(?:over|above|(?!(?:oth|rath|less|light|short|small|narrow|low|thinn|few|young)er)(?:more|\\p{L}{3,}er) than|exceeding|nad|více než)\\s+(${NUM})${tail}`, (m, u) => [n_(m[1]) * u.by, Infinity, 1, 0]) || go(`(?<!\\p{L})(?:from|at least|od|nejméně)\\s+(${NUM})${tail}`, (m, u) => [n_(m[1]) * u.by, Infinity, 0, 0]) || go(`(?<![\\p{L}\\d.,\\p{Sc}])(${NUM})\\s*(?:\\+\\s*)?(${UNIT})\\s*(?:\\+|and (?:over|more|above)|or (?:more|over|heavier|longer)|a více)(?=(${UNIT})?)`, (m) => { const u = measure(m[2]); return u && [n_(m[1]) * u.by, Infinity, 0, 0]; }, 2);
}
// the passage of each group that takes the figure in. where two do, or none, nothing is said
const digits = t => t.replace(new RegExp(`(?<![\\p{L}-])\\p{L}{3,9}(?=\\s(?:${UNIT})(?!\\p{L}))`, 'giu'), w => { const n = /^one$/i.test(w) ? '' : spelledAs(w); return /^\d/.test(n) ? n : w; });
export function byBand(B, asked) {
  const groups = new Map(), out = new Map(), inside = ([a, z, ax, zx], n) => (ax ? n > a : n >= a) && (zx ? n < z : n <= z);
  B.forEach((b, i) => { if (b.head || b.data || b.hidden || b.kind === 'h' || b.kind === 'pre' && !b.prose || b.text.length > 400) return; const id = b.cells ? 't' + b.table : b.list ? 'l' + b.list : 'u' + b.under, heads = b.cells ? B.filter(x => x.table === b.table && x.head) : [], over = b.path?.at(-1) || '', noun = asked.noun, put = (t, o) => band(counting(digits(t), noun, o), o); let all; if (b.cells) { all = [null]; b.cells.forEach((c, k) => { all[0] ||= put(c, heads.map(h => h.cells[k] || '').join(' ')); }); } else all = [...sentences(b.text), b.label ? b.label + ': ' + b.text : b.text].map(t => put(t, over)); const r = all.filter(x => x && x.of === asked.of).map(x => x.r); if (!r.length) return; if (!groups.has(id)) groups.set(id, []); groups.get(id).push({ i, r }); });
  for (const list of groups.values()) { const mine = list.filter(x => x.r.some(r => inside(r, asked.n))); if (mine.length !== 1) continue; for (const x of list) out.set(x.i, x === mine[0] ? 'in' : 'out'); } return out;
}
const WORDS = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' '), TENS = { thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
// where the first figure of a sentence stands, written in digits or in letters
export const figureAt = s => { for (const m of s.matchAll(/\d|(?<![\p{L}-])\p{L}{3,9}(?!\p{L})/gu)) if (/\d/.test(m[0]) || !/^one$/i.test(m[0]) && /^\d/.test(spelledAs(m[0]))) return m.index; return -1; };
export const spelledAs = w => { const l = w.toLowerCase(), k = WORDS.indexOf(l); return k > 0 ? String(k) : TENS[l] ? String(TENS[l]) : /^\d+$/.test(l) ? WORDS[+l] || Object.keys(TENS).find(t => TENS[t] === +l) || '' : ''; };
