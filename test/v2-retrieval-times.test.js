// "how long is the ferry ride", on a page that has its name on top: a line with a length of time is not always about the ride. when to be there, and how long another thing lasts,
// is shown with a warning, and what is said of the ride itself stays an answer. every page is made up
import { describe, expect, test } from 'bun:test';
import { fromHtml } from '../src/page.js';
import { answer } from '../src/reply.js';

const page = (title, body, lang = 'en') => { const d = fromHtml(`<!doctype html><html lang="${lang}"><head><title>${title}</title></head><body><main><h1>${title}</h1>${body}</main></body></html>`, { url: 'https://example.org/x' }); d.blocks.forEach((b, i) => { b.id = i; }); d.page = [...d.blocks]; d.data = []; d.media ||= []; d.size = 2000; return d; };
const p = (...t) => t.map(x => `<p>${x}</p>`).join(''), h = t => `<h2>${t}</h2>`, SIDE = h('Getting here') + p('Tram 4 stops outside.'), TAIL = SIDE + h('Visitors') + p(...Array.from({ length: 41 }, (_, i) => `Visitor ${i + 1} came by boat and stayed for the evening.`)), BOTH = ['How long is the ferry ride?', 'How long does the ferry ride last?'];
// the line is shown either way, and a line that is no answer is not given for one
const asks = (title, body, q, sure, has, lang) => { for (const more of [SIDE, TAIL]) { const r = answer(page(title, body + more, lang), q); expect({ body, q, long: more === TAIL, sure: r.exit === 0, text: r.text }).toEqual({ body, q, long: more === TAIL, sure, text: r.text }); if (has) expect(r.text).toContain(has); if (!sure) expect(r.units.flatMap(u => u.passages.flatMap(g => g.lines)).some(l => l.role === 'answer')).toBe(false); } };

describe('how long a thing is', () => {
  test('is not told by when to be there, by a time of day or by the length of something else', () => {
    for (const q of BOTH) for (const s of ['Come 10 minutes before the ferry ride.', 'Please arrive 15 minutes early.', 'The ferry ride ends 50 minutes before closing time.', 'The knot class lasts 3 hours.', 'The knot class is on Fridays. It lasts 3 hours.', 'The puppet show takes 49 minutes.', 'The ferry ride starts at 14:30 and at 16:00.']) asks('Ferry ride', p(s), q, false);
    asks('Prohlídka mlýna', p('Přijďte 10 minut před začátkem.'), 'Jak dlouho trvá prohlídka?', false, '', 'cs'); expect(answer(page('Ferry ride', p('Come 10 minutes before the ferry ride.') + TAIL), BOTH[0]).text).toContain('it tells how long before or after, and not how long it is');
  });
  test('and is told by its own length, whatever else stands there', () => {
    for (const q of BOTH) { for (const s of ['The ferry ride lasts 95 minutes. Come 10 minutes before the ride.', 'Come 10 minutes before the ride. It lasts 95 minutes.', 'The evening ferry ride lasts 95 minutes and starts 10 minutes after the bell.']) asks('Ferry ride', p(s), q, true, '95 minutes'); asks('Ferry ride', p('The knot class lasts 3 hours.', 'The ferry ride lasts 95 minutes.'), q, true, '95 minutes'); asks('Harbour house', h('Ferry ride') + p('It lasts 95 minutes.'), q, true, '95 minutes'); }
    asks('Pottery course', p('The class lasts 2 hours.'), 'How long is the pottery course?', true, '2 hours'); asks('Heron path', p('The Heron path is 6 km long.', 'Come 10 minutes before the guided walk.'), 'How long is the Heron path?', true, '6 km'); asks('Kurz tkaní', p('Kurz tkaní trvá 90 minut.'), 'Jak dlouho trvá kurz tkaní?', true, '90 minut', 'cs');
  });
  test('a question of another kind keeps its answer', () => {
    for (const s of ['Delivery takes 3 days.', 'Standard shipping takes 3 days.', 'The express courier takes 3 days.']) asks('Delivery', p(s), 'How long does delivery take?', true, '3 days');
    asks('Ferry ride', p('Come 10 minutes before the ride.'), 'How long before the ride should I come?', true, '10 minutes'); for (const more of [SIDE, TAIL]) expect(answer(page('Ferry ride', p('Come 10 minutes before the ride.') + more), 'How early should I come?').text).toContain('10 minutes'); asks('Shop', p('You may return it up to 30 days after delivery.'), 'How long is the return period?', true, '30 days');
  });
  test('and in a question of two parts the other part keeps its own', () => {
    for (const s of ['The knot class lasts 3 hours.', 'Come 10 minutes before the ride.']) for (const more of [SIDE, TAIL]) { const r = answer(page('Ferry ride', p(s) + h('Prices') + p('The ferry ride costs 17 euros.') + more), 'How long is the ferry ride and what does it cost?'); expect(r.exit, r.text).toBe(3); expect(r.text).toContain('17 euros'); expect(r.units.map(u => u.state)[0]).not.toBe('full'); }
  });
});
