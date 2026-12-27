// does the passage make the claim, or do its sentences only mention the same words? the words of a question have to come together
// in one statement: a sentence, the place it stands in, and the sentences it leans on. two neighbours that each know half of the
// question say nothing about it together.
import { sentences, WORD, stem } from './lex.js';
import { joined, subject, leans } from './unit.js';
import { isVerb } from './core.js';

const INNER = /(?<!\p{L})(?:it|them|they|this|these|those|its|their|ho|ji|jej|je|jich)(?!\p{L})/iu;
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), word = s => `(?<![\\p{L}\\p{N}])${esc(s)}(?![\\p{L}\\p{N}])`;

// a sentence may say two things: "opens at 7 and closes at an unspecified time". each clause with a predicate of its own stands for
// itself. what has none ("between 9 and 5", "salt and pepper") stays with the clause before it
const COPULA = /(?<!\p{L})(?:is|are|was|were|has|have|had|will|can|cannot|must|may|do|does|did|je|jsou|byl\p{L}?|má|mají|stojí|otevírá|zavírá|končí|začíná)(?!\p{L})/iu, DETS = /^(?:the|a|an|this|that|these|those|its?|their|our|your|my|no|any|each|every|of|for|in|at|on)$/i;
export const predicate = t => COPULA.test(t) || (t.match(WORD) || []).some((w, i, W) => isVerb(w) && !DETS.test(W[i - 1] || '') && (!/(?:ed|ing)$/i.test(w) || i < 2 && /^(?:and|but|while|or|then|a)$/i.test(W[0]) && (i > 0) || /^(?:i|you|he|she|it|we|they|who|which|\p{Lu}.*)$/u.test(W[i - 1] || '')));
export function clauses(s) {
  // "the café, which opens at 9, closes at 5"
  const m = /^(.*?),\s+((?:which|who|where|která|který|které|kde)\s[^,]+),\s+(.*)$/iu.exec(s); if (m && predicate(m[2]) && predicate(m[3])) return [m[1] + ' ' + m[3], ...clauses(m[2])];
  const out = []; for (const p of s.split(/(?<=;)\s+|\s+[–—]\s+|,?\s+(?=(?:and|but|while|whereas|or|yet|though|although|ale|zatímco|kdežto|a)\s)/iu)) if (out.length && !(predicate(p) && (predicate(out.at(-1)) || /;$/.test(out.at(-1))))) out[out.length - 1] += ' ' + p; else out.push(p);
  return out;
}
// the page says itself that it does not say
export const UNSAID = /(?<!\p{L})(?:un(?:specified|known|announced|confirmed|decided|disclosed|stated|published|clear|determined)|not (?:yet )?(?:been )?(?:specified|known|announced|set|stated|published|decided|confirmed|disclosed|available|given|determined|listed)|to be (?:announced|confirmed|decided|determined)|tb[acd]|varies|on request|neuveden\p{L}*|neznám\p{L}*|bude (?:upřesněn\p{L}*|oznámen\p{L}*)|dle dohody)(?!\p{L})/iu;
// a cell with nothing in it. a dash can mean no, so it only counts as empty where a value was asked for
export const vacant = (v, value) => !v?.trim() || (value ? /^[\s–—\-?.…]*$|^(?:n\/?a|none given|not given|\?+)\.?$/i : /^[\s?…]*$/).test(v.trim()) || UNSAID.test(v) && v.length < 40;
// "designed for Mira" is not "designed by Mira": the small word before a name says what part it plays
const OPPOSED = [['by', 'for'], ['from', 'to'], ['before', 'after'], ['with', 'without'], ['under', 'over'], ['above', 'below'], ['inside', 'outside'], ['including', 'excluding'], ['pro', 'od'], ['před', 'po'], ['s', 'bez'], ['nad', 'pod']];
export function otherRole(asked, said) {
  for (const m of asked.matchAll(/(?<!\p{L})(\p{Ll}+)\s+((?:the\s+|an?\s+)?)([\p{Lu}\d][\p{L}\p{N}.:'-]*(?:\s+\p{Lu}[\p{L}'-]+)*)/gu)) {
    const p = m[1].toLowerCase(), anti = OPPOSED.filter(x => x.includes(p)).map(x => x.find(y => y !== p)); if (!anti.length) continue;
    const at = [...said.matchAll(new RegExp(`(?<!\\p{L})(\\p{L}+)\\s+(?:the\\s+|an?\\s+)?${esc(m[3].replace(/[.:'-]+$/, ''))}(?![\\p{L}\\p{N}])`, 'giu'))].map(x => x[1].toLowerCase());
    if (at.length && !at.includes(p) && at.some(x => anti.includes(x))) return `“${m[1]} ${m[2]}${m[3]}”`; }
  return '';
}

