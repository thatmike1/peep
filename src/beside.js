// what else on the page changes the answer that was found, although it does not say the words of the question again: the thing was moved to
// another day, everybody who does it has to buy or to show something, all the times are in one zone. every rule asks whom the other line is
// said of, and where that is not told the line is shown as a doubt and not as a part of the answer
import { stem, WORD, KINDS, sentences } from './lex.js';
import { statements, subjectOf, isGeneral } from './holds.js';
import { days, months } from './agree.js';
import { field } from './fields.js';
import { matcher } from './rank.js';
import { whose, nthDay } from './whose.js';
import { undone, onlySome, thatMonth } from './undone.js';
import { spelledAs } from './frame.js';
import { sides } from './sides.js';
import { hard, noun, readDate, names, like, OPENS, CHOICE, LOSS, BACK, ASKS_BACK } from './last.js';

const r = s => new RegExp(`(?<!\\p{L})(?:${s})(?!\\p{L})`, 'iu'), words = s => s.match(WORD) || [], shown = b => !b.hidden && !b.unseen && !b.edge && !b.data && b.kind !== 'h';
const NOT = r(String.raw`not|no|never|cannot|(?:do|does|did|is|are|was|were|has|have|need|must)n['’]t|need not|ne\p{L}*mus\p{L}*|nemusí\p{L}*|není|nejsou|nicht|kein\p{L}*|pas|aucun\p{L}*`), WHEN = r(String.raw`if|when|whenever|unless|should|(?<!\d\s?)may(?=\s+(?!\d)\p{L})|might|could|pokud|když|wenn|falls|si (?:vous|tu|on|el|la|usted|il)|cuando`);

