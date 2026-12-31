// read the same copy through the command an agent uses. keep the fixtures small enough to see the boundaries.
import { test, expect } from 'bun:test';

function read(html, ...args) {
  const run = Bun.spawnSync([process.execPath, import.meta.dir + '/../peep.js', '--file', '-', ...args], {
    stdin: Buffer.from('<!doctype html><title>Harbour</title><main>' + html + '</main>'),
    env: { ...process.env, WEB_READER_NO_MODEL: '1' },
  });
  const out = run.stdout.toString();
  expect([0, 1, 3], out + run.stderr).toContain(run.exitCode);
  return args.includes('--json') ? JSON.parse(out) : out;
}
const search = (html, word, ...other) => read(html, '--find', word, ...other);
const hits = (html, word) => search(html, word, '--json').matches;

test('a repeated word keeps the nested season, definition, parent item and list lead-in', () => {
  const html = '<h1>Harbour</h1><h2>Winter</h2><h3>Hours</h3><dl><dt>Office</dt><dd>Closes at 4.</dd></dl>' +
    '<h2>Summer</h2><h3>Hours</h3><p>Weekdays:</p><ul><li>Office<ul><li>Closes at 5.</li></ul></li></ul>';
  const lines = search(html, 'Closes').split('\n').filter(l => l.includes('Closes'));
  expect(lines).toHaveLength(2);
  expect(lines[0]).toMatch(/Winter > Hours .*Office.*Closes at 4/);
  expect(lines[1]).toMatch(/Summer > Hours .*Weekdays:.*Office.*Closes at 5/);
  expect(hits(html, 'Closes')[0]).toMatchObject({ label: 'Office', text: 'Closes at 4.' });
  expect(hits(html, 'Weekdays')).toHaveLength(1);
});

const fares = '<h2>Fares</h2><table><caption>July</caption><thead><tr><th rowspan="2">Pass<th colspan="2">Day<th>Night</tr>' +
  '<tr><th>Adult<th>Junior<th>Adult</tr></thead><tbody><tr><th colspan="4">North</tr><tr><td>Return<td>16<td><td>21</tr>' +
  '<tr><th colspan="4">South</tr><tr><td>Return<td>22<td>12<td>30</tr></tbody></table>';
test('table captions, row groups and stacked column headers stay aligned through empty cells', () => {
  const lines = search(fares, 'Return').split('\n').filter(l => l.includes('Return'));
  expect(lines[0]).toMatch(/July.*North.*Return.*Day \/ Adult: 16.*Night \/ Adult: 21/);
  expect(lines[1]).toMatch(/July.*South.*Return.*Day \/ Junior: 12.*Night \/ Adult: 30/);
  expect(lines[1]).not.toContain('North');
  const [a, b] = hits(fares, 'Return');
  expect(a).toMatchObject({ caption: 'July', part_of: 'North', text: 'Return | 16 | | 21' });
  expect(a.fields[2]).toEqual({ name: 'Day / Junior', value: '', empty: true });
  expect(b.fields[3]).toEqual({ name: 'Night / Adult', value: '30' });
  expect(hits(fares, 'Night')).toHaveLength(1);
  expect(search(fares, 'Return | 22')).toContain('Return | 22');
});

test('each header applies only to its own rows and a missing value is not a new group', () => {
  const html = '<table><tr><th>Plan<th>Per week</tr><tr><td>Basic<td>12</tr><tr><th>Plan<th>Annual</tr>' +
    '<tr><td>Closed<td></tr><tr><td>Basic<td>99</tr></table><table><tr><td>Basic<td>9</tr></table>';
  const [first, second, third] = hits(html, 'Basic');
  expect(first.fields[1].name).toBe('Per week');
  expect(second.fields[1].name).toBe('Annual');
  expect(second.part_of).toBeUndefined();
  expect(third.fields).toBeUndefined();
  expect(search(html, 'Basic')).not.toContain('Closed');
});

test('a price list can mark group names with a bold first cell followed by blanks', () => {
  const html = '<table><tr><td><strong>Lost</strong></td><td></td></tr><tr><td>Book<td>12</tr>' +
    '<tr><td><b>Damaged</b></td><td>&nbsp;</td></tr><tr><td>Book<td>4</tr></table>';
  expect(hits(html, 'Book').map(x => x.part_of)).toEqual(['Lost', 'Damaged']);
});

test('an author and a precise timestamp accompany each hit, with quoted words marked separately', () => {
  const post = (who, day, body) => `<article class="comment"><span class="author">${who}</span><time datetime="2026-02-0${day}T08:13:00Z">yesterday</time>${body}</article>`;
  const html = post('Lin', 1, '<p>At low tide leave early.</p>') + post('Kai', 2, '<blockquote>At low tide leave early.</blockquote><p>At low tide wait.</p>');
  const out = search(html, 'low tide'), found = hits(html, 'low tide');
  expect(out).toMatch(/Lin.*2026-02-01.*leave early/);
  expect(out).toMatch(/Kai.*2026-02-02.*wait/);
  expect(found[0].comment.author).toBe('Lin');
  expect(found[1].quote).toBe(true);
  expect(found[2].comment.author).toBe('Kai');
  expect(hits(html, 'early. At low')).toHaveLength(0);
});

test('a phrase spans prose but stops at a separate list item or speaker', () => {
  expect(hits('<p>North</p><p>Quay opens at 5.</p>', 'North Quay')[0].through).toBeDefined();
  expect(hits('<ul><li>North</li><li>Quay</li></ul>', 'North Quay')).toHaveLength(0);
  expect(hits('<div class="comment" data-author="Ada"><p>North</p></div><div class="comment" data-author="May"><p>Quay</p></div>', 'North Quay')).toHaveLength(0);
});

test('a blank corner cell is not a reason to drop or reuse company headings', () => {
  const html = '<table><tr><td><th>Cove<th>Inlet</tr><tr><th>Agent<td>Lee<td>Bo</tr>' +
    '<tr><td><th>Port<th>Bay</tr><tr><th>Agent<td>Tim<td>Pia</tr></table>';
  const [a, b] = hits(html, 'Agent');
  expect(a.fields[2]).toEqual({ name: 'Inlet', value: 'Bo' });
  expect(b.fields[2]).toEqual({ name: 'Bay', value: 'Pia' });
  expect(search(html, 'Pia')).not.toContain('Inlet');
});

test('a level one heading in the main content ends earlier navigation headings', async () => {
  const { fromHtml } = await import('../src/page.js');
  const html = '<h2>News</h2><ul><li>Latest</li></ul><main><h1>Exchange</h1><h2>Rates</h2><p>JPY</p></main>';
  expect(fromHtml(html).blocks.at(-1).path).toEqual(['Exchange', 'Rates']);
});

test('a block with two matching excerpts can be paged past', () => {
  const html = '<p>High water ' + 'before noon '.repeat(16) + 'high</p><p>water in May</p><p>High water at six</p>';
  const first = search(html, 'high water', '--limit', '200', '--json');
  expect(first.count).toBe(3);
  expect(first.matches).toHaveLength(2);
  expect(first.next).toBe(first.matches[0].id.replace(/:0$/, ':2'));
  const rest = search(html, 'high water', '--limit', '200', '--from', first.next, '--json');
  expect(rest.matches.map(m => m.text)).toEqual(['High water at six']);
  expect(rest.next).toBeNull();
});

test('focused table evidence names the columns, section of the table and caption', () => {
  const question = 'What does a junior return cost in the south in July?';
  const lines = read(fares, question, '--json').parts.flatMap(p => p.passages.flatMap(g => g.lines));
  const row = lines.find(l => l.text.includes('22 | 12 | 30'));
  expect(row).toMatchObject({ caption: 'July', part_of: 'South', columns: ['Pass', 'Day / Adult', 'Day / Junior', 'Night / Adult'] });
  const answer = read(fares, question);
  expect(answer).toMatch(/July[^]*South[^]*Return \| 22 \| 12 \| 30/);
  expect(lines.find(l => l.text === 'South').id).toBe(hits(fares, 'South')[0].id);
});

test('a ranked answer puts each row after its own label even when the groups are far apart', () => {
  const group = (name, fee) => `<tr><th colspan="2">${name}</tr><tr><td>Book<td>${fee} euros</tr>` +
    Array.from({ length: 10 }, (_, n) => `<tr><td>Printed poster number ${n}<td>2 euros</tr>`).join('');
  const html = '<h2>Fees</h2><table><tr><th>Item<th>Cost</tr>' + group('Replacement', 25) + group('Repair', 12) + '</table>';
  const answer = read(html, 'How much is a book repair?');
  expect(answer).toMatch(/Repair[^]*Book \| 12 euros/);
  const rows = read(html, '--records', '--json').records.filter(r => r.fields[0].value === 'Book');
  expect(rows.map(r => r.part_of)).toEqual(['Replacement', 'Repair']);
});

test('a saved discussion keeps an exact date in place of a relative time', () => {
  const html = '<div class="comment"><span class="author">Ada</span><time datetime="2026-04-04">yesterday</time>' +
    '<p>The north quay reopens in May.</p></div><div class="comment"><span class="author">Bob</span><p>I was there.</p></div>';
  const answer = read(html, 'When did Ada say the north quay reopens?');
  expect(answer).toMatch(/Ada, 2026-04-04[^]*north quay reopens/);
});

test('footnotes match the entire mark, stay searchable by ID and do not inflate hit counts', () => {
  const html = '<h2>Fares</h2><table><tr><th>Ticket<th>Cost</tr><tr><td>Dog*****<td>5 euros******</tr>' +
    '<tr><td>Child**<td>2 euros</tr></table><p>** Ages 6-12.</p><p>***** One adult per animal.</p><p>****** Weekend supplement.</p>';
  const result = search(html, 'Dog', '--json'), [hit] = result.matches;
  expect(result.count).toBe(1);
  expect(hit.text).toBe('Dog***** | 5 euros******');
  expect(hit.context.map(c => c.text)).toEqual(['***** One adult per animal.', '****** Weekend supplement.']);
  expect(hit.context[0].id).toBe(hits(html, 'One adult')[0].id);
  expect(search(html, 'Dog')).not.toContain('Ages 6-12');
  const answer = read(html, 'How much does a dog ticket cost?');
  expect(answer).toContain('One adult per animal');
  expect(answer).toContain('Weekend supplement');
});

test('a footnote link beats a nearby matching number and hidden targets stay hidden', () => {
  const html = '<p>Guests enter free<a href="#conditions">1</a>.</p><p>1. A separate numbered step.</p>' +
    '<h2>Details</h2><p id="conditions">Before noon only.</p><p>Pets welcome<a href="#later">2</a>.</p><p hidden id="later">Retired rule.</p>';
  expect(hits(html, 'Guests')[0].context.map(c => c.text)).toEqual(['Before noon only.']);
  expect(search(html, 'Guests')).toContain('Before noon only');
  expect(search(html, 'Pets')).not.toContain('Retired rule');
  for (const before of [html, html.replace('Retired rule.', '')]) {
    const added = before + '<p id="current">Available only for seniors.</p>';
    expect(hits(added, 'Pets')[0].context).toBeUndefined();
  }
});

test('a missing note never borrows a marker from a different tour or table', () => {
  const html = '<h2>First</h2><table><tr><td>Basic*<td>5 euros</tr></table>' +
    '<table><tr><td>Night*<td>8 euros</tr></table><p>* Reserve ahead.</p>' +
    '<h2>Second</h2><p>* Only on Fridays.</p>';
  expect(hits(html, 'Basic')[0].context).toBeUndefined();
  expect(search(html, 'Night')).toContain('Reserve ahead');
  expect(search(html, 'Night')).not.toContain('Fridays');
});

test('the cave answer includes the ID requirement in its own section, with the original IDs', async () => {
  const page = import.meta.dir + '/../benchmark/pages/havrani-komora.html';
  const ask = (...args) => Bun.spawnSync([process.execPath, import.meta.dir + '/../peep.js', '--file', page, ...args],
    { env: { ...process.env, WEB_READER_NO_MODEL: '1' } }).stdout.toString();
  const question = 'Kolik stojí vstupné na dlouhý okruh pro studenty?', answer = ask(question);
  expect(answer).toMatch(/Dlouhý okruh[^]*Studenti a senioři \| 430 Kč[^]*Slevy a příplatky[^]*jen s platným průkazem/);
  expect(answer).not.toContain('140 Kč');
  expect(answer).not.toContain('Skupiny nad');
  const data = JSON.parse(ask(question, '--json')), found = JSON.parse(ask('--find', 'student', '--json'));
  expect(data.exit).toBe(0);
  expect(found.count).toBe(3);
  const rule = data.parts[0].passages.flatMap(p => p.lines).find(l => l.text.includes('průkazem'));
  expect(rule).toMatchObject({ role: 'qualified', id: found.matches[2].id, path: ['Vstupné a prohlídky', 'Slevy a příplatky'] });
  expect(found.matches[1].context.some(c => c.id === rule.id)).toBe(true);
  expect(ask('--find', '430 Kč')).toContain('průkazem');
  expect(ask('--find', 'student').match(/Studentskou cenu/g)).toHaveLength(1);
  expect(ask('--section', found.matches[1].section)).not.toContain('průkazem');
});

test('eligibility follows a named rate without crossing to another tour or pass', () => {
  const html = '<h1>Prices</h1><h2>West crossing</h2><table><tr><th>Ticket<th>Price</tr><tr><td>Students<td>€18</tr><tr><td>Adults<td>€32</tr></table>' +
    '<h2>East crossing</h2><p>Students must book the east boat in advance.</p>' +
    '<h2>Discounts</h2><p>Students must carry a valid college card.</p><p>Pensioners must show proof of age.</p>'+
    '<p>Students on the East crossing must buy a day pass.</p><p hidden>Students must wear blue.</p>';
  const west = search(html, '€18');
  expect(west).toContain('valid college card');
  expect(west).not.toMatch(/east boat|day pass|Pensioners|wear blue/);
  expect(search(html, '€32')).not.toContain('card');
  expect(search(html, '€32')).not.toContain('proof of age');
});

test('a condition under another product with its own heading is not a shared rule', () => {
  const html = '<h2>Product One</h2><h3>Prices</h3><table><tr><td>Members<td>$23</tr></table>' +
    '<h2>Product Two</h2><h3>Discounts</h3><p>Members need a valid card.</p>';
  expect(search(html, '$23')).not.toContain('valid card');
});

test('a reduced-price row and its separately labelled list stay together', () => {
  const html = '<h2>Vstupné</h2><table><tr><td>Plné<td>580 Kč</tr><tr><td>Snížené<td>430 Kč</tr></table>' +
    '<p>SNÍŽENÉ VSTUPNÉ</p><ul><li>Hosté do 26 let po předložení dokladu.</li></ul>' +
    '<p>DĚTSKÉ VSTUPNÉ</p><ul><li>Děti do 15 let.</li></ul>';
  const low = search(html, '430');
  expect(low).toMatch(/SNÍŽENÉ VSTUPNÉ.*do 26 let/);
  expect(low).not.toContain('do 15 let');
  expect(search(html, '580')).not.toContain('dokladu');
  const single = html.split('<p>DĚTSKÉ')[0];
  expect(search(single, '430')).toMatch(/SNÍŽENÉ VSTUPNÉ.*do 26 let/);
  expect(hits(single, 'dokladu')[0].label).toBe('SNÍŽENÉ VSTUPNÉ');
  const wrong = single.replace('SNÍŽENÉ VSTUPNÉ', 'SNÍŽENÉ PARKOVNÉ');
  expect(search(wrong, '430')).not.toContain('dokladu');
  expect(hits(wrong, 'dokladu')[0].label).toBeUndefined();
});

test('a list can finish an explicit requirement without a colon', () => {
  const intro = '<h2>Student card</h2><p>The card must include</p>';
  const fields = '<ul><li>Full name</li><li>A recent photograph</li><li>Expiry date</li></ul>';
  expect(hits(intro + fields, 'Expiry date')[0].label).toBe('The card must include');
  expect(search(intro + fields, 'card must include')).toContain('A recent photograph');
  const czech = '<h2>Průkaz</h2><p>Průkaz <strong>musí obsahovat</strong></p><ul><li>Jméno žáka</li><li>Datum narození</li></ul>';
  expect(hits(czech, 'Datum narození')[0].label).toBe('Průkaz musí obsahovat');
  expect(search(czech, 'musí obsahovat')).toContain('Jméno žáka');
  expect(search(intro + '<h3>Elsewhere</h3>' + fields, 'Expiry date')).not.toContain('must include');
  expect(hits('<p>The card must include a photo</p>' + fields, 'Expiry date')[0].label).toBeUndefined();
  expect(search(intro + fields.replace('ul>', 'ul hidden>'), 'card must include')).not.toContain('Expiry date');
});

