// what changes an answer stands with it: an extra charge, another hour, a closure, what a price leaves out. it is given in the words of the page, only
// where it covers the thing that was asked about, and a condition that the page does not know is no sure answer. every page is made up
import { describe, expect, test } from 'bun:test';
import { fromHtml } from '../src/page.js';
import { answer } from '../src/reply.js';
import { indexOf } from '../src/seek.js';
import { unrated } from '../src/turns.js';

const p = (...t) => t.map(x => `<p>${x}</p>`).join(''), h = t => `<h2>${t}</h2>`, table = (...R) => `<table>${R.map((c, k) => `<tr>${c.map(x => k ? `<td>${x}</td>` : `<th>${x}</th>`).join('')}</tr>`).join('')}</table>`, page = (t, ...body) => `<!doctype html><html lang="en"><head><title>${t}</title></head><body><main><h1>${t}</h1>${body.join('')}</main></body></html>`;
const doc = html => { const d = fromHtml(html, { url: 'https://example.org/x' }); d.blocks.forEach((b, i) => { b.id = i; }); d.page = [...d.blocks]; d.data = []; d.media ||= []; d.size = 2000; return d; }, ask = (html, q, o) => answer(doc(html), q, o);
const last = r => r.text.split('\n').at(-1), told = r => r.units.flatMap(u => u.passages.flatMap(x => x.lines));
// each: the question, the exit, what has to stand there, and what must not
const check = (html, L) => { for (const [q, exit, has = [], not = []] of L) { const r = ask(html, q); expect([q, r.exit, has.filter(x => !r.text.includes(x)), not.filter(x => r.text.includes(x)), r.text]).toEqual([q, exit, [], [], r.text]); } };

const CAMP = page('Lake camp', h('Camping'), p('A hut costs 40 euros a night.', 'A tent costs 9 euros a night.', 'Firewood lies behind the kitchen.', 'Dogs sleep for free in every tent.', 'On holiday weekends every pitch costs 4 euros more.'), h('Swimming'), p('A swim costs 3 euros.', 'The lake is watched in July.'), h('Bicycles'), p('A bicycle costs 12 euros a day.', 'A helmet is lent with it.', 'Electric bicycles cost 6 euros more.'));
describe('an extra charge', () => {
  test('stands with the price that it changes, as its own line, and the answer stays sure', () => {
    const r = ask(CAMP, 'How much does a tent cost?'), L = told(r); expect([r.exit, L.find(l => /tent costs/.test(l.text)).role, L.find(l => /holiday weekends/.test(l.text)).role]).toEqual([0, 'answer', 'qualified']);
  });
  test('stays with its own thing', () => check(CAMP, [['How much is a swim?', 0, ['3 euros'], ['4 euros more', '6 euros more']], ['How much is a bicycle?', 0, ['12 euros', '6 euros more'], ['4 euros more']], ['How much does a hut cost?', 0, ['40 euros', '4 euros more'], ['6 euros more']]]));
  test('holds for the rows of a table by the word over them', () => check(page('Theatre', table(['Seat', 'Price'], ['Stalls', '€45'], ['Balcony', '€30']), p('Programmes cost €6.', 'The bar opens an hour before.'), h('Evenings'), p('On premiere nights every seat costs €10 more.', 'Balcony seats cost €5 less on Tuesdays.')), [['How much is a seat in the stalls?', 0, ['€45', '€10 more'], ['€5 less']], ['How much is a balcony seat?', 0, ['€30', '€10 more', '€5 less']], ['How much is a programme?', 0, ['€6'], ['€10 more', '€5 less']]]));
  test('is found in other languages', () => check(page('Kemp', h('Ceník'), table(['Místo', 'Noc'], ['Stan', '180 Kč'], ['Karavan', '320 Kč']), h('Pravidla'), p('V červenci a srpnu je každé místo o 60 Kč dražší.', 'Pes platí 50 Kč.')), [['Kolik stojí noc ve stanu?', 0, ['180 Kč', 'o 60 Kč dražší'], ['320 Kč', 'Pes']], ['Kolik stojí pes?', 0, ['50 Kč'], ['180 Kč']]]));
  test('in another form of the word is still about that thing alone', () => check(page('Kino', h('Vstupné'), p('Lístek stojí 150 Kč.', 'Káva stojí 45 Kč.', 'V pondělí jsou všechny lístky o 50 Kč levnější.')), [['Kolik stojí lístek?', 0, ['150 Kč', 'o 50 Kč levnější']], ['Kolik stojí káva?', 0, ['45 Kč'], ['o 50 Kč levnější']]]));
  test('for whoever takes another thing stays there, also under one heading with it', () => check(page('Night train', h('Berths'), p('A berth in a cabin costs 48 euros.', 'Sheets lie on the bed.', 'Pillows are lent for free.', 'A seat costs 19 euros.'), h('Remarks'), p('Anyone alone in a cabin pays 30 euros more.', 'Berths do not include breakfast.')), [['How much is a berth?', 0, ['48 euros', '30 euros more', 'do not include breakfast']], ['How much is a seat?', 0, ['19 euros'], ['30 euros more', 'breakfast']]]));
  test('is no price by itself: what it is added to comes first', () => check(page('Skate hall', h('Good to know'), p('Every visit costs 2 francs less on Fridays.'), h('One visit'), table(['Who', 'Price'], ['Adult', '14 francs'], ['Child', '9 francs'])), [['How much is one visit for an adult?', 0, ['Adult | 14 francs', '2 francs less'], ['9 francs']]]));
});

