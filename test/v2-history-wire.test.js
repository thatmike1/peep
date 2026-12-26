// what goes over the wire for a page that a project holds, through the real command. the site is asked whether the page still holds, at that
// address and for that project only, and an answer that is not a plain yes to that question makes nothing good again
import { describe, expect, setDefaultTimeout, test } from 'bun:test';
import { readFileSync, rmSync } from 'fs';
import { kit, page } from './v2-history-kit.js';
setDefaultTimeout(40e3);
const K = kit(), { base, paths, log, home, peep, back, files } = K, P = ['--project', 'camping'], Q = 'How much does a tent cost?', H = { 'content-type': 'text/html; charset=utf-8' };
const FEES = (tent, more = '') => page('Fees', `<main><h1>Fees</h1><p>A tent costs ${tent} euros per night.</p>${more}</main>`), DAY = 'Fri, 25 Dec 2026 10:00:00 GMT';
// a page with a mark, that answers "not modified" to whoever still has it
const marked = (body, etag, more = {}) => q => q.tag === etag ? new Response(null, { status: 304, headers: { etag, ...more } }) : new Response(body, { headers: { ...H, etag, 'last-modified': DAY, ...more } });
const evidence = async (at, words = 'tent costs') => { const r = await peep(['recall', words, ...P, '--json'], at, { offline: true }); return r.json.matches?.[0]?.evidence; }, versions = async (at, url) => (await peep(['history', url, ...P, '--json'], at)).json.pages[0].versions, tags = () => log.map(l => [l.path, l.tag]);

describe('not modified', () => {
  test('the site is asked with the mark of the copy, sends no page, and the old words are good again', async () => {
    paths['/a'] = marked(FEES(9), '"a1"'); const at = home(); await peep([base + '/a', Q, ...P], at); back(at, 'camping', 2); expect((await evidence(at)).stale).toBe(true); log.length = 0;
    const c = await peep(['changes', base + '/a', ...P, '--json'], at); expect(log.map(l => [l.path, l.tag, l.day])).toEqual([['/a', '"a1"', DAY]]); expect([c.exit, c.json.revalidated, c.json.changed_since_last_read]).toEqual([0, 'not_modified', false]); const V = await versions(at, base + '/a'); expect([V.length, Date.parse(V[0].last_seen) - Date.parse(V[0].first_seen) > 1.9 * 864e5, (await evidence(at)).stale]).toEqual([1, true, false]);
    const q = await peep([base + '/a', Q, ...P, '--fresh'], at); expect([q.exit, q.out.includes('9 euros'), log.at(-1).tag]).toEqual([0, true, '"a1"']);
  });
  test('behind a redirect only the last address gets the mark, and the changed page is read as new', async () => {
    paths['/b'] = marked(FEES(9), '"b1"'); paths['/b-old'] = () => new Response('', { status: 302, headers: { location: '/b' } }); const at = home(); await peep([base + '/b-old', Q, ...P], at); log.length = 0; await peep([base + '/b-old', Q, ...P, '--fresh'], at); expect(tags()).toEqual([['/b-old', null], ['/b', '"b1"']]);
    paths['/b'] = marked(FEES(12), '"b2"'); log.length = 0; const c = await peep(['changes', base + '/b-old', ...P, '--json'], at); expect(tags()).toEqual([['/b-old', null], ['/b', '"b1"']]); expect([c.exit, c.json.revalidated, c.json.changed.map(x => x.numbers)]).toEqual([0, 'read_again', [[['9', '12']]]]); log.length = 0; await peep([base + '/b-old', Q, ...P, '--fresh'], at); expect(tags().at(-1)).toEqual(['/b', '"b2"']);
  });
  test('a mark that is new every time makes no new version of the same words', async () => { let n = 0; paths['/c'] = () => new Response(FEES(9, `<!-- ${++n} -->`), { headers: { ...H, etag: `"c${n}"` } }); const at = home(); for (let i = 0; i < 3; i++) await peep([base + '/c', Q, ...P, '--fresh'], at); expect(n).toBe(3); expect((await versions(at, base + '/c')).length).toBe(1); });
});