test('a budget can drop a condition but cannot silently turn a partial answer into a sure one', () => {
  const html = '<h2>Fares</h2><table><tr><th>Ticket<th>Price</tr><tr><td>Students<td>€18</tr></table>' +
    '<h2>Discounts</h2><p>Students must carry a valid college card and present it at the counter before starting their return journey.</p>';
  const result = read(html, 'How much do students pay?', '--max', '100', '--json');
  expect(result.exit).toBe(3);
  expect(result.parts[0].cut).toBeTruthy();
});

test('a closed filter inside a table header does not turn the table into unrelated paragraphs', () => {
  const options = Array.from({ length: 170 }, (_, i) => `<div role="option">Station ${i}</div>`).join('');
  const html = `<h2>Readings</h2><table><thead><tr><th>Sensor<div role="listbox" aria-expanded="false">${options}</div></th><th>Reading (µg/m³)</th></tr></thead>
    <tbody><tr><td>Port<td>17.4</tr><tr><td>Bay<td>9.6</tr></tbody></table>`;
  expect(hits(html, 'Port')[0].fields).toEqual([{ name: 'Sensor', value: 'Port' }, { name: 'Reading (µg/m³)', value: '17.4' }]);
  expect(search(html, 'Port')).not.toContain('Station 12');
  expect(read(html, '--text')).toContain('Bay | 9.6');
  expect(read(html, '--rest')).toContain('Station 12');
});

test('a hit late in a wide row keeps the station at the beginning and the measured column in the middle', () => {
  const columns = Array.from({ length: 10 }, (_, n) => 'Hour ' + n);
  const html = '<h2>Hourly data</h2><table><tr><th>Station<th>' + columns.join('<th>') + '<th>Identifier</tr>' +
    '<tr><td>West quay<td>' + columns.map((_, n) => 'Recorded ' + n + '.0 micrograms').join('<td>') + '<td>TX77</tr></table>';
  expect(search(html, 'TX77')).toMatch(/West quay.*Hour 2: Recorded 2.0 micrograms.*Identifier: TX77/);
  expect(hits(html, 'TX77')[0].fields[0].value).toBe('West quay');
});

test('a very wide result marks gaps instead of shifting fields over the omitted columns', () => {
  const columns = Array.from({ length: 60 }, (_, n) => n + 1);
  const html = '<table><tr><th>Wharf<th>' + columns.join('<th>') + '</tr>' +
    '<tr><td>Bay<td>' + columns.map(n => 'Recorded ' + n + '.0 micrograms').join('<td>') + '</tr></table>';
  for (const word of ['Bay', 'Recorded 58.0']) {
    const [match] = hits(html, word);
    expect(match.partial_fields).toBe(true);
    expect(match.fields[0]).toMatchObject({ name: 'Wharf', value: 'Bay', column: 1 });
    expect(search(html, word)).toContain('…');
    expect(match.text).toContain(word);
    if (word !== 'Bay') expect(match.fields).toContainEqual({ name: '58', value: 'Recorded 58.0 micrograms', column: 59 });
  }
});

const pass = (name, cash, phone, rule) => `<div class="pass"><div>${name}</div>
  <div><p>In person</p><p>£${cash}</p></div><div><p>Mobile app</p><p>£${phone}</p></div>
  <div><p>Trains</p><p>${rule}</p></div></div>`;
const passes = '<h2>Island passes</h2>' + pass('One day', 12, 11, 'Only valid after 10 am') + pass('One week', 42, 33, 'Not valid on sleeper trains');

test('repeated price cards carry their own fields and conditions, even when only their title matched', () => {
  const match = hits(passes, 'One week')[0];
  expect(match.text).toBe('One week');
  expect(match.fields).toEqual([{ name: 'In person', value: '£42' }, { name: 'Mobile app', value: '£33' }]);
  expect(match.context.map(x => x.text)).toEqual(['Not valid on sleeper trains']);
  const out = search(passes, '£11');
  expect(out).toMatch(/Island passes.*One day.*Mobile app.*£11[^]*Only valid after 10 am/);
  expect(out).not.toMatch(/sleeper|One week|£12/);
  expect(hits(passes, 'Trains').some(x => x.label === 'One week')).toBe(true);
});

test('a focused result with a selected price includes its card and terms, and the original page stays readable', () => {
  const out = read(passes, 'What does the one week pass cost in the mobile app?');
  expect(out).toMatch(/One week[^]*Mobile app[^]*£33[^]*Not valid on sleeper trains/);
  const all = read(passes, '--text');
  expect(all.match(/one week/gi)).toHaveLength(1);
  expect(all.match(/£11/g)).toHaveLength(1);
});

test('a single box and unrelated paragraphs do not establish repeating fields', () => {
  const one = pass('One day', 12, 11, 'Only valid after 10 am') + '<p>One week</p><p>In person</p><p>£42</p>';
  expect(hits(one, 'One day')[0].fields).toBeUndefined();
  expect(search(one, '£42')).not.toContain('Only valid');
});

test('a ticket named with its channel does not get the restrictions from the adjacent ticket', () => {
  const block = (name, value, rule) => `<article><p>${name}</p><p>Price by SMS</p><p>${value} Kč</p><p>${rule}</p></article>`;
  const html = '<h2>SMS tickets</h2>' + block('30 minutes', 30, 'Not valid on buses') + block('90 minutes', 50, 'Only valid after 7 am') +
    '<h2>Other fares</h2><p>Listed separately.</p><h2>Conditions</h2><p>SMS tickets are not valid on trains.</p>' +
    '<p>VIP tickets are not valid on ferries.</p>';
  const answer = read(html, 'How much is a 90 minutes ticket by SMS?');
  expect(answer).toContain('50 Kč');
  expect(answer).toContain('Only valid after 7 am');
  expect(answer).not.toContain('30 Kč');
  for (const text of [answer, search(html, '50 Kč')]) {
    expect(text).toContain('not valid on trains');
    expect(text).not.toMatch(/ferries|buses/);
  }
});

test('controls distinguish prices inside panels with identical headings and rows', () => {
  const panel = (id, price) => `<section id="${id}"><h2>Fares</h2>` +
    pass('One day', price + 1, price, 'Valid on local lines only') + pass('One week', price + 2, price + 3, 'Only valid after 7 am') + '</section>';
  const html = '<button aria-controls="a">Residents</button><button aria-controls="b">Visitors</button>' +
    panel('a', 8) + panel('b', 14);
  const out = search(html, 'One day');
  expect(out).toMatch(/Residents.*One day.*Mobile app: £8/);
  expect(out).toMatch(/Visitors.*One day.*Mobile app: £14/);
  const reply = read(html, 'How much is a one day pass in the mobile app for visitors?');
  expect(reply).toContain('Visitors');
  expect(reply).toContain('£14');
  expect(reply).not.toContain('£8');
});

test('composite panel keys need visible labels for the exact group', () => {
  const html = '<p><a href="#" data-city="lake" data-id="adult">Adults</a></p>' +
    '<p><a href="#" data-city="lake" data-id="junior">Juniors</a></p>' +
    '<p hidden><a href="#" data-city="lake" data-id="hidden">Other group</a></p>' +
    '<div data-id="lake-adult">' + passes + '</div>' +
    '<div data-id="lake-junior">' + passes + '</div>' +
    '<div data-id="lake-hidden">' + passes + '</div>';
  const lines = search(html, '£11').split('\n').filter(l => l.includes('£11'));
  expect(lines[0]).toContain('Adults');
  expect(lines[1]).toContain('Juniors');
  expect(lines[2]).not.toMatch(/Adults|Juniors|Other group/);
});

test('a profile beside a post and the date above it travel with the post and each quotation', () => {
  const post = (who, time, body) => `<div class="post-wrap">
    <div class="poster"><h4><a href="/members/${who}">${who}</a></h4><p>114</p></div>
    <div><h5>Re: Crossing</h5><div>« <b>Odpověď #2 kdy:</b> 18. 11. 2026, ${time} »</div>
    <div class="post">${body}</div></div></div>`;
  const html = '<h2>Crossing</h2>' + post('Isla', '10:08:23', '<p>The return sailing is cancelled.</p>') +
    post('Jay', '11:40:00', '<blockquote>The return sailing is cancelled.</blockquote><p>The return sailing goes at noon.</p>');
  const rows = hits(html, 'return sailing');
  expect(rows.map(x => x.comment?.author)).toEqual(['Isla', 'Jay', 'Jay']);
  expect(rows[0].comment.date).toBe('18. 11. 2026, 10:08:23');
  expect(rows[1]).toMatchObject({ quote: true, comment: { date: '18. 11. 2026, 11:40:00' } });
  const reply = read(html, 'Who says the return sailing goes at noon?');
  expect(reply).toMatch(/Jay[^]*11:40:00[^]*goes at noon/);
});

test('one profile next to two separate messages cannot sign both', () => {
  const html = '<div><div class="poster"><h4><a href="/members/Bill">Bill</a></h4></div><p>Posted: 2026-03-01</p>' +
    '<div class="post">The old passage.</div><div class="post">An unsigned correction.</div></div>';
  expect(hits(html, 'unsigned correction')[0].comment?.author).toBeFalsy();
});

const comment = (who, day, body) => `<article class="comment" data-author="${who}"><time datetime="2026-03-0${day}">yesterday</time>${body}</article>`;
test('asking when an author corrected something keeps the dated clarification, without borrowing another reply', () => {
  const html = comment('Noor', 1, '<p>There are trains all night from Union Square.</p>') +
    Array.from({ length: 14 }, (_, k) => comment('Other' + k, 2, '<p>Was the claim about trains all night worded correctly for station ' + k + '?</p>')).join('') +
    comment('Nick', 2, '<p>Correction: late trains from Union Square only run on Thursdays.</p>') +
    comment('Noor', 3, '<p>I should have added "weekends".</p><p>On Mondays the last departure is at midnight.</p>');
  const out = read(html, 'When did Noor clarify the trains all night claim and which word was missing?');
  expect(out).toMatch(/Noor.*2026-03-03[^]*weekends/);
  expect(out).not.toContain('Thursdays');
  expect(read(html, 'When did Noor first mention trains all night?')).not.toContain('weekends');
});

test('a later quotation cannot change who made a dated statement', () => {
  const html = comment('Ani', 1, '<p>My favourite is the midnight kayak crossing.</p>') +
    comment('Kim', 2, '<blockquote>My favourite is the midnight kayak crossing.</blockquote><p>The last boat stops at the town pier.</p>');
  const out = read(html, 'Who recommended the midnight kayak crossing, and when?');
  expect(out).toMatch(/Ani.*2026-03-01[^]*midnight kayak crossing/);
  expect(out).not.toContain('the town pier');
});

test('a correction in a different branch by the same author does not qualify the original claim', async () => {
  const { fromHtml } = await import('../src/page.js');
  const { datedSpeech } = await import('../src/speaker.js');
  const html = comment('Noor', 1, '<p>There are trains all night from Union Square.</p>') +
    comment('Nick', 2, '<p>Lunch is three courses.</p>' + comment('Noor', 3, '<p>I should have added "soup".</p>'));
  const { blocks } = fromHtml(html);
  expect(datedSpeech(blocks, 'When did Noor clarify the trains all night claim?')).toBeNull();
});

test('a measured item in a labelled sidebar list keeps the list label and its exception', () => {
  const box = '<aside><h2>Supplies</h2><p>Workshop</p><ul><li>900 g putty</li><li>30 m copper wire</li></ul>' +
    '<p>Field kit</p><ul><li>35 g putty</li><li>4 m copper wire*</li></ul>' +
    '<p>*Substitute coated wire only in dry weather.</p></aside>';
  const main = '<h2>Procedure</h2><p>To make the field kit ready, attach the copper wire. Close the box.</p>';
  const reply = read(box + main, 'How many metres of copper wire go in the field kit?');
  expect(reply).toMatch(/Field kit[^]*4 m copper wire[^]*Substitute coated wire/);
  expect(reply).not.toContain('30 m copper wire');
});

test('a navigation list cannot supply quantities for an answer', () => {
  const html = '<nav><p>Workshop</p><ul><li><a href="/sale">12 g putty</a></li></ul>' +
    '<p>Field kit</p><ul><li><a href="/sale">6 g putty</a></li></ul></nav>' +
    '<h2>Field kit</h2><p>For the field kit, use 45 grams of putty.</p>';
  expect(read(html, 'How many grams of putty go into the field kit?')).not.toContain('6 g putty');
});

test('list names with the same words and different numbers remain distinct', () => {
  const box = '<aside><p>Kit 1</p><ul><li>100 g powder</li></ul>' +
    '<p>Kit 2</p><ul><li>75 g powder</li></ul></aside>';
  const reply = read(box, 'How many grams of powder are in kit 2?');
  expect(reply).toContain('75 g powder');
  expect(reply).not.toContain('100 g powder');
});

test('a list label stays with the item after skipping intervening lines', () => {
  const box = '<aside><h2>Supplies</h2><p>Workshop</p><ul><li>900 g putty</li></ul>' +
    '<p>Field kit</p><ul><li>5 m yarn</li><li>2 bottles of water</li><li>35 g putty</li></ul></aside>';
  const reply = read(box, 'How many grams of putty go into the field kit?');
  expect(reply).toContain('# Supplies > Field kit');
  expect(reply).not.toContain('900 g putty');
  expect(reply.match(/Field kit/g)).toHaveLength(1);
});

