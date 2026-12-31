import { test, expect } from 'bun:test';
import { read, search, hits } from './context-kit.js';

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

test('a fragment for a condition can be encoded but cannot select one of two targets', () => {
  const page = '<h2>Winter</h2><p>West ferry fare<a href="#j%C3%ADzda">1</a>.</p>' +
    '<h2>Notes</h2><p id="jízda">Only available after 10am.</p>';
  expect(search(page, 'West ferry')).toContain('after 10am');
  const other = '<p id="jízda">Available to the East ferry only.</p>';
  expect(hits(page + other, 'West ferry')[0].context).toBeUndefined();
  expect(hits(page.replace('j%C3%ADzda', 'jízda') + other, 'West ferry')[0].context).toBeUndefined();
});

test('a missing note never borrows a marker from a different tour or table', () => {
  const html = '<h2>First</h2><table><tr><td>Basic*<td>5 euros</tr></table>' +
    '<table><tr><td>Night*<td>8 euros</tr></table><p>* Reserve ahead.</p>' +
    '<h2>Second</h2><p>* Only on Fridays.</p>';
  expect(hits(html, 'Basic')[0].context).toBeUndefined();
  expect(search(html, 'Night')).toContain('Reserve ahead');
  expect(search(html, 'Night')).not.toContain('Fridays');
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

test('a starred note selected on its own still links back to the marked ingredient, not the nearby sugar', () => {
  const page = '<h2>Parts</h2><p>Glaze</p><ul><li>1/4 cup honey<li>1 cup (93g) cocoa powder*<li>1 cup sugar</ul>' +
    '<p>*Substitute ground nuts if you wish.</p><h2>Mix</h2><p>Mix honey with the cocoa powder, then prepare the glaze and pour over the cake.</p>';
  const ask = html => read(html, 'How much cocoa powder can I substitute with ground nuts?', '--json')
    .parts.flatMap(p => p.passages.flatMap(x => x.lines));
  const all = ask(page), item = all.find(l => l.text.includes('93g'));
  expect(all.find(l => l.text.includes('ground nuts')).applies_to).toEqual([item.id]);
  expect(ask(page.replace('powder*', 'powder')).some(l => l.applies_to)).toBe(false);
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

test('searching the condition itself identifies its source, down to the marked fare', () => {
  const page = '<h2>Fares</h2>' +
    '<table><caption>West ferry</caption><tr><th>Class<th>Single<th>Return</tr>' +
    '<tr><td>Standard<td>€41<td>€60</tr><tr><td>Reduced<td>€30<a href="#late"><sup>1</sup></a><td>€48</tr></table>' +
    '<table><caption>East ferry</caption><tr><th>Class<th>Single<th>Return</tr>' +
    '<tr><td>Standard<td>€34<td>€67</tr><tr><td>Reduced<td>€23<td>€39</tr></table>' +
    '<h2>Notes</h2><p id="late">Only available after 10am.</p>';
  const result = search(page, '10am');
  expect(result).toContain('# Notes | Only available after 10am.');
  expect(result).toMatch(/West ferry.*Reduced.*Single: €30/);
  expect(result).not.toMatch(/East ferry|€48/);
  const found = search(page, '10am', '--json');
  expect(found.count).toBe(1);
  const [note] = found.matches;
  expect(note.text).toBe('Only available after 10am.');
  expect(note.applies_to).toEqual([hits(page, '€30')[0].id]);
  expect(note.context[0]).toMatchObject({ role: 'source', caption: 'West ferry', path: ['Fares'] });
  expect(note.context[0].fields.map(f => [f.column, f.value])).toEqual([[1, 'Reduced'], [2, '€30[1]']]);
  expect(note.context[0].partial_fields).toBe(true);
  const shared = page.replace('€23', '€23<a href="#late"><sup>1</sup></a>');
  expect(hits(shared, '10am')[0].applies_to).toBeUndefined();
  expect(search(page.replace('<a href="#late"><sup>1</sup></a>', ''), '10am')).not.toContain('West ferry');
});

test('a labelled restriction is searchable from its own tariff and stops at a second tariff', () => {
  const west = '<table><caption>West ferry</caption><tr><td>Reduced<td>€30</tr></table>';
  const east = '<table><caption>East ferry</caption><tr><td>Reduced<td>€23</tr></table>';
  const rule = copy => '<p>Reduced fares:</p><ul><li>' + copy + '</li></ul>';
  const cards = rule('Students must show a valid card.');
  const result = search(west + cards + east + rule('Residents must have proof of address.'), 'valid card');
  expect(result).toMatch(/West ferry.*Reduced.*€30/);
  expect(result).not.toContain('East ferry');
  expect(hits(west + east + cards, 'valid card')[0].applies_to).toBeUndefined();
  expect(hits(west.replace('<table>', '<table hidden>') + cards, 'valid card')[0].applies_to).toBeUndefined();
});

test('a condition found while reading the second passage stays in that passage', () => {
  const box = (route, day) => '<h3>' + route + ' ferry</h3><p>Buy student tickets for the ' + route +
    ' ferry at the kiosk.</p><p>Only on ' + day + '.</p>';
  const page = '<h1>Fares</h1>' + box('West', 'Sundays') + box('East', 'Tuesdays') + box('South', 'Fridays');
  for (const q of ['Which tickets can students buy?', 'What are the fares on the West and East ferries?']) {
    const passages = read(page, q, '--json').parts.flatMap(p => p.passages);
    const rules = name => passages.filter(p => p.path.at(-1) === name + ' ferry')
      .flatMap(p => p.lines.filter(l => l.role === 'qualified').map(l => l.text));
    expect(rules('West')).toEqual(['Only on Sundays.']);
    expect(rules('East')).toEqual(['Only on Tuesdays.']);
  }
});

test('context from three fare sections stays with its own heading and price', () => {
  const box = (route, price, day) => '<h3>' + route + ' ferry</h3><p>Schedule and booking.</p>' +
    '<p>Reduced tickets cost €' + price + ' for students.</p><p>Only on ' + day + '.</p>';
  const page = '<h1>Fares</h1>' + box('West', 7, 'Sundays') + box('East', 13, 'Tuesdays') + box('South', 25, 'Fridays');
  for (const q of ['What are the fares?', 'What is the price?']) {
    const p = read(page, q, '--json').parts[0].passages;
    expect(p.map(x => x.path.at(-1))).toEqual(['West ferry', 'East ferry', 'South ferry']);
    expect(p.map(x => x.lines.filter(l => l.text.startsWith('Only')).map(l => l.text)))
      .toEqual([['Only on Sundays.'], ['Only on Tuesdays.'], ['Only on Fridays.']]);
    for (const x of p) {
      expect(x.lines.filter(l => l.role === 'heading').map(l => l.text)).toEqual([x.path.at(-1)]);
      expect(x.lines.some(l => l.id === x.id && l.role === 'answer')).toBe(true);
    }
  }
});
