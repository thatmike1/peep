// what another line of the page takes back, narrows or changes, without saying that it belongs to the line that was found: the gate that was
// named is bricked up, only some of those who were let in may do it, in that month it is another hour, what was bought before a day is under
// another rule. every one of them asks for the same thing in both lines, by its own words. where they have none in common nothing is guessed
import { stem, WORD, KINDS, sentences } from './lex.js';
import { statements, subjectOf, isGeneral, bound } from './holds.js';
import { days, months } from './agree.js';
import { ageIn, byAge, agesTold } from './frame.js';
import { hard, noun, readDate, OPENS } from './last.js';

const r = s => new RegExp(`(?<!\\p{L})(?:${s})(?!\\p{L})`, 'iu'), words = s => s.match(WORD) || [], shown = b => !b.hidden && !b.unseen && !b.edge && !b.data && b.kind !== 'h', same = (a, b) => stem(a) === stem(b);
const NOT = r(String.raw`not|no|never|cannot|(?:do|does|did|is|are|was|were|has|have)n['’]t|není|nejsou|nicht|kein\p{L}*|pas`), WHEN = r(String.raw`if|when|whenever|unless|should|might|could|pokud|když|wenn|falls`);
// "you", "it" or "everyone" stands in two lines for two different things. it is never the name by which one line knows the other
const UNNAMED = /^(?:i|me|my|mine|myself|you|yours?|yoursel(?:f|ves)|he|him|his|himself|she|hers?|herself|it|itself|we|us|ours|ourselves|they|them|theirs|themselves|ones?|each|all|both|some|any|many|most|more|few|several|others?|another|every(?:one|body|thing)|any(?:one|body|thing)|some(?:one|body|thing)|nobody|nothing|none|who|whom|whoever|which|what|this|that|these|those|such|there|here)$/i;
const swap = (f, c, i, keep, why, other) => { c.put(i, '', keep); for (const j of keep) f.ev.bound.set(j, 'before'); f.other = !!other; f.state = 'partial'; f.gaps = []; f.doubts = [why]; f.ev = { ...f.ev, state: 'partial', gaps: [], doubts: [why] }; };

// ---- "use the side gate", and under another heading "the side gate has been bricked up"
const GONE = /(?<!\p{L})(?:(?:has|have) (?:now |since |also )?been|(?:is|are) (?:now|currently|permanently)|(?:is|are)|was|were)\s+(?:permanently |completely |now )?(?:bricked up|walled up|boarded up|sealed(?: off| up)?|demolished|dismantled|removed|torn down|pulled down|taken (?:down|away|out)|knocked down|destroyed|decommissioned|scrapped|abolished|discontinued|replaced|filled in|blocked(?: off| up)?|gone|closed (?:off|down|permanently|for good)|shut (?:down|permanently|for good)|out of (?:use|service|order))(?!\p{L})|(?<!\p{L})(?:has|have) (?:now )?(?:burn(?:ed|t) down|collapsed|closed (?:down|permanently|for good))(?!\p{L})|(?<!\p{L})(?:is|are) no longer (?:in use|used|open|available|there|accessible|in service)(?!\p{L})|(?<!\p{L})no longer exists?(?!\p{L})/iu;
const INSTEAD = r(String.raw`now|instead|from now on|replaces?|replaced by|temporarily|místo|nyní|jetzt|stattdessen|désormais|ahora`), LITTLE = /^(?:the|an?|our|your|their|its|this|that|these|those|of|at|in|on|by|to|from|with|through|near|beside|behind|and|or|use|via|for|into)$/i;
// nor are the people of the page a thing of it, nor what is only "a gate" or the reader's own: "members have been removed", "your name has been removed"
const FOLK = /^(?:people|persons?|members?|guests?|visitors?|customers?|users?|readers?|passengers?|participants?|residents?|students?|players?|staff|child(?:ren)?|adults?)$/i, NOT_THE_ONE = /^\W*(?:an?|my|your|some|any|another|one|two|three|several|many|most|few|\d+)\s/i;
export function undone(ix, f, c) {
  const { S } = c; if (f.state !== 'full' || f.other || c.cells || !f.ev) return; const at = f.ev.at, own = S.filter(x => x.i === at); if (!own.length || own.some(x => GONE.test(x.s) || NOT.test(x.s))) return;
  for (const x of S) {
    if (x.i === at || x.cells || !shown(x.b) || WHEN.test(x.s) || !GONE.test(x.s)) continue; const head = x.s.slice(0, GONE.exec(x.s).index), N = words(head).filter(w => !LITTLE.test(w)); if (!N.length || N.length > 4 || NOT_THE_ONE.test(head) || N.every(w => UNNAMED.test(w) || FOLK.test(w)) || /[,;:]/.test(head) || /(?<!\p{L})(?:by|near|behind|beside|next to|to|at|of|in|on|from|for|with)\s/iu.test(head.replace(/^\W+/, '') + ' ')) continue;
    // the very same name: "the side gate" is not "the gate" and not "the side gate lamp"
    const held = own.some(y => { const W = words(y.s); return W.some((_, n) => N.every((w, k) => W[n + k] && same(W[n + k], w)) && (!n || LITTLE.test(W[n - 1]) || isGeneral(W[n - 1])) && !(W[n + N.length] && N.length < 2 && !LITTLE.test(W[n + N.length]) && !isGeneral(W[n + N.length]))); }); if (!held) continue;
    // what is used in its place, in the same passage or in the next one under that heading
    const near = S.filter(y => !y.cells && shown(y.b) && y.b.path.join('\n') === x.b.path.join('\n') && (y.i === x.i ? y.n > x.n : y.i > x.i && y.i <= x.i + 2)), next = near.find(y => INSTEAD.test(y.s)), inside = /(?<!\p{L})replaced (?:by|with)(?!\p{L})/iu.test(x.s);
    swap(f, c, next ? next.i : x.i, next && next.i !== x.i ? [at, x.i] : [at], `the page says elsewhere what became of “${N.join(' ').toLowerCase()}”`, !next && !inside); return;
  }
}

