// whose statement a line is, and what it leaves to another line. one decision for all of it: a line is told of what was asked, of everything
// there, of something else, or it does not say. it is taken by what tells the lines of this very page apart, a section, a label or a word that
// one of them has and the next one lacks, and never by a list of things. a line that holds for something else is no answer, whichever step
// brought it, and one that counts on another line (what is added needs its price, "20 minutes before the lesson" the time of the lesson, the
// hours of a day the notice for that date) goes with that line or says that it is missing
import { stem, WORD, KINDS, NEG, sentences } from './lex.js';
import { spelledAs } from './frame.js';
import { days, months } from './agree.js';
import { field } from './fields.js';
import { statements, subjectOf, isGeneral, HARMS } from './holds.js';
import { isKind } from './rank.js';

const r = s => new RegExp(`(?<!\\p{L})(?:${s})(?!\\p{L})`, 'iu'), words = s => s.match(WORD) || [], fig = s => s.replace(/(?<![\p{L}-])(?!one(?!\p{L}))\p{L}{3,9}(?![\p{L}'’])/giu, w => { const n = spelledAs(w); return /^\d/.test(n) ? n : w; });
const EVERY = r('every|each|all|any|either|both|everyone|everybody|always|whichever|každ\\p{L}*|všechn\\p{L}*|vždy|jede[rnms]?|alle|chaque|tous|cada|todos'), SHUT = r('closed|shut|zavřen\\p{L}*|geschlossen|fermé\\p{L}*|cerrad\\p{L}*'), OPENS = r('open\\p{L}*|clos\\p{L}*|shut\\p{L}*|hours|otev\\p{L}*|zav\\p{L}*|dob[ay]|öffn\\p{L}*|geöffnet|schlie\\p{L}*|geschlossen|ouvr\\p{L}*|ouvert\\p{L}*|ferm\\p{L}*|horaires?|abr\\p{L}*|abiert\\p{L}*|cierr\\p{L}*|cerrad\\p{L}*|horario');
const ADDS = r('add(?:s|ed)?|extra|additional|supplements?|surcharges?|on top|příplat\\p{L}*|zuschlag|supplément|suplemento|recargo'), UNITS = [/^(?:kg|kilo(?:gram(?:me)?)?s?)$/i, /^(?:km|kilomet(?:re|er)s?)$/i, /^(?:m|met(?:re|er)s?)$/i, /^(?:lbs?|pounds? of weight)$/i], unitOf = w => UNITS.findIndex(u => u.test(w || ''));
const FIRST = /(?:for|includes?|covers?)\s+(?:the first|up to)\s+(\d+(?:[.,]\d+)?)\s*(\p{L}+)|(?<!\p{L})up to\s+(\d+(?:[.,]\d+)?)\s*(\p{L}+)/iu, FURTHER = /(?:each|every|per)\s+(?:additional|further|extra)\s+(\p{L}+)/iu;
const BEFORE = /(?:\d+(?:\s*(?:[-–]|to)\s*\d+)?|(?<!\p{L})(?:half an?|(?:a )?quarter of an|an?|one|půl|čtvrt))\s+(?:minutes?|mins?|hours?|days?|minut\p{L}*|hodin\p{L}*)\s+(?:before|after|prior to|ahead of|před|po)\s+([^.;,!?]+)/iu;

// ---- the words that say what a question is about, without what it asks for and without its conditions
const seen = new WeakMap();
function frame(ix, part) {
  let F = seen.get(part); if (F) return F; const T = part.terms, match = part.match, id = t => t.num && T.some((x, n) => T[n + 1] === t && !x.soft && !x.verb && x.role !== 'verb'), cond = t => days(t.word).size > 0 || months(t.word).size > 0 || t.qty || t.num && !id(t) || t.eased;
  const K = T.map((t, k) => k).filter(k => { const t = T[k]; return !cond(t) && !t.byKind && !t.verb && t.role !== 'verb' && !/^adverb/.test(t.role || '') && (!t.soft && !t.light || t.tier || t.usual || id(t)); });
  F = { K, match, hit: (k, s) => match(s)[k] >= .7, title: new Set(words(ix.title).map(stem)), page: ix.B.filter(b => !b.hidden).map(b => b.text).join('\n') + '\n' + ix.title, D: days(part.text), M: months(part.text) }; F.on = K.filter(k => ix.B.some(b => !b.hidden && F.hit(k, b.text)) || F.hit(k, ix.title)); const S = statements(ix), heads = new Set(S.flatMap(x => words([x.head, x.b.label || '', lead(x)].join(' '))).map(stem)), loose = F.hit;
  // "beginners" where a section is called that: "it begins" is another word then
  F.hit = (k, s) => loose(k, s) && (!heads.has(T[k].key) || !T[k].key || words(s).some(w => stem(w) === T[k].key)); F.titled = k => F.hit(k, ix.title) && !S.some(x => F.hit(k, [x.head, x.b.label || '', lead(x)].join(' '))); seen.set(part, F); return F;
}
const lead = x => x.cells ? x.b.cells[0] || '' : /^([^:.!?]{2,40}):\s/.exec(x.s)?.[1] || '', scope = x => [x.s, x.head, x.b.label || ''].join('\n'), owner = x => [x.head, x.b.label || '', lead(x), subjectOf(x.s).join(' '), ...[...x.s.matchAll(/(?<!\p{L})(?:for|of)\s+(?:an?|the)\s+(\p{Ll}{3,}(?:\s+\p{Ll}{3,})?)/gu)].map(m => m[1])].join(' ');
const alien = (F, x, known = []) => words(owner(x)).filter(w => !known.includes(stem(w)) && w.length > 1 && !isGeneral(w) && !/^\d+$/.test(w) && !F.title.has(stem(w)) && !days(w).size && !months(w).size && !F.match(w).some(v => v >= .7) && !ADDS.test(w));
// of several lines of one kind those that are told of the thing asked about: what the question names, and one of them has and another lacks,
// has to be there. a single one is only turned down where its own place names something else and lacks what the question names
export function among(ix, part, pool, but = [], known = null) {
  const F = frame(ix, part), split = F.on.filter(k => !but.includes(k) && pool.some(x => F.hit(k, scope(x)))).filter(k => pool.some(x => !F.hit(k, scope(x)))), L = pool.filter(x => split.every(k => F.hit(k, scope(x)))), clean = L.filter(x => !alien(F, x, known || []).length);
  return (clean.length ? clean : L).filter(x => !(alien(F, x, known || []).length && F.on.some(k => !(but.includes(k) && !known) && !F.hit(k, scope(x)) && !F.titled(k))));
}
// a name goes on where the page has another one with the same beginning: "light max" on a page with "light" and "light plus", "mooring 100"
// among moorings 1 to 20. the word that is missing is then the very one that tells them apart, and none of them is told of it
export function strange(ix, part) {
  if (!part.match || part.side || part.foreign) return ''; const F = frame(ix, part), T = part.terms;
  for (let k = 1; k < T.length; k++) { const t = T[k], a = T[k - 1]; const num = /^\d+$/.test(t.word); if (!(t.tier || num || t.id && /^[\p{Lu}\d]+$/u.test(t.word)) || !new RegExp(`(?<!\\p{L})${esc(a.word)}\\s+${esc(t.word)}(?![\\p{L}\\d])`, 'iu').test(part.text) || (num ? counted(ix, a.word, +t.word) : F.hit(k, F.page))) continue;
    if (num && (days(a.word).size || months(a.word).size || /^(?:in|at|for|age|aged|to|by|on)$/i.test(a.word))) continue; const near = num ? new RegExp(`(?<!\\p{L})${esc(a.word)}s?\\s+\\d+`, 'iu') : new RegExp(`(?<!\\p{L})${esc(a.word)}(?:\\s+[\\p{Lu}\\d][\\p{L}\\d]*|\\W*$)`, 'mu');
    // a name with a number behind it, and the page only ever writes the name alone
    if (num && /^\p{Lu}\p{L}{2,}$/u.test(a.word) && k > 1 - (a.name ? 1 : 0) && !/^(?:19|20)\d\d$/.test(t.word) && !new RegExp(`${esc(a.word)}[\\s-]?${t.word}(?!\\d)`, 'iu').test(F.page) && new RegExp(`(?<!\\p{L})${esc(a.word)}(?!\\s*[-\\d]|\\p{L})`, 'u').test(F.page) && !new RegExp(`(?<!\\p{L})${esc(a.word)}s?\\s+\\d`, 'iu').test(F.page)) return `${a.word} ${t.word}`;
    if (ix.B.some(b => !b.hidden && near.test((b.cells ? b.cells[0] : b.kind === 'h' || b.kind === 'dt' ? b.text : lead({ s: b.text, b }) || (num ? b.text : b.label || '')) || ''))) return `${a.word} ${t.word}`; }
  return '';
}
// "kestrel 4" is there only as a number of its own beside its name: not the 4 of 1.4 kg. a row of a table may hold it alone, and "1 to 20" holds 4
const counted = (ix, a, n) => ix.B.some(b => !b.hidden && (b.cells || new RegExp(`(?<!\\p{L})${esc(a)}`, 'iu').test([b.text, b.path.join(' '), b.label || ''].join('\n'))) && [...(b.text + '\n' + (b.kind === 'h' ? '' : b.path.join('\n'))).matchAll(/(?<![\d.,:])(\d+)(?:\s*(?:[-–—]|to|bis|až)\s*(\d+))?(?![.,:]?\d)/gu)].some(m => m[2] ? +m[1] <= n && n <= +m[2] : +m[1] === n));
// where something is, and what stands side by side
const AT = /(?<!\p{L})(?:to|at|in|into|inside|within|do|v|ve|na|u|im|in|am|zum|zur|beim|à|au|aux|dans|en|al)(?!\p{L})/giu, AND = /\s*(?:,|&|\/|(?<!\p{L})(?:and|or|a|i|nebo|und|oder|et|ou|y|o)(?!\p{L}))\s*/iu;
const esc = w => w.replace(/[^\p{L}\p{N}]/gu, '.');
// it is told of something else on this page: its place names one, and what the question names stands with other lines
export function elsewhere(ix, part, x) { if (!part.match) return false; const F = frame(ix, part); return alien(F, x).length > 0 && F.on.some(k => !F.hit(k, scope(x)) && statements(ix).some(y => y.i !== x.i && F.hit(k, scope(y)))); }
// ---- a line in other words than the question: a rule for a whole class and what falls under it, never the other way round, and a word that holds
// the word. a line that is met like this still has to pass everything else
const CLASSES = [['animal pet zvíře mazlíček tier haustier', 'dog cat puppy kitten rabbit parrot hamster bird pes kočka hund katze'], ['vehicle vozidlo fahrzeug', 'car van motorbike motorcycle lorry camper caravan'], ['bicycle cycle', 'bike'], ['footwear', 'shoe boot trainer sandal'], ['glass bottle glassware', 'jar'], ['alcohol alcoholic', 'beer wine spirits'], ['instrument', 'guitar violin drum trumpet']].map(L => L.map(s => new Set(s.split(' ').map(stem))));
// waterproof, water resistant, water-tight: how well, but against the same thing
const keeps = (w, s) => { const base = /^(\p{L}{3,})(?:proof|resistant|tight|repellent)$/iu.exec(w)?.[1]; return !!base && new RegExp(`(?<!\\p{L})${base}[\\s-]?(?:proof|resistant|tight|repellent)(?!\\p{L})`, 'iu').test(s); };
export function kin(w, s) {
  const k = stem(w), own = CLASSES.filter(([, low]) => low.has(k)); if (own.length && words(s).some(x => own.some(([up]) => up.has(stem(x))))) return true;
  const a = w.toLowerCase(); if (keeps(w, s)) return true;
  return words(s).some(x => { const b = x.toLowerCase(), [n, m] = a.length < b.length ? [a, b] : [b, a]; return n.length > 2 && m.startsWith(n) && /^-?(?:proof|resistant|tight|repellent|comers?)$/.test(m.slice(n.length)); });
}
// what is handed over, and what a thing has its name from, is told in more than one way
const HAND = r('send|post|ship|mail|take|bring|return|deliver|hand|drop'), NAMED_AFTER = r('named (?:after|for|in honou?r of)|name come from|gets? (?:its|his|her|their) name'), NAMES_IT = r('named|names?|code-?named|called|tribute|honou?rs?|homage|inspired|dedicated'), RULES = r('allowed|welcome|permitted|must|may|can|cannot|can[’\']t|not|no|never|forbidden|prohibited|banned|except|only|outside|unless|leave|protected|withstand\\p{L}*|safe');
const EASY = /^(?:bring|take|come|arrive|have|get|keep|happens?|happened|use|there|go|allowed|possible|ok|okay|need|enter|be)$/i;
export function relates(ix, f) {
  const { part } = f, { B } = ix; if (f.state === 'full' || f.state === 'partial' && !f.gaps?.length || part.side || part.spot || f.says || f.listed || f.cell || part.foreign || part.lists || !part.match || part.author || part.hand || B.some(b => b.handle)) return null; const F = frame(ix, part), T = part.terms, q = part.text, hard = T.map((t, k) => k).filter(k => !T[k].soft && !T[k].light && !T[k].byKind);
  const where = /^\W*where(?!\p{L})/iu.test(q) && HAND.test(q), after = NAMED_AFTER.test(q), hot = part.kind === 'temperature', open = !part.kind || part.may || part.yesno; if (!where && !after && !hot && !open || !hard.length || strange(ix, part)) return null; const met = new Set(), to = where && /(?<!\p{L})for\s+(?:an?\s+)?(\p{L}+)\W*$/iu.exec(q)?.[1], aim = to ? hard.find(k => T[k].word === to && !F.on.includes(k)) : undefined;
  const sat = (k, x) => { const t = T[k]; if (F.hit(k, scope(x)) || F.hit(k, ix.title) && !t.tier) return true; if (after) return /^(?:named?|names)$/i.test(t.word) && NAMES_IT.test(x.s); if (where && HAND.test(t.word)) return HAND.test(x.s) && (met.add(k), true); if (hot) return /^(?:hot|warm|cold)$/i.test(t.word) || !t.name && words(x.s).some(w => !/^(?:degrees?|temperature|hot|cold|warm|heat\p{L}*)$/iu.test(w) && field(t.key).has(stem(w))) && (met.add(k), true); if (kin(t.word, x.s)) return met.add(k), true; return EASY.test(t.word) && !t.name; };
  const L = statements(ix).filter(x => !x.cells && x.s.length < 400 && (after ? NAMES_IT.test(x.s) && /\p{L}\W+\p{Lu}\p{Ll}+/u.test(x.s) : hot ? KINDS.temperature(x.s) : where ? HAND.test(x.s) && /(?<!\p{L})(?:to|at|in|into)\s+(?:the|our|a|\p{Lu})/u.test(x.s) : RULES.test(x.s) || hard.some(k => keeps(T[k].word, x.s))) && hard.every(k => sat(k, x) || k === aim)); if (!L.length) return null; met.clear(); const P = among(ix, part, L); if (!P.length || new Set(P.map(x => x.i)).size !== 1) return null; const x = P[0]; hard.forEach(k => sat(k, x)); if (!met.size && !after || met.size && !where && !hot && !hard.some(k => met.has(k) && kin(T[k].word, x.s))) return null;
  // what holds for all pets holds for a dog. every other likeness is told as one
  const covers = open && !where && !after && !hot && [...met].every(k => CLASSES.some(([up, low]) => low.has(stem(T[k].word)) && words(x.s).some(w => up.has(stem(w))))); return { at: x.i, also: [], beside: [], whole: covers, gaps: [], doubt: covers ? '' : aim !== undefined ? `it does not say that this is for ${to}` : 'it is said in other words than the question', alone: true };
}
const YOUNG_ = /^(?:child(?:ren)?|kids?|toddlers?|bab(?:y|ies)|infants?|juniors?|teen\p{L}*|dět\p{L}*|dít\p{L}*|kind(?:er)?|enfants?|niñ[oa]s?)$/iu;
// "can i leave a dog there", and the line is a rule for children
export function stranger(ix, f) {
  // "who is the chapel named after", and the only name that is told of is the one of the hall
  if (f.state === 'full' && !f.other && f.ev && NAMED_AFTER.test(f.part.text) && !f.part.side) { const { part } = f, L = statements(ix), x = L.find(y => y.i === f.ev.at && NAMES_IT.test(y.s)) , F = x && !x.cells && part.match ? frame(ix, part) : null, sub = F ? subjectOf(x.s).filter(w => !isGeneral(w) && !F.title.has(stem(w))) : [];
    return sub.length && !sub.some(w => F.match(w).some(v => v >= .7)) && F.on.some(k => !F.hit(k, x.s) && L.some(y => y.i !== x.i && subjectOf(y.s).some(w => F.hit(k, w)))) ? `it is said of “${sub.join(' ').toLowerCase()}”` : ''; }
  const { part } = f; if (f.state !== 'partial' || f.other || !(part.may || part.yesno || /^(?:number|money|duration|length|weight|area|temperature)$/.test(part.kind || '')) || !f.ev || part.side || !part.match) return ''; const x = statements(ix).find(y => y.i === f.ev.at); if (!x || x.cells) return ''; const F = frame(ix, part), lost = part.terms.filter(t => (f.gaps || []).includes(t.word) && !t.df && t.role !== 'verb' && !t.verb && !t.soft), sub = subjectOf(x.s).filter(w => !isGeneral(w) || /^(?:child|children|kids?|adults?|seniors?)$/i.test(w)).filter(w => !F.title.has(stem(w)));
  // the same is told of two or more things here, each by its name, and the name that was asked for is nowhere on the page
  const gone = lost.filter(t => t.role === 'noun' && !t.name && !lost.some(o => o !== t && kin(o.word, x.s))), test = KINDS[part.kind], told = gone.length && test ? statements(ix).filter(y => !y.cells && test(y.s) && F.on.every(k => F.hit(k, scope(y)) || !F.hit(k, scope(x)))) : [], names = new Set(told.map(y => alien(F, y).map(stem).sort().join()).filter(Boolean));
  if (names.size > 1 && alien(F, x).length && !gone.some(t => kin(t.word, x.s))) return `the page tells this of others by name, and not of “${gone[0].word}”`;
  if (sub.some(w => YOUNG_.test(w)) && (part.given?.age !== undefined || lost.some(t => YOUNG_.test(t.word)))) return '';
  return lost.length && sub.length && !sub.some(w => F.match(w).some(v => v >= .7)) && !lost.some(t => kin(t.word, x.s)) ? `it is said of “${sub.join(' ').toLowerCase()}”` : '';
}
// a name, and the date that may stand after it
const undated = s => s.trim().replace(/[\s,·|(–—-]*(?:on\s+)?(?:\d{1,2}\.?\s+\p{L}{3,}\.?,?\s+\d{4}|\p{L}{3,}\.?\s+\d{1,2},?\s+\d{4}|\d{4}-\d\d-\d\d|\d{1,2}[./]\s?\d{1,2}[./]\s?\d{4})(?:[\s,]+(?:at\s+)?\d{1,2}[:.]\d\d)?\)?\s*$/u, '');
// a name alone is no answer to what somebody says: the words are under it, and nothing on such a page says that they are theirs
export function bareName(ix, f) {
  const { part } = f, { B } = ix, b = B[f.ev?.at]; if (f.state === 'none' || !b || part.side || part.spot || part.kind || part.yesno || part.may || !part.match || f.says || f.listed || f.cell || b.kind === 'h' || b.cells || b.by || b.hand || b.list || (f.ev.also || []).length || !/^\p{Lu}\p{L}+(?:\s+\p{Lu}[\p{L}.]*){0,3}$/u.test(undated(b.text)) || !part.text.toLowerCase().includes(undated(b.text).toLowerCase()) || /^\W*(?:who|which|where)(?!\p{L})/iu.test(part.text)) return null;
  let j = f.ev.at + 1; if (B[j] && /\d/.test(B[j].text) && B[j].text.length < 40) j++; const x = B[j]; if (!x || x.kind === 'h' || x.hidden || x.cells || x.path.join('\n') !== b.path.join('\n') || words(x.text).length < 3) return null; return { name: f.ev.at, at: j, doubt: `“${undated(b.text)}” stands over it, and the page does not mark who wrote it` };
}
// a step that would put another line in the place of a whole answer: not where that line is told of something else
export function elseOf(ix, f, n) { const L = statements(ix), F = frame(ix, f.part), x = L.filter(y => y.i === n.at), old = L.filter(y => y.i === f.ev.at); return n.at !== f.ev.at && x.length > 0 && old.length > 0 && x.every(y => alien(F, y).length > 0 && F.on.some(k => !F.hit(k, scope(y)) && old.some(z => F.hit(k, scope(z))))); }
export function extra(ix, f) {
  const { part } = f, e = f.ev; if (!/^(?:money|duration|number|length|weight|time)$/.test(part.kind || '') || part.side || part.lists || f.listed || f.says || f.cell || !part.match || !e.also?.length && !e.answers) return; const F = frame(ix, part), S = statements(ix), own = S.filter(x => x.i === e.at && !x.cells); if (!own.length || !F.on.length) return; const all = own.find(x => F.on.every(k => F.hit(k, scope(x)) || F.hit(k, ix.title)));
  if (!all) return; const drop = i => { const L = S.filter(x => x.i === i && !x.cells); return i === e.at || !L.length ? '' : L.every(x => alien(F, x).length && F.on.some(k => !F.hit(k, scope(x)) && !F.titled(k))) ? 'context' : part.kind === 'money' && !own.some(x => ADDS.test(x.s)) && L.every(x => ADDS.test(x.s) && !EVERY.test(x.s) && TIMED.test(x.s)) ? 'qualified' : ''; };
  for (const x of [...(e.also || [])]) { const how = drop(x.at); if (!how) continue; e.also = e.also.filter(y => y !== x); if (how === 'context' && ix.B[x.at].path.join('\n') !== ix.B[e.at].path.join('\n')) continue; e.lines.set(x.at, x.lines.get(x.at)); (e.bound ||= new Map()).set(x.at, how); } for (const i of [...(e.answers || [])]) { const how = drop(i); if (how) { e.answers.delete(i); (e.bound ||= new Map()).set(i, how); } }
}
const TIMED = r('holidays?|weekends?|nights?|evenings?|mornings?|winter|summer|spring|autumn|season|late|early|lét\\p{L}*|zim\\p{L}*|sommer\\p{L}*|herbst\\p{L}*|hiver|été|invierno|verano|(?:mon|tues|wednes|thurs|fri|satur|sun)days?|svát\\p{L}*|víkend\\p{L}*');
const VISIT = r('visit\\p{L}*|návštěvn\\p{L}*|provozn\\p{L}*|besuch\\p{L}*|visites?|visitas?');
const has = (F, x, ks) => ks.every(k => F.hit(k, scope(x)));

// ---- the lines that go together, for the questions where one of them is not enough. null: nothing of it applies here
export function applies(ix, f) {
  const { part } = f, { B } = ix; if (part.side || part.spot || f.says || f.listed || part.foreign || part.lists || !part.match || part.author || part.hand || B.some(b => b.handle)) return null;
  const F = frame(ix, part), q = part.text, S = statements(ix), cur = f.ev && f.state !== 'none' ? f.ev.at : -1, { D, M } = F, clocky = /^(?:time|date|either)$/.test(part.kind || '') && !/^(?:age|version|often|percent|length)$/.test(part.of?.[0] || ''), gone = F.K.filter(k => !F.on.includes(k) && !part.terms[k].soft && !part.terms[k].light);
  const out = (at, also = [], o = {}) => ({ at, also: [...new Set(also)].filter(i => i !== at), beside: [...new Set(o.beside || [])].filter(i => i !== at && !also.includes(i)), whole: !o.doubt, gaps: o.gaps || [], doubt: o.doubt || '', alone: true, applies: true, ...(o.other ? { other: true } : {}) });
  const same = n => f.state === 'full' && f.ev.at === n.at && n.whole && !f.other && n.also.every(i => f.ev.answers?.has(i)) && !(f.ev.also || []).length && [...(f.ev.answers || [])].every(i => i === n.at || n.also.includes(i));
  // the words for the thing, those that the second half of a question has from its first half as well
  const KK = part.terms.map((t, k) => k).filter(k => { const t = part.terms[k]; return (F.K.includes(k) || t.topic && !t.verb && t.role !== 'verb' && !t.qty && !t.num && !t.byKind && !t.usual && !t.light && !days(t.word).size && !months(t.word).size) && !OPENS.test(t.word) && (B.some(b => !b.hidden && F.hit(k, b.text)) || F.hit(k, ix.title)); });
  if (strange(ix, part)) return null; const n = notice() || slots() || (gone.length ? null : linked() || money()); return n && !same(n) ? n : null;

  // ---- one line for every day or month that was asked for, all from the same table or section
  // a heading tells what it is about, and may tell where that is: "hours of the ticket desks at the baths" is about desks. the baths are where they stand
  function named(head) {
    const plain = w => w.length < 3 || VISIT.test(w) || TIMED.test(w) || isGeneral(w) || OPENS.test(w) || days(w).size || months(w).size, m = [...head.matchAll(AT)].find(x => words(head.slice(0, x.index)).some(w => !plain(w))), what = m ? head.slice(0, m.index) : head, near = m ? head.slice(m.index) : '';
    // what is named beside a thing that was asked for is no other thing: "desks and entrances"
    const own = what.split(AND).filter(x => KK.some(k => F.hit(k, x))), rest = own.length ? own.join(' ') : what; return { what, near, odd: [...new Set(words(rest).filter(w => !plain(w) && !F.title.has(stem(w)) && !KK.some(k => F.match(w)[k] >= .7)))] };
  }
  function slots() {
    const [ask, of] = D.size && D.size < 6 && !M.size && !/(?<!\p{L})(?:weekend|weekday|víkend|daily|every day)/iu.test(q) ? [D, days] : M.size && M.size < 6 && !D.size && !/\d{1,2}\.?\s*\p{L}|\p{L}\s+\d{1,2}(?!\d)/u.test(q) ? [M, monthsOf] : []; if (!ask || part.kind && !clocky && part.kind !== 'money' || part.yesno && ask.size < 2 || !part.kind && !OPENS.test(q)) return null;
    const places = new Map(); B.forEach((b, i) => { if (b.hidden || b.unseen || b.kind === 'h' || b.edge || b.head || b.text.length > 200 || b.by) return; const name = b.cells ? b.cells.find(Boolean) || '' : b.label && !b.asks ? b.label : /^([^:|]{2,40}?)(?::\s|\s[–—-]\s|\s(?=\d))/.exec(b.text)?.[1] || ''; if (!name || name.length > 60 || /\d{1,2}\.\s*\p{L}/u.test(name)) return; const set = of(name); if (!set.size || set.size > 11) return; const value = b.cells ? b.cells.slice(1).join(' ') : b.text.replace(name, ' '); if (!/\d/.test(value) && !SHUT.test(value)) return;
      const key = b.table !== undefined && b.cells ? 't' + b.table : b.list ? 'l' + b.list : 'p' + b.path.join('\n'); if (!places.has(key)) places.set(key, { rows: [], head: b.path.length > 1 ? b.path.at(-1) : '', root: b.path[0] || '' }); places.get(key).rows.push({ i, set, value }); });
    const kept = [...places.values()].filter(p => p.rows.length > 1); if (new Set(kept.map(p => p.root)).size > 1) for (const p of kept) p.head ||= p.root;
    const all = kept.map(p => { const s = p.rows.map(y => B[y.i].text).join('\n'); return { ...p, got: [...ask].map(d => p.rows.filter(y => y.set.has(d)).map(y => y.i)), ...named(p.head), fit: part.kind === 'money' ? KINDS.currency(s) : /\d[:.]\d\d|\d\s*[–-]\s*\d|\d\s*(?:am|pm|h|uhr)/iu.test(s) }; }).filter(p => p.fit);
    // a table for another thing, where one for the thing itself stands beside it, is not looked at
    // the place that all of this is in tells none of them from the others: it is in the title, or it is where another of them is said to be
    const whole_ = k => F.hit(k, ix.title) || all.some(p => F.hit(k, p.near) || p.root && p.root !== p.head && F.hit(k, p.root)), mine = p => KK.filter(k => F.hit(k, p.what)).length;
    const split = KK.filter(k => !whole_(k) && all.some(p => F.hit(k, p.what)) && all.some(p => !F.hit(k, p.what))), L = all.filter(p => split.every(k => F.hit(k, p.what))).sort((a, b) => (a.odd.length > 0) - (b.odd.length > 0) || mine(b) - mine(a) || a.odd.length - b.odd.length), c = L[0]; if (!c) return null;
    if (c.odd.length && KK.some(k => !F.hit(k, c.what) && !whole_(k) && !F.hit(k, c.rows.map(y => B[y.i].text).join('\n')))) return null;
    // a word that is in none of the headings, and in the very lines of another place: "the main entrance" where the heading says desks and gates
    const text_ = (p, L) => p.rows.filter(y => L.includes(y.i)).map(y => B[y.i].text).join('\n'), short = KK.filter(k => !whole_(k) && !F.hit(k, c.what) && !F.hit(k, c.rows.map(y => B[y.i].text).join('\n'))), other_ = short.length ? all.filter(p => p !== c && p.got.every(g => g.length === 1 && short.every(k => F.hit(k, text_(p, g))))) : [];
    if (other_.length) { const r_ = [...new Set(other_[0].got.flat())]; return out(r_[0], r_.slice(1), { doubt: other_.length > 1 ? 'more than one list on the page tells of it' : 'the heading over it names something else than the question' }); }
    // the only place there is, and what was asked for is told in its heading as where it stands
    const strange_ = c.odd.length && KK.some(k => F.hit(k, c.near) && !F.hit(k, c.what)) && !KK.some(k => F.hit(k, c.what)) ? `it is told of “${c.odd.join(' ').toLowerCase()}”` : '';
    const rows = [...new Set(c.got.flat())], left = c.got.filter(g => !g.length).length, twin = L.find(p => p !== c && mine(p) === mine(c) && p.odd.length === c.odd.length && p.got.some(g => g.length) && p.got.flat().some((i, n) => p.rows.find(y => y.i === i).value !== c.rows.find(y => y.i === rows[n])?.value));
    // no row for it where it would stand, and the line at hand is a row of another place, or tells of no such day or month at all
    if (!rows.length && !strange_ && cur >= 0 && f.state === 'full' && !c.rows.some(y => y.i === cur) && ask.size === 1 && (all.some(p => p !== c && p.rows.some(y => y.i === cur)) || ![...ask].some(d => of(B[cur].text).has(d)) && !/(?<!\p{L})(?:daily|all year|every|always|denně|celoročně|vždy|täglich|ganzjährig|toujours|toute l.année)(?!\p{L})/iu.test(B[cur].text))) return out(cur, [], { other: true, doubt: 'where the page lists this, it has no line for the one that was asked for' });
    if (!rows.length) return ask.size === 1 && cur >= 0 && c.rows.some(y => y.i === cur) && !gone.length ? out(cur, [], { other: true, doubt: 'the lines there are for others, and none is for the one that was asked for' }) : null; if (c.got.some(g => g.length > 1) && ask.size === 1) return null; const lost = gone.filter(k => !OPENS.test(part.terms[k].word) && !/^(?:day|month|time|den|dny|měsíc|hodin\p{L}*)$/iu.test(part.terms[k].word));
    if (strange_ && ask.size === 1 && rows.length) return out(rows[0], rows.slice(1), { other: true, doubt: strange_ });
    if (ask.size === 1 && (left || !twin && f.state === 'full' && !f.other && f.ev.at === rows[0] && ![...(f.ev.also || []).map(e => e.at), ...(f.ev.answers || [])].some(i => all.some(p => p !== c && p.rows.some(y => y.i === i))) || f.state === 'none' && lost.length)) return null; if (lost.length && ask.size > 1 && f.state === 'none') return null;
    const doubt = lost.length ? '' : strange_ ? strange_ : twin ? 'another list on the page gives other hours for the same days' : left ? `for ${left} of the ${ask.size} that were asked for no line stands there` : ''; return { ...out(rows[0], rows.slice(1), { doubt, gaps: lost.map(k => part.terms[k].word) }), ...(lost.length ? { whole: false } : {}) };
  }
  // ---- a notice for the very date goes over the ordinary hours of that day
  function notice() {
    if (gone.length) return null; const m = /(?<![\d:.])(\d{1,2})(?:st|nd|rd|th)?\.?\s+(?:of\s+)?(?=\p{L})|(?<=\p{L}\s)(\d{1,2})(?!\d|[:.]\d)/u.exec(q), d = m?.[1] || m?.[2]; if (!M.size || !d || !clocky && !part.yesno) return null; const dated = new RegExp(`(?<![\\d:.])0?${d}(?:st|nd|rd|th)?(?!\\d|[:.]\\d)`);
    const told = S.filter(x => !x.cells && [...M].some(k => x.months.has(k)) && dated.test(x.s) && (SHUT.test(x.s) || OPENS.test(x.s) && (NEG.test(x.s) || KINDS.time(x.s)))), P = among(ix, part, told, F.on.filter(k => OPENS.test(part.terms[k].word) || part.terms[k].num));
    // the notice is for something else: the ordinary hours stand, and nothing is said of the date
    if (told.length && !P.length && f.state !== 'full') { const L = among(ix, part, S.filter(x => !told.includes(x) && !x.months.size && OPENS.test(x.s) && KINDS.time(x.s))); if (new Set(L.map(x => x.i)).size === 1) return out(L[0].i, [], { doubt: 'it gives the ordinary hours, and the page says nothing for that date of just this' }); }
    if (P.length !== 1 || !has(F, P[0], F.on.filter(k => !OPENS.test(part.terms[k].word) && !F.titled(k) && S.some(x => F.hit(k, owner(x)))))) return null;
    const usual = S.find(x => x.i === cur); return out(P[0].i, [], { beside: usual && cur !== P[0].i && among(ix, part, [usual, P[0]]).includes(usual) ? [cur] : [] });
  }
  // ---- "20 minutes before the lesson begins", and when that is
  function linked() {
    if (!clocky && part.kind !== 'duration') return null; const x = S.find(y => y.i === cur && BEFORE.test(fig(y.s))); if (!x || part.kind === 'duration' || /^\W*how (?:long|many|much)/i.test(q) || KINDS.time(fig(x.s).replace(BEFORE, ' ')) || !(f.state === 'full' || (f.gaps || []).every(g => /^(?:a time|a date)$/.test(g) || part.terms.some(t => t.word === g && (t.verb || t.role === 'verb')) || /^(?:arrive|come|be)$/i.test(g)))) return null; if (alien(F, x).length && !among(ix, part, S.filter(y => BEFORE.test(fig(y.s)))).includes(x)) return null;
    const what = BEFORE.exec(fig(x.s))[1], ref = words(what).filter(w => w.length > 2 && !/^(?:the|your|each|every|its|begins?|starts?|leaves?|opens?|closing|start|time)$/i.test(w)).map(stem), act = /(?<!\p{L})clos/i.test(what) ? /clos|shut|end/i : /(?<!\p{L})open/i.test(what) ? /open/i : null, own = [...new Set([...F.on.filter(k => F.hit(k, x.s))])];
    const pool = S.filter(y => y.i !== x.i && KINDS.time(y.s) && !BEFORE.test(fig(y.s)) && (act ? act.test(y.s) : ref.some(w => words(y.s).some(v => stem(v) === w)))), R = among(ix, part, pool, own.filter(k => !pool.some(y => F.hit(k, scope(y)))), ref);
    if (R.length === 1 || R.length > 1 && R.every(y => y.i === R[0].i)) return out(x.i, [R[0].i]); return out(x.i, [], { doubt: `it is counted from another time (${what.trim().slice(0, 60)}), which the page ${pool.length ? 'does not give for just this' : 'does not give'}` });
  }
  // ---- a price, what comes on top of it for what the question names, and the step above a weight or a distance
  function money() {
    if (part.kind !== 'money' || cur >= 0 && (B[cur].cells || B[cur].by) || HARMS.test(q) || /(?<!\p{L})(?:surcharges?|supplements?|charges?|fees?|extra|tax(?:es)?|total|deposits?|difference|more|both|together|change)(?!\p{L})/iu.test(q) || part.nums?.length > 1) return null;
    const priced = S.filter(x => !x.cells && KINDS.currency(x.s) && !HARMS.test(x.s) && !/optional|if you|on request|(?<!\p{L})wish|(?<!\p{L})want/iu.test(x.s)), top = priced.filter(x => ADDS.test(x.s) || FURTHER.test(x.s)), low = priced.filter(x => !top.includes(x)); if (!top.length || !low.length) return null;
    const size = /(?<![\d.,])(\d+(?:[.,]\d+)?)\s*(\p{L}+)/u.exec(q), unit = size ? unitOf(size[2]) : -1;
    if (unit >= 0) { const L = among(ix, part, low), b = L.length === 1 && L[0], m = b && FIRST.exec(b.s); if (!m || unitOf(m[2] || m[4]) !== unit) return null; const step = top.filter(x => unitOf(FURTHER.exec(x.s)?.[1]) === unit), n = parseFloat(size[1].replace(',', '.')); return n <= parseFloat((m[1] || m[3]).replace(',', '.')) ? out(b.i) : step.length === 1 ? out(b.i, [step[0].i]) : null; }
    // what the question names and only the surcharge speaks of: a day, a place
    const when = x => { const d = x.days.size && x.days.size < 7, m = x.months.size; return d ? [...D].some(k => x.days.has(k)) : m ? [...M].some(k => x.months.has(k)) : null; }, only = F.on.filter(k => top.some(x => F.hit(k, x.s)) && !low.some(x => F.hit(k, scope(x)))), up = top.filter(x => !FURTHER.test(x.s) && when(x) !== false && (when(x) || only.some(k => F.hit(k, x.s)) && has(F, x, only))); if (!up.length) return null;
    const base = among(ix, part, low.filter(x => when(x) !== false), only), mine = among(ix, part, up, F.on.filter(k => !up.some(x => F.hit(k, scope(x))))).filter(x => { const sort = F.on.filter(k => !only.includes(k) && low.some(y => F.hit(k, scope(y))) && low.some(y => !F.hit(k, scope(y)))); return EVERY.test(x.s) || has(F, x, sort) || !alien(F, x).length; }); if (!base.length || new Set(base.map(x => x.i)).size !== 1) return null;
    // it names every word that sets this question apart, in a section with a name of its own: it is shown, and the reader is told where it stands
    if (!mine.length && only.length && new Set(up.map(x => x.i)).size === 1 && only.every(k => F.hit(k, up[0].s)) && !low.some(y => y.i !== base[0].i && alien(F, y).some(w => words(up[0].s).some(v => stem(v) === stem(w))))) return out(base[0].i, [up[0].i], { doubt: 'what comes on top stands in another part of the page, which does not say that it is for this' });
    if (!mine.length) return out(base[0].i, [], { doubt: 'the page tells what comes on top for something else, and not for this' });
    // two places of the page, and the question names no thing that holds them together
    const loose = base[0].head !== mine[0].head && !F.on.some(k => !only.includes(k) && F.hit(k, scope(mine[0])));
    return out(base[0].i, [mine[0].i], mine.length > 1 && mine[1].i !== mine[0].i ? { doubt: 'more than one thing on the page may come on top of it' } : loose ? { doubt: 'what comes on top stands in another part of the page, which does not say what it is for' } : {});
  }
}
export function monthsOf(s) { const L = [...s.matchAll(/\p{L}+/gu)].map(m => [...months(m[0])][0]), out = new Set(L.filter(x => x !== undefined)); for (const m of s.matchAll(/(\p{L}+)\.?\s*(?:[-–—]|(?<=\s)(?:až|to|until|through|bis)(?=\s))\s*(\p{L}+)/giu)) { const [a] = months(m[1]), [z] = months(m[2]); if (a !== undefined && z !== undefined) for (let k = a, n = 0; n < 12; k = (k + 1) % 12, n++) { out.add(k); if (k === z) break; } } return out; }
