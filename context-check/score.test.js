import { expect, test } from 'bun:test';
import { grade, gradeEvidence } from './score.js';
import { references } from './references.js';

const key = { fact: ['£24'], owner: ['Harbour', 'Youth'], conditions: ['valid card'], rivals: ['Standard'] };

test('the full-page check visits both ends of a match and both directions of a note', () => {
  const search = { matches: [{ id: 'm', through: 'n', section: 'h', applies_to: ['a'], context: [{ id: 'a' }] }] };
  expect(references(search)).toEqual([['match', 'm'], ['section', 'h'], ['end', 'n'], ['link', 'a'], ['note', 'a']]);
  const lines = [{ id: 'a' }, { id: 'm', applies_to: ['a', 'b'] }, { text: 'page description' }];
  const answer = { parts: [{ passages: [{ id: 'a', section: 'h', lines }] }] };
  expect(references(answer)).toEqual([['passage', 'a'], ['section', 'h'], ['line', 'a'], ['line', 'm'],
    ['link', 'a'], ['link', 'b'], ['line', undefined]]);
});

test('a condition elsewhere in the text may pass the first check while the passage still lacks it', () => {
  const text = 'Harbour\nYouth | £24\nStandard | £32\nMust have a valid card';
  expect(grade(text, key, 'question').complete).toBe(true);
  const note = { id: 'm', text: 'Must have a valid card', applies_to: ['b'] };
  const data = { source: { title: 'Harbour' }, parts: [
    { passages: [{ id: 'a', lines: [{ id: 'a', role: 'answer', text: 'Youth | £24' }] }] },
    { passages: [{ id: 'b', lines: [{ id: 'b', role: 'answer', text: 'Standard | £32' }, note] }] },
  ] };
  expect(gradeEvidence(data, key, 'question')).toMatchObject({ owned: true, complete: false });
  note.applies_to.push('a');
  expect(gradeEvidence(data, key, 'question')).toMatchObject({ complete: true, primary: true });
  data.parts[0].passages[0].lines[0].role = 'context';
  expect(gradeEvidence(data, key, 'question')).toMatchObject({ complete: true, primary: false });
});

test('a search hit cannot borrow the label or a rule from the next hit', () => {
  const a = { path: ['Harbour'], text: 'Standard | £24' }, b = { text: 'Youth | £12', context: [{ text: 'valid card' }] };
  const report = () => gradeEvidence({ matches: [a, b] }, key, 'find');
  expect(report()).toMatchObject({ owned: false, complete: false, review: true });
  a.text = 'Youth | £24';
  expect(report()).toMatchObject({ owned: true, complete: false, review: false });
  a.context = b.context;
  expect(report().complete).toBe(true);
});
