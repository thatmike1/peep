// the asker's own case against the limits a page gives: ranges, days, dates and versions. all pages here are made up. beside what has to be
// found stands what must not be: a figure on two lines or on none, another measure, another table
import { test, expect } from 'bun:test';
import { fromHtml } from '../src/page.js';
import { answer } from '../src/reply.js';
const page = (title, body) => { const d = fromHtml(`<!doctype html><html><head><title>${title}</title></head><body><main><h1>${title}</h1>${body}</main></body></html>`); d.blocks.forEach((b, i) => { b.id = i; }); d.page = [...d.blocks]; d.data = []; d.media ||= []; return d; };
const p = t => `<p>${t}</p>`, h = t => `<h2>${t}</h2>`, ul = (...L) => `<ul>${L.map(l => `<li>${l}</li>`).join('')}</ul>`, table = (head, ...rows) => `<table><tr>${head.map(c => `<th>${c}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;
const says = (d, q, exit, has = [], lacks = []) => { const r = answer(d, q), text = r.text; expect([r.exit, has.filter(x => !text.includes(x)), lacks.filter(x => text.includes(x))], `${q}\n${text}`).toEqual([exit, [], []]); };

const LESSON = page('Sailing lessons', p('Lessons run from April to October.') + h('If you cancel') + table(['Notice you give', 'You get back'], ['More than 30 days', 'Everything but a £15 fee'], ['8 to 30 days', 'Half of what you paid'], ['7 days or less', 'Nothing']) + p('Gift vouchers are never paid back in cash.'));
test('the row whose days hold the asker’s own, and not the one that shares a word', () => {
  says(LESSON, 'I cancel 12 days before my lesson, what do I get back?', 0, ['8 to 30 days', 'Half'], ['Nothing', 'Everything']); says(LESSON, 'What do I get back if I cancel 3 days before?', 0, ['7 days or less', 'Nothing'], ['Half']);
  says(LESSON, 'I give six weeks of notice, what do I get back?', 0, ['More than 30 days'], ['Half']);
  // what the page says beside the table to limit it comes along
  says(LESSON, 'I cancel 12 days before my lesson, what do I get back?', 0, ['Gift vouchers are never']);
});
test('a bound belongs to one row where the page says so, and to two where it does not', () => {
  says(LESSON, 'I cancel 30 days before my lesson, what do I get back?', 0, ['8 to 30 days'], ['More than 30']); const post = page('Parcel rates', table(['Weight', 'Rate'], ['Up to 5 kg', '€6'], ['5 to 15 kg', '€11'], ['15 to 30 kg', '€19']));
  says(post, 'What is the rate for a 9 kg parcel?', 0, ['€11'], ['€19', '€6']); says(post, 'What is the rate for a 5 kg parcel?', 3, ['€6', '€11', '5 kg fits 2'], ['€19']); says(post, 'What is the rate for a 40 kg parcel?', 3, ['€6', '€11', '€19', 'none of these lines']);
  // grams and kilograms are one measure
  says(post, 'What is the rate for a parcel of 800 g?', 0, ['€6'], ['€11']);
});
test('people, in a table that has only figures, in a list and in one paragraph', () => {
  says(page('Boat hire', table(['Passengers', 'Price'], ['1 to 4', '£60'], ['5 to 8', '£95'], ['9 to 12', '£130'])), 'What is the price for seven people?', 0, ['£95'], ['£60', '£130']);
  says(page('Group visits', ul('Groups under 10 people: £8 a head', 'Groups of 10 to 25 people: £6 a head', 'Groups over 25 people: £5 a head')), 'What does a group of 18 people pay a head?', 0, ['£6'], ['£8 a', '£5 a']);
  says(page('Late books', p('Up to 3 days late costs nothing. From 4 to 14 days late you pay 20p a day. After 14 days we ask for the price of the book.')), 'What do I pay for a book that is 9 days late?', 0, ['4 to 14 days late you pay 20p']);
});
test('an age is no stretch of time', () => {
  const zoo = page('Zoo tickets', p('Children under 4 come in free. Children aged 4 to 14 pay £9. Everybody else pays £17.') + h('Refunds') + table(['You cancel', 'Refund'], ['More than 7 days before', 'All of it'], ['1 to 7 days before', 'Half']));
  says(zoo, 'What does a 9 year old pay?', 0, ['aged 4 to 14 pay £9'], ['Half', 'All of it']); says(zoo, 'What refund is there if I cancel 5 days before?', 0, ['Half'], ['£9']);
});
test('one limit alone holds over it and is not passed on below it', () => {
  const shop = page('Doprava', p('Při nákupu nad 2 500 Kč je doprava zdarma. Neplatí to pro kola, u těch účtujeme 390 Kč.')); says(shop, 'Kolik stojí doprava při nákupu za 3 100 Kč?', 0, ['zdarma', '390 Kč']); says(shop, 'Kolik stojí doprava při nákupu za 1 200 Kč?', 3, ['nad 2 500 Kč', 'not of 1 200 Kč']);
});
test('without a figure that fits, one row alone is no answer: all of them are shown', () => { for (const q of ['I paid £12 for my lesson, what do I get back?', 'What do I get back?', 'Do I get my money back if I cancel?']) says(LESSON, q, 0, ['More than 30 days', '8 to 30 days', '7 days or less']); });
test('boxes side by side say for how many they are', () => {
  const plans = page('Plans', '<h3>Hut</h3><p>€0</p><ul><li>1 site</li></ul><h3>Barn</h3><p>€14 a month</p><ul><li>Up to 12 sites</li></ul><h3>Manor</h3><p>Talk to us</p><ul><li>From 13 sites</li></ul><p>Prices exclude VAT.</p>');
  says(plans, 'How much is it for 5 sites?', 0, ['€14 a month', 'Up to 12', 'exclude VAT'], ['Talk to us']); says(plans, 'How much is it for 40 sites?', 0, ['Talk to us', 'From 13'], ['€14']);
});
const FERRY = page('Timetable', '<table><caption>Lindow to Marsh Head</caption><tr><th>Departs</th><th>Days</th></tr><tr><td>06:40</td><td>Mon to Fri</td></tr><tr><td>11:15</td><td>Daily</td></tr><tr><td>16:05</td><td>Daily except Sunday</td></tr></table><table><caption>Marsh Head to Lindow</caption><tr><th>Departs</th><th>Days</th></tr><tr><td>08:20</td><td>Weekdays</td></tr><tr><td>18:30</td><td>Mon to Sat</td></tr></table>');
test('a day of the week falls inside "Mon to Sat", and the way is the one that was asked for', () => {
  says(FERRY, 'Which ferries leave from Marsh Head on Saturday?', 0, ['Marsh Head to Lindow', '18:30'], ['08:20', '11:15']); says(FERRY, 'Which ferries leave from Lindow on Sunday?', 0, ['11:15'], ['16:05', '06:40', '18:30']);
  const bank = page('Branches', '<h2>Mill Lane</h2><p>Monday to Thursday 09:00 to 16:30</p><p>Friday closed</p><h2>Station</h2><p>Monday to Friday 10:00 to 18:00</p><p>Saturday 10:00 to 13:00</p>'); says(bank, 'Is the Mill Lane branch open on Wednesday?', 0, ['09:00 to 16:30'], ['18:00', '13:00']); says(bank, 'Is the Mill Lane branch open on Friday?', 0, ['Friday closed'], ['10:00 to 18:00']);
});
test('a date falls inside a closure, and one outside it does not', () => {
  const pool = page('Lido', p('The lido is open every morning.') + p('The lido is closed for cleaning from 3 to 14 March 2027.')); says(pool, 'Can I visit the lido on 9 March 2027?', 0, ['3 to 14 March 2027']); expect(answer(pool, 'Can I visit the lido on 20 March 2027?').exit).not.toBe(0);
});
test('a version the page does not name is held against the one it needs, and the comparing is left to the reader', () => {
  const lib = page('Fennel', p('Fennel reads feeds.') + p('Streaming needs Node 20.6 or newer.')); says(lib, 'Can I use streaming on Node 18.2?', 3, ['20.6 or newer', '18.2 itself is not named']); expect(answer(lib, 'Can I use compression on Node 18.2?').exit).not.toBe(0);
});
test('for free: each line that gives it to somebody, and none that only has the word', () => {
  const m = page('Mill museum', '<dl><dt>Tickets</dt><dd>Adults £8, under-16s free</dd><dt>Free entry</dt><dd>Every first Monday. Special shows still cost £4.</dd><dt>Access</dt><dd>The mill is step-free.</dd></dl>'); says(m, 'When can I get in for free?', 0, ['under-16s free', 'first Monday', '£4'], ['step-free']);
});
test('the one limit of age on a page is held against the asker’s own', () => {
  const kart = page('Kart track', p('Drivers must be over 16.') + p('A race costs €18 and lasts 10 minutes.') + p('We lend helmets.')); says(kart, 'I am 14, can I drive a kart?', 3, ['over 16'], ['€18']); says(kart, 'Can I rent a boat? I am 14', 1, [], ['€18']);
});
test('a day is asked for on a page whose ranges name no month', () => { const r = answer(page('Lake', p('Boats hold 1 to 2 people.') + p('The pier is 40 m long.')), 'Is it open on 12 May?'); expect(r.exit).not.toBe(0); });
test('a dump of figures is read once and not from each of them to its end', () => {
  const dump = page('Readings', p('2.0 '.repeat(4000)) + p('The meter costs €40.')); const t = performance.now(); for (const q of ['What does it cost?', 'How long does it take?', 'Compare price and weight']) answer(dump, q); expect(performance.now() - t).toBeLessThan(4000);
});
