// every line of a page is known by its place in a list, and so is the heading over it. when some lines are left out for a question, or one is put on top,
// both have to stay true: a place that is off by one gives the line of a neighbour, or none at all. all pages here are invented
import { describe, expect, test } from 'bun:test';
import { fromHtml } from '../src/page.js';
import { answer } from '../src/reply.js';
import { answer as slowly } from '../src/answer.js';
import { arrange } from '../src/layers.js';
import { indexOf } from '../src/seek.js';

const page = (title, body, desc = '') => { const d = fromHtml(`<!doctype html><html lang="en"><head><title>${title}</title>${desc && `<meta name="description" content="${desc}">`}</head><body><main><h1>${title}</h1>${body}</main></body></html>`, { url: 'https://example.org/' }); d.blocks.forEach((b, i) => { b.id = i; }); d.page = [...d.blocks]; d.data = []; d.media ||= []; d.size = 2000; return d; };
const p = (...t) => t.map(x => `<p>${x}</p>`).join(''), h = (t, n = 2) => `<h${n}>${t}</h${n}>`, on = text => ({ kind: 'p', text, path: [], main: true }), PART = '<ul><li><a href="/timer">Kiln timer</a> in the list of all parts</li></ul>';
const over = B => new Map(indexOf({ title: '', blocks: B }).B.map(b => [b.text, b.up < 0 ? '' : B[b.up].kind === 'h' ? B[b.up].text : `no heading: ${B[b.up].text}`]));

describe('a line stays under its own heading', () => {
  const d = page('Kiln', h('Timer') + p('It rings.') + h('Panel', 3) + p('It has three keys.') + h('Log') + p('It holds ten firings.') + h('Paper', 3) + p('It is narrow.', 'It comes in rolls.')), was = over(d.blocks.map(b => ({ ...b })));
  test('whatever is left out, with none, one or two lines on top that stand under nothing', () => {
    for (const top of [0, 1, 2]) for (let gone = 0; gone < 1 << d.blocks.length + top; gone += 7) {
      const all = [...Array.from({ length: top }, (_, i) => on(`Top ${i}.`)), ...d.blocks.map(b => ({ ...b }))], kept = arrange(all, (b, i) => !(gone >> i & 1)), texts = new Set(kept.map(b => b.text)), now = over(kept);
      for (const [text, head] of now) if (!/^Top/.test(text)) expect([top, gone, text, head]).toEqual([top, gone, text, texts.has(was.get(text)) ? was.get(text) : '']); }
  });
  test('and when lines are put in between or on top', () => {
    const all = [on('Top.'), ...d.blocks.map(b => ({ ...b }))], said = (text, home) => ({ ...on(text), home, picture: 0 }), now = over(arrange(all, (b, i) => i > 0, new Map([[-1, [said('A photo of the yard.', -1)]], [3, [said('A photo of the bell.', 1)]]])));
    for (const [text, head] of now) if (was.has(text)) expect([text, head]).toEqual([text, was.get(text)]); expect(now.get('A photo of the bell.')).toBe('Timer');
  });
});
describe('a page with a line about itself, read without what belongs to something else', () => {
  const BODY = h('Setting up') + p('It stops a firing in the box.', 'The kiln timer panel takes every fan from the Fire menu.', 'The box counts the rule in the box.') + PART + h('Use', 3) + p('The log stops the lamp in the box.', 'A rule takes a bowl by its number. The box holds every firing with the red key.', 'A rule stops every rule from the Fire menu.') + h('Samples', 3) + p('The box opens every bowl at 900 degrees.') + h('Log') + p('The kiln timer takes a fan in the box.', 'A rule stops every door at 900 degrees.', 'The kiln timer panel prints every door by its number.');
  const ASKS = ['When does the kiln timer stop the lamp?', 'How do I use the lamp rule in the kiln timer?', 'What does the kiln timer do with a fan?', 'How does the kiln timer count a rule, and which menu has the fan?', 'What opens the bowl in the kiln timer?'];
  test('gives a reply to each question, with lines of the page and the headings they stand under', () => {
    for (const desc of ['', 'Handbook 3: Kiln firing']) for (const o of [{}, { more: true }]) for (const q of ASKS) {
      const d = page('Kiln firing', BODY, desc), r = answer(d, q, o); expect([0, 1, 3]).toContain(r.exit);
      for (const l of r.units.flatMap(u => u.passages.flatMap(x => x.lines))) if (l.id !== undefined) { const b = d.page[l.id]; expect(b.text).toContain(l.text.replace(/^… | …$/g, '').split(' … ')[0]); if (l.place) expect(l.place).toEqual(b.path); } }
  });
  test('the reader that puts that line on top leaves the list it was given alone', () => {
    const d = page('Kiln firing', BODY, 'Handbook 3: Kiln firing'), given = d.blocks, was = given.map(b => b.text); expect(d.desc).toBeTruthy(); slowly({ ...d }, ASKS[2]); expect(given.map(b => b.text)).toEqual(was);
  });
  test('the same questions in any order get the same replies', () => {
    const once = ASKS.map(q => answer(page('Kiln firing', BODY, 'Handbook 3: Kiln firing'), q).text), d = page('Kiln firing', BODY, 'Handbook 3: Kiln firing'); for (const k of [4, 2, 0, 3, 1, 0, 4]) expect(answer(d, ASKS[k]).text).toBe(once[k]);
  });
});