test('the mark goes to no other address, question mark, language, project or way of reading', async () => {
  paths['/d'] = q => q.tag ? new Response(null, { status: 304, headers: { etag: q.tag } }) : new Response(FEES(9), { headers: { ...H, etag: '"d1"' } }); paths['/d2'] = FEES(5); paths['/d?p=2'] = FEES(7); paths['/robots.txt'] = 'User-agent: *\nAllow: /'; const at = home(); await peep([base + '/d', '--text', ...P], at); log.length = 0;
  const other = [[base + '/d2', '--text', ...P], [base + '/d?p=2', '--text', ...P], [base + '/d', '--text', '--lang', 'cs', ...P], [base + '/d', '--text', '--project', 'other'], [base + '/d', '--text', '--space', 'mine'], [base + '/d', '--text'], [base + '/d', '--text', '--fresh'], [base + '/d', '--text', '--private'], ['--crawl', base + '/d', '--pages', '1', '--pause', '0']]; for (const a of other) { const n = log.length, r = await peep(a, at); expect([a.slice(1), log.length > n, log.slice(n).map(l => l.tag).filter(Boolean), log.slice(n).map(l => l.day).filter(Boolean)]).toEqual([a.slice(1), true, [], []]); expect(r.out + r.err).not.toContain('d1"'); }
  // and with a login no project is read at all
  const n = log.length; expect((await peep([base + '/d', '--text', '--login', K.dir + '/none', ...P], at)).exit).toBe(64); expect(log.length).toBe(n); await peep([base + '/d', '--text', '--fresh', ...P], at); expect(log.at(-1).tag).toBe('"d1"'); const dbg = await peep([base + '/d', '--text', '--fresh', '--json', '--debug', ...P], at); expect(dbg.out + dbg.err).not.toContain('d1"');
});

// the same words in two languages are one name for two copies. each has a mark of its own, and in which order they came or lie in their folder is no matter
test('two ways of reading that bring the very same words keep a mark each', async () => {
  const WAYS = { plain: [], cs: ['--lang', 'cs, EN'] }, BODY = FEES(9); let way, mark; paths['/e'] = q => q.tag === mark[way] ? new Response(null, { status: 304, headers: { etag: q.tag } }) : new Response(BODY, { headers: { ...H, etag: mark[way] } });
  const read = async (at, w, ...x) => { way = w; log.length = 0; const r = await peep([base + '/e', '--text', ...WAYS[w], ...P, ...x], at); expect([w, r.exit, r.out.includes('9 euros')]).toEqual([w, 0, true]); return log.map(l => l.tag); }, kept = at => files(at + '/spaces').filter(f => /\/pages\/[^/]+$/.test(f)).map(f => [f, readFileSync(f, 'utf8')]);
  for (const order of [['plain', 'cs'], ['cs', 'plain']]) {
    mark = { plain: '"plain-1"', cs: '"cs-1"' }; const at = home(), told = (w, tags) => [order, w, tags];
    // the first read in a language sends nothing, also not the mark of the other one. then there are two copies with the same words
    for (const w of order) expect(told(w, await read(at, w))).toEqual(told(w, [null])); expect(kept(at).map(([, t]) => [t.includes(BODY), /"etag":"\\"(\w+)/.exec(t)[1]]).toSorted()).toEqual([[true, 'cs'], [true, 'plain']]);
    // each is asked about with its own, again and again: a "not modified" writes the copy anew and so may change the order in the folder
    for (const w of [...order, ...order, ...order.toReversed()]) expect(told(w, await read(at, w, '--fresh'))).toEqual(told(w, [mark[w]]));
    // the same words with a new mark in one of them, and the other one still has the old
    mark.cs = '"cs-2"'; expect(told('cs', await read(at, 'cs', '--fresh'))).toEqual(told('cs', ['"cs-1"'])); for (const w of order) expect(told(w, await read(at, w, '--fresh'))).toEqual(told(w, [mark[w]]));
    // where the copy of one way is gone, the page comes whole and not with the mark of the other
    rmSync(kept(at).find(([, t]) => t.includes('plain-1'))[0]); expect(told('plain', await read(at, 'plain', '--fresh'))).toEqual(told('plain', [null])); for (const w of order) expect(told(w, await read(at, w, '--fresh'))).toEqual(told(w, [mark[w]]));
  }
});

