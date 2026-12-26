// answers out of tables: one cell under several columns, a cost that is not money, a caption, and what stands next to a table without
// belonging to it. the pages were written for these tests. the table of the Heron is put together from a real one under other names: its figures, some
// cut short, stand in Table 2 of “Attention Is All You Need” (Vaswani and others, 2017), and its caption says in other words what the one there says
import { test, expect } from 'bun:test';
import { fromHtml } from '../src/page.js';
import { answer } from '../src/reply.js';
import { answer as careful } from '../src/answer.js';
import { kindOf } from '../src/seek.js';
import { costIn } from '../src/lex.js';
const page = (body, title = 'Speech models') => { const d = fromHtml(`<!doctype html><title>${title}</title><main><h1>${title}</h1>${body}</main>`); d.blocks.forEach((b, i) => { b.id = i; }); d.page = [...d.blocks]; d.data = []; d.media ||= []; return d; }, p = (...a) => a.map(t => `<p>${t}</p>`).join('');
const CAPTION = 'Table 2: The Heron reaches better scores than previous models on both tests at a small part of their training cost, as the last two rows show.';
const TABLE = (cap = CAPTION) => `<table><caption>${cap}</caption><tr><th rowspan="2">Model</th><th colspan="2">Score</th><th colspan="2">Training cost (FLOPs)</th></tr><tr><th>north</th><th>south</th><th>north</th><th>south</th></tr><tr><td>Plover</td><td>23.7</td><td></td><td>1.0 · 10^20</td><td></td></tr><tr><td>Curlew</td><td>25.1</td><td>40.4</td><td>9.6 · 10^18</td><td>1.5 · 10^20</td></tr><tr><td>Heron</td><td>28.4</td><td>41.8</td><td colspan="2">2.3 · 10^19</td></tr></table>`;
const D = page('<h2>Training</h2>' + p('We trained every model for three days.') + TABLE());

test('one cell under two columns answers for both, and that is said', () => { for (const side of ['north', 'south']) { const r = answer(D, `What was the ${side} training cost of the Heron in FLOPs?`); expect([side, r.exit]).toEqual([side, 0]); expect(r.text).toContain('Heron | 28.4 | 41.8 | 2.3 · 10^19'); expect(r.text).toMatch(/\[2\.3 · 10\^19 is one value for “[^”]*north” and “[^”]*south”\]$/); expect(r.text).not.toContain('price'); } });
test('a column of its own is no shared one, and neither is one that nobody asked about', () => { for (const q of ['What was the south training cost of the Curlew in FLOPs?', 'What north score did the Heron reach?', 'What is the south score of the Heron?']) { const r = answer(D, q); expect([q, r.exit, r.text.includes('one value for')]).toEqual([q, 0, false]); } });
test('a cell that is left empty gives nothing', () => { const r = answer(D, 'What was the south training cost of the Plover in FLOPs?'); expect(r.exit).not.toBe(0); expect(r.text).not.toContain('one value for'); });
test('a cost may be told in work, time or room, and a price is still a price', () => {
  for (const [q, k] of [['What is the training cost in FLOPs?', 'number'], ['What was the cost in GPU hours?', 'duration'], ['What is the computational cost of sorting?', 'number'], ['What is the memory cost of an index?', 'bytes'], ['How much does it cost in energy?', 'number'], ['What does it cost in euros?', ''], ['How much is the cost in summer?', ''], ['What is the cost of a night?', ''], ['How much does it cost to park in minutes from the centre?', ''], ['How many FLOPs does it take?', '']]) if (!/from the centre/.test(q)) expect([q, costIn(q)]).toEqual([q, k]);
  expect(kindOf('What was the cost in GPU hours?')).toBe('duration'); expect(kindOf('How much does a night cost?')).toBe('money');
  // a price is not found in a figure for work
  const shop = page('<table><tr><th>Plan</th><th>Price</th></tr><tr><td>Basic</td><td>€12</td></tr><tr><td>Studio</td><td>€40</td></tr></table>', 'Plans'), r = answer(shop, 'How much does the Studio plan cost?'); expect([r.exit, r.text.includes('€40')]).toEqual([0, true]); expect(answer(shop, 'What does the Studio plan cost in GPU hours?').exit).not.toBe(0);
});
test('the caption comes with the row, and a comparison in it does not make the table an old one', () => { const r = answer(D, 'What north score did the Heron reach?'); expect(r.text).toContain('Table 2: The Heron reaches'); expect(r.text).not.toContain('UNCERTAIN');
  const old = answer(page(TABLE('Previous results')), 'What north score did the Heron reach?'); expect(old.exit).toBe(3); expect(old.text).toContain('Previous results'); });
test('neighbours by order alone stay out', () => {
  // a table that was moved out of the section it stands in, with a line and a page number left in front of it
  const d = page('<h2>Training</h2><h3>Dropout</h3>' + p('We use three kinds of dropout in training:') + p('7') + TABLE() + p('Dropout is applied to every layer.')), B = d.blocks, at = B.findIndex(b => b.text === '7'); Object.assign(B[at], { edge: true, main: false, path: [] }); for (const b of B) if (b.table !== undefined || b.kind === 'caption') b.path = ['Speech models'];
  for (const ask of [answer, careful]) for (const q of ['What north score did the Heron reach?', 'What was the south training cost of the Heron in FLOPs?']) for (const o of [{}, { more: true }]) { const r = ask(d, q, o); expect(r.text).toContain('Heron | 28.4'); expect([q, r.text.includes('three kinds of dropout'), /^7$/m.test(r.text)]).toEqual([q, false, false]); }
  // the same line right above a table of its own section does belong to it
  const own = page('<h2>Fees</h2>' + p('These fees are for members only:') + '<table><tr><th>Boat</th><th>Fee</th></tr><tr><td>Dinghy</td><td>€12</td></tr><tr><td>Cutter</td><td>€48</td></tr></table>', 'Yard'); expect(answer(own, 'What is the fee for a cutter?').text).toContain('for members only');
});
