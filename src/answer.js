// answers every part of the question with its own passage, prints them in page order, and says what they leave open.
// every line is copied from the page, "…" marks a cut. exit code: 0 all of it, 3 some of it, 1 none of it.
import { includeOwners, passagePath, reserve, saidWhen, subheadings, surroundings, wideRows } from './context.js';
import { fitItems, includeQualifiers } from './qualifiers.js';
import { covered } from './cover.js';
import { labelled, fromBox } from './label.js';
import { imprint, tells, forWhom } from './imprint.js';
import { index, weigh, shortlist, matcher, find, isKind } from './rank.js';
import { gather, describe, content, sections, kindName, headUnit, priced } from './evidence.js';
import { parseQuestion } from './ask.js';
import { langOf } from './rank.js';
import { absent, arrange, pictures, dataBlocks } from './layers.js';
import { contest } from './contest.js';
import { entries, placed, asksWhere, spans, spanName } from './relate.js';
import { belongings, MOCK, STALE, subject, leans } from './unit.js';
import { line, bullet, guard, passageBreak } from './view.js';
import { vacant } from './claim.js';
import { stem, WORD, KINDS, NEG, sentences, together } from './lex.js';
import { proof, labels, holdsLabel } from './proof.js';
import { days, months, clash } from './agree.js';
import { otherName } from './names.js';
import { whys } from './why.js';
import { otherSide, sameTwo, sameField } from './alike.js';
import { elsewhereAsked, nextDoor, owed, carried, underEach, thenAlso } from './scope.js';
import { TONGUES, unread } from './tongues.js';
import { ease, bearing, lastIn, shutsAt, current, compulsory, borrowedLine, sift, sleeps, pricesOther, whoSaid } from './holds.js';
import { besides, respelled } from './beside.js';
import { byDate, forAge } from './undone.js';
import { surcharge, pointed, excepted, allSteps, akin, apart, verbElsewhere } from './near.js';
import { authorIn, handIn } from './thread.js';
import { position, bounds } from './nth.js';
import { anchored } from './anchor.js';
import { amounts } from './amounts.js';
import { versions } from './entry.js';
import { applies, strange, elseOf, relates, stranger, elsewhere, bareName, extra } from './applies.js';
import { totals, ways } from './total.js';
import { last, span } from './last.js';
import { rests } from './rests.js';
import { sizeAsked, byBand, deed, sizeIn, dayTold, turned, doer, ageIn, byAge, onceSaid, figures, figureAt } from './frame.js';

const RANK = { full: 2, partial: 1, none: 0 };
// how near a runner-up has to come to be printed as well: at most `gap` behind the best passage, no more than `more` of them, and only while
// all of it together stays within `room` characters. where two passages are that close, the second may be the one that was meant
const CLOSE = { gap: .3, room: 1300, more: 3 }, total = e => [...e.lines.values()].reduce((a, l) => a + l.length, 0);
const worth = e => e.score + (e.state === 'full' ? .4 : 0);
const better = (a, b) => !b || ((a.state !== 'none') - (b.state !== 'none') || worth(a) - worth(b)) > 0 ? a : b;