// ---- "visitors may pick apples", and "only holders of a picking permit may take fruit"
const ONLY_WHO = /^\W*(?:only|solely|exclusively|pouze|jen|nur|seuls?|solo|sólo)\s+([^]+?)\s+(?:may|can|(?:is|are) (?:allowed|permitted|entitled)|smí|smějí|mohou|dürfen|peuvent|pueden)\s+([^]+)$/iu, ONLY_IF = /^\W*([^]+?)\s+(?:(?:is|are|may be|can be)\s+)?(?:(?:only|solely)\s+)?(?:allowed|permitted|possible|open|available|reserved|restricted|limited)\s+(?:(?:only|solely)\s+(?:with|by|if|when|for|to|under|between|in|on|after|during)|for|to(?=\s+(?:holders|members|residents|people|those|guests)))\s+([^]+)$/iu, LETS = r(String.raw`may|can|allowed|permitted|welcome|free to|smí|smějí|mohou|můž\p{L}*|dürfen|können|peuvent|pueden`);
export function onlySome(ix, f, c) {
  const { S, part, hit } = c, T = part.terms, q = part.text; if (f.state !== 'full' || f.other || c.cells || !(part.may || part.yesno) || part.kind && part.kind !== 'manner') return; const at = f.ev.at, own = S.filter(x => x.i === at); if (!own.some(x => LETS.test(x.s) && !NOT.test(x.s)) || own.some(x => /(?<!\p{L})only(?!\p{L})/iu.test(x.s))) return;
  const m = /^\W*(?:can|may|could|is|are|do|does|smí|můž\p{L}*|darf|dürfen|kann|können)\s+(?:(?:the|a|an|your|our)\s+)?(\p{L}+)\s+(?:allowed to |permitted to |be allowed to )?([^?]+)/iu.exec(q); if (!m) return; const who = m[1], act = words(m[2].split(/\s(?:in|on|at|from|to|with|by|for|during|near|inside|after|before|without|v|na|z|do|im|am|dans|en)\s/iu)[0]).filter(w => !LITTLE.test(w) && !isGeneral(w) && !same(w, who)); if (!act.length) return;
  const [verb, ...objects] = act, things = objects.filter(w => !UNNAMED.test(w)), blank = objects.length > 0 && !things.length, close = (w, s) => words(s).some(v => same(v, w)) || T.some((t, k) => same(t.word, w) && hit(k, s));
  for (const x of S) {
    if (x.i === at || f.ev.lines.has(x.i) || x.cells || !shown(x.b)) continue; const a = ONLY_WHO.exec(x.s), b = a ? null : ONLY_IF.exec(x.s); if (!a && !b) continue; const some = a ? a[1] : b[2], what = a ? a[2] : b[1];
    // "after 7 pm it is for members" is no matter at nine in the morning
    if (bound(x, part.given || {}, part) === 'out') continue;
    // those who asked are the ones who may
    if (words(some).filter(w => !LITTLE.test(w)).every(w => same(w, who)) || words(some).some(w => !LITTLE.test(w) && !UNNAMED.test(w) && words(q).some(v => same(v, w)) && !act.some(v => same(v, w)))) continue;
    // the thing itself, or a paper that has the name of the deed: "a picking permit", "a fishing licence"
    const paper = words(some).some(w => /ing$/i.test(w) && same(w, verb)); if (!(things.length ? close(things.at(-1), what) : !blank && close(verb, what)) && !paper) continue;
    c.beside(x.i, 'qualified'); c.less('another line lets only some do it, or only in some cases'); return;
  }
}

