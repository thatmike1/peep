// what an answer leaves to its neighbours: a surcharge to the price it is added to, "leave it running" to what "it" is, an ordinary
// rule to the section that makes an exception of just what was asked. both lines are shown, and where the page leaves it open which
// belongs to which, that is said. nothing is added up
import { sentences, stem, WORD, KINDS } from './lex.js';
import { isKind } from './rank.js';
import { numbered, orders } from './nth.js';

const ADDED = String.raw`(?:extra|additional(?:ly)?|surcharges?|supplements?|supplementary|further|added|příplat\p{L}*|přirážk\p{L}*|navíc)`, FIG = String.raw`(?:[$€£¥₹]\s?)?\d[\d.,]*`;
const INC = new RegExp(String.raw`(?<!\p{L})${ADDED}(?![\p{L}-])(?!\s+(?:large|small|long|big|wide|strong|bed|room))[^.;]{0,30}?${FIG}|${FIG}(?:\s?(?:[$€£¥₹]|[A-Z]{3}|Kč|\p{L}+))?(?:\s+(?:per|a|an|each|za)\s+\p{L}+)?\s+(?:is\s+|are\s+|will be\s+)?(?:${ADDED}|more(?!\s+than)|on top|charged on top)(?!\p{L})|(?:^|[.;,]\s*|(?<!\p{L})(?:we|please|also|then|and)\s+)(?:also\s+)?(?:add|přičt\p{L}*|připočt\p{L}*)\s+(?:an?\s+|another\s+)?[^.;\d]{0,20}?${FIG}`, 'iu'), ASKS = new RegExp(`(?<!\\p{L})(?:${ADDED}|on top|more|differen\\p{L}*)(?!\\p{L})`, 'iu');
const RATE = { hourly: 'hour', daily: 'day', nightly: 'night', weekly: 'week', monthly: 'month', yearly: 'year', annual: 'year' }, unit = s => stem(RATE[/(?<!\p{L})(hourly|daily|nightly|weekly|monthly|yearly|annual)\s+(?:rate|price|fee|charge|fare|hire|rental)/iu.exec(s)?.[1].toLowerCase()] || (/\d[^.;]{0,24}?\s(?:per|an?|each|every|za|na)\s+(\p{L}+)/iu.exec(s) || /\d[^.;]{0,14}?\/\s?(\p{L}+)/u.exec(s))?.[1] || ''), content = s => (s.match(WORD) || []).filter(w => w.length > 2 && !/^(?:the|and|for|are|per|our|your|with|from|you|can|has|have|all|every|each|costs?|prices?|fees?|charge[sd]?|pays?|hour|day|week|night|person|month|year)$/i.test(w)).map(stem);
const plain = b => b.kind !== 'h' && !b.hidden && !b.edge && !b.data && !b.by && b.text.length < 1200, within = (a, b) => a.length <= b.length && a.every((h, i) => h === b[i]);
// { at, also: [blocks that answer with it], beside: [blocks it leans on], doubt }, or null when there is nothing to add
export function surcharge(ix, f) {
  const { part } = f, { B } = ix; if (part.kind !== 'money' || !f.ev || f.state === 'none' || f.cell || ASKS.test(part.text)) return null; const lines = [...f.ev.lines].filter(([j]) => B[j].kind !== 'h'), said = lines.flatMap(([j, l]) => sentences(l).filter(s => KINDS.money(s)).map(s => ({ j, s }))); if (B[f.ev.at].cells) return null;
  const mine = said.filter(x => x.j === f.ev.at), inc = mine.filter(x => INC.test(x.s)); if (!inc.length || inc.length < mine.length) return null;
  // "the first one costs 6 and each further one 4" holds both already
  if (inc.some(x => x.s.split(/[,;:]\s|\s(?:and|but|plus|while|a|ale|plus)\s/iu).some(c => KINDS.money(c) && !INC.test(c)))) return null; const u = unit(inc[0].s), home = B[f.ev.at].path, about = new Set(content([...home, ix.title, part.text].join(' ')));
  const L = B.flatMap((b, j) => !plain(b) || j === f.ev.at ? [] : sentences(b.text).filter(s => KINDS.money(s) && !INC.test(s) && /\d/.test(s) && !(u && unit(s) && unit(s) !== u) && (u && unit(s) === u || content(s).some(w => about.has(w)))).slice(0, 1).map(s => ({ j, near: within(b.path, home) }))), up = L.filter(x => x.near), all = up.length ? up : L.filter(x => B[x.j].path.length <= home.length);
  if (!all.length) return { at: f.ev.at, also: [], doubt: 'it tells what is added, and not the price it is added to' };
  return { at: f.ev.at, also: all.slice(0, 3).map(x => x.j), doubt: up.length === 1 ? '' : up.length ? 'there are several prices it may be added to' : 'it tells what is added, and the price it is added to stands in another section' };
}
// "we ask for 90 when you collect the tent", under "deposit": money that is held, or owed when something goes wrong, is not what the thing
// itself costs. it only counts against a passage that also leaves out a word of the question
const APART = /(?<!\p{L})(?:(?:security |refundable )?deposits?|down ?payments?|(?:late|cancellation|damage|no-show) (?:fees?|charges?|returns?)|fines?|penalt(?:y|ies)|refunds?|refunded|insurance|excess|postage|delivery|shipping|záloh\p{L}*|kauc\p{L}*|pokut\p{L}*|storno\p{L}*|pojištění|poštovné|doručení)(?!\p{L})/iu;
export function apart(ix, f, match) {
  const { part } = f, { B } = ix, b = B[f.ev?.at]; if (part.kind !== 'money' || f.state !== 'full' || f.cell || !b || b.cells || APART.test(part.text)) return ''; const top = b.path.slice(1).at(-1) || '', L = sentences(f.ev.lines.get(f.ev.at) || '').filter(s => KINDS.money(s)); if (!L.length) return '';
  const hit = APART.exec(top)?.[0] || L.every(s => APART.test(s)) && APART.exec(L[0])[0]; if (!hit) return ''; const near = match([top, b.label || '', ...L].join('\n')); return part.terms.some((t, k) => !t.soft && !t.light && !t.byKind && near[k] < .7) ? `it is about “${hit.toLowerCase()}”, and the question does not ask for that` : '';
}
const IT = /(?<!\p{L})(?:it|them|its|jej|ho|ji|něj)(?!\p{L})/iu, noun = t => !t.soft && !t.light && !t.byKind && !t.verb && /^(?:noun|name)$/.test(t.role || 'noun');
export function pointed(ix, f, match) {
  const { part } = f, { B } = ix; if (!part.kind || !part.strict || f.state === 'full' || f.cell) return null; if (f.ev && f.state !== 'none' && isKind(part, f.ev.lines.get(f.ev.at) || '') && !(f.gaps || []).length) return null; const T = part.terms, open = [], hold = k => noun(T[k]) && !/^(?:stay|remain|keep|kept|left|last|zůst)/i.test(T[k].word); // "stay" and "keep" say the same of a state
  for (let i = 0; i < B.length; i++) { const b = B[i]; if (!plain(b) || b.cells) continue; const S = sentences(b.text);
    for (const [n, s] of S.entries()) { if (!IT.test(s) || !isKind(part, s)) continue; const here = match([s, ...b.path.slice(1)].join('\n')), own = match(s), gone = T.map((t, k) => k).filter(k => hold(k) && here[k] < .55); if (!gone.length || !T.some((t, k) => !t.soft && !t.byKind && !gone.includes(k) && own[k] >= .7)) continue; if (T.some((t, k) => !gone.includes(k) && (!noun(t) || hold(k)) && !t.soft && !t.light && !t.byKind && !t.verb && t.role !== 'verb' && here[k] < .55)) continue;
      // what "it" can be is told by the sentence right before, also over a heading, and no further
      let p = i, last = n ? S[n - 1] : ''; if (!n) { let heads = 0; for (p = i - 1; p >= 0 && B[p].kind === 'h'; p--) heads++; if (p < 0 || heads > 1 || !plain(B[p]) || B[p].cells || i - p > 2) continue; last = sentences(B[p].text).at(-1) || ''; } const had = match(last); if (!gone.every(k => had[k] >= .7)) continue;
      open.push({ at: i, also: [], beside: p === i ? [] : [p], doubt: `it says “${IT.exec(s)[0].toLowerCase()}” and does not name the ${gone.map(k => T[k].word).join(' ')}, which stands in the sentence before` }); } }
  return open.length === 1 ? open[0] : open.length ? { ...open[0], also: open.slice(1, 3).map(x => x.at), beside: open.slice(0, 3).flatMap(x => x.beside) } : null;
}
// "return postage for damaged items": the ordinary price does not mention them, and they have a section of their own
export function excepted(ix, f, match) {
  const { part } = f, { B } = ix; if (f.state !== 'partial' || !f.ev || f.cell || part.side || !(f.gaps || []).length) return null; const T = part.terms, gone = T.map((t, k) => k).filter(k => f.gaps.includes(T[k].word) && !T[k].byKind); if (!gone.length) return null;
  for (const [h, b] of B.entries()) { if (b.kind !== 'h' || b.edge || b.hidden || b.level < 2 || h === f.ev.at || B[f.ev.at].path.includes(b.text)) continue; const W = (b.text.match(WORD) || []).filter(w => content(w).length); if (!W.length || W.length > 5) continue; const all = match(b.text); if (!gone.every(k => all[k] >= .7) || !W.every(w => /^(?:payment|pric|fee|charg|cost|rule|info)/i.test(w) || match(w).some(x => x >= .5)) || !W.some(w => gone.some(k => match(w)[k] >= .7))) continue;
    const L = B.map((x, j) => j).filter(j => j > h && plain(B[j]) && B[j].path.at(-1) === b.text && B[j].path.length === b.path.length + 1), rest = T.map((t, k) => k).filter(k => !T[k].soft && !gone.includes(k)), sum = j => { const m = match(B[j].text); return rest.reduce((a, k) => a + (m[k] >= .5 ? m[k] : 0), 0) + (part.kind && isKind(part, B[j].text) ? 1 : 0); }; if (!L.length) continue; const at = L.reduce((a, j) => sum(j) > sum(a) ? j : a, L[0]); if (f.ev.lines.has(at)) return null;
    const kin = B[f.ev.at].path.length < B[at].path.length || (((B[f.ev.at].path.at(-1) || '').match(WORD) || []).filter(w => content(w).length).every(w => match(w).some(x => x >= .7))), told = !part.strict || !part.kind || isKind(part, B[at].text) || /\d\s?%/.test(B[at].text); if (told && part.kind && part.strict && isKind(part, B[at].text) && rest.every(k => T[k].byKind || match([B[at].text, b.text, ix.title].join('\n'))[k] >= .7)) return { at, also: [], beside: [], whole: true, doubt: '' };
    // what stands under another heading is said of that one
    return { at, also: kin ? [f.ev.at] : [], beside: kin ? [] : [f.ev.at], other: !told, doubt: `“${b.text.slice(0, 60)}” has a section of its own, in other words than the question` }; }
  return null;
}
// "how long can i use it": where another line of the same part gives a figure of that kind and has the very verb, the one that was found
// may be about something else that takes as long. both are shown, and that is said. common verbs tell nothing
const VERBED = /(?<!\p{L})(?:can|may|should|must|could|do|does|did|will)\s+(?:i|you|we|they|it|one|people|(?:the|a|an|my|your)\s+\p{L}+)\s+(\p{L}{3,})(?!\p{L})/iu, COMMON = /^(?:have|get|take|need|want|make|give|come|like|cost|pay|last|stay|know|find|see|look|mean|happen|say|tell)$/i;
export function verbElsewhere(ix, f) {
  const { part } = f, { B } = ix, b = B[f.ev?.at], v = VERBED.exec(part.text)?.[1]; if (!v || COMMON.test(v) || !part.kind || !part.strict || f.state !== 'full' || f.cell || !b || b.cells || f.ev.also?.length) return null; const key = stem(v), has = s => (s.match(WORD) || []).some(w => stem(w) === key), told = i => sentences(B[i].text).filter(s => isKind(part, s)); if ([...f.ev.lines].some(([j, l]) => B[j].kind !== 'h' && !B[j].cells && sentences(l).some(s => isKind(part, s) && has(s))) || has(b.path.join(' '))) return null;
  const L = [...new Set((part.tried || []).filter(e => e.state === 'full' && e.at !== f.ev.at && plain(B[e.at]) && !B[e.at].cells && B[e.at].path.join('\n') === b.path.join('\n') && told(e.at).some(has)).map(e => e.at))]; return L.length === 1 ? { at: L[0], also: [f.ev.at], doubt: `two lines give ${part.kind === 'duration' ? 'a duration' : 'a figure of that kind'}, and only the one with “${v.toLowerCase()}” has the word of the question` } : null;
}
// "how do i replace the filter", and the heading says just that over a list of things to do: the first two of them are half the way
const HOWTO = /^\W*(?:and |so )?(?:how\s+(?:do|does|can|could|should|must|to|would)|jak(?!\p{L}|\s+(?:dlouho|často|moc|daleko|vysok|velk|star)))(?!\p{L})/iu;
export function allSteps(ix, f, match) {
  const { part } = f, { B } = ix, i = f.ev?.at, b = B[i]; if (!b || part.kind && part.kind !== 'manner' || f.state === 'none' || f.cell || !HOWTO.test(part.text) || b.kind !== 'li' || !b.list || b.option || b.data || b.edge || b.hidden) return null;
  const run = B.map((x, j) => j).filter(j => B[j].list === b.list && B[j].kind === 'li' && !B[j].hidden), T = part.terms; if (run.length < 2 || !(orders(B, run) || run.every(j => numbered(B[j]) !== undefined))) return null;
  const over = B.findLast((x, j) => j < run[0] && x.under === b.under && !x.list && x.kind !== 'li'), head = match([b.label || '', b.path.slice(1).at(-1) || b.path.at(-1) || '', over && /[:：]\W*$/.test(over.text) ? over.text : ''].join('\n')), wide = match([...b.path, ix.title].join('\n')), own = match(b.text), hard = T.map((t, k) => k).filter(k => !T[k].soft && !T[k].light), open = hard.filter(k => Math.max(head[k], wide[k]) < .7);
  if (!hard.some(k => head[k] >= .7) || open.length && f.state === 'full' || hard.every(k => own[k] >= .7) || !hard.some(k => head[k] >= .7 && own[k] < .7)) return null;
  const rest = []; for (let j = run[0]; j <= run.at(-1) || B[j]?.parent >= run[0]; j++) if (B[j] && j !== i && !B[j].hidden && !B[j].edge && !B[j].data && B[j].kind !== 'h') rest.push(j); if (rest.every(j => f.ev.lines.has(j))) return null;
  return { at: i, also: rest, gaps: f.gaps, doubt: '', alone: true };
}
// nothing answers in the words of the question, but one line is headed by the very deed that was asked about and names nothing else it
// is done to ("Collections: window 6." for a parcel to pick up). it is shown with what it does not mention, and never as the answer.
// "Fry the onion for 5 minutes" is not such a line for carrots: it names its own object
export function akin(ix, f, match) {
  const { part } = f, { B } = ix, T = part.terms; if (f.state !== 'none' || f.says || f.cell || part.side || part.spot || part.author || part.hand || part.foreign || T.some(t => t.id || t.num || t.name && !t.soft && !t.light)) return null;
  const deed = T.map((t, k) => k).filter(k => !T[k].soft && !T[k].byKind && (T[k].verb || T[k].role === 'verb')), gone = T.map((t, k) => k).filter(k => noun(T[k])); if (!deed.length || !gone.length) return null;
  const L = B.flatMap((b, j) => { if (!plain(b) || b.text.length > 300) return []; const own = match(b.text); return sentences(b.text).some(s => { const m = /^([^:|]{3,60})(?::\s|\s\|\s)(?=\S)/u.exec(s); if (!m) return false; const l = match(m[1]), words = m[1].match(WORD) || []; return deed.every(k => l[k] >= .7) && words.every(w => !content(w).length || match(w).some(x => x >= .7)) && (!part.kind || !part.strict || isKind(part, s)); }) ? [{ j, open: gone.filter(k => own[k] < .55) }] : []; });
  return L.length && L.length < 3 && L[0].open.length ? { at: L[0].j, also: L.slice(1).map(x => x.j), gaps: L[0].open.map(k => T[k].word), doubt: `it does not name the ${L[0].open.map(k => T[k].word).join(' ')}` } : null;
}