// ---- moved to another day or hour
const MOVED = r(String.raw`moved|postponed|rescheduled|(?:put|pushed) back|brought forward|shifted|delayed|changed|will now (?:be(?: held)?|take place|start|begin)|now (?:starts|begins|takes place)|přesun\p{L}*|přesouvá\p{L}*|přelož\p{L}*|odlož\p{L}*|odkládá\p{L}*|verschoben|verlegt|reportée?s?|déplacée?s?|avancée?s?|aplazad[oa]s?|trasladad[oa]s?`), CLOCK = /(?<![\d:.])\d{1,2}[:.]\d\d(?!\d)|(?<![\d:.])\d{1,2}\s*(?:[ap]\.?m\.?|h|uhr|hodin)(?!\p{L})/iu;
const ONCE_PLANNED = r(String.raw`originally|at first|first planned|before (?:it was|the change)|původně|ursprünglich|initialement|originalmente`), IT = /^(?:it|this|that|them|event|date|time|start|which|ho|ji|jej|to|akci|termín|es|ihn|sie|le|la|lo)$/i;
const NEWS = r(String.raw`updates?|news|latest|notices?|changes?|changed|rescheduled|postponed|moved|corrections?|announcements?|info\p{L}*|important|new|date|dates|now|original|aktual\p{L}*|změn\p{L}*|novink\p{L}*|oznámení|aktuell\p{L}*|änderung\p{L}*|neu\p{L}*|hinweis\p{L}*|nouvell\p{L}*|changements?|avis|novedades|cambios?|avisos?`);
const plainDate = s => s.replace(/(\d) de (?=\p{L})/gu, '$1 '), dateIn = s => { const d = readDate(plainDate(s)); return d ? `${d.d}.${d.m}` : ''; }, clockIn = s => CLOCK.exec(s)?.[0].replace(/\s/g, '').toLowerCase() || '';
const allIn = (s, sort) => { const L = []; for (let t = plainDate(s), n = 0; n < 9; n++) { const v = sort(t); if (!v) break; L.push(v); const at = sort === dateIn ? readDate(t).at : CLOCK.exec(t).index; t = t.slice(at).replace(/^\S+(?:\s+\S+)?/, ''); } return new Set(L); }, PAIR = /\d{1,2}(?:\.|st|nd|rd|th)?\s*(?:,|&|and|a|und|et|y|e)\s*\d{1,2}(?:\.|st|nd|rd|th)?\s+\p{L}{3,}/iu;
// the years that a statement is about: its own, or those of the nearest heading that has any
const yearsIn = s => new Set(s.match(/(?<![\d.,])(?:19|20)\d\d(?![\d]|[.,]\d)/g) || []), yearsOf = x => { for (const s of [x.s, ...[...x.b.path].reverse()]) { const Y = yearsIn(s); if (Y.size) return Y; } return new Set(); }, meet = (a, b) => [...a].some(v => b.has(v));
const AUX = /^(?:the|a|an|our|has|have|had|been|be|was|were|is|are|we|will|now|back|again|wieder|zurück|zpět|opět|wurden?|wird|werden|ist|sind|se|jsme|byl[aoiy]?|je|dem|den|der|die|das)$/i;
function moved(ix, f, c) {
  const { S, K, hit, own, at, beside, less } = c, { part } = f; if (!c.clocky || c.cells || ONCE_PLANNED.test(part.text)) return; const sort = own.some(x => dateIn(x.s)) ? dateIn : own.some(x => clockIn(x.s)) ? clockIn : null; if (!sort) return;
  const about = K.filter(k => noun(part.terms[k]) && !/\d/.test(part.terms[k].word) && !months(part.terms[k].word).size), named = s => about.length > 0 && about.every(k => hit(k, s)), asked = yearsIn(part.text), mine = new Set(own.flatMap(x => [...yearsOf(x)])), base = asked.size ? asked : mine;
  const plain = x => !x.cells && shown(x.b) && !MOVED.test(x.s) && !NOT.test(x.s) && !WHEN.test(x.s) && !!sort(x.s) && (x.i === at || named([x.s, x.head].join('\n')) && subjectOf(x.s).every(w => isGeneral(w) || about.some(k => hit(k, w)))), P = S.filter(plain), known = new Set([...P, ...own].flatMap(x => [...yearsOf(x)]));
  // 2: of the year in question, 1: nobody says of which one, 0: of another one. what day it is today has no say in it
  const inYear = x => { const Y = yearsOf(x); if (/(?<!\p{L})last (?:year|time|season)(?!\p{L})/iu.test(x.s)) return asked.size ? 1 : 0; if (Y.size) return meet(Y, base) ? 2 : asked.size ? 0 : 1; return [...known].some(y => !base.has(y)) ? 1 : 2; };
  const sureOnes = []; let open = null, hour = null;
  for (const x of S) {
    const m = !x.cells && shown(x.b) && MOVED.exec(x.s), year = m ? inYear(x) : 0; if (!m || !year || NOT.test(x.s) || WHEN.test(x.s)) continue;
    const rest = x.s.slice(m.index + m[0].length).replace(/(?<!\p{L})(?:from|z|ze|von|vom|du|de|del)\s+(?=\d|\p{L}+\s+\d)[^]*?(?=\s(?:to|until|till|na|auf|au|al|a)\s)/iu, ' '), to = /^([^]*?)(?<!\p{L})(?:to|until|till|for|on|at|na|auf|au|à|al|a|para|v|um)\s+(?=[^]*\d)/iu.exec(rest), tail = /^\W*$/.test(rest) && /^([^]*?)(?<!\p{L})(?:auf|zum|na)\s+(?=[^]*\d)/iu.exec(x.s), dest = to || tail, goal = to ? rest.slice(to[0].length) : tail ? x.s.slice(tail[0].length) : '', now = goal && sort(goal), later = goal && !now && sort === dateIn && clockIn(goal); if (!now && !later) continue;
    // "because of the flood it has been": it stands before the verb, whatever the sentence begins with
    const he = /(?<!\p{L})(?:it|this|that|they|ho|ji|es|il|elle)\s+(?:\p{L}+\s+){0,3}$/iu.test(tail ? tail[1] : x.s.slice(0, m.index)), said = [...(he ? [] : subjectOf(x.s)), ...words(dest[1])].filter(w => !isGeneral(w) && !IT.test(w) && !AUX.test(w) && !days(w).size && !months(w).size && !/\d/.test(w));
    let sure = named([x.s, x.head].join('\n')); if (!sure && said.length) { if (!said.some(w => about.some(k => hit(k, w))) || said.some(w => !about.some(k => hit(k, w)))) continue; }
    // "the ticket sale for the fair has been moved" is not the fair
    if (sure && said.some(w => w.length > 3 && !NEWS.test(w) && !NAMELESS.test(w) && !about.some(k => hit(k, w)))) sure = false;
    // "we moved it": the thing told of right before it, or the only one on the page that has a day
    if (!sure && !said.length) { const j = S.indexOf(x), prev = S[j - 1], near = prev && prev.b.path.join('\n') === x.b.path.join('\n') && !prev.cells && subjectOf(prev.s).some(w => !isGeneral(w)) ? prev : null, others = S.slice(0, j).filter(y => y.i !== at && shown(y.b) && sort(y.s) && !MOVED.test(y.s) && !plain(y)); sure = place(x, c, NEWS) === 2 && (near ? near.i === at || named(near.s) || sureOnes.some(y => y.x.i === near.i) : !others.length); }
    // the day it is moved from is none that was told: it may be another one of them
    const from = /(?<!\p{L})(?:from|z|ze|von|vom|du|del)\s+([^]*?\d[^]*?)(?=\s(?:to|until|till|na|auf|au|al|a)\s)/iu.exec(x.s)?.[1], left = from && sort(from); if (left && P.length && ![...P, ...sureOnes.map(y => y.x)].some(y => allIn(y.s, sort).has(left))) sure = false;
    if (!sure || year < 2) { if (x.i !== at) open ||= x; } else if (later) hour = x; else sureOnes.push({ x, now });
  }
  const doubt = (x, why) => { if (x.i !== f.ev.at) beside(x.i, 'qualified'); less(why); };
  if (!sureOnes.length) { if (hour && hour.i !== at && own.some(x => clockIn(x.s))) return doubt(hour, 'another line changes the hour'); if (open) doubt(open, 'another line says that something was moved, and not clearly what or in which year'); return; }
  // where it went back to the day it had, that move is the later one, in whatever order the page tells of them
  const first = P.filter(y => inYear(y) === 2), days_ = new Set(first.flatMap(y => [...allIn(y.s, sort)])), goals = new Set(sureOnes.map(y => y.now)), home = sureOnes.filter(y => days_.has(y.now)), back = sureOnes.length === 2 && goals.size === 2 && home.length === 1 && days_.size === 1, last = back ? home[0] : sureOnes.at(-1), j = S.indexOf(last.x);
  const several = !back && (days_.size > 1 || first.some(y => PAIR.test(y.s))), clash = first.find(y => S.indexOf(y) > j && !allIn(y.s, sort).has(last.now)), rest = [...new Set([at, ...first.map(y => y.i), ...sureOnes.map(y => y.x.i)])].filter(i => i !== last.x.i);
  if (several && !clash) { doubt(last.x, 'the page gives several days, and one of them was moved'); return; }
  if (goals.size === 1 && days_.size && days_.has(last.now)) return; if (!rest.length) return;
  if (part.kind === 'time' && !clockIn(last.x.s) && own.some(x => clockIn(x.s)) && last.x.i !== at) return doubt(last.x, 'another line says that it was moved to another day');
  const was = f.ev, lack = about.filter(k => !hit(k, [last.x.s, last.x.head, ix.title, ...own.map(y => y.s + '\n' + y.head)].join('\n'))); c.put(last.x.i, '', rest); for (const i of rest) f.ev.bound.set(i, i === clash?.i ? 'qualified' : 'before');
  f.gaps = f.ev.gaps = lack.map(k => part.terms[k].word); f.state = f.ev.state = lack.length || was.state !== 'full' && was.gaps?.length ? 'partial' : 'full';
  if (clash) less('another line gives another day, and which of them holds is not told'); else if (goals.size > 1 && !back) less('it was moved more than once, and this is the last one on the page'); if (hour) doubt(hour, 'another line changes the hour'); if (open) doubt(open, 'another line says that something was moved, and not clearly what or in which year');
}