// ---- "on Mondays it closes at six", and "in August we move the Monday closing to two"
const SHUTS = r(String.raw`clos\p{L}*|shuts?|zavír\p{L}*|schlie(?:ß|ss)\p{L}*|ferm\p{L}*|cierr\p{L}*|chius\p{L}*`), LETS_IN = r(String.raw`open\p{L}*|otev?[ií]r\p{L}*|öffn\p{L}*|ouvr\p{L}*|ouvert\p{L}*|abre\p{L}*|apertura|apert\p{L}*`), DOORS = s => OPENS.test(s) || SHUTS.test(s) || LETS_IN.test(s), DEVICE = /^(?:we|it|they|place|time|hour|hours|hora|horas|heure|uhr|closing|opening|cierre|apertura|earlier|later|early|late|forward|back|already|schon|bereits|just|only|solo|sólo|every|each|all|todos|todas)$/i;
export function thatMonth(ix, f, c) {
  const { S, part, hit, K } = c, T = part.terms, q = part.text, M = months(q), D = days(q); if (!c.clocky || c.cells || !M.size || M.size > 6 || f.state === 'none' || !DOORS(q)) return; const at = f.ev.at, own = S.filter(x => x.i === at); if (!own.length || own.some(x => months(x.s).size) || !own.some(x => KINDS.time(x.s))) return;
  const about = K.filter(k => noun(T[k]) && !DOORS(T[k].word) && !days(T[k].word).size && !months(T[k].word).size), title = new Set(words(ix.title).map(stem)), side = SHUTS.test(q) && !LETS_IN.test(q) ? SHUTS : LETS_IN.test(q) && !SHUTS.test(q) ? LETS_IN : { test: DOORS };
  // "in July it closes at 15:00": what "it" is stands in the line before, or in the heading where there is none
  const before = x => S.filter(y => y.b.path.join('\n') === x.b.path.join('\n') && (y.i < x.i || y.i === x.i && y.n < x.n)).at(-1), astray = x => { if (!about.length || !/(?<!\p{L})(?:it|they|he|she)\s/iu.test(x.s) || about.some(k => hit(k, x.s))) return false; const y = before(x); return !about.some(k => hit(k, y ? y.s : x.b.path.join('\n'))); };
  const L = S.filter(x => x.i !== at && !x.cells && shown(x.b) && [...M].some(m => months(x.s).has(m)) && KINDS.time(x.s) && side.test(x.s) && !NOT.test(x.s) && !WHEN.test(x.s) && (!D.size || !days(x.s).size || [...D].some(d => days(x.s).has(d))) && subjectOf(x.s).every(w => isGeneral(w) || DEVICE.test(w) || DOORS(w) || days(w).size || months(w).size || title.has(stem(w)) || about.some(k => hit(k, w))) && !astray(x)); if (new Set(L.map(x => x.i)).size !== 1) return;
  const x = L[0]; swap(f, c, x.i, [at], 'it is another hour in that month, and the line does not name what was asked about'); if (about.length && about.every(k => hit(k, x.s))) { f.state = f.ev.state = 'full'; f.doubts = f.ev.doubts = []; }
}

