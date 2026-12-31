import { test, expect } from 'bun:test';
import { read, saved, search } from './context-kit.js';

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

test('a calendar keeps the requested region and year even with an unverified event name', async () => {
  const { fromHtml } = await import('../src/page.js');
  const { indexOf } = await import('../src/seek.js');
  const { intersection } = await import('../src/intersection.js');
  const dates = calendar.replaceAll('Winter sailing', "King's birthday tour");
  const q = "What was the 2027 date for the King's Summer sailing in Northern?";
  const reply = read(dates, q);
  expect(reply).toContain('Northern schedule 2027');
  expect(reply).toContain('15 August | Sunday | Summer sailing');
  expect(reply).toContain('UNCERTAIN');
  expect(reply).not.toMatch(/2026|Southern schedule|birthday tour/);
  const passage = read(dates, q, '--json').parts[0];
  expect(passage.state).toBe('partial');
  expect(passage.passages.flatMap(p => p.lines).filter(l => l.role === 'closest').map(l => l.text))
    .toEqual(['15 August | Sunday | Summer sailing']);
  const plain = read(dates, 'What was the 2027 date for the Northern Summer sailing?');
  expect(plain).toContain('15 August');
  expect(plain).not.toMatch(/2026|Southern|birthday tour/);
  const match = (html, question) => intersection(indexOf(fromHtml('<main>' + html + '</main>')), question);
  expect(match(dates, q.replace('Northern', 'Eastern'))).toBeFalsy();
  expect(match(dates, q.replace('2027', '2030'))).toBeFalsy();
  expect(match(dates, q.replace("King's", "Queen's"))).toBeFalsy();
  expect(match(dates, q.replace("King's", 'January'))).toBeFalsy();
  expect(match(dates, q.replace(' in Northern', ''))).toBeFalsy();
  expect(match(dates.replace('8 August<td>Sunday<td>Summer', "8 August<td>Sunday<td>King's Summer"), q)).toBeFalsy();
  expect(match(dates + sailing('Northern', 2027, 23), q)).toBeFalsy();
});

test('a same-named fee in another row group does not qualify the selected fee', async () => {
  const page = '<h2>Replacement and service fees</h2><table>' +
    '<tr><td colspan=2><strong>Replacement for lost books</strong></td></tr>' +
    '<tr><td>Bound volume<td>€90</tr><tr><td>Local journal<td>€42*</tr><tr><td>Printed poster<td>€70</tr>' +
    '<tr><td colspan=2><strong>Binding and reissue</strong></td></tr>' +
    '<tr><td>Bound volume<td>€30</tr><tr><td>Local journal<td>€15</tr><tr><td>Printed poster<td>€60</tr>' +
    '<tr><td colspan=2><strong>Replacement for damaged covers</strong></td></tr>' +
    '<tr><td>Local journal<td>€18</tr><tr><td>Printed poster<td>€22</tr></table>' +
    '<p>*For late returns the overdue fee is separate.</p>' +
    '<h2>More information</h2><p>Please contact the library office to discuss the replacement fee.</p>';
  const ask = await saved(page);
  for (const [q, group, fee] of [
    ['How much is a lost local journal?', 'Replacement for lost books', '€42'],
    ['How much for a local journal with damaged covers?', 'Replacement for damaged covers', '€18'],
    ['How much for binding a local journal?', 'Binding and reissue', '€15'],
  ]) {
    const { text } = ask(q);
    expect(text).toContain(group);
    expect(text).toContain('Local journal | ' + fee);
    expect(text.match(/€/g)).toHaveLength(1);
    expect(text.includes('overdue fee')).toBe(fee === '€42');
  }
  expect(ask('How much is a local journal?').text).toMatch(/lost books[^]*€42[^]*Binding[^]*€15[^]*damaged covers[^]*€18/);
});

test('a measured table row stays with its named column, units and test conditions', async () => {
  const page = await Bun.file(import.meta.dir + '/../benchmark/pages/halden-ropes.html').text();
  const question = 'What is the breaking load of the 10 mm Halden Classic rope when it is wet?';
  const ask = await saved(page), reply = ask(question);
  expect(reply.text).toMatch(/Halden Classic \(polyamide\)[^]*Breaking load in kilonewtons[^]*Diameter \| Dry \| Wet[^]*10 mm \| 20\.4 \| 17\.6/);
  expect(reply.text).toContain('Wet values were measured after 24 hours in fresh water.');
  expect(reply.text).not.toMatch(/Halden Dry \(polyester\)|8 mm|third of the breaking load/);
  expect(search(page, '20.4')).toContain('Wet values were measured after 24 hours in fresh water.');
  expect(search(page, '15.7')).not.toContain('24 hours in fresh water');
});

