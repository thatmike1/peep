// "every" and "all" reach as far as the place where they stand. the heading of another thing, or a narrowing later in the sentence, is stronger. the
// line that answers is the one that is called the answer, and --more takes nothing back. every page is made up
import { describe, expect, test } from 'bun:test';
import { fromHtml } from '../src/page.js';
import { answer } from '../src/reply.js';

const page = (title, body) => { const d = fromHtml(`<!doctype html><html lang="en"><head><title>${title}</title></head><body><main><h1>${title}</h1>${body}</main></body></html>`, { url: 'https://example.org/x' }); d.blocks.forEach((b, i) => { b.id = i; }); d.page = [...d.blocks]; d.data = []; d.media ||= []; d.size = 2000; return d; };
const p = (...t) => t.map(x => `<p>${x}</p>`).join(''), h = t => `<h2>${t}</h2>`, list = (...t) => `<ul>${t.map(x => `<li>${x}</li>`).join('')}</ul>`, lines = r => r.units.flatMap(u => u.passages.flatMap(x => x.lines));
const ROOMS = h('Old mill') + list('Double room: 58 euros a night', 'Single room: 41 euros a night');
const check = (d, q, has, not = [], exit = 0) => { const r = answer(d, q, {}); expect([q, r.exit, has.filter(x => !r.text.includes(x)), not.filter(x => r.text.includes(x))]).toEqual([q, exit, [], []]); return r; };

describe('a charge for every one of them', () => {
  test('stays under the heading of another thing', () => {
    check(page('Mill hostel', ROOMS + h('Boat shed') + p('Every booking is charged 6 euros extra for heating.')), 'How much is a double room?', ['58 euros'], ['6 euros']);
    // the cabins have no price of their own here, so nobody can tell whether the rise is meant for them alone. it is shown with that remark
    const open = check(page('Forest camp', h('Tents') + list('Small tent: 17 euros a night', 'Large tent: 26 euros a night') + h('Cabins') + p('All prices rise by 5 euros in July.')), 'How much is a small tent?', ['17 euros', '5 euros in July']); expect(open.text.split('\n').at(-1)).toContain('what stands under “Cabins” may be said of that alone');
    check(page('Forest camp', h('Tents') + list('Small tent: 17 euros a night', 'Large tent: 26 euros a night') + h('Cabins') + p('A cabin is 60 euros a night.', 'All prices rise by 5 euros in July.')), 'How much is a small tent?', ['17 euros'], ['5 euros in July']);
    check(page('North pier', h('Restaurant') + p('A three course menu costs 29 euros.') + h('Aquarium') + p('Admission is 14 euros. Every visitor pays 2 euros more in August.')), 'How much is the menu at the restaurant?', ['29 euros'], ['2 euros more']);
  });
  test('is narrowed by what comes later in the sentence', () => {
    check(page('Lakeside boats', h('Prices') + list('Rowing boat: 12 euros an hour', 'Pedal boat: 15 euros an hour') + p('Every booking for the sailing school is charged 9 euros extra.')), 'What does a rowing boat cost?', ['12 euros'], ['9 euros']);
    const two = page('Two museums', h('Tickets') + list('Clock museum: 8 euros', 'Glass museum: 11 euros') + p('A fee of 2 euros is added to every ticket, but only at the glass museum.')); check(two, 'What is the price of the clock museum?', ['8 euros'], ['2 euros']); check(two, 'What is the price of the glass museum?', ['11 euros', '2 euros']);
    check(page('Ferry line', h('Fares') + list('Car: 34 euros', 'Bicycle: 6 euros') + p('All fares in the night boat are 10 euros higher.')), 'How much does a car cost?', ['34 euros'], ['10 euros']);
  });
  test('comes along where it is said of all, of some of the very thing, or under a heading that names a matter', () => {
    check(page('Old spa', h('Entry') + list('Day ticket: 23 euros', 'Evening ticket: 15 euros') + h('Payment') + p('Every ticket is charged 1 euro extra as a city tax.')), 'What does a day ticket cost?', ['23 euros', '1 euro extra']);
    check(page('City bikes', h('Hire') + list('Road bike: 21 euros a day', 'Cargo bike: 38 euros a day') + h('Good to know') + p('All hires cost 4 euros more at weekends.')), 'What does it cost to hire a cargo bike?', ['38 euros', '4 euros more']);
    check(page('Garden plots', h('Rent') + p('A plot is 24 pounds a year.') + h('Sheds') + p('A shed is 30 pounds a year.', 'Every shed on the north side is 6 pounds more.')), 'How much is a shed?', ['30 pounds', '6 pounds more']);
  });
});

test('the line about the thing itself is the answer, and a neighbour with a price by the night changes nothing', () => {
  const r = check(page('Mill hostel', ROOMS), 'How much is a double room?', ['58 euros']), L = lines(r); expect(L.filter(l => l.role === 'answer').map(l => l.text)).toEqual(['Double room: 58 euros a night']); expect(L.some(l => l.role === 'qualified')).toBe(false);
});

test('more of the page takes nothing back', () => {
  const body = h('Pool') + p('The pool opens at seven.', 'A swim costs 6 euros.') + h('Sauna') + p('The sauna costs 14 euros.', 'Towels are lent for 2 euros.', 'The bar sells soup.') + h('Courses') + p('A course costs 80 euros.', 'Children learn to swim in ten lessons.');
  for (const q of ['How much does a swim cost?', 'When does the pool open?', 'Who teaches the courses?', 'What do towels cost?']) {
    const a = answer(page('Baths', body), q, {}), b = answer(page('Baths', body), q, { more: true }), has = new Set(lines(b).map(l => l.id)); if (a.exit === 1) continue; expect([q, b.exit <= a.exit && b.exit !== 1, lines(a).filter(l => l.role === 'answer' && !has.has(l.id)).length]).toEqual([q, true, 0]);
  }
});
