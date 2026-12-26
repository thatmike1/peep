// a question that asks several things is answered when each of them is. a part that the page says nothing to is told, wherever it stands in the question and however
// long the page is, the others keep their answer, and a value that is printed is not said to be missing. every page is made up
import { describe, expect, test } from 'bun:test';
import { fromHtml } from '../src/page.js';
import { answer, split } from '../src/reply.js';

const page = (title, body, desc = '') => { const d = fromHtml(`<!doctype html><html lang="en"><head><title>${title}</title>${desc && `<meta name="description" content="${desc}">`}</head><body><main><h1>${title}</h1>${body}</main></body></html>`, { url: 'https://example.org/x' }); d.blocks.forEach((b, i) => { b.id = i; }); d.page = [...d.blocks]; d.data = []; d.media ||= []; d.size = 2000; return d; };
const p = (...t) => t.map(x => `<p>${x}</p>`).join(''), h = (t, n = 2) => `<h${n}>${t}</h${n}>`, last = r => r.text.split('\n').at(-1), states = r => r.units.map(u => u.state), own = u => u.passages.flatMap(x => x.lines).filter(l => l.role === 'answer').map(l => l.text);
const FACTS = h('Tickets') + p('Adults pay 17 crowns. Children pay 6 crowns.') + h('Opening hours') + p('The mill opens at 9:00 and closes at 17:00.') + h('Canoes') + p('A canoe costs 20 crowns an hour.', 'Canoes are available from May to September.') + h('Dogs') + p('Dogs are welcome on a lead.') + h('Cafe') + p('The cafe serves soup and bread.', 'Lunch is served until 14:00.');
const PATHS = Array.from({ length: 45 }, (_, i) => h(`Path ${i + 1}`) + p(`Path ${i + 1} is ${i + 3} km long and passes a pond.`)).join(''), SIZES = [['short', page('Mill park', FACTS)], ['long', page('Mill park', FACTS + PATHS)]];
const each = (L, exit) => { for (const [size, d] of SIZES) for (const more of [false, true]) for (const [q, ...has] of L) { const r = answer(d, q, more ? { more } : {}); expect([size, more, q, r.exit]).toEqual([size, more, q, exit]); for (const x of has) expect(r.text).toContain(x); } };

describe('a question of several parts', () => {
  test('is answered where each part is, also when they share a subject or name several things', () => each([
    ['How much do adults pay, and when does the mill open?', '17 crowns', '9:00'], ['When does the mill open, and how much do adults pay?', '17 crowns', '9:00'], ['How much does a canoe cost, and when is it available?', '20 crowns', 'May to September'], ['How much do children pay and until when is lunch served?', '6 crowns', '14:00'],
    ['Are dogs allowed, and how much do adults pay?', 'on a lead', '17 crowns'], ['What does the cafe serve, and until when is lunch served?', 'soup', '14:00'], ['How much do adults and children pay?', '17 crowns', '6 crowns'], ['When does the mill open and close?', '9:00', '17:00'], ['How much do adults pay, when does the mill open, and until when is lunch served?', '17 crowns', '9:00', '14:00']], 0));
  test('is not answered where one part is missing, in whatever place, and the others are given', () => each([
    ['How much do adults pay, and when does the balloon rise?', '17 crowns', 'balloon'], ['When does the balloon rise, and how much do adults pay?', '17 crowns', 'balloon'], ['How much do adults pay; when does the balloon rise?', '17 crowns', 'balloon'], ['How much do adults pay? When does the balloon rise?', '17 crowns', 'balloon'], ['How much do adults pay, and where can I park a camper?', '17 crowns', 'camper'],
    ['When does the mill open, and when does the drawbridge close?', '9:00', 'drawbridge'], ['How much does a canoe cost, and how much does a kayak cost?', '20 crowns', 'kayak'], ['How much do adults pay and is parking free?', '17 crowns', 'parking'], ['How much do adults, children and parrots pay?', '17 crowns', '6 crowns', 'parrots'],
    ['How much do adults pay, when does the mill open, and when does the balloon rise?', '17 crowns', '9:00', 'balloon'], ['How much do adults pay, when does the balloon rise, and when does the mill open?', '17 crowns', '9:00', 'balloon']], 3));
  test('tells the state of each part to a program too', () => {
    for (const [size, d] of SIZES) { const r = answer(d, 'How much do adults pay, and when does the balloon rise?'), back = answer(d, 'When does the balloon rise, and how much do adults pay?'); expect([size, states(r), states(back)]).toEqual([size, ['full', 'none'], ['none', 'full']]);
      expect(own(r.units[0])).toEqual(['Adults pay 17 crowns. Children pay 6 crowns.']); expect(own(r.units[1])).toEqual([]); expect(r.units[1].missing).toContain('balloon'); }
  });
  test('falls apart at the commas of a row of questions, and at no other comma', () => {
    expect(split('How much is it for adults, when does the mill open, and where is the gate of it?')).toEqual(['How much is it for adults', 'when does the mill open', 'where is the gate of it']);
    for (const q of ['When it rains, when does the mill open?', 'How much do adults, children and groups pay?', 'How big and how old is it?']) expect(split(q)).toEqual([q]);
  });
});
describe('a value of a neighbour', () => {
  const BODY = h('Visits') + p('The dairy walk takes 40 minutes. The butter class costs 12 euros.', 'Both start at the gate.') + h('Getting here') + p('Take bus 4 to the bridge.'), CHURNS = Array.from({ length: 45 }, (_, i) => h(`Churn ${i + 1}`) + p(`Churn ${i + 1} was made in the year ${1950 + i} and stands by the wall.`)).join('');
  for (const [size, d] of [['short', page('Old dairy', BODY)], ['long', page('Old dairy', BODY + CHURNS)]]) {
    test(`leaves the part it belongs to in doubt and not the other one, on a ${size} page`, () => {
      const r = answer(d, 'How long is the dairy walk and what does it cost?'); expect([r.exit, states(r)]).toEqual([3, ['full', 'partial']]); expect(r.text).toContain('40 minutes'); expect(last(r)).toBe('[UNCERTAIN for “what does it cost”: it could not be matched to “dairy walk”]');
      expect(answer(d, 'How long is the dairy walk and how much does the butter class cost?').exit).toBe(0);
    });
    test(`is no reason to deny a value that is printed, on a ${size} page`, () => { for (const q of ['What does the dairy walk cost, and how long is it?', 'How much is the dairy walk, and how long does it take?']) { const r = answer(d, q); expect(r.exit).toBe(3); expect(r.text).toContain('40 minutes'); expect(r.text).not.toMatch(/no passage matched|nothing (?:on the page )?answers/); } });
  }
});
test('a word is not said to be missing when it stands in a line that was set aside', () => {
  const d = page('Kiln firing', h('Setting up') + p('It stops a firing in the box.', 'The kiln timer panel takes every fan from the Fire menu.') + '<ul><li><a href="/timer">Kiln timer</a> in the list of all parts</li></ul>' + h('Use', 3) + p('The log stops the lamp in the box.', 'A rule takes a bowl by its number.') + h('Log') + p('The kiln timer takes a fan in the box.', 'A rule stops every door at 900 degrees.'), 'Handbook 3: Kiln firing');
  expect(answer(d, 'When does the kiln timer stop the lamp?').text).not.toMatch(/[Nn]o mention of:? [^\n]*lamp/); expect(answer(d, 'When does the kiln timer stop the zither?').text).toMatch(/No mention of: [^\n]*zither/);
});
