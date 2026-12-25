// bun test test/            runs the command itself against small local pages, with and without the word table.
// READER=/path/to/read.js   runs the same cases against another copy, for example the first version.
import { test, expect, beforeAll, afterAll, describe } from 'bun:test';
import { mkdtempSync, mkdirSync, writeFileSync, chmodSync, existsSync, rmSync, readdirSync, readFileSync } from 'fs';
import { tmpdir } from 'os';
import { pages } from './pages.js';
import { MODES, OFF } from './apart.js';

const READER = process.env.READER || import.meta.dir + '/../read.js', dir = mkdtempSync(tmpdir() + '/web-reader-test-'), hits = new Map();
const REPLY = {
  '/403': () => new Response('<title>Forbidden</title><p>no</p><script src=a.js></script>', { status: 403, headers: { 'content-type': 'text/html' } }),
  '/429': () => new Response('<title>Slow down</title>', { status: 429, headers: { 'content-type': 'text/html', 'retry-after': '60' } }),
  '/401': () => new Response('<title>Sign in</title>', { status: 401, headers: { 'content-type': 'text/html' } }),
  '/404': () => new Response('<title>Gone</title>', { status: 404, headers: { 'content-type': 'text/html' } }),
  '/challenge': () => new Response('<title>Just a moment...</title><div id="root"></div><script>1</script><script src=/x.js></script>', { headers: { 'content-type': 'text/html' } }),
  '/login': () => new Response('<title>Members</title><h1>Sign in</h1><form><input name=u><input type=password></form><script src=/x.js></script><script>1</script>', { headers: { 'content-type': 'text/html' } }),
  '/photo': () => new Response(new Uint8Array([137, 80, 78, 71, 1, 2, 3]), { status: 403, headers: { 'content-type': 'image/png' } }),
  '/archive': () => new Response(new Uint8Array([80, 75, 3, 4]), { status: 401, headers: { 'content-type': 'application/zip' } }),
  '/staff': () => new Response('<title>Staff rota</title><div id="root"><p>Private rota of the north team</p><form><label>Password <input type="password" name="p"></label></form></div><script>document.title="x"</script><script src=/x.js></script>', { headers: { 'content-type': 'text/html' } }),
  '/open': () => new Response(`<title>Bike shed</title><form><input name=u><input type=password><button>Log in</button></form><h1>Bike shed</h1><p>The shed holds 34 bicycles.</p><p>${'It stands behind the library and is open to everyone. '.repeat(8)}</p>`, { headers: { 'content-type': 'text/html' } }),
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
  const c = Bun.spawn([process.execPath, READER, ...args], { env: { ...process.env, PATH: `${dir}:${process.env.PATH}`, WEB_READER_HOME: home, ...OFF, ...env }, stdout: 'pipe', stderr: 'pipe' });
  const [out, err] = await Promise.all([new Response(c.stdout).text(), new Response(c.stderr).text()]); return { out, err, exit: await c.exited };
}

for (const { name: mode, table, env } of MODES) describe(mode, () => {
  // an older copy has no --check to ask
  test.skipIf(!!process.env.READER)('it reads the way it is asked to', async () => expect(JSON.parse((await read(['--check', '--json'], env)).out).can.word_table).toBe(table));
  for (const [name, p] of Object.entries(pages)) for (const a of p.ask) test(`${name}: ${a.q}`, async () => {
    const r = await read([`${base}/p/${name}`, a.q], env), seen = `exit ${r.exit}\n${r.out}${r.err}`;
    expect(a.exit.includes(r.exit), seen).toBe(true);
    for (const h of a.has || []) expect(r.out.includes(h), `missing "${h}"\n${seen}`).toBe(true);
    for (const l of a.lacks || []) expect(r.out.includes(l), `should not print "${l}"\n${seen}`).toBe(false);
    expect(Buffer.byteLength(r.out)).toBeLessThan(3600);
  });
});

describe('refusals', () => {
  for (const p of ['/403', '/429', '/401', '/challenge', '/photo', '/archive', '/staff']) test(`${p} ends the visit: one request, no browser, not asked again`, async () => {
    const home = `${dir}/refused${p.replace(/\W/g, '')}`; hits.delete(p); rmSync(dir + '/opened', { force: true });
    for (const extra of [[], [], ['--fresh']]) { const r = await read([base + p, 'What is the storage limit?', ...extra], { WEB_READER_HOME: home }); expect(r.exit, r.out).toBe(2); expect(r.out).toStartWith('NO PAGE'); }
    expect(existsSync(dir + '/opened')).toBe(false); expect(hits.get(p)).toBe(1);
  });
  test('of a refusal only the refusal is kept', async () => {
    const home = `${dir}/kept`; await read([base + '/staff', 'What is the storage limit?'], { WEB_READER_HOME: home });
    const files = readdirSync(home, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => readFileSync(`${f.parentPath}/${f.name}`, 'utf8')); expect(files.length).toBeGreaterThan(0); expect(files.join('\n')).not.toContain('north team');
  });
  test('a public page with a login box beside it is read', async () => { const r = await read([base + '/open', 'How many bicycles does the shed hold?']); expect(r.exit, r.out).toBe(0); expect(r.out).toContain('34'); });
  test('an address that carries a session is not asked for', async () => {
    hits.delete('/p/chatty'); for (const a of ['/p/chatty?sid=8f2', '/p/chatty;jsessionid=A1B2', '/p/chatty?a=1&access_token=zzz', '/p/chatty#id_token=q', '/p/chatty?PHPSESSID=1']) expect((await read([base + a, 'How much does an adult ticket cost?'])).exit, a).toBe(64);
    expect(hits.get('/p/chatty') || 0).toBe(0); expect((await read([base + '/p/chatty?season=summer', 'How much does an adult ticket cost?'])).exit).toBe(0);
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
    const h = await read(['--help']); expect(h.exit).toBe(0); const rows = h.out.trimEnd().split('\n').reduce((a, l) => a + Math.max(1, Math.ceil([...l].length / 80)), 0); expect(rows, 'rows on an 80 by 24 terminal').toBeLessThan(24); for (const w of ['bun read.js <address>', 'NOT FOUND', 'NO PAGE', '64', '--more', '--fresh', '--stop']) expect(h.out).toContain(w);
  });
  test('a question may name a flag, quoted or not', async () => { const r = await read([`${base}/p/terms`, 'What does the --teleport flag do?']); expect(r.exit, r.out).toBe(1); });
  test('--more prints more and keeps the answer', async () => { const a = await read([`${base}/p/licence`, 'Which Python version does quickhttp need?']), b = await read([`${base}/p/licence`, 'Which Python version does quickhttp need?', '--more']); expect(a.out).toContain('Python 3.11'); expect(b.out).toContain('Python 3.11'); expect(b.out.length).toBeGreaterThanOrEqual(a.out.length); });
});
