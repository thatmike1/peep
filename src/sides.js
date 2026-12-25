// what a line leaves out although the page tells it: the rule for those without, where the line is for those with; the room something has
// moved to; the paper one needs as well; the day on which "every day" does not hold. each of them is shown with the line, or instead of it,
// at exit 3, and nothing is put together out of two lines
import { stem, WORD } from './lex.js';
import { bound } from './holds.js';
import { hard, noun } from './last.js';

const r = s => new RegExp(`(?<!\\p{L})(?:${s})(?!\\p{L})`, 'iu'), words = s => s.match(WORD) || [], same = (a, b) => stem(a) === stem(b), shown = b => !b.hidden && !b.unseen && !b.edge && !b.data && b.kind !== 'h', home = x => x.b.path.join('\n');
const NOT = r(String.raw`not|no|never|cannot|(?:do|does|did|is|are|was|were|has|have)n['’]t`), WHEN = r(String.raw`if|when|whenever|unless|should|might|could`);
const LITTLE = /^(?:the|an?|our|your|my|their|its|this|that|these|those|of|at|in|on|by|to|from|with|for|and|or|also|now|has|have|had|is|are|was|were|be|been|being|will|must|may|can|all|any|every|please|because|due)$/i;

// ---- "without luggage" and "with luggage" are two questions. "does it have a lift" is none of them: there "it has no lift" is the answer
const ART = String.raw`(?:(?:an?|any|the|my|your|their|einen?|eine[rmn]?|un|une|una)\s+)?`, WHOSE = '(?:who|that|if (?:i|you|we|they|he|she))\\s+', LACKS = String.raw`without|with no|${WHOSE}(?:(?:has|have) no|(?:do|does)(?: not|n['’]t) (?:have|bring|carry))|bez|ohne|sans|sin|senza`, HOLDS = String.raw`with|carrying|${WHOSE}(?:has|have|bring|carry)|mit|avec|con|se?`;
const SIDE = new RegExp(String.raw`(?<!\p{L})(?:(with (?:or|and) without|with and with no|mit oder ohne|s i bez)|(${LACKS})|(${HOLDS}))\s+${ART}(\p{L}{3,})`, 'giu');
const sidesOf = s => [...s.matchAll(SIDE)].map(m => ({ side: m[1] ? 0 : m[2] ? -1 : 1, word: m[4] })).filter(m => !LITTLE.test(m.word));
export function otherSide(ix, f, c) {
  const { part, S, K, hit } = c, asked = sidesOf(part.text).filter(m => /^(?:not|been|got)$/i.test(m.word) === false); if (f.state === 'none' || f.other || c.cells || asked.length !== 1 || !asked[0].side) return false; const { side, word } = asked[0], on = s => new Set(sidesOf(s).filter(m => same(m.word, word)).map(m => m.side)), own = S.filter(x => x.i === f.ev.at);
  const told = own.map(x => on(x.s)); if (!told.some(o => o.has(-side)) || told.some(o => o.has(side) || o.has(0))) return false;
  // the line for the side that was asked, about the same people or on the same matter
  const about = K.filter(k => noun(part.terms[k]) && !same(part.terms[k].word, word)), who = new Set(own.flatMap(x => words(x.s)).filter(w => !LITTLE.test(w) && !same(w, word)).map(stem)), kin = x => about.some(k => hit(k, x.s)) || words(x.s).some(w => !LITTLE.test(w) && !same(w, word) && who.has(stem(w)));
  const L = S.filter(x => x.i !== f.ev.at && !x.cells && shown(x.b) && (o => o.has(side) || o.has(0))(on(x.s)) && kin(x)), at = f.ev.at, name = n => `“${n < 0 ? 'without' : 'with'} ${word.toLowerCase()}”`;
  if (new Set(L.map(x => x.i)).size === 1) { c.put(L[0].i, '', [at]); f.ev.bound.set(at, 'context'); if (!about.every(k => hit(k, L[0].s))) c.less(`the line for ${name(side)} does not name everything that was asked`); return true; }
  c.less(`the line is for ${name(-side)}, and the question is about ${name(side)}`); f.other = true; return true;
}

