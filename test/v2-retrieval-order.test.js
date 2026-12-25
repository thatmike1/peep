// the latest, the oldest and the one by its number: what a page lists by version or by day, put in order
import { test, expect } from 'bun:test';
import { fromHtml } from '../src/page.js';
import { indexOf } from '../src/seek.js';
import { answer } from '../src/reply.js';
import { ordered, wanted, dayIn } from '../src/order.js';

const page = (title, body) => { const d = fromHtml(`<!doctype html><html lang="en"><head><title>${title}</title></head><body><main><h1>${title}</h1>${body}</main></body></html>`, { url: 'https://example.org/x' }); d.blocks.forEach((b, i) => b.id = i); d.page = [...d.blocks]; d.data = []; d.site = ''; d.size = d.blocks.reduce((a, b) => a + b.text.length, 0); return d; };
const p = t => `<p>${t}</p>`, h = (t, n = 2) => `<h${n}>${t}</h${n}>`, table = (head, ...rows) => `<table><tr>${head.map(c => `<th>${c}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;
const first = (d, q) => { const r = ordered(indexOf(d), q); return r?.at ? r.at.map(i => d.blocks[i].text) : r; };

// not in the order of the page: a fix for the old line came out after the new one
const LOG = page('Tern changelog', p('Tern keeps a list of its releases here.') + h('Unreleased') + p('A new reader is on its way.') + h('v2.9.4 - 2024-06-20') + p('Backports the fix of the lock file to the old line.') + h('v3.1.0 - 2024-06-02') + p('Adds the watch command.') + p('Drops support for Lua 5.1.') + h('v3.0.0 - 2024-03-11') + p('Rewrites the parser.') + h('v2.10.0 - 2023-11-05') + p('Adds colours.') + h('v2.9.3 - 2023-08-01') + p('Fixes a crash with an empty file.'));
const LINES = page('Heron support', p('Each line of Heron is supported for two years.') + table(['Version', 'Codename', 'Released', 'Status', 'End of support'], ['v9', 'Moss', '3 Nov 2026', 'Alpha', '1 Nov 2028'], ['v8', 'Fern', '4 May 2026', 'LTS', '1 May 2029'], ['v7', 'Reed', '2 Nov 2025', 'Ended', '1 Jun 2026'], ['v6', 'Sage', '5 May 2025', 'LTS', '1 May 2028']));
const NEWS = page('Harbour news', h('Slipway closed for repairs') + p('12 March 2026') + p('The slipway is closed until the end of the month.') + h('New crane arrives') + p('2 April 2026') + p('It lifts up to 40 tons.') + h('Winter rates announced') + p('9 October 2025') + p('A berth is €300 for the season.'));