// it will not take place at all
const OFF = r(String.raw`cancell?ed|called off|will not take place|does not take place|won['’]t take place|zrušen\p{L}*|nekoná|ruší|abgesagt|entfällt|annulée?s?|cancelad[oa]s?|suspendid[oa]s?`);
function off(ix, f, c) {
  const { S, K, hit, own, at, beside, less } = c, { part } = f; if (!c.clocky || c.cells || own.some(x => OFF.test(x.s)) || !own.some(x => dateIn(x.s) || clockIn(x.s))) return; const asked = yearsIn(part.text), about = K.filter(k => noun(part.terms[k]) && !/\d/.test(part.terms[k].word)), mine = new Set(own.map(x => dateIn(x.s)).filter(Boolean));
  const x = S.find(x => !x.cells && shown(x.b) && x.i !== at && OFF.test(x.s) && !WHEN.test(x.s) && !/(?<!\p{L})(?:can|can['’]t|lze|kann|peut|puede)(?!\p{L})/iu.test(x.s) && !NOT.test(x.s.replace(OFF, ' ')) && about.length && about.every(k => hit(k, x.s)) && (!dateIn(x.s) || mine.has(dateIn(x.s))) && !/(?<!\p{L})last (?:year|time)(?!\p{L})/iu.test(x.s) && (Y => !Y.size || meet(Y, asked.size ? asked : new Set(own.flatMap(y => [...yearsOf(y)]))))(yearsOf(x))); if (x) { beside(x.i, 'qualified'); less('another line says that it is called off'); }
}
// ---- "bicycles are welcome", and under another heading "no bicycles can be carried before May": what was allowed is taken back for now. and "the
// default for region is now two", beside a table that still has the old one. neither is settled here, the line is shown and the answer is in doubt
const HELD = r(String.raw`on hold|suspended|paused|withdrawn|discontinued|no longer|until further notice|temporarily (?:not|un\p{L}+|closed|stopped)|out of (?:service|use|order)|pozastaven\p{L}*|do odvolání|dočasně (?:ne\p{L}+|mimo)|ausgesetzt|eingestellt|bis auf weiteres|nicht mehr|suspendue?s?|jusqu['’]à nouvel ordre|suspendid[oa]s?|hasta nuevo aviso`), UNTILL = /(?<!\p{L})(?:before|until|till|do|před|bis|vor|avant|jusqu\S+|antes de|hasta)(?!\p{L})/iu;
const LIFTED = r(String.raw`resumed?|again|lifted|not (?:suspended|paused|withdrawn|discontinued|on hold)|no longer (?:suspended|paused|on hold|withdrawn)|was|were|had been|opět|znovu|wieder|war|waren|de nouveau|de nuevo`), ISNOW = r(String.raw`(?:is|are) now|now (?:defaults? to|uses?|set to)|(?:has |have |was |were )?changed (?:from \S+ )?to|je (?:nyní|teď)|ist (?:jetzt|nun)|est (?:désormais|maintenant)|es ahora`);
const DOING = /^(?:\p{L}+ing|\p{L}+als?|\p{L}+tion|hire|loans?|use|sales?|orders?|access|service|transport|carriage|deliver(?:y|ies)|shipments?|půjč\p{L}*|prodej|přeprava|verleih|verkauf|transports?|location|vente|alquiler|venta)$/iu;
function takenBack(ix, f, c) {
  const { S, K, hit, own, at, beside, less } = c, { part } = f; if (c.cells || !(part.yesno || part.may) || part.clocky || !own.length || own.every(x => NOT.test(x.s))) return;
  const title = new Set(words(ix.title).map(stem)), told = own.map(x => x.s).join(' '), about = K.filter(k => noun(part.terms[k]) && !title.has(stem(part.terms[k].word)) && hit(k, told)); if (!about.length) return;
  for (const x of S) {
    if (x.i === at || f.ev.lines.has(x.i) || x.cells || !shown(x.b) || WHEN.test(x.s) || LIFTED.test(x.s) || !(HELD.test(x.s) || NOT.test(x.s) && UNTILL.test(x.s) && dateIn(x.s))) continue;
    // "the bicycle workshop is on hold" is about the workshop, "bicycle hire is on hold" is not
    const W = words(x.s), L = subjectOf(x.s); if (!about.some(k => W.some((w, n) => hit(k, w) && !(L.includes(W[n + 1]) && !isGeneral(W[n + 1]) && !DOING.test(W[n + 1]) && !about.some(j => hit(j, W[n + 1])) && new RegExp(`${w}\\s+${W[n + 1]}`, 'iu').test(x.s))))) continue;
    beside(x.i, 'qualified'); less('another line takes it back for some time'); return;
  }
}
function isNow(ix, f, c) {
  const { S, K, hit, own, at, beside, less } = c, { part } = f; if (!K.length || part.yesno || part.may || !own.length) return; const told = own.map(x => x.s).join(' ').toLowerCase();
  const x = S.find(x => x.i !== at && !f.ev.lines.has(x.i) && !x.cells && shown(x.b) && ISNOW.test(x.s) && !WHEN.test(x.s) && !NOT.test(x.s) && K.every(k => hit(k, x.s)) && words(x.s.slice(ISNOW.exec(x.s).index).replace(ISNOW, ' ')).some(w => !told.includes(w.toLowerCase()) && !isGeneral(w))); if (x) { beside(x.i, 'qualified'); less('another line says what it is now'); }
}
// ---- a day with a rule of its own, wherever the page tells it: "on Mondays the gates stay shut until ten". it changes when one gets in, although it
// does not name what was asked about. what names something else ("the shop", "the class") is about that
export const PREMISES = r(String.raw`doors?|gates?|entrances?|buildings?|premises|site|grounds|venue|every(?:body|one)|nobody|no one|visitors?|guests?|dveře|brán[ay]|vchod\p{L}*|areál|budova|nikdo|türen?|tore?|eingang|gebäude|niemand|portes?|entrée|puertas?|entrada`), BARS = r(String.raw`closed|shut|locked|not open|not allowed in|let in|no (?:entry|admission)|reserved|out by|leave by|zavřen\p{L}*|zamčen\p{L}*|geschlossen|verschlossen|gesperrt|fermée?s?|cerrad[oa]s?`), FIRST = r(String.raw`first|earliest|první|erste[rns]?|premi(?:er|ère)|primer[oa]?`);
const ENDING = r(String.raw`clos(?:e|es|ing)|shuts?|ends?|finish\p{L}*|out|leave|last|zavír\p{L}*|konč\p{L}*|schlie(?:ß|ss)t|endet|ferme|cierra`), STARTING = r(String.raw`opens?|opening|starts?|begins?|before|until|from|let in|otevír\p{L}*|začín\p{L}*|do|od|öffnet|beginnt|bis|ab|ouvre|commence|jusqu\S*|abre|empieza|hasta`);
// "the diving class meets …", with a verb that is not known here: it still opens with a thing
const THING = /^\W*(?:(?:on|am|le|el|los|v|ve)\s+\p{L}+,?\s+)?(?:the|an?|our|der|die|das|les?|la|los|las|el)\s+/iu;
function onThatDay(ix, f, c) {
  const { S, K, hit, beside, less } = c, { part } = f, q = part.text; let { own, at } = c; if (!OPENS.test(q) || !(c.clocky || part.yesno) || c.cells || !own.length) return; const asked = days(q), some = d => d.size > 0 && d.size < 7; if (asked.size === 7) return;
  const about = K.filter(k => noun(part.terms[k]) && !days(part.terms[k].word).size && !OPENS.test(part.terms[k].word)), title = new Set(words(ix.title).map(stem)), known = w => isGeneral(w) || PREMISES.test(w) || days(w).size > 0 || title.has(stem(w)) || about.some(k => hit(k, w)), ending = ENDING.test(q) && !STARTING.test(q), starting = STARTING.test(q) && !ENDING.test(q); let n = 0;
  const of = y => { const L = subjectOf(y.s); if (PREMISES.test(y.s) && (BARS.test(y.s) || KINDS.time(y.s))) return 2; if (!L.length) return BARS.test(y.s) || KINDS.time(y.s) && !(THING.test(y.s) && !FIRST.test(y.s) && words(y.s.replace(THING, '')).slice(0, 2).some(w => !known(w) && !STARTING.test(w) && !ENDING.test(w))) ? 1 : 0; const odd = L.filter(w => !known(w)); return !odd.length ? 2 : FIRST.test(L[0]) && KINDS.time(y.s) && !ending ? 1 : 0; };
  // the line of that day was taken, and it is about a class or a shop: the hours of all days are the answer
  // "on Tuesdays it opens at two", "we open at 7:30 on Saturdays" say it themselves
  const its = own.filter(x => some(x.days)); if (its.length) { const sure = Math.max(...its.map(x => of(x) === 1 && OPENS.test(x.s) && !FIRST.test(x.s) ? 2 : of(x))); if (sure > 1 || !asked.size) return; if (sure === 1) { if (f.state === 'full') less('it does not say that one gets in then'); return; }
    const G = S.filter(y => !y.cells && shown(y.b) && y.i !== at && !some(y.days) && KINDS.time(y.s) && OPENS.test(y.s) && about.length && about.every(k => hit(k, y.s))), I = [...new Set(G.map(y => y.i))]; if (I.length !== 1) return; c.put(I[0], '', []); at = c.at = I[0]; own = c.own = S.filter(x => x.i === at); }
  for (const x of S) {
    if (n > 1 || x.i === at || x.cells || !shown(x.b) || !some(x.days) || asked.size && ![...asked].some(d => x.days.has(d))) continue;
    // the lines after it in the same passage tell what the day is about: "the first session is at noon. the doors stay locked until then"
    const near = S.filter(y => y.i === x.i && y.n >= x.n), told = near.some(y => KINDS.time(y.s) || CLOCK.test(y.s) || BARS.test(y.s)); if (!told) continue;
    const way = near.map(y => y.s).join(' '), all = BARS.test(way) && !KINDS.time(way); if (!all && (starting && ENDING.test(way) && !STARTING.test(way) || ending && STARTING.test(way) && !ENDING.test(way))) continue;
    const sure = Math.max(...near.map(of)); if (!sure) continue;
    // "closed on Mondays" under the name of something that has hours of its own is about that
    if (sure < 2 && place(x, c) === 0 && S.some(y => y !== x && y.head === x.head && y.i !== x.i && KINDS.time(y.s))) continue; if (!asked.size && sure < 2) continue;
    n++; beside(x.i, 'qualified'); if (asked.size) less('another line gives something else for that day');
  }
}
// ---- "the return sailing departs at five", on a page that tells of one way there: that is the way back, and it does not name the places again
const RETURNS = r(String.raw`return (?:\p{L}+ ){1,2}(?:leaves?|departs?|starts?|begins?|goes|runs?|sails?|is at)|(?:way|journey|trip) back|zpáteční|cesta zpět|rück(?:fahrt|reise|weg|flug)|(?:trajet|voyage) (?:de )?retour|le retour|viaje de (?:vuelta|regreso)|la vuelta`);
function wayBack(ix, f, line) {
  const { part } = f, S = statements(ix), at = f.ev.at, from = names(part.text)[0]; if (!from || !/^(?:time|date|either)$/.test(part.kind || '') || ix.B[at].cells) return; const there = S.filter(x => !x.cells && shown(x.b) && names(x.s).length && (KINDS.time(x.s) || CLOCK.test(x.s))), out = there.find(x => x.i === at), last_ = words(from).map(stem); if (!out || there.length !== 1 || like(names(out.s)[0], from) || !last_.every(w => words(out.s).some(v => stem(v) === w))) return;
  const R = S.filter(x => !x.cells && shown(x.b) && x.i !== at && RETURNS.test(x.s) && !names(x.s).length && (KINDS.time(x.s) || CLOCK.test(x.s))), I = [...new Set(R.map(x => x.i))]; if (I.length !== 1) return;
  const ev = { ...f.ev, at: I[0], lines: new Map([[at, line(ix.B[at])], [I[0], line(ix.B[I[0]])]]), side: new Set(), answers: undefined, also: [], path: ix.B[I[0]].path, bound: new Map([[at, 'context']]), far: new Set([I[0]]), state: 'partial', gaps: [], doubts: ['it is called the way back, and the line for the way there names the places'] }; Object.assign(f, ev, { ev, other: false });
}
// ---- one who quotes somebody and then tells of their own: "mine is still running after three years"
const SPAN = r(String.raw`(?:seconds?|minutes?|mins?|hours?|days?|weeks?|months?|years?|decades?|nights?|sekund\p{L}*|minut\p{L}*|hodin\p{L}*|dn[íyů]|den|týd\p{L}*|měsí\p{L}*|rok\p{L}*|let|stunden?|tage?n?|wochen?|monate?n?|jahre?n?|heures?|jours?|semaines?|mois|ans?|horas?|días?|semanas?|mes(?:es)?|años?)`+'|'+String.raw`always|never|forever`), OWN_ONE = /^\W*(?:mine|ours|my \p{L}+|our \p{L}+|můj|moje|naše|meine?r?s?|unsere?r?s?|le mien|la mienne|el mío|la mía)(?!\p{L})/iu;
function ownWords(ix, f, line) {
  const { part } = f, { B } = ix, at = f.ev?.at; if (f.state === 'full' && part.kind === 'duration' && at !== undefined && !B[at].cells && !SPAN.test(B[at].text)) { f.state = 'partial'; f.other = true; f.gaps = []; f.doubts = ['it gives no length of time']; f.ev = { ...f.ev, state: 'partial', gaps: [], doubts: f.doubts }; return; }
  if (f.state !== 'partial' || at === undefined || B[at].aside !== 'quote' || !part.kind || part.neg) return; const I = B.flatMap((b, i) => b.by?.author === part.author && !b.aside && !b.byline && !b.hidden && b.kind !== 'h' && sentences(b.text).some(s => OWN_ONE.test(s) && (part.of || [part.kind]).some(k => KINDS[k]?.(s))) ? [i] : []); if (I.length !== 1) return;
  const ev = { ...f.ev, at: I[0], lines: new Map([[at, line(B[at])], [I[0], line(B[I[0]])]]), side: new Set(), answers: undefined, also: [], path: B[I[0]].path, bound: new Map([[at, 'context']]), state: 'partial', gaps: [], doubts: ['it is what they say of their own, in other words than the question'] }; Object.assign(f, ev, { ev, other: false });
}
// two prices for one thing, and one was for some time that is over
const OVER = /^\W*(?:until|till|before|up to|do|bis|jusqu\S+|hasta)(?!\p{L})|(?<!\p{L})(?:last (?:year|month|season)|was|were|used to|byl\p{L}?|stál\p{L}?|loni|kostete\p{L}*|war|coûtait|costaba)(?!\p{L})/iu, HOLDS = r(String.raw`now|is|are|costs?|currently|today|nyní|teď|je|stojí|kostet|ist|jetzt|coûte|cuesta`);
function overtaken(ix, f, c) {
  const { S, at, beside } = c, { part } = f; if (part.kind !== 'money' || c.cells || OVER.test(part.text)) return; const T = i => S.filter(x => x.i === i && KINDS.currency(x.s)), L = [...new Set([at, ...(f.ev.answers || []), ...(f.ev.also || []).map(e => e.at)])].filter(i => !ix.B[i].cells && T(i).length), old = L.filter(i => T(i).every(x => OVER.test(x.s))), now = L.filter(i => !old.includes(i) && T(i).every(x => HOLDS.test(x.s)));
  if (old.length && now.length === 1) { if (old.includes(at)) { const s = f.state, g = f.gaps, d = f.doubts; c.put(now[0], '', []); f.state = f.ev.state = s; f.gaps = f.ev.gaps = g || []; f.doubts = f.ev.doubts = d || []; } for (const i of old) beside(i, 'context'); }
}

// ---- whom a rule is for. 2: whoever the question speaks of, 1: everybody in some role that may well be theirs, 0: some, or somebody else
const MUST = r(String.raw`must|(?:have|has|need|needs) to|(?:is|are) required to|is required|are required|needs?|requires?|musí\p{L}*|je (?:nutn\p{L}*|třeba)|potřebuj\p{L}*|muss|müssen|benötig\p{L}*|brauch\p{L}*|doi(?:t|vent)|devez|deben?|tienen? que`), ALL = r(String.raw`all|every|each|any|anyone|anybody|everyone|everybody|každ\p{L}*|všichni|jede[rnms]?|alle|chaque|tou[ts]\p{L}*|cada|tod[oa]s`), YOU = r(String.raw`you|everyone|everybody|anyone|anybody|musíte|potřebujete|sie|ihr|vous|usted(?:es)?`);
const PERSON = r(String.raw`people|persons?|participants?|students?|pupils?|visitors?|guests?|customers?|clients?|attendees?|applicants?|entrants?|účastní\p{L}*|zákazní\p{L}*|návštěvní\p{L}*|studenti?|teilnehmer\p{L}*|besucher\p{L}*|gäste?|kund\p{L}*|élèves?|visiteurs?|alumnos?|visitantes?`), SOME = r(String.raw`who|that|which|with|without|only|under|over|aged|from|other than|except|kteří|který|bez|nur|ohne|sans|sólo|solo`), SMALL_WORD = /^(?:all|every|each|any|the|our|your|also|si|se|please|and|both|každý|každá|všichni|jeder|jede|alle|chaque|tous|cada|todos|los|las|les|die|der|das)$/i;
// only a person signs, shows or buys something
const ACTS = /^\s+(?:(?:also|first|zusätzlich|navíc)\s+)?(?:register|sign|show|present|carry|obtain|apply|buy|pay|purchase|hire|rent|wear|bring)(?!\p{L})/iu;
function whom(x, c) {
  const m = MUST.exec(x.s); if (!m || NOT.test(x.s.slice(0, m.index + m[0].length + 6)) || WHEN.test(x.s)) return 0; const lead = x.s.slice(0, m.index); if (SOME.test(lead)) return 0; const N = words(lead).filter(w => !SMALL_WORD.test(w)), rel = w => c.K.some(k => c.hit(k, w)) || c.K.some(k => { const a = field(c.part.terms[k].key), s = stem(w); return a.has(s) || a.has(s.replace(/(?:er|or)$/, '')) || s.length > 4 && stem(c.part.terms[k].word).length > 2 && s.startsWith(stem(c.part.terms[k].word)); });
  if (YOU.test(lead) || !lead.trim() && YOU.test(m[0])) return 2; if (!N.length) return 0; const last = N.at(-1), rest = N.slice(0, -1); if (rest.some(w => !rel(w))) return 0;
  // who comes to a diving school is a diver
  const root = w => w.toLowerCase().replace(/(?:ers?|ors?|ing|ists?|e)$/, ''), title = words(c.title).some(w => root(w).length > 2 && root(w) === root(last) && /(?:er|or|ist)s?$/i.test(last));
  if (rel(last) || PERSON.test(last)) return 2; if (title) return 1; return ALL.test(lead) && (/(?:er|or|ist|ant|ent|ian|ner)s?$/i.test(last) || ACTS.test(x.s.slice(m.index + m[0].length))) ? 1 : 0;
}
// where a rule stands. 2: with what was asked about, or under a heading that names nothing ("before you come"), 1: under one that may be a side of it
// ("equipment"), or right after something else of the same sort, 0: under the name of something else
const NAMELESS = r(String.raw`before|after|you|your|come|coming|arriv\p{L}*|good|know|need|needs|to|will|should|must|can|have|do|are|is|we|what|how|when|where|bring|the|and|or|of|for|on|in|with|all|every\p{L}*|our|info\p{L}*|details?|notes?|rules?|terms|conditions|important|please|practical\p{L}*|general|further|more|other|also|hinweise?|wichtig\p{L}*|allgemein\p{L}*|vor|dem|der|die|ihrem?|besuch|důležit\p{L}*|pokyny|pravidla|než|přijdete|pratique|avant|de|venir|importante?|antes`);
const SIDES = ['pay', 'equipment', 'insurance', 'register', 'document'].map(w => stem(w)), aspect = w => /^(?:materials?|supplies|extras?|kit|gear|costs?|prices?|materiál|vybavení|ausrüstung|matériel|material(?:es)?)$/i.test(w) || SIDES.includes(stem(w)) || SIDES.some(k => field(k).has(stem(w)));
function place(x, c, plain) {
  const { part, K, hit, own } = c, T = K.filter(k => noun(part.terms[k]) && !/\d/.test(part.terms[k].word)), full = h => T.length > 0 && T.every(k => hit(k, h)); let n = 2;
  for (const h of x.b.path) { if (h === c.title || own.some(y => y.b.path.includes(h))) continue; const odd = words(h).filter(w => !isGeneral(w) && !NAMELESS.test(w) && !plain?.test(w) && !/^\d+$/.test(w) && !T.some(k => hit(k, w))); if (odd.length) n = Math.min(n, !plain && odd.every(aspect) || x.b.path.some(g => g !== c.title && g !== h && full(g)) ? 1 : 0); else if (!plain && !full(h) && T.some(k => hit(k, h))) n = Math.min(n, 1); }
  return n;
}
const nextTo = (x, c) => { const T = c.K.filter(k => noun(c.part.terms[k])), j = c.S.indexOf(x); return c.S.slice(0, j).some(y => y.i !== c.at && !y.cells && shown(y.b) && y.b.path.join('\n') === x.b.path.join('\n') && (L => L.some(w => T.some(k => c.hit(k, w))) && L.some(w => !isGeneral(w) && !SMALL_WORD.test(w) && !T.some(k => c.hit(k, w))))(subjectOf(y.s))); };

const GETS = r(String.raw`pay\p{L}*|buy|purchase|take out|hire|rent|join|get|book|order|obtain|zaplat\p{L}*|platit|koup\p{L}*|kaufen|zahlen|bezahlen|acheter|payer|régler|prendre|comprar|pagar`);
function owed(ix, f, c) {
  const { part } = f, { S, own, at, beside, less } = c; if (part.kind !== 'money' || LOSS.test(part.text) || ASKS_BACK.test(part.text) || !own.some(x => KINDS.currency(x.s))) return; let n = 0;
  for (const x of S) { if (n > 1 || x.i === at || f.ev.lines.has(x.i) || x.cells || !shown(x.b) || !KINDS.currency(x.s) || CHOICE.test(x.s) || LOSS.test(x.s) || BACK.test(x.s) || x.days.size && x.days.size < 7 || x.months.size) continue;
    const m = MUST.exec(x.s), after = m ? x.s.slice(m.index) : '', g = GETS.exec(after); if (!g || !KINDS.currency(after)) continue; const who = whom(x, c), where = place(x, c); if (!who || !where) continue;
    n++; beside(x.i, 'qualified'); const several = S.some(y => y.i !== at && y.i !== x.i && !y.cells && shown(y.b) && KINDS.currency(y.s) && !MUST.test(y.s) && !CHOICE.test(y.s)); if (who < 2 || where < 2 || several || nextTo(x, c)) less('another charge on the page may come on top of it'); }
}
// what makes one allowed at all, and not how one behaves there
const PAPER = r(String.raw`permits?|licen[cs]es?|permission|pass(?:es)?|certificates?|regist(?:er|ration)|povolení|povolenk\p{L}*|průkaz\p{L}*|genehmigung\p{L}*|\p{L}*schein|erlaubnis|permis|autorisation|permiso|licencia`);
const ALLOWED = r(String.raw`allowed|permitted|welcome|(?<!\d\s?)may(?=\s+(?!\d)\p{L})|can|povolen\p{L}*|lze|smí\p{L}*|můž\p{L}*|erlaubt|gestattet|dürfen|darf|autorisée?s?|permise?s?|permitid[oa]s?`);
function needed(ix, f, c) {
  const { part } = f, { S, own, at, beside, less } = c; if (!(part.may || part.yesno) || part.kind && part.kind !== 'manner' || !own.some(x => ALLOWED.test(x.s) && !NOT.test(x.s))) return; let n = 0;
  for (const x of S) { if (n > 1 || x.i === at || f.ev.lines.has(x.i) || x.cells || !shown(x.b)) continue; const who = whom(x, c), where = place(x, c); if (!who || !where || who < 2 && !PAPER.test(x.s)) continue; n++; beside(x.i, 'qualified'); if (who < 2 || where < 2) less('a rule on the page may be for this as well'); }
}
// ---- "all times are in …"
// the letters of a zone are capitals: "first", "last" and "best" end like NZST and are none
const ZONED = /(?<![\p{L}\d])(?:UTC|GMT|(?!(?:BE|CO|LA|MO|LI|TE|RE|FA|PA|HO|LO|EA|WE|JU|MU|PO|MI|DU|FIR|GUE|COA)[SD]?ST(?!\p{L}))[A-Z]{1,3}[SD]T|[WE]ET|CET|CEST|HKT|SGT|MSK|MEZ|MESZ|SEČ|SELČ|[ECMP]T)(?![\p{L}\d])|(?<!\p{L})(?!(?:What|The|This|That|Any|Every|All|First|Last|Same|Start|End|Opening|Closing|Arrival|Departure|Our|Your|One|Each|Next|Some|Full|Free|Travel|Waiting|Delivery)\s)\p{Lu}\p{L}+\s+[Tt]ime(?!\p{L})/u, ZONE_WORD = /(?<!\p{L})(?:local|standard|daylight|summer|winter)\s+time(?!\p{L})|(?<!\p{L})time ?zone|(?<!\p{L})(?:\p{L}*zeit|časov\p{L}*|čas[eu]?|fuseau|heure (?:de|locale)\p{L}*|hora (?:de|local)\p{L}*)(?!\p{L})/iu, ZONE = { test: s => ZONED.test(s) || ZONE_WORD.test(s) },
  // "all times are local to Halifax", "for Reykjavik": a place stands for its zone, in a line that tells of the times
  PLACED = { test: s => { const m = /(?<!\p{L})(?:local (?:to|in|at|for)|(?:are|is|as) (?:(?:shown|given|listed|local) )?(?:in|for|of|to)|(?:shown|given|listed) (?:in|for)|(?:de|von|in) )\s*(?:the )?(\p{Lu}\p{Ll}[\p{L}'’-]+)/u.exec(s); return !!m && !days(m[1]).size && !months(m[1]).size && !/^(?:English|German|French|Spanish|Czech|Capitals?|Bold|Black|Red)$/.test(m[1]); } }, TIMES = /^\W*all (?:the )?times(?!\p{L})|^\W*times? (?:shown|given|listed)\s|^\W*(?:please note(?: that)?\s+)?(?:all |the |any )?(?:(?:dates and |opening |start |listed )?times?|hours|deadlines)\s(?:[^.]{0,40}\s)?(?:are|is|refer|follow)\s|^\W*(?:all|every|any|the)\s(?:\p{L}+\s){0,2}?(?:times?|schedules?|timetables?|hours?)\s[^.]{0,40}(?<!\p{L})(?:uses?|follows?|is|are|in|by)\s|^\W*(?:our|the|this) (?:schedules?|timetables?|program(?:me)?s?|calendars?|page|site|website) (?:uses?|follows?|(?:is|are) (?:given |shown |listed )?in)\s|^\W*(?:všechny |uvedené )*časy\s|^\W*alle (?:uhr)?zeit\p{L}*\s|^\W*(?:toutes les heures|tous les horaires|les heures|todas las horas|todos los horarios|las horas)\s/iu;
const WHOLE_PAGE = r(String.raw`^\W*times? (?:shown|given|listed)|(?:all|any) (?:the )?(?:times|hours) (?:are|shown|given|listed)|(?:on|across|throughout) (?:this|the|our) (?:page|site|website)|(?:given|shown|listed|used) here|(?:all|every) (?:schedules?|timetables?|times?) (?:are|is|uses?|follows?|given|shown|listed)|our (?:schedules?|timetables?|program(?:me)?s?)|na (?:této stránce|webu)|auf dieser (?:seite|website)`);
const AWAY = r(String.raw`(?:an?|another|(?:an?|the|our|their) (?:separate|other|external|different|partner\p{L}*|old|former)|other|partner\p{L}*|external|their) (?:\p{L}+ )?(?:pages?|(?:web)?sites?|portals?|apps?|calendars?|timetables?|schedules?|program(?:me)?s?)`);
function zoned(ix, f, c) {
  if (!c.clocky) return; const L = [...f.ev.lines.keys()].map(i => ix.B[i].text).join('\n'); if (!CLOCK.test(L) && !/\d\s*[ap]\.?m/i.test(L) || ZONE.test(L.replace(/(?<!\p{L})(?:start|opening|closing|arrival|departure|the|what|this|that|any|every|first|last|same)\s+time/giu, ' '))) return;
  // "on this page", "every time given here" is said of the whole page, under whatever heading it stands
  const x = c.S.find(x => !x.cells && shown(x.b) && !f.ev.lines.has(x.i) && x.s.length < 160 && TIMES.test(x.s) && (ZONE.test(x.s) || PLACED.test(x.s)) && !AWAY.test(x.s)); if (x && (WHOLE_PAGE.test(x.s) || place(x, c))) c.beside(x.i, 'qualified');
}
export function besides(ix, f, line) {
  const { part } = f, { B } = ix; if (f.cell && part.kind === 'money' && part.terms) part.match ||= matcher(ix, part); else if (f.cell && f.ev && f.state !== 'none' && !f.other) { zoned(ix, f, { part, S: statements(ix), K: [], title: ix.title, own: statements(ix).filter(x => x.i === f.ev.at), hit: () => false, clocky: /^(?:time|date|either)$/.test(part.kind || ''), beside: (i, how) => { f.ev.lines.set(i, line(B[i])); (f.ev.bound ||= new Map()).set(i, how); (f.ev.far ||= new Set()).add(i); } }); const m = f.state === 'full' && part.terms && (part.match || matcher(ix, part)); if (m) { const c = { S: statements(ix), K: hard(part), hit: (k, s) => m(s)[k] >= .7, own: statements(ix).filter(x => x.i === f.ev.at), at: f.ev.at, beside: (i, how) => { f.ev.lines.set(i, line(B[i])); (f.ev.bound ||= new Map()).set(i, how); (f.ev.far ||= new Set()).add(i); }, less: why => { f.state = 'partial'; f.gaps = []; f.doubts = [why]; f.ev = { ...f.ev, state: 'partial', gaps: [], doubts: f.doubts }; }, part, clocky: /^(?:time|date|either)$/.test(part.kind || '') }; isNow(ix, f, c); nthDay(ix, f, c); } return f; }
  if (part.author && f.ev && !f.listed && !f.says) { ownWords(ix, f, line); return f; } if (f.other && part.match && f.ev && f.state !== 'none' && !f.says && !f.listed && !part.side) wayBack(ix, f, line);
  if (!part.match || part.side || part.spot || f.says || f.listed || part.author || part.hand || part.lists || !f.ev || f.state === 'none' || f.other || B.some(b => b.handle)) return f;
  const S = statements(ix), K = hard(part), at = f.ev.at, c = { part, S, K, at, title: ix.title, own: S.filter(x => x.i === at), cells: !!B[at].cells, hit: (k, s) => part.match(s)[k] >= .7, clocky: /^(?:time|date|either)$/.test(part.kind || '') && !/^(?:age|version|often|percent|length)$/.test(part.of?.[0] || ''),
    less: why => { f.state = 'partial'; f.gaps = f.gaps || []; f.doubts = [...new Set([...(f.doubts || []), why])]; f.ev = { ...f.ev, state: 'partial', gaps: f.gaps, doubts: f.doubts }; }, beside: (i, how) => { f.ev.lines.set(i, line(B[i])); f.ev.answers?.delete(i); f.ev.also = (f.ev.also || []).filter(e => e.at !== i); (f.ev.bound ||= new Map()).set(i, how); (f.ev.far ||= new Set()).add(i); },
    put: (i, why, keep) => { const ev = { at: i, lines: new Map([[i, line(B[i])]]), side: new Set(), cut: '', path: B[i].path, score: 3, covered: 1, anchor: 1, state: 'full', gaps: [], doubts: [], also: [], bound: new Map() }; for (const j of keep) ev.lines.set(j, line(B[j])); f.gone = false; f.remark = ''; Object.assign(f, ev, { ev }); } };
  if (sides(ix, f, c)) return f; if (part.foreign || part.neg) { zoned(ix, f, c); return f; } moved(ix, f, c); off(ix, f, c); onThatDay(ix, f, c); overtaken(ix, f, c); takenBack(ix, f, c); isNow(ix, f, c); c.at = f.ev.at; c.own = S.filter(x => x.i === c.at); c.cells = !!B[c.at].cells; owed(ix, f, c); needed(ix, f, c); zoned(ix, f, c); nthDay(ix, f, c); whose(ix, f, c); thatMonth(ix, f, c); onlySome(ix, f, c); undone(ix, f, c); return f;
}

// ---- nothing was found. a line on the same matter in other words is shown, and it is never the answer
const PUT = r(String.raw`leave|left|store[ds]?|keep|kept|park(?:ed)?|put|drop(?:ped)?|bring|brought|take|taken|hand(?:ed)?|deposit(?:ed)?|lock(?:ed)?|chain(?:ed)?|stash|check(?:ed)? in|uložit|uschov\p{L}*|nechat|odložit|abstellen|lassen|laisser|dejar`), MAY = r(String.raw`(?<!\d\s?)may(?=\s+(?!\d)\p{L})|can|could|(?:are|is) (?:allowed|welcome|permitted)|můž\p{L}*|lze|können|dürfen|peuvent|pouvez|pueden?|puede`);
const CHAIR = r(String.raw`wheelchairs?|wheel-chairs?|disabled|barrier-free|accessible|accessibility|bezbariér\p{L}*|vozíčk\p{L}*|vozík\p{L}*|rollstuhl\p{L}*|barrierefrei\p{L}*|fauteuils? roulants?|silla de ruedas`), LEVEL = r(String.raw`step[- ]free|level with (?:the |our )?(?:street|pavement|sidewalk|road|ground|yard|path)|no steps|without steps|level (?:access|entrance|entry)|ramps?|(?:lift|elevator)s? (?:to|from|serves?|between|goes|is available)|bez schodů|rampa|stufenlos|ebenerdig|rampe|plain-pied|sin escalones`);
export function nearby(ix, f, { q, S, K, put }) {
  const { part } = f, open = x => !x.cells && shown(x.b); let L;
  if (CHAIR.test(q) && (part.yesno || part.may || !part.kind) && (L = S.filter(x => open(x) && LEVEL.test(x.s) && !/(?<!\p{L})(?:was|were)(?!\p{L})/iu.test(x.s))).length) { put(L[0].i, 'it tells of steps or a lift, and does not say whether a wheelchair can get there'); f.other = true; return f; }
  if (PUT.test(q) || /(?<!\p{L})(?:store|storage)(?!\p{L})/iu.test(q)) { const T = K.filter(k => noun(part.terms[k]) && !PUT.test(part.terms[k].word) && !ix.title.toLowerCase().includes(part.terms[k].word.toLowerCase())); for (const k of T) { const near = field(part.terms[k].key); L = S.filter(x => open(x) && MAY.test(x.s) && !NOT.test(x.s) && PUT.test(x.s) && words(x.s).some(w => near.has(stem(w)) && !PUT.test(w))); const I = [...new Set(L.map(x => x.i))]; if (I.length === 1) { const w = words(L[0].s).find(w => near.has(stem(w)) && !PUT.test(w)); put(I[0], `it is said of “${w.toLowerCase()}”, and the question is about “${part.terms[k].word}”`); f.other = true; return f; } } }
  return f;
}

// ---- "100 g" and "100g" are one measure. the question is asked in the spelling of the page, where the page has only the other one
const UNITS = [['g', 'grams?', 'grammes?'], ['kg', 'kilograms?', 'kilos?'], ['mg', 'milligrams?'], ['ml', 'millilit(?:re|er)s?'], ['cl', 'centilit(?:re|er)s?'], ['l', 'lit(?:re|er)s?'], ['mm', 'millimet(?:re|er)s?'], ['cm', 'centimet(?:re|er)s?'], ['m', 'met(?:re|er)s?'], ['km', 'kilomet(?:re|er)s?'], ['ft', 'feet', 'foot'], ['in', 'inch(?:es)?'], ['oz', 'ounces?'], ['lb', 'lbs', 'pounds?'], ['GB', 'gigabytes?'], ['MB', 'megabytes?'], ['TB', 'terabytes?'], ['W', 'watts?'], ['kW', 'kilowatts?'], ['V', 'volts?'], ['mAh'], ['Hz', 'hertz']];
export function respelled(q, text) {
  // "a five foot cable", on a page that has "5ft": the figure and the unit, and only where the page has not the words themselves
  let out = q.replace(/(?<![\p{L}\d-])((?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty))([ -])(\p{L}{4,11})(?!\p{L})/giu, (all, w, gap, u) => { const n = /^one$/i.test(w) ? '' : spelledAs(w), U = /^\d+$/.test(n) && UNITS.find(L => L.some((x, k) => k && new RegExp(`^(?:${x})$`, 'iu').test(u))); if (!U || new RegExp(`(?<!\\p{L})${w}[ -]${u}(?!\\p{L})`, 'iu').test(text)) return all; const L = new Set([...text.matchAll(new RegExp(`(?<![\\p{L}\\d.,:])${n}[ \\u00a0-]?(\\p{L}+)(?![\\p{L}\\d])`, 'gu'))].filter(x => U.some((y, k) => new RegExp(`^(?:${y})$`, k ? 'iu' : 'u').test(x[1]))).map(x => x[0])); return L.size === 1 ? [...L][0] : all; });
  q = out; for (const m of q.matchAll(/(?<![\p{L}\d.,:])(\d+(?:[.,]\d+)?)([ \u00a0-]?)(\p{L}+)(?![\p{L}\d])/gu)) { const U = UNITS.find(L => L.some((u, n) => new RegExp(`^(?:${u})$`, n ? 'iu' : 'u').test(m[3]))); if (!U) continue; const own = new RegExp(`(?<![\\p{L}\\d.,:])${m[0].replace(/[.]/g, '\\.')}(?![\\p{L}\\d])`, 'iu'); if (own.test(text)) continue;
    const L = new Set([...text.matchAll(new RegExp(`(?<![\\p{L}\\d.,:])${m[1].replace('.', '\\.')}[ \\u00a0-]?(\\p{L}+)(?![\\p{L}\\d])`, 'gu'))].filter(x => U.some((u, n) => new RegExp(`^(?:${u})$`, n ? 'iu' : 'u').test(x[1]))).map(x => x[0])); if (L.size === 1) out = out.replace(m[0], [...L][0]); }
  return out;
}
