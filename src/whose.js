// whose line is it. "the cafe opens at 9:30" is no answer to when the museum opens, and a workshop that services motors and sells radios does
// not service radios. the line is shown for what it is, and it is not the answer. and a day that is another one once a month
import { stem, WORD, KINDS, sentences } from './lex.js';
import { statements, subjectOf, isGeneral, VERB } from './holds.js';
import { days, months } from './agree.js';
import { noun, OPENS } from './last.js';
import { isVerb } from './core.js';
import { PREMISES, BARS } from './beside.js';

const r = s => new RegExp(`(?<!\\p{L})(?:${s})(?!\\p{L})`, 'iu'), words = s => s.match(WORD) || [], shown = b => !b.hidden && !b.unseen && !b.edge && !b.data && b.kind !== 'h', escaped = w => w.replace(/[^\p{L}\p{N}]/gu, '\\$&');
const demote = (f, why) => { f.other = true; f.state = 'partial'; f.gaps = []; f.doubts = [why]; f.ev = { ...f.ev, state: 'partial', gaps: [], doubts: [why] }; };

// ---- when does it open
const VERBS = r(String.raw`opens?|closes?|shuts?|otevír\p{L}*|zavír\p{L}*|öffnet|schlie(?:ß|ss)t|ouvre|ferme|abre|cierra`), WHOLE = /^(?:area|site|complex|halls?|rooms?|centre|center|itself|now|again|also|only|usually|normally|always|currently|then|service|\p{L}+ly)$/iu;
function owner(ix, f, c) {
  const { part, K, hit, own } = c, T = part.terms, about = K.filter(k => noun(T[k]) && !T[k].num && !OPENS.test(T[k].word) && !days(T[k].word).size && !months(T[k].word).size && !isGeneral(T[k].word)); if (!c.clocky || !about.length || !VERBS.test(part.text)) return;
  const title = new Set(words(ix.title).map(stem)), L = own.filter(x => KINDS.time(x.s) && VERBS.test(x.s)); if (!L.length) return; let odd = '';
  const fits = x => { const is = w => about.some(k => hit(k, w)), N = subjectOf(x.s.replace(/^[^:]{1,60}:\s+(?=\p{L})/u, '')); if (!N.length) return true; const last = N.at(-1);
    // "update: from May the rose garden closes", the word right before the deed
    const W = words(x.s.slice(0, VERBS.exec(x.s).index)).filter(w => !/^(?:is|are|will|now|ist|je)$/i.test(w)); if (W.length && is(W.at(-1))) return true;
    // the asked word is what the line is about, and not what kind of shop it is: "the museum", "the museum and the shop", not "the museum shop"
    if (is(last) || PREMISES.test(last) || isGeneral(last) || OPENS.test(last) || WHOLE.test(last) && (N.length < 2 || N.some(is)) || N.some(w => is(w) && new RegExp(`(?<!\\p{L})${escaped(w)}\\s*(?:,|&|and|or|a|und|et|y)(?!\\p{L})`, 'iu').test(x.s))) return true;
    if (/^\p{Lu}/u.test(last) && N.every(w => title.has(stem(w))) && N.some(is)) return true; odd ||= N.join(' '); return false; };
  if (!L.some(fits)) demote(f, `it is about “${odd.toLowerCase()}”, and the question is about “${about.map(k => T[k].word).join(' ')}”`);
}

