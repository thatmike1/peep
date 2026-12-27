// what lies near the thing that was asked about is no sure answer: its neighbour, its opposite, another measure, another place, nobody for who. every page is made up
import { describe, expect, test } from 'bun:test';
import { fromHtml } from '../src/page.js';
import { answer } from '../src/reply.js';

const page = (title, body) => { const d = fromHtml(`<!doctype html><html lang="en"><head><title>${title}</title></head><body><main><h1>${title}</h1>${body}</main></body></html>`, { url: 'https://example.org/x' }); d.blocks.forEach((b, i) => { b.id = i; }); d.page = [...d.blocks]; d.data = []; d.media ||= []; d.size = 2000; return d; };
const p = (...t) => t.map(x => `<p>${x}</p>`).join(''), h = t => `<h2>${t}</h2>`;

describe('a line about something near it is not enough', () => {
  const SETS = [
    [page('Nursery', p('Roses are sold in spring; tulips are only shown in the garden.')), [['Are roses sold?', true], ['Are tulips sold?', false], ['When are tulips sold?', false]]],
    [page('Bulbs', p('Roses are sold in spring. Tulips are only shown in the garden.')), [['Are tulips sold?', false], ['When are tulips sold?', false]]],
    [page('Seeds', p('Roses cost 4 euros. Tulips are a gift from the school.', 'We are open every day.')), [['How much do roses cost?', true], ['How much do tulips cost?', false]]],
    [page('Two museums', p('The clock museum closes at 17:00; the harp museum is being rebuilt.')), [['When does the clock museum close?', true], ['When does the harp museum close?', false]]],
    [page('Harbour guide', p('Guided walks are offered in the old town. They start at the fountain.')), [['Are guided walks offered in the old town?', true], ['Are guided walks offered in the new town?', false]]],
    [page('Crates', p('The oak crate is 60 cm wide.')), [['How wide is the oak crate?', true], ['How tall is the oak crate?', false]]],
    [page('Orbit X2 cordless drill', p('The motor runs for 40 minutes.') + h('More drills') + '<ul><li>Orbit X5 €189 brushless motor, sold out</li></ul>'), [['Does the Orbit X2 have a brushless motor?', false]]],
    [page('Marlin 5.2', p('Marlin 5.2 supports Node 20.10, 20.11 and 20.12 (as of 5.2.8). It is the latest release of its series.')), [['When was Marlin 5.2 released?', false]]],
    [page('Volunteers', '<ul><li>What to wear</li><li>Travel costs</li></ul>' + p('Print it out and bring it along.')), [['Are travel costs paid?', false]]],
    [page('Trip to the coast', p('Tell us by 10 May about tablets your child takes.', 'The coach leaves at 8:00.')), [['What should my child bring?', false]]],
    [page('Parcels', p('A light parcel costs 5 euros to send.', 'The narrow gate opens at 7:00.', 'A standard parcel arrives in three days.')), [['How much does a light parcel cost to send?', true], ['How much does a heavy parcel cost to send?', false], ['When does the wide gate open?', false], ['When does a standard parcel arrive?', true], ['When does an express parcel arrive?', false]]],
    [page('Dog rules', p('Dogs must be on a lead of at most 2 metres.')), [['How long may the lead be?', true]]],
    [page('Kiln controllers', h('Ember 2') + p('The Ember 2 stores 12 programmes and reads type K probes.', 'It switches up to 30 amps. The case is steel.') + h('Ember 3') + p('The Ember 3 is covered for three years.')), [['How long is the Ember 3 covered?', true], ['How long is the Ember 2 covered?', false]]],
  ];
  for (const [d, L] of SETS) test(d.title, () => { for (const [q, there] of L) { const r = answer(d, q); expect([q, there ? r.exit !== 1 : r.exit !== 0]).toEqual([q, true]); } });
  test('the opposite of what was asked, and the deed with another name', () => {
    const d = page('Lakeside', p('Towels can be rented at the desk for 3 euros.', 'The ferry leaves Morrow at 9:15 and arrives in Hask at 10:40.', 'The oldest boat was built by Jonas Hart.', 'Ullo was founded by Mart Saar in 1998.'));
    for (const [q, word] of [['How much does it cost to buy a towel?', '“buy”'], ['Who built the largest boat?', '“largest”'], ['When does the ferry arrive in Morrow?', 'arrive in Morrow']]) { const r = answer(d, q); expect([q, r.exit]).toEqual([q, 3]); expect(r.text.split('\n').at(-1)).toContain(word); }
    for (const [q, has] of [['How much does it cost to rent a towel?', '3 euros'], ['When does the ferry arrive in Hask?', '10:40'], ['Who founded Ullo?', 'Mart Saar']]) { const r = answer(d, q); expect([q, r.exit]).toEqual([q, 0]); expect(r.text).toContain(has); }
  });
  test('the opposite does answer a yes or no question', () => {
    const d = page('Branches', h('Mill Lane') + p('Monday to Thursday 09:00 to 16:30.', 'Friday closed.')); for (const [q, has] of [['Is the Mill Lane branch open on Friday?', 'Friday closed'], ['Is the Mill Lane branch open on Wednesday?', 'Monday to Thursday']]) { const r = answer(d, q); expect([q, r.exit]).toEqual([q, 0]); expect(r.text).toContain(has); }
  });
  test('who is somebody: one name alone beside the deed, and no thing, no day and no way', () => {
    const d = page('Mill notes', p('Water runs the mill.', 'Kim runs the laser course on Mondays.', 'The hall was painted by Kim.', 'Fresh bread is sold by weight.', 'Sven broke the record on the lake in 2021.', 'Rust ruined the old gate.', 'The gate has rust on every hinge, and water stands below it.'));
    for (const [q, has] of [['Who runs the laser course?', 'Kim runs'], ['Who broke the record on the lake?', 'Sven']]) { const r = answer(d, q); expect([q, r.exit === 1]).toEqual([q, false]); expect(r.text).toContain(has); }
    for (const q of ['Who runs the mill?', 'Who sells the bread?', 'Who ruined the old gate?']) expect([q, answer(d, q).exit === 0]).toEqual([q, false]);
  });
  test('a place in a yes or no question has to stand near the answer', () => {
    const d = page('Park gate', p('We take cards at the gate.', 'Dogs are not allowed in the visitor centre.')); expect(answer(d, 'Are dogs allowed in the visitor centre?').exit).toBe(0); const r = answer(d, 'Are dogs allowed in the restaurant?'); expect(r.exit).not.toBe(0);
  });
});

describe('more of the page', () => {
  const LONG = page('Sauna rules', p('The sauna opens at 15:00.', 'Towels are 3 euros.', 'Wood is delivered in autumn.', 'The lake is two metres deep there.', 'Benches are oiled once a year.'));
  test('takes nothing back', () => { for (const q of ['When does the sauna open?', 'How deep is the lake?', 'What does a towel cost?']) { const a = answer(LONG, q), b = answer(LONG, q, { more: true }); expect([q, a.exit]).toEqual([q, 0]); expect([q, b.exit]).toEqual([q, 0]); for (const l of a.units[0].passages.flatMap(x => x.lines).filter(l => l.role === 'answer')) expect(b.text).toContain(l.text); } });
});
