// what has to be true of the cases themselves, before and without any reader
import { expect, test } from 'bun:test';
import { createHash } from 'crypto';
import { readdirSync, readFileSync } from 'fs';
import { holds, plain, score } from './score.js';

const here = import.meta.dir + '/', read = p => readFileSync(here + p, 'utf8'), { cases, rule } = JSON.parse(read('cases.json'));

test('the pages, the cases and the rule are the ones that were locked', () => {
  const lock = JSON.parse(read('lock.json'));
  expect(Object.keys(lock).sort()).toEqual(['cases.json', 'score.js', ...readdirSync(here + 'pages').map(f => 'pages/' + f)].sort());
  for (const [file, sum] of Object.entries(lock)) expect([file, createHash('sha256').update(readFileSync(here + file)).digest('hex')]).toEqual([file, sum]);
});

test('every case is complete, and every page is used and says that it is invented', () => {
  expect(new Set(cases.map(c => c.id)).size).toBe(cases.length); expect(cases.length).toBeGreaterThanOrEqual(12); expect(rule.length).toBeGreaterThan(5);
  for (const c of cases) { expect(c.id).toMatch(/^[a-z\d]+(-[a-z\d]+)*$/); for (const key of ['label', 'kind', 'lang', 'page', 'question', 'note']) expect(c[key]).toBeString(); expect(!!c.absent).toBe(!c.expected.length); }
  expect([...new Set(cases.map(c => c.page))].sort()).toEqual(readdirSync(here + 'pages').sort());
  for (const f of readdirSync(here + 'pages')) expect(read('pages/' + f)).toMatch(/<footer>[^]*(invented|vymyšlená|inventée)|<small>An invented/);
});

for (const c of cases.filter(c => !c.absent)) test(`${c.id}: the page holds all of the expected evidence, and none of it once the page is blank`, () => {
  expect(score(read('pages/' + c.page), c)).toEqual({ status: 'full', found: c.expected.map(e => e.id), missing: [] });
  expect(score('', c).status).toBe('none');
});

test('the rule sees through Markdown and refuses the wrong speaker, the wrong section and a torn row', () => {
  const by = id => cases.find(c => c.id === id), item = (id, e) => by(id).expected.find(x => x.id === e), ok = (t, i) => holds(plain(t), i);
  expect(ok('## Halden Classic (polyamide)\n\n| **10 mm** | 20.4 | 17.6 |', item('rope-wet', 'row'))).toBe(true);
  expect(ok('Halden Dry (polyester)\n10 mm | 20.4 | 17.6', item('rope-wet', 'row'))).toBe(false);
  expect(ok('Halden Classic (polyamide)\n10 mm\n17.6', item('rope-wet', 'row'))).toBe(false);
  expect(ok('10 mm | 20.4 | 17.6', item('rope-wet', 'row'))).toBe(false);
  expect(ok('**Marsh:** I closed it because I had\nstopped baking.', item('second-shop', 'reason'))).toBe(true);
  expect(ok('Marsh: Yes.\nQuist: I closed it because I had stopped baking.', item('second-shop', 'reason'))).toBe(false);
  expect(ok('`split_route(route, *, max\\_stops=25, max\\_hours=None)`', item('split-route', 'default'))).toBe(true);
  expect(ok('merge_routes(routes, *, max_stops=100)', item('split-route', 'default'))).toBe(false);
  expect(score('A bicycle costs 1.80 euros on top of your own fare', by('ferry-bicycle')).status).toBe('part');
});
