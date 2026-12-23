// the evidence unit: what belongs to a statement is found from the page alone, and answer() hands it out as data.
import { test, expect, describe } from 'bun:test';
import { fromHtml } from '../src/page.js';
import { index } from '../src/rank.js';
import { belongings } from '../src/unit.js';
import { apart, MODES } from './apart.js';

const load = html => { const d = fromHtml(html); d.data = []; d.size = 5000; return d; };
const bound = (html, start) => { const { B } = index(load(html)); return belongings(B, B.findIndex(b => b.text.startsWith(start))).map(({ at, how }) => [how, B[at].text]); };

test('a correction, a condition and an exception stay with the statement they are about', () => {
  expect(bound('<p>The jetty is open all year.</p><p>Correction: it is shut in January.</p>', 'The jetty')).toEqual([['corrected', 'Correction: it is shut in January.']]);
  expect(bound('<p>Members may moor for free.</p><p>However, they must leave by noon.</p><p>The office is upstairs.</p>', 'Members')).toEqual([['qualified', 'However, they must leave by noon.']]);
  expect(bound('<h2>Mooring</h2><p>Anyone may moor.</p><h2>Exceptions</h2><p>Houseboats.</p><h2>Fuel</h2><p>Diesel only.</p>', 'Anyone')).toEqual([['heading', 'Exceptions'], ['qualified', 'Houseboats.']]);
  expect(bound('<p>The following statement is wrong.</p><p>Mooring is free.</p>', 'Mooring')).toEqual([['denied', 'The following statement is wrong.']]);
});
test('a footnote is found by its link and by its mark', () => {
  expect(bound('<p>Mooring is free<a href="#n2">2</a>.</p><p id="n1">Since May.</p><p id="n2">Boats under 6 m.</p>', 'Mooring')).toEqual([['footnote', 'Boats under 6 m.']]);
  expect(bound('<p>Mooring is free*</p><p>The bar opens at six.</p><p>* Boats under 6 m.</p>', 'Mooring')).toEqual([['footnote', '* Boats under 6 m.']]);
});
test('neighbours that only stand near are not taken in', () => {
  expect(bound('<p>Mooring is free.</p><p>The bar opens at six.</p><p>Dogs are welcome.</p>', 'Mooring')).toEqual([]);
  expect(bound('<h2>Mooring</h2><p>Mooring is free.</p><h2>Bar</h2><p>Only open in summer.</p>', 'Mooring')).toEqual([]);
});
for (const mode of MODES) describe(mode.name, () => { const { answer } = apart(mode); test('answer() gives the same evidence as data, every line copied from the page', async () => {
  const r = await answer('<title>Harbour</title><h1>Harbour</h1><p>Members may moor for free.</p><p>However, they must leave by noon.</p>', 'Can members moor for free, and what does fuel cost?', 5000);
  expect(r.exit).toBe(3); expect(r.units.length).toBe(2); expect(r.units[0].state).toBe('full');
  expect(r.units[0].passages[0].lines.map(l => [l.role, l.text])).toEqual([['answer', 'Members may moor for free.'], ['qualified', 'However, they must leave by noon.']]);
  expect(r.units[1].state).toBe('none'); expect(r.units[1].missing.length).toBeGreaterThan(0);
}); });
