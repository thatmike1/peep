// do two pages that both answer say the same? what they are asked for is compared: figures, days, months, names, yes or no. one that
// says more than the other does not disagree with it. nothing here decides which one is right
import { stem, WORD, NEG, sentences } from './lex.js';

const DAYS = [/^(?:mon|mondays?|pondělí|pondělky|montags?|lundis?|lunes)$/i, /^(?:tues?|tuesdays?|úter(?:ý|ky)|dienstags?|mardis?|martes)$/i, /^(?:wed|weds|wednesdays?|střed(?:a|u|y)|mittwochs?|mercredis?|miércoles)$/i, /^(?:thur?s?|thursdays?|čtvrt(?:ek|ky)|donnerstags?|jeudis?|jueves)$/i, /^(?:fri|fridays?|pát(?:ek|ky)|freitags?|vendredis?|viernes)$/i, /^(?:sat|saturdays?|sobot(?:a|u|y)|samstags?|sonnabends?|samedis?|sábados?)$/i, /^(?:sun|sundays?|neděl(?:e|i)|sonntags?|dimanches?|domingos?)$/i];
const MONTHS = ['jan|leden|ledna|lednu|januar|jänner|janvier|enero', 'feb|únor|února|únoru|februar|février|febrero', 'mar(?:ch)?|březen|března|březnu|märz|mars|marzo', 'apr|duben|dubna|dubnu|avril|abril', 'may|květen|května|květnu|mai|mayo', 'june?|červen|června|červnu|juni|juin|junio', 'july?|červenec|července|červenci|juli|juillet|julio', 'aug|srpen|srpna|srpnu|août|agosto', 'sept?|září|septembre|septiembre', 'oct|říjen|října|říjnu|oktober|octobre|octubre', 'nov|listopadu?|novembre|noviembre', 'dec|prosinec|prosince|prosinci|dezember|décembre|diciembre'].map((m, i) => new RegExp(`^(?:${m}|${['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'][i]})$`, 'i'));
const SMALLS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, twenty: 20, thirty: 30, forty: 40, fifty: 50, hundred: 100, dva: 2, dvě: 2, tři: 3, čtyři: 4, pět: 5, šest: 6, sedm: 7, osm: 8, devět: 9, deset: 10 };
const STOP = /^(?:the|a|an|of|to|in|on|at|by|for|from|with|and|or|is|are|was|were|be|been|it|its|this|that|these|those|there|here|as|will|you|your|we|our|they|their|he|she|every|each|all|always|also|only|just|then|than|so|not|no|do|does|did|has|have|had|can|may|must|into|near|next|v|ve|na|je|jsou|se|si|a|i|do|od|u|po|pro|za|s|z)$/i;
const words = s => s.match(/[\p{L}\p{N}]+(?:['’.-][\p{L}\p{N}]+)*/gu) || [];
const both = (a, b) => [...a].some(x => b.has(x)), inside = (a, b) => [...a].every(x => b.has(x)), differ = (a, b) => a.size > 0 && b.size > 0 && !inside(a, b) && !inside(b, a);

export function days(t) {
  const out = new Set(), w = words(t), at = x => DAYS.findIndex(d => d.test(x)); if (/(?<!\p{L})(?:every ?day|daily|each day|seven days|denně|každý den|täglich|jeden tag|tous les jours|todos los días)(?!\p{L})/iu.test(t)) DAYS.forEach((_, i) => out.add(i)); if (/(?<!\p{L})(?:weekdays?|working days?|všední\p{L}*)(?!\p{L})/iu.test(t)) [0, 1, 2, 3, 4].forEach(i => out.add(i)); if (/(?<!\p{L})(?:weekends?|víkend\p{L}*)(?!\p{L})/iu.test(t)) [5, 6].forEach(i => out.add(i));
  w.forEach((x, i) => { const d = at(x); if (d < 0) return; if (/^(?:sun|sat|mon|wed|fri|mar)$/i.test(x) && !/^\p{Lu}/u.test(x)) return; out.add(d); const e = /^(?:to|through|till|until|až|do|bis|au|à|al?)$/i.test(w[i + 1] || '') ? at(w[i + 2] || '') : -1; if (e >= 0) for (let k = d; k !== e; k = (k + 1) % 7) out.add(k); }); for (const m of t.matchAll(/(\p{L}+)\s?[–—-]\s?(\p{L}+)/gu)) { const a = at(m[1]), b = at(m[2]); if (a >= 0 && b >= 0) for (let k = a; ; k = (k + 1) % 7) { out.add(k); if (k === b) break; } } return out;
}
export const months = t => { const out = new Set(); for (const x of words(t)) if (/^\p{Lu}/u.test(x) && x !== 'Mars' || /\p{L}{5,}|^(?:září|únor|mars|mai|juin|août)$/u.test(x)) MONTHS.forEach((m, i) => { if (m.test(x)) out.add(i); }); return out; };
// 1,200 and 1200 are one figure, 9:00 and 9 am too
const clock = (h, m, half) => (+h % 12 + (/^p/i.test(half || '') || !half && +h >= 12 ? 12 : 0)) * 60 + +(m || 0);
function figures(t) { const out = new Set(); let s = t.replace(/(\d{1,2})(?:[:.](\d\d))?\s?(a\.?m|p\.?m)(?!\p{L})\.?/giu, (_, h, m, x) => (out.add('t' + clock(h, m, x)), ' ')).replace(/(?<![\d.])(\d{1,2}):(\d\d)(?!\d)/g, (_, h, m) => (out.add('t' + (+h * 60 + +m)), ' ')).replace(/(?<!\p{L})noon(?!\p{L})/giu, () => (out.add('t720'), ' ')); for (const m of s.match(/\d[\d.,]*\d|\d/g) || []) out.add(String(/^\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(m) ? m.replace(/,/g, '') : /^\d+\.\d{1,2}$/.test(m) && !/\d+\.\d+\.\d/.test(m) ? m.replace(/\.?0+$/, m2 => /^\.0+$/.test(m2) ? '' : m2) : m)); for (const w of words(s.toLowerCase())) if (Object.hasOwn(SMALLS, w) && w !== 'one') out.add(String(SMALLS[w])); return out; }
// names: words with a capital that do not merely begin a sentence, or two of them side by side
function names(t, known) { const out = new Set(); for (const m of t.matchAll(/(?<![\p{L}\p{N}])\p{Lu}[\p{L}\p{N}'’-]*(?:\s+(?:(?:of|the|de|van|von|nad|pod|upon)\s+)?\p{Lu}[\p{L}\p{N}'’-]*)*/gu)) { const first = /(?:^|[.!?:|\n]\s*|["“(]\s*)$/.test(t.slice(0, m.index)), L = words(m[0]).filter(w => !STOP.test(w)), left = L.filter(w => !known.has(stem(w)) && !DAYS.some(d => d.test(w)) && !MONTHS.some(d => d.test(w))); if (!left.length || first && L.length < 2) continue; out.add(left.map(w => w.toLowerCase()).join(' ')); } return out; }

const YESNO = /^\W*(?:do|does|did|is|are|was|were|can|could|may|should|must|will|has|have|je|jsou|lze|můžu|mohu|smí\p{L}*|má|mají)(?!\p{L})/iu;
const LIMIT = /(?<!\p{L})(?:twice|more than|less than|longer than|too (?:long|much|many|hard|often|hot)|until|before|while|unless|dvakrát|víc(?:e)? než|dokud|příliš)(?!\p{L})/iu;
// one thing told to do, and no step in a row of them
const STEP = /(?<!\p{L})(?:then|first|next|after|afterwards|before|finally|also|step|or|nejdřív|potom|pak|nakonec|také|nebo)(?!\p{L})/iu, HOW = /^\W*(?:how (?:do|can|should|to)|what(?:['’]s| is) the (?:best )?way|jak(?!\s+(?:dlouho|často|daleko|moc|velk|star)))(?!\p{L})/iu;
// why two answers do not go together, or ''. each is the text of the lines that answer
export function clash(question, a, b) {
  const known = new Set(words(question).map(stem)), of = f => [f(a), f(b)];
  const [da, db] = of(days); if (differ(da, db)) return 'different days'; const [ma, mb] = of(months); if (differ(ma, mb)) return 'different months'; const [fa, fb] = of(figures); if (differ(fa, fb)) return 'different figures';
  const flat = s => words(s).map(w => ({ w, k: stem(w) })).filter(x => !STOP.test(x.w)), [wa, wb] = of(flat), ka = new Set(wa.map(x => x.k)), kb = new Set(wb.map(x => x.k)), shared = [...ka].filter(k => kb.has(k)), told = new Set([...known].filter(k => ka.has(k) && kb.has(k)));
  const like = shared.length / Math.max(1, Math.min(ka.size, kb.size));
  // "never press it twice" sets a limit, it does not say no
  const no = s => sentences(s).some(x => NEG.test(x) && !LIMIT.test(x));
  if (no(a) !== no(b) && (YESNO.test(question) || like >= .6) && told.size > 0) return 'one says yes, the other no';
  if (YESNO.test(question)) return '';
  // "clean it with soap", and "take it to a laundry": the same thing done in two ways that have nothing in common
  if (HOW.test(question) && told.size) { const tell = s => sentences(s).filter(x => told.size <= flat(x).filter(w => told.has(w.k)).length && words(x).length < 26 && !STEP.test(x)), own = L => new Set(L.flatMap(flat).map(w => w.k).filter(k => !known.has(k))), A = own(tell(a)), B = own(tell(b)); if (A.size > 1 && B.size > 1 && !both(A, kb) && !both(B, ka)) return 'two different ways to do it'; }
  const na = names(a, known), nb = names(b, known); if (na.size && nb.size && !both(na, nb)) { const A = new Set([...na].flatMap(words)), B = new Set([...nb].flatMap(words)); if (!inside(A, B) && !inside(B, A)) return 'different names'; }
  // the same sentence with another word in one place
  const x = wa.filter(x => !kb.has(x.k)), y = wb.filter(x => !ka.has(x.k)); if (x.length && y.length && x.length < 4 && y.length < 4 && shared.length > 0 && like >= .5 && !/^(?:why|proč|how do|how to)/i.test(question.trim()) && frame(a, b) >= (shared.length > 1 ? .5 : .7)) return `“${x[0].w}” in one, “${y[0].w}” in the other`;
  return '';
}
// the words before or after the place where two sentences part are the same ones, small words included
function frame(a, b) { const A = words(a.toLowerCase()), B = words(b.toLowerCase()); let i = 0; while (i < A.length && i < B.length && A[i] === B[i]) i++; let j = 0; while (j < A.length - i && j < B.length - i && A[A.length - 1 - j] === B[B.length - 1 - j]) j++; return (i + j) / Math.min(A.length, B.length); }
