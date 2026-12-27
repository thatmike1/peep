// whose value does a line change. a page has two things with a price each, or one thing with two measures, and one line that changes one of them. a sure
// reply takes such a line along only where the page ties it to what was asked. every page is made up
import { describe, expect, test } from 'bun:test';
import { fromHtml } from '../src/page.js';
import { answer } from '../src/reply.js';
import { read } from '../src/reader.js';
import { opposed } from '../src/opposites.js';
import { sameThing } from '../src/second.js';
import { indexOf } from '../src/seek.js';

const p = (...t) => t.map(x => `<p>${x}</p>`).join(''), h = t => `<h2>${t}</h2>`, ul = (...t) => `<ul>${t.map(x => `<li>${x}</li>`).join('')}</ul>`, page = (t, body) => `<!doctype html><html lang="en"><head><title>${t}</title></head><body><main><h1>${t}</h1>${body}</main></body></html>`;
const ask = (html, q) => { const d = fromHtml(html, { url: 'https://example.org/x' }); d.blocks.forEach((b, i) => { b.id = i; }); d.page = [...d.blocks]; d.data = []; d.media ||= []; d.size = 2000; return answer(d, q); };
const lines = r => r.units.flatMap(u => u.passages.flatMap(x => x.lines)), role = (r, t) => lines(r).find(l => l.text.includes(t))?.role, note = r => /\n\[([^\n]*)\]$/.exec(r.text)?.[1] || '';

const RINK = (...more) => page('Alder rink', h('Prices') + p('Skate hire costs 6 euros a day. A helmet costs 2 euros a day.', ...more));
const LESS = 'Members pay 3 euros less for skate hire.';

describe('a line that changes the price of the thing beside it', () => {
  test('is no part of a sure answer, asked with the condition or without', () => {
    const a = ask(RINK(LESS), 'How much is a helmet for members?'), b = ask(RINK(LESS), 'How much is a helmet?'); expect([a.exit, b.exit]).toEqual([3, 0]); expect(a.text).toContain('A helmet costs 2 euros'); expect(a.text).toContain(LESS); expect(b.text).not.toContain('3 euros less');
  });
  test('wherever the two stand, in lines, in a list or in sections of their own', () => {
    const two = ['A cello lesson costs 31 euros.', 'A drum lesson costs 24 euros.'], off = 'Pensioners pay 5 euros less for a drum lesson.';
    for (const body of [h('Lessons') + p(...two, off), h('Lessons') + ul(...two) + p(off), h('Cello') + p(two[0]) + h('Drums') + p(two[1], off)]) {
      const q = 'How much does a cello lesson cost', a = ask(page('Lark music school', body), `${q}?`), b = ask(page('Lark music school', body), `${q} for pensioners?`); expect([body, a.exit, role(a, off)]).toEqual([body, 0, undefined]); expect([body, b.exit]).toEqual([body, 3]); expect(b.text).toContain('31 euros'); expect(b.text).toContain(off); }
  });
  test('and the one it is said of has it, sure as before', () => {
    for (const q of ['How much is skate hire for members?', 'How much is skate hire?']) { const r = ask(RINK(LESS), q); expect([q, r.exit]).toEqual([q, 0]); expect(r.text).toContain('6 euros a day'); expect(r.text).toContain(LESS); }
  });
  test('"a small loom" and "a large loom" are two things', () => { const r = ask(page('Thread room', h('Hire') + p('A small loom is lent for 12 days. A large loom is lent for 30 days.', 'Members have 5 days longer with a large loom.')), 'How long is a small loom lent for members?'); expect(r.exit).not.toBe(0); });
  test('what it is counted by tells them apart as well', () => {
    const YARD = page('Dye yard', h('Use') + p('A vat costs 8 euros per hour. Indigo costs 3 euros per jar.', 'Members pay 2 euros less per hour.')); const a = ask(YARD, 'How much does indigo cost for members?'), b = ask(YARD, 'How much does indigo cost?'), c = ask(YARD, 'How much does a vat cost?');
    expect(a.exit).toBe(3); expect([b.exit, role(b, '2 euros less')]).toEqual([0, undefined]); expect([c.exit, role(c, '2 euros less')]).toEqual([0, 'qualified']);
  });
});

describe('another measure of the same thing', () => {
  const LAMP = page('Orla lamp', h('Lamp') + p('The lamp shines for 30 hours. In frost the lamp shines 6 hours less.') + h('Guarantee') + p('The lamp has a guarantee of 24 months.'));
  test('is not changed by it', () => { const r = ask(LAMP, 'How long is the guarantee on the lamp?'); expect(r.exit).toBe(0); expect(r.text).toContain('24 months'); expect(r.text).not.toContain('6 hours less'); });
  test('and its own is', () => { const r = ask(LAMP, 'How long does the lamp shine?'); expect(r.exit).toBe(0); expect(r.text).toContain('6 hours less'); });
  test('the "long" of the question is no measure that the page would have to name', () => { const r = ask(page('Orla lamp', h('Lamp') + p('The lamp shines for 30 hours. Schools have the lamp 2 hours longer.') + h('Guarantee') + p('The lamp has a guarantee of 7 years.')), 'How long is the guarantee on the lamp?'); expect(r.exit).toBe(0); expect(r.text).toContain('7 years'); });
});

