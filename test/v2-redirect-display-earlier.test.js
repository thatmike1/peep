// what an earlier version left on this machine. it asked for a path that begins with two slashes with one of them, and kept what came under the address as
// it was given. a list to search and a walk that goes on do not use that, ask nobody again and leave it where it is. the copies and the walk are made
// here the way that version wrote them, on an invented site that writes down what it is asked for
import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from 'bun:test';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
setDefaultTimeout(60e3);
const ROOT = import.meta.dir + '/..', Q = 'When does the last ferry leave?', WHY = 'its path begins with more than one slash', WRONG = '<title>Ferry</title><p>The last ferry leaves at 23:15.</p><p><a href="/wrong">Wrong ferry news</a></p>', log = []; let dir, S, o, n = 0;
const PAGES = { '/start': () => `<p>Harbour.</p><p><a href="${o}//en/">Last ferry times</a></p><p><a href="/fares">Ferry fares</a></p>`, '/fares': () => '<p>It costs 9 euros.</p>', '/list': () => '<p><a href="/right">Right ferry news</a></p>' };
beforeAll(() => { dir = mkdtempSync(tmpdir() + '/wr-re-'); S = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch(q) { const p = q.url.slice(q.url.indexOf('/', 8)); log.push(p); if (p === '/go') return new Response(null, { status: 302, headers: { location: o + '//en/' } }); return PAGES[p] ? new Response(`<!doctype html><title>Ferry</title>${PAGES[p]()}`, { headers: { 'content-type': 'text/html' } }) : new Response('no', { status: 404 }); } }); o = `http://127.0.0.1:${S.port}`; });
afterAll(() => { S.stop(true); rmSync(dir, { recursive: true, force: true }); });
const home = () => { const h = `${dir}/h${n++}`; mkdirSync(h, { mode: 0o700 }); return h; };
async function start(h, ...cmd) { log.length = 0; const c = Bun.spawn([process.execPath, ...cmd], { env: { ...process.env, WEB_READER_HOME: h, WEB_READER_NO_MODEL: '1' }, stdin: 'ignore', stdout: 'pipe', stderr: 'pipe' }), [out, err] = await Promise.all([new Response(c.stdout).text(), new Response(c.stderr).text()]); return { exit: await c.exited, out: out + err, asked: [...log] }; }
const peep = (h, ...x) => start(h, ROOT + '/peep.js', ...x);
// a copy under one address of what came from another
const copy = (h, url, final, via = 'request') => start(h, '-e', `import { save } from ${JSON.stringify(ROOT + '/src/get.js')}; save(${JSON.stringify(o + url)}, ${JSON.stringify({ status: 200, type: 'html', via, url: o + final, body: WRONG })});`);

test('a list is not taken from such a copy, by its own address or by the one it was sent on to', async () => {
  const h = home(); await copy(h, '//en/', '//en/'); await copy(h, '/go', '//en/'); await copy(h, '/list', '/list'); const pages = () => readdirSync(h + '/pages').sort(), kept = pages();
  for (const p of ['//en/', '/go']) { const r = await peep(h, 'search', '--in', o + p, 'ferry news'); expect([p, r.exit, r.asked]).toEqual([p, 2, []]); expect(r.out).toContain(WHY); expect(r.out).not.toContain('/wrong'); } expect(pages()).toEqual(kept); const fresh = await peep(h, 'search', '--in', o + '/go', 'ferry news', '--fresh'); expect([fresh.exit, fresh.asked]).toEqual([2, ['/go']]);
  // an ordinary copy still serves, and what a browser kept is not taken but asked for anew
  const good = await peep(h, 'search', '--in', o + '/list', 'ferry news'); expect([good.exit, good.asked, good.out.includes('/wrong')]).toEqual([0, [], true]); const b = home(); await copy(b, '/go', '//en/', 'browser'); const r = await peep(b, 'search', '--in', o + '/go', 'ferry news'); expect([r.exit, r.out.includes('/wrong')]).toEqual([2, false]);
});

describe('a walk that was begun earlier', () => {
  const begun = async () => { const h = home(), r = await peep(h, '--crawl', o + '/start', Q, '--pages', '1', '--pause', '0'), id = /--resume (\w+)/.exec(r.out)[1]; return { h, id, file: `${h}/walks/${id}.json` }; }, change = (w, f) => { const s = JSON.parse(readFileSync(w.file, 'utf8')); f(s); writeFileSync(w.file, JSON.stringify(s)); return readFileSync(w.file, 'utf8'); }, answer = url => ({ n: 2, url, status: 'answered', exit: 0, depth: 1, http: 200, text: 'Ferry\nThe last ferry leaves at 23:15.' });
  test('at such an address, or that has read one, does not go on, and stays as it is', async () => {
    for (const f of [s => { s.url = o + '//en/'; s.done = [{ ...answer(o + '//en/'), n: 1, depth: 0 }]; }, s => { s.done.push(answer(o + '//en/')); }]) { const w = await begun(), was = change(w, f), r = await peep(w.h, '--resume', w.id); expect([r.exit, r.asked]).toEqual([2, []]); expect(r.out).toContain('with one slash at the start of its path instead of two'); expect(r.out).toContain('Begin a new one with --crawl'); expect(r.out).not.toContain('23:15'); expect(readFileSync(w.file, 'utf8')).toBe(was); }
  });
  test('goes on where such an address only waits or failed, and uses no copy of it', async () => {
    for (const f of [s => { s.queue.push({ url: o + '//en/', depth: 1, from: o + '/start', label: 'Last ferry times', n: 9, near: {} }); s.known[o + '//en/'] = 1; }, s => { s.done.push({ n: 2, url: o + '//en/', status: 'failed', exit: 2, depth: 1, http: null, note: 'timed out' }); }]) { const w = await begun(); await copy(w.h, '//en/', '//en/'); change(w, f); const r = await peep(w.h, '--resume', w.id); expect([r.exit, r.asked]).toEqual([3, ['/fares']]); expect(r.out).toContain('begin with more than one slash'); expect(r.out).not.toMatch(/23:15|\/wrong/); }
  });
  test('a new one asks anew for a page whose copy came from there', async () => { const h = home(); PAGES['/start'] = () => '<p>Harbour.</p><p><a href="/go">Last ferry times</a></p>'; await copy(h, '/go', '//en/'); const r = await peep(h, '--crawl', o + '/start', Q, '--pause', '0'); expect(r.asked).toEqual(['/robots.txt', '/start', '/go']); expect(r.out).not.toContain('23:15'); });
});
