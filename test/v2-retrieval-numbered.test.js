// "which berth is painted in colour number 5": things that go by a number. the number of the question has its place behind the colour, and one that stands beside the berth is
// the name of a berth. a line answers where both are there, whether the two are the same number or not, and no other line does. every page is made up
import { describe, expect, test } from 'bun:test';
import { fromHtml } from '../src/page.js';
import { answer } from '../src/reply.js';

const page = (title, body, lang = 'en') => { const d = fromHtml(`<!doctype html><html lang="${lang}"><head><title>${title}</title></head><body><main><h1>${title}</h1>${body}</main></body></html>`, { url: 'https://example.org/x' }); d.blocks.forEach((b, i) => { b.id = i; }); d.page = [...d.blocks]; d.data = []; d.media ||= []; d.size = 2000; return d; };
const p = (...t) => t.map(x => `<p>${x}</p>`).join(''), h = t => `<h2>${t}</h2>`, TAIL = h('Visitors') + p(...Array.from({ length: 41 }, (_, i) => `Visitor ${i + 1} came by boat and stayed for the evening.`)), Q = 'Which berth is painted in colour number 5?';
// each page is asked as it is, and with a long tail that puts it before the other reader
const asks = (body, q, sure, has, lang) => { for (const more of ['', TAIL]) { const r = answer(page('Yard', body + more, lang), q); expect({ body, q, long: !!more, sure: r.exit === 0, text: r.text }).toEqual({ body, q, long: !!more, sure, text: r.text }); if (has) expect(r.text).toContain(has); } };

describe('a thing and a number', () => {
  test('the same number twice, once for the thing and once in its own place, is an answer', () => {
    for (const s of ['Berth 5 is painted in colour number 5.', 'Berth number 5 is painted in colour number 5.', 'Berth 5: painted in colour number 5.']) asks(p(s), Q, true, s);
    asks(p('Berth 3 is painted in colour number 3.', 'Berth 5 is painted in colour number 5.', 'Berth 7 is painted in colour number 7.'), Q, true, 'Berth 5 is'); asks(h('Berth 5') + p('It is painted in colour number 5.'), Q, true, 'colour number 5'); asks(p('Stání 5 má barvu číslo 5.'), 'Které stání má barvu číslo 5?', true, 'Stání 5', 'cs');
  });
  test('and so are two numbers, each in its place', () => {
    asks(p('Berth 7 is painted in colour number 5.'), Q, true, 'Berth 7'); asks(p('Berth no. 7 is painted in colour number 5.'), Q, true, 'Berth no. 7'); asks(p('Berth 5 is painted in colour number 3.', 'Berth 3 is painted in colour number 5.'), Q, true, 'Berth 3 is'); asks(p('Colour number 5 is red.'), 'Which colour is number 5?', true, 'red');
  });
  test('the number of the berth is none of the colour', () => {
    for (const s of ['Berth 5 is painted in colour number 7.', 'Berth number 5 is painted in colour number 7.', 'Berth 5 is painted in colour number 55.', 'Berth 5 costs 5 euros.']) { const r = answer(page('Yard', p(s)), Q); expect([s, r.exit === 0]).toEqual([s, false]); expect(answer(page('Yard', p(s) + TAIL), Q).exit).not.toBe(0); }
    asks(h('Berth 5') + p('It is painted in colour number 7.'), Q, false); asks(p('Berth 5 is painted in colour number 3.', 'Berth 7 is painted in colour number 4.'), Q, false); asks(p('Stání 5 má barvu číslo 7.'), 'Které stání má barvu číslo 5?', false, '', 'cs');
  });
  test('what is said of something else in the same line, or on a page without a berth, is no answer', () => {
    for (const s of ['Berth 5 is free and locker 2 is painted in colour number 5.', 'Berth 5 is free. Locker 2 is painted in colour number 5.', 'Berth 5 lies beside the shed that is painted in colour number 5.', 'Berth 5 has no colour. Colour number 5 is for lockers.']) asks(p(s), Q, false);
    asks(p('Locker 5 is painted in colour number 5.'), Q, false, 'it tells that of “locker 5”'); asks(p('Locker 7 is painted in colour number 5.'), Q, false);
  });
  test('and a line that has neither says nothing', () => { asks(p('The berth is painted in colour number 5.'), Q, false, 'it does not say which “berth”'); asks(p('A berth is painted every 5 years.'), Q, false); });
});