// ---- does it do that to this thing
const LOOSE = /^(?:have|has|had|get|gets|need|use|do|make|offer|provide|support|include|accept|allow|take|bring|come|go|work|there|be|want|know|see|find|give|keep|stock|carry|run|open|close|cost|pay|start|end)$/i, TO = /\s(?:in|on|at|for|with|from|to|of|by|if|when|while|without|during|as|and|or|too|also|here|there|yourselves|v|na|pro|s|für|mit|im|am)\s/iu, THEM = r(String.raw`them|these|those|they|it|(?:all|any|every)(?! (?:year|day|week|month|season|summer|winter|spring|autumn|morning|night|weekend|the (?:year|time))(?!\p{L}))|every(?:thing|one|body)|je|vše\p{L}*|sie|alle\p{L}*`);
// "we repair brakes, and we sell helmets": two deeds, each with things of its own. "we sell and repair helmets": two deeds for one thing
const clauses = s => s.split(/\s*;\s*|,?\s+(?:and|but|while|whereas)\s+(?=(?:we|they|it|you|he|she|our|the)\s)/iu).flatMap(t => { const m = /^([^]*?\p{L}[^]*?)\s+(?:and|but)\s+(\p{L}+)(\s[^]*)$/iu.exec(t); return m && VERB.test(m[2]) && VERB.exec(m[2])[0] === m[2] && /\p{L}+\s+\p{L}+\s+\p{L}+/u.test(m[1]) ? [m[1], m[2] + m[3]] : [t]; });
// "we repair bicycles and rent kayaks": the second deed has the kayaks. "we rent and repair kayaks" has one thing for both, "we repair bicycles and
// kayaks" two things for one. a word that may be a deed or a part of a name ("test equipment") is not decided here, and leaves a doubt
const TRADE = /^(?:rent|hire|lease|lend|loan|repair|mend|restore|paint|print|engrave|sharpen|polish|tune|teach|train|coach|bake|brew|roast|cook|serve|grow|breed|groom|board|store|stock|supply|import|export|recycle|refill|recharge|service|inspect|tow|charter|weave|sew|knit|carve|frame|bind|forge|weld|trade|swap|exchange|deliver|ship|collect|install|fit|wash|clean|iron|dye|sell|buy|build|make|design|assemble|customi[sz]e|manufacture|produce|publish|donate|auction|value|insure|rescue|adopt|walk|feed|shoe|press|cut|dig|fell|plant|prune|mow)(?:s|es)?$/i, JOINT = /^(?:and|but|or|nor|plus|then|while|whereas|who|that|which|when|if|where)$/i, BEFORE_NAME = /^(?:the|an?|our|your|their|his|her|its|my|all|any|some|no|of|for|with|from|in|on|at|by)$/i, HELPS = /^(?:is|are|was|were|be|been|being|gets?|got)$/i;
const acting = w => /^\p{Ll}/u.test(w) && !/(?:ing|ed)$/.test(w) && (TRADE.test(w) || TRADE.test(w.replace(/ies$/, 'y')) || isVerb(w));
function governs(s, isDeed, isThing) {
  const L = s.match(/\p{L}[\p{L}\p{N}'’-]*|[,;]/gu) || [], D = [], O = []; L.forEach((w, i) => { if (isDeed(w)) D.push(i); if (isThing(w)) O.push(i); }); if (!D.length || !O.length) return true;
  const own = (a, z) => L.slice(a, z).some(w => /\p{L}/u.test(w) && !JOINT.test(w) && !acting(w) && !isDeed(w) && !BEFORE_NAME.test(w) && !/(?:ly|also|now|not|only|even)$/i.test(w)), starts = i => i > 0 && acting(L[i]) && !BEFORE_NAME.test(L[i - 1]) && /\p{L}/u.test(L[i + 1] || '') && !JOINT.test(L[i + 1] || '');
  return D.some(d => O.some(o => {
    if (d < o) { for (let i = d + 1; i < o; i++) if (JOINT.test(L[i]) || L[i] === ',') for (let j = i + 1; j < o; j++) { if (starts(j) && !isDeed(L[j]) && own(d + 1, i) && own(j + 1, o + 1)) return false; if (JOINT.test(L[j]) || L[j] === ',') break; } return true; }
    // the thing comes first: "kayaks are repaired", "the kayaks we repair", and not "we rent kayaks and repair bicycles"
    if (HELPS.test(L[d - 1] || '') || /ed$/i.test(L[d])) return true; const cut = L.slice(o + 1, d).some(w => /^(?:and|but|or|then|while|whereas|[,;])$/i.test(w)), ruled = L.slice(0, o).some((w, i) => i && acting(w)), rest = L.slice(d + 1, d + 4), pro = rest.some(w => /^(?:it|them|these|those|both|everything|whatever)$/i.test(w)); return !(cut && ruled && own(d + 1, L.length) && !pro);
  }));
}
// "they tow cars" speaks of who does it, "they are towed" of what it is done to
const SELVES = /^\W*(?:they|it|these|those)\s+(?!(?:is|are|was|were|get|gets|(?:can|may|will|must) be)\s)/iu;
function deed(ix, f, c) {
  const { part, K, hit, S } = c, T = part.terms, q = part.text; if (!(part.yesno || part.may) || part.kind || f.state !== 'full') return;
  const m = /^\W*(?:do|does|can|could|will)\s+((?:the|your|our|this|that|a|an)\s+)?([^?]+)/iu.exec(q); if (!m) return; const W = words(m[2]), page = S.filter(x => !x.cells && shown(x.b)).flatMap(x => clauses(x.s).map(s => ({ s, x })));
  // the verb of the question: the word after its subject, where a line on the page has the two side by side as well
  const near = (a, b) => page.some(y => { const V = words(y.s); return V.some((w, n) => stem(w) === stem(b) && n && stem(V[n - 1]) === stem(a) && V[n + 1]); }), v = m[1] ? W.findIndex((w, n) => n && n < 4 && (T.some(t => stem(t.word) === stem(w) && (t.verb || t.role === 'verb')) || near(W[n - 1], w))) : /^(?:you|we|i|they|one|it|he|she|visitors?|guests?|people|customers?|members?)$/i.test(W[0] || '') ? 1 : W.findIndex((w, n) => n && n < 4 && acting(w) && near(W[n - 1], w)); if (v < 1 || !W[v] || LOOSE.test(W[v])) return;
  const rest = m[2].slice(m[2].indexOf(W[v]) + W[v].length), thing = words(` ${rest} `.split(TO)[0]).at(-1); if (!thing) return; const ko = K.find(k => stem(T[k].word) === stem(thing)), kv = T.findIndex(t => stem(t.word) === stem(W[v])); if (ko === undefined || ko === kv) return;
  const does = s => kv >= 0 ? hit(kv, s) : words(s).some(w => stem(w) === stem(W[v])), has = s => hit(ko, s), named = b => [b.path.at(-1) || '', b.label || ''].join('\n');
  // one line says both, or an item under a heading that says the deed, or "we repair them as well"
  if (page.some(({ s, x }) => does(s) && (has(s) && governs(s, does, has) || THEM.test(s.replace(SELVES, '')) || has(named(x.b))) || has(s) && !VERB.test(s) && !/^\W*(?:we|you)\s/iu.test(s) && does(named(x.b)))) return;
  const one = page.find(y => does(y.s)), other = page.find(y => has(y.s) && (VERB.test(y.s) || words(y.s).some((w, n) => n && acting(w)) || /^\W*(?:we|you|they|our)\s/iu.test(y.s)) && !KINDS.money(y.s)); if (!one || !other) return;
  for (const y of [one, other]) if (!f.ev.lines.has(y.x.i)) c.beside(y.x.i, 'context'); demote(f, `it says “${W[v]}” about something else, and something else about “${thing}”`);
}
export function whose(ix, f, c) { if (f.state !== 'full' || f.other || c.cells) return; c.own = c.S.filter(x => x.i === f.ev.at); owner(ix, f, c); if (!f.other) deed(ix, f, c); }

// ---- "on the first Sunday of each month the pool stays shut", beside the hours of every Sunday
const DAY = String.raw`(?:mon|tues|wednes|thurs|fri|satur|sun)days?`, NTH = r(String.raw`(?:first|second|third|fourth|last|1st|2nd|3rd|4th|other|alternate)(?: (?:and|or) (?:first|second|third|fourth|last|other))? ${DAY}|(?:první|druh\p{L}*|třetí|poslední)\s+(?:pondělí|úterý|střed\p{L}*|čtvrtek|pátek|sobot\p{L}*|neděl\p{L}*)|(?:ersten?|zweiten?|dritten?|letzten?)\s+(?:montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)|(?:premier|deuxième|dernier) (?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)|(?:primer|segundo|último) (?:lunes|martes|miércoles|jueves|viernes|sábado|domingo)`);
export function nthDay(ix, f, c) {
  const { part, S, K, hit, beside, less } = c, T = part.terms, asked = days(part.text); if (f.state === 'none' || f.other || !(c.clocky || part.yesno) || !OPENS.test(part.text) || !asked.size || asked.size > 6) return;
  const title = new Set(words(ix.title).map(stem)), about = K.filter(k => noun(T[k]) && !days(T[k].word).size && !OPENS.test(T[k].word)), known = w => isGeneral(w) || PREMISES.test(w) || days(w).size || title.has(stem(w)) || about.some(k => hit(k, w)) || /^(?:month|year)$/i.test(w);
  const x = S.find(x => x.i !== f.ev.at && !x.cells && shown(x.b) && NTH.test(x.s) && BARS.test(x.s) && [...asked].some(d => days(x.s).has(d)) && subjectOf(x.s).every(known)); if (x) { beside(x.i, 'qualified'); less('there is an exception to these regular hours'); }
}
