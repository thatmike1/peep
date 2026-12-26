// "what sections are there" on a page with a single heading. where nothing but a list of names stands right under it, the names are the parts and
// the heading alone says nothing. a heading with a text of its own is the answer, and a list that stands elsewhere is none of its parts. every
// page is made up
import { expect, test } from 'bun:test';
import { fromHtml } from '../src/page.js';
import { answer } from '../src/reply.js';

const p = t => `<p>${t}</p>`, h = t => `<h2>${t}</h2>`, ul = (...t) => `<ul>${t.map(x => `<li>${x}</li>`).join('')}</ul>`, links = (...t) => ul(...t.map((x, i) => `<a href="/${i}">${x}</a>`));
const ask = (body, q = 'What sections are there?') => { const d = fromHtml(`<!doctype html><html lang="en"><head><title>Lantern workshop</title></head><body><main><h1>Lantern workshop</h1>${body}</main></body></html>`, { url: 'https://example.org/x' }); d.blocks.forEach((b, i) => { b.id = i; }); d.page = [...d.blocks]; d.data = []; d.media ||= []; d.size = 2000; return answer(d, q); };
const lines = r => r.text.split('\n').slice(1), NAMES = ['Cutting the glass', 'Bending the frame', 'Wicks and oil'];

test('a single heading right over a list of names is given with the names', () => {
  for (const list of [ul, links]) for (const after of ['', p('Printed on brown paper.')]) for (const q of ['What sections are there?', 'What topics does the booklet cover?']) {
    const r = ask(h('In this booklet') + list(...NAMES) + after, q); expect([r.exit, lines(r)]).toEqual([0, ['# In this booklet', ...NAMES.map(x => `- ${x}`)]]); }
});
test('a list too long to be given whole says how much is left', () => {
  const r = ask(h('In this booklet') + ul(...Array.from({ length: 45 }, (_, i) => `${NAMES[i % 3]}, part ${String.fromCharCode(97 + i % 26)}`))); expect(lines(r)).toHaveLength(42); expect(lines(r).at(-1)).toBe('[5 more in this list, --text prints all]');
});
test('a heading that says something of its own stays the answer', () => {
  for (const body of [h('Evening classes') + p('We solder on Mondays from seven.'), h('Evening classes') + p('We solder on Mondays from seven.') + ul(...NAMES), ul(...NAMES) + h('Evening classes') + p('We solder on Mondays from seven.'), h('Evening classes') + ul('We solder on Mondays from seven.', 'Bring gloves, the glass is sharp.', 'Tea is included in the price.')]) {
    const r = ask(body); expect([r.exit, lines(r)]).toEqual([0, ['- Evening classes']]); }
});
test('two headings are the parts, whatever stands under them', () => { const r = ask(h('In this booklet') + ul(...NAMES) + h('Evening classes') + p('We solder on Mondays from seven.')); expect([r.exit, lines(r)]).toEqual([0, ['- In this booklet', '- Evening classes']]); });

// known to go wrong: a `todo` of the test runner, by name. WEB_READER_ALL_CASES=1 asks these like any other
const later = process.env.WEB_READER_ALL_CASES ? test : test.todo;
later('a list of two names under a single heading [known failure: the bare heading is given as sure]', () => { const r = ask(h('In this booklet') + ul(...NAMES.slice(0, 2))); for (const x of NAMES.slice(0, 2)) expect(r.text).toContain(x); });
later('a single heading over a sentence that names no part [known failure: the bare heading is given as sure]', () => { expect(ask(h('In this booklet') + p('Printed on brown paper.')).exit).not.toBe(0); });
