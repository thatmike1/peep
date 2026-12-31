import { test, expect } from 'bun:test';
import { read, search, hits } from './context-kit.js';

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
