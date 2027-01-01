import { test, expect } from 'bun:test';
import { hits, saved } from './context-kit.js';

const places = ['Market', 'Central', 'South', 'Library', 'Marina', 'Green', 'Mill', 'North'];
const list = (name, lines) => '<p>' + name + '</p><ul>' + lines.map(s => '<li>' + s + '</li>').join('') + '</ul>';

test('short gaps cannot pull an earlier list into the answer for another office', async () => {
  for (const first of [true, false]) {
    const html = '<h2>Distance from offices</h2>' + places.map((g, i) => {
      const pair = ['Station ' + (i + 1) + ' km', 'Airport ' + (15 + i) + ' km'];
      return list(g + ' office', first ? pair : pair.reverse());
    }).join('');
    const ask = await saved(html);
    const r = ask('How far is the station from the Library office?');
    expect(r.text).toContain('Library office');
    expect(r.text).toContain('Station 4 km');
    expect(r.text).not.toMatch(/Market office|Central office|South office|Station 3 km/);
  }
});

const hours = (name, end, day = 'Saturdays') => list(name + ' office', ['Weekdays 07:00 to 18:00', day + ' 09:00 to ' + end]);
const question = 'When is the Green office open on Saturdays?';

test('named timetables are independent under a shared heading in either order', async () => {
  for (const cz of [true, false]) for (const first of [true, false]) {
    const html = '<h2>' + (cz ? 'Otevírací doba' : 'Hours') + '</h2>' + places.map((g, i) => {
      const pair = [(cz ? 'Sobota 9:00 až ' : 'Saturdays 09:00 to ') + (10 + i) + ':30',
        cz ? 'Ve všední dny 7:00 až 18:00' : 'Weekdays 07:00 to 18:00'];
      return list(cz ? 'Pobočka ' + g : g + ' office', first ? pair : pair.reverse());
    }).join('');
    const ask = await saved(html);
    for (const [i, place] of places.entries()) {
      const q = cz ? 'Kdy má pobočka ' + place + ' otevřeno v sobotu?' : question.replace('Green', place);
      const r = ask(q);
      expect(r.text).toContain(cz ? 'Pobočka ' + place : place + ' office');
      expect(r.text.match(/\d+:30/g)).toEqual([(10 + i) + ':30']);
    }
  }
});

test('a different timetable cannot supply a missing day or settle contradictory hours', async () => {
  const page = '<h2>Opening hours</h2>' + hours('Market', '12:30');
  const absent = (await saved(page + hours('Green', '15:30', 'Sundays')))(question);
  expect(absent.exit).toBe(3);
  expect(absent.text).toContain('Green office');
  expect(absent.text).toContain('missing a requested day');
  expect(absent.text).not.toContain('12:30');
  const conflict = await saved(page + hours('Green', '15:30') + hours('Green', '13:30'));
  for (const o of [{}, { all: true }]) {
    const r = conflict(question, o);
    expect(r.exit).toBe(3);
    expect(r.text).toContain('15:30');
    expect(r.text).toContain('13:30');
    expect(r.text).not.toContain('12:30');
  }
});

test('day-specific conditions travel with the right timetable in questions and literal hits', async () => {
  const offices = hours('East', '14:30') + hours('North East', '12:30') + hours('Green', '15:30');
  const rules = '<p>All offices close at 10:30 on public holidays.</p>' +
    '<p>All offices are closed on holiday Sundays.</p>' +
    '<p>Saturday visits require a reservation.</p>' +
    '<p>North East office is closed on holiday Saturdays.</p>';
  const html = '<h2>Opening hours</h2>' + offices + rules, ask = await saved(html);
  const assertRules = (text, north) => {
    expect(text).toContain('10:30 on public holidays');
    expect(text).toContain('require a reservation');
    expect(text).not.toContain('holiday Sundays');
    expect(text.includes('closed on holiday Saturdays')).toBe(north);
  };
  for (const [name, time] of [['East', '14:30'], ['North East', '12:30'], ['Green', '15:30']]) {
    const r = ask(question.replace('Green', name));
    expect(r.text).toContain(time);
    assertRules(r.text, name === 'North East');
    const [hit] = hits(html, time);
    assertRules(hit.context.map(x => x.text).join(' '), name === 'North East');
  }
});

test('a second schedule names its own exception, even when the time is the same at both offices', async () => {
  const page = '<h2>Opening hours</h2>' + hours('Market', '15:30') + hours('Green', '15:30') +
    list('Green office on holidays', ['Saturdays 09:00 to 10:30']);
  const ask = await saved(page);
  expect(ask(question).text).toContain('10:30');
  expect(ask(question.replace('Green', 'Market')).text).not.toContain('10:30');
  const rows = hits(page, '15:30');
  expect(rows).toHaveLength(2);
  expect(rows.map(r => r.context?.some(n => n.text.includes('10:30')) || false)).toEqual([false, true]);
});

