// "how long is it, and what does it cost": the second part is asked of the thing that the first one names. a price, a length of time or a weight that the page gives of another
// thing is shown and is not its answer, and each part that is answered stays so. every page is made up
import { describe, expect, test } from 'bun:test';
import { fromHtml } from '../src/page.js';
import { answer } from '../src/reply.js';
import { ofElse } from '../src/asked.js';
import { indexOf } from '../src/seek.js';

const page = (title, body, lang = 'en') => { const d = fromHtml(`<!doctype html><html lang="${lang}"><head><title>${title}</title></head><body><main><h1>${title}</h1>${body}</main></body></html>`, { url: 'https://example.org/x' }); d.blocks.forEach((b, i) => { b.id = i; }); d.page = [...d.blocks]; d.data = []; d.media ||= []; d.size = 2000; return d; };
const p = (...t) => t.map(x => `<p>${x}</p>`).join(''), h = t => `<h2>${t}</h2>`, table = (...rows) => `<table>${rows.map((r, k) => `<tr>${r.map(x => k ? `<td>${x}</td>` : `<th>${x}</th>`).join('')}</tr>`).join('')}</table>`;
// each page is asked as it is, and with a long tail that puts it before the other reader
const TAIL = h('Benches') + p(...Array.from({ length: 42 }, (_, i) => `Bench number ${i + 1} stands by the pond and was painted last year.`)), given = u => u.passages.flatMap(g => g.lines).filter(l => l.role === 'answer').map(l => l.text).join('\n');
// `want` has for each part what its answer says, or false where the page has no answer to it. then it is unsure, its reason is said and no line is given for the answer
const parts = (title, body, question, want, lang) => { for (const more of ['', TAIL]) { const r = answer(page(title, body + more, lang), question), got = r.units.map((u, k) => u.state === 'full' ? want[k] && given(u).includes(want[k]) ? want[k] : given(u) || true : given(u) ? 'unsure, with an answer' : false); expect({ question, long: !!more, got, exit: r.exit, text: r.text }).toEqual({ question, long: !!more, got: want, exit: want.every(Boolean) ? 0 : 3, text: r.text }); } };

