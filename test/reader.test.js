// bun test test/            runs the command itself against small local pages, with and without the word table.
// READER=/path/to/read.js   runs the same cases against another copy, for example the first version.
import { test, expect, beforeAll, afterAll, describe } from 'bun:test';
import { mkdtempSync, mkdirSync, writeFileSync, chmodSync, existsSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { pages } from './pages.js';

const READER = process.env.READER || import.meta.dir + '/../read.js', dir = mkdtempSync(tmpdir() + '/web-reader-test-'), hits = new Map();
const REPLY = {
  '/403': () => new Response('<title>Forbidden</title><p>no</p><script src=a.js></script>', { status: 403, headers: { 'content-type': 'text/html' } }),
  '/429': () => new Response('<title>Slow down</title>', { status: 429, headers: { 'content-type': 'text/html', 'retry-after': '60' } }),
  '/401': () => new Response('<title>Sign in</title>', { status: 401, headers: { 'content-type': 'text/html' } }),
  '/404': () => new Response('<title>Gone</title>', { status: 404, headers: { 'content-type': 'text/html' } }),
  '/challenge': () => new Response('<title>Just a moment...</title><div id="root"></div><script>1</script><script src=/x.js></script>', { headers: { 'content-type': 'text/html' } }),
  '/login': () => new Response('<title>Members</title><h1>Sign in</h1><form><input name=u><input type=password></form><script src=/x.js></script><script>1</script>', { headers: { 'content-type': 'text/html' } }),
  '/short': () => new Response('<title>Parked</title><p>This name is kept for examples in printed manuals. Please do not build on it.</p><script src=/x.js></script>', { headers: { 'content-type': 'text/html' } }),
  '/shell': () => new Response('<title>App</title><div id="root"></div><noscript>You need to enable JavaScript to run this app.</noscript><script src=/x.js></script><script>1</script>', { headers: { 'content-type': 'text/html' } }),
};
let server, base;
beforeAll(() => {
  // a stand-in browser that only leaves a mark: the suite fails when a refusal opens it
  for (const n of ['google-chrome', 'google-chrome-stable', 'chromium']) { writeFileSync(`${dir}/${n}`, `#!/bin/sh\ntouch ${dir}/opened\n`); chmodSync(`${dir}/${n}`, 0o755); }
  server = Bun.serve({ port: 0, fetch(req) { const p = new URL(req.url).pathname; hits.set(p, (hits.get(p) || 0) + 1); const f = pages[p.slice(3)]; return p.startsWith('/p/') && f ? new Response(f.html, { headers: { 'content-type': 'text/html; charset=utf-8' } }) : REPLY[p]?.() || new Response('', { status: 404 }); } });
  base = `http://localhost:${server.port}`;
});
afterAll(() => { server.stop(true); rmSync(dir, { recursive: true, force: true }); });
let n = 0;
async function read(args, env = {}) {
  const home = env.WEB_READER_HOME || `${dir}/home${n++}`; mkdirSync(home, { recursive: true });
  const c = Bun.spawn([process.execPath, READER, ...args], { env: { ...process.env, PATH: `${dir}:${process.env.PATH}`, WEB_READER_HOME: home, ...env }, stdout: 'pipe', stderr: 'pipe' });
  const [out, err] = await Promise.all([new Response(c.stdout).text(), new Response(c.stderr).text()]); return { out, err, exit: await c.exited };
}

for (const mode of ['words only', 'word table']) describe(mode, () => {
  const env = mode === 'words only' ? { WEB_READER_NO_MODEL: '1' } : {};
  for (const [name, p] of Object.entries(pages)) for (const a of p.ask) test.concurrent(`${name}: ${a.q}`, async () => {
    const r = await read([`${base}/p/${name}`, a.q], env), seen = `exit ${r.exit}\n${r.out}${r.err}`;
    expect(a.exit.includes(r.exit), seen).toBe(true);
    for (const h of a.has || []) expect(r.out.includes(h), `missing "${h}"\n${seen}`).toBe(true);
    for (const l of a.lacks || []) expect(r.out.includes(l), `should not print "${l}"\n${seen}`).toBe(false);
    expect(Buffer.byteLength(r.out)).toBeLessThan(3600);
  });
});

describe('refusals', () => {
  for (const p of ['/403', '/429', '/401', '/challenge']) test(`${p} ends the visit: one request, no browser, not asked again`, async () => {
    const home = `${dir}/refused${p.replace(/\W/g, '')}`; hits.delete(p); rmSync(dir + '/opened', { force: true });
    for (const extra of [[], [], ['--fresh']]) { const r = await read([base + p, 'What is the storage limit?', ...extra], { WEB_READER_HOME: home }); expect(r.exit, r.out).toBe(2); expect(r.out).toStartWith('NO PAGE'); }
    expect(existsSync(dir + '/opened')).toBe(false); expect(hits.get(p)).toBe(1);
  });
  test('a missing page and a login form are not "not found"', async () => {
    rmSync(dir + '/opened', { force: true });
    expect((await read([base + '/404', 'What is the limit?'])).exit).toBe(2);
    const r = await read([base + '/login', 'What is the storage limit?'], { WEB_READER_CHROME: '/nowhere', PATH: '/nowhere' }); expect(r.exit, r.out).toBe(2);
  });
  test('an empty shell without a browser says so, quickly', async () => {
    const t = performance.now(), r = await read([base + '/shell', 'What is the storage limit?'], { PATH: '/nowhere', WEB_READER_CHROME: '' });
    expect(r.exit, r.out).toBe(2); expect(r.out).toContain('JavaScript'); expect(performance.now() - t).toBeLessThan(3000);
  });
  test('a short page that says what it has to say is a page, even with a script in it', async () => { const r = await read([base + '/short', 'What is the phone number of the owner?'], { PATH: '/nowhere', WEB_READER_CHROME: '' }); expect(r.exit, r.out).toBe(1); });
  test('a browser that dies at once does not hold the call up', async () => { const t = performance.now(), r = await read([base + '/shell', 'What is the storage limit?']); expect(r.exit, r.out).toBe(2); expect(performance.now() - t).toBeLessThan(3000); });
});

describe('command line', () => {
  test('usage errors are 64, help fits a screen', async () => {
    for (const a of [[], [base], ['ftp://a.b', 'what is it'], [base, 'what is it', '--jsn']]) expect((await read(a)).exit).toBe(64);
    const h = await read(['--help']); expect(h.exit).toBe(0); const rows = h.out.trimEnd().split('\n').reduce((a, l) => a + Math.max(1, Math.ceil([...l].length / 80)), 0); expect(rows, 'rows on an 80 by 24 terminal').toBeLessThan(24); for (const w of ['read <address>', 'NOT FOUND', 'NO PAGE', '64', '--more', '--fresh', '--stop']) expect(h.out).toContain(w);
  });
  test('a question may name a flag, quoted or not', async () => { const r = await read([`${base}/p/terms`, 'What does the --teleport flag do?']); expect(r.exit, r.out).toBe(1); });
  test('--more prints more and keeps the answer', async () => { const a = await read([`${base}/p/licence`, 'Which Python version does quickhttp need?']), b = await read([`${base}/p/licence`, 'Which Python version does quickhttp need?', '--more']); expect(a.out).toContain('Python 3.11'); expect(b.out).toContain('Python 3.11'); expect(b.out.length).toBeGreaterThanOrEqual(a.out.length); });
});