// ---- "the workshop is in the cedar room", and under another heading "the workshop has moved to the willow room"
const WHERE = r(String.raw`where|(?:which|what) (?:room|hall|building|place|venue|floor|address)`), MOVED = /(?<!\p{L})(?:(?:(?:has|have)(?: been)?|is|are|was|were|will be)\s+(?:now |temporarily |permanently )*(?:moved|moving|relocated|relocating|transferred|shifted)|moved|moves|relocates|relocated)\s+(?:temporarily |permanently |over )?(?:in)?to\s+([^.;,]+)/iu, SEASON = /(?<!\p{L})(?:summer|winter|spring|autumn)(?!\p{L})/giu;
export function movedPlace(ix, f, c) {
  const { part, S, K, hit } = c, q = part.text; if (f.state === 'none' || f.other || c.cells || !WHERE.test(q)) return false; const at = f.ev.at, own = S.filter(x => x.i === at), about = K.filter(k => noun(part.terms[k])); if (!own.length || !about.length || own.some(x => MOVED.test(x.s))) return false; const held = new Set(own.flatMap(x => words(x.s)).filter(w => !LITTLE.test(w)).map(stem)), seasons = s => new Set((s.match(SEASON) || []).map(w => w.toLowerCase())), when = seasons(q);
  const L = S.filter(x => { if (x.i === at || x.cells || !shown(x.b) || NOT.test(x.s) || WHEN.test(x.s)) return false; const m = MOVED.exec(x.s); if (!m) return false; const N = words(x.s.slice(0, m.index).split(/[,:]/).at(-1)).filter(w => !LITTLE.test(w)), to = words(m[1]).filter(w => !LITTLE.test(w)), s = seasons(x.s);
    // the very thing that was asked about, all of its name, and to a place that the first line does not have
    return N.length > 0 && N.every(w => about.some(k => hit(k, w))) && to.length > 0 && !held.has(stem(to[0])) && !(when.size && s.size && ![...s].some(w => when.has(w))) && bound(x, part.given || {}, part) !== 'out'; });
  if (new Set(L.map(x => x.i)).size !== 1) return false; c.put(L[0].i, '', [at]); f.ev.bound.set(at, 'before'); c.less('the page says elsewhere that it has moved'); return true;
}

// ---- "show your receipt", and two lines on "you will also need a photo"
const ASKS = r(String.raw`need(?:ed|s)?|required?|requirements?|must|have to|necessary|(?:should|do|must) (?:i|we|you) (?:bring|show|have|take)`), ALSO = r(String.raw`also|additionally|in addition|as well|furthermore|moreover|besides`), MUST = r(String.raw`must|needs?|needed|required?|requires|have to|has to|compulsory|mandatory|obligatory`);
export function neededToo(ix, f, c) {
  const { part, S, K, hit } = c; if (f.state === 'none' || f.other || c.cells || !ASKS.test(part.text) || /^(?:money|time|date|duration|number)$/.test(part.kind || '')) return; const at = f.ev.at, own = S.filter(x => x.i === at), about = K.filter(k => noun(part.terms[k])); if (!own.length) return; let n = 0;
  for (const x of S) { if (n > 1 || x.i <= at || f.ev.lines.has(x.i) && f.ev.bound?.get(x.i) !== 'related' || x.cells || !shown(x.b) || home(x) !== home(own[0]) || !ALSO.test(x.s) || !MUST.test(x.s) || NOT.test(x.s) || WHEN.test(x.s)) continue; if (!about.some(k => hit(k, x.s)) && (x.i > at + 2 || /(?<!\p{L})for(?!\p{L})/iu.test(x.s))) continue; n++; c.beside(x.i, 'qualified'); c.less('another line asks for something as well'); }
}

// ---- "open every day", and "in high winds walkers are turned back"
const ALWAYS = r(String.raw`every|always|daily|each|all (?:year|day|week|the time)|any (?:day|time)|at all times|never`), CASE = r(String.raw`on days? (?:of|with|when)|in (?:the )?(?:case|event|times?) of|in (?:very |extremely )?(?:high|strong|heavy|bad|severe|extreme|poor|icy|stormy|freezing|wet)|during|when|whenever|if|at times of|after (?:heavy|strong)`), DENIED = /(?<!\p{L})(?:turned (?:away|back)|sent (?:away|back)|closed|closes?|shuts?|suspended|cancelled|canceled|refused|barred|no (?:entry|access|admission)|not (?:open|allowed|permitted|admitted|let in|run))(?!\p{L})/iu;
export function exceptThen(ix, f, c) {
  const { part, S, K, hit } = c; if (f.state !== 'full' || f.other || c.cells || !ALWAYS.test(part.text)) return; const at = f.ev.at, own = S.filter(x => x.i === at), about = K.filter(k => noun(part.terms[k])); if (!own.length || own.some(x => DENIED.test(x.s))) return;
  for (const x of S) { if (x.i === at || (f.ev.bound?.get(x.i) || 'related') !== 'related' || x.cells || !shown(x.b) || !CASE.test(x.s)) continue; const led = /^\W*(?:on|in|during|when|whenever|if|at|after)\s/iu.test(x.s), main = led && x.s.includes(',') ? x.s.slice(x.s.indexOf(',') + 1) : x.s, m = DENIED.exec(main); if (!m) continue; const head = main.slice(0, m.index), N = words(led && main === x.s ? head.slice(head.search(/(?<!\p{L})(?:the|our|this|all)\s(?![^]*(?<!\p{L})(?:the|our|this|all)\s)/iu)) : head).filter(w => !LITTLE.test(w));
    // whoever is turned back has to be the one of the question, or the thing itself
    if (!N.length || !N.every(w => about.some(k => hit(k, w)) || part.terms.some((t, k) => same(t.word, w)))) continue; c.beside(x.i, 'qualified'); c.less('another line tells when it is not so'); return; }
}
export function sides(ix, f, c) { if (otherSide(ix, f, c) || movedPlace(ix, f, c)) return true; neededToo(ix, f, c); exceptThen(ix, f, c); return false; }
