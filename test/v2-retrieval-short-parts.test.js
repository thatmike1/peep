// "what sections are there" on a page with a single heading or none. where nothing but a list of names stands right under the heading, the names
// are the parts and the heading alone says nothing. a heading with a text of its own is the answer, and a list that stands elsewhere is none of
// its parts. a list too long to be given whole says how much is left. every page is made up
import { expect, test } from 'bun:test';
import { fromHtml } from '../src/page.js';
import { answer } from '../src/reply.js';
import { read } from '../src/reader.js';

const p = t => `<p>${t}</p>`, h = t => `<h2>${t}</h2>`, ul = (...t) => `<ul>${t.map(x => `<li>${x}</li>`).join('')}</ul>`, links = (...t) => ul(...t.map((x, i) => `<a href="/${i}">${x}</a>`));
const page = (body, h1 = '<h1>Lantern workshop</h1>') => `<!doctype html><html lang="en"><head><title>Lantern workshop</title></head><body><main>${h1}${body}</main></body></html>`;
const ask = (body, q = 'What sections are there?', o, h1) => { const d = fromHtml(page(body, h1), { url: 'https://example.org/x' }); d.blocks.forEach((b, i) => { b.id = i; }); d.page = [...d.blocks]; d.data = []; d.media ||= []; d.size = 2000; return answer(d, q, o); };
const lines = r => r.text.split('\n').slice(1), NAMES = ['Cutting the glass', 'Bending the frame', 'Wicks and oil'];

test('a single heading right over a list of names is given with the names', () => {
  for (const list of [ul, links]) for (const after of ['', p('Printed on brown paper.')]) for (const q of ['What sections are there?', 'What topics does the booklet cover?']) {
    const r = ask(h('In this booklet') + list(...NAMES) + after, q); expect([r.exit, lines(r)]).toEqual([0, ['# In this booklet', ...NAMES.map(x => `- ${x}`)]]); }
});
test('a list of two names under a single heading', () => { const r = ask(h('In this booklet') + ul(...NAMES.slice(0, 2))); for (const x of NAMES.slice(0, 2)) expect(r.text).toContain(x); });
test('two names are given like three, and only where they are a list of their own right under the heading', () => {
  const two = NAMES.slice(0, 2), head = h('Evening classes');
  for (const list of [ul, links]) for (const after of ['', p('Printed on brown paper.')]) { const r = ask(h('In this booklet') + list(...two) + after); expect([r.exit, lines(r)]).toEqual([0, ['# In this booklet', ...two.map(x => `- ${x}`)]]); }
  for (const body of [head + p('We solder on Mondays from seven.') + ul(...two), ul(...two) + head + p('We solder on Mondays from seven.'), head + ul(two[0], 'Bring gloves, the glass is sharp.'), head + ul('Mondays from 7 to 9', 'Fridays from 6 to 8')]) { const r = ask(body); expect([r.exit, lines(r)]).toEqual([0, ['- Evening classes']]); }
});
test('a list too long to be given whole says how much is left', () => {
  const r = ask(h('In this booklet') + ul(...Array.from({ length: 45 }, (_, i) => `${NAMES[i % 3]}, part ${String.fromCharCode(97 + i % 26)}`))); expect(lines(r)).toHaveLength(42); expect(lines(r).at(-1)).toBe('[5 more in this list, --text prints all]');
});
const MANY = n => Array.from({ length: n }, (_, i) => `${NAMES[i % 3]}, part ${String.fromCharCode(97 + i / 26, 97 + i % 26)}`), shown = r => lines(r).filter(x => x.startsWith('- ')).length;
test('and so does one on a page without a heading', () => {
  for (const h1 of ['', undefined]) for (const [n, left] of [[40, 0], [41, 1], [60, 20]]) { const r = ask(ul(...MANY(n)), undefined, {}, h1); expect([n, r.exit, shown(r), lines(r).at(-1), r.units[0].cut]).toEqual([n, 0, 40, left ? `[${left} more in this list, --text prints all]` : `- ${MANY(40).at(-1)}`, left ? `${left} more in this list, --text prints all` : '']); }
});
test('the number is that of all entries that are not given, in several lists, between sentences and under a limit', () => {
  const L = MANY(60), said = 'The oven is lit at nine.', two = ask(ul(...L.slice(0, 30)) + p('Printed on brown paper.') + ul(...L.slice(30))), mixed = ask(ul(...L.slice(0, 10), said, ...L.slice(10, 50), said, ...L.slice(50)));
  expect([shown(two), lines(two).at(-1)]).toEqual([40, '[20 more entries, --text prints all]']); expect([shown(mixed), lines(mixed).at(-1)]).toEqual([40, '[22 more in this list, --text prints all]']);
  for (const head of ['', h('In this booklet')]) { const r = ask(head + ul(...L), undefined, { max: 200 }); expect(r.exit).toBe(3); expect(shown(r)).toBeLessThan(40); expect(r.text).toContain(`\n[${60 - shown(r)} more in this list, --text prints all]\n[PARTIAL: cut to 200 characters`); }
});
test('and --text has them all', async () => {
  for (const head of ['', h('In this booklet')]) { const r = await read({ view: 'text' }, { file: { status: 200, type: 'html', body: page(head + ul(...MANY(60))), via: 'file', url: 'file:///x.html' }, all: true }); expect([r.exit, MANY(60).filter(x => !r.text.includes(`- ${x}`))]).toEqual([0, []]); }
});
test('a heading that says something of its own stays the answer', () => {
  for (const body of [h('Evening classes') + p('We solder on Mondays from seven.'), h('Evening classes') + p('We solder on Mondays from seven.') + ul(...NAMES), ul(...NAMES) + h('Evening classes') + p('We solder on Mondays from seven.'), h('Evening classes') + ul('We solder on Mondays from seven.', 'Bring gloves, the glass is sharp.', 'Tea is included in the price.')]) {
    const r = ask(body); expect([r.exit, lines(r)]).toEqual([0, ['- Evening classes']]); }
});
test('two headings are the parts, whatever stands under them', () => { const r = ask(h('In this booklet') + ul(...NAMES) + h('Evening classes') + p('We solder on Mondays from seven.')); expect([r.exit, lines(r)]).toEqual([0, ['- In this booklet', '- Evening classes']]); });

// known to go wrong: a `todo` of the test runner, by name. WEB_READER_ALL_CASES=1 asks these like any other
const later = process.env.WEB_READER_ALL_CASES ? test : test.todo;
later('a list of a single name under a single heading [known failure: the bare heading is given as sure]', () => { expect(ask(h('In this booklet') + ul(NAMES[0])).text).toContain(NAMES[0]); });
later('a single heading over a sentence that names no part [known failure: the bare heading is given as sure]', () => { expect(ask(h('In this booklet') + p('Printed on brown paper.')).exit).not.toBe(0); });