const does = (part, text) => part.terms.some(t => !t.soft && !t.want && doer(t.word, text)) || doer(deed(part.text), text);
const SPOKEN = /^\d[\d:.,]+ --> \d/, MENTION = /(?<!\p{L})(?:mention\p{L}*|sa(?:y|ys|id)|talk\p{L}*|speak\p{L}*|spoken?|come up|discuss\p{L}*|bring up|brought up|zmiňuj\p{L}*|zmín\p{L}*|řekn\p{L}*|řík\p{L}*|mluv\p{L}*)(?!\p{L})/iu;
const VOICE = /^\W*(?:who|whose|which (?:user|person|commenter|member)|kdo)(?!\p{L}).*?(?<!\p{L})(?:sa(?:y|ys|id)|wr(?:ite|ites|ote)|recommend\p{L}*|suggest\p{L}*|think\p{L}*|claim\p{L}*|ask\p{L}*|repl(?:y|ies|ied)|answer\p{L}*|comment\p{L}*|post(?:s|ed)?|report\p{L}*|mention\p{L}*|advis\p{L}*|říká|napsal\p{L}*|doporuč\p{L}*|tvrdí)(?!\p{L})|^\W*who (?:say|write|recommend|suggest|think|claim|ask|reply|answer|comment|post|report|mention|advis)/iu;
const bareLabel = s => s.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').replace(/^[^\p{L}\p{N}]+|[\s.:;,]+$/gu, '');
const OWN = /^\W*(?:the|our|your|an?|all|some|both)\s+((?:[\p{L}’'-]+\s+){1,4}?)(?:is|are|was|were|stands?|sits?|lies?|can|has|have|hangs?)(?!\p{L})/iu;
// a passage that has the words still has to stand in the right relation to the question
function related(ix, part, ev) {
  const b = ix.B[ev.at], row = part.rows.get(ev.at), less = (gap, doubt) => { if (ev.state === 'full') ev.state = 'partial', ev.score -= .6; if (gap) ev.gaps = [...ev.gaps, gap]; if (doubt) ev.doubts = [...(ev.doubts || []), doubt]; };
  if (row?.is === 'named') ev.score += .5; else if (row?.is === 'shorter') less('', `it is about “${row.name}”, and the question names something longer`); else if (row && !part.lists) { ev.state = 'none'; ev.score -= 1; }
  const own = ev.lines.get(ev.at) || '', near = [...ev.lines.values()].join('\n');
  // "the loft costs 90", and what the prices are in is said for the whole page
  if (part.kind === 'money' && ev.state === 'partial' && !b.cells && !ev.doubts?.length && ev.gaps.length && ev.gaps.every(g => g === kindName(part)) && belongings(ix.B, ev.at).some(x => x.how === 'unit' && KINDS.currency('1 ' + /\p{Sc}|(?:dollars?|euros?|pounds?|crowns?|korun\p{L}*|Kč|[A-Z]{3})(?!\p{L})/u.exec(ix.B[x.at].text)?.[0]))) { ev.state = 'full'; ev.gaps = []; }
  // "which code matches “too many labels”": the row that has just this in a cell is the one that is meant, and the cell beside it tells
  const quoted = b.cells && !b.head && part.quoted?.find(n => b.cells.some(c => bareLabel(c) === bareLabel(n))); if (quoted) {
    ev.score += 2; const inside = part.match(quoted), all = part.match([...ev.lines.values(), ...ev.path, ix.title, ...ix.B.filter(x => x.of === (b.root || b.table)).map(x => x.text)].join('\n')), rest = b.cells.filter(c => c && bareLabel(c) !== bareLabel(quoted)), code = rest.length === 1 && /^[\p{L}\p{N}._#-]{1,16}$/u.test(rest[0]) && /\d|^[^\p{Ll}]+$/u.test(rest[0]);
    if (ev.state !== 'full' && rest.length === 1 && part.terms.every((t, k) => t.soft || t.light || inside[k] >= .7 || all[k] >= .7 || t.verb || t.role === 'verb' || code && /^(?:cod|valu|numb|id|key|statu|identifi|sign|symbol|kód|čísl)/.test(t.key))) { ev.state = 'full'; ev.gaps = []; ev.doubts = undefined; }
    if (ev.state === 'full') for (const j of [...ev.lines.keys()]) if (j !== ev.at && ix.B[j].cells && !ix.B[j].head && !ix.B[j].over && ix.B[j].table === b.table && !ix.B[j].cells.some(c => bareLabel(c) === bareLabel(quoted))) ev.lines.delete(j); }
  // a place told beside it counts when it is told of the same thing: by its name, or as "it"
  if (ev.state === 'full' && !b.cells && b.kind !== 'pre' && asksWhere(part.text) && !placed(own) && ![...ev.lines].some(([j, l]) => j !== ev.at && placed(l) && (/^\W*(?:it|they|this|these|there|which|both|all|je|jsou|leží|stojí|najdete)(?!\p{L})/iu.test(l) || part.match(l).some((x, k) => x >= .7 && !part.terms[k].soft && !part.terms[k].light)))) less('the place');
  // "the toilets are next to the gate" under the heading Shop says where the toilets are
  const names = l => part.match(l).some((x, k) => x >= .7 && !part.terms[k].soft && !part.terms[k].light); if (ev.state === 'full' && !b.cells && asksWhere(part.text) && placed(own)) { const at = sentences(own).filter(placed); if (at.length && !names(own) && at.every(s => { const m = OWN.exec(s); return m && !names(m[1]); })) less('the place'); }
  // the name over it may be that of the one who wrote it. the page does not say so, and then neither do we
  if (part.hand && b.hand) { for (const j of [...ev.lines.keys()]) if (j !== ev.at && ix.B[j].hand && ix.B[j].hand !== part.hand) ev.lines.delete(j); if (b.hand !== part.hand || b.handle && !/^(?:date|time|either)$/.test(part.kind || '')) { ev.state = 'none'; ev.score -= 1; } else if (!b.handle) { const m = part.match([...ev.lines.values(), ...ev.path, ix.title, part.hand.name].join('\n')), open = part.terms.filter((t, k) => !t.soft && !t.light && !t.byKind && m[k] < .55); if (!open.length && (!part.kind || !part.strict || isKind(part, own))) { ev.state = 'partial'; ev.gaps = []; ev.score += .8; const j = ix.B.findIndex(x => x.handle && x.hand === b.hand); if (j >= 0) ev.lines.set(j, line(ix.B[j])); ev.doubts = [`“${part.hand.name}” stands over it, and the page does not mark who wrote it`]; } } }
  // the page has something else where the question had its guess
  const guess = part.terms.filter(t => t.asked && !part.match(near)[part.terms.indexOf(t)]); if (guess.length && ev.state === 'full') less('', `it does not say “${guess[0].asked}”`);
  // "$19 per month" is no yearly price
  const asked = part.kind === 'money' || part.kind === 'number' || part.kind === 'bytes' ? spans(part.text) : new Set(); if (asked.size && ev.state === 'full') {
    const S = b.cells ? [own, ...(ev.heads || []).map(h => h.text)] : sentences(own).filter(s => isKind(part, s)), said = new Set(S.flatMap(s => [...spans(s)])), over = spans([...b.path, b.label || '', ...ix.B.filter(x => b.table && x.of === (b.root || b.table)).map(x => x.text), near].join('\n'));
    if (said.size && ![...asked].some(x => said.has(x))) less('', `it is given ${[...said].map(spanName).join(' and ')}, not ${[...asked].map(spanName).join(' and ')}`); else if (!said.size && ![...asked].some(x => over.has(x)) && /(?<!\p{L})(?:hourly|daily|weekly|monthly|yearly|annual(?:ly)?|měsíčně|ročně|denně|týdně)(?!\p{L})/iu.test(part.text)) less([...asked].map(spanName).join(', ')); }
  // a table of facts about one thing: the length is not its width, and "clearance" may or may not be the height that was asked for. the
  // fact that goes by the very word of the question is worth a look, also when the question says more
  if (b.cells?.length === 2 && !(ev.heads || []).length && !b.data && part.strict && isKind(part, b.cells[1])) {
    const mine = part.match(b.cells[0]), size = sizeIn(part.text), its = sizeIn(b.cells[0]), open = part.terms.filter((t, k) => !t.soft && !t.light && !t.byKind && Math.max(mine[k], part.match(b.path.at(-1) || '')[k], part.inTitle[k]) < .55);
    if (part.kind === 'length' && size >= 0 && its >= 0 && its !== size) ev.state = 'none', ev.score -= 1; else if (/^(?:length|weight|temperature|speed)$/.test(part.kind) && !mine.some((x, k) => x >= .7)) less('', `the page calls it “${b.cells[0].slice(0, 80)}”`);
    else if (ev.state === 'none' && row?.is !== 'other' && open.length < 2 && !open.some(t => t.name || t.num || t.id) && part.terms.some((t, k) => mine[k] >= .8 && !t.soft && !t.light && !t.name && t.key !== 'number')) ev.state = 'partial', ev.gaps = open.map(t => t.word); }
  // "how much is an adult ticket", and a list of prices has "adult": which ticket that is stays open, but it is not nowhere
  if (ev.state === 'none' && row?.is !== 'other' && b.cells && part.kind === 'money' && ev.heads?.length && b.cells.some((c, x) => x && /\d/.test(c) && (isKind(part, c) || ev.heads.some(h => priced(h.cells[x]))))) {
    const first = part.match(b.cells[0]), seen = part.match([...ev.lines.values(), ...ev.path, ix.title].join('\n')), open = part.terms.filter((t, k) => !t.soft && !t.light && !t.byKind && seen[k] < .55); if (open.length === 1 && !open[0].name && !open[0].num && !open[0].id && !open[0].unit && part.terms.some((t, k) => first[k] >= .9 && (t.usual || !t.soft && !t.light))) { ev.state = 'partial'; ev.gaps = [open[0].word]; } }
  if (part.who && does(part, own)) { ev.score += 1; const open = part.terms.filter((t, k) => !t.soft && !t.light && Math.max(part.match([own, ...ev.path, ix.title].join('\n'))[k], doer(t.word, own) ? 1 : 0) < .55); if (ev.state === 'none' && open.length === 1 && !open[0].name && !open[0].id && !open[0].num) ev.state = 'partial', ev.gaps = open.map(t => t.word); else if (ev.state === 'none' && !open.length) ev.state = 'full', ev.gaps = []; }
  // a check in a piece of code compares versions. what the page says it needs goes before that
  if (part.kind === 'version' && b.kind === 'pre' && !b.prose && !/\b(?:code|check|script|snippet)/i.test(part.text)) ev.score -= .8;
  // "a path of 21 km leads around the lake" gives no size of the lake: the figure comes with the measure asked for, or after the thing
  if (ev.state === 'full' && !b.cells && !b.label && /(?<!\p{L})how (?:wide|large|big|long|high|tall|deep)(?: \p{L}+)? (?:is|are|was|were)(?!\p{L})|(?<!\p{L})jak (?:vysok|dlouh|širok|hlubok|velk)\p{L}+ (?:je|jsou|byl)/iu.test(part.text) && /^(?:length|either|number)$/.test(part.kind || '')) {
    const size = sizeIn(part.text), about = part.terms.map((t, k) => k).filter(k => !part.terms[k].soft && !part.terms[k].light && !part.terms[k].byKind), S = sentences(own).filter(s => isKind(part, s)), first = s => { const at = figureAt(s); return at < 0 ? s : s.slice(0, at); };
    if (about.length && S.length && !S.some(s => size >= 0 && sizeIn(s) === size || /^\W*(?:it|they|this|these|je|jsou|měří)(?!\p{L})/iu.test(s) || part.match(first(s)).some((x, k) => about.includes(k) && x >= .7)) && S.some(s => part.match(s.slice(first(s).length)).some((x, k) => about.includes(k) && x >= .7))) less('', 'the figure is told of something else'); }
  if (ev.state === 'full') { const t = turned(part.text, [b.label || '', ...ev.lines.values()].join('\n')); if (t) less('', t); }
  // in captions the time stands over what is said: "at what time is the museum mentioned"
  if (ev.state !== 'full' && SPOKEN.test(b.label || '') && /^(?:time|date|either)$/.test(part.kind || '') && MENTION.test(part.text) && part.match(own).every((x, k) => x >= .7 || part.terms[k].soft || part.terms[k].light || part.terms[k].byKind || part.terms[k].role === 'verb' || MENTION.test(part.terms[k].word))) { ev.state = 'full'; ev.gaps = []; ev.doubts = undefined; }
  // who says so in a discussion stands over the comment
  if (ev.state !== 'full' && b.by?.author && VOICE.test(part.text) && part.match(own).every((x, k) => x >= .7 || part.terms[k].soft || part.terms[k].light || part.terms[k].byKind || VOICE.test('who ' + part.terms[k].word) || /^(?:who|person|author|people)$/i.test(part.terms[k].word))) { ev.state = 'full'; ev.gaps = []; ev.doubts = undefined; }
  // "according to the infobox": what the text says elsewhere is not what it says there
  if (part.rest) { if (part.rest.at.includes(ev.at)) { less('', part.rest.says); ev.score += 1; } else less('', 'it does not tell what it rests on'); }
  if (part.boxed && !(b.cells?.length === 2 && !ev.heads?.length)) less('', 'it does not stand in a box of facts');
  if (b.option && part.kind && part.strict) less('', 'it is only one of the choices in a form');
  if (part.link && ev.state === 'full' && ![...ev.lines.keys()].some(j => ix.links.has(j))) less('a link');
  if (part.author && b.by && !b.cells) { // words of somebody else do not come along as if they belonged to it
    for (const j of [...ev.lines.keys()]) if (j !== ev.at && ix.B[j].by && ix.B[j].by.author !== part.author && b.by.author === part.author && ix.B[j].kind !== 'h') ev.lines.delete(j); if (b.by.author === part.author && !b.byline && !b.aside) ev.score += .8;
    // what stands in a comment as a quotation is somebody else's, and is not what its writer says
    if (b.by.author === part.author && b.aside === 'quote' && !/(?<!\p{L})(?:quot\p{L}*|cit\p{L}*)(?!\p{L})/iu.test(part.text)) { less('', `${part.author} only quotes it`); ev.score -= .8; } for (const j of ev.lines.keys()) if (j !== ev.at && ix.B[j].aside === 'quote' && b.aside !== 'quote') (ev.bound ||= new Map()).set(j, 'quoted'); }
  if (ev.state === 'full') { const no = proof(ix, part, ev); if (no) less('', no); }
  if (ev.state === 'full' && lent(ix, part, ev)) less('', `it is about “${b.label.slice(0, 80)}”, and the question names something else`);
  return ev;
}
// "how often do i water a fern", on the page of a shop called fern & pot: the name of the page says nothing about the entry on
// the cactus. entries of one list that all speak of the same matter are told apart by their names alone
function lent(ix, part, ev) {
  const { B } = ix, b = B[ev.at]; if (!b.label || b.cells || b.data) return false; const own = part.match(b.text), label = part.match(b.label), near = part.match(b.path.at(-1) || ''), strong = k => !part.terms[k].soft && !part.terms[k].light, ks = part.terms.map((t, k) => k).filter(strong);
  const only = ks.filter(k => /^(?:noun|name)$/.test(part.terms[k].role) && !part.terms[k].byKind && part.inTitle[k] >= .7 && Math.max(own[k], label[k], near[k], part.match(ev.path.slice(1, -1).join('\n'))[k]) < .55), shared = ks.filter(k => own[k] >= .7); if (!only.length || !shared.length || ks.some(k => label[k] >= .55)) return false;
  return B.some(x => x !== b && x.label && x.label !== b.label && x.under === b.under && !x.cells && shared.every(k => part.match(x.text)[k] >= .7) && !ks.some(k => part.match(x.label)[k] >= .55));
}
// the line for the age that was asked about says so by its figures. whatever else the question names still has to be there
function aged(ix, part, ev) {
  const row = ix?.B[ev.at]; if (!ix || ev.state === 'full' || ev.doubts?.length || !part.strict || !isKind(part, ev.lines.get(ev.at) || '') && !(row.cells && ev.heads?.length && (headUnit(part, row, ev.heads) || part.kind === 'money' && row.cells.some((c, x) => /^\W*\d[\d.,]*\W*$/.test(c) && ev.heads.some(h => priced(h.cells[x])))))) return ev; const said = part.match([...ev.lines.values(), ...ev.path, ix.title].join('\n'));
  if (!part.terms.every((t, k) => t.soft || t.light || t.byKind || said[k] >= .7)) return ev; const no = proof(ix, part, ev); return no ? { ...ev, state: 'partial', gaps: [], doubts: [no] } : { ...ev, state: 'full', gaps: [], score: ev.score + 1 };
}
// every passage worth a look for one part of the question
function tryAll(ix, part, room) {
  part.tried = []; part.rows = entries(ix.B, part.text); part.lent = undefined; part.match ||= matcher(ix, part); ease(ix, part); part.rest = rests(ix, part); if (part.rest) { for (const t of part.terms) if (part.rest.words.includes(t.key)) { t.light = t.soft = true; t.strict = false; t.weight = Math.min(t.weight, .1); } part.total = part.terms.reduce((a, t) => a + (t.soft ? 0 : t.weight), 0) || 1; part.gone = part.gone.filter(t => !t.soft); } part.spot = position(ix, part) || (part.gone.length ? null : fromBox(ix, part));
  // "not found" may be the name of a thing, and then nothing is denied
  if (part.neg) for (const x of part.rows.values()) if (x.is === 'named' && NEG.test(x.name) && !NEG.test(part.text.toLowerCase().replace(x.name.toLowerCase(), ' '))) part.neg = false;
  // a child of 12 is one of those "under 16"
  const age = ageIn(part.text), size = age === null ? sizeAsked(part.text) : null, group = age !== null ? byAge(ix.B, age) : size ? byBand(ix.B, size) : null; if (group?.size) { for (const [i, how] of group) part.rows.set(i, { is: how === 'in' ? 'named' : 'other', name: ix.B[i].cells?.find(Boolean) || ix.B[i].text }); for (const t of part.terms) if (age !== null && /^(?:child|kid|boy|girl|son|daught|person|somebody|someon|teenag|adult|toddl|ag|old|year|věk|dítě|syn|dcer|let|rok|\d+)/.test(t.key) || +t.word === age || age !== null && ageIn(t.word) === age || size && (size.words.includes(t.key) || size.words.includes(t.word.toLowerCase()) || size.words.includes(t.word.toLowerCase().replace(/\s+/g, '')) || /^(?:rid|weigh|visit|guest|passeng)/.test(t.key) || /^(?:child|kid|boy|girl|person|somebody|someon|adult|dítě|člověk|osob)/.test(t.key) && !new RegExp(`(?<!\\p{L})(?:per|each|every|an?|na)\\s+${t.word}\\W*(?:$|for|in|at)`, 'iu').test(part.text))) { t.light = true; t.num = t.strict = t.qty = t.name = false; t.weight = Math.min(t.weight, .1); } part.total = part.terms.reduce((a, t) => a + (t.soft ? 0 : t.weight), 0) || 1; part.gone = part.gone.filter(t => !t.light); }
  if (part.gone.length) part.gone = part.gone.filter(t => !ix.B.some(b => !b.hidden && dayTold(t.word, b.text)));
  // a page does not say "url" where it has one. the link itself has to stand in the passage then
  part.link = false; if (ix.links?.size) for (const t of part.terms.filter(t => !t.said && !t.df && /^(?:urls?|links?|hrefs?|hyperlinks?|downloads?|odkaz\p{L}*|stáhn\p{L}*)$/iu.test(t.word))) { t.light = true; t.soft = true; t.strict = t.name = t.id = false; t.weight = Math.min(t.weight, .1); part.link = true; } if (part.link) { part.total = part.terms.reduce((a, t) => a + (t.soft ? 0 : t.weight), 0) || 1; part.gone = part.gone.filter(t => !t.soft); }
  const names = labels(part.text); part.quoted = names; const exact = names.length ? ix.B.map((b, i) => i).filter(i => !ix.B[i].hidden && ix.B[i].kind !== 'h' && !ix.B[i].head && names.some(n => holdsLabel(n, ix.B[i].text))).sort((a, z) => (ix.B[a].text.length > 300) - (ix.B[z].text.length > 300)).slice(0, 16) : [];
  const said = /^(?:time|date|either)$/.test(part.kind || '') ? ix.B.map((b, i) => i).filter(i => !ix.B[i].hidden && !ix.B[i].edge && part.terms.some(t => !t.soft && dayTold(t.word, ix.B[i].text))).slice(0, 4) : [];
  const lead = part.who ? ix.B.map((b, i) => i).filter(i => !ix.B[i].hidden && !ix.B[i].edge && does(part, ix.B[i].text)).slice(0, 3) : [];
  part.author = authorIn(ix.B, part.text); part.hand = part.author ? null : handIn(ix.B, part.text); const theirs = part.hand ? ix.B.map((b, i) => i).filter(i => ix.B[i].hand === part.hand && !ix.B[i].handle && !ix.B[i].hidden).slice(0, 12) : part.author ? ix.B.map((b, i) => i).filter(i => ix.B[i].by?.author === part.author && !ix.B[i].byline && !ix.B[i].hidden && ix.B[i].kind !== 'h').slice(0, 12) : [];
  // the name of who wrote it may stand in no text, only on their picture
  if (part.author) { const N = new Set((part.author.match(WORD) || []).map(stem)); for (const t of part.terms) if (N.has(t.key)) part.gone = part.gone.filter(x => x !== t); }
  const facts = part.gone.length ? [] : labelled(ix, part);
  if (!part.gone.length) for (const i of new Set([...facts, ...(part.rest?.at || []), ...shortlist(ix, part), ...theirs, ...lead, ...said, ...exact, ...[...part.rows].filter(([, x]) => x.is === 'named').map(([i]) => i).slice(0, 6)])) { const ev = gather(ix, part, i, room); if (ev) { const e = aged(group?.get(i) === 'in' ? ix : null, part, related(ix, part, ev)); if (facts.includes(i)) { if (facts.length === 1 && e.state !== 'full' && !e.doubts?.length && !proof(ix, part, e)) { e.state = 'full'; e.gaps = []; } if (e.state === 'full') e.score += 1; } part.tried.push(e); } } const list = part.gone.length ? null : sections(ix, part); if (list) part.tried.push(list);
  // what stands in sight goes before the same thing out of sight, or marked as not for reading out
  part.unseen = part.tried.filter(e => ix.B[e.at].unseen && part.tried.some(v => !ix.B[v.at].unseen && RANK[v.state] >= RANK[e.state] && v.state !== 'none')); if (part.unseen.length) part.tried = part.tried.filter(e => !part.unseen.includes(e));
  return part;
}
// two things asked in one breath are usually answered in one place: march and september in the same table, a setting and its
// default under the same name. so the passages are chosen together, not one by one
function settle(ix, parts, before) {
  const { B } = ix, close = (e, f, twin, topic) => { const [a, b] = [B[e.at], B[f.at]]; return (twin ? a.table && a.table === b.table ? .45 : a.list && a.list === b.list ? .3 : 0 : 0) + (topic || twin ? (a.label && a.label === b.label ? .35 : 0) + (a.under === b.under ? .2 : 0) : 0); };
  const now = parts.map(p => p.tried.reduce((x, e) => better(e, x), null));
  for (let round = 0; round < 2; round++) parts.forEach((p, k) => { const topic = p.terms.some(t => t.topic), pull = e => Math.max(0, ...now.map((f, j) => !f || j === k || f.state === 'none' ? 0 : close(e, f, p.kind && p.kind === parts[j].kind, topic || parts[j].terms.some(t => t.topic))), before && topic ? close(e, before, false, true) : 0);
    let top = null; for (const e of p.tried) { e.pull = pull(e); if (!top || ((e.state !== 'none') - (top.state !== 'none') || worth(e) + e.pull - worth(top) - top.pull) > 0) top = e; } now[k] = top; });
  return parts.map((p, k) => result(ix, p, now[k]));
}
// nothing answered: the statement that carries most of the question, when one stands out
function closest(ix, f, room) {
  // a near miss without any figure, where a figure was asked for, has to stand up to it as well
  const bare = f.state === 'partial' && f.part.kind && f.part.strict && ![...f.ev.lines.values(), ...(f.ev.also || []).flatMap(e => [...e.lines.values()])].some(l => isKind(f.part, l));
  if (f.state !== 'none' && !bare || f.gone || f.spot || f.part.side) return f; const c = contest(ix, f.part); f.near = c.near; if (!c.winners.length && f.state === 'none') { const a = anchored(ix, f.part); if (a) c.winners = a.at, c.gaps = a.gaps, c.sure = a.sure, c.doubt = a.doubt; } if (!c.winners.length || bare && c.winners.some(i => f.ev.lines.has(i))) return f;
  const evs = c.winners.map(i => f.part.tried?.find(e => e.at === i) || gather(ix, f.part, i, room)).filter(Boolean); if (!evs.length) return f;
  if (c.sure && !proof(ix, f.part, evs[0])) { const ev = { ...evs[0], state: 'full', gaps: [], doubts: [], also: [] }; return whole(ix, { part: f.part, ...ev, ev }); }
  const said = evs.flatMap(e => [...e.lines.values()]).join('\n'), guess = f.part.terms.filter(t => t.asked && !said.includes(t.asked)).map(t => `it does not say “${t.asked}”`), [best, ...also] = evs.map(e => ({ ...e, state: 'partial', doubts: [...new Set([...(c.doubt ? [c.doubt] : e.doubts || []), ...guess])] })); best.also = bare ? [...also, f.ev] : also; return whole(ix, { part: f.part, ...best, state: 'partial', gaps: [...new Set(c.gaps)], near: c.near, ev: best });
}
// "in 1790 surveyors put it at 4,350 m, a later map at 4,180 m" is what was once found, and the table of facts on the same page
// says what it is. a passage of such reports is no plain answer, and the row with another figure goes before it
const OTHER = /(?<!\p{L})(?:length|width|depth|breadth|area|range|distance|span|diameter|height|prominence|isolation|weight|capacity|délka|šířka|hloubka|výška|plocha|průměr|rozpětí|kapacita|hmotnost)(?!\p{L})/iu;
function nowadays(ix, part, best) {
  if (best.state === 'none' || part.past || part.year || !part.strict || !/^(?:length|weight|number|money|temperature|age|bytes|percent|area)$/.test(part.kind || '')) return best; const { B } = ix, b = B[best.at]; if (b.cells || b.list || b.kind === 'pre') return best;
  const S = sentences(best.lines.get(best.at) || '').filter(s => isKind(part, s)), said = new Set(S.flatMap(s => [...figures(s)])); if (!S.length || !S.every(onceSaid)) return best;
  const rows = part.tried.filter(e => e !== best && B[e.at].cells?.length === 2 && !(e.heads || []).length && !B[e.at].data && !(OTHER.test(B[e.at].cells[0]) && !part.match(B[e.at].cells[0]).some(x => x >= .7)) && isKind(part, B[e.at].cells[1]) && ![...figures(B[e.at].cells[1])].some(x => said.has(x)));
  if (rows.length) { const e = rows.sort((x, y) => y.score - x.score)[0], hit = part.match(B[e.at].cells[0]), told = part.terms.some((t, k) => (t.want || t.byKind) && hit[k] >= .7), also = `the page also tells of other figures${b.path.at(-1) ? ` under “${b.path.at(-1).slice(0, 80)}”` : ''}`; return told && e.state === 'full' ? e : { ...e, state: 'partial', gaps: [], also: undefined, doubts: [...(e.doubts || []), `the page calls it “${B[e.at].cells[0].slice(0, 80)}”, and ${also.slice(9)}`] }; }
  return S.length > 1 && said.size > 2 ? { ...best, state: 'partial', doubts: [...(best.doubts || []), 'the page gives more than one figure, each as it was once reported'] } : best;
}
function result(ix, part, best) {
  const spot = part.spot; if (spot?.none) return { part, state: 'none', gaps: [], says: spot.none, spot: true };
  if (spot?.at >= 0) { const ev = { at: spot.at, lines: new Map(spot.show.map(j => [j, line(ix.B[j])])), side: new Set(spot.show.filter(j => !(spot.all || [spot.at]).includes(j))), cut: '', path: ix.B[spot.at].path, score: 2, covered: 1, anchor: 1, state: spot.doubt ? 'partial' : 'full', gaps: [], doubts: spot.doubt ? [spot.doubt] : [] }; return whole(ix, { part, ...ev, ev, says: spot.says, order: spot.of && { ...(spot.n ? { n: spot.n } : {}), of: spot.of } }); }
  const lim = best?.state === 'full' && !best.doubts?.length && /\d/.test(best.lines.get(best.at) || '') ? null : bounds(ix, part); if (lim) { const ev = { at: lim.at, lines: new Map(lim.show.map(j => [j, line(ix.B[j])])), side: new Set(lim.show.filter(j => j !== lim.at)), cut: '', path: ix.B[lim.at].path, score: 2, covered: 1, anchor: 1, state: lim.doubt ? 'partial' : 'full', gaps: [], doubts: lim.doubt ? [lim.doubt] : [] }; return whole(ix, { part, ...ev, ev, ...(lim.says ? { says: lim.says } : {}) }); }
  if (part.unplaced && best?.state === 'full') { best.state = 'partial'; best.doubts = [...(best.doubts || []), part.unplaced]; }
  // the document on itself: its cover goes before a sentence somewhere inside that has the same words
  const own = imprint(ix, part); if (own && !own.none) { const full = best?.state === 'full', there = full && own.show.some(j => best.lines.has(j)), about = own.ask.doc || own.ask.bare, said = full ? best.lines.get(best.at) || '' : '', same = own.text && said.includes(own.text), says = full && tells(said, own.ask);
    const title = (ix.title || '').split(/\s+[|–—-]\s+/)[0].toLowerCase(), rival = !about && there && title.length > 2 ? ix.B.findIndex((b, i) => !own.show.includes(i) && !b.hidden && b.kind !== 'h' && sentences(b.text).some(s => { const x = s.toLowerCase().indexOf(title); return x >= 0 && /(?<!\p{L})(?:by|od)\s+\p{Lu}\p{L}+/u.test(s.slice(x)); })) : -1;
    if (rival >= 0) { const e = gather(ix, part, rival, 1000) || { ...best, at: rival, lines: new Map([[rival, line(ix.B[rival])]]) }; return whole(ix, { part, ...e, state: 'partial', gaps: [], ev: { ...e, state: 'partial', doubts: ['the page also names who wrote the page itself'], also: [best] }, doubts: ['the page also names who wrote the page itself'] }); }
    if (!(there && !own.doubt || full && !there && (own.doubt || same || !about))) { const doubts = [...(own.doubt ? [own.doubt] : []), ...(says ? ['the cover says one thing and the text another'] : !about ? ['that line speaks of this document itself'] : [])], ev = { at: own.at, lines: new Map(own.show.map(j => [j, line(ix.B[j])])), side: new Set(), cut: '', path: ix.B[own.at].path, score: 2, covered: 1, anchor: 1, state: doubts.length ? 'partial' : 'full', gaps: [], doubts, ...(says ? { also: [{ ...best, also: undefined }] } : {}) }; return whole(ix, { part, ...ev, ev }); } }
  if (own?.ask?.who && best?.state === 'full' && forWhom(best.lines.get(best.at) || '')) { best.state = 'partial'; best.doubts = [...(best.doubts || []), 'it says for whom, not by whom']; }
  if (own?.none && best?.state === 'full' && own.ask.when && (own.ask.doc || own.ask.bare) && !tells(best.lines.get(best.at) || '', own.ask)) { best.state = 'partial'; best.doubts = [...(best.doubts || []), 'the document gives no date of its own, and this one stands in its text']; }
  // what follows from the page although the words are not on it
  if (!part.side && (part.gone.length || best?.state !== 'full')) { const c = covered(ix, part); if (c) { const ev = { at: c.at, lines: new Map(c.show.map(j => [j, line(ix.B[j])])), side: new Set(), cut: '', path: ix.B[c.at].path, score: 2, covered: 1, anchor: 1, state: c.doubt ? 'partial' : 'full', gaps: [], doubts: c.doubt ? [c.doubt] : [] }; return whole(ix, { part, ...ev, ev, ...(c.says ? { says: c.says } : {}) }); } }
  if (part.gone.length) return { part, state: 'none', gaps: part.gone.map(t => t.word), gone: true };
  if (!best) return { part, state: 'none', gaps: part.terms.filter(t => !t.soft && !t.near.size && !t.df).map(t => t.word) };
  const { B } = ix, near = e => e.score + (e.pull || 0); best = nowadays(ix, part, best);
  // a figure of the right kind in a sentence that names none of the things asked about is about something else
  const things = part.terms.map((t, k) => k).filter(k => !part.terms[k].soft && !part.terms[k].light && !part.terms[k].byKind && !part.terms[k].wide && part.match?.(ix.title)[k] < .7), said = (s, least) => { const h = part.match(s); return things.some(k => h[k] >= least); };
  const onIt = e => { const b = B[e.at]; return !part.kind || !part.strict || !things.length || !!b.cells || !!b.list || said([b.path.at(-1) || '', b.label || ''].join('\n'), .7) || sentences(b.text).some((s, j, S) => isKind(part, s) && (said(s, .7) || (j && said(S[j - 1], .7)))); };
  // when other passages come close, the best one is a guess: print them too, as far as they are short
  const also = []; if (best.state !== 'none' && !best.cell) { let left = CLOSE.room - total(best); const seen = new Set(best.lines.keys());
    for (const e of part.tried.sort((a, b) => near(b) - near(a))) { if (e === best || also.length >= CLOSE.more || near(e) < near(best) - CLOSE.gap || !onIt(e)) continue; if (e.state !== best.state || [...e.lines.keys()].some(j => seen.has(j)) || [...seen].some(j => B[j].text === B[e.at].text)) continue; const n = total(e); if (n > left) continue; left -= n; for (const j of e.lines.keys()) seen.add(j); also.push(e); } }
  best.also = also;
  // what one of many writes is an opinion. where another one gives another figure for the same thing, both are told
  const measure = part.kind && part.strict ? s => isKind(part, s) : /^\W*(?:what(?:['’]s|\s+(?:is|are|was|were))|jak(?:ý|á|é)\s+(?:je|byl[ao]?))\s/iu.test(part.text) ? (own => own ? s => KINDS[own](s) : null)(['money', 'duration', 'temperature', 'weight', 'length', 'percent', 'time'].find(k => KINDS[k](best.lines.get(best.at) || ''))) : null;
  // "12 for the ferry and 9 for the bus": the figure that stands with what was asked about
  const told = s => { const L = sentences(s).flatMap(x => x.split(/,\s+|;\s+|\s+(?:and|but|while|a|ale)\s+/iu)).filter(measure), n = L.map(c => part.match(c).reduce((a, h, k) => a + (h >= .55 && !part.terms[k].soft && !part.terms[k].byKind ? part.terms[k].weight : 0), 0)), top = Math.max(0, ...n); const own = top ? L.filter((c, j) => n[j] >= top - .01).join('\n') : s; return new Set([...figures(own), ...[...days(own)].map(d => 'day ' + d), ...[...months(own)].map(m => 'month ' + m)]); };
  const voice = b => b.by?.author || b.by || b.hand;
  if (best.state === 'full' && voice(B[best.at]) && !part.author && measure && !VOICE.test(part.text)) { const mine = told(best.lines.get(best.at) || ''), who = new Set([voice(B[best.at])]), more = [];
    for (let i = 0; i < B.length && more.length < 4; i++) { const b = B[i]; if (!voice(b) || who.has(voice(b)) || b.byline || b.handle || b.hidden || b.kind === 'h' || !measure(b.text) || [...told(b.text)].every(x => mine.has(x))) continue; const e = part.tried.find(e => e.at === i) || related(ix, part, gather(ix, part, i, 600) || { state: 'none', lines: new Map() }); const h = part.match(b.text), g = part.match(best.lines.get(best.at) || ''); if (e.at === undefined || e.state === 'none' && !(part.kind && part.strict && /(?<!\p{L})(?:should|recommend\p{L}*|advis\p{L}*|doporuč\p{L}*|mám|máme)(?!\p{L})/iu.test(part.text)) && !part.terms.every((t, k) => t.soft || t.light || h[k] >= g[k] - .2)) continue; who.add(voice(b)); more.push(e); }
    const unlike = [...mine].every(x => /^(?:day|month) /.test(x)) ? 'days' : 'figures'; if (more.length) return whole(ix, { part, ...best, state: 'partial', gaps: [], doubts: [`${more.length + 1} people write about it and give different ${unlike}`], ev: { ...best, state: 'partial', doubts: [`${more.length + 1} people write about it and give different ${unlike}`], also: more.map(e => ({ ...e, lines: new Map([[e.at, line(B[e.at])]]) })) } }); }
  // "what brand does he ride": the page may name one without calling it that, or tell of something else. so that is said
  if (best.state === 'full' && !best.usual?.length) { const text = [...best.lines.values(), ...best.path, ix.title].join('\n'), h = part.match(text), un = part.terms.filter((t, k) => t.opt === 'sort' && t.want && !t.soft && !t.light && !t.byKind && !t.df && !t.said && h[k] < .55); if (un.length && !part.kind) best.usual = un.map(t => t.word); }
  // "you should sand it first", and somebody else: "never sand it". a yes is not settled while another one says no
  if (best.state === 'full' && voice(B[best.at]) && !part.author && !measure && !VOICE.test(part.text) && /^\W*(?:do|does|did|is|are|was|were|can|could|may|should|must|will|has|have|je|jsou|lze|můžu|mám|musím|smí\p{L}*)(?!\p{L})/iu.test(part.text)) {
    const own = best.lines.get(best.at) || '', no = NEG.test(own), g = part.match(own), hard = part.terms.map((t, k) => k).filter(k => !part.terms[k].soft && !part.terms[k].light && g[k] >= .7 && !/^(?:adverb|adj)/.test(part.terms[k].role || '')), more = [];
    if (hard.length > 1) B.forEach((b, i) => { if (!voice(b) || voice(b) === voice(B[best.at]) || b.byline || b.handle || b.hidden || b.kind === 'h' || more.length > 3) return; const s = sentences(b.text).find(s => { const h = part.match(s), n = hard.filter(k => h[k] >= .7).length; return NEG.test(s) !== no && n >= 2 && n >= hard.length - 1; }); if (s) more.push(i); });
    if (more.length) { const doubts = ['people who write about it do not agree']; return whole(ix, { part, ...best, state: 'partial', gaps: [], doubts, ev: { ...best, state: 'partial', doubts, also: more.map(i => ({ ...best, at: i, path: B[i].path, lines: new Map([[i, line(B[i])]]), also: undefined })) } }); } }
  // "what should i use": one says epoxy, and another one polyurethane, or not epoxy. what one of them says is no answer by itself
  if (best.state === 'full' && voice(B[best.at]) && !part.author && !measure && !VOICE.test(part.text) && ASKS_ADVICE.test(part.text)) {
    const of = s => { const L = sentences(s).filter(x => ADVICE.test(x)); return L.length ? { no: L.some(x => NEG.test(x) || /(?<!\p{L})(?:avoid|never|stay away|instead of)(?!\p{L})/iu.test(x)), what: new Set(L.flatMap(x => (x.match(WORD) || []).filter(w => w.length > 2 && !ADVICE.test(w) && !SAID.test(w) && part.match(w).every(h => h < .55)).map(stem))) } : null; }, mine = of(best.lines.get(best.at) || ''), who = new Set([voice(B[best.at])]), more = [];
    if (mine) for (let i = 0; i < B.length && more.length < 4; i++) { const b = B[i]; if (!voice(b) || who.has(voice(b)) || b.byline || b.handle || b.hidden || b.kind === 'h') continue; const his = of(b.text), h = part.match(b.text), g = part.match(best.lines.get(best.at) || ''); if (!his || !part.terms.some((t, k) => !t.soft && !t.light && !t.verb && h[k] >= .7) || !part.terms.every((t, k) => t.soft || t.light || t.verb || t.role === 'verb' || ADVICE.test(t.word) || h[k] >= g[k] - .2)) continue; if (his.no === mine.no && (!his.what.size || !mine.what.size || [...his.what].some(w => mine.what.has(w)))) continue; who.add(voice(b)); more.push(i); }
    if (more.length) { const doubts = [`${more.length + 1} people advise on it, and not the same`]; return whole(ix, { part, ...best, state: 'partial', gaps: [], doubts, ev: { ...best, state: 'partial', doubts, also: more.map(i => ({ ...best, at: i, path: B[i].path, lines: new Map([[i, line(B[i])]]), also: undefined })) } }); } }
  // "a new gasket fixed it", and somebody else: "the gasket did not help here"
  if (best.state === 'full' && voice(B[best.at]) && !part.author && !measure && !VOICE.test(part.text) && !part.kind && /(?<!\p{L})(?:fix\p{L}*|solve\p{L}*|repair\p{L}*|cure\p{L}*|stop\p{L}*|help\p{L}*|get rid|remove|oprav\p{L}*|vyřeš\p{L}*)(?!\p{L})/iu.test(part.text)) {
    const own = best.lines.get(best.at) || '', key = t => new Set((t.match(WORD) || []).filter(w => w.length > 3 && !SAID.test(w) && !DID.test(w)).map(stem)), mine = key(own), said = DID_NOT.test(own), more = []; B.forEach((b, i) => { if (more.length > 2 || !voice(b) || voice(b) === voice(B[best.at]) || b.byline || b.handle || b.hidden || b.kind === 'h') return; if (sentences(b.text).some(s => DID_NOT.test(s) !== said && (DID_NOT.test(s) || DID.test(s)) && [...key(s)].some(w => mine.has(w)))) more.push(i); });
    if (more.length) { const doubts = ['what helped one of them did not help another']; return whole(ix, { part, ...best, state: 'partial', gaps: [], doubts, ev: { ...best, state: 'partial', doubts, also: more.map(i => ({ ...best, at: i, path: B[i].path, lines: new Map([[i, line(B[i])]]), also: undefined })) } }); } }
  return whole(ix, { part, ...best, ev: best });
}
const DID = /(?<!\p{L})(?:help\p{L}*|work(?:s|ed)?|fix\p{L}*|solv\p{L}*|cured?|pomoh\p{L}*|funguj\p{L}*)(?!\p{L})/iu, DID_NOT = /(?<!\p{L})(?:(?:did|does|do|has|have)(?:\s+not|n['’]t)\s+(?:\p{L}+\s+)?(?:help|work|fix|solve|cure)\p{L}*|no (?:help|luck|use|difference)|made no difference|never (?:helped|worked)|nepomoh\p{L}*|nefunguj\p{L}*)(?!\p{L})/iu;
const ASKS_ADVICE = /(?<!\p{L})(?:should|recommend\p{L}*|suggest\p{L}*|advis\p{L}*|best|better|good|ought|prefer\p{L}*|worth|doporuč\p{L}*|nejlepší|lepší|mám|máme)(?!\p{L})/iu, ADVICE = /(?<!\p{L})(?:recommend\p{L}*|suggest\p{L}*|advis\p{L}*|use|used|using|try|go|went|stick|prefer\p{L}*|best|better|should|would|avoid|buy|bought|get|take|choose|pick|swear|works?|worked|doporuč\p{L}*|použ\p{L}*|zkus\p{L}*|vyzkouš\p{L}*|lepší|nejlepší)(?!\p{L})/iu, SAID = /^(?:the|and|for|with|too|also|very|just|really|you|your|that|this|not|never|always|only|was|were|have|has|had|been|well|fine|great|good|much|more|most|any|all|but|than|don.t|did|does|can|will|i.d|i.ve|it.s|years?|times?|definitely|personally)$/iu;
// a statement is never printed without what the page says to correct, limit or explain it. when that is more than fits, the
// answer is not a full one
function whole(ix, f) {
  if (!f.ev || f.state === 'none') return f; const { B } = ix; let left = 2400, lost = 0, maybe = '';
  for (const e of [f.ev, ...(f.ev.also || [])]) { e.bound = new Map(e.bound || []); for (const j of [...e.lines.keys()]) if (!B[j].head && B[j].kind !== 'h') for (let { at, how } of belongings(B, j)) { if (how === 'perhaps') { how = 'unit'; maybe = `what its prices are in is said only under “${B[B[at].under]?.text}”`; } if (e.lines.has(at)) { if (!e.bound.has(at) && at !== e.at) e.bound.set(at, how); if (e.lines.get(at).length >= B[at].text.length) continue; } const t = line(B[at]); if (t.length > left) { lost++; continue; } left -= t.length; e.lines.set(at, t); e.bound.set(at, how); } }
  if (lost && f.state === 'full') return { ...f, state: 'partial', gaps: [...f.gaps, 'what else the page says to limit it'] };
  if (maybe && f.state === 'full') return { ...f, state: 'partial', doubts: [...(f.doubts || []), maybe] };
  return f;
}
// where a name and a longer one are both asked for, the longer one does not stand for the other
const meant = (ix, x, e) => { if (!x.name) return true; let t = [...e.lines.values(), ...e.path, ix.title].join('\n').toLowerCase(); for (const n of x.name.longer) t = t.replaceAll(n, ' '); return holdsLabel(x.name.name, t); };
// "the bronze and silver plans": a passage about one of them is half an answer, and each may stand in a place of its own
function solve(ix, group, room, before) {
  for (const p of group) tryAll(ix, p, room);
  const found = settle(ix, group, before); if (!group.some(p => p.each)) return found;
  return found.flatMap(f => {
    const p = f.part; if (!p.each) return [f]; const value = p.kind && p.strict;
    for (const x of p.each) { tryAll(ix, x, room); for (const e of x.tried) if (!meant(ix, x, e)) { e.state = 'none'; e.score -= 1; } }
    const sure = value && !f.cell ? settle(ix, p.each, before) : null; if (sure?.every(x => x.state === 'full' && x.cell)) return sure;
    // "pro and pro max": a passage on the longer name has the words of both, and tells of one
    if (f.state === 'full' && (!value && !p.nested || ix.B.some(b => b.low.includes(p.phrase)) || p.each.every(x => { const e = gather(ix, x, f.at, room); return e && meant(ix, x, e) && related(ix, x, e).state === 'full'; }))) return [f];
    const apart = settle(ix, p.each, before), n = apart.filter(x => x.state === 'full').length;
    // one of them answered and the other one not is half an answer, not none
    return n === apart.length || (n && (value || p.nested)) || (n && f.state === 'none') || (n && p.gone.length) ? apart : [f];
  });
}

// a comparison needs a table or sentence with both sides, or a description of each
function compare(ix, [p, q], room) {
  const { B } = ix; if (p.gone.length || q.gone.length) return [p, q].map(x => ({ part: x, state: 'none', gaps: x.gone.map(t => t.word), gone: x.gone.length > 0 }));
  // "of Kiwi": a side described for some other product says nothing here
  const about = (x, i) => x.terms.filter(t => t.about).every(t => [B[i].text, B[i].label || '', ...B[i].path, ix.title].some(s => find(t, ix.wordSet(s), s.toLowerCase(), s) > .6));
  const on = x => { const m = matcher(ix, x); x.match = m; x.own = null; return B.map((b, i) => i).filter(i => { const text = [B[i].text, B[i].label || '', B[i].path.at(-1) || ''].join('\n'); return about(x, i) && x.side.every(t => find(t, ix.wordSet(text), text.toLowerCase(), text)); }); };
  const tops = [p, q].map(x => on(x).slice(0, 800).map(i => describe(ix, x, i, room)).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, 24)), few = tops.map(t => t.slice(0, 8));
  const heads = B.filter(b => b.kind === 'tr' && [p, q].every(x => b.cells.some(c => c.length < 80 && x.side.every(t => find(t, ix.wordSet(c), c.toLowerCase(), c)))));
  // "the difference in price": the table about prices, not the one about colours
  const dims = p.terms.filter(t => t.dim), hit = (t, text) => find(t, ix.wordSet(text), text.toLowerCase(), text) >= .7, meets = (text, value = text) => dims.every(t => hit(t, text) || (t.kind && KINDS[t.kind](value))), tableOf = b => B.filter(x => x.table === b.table);
  const onTopic = b => { if (!dims.length) return true; const rows = tableOf(b); return meets([...rows.filter(x => x.head || x === rows[0]).map(x => x.text), ...(heads.includes(b) ? rows.map(x => x.cells[0]) : []), b.path.at(-1) || ''].join('\n'), rows.map(x => x.text).join('\n')); };
  // last year's table is not the current one, wherever it stands on the page
  const asks = p.text + ' ' + q.text, past = STALE.test(asks) || p.past, over_ = b => [...b.path.slice(-3), (t => t.length > 90 ? '' : t)(B.find(x => x.of === (b.root || b.table))?.text || '')].find(t => STALE.test(t)), pick = (L, of = x => x) => (past && STALE.test(asks) ? L.find(x => over_(of(x))) : L.find(x => !over_(of(x)))) || L[0];
  const h = pick(heads.filter(onTopic)); let table = null;
  const pairs = h ? [] : [...new Set(B.filter(b => b.kind === 'tr').map(b => b.table))].map(id => [p, q].map(x => B.findIndex(b => b.table === id && !b.head && b.cells[0]?.length < 80 && x.side.every(t => find(t, ix.wordSet(b.cells[0]), b.cells[0].toLowerCase(), b.cells[0]))))).filter(c => c.every(i => i >= 0));
  const at = h ? [B.indexOf(h)] : pick(pairs.filter(c => onTopic(B[c[0]])), c => B[c[0]]) || [p, q].map(x => B.findIndex(b => b.kind === 'tr' && !b.head && b.cells[0]?.length < 80 && x.side.every(t => find(t, ix.wordSet(b.cells[0]), b.cells[0].toLowerCase(), b.cells[0]))));
  if (at.every(i => i >= 0) && (h || B[at[0]].table === B[at[1]].table) && onTopic(B[at[0]])) {
    const id = B[at[0]].table, rows = B.map((b, i) => i).filter(i => B[i].table === id), keep = h ? rows : rows.filter(i => B[i].head || at.includes(i) || i === rows[0]), lines = new Map(); let left = Math.max(room, 2200), cut = '';
    for (const i of keep) { left -= B[i].text.length + 1; if (left < 0) { cut = `${keep.length - keep.indexOf(i)} more rows`; break; } lines.set(i, B[i].text); }
    table = { at: at[0], lines, side: new Set(), cut, path: B[at[0]].path, gaps: [], usual: [], state: cut ? 'partial' : 'full', score: 1.5, doubts: [] };
    // the difference in price needs both prices
    const over = rows.filter(i => B[i].head || i === rows[0]).map(i => B[i].cells), none = v => vacant(v, true), wantCol = over[0].map((_, x) => x).filter(x => x > 0 && dims.some(t => over.some(c => hit(t, c[x] || ''))));
    const lost = h ? rows.filter(i => dims.some(t => hit(t, B[i].cells[0] || ''))).some(i => [p, q].some(x => { const c = h.cells.findIndex(c => c.length < 80 && x.side.every(t => find(t, ix.wordSet(c), c.toLowerCase(), c))); return c >= 0 && none(B[i].cells[c]); })) : at.some(i => wantCol.some(x => none(B[i].cells[x])) || B[i].cells.slice(1).every(none));
    const gone = !past && over_(B[at[0]]); if (gone) table.state = 'partial', table.doubts.push(`it stands under “${gone.slice(0, 120)}”`);
    const label = B.find(b => b.of === (B[at[0]].root || id))?.text; if (lost) table.state = 'partial', table.doubts.push('a cell that is needed is left empty'); if (label && MOCK.test(label.length > 90 ? label.replace(new RegExp(STALE.source, 'giu'), ' ') : label) && !MOCK.test(p.text + q.text)) table.state = 'partial', table.doubts.push(`the table is headed “${label.slice(0, 120)}”`);
  }
  const both = tops[0].find(e => e.contrast && e.state === 'full' && tops[1].some(f => f.at === e.at && f.state === 'full'));
  if (table && !(both && table.cut)) return [p, q].map(x => whole(ix, { part: x, ...table, ev: table }));
  // the best pair talks about the same thing: what one does with a collision, what the other does with it
  let pair = null; const words = new Map(), w = e => { let s = words.get(e); if (!s) words.set(e, s = content([...e.lines.values()].join(' '))); return s; };
  const names = new Set([...p.side, ...q.side].map(t => t.key));
  for (const a of few[0]) for (const b of few[1]) { let n = 0; for (const s of w(a)) if (w(b).has(s) && !names.has(s)) n++; const same = a.at !== b.at && n > 2 && n >= (Math.min(w(a).size, w(b).size) - 2) * .8; /* word for word the same about both is no difference */ const v = a.score + b.score + (same ? -.5 : Math.min(.4, n * .08)) + (a.at === b.at ? (a.contrast ? .3 : -.2) : 0); if (!pair || v > pair.v) pair = { a, b, v }; }
  // sides told apart only in other respects leave the question open
  const lacks = dims.length && pair && !meets([...pair.a.lines.values(), ...pair.b.lines.values(), pair.a.path.at(-1) || '', pair.b.path.at(-1) || ''].join('\n')) ? dims.map(t => t.word) : [];
  // what sets two things apart is said in the same words about both, so the pair that shares most is printed as well
  if (pair && !dims.length) { let twin = null; for (const a of tops[0]) for (const b of tops[1]) { if ([pair.a.at, pair.b.at].some(i => i === a.at || i === b.at) || a.at === b.at || a.score < .5 || b.score < .5) continue; let n = 0; for (const s of w(a)) if (w(b).has(s) && !names.has(s)) n++; const v = n + a.score + b.score; if (n > 2 && n < (Math.min(w(a).size, w(b).size) - 2) * .8 && total(a) + total(b) < 900 && (!twin || v > twin.v)) twin = { a, b, v }; } if (twin) { pair.a.also = [twin.a]; pair.b.also = [twin.b]; } }
  return [p, q].map((x, k) => whole(ix, sideOf(x, k)));
  function sideOf(x, k) { const e = pair ? [pair.a, pair.b][k] : tops[k][0]; if (!e) return { part: x, state: 'none', gaps: [x.sideName] };
    // the opening paragraph of a section says what the thing is; keep it when it is short
    const first = B[e.at].under + 1; if (x.side.every(t => find(t, ix.wordSet(e.path.at(-1) || ''), (e.path.at(-1) || '').toLowerCase(), e.path.at(-1) || '')) && first < e.at && B[first].kind === 'p' && !B[first].table && B[first].text.length < 480 && B[first].text.length > 60) e.lines.set(first, B[first].text);
    return { part: x, ...e, ev: e, ...(lacks.length ? { state: 'partial', gaps: lacks } : {}) }; }
}

// "which quotes are listed": when the page keeps a plain list in its data and nothing in its text, give the list
function dataList(doc, parts, room) {
  if (!parts.every(p => p.lists)) return null;
  let best = null; const split = s => s.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[._]/g, ' ').match(WORD)?.map(stem) || [];
  for (const t of doc.data) {
    if (t.kind !== 'data' || t.rows.length < 3) continue;
    const cols = t.keys.filter(k => !/(^|[._])(id|slug|url|href|link|src|image|icon)s?$|_link$|Id$|Url$/i.test(k)); if (!cols.length) continue;
    const inCols = new Set(cols.flatMap(split)), around = new Set([...inCols, ...split(t.name || ''), ...split(doc.title || '')]);
    const terms = parts.flatMap(p => p.terms).filter(x => !x.soft && !/^(first|list|avail)/.test(x.key)); if (!terms.length || !terms.every(x => around.has(x.key)) || !terms.some(x => inCols.has(x.key))) continue;
    const len = k => t.rows.reduce((a, r) => a + (r[k]?.length || 0), 0), longest = cols.reduce((a, k) => len(k) > len(a) ? k : a);
    if (!best || t.rows.length > best.t.rows.length) best = { t, cols: cols.filter(k => k === longest || split(k).some(w => terms.some(x => x.key === w))) };
  }
  if (!best) return null;
  const lines = best.t.rows.map(r => best.cols.map(c => r[c] ?? '').join(' | ')); let n = lines.length, len = lines.reduce((a, l) => a + l.length + 1, 0);
  while (n > 3 && len > Math.max(room, 3000)) len -= lines[--n].length + 1;
  const left = n < lines.length ? `${lines.length - n} more rows` : '', all = [best.cols.join(' | '), ...lines.slice(0, n)];
  return { exit: left ? 3 : 0, status: left ? 'partial' : 'answered', units: parts.map(p => ({ part: p.text, state: left ? 'partial' : 'full', missing: [], why: [], unsaid: [], cut: left, passages: [{ place: ['page data'], lines: all.map(text => ({ from: 'page data', role: 'answer', text, cut: false })) }] })), text: `${doc.title} (${lines.length} rows of page data)\n${best.cols.join(' | ')}\n${lines.slice(0, n).join('\n')}${n < lines.length ? `\n[PARTIAL: ${lines.length - n} more rows, --more]` : ''}` };
}


// all: evidence for a program. the size of a printed answer is no limit there
const RANKED = /(?<!\p{L})(?:very )?(?:first|last|earliest|latest|první|poslední)(?!\p{L})/iu;
const DIRECTION = /(?<!\p{L})(to|from|do|z|ze)\s+(?:the\s+|our\s+)?(\p{L}[\p{L}\d'’-]*)/giu, BACK = /^(?:from|z|ze)$/i;
// the sections that lead the other way than the question does: "To the airport" when it asks about "from the airport"
function theOtherWay(B, question) {
  const ways = s => [...s.matchAll(DIRECTION)].map(m => ({ back: BACK.test(m[1]), to: stem(m[2]), said: m[0] })), asked = ways(question); if (!asked.length || !B.some(b => b.kind === 'h')) return null;
  for (const a of asked) { if (asked.some(x => x.to === a.to && x.back !== a.back)) continue; const way = h => { const L = ways(h).filter(x => x.to === a.to); return L.length && L.every(x => x.back === L[0].back) ? L[0] : null; }, H = B.filter(b => b.kind === 'h').map(b => way(b.text)).filter(Boolean), other = H.find(x => x.back !== a.back); if (!other || !H.some(x => x.back === a.back)) continue;
    const at = new Set(); B.forEach((b, i) => { const last = [...b.path, ...(b.kind === 'h' ? [b.text] : [])].map(way).filter(Boolean).at(-1); if (last && last.back !== a.back) at.add(i); }); if (at.size && at.size < B.length) return { at, asked: a.said.toLowerCase(), told: other.said.toLowerCase() }; }
  return null;
}
// nothing for that very day or month: what the page gives in general, with what it adds for that time. and the same thing by its other name
const NAMES_OF = [['UK', 'United Kingdom'], ['US', 'United States'], ['USA', 'United States'], ['EU', 'European Union'], ['Christmas Day', '25 December'], ['Christmas Eve', '24 December'], ['Boxing Day', '26 December'], ['New Year’s Day', '1 January'], ['New Year’s Eve', '31 December']];
function again(doc, question, o) {
  const r = once(doc, question, o); if (r.exit !== 1 || o.asked) return r; const text = doc.blocks.map(b => b.text).join('\n');
  for (const p of NAMES_OF) for (const [a, b] of [p, [...p].reverse()]) { const re = s => new RegExp(`(?<![\\p{L}\\d])${s.replace(/’/g, '[’\']')}(?![\\p{L}\\d])`, 'u'); if (!re(a).test(question) || re(a).test(text) || !re(b).test(text)) continue; const n = once(doc, question.replace(re(a), b), o); if (n.exit !== 1) return n; }
  // "the refund policy" is what the page says of refunds, and seldom under that word
  const rule = /^\W*what(?:['’]s| is| are)\s+(?:the|your|their)\s+(\p{L}{4,})\s+(?:policy|policies|rules?)\W*$/iu.exec(question)?.[1]; if (rule) { const n = once(doc, `Is a ${rule} possible?`, { ...o, asked: question }); return n.exit === 1 ? r : unsure({ ...n, units: n.units.map((u, i) => r.units[i] && n.units.length === r.units.length ? { ...u, part: r.units[i].part } : u) }, `it is what the page says of “${rule}”, and it may say more`); }
  const W = [...question.matchAll(/\p{L}+/gu)].filter(m => days(m[0]).size === 1 || months(m[0]).size === 1); if (W.length !== 1 || /\d{1,2}(?:st|nd|rd|th|\.)?\s*(?:of\s+)?$|^$/.test(question.slice(0, W[0].index)) || /^\s*\d/.test(question.slice(W[0].index + W[0][0].length))) return r;
  const w = W[0][0], bare = question.replace(new RegExp(`\\s(?:(?:on|in|at|during|am|im|en|v|ve|o)\\s+)?(?:(?:an?|the|every)\\s+)?${w}(?!\\p{L})`, 'u'), ''); if (bare === question) return r; const n = once(doc, bare, { ...o, asked: question }), L = n.units.flatMap(u => u.passages).flatMap(p => p.lines).filter(l => l.role === 'answer');
  // a list by days or months that leaves this one out has said nothing of it
  const of = days(w).size ? days : months; if (doc.blocks.filter(b => b.kind !== 'h' && !b.hidden && b.text.length < 200 && /\d/.test(b.text) && (d => d && d < 7)(of(b.cells ? b.cells[0] || '' : b.label || b.text.split(/[:\d]/)[0]).size)).length > 1) return r;
  // what is told of another day or month stands beside it, and never alone
  const tied = l => { const d = days(l.text).size; return d && d < 7 || months(l.text).size > 0; }; if (n.exit === 1 || L.every(tied)) return r; for (const l of L) if (tied(l)) l.role = 'qualified'; const adds = n.units.flatMap(u => u.passages).flatMap(p => p.lines).some(l => l.role === 'qualified' && [...(days(w).size ? days(w) : months(w))].some(x => (days(w).size ? days : span)(l.text).has(x))); return unsure(n, adds ? `it is what the page gives in general, with a line that changes it for ${w}` : `it is what the page gives in general, and it says nothing of its own for ${w}`);
}
// a timetable does not say which of its times is the first. that is no reason to say that it has none
function ranked(doc, question, o) {
  const r = again(doc, question, o), m = r.exit === 1 && /^\W*(?:when|what time|at what time|kdy|v kolik)(?!\p{L})/iu.test(question) && RANKED.exec(question); if (!m) return r;
  const all = once(doc, question.replace(RANKED, ' ').replace(/\s+/g, ' '), o); return all.exit !== 0 || (all.text.match(/(?<![\d:.])\d{1,2}[:.]\d\d(?![\d:.])/g) || []).length < 2 ? r : unsure({ ...all, units: all.units.map((u, i) => all.units.length === r.units.length ? { ...u, part: r.units[i].part } : u) }, `the page does not say which is the “${m[0].trim()}”. look at all the times, there may be more of them around it`);
}
const unsure = (r, why) => r.exit === 1 ? r : { ...r, exit: 3, status: r.exit === 3 ? r.status : 'uncertain', text: r.text + `\n[UNCERTAIN: ${why}]`, units: r.units.map(u => u.state === 'none' ? u : { ...u, state: 'partial', why: [...u.why, why] }) };
// a question about one place of the page: that place, and what the page says elsewhere to limit it. the answer of the whole page
// is given when the place has none, but not as if it stood there
export function answer(doc, question, { scope, lost, ...o } = {}) {
  question = respelled(question, (doc.page || doc.blocks).map(b => b.text).join('\n'));
  if (lost) return unsure(once(doc, question, o), 'the link names a place that this page does not have, so this is from anywhere on it');
  if (!scope) {
    // "from the airport", on a page with a section for the way there and one for the way back
    const aside = theOtherWay(doc.blocks, question); if (aside) { const near = ranked({ ...doc, blocks: arrange(doc.blocks, (b, i) => !aside.at.has(i)) }, question, o); return near.exit !== 1 ? near : unsure(once(doc, question, o), `it is about the way ${aside.told}, and not ${aside.asked}`); }
    return ranked(doc, question, o);
  }
  // whoever points at a place knows what it is about: the headings above it are said of every line in it
  const all = index({ ...doc, blocks: doc.page.map(b => ({ ...b })) }).B, inside = new Set(scope), beside = new Set(scope.flatMap(i => belongings(all, i).map(x => x.at)).filter(i => !inside.has(i)));
  const near = once({ ...doc, desc: '', data: [], media: (doc.media || []).filter(m => inside.has(m.at)), blocks: arrange(doc.page, (b, i) => inside.has(i) || beside.has(i)).map(b => beside.has(b.id) ? { ...b, beside: true } : b.kind === 'h' || b.label || !b.path.length ? b : { ...b, label: b.path.join(' > ') }) }, question, o);
  if (near.exit === 0 && borrowed(near, question)) return { ...unsure(near, 'what was asked about stands only in a heading further up, and this names something else'), scope: 'section' };
  if (near.exit !== 1) return { ...near, scope: 'section' }; const far = once(doc, question, o); return { ...unsure(far, 'it stands outside the part of the page that was asked about'), scope: far.exit === 1 ? 'section' : 'page' };
}
// "the kennel is £5" under day tickets > dogs: the headings above lend a line their words, but not when it has a subject of its own
function borrowed(r, question) {
  const of = s => new Set((s.match(WORD) || []).map(stem)), asked = of(question);
  return r.units.some(u => u.passages.some(p => { const l = p.lines.find(l => l.role === 'answer'); if (!l) return false; const here = of(l.text + '\n' + (p.place.at(-1) || '')), up = of(p.place.slice(0, -1).join('\n')); if (![...asked].some(w => up.has(w) && !here.has(w))) return false;
    const S = sentences(l.text), told = S.filter(s => /\d/.test(s)); return !(told.length ? told : S).some(s => { const x = subject(s); return !x || /^\d/.test(x) || leans(s) || asked.has(stem(x)) || of(p.place.at(-1) || '').has(stem(x)); }); }));
}
// a line that nobody sees is no plain answer. beside one that is seen it is shown for what it is where it says something else, and only then
const NOTES = { 'aria-hidden': 'marked aria-hidden, so kept from screen readers; it may be on show or not', 'named hidden': 'under a name for hidden things, and the style sheet that would tell was not read; it may be on show or not' }, saidOf = why => NOTES[why] || `${why}, so it is not seen`;
function outOfSight(ix, f) {
  const { B } = ix, { part } = f, b = B[f.ev.at], own = f.ev.lines.get(f.ev.at) || ''; if (b.unseen) { if (NOTES[b.unseen]) f.remark = `the answer stands in a part of the page that is ${saidOf(b.unseen)}`; else { f.state = 'partial'; f.gaps ||= []; f.doubts = [...(f.doubts || []), `it is ${saidOf(b.unseen)}`]; f.ev = { ...f.ev, state: 'partial', doubts: f.doubts }; } return; }
  const mine = figures(own), L = [...new Set([...(part.unseen || []).filter(e => e.state === 'full').map(e => e.at), ...[...f.ev.lines.keys()].filter(j => B[j].unseen && B[j].kind !== 'h')])].filter(j => part.kind ? isKind(part, B[j].text) && [...figures(B[j].text)].some(x => !mine.has(x)) : f.ev.lines.has(j)); if (!L.length) return;
  for (const j of L.slice(0, 2)) { f.ev.lines.set(j, f.ev.lines.get(j) || line(B[j])); f.ev.answers?.delete(j); (f.ev.bound ||= new Map()).set(j, 'context'); } const aria = L.some(j => NOTES[B[j].unseen]); f.ev.also = (f.ev.also || []).filter(e => !L.includes(e.at));
  if (aria && part.kind && f.state === 'full') { f.state = 'partial'; f.gaps = []; f.doubts = ['another line says something else. that one is ' + NOTES[B[L.find(j => NOTES[B[j].unseen])].unseen]]; f.ev = { ...f.ev, state: 'partial', doubts: f.doubts }; } else f.remark = `“${B[L[0]].text.slice(0, 60)}” is ${saidOf(B[L[0]].unseen)}`;
}
function once(doc, question, { more, all, cap, max, asked } = {}) {
  const room = more ? 3000 : 1000, lang = langOf(question);
  // the list as it was given stays as it is: others count their lines in it by place
  if (doc.desc && !doc.blocks.some(b => b.text === doc.desc)) doc.blocks = [{ kind: 'p', text: doc.desc, path: [], main: true }, ...doc.blocks];
  let ix, found, gross = 0;
  const run = () => {
    ix = index(doc); ix.links = new Set((doc.links || []).filter(l => l.label && l.href).map(l => l.at)); ix.has = (t, text) => find(t, ix.wordSet(text), text.toLowerCase(), text) > .6;
    const parts = parseQuestion(question); for (const p of parts) for (const x of [p, ...(p.each || [])]) weigh(ix, x, lang); found = [];
    for (let k = 0; k < parts.length; k++) if (parts[k].side) { const own = p => p.side.map(t => p.terms.find(x => x.key === t.key)), [a, b] = [own(parts[k]), own(parts[k + 1])]; Object.assign(parts[k], { side: a, other: b }); Object.assign(parts[k + 1], { side: b, other: a }); found.push(...compare(ix, [parts[k], parts[k + 1]], room)); k++; } else { let z = k; while (parts[z + 1] && !parts[z + 1].side) z++; found.push(...solve(ix, parts.slice(k, z + 1), room, found.at(-1)?.ev)); k = z; }
    gross = found.reduce((a, x) => a + RANK[x.state], 0);
    // what nobody sees on the page may be left over, or meant for later. it is shown for what it is, and never settles a question
    for (const f of found) if (f.ev && f.state !== 'none') { const why = [...new Set([...f.ev.lines.keys()].map(j => ix.B[j].hidden).filter(Boolean))]; if (why.length) { f.state = 'partial'; f.doubts = [...new Set([...(f.doubts || []), `it is hidden on the page (${why.join(', ')})`])]; } }
    return parts;
  };
  // what the page keeps out of sight, the inside of a template, is read when nothing in sight answers
  const given = doc.blocks, hid = given.some(b => b.hidden); if (hid) doc.blocks = arrange(given, b => !b.hidden);
  let parts = run(); const rate = f => f.reduce((a, x) => a + RANK[x.state], 0), full = () => found.every(f => f.state === 'full');
  // then what its pictures are described with
  let all_ = given; { const extra = pictures(doc, doc.blocks); if (extra.size) { const before = { found, parts, ix, blocks: doc.blocks }; doc.blocks = arrange(doc.blocks, () => true, extra); const p2 = run(); if (rate(found) > rate(before.found) || (rate(found) === rate(before.found) && found.some((f, k) => ix.B[f.ev?.at]?.picture >= 0 && before.found[k]?.ev && f.score > before.found[k].score + .1))) { parts = p2; if (hid) all_ = arrange(given, () => true, pictures(doc, given)); } else { ({ found, ix } = before); parts = before.parts; doc.blocks = before.blocks; } } }
  if (hid) { const seen = doc.blocks, before = { found, parts, ix }; doc.blocks = all_; const near = f => f.state === 'partial' && f.part.kind && !f.gaps.some(g => f.part.terms.some(t => t.word === g)) && [...f.ev.lines.values()].some(l => (f.part.of || [f.part.kind]).some(k => KINDS[k]?.(l))), sum = f => f.reduce((a, x) => a + RANK[x.state], 0);
    let p2 = null, ahead = false; if (!found.every(f => f.state === 'full') && !found.some(near)) { p2 = run(); ahead = gross > sum(before.found); }
    if (p2 && ahead) parts = p2; else { ({ found, ix } = before); parts = before.parts; doc.blocks = seen; } }
  if (!found.every(f => f.state === 'full')) {
    const list = dataList(doc, parts, more ? 12000 : 3000); if (list) return { found: true, ...list, debug: { data: true } };
    // text that only exists in the page's scripts is read after its visible text, never before it
    const extra = dataBlocks(doc); if (extra.length) { const before = { found, parts, ix }, blocks = doc.blocks; doc.blocks = [...blocks, ...extra]; const p2 = run(); const sum = f => f.reduce((a, x) => a + RANK[x.state], 0); if (sum(found) <= sum(before.found)) { ({ found, ix } = before); parts = before.parts; doc.blocks = blocks; } else parts = p2; }
  }
  found = found.map(f => closest(ix, f, room));
  // names with their versions, line by line. what the page says at length elsewhere is not needed beside them
  if (!parts.some(p => p.side) && !found.some(f => f.part.spot || f.cell)) { for (const p of parts) p.match ||= matcher(ix, p); const v = versions(ix, parts, question); if (v) { const size = [...v.show].reduce((a, [j, t]) => a + (t ?? ix.B[j].text).length, 0), now = found.filter(f => f.ev).flatMap(f => [f.ev, ...(f.ev.also || [])]).reduce((a, e) => a + total(e), 0), full = found.length && found.every(f => f.state === 'full');
      if (!full || !v.doubts.length && (now > size * 1.3 || !v.at.every(i => found.some(f => [f.ev, ...(f.ev.also || [])].some(e => e.lines.has(i)))))) { const at = v.at[0], ev = { at, lines: new Map([...v.show].map(([j, t]) => [j, t ?? line(ix.B[j])])), side: new Set([...v.show.keys()].filter(j => !v.at.includes(j))), answers: new Set(v.at), cut: '', path: ix.B[at].path, score: 3, covered: 1, anchor: 1, state: v.doubts.length ? 'partial' : 'full', gaps: [], doubts: v.doubts }; for (const i of v.at) for (const x of belongings(ix.B, i)) if (/^(?:footnote|corrected|denied|caption|parent)$/.test(x.how) && !ev.lines.has(x.at)) { ev.lines.set(x.at, line(ix.B[x.at])); (ev.bound ||= new Map()).set(x.at, x.how); } found = [{ part: { ...parts[0], text: question.trim() }, ...ev, ev, listed: true }]; } } }
  // two sums for two subjects: one place that has both, or else nothing here is the whole answer
  if (parts.length < 3 && !parts.some(p => p.side) && !found[0]?.listed && found.length < 3 && !found.some(f => f.cell || f.ev && ix.B[f.ev.at].cells && f.state === 'full')) { const a = amounts(ix, parts, question); if (a?.at >= 0 && !(!a.doubt && found.length && found.every(f => f.state === 'full' && f.ev.at === a.at && !f.ev.also?.length))) { const evs = [a.at, ...a.also].map(i => ({ at: i, lines: new Map([[i, line(ix.B[i])]]), side: new Set(), cut: '', path: ix.B[i].path, score: 3, covered: 1, anchor: 1, state: a.doubt ? 'partial' : 'full', gaps: [], doubts: a.doubt ? [a.doubt] : [] })); evs[0].also = evs.slice(1); found = [whole(ix, { part: { ...parts[0], text: question.trim() }, ...evs[0], ev: evs[0] })]; } else if (a && a.at < 0) for (const f of found) if (f.state === 'full') { f.state = 'partial'; f.doubts = [...(f.doubts || []), a.doubt]; } }
  // some of them are not all of them, and the way there is not the way back
  if (!found.some(f => f.listed || f.part.side)) found = found.map(f => { if (f.cell || f.part.spot || !f.part.match) return f; const t = totals(ix, f) || ways(ix, f); if (!t) return f; if (!t.at) return f.state === 'full' || !(f.doubts || []).includes(t.doubt) ? { ...f, ...(/^it tells of “/.test(t.doubt) ? { other: true } : {}), state: 'partial', doubts: [...new Set([t.doubt, ...(f.doubts || [])])], ev: { ...f.ev, state: 'partial' } } : f;
    const evs = t.at.map(i => { const lead = t.before?.[i], ev = { at: i, lines: new Map([...(lead === undefined ? [] : [[lead, line(ix.B[lead])]]), [i, line(ix.B[i])]]), side: new Set(lead === undefined ? [] : [lead]), cut: '', path: ix.B[i].path, score: 3, covered: 1, anchor: 1, state: t.doubt ? 'partial' : 'full', gaps: [], doubts: t.doubt ? [t.doubt] : [] }; for (const x of belongings(ix.B, i)) if (/^(?:footnote|corrected|denied|qualified|caption|parent|unit)$/.test(x.how) && !ix.B[x.at].hidden) { ev.lines.set(x.at, line(ix.B[x.at])); ev.side.add(x.at); (ev.bound ||= new Map()).set(x.at, x.how); } return ev; }); evs[0].also = evs.slice(1); return whole(ix, { part: f.part, ...evs[0], ev: evs[0] }); });
  // what the answer leaves to the lines around it
  if (!found.some(f => f.listed || f.part.side || f.part.spot || f.says)) found = found.map(f => { const match = f.part.match || matcher(ix, f.part), own = (f.part.match ||= match, n => n && !(f.state === 'full' && !f.other && elseOf(ix, f, n)) ? n : null), fit = strange(ix, f.part) ? null : applies(ix, f) || own(lastIn(ix, f)) || whoSaid(ix, f) || sleeps(ix, f) || underEach(ix, f) || bearing(ix, f), aside = n => n && { ...n, aside: true }, n = aside(fit) || current(ix, f) || owed(ix, f) || surcharge(ix, f) || carried(ix, f) || pointed(ix, f, match) || excepted(ix, f, match) || allSteps(ix, f, match) || verbElsewhere(ix, f) || sameTwo(ix, f, match) || akin(ix, f, match) || aside(shutsAt(ix, f) || otherSide(ix, f, match) || relates(ix, f) || sameField(ix, f, match)); if (!n) return f; f.part.match ||= match; const ls = [n.at, ...n.also, ...(n.beside || [])], ev = { ...(f.ev || {}), at: n.at, lines: new Map([...(f.ev?.at === n.at ? f.ev.lines : []), ...ls.map(j => [j, f.ev?.lines.get(j) || line(ix.B[j])])]), side: new Set(n.beside || []), answers: new Set([n.at, ...n.also]), cut: '', path: ix.B[n.at].path, score: f.ev?.score || 2, covered: 1, anchor: 1, state: n.whole ? 'full' : n.doubt || f.state !== 'full' ? 'partial' : 'full', gaps: n.gaps || (n.keep ? f.gaps : []) || [], doubts: n.doubt ? [n.doubt] : n.whole || n.gaps?.length ? [] : f.doubts || [], also: f.ev?.at === n.at && !n.alone ? f.ev.also : [] };
    if (n.apart?.length) ev.also = n.apart.map(j => ({ at: j, lines: new Map([[j, line(ix.B[j])]]), side: new Set(), cut: '', path: ix.B[j].path, score: ev.score, covered: 1, anchor: 1, state: ev.state, gaps: [], doubts: [] }));
    return { ...f, ...ev, gone: false, applies: !!n.applies, other: !!n.other, ...(n.aside ? { aside: true } : {}), ev }; });
  for (const f of found) { thenAlso(ix, f); sift(ix, f); const else_ = pricesOther(ix, f); if (else_) { f.other = true; f.state = f.ev.state = 'partial'; f.gaps = []; f.doubts = [else_]; } const alien = f.aside ? '' : borrowedLine(ix, f); if (alien) { f.other = true; if (!(f.gaps || []).length && !(f.doubts || []).includes(alien)) f.doubts = [...(f.doubts || []), alien]; } compulsory(ix, f, line);
    if (f.ev && f.state !== 'none') outOfSight(ix, f);
    if (f.state === 'full' && f.part.silent?.size && !f.cell) { const s = [...f.part.silent][0]; f.state = 'partial'; f.gaps = []; f.doubts = [`the page says nothing of its own for that ${s === 'count' ? 'number' : s}`]; f.ev = { ...f.ev, state: 'partial' }; } }
  // "not yet" is said to the question over it, and that one asks for a phone app where this one asks for a desktop one
  for (const f of found) if (f.state === 'partial' && f.ev && f.gaps?.length && f.part.match && f.part.terms.some(t => f.gaps.includes(t.word) && t.role !== 'verb') && elsewhereAsked(ix.B[f.ev.at], f.part, f.gaps)) f.other = true; else if (f.state === 'partial' && f.ev && !f.listed && f.gaps?.length && f.part.match && nextDoor(ix, f)) f.other = true;
  // "the night ticket and the night ticket family": what tells of the longer one is no answer for the shorter
  for (const f of found) if (f.state === 'partial' && f.ev && f.part.name && !meant(ix, f.part, f.ev)) { const l = f.part.name.longer.find(n => [...f.ev.lines.values(), ...f.ev.path].join('\n').toLowerCase().includes(n)); if (l) { f.other = true; if (!f.doubts?.length && !f.gaps?.length) f.doubts = [`it is about “${l}”, and the question is about “${f.part.name.name}”`]; } }
  for (const f of found) { const why = f.part.match && !f.says && !f.listed ? apart(ix, f, f.part.match) : ''; if (why) { f.state = 'partial'; f.doubts = [...(f.doubts || []), why]; f.ev = { ...f.ev, state: 'partial', doubts: [...(f.ev.doubts || []), why] }; } }
  // one that was found to be about something else by a part of its name is looked at again, for the role its figure has
  const ELSE = /^it is about “[^”]*”$/; found = found.map(f => { const seen = f.state === 'partial' && (f.doubts || []).some(d => ELSE.test(d)), why = f.cell || f.part.match ? otherName(ix, seen ? { ...f, state: 'full' } : f) : ''; if (!why) return f; if (seen) f = { ...f, doubts: f.doubts.filter(d => !ELSE.test(d)), ev: { ...f.ev, doubts: (f.ev.doubts || []).filter(d => !ELSE.test(d)) } }; // what takes its place holds all that this one held, the name aside
    const hard = f.part.terms.map((t, k) => k).filter(k => !f.part.terms[k].soft && !f.part.terms[k].name), hit = e => { const h = f.part.match ? f.part.match(sentences(line(ix.B[e.at])).filter(s => isKind(f.part, s)).join('\n')) : []; return hard.filter(k => h[k] >= .7); }, held = hit(f.ev), own = (f.part.tried || []).filter(e => e !== f.ev && e.state === 'full' && !otherName(ix, { ...f, ev: e }) && (f.cell || ix.B[e.at].cells || held.every(k => hit(e).includes(k)))).reduce((x, e) => better(x || e, e), null); if (own) return whole(ix, { ...f, ...own, ev: own }); return why ? { ...f, other: true, state: 'partial', doubts: [...new Set([why, ...(f.doubts || [])])], ev: { ...f.ev, state: 'partial' } } : f; });
  // the file ends in the middle of this very passage: what it still had to say is not known
  if (doc.cut) for (const f of found) if (f.ev && f.state !== 'none' && [...f.ev.lines.keys()].some(j => ix.B[j].torn)) { if (f.state === 'full') f.state = 'partial'; f.doubts = [...(f.doubts || []), `the page breaks off ${doc.cut} right there`]; }
  found = found.map(f => { const n = bareName(ix, f); if (!n) return f; const ev = { ...f.ev, at: n.at, lines: new Map([[n.name, line(ix.B[n.name])], [n.at, line(ix.B[n.at])]]), side: new Set([n.name]), answers: new Set([n.at]), path: ix.B[n.at].path, state: 'partial', gaps: [], doubts: [n.doubt], also: [] }; return { ...f, ...ev, ev }; });
  // beside a whole answer: what measures another thing is no second one, and what comes on top on other days only qualifies it
  for (const f of found) if (f.state === 'full' && f.ev && !f.applies) extra(ix, f);
  // an open line and one folded up that say different things of the same matter: both, and no whole answer
  for (const f of found) if (f.state === 'full' && f.ev && !f.listed && !f.cell && !f.part.lists) { const main = f.ev.at, L = [...(f.ev.also || []).map(e => e.at), ...(f.ev.answers || [])].filter(i => i !== main && !!ix.B[i].collapsed !== !!ix.B[main].collapsed && !ix.B[i].cells), no = L.find(i => clash(f.part.text, line(ix.B[main]), line(ix.B[i]))); if (no === undefined) continue; f.state = 'partial'; f.gaps = []; f.doubts = ['the page says two different things, one of them in a part that is folded up']; f.ev = { ...f.ev, state: 'partial', gaps: [], doubts: f.doubts }; }
  // one that measures something else than was asked, or is a rule for somebody else, is shown and is no answer
  for (const f of found) { if ((f.doubts || []).some(d => /^it gives a .+, not how many$/.test(d))) f.other = true; const who = stranger(ix, f); if (who) { f.other = true; f.doubts = [...(f.doubts || []), who]; if (f.state === 'full') { f.state = 'partial'; f.gaps = []; f.ev = { ...f.ev, state: 'partial', gaps: [], doubts: f.doubts }; } } }
  // the last word on whose lines these are: a name that only looks like one on the page has no answer here, whichever step brought the line
  for (const f of found) if (f.ev && f.state !== 'none' && !f.part.side && f.part.match) { const no = strange(ix, f.part); if (!no) continue; f.other = true; if (f.state === 'full' || !(f.gaps || []).length) { f.state = 'partial'; f.gaps = []; f.doubts = [`the page has others of that kind, and says nothing of “${no}”`]; f.ev = { ...f.ev, state: 'partial', gaps: [], doubts: f.doubts }; } }
  // a day or an hour that is left open without a word on why belongs to something else than was asked. "since 1994 it has housed a cafe" is no hour at which it opens
  for (const f of found) if (f.state === 'partial' && f.ev && [f.part.kind, ...(f.part.of || [])].some(k => /^(?:time|date|year)$/.test(k || '')) && !f.listed && !f.cell && !f.part.side && f.part.match && !f.gaps?.length && !reasons(f).length) { const b = ix.B[f.ev.at], h = f.part.match([line(b), ...b.path].join('\n')), lost = f.part.terms.filter((t, k) => !t.soft && !t.light && h[k] < .5); if (lost.length) { f.other = true; f.gaps = [...new Set(lost.map(t => t.word))]; } }
  for (const f of found) last(ix, f, line, found, asked);
  for (const f of found) besides(ix, f, line);
  for (const f of found) { const m = f.part.match || (f.part.terms ? matcher(ix, f.part) : null); byDate(ix, f, line, m); forAge(ix, f, line, m); }
  const r = write(doc, ix, found, more, all, cap, max); if (r.exit !== 1 || !doc.cut) return r;
  return { ...r, exit: 3, status: 'partial', text: `[PARTIAL: the page breaks off ${doc.cut}, and what is there does not answer]\n${inPart(r.text, doc.title)}` };
}

// a long title is cut between words, and says so
const short = t => { if (t.length <= 90) return t; const s = t.slice(0, 90); return s.slice(0, s.lastIndexOf(' ') > 40 ? s.lastIndexOf(' ') : 90).replace(/[\s,;:|–—-]+$/, '') + ' …'; };
// a miss on a page that is known not to have come whole is one in what was read of it, and says so right behind the name of the page
export const inPart = (text, title) => { const on = `NOT FOUND on ${title ? `"${short(title)}"` : 'a page without a title'}`; return text.startsWith(on + '.') ? `${on}, in the part that was read${text.slice(on.length)}` : text.replace(/^NOT FOUND:/, 'NOT FOUND in the part that was read:'); };
// the same evidence as data: per part of the question its state, what is missing, and every line with its place and its role.
// 'answer' is the statement itself, 'context' what it leans on, the rest is what the page says to change or explain it
// (denied, announced, corrected, qualified, heading, footnote)
// "which versions of alabaster and jade": two items of one list, and each names one of them. both are the answer, whichever comes first
function shares(B, f, e, j) {
  const a = B[e.at], b = B[j], { part } = f; if (!part.match || !e.lines.has(j) || b.kind === 'h' || b.head || !(a.list && a.list === b.list || a.table && a.table === b.table) || a.cells && (a.cells.length !== b.cells?.length)) return false;
  const mine = part.match(e.lines.get(e.at)), its = part.match(e.lines.get(j)); return part.terms.some((t, k) => !t.soft && !t.light && !t.verb && !t.byKind && (t.name || t.want || t.role === 'noun') && its[k] >= .7 && mine[k] < .55) && part.terms.some((t, k) => !t.soft && !t.light && !t.verb && !t.byKind && mine[k] >= .7 && its[k] < .55);
}
const units = (B, found) => found.map(f => ({ part: f.part.text, state: f.state, ...(f.order ? { position: f.order } : {}), missing: f.state === 'full' ? [] : [...new Set(f.gaps || [])], why: f.state === 'full' ? f.remark ? [f.remark] : [] : f.ev ? [...reasons(f), ...(f.remark ? [f.remark] : [])] : [], unsaid: f.usual || [], cut: f.cut || '', passages: !f.ev || f.state === 'none' ? [] : [f.ev, ...(f.ev.also || [])].map(e => ({ at: e.at, id: B[e.at].id, ...(B[e.at].picture >= 0 ? { picture: B[e.at].picture } : {}), place: B[e.at].path, lines: [...e.lines].sort((a, b) => a[0] - b[0]).map(([block, text]) => { const b = B[block], t = text.startsWith(bullet(b)) ? text.slice(bullet(b).length) : text; return { block, id: b.id, ...(b.path && b.kind !== 'h' && b.path.join('\n') !== B[e.at].path.join('\n') ? { place: b.path } : {}), ...(b.picture >= 0 ? { picture: b.picture } : {}), ...(b.hidden ? { hidden: b.hidden } : b.collapsed ? { collapsed: true } : {}), ...(b.unseen ? { unseen: b.unseen } : {}), ...(b.aside === 'quote' && b.by ? { quoted: true } : {}), from: b.data ? 'page data' : b.picture >= 0 ? 'image description' : b.id === undefined ? 'description' : b.hidden ? 'hidden part' : 'text', role: block === e.at || e.answers?.has(block) || shares(B, f, e, block) ? f.other ? 'other' : 'answer' : e.bound?.get(block) || 'context', text: t, cut: t.replace(/\s+/g, '').length < b.text.replace(/\s+/g, '').length }; }) })) }));
// why a passage is not the answer. a word that stands in the passage for all to see is never called missing
function reasons(f) {
  const text = [...(f.ev?.lines.values() || [])].join('\n'), low = text.toLowerCase(), gaps = [...new Set(f.gaps || [])], hit = f.part.match && text ? f.part.match(text) : [];
  const seen = g => { const k = f.part.terms.findIndex(t => t.word === g); if (k >= 0) return hit[k] >= .8 || low.includes(g.toLowerCase()); return g === kindName(f.part) && (f.part.of || [f.part.kind]).some(k => KINDS[k]?.(text)); };
  const there = gaps.filter(seen), gone = gaps.filter(g => !seen(g));
  return [...(gone.length ? ['it does not mention ' + gone.join(', ')] : []), ...(there.length ? [`it has ${there.join(', ')}, but not in the statement that would answer`] : []), ...(f.doubts || [])];
}
// an answer in so many characters of page text and no more. whole lines go in, the statement itself first, then what limits it, then
// what it leans on. a list ends after an item, a table after a row, code after a line. what had to go is said
function fitted(B, hits, max, groups) {
  let left = max; const kept = new Set(), lost = new Set(), evs = [...new Set([...hits.map(f => f.ev), ...hits.flatMap(f => f.ev.also || [])])], order = evs.flatMap(e => [...e.lines.keys()].map(j => ({ e, j, r: (hits.some(f => f.ev === e) ? 0 : 10) + (j === e.at ? 0 : B[j].table && B[j].head ? 1 : e.bound?.has(j) ? 2 : 3) }))).sort((a, b) => a.r - b.r || a.j - b.j);
  const items = new Map(evs.map(e => [e, fitItems(B, e.lines, [e.at])]));
  for (const { e, j, r } of order) {
    if (!e.lines.has(j)) continue;
    if (r === 10 && groups.has(e)) {
      const remaining = reserve(B, e.lines, groups.get(e), kept, left);
      if (remaining === null) { e.lines.clear(); lost.add(j); continue; }
      left = remaining;
    }
    const rest = items.get(e)?.(j, kept, left);
    if (rest === null) { lost.add(j); continue; }
    if (rest !== undefined) { left = rest; continue; }
    if (B[j].kind === 'h') continue; const t = e.lines.get(j); if (kept.has(j) && !lost.has(j)) continue; if (t.length + 1 <= left) { left -= t.length + 1; kept.add(j); continue; } lost.add(j); let cut = '';
    if (r < 10 && (r === 0 || B[j].kind === 'pre') && left > 30) { if (B[j].kind === 'pre' && !B[j].prose) { const z = t.lastIndexOf('\n', left - 3); if (z > 0) cut = t.slice(0, z) + '\n…'; } else if (!B[j].cells) { const s = t.slice(0, left - 3), z = Math.max(...[...s.matchAll(/[.!?…](?=\s)/g)].map(m => m.index + 1), 0) || s.lastIndexOf(' '); if (z > 0) cut = t.slice(0, z) + ' …'; } }
    if (cut) { e.lines.set(j, cut); left -= cut.length + 1; kept.add(j); } else e.lines.delete(j); }
  if (lost.size) for (const f of hits) { const mine = [f.ev, ...(f.ev.also || [])], short = mine.some(e => !e.lines.size || order.some(o => o.e === e && lost.has(o.j))); if (!short) continue; f.ev.also = (f.ev.also || []).filter(e => e.lines.size); f.short = !f.ev.lines.has(f.ev.at); if (f.state === 'full') f.state = 'partial', f.gaps = []; f.cut = `cut to ${max} characters of page text`; f.trimmed = true; }
}
function write(doc, ix, found, more, all, room, max) {
  const why = () => whys(ix.B, found, doc.page || ix.B), { B } = ix, lines = new Map(), hits = found.filter(f => f.ev && f.state !== 'none'), title = short(doc.title || '');
  const debug = { parts: found.map(f => ({ part: f.part.text, kind: f.part.kind, state: f.state, gaps: f.gaps, score: f.score?.toFixed(2), covered: f.covered?.toFixed(2), anchor: f.anchor?.toFixed(2), terms: f.part.terms.map(t => `${t.word}:${t.weight.toFixed(2)}:${t.df | 0}:${[...t.near].sort((a, b) => b[1] - a[1]).slice(0, 4).map(x => x[0]).join('/')}`).join('  '), top: (f.part.tried || []).sort((a, b) => b.score - a.score).slice(0, 5).map(e => `${e.score.toFixed(2)} ${e.state} c${e.covered.toFixed(2)} a${e.anchor.toFixed(2)} [${B[e.at].path.at(-1) || ''}] ${B[e.at].text.slice(0, 90)}${e.state === 'full' ? '' : ` | open: ${[...(e.gaps || []), ...(e.doubts || [])].join('; ').slice(0, 160)}`}`) })) };
  if (!hits.length) {
    const gone = [...new Set(found.flatMap(f => f.part.terms.filter(t => !t.soft && !t.light && !t.byKind && !t.df).map(t => t.word)))].filter(absent(doc));
    const heads = [...new Set(B.filter(b => b.kind === 'h' && !b.edge && b.level < 4).map(b => b.text))].slice(0, 6).join(' · ').slice(0, 220);
    return { found: false, why, exit: 1, status: 'not_found', near: [...new Set(found.flatMap(f => f.near || []))].map(i => B[i].id).filter(i => i !== undefined), units: units(B, found), debug, text: `NOT FOUND on ${title ? `"${title}"` : 'a page without a title'}.${gone.length && !found.some(f => f.says) ? ' No mention of: ' + gone.join(', ') + '.' : found.some(f => f.says) ? '' : ' No passage matches the question.'}${found.some(f => f.says) ? ' ' + found.filter(f => f.says).map(f => f.says).join('; ') + '.' : ''}${found.some(f => f.part.foreign) ? '\n[the page is in ' + ({ cs: 'Czech', en: 'English' }[ix.lang] || TONGUES[ix.lang]?.name || 'another language') + ', the question is not: ask in the page\'s language to be sure]' : unread(found.map(f => f.part.text).join(' ')) ? '\n[the question is in a language that this reader does not know. it only looked for the words themselves]' : ''}${heads ? '\nSections: ' + heads : ''}` };
  }
  // the passages are completed before anything is printed or handed out, so text and data hold the same lines
  const seen = new Set(hits.flatMap(f => [f.ev, ...(f.ev.also || [])]).flatMap(e => [...e.lines.keys()])), put = (e, j) => { if (!seen.has(j)) { seen.add(j); e.lines.set(j, line(B[j])); } };
  // --more reads on around each passage, inside its section
  let read = 0; if (more) for (const f of hits) { let a = f.ev.at, z = f.ev.at; for (let go = true; go && read < 3400;) { go = false; for (const j of [z + 1, a - 1]) if (B[j] && B[j].under === B[f.ev.at].under && together(B[j], B[f.ev.at]) && B[j].kind !== 'h' && read + B[j].text.length < 3600) { read += B[j].text.length; put(f.ev, j); if (j > z) z = j; else a = j; go = true; } } }
  // a short gap is worth filling within a passage. do not read backwards
  // through a list label into a different list under the same heading.
  for (const e of hits.filter(f => !f.says).flatMap(f => [f.ev, ...(f.ev.also || [])])) for (const j of [...e.lines.keys()].sort((a, b) => a - b)) {
    const b = B[j];
    if (b.table || b.data || b.kind === 'h' || b.under < 0 || e.far?.has(j)) continue;
    if (B[j + 1]?.list && surroundings(B, j + 1).intro === b) continue;
    const group = b.list && surroundings(B, j);
    const floor = group?.intro ? group.start - 1 : b.under;
    let a = j - 1, n = 0;
    const gap = [], near = () => B[a].under === b.under && together(B[a], b) && B[a].kind !== 'h' &&
      (!b.by || B[a].by === b.by) && (!b.hand || B[a].hand === b.hand);
    while (a > floor && !seen.has(a) && !B[a].table && !B[a].hidden && B[a].kind !== 'summary' && n < 200 && near()) {
      n += B[a].text.length;
      gap.push(a--);
    }
    if (gap.length && n < 200 && (a === b.under || seen.has(a))) for (const g of gap) put(e, g);
  }
  // a term whose text did not come along tells nothing
  for (const f of hits) for (const e of [f.ev, ...(f.ev.also || [])]) for (const j of [...e.lines.keys()]) if (B[j].kind === 'dt' && j !== e.at) { let z = j + 1; while (B[z]?.kind === 'dt') z++; if (B[z]?.label && !hits.some(h => [h.ev, ...(h.ev.also || [])].some(x => x.lines.has(z)))) e.lines.delete(j); }
  const groups = new Map();
  for (const f of hits) for (const e of [f.ev, ...(f.ev.also || [])]) {
    const attach = max && e !== f.ev ? (j, i) => {
      if (i !== e.at) return;
      if (!groups.has(e)) groups.set(e, new Set([i]));
      groups.get(e).add(j);
    } : undefined;
    includeQualifiers(B, e.lines, [e.at], e.bound ||= new Map(), { attach });
    includeOwners(B, e.lines, null, attach);
  }
  if (max) fitted(B, hits, max, groups);
  const cap = all || max ? Infinity : more ? 14000 : room || 3400; let used = 0; const late = [];
  for (const f of hits) { const add = [...f.ev.lines].filter(([j]) => !lines.has(j) || lines.get(j).length < f.ev.lines.get(j).length), n = add.reduce((a, [, l]) => a + l.length, 0); if (used && used + n > cap) { late.push(f); continue; } used += n; for (const [j, l] of add) lines.set(j, l); }
  for (const f of hits) for (const e of f.ev.also || []) { if (used + total(e) > cap) break; for (const [j, l] of e.lines) if (!lines.has(j)) { lines.set(j, l); used += l.length; } }
  // the title is printed above. a heading that only says it again is left out, but not where it tells one passage from another
  const heads = new Set([...lines.keys()].map(j => [...B[j].path, ...(B[j].kind === 'h' ? [B[j].text] : [])][0])), twice = (h, k) => { const t = doc.title || ''; return !k && heads.size < 2 && (t === h || t.startsWith(h) && /^\s*(?:[|–—:·•,(/-]|$)/.test(t.slice(h.length))); };
  let text = doc.named ? '' : guard(title), place = null, prev = -2, by = null;
  const items = [...lines].map(([j, t]) => ({ B, j, t })), labels = subheadings(items), paired = wideRows(items);
  for (const j of [...lines.keys()].sort((a, b) => a - b)) {
    if (paired.get(B[j]) === null) continue;
    const here = passagePath(B[j], B[j].path, labels.get(B[j])).filter((h, k) => !twice(h, k)).join(' > ');
    text += passageBreak(B, prev, B[j], j, place, here, title);
    // the names stand in the line of the place, the one replied to before the one who replies
    if (B[j].by !== by && B[j].by && (saidWhen(B[j].by) || B[j].by.reply_to || !B[j].by.author)) text += `\n[written by ${[(B[j].by.author ? short(B[j].by.author) : B[j].by.maybe ? B[j].by.maybe.map(short).join(' or ') + ', which the page does not settle' : 'somebody the page does not name') + (saidWhen(B[j].by) ? ', ' + short(saidWhen(B[j].by)) : ''), ...(B[j].by.reply_to ? ['in reply to ' + short(B[j].by.reply_to)] : [])].join(', ')}]`; by = B[j].by;
    place = here; prev = j; if (B[j].kind !== 'h' && B[j].offsetInOffer !== 0 && labels.get(B[j]) !== B[j]) text += '\n' + (B[j].aside === 'quote' && B[j].by ? guard(lines.get(j)).replace(/^(?!>)/gm, '> ') : guard(paired.get(B[j]) ?? lines.get(j)));
  }
  const notes = [], many = found.length > 1, say = f => many ? ` for ${f.part.text.replace(/\?$/, '')}` : '';
  const open = found.filter(f => f.state !== 'full' || late.includes(f)), nothing = found.filter(f => f.state === 'none');
  for (const f of open) {
    if (f.state === 'none') notes.push(`PARTIAL: no passage matched${say(f)}${f.gaps?.length ? ' (no ' + [...new Set(f.gaps)].join(', ') + ')' : ''}`);
    else if (late.includes(f)) notes.push(`PARTIAL: the passage${say(f)} did not fit, --more`);
    else if (f.trimmed) notes.push(`PARTIAL: ${f.cut}, --max prints more${say(f)}${reasons(f).length ? '; ' + reasons(f).join(', ') : ''}`);
    else if (f.cut && !f.gaps.length) notes.push(`PARTIAL: ${f.cut}${more ? '' : ', --more'}`);
    else notes.push(`UNCERTAIN${say(f)}: closest passage${reasons(f).map(r => ', ' + r).join('') || ', it does not answer all of the question'}`);
  }
  for (const f of hits) { if (f.says) notes.push(f.says); if (f.remark) notes.push(f.remark); }
  if (!open.length) for (const f of found) if (f.usual?.length) { notes.push(`the page does not say "${f.usual.join(', ')}", at least not in ${f.usual.length > 1 ? 'those words' : 'that word'}`); break; }
  return { found: true, why, exit: open.length ? 3 : 0, status: !open.length ? 'answered' : notes.some(n => n.startsWith('PARTIAL')) ? 'partial' : 'uncertain', units: units(B, found), debug, text: (text + (notes.length ? '\n[' + [...new Set(notes)].join('; ') + ']' : '')).replace(/^\n/, '') };
}
