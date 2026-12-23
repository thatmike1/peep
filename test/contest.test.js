// what happens when no passage answers in the words of the question: the statement that stands out is shown as uncertain, and
// a page that does not say it stays a miss, with the places to look.
import { test, expect, describe } from 'bun:test';
import { fromHtml } from '../src/page.js';
import { apart, MODES } from './apart.js';

for (const mode of MODES) describe(mode.name, () => {
const { answer: ask } = apart(mode);
const FARM = '<title>Oak Farm</title><h1>Oak Farm</h1><h2>Staying</h2><p>A bed in the barn is 240 kr a night. Blankets are included.</p><h2>Riding</h2><p>Riders have to be 12 or older.</p><p>If you fall ill, we give back half of the fee.</p><h2>People</h2><p>The farmer is Greta Holm. She passed the farm on to her son in 2019.</p><h2>Way</h2><p>Bus 9 stops at the gate.</p><h2>Shop</h2><p>Honey is sold from Friday to Sunday.</p>';
test('a passage in other words is shown, and called uncertain', async () => {
  for (const [q, has] of [['What is the minimum age for horse riding?', '12 or older'], ['Which public transport goes there?', 'Bus 9'], ['Do I get a refund when I am sick?', 'half of the fee'], ['What is the price of a dorm bed?', '240 kr']]) { const r = await ask(FARM, q); expect([q, r.exit === 1, r.text.includes(has)]).toEqual([q, false, true]); if (r.exit === 3) expect(r.text).toMatch(/\[(?:UNCERTAIN|PARTIAL)/); }
});
test('what the page does not say stays a miss, or at least unsure', async () => {
  for (const q of ['Is there a sauna?', 'Do you have a swimming pool?', 'What is the wifi password?', 'How many cows are there?']) expect([q, (await ask(FARM, q)).exit]).toEqual([q, 1]);
  for (const q of ['How much is the honey?', 'What does the bus cost?', 'How old is the farmer?', 'When was the barn built?', 'Who built the barn?', 'How much is a single room?', 'How fast does the bus go?']) expect([q, (await ask(FARM, q)).exit === 0]).toEqual([q, false]);
});
test('many equal places are no answer', async () => { const r = await ask('<title>Sizes</title><h1>Sizes</h1>' + ['Red', 'Blue', 'Green', 'White', 'Black', 'Grey'].map(c => `<h2>${c}</h2><p>The ${c.toLowerCase()} rope is ${c.length} m long.</p>`).join(''), 'How long is the yellow rope?'); expect(r.exit).not.toBe(0); expect((r.text.match(/m long/g) || []).length).toBeLessThan(5); });
test('a miss names the nearest places', async () => { const r = await ask(FARM, 'How long does the bus take?'); expect(r.exit).toBe(1); expect(r.near).toContain(fromHtml(FARM).blocks.findIndex(b => b.text.startsWith('Bus 9'))); });
test('a runner-up about something else is not printed with the answer', async () => { const r = await ask('<title>Studio</title><h1>Studio</h1><h2>Your files</h2><p>We keep every picture for two days and then delete it.</p><h2>Prices</h2><p>A picture costs $4. Orders arrive within 9 days, and the shop holds a parcel for 14 days.</p>', 'How long do you keep my picture?'); expect(r.exit).toBe(0); expect(r.text).toContain('two days'); expect(r.text).not.toContain('14 days'); });
test('a double room, a runtime and a museum do not pass for what was asked', async () => {
  expect((await ask('<title>Inn</title><h1>Inn</h1><p>A double room is €80.</p>', 'How much is a single room?')).exit).not.toBe(0); expect((await ask('<title>P40 printer</title><h1>P40 printer</h1><p>The printer runs 9 hours on one charge.</p>', 'How fast does the printer print?')).exit).not.toBe(0); expect((await ask('<title>P40 printer</title><h1>P40 printer</h1><p>It prints 30 pages per minute.</p>', 'How fast does the printer print?')).exit).toBe(0);
  expect((await ask('<title>Aldous</title><h1>Aldous</h1><p>His picture hangs in the National Museum in Oslo.</p>', 'What nationality was Aldous?')).exit).not.toBe(0);
});
test('a head count is no size, and a free service is no price', async () => {
  const isle = 'Skarholm is an island with 640 residents.'; expect((await ask(`<title>Skarholm</title><h1>Skarholm</h1><p>${isle}</p>`, 'How big is the island?')).exit).not.toBe(0); expect((await ask(`<title>Skarholm</title><h1>Skarholm</h1><p>${isle} It covers 12 square kilometres.</p>`, 'How big is the island?')).text).toContain('12 square');
  const cam = '<title>Lumen C2 camera</title><h1>Lumen C2 camera</h1><h2>Guarantee</h2><p>Lumen repairs faults free of charge for three years.</p>'; expect((await ask(cam, 'What does it cost?')).exit).not.toBe(0); expect((await ask(cam + '<h2>Price</h2><p>It costs $310.</p>', 'What does it cost?')).text).toContain('$310'); expect((await ask('<title>Town museum</title><h1>Town museum</h1><p>Admission is free.</p>', 'What does it cost?')).text).toContain('Admission is free');
});
});