describe('a condition in the question', () => {
  test('is answered by the ordinary line and the one that names it', () => { check(CAMP, [['How much does a tent cost on a holiday weekend?', 0, ['9 euros', '4 euros more']]]); });
  test('is not borrowed from another thing', () => {
    const boats = page('Harbour', h('Kestrel'), p('The Kestrel boat costs 6 euros.', 'It is painted red.', 'The Kestrel boat leaves at 7:30.'), h('Plover'), p('The Plover boat costs 9 euros.', 'It is painted blue.', 'On public holidays the Plover boat costs 11 euros.', 'The Plover boat leaves at 9:15 on Sundays.'));
    for (const [q, no] of [['How much is the Kestrel boat on public holidays?', '11 euros'], ['What time does the Kestrel boat leave on Sundays?', '9:15']]) { const r = ask(boats, q); expect([q, r.exit === 0 && r.text.includes(no), r.text.includes(no)]).toEqual([q, false, false]); }
    check(boats, [['How much is the Plover boat on public holidays?', 0, ['11 euros']]]);
  });
  test('that the page does not know is told, with the ordinary line, and never sure', () => {
    const r = ask(page('Cottages', h('Arrival'), p('Check-in is from 15:00.', 'Keys are at the desk.', 'On Sundays check-in is from 17:00.')), 'From when can I check in on Christmas Eve?'); expect([r.exit, r.text.includes('from 15:00'), last(r).includes('the page says nothing of “Christmas Eve”')]).toEqual([3, true, true]);
  });
  test('that is another thing and no time leaves the page without an answer', () => { check(page('Moorhen', p('The setup fee is $41.')), [['What is the setup fee for Bittern?', 1]]); });
});

