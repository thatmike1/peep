import { test, expect } from 'bun:test';
import { read } from './context-kit.js';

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

test('a named list can answer a quantity with its preparation or its own alternative', async () => {
  const box = '<aside><h2>Supplies</h2><p>Workshop</p><ul><li>900 g putty, dried</li><li>500 g copper powder</li></ul>' +
    '<p>Field kit</p><ul><li>2 packs (35g) putty, softened</li><li>3 packs (70g) copper powder*</li><li>40 g salt</li></ul>' +
    '<p>*Substitute bronze powder if necessary.</p></aside>';
  const main = '<h2>Instructions</h2><p>Mix the putty in the field kit with the copper powder until it forms a stiff paste.</p>';
  const prep = 'For the field kit, give the putty weight in grams and the state it should be in.';
  const amount = 'Field kit: amount of copper powder in grams and any alternative type of powder?';
  const reply = read(box + main, prep);
  expect(reply).toContain('35g) putty, softened');
  expect(reply).not.toMatch(/900 g|stiff paste|40 g|bronze powder/);
  const powder = read(box + main, amount);
  expect(powder).toMatch(/Field kit[^]*70g\) copper powder[^]*Substitute bronze powder/);
  expect(powder).not.toMatch(/500 g|stiff paste|40 g|softened/);
  const { fromHtml } = await import('../src/page.js');
  const { indexOf } = await import('../src/seek.js');
  const { listedMeasure } = await import('../src/measures.js');
  const pick = (q, html = box) => listedMeasure(indexOf(fromHtml('<main>' + html + '</main>')), q);
  expect(pick(amount)?.at).toHaveLength(1);
  expect(pick(prep)?.at).toHaveLength(1);
  expect(pick(prep.replace('grams', 'ounces'))).toBeFalsy();
  expect(pick(prep.replace('putty', 'blue putty'))).toBeFalsy();
  expect(pick(prep, box.replace(', softened', ''))).toBeFalsy();
  expect(pick(amount.replace('powder?', 'sugar?'))).toBeFalsy();
  expect(pick(amount, box.replace('powder*', 'powder'))).toBeFalsy();
  expect(pick(amount.replace('copper powder', 'copper powder and salt'))).toBeFalsy();
});