// one line as the evidence, with the ones that stay beside it
const putIn = (f, B, line) => (i, keep, how, why) => { const ev = { at: i, lines: new Map([...keep, i].sort((x, y) => x - y).map(j => [j, line(B[j])])), side: new Set(), cut: '', path: B[i].path, score: 3, covered: 1, anchor: 1, state: why ? 'partial' : 'full', gaps: [], doubts: why ? [why] : [], also: [], bound: new Map(keep.map(j => [j, how])), far: new Set(keep) }; f.gone = false; f.remark = ''; f.other = false; Object.assign(f, ev, { ev }); };

// ---- "bought before 1 April 2025": the day in the question falls under it or it does not
const DEALT = String.raw`bought|purchased|issued|sold|ordered|booked|made|placed|signed|opened|registered|submitted|built|started|paid|granted|joined|installed|activated|delivered|printed|published|received`, ASKED = new RegExp(String.raw`(?<!\p{L})(${DEALT})\s+(?:in|on|during|at)\s+([^?]+)`, 'iu'), RULE = new RegExp(String.raw`(?<!\p{L})(${DEALT})\s+(before|until|up to|by|after|from|since|on or after|on or before)\s+([^,;]+)`, 'iu');
function when(s) { const d = readDate(s), y = +(/(?<!\d)((?:19|20)\d\d)(?!\d)/.exec(s)?.[1] || 0); if (d && d.d <= 31) return (d.y || y) ? [Date.UTC(d.y || y, d.m, d.d), Date.UTC(d.y || y, d.m, d.d)] : null; const M = [...months(s)]; if (!y) return null; return M.length === 1 ? [Date.UTC(y, M[0], 1), Date.UTC(y, M[0] + 1, 0)] : M.length ? null : [Date.UTC(y, 0, 1), Date.UTC(y, 11, 31)]; }
export function byDate(ix, f, line, match) {
  const { part } = f, { B } = ix, q = part.text, a = ASKED.exec(q); if (!a || !part.kind || part.side || part.spot || f.says || f.listed || part.lists || part.author || part.hand || f.cell) return; const asked = when(a[2]); if (!asked) return;
  part.match ||= match; const T = part.terms, hit = (k, s) => part.match(s)[k] >= .7, K = hard(part), S = statements(ix).filter(x => !x.cells && shown(x.b)), dealt = w => new RegExp(`^(?:${DEALT})$`, 'i').test(w), about = K.filter(k => noun(T[k]) && !dealt(T[k].word) && !months(T[k].word).size && !/\d/.test(T[k].word)); if (!about.length) return; const kind = s => (part.of || [part.kind]).some(k => KINDS[k]?.(s));
  const fits = x => { const m = RULE.exec(x.s), t = m && when(m[3]); if (!t) return null; const w = m[2].toLowerCase(), yes = /^(?:before)$/.test(w) ? [asked[1] < t[0], asked[0] < t[0]] : /^(?:until|up to|by|on or before)$/.test(w) ? [asked[1] <= t[1], asked[0] <= t[1]] : w === 'after' ? [asked[0] > t[1], asked[1] > t[1]] : [asked[0] >= t[0], asked[1] >= t[0]]; return yes[0] ? 1 : yes[1] ? 0 : -1; };
  // "radiators sold before October" says nothing of a boiler: what the rule is for has to be named in the question, or be a word like "items"
  const foreign = x => { const w = words(x.s.slice(0, RULE.exec(x.s).index)).filter(w => !LITTLE.test(w) && !/^(?:was|were|is|are|been|have|has|had|every|only|if|when)$/i.test(w) && !UNNAMED.test(w)).at(-1); return !!w && !isGeneral(w) && !words(q).some(v => same(v, w)) && !K.some(k => same(T[k].word, w) || hit(k, w)); };
  const L = S.filter(x => RULE.test(x.s) && kind(x.s) && about.some(k => hit(k, x.s)) && !NOT.test(x.s)).map(x => ({ x, is: fits(x), theirs: foreign(x), like: same(RULE.exec(x.s)[1], a[1]) || [RULE.exec(x.s)[1], a[1]].every(w => /^(?:bought|purchased|sold|ordered)$/i.test(w)) })).filter(y => y.is !== null); if (!L.length) return;
  const put = putIn(f, B, line);
  const mine = L.filter(y => y.is === 1 && !y.theirs), general = S.find(x => !RULE.test(x.s) && kind(x.s) && about.every(k => hit(k, [x.s, x.head, ix.title].join('\n'))) && !months(x.s).size), rest = L.map(y => y.x.i);
  if (mine.length === 1) { const { x, like } = mine[0]; put(x.i, general && general.i !== x.i ? [general.i] : [], 'context', like ? '' : 'the day of the question falls under it, and it names another deed than the question'); return; }
  if (L.some(y => y.theirs)) { if (f.state !== 'full' && general && !rest.includes(general.i)) put(general.i, [...new Set(rest)], 'related', 'the rule with a day in it is for something that the question does not name'); return; }
  if (mine.length || L.some(y => y.is === 0)) { const x = (mine[0] || L.find(y => y.is === 0)).x; put(x.i, [...new Set([...(general ? [general.i] : []), ...rest])].filter(i => i !== x.i), 'context', 'only a part of the time in the question falls under it'); return; }
  // it does not fall under the rule with the day: what holds for all the others is shown, with that rule beside it
  if (general && !rest.includes(general.i)) put(general.i, [...new Set(rest)], 'qualified', f.state === 'full' ? '' : 'it is what the page gives in general, and the rule beside it is for another time');
}