describe('a line that is said of all of them, or of the only one', () => {
  test('stays with each', () => {
    const CAMP = page('Fern camp', h('Prices') + p('A tent costs 9 euros. A camper van costs 21 euros a night.', 'On holiday weekends every pitch costs 4 euros more a night.')); for (const q of ['How much does a tent cost?', 'How much does a tent cost on a holiday weekend?', 'How much does a camper van cost?']) { const r = ask(CAMP, q); expect([q, r.exit, role(r, 'every pitch')]).toEqual([q, 0, 'qualified']); }
  });
  test('stays with each where its time has a word of another price', () => { const r = ask(page('Quay car park', h('Tariff') + p('An hour in the car park costs 3 dollars.', 'A whole day costs 18 dollars.', 'During market days every stay costs 5 dollars extra.')), 'How much is an hour in the car park during market days?'); expect(r.exit).toBe(0); expect(r.text).toContain('3 dollars'); expect(r.text).toContain('5 dollars extra'); });
  test('stays where the section has one value, whatever else the page sells', () => { const r = ask(page('Alder rink', h('Skates') + p('Skate hire costs 6 euros a day.', 'Members pay 3 euros less.') + h('Tea room') + p('A cup of tea costs 2 euros.')), 'How much is skate hire for members?'); expect(r.exit).toBe(0); expect(r.text).toContain('3 euros less'); });
  test('stays where it says what it is added to', () => { const r = ask(page('Gorge park', h('Entry') + p('Entry costs 12 dollars per person. A car costs 20 dollars.', 'Visitors from abroad pay 30 dollars in addition to the entry fee.')), 'How much is entry?'); expect(r.exit).toBe(0); expect(r.text).toContain('30 dollars'); });
});

describe('a line that may be meant for either', () => {
  const POOL = page('Hill pool', h('Prices') + p('A swim costs 5 euros. The sauna costs 9 euros.', 'Members pay 2 euros less.', 'All prices are 1 euro higher on Sundays.'));
  test('is shown, and not as what changes the answer', () => { const r = ask(POOL, 'How much is a swim?'); expect([r.exit, role(r, 'Members'), role(r, 'All prices')]).toEqual([0, 'context', 'qualified']); expect(note(r)).toBe('it is not clear what “Members pay 2 euros less” is meant for'); });
  test('leaves a question about it unsure, with both lines', () => { const r = ask(POOL, 'How much is a swim for members?'); expect(r.exit).toBe(3); expect(r.text).toContain('A swim costs 5 euros'); expect(r.text).toContain('Members pay 2 euros less'); expect(note(r)).toContain('it is not clear whether “for members” is meant for this one'); });
  test('and the thing itself is no condition', () => { const r = ask(page('Finch music school', h('The harp lesson') + p('You pay 12 euros.') + h('Between us') + p('The bell above the door is brass.', 'On Sundays the harp lesson costs 38 euros.')), 'What do you charge for the harp lesson?'); expect(r.exit).toBe(0); expect(r.text).toContain('12 euros'); expect(r.text).toContain('38 euros'); });
  test('and one for all prices does not', () => expect(ask(POOL, 'How much is a swim on Sundays?').exit).toBe(0));
});

describe('what the page does not tie to the answer is not called a change of it', () => {
  const LIDO = (line, head = 'Good to know') => page('Marl lido', p('A day ticket costs 9 euros. A towel costs 2 euros.') + h('Lessons') + p('A lesson costs 25 euros.') + h(head) + p(line)), EVERY = 'At weekends every ticket costs 3 euros more.';
  test('under the heading of another place, in the text and in the data', async () => {
    const r = ask(LIDO(EVERY, 'The boat house in Orrin'), 'How much is a day ticket?'); expect([r.exit, role(r, EVERY)]).toEqual([0, 'context']); expect(note(r)).toContain('may be said of that alone');
    const d = await read({ question: 'How much is a day ticket?' }, { file: { status: 200, type: 'html', body: LIDO(EVERY, 'The boat house in Orrin'), via: 'file', url: 'file:///x.html' }, all: true }); expect(d.data.notes).toEqual(['what stands under “The boat house in Orrin” may be said of that alone']);
    expect(role(ask(LIDO(EVERY), 'How much is a day ticket?'), EVERY)).toBe('qualified');
  });
  test('nor another value of the same name there', () => {
    const also = head => { const d = fromHtml(LIDO('A day ticket costs 7 euros after 17:00.', head), { url: 'https://example.org/x' }), ix = indexOf(d), at = t => ix.B.findIndex(b => b.text.startsWith(t)); return sameThing(ix, 'How much is a day ticket?', [at('A day ticket costs 9')]).map(x => [x.i === at('A day ticket costs 7'), x.its, x.under]); };
    expect(also('The boat house in Orrin')).toEqual([[true, false, 'The boat house in Orrin']]); expect(also('Good to know')).toEqual([[true, true, undefined]]);
  });
  test('nor what held once, or holds no more', () => { for (const l of ['Until 2023 a day ticket cost 4 euros more at weekends.', 'At weekends a day ticket no longer costs 4 euros more.']) { const r = ask(LIDO(l), 'How much is a day ticket?'); expect([l, r.exit, role(r, '4 euros')]).toEqual([l, 0, undefined]); } });
});