describe('an answer that is no yes', () => {
  // read once, make it old, change what the site says, ask again: what is kept has to stay old
  const after = async (path, then, more = []) => { paths[path] = marked(FEES(9), '"e1"'); const at = home(); await peep([base + path, Q, ...P], at); back(at, 'camping', 2); const old = (await versions(at, base + path))[0].last_seen; paths[path] = then; log.length = 0; const c = await peep(['changes', base + path, ...P, '--json', ...more], at); return { at, c, old, e: await evidence(at), V: await versions(at, base + path) }; };
  test('a refusal, a bot check with a page and one that says "not modified"', async () => {
    const wall = { 'cf-mitigated': 'challenge' }; for (const [path, then, why] of [['/no', () => new Response('<title>No</title><p>Forbidden</p>', { status: 403, headers: H }), 'refused'], ['/slow', () => new Response('', { status: 429, headers: { ...H, 'retry-after': '60' } }), 'slow down'], ['/wall', () => new Response(page('Just a moment', '<p>Checking your browser</p>'), { headers: { ...H, ...wall } }), 'bot check'], ['/wall304', () => new Response(null, { status: 304, headers: { etag: '"e1"', ...wall } }), 'bot check']]) {
      const { c, old, e, V, at } = await after(path, then); expect([path, c.exit, c.json.status, c.json.error.includes(why)]).toEqual([path, 2, 'no_page', true]); expect([path, V.length, V[0].last_seen, e.stale, e.why.join().includes('failed')]).toEqual([path, 1, old, true, true]); const n = log.length, again = await peep([base + path, Q, ...P], at); expect([path, again.exit, log.length]).toEqual([path, 2, n]); }
  });
  test('"not modified" that nobody asked for', async () => {
    paths['/x'] = () => new Response(null, { status: 304 }); const at = home(), r = await peep([base + '/x', Q, ...P], at); expect(r.exit).toBe(2); expect(r.out).toContain('not kept'); expect((await peep(['history', ...P], at)).exit).toBe(1);
    // a page without a mark was read, and then the site says so all the same
    paths['/y'] = FEES(9); await peep([base + '/y', Q, ...P], at); back(at, 'camping', 2); paths['/y'] = () => new Response(null, { status: 304 }); log.length = 0; const c = await peep(['changes', base + '/y', ...P, '--json'], at); expect([c.exit, log.map(l => l.tag)]).toEqual([2, [null]]); expect((await evidence(at)).stale).toBe(true);
  });
  test('"not modified" about another version: the page is asked for whole', async () => { const { c, e } = await after('/z', q => q.tag ? new Response(null, { status: 304, headers: { etag: '"other"' } }) : new Response(FEES(12), { headers: { ...H, etag: '"other"' } })); expect(tags()).toEqual([['/z', '"e1"'], ['/z', null]]); expect([c.exit, c.json.revalidated, c.json.changed[0].numbers, e.state, e.stale]).toEqual([0, 'read_again', [['9', '12']], 'seen', false]); });
  test('a page that must not be stored any more is no proof for what was stored', async () => {
    const { c, V, old, e, at } = await after('/w', q => q.tag ? new Response(null, { status: 304, headers: { etag: '"e1"', 'cache-control': 'no-store' } }) : new Response(FEES(12), { headers: { ...H, 'cache-control': 'no-store' } })); expect(tags()).toEqual([['/w', '"e1"'], ['/w', null]]); expect([c.exit, c.json.status, c.json.error.includes('nobody stores')]).toEqual([2, 'no_page', true]); expect([V.length, V[0].last_seen, e.stale, K.holding(at, '12 euros')]).toEqual([1, old, true, []]);
  });
  test('no answer at all', async () => { const { c, V, old, e } = await after('/dead', async () => { await Bun.sleep(2500); return new Response(FEES(12), { headers: H }); }, ['--timeout', '1']); expect([c.exit, V.length, V[0].last_seen, e.stale]).toEqual([2, 1, old, true]); });
});