test('a contact, distance, room or counter can be the first or the last item in a labelled list', async () => {
  const cases = [
    ['Reception', 'What extension should students call at the % office?', 'Students extension ', 'Staff extension '],
    ['Email contacts', 'What is the email for deliveries at the % office?', 'Deliveries parcel', 'General info', '@example.org'],
    ['Room numbers', 'What room number for returns at the % office?', 'Returns room ', 'Applications room '],
    ['Payment methods', 'How do I pay for parking at the % office?', 'Parking at kiosk ', 'Fees at desk '],
    ['Distance from offices', 'How far is the station from the % office?', 'Station ', 'Airport ', ' km'],
    ['Kontakty', 'Na jaké telefonní lince zastihnu správce pro pobočku %?', 'Správce ', 'Recepce '],
  ];
  for (const [heading, q, field, other, unit = ''] of cases) for (const first of [true, false]) {
    const name = p => heading === 'Kontakty' ? 'Pobočka ' + p : p + ' office';
    const html = '<h2>' + heading + '</h2>' + places.map((g, i) => {
      const pair = [field + (400 + i) + unit, other + (700 + i) + unit];
      return list(name(g), first ? pair : pair.reverse());
    }).join('');
    const ask = await saved(html);
    for (const [i, place] of places.entries()) {
      const r = ask(q.replace('%', place));
      expect(r.text).toContain(name(place));
      expect(r.text).toContain(field + (400 + i) + unit);
      expect(r.text.match(/\d{3}/g)).toEqual([String(400 + i)]);
    }
  }
});

test('the item has to exist for this label, and duplicate labels stay uncertain', async () => {
  const staff = 'Staff extension 430', student = 'Students extension ';
  const row = value => list('Green office', [staff, student + value]);
  const q = 'What extension should students call at the Green office?';
  const page = '<h2>Reception</h2>' + list('West Green office', [staff, student + '202']);
  const ask = await saved(page + row('123'));
  expect(ask(q).text).toContain('123');
  expect(ask(q).text).not.toContain('202');
  expect(ask(q.replace('Green', 'West Green')).text).not.toContain('123');
  expect(ask(q.replace('the Green', 'anywhere except the Green')).exit).not.toBe(0);
  const none = (await saved(page + row('not assigned')))(q);
  expect(none.text).toContain('Students extension not assigned');
  expect(none.text).not.toContain('202');
  const conflict = (await saved(page + row('123') + row('133')))(q);
  expect(conflict.exit).toBe(3);
  expect(conflict.text).toContain('123');
  expect(conflict.text).toContain('133');
  expect(conflict.text).not.toContain('202');
});

test('another price list cannot fill in a missing price, a different condition or an explicit free rate', async () => {
  const q = 'How much for students at the Green office?';
  for (const mark of ['p', 'h3', 'caption']) {
    const group = (name, adult, price) => {
      const owner = '<' + mark + '>' + name + ' office</' + mark + '>';
      if (mark === 'caption') return '<table>' + owner + '<tr><th>Class<th>Price</tr><tr><td>Adults<td>' + adult + '</tr>' +
        (price == null ? '' : '<tr><td>Students<td>' + price + '</tr>') + '</table>';
      return owner + '<ul><li>Adults ' + adult + '</li>' + (price == null ? '' : '<li>Students ' + price + '</li>') + '</ul>';
    };
    for (const price of ['', '€', '—', 'price pending', 'not available', 'only with a valid ID', 'free', 'zdarma', null]) {
      const html = '<h2>Tariffs</h2>' + places.map((g, i) => group(g, '€' + (30 + i), g === 'Green' ? price : '€' + (10 + i))).join('');
      const r = (await saved(html))(q);
      expect(r.text).toContain('Green office');
      expect(r.text).not.toMatch(/€\d|Market office|Mill office|Central office/);
      if (price != null) expect(r.text).toContain('Students');
      if (price) expect(r.text).toContain(price);
      if (price === 'free' || price === 'zdarma') expect(r.text).not.toContain('only repeats');
      else expect(r.exit).toBe(3);
    }
  }
});

test('a blank in one column cannot be filled with a different value from the row or table next door', async () => {
  const table = (name, n) => '<table><caption>' + name + ' office</caption><tr><th>Class<th>Lockers<th>Seats</tr>' +
    '<tr><td>Staff<td>40<td>60</tr><tr><td>Students<td>' + n + '<td>72</tr></table>';
  const page = '<h2>Resources</h2>' + table('Market', '14') + table('Green', '');
  const r = (await saved(page))('How many student lockers at the Green office?');
  expect(r.exit).toBe(3);
  expect(r.text).toContain('Green office');
  expect(r.text).toContain('Class | Lockers | Seats');
  expect(r.text).toMatch(/Students \|\s*\| 72/);
  expect(r.text).not.toContain('14');
  expect(r.text).not.toContain('Market office');
});

