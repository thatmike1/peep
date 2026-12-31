import { test, expect } from 'bun:test';
import { read, search, hits } from './context-kit.js';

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

test('a phrase spans prose but stops at a separate list item or speaker', () => {
  expect(hits('<p>North</p><p>Quay opens at 5.</p>', 'North Quay')[0].through).toBeDefined();
  expect(hits('<ul><li>North</li><li>Quay</li></ul>', 'North Quay')).toHaveLength(0);
  expect(hits('<div class="comment" data-author="Ada"><p>North</p></div><div class="comment" data-author="May"><p>Quay</p></div>', 'North Quay')).toHaveLength(0);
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

test('a ranked answer puts each row after its own label even when the groups are far apart', () => {
  const group = (name, fee) => `<tr><th colspan="2">${name}</tr><tr><td>Book<td>${fee} euros</tr>` +
    Array.from({ length: 10 }, (_, n) => `<tr><td>Printed poster number ${n}<td>2 euros</tr>`).join('');
  const html = '<h2>Fees</h2><table><tr><th>Item<th>Cost</tr>' + group('Replacement', 25) + group('Repair', 12) + '</table>';
  const answer = read(html, 'How much is a book repair?');
  expect(answer).toMatch(/Repair[^]*Book \| 12 euros/);
  const rows = read(html, '--records', '--json').records.filter(r => r.fields[0].value === 'Book');
  expect(rows.map(r => r.part_of)).toEqual(['Replacement', 'Repair']);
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
  expect(search(box.replace('summary hidden', 'summary aria-hidden="true"'), '€9')).not.toContain('Old zone');
  const banks = '<details open><summary>North bank</summary><p>€12*</p></details>' +
    '<details><summary>South bank</summary><p>* Available only at night.</p></details>';
  expect(search(banks, '€12')).not.toContain('night');
  expect(search(banks.replace('€12*', '€12<a href="#late">1</a>').replace('<p>*', '<p id="late">1.'), '€12')).toContain('night');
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

test('a region can point to its own visible name even when another name stands closer', () => {
  const title = '<h2>Fares</h2><p id="w">West ferry</p><p id="e">East ferry</p>';
  const west = '<section aria-labelledby="w"><p>Reduced tickets cost €8 each.</p></section>';
  const east = '<div role="region" aria-labelledby="e"><p>Reduced tickets cost €12 each.</p></div>';
  const page = title + west + east + '<p>Reduced tickets are sold at the kiosk.</p>';
  expect(hits(page, 'Reduced tickets').map(x => x.label)).toEqual(['West ferry', 'East ferry', undefined]);
  expect(search(page, '€8')).not.toContain('East ferry');
  const reply = read(page, 'How much are reduced tickets on the West ferry?');
  expect(reply).toMatch(/West ferry[^]*€8/);
  expect(reply).not.toMatch(/West ferry[^#]*€12/);
  for (const prefix of [title.replace('id="w"', 'id="w" hidden'), title + '<p id="w">Other</p>',
    title + '<h2>Winter</h2>', title.replace('id="w"', 'id="other"')]) {
    expect(hits(prefix + west + east, '€8')[0].label).toBeUndefined();
  }
  expect(hits(title + west.replace('labelledby="w"', 'labelledby="w e"'), '€8')[0].label).toBeUndefined();
});

test('the text must belong to the id, not a later or surrounding paragraph', () => {
  const panel = '<section aria-labelledby="zone"><p>Reduced tickets cost €8 each.</p></section>';
  const list = '<ul aria-labelledby="zone"><li>Reduced tickets cost €13 each.</li></ul>';
  for (const prefix of ['<span id="zone"></span><p>Unrelated name</p>', '<p><span id="zone">West</span> and East</p>',
    '<p id="zone"></p><p>Unrelated name</p>', '<button id="zone" hidden>Wrong option</button>']) {
    expect(hits(prefix + panel + list, 'Reduced').map(x => x.label)).toEqual([undefined, undefined]);
  }
  expect(hits('<p><span id="zone">West</span></p>' + panel + list, 'Reduced').map(x => x.label)).toEqual(['West', 'West']);
  expect(hits('<button id="zone">West</button>' + panel, '€8')[0].label).toBe('West');
});