// ---- "a ticket for a child of five", and "for children under six the entry is free": the one line for that age, when all that it does not name is
// the way in itself, which has a word of its own for the paper and another one for the deed
const ENTRY = /^(?:tickets?|admission|entry|entrance|entrée|billets?|eintritt\p{L}*|vstup\p{L}*|entradas?|ingress\p{L}*|biglietto|get|gets|in)$/iu, PERSON = /^(?:child\p{L}*|kids?|boys?|girls?|sons?|daughters?|person|people|years?|old|aged?|dít\p{L}*|dět\p{L}*|syn\p{L}*|dcer\p{L}*|let|rok\p{L}*|kind\p{L}*|jahr\p{L}*|enfants?|ans|\d+)$/iu, PAID = /^(?:pays?|costs?|charged?|price|fee|much|platí|zaplatí|stojí|stát|cena|zahlt|zahlen|kostet|kosten|preis|coûte|cuesta|kolik|was|wie|viel|how|does|is|do)$/iu;
export function forAge(ix, f, line, match) {
  const { part } = f, { B } = ix, q = part.text; if (part.kind !== 'money' || part.side || part.spot || f.listed || part.lists || f.cell) return; const n = ageIn(q); if (n === null) return; part.match ||= match; const G = byAge(B, n), mine = [...G].filter(([i, how]) => how === 'in' && !B[i].cells && !B[i].list && shown(B[i])); if (mine.length !== 1) return; const [i] = mine[0]; if (f.state === 'full' && !f.other) { /* the price of another age is no answer */ const r = !f.ev || f.ev.at === i || B[f.ev.at].cells || B[f.ev.at].list ? null : agesTold(B[f.ev.at].text); if (!r && f.ev && f.ev.at !== i && !B[f.ev.at].cells && !B[f.ev.at].list && KINDS.money(B[i].text)) { /* a price for all, and a line of its own for that age: both, and nothing is sure */ putIn(f, B, line)(f.ev.at, [i], 'qualified', 'the page has a line of its own for that age'); return; } if (!r || n >= r[0] && n <= r[1]) return; }
  const text = B[i].text; if (sentences(text).length > 1 || !KINDS.money(text) || NOT.test(text)) return;
  const way = words(text).some(w => ENTRY.test(w) && !/^in$/i.test(w)) || /(?<!\p{L})gets? in(?!\p{L})/iu.test(text), M = part.match([text, ix.title, B[i].path.join('\n')].join('\n')); if (!part.terms.every((t, k) => t.soft || M[k] >= .7 || PERSON.test(t.word) || ageIn(t.word) === n || PAID.test(t.word) || way && ENTRY.test(t.word))) return;
  putIn(f, B, line)(i, [], '', '');
}