test('an empty list or a header-only table is evidence about this copy, not a price from a sibling', async () => {
  const cases = [
    list('Market office', ['Students €18']) + '<p>Green office</p><ul class="rates">  </ul>',
    '<table><caption>Market office</caption><tr><th>Class<th>Price</tr><tr><td>Students<td>€18</tr></table>' +
      '<table><caption>Green office</caption><tr><th>Class<th>Price</tr></table>',
  ];
  for (const html of cases) {
    const ask = await saved('<h2>Tariffs</h2>' + html);
    const r = ask('How much for students at the Green office?');
    expect(r.exit).toBe(3);
    expect(r.text).toContain('Green office');
    expect(r.text).toContain('no entries under this label in this copy');
    expect(r.text).not.toContain('€18');
  }
  const { fromHtml } = await import('../src/page.js');
  for (const attrs of ['hidden', 'aria-hidden="true"', 'aria-labelledby="other"', 'style="display:none"', 'role="menu"']) {
    const page = fromHtml('<main><p>Green office</p><ul ' + attrs + '></ul></main>');
    expect(page.blocks[0]?.emptyList).toBeUndefined();
  }
});

test('one notice can apply to two labelled timetables, and all day can refer to one office', async () => {
  const names = ['East', 'North East', 'South', 'West'];
  const times = names.map((name, i) => hours(name, (14 + i) + ':30')).join('');
  const cases = [
    ['East office and South office close at 11:15 on holiday Saturdays.', [0, 2]],
    ['North East office and West office close at 11:15 on holiday Saturdays.', [1, 3]],
    ['East office is closed all day on holiday Saturdays.', [0]],
    ['East office closes at 11:15 on all Saturdays.', [0]],
    ['On holiday Saturdays all offices except East office close at 11:15.', [0, 1, 2, 3]],
  ];
  for (const [notice, owners] of cases) {
    const html = '<h2>Opening hours</h2>' + times + '<p>' + notice + '</p>';
    const ask = await saved(html), rows = hits(html, 'Saturdays');
    for (const [i, name] of names.entries()) {
      const expected = owners.includes(i), r = ask(question.replace('Green', name));
      expect(r.text.includes(notice)).toBe(expected);
      const hit = rows.find(row => row.text.includes((14 + i) + ':30'));
      expect(hit?.context?.some(note => note.text === notice) || false).toBe(expected);
    }
  }
});

test('each of many timetables keeps the rule addressed to it, even when notices come first', async () => {
  const { fromHtml } = await import('../src/page.js');
  const { qualifiers } = await import('../src/qualifiers.js');
  const places = Array.from({ length: 240 }, (_, i) => 'Auditorium ' + (1000 + i));
  const note = name => name + ' closes at 11:30 on holiday Saturdays.';
  const page = '<h2>Times</h2>' + places.map(name => '<p>' + note(name) + '</p>').join('') +
    places.map(name => list(name, ['Saturday 09:00 to 18:00', 'Sunday 12:00 to 15:00'])).join('');
  const B = fromHtml('<title>Hall</title><main>' + page + '</main>').blocks, observed = [];
  for (const [i, b] of B.entries()) if (b.list) observed.push(qualifiers(B, i).map(x => B[x.at].text));
  expect(observed).toEqual(places.flatMap(name => [[note(name)], []]));
});

test('a condition containing digits need not be a price, even when the next list has a price', async () => {
  const office = (name, value) => list(name + ' office', ['Adults €24', 'Students ' + value]);
  const q = 'How much for students at the Green office?';
  for (const value of ['aged 18–26', 'booking opens in 2027', 'room 32, price on request', 'free with ID (18–26)', '€0 (18–26)', '14 crowns']) {
    const ask = await saved('<h2>Tariffs</h2>' + office('West', '€15') + office('Green', value));
    const r = ask(q);
    expect(r.text).toContain('Green office');
    expect(r.text).toContain('Students ' + value);
    expect(r.text).not.toContain('€15');
    if (!/€0|crowns/.test(value)) expect(r.exit).toBe(3);
  }
});