describe('a question of two parts', () => {
  test('has each value held against the things that its own part names', () => {
    const KETTLE = b => page('Dorn kettles', h('Dorn 30') + p('The Dorn 30 weighs 1.2 kg and has a wooden grip.') + h('Dorn 10') + p('The Dorn 10 weighs 0.6 kg.') + h('Warranty') + p(b)), q = 'What does the Dorn 30 weigh and how long is its warranty?'; const r = ask(KETTLE('The Dorn 30 has a warranty of 4 years.'), q); expect(r.exit).toBe(0); expect(r.text).toContain('1.2 kg'); expect(r.text).toContain('4 years');
    expect(ask(KETTLE('The Dorn 30 has a warranty of 4 years. The Dorn 10 has a warranty of 2 years.'), q).exit).toBe(0); expect(ask(KETTLE('Every kettle has a warranty of 4 years.'), q).exit).toBe(0); const other = ask(KETTLE('The Dorn 10 has a warranty of 4 years.'), q); expect(other.exit).toBe(3); expect(other.text).toContain('could not be matched to');
  });
});

describe('a figure in another unit', () => {
  test('is not lent by the thing beside it', () => { const r = ask(page('Varnish', h('Reach') + p('A tin of matt varnish covers 8 square metres. A tin of gloss varnish covers 70 square feet.')), 'How many square feet does a tin of matt varnish cover?'); expect(r.exit).toBe(3); expect(r.text).toContain('8 square metres'); });
});

describe('a value that the page does not give', () => {
  test('is not made up of a price, even where the name stands in the title', () => {
    const GROOM = more => page('Willow dog grooming', h('Our work') + p('A first visit is 32 euros. A first visit is done in 40 minutes.', `A full groom is 46 euros${more}. A deposit of 9 euros is due for a full groom.`)); expect(ask(GROOM(''), 'How long is a full groom?').exit).toBe(3); const r = ask(GROOM(' and is done in 90 minutes'), 'How long is a full groom?'); expect(r.exit).toBe(0); expect(r.text).toContain('90 minutes');
  });
});

describe('a doubt that is none', () => {
  test('a span tells both of its ends', () => {
    for (const s of ['Open daily from 10:00 to 17:00.', 'In June we stay open until 21:00.', 'Open 9:00–18:00.', 'Open 9 am to 6 pm.', 'The fair starts at 8:00 and lasts until 15:00.']) expect([s, opposed(s.startsWith('The') ? 'When does the fair end?' : 'When do you close on Friday?', s)]).toEqual([s, '']);
    expect(opposed('When do you close on Friday?', 'We open at 9:00.')).toBe('close'); expect(opposed('When do you open in the morning?', 'The hall is closed until 4 May.')).toBe('open'); expect(opposed('How much is it to rent a boat?', 'You can buy a boat from 90 to 400 euros.')).toBe('rent');
  });
  test('a deed in front of a thing is no name of another one', () => {
    const CLUB = page('Quarry club', h('Membership') + p('Yearly membership costs 90 euros. It can be cancelled with 14 days’ notice.', 'A key costs 5 euros.') + h('Boats') + p('A single boat costs 8 euros and is lent for two hours.') + h('Showers') + p('The showers cost 1 euro. Towels can be hired for 2 euros.')); const r = ask(CLUB, 'How much notice do I need to cancel membership?'); expect(note(r)).not.toContain('yearly membership'); expect(r.exit).toBe(0);
    const LOT = page('Two car parks', h('Prices') + p('Overnight parking costs 14 euros.', 'The charging point costs 3 euros.')); expect(ask(LOT, 'How much is the valet parking?').exit).not.toBe(0);
  });
});

// a line that is only close is a place to look. in the data it is not called the answer unless its part is answered
test('the role in the data says no more than the state', async () => {
  const get = async q => { const r = await read({ question: q }, { file: { status: 200, type: 'html', body: RINK(LESS), via: 'file', url: 'file:///x.html' }, all: true }); return [r.exit, r.data.parts.map(x => x.state), [...new Set(r.data.parts.flatMap(x => x.passages.flatMap(y => y.lines.map(l => l.role))))]]; };
  const [exit, state, roles] = await get('How much is a helmet for members?'); expect([exit, state]).toEqual([3, ['partial']]); expect(roles).toContain('closest'); expect(roles).not.toContain('answer'); expect(roles).not.toContain('qualified'); const sure = await get('How much is a helmet?'); expect([sure[0], sure[1]]).toEqual([0, ['answered']]); expect(sure[2]).toContain('answer'); expect(sure[2]).not.toContain('closest');
});
