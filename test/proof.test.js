// words that stand together and still say something else. every page answers one question and is only close to its twin
import { describe, expect, test } from 'bun:test';
import { apart, MODES } from './apart.js';

const T = (b, t = 'Guide') => `<!doctype html><html lang="en"><head><title>${t}</title></head><body><main><h1>${t}</h1>${b}</main></body></html>`;
const rows = (head, ...r) => `<table><tr>${head.map(x => `<th>${x}</th>`).join('')}</tr>${r.map(c => `<tr>${c.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</table>`;
const CASES = {
  'a name with a sign': [T(rows(['Pass', 'Price'], ['Lake', '$24'], ['Lake+', '$86'])), [['How much is Lake?', 0, '$24', '$86'], ['How much is Lake+?', 0, '$86', '$24']]],
  'the sign, when only the plain one is there': [T(rows(['Plan', 'Price'], ['Studio', '$44'], ['Solo', '$8'])), [['What does Studio+ cost?', [1, 3]], ['What does Studio cost?', 0, '$44']]],
  'a longer name': [T('<p>The Alder boat carries 14 people.</p><p>The Alder II boat carries 31 people.</p>'), [['How many people does the Alder boat carry?', 0, '14'], ['How many people does the Alder II boat carry?', 0, '31'], ['How many people does the Alder III boat carry?', [1, 3]]]],
  'who does it to whom': [T('<p>Norrby Steel sponsors Lind Rovers.</p>', 'Clubs'), [['Which team does Norrby Steel sponsor?', 0, 'Lind Rovers'], ['Which team does Lind Rovers sponsor?', [1, 3]], ['Who sponsors Lind Rovers?', 0, 'Norrby Steel'], ['Who sponsors Norrby Steel?', [1, 3]]]],
  'and told from the other side': [T('<p>Hall Bakery is supplied by Moor Mill.</p>', 'Trade'), [['Who supplies Hall Bakery?', 0, 'Moor Mill'], ['Who supplies Moor Mill?', [1, 3]]]],
  'twice in one sentence': [T('<p>Oslo hosted the games in 1952 and Paris hosted them in 1924.</p>', 'Games'), [['When did Paris host the games?', 0, '1924'], ['When did Oslo host the games?', 0, '1952']]],
  'for what the price is': [T(rows(['Room', 'Rate per person'], ['Bay View', '$89']), 'Rooms'), [['What is the rate per person for Bay View?', 0, '$89'], ['What is the rate per room for Bay View?', [1, 3]]]],
  'the price of a year, paid by the month': [T('<p>A season pass costs $95 per year, payable in monthly instalments.</p>', 'Passes'), [['How much is a season pass per year?', 0, '$95'], ['How much is a season pass per month?', [1, 3]]]],
  'how it is paid': [T('<p>The Team plan costs $30 per month, billed annually.</p>', 'Plans'), [['What does the Team plan cost per month when billed annually?', [0, 3], '$30'], ['What does the Team plan cost per month when billed monthly?', [1, 3]]]],
  'opening is not closing': [T('<p>On weekdays the pool opens at 7:00.</p><p>On weekends the pool closes at 21:00.</p>', 'Pool'), [['When does the pool open on weekdays?', 0, '7:00'], ['When does the pool open on weekends?', [1, 3]], ['When does the pool close on weekends?', 0, '21:00'], ['When does the pool close on weekdays?', [1, 3]]]],
  'every day is also sunday': [T('<p>The baths are open seven days a week from 9:00.</p>', 'Baths'), [['When do the baths open on Sundays?', 0, '9:00']]],
  'but not where a day is left out': [T('<p>The baths are open from Monday to Friday from 9:00.</p>', 'Baths'), [['When do the baths open on Sundays?', [1, 3]], ['When do the baths open on Wednesdays?', 0, '9:00']]],
  'told of something else on the page': [T('<h2>Extras</h2><p>The sauna is open daily from 16:00.</p>', 'Harbour Gym'), [['When does the gym open?', [1, 3]], ['When does the sauna open?', 0, '16:00']]],
  'a column that is not there': [T('<table><tbody><tr><th>Station</th><th>Fare</th></tr><tr><td>Harbour</td><td>$12</td></tr></tbody><tbody><tr><th>Station</th><th>Travel time</th></tr><tr><td>Forest</td><td>38 min</td></tr></tbody></table>', 'Line 4'), [['What is the fare for Harbour?', 0, '$12'], ['What is the fare for Forest?', [1, 3]], ['What is the travel time for Forest?', 0, '38 min']]],
  'a figure between two others': [T(rows(['Rider weight', 'Price (EUR)'], ['40 to 59 kg', '20'], ['60 to 90 kg', '32']), 'Pony rides'), [['What does a rider of 70 kg pay?', 0, '32', '| 20'], ['How much is it for a 45 kg rider?', 0, '20', '| 32'], ['What is the price for 60 to 90 kg?', 0, '32'], ['What does a rider of 99 kg pay?', [1, 3], '', '32']]],
  'also in grams, and without an end': [T(rows(['Weight', 'Postage'], ['under 500 g', '€3.10'], ['500 g to 2 kg', '€4.90'], ['3 kg and over', '€9.00']), 'Parcels'), [['What is the postage for a parcel of 1 kg?', 0, '€4.90', '€3.10'], ['What is the postage for a parcel of 300 g?', 0, '€3.10', '€4.90'], ['What is the postage for a parcel of 7 kg?', 0, '€9.00'], ['What is the postage for a parcel of 2.5 kg?', [1, 3]]]],
  'in sentences': [T('<p>Groups of 10 to 25 people pay $90. Groups of 26 to 40 people pay $130.</p>', 'Tours'), [['What does a group of 30 people pay?', 0, '$130'], ['What does a group of 12 pay?', 0, '$90'], ['What does a group of 60 people pay?', [1, 3]]]],
  'the price per person is not that of a car in the right row': [T(rows(['Vehicle length', 'Fare per vehicle'], ['up to 5 m', '£18'], ['5.1 to 7 m', '£27']), 'Ferry'), [['What is the fare per person for a car of 4 m?', [1, 3]], ['What is the fare for a car of 4 m?', [0, 3], '£18']]],
  'numbers as words': [T('<p>The hut sleeps twelve guests. Keys are returned within seven days.</p>', 'Hut'), [['Does the hut sleep 12 guests?', 0, 'twelve'], ['Are keys returned within 7 days?', 0, 'seven days'], ['Does the hut sleep 14 guests?', [1, 3]]]],
  'free is a price': [T('<p>Adults pay $9. Children under six travel free.</p>', 'Boat'), [['What does a child of 4 pay?', 0, 'free'], ['What does a child of 9 pay?', [1, 3]], ['What do adults pay?', 0, '$9']]],
  'hours are when it is open': [T('<p>Office hours are 8 to 14.</p>', 'Office'), [['When is the office open?', [0, 3], '8 to 14']]],
};
for (const mode of MODES) describe(mode.name, () => {
  const { answer } = apart(mode), ask = (_, ...a) => answer(...a);
  for (const [name, [html, L]] of Object.entries(CASES)) test(name, async () => { for (const [q, exit, has = '', not] of L) { const r = await ask('answer', html, q, 9000), say = q + '\n' + r.text; expect([say, [exit].flat().includes(r.exit)]).toEqual([say, true]); if (has && [exit].flat().includes(0)) expect(r.text).toContain(has); if (not) expect(r.text).not.toContain(not); } });

  test('a label in quotes picks its row out of hundreds', async () => {
    const codes = Array.from({ length: 420 }, (_, i) => [String(i + 1), i === 11 ? 'Label Misprint' : i === 32 ? 'Too Many Labels' : i === 52 ? 'Wrong Recipient' : `Reason ${i * 7} ${['Late', 'Lost', 'Torn'][i % 3]}`]), html = T('<p>This registry lists every reason code. The value is what a label carries, and the description is what it matches. Many labels carry no code.</p>' + rows(['Value', 'Description'], ...codes), 'Reason codes');
    for (const [label, n] of [['Too Many Labels', 33], ['Wrong Recipient', 53], ['Label Misprint', 12]]) { const r = await ask('answer', html, `Which code matches "${label}"?`, 30000); expect([r.exit, r.text]).toEqual([0, `Reason codes\nValue | Description\n${n} | ${label}`]); }
    expect((await ask('answer', html, 'Which code matches "Too Many Stamps"?', 30000)).exit).not.toBe(0); });
  test('a fact of the box beside the page goes before an older one in the text', async () => {
    const html = T('<table class="infobox"><caption>Quick facts</caption><tr><th colspan=2>Height</th></tr><tr><th>Tip</th><td>318 m</td></tr><tr><th>Roof</th><td>291 m</td></tr></table><h2>History</h2><p>The spire was 240 metres high in 1968. After the mast was added in 1984 the Orlen Spire measured 301 metres.</p>', 'Orlen Spire');
    for (const [q, has, not] of [['How high is the Orlen Spire’s tip in metres in the quick facts?', '318 m', '301'], ['How high is the tip?', '318 m', '301'], ['How high is the roof?', '291 m', '301'], ['How high was the Orlen Spire in 1968?', '240 metres']]) { const r = await ask('answer', html, q, 9000); expect([q, r.exit]).toEqual([q, 0]); expect(r.text).toContain(has); if (not) expect(r.text).not.toContain(not); } });
});
