// where an address leads: the place this call asked for, and no step of a walk to an address that does something. every request is
// written down by the server, so what was not asked is checked too
import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { acts, mutates } from '../src/acts.js';
setDefaultTimeout(30e3);
const ROOT = import.meta.dir + '/..', PAD = '<p>Everything here is open to all visitors through the whole year.</p>'; let dir, n = 0, log = [], S, at;
const html = (t, b, status = 200) => () => new Response(`<!doctype html><title>${t}</title><h1>${t}</h1>${b}`, { status, headers: { 'content-type': 'text/html' } }), to = x => () => new Response(null, { status: 302, headers: { location: x } });
const P = {
  '/halls': html('Halls', '<h2 id="birch">Birch hall</h2><p>The Birch hall shows a copper bell.</p><h2 id="cedar">Cedar hall</h2><p>The Cedar hall shows a glass whale.</p>'), '/before': to('/halls'), '/marked': to('/halls#cedar'), '/shut': html('no', '', 403),
  '/offer': to('/add-to-cart?item=4'), '/offer2': to('/offer'), '/add-to-cart': html('Cart', '<p>An inert sentence.</p>'), '/retail': to('/prices'), '/prices': html('Prices', '<p>A lamp costs 29 euros.</p>'), '/account/delete': html('x', '<p>inert</p>'), '/leave': to('/account/delete'),
  '/shop': html('Shop', PAD + '<a href="/retail">Price sheet</a> <a href="/add-to-cart?item=1">Basket</a> <a href="/leave">More</a> <a href="/k1">Konto löschen</a> <a href="/k2">Supprimer mon compte</a> <a href="/konto/loeschen">mehr</a>'),
};
beforeAll(() => { dir = mkdtempSync(tmpdir() + '/web-reader-de-'); S = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch(q) { const u = new URL(q.url); log.push(u.pathname); return (P[u.pathname] || (() => new Response('no', { status: 404, headers: { 'content-type': 'text/html' } })))(); } }); at = 'http://127.0.0.1:' + S.port; });
afterAll(() => { S.stop(true); rmSync(dir, { recursive: true, force: true }); });
const home = () => `${dir}/h${++n}`, run = async (h, ...a) => { log = []; const c = Bun.spawn([process.execPath, ROOT + '/read.js', ...a.map(x => x.replace(/^\//, at + '/'))], { env: { ...process.env, WEB_READER_HOME: h, WEB_READER_NO_MODEL: '1', WEB_READER_CHROME: '/nowhere' }, stdout: 'pipe', stderr: 'pipe' }), out = await new Response(c.stdout).text(); return { exit: await c.exited, out, log, rows: () => out.trim().split('\n').map(l => JSON.parse(l)) }; };
const B = 'What does the Birch hall show?', C = 'What does the Cedar hall show?';

describe('the place that is cited is the one of this call', () => {
  const ask = async (h, path, q) => { const r = await run(h, path, q, '--json'), d = JSON.parse(r.out); return [r.exit, r.log.length, d.source.requested.slice(at.length), d.source.final.slice(at.length)]; };
  test('one request serves every place of a page, in both directions, and a place that is not there does not stick', async () => {
    const a = home(); expect(await ask(a, '/halls#gone', B)).toEqual([3, 1, '/halls#gone', '/halls#gone']); expect(await ask(a, '/halls#birch', B)).toEqual([0, 0, '/halls#birch', '/halls#birch']); expect(await ask(a, '/halls#cedar', C)).toEqual([0, 0, '/halls#cedar', '/halls#cedar']); expect(await ask(a, '/halls', C)).toEqual([0, 0, '/halls', '/halls']);
    const b = home(); expect(await ask(b, '/halls', B)).toEqual([0, 1, '/halls', '/halls']); expect(await ask(b, '/halls#birch', B)).toEqual([0, 0, '/halls#birch', '/halls#birch']);
  });
  test('behind a redirect the place is kept, unless the redirect names one', async () => {
    const a = home(); expect(await ask(a, '/before', B)).toEqual([0, 1 + 1, '/before', '/halls']); expect(await ask(a, '/before#birch', B)).toEqual([0, 0, '/before#birch', '/halls#birch']); const b = home(); expect(await ask(b, '/marked', C)).toEqual([0, 2, '/marked', '/halls#cedar']);
  });
  test('print and views name the same address, and a refusal of one place is a refusal of all', async () => {
    const a = home(); await run(a, '/halls#birch', B); const c = await run(a, '/halls#cedar', '--markdown'); expect([c.log.length, c.out.includes(at + '/halls#cedar'), c.out.includes('#birch')]).toEqual([0, true, false]);
    const s = home(); expect([(await run(s, '/shut#x', B)).exit, log.length]).toEqual([2, 1]); expect([(await run(s, '/shut', B)).exit, log.length]).toEqual([2, 0]);
  });
});

describe('nothing is followed that does something', () => {
  test('what an address or its label says of itself', () => {
    for (const u of ['/konto/loeschen', '/account/delete', '/compte/supprimer', '/add-to-cart?x=1']) expect([u, !!acts('https://x.test' + u, 'more')]).toEqual([u, true]); for (const l of ['Konto löschen', 'Supprimer mon compte', 'Eliminar cuenta', 'Delete my account']) expect([l, !!acts('https://x.test/w', l)]).toEqual([l, true]);
    for (const [u, l] of [['/help/delete-account', 'How to delete an account'], ['/blog/konto-loeschen', 'Wie man ein Konto löscht'], ['/prices', 'Prices'], ['/orders/history-of-trade', 'A history of trade']]) expect([u, !!acts('https://x.test' + u, l)]).toEqual([u, false]);
    expect(['/add-to-cart', '/account/delete', '/report', '/login', '/prices'].map(p => !!mutates('https://x.test' + p))).toEqual([true, true, false, false, false]);
    // nothing in this address says what it does, and nothing is claimed about it
    expect(!!acts('https://x.test/bye?u=1', 'Bye')).toBe(false);
  });
  test('the first address of a walk that leads there: not asked, not a whole walk, and the reason is told', async () => {
    for (const a of ['/offer', '/offer2']) for (const view of ['--crawl', '--map']) { const r = await run(home(), view, a, ...(view === '--crawl' ? ['--text'] : []), '--pause', '0', '--json'), end = r.rows().at(-1); expect([a, view, r.log.includes('/add-to-cart'), r.exit, end.whole]).toEqual([a, view, false, 2, false]); expect(JSON.stringify(end)).toMatch(/may change something|does something|action/i); }
  });
  test('links and redirects inside a walk: the action is left out, the price sheet behind a redirect is read', async () => {
    const r = await run(home(), '--crawl', '/shop', 'How much is a lamp?', '--pause', '0'); expect(r.out).toContain('29 euros'); expect(r.log).toContain('/prices'); for (const p of ['/add-to-cart', '/account/delete', '/k1', '/k2', '/konto/loeschen']) expect([p, r.log.includes(p)]).toEqual([p, false]);
  });
  // until 25 Dec 2026 such an address was read when it was given itself. a reader for agents opens what they were handed, so now it is not
  test('a single read does not follow one either, and does not ask for it when it is given itself', async () => {
    const a = await run(home(), '/offer', '--text'); expect([a.exit, a.log]).toEqual([2, ['/offer']]); const g = await run(home(), '/add-to-cart?item=4', '--text'); expect([g.exit, g.log, /may change something/.test(g.out), g.out.includes('item=4')]).toEqual([2, [], true, false]); expect((await run(home(), '/account/delete', '--text')).log).toEqual(['/account/delete']); expect((await run(home(), '/retail', 'How much is a lamp?')).out).toContain('29 euros');
  });
});
