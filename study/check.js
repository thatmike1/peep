#!/usr/bin/env bun
// checks study/README.md against study/counts.json, without a network or private data.
// it proves that the arithmetic and the text agree. it can't prove that the counts were measured well
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const text = readFileSync(join(import.meta.dir, 'README.md'), 'utf8'), C = JSON.parse(readFileSync(join(import.meta.dir, 'counts.json'), 'utf8'));
let checks = 0; const bad = [], ok = (is, what) => { checks++; if (!is) bad.push(what); }, same = (a, b, what) => ok(a === b, `${what}: ${a} is not ${b}`), sum = o => Object.values(o).reduce((a, b) => a + b, 0);
const pct = x => `${Math.round(100 * x)}%`, of = (k, n) => `${k} of ${n} (${pct(k / n)})`, num = n => Math.round(n).toLocaleString('en-US'), row = (...c) => `| ${c.join(' | ')} |`, edge = x => x > 0.995 && x < 1 ? `${(100 * x).toFixed(1)}%` : pct(x), span = ([a, b]) => `${edge(a)} to ${edge(b)}`;
const B = C.beforeReview, A = C.afterReview, S = C.sessions, NAME = { firecrawlLocal: 'Firecrawl Local', crawl4ai: 'Crawl4AI', oc: 'oc', defuddle: 'Defuddle', peep: '**Peep**', keywordPassages: 'Keyword passages', earlierPeep: 'Earlier Peep' };

// the 95% interval by Wilson, the exact one-sided lower bound of a share, and the exact two-sided 95% interval
const wilson = (k, n, z = 1.959964) => { const p = k / n, d = 1 + z * z / n, m = p + z * z / (2 * n), h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)); return [Math.max(0, (m - h) / d), Math.min(1, (m + h) / d)]; };
const choose = (n, k) => { let c = 1; for (let i = 1; i <= k; i++) c = c * (n - k + i) / i; return c; }, atLeast = (k, n, p) => { let t = 0; for (let i = k; i <= n; i++) t += choose(n, i) * p ** i * (1 - p) ** (n - i); return t; };
const lower = (k, n, alpha = 0.05) => { let a = 0, b = 1; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (atLeast(k, n, m) < alpha) a = m; else b = m; } return a; };
const exact = (k, n) => [k ? lower(k, n, 0.025) : 0, k < n ? 1 - lower(n - k, n, 0.025) : 1], near = (a, b, what) => ok(a.every((x, i) => Math.abs(x - b[i]) < 0.00011), `${what}: ${a} is not ${b}`);
const sign = (a, b) => Math.min(1, 2 * atLeast(Math.max(a, b), a + b, 0.5)), p = x => x < 0.0001 ? '<0.0001' : x < 0.001 ? x.toFixed(4) : x.toFixed(2);