describe('what stands under another heading', () => {
  const MUSEUM = page('Pottery museum', h('Visiting'), p('The museum is open every day from 10:00 to 17:00.', 'A ticket costs 9 euros.', 'A guided tour takes 45 minutes.'), h('News'), p('We are painting the halls and stay closed until 12 May.', 'The shop has new postcards.'), h('Good to know'), p('Tickets do not include the kiln show.', 'Bags go into the lockers.'));
  test('a closure goes with the hours, and what a ticket leaves out with its price', () => check(MUSEUM, [['When is the museum open?', 0, ['10:00 to 17:00', 'closed until 12 May'], ['postcards', 'kiln']], ['How much is a ticket?', 0, ['9 euros', 'do not include the kiln show'], ['closed until', 'lockers']], ['How long is a guided tour?', 0, ['45 minutes'], ['closed until', 'kiln']]]));
  test('a yes beside a closure is not sure', () => { check(MUSEUM, [['Is the museum open on Monday?', 3, ['every day', 'closed until 12 May', 'the page also says that it is closed for some time']]]); });
  test('the closure of another place does not', () => check(page('Lap pool', h('Hours'), p('The pool is open daily from 7:00 to 21:00.', 'Towels are at the desk.', 'Bring a coin for the locker.', 'The café is open from 9:00 to 18:00.'), h('News'), p('The café is closed until further notice.')), [['When is the pool open?', 0, ['7:00 to 21:00'], ['café is closed']], ['When is the café open?', 0, ['9:00 to 18:00', 'closed until further notice']]]));
  test('what is added to one sort of pass stays with that sort', () => check(page('River park', h('Standard entrance pass'), p('A standard entrance pass costs $20.', 'Guests from abroad pay $100 in addition to the standard entrance pass.'), h('Senior passes'), p('A senior pass costs $80 for life.', 'It is sold at the gate.')), [['How much does a senior pass cost?', 0, ['$80'], ['$100']], ['How much is a standard entrance pass?', 0, ['$20', '$100 in addition'], ['$80']]]));
  test('a rule for anything of a kind, a tax and a clock', () => check(page('Ferry', h('Fares'), p('A car costs 24 euros.'), h('Timetable'), p('The last ferry leaves at 21:15.'), h('Good to know'), p('Anything taller than 2 metres pays double.', 'Dogs travel in the hold.', 'All times are in Lisbon time.', 'Bring a coat.', 'All fares exclude the harbour tax of 2 euros.')), [['How much is the ferry for a car?', 0, ['24 euros', 'pays double', 'harbour tax'], ['21:15']], ['When does the last ferry leave?', 0, ['21:15', 'Lisbon time'], ['pays double', 'harbour tax']]]));
  test('an exception to a yes', () => check(page('Cottages', h('Cancelling'), p('You can cancel free of charge until 14 days before arrival.', 'Write to us or call.', 'Bookings for New Year cannot be cancelled.'), h('Animals'), p('Dogs are welcome in every cottage.', 'Bowls are in the hall.', 'In July dogs are not allowed on the beach.', 'Cats may stay for free.')), [['Can I cancel for free?', 0, ['14 days', 'New Year cannot be cancelled'], ['Dogs']], ['Are dogs welcome in the cottages?', 0, ['welcome', 'not allowed on the beach'], ['New Year']]]));
});

describe('a bare figure', () => {
  const HIRE = page('Boat hire fees', p('These fees hold from May. All prices are in euros.'), h('Boats'), table(['Boat', 'One hour', 'One day'], ['Canoe', '8', '30'], ['Rowing boat', '10', '38']), p('A deposit of 50 euros is due for every boat.'), h('Crew'), table(['Boat', 'Seats'], ['Raft', '6']));
  test('in a table of fees is a price where the page says in what', () => check(HIRE, [['How much does a canoe cost for a day?', 0, ['Canoe | 8 | 30', 'All prices are in euros', 'A deposit of 50 euros'], ['Rowing boat', 'Raft']]]));
  test('in any other table is none', () => { const r = ask(HIRE, 'How much does a raft cost?'); expect(r.exit).not.toBe(0); });
  test('is nothing per minute where nothing counts by the minute', () => {
    const d = doc(page('Service limits', p('A client may send 600 requests.', 'A client may send 40 requests a minute.', 'The hourly limit is 900 requests.'))), ix = indexOf(d), per = (unit, i) => unrated(ix, `How many requests per ${unit} may a client send?`, [i]);
    expect([per('minute', 1), per('minute', 2), per('minute', 3), per('hour', 2), per('hour', 3)]).toEqual(['it gives nothing per minute', '', 'it gives nothing per minute', 'it gives nothing per hour', '']);
  });
});

test('a reply that was cut says all the same that it was no sure answer', () => {
  const r = ask(page('Loom book', h('Threads of the loom'), `<ul>${Array.from({ length: 70 }, (_, k) => `<li>Thread ${k}, wool, wound on bobbin ${k + 3}, kept tight while the shuttle goes by</li>`).join('')}</ul>`, h('Care'), p('Cover the loom.')), 'What are the threads of the loom?'); expect(r.exit).toBe(3); expect(last(r)).toStartWith('[PARTIAL: 50 more lines, --more; UNCERTAIN: the closest passages, not a sure answer.');
});
