// what an answer still has to be measured by once it was found: whose words they are, what the money is for, and
// the heading a line stands under. a line that fails here is shown for what it is and is not called the answer
import { sentences, stem, WORD, KINDS } from './lex.js';
import { isKind } from './rank.js';
import { MADE } from './alike.js';
import { COMES_BACK } from './holds.js';

const plain = b => b.kind !== 'h' && !b.hidden && !b.edge && !b.data && b.text.length < 1200, hard = t => !t.soft && !t.light && !t.byKind, thing = t => hard(t) && !t.verb && t.role !== 'verb';
const content = s => (s.match(WORD) || []).filter(w => w.length > 2 && !/^(?:the|and|for|are|per|our|your|with|from|you|can|has|have|all|a|na|pro|při)$/i.test(w)).map(stem);

// "the deposit for a tent is 90", "a lost card costs 5", "travelling without a ticket costs 80": what the price is said of is a deposit,
// a loss or an offence. it is no price of the tent, the card or the ticket, whatever other words of the question it holds
const PRICED = /^\W*([^]*?)(?<!\p{L})(?:is|are|costs?|comes? to|amounts? to|will be|carr(?:y|ies)|means|je|činí|stojí)(?!\p{L})[^]*?\d/iu;
const HELD = /(?<!\p{L})(?:(?:security |refundable |holding )?deposits?|bond|fines?|penalt(?:y|ies)|excess|záloha|kauce|pokuta)(?!\p{L})/iu, HARM = /(?<!\p{L})(?:lost|stolen|damaged|broken|missing|replacement|unreturned|overdue|ztracen\p{L}*|poškozen\p{L}*)(?!\p{L})/iu, OFFENCE = /^\W*(?:\p{L}+ing|failure to \p{L}+|jízda|vjezd)\s[^]*?(?<!\p{L})(?:without|no|not|bez)(?!\p{L})/iu;
const about = (s, part) => { const m = PRICED.exec(s)?.[1]; if (!m) return ''; const lack = /(?<!\p{L})(?:without|bez)\s+(?:(?:an?|the|any|valid|platné|platného)\s+){0,2}(\p{L}+)/iu.exec(s); if (lack && part?.match?.(lack[1]).some((x, k) => x >= .8 && thing(part.terms[k]))) return lack[0]; const held = HELD.exec(m.replace(/(?<!\p{L})(?:for|of|on|za|na)\s[^]*$/iu, ' ')); return held ? held[0] : HARM.exec(m)?.[0] || (OFFENCE.test(m) ? m.trim() : ''); };
// what "not yet" was said to
export const elsewhereAsked = (b, part, gaps = []) => { const h = b.path.at(-1) || ''; return /^\W*(?:yes|no|not|never|ano|ne|zatím)(?!\p{L})/iu.test(b.text) && /\?\W*$/.test(h) && (part.terms.some(t => gaps.includes(t.word) && hard(t) && t.role !== 'verb' && !/^(?:top|bas[ei]s?|engine)$/i.test(t.word) && !MADE.test(t.word)) && !(h.match(WORD) || []).some(w => /^(?:change|move|cancel|switch|book|pay)/i.test(w)) || (h.match(WORD) || []).some(w => w.length > 2 && !MADE.test(w) && !/^(?:is|are|does|do|can|the|there|any|you|your|have|has|will|jsou|máte|lze)$/i.test(w) && !part.match(w).some(x => x >= .55))); };
// the page has a section on the very thing that is missing here, and this stands in another one
export const nextDoor = (ix, f) => { const { part, gaps = [] } = f, b = ix.B[f.ev.at], own = b.path.at(-1) || ''; if (b.path.length < 2 || !part.kind || !part.strict || b.cells) return false; const ks = part.terms.map((t, k) => k).filter(k => gaps.includes(part.terms[k].word) && thing(part.terms[k])), has = s => { const h = part.match(s); return ks.some(k => h[k] >= .8); }; const W = (own.match(WORD) || []).filter(w => content(w).length); return ks.length > 0 && !has(own) && !W.every(w => part.match(w).some((x, k) => x >= .8 && !ks.includes(k))) && ix.B.some(x => x.kind === 'h' && !x.hidden && !x.edge && x.level === ix.B[b.home ?? b.under]?.level && !b.path.includes(x.text) && has(x.text)); };
const PRICE = /(?<!\p{L})(?:fares?|prices?|costs?|rates?|tickets?|admission|entry|tariff|jízdné|vstupné|cena)(?!\p{L})/iu;
// money that is handed back at the end is lent, whatever the page calls it. a ticket that costs so much and is refundable is still a price
const lent = (S, n) => { const s = S[n], z = S[n + 1] || ''; return !/(?<!\p{L})(?:costs?|price[sd]?|fares?|rates?|fee|stojí|cena|kostet|preis|coûte|prix|cuesta|precio)(?!\p{L})/iu.test(s) && (COMES_BACK.test(s) || /^\W*(?:you(?:['’]ll| will)? get|it (?:is|will be|comes)|we(?:['’]ll| will)? (?:give|hand|return|refund|pay)|this is)(?!\p{L})/iu.test(z) && COMES_BACK.test(z)); };
export function owed(ix, f) {
  const { part } = f, { B } = ix, b = B[f.ev?.at]; if (part.kind !== 'money' || f.state === 'none' || f.cell || !b || b.cells || b.kind === 'h') return null; const own = f.ev.lines.get(f.ev.at) || '', L = sentences(own).filter(s => KINDS.money(s)); if (!L.length) return null;
  const all = sentences(own), why = L.map(s => about(s, part) || (lent(all, all.indexOf(s)) ? 'money that is given back' : '')); if (!why.every(Boolean)) return null; const w = why[0], q = part.text; if (HELD.test(q) || HARM.test(q) || /(?<!\p{L})(?:lose|loses|losing|break|breaks|damage|replace)(?!\p{L})/iu.test(q) || /(?<!\p{L})(?:without|bez|fined?|penalt\p{L}*)(?!\p{L})/iu.test(q)) return null;
  const doubt = `it is about “${w.toLowerCase().slice(0, 60)}”, and the question does not ask for that`;
  // the price itself may stand beside it under another word: "the fare is 3"
  const near = B.map((x, j) => j).filter(j => j !== f.ev.at && plain(B[j]) && !B[j].cells && B[j].path.join('\n') === b.path.join('\n') && sentences(B[j].text).some(s => KINDS.money(s) && !about(s, part) && PRICE.test(s.replace(/\d[^]*$/u, ''))));
  return near.length === 1 ? { at: near[0], also: [], beside: [f.ev.at], doubt: 'it gives a price without the words of the question' } : { at: f.ev.at, also: [], other: true, doubt };
}
// the figure of a whole passage may stand in the line beside the one that has the words: "four films at a time. they are due after ten days"
export function carried(ix, f) {
  const { part } = f, { B } = ix, b = B[f.ev?.at]; if (!part.kind || !part.strict || !part.match || f.state === 'none' || f.cell || !b || b.cells || b.kind === 'h' || b.kind === 'pre' || isKind(part, f.ev.lines.get(f.ev.at) || '')) return null;
  const L = [...f.ev.lines].filter(([j, l]) => j !== f.ev.at && plain(B[j]) && !B[j].cells && B[j].path.join('\n') === b.path.join('\n') && isKind(part, l)); if (L.length !== 1 || !/^\W*(?:they|it|this|these|those|je|jsou|tyto)(?!\p{L})/iu.test(L[0][1])) return null;
  return { at: L[0][0], also: [], beside: [f.ev.at], doubt: f.state !== 'full' ? '' : part.terms.every((t, k) => !hard(t) || part.match([f.ev.lines.get(f.ev.at), L[0][1]].join('\n'))[k] >= .7) ? '' : 'it says what it is about only in the line before' };
}
// "tickets to harbour and to island", each under a heading of its own: one line from each of them, or the name of the one that has none
export function underEach(ix, f) {
  const { part } = f, { B } = ix, T = part.terms; if (f.state === 'full' || f.cell || part.side || !part.kind || !part.strict || !/(?<!\p{L})(?:and|a|i|or|nebo)(?!\p{L})/iu.test(part.text) || !part.match) return null;
  const heads = B.map((b, i) => i).filter(i => B[i].kind === 'h' && !B[i].hidden && !B[i].edge && B[i].level > 1).map(i => { const m = part.match(B[i].text), W = (B[i].text.match(WORD) || []).filter(w => content(w).length), ks = T.map((t, k) => k).filter(k => thing(T[k]) && m[k] >= .8); return { i, ks, all: W.length > 0 && W.length < 5 && W.every(w => part.match(w).some(x => x >= .8)) }; }).filter(x => x.all && x.ks.length);
  const pairs = heads.filter(x => heads.some(y => y !== x && B[y.i].path.join('\n') === B[x.i].path.join('\n') && B[y.i].level === B[x.i].level && y.ks.some(k => !x.ks.includes(k)) && x.ks.some(k => !y.ks.includes(k)))); if (pairs.length < 2 || pairs.length > 5) return null;
  const named = new Set(pairs.flatMap(x => x.ks)), rest = T.map((t, k) => k).filter(k => hard(T[k]) && !named.has(k)); const got = pairs.map(x => { const L = B.map((b, j) => j).filter(j => j > x.i && plain(B[j]) && !B[j].cells && B[j].path.at(-1) === B[x.i].text && isKind(part, B[j].text)).filter(j => { const m = part.match(B[j].text); return rest.every(k => m[k] >= .7); }); return { x, at: L.length === 1 ? L[0] : -1 }; });
  const there = got.filter(g => g.at >= 0), none = got.filter(g => g.at < 0); if (!there.length) return null; return { at: there[0].at, apart: there.slice(1).map(g => g.at), also: [], gaps: none.map(g => B[g.x.i].text), doubt: '', whole: !none.length };
}
// what comes right after a row of steps and speaks of the same things belongs to them: "let it cool before you touch the drum"
const RULE = /^\W*(?:keep|let|leave|allow|wait|do not|don['’]t|never|always|make sure|be careful|take care|if|when|before|after|until|once|only|avoid|nech\p{L}*|počkejte|nikdy|vždy|pokud|než)(?!\p{L})/iu;
export function thenAlso(ix, f) {
  const { B } = ix, e = f.ev, b = B[e?.at]; if (!b || f.state === 'none' || b.kind !== 'li' || !b.list || f.part.kind && f.part.kind !== 'manner' || !/^\W*(?:how|jak)\s/iu.test(f.part.text)) return; const run = B.map((x, j) => j).filter(j => B[j].list === b.list && B[j].kind === 'li'); if (run.length < 2 || !run.every(j => e.lines.has(j))) return;
  let j = run.at(-1) + 1; while (B[j]?.parent >= run[0]) j++; const x = B[j]; if (!x || !plain(x) || x.cells || x.list || x.kind === 'h' || x.under !== b.under || x.text.length > 400 || e.lines.has(j) || !RULE.test(x.text)) return; e.lines.set(j, x.text); (e.bound ||= new Map()).set(j, 'qualified'); e.side?.add?.(j);
}