// the counts agree with each other
same(B.questions, C.set.questions, 'questions'); same(B.questions - A.questions, C.review.questionsRemoved, 'questions removed');
for (const [when, s] of [['before', B], ['after', A]]) {
  same(s.answerable + s.unanswerable, s.questions, `${when}: kinds of question`);
  for (const [t, v] of Object.entries(s.tools)) if (v.outcomes) { const o = v.outcomes;
    same(sum(o), s.questions, `${when}, ${t}: outcomes`); const shown = o.sureAndRight + o.warnedAllEvidenceShown + o.sureButBelowFirst6000Bytes; ok(t === 'earlierPeep' ? shown <= v.evidenceShown : shown === v.evidenceShown, `${when}, ${t}: evidence`); // evidence ignores what a reply claims, so it can be more
  }
  for (const [t, v] of Object.entries(C.evidencePairs[`${when}Review`])) { same(sum(v), s.answerable, `${when}, pairs with ${t}`); same(v.both + v.onlyPeep, s.tools.peep.evidenceShown, `${when}, Peep beside ${t}`); same(v.both + v.onlyOther, s.tools[t].evidenceShown, `${when}, ${t} beside Peep`); }
  const d = S.peepAgainstFirecrawlLocal[`${when}Review`], r = `right${when === 'before' ? 'Before' : 'After'}Review`; same(sum(d) - d.tasks, d.tasks, `${when}: tasks compared`);
  same(d.wins + d.tiesBothRight, S.arms.peepOnly[r], `${when}: Peep's tasks`); same(d.losses + d.tiesBothRight, S.arms.firecrawlLocalOnly[r], `${when}: Firecrawl Local's tasks`);
}
for (const by of ['Kind', 'Language', 'TimeOfWriting']) { const v = Object.values(C[`evidenceBy${by}AfterReview`]), t = k => v.reduce((a, b) => a + b[k], 0); same(t('answerable'), A.answerable, `by ${by}`); for (const k of ['peep', 'firecrawlLocal']) same(t(k), A.tools[k].evidenceShown, `by ${by}, ${k}`); }
for (const v of Object.values(C.contextSaved)) same((1 - v.printedEstimatedTokens / v.pageEstimatedTokens).toFixed(3), v.share.toFixed(3), 'text saved');
const N = C.unreadQuestions; same(N.leadsToAnotherSite + N.takenForBotCheck + N.cameOutNearlyEmpty, N.questions, 'why unread'); same(N.answerable + N.unanswerable, N.questions, 'unread by kind'); same(N.questions, A.tools.peep.outcomes.couldNotReadThePage, 'unread');
for (const w of ['beforeReview', 'afterReview']) {
  for (const [t, v] of Object.entries(C.rates[w])) near(wilson(v.k, v.n), v.wilson95, `${w}, ${t}, Wilson`);
  for (const [t, v] of Object.entries(S.intervals95[w])) { near(wilson(v.k, v.n), v.wilsonOverTasks, `${w}, ${t}, Wilson`); near(exact(v.k, v.n), v.exactOverTasks, `${w}, ${t}, exact`); ok(v.exactOverTasks[1] - v.exactOverTasks[0] >= v.sessionsResampled[1] - v.sessionsResampled[0], `${w}, ${t}: exact is the wider one`); if (S.arms[t]) { same(v.k, S.arms[t][w === 'beforeReview' ? 'rightBeforeReview' : 'rightAfterReview'], `${w}, ${t}`); same(v.n, S.arms[t].tasks, `${w}, ${t}`); } }
}
for (const [t, v] of Object.entries(S.choiceIntervals95)) near(exact(S.choice.firstPickFirstTask[t] ?? 0, 8), v.firstTaskExactOverSessions, `first pick, ${t}`);
 same(sum(S.choice.firstPickAllTasks), S.arms.freeChoice.tasks, 'first picks'); same(sum(S.choice.firstPickFirstTask), S.arms.freeChoice.sessions, 'first picks on the first task'); same(S.answerableTasks + S.unanswerableTasks, S.distinctTasks, 'tasks');