test('the model, size, column and value must all be local to one table', async () => {
  const { fromHtml } = await import('../src/page.js');
  const { indexOf } = await import('../src/seek.js');
  const { intersection } = await import('../src/intersection.js');
  const sheet = name => '<h2>' + name + '</h2><table><caption>Colour density in points</caption>' +
    '<tr><th>Size<th>Pale<th>Deep</tr><tr><td>8 cm<td>9.2<td>5.5</tr><tr><td>10 cm<td>12.2<td>13.7</tr></table>' +
    '<p>Deep values were measured under artificial light.</p>';
  const page = sheet('Elm panel') + sheet('Fir panel');
  const q = 'What is the deep colour density of a 10cm Elm panel?';
  const pick = (question, html = page) => {
    const ix = indexOf(fromHtml('<main>' + html + '</main>'));
    const answer = intersection(ix, question);
    return answer && answer.at.map(i => ix.B[i].path.at(-1));
  };
  expect(pick(q)).toEqual(['Elm panel']);
  expect(pick(q.replace('10cm', '10 cm'))).toEqual(['Elm panel']);
  expect(pick(q.replace('Elm', 'Fir'))).toEqual(['Fir panel']);
  for (const [from, to] of [['10cm', '10mm'], ['10cm', '10CM'], ['10cm', '8 cm and 10 cm'],
    ['Elm', 'Fir and Elm'], ['Elm', 'birch'], ['deep', 'pale and deep'], ['deep', 'usual']]) {
    expect(pick(q.replace(from, to))).toBeFalsy();
  }
  expect(pick(q, page + sheet('Elm panel'))).toBeFalsy();
  expect(pick(q, page.replace('13.7', ''))).toBeFalsy();
  expect(pick(q, page.replace('Pale', 'Deep'))).toBeFalsy();
});

test('a condition below a table needs that table’s own named column and no intervening section', () => {
  const table = '<h2>Papír</h2><table><tr><th>Velikost<th>Tmavé<th>Světlé</tr><tr><td>A3<td>15.9<td>16.2</tr></table>';
  const note = '<p>Hodnoty ve sloupci „Tmavé“ byly naměřeny po jedné hodině.</p>';
  expect(search(table + note, '15.9')).toContain('po jedné hodině');
  expect(search(table + note.replace('Tmavé', 'Modré'), '15.9')).not.toContain('po jedné hodině');
  expect(search(table + '<h3>Štítky</h3>' + note, '15.9')).not.toContain('po jedné hodině');
  expect(search(table + '<p>Další řada</p>' + note, '15.9')).not.toContain('po jedné hodině');
  expect(search(table + note.replace('<p>', '<p hidden>'), '15.9')).not.toContain('po jedné hodině');
});

test('the first and last prices in parallel named lists belong to the requested office', async () => {
  const names = ['Market', 'Central', 'South', 'Library', 'Marina', 'Green', 'Mill', 'North'];
  for (const first of [true, false]) {
    const page = '<h2>Rates</h2>' + names.map((name, i) => {
      const adult = '<li>Adults €' + (30 + i) + '</li>', student = '<li>Students €' + (10 + i) + '</li>';
      return '<p>' + name + ' office</p><ul>' + (first ? student + adult : adult + student) + '</ul>';
    }).join('');
    const ask = await saved(page);
    for (const [i, name] of names.entries()) {
      const r = ask('How much for students at the ' + name + ' office?');
      expect(r.text).toContain(name + ' office');
      expect(r.text).toContain('Students €' + (10 + i));
      expect(r.text.match(/€/g)).toHaveLength(1);
      expect(r.text.match(/ office/g)).toHaveLength(1);
    }
  }
});

