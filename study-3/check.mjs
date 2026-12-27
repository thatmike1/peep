#!/usr/bin/env node
// compares every number in README.md with totals.json, and the totals with each other.
// it reads the numbers of each table row and of each section's text in order. it doesn't read the words around them,
// it doesn't repeat the comparison, and it can't tell whether a total is right
import { readFileSync } from 'node:fs';

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8');
const page = read('README.md');
const T = JSON.parse(read('totals.json'));
const problems = [];

function same(found, expected, what) {
  const [a, b] = [found, expected].map(x => [x].flat(Infinity).join(' '));
  if (a !== b) problems.push(`${what}\n  found:    ${a}\n  expected: ${b}`);
}

// ---- the totals agree with each other

const Q = T.questions;
const { newPeep: fresh, releasedPeep: released, firecrawlLocal: firecrawl } = T.singleReplies;
const { oc, keywordScript: script } = T.singleReplies;
const { allThree, onlyPeep, onlyFirecrawlLocal } = T.sessions;
const { onCandidateList: listed, notOnList: unlisted } = T.newPeepByPages;
const { releasedPeep: againstReleased, firecrawlLocal: againstFirecrawl } = T.newPeepAgainst;
const alone = T.sameTasksAlone, free = T.freeTasksBegunWith, set = T.setTasks;
const freeTasks = free.newPeep + free.firecrawlLocal + free.oc;

same(Q.asked - Q.void, Q.counted, 'questions without the void ones');
same(Q.answeredFully + Q.answeredPartly + Q.notAnswered, Q.counted, 'kinds of question');
for (const [name, r] of Object.entries({ 'new Peep': fresh, 'released Peep': released })) {
  same(r.exit0 + r.warning + r.notThere + r.unreadable, Q.counted, `${name}: all replies`);
  same(r.exit0KeyAgrees + r.warningButComplete, r.complete, `${name}: complete replies`);
}
for (const [name, r] of Object.entries({ 'new Peep': fresh, 'released Peep': released, 'keyword script': script }))
  same(r.exit0KeyAgrees + r.exit0KeyDisagrees, r.exit0, `${name}: confident replies`);
const others = [['released Peep', released, againstReleased], ['Firecrawl Local', firecrawl, againstFirecrawl]];
for (const [name, r, pairs] of others)
  for (const [what, pair] of Object.entries(pairs))
    if ('onlyNew' in pair) same(pair.onlyNew - pair.onlyOther, fresh[what] - r[what], `new Peep and ${name}: ${what}`);
same(againstFirecrawl.bothComplete.questions + againstFirecrawl.complete.onlyNew, fresh.complete, 'complete with both');
for (const what of ['exit0', 'exit0KeyAgrees', 'exit0KeyDisagrees'])
  same(listed[what] + unlisted[what], fresh[what], `pages on the list and others: ${what}`);
for (const what of ['pages', 'answeredFully'])
  same(listed[what] + unlisted[what], Q[what], `pages on the list and others: ${what}`);
same(alone.both + alone.onlyPeep, onlyPeep.matched, 'matched with Peep alone');
same(alone.both + alone.onlyFirecrawlLocal, onlyFirecrawlLocal.matched, 'matched with Firecrawl Local alone');
same(alone.both + alone.onlyPeep + alone.onlyFirecrawlLocal + alone.neither, onlyPeep.tasks, 'tasks alone');
same(freeTasks + set.newPeep.tasks + set.firecrawlLocal.tasks + set.oc.tasks, allThree.tasks, 'free and set tasks');

// ---- the numbers on the page

