// an unsure reply points at the likeliest lines and starts with them, a long block is given by its places, and a page of data by its records. every page is made up
import { describe, expect, test } from 'bun:test';
import { fromHtml, fromPlain } from '../src/page.js';
import { answer } from '../src/reply.js';
import { pieces, plainCase, rest, second } from '../src/second.js';
import { indexOf, records } from '../src/seek.js';

const numbered = d => { d.blocks.forEach((b, i) => { b.id = i; }); d.page = [...d.blocks]; d.data = []; d.media ||= []; d.size = 2000; return d; };
const page = (title, body) => numbered(fromHtml(`<!doctype html><html lang="en"><head><title>${title}</title></head><body><main><h1>${title}</h1>${body}</main></body></html>`, { url: 'https://example.org/x' }));
const p = (...t) => t.map(x => `<p>${x}</p>`).join(''), h = (t, n = 2) => `<h${n}>${t}</h${n}>`, list = (...t) => `<ul>${t.map(x => `<li>${x}</li>`).join('')}</ul>`, lines = r => r.units.flatMap(u => u.passages.flatMap(x => x.lines));
const FILL = ['The keeper of the hall counts the chairs each morning.', 'Paint for the fence is kept in the green shed.', 'Two benches stand beside the pond.', 'The gate is oiled in spring.'];
const HARBOUR = page('Seal harbour', h('History') + p(...FILL) + h('Boats') + p('Visitors sometimes ask about mooring for small boats overnight.', 'The jetty is swept on Fridays.') + h('Fees') + p('Mooring a small boat overnight is paid at the kiosk.', 'The kiosk opens at nine.') + h('Birds') + p(...FILL.map(x => `${x} Gulls watch.`)));

describe('an unsure reply', () => {
  const r = answer(HARBOUR, 'What does mooring a small boat overnight cost?', {});
  test('marks the lines that come closest', () => { expect(r.exit).toBe(3); expect(lines(r).filter(l => l.role === 'closest').map(l => l.text)).toContain('Mooring a small boat overnight is paid at the kiosk.'); expect(lines(r).filter(l => l.role === 'answer')).toEqual([]); });
  test('says that a sentence was clipped, alone and beside another doubt', () => {
    const d = page('Pier club', p(`For ${'members of the old sailing club and '.repeat(100)}the mooring limit is exactly 12 boats per pier.`)), sure = answer(d, 'What is the mooring limit?', {}), other = answer(d, 'What is the mooring limit for kayaks?', {});
    for (const r of [sure, other]) { expect(r.exit).toBe(3); expect(r.text).toContain('exactly 12 boats per pier.'); expect(r.text).toContain('PARTIAL: the sentence is longer than what is shown'); expect(lines(r).some(l => l.cut)).toBe(true); } expect(sure.text).not.toContain('UNCERTAIN'); expect(other.text).toContain('it does not mention kayaks');
  });
  test('starts with the likeliest place', () => { expect(r.text.indexOf('paid at the kiosk')).toBeGreaterThan(-1); expect(r.text.indexOf('paid at the kiosk')).toBeLessThan(r.text.indexOf('Visitors sometimes ask')); });
});

describe('what belongs to a line', () => {
  test('the plain case above a special one', () => {
    const d = page('Boat tax', h('Yearly tax') + p('Every boat owner pays 80 euros a year.') + h('Boats over 12 metres', 3) + p('Owners of a boat over 12 metres pay an extra 35 euros a year.') + h('Lost papers') + p('A new paper costs 9 euros.')), ix = indexOf(d), at = t => d.blocks.findIndex(b => b.text.startsWith(t));
    expect(plainCase(ix, 'How much is the tax for a boat of 14 metres?', at('Owners of a boat'))).toEqual([at('Every boat owner')]); expect(plainCase(ix, 'How much is a new paper?', at('A new paper'))).toEqual([]);
  });
  test('the code that a line leads to, and the rows under the first row of a table', () => {
    const d = page('Loom', h('Stopping') + p('To drop the thread that is stuck use') + '<pre>loom drop --stuck</pre>' + p('The loom stops at once.') + '<pre>loom list</pre>' + '<table><tr><td>Small</td><td>Large</td></tr><tr><td>4 euros</td><td>7 euros</td></tr></table>'), ix = indexOf(d), at = t => d.blocks.findIndex(b => b.text.startsWith(t));
    expect(rest(ix, at('To drop')).map(i => d.blocks[i].text)).toEqual(['loom drop --stuck']); expect(rest(ix, at('The loom stops'))).toEqual([]); expect(rest(ix, at('Small')).map(i => d.blocks[i].text)).toEqual([d.blocks[at('4 euros')].text]);
  });
});

describe('a long block', () => {
  test('is given by its places, word for word', () => {
    const t = 'One stands here. Two follows it.  Three is last.'; expect(pieces(t, ['One stands here.', 'Three is last.'])).toBe('One stands here. … Three is last.'); expect(pieces(t, ['Two follows it.', 'Three is last.'])).toBe('… Two follows it.  Three is last.'); expect(pieces(t, ['Four'])).toBe(null);
  });
  test('shows the sentence that was found, not its beginning', () => {
    const long = [...Array(14)].map((_, i) => `In year ${i + 1} the villagers repaired the mill and wrote down who had carried the stones up the hill.`).join(' '), d = page('The mill', p(`${long} The wheel was carved from oak by a travelling carpenter. ${long}`) + p(...FILL)), r = answer(d, 'What wood is the wheel?', {});
    expect(r.text).toContain('carved from oak'); expect(r.text.length).toBeLessThan(1600);
  });
});

describe('a page of data', () => {
  const rows = [...Array(60)].map((_, i) => ({ id: `quay-${i}`, place: i === 41 ? 'Otter Bay' : `Berth ${i}`, depth: i + 0.5, notes: 'a "quoted, word" [here] and {there}' })), text = JSON.stringify({ made: '2026-01-02', count: 60, berths: rows });
  test('falls apart into its records and stays the text it was', () => {
    const R = records(text); expect(R.join('')).toBe(text); expect(R.filter(x => x.includes('Otter Bay')).map(x => (x.match(/"id"/g) || []).length)).toEqual([1]); expect(records(`[${'x'.repeat(4000)}]`)).toBe(null); expect(records('Prose with a [note] in it.')).toBe(null);
  });
  test('gives the record that was asked for and not its beginning', () => {
    const r = answer(numbered(fromPlain(text, false, false)), 'What is the depth at Otter Bay?', {}); expect(r.text).toContain('"place":"Otter Bay","depth":41.5'); expect(r.text.length).toBeLessThan(1600);
  });
});
