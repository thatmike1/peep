// words that stand in one paragraph need not belong together. "you can buy a ticket by phone. you can cancel a ticket by email" has
// every word of "can i cancel a ticket by phone" and says nothing of it. so one single statement has to hold what the question ties
// together. where a word of the question is missing from it, the place of that word in the sentence is looked at: is it empty, then
// the text around may fill it, or does something else stand there, another part, another act, another means. then it is told of that
import { stem, sentences, counted } from './lex.js';
import { isVerb } from './core.js';

const TOKEN = /[\p{L}\p{N}][\p{L}\p{N}'’+#-]*/gu, DET = /^(?:the|an?|my|your|our|their|its|his|her|this|that|these|those|any|some|all|every|each|both|no|one|two|three|only|also|just|not|own|new|whole)$/i, PREP = /^(?:by|with|via|through|for|from|to|at|in|on|into|under|over|of|without|after|before|near|against|between|during|until|about|as|per|than)$/i;
const AND = /^(?:and|or|nor|but|if|when|while|so|then|see|than|because|where|how|what|why|a|i|nebo|když|pokud)$/i, BE = /^(?:is|are|was|were|be|been|being|am|gets?|got)$/i, MODAL = /^(?:can|could|may|might|must|shall|should|will|would|cannot|can't|to|do|does|did|don't|doesn't|didn't|has|have|had)$/i, WHO = /^(?:i|you|we|they|he|she|it|who|which|that)$/i, ADV = /^(?:not|also|only|now|then|never|always|still|already|just|first|once|be|been|\p{L}{3,}ly)$/iu, REFERS = /(?<!\p{L})(?:it|its|they|their|them|he|she|his|her|this|these|both|which|there)(?!\p{L})/iu;
const PAST = /(?:ed|en|wn|ght|lt|pt|orn|ung|aid|ade|uilt|old|eft|ent|ut)$/i;
// verbs that hold a sentence together and tell of no act of their own
const PLAIN = /^(?:be|have|ha|do|tak|make|mak|made|get|got|give|giv|given|cost|need|includ|contain|offer|allow|require|requir|us|locat|situat|call|nam|name|list|set|held|hold|seen|see|found|find|say|said|come|go|gone|stand|lie|last|run|ran|know|known|follow|appli|apply|start|begin|began|begun|keep|kept|provid|becom|want|like|want|let|mean|work|serv|cover|measur|weigh|weight|reach)e?$/;
const tokens = s => [...s.matchAll(TOKEN)].map(m => ({ w: m[0], at: m.index, end: m.index + m[0].length }));
// the acts a sentence tells of, each with its place
export function acts(s, W = tokens(s)) {
  const out = []; W.forEach(({ w }, i) => { let j = i - 1; while (j >= 0 && ADV.test(W[j].w) && !BE.test(W[j].w)) j--; const p = W[j]?.w || '', l = w.toLowerCase(); if (BE.test(w) || MODAL.test(w) || DET.test(w) || PREP.test(w) || WHO.test(w) || ADV.test(w) || AND.test(w) || /^\d/.test(w)) return;
    if (BE.test(p) && (PAST.test(l) || /ing$/.test(l)) || /^(?:can|could|may|might|must|shall|should|will|would|cannot|can't|to|do|does|did|don't|doesn't|didn't)$/i.test(p) && /^\p{Ll}/u.test(w) && (!/^to$/i.test(p) || isVerb(w)) || /^(?:has|have|had)$/i.test(p) && PAST.test(l) || WHO.test(p) && (isVerb(w) || /(?:s|ed)$/.test(l))) return void out.push(i);
    // "jo leads the workshop", "tim introduces the guests": a word that ends like a verb, between a subject and what follows
    const next = W[i + 1]?.w || ''; if (j >= 0 && /(?:s|ed)$|^(?:paid|sold|built|made|won|left|wrote|led|took|gave|bought|sent|held|met|ran)$/.test(l) && !DET.test(p) && !PREP.test(p) && !/^\p{Lu}/u.test(w) && (isVerb(w) || /ed$/.test(l) || DET.test(next) && !PREP.test(p)) && !out.length) out.push(i); }); return out;
}
// statements, each with the clauses that tell of something by themselves
const split = s => { const L = s.split(/\s*;\s+|,?\s+(?:but|while|whereas|and|ale|zatímco|kdežto)\s+/iu).filter(Boolean); return L.length > 1 && L.every(c => { const W = tokens(c), a = acts(c, W); return a.length && a[0] > 0 && !MODAL.test(W[0].w) || W.some((t, i) => i && BE.test(t.w)); }) ? L : [s]; };

// a word of the question the statement lacks: what stands in its place? '' when the place is free
function rival(part, u, k, asked, near = false) {
  const t = part.terms[k], key = w => stem(w), Q = asked, qi = Q.findIndex(x => key(x.w) === t.key || x.w === t.word), W = tokens(u), mine = w => part.match(w).some((x, j) => x >= .55 && !part.terms[j].soft), solid = x => x && !DET.test(x.w) && !PREP.test(x.w) && !BE.test(x.w) && !MODAL.test(x.w) && !WHO.test(x.w) && !ADV.test(x.w) && !AND.test(x.w) && !/^\d/.test(x.w) && x.w.length > 2, A = acts(u, W);
  if (near && (t.verb || t.role === 'verb')) return ''; if (t.verb || t.role === 'verb') {
    // "that receives no data is dropped": what was asked is told, and the rest of the question only said when. and what a licence or a
    // price is needs no verb of its own, if the page has not got the one of the question at all
    const did = part.match(u); if (part.terms.some((y, n) => n !== k && (y.verb || y.role === 'verb') && did[n] >= .7 && A.some(i => part.match(W[i].w)[n] >= .7))) return ''; if (!t.said && !t.df && part.kind && part.strict && !/^(?:date|time|either|duration|age)$/.test(part.kind)) return '';
    const other = A.map(i => W[i].w).filter(w => !mine(w) && !PLAIN.test(key(w))); return other.length ? `it tells that it ${BE.test(W[A[0] - 1]?.w || '') ? 'was ' : ''}${other[0]}, not “${t.word}”` : ''; }
  if (qi < 0) return ''; const next = Q[qi + 1], prev = Q[qi - 1], close = (a, b) => a && b && /^\s*$/.test(part.text.slice(a.end, b.at));
  // "rear wheels": the wheels are there, and they are the front ones
  if (!near && close(Q[qi], next) && solid(next) && !t.verb) { const h = W.findIndex(x => key(x.w) === key(next.w)); if (h > 0 && !A.includes(h) && close0(u, W[h - 1], W[h]) && solid(W[h - 1]) && !mine(W[h - 1].w) && !A.includes(h - 1)) return `it is about the “${W[h - 1].w} ${W[h].w}”`; }
  // or the rear is there, and it is that of the frame
  if (!near && close(prev, Q[qi]) && solid(prev) && !isAct(part, prev.w)) { const m = W.findIndex(x => key(x.w) === key(prev.w)); if (m >= 0 && close0(u, W[m], W[m + 1]) && solid(W[m + 1]) && !mine(W[m + 1].w) && !A.includes(m + 1) && !A.includes(m)) return `it is about the “${W[m].w} ${W[m + 1].w}”`; }
  // the words before it in the question: a preposition or the act itself
  let j = qi - 1; while (j >= 0 && (DET.test(Q[j].w) || solid(Q[j]) && !isAct(part, Q[j].w) && close(Q[j], Q[j + 1]) && part.match(Q[j].w).every((x, n) => x < .55 || part.terms[n].role !== 'verb' && !part.terms[n].verb))) j--; const lead = Q[j]; if (!lead) return '';
  if (/^(?:by|with|via|through|without|from|for|to)$/i.test(lead.w)) { const p = W.findIndex(x => x.w.toLowerCase() === lead.w.toLowerCase()); let o = p + 1; while (p >= 0 && W[o] && DET.test(W[o].w)) o++; if (p >= 0 && solid(W[o]) && !mine(W[o].w) && !TIME.test(W[o].w)) return `it says “${W[p].w} ${W[o].w}”, not “${lead.w} ${t.word}”`; return ''; }
  if (isAct(part, lead.w)) { const a = W.findIndex((x, i) => part.match(x.w)[at(part, lead.w)] >= .7); let o = a + 1; while (a >= 0 && W[o] && (DET.test(W[o].w) || ADV.test(W[o].w))) o++; if (a >= 0 && solid(W[o]) && !mine(W[o].w) && !TIME.test(W[o].w) && !PREP.test(W[a + 1]?.w || '') && close0(u, W[o - 1], W[o])) return `it says that of “${np(u, W, o)}”`; }
  // "which pebble version": the word only says of what kind the next one is
  if (close(Q[qi], next) && solid(next) && !isAct(part, next.w) && !Q.slice(0, qi).some(x => isAct(part, x.w))) return '';
  // before the act: whose act or measure it is
  if (near) return ''; const after = Q.slice(qi + 1).some(x => isAct(part, x.w)), v = A.length ? A[0] : W.findIndex(x => BE.test(x.w)); if (after || BE.test(lead.w)) { const v2 = W.findIndex(x => part.terms.some((y, n) => (y.verb || y.role === 'verb' || y.byKind) && part.match(x.w)[n] >= .7)), z = v2 > 0 ? v2 : v, S = W.slice(0, Math.max(0, z)).filter(solid), cut = W.findIndex((x, i) => i > 0 && PREP.test(x.w)), head = W.slice(0, Math.max(0, cut > 0 ? Math.min(cut, z) : z)).filter((x, i) => solid(x) && !A.includes(i)).at(-1), last = next && (isAct(part, next.w) || BE.test(next.w) || PAST.test(next.w)) && solid(prev) && !isAct(part, prev.w) && close(prev, Q[qi]);
    // "the drill case": a handle of the drill is not the case of it
    if (last && head && !mine(head.w) && S.length && !REFERS.test(u.slice(0, W[z].at))) return `it says that of “${u.slice(S[0].at, S.at(-1).end)}”`; if (S.length && !S.some(x => mine(x.w)) && !REFERS.test(u.slice(0, W[z].at))) return `it says that of “${u.slice(S[0].at, S.at(-1).end)}”`; }
  return '';
}
// "it weighs 200 g. the shade costs": there the dot ends the sentence, and the unit before it
const ENDED = /(?<=\d\s?\p{L}{1,3}\.)\s+(?=\p{Lu}\p{Ll}+\s)/u;
const TIME = /^(?:january|february|march|april|may|june|july|august|september|october|november|december|(?:mon|tues|wednes|thurs|fri|satur|sun)days?|today|now|free|years?|months?|weeks?|days?|hours?|minutes?)$/i;
const close0 = (u, a, b) => a && b && /^\s*$/.test(u.slice(a.end, b.at)), at = (part, w) => part.match(w).findIndex((x, n) => x >= .7 && (part.terms[n].verb || part.terms[n].role === 'verb')), isAct = (part, w) => at(part, w) >= 0, np = (u, W, o) => { let z = o; while (z - o < 2 && close0(u, W[z], W[z + 1]) && !DET.test(W[z + 1].w) && !PREP.test(W[z + 1].w) && !BE.test(W[z + 1].w)) z++; return u.slice(W[o].at, W[z].end); };

// lines: [text, what stands over it]. typed: does a statement give the sort of thing that was asked for. returns why no single one of
// the statements holds the question together, or ''
export function bind(part, lines, title, typed) {
  const over = part.match(title), K = part.terms.map((t, k) => k).filter(k => { const t = part.terms[k]; return !t.soft && !t.light && !t.byKind && !t.opt && !t.implied && !t.num && !t.qty && !t.status && over[k] < .55; }), lent = part.terms.map((t, k) => k).filter(k => !part.terms[k].soft && !part.terms[k].light && !part.terms[k].byKind && !part.terms[k].name && over[k] >= .55); if (K.length < 1) return '';
  const asked = tokens(part.text); let first = '';
  const U = lines.flatMap(([text, top]) => { let last = ''; return sentences(text).flatMap(counted).flatMap(s => s.split(ENDED)).flatMap(s => { const L = split(s); return L.map((u, i) => { const x = { u, top, back: REFERS.test(u) || i && !acts(u).length ? last : '' }; last = (x.back ? x.back + ' ' : '') + u; return x; }); }); });
  const fit = U.filter(x => typed(x.u)), list = fit.length ? fit : U; if (!list.length) return '';
  const rate = list.map(x => { const m = part.match([x.u, x.top, x.back].join('\n')); const own = part.match(x.u + '\n' + x.back); return { ...x, lost: K.filter(k => m[k] < .55), set: [...K.filter(k => m[k] >= .55), ...lent].filter(k => own[k] < .55), v: K.reduce((a, k) => a + (m[k] >= .55 ? part.terms[k].weight : 0), 0) }; }), top = Math.max(...rate.map(x => x.v));
  // a heading says what it is all about. what a sentence names itself in the place of it goes first: "introduces the guests", under workshops
  for (const x of rate) x.off = x.set.map(k => rival(part, x.u, k, asked, true)).find(Boolean) || '';
  if (rate.some(x => !x.lost.length && !x.off)) return ''; for (const x of rate.filter(x => x.v >= top - 1e-9 || x.v > 0)) { let no = x.off; if (!no) for (const k of x.lost) if ((no = rival(part, x.u, k, asked))) break; if (!no) no = lentMeans(x); if (!no) return ''; if (x.v >= top - 1e-9 || !first) first = no; }
  return first;
  // "reserve by text message. extend at the counter": the means belong to the other act
  function lentMeans(x) { for (const k of x.lost) { const qi = asked.findIndex(t => stem(t.w) === part.terms[k].key), lead = asked.slice(Math.max(0, qi - 3), Math.max(0, qi)).findLast(t => PREP.test(t.w) || AND.test(t.w) || isAct(part, t.w)); if (qi < 0 || !lead || !/^(?:by|with|via|through|without|using)$/i.test(lead.w)) continue;
    const other = rate.find(y => y !== x && part.match(y.u)[k] >= .7 && y.lost.some(j => (part.terms[j].verb || part.terms[j].role === 'verb') && rival(part, y.u, j, asked))); if (other && !REFERS.test(x.u)) return `“${lead.w} ${part.terms[k].word}” is said of something else`; } return ''; }
}
// "cable length: 14 m" on the page about a hoist is no length of the hoist
const PLAINLY = /^(?:total|overall|full|gross|net|max\p{L}*|min\p{L}*|approx\p{L}*|typical|standard|own|body|average|current|nominal|empty|unladen|celkov\p{L}*|length|width|height|depth|weight|mass|size|dimensions?|délka|šířka|výška|hmotnost|váha)$/iu;
export function ofPart(part, text, title) {
  if (!(/^(?:length|weight)$/.test(part.kind || '') || part.of?.includes('length')) || !/(?<!\p{L})(?:how|jak)\s+\p{L}+\s+(?:is|are|was|were|does|do|je|jsou)(?!\p{L})/iu.test(part.text)) return ''; const m = /^\W*([\p{L}][^:\n]{2,48}):\s+\S/u.exec(text); if (!m) return ''; const over = part.match(title), own = part.match(m[1]); if (part.terms.some((t, k) => !t.soft && !t.light && !t.byKind && over[k] < .55 || own[k] >= .7 && !t.byKind && !t.soft && !t.light)) return '';
  const more = (m[1].match(TOKEN) || []).filter(w => !PLAINLY.test(w) && !DET.test(w) && !PREP.test(w) && part.match(w).every(x => x < .55)); return more.length ? `it is the “${m[1].trim()}”` : '';
}
