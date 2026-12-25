// the history of a project through the real command: read, find again without a network, and tell what is old, what changed and what failed.
// every page is invented and served by this file
import { describe, expect, setDefaultTimeout, test } from 'bun:test';
import { existsSync, readdirSync } from 'fs';
import { kit, page } from './v2-history-kit.js';
setDefaultTimeout(40e3);
const K = kit(), { base, paths, log, home, peep, back } = K, P = ['--project', 'camping'];
const FEES = (tent = 9, more = '') => page('Fees', `<nav><a href="/">Home</a> <a href="/dogs">Dogs</a></nav><main><h1>Fees</h1><h2 id=camp>Camping</h2><p>A tent costs ${tent} euros per night.</p><p>Showers are <a href="/showers">included</a>.</p>${more}<h2>Boats</h2><table><tr><th>Boat</th><th>Price per day</th></tr><tr><td>Canoe</td><td>15 euros</td></tr><tr><td>Kayak</td><td>12 euros</td></tr></table></main>`);
paths['/fees'] = FEES(); paths['/showers'] = page('Showers', '<main><h1>Showers</h1><p>The showers are open from 7:00 to 22:00. See the <a href="/fees">fees</a>.</p></main>');
const refIn = r => /^\[.*cite ([a-z\d]{10}:\d+)/m.exec(r.out)?.[1];

describe('read, and find it again', () => {
  test('two pages are kept, and a new process finds the words without a network and names page, place, time and version', async () => {
    const at = home(), a = await peep([base + '/fees', 'How much does a tent cost?', ...P], at), b = await peep([base + '/showers', 'When are the showers open?', ...P], at); expect([a.exit, b.exit]).toEqual([0, 0]); expect(a.out).toContain('A tent costs 9 euros per night.'); const ref = refIn(a); expect(ref).toBeTruthy(); const n = log.length;
    const c = await peep(['cite', ref, ...P, '--json'], at, { offline: true }), j = c.json; expect(c.tried).toEqual(['on']); expect([c.exit, j.status, j.quote, j.url, j.path, j.version.n, j.evidence.state, j.evidence.stale, j.offline]).toEqual([0, 'ok', 'A tent costs 9 euros per night.', base + '/fees#camp', ['Fees', 'Camping'], 1, 'seen', false, true]); expect(Date.now() - Date.parse(j.version.read)).toBeLessThan(60e3);
    const r = await peep(['recall', 'price', 'canoe', ...P, '--json'], at, { offline: true }); expect(r.tried).toEqual(['on']); expect([r.exit, r.json.matches.length, r.json.matches[0].text, r.json.matches[0].columns]).toEqual([0, 1, 'Canoe | 15 euros', 'Boat | Price per day']);
    const t = await peep(['recall', 'tent', ...P], at, { offline: true }); expect(t.out).toContain('> A tent costs 9 euros per night.'); expect(t.out).toContain('Nothing was fetched'); expect(log.length).toBe(n);
    const h = (await peep(['history', base + '/fees', ...P, '--json'], at, { offline: true })).json; expect([h.pages[0].links.kept.map(l => l.url), h.pages[0].linked_from.map(l => l.url)]).toEqual([[base + '/showers'], [base + '/showers']]);
  });
  test('the ids that a read printed can be cited too, and a passage with what stands around it', async () => {
    const at = home(), a = await peep([base + '/fees', '--find', 'Kayak', ...P, '--json'], at), id = a.json.matches[0].id, c = await peep(['cite', id, ...P, '--json', '--more'], at, { offline: true }); expect([c.exit, c.json.quote]).toEqual([0, 'Kayak | 12 euros']); expect(c.json.context.map(x => x.text)).toContain('Canoe | 15 euros'); expect((await peep(['cite', 'zzzzz:3', ...P], at)).exit).toBe(1);
  });
  test('without the word nothing is kept, and reading is what it was', async () => {
    const at = home(), plain = await peep([base + '/fees', 'How much does a tent cost?'], at); expect(plain.out).not.toContain('project'); expect(existsSync(at + '/projects')).toBe(false); expect(readdirSync(at)).toEqual(['pages']);
    const r = await peep(['recall', 'tent', ...P], at); expect([r.exit, existsSync(at + '/projects')]).toEqual([1, false]); expect((await peep(['recall', 'tent'], at)).exit).toBe(64); expect((await peep([base + '/fees', 'x', '--project'], at)).exit).toBe(64); expect((await peep([base + '/fees', 'x', '--project', '../up'], at)).exit).toBe(64);
  });
  test('words that are not all there are told as that, and a word that is in no page is not found', async () => {
    const at = home(); await peep([base + '/fees', '--text', ...P], at); const half = await peep(['recall', 'tent zeppelin', ...P, '--json'], at); expect([half.exit, half.json.matches[0].lacks]).toEqual([3, ['zeppelin']]); expect((await peep(['recall', 'zeppelin', ...P], at)).exit).toBe(1); expect((await peep(['recall', '"tent costs 9"', ...P], at)).exit).toBe(0); expect((await peep(['recall', '"costs tent"', ...P], at)).exit).toBe(1);
    // what a search engine would take for its own language are only words
    for (const odd of ['tent" OR text:*', 'NEAR(tent costs)', 'text: tent*', '-- ; DROP TABLE page']) expect([odd, [0, 1, 3].includes((await peep(['recall', odd, ...P], at)).exit)]).toEqual([odd, true]);
  });
});

describe('what it says of time', () => {
  test('the same page again is no new version, old evidence is called stale, and a new read makes it good again', async () => {
    const at = home(), ref = refIn(await peep([base + '/fees', 'How much does a tent cost?', ...P], at)); await peep([base + '/fees', 'How much does a tent cost?', ...P, '--fresh'], at); await peep([base + '/fees', '--outline', ...P], at); expect((await peep(['history', base + '/fees', ...P, '--json'], at)).json.pages[0].versions.length).toBe(1);
    back(at, 'camping', 3); const old = await peep(['cite', ref, ...P, '--json'], at, { offline: true }); expect([old.exit, old.json.status, old.json.evidence.state, old.json.evidence.stale]).toEqual([3, 'uncertain', 'seen', true]); expect((await peep(['recall', 'tent', ...P], at)).out).toContain('STALE: last seen 3 days ago');
    const c = await peep(['changes', base + '/fees', ...P, '--json'], at); expect([c.exit, c.json.offline, c.json.changed_since_last_read, c.json.changed]).toEqual([0, false, false, []]); const now = await peep(['cite', ref, ...P, '--json'], at); expect([now.exit, now.json.evidence.stale, now.json.version.n]).toEqual([0, false, 1]); expect(Date.parse(now.json.version.same_until) - Date.parse(now.json.version.read)).toBeGreaterThan(2.9 * 864e5);
  });
  test('a changed page: the old words stay, are told as gone, and point to what stands there now', async () => {
    const at = home(), ref = refIn(await peep([base + '/fees', 'How much does a tent cost?', ...P], at)); paths['/fees'] = FEES(12, '<p>Dogs are free.</p>');
    try { const c = await peep(['changes', base + '/fees', ...P, '--json'], at), j = c.json; expect([c.exit, j.changed.length, j.changed[0].from.text, j.changed[0].to.text, j.changed[0].numbers, j.added.map(x => x.text), j.removed]).toEqual([0, 1, 'A tent costs 9 euros per night.', 'A tent costs 12 euros per night.', [['9', '12']], ['Dogs are free.'], []]);
      const o = await peep(['cite', ref, ...P, '--json'], at, { offline: true }); expect([o.exit, o.json.quote, o.json.evidence.state, o.json.now_there.text]).toEqual([3, 'A tent costs 9 euros per night.', 'gone', 'A tent costs 12 euros per night.']); const r = (await peep(['recall', 'tent costs', ...P, '--json'], at)).json; expect(r.matches.map(m => [m.text.match(/\d+/)[0], m.evidence.state])).toEqual([['12', 'seen'], ['9', 'gone']]);
      const n = log.length, off = await peep(['changes', base + '/fees', ...P, '--offline'], at, { offline: true }); expect(off.tried).toEqual(['on']); expect(off.out).toContain('the site was not asked'); expect(off.out).toContain('9 → 12'); expect(log.length).toBe(n);
      const again = (await peep(['changes', base + '/fees', ...P], at)).out; expect(again).toContain('no change since the last read'); expect(again).toContain('9 → 12'); } finally { paths['/fees'] = FEES(); }
  });
  test('links that changed places and a counter that went on are no news, and a price in the same line of a table is', async () => {
    const at = home(), L = ['Home', 'Prices', 'About us', 'Contact'], shop = (links, views, price) => page('Shop', `<main><ul>${links.map(l => `<li><a href="/${l}">${l}</a></li>`).join('')}</ul><h1>Shop</h1><p>${views} views</p><p>Posted ${views % 50} minutes ago by Bo</p><table><tr><th>Boat</th><th>Price</th></tr>${[1, 2, 3, 4].map(i => `<tr><td>Boat ${i}</td><td>${i === 3 ? price : i * 10} euros</td></tr>`).join('')}</table><p>Each boat comes with two paddles, a map of the river and a dry bag for your things.</p></main>`); paths['/shop'] = shop(L, 1204, 30); await peep([base + '/shop', '--text', ...P], at);
    paths['/shop'] = shop([...L].reverse(), 1391, 30); const same = (await peep(['changes', base + '/shop', ...P, '--json'], at)).json; expect([same.exit, same.changed, same.added, same.removed, same.small.counters.length, same.small.moved > 0]).toEqual([0, [], [], [], 2, true]); expect((await peep(['changes', base + '/shop', ...P], at)).out).toContain('nothing of meaning changed');
    paths['/shop'] = shop(L, 1400, 35); const news = (await peep(['changes', base + '/shop', ...P, '--json'], at)).json; expect(news.changed.map(c => [c.from.text, c.to.text, c.numbers])).toEqual([['Boat 3 | 30 euros', 'Boat 3 | 35 euros', [['30', '35']]]]); expect([news.added, news.removed]).toEqual([[], []]);
  });
  test('a failed try changes nothing that is kept, and is told with everything that came before it', async () => {
    const at = home(), ref = refIn(await peep([base + '/fees', 'How much does a tent cost?', ...P], at)); paths['/fees'] = () => new Response('down', { status: 503 });
    try { const c = await peep(['changes', base + '/fees', ...P, '--json'], at); expect([c.exit, c.json.status, !!c.json.last_read, c.json.changed]).toEqual([2, 'no_page', true, undefined]); const o = await peep(['cite', ref, ...P, '--json'], at, { offline: true }); expect([o.exit, o.json.evidence.stale, o.json.evidence.why.join()]).toEqual([3, true, expect.stringContaining('failed: 127.0.0.1')]); const h = (await peep(['history', base + '/fees', ...P, '--json'], at)).json.pages[0]; expect([h.versions.length, h.state]).toEqual([1, 'the last try failed']); const q = await peep([base + '/fees', 'How much does a tent cost?', ...P], at); expect(q.exit).toBe(2); expect(q.out).toContain('may be out of date'); expect((await peep(['changes', base + '/fees', ...P, '--offline'], at)).exit).toBe(3); } finally { paths['/fees'] = FEES(); }
  });
  test('half a page never takes the place of the whole one', async () => {
    const at = home(), whole = page('Rules', '<main><h1>Rules</h1><p>No open fires after 22:00.</p><p>Quiet hours begin at 23:00.</p></main>'); paths['/rules'] = whole; const ref = refIn(await peep([base + '/rules', 'When do quiet hours begin?', ...P], at)); paths['/rules'] = page('Rules', '<main><h1>Rules</h1><p>No open fires after 22:00.</p><p>Quiet <a href="/x');
    const c = await peep(['changes', base + '/rules', ...P, '--json'], at); expect([c.exit, c.json.status, c.json.removed]).toEqual([3, 'partial', []]); expect(c.json.notes[0]).toContain('missing'); const o = (await peep(['cite', ref, ...P, '--json'], at)).json; expect([o.evidence.state, o.evidence.stale, o.evidence.why.join()]).toEqual(['seen', true, expect.stringContaining('did not get the whole page')]);
    const fresh = home(), half = await peep([base + '/rules', '--text', ...P], fresh); expect(half.out).toContain('only a part of the page'); const r = (await peep(['recall', 'fires', ...P, '--json'], fresh)).json; expect([r.exit, r.matches[0].evidence.state, r.matches[0].evidence.stale]).toEqual([3, 'incomplete', true]);
  });
  test('a redirect: both addresses lead to one page, and when it leads elsewhere that is said and not taken for a change', async () => {
    const at = home(), to = where => () => new Response('', { status: 302, headers: { location: where } }); paths['/old'] = to('/fees'); await peep([base + '/old', 'How much does a tent cost?', ...P], at); await peep([base + '/fees', 'How much does a tent cost?', ...P], at); const h = (await peep(['history', ...P, '--json'], at)).json; expect(h.pages.map(p => [p.url, p.versions])).toEqual([[base + '/fees', 1]]);
    back(at, 'camping', 1); paths['/new'] = page('New', '<main><h1>New fees</h1><p>A tent costs 14 euros per night.</p></main>'); paths['/old'] = to('/new'); const c = await peep(['changes', base + '/old', ...P, '--json'], at); expect([c.json.url, c.json.changed, c.json.led_before.url]).toEqual([base + '/new', [], base + '/fees']); const r = (await peep(['recall', 'tent costs', ...P, '--json'], at)).json; expect(r.matches.map(m => [m.url, m.evidence.stale]).sort()).toEqual([[base + '/fees#camp', true], [base + '/new', false]].sort());
  });
  test('another language is another page', async () => { const at = home(); await peep([base + '/fees', '--text', '--lang', 'cs', ...P], at); await peep([base + '/fees', '--text', '--lang', 'en', ...P], at); const h = (await peep(['history', base + '/fees', ...P, '--json'], at)).json; expect(h.pages.map(p => p.read_with).sort()).toEqual(['lang=cs', 'lang=en']); const c = await peep(['changes', base + '/fees', ...P, '--offline'], at); expect(c.exit).toBe(1); expect(c.out).toContain('lang=cs'); });
});