const number = n => Math.round(n).toLocaleString('en-US');
const percent = (part, whole) => `${Math.round(100 * part / whole)}%`;
const share = whole => part => [part, percent(part, whole)];
const between = range => range.map(n => `${n}%`);
const numbers = text => text
  .replace(/^```[^]*?^```$/gm, '').replace(/`[^`]*`/g, '').replace(/\]\([^)]*\)/g, ']')
  .match(/\d+(?:[.,]\d+)*%?/g) ?? [];

const sections = Object.fromEntries(page.split(/^## /m).map((part, i) => [i ? part.split('\n')[0] : 'Top', part]));
const isRow = line => line.startsWith('|');

function prose(section, expected) {
  const lines = (sections[section] ?? '').split('\n').filter(line => !isRow(line));
  same(numbers(lines.join('\n')), expected, `the text of "${section}"`);
}
function table(section, expected) {
  const rows = (sections[section] ?? '').split('\n').filter(isRow).slice(2);
  same(rows.length, expected.length, `rows in "${section}"`);
  expected.forEach(([label, ...cells], i) => {
    const row = rows[i] ?? '';
    same(row.startsWith(`| ${label}`), true, `"${section}", row ${i + 1} is "${label}"`);
    same(numbers(row), cells, `"${section}", ${label}`);
  });
}

const readers = [fresh, released, firecrawl, oc], peeps = [fresh, released];
const all = Q.answeredFully, some = Q.withCondition;
table('Single replies', [
  ['Everything needed was printed', all, readers.map(r => share(all)(r.complete))],
  ['Same, questions with a condition', some, readers.map(r => share(some)(r.completeWithCondition))],
  ['Everything needed in the first', '6,000', all, readers.map(r => share(all)(r.completeInFirst6000Bytes))],
  ['Fact printed, but a condition missing', readers.map(r => [r.conditionMissing, r.factPrinted])],
  ['Exit 0 and the key agrees', 0, all, peeps.map(r => share(all)(r.exit0KeyAgrees))],
  ['Same, questions with a condition', some, peeps.map(r => share(some)(r.exit0KeyAgreesWithCondition))],
  ['Exit 0, but the key disagrees', 0,
    peeps.map(r => [r.exit0KeyDisagrees, r.exit0, percent(r.exit0KeyDisagrees, r.exit0)])],
  ['Warning, but everything needed was printed', peeps.map(r => [r.warningButComplete, r.warning])],
  ['"Not there", but the key disagrees', peeps.map(r => [r.notThereKeyDisagrees, r.notThere])],
  ["Page couldn't be read", Q.counted, readers.map(r => r.unreadable)],
  ['Estimated tokens, one reply for each', Q.counted, readers.map(r => number(r.tokensOneReplyPerQuestion))],
  ['Median time for the first question on a page', readers.map(r => number(r.medianMsFirstQuestionPerPage))],
]);

const arms = [allThree, onlyPeep, onlyFirecrawlLocal];
table('Agent tasks', [
  ['Sessions', arms.map(a => a.sessions)],
  ['Answers that match the key', arms.map(a => [a.matched, a.tasks])],
  ['Reader commands |', arms.map(a => a.readerCommands)],
  ['Reader commands per task', arms.map(a => (a.readerCommands / a.tasks).toFixed(1))],
  ['Bytes printed by the readers', arms.map(a => number(a.bytesPrinted))],
  ['Largest context per session', arms.map(a => number(a.medianLargestContext))],
  ['Session time', arms.map(a => number(a.medianSeconds))],
]);

const total = what => arms.reduce((n, a) => n + a[what], 0);
const both = againstFirecrawl.bothComplete, { exit0KeyDisagrees: disagrees } = T.intervals95Percent;
prose('Top', [27, 2026, free.firecrawlLocal, freeTasks, free.newPeep, 0, fresh.exit0KeyDisagrees, fresh.exit0, 0]);
prose('Single replies', [
  Q.counted, Q.pages, Q.answeredFully, Q.answeredPartly, Q.notAnswered,
  againstFirecrawl.complete.onlyOther, againstFirecrawl.complete.onlyNew,
  '6,000', againstFirecrawl.completeInFirst6000Bytes.onlyOther, againstFirecrawl.completeInFirst6000Bytes.onlyNew,
  both.questions, number(both.tokensNewPeep), number(both.tokensFirecrawlLocal),
  againstReleased.exit0KeyAgrees.onlyNew, againstReleased.exit0KeyAgrees.onlyOther,
  script.exit0, script.exit0KeyAgrees, script.exit0KeyDisagrees,
  4, number(firecrawl.tokensEachPageOnce), number(oc.tokensEachPageOnce),
]);
prose('Agent tasks', [
  numbers(T.versions.agents), total('tasks'), total('sessions'), alone.both, alone.onlyPeep, alone.onlyFirecrawlLocal,
  [set.newPeep, set.firecrawlLocal, set.oc].map(s => [s.secondReader, s.tasks]),
]);
prose('Limits', [
  T.targets.moreConfidentMatches, T.targets.freeTasksBegunWithPeep, freeTasks,
  released.exit0KeyAgrees - fresh.exit0KeyAgrees, free.newPeep, freeTasks,
  allThree.sessions, '95%', between(T.intervals95Percent.freeTasksBegunWithPeep),
  between(disagrees.newPeep), between(disagrees.releasedPeep),
  listed.pages, listed.exit0KeyAgrees, listed.answeredFully,
  unlisted.exit0KeyAgrees, unlisted.answeredFully, unlisted.pages,
  listed.exit0KeyDisagrees, listed.exit0, unlisted.exit0KeyDisagrees, unlisted.exit0, Q.void, Q.asked,
]);
prose('Check the numbers', [23]);
prose('Versions', []);

const commit = id => `[\`${id.slice(0, 7)}\`](https://github.com/thatmike1/peep/tree/${id})`;
const versions = (sections.Versions ?? '').split('\n').filter(isRow).slice(2).map(row => row.split(' | ')[1]);
const { newPeep, releasedPeep, firecrawlLocal, oc: ocVersion } = T.versions;
const measured = [commit(newPeep), commit(releasedPeep), firecrawlLocal, ocVersion];
same(versions.map(v => v.split(/[, ]/)[0]), measured, 'the measured versions');
same(page.includes(T.versions.agents), true, `"${T.versions.agents}" is on the page`);

if (problems.length) {
  console.error(problems.join('\n'));
  console.error(`\n${problems.length} differences`);
  process.exitCode = 1;
} else console.log('README.md agrees with totals.json. This does not show that the totals are right.');