// the ways a thing is measured. a weight is not a size, and what is 42 cm high need not be 42 cm wide
const SIDES = ['weight weigh weighs weighed heavy mass hmotnost váha váží', 'height high tall altitude elevation výška vysoký vysoká', 'width wide breadth broad šířka široký', 'depth deep hloubka hluboký', 'length long délka dlouhý', 'size dimensions dimension large big measures velikost rozměry', 'price cost costs fee charge cena stojí poplatek', 'speed fast velocity rychlost', 'temperature teplota', 'capacity holds kapacita', 'age old věk', 'diameter průměr', 'volume objem', 'area rozloha'].map(l => new Set(l.split(' ')));
// said of the whole thing they are one another's kin: a size may be given as height by width
const KIN = new Set(['1:5', '2:5', '3:5', '4:5', '5:11', '5:9', '5:12', '5:13', '9:12', '5:5']);
// "how long" may ask for time, and a battery holds a charge that costs nothing
const sidesIn = t => { t = t.replace(/(?<!\p{L})(?:full|single|one|per|each|a|on|battery|to|recharge\p{L}*)\s+charge(?!\p{L}|s? (?:of )?\p{Sc})/giu, ' ').replace(/(?<!\p{L})how long(?=\s+(?:does|do|did|will|can|until|before|after|is .*(?:open|valid|kept)))/giu, ' '); const w = new Set((t.toLowerCase().match(WORD) || [])); return SIDES.map((s, i) => [...s].some(x => w.has(x)) ? i : -1).filter(i => i >= 0); };
export function otherMeasure(asked, said) { const a = sidesIn(asked), s = sidesIn(said); return a.length === 1 && s.length > 0 && !s.includes(a[0]) && !s.some(x => KIN.has(`${Math.min(a[0], x)}:${Math.max(a[0], x)}`) && a[0] === 5) ? [...SIDES[a[0]]][0] : ''; }

// "from Harbor to Ridge" is another trip than "from Ridge to Harbor"
const WAY = [/(?<!\p{L})from\s+(?:the\s+)?([\p{L}\p{N}][\p{L}\p{N}.'-]*(?:\s+\p{Lu}[\p{L}\p{N}.'-]*)*)\s+(?:back\s+|down\s+|up\s+|over\s+|in)?to\s+(?:the\s+)?([\p{L}\p{N}][\p{L}\p{N}.'-]*(?:\s+\p{Lu}[\p{L}\p{N}.'-]*)*)/giu, /(?<!\p{L})ze?\s+(\p{L}+)\s+(?:do|na|k)\s+(\p{L}+)/giu, /([\p{L}\p{N}.'-]+)\s*(?:→|->|➔)\s*([\p{L}\p{N}.'-]+)/giu];
const BOTH = /(?<!\p{L})(?:both (?:ways|directions)|between|and back|return (?:trip|service|journey)|round[- ]trips?|vice versa|each way|either way|in reverse|obousměrn\p{L}*|a zpět|tam i zpět|mezi)(?!\p{L})|↔|<->/iu;
const ways = t => WAY.flatMap(re => [...t.matchAll(re)].map(m => [m[1], m[2]].map(x => x.replace(/[^\p{L}\p{N}]+$/u, '')))), alike = (x, y) => stem(x) === stem(y);
export function reversed(asked, said) { const q = ways(asked); if (!q.length || BOTH.test(said)) return ''; const s = ways(said); for (const [a, b] of q) if (!s.some(([x, y]) => alike(x, a) && alike(y, b)) && s.some(([x, y]) => alike(x, b) && alike(y, a))) return `the way from ${a} to ${b}`; return ''; }