describe('a part that asks of "it"', () => {
  const RIDE = 'The ferry ride lasts 95 minutes and ends at the old pier.', Q = 'How long is the ferry ride and what does it cost?';
  test('is not answered by the price of something else, on a page of that name or of another one', () => {
    for (const title of ['Ferry ride', 'Harbour house']) for (const other of ['The knot class costs 31 euros.', 'The price of the knot class is 31 euros.', 'The knot class is on Fridays. It costs 31 euros.']) parts(title, p(RIDE) + h('Prices') + p(other), Q, ['95 minutes', false]);
    const r = answer(page('Ferry ride', p(RIDE) + h('Prices') + p('The knot class costs 31 euros.')), Q); expect(r.text).toContain('it tells what “knot class” costs'); expect(r.text).toContain('The knot class costs 31 euros.');
  });
  test('and is answered by its own, however many others there are', () => {
    parts('Ferry ride', p(RIDE) + h('Prices') + p('The ferry ride costs 17 euros. The knot class costs 31 euros.'), Q, ['95 minutes', '17 euros']); parts('Harbour house', p(RIDE) + h('Prices') + p('The knot class costs 31 euros.', 'The ferry ride costs 17 euros.'), Q, ['95 minutes', '17 euros']);
    parts('Harbour house', p('The ferry ride lasts 95 minutes and costs 17 euros. The knot class costs 31 euros.'), Q, ['95 minutes', '17 euros']); parts('Ferry ride', p(RIDE) + h('Prices') + p('Tickets cost 17 euros.'), Q, ['95 minutes', '17 euros']);
    parts('Harbour house', p(RIDE) + h('Prices') + table(['Trip', 'Price'], ['Ferry ride', '17 euros'], ['Knot class', '31 euros']), Q, ['95 minutes', '17 euros']);
  });
  test('the same for how long it is and how much it weighs, and with the parts the other way round', () => {
    const PRICE = h('Prices') + p('The ferry ride costs 17 euros.'); parts('Ferry ride', p('The knot class lasts 3 hours.') + PRICE, 'What does the ferry ride cost and how long does it last?', ['17 euros', false]); parts('Ferry ride', p(RIDE) + PRICE, 'What does the ferry ride cost and how long does it last?', ['17 euros', '95 minutes']);
    parts('Wool mill', p('The wool mill was built in 1874.') + h('Inside') + p('The great wheel weighs 11 tonnes.'), 'When was the wool mill built and how much does it weigh?', ['1874', false]);
  });
  test('a part that names another thing itself is answered by that one', () => {
    parts('Ferry ride', p(RIDE) + h('Prices') + p('The knot class costs 31 euros.'), 'How long is the ferry ride and what does the knot class cost?', ['95 minutes', '31 euros']); parts('Heron path', p('The Heron path is 6 km long.') + h('Fees') + p('Parking costs 5 euros a day.'), 'How long is the Heron path and what does it cost to park?', ['6 km', '5 euros']);
    parts('Heron path', p('The Heron path is 6 km long.') + h('Fees') + p('Parking costs 5 euros a day.'), 'How long is the Heron path and what does it cost?', ['6 km', false]);
  });
  test('in czech it may have no word for it at all', () => {
    const KURZ = p('Kurz tkaní trvá 90 minut.') + h('Ceny'), QC = 'Jak dlouho trvá kurz tkaní a kolik stojí?'; parts('Kurz tkaní', KURZ + p('Pronájem stavu stojí 400 Kč.'), QC, ['90 minut', false], 'cs'); parts('Kurz tkaní', KURZ + p('Kurz tkaní stojí 250 Kč. Pronájem stavu stojí 400 Kč.'), QC, ['90 minut', '250 Kč'], 'cs');
  });
  test('one line at a time: whose price it is', () => {
    const of = (part, line) => { const ix = indexOf(page('Harbour house', h('Prices') + p(line))); return ofElse(ix, `How long is the ferry ride and ${part}`, part, [ix.B.findIndex(b => b.kind === 'p')]); };
    for (const line of ['The evening ferry ride costs 17 euros.', 'The ride crosses two locks, passes the mill and costs 17 euros.', 'It costs 17 euros.', 'A ticket is 17 euros.', 'Adults pay 17 euros.', '17 euros a head.', 'For groups the price is 90 euros.']) expect([line, of('what does it cost?', line)]).toEqual([line, '']);
    for (const [line, name] of [['The ferry captain costs 50 euros.', 'ferry captain'], ['Parking costs 5 euros.', 'parking'], ['The knot class is on Fridays. It costs 31 euros.', 'knot class'], ['The cost of the knot class is 31 euros.', 'knot class']]) expect([line, of('what does it cost?', line)]).toEqual([line, name]);
    expect(of('when does it start?', 'The knot class starts at 9:30.')).toBe('');
  });
});

describe('how long a thing is, told by how long it lasts', () => {
  const one = (title, line, exit, tails = ['', TAIL]) => { for (const tail of tails) { const r = answer(page(title, p(line) + h('Getting here') + p('Tram 4 stops outside.') + tail), 'How long is the mine walk?'); expect({ line, exit: exit.includes(r.exit), text: r.text }).toEqual({ line, exit: true, text: r.text }); if (exit[0] === 0) expect(r.text).toContain(line); } };
  test('is an answer on a page of that name as well as on any other', () => { for (const title of ['Mine walk', 'Harbour house']) for (const line of ['The mine walk lasts 50 minutes and ends at the gate.', 'The mine walk takes about 50 minutes.', 'The mine walk runs for 2 hours and crosses the old, wide bridge.']) one(title, line, [0]); one('Mine walk', 'The mine walk is 3 km long and takes 50 minutes.', [0]); });
  test('and what is told of something else, or tells something else, is none', () => { for (const line of ['The boat trip lasts 2 hours.', 'The mine walk ends 50 minutes before closing time.', 'The mine walk took 7 years to build.', 'The mine walk lasts 20 years with good care.', 'Come 10 minutes before the mine walk.']) one('Mine walk', line, [1, 3], ['']); });
  test('and a price is no length of time, in a row as little as in a sentence', () => {
    const rows = table(['Trip', 'Price'], ['Mine walk', '17 euros'], ['Boat trip', '31 euros']), ask = body => answer(page('Harbour house', body), 'How long is the mine walk?'); expect(ask(rows).exit).not.toBe(0); expect(ask(p('The mine walk costs 17 euros.')).exit).not.toBe(0);
    const r = ask(p('The mine walk lasts 50 minutes and ends at the gate.') + h('Prices') + rows); expect(r.exit, r.text).toBe(0); expect(r.text).toContain('50 minutes'); const both = ask(table(['Trip', 'Price', 'Length'], ['Mine walk', '17 euros', '50 minutes'])); expect(both.exit, both.text).toBe(0);
  });
});