test('the day a text names', () => { const D = (y, m, d) => Date.UTC(y, m - 1, d); for (const [t, want] of [['2024-06-02 (3.1)', D(2024, 6, 2)], ['Released 2 June 2024', D(2024, 6, 2)], ['June 2nd, 2024', D(2024, 6, 2)], ['2. 6. 2024', D(2024, 6, 2)], ['2. června 2024', D(2024, 6, 2)], ['Oct, 2028', D(2028, 10, 1)], ['version 3.1', null], ['Room 2024', null], ['2024-13-45', null]]) expect([t, dayIn(t).at]).toEqual([t, want]); });
test('which questions ask for an order', () => {
  for (const q of ['What is the latest release?', 'What is the last version for Lua 5.1?', 'Which branch is the oldest?', 'the current version', 'Jaká je nejnovější verze?']) expect([q, !!wanted(q)]).toEqual([q, true]);
  for (const q of ['When was it last updated?', 'When is the last entry?', 'How do I update to the latest version?', 'Why was the latest release delayed?', 'How do I change to 3.0?', 'Who is the current president?', 'What must I do first?', 'When do I have to be there at the latest?', 'How long does the last step take?', 'What changed between 3.0 and 3.1?', 'Is it €3.50?']) expect([q, wanted(q)]).toEqual([q, null]);
});
test('the latest is the latest, wherever it stands on the page', () => {
  expect(first(LINES, 'What is the latest version?')).toEqual(['v8 | Fern | 4 May 2026 | LTS | 1 May 2029']); expect(first(LINES, 'What is the newest alpha version?')).toEqual(['v9 | Moss | 3 Nov 2026 | Alpha | 1 Nov 2028']); expect(first(LINES, 'What is the oldest LTS version?')).toEqual(['v6 | Sage | 5 May 2025 | LTS | 1 May 2028']);
  expect(first(NEWS, 'What is the latest post?')).toEqual(['New crane arrives']); expect(first(NEWS, 'latest news')).toEqual(['New crane arrives']); expect(first(NEWS, 'What is the oldest article?')).toEqual(['Winter rates announced']); expect(first(LOG, 'How far is it, 3.5 km?')).toBe(null); expect(first(LOG, 'What was the latest release in 2023?')).toEqual(['v2.10.0 - 2023-11-05']);
  const r = answer(LINES, 'What is the latest LTS version?'); expect(r.exit).toBe(0); expect(r.text).toContain('v8 | Fern'); expect(r.text).toContain('Version | Codename'); expect(r.text).not.toContain('v6 | Sage');
});
test('where the day and the number point at two, both are shown and told apart', () => { expect(first(LOG, 'What is the latest release?')).toEqual(['v2.9.4 - 2024-06-20', 'v3.1.0 - 2024-06-02']); const r = answer(LOG, 'What is the latest release?'); expect(r.text).toMatch(/by day it is “v2\.9\.4.*by number “v3\.1\.0/); expect(r.text).toContain('watch command'); });
test('what is new in it is its section, and an older one is asked for by its number', () => {
  const r = answer(NEWS, 'What is new in the latest post?'); expect(r.exit).toBe(0); expect(r.text).toContain('40 tons'); expect(r.text).not.toContain('€300');
  for (const [q, yes, no] of [['When was version 3.0.0 released?', '2024-03-11', '2024-06-02'], ['What changed in 3.1.0?', 'Lua 5.1', 'colours'], ['When did 2.10 come out?', '2023-11-05', '2.9.3']]) { const a = answer(LOG, q); expect([q, a.exit]).toEqual([q, 0]); expect(a.text).toContain(yes); expect(a.text).not.toContain(no); }
  const c = answer(LINES, 'What is the codename of v7?'); expect(c.exit).toBe(0); expect(c.text).toContain('Reed'); expect(c.text).not.toContain('Sage');
});
test('with little room the one that was asked for is still the whole answer', () => { const r = answer(LOG, 'When was version 3.1.0 released?', { max: 60 }); expect(r.exit).toBe(0); expect(r.text).toContain('v3.1.0 - 2024-06-02'); expect(answer(LOG, 'What changed in 3.1.0?', { max: 40 }).exit).toBe(3); });
test('a version the page does not list is not made up, nor one it lists for something else', () => {
  expect(first(LOG, 'When was version 4.0.0 released?')).toBe(null); expect(answer(LOG, 'When was version 4.0.0 released?').exit).not.toBe(0); expect(first(LOG, 'Does 3.0.0 run on Windows?')).toBe(null); expect(answer(LOG, 'Does 3.0.0 run on Windows?').exit).not.toBe(0); expect(first(LINES, 'What does v7 cost?')).toBe(null); for (const q of ['Should I use the latest version?', 'Who made the latest release?']) { expect(Array.isArray(first(LOG, q))).toBe(false); expect(answer(LOG, q).exit).not.toBe(0); } expect(answer(LINES, 'Who released the latest version?').exit).not.toBe(0);
  const r = answer(LINES, 'What is the latest version for Windows?'); expect(r.exit).not.toBe(0); expect(answer(LOG, 'What is the last release that supports Lua 5.1?').exit).not.toBe(0);
});
test('numbered chapters, prices and lists of something else are no releases', () => {
  const book = page('Manual', p('This is the manual of version 5.2.') + h('4.1.1 Installing') + p('Unpack it.') + h('4.1.2 Starting') + p('Run it.') + h('4.1.3 Stopping') + p('Press q.')); expect(first(book, 'What is the latest version?')).toBe(null);
  const mixed = page('Pellet', p('Version 5.2.1 is the current release.') + h('News') + '<ul><li>3 May 2026: we moved to a new office</li><li>1 April 2026: a talk in Oslo</li><li>2 March 2026: new shirts</li></ul>'); expect(first(mixed, 'What is the latest version?')).toBe(null); expect(answer(mixed, 'What is the latest version?').text).toContain('5.2.1');
});