// "Laurel Mini" on a page that goes on about the Laurel Max
const TITLED = /(?<![\p{L}\p{N}])(\p{Lu}[\p{L}\p{N}-]*)\s+(\p{Lu}[\p{L}\p{N}-]*|\d+(?:\.\d+)*)(?![\p{L}\p{N}])/gu;
export function otherVariant(asked, said) {
  for (const [, a, b] of asked.replace(/^\s*\S+/, '').matchAll(TITLED)) {
    const has = x => new RegExp(word(x), 'iu').test(said); if (has(a) && has(b)) continue;
    const m = !has(b) && new RegExp(`(?<![\\p{L}\\p{N}])${esc(a)}\\s+(\\p{Lu}[\\p{L}\\p{N}-]*|\\d+(?:\\.\\d+)*)(?![\\p{L}\\p{N}])`, 'u').exec(said);
    // and the North Rim is not the South Rim
    const n = !has(a) && /^\p{Lu}/u.test(b) && new RegExp(`(\\p{Lu}[\\p{L}-]+)\\s+${esc(b)}(?![\\p{L}\\p{N}])`, 'u').exec(said);
    if (m || (n && !SMALL.test(n[1]))) return `${a} ${b}`;
  }
  return '';
}

// "version 4 needs", when version 5 was asked about
const NUMBERED = /(?<![\p{L}\p{N}])(?!(?:since|from|until|till|after|before|than|over|under|about|only|just|least|most|and|are|were|was|the|per|between|around|exactly|every|within|year|for|with|has|have|can|how|does|did|january|february|march|april|may|june|july|august|september|october|november|december)\s)(\p{L}{3,})\s+(?:no\.?\s*|#)?(\d+(?:\.\d+)*)(?![\p{L}\p{N}%]|[.,]\d|\s*(?:%|percent|years?|days?|hours?|minutes?|euros?|people)\b)/giu;
export function otherNumber(asked, said) { for (const [, w, n] of asked.matchAll(NUMBERED)) { const own = [...said.matchAll(NUMBERED)].filter(m => alike(m[1], w)).map(m => m[2]); if (own.length && !own.some(x => x === n || x.startsWith(n + '.') || n.startsWith(x + '.')) && !new RegExp(word(n)).test(said)) return `${w} ${n}`; } return ''; }

// "in the old town. the new town has": both speak of a town, each of another one
const SMALL = /^(?:the|a|an|this|that|its?|their|your|our|my|each|every|any|all|both|of|in|on|at|for|with|by|from|to|and|or|is|are|was|were|ve?|na|pro|do|z|ze|s|se|a|i)$/iu;
function apart(part, a, b) {
  return part.pairs.some(([x, y]) => { const with_ = t => (t.match(WORD) || []).map((w, i, W) => stem(w) === y && i ? W[i - 1] : '').filter(w => w && !SMALL.test(w)).map(stem); const A = with_(a), Z = with_(b); return A.length && Z.length && (A.includes(x) !== Z.includes(x)) && !A.some(w => Z.includes(w)) && ![...A, ...Z].some(w => w !== x && part.match(w).some(h => h >= .7)); });
}
// what kind of thing a property is said to be can be anything: "the bridge is painted amber". the sentence shows it by its build, not
// by a word this reader has on a list. how a property is said of something:
const SAID_OF = { colour: /^(?:(?:re)?painted|colou?red|dyed|tinted|stained|enamelled|sprayed|natřen\p{L}*|obarven\p{L}*)\s+(?:(?:in|na)\s+)?(?!(?:by|with|on|every|each|once|twice|again|over|regularly|annually|when|after|before|for|at|and|to|v|ve|každ\p{L}*)(?!\p{L}))\p{L}/iu, material: /^(?:made|built|carved|cut|cast|forged|woven|constructed|assembled|vyroben\p{L}*|postaven\p{L}*)\s+(?:entirely\s+|mostly\s+)?(?:of|from|out of|z|ze)\s+\p{L}/iu, shape: /^(?:shaped|formed)\s+(?:like|as)\s/iu };
const TRAIT = { colour: /^(?:colou?r|shade|hue|barv\p{L}*)s?$/iu, material: /^(?:materials?|materiál\p{L}*)$/iu, shape: /^(?:shape|form|tvar\p{L}*)s?$/iu };
// states anything can be in. they answer no question about a property
const STATE = /^(?:open|closed?|shut|new|old|free|busy|safe|available|ready|empty|full|here|there|back|gone|popular|famous|beautiful|nice|good|bad|great|lovely|important|necessary|optional|required|possible|visible|accessible|public|private|the|an?|one|part|in|on|at|by|from|to|of|not|no|now|also|still|only|always|never|very|too|so|as|under|over|near|next|behind|between|up|down|out|off|away)$/i;
// 'says' the property, 'maybe' says it in one bare word, or '' says something else, or says it of something else
export function trait(part, text) {
  if (!part.trait) return ''; const { attr, of } = part.trait, how = Object.keys(TRAIT).find(k => TRAIT[k].test(attr)); let out = '';
  for (const s of sentences(text)) {
    const m = /^(.{2,80}?)\s(?:is|are|was|were|has been|have been|je|jsou|byl[aoiy]?)\s+(?:(?:now|currently|still|also|\p{L}+ly)\s+)?(.+)$/iu.exec(s); if (!m) continue;
    // the thing itself is the subject, and nothing else is
    const W = (m[1].match(WORD) || []).filter(w => !SMALL.test(w)), h = part.match(m[1]); if (!W.length || !W.every(w => part.match(w).some((x, k) => x >= .7 && of.includes(k))) || of.some(k => h[k] < .7 && part.inTitle[k] < .7 && !part.terms[k].soft)) continue;
    if (how && SAID_OF[how].test(m[2])) return 'says';
    const c = m[2].replace(/[.!]+["”’')]*$/, '').split(/\s+/); if (c.length < 4 && !/\d/.test(m[2]) && !c.slice(1).some(w => /^(?:of|from|by|with|on|in|at|for|to|after|before|when|as|than|under|over|every|z|ze|na|v|ve|pro|do|od)$/i.test(w)) && !STATE.test(c[0]) && !/(?:ed|ing|án\p{L}?|en[aoy]?)$/i.test(c[0]) && !sidesIn(m[2]).length && !/[,;:]/.test(m[2])) out = 'maybe';
  }
  return out;
}
// the statements of a passage: [{ j, text, lean }], one per sentence, row, item or piece of code
function statements(B, lines) {
  const out = []; for (const j of [...lines.keys()].sort((a, b) => a - b)) { const b = B[j], t = lines.get(j); if (b.kind === 'h' || b.head || b.group || b.kind === 'dt' || b.kind === 'summary' || b.asks) continue; for (const s of b.kind === 'pre' && !b.prose || b.cells ? [t] : sentences(t)) out.push({ j, text: s }); }
  return out;
}
// asked: indices of the words that have to come together. ctx: how well the place of the passage (heading, label, title, header
// row) already covers each word. holds(text): the text has the kind of answer that is wanted.
// returns the words that no single statement brings together with the rest, [] when one does
export function claim(ix, part, ev, { asked, ctx, holds, lasts }) {
  const { B } = ix, S = statements(B, ev.lines), T = part.terms; if (!S.length) return { missing: [], why: '' };
  const hit = S.map(s => part.match(s.text)), stems = S.map(s => ix.wordSet(s.text)), code = s => B[s.j].kind === 'pre' && !B[s.j].prose, short = s => s.text.length < 90 && !/[.!?…:]["”’')\]]*$/.test(s.text);
  const announce = S.map((s, i) => i).filter(i => /:\W*$/.test(S[i].text) && !code(S[i]));
  // the whole list is the answer to "which ones"
  if (part.lists || part.nth) { const all = T.map((_, k) => Math.max(ctx[k], ...hit.map(h => h[k]))); const text = S.map(s => s.text).join('\n'); return { missing: asked.filter(k => all[k] < .55), why: part.kind && otherMeasure(part.text, text) || reversed(part.text, text) }; }
  // where the passage has the very word, a word somewhat like it does not stand in for it: a museum is not its annex
  const need = T.map((_, k) => Math.max(...hit.map(h => h[k])) >= .9 ? .7 : .55);
  // in a sentence that says several things, the figure has to stand in the clause that is asked about
  const first = c => (c.match(WORD) || []).filter(x => !SMALL.test(x)).slice(0, 3);
  function unbound(s) {
    const C = clauses(s); if (C.length < 2) return '';
    // "Berg founded the club; Lind led it": what the second one did is not said of the first
    for (const k of asked) { if (!(T[k].verb || T[k].role === 'verb' || isVerb(T[k].word))) continue; const on = C.filter(c => part.match(c)[k] >= .7); if (on.length !== 1) continue;
      const who = /^\W*(?:(?:and|but|while|whereas|or|yet|though|although|ale|zatímco|kdežto|a)\s+)?(\p{Lu}[\p{L}'’-]+(?:\s+\p{Lu}[\p{L}'’-]+)*)\s+\p{Ll}/u.exec(on[0])?.[1]; if (!who || SMALL.test(who) || (on[0] === C[0] && !/\s/.test(who)) || part.match(who).some((h, n) => h >= .7 && asked.includes(n))) continue;
      const own = asked.find(n => n !== k && /^\p{Lu}/u.test(T[n].word) && part.match(on[0])[n] < .7 && C.some(c => c !== on[0] && first(c).some(x => part.match(x)[n] >= .7))); if (own !== undefined) return `“${T[k].word}” said of ${T[own].word}`; }
    if (!holds) return ''; const V = C.filter(c => holds(c)); if (!V.length || V.length === C.length) return ''; const h = C.map(c => part.match(c));
    for (const k of asked) { const t = T[k], here = C.map((_, c) => c).filter(c => h[c][k] >= .7); if (!here.length || here.some(c => V.includes(C[c]))) continue; const act = t.verb || t.role === 'verb' || (isVerb(t.word) && new RegExp(`${esc(t.word)}\\W*$`, 'iu').test(part.text));
      if (V.every(v => { const w = (v.match(WORD) || []).filter(x => !SMALL.test(x)); return act ? predicate(v) : first(C[here[0]]).some(x => part.match(x)[k] >= .7) && !first(v).some(x => part.match(x).some((m, n) => m >= .7 && asked.includes(n))) && w.length && !isVerb(w[0]) && !COPULA.test(w[0]) && !/^(?:it|they|he|she|we|you|i|which|who)$/i.test(w[0]) && !INNER.test(v) && predicate(v); })) return UNSAID.test(C[here[0]]) ? `a value for “${t.word}”, the page leaves that open` : `a value for “${t.word}”`; }
    return '';
  }
  let best = null;
  S.forEach((s, i) => {
    if (announce.includes(i) && S.length > 1) return; const got = [...ctx], take = (n, only) => hit[n].forEach((h, k) => { if (!only || only(k)) got[k] = Math.max(got[k], h); }), near = [i]; take(i);
    const own = B[s.j], full = n => { take(n); near.push(n); };
    // backwards: what it leans on
    let at = i; for (let step = 0; step < 4 && at > 0; step++) {
      const p = S[at - 1], c = S[at], same = p.j === c.j, bends = leans(c.text) || (same && INNER.test(c.text)) || code(c) || code(p) || (!same && short(c) && short(p) && !(B[c.j].list && B[c.j].list === B[p.j].list));
      if ((same || joined(B, p.j, c.j) || at - 1 === announce.find(a => a === at - 1)) && ((bends && !apart(part, p.text, c.text)) || announce.includes(at - 1))) { full(--at); continue; }
      // the same paragraph goes on about the same thing: it lends its scope, never what is said of it
      const sub = subject(c.text), known = sub && (part.match(sub).some(h => h >= .7) || stems[at - 1].has(stem(sub))) && !apart(part, p.text, c.text);
      if (same && known && (!holds || holds(c.text)) && !(part.kind === null && T.some((t, k) => (t.role === 'verb' || t.verb || t.status) && asked.includes(k) && got[k] < .55))) { take(at - 1, k => T[k].role !== 'verb' && !T[k].verb && !T[k].want && !T[k].status); near.push(--at); continue; }
      break;
    }
    // a list is announced once for all its items, and rows laid out as a list have their column names over them
    if (own.list) { for (const a of announce) if (S[a].j < s.j) full(a); S.forEach((x, n) => { if (n < i && x.j !== s.j && !B[x.j].list && B[x.j + 1]?.list === own.list && short(x) && !near.includes(n)) full(n); }); }
    // "invalid_client", and under it what that means: the first line names the whole paragraph
    const name = /^\s*(\S{2,60}(?: \S+){0,2})[ \t]*\n/.exec(own.text)?.[1]; if (name && !/[.,;:]$/.test(name)) part.match(name).forEach((h, k) => { got[k] = Math.max(got[k], h); });
    // forwards: what leans on it
    for (let n = i + 1; n < S.length && n < i + 5; n++) { const c = S[n], p = S[n - 1]; if ((c.j === p.j || joined(B, p.j, c.j)) && (leans(c.text) || code(c) || (c.j !== p.j && short(c) && short(p) && !(B[c.j].list && B[c.j].list === B[p.j].list)) || /:\W*$/.test(p.text))) full(n); else break; }
    const said = near.sort((a, b) => a - b).map(n => S[n].text).join('\n'), missing = asked.filter(k => got[k] < need[k]); let why = '';
    if (part.kind && holds && !holds(said)) why = 'figure';
    // these three are about the sentence that answers, not about what stands around it
    const key = [i, ...near].find(n => holds?.(S[n].text)) ?? i, line = S[key].text;
    if (!own.cells && !why) { const v = otherVariant(part.text, line) || otherNumber(part.text, line) || otherRole(part.text, said) || unbound(S[key].text), w = reversed(part.text, said), m = part.kind && !lasts?.(line) ? otherMeasure(part.text, line) : ''; if (v) why = v; else if (w) why = w; else if (m) why = m; }
    // "Rent is due on the 1st. A late payment costs £25": the figure is said of something else, in a sentence of its own
    if (!own.cells && !why && holds && part.kind === 'money' && asked.length) { const at0 = S[key], k = asked.find(k => /^(?:noun|name)$/.test(T[k].role) && !T[k].byKind && hit.some((h, n) => n !== key && S[n].j === at0.j && h[k] >= .9 && !holds(S[n].text) && first(S[n].text).slice(0, 2).some(x => part.match(x)[k] >= .9))); if (k !== undefined && asked.every(k => hit[key][k] < .55) && !leans(at0.text) && /^\W*(?:an?|the)\s+\p{L}/iu.test(at0.text) && predicate(at0.text)) why = `a price said of “${T[k].word}” itself`; }
    const cost = missing.reduce((a, k) => a + T[k].weight, 0) + (why ? part.total * .5 : 0); if (!best || cost < best.cost) best = { cost, missing, why };
  });
  return best || { missing: [], why: '' };
}
