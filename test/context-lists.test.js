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