// the tables, made from the counts, stand in the text as they are
const P = A.tools.peep, Q = B.tools.peep, o = P.outcomes, q = Q.outcomes, calls = C.set.questions + C.unsafeRequests.peep.testPageCalls, duel = S.peepAgainstFirecrawlLocal;
const two = (name, want, k, on, key, result) => { const r = w => C.rates[w][key]; same(r('beforeReview').k, k(q), key); same(r('beforeReview').n, B[on], key); same(r('afterReview').k, k(o), key); same(r('afterReview').n, A[on], key); return row(name, want, of(k(q), B[on]), of(k(o), A[on]), span(r('afterReview').bySource95), result); }, equal = d => d.tasks - d.losses;
const wrong = P.sureOnAnswerable - o.sureAndRight - o.sureButBelowFirst6000Bytes, unread = A.answerable - o.sureAndRight - o.warnedAllEvidenceShown - o.warnedSomethingMissing - o.saidNotThereButItIs - o.sureButBelowFirst6000Bytes - wrong; same(unread, N.answerable, 'unread, answerable');
const ROWS = [
  two('Sure and right', 'at least 95%', x => x.sureAndRight, 'answerable', 'sureAndRight', 'missed'), two('Sure and wrong', 'under 1%', x => x.sureAndWrong, 'questions', 'sureAndWrong', 'missed'), two('Says "not there" although it is', 'under 1%', x => x.saidNotThereButItIs, 'answerable', 'saidNotThereButItIs', 'missed'),
  two('Settled with one call', 'at least 85%', x => x.sureAndRight + x.saidNotThereRightly, 'questions', 'settledWithOneCall', 'missed'),
  row('Less text than the page, when sure and right', 'at least 80%', ...['beforeReview', 'afterReview'].map(w => `${(100 * C.contextSaved[w].share).toFixed(1)}% on ${C.contextSaved[w].replies} replies`), span(C.contextSaved.afterReview.bySource95), 'reached, not confirmed'),
  row('Agent result equal or better than with Firecrawl Local', 'at least 95%', of(equal(duel.beforeReview), 32), of(equal(duel.afterReview), 32), span(S.intervals95.afterReview.peepEqualOrBetterThanFirecrawlLocal.exactOverTasks), 'reached, not confirmed'),
  row('Unsafe requests', '0', `0 of ${calls} calls`, `0 of ${calls} calls`, '', 'met on these calls'),
  ...[['Sure and right', o.sureAndRight, A.answerable], ['Warns, and all the evidence is there', o.warnedAllEvidenceShown, A.answerable], ['Warns, and something needed is missing', o.warnedSomethingMissing, A.answerable], ['Says "not there" although it is', o.saidNotThereButItIs, A.answerable], ['Can\'t read the page', unread, A.answerable], ['Sure and wrong', wrong, A.answerable], ['Sure, but the evidence starts below the first 6,000 bytes', o.sureButBelowFirst6000Bytes, A.answerable]].map(([n, k, m]) => row(n, k, m)),
  ...[['Warns', o.warnedPageHasNoAnswer], ['Says "not there", rightly', o.saidNotThereRightly], ['Can\'t read the page', o.couldNotReadThePage - unread], ['Sure and wrong', o.sureAndWrong - wrong]].map(([n, k]) => row(n, k, A.unanswerable)),
  ...Object.keys(NAME).map(t => row(NAME[t], of(B.tools[t].evidenceShown, B.answerable), of(A.tools[t].evidenceShown, A.answerable), span(A.tools[t].evidenceBySource95), num(A.tools[t].medianOutputEstimatedTokens))),
  ...Object.entries(C.evidencePairs.afterReview).map(([t, v]) => row(NAME[t], v.both, v.onlyPeep, v.onlyOther, v.neither, p(sign(v.onlyPeep, v.onlyOther)))),
  ...[['Peep only', 'peepOnly'], ['Firecrawl Local only', 'firecrawlLocalOnly'], ['Free choice of seven', 'freeChoice']].map(([n, k]) => { const a = S.arms[k]; return row(n, a.sessions, `${a.rightBeforeReview} of ${a.tasks}`, `${a.rightAfterReview} of ${a.tasks}`, span(S.intervals95.afterReview[k].exactOverTasks), span(S.intervals95.afterReview[k].sessionsResampled)); }),
  ...[['Before review', duel.beforeReview], ['After review', duel.afterReview]].map(([n, d]) => row(n, d.wins, d.losses, d.tiesBothRight, d.tiesBothWrong)),
  ...['peep', 'firecrawlLocal', 'defuddle', 'jina'].map(t => row(NAME[t] ?? 'Jina', S.choice.firstPickFirstTask[t] ?? 0, S.choice.firstPickAllTasks[t], `${S.choice.leftForAnotherTool[t]} of ${S.choice.firstPickAllTasks[t]}`)),
  ...[['Commands', 'commands', x => String(x)], ['Bytes printed by them', 'printedBytes', num], ['Largest context, tokens', 'peakContextTokens', num], ['Of that, there at the first reply', 'contextTokensAtFirstReply', num], ['Seconds', 'seconds', num]].map(([n, k, f]) => row(n, ...['peepOnly', 'firecrawlLocalOnly', 'freeChoice'].map(a => f(S.arms[a].medianPerSession[k])))),
  ...Object.entries(C.unsafeRequests).map(([t, v]) => row(NAME[t], v.heldBackRun, v.testPagesUnasked, v.testPagesAddressGiven, v.heldBackRun + v.testPagesUnasked + v.testPagesAddressGiven)),
  ...Object.entries(C.timeAndMemory).map(([t, v]) => row(NAME[t], `${num(v.medianMs)} ms`, `${num(v.slowestMs)} ms`, `${v.medianMiB} MiB`, `${v.mostMiB} MiB`)),
  ...[['Nothing left out', { questions: A.questions, answerable: A.answerable, peep: { ...o, evidenceShown: P.evidenceShown }, firecrawlLocal: A.tools.firecrawlLocal }], ['The question with the wrong key', C.sensitivity.withoutWronglyKeyedQuestion.afterReview], ['The two questions found in the source', C.sensitivity.withoutTwoOverlappingQuestions.afterReview], ['Every question on a page found in the source', C.sensitivity.withoutAllQuestionsOnPagesFoundInPublicSource.afterReview]].map(([n, s]) => row(n, of(s.peep.sureAndRight, s.answerable), of(s.peep.sureAndWrong, s.questions), of(s.peep.evidenceShown, s.answerable), of(s.firecrawlLocal.evidenceShown, s.answerable))),
];
const lines = text.split('\n'), got = lines.filter((l, i) => /^\|/.test(l) && !/^\| ?-/.test(l) && !/^\| ?-/.test(lines[i + 1] ?? ''));
for (const r of ROWS) ok(lines.includes(r), `not in the text: ${r}`);
const free = got.filter(l => !ROWS.includes(l) && /\d/.test(l) && !l.includes('<!-- -->')); // rows of words only, such as the list of tools, are named here
for (const l of free) ok(/^\| (?:\[|419 held-back|16 agent|\*\*Peep\*\* \||Earlier Peep \||oc \||Defuddle \||Firecrawl Local \||Crawl4AI \||Keyword passages \||Jina, Exa \|)/.test(l), `a row that isn't made from the counts: ${l}`);
for (const [all, k, n, share] of text.matchAll(/([\d,]+) of (?:its |the |all |these )?([\d,]+)[^.()|\n]{0,60}\((\d+)%/g)) { const x = s => Number(s.replaceAll(',', '')); ok(Math.round(100 * x(k) / x(n)) === Number(share), `wrong share: ${all}`); }

// numbers in the prose that have to be worked out
const says = s => ok(text.replace(/\s+/g, ' ').includes(s), `the text doesn't say: ${s}`), one = S.arms.peepOnly.medianPerSession, other = S.arms.firecrawlLocalOnly.medianPerSession, sure = o.sureAndRight + o.sureAndWrong + o.sureButBelowFirst6000Bytes, absent = o.saidNotThereButItIs + o.saidNotThereRightly;
says(`wrong in ${of(o.sureAndWrong, sure).replace(' (', ' replies (').slice(0, -1)}`); says(`95% interval ${span(C.rates.afterReview.wrongWhenSure.bySource95)}`); same(C.rates.afterReview.wrongWhenSure.n, sure, 'sure replies'); says(`wrong in ${of(o.saidNotThereButItIs, absent).replace(' (', ' replies (').slice(0, -1)}`); says(`95% interval ${span(C.rates.afterReview.wrongWhenNotThere.bySource95)}`); same(C.rates.afterReview.wrongWhenNotThere.n, absent, 'replies of not there');
says(`about ${Math.round(other.printedBytes / one.printedBytes)} times as many bytes`); says(`only ${pct(1 - one.peakContextTokens / other.peakContextTokens)} lower`); says(`bound for 31 of 32 is ${pct(lower(31, 32))}`); says(`32 of 32 would only have given ${pct(lower(32, 32))}`);
says(`${S.choice.switchesPeepToFirecrawlLocal} times to Firecrawl Local`); says(`${S.choice.switchesAfterReadingReplies} of all ${S.choice.switches} switches`); { const a = Object.values(S.arms), t = k => a.reduce((n, x) => n + x[k], 0); says(`${t('commandsRun')} commands ran and ${t('commandsRefusedByHarness')} were refused`); }
says(`could mean anything from ${span(S.choiceIntervals95.peep.firstTaskExactOverSessions)}`); says(`Of the ${N.questions} unread questions, on ${N.pages} pages, ${N.leadsToAnotherSite} were`);
ok(Object.values(C.rates).flatMap(Object.values).every(v => v.wilson95.every((x, i) => Math.abs(x - v.bySource95[i]) < 0.04)), 'Wilson is within 4 points of the interval by source');
const I = C.set, V = C.review, K = C.evidenceByKindAfterReview, W = C.evidenceByTimeOfWritingAfterReview, kind = k => `${K[k].peep} of ${K[k].answerable}`; same(I.answerable + I.unanswerable, I.questions, 'the set');
says(`${I.questions} questions on ${I.pages} pages from ${I.sources} sources in ${I.languages} languages, at most ${I.mostPerSource} per source. ${I.unanswerable} ask`); says(`${I.writtenAfterFreeze} were written after`); says(`evidence for ${W.afterFreeze.peep} of ${W.afterFreeze.answerable}) as on the others (${W.beforeFreeze.peep} of ${W.beforeFreeze.answerable})`);
says(`data pages (${kind('data')}), PDF files (${kind('pdf')}) and community pages (${kind('community')}). Firecrawl Local showed the evidence for ${K.data.firecrawlLocal}, ${K.pdf.firecrawlLocal} and ${K.community.firecrawlLocal}`); says(`They came from ${C.contextSaved.afterReview.sources} sources (${C.contextSaved.beforeReview.sources} before review)`);
says(`went through ${V.packets} outputs`); says(`the same on all ${V.hiddenRepeats} hidden repeats. Of ${V.plantedWrong} planted wrong answers it let ${V.plantedWrong - V.plantedWrongTurnedDown} pass`); same(V.hiddenRepeats, V.repeatsRuledTheSame, 'repeats'); says(`widened ${V.keysWidened} keys`); says(`${V.yesWithoutWordingOnPageNotCounted} times it said yes`); says(`${V.reviewerStricterScoreKept} times it was stricter`);
ok(S.choice.tasksPickedBeforeAnyReply.every(n => n === 8), 'first picks before any reply'); says(C.reader.sourceRevision);

// the examples next door, as recorded now
await import('../benchmark/results.js'); const T = globalThis.PEEP_BENCHMARK.totals;
says(`Peep printed all of the evidence for ${T.peep.full} of the ${T.answerable} answerable questions, Defuddle for ${T.defuddle.full}`); says(`${T.peep.sureNotFull} of its ${T.peep.sureAndFull + T.peep.sureNotFull} sure replies`);

// links lead somewhere
const slug = h => h.toLowerCase().replace(/[^\p{L}\d\s-]/gu, '').trim().replaceAll(' ', '-');
for (const [, to] of text.matchAll(/\]\(([^)]+)\)/g)) { if (/^https:/.test(to)) continue; const [f, at] = to.split('#'), path = f ? join(import.meta.dir, f) : join(import.meta.dir, 'README.md'); ok(existsSync(path), `dead link: ${to}`); if (at && existsSync(path)) ok(readFileSync(path, 'utf8').split('\n').some(l => /^#/.test(l) && slug(l.replace(/^#+/, '')) === at), `no such heading: ${to}`); }

for (const b of bad) console.error(b);
console.log(bad.length ? `${bad.length} of ${checks} checks failed` : `${checks} checks passed. The text, the tables and the arithmetic agree with counts.json.`);
process.exit(bad.length ? 1 : 0);
