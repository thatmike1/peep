// a chosen part of a page: exactly what the selector names, never more, and never a hidden part passed off as a shown one
import { test, expect, describe } from 'bun:test';
import { fromHtml } from '../src/page.js';
import { select, selector } from '../src/select.js';
import { apart, MODES } from './apart.js';

const H = '<title>Boats</title><style>.x{display:none}</style><nav><a href="/">Home</a></nav><main id=m class="a b"><h1>Boats</h1><section id=fees><h2>Fees</h2><table><tr><th>Boat<th>Price<tr class=r><td>Canoe<td>€12<tr class="r old"><td>Kayak<td>€9</table><p>Pay <span class=badge>New</span> here.<p class=x>Secret</section><div hidden><p class=note>Hidden note</p></div><aside class=ad><p>A canoe costs €5 elsewhere.</aside></main><ul><li>a<li class=k>b<li>c</ul>';
const pick = (keep, remove) => { const r = select(H, { keep: keep && selector(keep), remove: remove && selector(remove) }); return [r.count, fromHtml(r.html).blocks.map(b => (b.hidden ? '!' : '') + b.text)]; };
const from = read => (o, body = H, type = 'html') => read(o, { file: { status: 200, type, body, via: 'file', url: 'file:///boats.html' } }), q = 'How much does a canoe cost?';

test('what a selector takes', () => {
  for (const [keep, remove, count, text] of [['tr.r', , { kept: 2 }, ['Canoe | €12', 'Kayak | €9']], ['li.k', , { kept: 1 }, ['b']], ['main > section h2', , { kept: 1 }, ['Fees']], ['main > h2', , { kept: 0 }, []], ['[class~="b"] h2, li.k', , { kept: 2 }, ['Fees', 'b']], ['section, #fees h2', , { kept: 2 }, ['Fees', 'Boat | Price', 'Canoe | €12', 'Kayak | €9', 'Pay New here.', '!Secret']],
    ['.note', , { kept: 1 }, ['!Hidden note']], ['.x', , { kept: 1 }, ['!Secret']], ['#fees', '.badge, .old, .x', { kept: 1, removed: 3 }, ['Fees', 'Boat | Price', 'Canoe | €12', 'Pay here.']], [, 'main', { removed: 1 }, ['Home', 'a', 'b', 'c']], ['main', 'section, aside, div', { kept: 1, removed: 3 }, ['Boats']], ['.nope', , { kept: 0 }, []], ['a[href="/"]', , { kept: 1 }, ['Home']]]) expect([keep, remove, ...pick(keep, remove)]).toEqual([keep, remove, count, text]);
});
for (const mode of MODES) describe(mode.name, () => {
const get = from(apart(mode).read);
test('a selector that is not understood is refused', async () => { for (const s of ['a:hover', 'a:nth-child(x)', 'a:not(', 'a:not(b:hover)', 'a:contains(b)', '+ b', 'a ~', '', 'a >', '> a', '.', 'a,,b', '[x', 'p::before', 'a{}', '*|a', 'a>>b']) { expect([s, selector(s)]).toEqual([s, null]); if (s) expect([s, (await get({ question: q, keep: s })).exit]).toEqual([s, 64]); } for (const s of ['*', 'h1', '.a.b', 'x-y', 'a[b]', "a[b='c d'] > *", '#a .b,c']) expect([s, !!selector(s)]).toEqual([s, true]); });
test('nothing chosen is nothing read', async () => {
  for (const o of [{ question: q }, { view: 'text' }, { find: 'canoe' }, { view: 'links' }]) { const r = await get({ ...o, keep: '.nope' }); expect([o, r.exit, r.status, r.text.includes('€')], r.text).toEqual([o, 1, 'not_found', false]); }
  const r = await get({ question: q, keep: 'nav' }); expect([r.exit, r.text.includes('only what matches --keep nav was read')]).toEqual([1, true]); const n = await get({ question: q, remove: '.nope' }); expect([n.exit, n.text.includes('nothing matches --remove .nope')]).toEqual([0, true]);
});
test('a question and every view keep to it', async () => {
  const r = await get({ question: q, keep: '#fees' }); expect([r.exit, r.text.includes('€12'), r.text.includes('€5'), r.data.source.chosen]).toEqual([0, true, false, { keep: '#fees', kept: 1 }]); expect((await get({ question: 'What does a canoe cost elsewhere?', remove: '.ad' })).text).not.toContain('€5');
  expect((await get({ question: 'What does the note say?', keep: '.note' })).exit).not.toBe(0); const h = await get({ keep: '.x' }); expect([h.exit, h.text.includes('hidden on the page')]).toEqual([1, true]);
  const o = await get({ view: 'outline', keep: '#fees' }), id = o.data.headings[0].id; expect(o.data.headings.map(x => x.text)).toEqual(['Fees']); expect((await get({ section: id, keep: '#fees' })).text).toContain('Kayak'); expect((await get({ section: id })).exit).toBe(64); expect((await get({ section: id, keep: '#m' })).exit).toBe(64);
  const cut = await get({ view: 'text', keep: '#fees', limit: 200 }, H.replace('Pay ', 'word '.repeat(200))); expect([cut.exit, cut.text.includes("--keep '#fees' --from")]).toEqual([3, true]);
});
test('only html has elements, and a cut page stays cut', async () => { expect((await get({ question: q, keep: 'p' }, '{"a":1}', 'text')).exit).toBe(64); expect((await get({ question: q, keep: 'p' }, 'A canoe costs €12.', 'text')).exit).toBe(64); const c = '<h1>A</h1><p class=k>A canoe costs €12.</p><p>A kayak costs'; for (const k of ['.k', 'p', '.nope']) expect([k, (await get({ view: 'text', keep: k }, c)).exit]).toEqual([k, 3]); });
});
test('no tag soup takes the rest of the page along', () => { for (const s of ['<ul><li class=k>b<li>c', '<table><tr><td class=k>b<td>c', '<dl><dt class=k>b<dd>c', '<p class=k>b<p>c', '<p class=k>b<div>c</div>', '<div><b class=k>b</b>c</div>', '<table><tr class=k><td>b<tr><td>c', '<ul><li class=k>b</ul>c']) { const t = fromHtml(select(s, { keep: selector('.k') }).html).blocks.map(b => b.text).join(' '); expect([s, t]).toEqual([s, 'b']); const u = fromHtml(select(s, { remove: selector('.k') }).html).blocks.map(b => b.text).join(' '); expect([s, u]).toEqual([s, 'c']); } });
