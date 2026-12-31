import { test, expect } from 'bun:test';
import { read, search, hits } from './context-kit.js';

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

test('a follow-up answered by the first passage’s own restriction stays with it', () => {
  const extra = Array.from({ length: 25 }, (_, k) => '<h3>Route ' + k + '</h3>' +
    '<p>We sail from the east pier to Redland island on the ' + k + ' of every month.</p>').join('');
  const page = '<h2>Day visits</h2><h3>Accessible tours</h3><p>We can offer tours for people who need assistance with mobility.</p>' +
    '<h3>Trainee sailors</h3><p>We welcome trainee sailors.</p>' +
    '<p>We can offer the foredeck to your crew, and let you know about any special equipment they might need for the voyage.</p>' +
    '<p>Trainee sailors are expected to be suitably trained and appropriately insured.</p>' +
    '<h3>Other events</h3><p>We are sorry about the impact of the suspension of this December sailing, the Captain will write to all visitors.</p>' +
    extra + '<h2>This website uses cookies</h2><p>We use cookies on our site to improve your experience, analyse usage, and show you relevant content.</p>';
  const question = 'If I am bringing a trainee crew where can they sit, and are there insurance or training rules?';
  const out = read(page, question);
  expect(out).toContain('foredeck');
  expect(out).toContain('appropriately insured');
  expect(out).not.toMatch(/cookies|Redland island/);
  const data = read(page, question, '--json');
  expect(data.parts).toHaveLength(2);
  expect(data.parts[1].passages.flatMap(p => p.lines).some(l => l.text.includes('trained'))).toBe(true);
});

test('two expandable sections or fieldsets cannot qualify each other in a focused answer', () => {
  for (const [box, label] of [['details', 'summary'], ['fieldset', 'legend']]) {
    const group = (name, price, limit) => '<' + box + ' open><' + label + '>' + name + ' ferry</' + label + '>' +
      '<p>Reduced tickets cost €' + price + ' each.</p><p>Reduced entry only ' + limit + '.</p></' + box + '>';
    const page = '<h2>Fares</h2>' + group('North', 10, 'on Tuesdays') + group('South', 15, 'at sunset') +
      '<p>Reduced tickets sold at the kiosk.</p>';
    const q = 'How much are reduced tickets on the North ferry?';
    const out = read(page, q);
    expect(out).toContain('North ferry');
    expect(out).toContain('€10');
    expect(out).toContain('on Tuesdays');
    expect(out).not.toContain('at sunset');
    const both = read(page, 'When is reduced entry allowed on each ferry?');
    expect(both).toMatch(/North ferry[^]*on Tuesdays[^]*South ferry[^]*at sunset/);
  }
});

test('repeated summaries and definitions keep their enclosing group in both answer modes', () => {
  const panel = (name, week, weekend, access) => '<details open><summary>' + name + ' ferry</summary>' +
    '<details open><summary>Weekday</summary><p>Reduced tickets cost €' + week + ' each.</p></details>' +
    '<details open><summary>Weekend</summary><p>Reduced tickets cost €' + weekend + ' each.</p></details>' +
    '<dl><dt>Wheelchair users</dt><dd>Tickets cost €' + access + ' with a pass.</dd></dl></details>';
  const page = '<h2>Fares</h2>' + panel('West', 8, 12, 7) + panel('East', 10, 15, 13);
  expect(hits(page, 'tickets cost').map(x => x.label)).toEqual([
    'West ferry > Weekday', 'West ferry > Weekend', 'West ferry > Wheelchair users',
    'East ferry > Weekday', 'East ferry > Weekend', 'East ferry > Wheelchair users',
  ]);
  const q = 'How much are reduced weekday tickets for the West ferry?';
  const out = read(page, q);
  expect(out).toContain('# Fares > West ferry > Weekday\nReduced tickets cost €8 each.');
  expect(out).not.toMatch(/€(?:15|13|7)\b/);
  const hidden = page.replace('<summary>West', '<summary aria-hidden="true">West');
  expect(hits(hidden, '€8')[0].label).toBe('Weekday');
  expect(hits(hidden, '€7')[0].label).toBe('Wheelchair users');
  const prefixed = page.replace('</h2>', '</h2><p hidden>Where may I go?</p>');
  expect(search(prefixed, '€8')).not.toContain('Where may I go?');
});