test('list prices keep their conditions and a repeated price label cannot silently pick one', async () => {
  const page = '<h2>Rates</h2><p>Market office</p><ul><li>Adults €9</li><li>Students €4*</li></ul>' +
    '<p>*Requires a valid card.</p><p>Hill office</p><ul><li>Adults €15</li><li>Students €8</li></ul>';
  const q = 'How much for students at the Market office?';
  const ask = await saved(page);
  expect(ask(q).text).toMatch(/Market office[^]*Students €4\*[^]*valid card/);
  expect(ask(q.replace('Market', 'Hill')).text).not.toContain('valid card');
  for (const [html, price] of [[page.replace('Hill office', 'Market office'), '€8'],
    [page.replace('Students €4*', 'Students €4*</li><li>Students €10'), '€10']]) {
    const read = await saved(html), r = read(q);
    expect(r.exit).toBe(3);
    expect(r.text).toContain(price);
    expect(r.text).toContain('€4');
    expect(r.text).toContain('valid card');
  }
  const { offered } = await import('../src/offers.js');
  const { fromHtml } = await import('../src/page.js');
  const { indexOf } = await import('../src/seek.js');
  const pick = (q, html = page) => offered(indexOf(fromHtml('<main>' + html + '</main>')), q);
  expect(pick(q)?.at).toHaveLength(1);
  expect(pick(q.replace('students', 'children'))).toBeFalsy();
  expect(pick(q.replace('Market', 'Lake'))).toBeFalsy();
  expect(pick(q.replace('office', 'office on Sunday'))).toBeFalsy();
  expect(pick(q.replace('How much', 'How many'))).toBeFalsy();
  expect(pick(q, page.replace('<li>Students €4', '<li hidden>Students €4'))).toBeFalsy();
  expect(pick(q, page.replace('<p>Market', '<p hidden>Market'))).toBeFalsy();
});

test('an inflected item with several possible fees stays under its own row groups', async () => {
  const unrelated = '<table><tr><th>Town<th>Office</tr><tr><td>Bay<td>East</tr></table>';
  const page = '<h2>Poplatky</h2><table><tr><td colspan=2><b>Náhrada za zničené věci</b></tr>' +
    '<tr><td>Hudební nosič<td>340 Kč</tr><tr><td>Periodický tisk<td>60 Kč*</tr>' +
    '<tr><td colspan=2><b>Vazba a obal</b></tr><tr><td>Periodický tisk<td>25 Kč</tr>' +
    '<tr><td colspan=2><b>Náhrada za poškození</b></tr><tr><td>Periodický tisk<td>15 Kč</tr>' +
    '<tr><td>Jiné věci<td>125 Kč</tr></table><p>*Včetně obalu.</p>';
  const q = 'Kolik nahradím za ztrátu periodického tisku?';
  const ask = await saved(unrelated + page), reply = ask(q);
  expect(reply.exit).toBe(3);
  expect(reply.text).toMatch(/zničené věci[^]*Periodický tisk \| 60 Kč[^]*Vazba a obal[^]*25 Kč[^]*poškození[^]*15 Kč/);
  expect(reply.text).toContain('Včetně obalu');
  expect(reply.text).not.toMatch(/340 Kč|125 Kč/);
  const { fromHtml } = await import('../src/page.js');
  const { indexOf } = await import('../src/seek.js');
  const { intersection } = await import('../src/intersection.js');
  const pick = (s, html = page) => intersection(indexOf(fromHtml('<main>' + html + '</main>')), s);
  expect(pick(q)?.at).toHaveLength(3);
  expect(pick(q, page + page)).toBeFalsy();
  expect(pick(q, page.replace('25 Kč', ''))).toBeFalsy();
  expect(pick(q, page.replace('Vazba a obal', 'Náhrada za poškození'))).toBeFalsy();
  expect(pick(q.replace('periodického', 'barevného'))).toBeFalsy();
  expect(pick(q.replace('nahradím za ztrátu', 'máte kusů'))).toBeFalsy();
});

test('a shared preposition and a loose synonym cannot add an unrelated section', async () => {
  const fact = '<h2>Specifications</h2><p>Gigabit Ethernet with power support (requires an extra cable).</p>';
  const screen = '<h2>Monitors</h2><p>GPU driving a display over its blue port.</p>';
  const rule = '<h2>Ethernet adapter</h2><p>The adapter only works over 10 metres with this processor.</p>';
  const q = 'Is additional hardware needed for power over Gigabit Ethernet?';
  for (const html of [screen + fact, fact + screen]) {
    const ask = await saved(html);
    for (const o of [{}, { all: true }]) {
      const r = ask(q, o);
      expect(r.text).toContain('requires an extra cable');
      expect(r.text).not.toContain('display over');
      expect(r.text).not.toContain('“over” stands');
    }
  }
  for (const html of [rule + fact, fact + rule]) {
    const r = (await saved(html))(q);
    expect(r.text).toContain('requires an extra cable');
    expect(r.text).toContain('only works over 10 metres');
  }
});