test('a definition carries its term across a gap in an answer', () => {
  const html = '<h2>Fee waivers</h2><dl><dt>Weekend pass</dt><dd><p>The pass is blue.</p>' +
    '<p>Request one on the first day of a month.</p><p>Apply at the south office.</p>' +
    '<p>The pass costs 18 euros for a resident.</p></dd><dt>Summer pass</dt><dd>18 euros for visitors.</dd></dl>';
  const reply = read(html, 'How much does a weekend pass cost for a resident?');
  expect(reply).toMatch(/# Fee waivers > Weekend pass[^]*18 euros for a resident/);
  expect(reply).not.toMatch(/Weekend pass\n18 euros for visitors/);
});

test('a follow-up about a marked exception can be answered in the list itself', () => {
  const box = '<aside><p>Workshop</p><ul><li>900 g putty</li></ul>' +
    '<p>Field kit</p><ul><li>35 g putty*</li></ul>' +
    '<p>*Substitute quickset putty on damp ground.</p></aside>';
  const outside = '<h2>Trimming</h2><p>When trimming around the parts, substitute new blades for blunt ones.</p>';
  const q = 'How many grams of putty go into the field kit and what substitute is allowed?';
  const reply = read(box + outside, q);
  expect(reply).toContain('35 g putty');
  expect(reply).toContain('quickset putty');
  expect(reply).not.toContain('blades');
  const parts = read(box + outside, q, '--json').parts;
  expect(parts).toHaveLength(2);
  expect(parts[1].passages.flatMap(p => p.lines).some(l => l.text.includes('quickset'))).toBe(true);
});

test('a follow-up with another subject still looks outside the list', () => {
  const box = '<aside><p>Workshop</p><ul><li>900 g putty</li></ul>' +
    '<p>Field kit</p><ul><li>35 g putty*</li></ul>' +
    '<p>*Substitute quickset putty on damp ground.</p></aside>';
  const outside = '<h2>Storage</h2><p>For storage, substitute a canvas bag for the plastic cover.</p>';
  const reply = read(box + outside, 'How many grams of putty go into the field kit and what substitute is allowed for storage?');
  expect(reply).toContain('canvas bag');
});

test('a date naming a column qualifies rows even after introductory prose and a subheading', () => {
  const box = '<h1>Islands</h1><p>Population data are current as of 1 January 2026.</p>' +
    '<p>The first count happened in 1908.</p><h2>Counts</h2>' +
    '<table><tr><th>Island<th>Population</tr><tr><td>Oriel<td>514</tr><tr><td>Elm<td>331</tr></table>';
  const context = hits(box, '514')[0].context;
  expect(context).toHaveLength(1);
  expect(context[0]).toMatchObject({ role: 'qualified', text: 'Population data are current as of 1 January 2026.' });
  expect(read(box, 'What is the population of Oriel?')).toContain('1 January 2026');
  expect(search(box, 'Elm')).not.toContain('1908');
  for (const q of ['Oriel population including the date of the data?',
    'What is the population of Oriel and how current are the population data?']) {
    const parts = read(box, q, '--json').parts;
    const lines = parts.flatMap(p => p.passages.flatMap(x => x.lines));
    const row = lines.find(l => l.text.includes('514'));
    const date = lines.find(l => l.text.includes('1 January 2026'));
    expect(date.applies_to).toEqual([row.id]);
    expect(lines.filter(l => l.text.includes('1908')).some(l => l.applies_to)).toBe(false);
  }
});

test('a starred note selected on its own still links back to the marked ingredient, not the nearby sugar', () => {
  const page = '<h2>Parts</h2><p>Glaze</p><ul><li>1/4 cup honey<li>1 cup (93g) cocoa powder*<li>1 cup sugar</ul>' +
    '<p>*Substitute ground nuts if you wish.</p><h2>Mix</h2><p>Mix honey with the cocoa powder, then prepare the glaze and pour over the cake.</p>';
  const ask = html => read(html, 'How much cocoa powder can I substitute with ground nuts?', '--json')
    .parts.flatMap(p => p.passages.flatMap(x => x.lines));
  const all = ask(page), item = all.find(l => l.text.includes('93g'));
  expect(all.find(l => l.text.includes('ground nuts')).applies_to).toEqual([item.id]);
  expect(ask(page.replace('powder*', 'powder')).some(l => l.applies_to)).toBe(false);
});

test('a date from a different subject or table cannot date this value', () => {
  const table = (name, col) => '<table><tr><th>Island<th>' + col + '</tr><tr><td>' + name + '<td>901</tr></table>';
  const html = '<h2>History</h2><p>Population as of 1 January 2018.</p><h2>Current</h2>' +
    '<p>Elevation data as of 1 May 2023.</p><p hidden>Population as of 2015.</p>' +
    table('Alder', 'Population') + table('Maple', 'Elevation');
  expect(hits(html, 'Alder')[0].context).toBeUndefined();
  expect(hits(html, 'Maple')[0].context).toBeUndefined();
  expect(hits('<p>Population counts as of 2018.</p>' + table('Elm', 'Population (2026)'), 'Elm')[0].context).toBeUndefined();
});

test('two competing date notes stay unassigned', () => {
  const two = '<h2>Estimates</h2><p>Coastal population as of 2022.</p><p>Inland population as of 2021.</p>' +
    '<table><tr><th>Town<th>Population</tr><tr><td>Port<td>78</tr></table>';
  expect(hits(two, 'Port')[0].context).toBeUndefined();
});

test('a group, row and column name together select just that intersection', () => {
  const block = (name, value) => '<tr><th colspan="3">' + name + '</tr>' +
    '<tr><td>1 berth<td>30<td>17</tr><tr><td>2 berth<td>14<td>' + value + '</tr>';
  const grid = '<h2>Trips</h2><table><caption>Availability</caption><tr><th><th>Tents<th>Cabins</tr>' +
    block('Creek', 51) + block('Bay', 81) + '</table>';
  const reply = read(grid, 'How many two berth cabins are available in Bay?');
  expect(reply).toMatch(/Availability[^]*Tents \| Cabins[^]*Bay[^]*2 berth \| 14 \| 81/);
  expect(reply).not.toContain('Creek');
  expect(reply).not.toContain('1 berth');
});

test('different rows with the same word do not acquire a neighbouring caption', () => {
  const t = (name, n) => '<table><caption>' + name + '</caption><tr><th>Class<th>Cabins<th>Sheds</tr>' +
    '<tr><td>Gold<td>' + n + '<td>8</tr><tr><td>Silver<td>12<td>17</tr></table>';
  const reply = read(t('East', 18) + t('West', 32), 'How many Gold cabins in West?');
  expect(reply).toMatch(/West[^]*Class \| Cabins \| Sheds[^]*Gold \| 32/);
  expect(reply).not.toContain('Gold | 18');
});

test('inflected row and column names pick one price strip and its marked rule', () => {
  const box = '<h2>Vstupné</h2><table><tr><th>Návštěvník<th>Denní vstupenka<th>Sezónní vstupenka</tr>' +
    '<tr><td>Rodina<td>420 Kč<td>960 Kč</tr><tr><td>Dospělí<td>140 Kč<td>890 Kč</tr>' +
    '<tr><td>Psi* (v doprovodu)<td>60 Kč<td>245 Kč</tr></table><p>*Vždy na vodítku. Majitel musí mít u sebe doklady.</p>' +
    '<h2>Parkování</h2><table><tr><th>Typ<th>Parkovné</tr><tr><td>Osobní auto<td>300 Kč</tr></table>';
  const answer = read(box, 'Kolik zaplatím za sezónní vstupenku pro psa, co musí mít majitel?');
  expect(answer).toMatch(/Sezónní vstupenka[^]*Psi[^]*245 Kč[^]*Vždy na vodítku/);
  expect(answer).toContain('u sebe doklady');
  expect(answer).not.toContain('960 Kč');
});

test('a follow-up count in a table with a quantity column keeps the same composite key', () => {
  const box = '<p>Effective 1 May 2026</p><table><tr><th>Depot<th>Product<th>Quantity<th>Weight</tr>' +
    '<tr><td>South<td>Copper<td>700<td>16 kg</tr><tr><td>South<td>Aluminium<td>620<td>18 kg</tr>' +
    '<tr><td>North<td>Copper<td>400<td>12 kg</tr></table>';
  const answer = read(box, 'What is the weight for South copper and how many is that?');
  expect(answer).toMatch(/Effective 1 May 2026[^]*Quantity \| Weight[^]*South \| Copper \| 700 \| 16 kg/);
  expect(answer).not.toContain('Aluminium');
  expect(answer).not.toContain('North | Copper');
});

test('a count follow-up cannot change from one row with a shared unit to another', () => {
  const box = '<table><tr><th>stát<th>zboží<th>množství<th>sazba</tr>' +
    '<tr><td>Polsko<td>prkna<td>30<td>47,32</tr><tr><td>Polsko<td>dřevo<td>100<td>88,40</tr>' +
    '<tr><td>Slovensko<td>dřevo<td>10<td>14,60</tr></table>';
  const answer = read(box, 'Jakou sazbu uvádí tabulka pro polské dřevo a kolik jich to je?');
  expect(answer).toMatch(/množství \| sazba[^]*Polsko \| dřevo \| 100 \| 88,40/);
  expect(answer).not.toContain('47,32');
  expect(answer).not.toContain('14,60');
});

test('a condition that also matches the search cannot vanish behind the next page', () => {
  const box = '<table><tr><th>Class<th>Ticket</tr><tr><td>Students*<td>€23</tr></table>' +
    '<p>Students ' + 'see the list at the entrance. '.repeat(11) + '</p><p>* Students must show their card.</p>';
  const all = search(box, 'Students'), page = search(box, 'Students', '--limit', '200');
  expect(all.match(/show their card/g)).toHaveLength(1);
  expect(page).toContain('€23');
  expect(page).toContain('show their card');
  expect(page).toContain('PARTIAL');
  const data = search(box, 'Students', '--limit', '200', '--json');
  expect(data.count).toBe(3);
  expect(data.matches).toHaveLength(1);
  expect(data.matches[0].context[0].text).toContain('show their card');
  expect(data.next).toBeDefined();
});

test('one mark on several rows prints once per page and accompanies each JSON reply', () => {
  const grid = '<table><tr><th>Class<th>Ticket*</tr>' +
    Array.from({ length: 10 }, (_, n) => '<tr><td>Route ' + n + '<td>€23</tr>').join('') +
    '</table><p>* Before 8 am only.</p>';
  const first = search(grid, 'Route', '--limit', '200', '--json');
  expect(first.next).toBeTruthy();
  expect(first.matches.every(m => m.context[0].text.includes('Before 8 am'))).toBe(true);
  for (const options of [[], ['--from', first.next]]) {
    expect(search(grid, 'Route', '--limit', '200', ...options).match(/Before 8 am/g)).toHaveLength(1);
  }
});

test('a continuation of records repeats its group, ancestors and price condition', () => {
  const box = '<h1>Harbour</h1><h2>Summer</h2><h3>Fees</h3>' +
    '<table><caption>Passes</caption><tr><th>Class<th>Weekly*</tr><tr><th colspan="2">Indoor</tr>' +
    Array.from({ length: 10 }, (_, n) => '<tr><td>Zone ' + n + '<td>€23</tr>').join('') +
    '</table><p>* Monday through Friday only.</p>';
  const page = (...args) => read(box, '--records', '--limit', '200', ...args);
  const first = page('--json');
  expect(first.next).toBeTruthy();
  for (const options of [[], ['--from', first.next]]) {
    const reply = page(...options);
    expect(reply).toContain('# Summer > Fees > Passes > Indoor');
    expect(reply.match(/Monday through Friday/g)).toHaveLength(1);
    const rows = page(...options, '--json').records;
    expect(rows.every(r => r.context?.[0].text.includes('Monday through Friday'))).toBe(true);
    expect(rows[0].part_of).toBe('Indoor');
  }
});

test('record lists keep their separate names even when both use the same fields', () => {
  const box = '<h2>Shifts</h2><p>Morning</p><ul><li>Name: Amy</li><li>Role: Guide</li></ul>' +
    '<p>Evening</p><ul><li>Name: Sam</li><li>Role: Guide</li></ul>';
  const reply = read(box, '--records');
  expect(reply).toMatch(/Shifts > Morning[^]*Name: Amy[^]*Shifts > Evening[^]*Name: Sam/);
  expect(read(box, '--records', '--json').records.map(r => r.label)).toEqual(['Morning', 'Evening']);
});

test('hidden table headers, names and values never label a visible record', () => {
  const box = '<table><tr hidden><th>Previous label<th>Previous price</tr><tr><td>Bay<td>€9</tr><tr><td>East<td>€18</tr></table>' +
    '<dl><dt>Active</dt><dd>Ada Bell</dd><dt hidden>Retired</dt><dd hidden>Bea</dd></dl>' +
    '<ul><li>Name: Amy</li><li>Role: Guide</li><li hidden>Old: Sam</li></ul>';
  const all = read(box, '--records', '--json').records;
  expect(JSON.stringify(all.filter(r => !r.hidden))).not.toMatch(/Previous|Retired|Bea|Old|Sam/);
  expect(JSON.stringify(all.filter(r => !r.hidden))).toContain('€9');
  expect(JSON.stringify(all.filter(r => r.hidden))).toContain('Bea');
});

test('each price group with the same condition shows it independently', () => {
  const list = name => '<h2>' + name + '</h2><table><tr><th>Class<th>Ticket</tr><tr><td>Students<td>€23</tr></table>';
  const all = list('Canoes') + list('Cabins') + '<h2>Discounts</h2><p>Students must carry a valid card.</p>';
  const reply = read(all, '--records');
  expect(reply.match(/valid card/g)).toHaveLength(2);
});

test('a hidden prompt or summary cannot supply a visible label', () => {
  const box = '<h2>One</h2><p hidden>What is the price for a family?</p><p>€9</p>' +
    '<h2>Two</h2><details open><summary hidden>Old zone</summary><p>€9</p></details>' +
    '<h2>Three</h2><details open><summary>Tickets</summary><p>€9</p></details>';
  const labels = hits(box, '€9').map(m => m.label);
  expect(labels).toEqual([undefined, undefined, 'Tickets']);
  expect(search(box, '€9')).not.toMatch(/family|Old zone/);
});

test('a question in a side menu or a quotation cannot name the following price', () => {
  const box = '<nav><p>How much does shipping cost?</p></nav><p>Book costs €18.</p>' +
    '<h2>Hours</h2><blockquote>How long is the trial?</blockquote><p>Open for 8 hours.</p>';
  expect(hits(box, '€18')[0].label).toBeUndefined();
  expect(hits(box, '8 hours')[0].label).toBeUndefined();
});

test('a visible question can name its controlled answer even when the panel starts folded', async () => {
  const box = '<h2>Visits</h2><button aria-expanded="false" aria-controls="a">May I visit?</button>' +
    '<section id="a" hidden><p>Only on Sundays.</p></section><p>Other services open any time.</p>';
  const { fromHtml } = await import('../src/page.js');
  expect(fromHtml(box).blocks.find(b => b.text === 'Only on Sundays.').collapsed).toBe(true);
  expect(hits(box, 'Only on Sundays')[0].label).toBe('May I visit?');
  expect(hits(box, 'Other services')[0].label).toBeUndefined();
});

test('two dimensions on a price card survive searches by duration, bands, channel and fare', () => {
  const box = (time, zones, amount) => '<article><p>' + time + ' minutes</p><p>' + zones + ' zones</p>' +
    '<p>Counter</p><p>€' + amount + '</p><p>Mobile app</p><p>€' + (amount - 1) + '</p><p>Valid on ferries only</p></article>';
  const grid = '<h2>Fares</h2>' + box(30, 2, 12) + box(60, 3, 16);
  const a = hits(grid, '60 minutes')[0];
  expect(a).toMatchObject({ text: '60 minutes', detail: '3 zones', fields: [{ name: 'Counter', value: '€16' }, { name: 'Mobile app', value: '€15' }] });
  expect(search(grid, '3 zones')).toMatch(/60 minutes.*3 zones.*Mobile app: €15/);
  expect(search(grid, '€15')).toMatch(/60 minutes.*3 zones.*Mobile app.*€15[^]*ferries only/);
  expect(hits(grid, 'Counter')[1].fields).toEqual([{ name: 'Counter', value: '€16' }]);
  const reply = read(grid, 'How much is a 60 minutes ticket for 3 zones in the mobile app?');
  expect(reply).toMatch(/60 minutes[^]*3 zones[^]*Mobile app[^]*€15[^]*ferries only/);
  expect(reply).not.toContain('€11');
  expect(read(grid, '--text').match(/3 zones/g)).toHaveLength(1);
});

test('two different lengths of a repeated ticket have independent zone restrictions', () => {
  const zone = (n, price) => '<article><p>Day pass</p><p>' + n + ' zones</p><p>Mobile app</p><p>€' + price + '</p>' +
    '<p>Only on line ' + n + '</p></article>';
  const html = '<h2>Fares</h2>' + zone(3, 26) + zone(4, 33);
  const answer = read(html, 'How much is a day pass for 3 zones in the mobile app?');
  expect(answer).toMatch(/3 zones[^]*€26[^]*Only on line 3/);
  expect(answer).not.toMatch(/€33|Only on line 4/);
});

test('two levels of controls identify the area as well as the audience', () => {
  const tab = (a, text) => '<p><a href="#" ' + a + '>' + text + '</a></p>';
  const grid = tab('data-id="lake"', 'Lakeside') + tab('data-id="rural"', 'Rural') +
    tab('data-area="lake" data-id="adult"', 'Adults') + tab('data-area="rural" data-id="adult"', 'Adults') +
    '<div data-id="lake-adult">' + passes + '</div><div data-id="rural-adult">' + passes + '</div>';
  const out = hits(grid, '£11');
  expect(out.map(m => m.panel)).toEqual(['Lakeside > Adults', 'Rural > Adults']);
});

test('visible words elsewhere cannot authenticate an unrelated hidden control', () => {
  const box = '<p>Guests</p><p><a href="#" data-id="home">Residents</a></p>' +
    '<p><a href="#" data-id="work">Workers</a></p><p hidden><a href="#" data-id="retired">Guests</a></p>' +
    '<div data-id="home">' + passes + '</div><div data-id="work">' + passes + '</div><div data-id="retired">' + passes + '</div>';
  const out = hits(box, '£11');
  expect(out.map(m => m.panel)).toEqual(['Residents', 'Workers', undefined]);
});

test('asking about a region and an audience selects the price that names both', () => {
  const tab = (a, text) => '<p><a href="#" ' + a + '>' + text + '</a></p>';
  const grid = tab('data-id="lake"', 'Lakeside') + tab('data-id="rural"', 'Rural') +
    tab('data-area="lake" data-id="adult"', 'Adults') + tab('data-area="lake" data-id="junior"', 'Juniors') +
    tab('data-area="rural" data-id="junior"', 'Juniors') +
    '<div data-id="lake-adult">' + passes + '</div>' +
    '<div data-id="lake-junior">' + passes.replace('£11', '£9') + '</div>' +
    '<div data-id="rural-junior">' + passes.replace('£11', '£5') + '</div>';
  const reply = read(grid, 'How much is a one day pass in the mobile app for juniors in Lakeside?');
  expect(reply).toContain('Lakeside > Juniors');
  expect(reply).toContain('£9');
  expect(reply).not.toMatch(/£11|Rural|Adults|£5/);
});

test('a caption still names a selected option across a gap in its price list', () => {
  const page = '<h2>Features</h2><table><caption>List price</caption>' +
    '<tr><td>1GB<td>$70</tr><tr><td>2GB<td>$96</tr><tr><td>4GB<td>$125</tr>' +
    '<tr><td>8GB<td>$164</tr><tr><td>16GB<td>$239</tr></table>';
  const question = 'What is the list price of an 8GB Harbour?';
  const reply = read(page, question);
  expect(reply).toContain('# Features > List price');
  expect(reply).toContain('8GB | $164');
  expect(reply.match(/List price/g)).toHaveLength(1);
  const lines = read(page, question, '--json').parts.flatMap(p => p.passages.flatMap(g => g.lines));
  expect(lines.find(l => l.text.includes('$164'))?.caption).toBe('List price');
  expect(lines.find(l => l.text === 'List price')?.role).toBe('caption');
});

test('a caption repeating the section once still keeps the year, and US is not part of BONUS', () => {
  const tariffs = (section, title) => '<h2>' + section + '</h2><table><caption>' + title + '</caption>' +
    '<tr><th>Class<th>Weekly pass</tr><tr><td>Adult<td>66 USD</tr><tr><td>Child<td>27 USD</tr></table>';
  const out = read(tariffs('Dock fee', 'Dock fee 2032'), 'What does an adult weekly pass cost in 2032?');
  expect(out).toContain('# Dock fee 2032');
  expect(out).not.toContain('Dock fee > Dock fee');
  expect(search(tariffs('US', 'BONUS'), '66 USD')).toContain('# US > BONUS');
});

test('two readings pointing at the same named variant do not need all the other prices', () => {
  const page = '<p>Harbour | Harbour 5</p><h1>Harbour 5</h1><h2>Features</h2>' +
    Array.from({ length: 55 }, (_, i) => '<p>Unrelated information number ' + i + ' from the engineering team.</p>').join('') +
    '<table><caption>List price</caption><tr><td>1GB<td>$70</tr><tr><td>2GB<td>$96</tr>' +
    '<tr><td>4GB<td>$125</tr><tr><td>8GB<td>$164</tr><tr><td>16GB<td>$239</tr></table>' +
    '<h2>Harbour</h2><p>Harbour is a trademark of Harbour Ltd.</p>';
  const question = 'What is the list price of an 8GB Harbour 5?';
  const reply = read(page, question);
  expect(reply).toMatch(/List price[^]*8GB \| \$164/);
  expect(reply).not.toContain('16GB');
  const more = read(page, question, '--more');
  expect(more).toContain('8GB | $164');
  expect(read(page, '--text')).toContain('16GB | $239');
});

test('a clock column keeps its time convention and the provisional status of the readings', () => {
  const page = '<h2>Readings</h2><p>All measurements are provisional.</p>' +
    '<p>The “Recorded at” column gives local time at the end of the interval.</p>' +
    '<table><tr><th>Dock<th>Recorded at<th>Height</tr>' +
    Array.from({ length: 42 }, (_, i) => '<tr><td>Dock ' + i + '<td>06:30<td>17</tr>').join('') +
    '<tr><td>West pier<td>06:00<td>23</tr></table>';
  const context = hits(page, 'West pier')[0].context;
  expect(context?.map(x => x.text)).toEqual([
    'All measurements are provisional.', 'The “Recorded at” column gives local time at the end of the interval.']);
  const reply = read(page, 'What height at the West pier?');
  expect(reply).toContain('end of the interval');
  expect(reply).toContain('provisional');
});

test('column definitions stop at a different column, a different table, or a hidden boundary', () => {
  const table = name => '<table><tr><th>Dock<th>Sample time</tr><tr><td>' + name + '<td>09:30</tr></table>';
  const definition = '<p>The “Recorded at” column gives local time.</p>';
  const wrong = '<p>Weather forecasts are provisional.</p>' + definition + table('Oriel');
  expect(hits(wrong, 'Oriel')[0].context).toBeUndefined();
  const gap = '<p>Measurements are provisional.</p>' + definition.replace('Recorded at', 'Sample time') + table('Alder');
  expect(hits(gap + table('Elm'), 'Elm')[0].context).toBeUndefined();
  expect(hits(gap.replace('<table>', '<p hidden>Second panel</p><table>'), 'Alder')[0].context).toBeUndefined();
});

test('a station code and a measured column keep only the row they have in common', () => {
  const page = '<h2>Latest data</h2><p>All measurements are provisional.</p>' +
    '<p>The “Recorded at” column gives local time at the end of the interval.</p>' +
    '<table><tr><th>Dock<th>Recorded at<th>O3 (1H)<th>Code</tr>' +
    Array.from({ length: 60 }, (_, i) => '<tr><td>East ' + i + '<td>06:30<td>17<td>ABC' + i + '</tr>').join('') +
    '<tr><td>West pier<td>06:00<td>23<td>MPX</tr></table><h2>Archive</h2><p>Hourly O3 for all sites in older years is in a separate file.</p>';
  const reply = read(page, 'What is the hourly O3 reading and time for station MPX?');
  expect(reply).toContain('West pier | 06:00 | 23 | MPX');
  expect(reply).toContain('Recorded at | O3 (1H) | Code');
  expect(reply).toContain('provisional');
  expect(reply).not.toContain('East ');
  expect(reply).not.toContain('older years');
});

test('one code in two tables, or two codes in one question, cannot choose a single row', async () => {
  const { fromHtml } = await import('../src/page.js');
  const { indexOf } = await import('../src/seek.js');
  const { intersection } = await import('../src/intersection.js');
  const table = '<table><tr><th>Name<th>Score<th>Code</tr><tr><td>Elm<td>24<td>ELM</tr>' +
    '<tr><td>Oak<td>82<td>OAK</tr></table>';
  const ix = html => indexOf(fromHtml('<main>' + html + '</main>'));
  expect(intersection(ix(table), 'What is the score for ELM?')?.at).toHaveLength(1);
  expect(intersection(ix(table + table), 'What is the score for ELM?')).toBeNull();
  expect(intersection(ix(table + table.replace('24', '-')), 'What is the score for ELM?')).toBeNull();
  expect(intersection(ix(table.replace('24', '-')), 'What is the score for ELM?')).toBeNull();
  expect(intersection(ix(table.replace('Score', 'ELM')), 'What is the score for ELM?')).toBeNull();
  expect(intersection(ix(table), 'Compare the score for ELM and OAK.')).toBeNull();
  expect(intersection(ix(table), 'What was ELM revenue?')).toBeNull();
});

test('a named location and a coded column keep their observation time in both parts', () => {
  const page = '<h2>Readings</h2><p>All measurements are provisional.</p>' +
    '<table><tr><th>Rating<th>Sensor<th>Last measurement<th>PM10 (1H)<th>PM10 (24H)</tr>' +
    Array.from({ length: 60 }, (_, i) => '<tr><td>A<td>East ' + i + '<td>06:30<td>7<td>17</tr>').join('') +
    '<tr><td>A<td>West Marston<td>08:45<td>11<td>23</tr></table>';
  const question = 'What was the 24 hour PM10 reading at Marston and when was it measured?';
  const reply = read(page, question);
  expect(reply).toContain('West Marston | 08:45 | 11 | 23');
  expect(reply).toContain('PM10 (1H) | PM10 (24H)');
  expect(reply).not.toContain('East ');
  const { parts } = read(page, question, '--json');
  expect(parts).toHaveLength(2);
  for (const p of parts) {
    const lines = p.passages.flatMap(g => g.lines);
    expect(lines.some(l => l.text.includes('West Marston | 08:45'))).toBe(true);
    expect(lines.some(l => l.text.includes('provisional'))).toBe(true);
  }
});

test('a follow-up about a measurement time needs that time and a unique named observation', async () => {
  const { fromHtml } = await import('../src/page.js');
  const { indexOf } = await import('../src/seek.js');
  const { withTableFollowUp } = await import('../src/intersection.js');
  const grid = (stamp, repeat) => indexOf(fromHtml('<main><table><tr><th>Dock<th>Time<th>NO2 (1H)</tr>' +
    '<tr><td>Bay Marston<td>' + stamp + '<td>12</tr><tr><td>Bay ' + (repeat ? 'Marston' : 'Lee') +
    '<td>18:05<td>24</tr></table></main>'));
  const questions = ['What is the NO2 reading at Marston', 'when was it observed?'];
  expect(withTableFollowUp(grid('12:04'), questions)?.at).toHaveLength(1);
  expect(withTableFollowUp(grid('unknown'), questions)).toBeNull();
  expect(withTableFollowUp(grid('12:04', true), questions)).toBeNull();
  expect(withTableFollowUp(grid('12:04'), [questions[0], 'when was Lee measured?'])).toBeNull();
});

test('one wide row reads as field and value pairs without losing the source row or an empty field', () => {
  const page = '<h2>Readings</h2><table><caption>Morning</caption>' +
    '<tr><th>Dock<th>Time<th>NO2 (1H)<th>NO2 (24H)<th>CO<th>O3<th>Code</tr>' +
    '<tr><td>Bay<td>08:45<td>18<td>56<td><td>19<td>BAQ</tr>' +
    '<tr><td>Pier<td>12:15<td>56<td>11<td>9<td><td>JJT</tr></table>';
  const question = 'What is the NO2 reading for station BAQ?';
  const reply = read(page, question);
  expect(reply).toContain('NO2 (1H): 18 | NO2 (24H): 56 | CO: (empty) | O3: 19 | Code: BAQ');
  expect(reply.match(/NO2 \(24H\)/g)).toHaveLength(1);
  const lines = read(page, question, '--json').parts.flatMap(p => p.passages.flatMap(g => g.lines));
  const row = lines.find(l => l.text.includes('BAQ'));
  expect(row.text).toBe('Bay | 08:45 | 18 | 56 |  | 19 | BAQ');
  expect(row.columns).toEqual(['Dock', 'Time', 'NO2 (1H)', 'NO2 (24H)', 'CO', 'O3', 'Code']);
  expect(row.cells).toEqual(['Bay', '08:45', '18', '56', '', '19', 'BAQ']);
  expect(read(page, '--text')).toContain(row.text);
});

test('one marked label is enough for a list or table without taking ownership of a neighbouring paragraph', () => {
  const list = '<ul><li>Birth certificate</li><li>Student ID</li></ul>';
  const label = '<p><strong>Proof of age</strong></p>';
  expect(hits(label + list, 'Birth certificate')[0].label).toBe('Proof of age');
  expect(hits('<b>Frosting</b>' + list, 'certificate')[0].label).toBe('Frosting');
  expect(hits('<p>Before <strong>the trip</strong></p>' + list, 'certificate')[0].label).toBeUndefined();
  expect(hits('<p><strong>Note</strong> that the weather changes</p>' + list, 'certificate')[0].label).toBeUndefined();
  expect(hits(label + '<p>Keep this safe.</p>' + list, 'certificate')[0].label).toBeUndefined();
  expect(hits('<p>Keep screen from going dark</p>' + list, 'certificate')[0].label).toBeUndefined();
  const table = '<table><tr><th>Class<th>Fare</tr><tr><td>Junior<td>€18</tr></table>';
  expect(hits('<p><b>Evening ferry</b></p>' + table, 'Junior')[0].caption).toBe('Evening ferry');
});

test('a list or table can reference its own nearby, visible label', () => {
  const intro = '<h2>Fares</h2><p id="w">West ferry</p><p id="e">East ferry</p><p>More options:</p>';
  const list = '<ul aria-labelledby="w"><li>Students €15</li><li>Children €9</li></ul>';
  const table = '<table aria-labelledby="e"><tr><th>Class<th>Price</tr><tr><td>Students<td>€30</tr></table>';
  const [west, east] = hits(intro + list + table, 'Students');
  expect(west.label).toBe('West ferry');
  expect(east.caption).toBe('East ferry');
  expect(read(intro + list + table, '--records')).toContain('East ferry');
  for (const prefix of [intro.replace('id="w"', 'id="w" hidden'), intro + '<h2>Elsewhere</h2>',
    intro + '<p id="w">Unrelated</p>', intro.replace('id="w"', 'id="else"')]) {
    expect(hits(prefix + list, 'Students')[0].label).toBeUndefined();
  }
});

test('a rendered grid carries its declared heading levels, spans and section boundary', () => {
  const page = '<div role="heading" aria-level="1">Fares</div><p role="heading" aria-level="2">West Pier</p>' +
    '<div role="grid"><div role="rowgroup"><div role="row"><span role="columnheader" aria-rowspan="2">Class</span>' +
    '<span role="columnheader" aria-colspan="2">Return</span><span role="columnheader" aria-colspan="2">Single</span></div>' +
    '<div role="row"><span role="columnheader">Web</span><span role="columnheader">Desk</span>' +
    '<span role="columnheader">Web</span><span role="columnheader">Desk</span></div></div>' +
    '<div role="rowgroup"><div role="row"><span role="rowheader">Junior</span><span role="gridcell">€13</span>' +
    '<span role="gridcell">€16</span><span role="gridcell">€7</span><span role="gridcell">€10</span></div></div></div>' +
    '<div role="heading" aria-level="2"><em>East</em> Pier</div><p>Junior tickets are unavailable.</p>';
  const [west, east] = hits(page, 'Junior');
  expect(west.path).toEqual(['Fares', 'West Pier']);
  expect(west.fields.map(f => f.name)).toEqual(['Class', 'Return / Web', 'Return / Desk', 'Single / Web', 'Single / Desk']);
  expect(east.path).toEqual(['Fares', 'East Pier']);
  expect(read(page, '--records')).toContain('Return / Web: €13 | Return / Desk: €16 | Single / Web: €7 | Single / Desk: €10');
  expect(read(page, 'How much is a Junior return on the Web at West Pier?')).toContain('Fares > West Pier');
});

test('a hidden or unranked control cannot replace an explicit heading', () => {
  const page = '<h1>Islands</h1><span role="heading" aria-level="2">Elm</span><p>Blue harbour</p>' +
    '<div role="heading" aria-level="2" hidden>Oriel</div><div role="heading">More options</div>' +
    '<button role="heading" aria-level="2">Change route</button><div role="heading" aria-level="0">Invalid</div><p>Green harbour</p>';
  expect(hits(page, 'harbour').map(h => h.path)).toEqual([['Islands', 'Elm'], ['Islands', 'Elm']]);
  const tiny = '<div role="heading" aria-level="2">Adults</div><p>€16</p><div role="heading" aria-level="2">Children</div><p>€9</p>';
  expect(hits(tiny, '€').map(h => h.path)).toEqual([['Adults'], ['Children']]);
});

test('a focused reply leaves a side panel before printing the page-wide time', () => {
  const page = '<h1>Harbour</h1><aside><h2>Winter service</h2><p>Oriel sails at 09:00.</p></aside><p>Oriel sails at 14:00.</p>';
  const q = 'When does Oriel sail?';
  for (const flags of [[], ['--more'], ['--max', '120']]) {
    expect(read(page, q, ...flags)).toContain('# Winter service\nOriel sails at 09:00.\n# Harbour\nOriel sails at 14:00.');
  }
  const hitsByTime = hits(page, 'Oriel');
  expect(hitsByTime[0].path).toEqual(['Harbour', 'Winter service']);
  expect(hitsByTime[1].path).toEqual(['Harbour']);
});

test('a heading in an inserted panel stays there when the article continues', () => {
  const page = '<h1>Islands</h1><h2>Harbour</h2><ins><div role="heading" aria-level="2">Discover</div>' +
    '<p>Bay guide</p></ins><button><span role="heading" aria-level="2">Switch</span></button>' +
    '<h3>Tickets</h3><p>Bay tickets cost €18.</p>';
  const [panel, article] = hits(page, 'Bay');
  expect(panel.path.at(-1)).toBe('Discover');
  expect(article.path).toEqual(['Islands', 'Harbour', 'Tickets']);
});

test('a cell can name its column explicitly even when an earlier cell is missing or the order changes', () => {
  const table = '<h2>Fares</h2><table><caption>West ferry</caption>' +
    '<tr><th>Class<th id="d">Desk<th id="w">Web</tr>' +
    '<tr><th scope="row" id="a">Adult<td headers="a d">€30<td headers="a w">€26</tr>' +
    '<tr><th scope="row" id="j">Junior<td headers="j w">€13<td headers="d j">€18</tr>' +
    '<tr><th scope="row" id="s">Senior<td headers="s w">€19</tr></table>';
  expect(search(table, 'Junior')).toContain('Class: Junior | Web: €13 | Desk: €18');
  expect(search(table, 'Senior')).toContain('Class: Senior | Web: €19');
  expect(search(table, 'Adult')).toContain('Class: Adult | Desk: €30 | Web: €26');
  expect(read(table, '--records')).toContain('Class: Junior | Web: €13 | Desk: €18');
  expect(read(table, '--text')).toContain('Junior | €13 | €18');
  const ask = 'How much is a Junior ticket on the Web?';
  const text = read(table, ask);
  expect(text).toContain('Web: €13');
  expect(text).not.toContain('Desk: €13');
  const lines = read(table, ask, '--json').parts.flatMap(p => p.passages.flatMap(g => g.lines));
  const row = lines.find(l => l.text.includes('€13'));
  expect(row.columns).toEqual(['Class', 'Web', 'Desk']);
  expect(row.cells).toEqual(['Junior', '€13', '€18']);
  const notes = table.replace('Desk', 'Desk†').replace('Web', 'Web*') +
    '<p>* Online purchase only.</p><p>† Identification required at desk.</p>';
  expect(hits(notes, '€13')[0].context.map(c => c.text)).toEqual(['* Online purchase only.']);
  expect(hits(notes, '€18')[0].context.map(c => c.text)).toEqual(['† Identification required at desk.']);
});

test('duplicate, missing and out-of-table header IDs cannot silently move a value', () => {
  const table = '<h2>Fares</h2><table><tr><th>Class<th id="d">Desk<th id="w">Web</tr>' +
    '<tr><th scope="row" id="j">Junior<td headers="j w">€13<td headers="j d">€18</tr></table>';
  for (const html of [table.replace('id="d"', 'id="w"'), table.replace('j d', 'j w'), table.replace('j d', 'other'),
    '<table><tr><th id="w">Airport<th id="d">River</tr></table>' + table.replace('id="w"', '').replace('id="d"', '')]) {
    const [hit] = hits(html, 'Junior');
    expect(hit.fields.map(f => f.name)).toEqual(['Class', 'Desk', 'Web']);
  }
});

test('one spanning heading labels a run of results once while the fields keep their positions', () => {
  const head = '<th colspan="4">Times';
  const page = '<h2>Regatta</h2><table><tr><th>Boat' + head + '<th>Place</tr>' +
    '<tr><td>Oriel<td>24.8<td>20.3<td><td>23.1<td>2</tr></table>';
  expect(search(page, 'Oriel')).toContain('Boat: Oriel | Times: [24.8 | 20.3 | (empty) | 23.1] | Place: 2');
  const [hit] = hits(page, '20.3');
  expect(hit.text).toBe('Oriel | 24.8 | 20.3 | | 23.1 | 2');
  expect(hit.fields.slice(1, 5).map(f => f.name)).toEqual(Array(4).fill('Times'));
  expect(hit.fields[3]).toMatchObject({ name: 'Times', empty: true });
  const separate = page.replace(head, '<th>Times'.repeat(4));
  expect(search(separate, 'Oriel').match(/Times:/g)).toHaveLength(4);
  const nested = page.replace('<tr><td>', '<tr><th><th>Out<th>Back<th>Out<th>Back<th></tr><tr><td>');
  expect(search(nested, 'Oriel')).toContain('Times / Out: 24.8 | Times / Back: 20.3');
  expect(search(page.replace('20.3', '20.3 [rain]'), 'Oriel')).toContain('Times: 20.3 [rain]');
});

test('a shared header, duplicate field names and a clipped row keep the original grid', async () => {
  const { fromHtml } = await import('../src/page.js');
  const { wideRows } = await import('../src/context.js');
  const items = (last = 'Score') => {
    const { blocks: B } = fromHtml('<main><table><tr><th>Class<th>Tue<th>Wed<th>Thu<th>Fri<th>Sat<th>' + last + '</tr>' +
      '<tr><td>West<td>6<td><td>8<td>1<td>0<td>22</tr><tr><td>North<td>4<td>2<td>1<td>3<td>5<td>10</tr></table></main>');
    return B.map((b, j) => ({ B, j, t: b.text }));
  };
  const full = items();
  expect(wideRows(full).size).toBe(0);
  expect(wideRows(full.slice(0, 2)).size).toBe(2);
  expect(wideRows(items('Fri').slice(0, 2)).size).toBe(0);
  expect(wideRows([full[0], { ...full[1], t: 'West | 6 | …' }]).size).toBe(0);
});

test('a shared first word does not move a permit requirement onto a different product', () => {
  const page = '<h1>Tickets</h1><h2>Fares</h2><table><tr><th>Class<th>Charge</tr>' +
    '<tr><td>Student day pass<td>€105</tr><tr><td>Student parking permit<td>€127</tr></table>' +
    '<h2>Discounts</h2><p>Student parking permit must be purchased by phone.</p>' +
    '<p>Student day pass requires a seat reservation.</p><p>Students must carry valid ID.</p>';
  const pass = search(page, '€105'), permit = search(page, '€127');
  expect(pass).toContain('seat reservation');
  expect(pass).not.toContain('by phone');
  expect(permit).toContain('by phone');
  expect(permit).not.toContain('seat reservation');
  for (const text of [pass, permit]) expect(text).toContain('carry valid ID');
});

test('a product absent from the table cannot claim its only price through an adjective', () => {
  const page = '<h1>Entrance</h1><table><tr><td>Reduced admission<td>35 Kč</tr></table>' +
    '<h2>Conditions</h2><p>Reduced equipment rental requires advance notice.</p>';
  expect(hits(page, '35 Kč')[0].context).toBeUndefined();
});

test('a student rule belongs only to the student column when a particular price matches', () => {
  const page = '<h1>Lift prices</h1><h2>High season</h2><table><tr><th>Class<th>Adult<th>Students</tr>' +
    '<tr><th>One way</th><td>€42<td>€17</tr></table><h2>Discounts</h2><p>Students must carry valid ID.</p>';
  expect(search(page, '€42')).not.toContain('carry valid ID');
  expect(search(page, '€17')).toContain('carry valid ID');
  expect(search(page, 'One way')).toContain('carry valid ID');
});

test('a price introducing alternative proofs of eligibility includes each option and the consequence', () => {
  const page = '<h2>Riverside</h2><p>Travel for €0 requires one of these documents:</p>' +
    '<ul><li>A blue card</li><li>A local school certificate</li></ul>' +
    '<p>Without one of these documents you must pay the full fare.</p><h2>Hill</h2>' +
    '<p>Without proof you must pay a €2 supplement.</p>';
  const terms = hits(page, '€0')[0].context;
  expect(terms?.map(l => l.text)).toEqual([
    'A blue card', 'A local school certificate', 'Without one of these documents you must pay the full fare.']);
  const card = hits(page, 'blue card')[0];
  expect(card.label).toContain('Travel for €0');
  expect(card.context?.map(l => l.text)).toEqual(['Without one of these documents you must pay the full fare.']);
  const answer = read(page, 'What documents are required for travel for €0?');
  expect(answer).toContain('full fare');
});

test('a list of ordinary destinations or a hidden requirement is not a list of conditions', () => {
  const trips = '<p>Tickets cost €7 to:</p><ul><li>Elm</li><li>Oak</li></ul><p>If you visit you must register.</p>';
  const secret = '<p>Travel for €0 requires one of these documents:</p><ul hidden><li>A hidden code</li></ul>';
  expect(hits(trips, '€7')[0].context).toBeUndefined();
  expect(search(secret, '€0')).not.toContain('hidden code');
});

test('a price hit carries row notes and its own rate note, never the neighbouring rate note', () => {
  const page = '<h2>Fares</h2><table><tr><th>Class<th>Adult<th>Students**</tr>' +
    '<tr><th>One way†</th><td>€42*<td>€17</tr></table><p>† The ticket expires at noon.</p>' +
    '<p>* Includes free parking.</p><p>** Bring a photo ID.</p>';
  const notes = term => hits(page, term)[0].context.map(c => c.text);
  expect(notes('€42')).toEqual(['† The ticket expires at noon.', '* Includes free parking.']);
  expect(notes('€17')).toEqual(['† The ticket expires at noon.', '** Bring a photo ID.']);
  expect(notes('One way')).toHaveLength(3);
});

test('linked notes retain their cell through row spans and mixed plain marks', () => {
  const page = '<h2>Prices</h2><table><tr><th>Season<th>Day<th>Members<th>Visitors</tr>' +
    '<tr><td rowspan="2">Summer<a href="#end">1</a><td>Mon<td>$12<a href="#id">2</a><td>$24*</tr>' +
    '<tr><td>Sun<td>$13<a href="#id">2</a><td>$26*</tr></table><p>* Includes parking.</p>' +
    '<h2>Terms</h2><p id="end">Until September.</p><p id="id">Show a card.</p>';
  const notes = term => hits(page, term)[0].context.map(c => c.text);
  expect(notes('$24')).toEqual(['Until September.', '* Includes parking.']);
  expect(notes('$13')).toEqual(['Until September.', 'Show a card.']);
  expect(notes('$26')).toEqual(['Until September.', '* Includes parking.']);
  expect(notes('Mon')).toEqual(['Until September.', 'Show a card.', '* Includes parking.']);
});

test('a ticket channel inside a shared price cell identifies its audience and stays with the proof', async () => {
  const page = '<h2>Vstupné</h2><table><tr><th>Typ<th>Na místě / e-vstupenka<th>Roční</tr>' +
    '<tr><td>Studenti (s průkazem**)<td>190 Kč* / 160 Kč<td>590 Kč</tr>' +
    '<tr><td>Dospělí<td>240 Kč / 190 Kč<td>800 Kč</tr>' +
    '<tr><td>Skupiny<td>110 Kč / 90 Kč<td>400 Kč</tr></table>' +
    '<p>* Platí jen při platbě v hotovosti.</p><p>** Předložte platný průkaz ISIC.</p>';
  const question = 'Kolik stojí studentovi e-vstupenka do parku a čím prokáže nárok?';
  const { fromHtml } = await import('../src/page.js');
  const { indexOf } = await import('../src/seek.js');
  const { intersection } = await import('../src/intersection.js');
  const ix = indexOf(fromHtml('<main>' + page + '</main>'));
  const r = intersection(ix, question);
  expect(r?.at).toHaveLength(1);
  expect(ix.B[r.at[0]].text).toContain('Studenti');
  const reply = read(page, question);
  expect(reply).toContain('160 Kč');
  expect(reply).toContain('průkaz ISIC');
  expect(reply).not.toContain('Dospělí');
});

test('a joint price field cannot resolve a second table, a missing price or two named audiences', async () => {
  const { fromHtml } = await import('../src/page.js');
  const { indexOf } = await import('../src/seek.js');
  const { intersection } = await import('../src/intersection.js');
  const grid = (fee = '€20 / €18') => '<table><tr><th>Class<th>Box office / e-ticket</tr>' +
    '<tr><td>Students<td>' + fee + '</tr><tr><td>Adults<td>€27 / €25</tr></table>';
  const pick = (s, q = 'How much do students pay at the box office?') => intersection(indexOf(fromHtml('<main>' + s + '</main>')), q);
  expect(pick(grid())?.at).toHaveLength(1);
  expect(pick(grid('€20'))).toBeNull();
  expect(pick(grid() + '<h2>Winter</h2>' + grid('-'))).toBeNull();
  expect(pick(grid(), 'How much for adults and students at the box office?')).toBeNull();
  expect(pick(grid(), 'How much is a box for students?')).toBeNull();
});

test('a passage deep in a long cell keeps the row and its own column in a bounded excerpt', () => {
  const page = '<h2>Winter</h2><table><tr><th>Ferry<th>Departures<th>Conditions<th>Desk</tr>' +
    '<tr><td>Bay line<td>11:50<td>' + 'This is a very long clause. '.repeat(60) + 'Permits expire on Friday. ' +
    'Read this before travelling. '.repeat(70) + '<td>Broadway</tr></table>';
  const excerpt = search(page, 'expire on Friday');
  expect(excerpt).toMatch(/Winter .*Ferry: Bay line .*Conditions: .*expire on Friday/);
  expect(excerpt.length).toBeLessThan(820);
  const [hit] = hits(page, 'expire on Friday');
  expect(hit.text).toContain('expire on Friday');
  expect(hit.partial_fields).toBe(true);
  expect(hit.fields[0]).toMatchObject({ name: 'Ferry', value: 'Bay line', column: 1 });
  expect(hit.fields.find(f => f.column === 3)).toMatchObject({ name: 'Conditions', partial: true });
  expect(hit.fields.find(f => f.column === 3).value).toContain('expire on Friday');
  expect(read(page, '--text')).toContain('Read this before travelling. '.repeat(25));
});

test('a very long row name does not hide a short match, or the field in which it was found', () => {
  const page = '<table><tr><th>Service<th>Price</tr><tr><td>Express ferry ' +
    'via the small islands '.repeat(34) + '<td>€145</tr></table>';
  const price = search(page, '€145');
  expect(price).toMatch(/Service: Express ferry.*….*Price: €145/);
  expect(price.length).toBeLessThan(640);
  const [hit] = hits(page, '€145');
  expect(hit.fields[0]).toMatchObject({ name: 'Service', partial: true });
  expect(hit.fields[1]).toEqual({ name: 'Price', value: '€145', column: 2 });
});

test('a named route and fare pick their own table and take local conditions and shared eligibility with them', async () => {
  const page = '<h2>Fares</h2>' +
    '<p>High season – East ferry</p><table><tr><td>Adult<td>€41</tr><tr><td>Student<td>€30</tr></table>' +
    '<p>West ferry – only at high tide</p><table><tr><td>Adult<td>€35</tr><tr><td>Student<td>€21</tr></table>' +
    '<p>Student fares:</p><ul><li>Only for students under 25 with valid ID.</li></ul>';
  const question = 'How much is a student fare on the West ferry and what proof is required?';
  const reply = read(page, question);
  expect(reply).toContain('# Fares > West ferry – only at high tide');
  expect(reply).toContain('Student | €21');
  expect(reply).toContain('under 25 with valid ID');
  expect(reply).not.toContain('€30');
  expect(reply).not.toContain('€35');
  const { fromHtml } = await import('../src/page.js');
  const { indexOf } = await import('../src/seek.js');
  const { intersection } = await import('../src/intersection.js');
  const pick = (s, q = question) => intersection(indexOf(fromHtml('<main>' + s + '</main>')), q);
  const { withTableFollowUp } = await import('../src/intersection.js');
  const proof = (text, follow) => withTableFollowUp(indexOf(fromHtml('<main>' + text + '</main>')),
    ['How much is a student fare on the West ferry?', follow]);
  expect(proof(page, 'what proof is required?')?.at).toHaveLength(1);
  expect(proof(page, 'what proof is required for the East ferry?')).toBeNull();
  expect(proof(page.replace('with valid ID', ''), 'what proof is required?')).toBeNull();
  expect(pick(page)?.at).toHaveLength(1);
  expect(pick(page.replace('East ferry', 'West ferry'))).toBeFalsy();
  expect(pick(page.replace('€21', 'pending'))).toBeFalsy();
  expect(pick(page, 'How much are the student fares?')).toBeFalsy();
  expect(pick(page, 'How much are the student and adult fares on the West ferry?')).toBeFalsy();
});

test('a series of prices can share one list, but a second table and list start over', () => {
  const table = (name, amount) => '<table><caption>' + name + ' ferry</caption>' +
    '<tr><td>Standard<td>€41</tr><tr><td>Reduced<td>€' + amount + '</tr></table>';
  const rule = note => '<p>Reduced fares:</p><ul><li>' + note + '</li></ul>';
  const west = '<h2>Fares</h2>' + table('West', 30), east = table('East', 23);
  const a = rule('Students under 25 with valid ID.'), b = rule('Residents must show their island pass.');
  const page = west + a + east + b;
  for (const result of [search(page, '€30'), read(page, 'How much is a reduced ticket on the West ferry?')]) {
    expect(result).toContain('valid ID');
    expect(result).not.toContain('island pass');
  }
  const [first, second] = hits(page, 'Reduced |');
  expect(first.context.map(x => x.text)).toEqual(['Students under 25 with valid ID.']);
  expect(second.context.map(x => x.text)).toEqual(['Residents must show their island pass.']);
  expect(search(west + east + b, '€30')).toContain('island pass');
});

test('a blanket rule on combining discounts travels with the reduced fare only', () => {
  const page = '<h2>Fares</h2><table><tr><th>Class<th>Charge</tr><tr><td>Standard<td>€105</tr>' +
    '<tr><td>Reduced fare<td>€85</tr></table><h2>Discounts</h2>' +
    '<p>Discounts cannot be combined.</p><p>Parking discounts cannot be combined with vouchers.</p>';
  const reduced = search(page, '€85');
  expect(reduced).toContain('Discounts cannot be combined.');
  expect(reduced).not.toContain('vouchers');
  expect(search(page, '€105')).not.toContain('combined');
  const cs = '<h2>Tarif</h2><table><tr><td>Plné<td>380 Kč</tr><tr><td>Snížené<td>240 Kč</tr></table>' +
    '<p>Skupiny nad 25 lidí mají slevu. Jednotlivé slevy nelze kombinovat.</p>';
  expect(search(cs, '240 Kč')).toContain('slevy nelze kombinovat');
  expect(search(cs, '380 Kč')).not.toContain('kombinovat');
});

test('two topics with the same author keep their subject, precise time and reply target', () => {
  const page = '<h2>East expedition</h2>' +
    '<article class="comment"><h3 class="author">Ann</h3><time datetime="2026-02-01T10:01:00Z">1 February 2026</time>' +
    '<p>Bring red tape.</p><article class="reply"><h4 class="author">Bob</h4>' +
    '<time datetime="2026-02-01T11:53:00Z">1 February 2026</time><p>The red tape stays here.</p></article>' +
    '<p>Leave the red tape in my rucksack.</p></article><h2>West expedition</h2>' +
    '<article class="comment"><h3 class="author">Ann</h3><time datetime="2026-02-02T18:01:00Z">2 February 2026</time>' +
    '<p>No red tape needed!</p></article>';
  const lines = search(page, 'red tape').split('\n').filter(l => l.includes('red tape'));
  expect(lines).toHaveLength(4);
  expect(lines[0]).toContain('# East expedition | Ann, 2026-02-01T10:01:00Z | Bring');
  expect(lines[1]).toContain('# East expedition | Bob, 2026-02-01T11:53:00Z, to Ann | The');
  expect(lines[2]).toContain('# East expedition | Ann, 2026-02-01T10:01:00Z | Leave');
  expect(lines[3]).toContain('# West expedition | Ann, 2026-02-02T18:01:00Z | No');
  expect(hits(page, 'red tape')[1].comment).toMatchObject({ date: '1 February 2026', at: '2026-02-01T11:53:00Z' });
  const thread = read(page, '--thread');
  expect(thread).toMatch(/# East expedition\n1  Ann \(2026-02-01T10:01:00Z\)/);
  expect(thread).toMatch(/Bob .*to 1 Ann[^]*# West expedition\n3  Ann/);
  const items = read(page, '--thread', '--json').comments;
  expect(items.map(x => x.topic)).toEqual(['East expedition', 'East expedition', 'West expedition']);
  expect(items[1].reply_to).toEqual({ n: 1, author: 'Ann' });
  const long = page.replace('Bring red tape.', 'Bring red tape. '.repeat(11));
  const first = read(long, '--thread', '--json', '--limit', '200');
  expect(first.comments).toHaveLength(1);
  expect(read(long, '--thread', '--from', first.next)).toMatch(/# East expedition\n +2  Bob/);
});

test('row spans go to the right boundary, including zero and attributes with spaces', () => {
  const page = span => '<table><thead><tr><th>Wing<th>Seat<th>Fee</tr></thead>' +
    '<tbody><tr><th scope="rowgroup" ' + span + '>North<td>B<td>€41</tr><tr><td>C<td>€42</tr></tbody>' +
    '<tbody><tr><th>South<td>A<td>€43</tr></tbody></table>';
  for (const span of ['rowspan="0"', 'rowspan = "2"', 'rowspan="8"']) {
    const reply = search(page(span), '€');
    expect(reply).toContain('Wing: North | Seat: C | Fee: €42');
    expect(reply).toContain('Wing: South | Seat: A | Fee: €43');
  }
  const real = page('data-rowspan=2').replace('<td>C', '<th>Central<td>C');
  expect(search(real, '€42')).toContain('Wing: Central | Seat: C | Fee: €42');
});

test('a long group still owns its last row and the first row after it owns itself', () => {
  const page = '<table><tr><th>Team<th>Member<th>Points</tr><tbody><tr><th rowspan="80">East<td>Bay<td>8</tr>' +
    '<tr><td>Reserve<td>14</tr>'.repeat(78) + '<tr><td>Dale<td>32</tr><tr><th>West<td>Wayne<td>18</tr></tbody></table>';
  expect(search(page, 'Dale')).toContain('Team: East | Member: Dale | Points: 32');
  expect(search(page, 'Wayne')).toContain('Team: West | Member: Wayne | Points: 18');
  const records = read(page, '--records', '--json').records;
  expect(records.at(-2).fields.map(f => f.value)).toEqual(['East', 'Dale', '32']);
});

test('huge overlapping spans cannot multiply a short page without bound or consume the next table', async () => {
  const { fromHtml } = await import('../src/page.js');
  const page = '<main><table><tr><td rowspan="0" colspan="60">' + 'Long name '.repeat(120) + '<td>one</tr>' +
    '<tr><td>after</tr>'.repeat(1000) + '<tr><td>Last seat</tr></table>' +
    '<h2>Done</h2><table><tr><th>Name<th>Score</tr><tr><td>Mae<td>77</tr></table></main>';
  const { blocks } = fromHtml(page);
  expect(blocks.reduce((n, b) => n + b.text.length, 0)).toBeLessThan(2200000);
  expect(blocks.filter(b => b.text.includes('after'))).toHaveLength(1000);
  expect(blocks.some(b => b.text === 'Last seat')).toBe(true);
  expect(blocks.at(-1).cells).toEqual(['Mae', '77']);
});

test('hidden rows and headings do not consume a visible span or erase its column names', () => {
  const page = middle => '<table><caption>Summer</caption><thead><tr><th>Wing<th>Seat<th>Fee</tr></thead>' +
    '<tr><th rowspan="2">South<td>G<td>€41</tr>' + middle + '<tr><td>H<td>€42</tr></table>';
  for (const hidden of ['<tr hidden><td>Old<td>U<td>€19</tr>',
    '<tr hidden><th>Old<th>Row<th>Previous price</tr>',
    '<tbody hidden><tr><th>Old<th>Row<th>Previous price</tr><tr><td>North<td>B<td>€19</tr></tbody>']) {
    const reply = search(page(hidden), '€42');
    expect(reply).toContain('Summer | Wing: South | Seat: H | Fee: €42');
    expect(reply).not.toMatch(/Previous|North|Old/);
    const records = read(page(hidden), '--records', '--json').records;
    const positions = records.map(r => +r.id.split(':').at(-1));
    expect(positions).toEqual(positions.toSorted((a, b) => a - b));
    expect(records.at(-1).fields.map(f => f.name)).toEqual(['Wing', 'Seat', 'Fee']);
    expect(records.at(-1).fields.map(f => f.value)).toEqual(['South', 'H', '€42']);
  }
  const [old] = hits(page('<tbody hidden><tr><th>Old<th>Row<th>Previous price</tr><tr><td>North<td>B<td>€19</tr></tbody>'), '€19');
  expect(old.hidden).toBeTruthy();
  expect(old.fields.at(-1)).toMatchObject({ name: 'Previous price', value: '€19' });
});

const rankings = (event = 'South', other = '') => '<h1>Results</h1>' +
  ['2023', '2024', '2025', '4x4', '6x6x6'].map(year =>
    '<h2>' + year + ' ranking</h2><table><tr><th>Type<th>Name<th>Result<th>Region<th>Competition<th colspan=3>Attempts</tr>' +
    '<tr><td>Single<td>Don Wright<td>17.15<td>Ireland<td>North' + year + '<td>18.99<td>20.34<td>16.22</tr>' +
    '<tr><td>Average<td>Clara Nelson<td>17.92<td>Spain<td>' + (event && event + year) +
    '<td>17.8<td>16.21<td>19.12</tr>' + other + '</table>').join('');

test('a follow-up naming a column keeps the selected event and player in both answers', () => {
  for (const year of ['2024', '4x4', '6x6x6']) {
    const question = "What is Clara Nelson's " + year + ' average, and at which competition?';
    const out = read(rankings(), question, '--json');
    expect(out.parts).toHaveLength(2);
    for (const part of out.parts) {
      const answers = part.passages.flatMap(p => p.lines).filter(l => l.role === 'answer');
      expect(answers).toHaveLength(1);
      expect(answers[0].text).toContain('Clara Nelson | 17.92 | Spain | South' + year);
    }
    const text = read(rankings(), question);
    expect(text).toContain('South' + year);
    expect(text).not.toContain('Don Wright');
    expect(text.match(/South/g)).toHaveLength(1);
  }
});

test('a blank follow-up field never gets another player’s competition', () => {
  const page = rankings('');
  const question = "What is Clara Nelson's 2024 average, and at which competition?";
  const out = read(page, question, '--json');
  expect(out.parts[0].state).toBe('answered');
  expect(out.parts[1].state).not.toBe('answered');
  expect(JSON.stringify(out.parts[1].passages)).not.toContain('North2024');
  expect(read(page, question)).toContain('empty');
});

test('a change of subject, duplicate name or conflicting first answer rules out a column follow-up', async () => {
  const { fromHtml } = await import('../src/page.js');
  const { indexOf } = await import('../src/seek.js');
  const { columnOfAnswer } = await import('../src/intersection.js');
  const pick = (page, follow = 'at which competition?', who = 'Clara Nelson') => {
    const d = fromHtml('<main>' + page + '</main>');
    d.blocks.forEach((b, i) => { b.id = i; });
    const ix = indexOf(d), row = ix.B.find(b => b.cells && b.text.includes(who) && b.path.includes('2024 ranking'));
    return columnOfAnswer(ix, ["What is Clara Nelson's 2024 average?", follow], row.id);
  };
  expect(pick(rankings())?.value).toBe(true);
  expect(pick(rankings(), 'at which competition for Don Wright?')).toBeNull();
  expect(pick(rankings(), 'where was it?')).toBeNull();
  expect(pick(rankings(), undefined, 'Don Wright')).toBeNull();
  expect(pick(rankings().replaceAll('<th>Region', '<th>Competition'))).toBeNull();
  expect(pick(rankings('South', '<tr><td>Average<td>Clara Nelson<td>17.11<td>Spain<td>Lake</tr>'))).toBeNull();
});

test('two parts naming one paragraph keep the alternative without unrelated sections about visitors', () => {
  const rooms = Array.from({ length: 42 }, (_, i) => '<h2>Lobby ' + i + '</h2><p>Visitors can collect their tickets ' +
    'and speak to our friendly staff in the lobby near exit ' + i + '.</p>').join('');
  const page = rooms + '<h2>Accessibility</h2><h3>Ramp facilities</h3>' +
    '<p>The Alder Hall does not have a ramp. Customers can request a portable ramp at reception.</p>' +
    '<h2>Facilities</h2><p>Our visitors can enjoy lunch in the Alder Hall cafeteria.</p>';
  const question = 'Is there a ramp in the Alder Hall and what can visitors request instead?';
  const reply = read(page, question);
  expect(reply).toContain('Accessibility > Ramp facilities');
  expect(reply).toContain('does not have a ramp');
  expect(reply).toContain('request a portable ramp at reception');
  expect(reply).not.toContain('in the lobby');
  const extra = page + '<h2>Loans</h2><p>Visitors must request the ramp in advance.</p>';
  expect(read(extra, question)).toContain('in advance');
  expect(read(extra, question, '--more')).toContain('in advance');
  const rule = page + '<h2>Loans</h2><p>Visitors must book the portable ramp at least a day ahead.</p>';
  expect(read(rule, question)).toContain('a day ahead');
});

const changes = '<h1>Kelp 4.1</h1>' +
  '<h2>Added</h2><ul><li>Map layers are now available on phones.</li>' +
  '<li>Shared notebooks show a member count for all groups.</li></ul>' +
  '<h2>Corrected</h2><ul><li>High contrast labels remain legible on dark maps.</li>' +
  '<li>Calendar exports now keep their original city when saved offline.</li>' +
  '<li>Colour warnings no longer disappear when zooming.</li></ul>' +
  '<h2>Changed</h2><ul><li>Kelp now displays the new membership rules when you sign in.</li>' +
  '<li>Kelp 4.1 changes how the toolbar works.</li></ul>';

test('a classification question uses the heading of the named bullet, even with another heading in the question', () => {
  const q = 'What changed in Kelp 4.1 for calendar exports, and how is the change classified?';
  const reply = read(changes, q);
  expect(reply).toContain('# Kelp 4.1 > Corrected\n- Calendar exports');
  expect(reply).toContain('when saved offline');
  expect(reply).not.toContain('toolbar');
  const data = read(changes, q, '--json');
  expect(data.parts).toHaveLength(2);
  for (const p of data.parts) {
    const evidence = p.passages.flatMap(g => g.lines).filter(l => ['answer', 'closest'].includes(l.role));
    expect(evidence).toHaveLength(1);
    expect(evidence[0].text).toContain('Calendar exports');
  }
});

test('a second question about scope stays on the named entry when it gives both', () => {
  const q = 'In what section are shared notebooks listed, and for which groups?';
  const reply = read(changes, q);
  expect(reply).toContain('# Kelp 4.1 > Added\n- Shared notebooks');
  expect(reply).toContain('all groups');
  expect(reply).not.toContain('Map layers');
  expect(read(changes, q, '--json').parts[1].state).toBe('answered');
  const vague = changes.replace('for all groups', 'but not all groups are supported');
  expect(read(vague, q, '--json').parts[1].state).toBe('partial');
});

test('a named list lookup needs an unambiguous item, the requested version and the same scope', async () => {
  const { fromHtml } = await import('../src/page.js');
  const { indexOf } = await import('../src/seek.js');
  const { listedUnder } = await import('../src/entries.js');
  const match = (page, ...texts) => listedUnder(indexOf(fromHtml('<main>' + page + '</main>')), texts);
  const a = 'What changed in Kelp 4.1 for calendar exports', b = 'how is the change classified';
  expect(match(changes, a, b)).toBeTruthy();
  expect(match(changes, a.replace('4.1', '4.3'), b)).toBeNull();
  expect(match(changes.replace('Calendar exports', 'Exports from your calendar'), a, b)).toBeNull();
  expect(match(changes + '<h2>Removed</h2><ul><li>Calendar exports on mobile.</li></ul>', a, b)).toBeNull();
  expect(match(changes, 'In what section are shared notebooks listed', 'for which devices')).toBeNull();
  expect(match(changes, 'In what section are shared notebooks listed', 'when were they added')).toBeNull();
  expect(match(changes.replace('their original city', 'their original city<ul><li>Except in demos.</li></ul>'), a, b)).toBeNull();
});

test('a single lookup uses the section in the source language', () => {
  const page = '<h1>Verze 8</h1><h2>Novinky</h2><ul><li>Správa účtu se přesunula.</li>' +
    '<li>Kalendářní exporty jsou dostupné pro všechny skupiny.</li></ul>';
  const reply = read(page, 'Ve které sekci jsou kalendářní exporty?');
  expect(reply).toContain('# Verze 8 > Novinky\n- Kalendářní exporty');
  expect(reply).not.toContain('Správa');
});

const bodies = '<table><caption>Island prices</caption><thead><tr><th>Class<th>Fare</tr></thead>' +
  '<tbody><tr><th scope="rowgroup" colspan="2">Fast ferry</tr><tr><th scope="row">Students<td>12 EUR</tr></tbody>' +
  '<tbody><tr><th scope="row">Students<td>18 EUR</tr></tbody></table>';

test('a row group stops at the end of its body but the column headings continue', () => {
  for (const html of [bodies, bodies.replace('</tbody><tbody>', '<tbody>'), bodies.replace('</tbody><tbody>', '</tbody><tfoot>').replace('</tbody></table>', '</tfoot></table>')]) {
    const [first, next] = hits(html, 'Students');
    expect(first.part_of).toBe('Fast ferry');
    expect(next.part_of).toBeUndefined();
    expect(next.fields[1]).toMatchObject({ name: 'Fare', value: '18 EUR' });
    const [a, b] = read(html, '--records', '--json').records;
    expect(a.part_of).toBe('Fast ferry');
    expect(b.part_of).toBeUndefined();
    expect(b.fields[1]).toMatchObject({ name: 'Fare', value: '18 EUR' });
  }
  expect(read(bodies, '--records')).toMatch(/Fast ferry[^]*12 EUR\n# Island prices\n[^\n]*18 EUR/);
  const answer = read(bodies, 'Which class costs 18 EUR?');
  expect(answer).toContain('Students | 18 EUR');
  expect(answer).not.toMatch(/Fast ferry\n(?:Students \| 12 EUR\n)?Students \| 18 EUR/);
});

test('a scoped row with bold or all-header cells cannot rename the following fares', () => {
  const page = '<table><tr><th>Class<th>Fare<th>Days</tr>' +
    '<tr><th scope="row"><strong>Adults</strong><td><td></tr>' +
    '<tr><th scope="row">Students<td>12 EUR<td>Any</tr>' +
    '<tr><th scope="ROW">Children<th>5 EUR<th>Weekends</tr>' +
    '<tr><th scope="row">Seniors<td>9 EUR<td>Monday</tr></table>';
  for (const html of [page, page.replace(/scope="row"/gi, 'role="rowheader"')]) {
    const rows = read(html, '--records', '--json').records;
    expect(rows).toHaveLength(4);
    expect(rows[0].fields[1]).toMatchObject({ name: 'Fare', empty: true });
    expect(rows[1].part_of).toBeUndefined();
    expect(rows[2].fields[1]).toMatchObject({ name: 'Fare', value: '5 EUR' });
    expect(hits(html, 'Seniors')[0].fields).toEqual([
      { name: 'Class', value: 'Seniors' }, { name: 'Fare', value: '9 EUR' }, { name: 'Days', value: 'Monday' },
    ]);
  }
});

test('column roles, scoped row-group labels and a row header at the table corner are distinct', () => {
  const html = '<table><tr><th scope="row">Class<td role="columnheader">Fare</tr>' +
    '<tr><th scope="rowgroup">Ferry<td></tr><tr><th scope="row">Students<td>12 EUR</tr>' +
    '<tr><th scope="rowgroup">Bus<td></tr><tr><th scope="row">Students<td>5 EUR</tr></table>';
  const items = hits(html, 'Students');
  expect(items.map(h => h.part_of)).toEqual(['Ferry', 'Bus']);
  expect(items.map(h => h.fields[1])).toEqual([{ name: 'Fare', value: '12 EUR' }, { name: 'Fare', value: '5 EUR' }]);
  const grid = '<div role="grid"><div role="row"><div role="columnheader">Route</div>' +
    '<div role="columnheader">Fare</div></div><div role="row"><div role="rowheader">Bus</div>' +
    '<div role="gridcell">7 EUR</div></div></div>';
  expect(hits(grid, 'Bus')[0].fields[1]).toEqual({ name: 'Fare', value: '7 EUR' });
});

const sailing = (region, year, day) => '<table><caption>' + region + ' schedule ' + year + '</caption>' +
  '<tr><th>Date<th>Weekday<th>Departure</tr><tr><td>12 January<td>Monday<td>Winter sailing</tr>' +
  '<tr><td>' + day + ' August<td>Sunday<td>Summer sailing</tr></table>';
const calendar = sailing('Northern', 2027, 15) + sailing('Northern', 2026, 16) + sailing('Southern', 2027, 8);

test('the calendar date and the requested year and region come from the same table', () => {
  for (const q of ['Which day is the Northern August sailing in 2027?', 'When is the Northern summer sailing in 2027?']) {
    const reply = read(calendar, q);
    expect(reply).toContain('Northern schedule 2027');
    expect(reply).toContain('15 August | Sunday | Summer sailing');
    expect(reply).not.toContain('16 August');
    expect(reply).not.toContain('Southern schedule');
    expect(reply).not.toContain('Winter sailing');
    const data = read(calendar, q, '--json');
    const lines = data.parts[0].passages.flatMap(p => p.lines);
    expect(lines.filter(l => ['answer', 'closest'].includes(l.role)).map(l => l.text)).toEqual(['15 August | Sunday | Summer sailing']);
  }
  expect(read(calendar, 'When is the Northern summer sailing in 2032?', '--json').parts[0].state).not.toBe('answered');
});

test('a calendar lookup cannot borrow a region from another caption or choose a conflicting year', async () => {
  const { fromHtml } = await import('../src/page.js');
  const { indexOf } = await import('../src/seek.js');
  const { intersection } = await import('../src/intersection.js');
  const match = (page, q) => intersection(indexOf(fromHtml('<main>' + page + '</main>')), q);
  const q = 'When is the Northern summer sailing in 2027?';
  expect(match(calendar, q)?.at).toHaveLength(1);
  expect(match(calendar, q.replace('Northern', 'Eastern'))).toBeNull();
  expect(match(calendar, q.replace('2027', '2027 and 2026'))).toBeNull();
  expect(match(calendar.replace('15 August', '15 August 2026'), q)).toBeNull();
  expect(match(calendar.replace('Northern schedule 2027', 'Northern schedule 2027/28'), q)).toBeNull();
  expect(match(calendar.replace('Northern schedule 2027', 'Northern schedule 2026'), q)).toBeNull();
  expect(match(calendar + sailing('Northern', 2027, 22), q)?.sure).not.toBe(true);
});

test('checking who a fact is about cannot replace a matched row by its caption', async () => {
  const { fromHtml } = await import('../src/page.js');
  const { indexOf } = await import('../src/seek.js');
  const { unheld } = await import('../src/asked.js');
  const table = '<table><caption>Regional branches</caption><tr><td><th>Oak House<th>North Hall</tr>' +
    '<tr><th>Manager<td>Kai Reed<td>Sara Stone</tr><tr><td><th>Civic One<th>East Wing</tr>' +
    '<tr><th>Manager<td>Amy West<td>Raya White</tr></table>';
  const q = 'Which branch has Raya White as manager?';
  const inspect = (html, row) => {
    const ix = indexOf(fromHtml('<main>' + html + '</main>'));
    return unheld(ix, q, [row], [0, row - 1, row]);
  };
  expect(inspect(table, 4)?.at).toEqual([4]);
  expect(inspect(table, 4)?.sure).toBe(false);
  expect(inspect(table, 2)?.at).not.toContain(2);
  expect(inspect(table.replace('Amy West<td>Raya White', 'Amy White<td>Raya West'), 4)?.at).not.toContain(4);
  expect(inspect(table.replace('East Wing', ''), 4)?.at).not.toContain(4);
  expect(inspect(table.replace('Manager<td>Amy', 'Client<td>Amy'), 4)?.at).not.toContain(4);
  const out = read(table, q);
  expect(out).toContain('Civic One | East Wing');
  expect(out).toContain('Manager | Amy West | Raya White');
});

test('a project name and a distinctive word find the dated author even when repeated in a quotation', () => {
  const post = 'Přenosný panel ABC zatím nepovažuji za dokončený.';
  const page = comment('Jana', 1, '<p>' + post + '</p>') +
    comment('Pat', 2, '<blockquote>' + post + '</blockquote><p>Kde můžu ABC koupit?</p>');
  const q = 'Jak autor hodnotí dokončenost ABC? Uveď jméno a datum příspěvku.';
  const text = read(page, q);
  expect(text).toContain(post);
  expect(text).toMatch(/Jana.*2026-03-01/);
  expect(text).not.toContain('Pat');
  expect(text).not.toContain('2026-03-02');
});

test('a dated post fallback needs its own words and a single speaker', async () => {
  const { fromHtml } = await import('../src/page.js');
  const { indexOf } = await import('../src/seek.js');
  const { attributedPost } = await import('../src/speaker.js');
  const q = 'What about the stability of QLD? Give the author and date of the post.';
  const match = html => attributedPost(indexOf(fromHtml('<main>' + html + '</main>')), q);
  const a = comment('Jo', 1, '<p>I measured the stability of QLD this weekend.</p>');
  const b = comment('Val', 2, '<blockquote>I measured the stability of QLD this weekend.</blockquote><p>QLD looks great.</p>');
  expect(match(a + b)?.at).toHaveLength(1);
  expect(match(b)).toBeNull();
  expect(match(a + b + comment('Val', 3, '<p>QLD stability is a concern.</p>'))).toBeNull();
  expect(match(a.replace('QLD', 'QLD2') + b)).toBeNull();
  expect(match(a.replace('the stability', 'the quality') + b)).toBeNull();
});

test('a short tariff can show both choices under the requested label without silently choosing a class', async () => {
  const east = '<p>East ferry – every day</p><table><tr><td>Standard<td>€41</tr><tr><td>Reduced<td>€30</tr></table>';
  const west = '<p>West ferry – only at high tide</p><table><tr><td>Standard<td>€35</tr><tr><td>Reduced<td>€21</tr></table>';
  const page = '<h2>Fares</h2>' + east + west;
  const q = 'What does the West ferry cost for an adult?';
  const reply = read(page, q);
  expect(reply).toContain('West ferry – only at high tide');
  expect(reply).toContain('Standard | €35');
  expect(reply).toContain('Reduced | €21');
  expect(reply).not.toContain('€41');
  expect(reply).not.toContain('€30');
  expect(read(page, q, '--json').parts[0].state).toBe('partial');
  const { fromHtml } = await import('../src/page.js');
  const { indexOf } = await import('../src/seek.js');
  const { intersection } = await import('../src/intersection.js');
  const pick = (html, question) => intersection(indexOf(fromHtml('<main>' + html + '</main>')), question);
  expect(pick(page, q)?.at).toHaveLength(2);
  expect(pick(page.replace('€21', 'TBA'), q)).toBeNull();
  expect(pick(page + west, q)).toBeNull();
  expect(pick(page, 'How much is a ferry ticket?')).toBeNull();
  expect(pick(page, 'What is the reduced price for the West ferry?')?.at).toHaveLength(1);
});

test('a declined Czech fare label needs the entire name, even if it is only part of the caption', async () => {
  const tariff = (route, fee) => '<p>červen až září – ' + route + '</p><table><tr><td>Plné<td>380 Kč</tr>' +
    '<tr><td>Snížené<td>' + fee + ' Kč</tr><tr><td>Dětské<td>75 Kč</tr></table>';
  const east = tariff('Východní okruh', 160), west = tariff('Západní okruh', 230);
  const html = '<h2>Vstupné</h2>' + east + west +
    '<p>Snížené vstupné:</p><ul><li>Studující do 25 let po předložení dokladu.</li></ul>';
  const q = 'Jaká je studentská cena na Západním okruhu, v jaké sezóně a s jakým dokladem?';
  const { fromHtml } = await import('../src/page.js');
  const { indexOf } = await import('../src/seek.js');
  const { intersection } = await import('../src/intersection.js');
  const choose = (page, query) => intersection(indexOf(fromHtml('<main>' + page + '</main>')), query);
  expect(choose(html, q)?.at).toHaveLength(3);
  expect(choose(html + west, q)).toBeNull();
  expect(choose(html, q.replace('Západním ', ''))).toBeNull();
  expect(choose(html, q.replace('okruhu', 'nábřeží'))).toBeNull();
  const reply = read(html, q, '--json');
  expect(reply.exit).toBe(3);
  const lines = reply.parts[0].passages.find(p => p.lines.some(l => l.text.includes('230 Kč'))).lines;
  expect(lines.map(l => l.text).join(' ')).toContain('po předložení dokladu');
  expect(JSON.stringify(reply.parts)).not.toContain('160 Kč');
});

test('each focused passage gets the footnote printed on its fare and shared terms point to both rows', () => {
  const page = '<h2>Fares</h2><table><caption>West ferry</caption><tr><td>Standard<td>€35*</tr>' +
    '<tr><td>Reduced<td>€21†</tr></table><p>* Includes a meal.</p><p>† Valid student card required.</p>';
  const q = 'How much is a trip on the West ferry?';
  const inspect = html => read(html, q, '--json').parts[0].passages;
  const passages = inspect(page);
  expect(passages).toHaveLength(2);
  const notes = p => p.lines.filter(l => l.role === 'footnote').map(l => l.text);
  expect(notes(passages[0])).toEqual(['* Includes a meal.']);
  expect(notes(passages[1])).toEqual(['† Valid student card required.']);
  const shared = inspect(page.replace('€21†', '€21*'));
  expect(shared.flatMap(notes)).toEqual(['* Includes a meal.']);
  const note = shared.flatMap(p => p.lines).find(l => l.role === 'footnote');
  expect(note.applies_to).toEqual(shared.map(p => p.id));
  const limited = read(page.replace('Reduced', 'Reduced' + ' offer'.repeat(30)), q, '--max', '100', '--json');
  expect(limited.parts[0].passages.flatMap(notes)).toEqual(['* Includes a meal.']);
  expect(limited.parts[0].passages.flatMap(p => p.lines).some(l => l.applies_to)).toBe(false);
  const tight = read(page.replace('West ferry', 'West ferry – only at high tide'), q, '--max', '100');
  expect(tight).toContain('€35');
  expect(tight).toContain('Includes a meal.');
  expect(tight).not.toContain('€21');
  expect(tight).toContain('PARTIAL');
  const single = '<h2>Fares</h2><h3>West ferry</h3><table><tr><td>Standard<td>€35</tr>' +
    '<tr><td>Reduced<td>€21†</tr></table><p>† Valid student card and a signed report from the school office must be shown.</p>';
  expect(read(single, q)).toContain('a signed report');
  const limit = read(single, q, '--max', '100');
  expect(limit).toContain('€35');
  expect(limit).not.toContain('€21');
  expect(limit).toContain('PARTIAL');
});

test('a short eligibility list does not lose the exception between two recognised rules', () => {
  const page = '<h2>Fares</h2><table><tr><th>Class<th>Price</tr><tr><td>Standard<td>€41</tr>' +
    '<tr><td>Reduced<td>€15</tr></table><p>Reduced fares:</p>' +
    '<ul><li>Travellers under 20;</li><li>Local apprentices;</li><li>Visiting researchers with valid ID.</li></ul>' +
    '<p>Standard fares:</p><ul><li>Members aged 25 or older.</li></ul>';
  const terms = hits(page, '€15')[0].context;
  expect(terms.map(c => c.text)).toEqual(['Travellers under 20;', 'Local apprentices;', 'Visiting researchers with valid ID.']);
  expect(terms.every(c => c.label === 'Reduced fares:')).toBe(true);
  expect(search(page, '€41')).not.toContain('apprentices');
  expect(search(page.replace('Local apprentices;', 'Private hire €28;'), '€15')).not.toContain('Private hire');
  const other = page.replace('Local apprentices;', 'Hillside applicants must carry work papers;') +
    '<h2>Hillside</h2><p>Another area</p>';
  expect(search(other, '€15')).not.toContain('work papers');
  expect(search(page.replace('<li>Local apprentices;', '<li hidden>Local apprentices;'), '€15')).not.toContain('apprentices');
  expect(search(page.replace('Local apprentices;', 'A different venue. '.repeat(30)), '€15')).not.toContain('different venue');
});

test('a stated quantity belongs to the same row as both names, also when written out', async () => {
  const page = '<p>Effective 1 May 2026</p><table><tr><th>Depot<th>Product<th>Quantity<th>Price</tr>' +
    '<tr><td>South<td>Copper<td>700<td>16.21</tr><tr><td>South<td>Aluminium<td>100<td>18.25</tr>' +
    '<tr><td>South<td>Copper<td>100<td>14.12</tr><tr><td>North<td>Copper<td>100<td>12.98</tr></table>';
  for (const n of ['one hundred', '100']) {
    const reply = read(page, 'How much for ' + n + ' South copper?');
    expect(reply).toMatch(/Effective 1 May 2026[^]*Quantity \| Price[^]*South \| Copper \| 100 \| 14.12/);
    expect(reply).not.toContain('16.21');
    expect(reply).not.toContain('Aluminium');
    expect(reply).not.toContain('North | Copper');
  }
  const { fromHtml } = await import('../src/page.js');
  const { indexOf } = await import('../src/seek.js');
  const { intersection } = await import('../src/intersection.js');
  const pick = (amount, src = page) => intersection(indexOf(fromHtml('<main>' + src + '</main>')), 'How much for ' + amount + ' South copper?');
  expect(pick('one hundred')?.at).toHaveLength(1);
  const missing = read(page.replaceAll('100', '200'), 'How much for one hundred South copper?', '--json');
  expect(missing.parts[0].state).toBe('partial');
  expect(missing.parts[0].why.join(' ')).toContain('quantities differ');
  expect(missing.parts[0].passages.flatMap(p => p.lines).some(l => l.role === 'answer')).toBe(false);
  expect(pick('two hundred')?.doubt).toContain('quantities differ');
  expect(pick('one hundred and 700')).toBeNull();
  expect(pick('one hundred', page.replaceAll('700', '100'))).toBeNull();
  expect(pick('one hundred', page.replace('14.12', '-'))?.doubt).toContain('no other figure');
  expect(pick('one hundred', page.replace('Quantity', 'Batch'))).toBeNull();
});

test('a spelled-out quantity and two inflected labels select the dated row', () => {
  const page = '<p>Platnost pro 4. 3. 2026</p><table><tr><th>Země<th>Zboží<th>Počet<th>Hodnota</tr>' +
    '<tr><td>Maďarsko<td>forint<td>100<td>6,00</tr><tr><td>Dánsko<td>koruna<td>1<td>3,16</tr>' +
    '<tr><td>Japonsko<td>jen<td>100<td>14,50</tr></table>';
  const reply = read(page, 'Kolik korun za sto japonských jenů uvádí přehled a kdy platí?');
  expect(reply).toMatch(/Platnost pro 4. 3. 2026[^]*Počet \| Hodnota[^]*Japonsko \| jen \| 100 \| 14,50/);
  expect(reply).not.toContain('Dánsko');
  expect(reply).not.toContain('6,00');
});

test('proof for a named price stays with the buyer even when another visitor must show a document', async () => {
  const page = '<h2>Admission</h2><table><tr><th>Class<th>Admission at the desk / online<th>Season pass*</tr>' +
    '<tr><td>Students (valid ID**)<td>€23† / €16<td>€105</tr><tr><td>Teachers<td>€27 / €25<td>€113</tr>' +
    '<tr><td>Pets (vaccination record)<td>€7 / €6<td>-</tr></table>' +
    '<p>* Named pass, no transfers.</p><p>** Bring a valid university card or photo ID.</p><p>† Cash required at the desk.</p>' +
    '<h2>Pets</h2><p>You must show proof of vaccination.</p>';
  for (const q of ['How much is student admission and what do I have to show?',
    'How much is student admission and what proof do I need?',
    'I am a student. How much for admission online and what must I show?']) {
    const reply = read(page, q, '--json');
    expect(reply.parts).toHaveLength(2);
    for (const p of reply.parts) {
      const shown = p.passages.flatMap(t => t.lines).map(l => l.text).join('\n');
      expect(shown).toContain('Students');
      expect(shown).toContain('€16');
      expect(shown).toContain('university card');
      expect(shown).not.toContain('vaccination');
    }
  }
  const { fromHtml } = await import('../src/page.js');
  const { indexOf } = await import('../src/seek.js');
  const { withTableFollowUp } = await import('../src/intersection.js');
  const proof = (s, first = 'How much for student admission?', second = 'What must I show?') =>
    withTableFollowUp(indexOf(fromHtml('<main>' + s + '</main>')), [first, second]);
  expect(proof(page)?.at).toHaveLength(1);
  expect(proof(page + page)).toBeNull();
  expect(proof(page, 'How much for teacher admission?')).toBeNull();
  expect(proof(page, 'How much for student and teacher admission?')).toBeNull();
  expect(proof(page, 'How much for students?')).toBeNull();
  expect(proof(page, undefined, 'What must I show for my pet?')).toBeNull();
});

test('a later question about what to show keeps an inflected ticket class', () => {
  const page = '<table><tr><th>Kdo<th>Vstupné na pokladně / elektronicky<th>Permanentka</tr>' +
    '<tr><td>Studenti (s platným průkazem**)<td>280 Kč / 240 Kč<td>850 Kč</tr>' +
    '<tr><td>Děti<td>110 Kč / 95 Kč<td>440 Kč</tr></table><p>** Předložte průkaz ISIC.</p>' +
    '<h2>Zvířata</h2><p>Musíte ukázat doklad o očkování.</p>';
  const answer = read(page, 'Jsem student. Kolik dám za vstup přes internet a co musím ukázat?');
  expect(answer).toContain('Vstupné na pokladně / elektronicky');
  expect(answer).toContain('Studenti');
  expect(answer).toContain('240 Kč');
  expect(answer).toContain('Předložte průkaz ISIC.');
  expect(answer).not.toContain('očkování');
});

test('two fees in one field keep separate markers only when the header has matching labels', () => {
  const page = '<h2>Fares</h2><table><tr><th>Class<th>Box office / e-ticket<th>Season pass*</tr>' +
    '<tr><td>Students†<td>€23‡ / €16<td>€105</tr><tr><td>Adults<td>€27 / €25<td>€130</tr></table>' +
    '<p>* No transfers.</p><p>† Student ID required.</p><p>‡ Cash at the desk only.</p>';
  const notes = (price, src = page) => hits(src, price)[0].context.map(c => c.text);
  expect(notes('€16')).toEqual(['† Student ID required.']);
  expect(notes('€23')).toEqual(['† Student ID required.', '‡ Cash at the desk only.']);
  expect(notes('€105')).toHaveLength(2);
  expect(notes('Students')).toHaveLength(3);
  expect(notes('€16', page.replace('Box office / e-ticket', 'Ticket'))).toHaveLength(2);
  expect(notes('€16', page.replace('€23', '€16'))).toHaveLength(2);
  const online = read(page, 'How much do students pay for an e-ticket?');
  expect(online).toContain('€16');
  expect(online).toContain('Student ID required.');
  expect(online).not.toContain('No transfers.');
  expect(online).not.toContain('Cash at the desk only.');
  const desk = read(page, 'How much do students pay at the box office?');
  expect(desk).toContain('Student ID required.');
  expect(desk).toContain('Cash at the desk only.');
  expect(desk).not.toContain('No transfers.');
  const season = read(page, 'How much is a student season pass?');
  expect(season).toContain('No transfers.');
  expect(season).toContain('Student ID required.');
  expect(season).not.toContain('Cash at the desk only.');
});

test('proof marked only on another price cannot answer a follow-up', async () => {
  const box = '<table><tr><th>Class<th>Admission fee<th>Season pass*</tr>' +
    '<tr><td>Students<td>€23<td>€105</tr><tr><td>Adults<td>€27<td>€131</tr></table>' +
    '<p>* Photo ID is required for a season pass.</p>';
  const { fromHtml } = await import('../src/page.js');
  const { indexOf } = await import('../src/seek.js');
  const { withTableFollowUp } = await import('../src/intersection.js');
  const pick = first => withTableFollowUp(indexOf(fromHtml('<main>' + box + '</main>')), [first, 'What must I show?']);
  expect(pick('How much is student admission?')).toBeNull();
  expect(pick('How much is a student season pass?')?.at).toHaveLength(1);
});

test('the only distinguishing section survives even between many repeated labels', async () => {
  const part = (season, rate) => '<h2>' + season + '</h2><h3>Island</h3><h4>Ferry</h4><h5>Tickets</h5><h6>Weekdays</h6>' +
    '<table><caption>One way</caption><tr><th>Class<th>Fare</tr><tr><td>Students<td>' + rate + '</tr></table>';
  const page = '<h1>Reservations</h1>' + part('Winter', '€41') + part('Summer', '€53');
  const results = search(page, 'Students').split('\n').filter(l => l.includes('Students'));
  expect(results[0]).toMatch(/Reservations > Winter > Island > Ferry > Tickets > Weekdays > One way .*€41/);
  expect(results[1]).toMatch(/Reservations > Summer > Island > Ferry > Tickets > Weekdays > One way .*€53/);
  expect(read(page, '--records')).toMatch(/Winter[^]*€41[^]*Summer[^]*€53/);
  const title = 'Tickets for ' + 'the outlying regions '.repeat(20) + 'in December';
  const big = part(title, '€52');
  const hit = search(big, '€52').split('\n').find(l => l.includes('€52'));
  expect(hit).toMatch(/Tickets for .*….*in December > Island/);
  expect(hit.length).toBeLessThan(350);
  expect(hits(big, '€52')[0].path[0]).toMatch(/Tickets for .*….*in December$/);
  expect(read(big, '--text')).toContain(title);
  const { fromPlain } = await import('../src/page.js');
  const md = fromPlain('## ' + title + '\n\nLast ferry.', false, true);
  expect(md.blocks.at(-1).path[0]).toMatch(/Tickets for .*….*in December$/);
  expect(md.blocks[0].text).toBe(title);
});

test('a repeated subsection can be located by its parent group and the rule in its own text', async () => {
  const section = (age, rule) => '<h2>Children age ' + age + '</h2><h3>City – no charge</h3>' +
    '<p>City residents must always show proof of age.</p><h3>Region – half fare</h3>' +
    '<p>Children age ' + age + ' must show proof of age only ' + rule + '.</p>';
  const page = section('6 to 10', 'when asked by a conductor') + section('10 to 15', 'in case of doubt');
  const q = 'When must children age 10 to 15 in the region show proof of age?';
  const reply = read(page, q);
  expect(reply).toContain('Children age 10 to 15 > Region – half fare');
  expect(reply).toContain('in case of doubt');
  expect(reply).not.toContain('City residents');
  expect(reply).not.toContain('conductor');
  const { fromHtml } = await import('../src/page.js');
  const { indexOf } = await import('../src/seek.js');
  const { repeatedSection } = await import('../src/entries.js');
  const pick = (s, what = q) => repeatedSection(indexOf(fromHtml('<main>' + s + '</main>')), what);
  expect(pick(page)?.at).toHaveLength(1);
  expect(pick(page + page)).toBeNull();
  expect(pick(page, 'When must children in the region show proof of age?')).toBeNull();
  expect(pick(page, q.replace('10 to 15', '10 to 16'))).toBeNull();
  expect(pick(page, q.replace('the region', 'the region and the city'))).toBeNull();
  expect(pick(page + '<ul><li>Except during school hours.</li></ul>')).toBeNull();
});

test('one month in one of two schedules picks the matching season for the same place', async () => {
  const heading = '<h3>Royal Garden, Bird Lane, South Gardens</h3>';
  const page = '<h2>Summer</h2>' + heading + '<p>May 11:00–15:00, June 12:00–17:00, July and August 12:00–20:00.</p>' +
    '<h2>Winter</h2>' + heading + '<p>November to February closed, March and April 12:00–16:00.</p>' +
    '<h2>Other parks</h2><p>The National Park is open in July from 10:00 to 18:00.</p>';
  const q = 'When can I visit the South Gardens in July?';
  const reply = read(page, q);
  expect(reply).toContain('Summer > Royal Garden, Bird Lane, South Gardens');
  expect(reply).toContain('July and August 12:00–20:00');
  expect(reply).not.toContain('Winter');
  expect(reply).not.toContain('National Park');
  const { fromHtml } = await import('../src/page.js');
  const { indexOf } = await import('../src/seek.js');
  const { repeatedSection } = await import('../src/entries.js');
  const pick = (s, what = q) => repeatedSection(indexOf(fromHtml('<main>' + s + '</main>')), what);
  expect(pick(page)?.at).toHaveLength(1);
  expect(pick(page.replace('November', 'July'))).toBeNull();
  expect(pick(page, q.replace('July', 'July and March'))).toBeNull();
  expect(pick(page, q.replace('South Gardens', 'Gardens'))).toBeNull();
  expect(pick(page, q.replace('July', 'winter'))).toBeNull();
});

test('the place in a heading and a month from another town cannot make a single schedule', async () => {
  const part = (town, time) => '<h2>' + town + '</h2><h3>South Gardens</h3><p>Summer tours begin in ' + time + '.</p>';
  const page = part('Parma', 'July') + part('Bath', 'November');
  const { fromHtml } = await import('../src/page.js');
  const { indexOf } = await import('../src/seek.js');
  const { repeatedSection } = await import('../src/entries.js');
  const ix = indexOf(fromHtml('<main>' + page + '</main>'));
  const question = 'Can I visit the South Gardens in Bath in July?';
  expect(repeatedSection(ix, question)).toBeNull();
  const match = repeatedSection(ix, question.replace('July', 'November'));
  expect(ix.B[match.at[0]].path).toEqual(['Bath', 'South Gardens']);
  expect(repeatedSection(ix, question.replace('Bath', 'Parma and Bath'))).toBeNull();
});

test('two explicitly named measurements cannot be borrowed from two different cards', () => {
  const box = (time, zones, amount, vehicle) => '<article><p>' + time + ' minutes</p><p>' + zones + ' zones</p>' +
    '<p>Counter</p><p>€' + amount + '</p><p>Mobile app</p><p>€' + (amount - 1) + '</p><p>Valid on ' + vehicle + ' only</p></article>';
  const grid = '<h2>Fares</h2>' + box(30, 2, 12, 'ferries') + box(60, 3, 16, 'trams');
  const q = 'How much is a 60-minute ticket for 2 zones in the mobile app?';
  const unavailable = read(grid, q);
  expect(unavailable).toContain('30 minutes');
  expect(unavailable).toContain('60 minutes');
  expect(unavailable).toContain('no single');
  const [unmatched] = read(grid, q, '--json').parts;
  expect(unmatched.state).toBe('partial');
  expect(unmatched.passages.map(p => p.lines.map(l => l.text))).toEqual([
    ['30 minutes', '2 zones', 'Mobile app', '€11', 'Valid on ferries only'],
    ['60 minutes', '3 zones', 'Mobile app', '€15', 'Valid on trams only'],
  ]);
  const exact = read(grid + box(60, 2, 19, 'buses'), q);
  expect(exact).toMatch(/60 minutes[^]*2 zones[^]*€18[^]*buses only/);
  expect(exact).not.toMatch(/ferries|trams|30 minutes|€11|€15|no single/);
  const spelled = read(grid, 'How much is a sixty-minute mobile app ticket?');
  expect(spelled).toMatch(/60 minutes[^]*3 zones[^]*€15[^]*trams only/);
  expect(spelled).not.toContain('€11');
});

test('a duration inside a Czech adjective and a declined channel still identify the right price and rule', () => {
  const box = (time, cash, app, rule) => '<article><p>' + time + '</p><p>Papírová jízdenka</p><p>' + cash +
    ' Kč</p><p>Jízdenka v aplikaci</p><p>' + app + ' Kč</p><p>Loď</p><p>' + rule + '</p></article>';
  const grid = '<h2>Krátkodobé</h2>' + box('30 minut', 24, 20, 'Neplatí na lodi') +
    box('60 minut', 48, 39, 'Platí pouze na lodi') + box('2 hodiny', 95, 78, 'Neplatí o víkendu');
  const short = read(grid, 'Kolik stojí třicetiminutová jízdenka z aplikace?');
  expect(short).toMatch(/30 minut[^]*Jízdenka v aplikaci[^]*20 Kč[^]*Neplatí na lodi/);
  expect(short).not.toMatch(/24 Kč|48 Kč|39 Kč|60 minut|2 hodiny/);
  const longer = read(grid, 'Kolik stojí 60minutová jízdenka z aplikace?');
  expect(longer).toMatch(/60 minut[^]*Jízdenka v aplikaci[^]*39 Kč[^]*Platí pouze na lodi/);
  expect(longer).not.toMatch(/20 Kč|48 Kč|30 minut|2 hodiny/);
  const hours = read(grid, 'Kolik stojí dvouhodinová jízdenka z aplikace?');
  expect(hours).toMatch(/2 hodiny[^]*78 Kč[^]*Neplatí o víkendu/);
  expect(hours).not.toContain('minut');
});

test('one question about a restriction can fit several audiences without losing any of their labels', async () => {
  const names = ['Students', 'Seniors', 'Visitors', 'Residents', 'Juniors'];
  const tab = (a, text) => '<p><a href="#" data-id="' + a + '">' + text + '</a></p>';
  const body = names.map((_, k) => '<div data-id="group' + k + '">' +
    pass('20 minutes', 7, 5, 'Only valid after 10 am') + pass('60 minutes', 32, 24 - k, 'Not valid on sleeper trains') + '</div>').join('');
  const page = names.map((t, k) => tab('group' + k, t)).join('') + body;
  const question = 'How much is the sixty-minute pass in the mobile app and is it valid on trains?';
  const parts = read(page, question, '--json').parts;
  const by = parts[0].passages.map(p => p.lines);
  expect(by).toHaveLength(5);
  expect(parts).toHaveLength(2);
  expect(parts[1].passages.map(p => p.id)).toEqual(parts[0].passages.map(p => p.id));
  for (const [k, l] of by.entries()) {
    expect(l.every(c => c.panel === names[k])).toBe(true);
    expect(l.map(c => c.text)).toEqual(['60 minutes', 'Mobile app', '£' + (24 - k), 'Trains', 'Not valid on sleeper trains']);
  }
  expect(parts[0].state).toBe('partial');
  for (const limit of ['100', '200', '300']) {
    const clipped = read(page, question, '--max', limit, '--json');
    expect(clipped.exit).toBe(3);
    for (const p of clipped.parts) {
      expect(p.cut).toBeTruthy();
      expect(p.passages.length).toBeGreaterThan(0);
      expect(p.passages.length).toBeLessThan(5);
      for (const item of p.passages) expect(item.lines.map(l => l.text)).toContain('Not valid on sleeper trains');
    }
  }
  const answer = read(page, 'How much is the sixty-minute mobile app pass for seniors?');
  expect(answer).toMatch(/Seniors[^]*£23[^]*Not valid on sleeper trains/);
  expect(answer).not.toMatch(/Students|Juniors|Residents|Visitors|£24|£5/);
  const { fromHtml } = await import('../src/page.js');
  const { indexOf } = await import('../src/seek.js');
  const { rateWithRule } = await import('../src/offers.js');
  const ix = indexOf(fromHtml('<main>' + page + '</main>'));
  expect(rateWithRule(ix, [parts[0].question, 'Is it valid on ferries?'])).toBeNull();
  expect(rateWithRule(ix, [parts[0].question, 'Is it valid on trains for adults?'])).toBeNull();
});

test('a shared restriction naming a table or row group stays with that service', async () => {
  const { fromHtml } = await import('../src/page.js');
  const { qualifiers } = await import('../src/qualifiers.js');
  const rules = '<h2>Discounts</h2><p>Students must carry an island pass for the East ferry.</p>' +
    '<p>Students must show valid ID on the West ferry.</p><p>Students must book in advance.</p>';
  const west = '<tr><td>Students<td>€30</tr>', east = '<tr><td>Students<td>€23</tr>';
  const section = '<h2>Fares</h2>';
  for (const service of [
    '<table><caption>West ferry</caption>' + west + '</table><table><caption>East ferry</caption>' + east + '</table>',
    '<p>West ferry</p><table>' + west + '</table><p>East ferry</p><table>' + east + '</table>',
    '<table><tr><th colspan="2">West ferry</tr>' + west + '<tr><th colspan="2">East ferry</tr>' + east + '</table>',
    '<h2>Dock A</h2><table><caption>West ferry</caption>' + west + '</table>' +
      '<h2>Dock B</h2><table><caption>East ferry</caption>' + east + '</table>',
  ]) {
    const prices = html => {
      const B = fromHtml('<main>' + html + '</main>').blocks;
      return B.flatMap((b, i) => b.cells?.[0] === 'Students' ? [qualifiers(B, i).map(x => B[x.at].text).join(' ')] : []);
    };
    const page = section + service + rules;
    const [a, b] = prices(page);
    expect(a).toMatch(/valid ID.*book in advance/);
    expect(a).not.toContain('island pass');
    expect(b).toMatch(/island pass.*book in advance/);
    expect(b).not.toContain('valid ID');
    const [express, regular] = prices(page.replaceAll('West ferry', 'East ferry express'));
    expect(express).toBe(a.replace('West ferry', 'East ferry express'));
    expect(regular).toBe(b);
  }
});