test('a measured option needs the exact amount, unit and product before it can stand alone', async () => {
  const { intersection } = await import('../src/intersection.js');
  const { indexOf } = await import('../src/seek.js');
  const { fromHtml } = await import('../src/page.js');
  const grid = unit => '<table><caption>List price</caption><tr><td>4' + unit + '<td>$125</tr>' +
    '<tr><td>8' + unit + '<td>$164*</tr><tr><td>16' + unit + '<td>$239</tr></table><p>* Excludes tax.</p>';
  const page = '<h1>Harbour 5</h1><h2>Features</h2><p>Choose a capacity of 4GB, 8GB, or 16GB per unit.</p>' + grid('GB');
  for (const q of ['Harbour 5 pricing for the 8 GB model?', 'Harbour 5 price for the 8GB model?']) {
    const reply = read(page, q);
    expect(reply).toContain('8GB | $164');
    expect(reply).toContain('Excludes tax.');
    expect(reply).not.toMatch(/\$125|\$239/);
    const matches = read(page, q, '--json').parts[0].passages.flatMap(p => p.lines);
    expect(matches.some(l => /^(?:answer|closest)$/.test(l.role) && l.text.includes('8GB'))).toBe(true);
  }
  const lookup = (html, q) => intersection(indexOf(fromHtml('<main>' + html + '</main>')), q);
  expect(lookup(page, 'Harbour 5 pricing for the 8 GB model?')).toBeTruthy();
  expect(lookup(page.replaceAll('8GB', '8 GB'), 'Harbour 5 pricing for the 8GB model?')).toBeTruthy();
  expect(lookup(page.replaceAll('GB', 'kg'), 'Harbour 5 pricing for the 8 kg model?')).toBeTruthy();
  for (const option of ['8 Gb', '8 GiB', '18 GB', '0.8 GB', '4 GB and 8 GB', '8 GB monthly']) {
    expect(lookup(page, 'Harbour 5 pricing for the ' + option + ' model?')).toBeFalsy();
  }
  expect(lookup(page, 'Harbour 6 pricing for the 8 GB model?')).toBeFalsy();
  expect(lookup(page + grid('GB'), 'Harbour 5 pricing for the 8 GB model?')).toBeFalsy();
});

test('a switch in a named call brings the matching condition, default and version from its own definition', async () => {
  const page = '<h2>Queue API</h2><dl><dt>Queue.take(wait=False)</dt><dd>' +
    '<p>Take and return one element from the queue.</p>' +
    '<p>If wait is false, EmptyQueue is raised when the queue has no pending elements.</p>' +
    '<p>If wait is true, the caller blocks until a new element arrives.</p>' +
    '<p>Changed in version 2.4: The wait parameter was added.</p></dd>' +
    '<dt>Stack.take(wait=False)</dt><dd><p>If wait is true, EmptyQueue is raised instead of blocking.</p></dd>' +
    '<dt>Queue.push(wait=True)</dt><dd><p>If wait is true, the caller blocks until a free slot appears.</p></dd></dl>';
  const q = 'If the queue is empty, does Queue.take(wait=True) raise EmptyQueue?';
  for (const [question, desired] of [[q, 'If wait is true'], [q.replace('True', 'False'), 'If wait is false']]) {
    const reply = read(page, question);
    expect(reply).toContain('Queue.take(wait=False)');
    expect(reply).toContain('the caller blocks until a new element arrives');
    expect(reply).toContain('version 2.4');
    expect(reply).not.toMatch(/Stack\.take|Queue\.push|free slot/);
    const data = read(page, question, '--json');
    const chosen = data.parts.flatMap(p => p.passages.flatMap(x => x.lines.filter(l => ['answer', 'closest'].includes(l.role))));
    expect(chosen.map(l => l.text.startsWith(desired))).toEqual([true]);
  }
  expect(read(page, '--text')).toContain('Stack.take');
  const { fromHtml } = await import('../src/page.js');
  const { indexOf } = await import('../src/seek.js');
  const { flagInCall } = await import('../src/entries.js');
  const match = (s, query = q) => flagInCall(indexOf(fromHtml('<main>' + s + '</main>')), query);
  expect(match(page)).toBeTruthy();
  expect(match(page + page)).toBeFalsy();
  expect(match(page.replace('If wait is true, the caller', 'If other_wait is true, the caller'))).toBeFalsy();
  expect(match(page.replace('If wait is true, the caller', 'If WAIT is true, the caller'))).toBeFalsy();
  expect(match(page.replace('take(wait=False)', "take(mode='wait')"))).toBeFalsy();
  expect(match(page.replace('take(wait=False)', 'take(n=1, *, wait: bool=False)'))).toBeTruthy();
  expect(match(page.replace('If wait is true, the caller', 'If wait is trueish, the caller'))).toBeFalsy();
  expect(match(page.replace('<p>If wait is true,', '<p hidden>If wait is true,'))).toBeFalsy();
  expect(match(page, q.replace('Queue.take', 'Missing.take'))).toBeFalsy();
  expect(match(page, q.replace('wait=True', 'wait=True, echo=False'))).toBeFalsy();
  expect(match(page, q + ' Compare Stack.take(wait=True).')).toBeFalsy();
});
