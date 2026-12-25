// what things cost, with everything that belongs to the price: the plans beside each other, the note under a small mark, what is still to be added
// and what it costs later. all pages here are made up, and beside each case stands one where the same words mean something else
import { test, expect } from 'bun:test';
import { fromHtml } from '../src/page.js';
import { answer } from '../src/reply.js';
const page = (title, body) => { const d = fromHtml(`<!doctype html><html><head><title>${title}</title></head><body><main><h1>${title}</h1>${body}</main></body></html>`); d.blocks.forEach((b, i) => { b.id = i; }); d.page = [...d.blocks]; d.data = []; d.media ||= []; return d; };
const p = t => `<p>${t}</p>`, h = t => `<h2>${t}</h2>`, ul = (...L) => `<ul>${L.map(l => `<li>${l}</li>`).join('')}</ul>`, table = (head, ...rows) => `<table><tr>${head.map(c => `<th>${c}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;
const says = (d, q, exit, has = [], lacks = []) => { const r = answer(d, q), text = r.text; expect([r.exit, has.filter(x => !text.includes(x)), lacks.filter(x => text.includes(x))], `${q}\n${text}`).toEqual([exit, [], []]); };
const box = (name, ...L) => `<div><h3>${name}</h3>${L.map(p).join('')}</div>`;
const KILN = page('Kiln time', box('Shelf', '€12 a firing') + box('Half kiln', '€30 a firing') + box('Whole kiln', '€55 a firing') + p('Prices do not include glaze and exclude VAT.'));
test('asked what it costs, all that is sold side by side is shown, and what holds for all of it', () => {
  for (const q of ['What does it cost?', 'How much is it?', 'prices', 'What are the prices?', 'How much does a firing cost?']) says(KILN, q, 0, ['€12', '€30', '€55', 'exclude VAT']);
  says(KILN, 'How much is the half kiln?', 0, ['€30', 'exclude VAT'], ['€12', '€55 a']);
  // which one is the cheapest is not said, and not worked out
  says(KILN, 'What is the cheapest option?', 3, ['€12', '€55']);
});
test('rows, columns and items are plans as well as boxes are', () => {
  const rows = page('Moorings', table(['Berth', 'Price a night'], ['Up to 8 m', '£14'], ['8 to 12 m', '£21'], ['Over 12 m', '£33']) + p('* Showers are extra.')); says(rows, 'What does it cost?', 0, ['£14', '£21', '£33']);
  says(page('Compare', table(['', 'Seed', 'Sprout', 'Tree'], ['Price a month', '€3', '€8', '€20'], ['Projects', '1', '5', 'No limit'])), 'What do the plans cost?', 0, ['€3', '€8', '€20', 'Seed']);
  says(page('Lens hire', ul('Wide lens: €18 a day', 'Long lens: €26 a day')), 'How much does it cost?', 0, ['€18', '€26']);
});
test('a deposit is no second thing on sale, and a plan is not taken for the longer name beside it', () => {
  says(page('Canoe hire', h('Price') + p('A canoe is £22 a day.') + h('Deposit') + p('We hold £50 until the canoe is back.')), 'How much does it cost to hire a canoe?', 0, ['£22'], ['£50']);
  const two = page('Prices', p('Loom costs $11 a month.') + p('Loom Max costs $27 a month.')); says(two, 'How much does Loom cost?', 0, ['$11'], ['$27']);
});
test('one product has one price, with what stands beside it', () => {
  const lamp = page('Tarn lamp', '<div><b>€84</b> <button disabled>Sold out</button></div>' + p('A lamp for a small desk. At 5 W it costs little to run.')); says(lamp, 'How much does it cost?', 0, ['€84', 'Sold out']); says(lamp, 'What is the price?', 0, ['€84']);
});
test('a menu is no price', () => { const d = fromHtml('<title>Quern</title><header><nav><a href="/">Quern</a> <a href="/pricing">Pricing</a> <a href="/docs">Docs</a></nav></header><main><h1>Quern grinds logs</h1><p>Quern turns log files into tables.</p></main>'); d.blocks.forEach((b, i) => { b.id = i; }); d.page = [...d.blocks]; d.data = []; d.media ||= []; const r = answer(d, 'What does it cost?'); expect([r.exit === 0, r.text.includes('Pricing Docs')], r.text).toEqual([false, false]); });

const NOTE = 'Sundays cost £12 more.';
test('a small digit or letter behind a price is a note, wherever its line stands', () => {
  for (const [mark, line] of [['<sup>1</sup>', '<sup>1</sup> '], ['<sup>2</sup>', '<sup>2</sup> '], [' (b)', '(b) '], ['*', '* '], ['†', '† ']]) {
    says(page('Court hire', table(['Court', 'Per hour'], ['Indoor', `£24${mark}`], ['Outdoor', '£15']) + p('Bring your own balls.') + p(line + NOTE)), 'What does the indoor court cost?', 0, ['£24', NOTE], ['£15']);
    says(page('Court hire', p(`The indoor court costs £24 an hour${mark}.`) + p('Bring your own balls.') + h('Notes') + p(line + NOTE)), 'What does the indoor court cost?', 0, ['£24', NOTE]);
  }
});
test('square metres are no note, and neither is a count or a line for another mark', () => {
  const hut = page('Hut', p('The floor of the hut is 14 m<sup>2</sup>.') + p('The hut costs £90<sup>1</sup> a night.') + p('<sup>1</sup> Two nights at least.') + p('<sup>2</sup> Without the porch.')); says(hut, 'How big is the floor of the hut?', 0, ['14 m2'], ['porch']); says(hut, 'What does the hut cost a night?', 0, ['£90', 'Two nights'], ['porch']);
  says(page('Rooms', p('Room 2 costs £40.') + p('2 Beds are in it.')), 'What does room 2 cost?', 0, ['£40'], []);
});
test('what it costs later, and what is not in it, belongs to the price', () => {
  const host = page('Hosting', box('Nest', '€3 a month', 'Then €9 a month after the first year') + box('Loft', '€6 a month', 'Renews at €14') + p('Our office has a cat.')); says(host, 'What does Nest cost?', 0, ['€3', 'Then €9'], ['€6', 'cat']); says(host, 'What does Loft cost?', 0, ['€6', 'Renews at €14'], ['€3']); says(host, 'What does it cost?', 0, ['€3', 'Then €9', '€6', 'Renews at €14']);
  says(page('Prices', table(['Plan', 'Price'], ['Solo', '€5'], ['Duo', '€8']) + h('Terms') + p('All prices exclude VAT.')), 'What does Duo cost?', 0, ['€8', 'exclude VAT'], ['€5']);
  // what is said of other prices is not said of this one
  says(page('Prices', table(['Plan', 'Price'], ['Solo', '€5'], ['Duo', '€8']) + h('Hardware') + p('Hardware prices exclude VAT.')), 'What does Duo cost?', 0, ['€8'], ['VAT']);
});