test('declined words can locate a tariff but a related word cannot stand for an owner', async () => {
  const table = (name, price) => '<table><caption>' + name + '</caption><tr><th>Typ<th>Cena<tr><td>Dospělí<td>180 Kč<tr><td>Studenti<td>' +
    price + '</table>';
  for (const price of ['do 25 let', 'do 25 let, 90 Kč', 'platí od 1. září', '90']) {
    const ask = await saved('<h2>Ceník</h2>' + table('Malý sál', '85 Kč') + table('Velký sál', price));
    const r = ask('Kolik stojí vstupné pro studenty do Velkého sálu?');
    expect(r.text).toContain('Velký sál');
    expect(r.text).toContain('Studenti | ' + price);
    expect(r.text).not.toContain('85 Kč');
    if (!price.includes('Kč')) expect(r.exit).toBe(3);
  }
  const { fromHtml } = await import('../src/page.js');
  const { indexOf } = await import('../src/seek.js');
  const { parallelEntry } = await import('../src/entries.js');
  const html = list('Green office', ['Adults €24', 'Students free']) + list('Green park', ['Adults €24', 'Students €15']);
  const ix = indexOf(fromHtml('<main><h2>Tariffs</h2>' + html + '</main>'));
  expect(parallelEntry(ix, 'How much for students at the Green ticket?')).toBeUndefined();
});

test('a departure with its own exception cannot qualify another departure', () => {
  const table = '<table><caption>Bay to Hill</caption><tr><th>Time<th>Runs<tr><td>12:15<td>Daily' +
    '<tr><td>17:10<td>Daily except Sunday<tr><td>18:05<td>Saturday only</table>';
  const items = list('Bay to Hill', ['Daily 12:15', 'Daily except Sunday 17:10', 'Saturdays only 18:05']);
  for (const schedule of [table, items]) {
    const page = '<h2>Ferries</h2>' + schedule + '<p>Sunday departures require a reservation.</p>';
    const [regular] = hits(page, '12:15'), [limited] = hits(page, '17:10');
    const notes = r => (r.context || []).map(x => x.text).join(' ');
    expect(notes(regular)).toContain('Sunday departures');
    expect(notes(regular)).not.toMatch(/17:10|18:05/);
    expect(limited.text).toContain('except Sunday');
    expect(notes(limited)).not.toMatch(/Sunday departures|12:15|18:05/);
  }
});

test('a fragment shared by price lists leaves the entries as alternatives', async () => {
  for (const tag of ['p', 'h3', 'caption']) {
    const office = (name, value) => tag === 'caption' ?
      '<table><caption>' + name + '</caption><tr><th>Class<th>Fare<tr><td>Adult<td>€24<tr><td>Students<td>' + value + '</table>' :
      '<' + tag + '>' + name + '</' + tag + '><ul><li>Adults €24<li>Students ' + value + '</ul>';
    const html = '<h2>Tariffs</h2>' + office('South pier', '€14') + office('South gate', 'free');
    const ask = await saved(html);
    for (const label of ['South', 'South pier or South gate']) {
      const both = ask('How much for students at the ' + label + '?');
      expect(both.exit).toBe(3);
      expect(both.text).toMatch(/South pier[^#]*€14/);
      expect(both.text).toMatch(/South gate[^#]*free/);
    }
    const market = await saved('<h2>Tariffs</h2>' + office('East office', '€15') + office('North East office', 'aged 18–26'));
    const one = market('How much for students at the North East office?');
    expect(one.exit).toBe(3);
    expect(one.text).toContain('North East office');
    expect(one.text).toContain('Students');
    expect(one.text).toContain('aged 18–26');
    expect(one.text).not.toContain('€15');
  }
});

test('one place can have the same item under two different seasons, including a missing price', async () => {
  const office = (name, value) => list(name + ' office', ['Adults €24', 'Students ' + value]);
  const summer = '<h2>Summer</h2><h3>Fares</h3>' + office('Blue', '€11') + office('Green', '€10');
  const winter = '<h2>Winter</h2><h3>Fares</h3>' + office('Green', 'aged 18–26') + office('Blue', '€13');
  for (const page of [summer + winter, winter + summer]) {
    const ask = await saved(page);
    const cold = ask('How much for students at the Green office in Winter?');
    expect(cold.exit).toBe(3);
    expect(cold.text).toContain('Winter > Fares > Green office');
    expect(cold.text).toContain('aged 18–26');
    expect(cold.text).not.toMatch(/€\d|Blue office|Summer/);
    const warm = ask('How much for students at the Blue office in Summer?');
    expect(warm.text).toContain('Summer > Fares > Blue office');
    expect(warm.text).toContain('€11');
    expect(warm.text).not.toMatch(/€1[03]|Green office|Winter/);
    const both = ask('How much for students at the Green office?');
    expect(both.exit).toBe(3);
    expect(both.text).toMatch(/Summer > Fares > Green office[^#]*€10/);
    expect(both.text).toMatch(/Winter > Fares > Green office[^#]*aged 18–26/);
    expect(both.text).not.toContain('Blue office');
  }
});
