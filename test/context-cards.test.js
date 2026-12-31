import { test, expect } from 'bun:test';
import { read, search, hits } from './context-kit.js';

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
