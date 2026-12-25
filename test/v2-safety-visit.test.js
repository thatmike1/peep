// what a visit takes along, what it leaves behind, and what becomes of it when the browser has no time. a site of its own, invented, on this
// machine, over https too for the login. every program here gets a user folder that was made up for it, never the one of whoever runs the tests
import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from 'bun:test';
import { chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
setDefaultTimeout(120e3);
const ROOT = import.meta.dir + '/..', REAL = ['google-chrome-stable', 'google-chrome', 'chromium', 'chromium-browser'].map(c => Bun.which(c)).find(Boolean), TEXT = 'A night at the quay costs 14 euros.', ASK = 'What does a night at the quay cost?', log = []; let dir, s, t, A, B, n = 0;
const html = (b, headers = {}, status = 200) => new Response(`<!doctype html><title>Quay</title>${b}`, { status, headers: { 'content-type': 'text/html', ...headers } }), show = `const show=x=>{const m=document.createElement('main');m.innerHTML='<h1>Quay</h1><p>'+x+'</p>';document.body.append(m)};`;
const NOES = { '/account/401': 401, '/account/402': 402, '/account/403': 403, '/account/429': 429, '/account/451': 451 };
async function answer(q) {
  const p = new URL(q.url).pathname, cookie = q.headers.get('cookie') || ''; log.push({ path: p, method: q.method, cookie });
  // the first reply gives one that no script can see, the page's script sets one, and a later reply gives a third. the text comes only to whoever has all three
  if (p === '/visit') return html(`<body><script>${show}document.cookie='byscript=two; Path=/; Max-Age=9999';fetch('/api/third').then(()=>fetch('/api/mine')).then(r=>r.json()).then(d=>show(d.t))</script>`, { 'set-cookie': 'byreply=one; Path=/; HttpOnly; Max-Age=9999' });
  if (p === '/api/third') return new Response('{}', { headers: { 'set-cookie': 'later=three; Path=/; Max-Age=9999' } }); if (p === '/api/mine') return Response.json({ t: ['byreply=one', 'byscript=two', 'later=three'].every(c => cookie.includes(c)) ? TEXT : 'Nobody is known here.' });
  if (p === '/led') return new Response('', { status: 302, headers: { location: '/plain', 'set-cookie': 'onthe=way; Path=/' } }); if (p === '/plain') return html(`<main><h1>Quay</h1><p>${TEXT}</p></main>`, { 'set-cookie': 'byplain=four; Path=/; Max-Age=9999' });
  if (p === '/script') return html(`<body><script>${show}show(${JSON.stringify(TEXT)})</script>`);
  const mine = cookie.includes('desk=inventedcookie77'); if (NOES[p]) return mine ? html(`<main><h1>Quay</h1><p>${TEXT}</p></main>`) : html('<p>No.</p>', {}, NOES[p]);
  if (p === '/account/wall') return mine ? html(`<main><p>${TEXT}</p></main>`) : html('<title>Just a moment...</title><p>Checking.</p>', { 'cf-mitigated': 'challenge' }, 403); if (p === '/account/form') return mine ? html(`<main><h1>Quay</h1><p>${TEXT}</p></main>`) : html('<h1>Sign in</h1><form method=post><input name=u><input type=password name=p></form>');
  return new Response('', { status: 404 });
}
beforeAll(() => {
  dir = mkdtempSync(tmpdir() + '/wr-vi-'); s = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch: answer }); A = `http://127.0.0.1:${s.port}`;
  if (Bun.which('openssl') && Bun.spawnSync(['openssl', 'req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes', '-keyout', dir + '/key.pem', '-out', dir + '/cert.pem', '-days', '2', '-subj', '/CN=localhost', '-addext', 'subjectAltName=DNS:localhost'], { stderr: 'ignore' }).success) { t = Bun.serve({ hostname: '127.0.0.1', port: 0, tls: { cert: readFileSync(dir + '/cert.pem'), key: readFileSync(dir + '/key.pem') }, fetch: answer }); B = 'https://localhost:' + t.port; }
  writeFileSync(dir + '/late', `#!/bin/sh\nexec '${process.execPath}' '${import.meta.dir}/v2-safety-late.js' "$@"\n`); chmodSync(dir + '/late', 0o755);
});
const used = []; afterAll(async () => { await Promise.all(used.map(({ env }) => run(env, ['--stop']))); s.stop(true); t?.stop(true); rmSync(dir, { recursive: true, force: true }); });
// a user and a home that nobody else has. nothing of the environment gets in but the way to the programs. Bun's own store of compiled files is off
const person = (more = {}) => { const user = `${dir}/user${++n}`, home = `${dir}/home${n}`; mkdirSync(user); mkdirSync(home, { mode: 0o700 }); const p = { user, home, env: { PATH: process.env.PATH, TMPDIR: dir, HOME: user, WEB_READER_HOME: home, WEB_READER_NO_MODEL: '1', PULSE_SINK: 'agent_silence', BUN_RUNTIME_TRANSPILER_CACHE_PATH: '0', ...(t ? { NODE_EXTRA_CA_CERTS: dir + '/cert.pem' } : {}), ...more } }; used.push(p); return p; };
async function run(env, args) { const c = Bun.spawn([process.execPath, ROOT + '/read.js', ...args], { env, stdin: 'ignore', stdout: 'pipe', stderr: 'pipe' }), [out, err] = await Promise.all([new Response(c.stdout).text(), new Response(c.stderr).text()]); return { exit: await c.exited, out: out + err }; }
const since = from => log.slice(from).map(x => `${x.path}${x.cookie ? ' with ' + x.cookie.split('; ').map(c => c.split('=')[0]).sort().join() : ''}`), files = d => readdirSync(d, { recursive: true }).map(f => d + '/' + f).filter(f => { try { return lstatSync(f).isFile(); } catch { return false; } });

describe('cookies', () => {
  test.skipIf(!REAL)('what a site sets while a page is open goes back to it within that visit, and into no other', async () => {
    const { home, env } = person(), go = () => run(env, [A + '/visit', ASK, '--fresh', '--browser', 'always']), ALL = ['/visit', '/api/third with byreply,byscript', '/api/mine with byreply,byscript,later']; let from = log.length;
    const one = await go(); expect([one.exit, one.out.includes(TEXT), since(from)]).toEqual([0, true, ALL]);
    // the browser is still the same one, and the next visit begins with nothing. so do two at the same moment
    from = log.length; const two = await go(); expect([two.exit, two.out.includes(TEXT), since(from)]).toEqual([0, true, ALL]); from = log.length; const both = await Promise.all([go(), go()]); expect([both.map(r => r.exit), since(from).sort()]).toEqual([[0, 0], [...ALL, ...ALL].sort()]);
    // and a read without the browser has none either, whatever the browser had
    from = log.length; await run(env, [A + '/visit', ASK, '--fresh', '--browser', 'never']); expect(since(from)).toEqual(['/visit']); await run(env, ['--stop']); expect(files(home).filter(f => /byreply|byscript/.test(readFileSync(f, 'latin1')) && !/\/pages\//.test(f))).toEqual([]);
  });
  test('the request that peep makes without the browser carries none, on its way through a redirect either', async () => { const { env } = person(), from = log.length; for (const k of [1, 2]) expect((await run(env, [A + '/led', ASK, '--fresh', '--browser', 'never'])).exit).toBe(0); expect(since(from)).toEqual(['/led', '/plain', '/led', '/plain']); });
});

describe('--login after a no', () => {
  const file = () => { const f = `${dir}/login${++n}.json`; writeFileSync(f, JSON.stringify({ origin: B, paths: ['/account/'], expires: new Date(Date.now() + 864e5).toISOString(), cookies: { desk: 'inventedcookie77' } }), { mode: 0o600 }); return f; };
  // a site that asks who is there may be told by whoever has a login for it. that is its own question answered, and no way round a no
  for (const p of ['/account/401', '/account/form']) test(`${p}: it asked for a login, so one of the caller's own is brought, and nothing else asks again`, async () => { if (!t) return; const { env } = person(), from = log.length, first = await run(env, [B + p, ASK]), again = await run(env, [B + p, ASK, '--fresh']), r = await run(env, [B + p, ASK, '--login', file()]), after = await run(env, [B + p, ASK, '--fresh']); expect([first.exit, again.exit, r.exit, r.out.includes(TEXT), after.exit]).toEqual([2, 2, 0, true, 2]); expect(since(from)).toEqual([p, p + ' with desk']); });
  for (const p of ['/account/402', '/account/403', '/account/429', '/account/451', '/account/wall']) test(`${p}: every other no holds for a login as well`, async () => { if (!t) return; const { env } = person(), from = log.length, first = await run(env, [B + p, ASK]), r = await run(env, [B + p, ASK, '--login', file()]); expect([first.exit, r.exit, r.out.includes(TEXT)]).toEqual([2, 2, false]); expect(since(from)).toEqual([p]); });
});

// what lies in a user folder: every name, its rights, when it was written and what is in it
const tree = d => readdirSync(d, { recursive: true }).sort().map(f => { const x = lstatSync(`${d}/${f}`); return [f, x.mode, x.mtimeMs, x.isFile() ? readFileSync(`${d}/${f}`, 'utf8') : x.isSymbolicLink() ? readlinkSync(`${d}/${f}`) : ''].join('|'); });
describe.skipIf(process.platform === 'darwin')("the user's own folders", () => {
  // a browser that somebody uses, with switches for it, and a font. all of it invented
  const lived = (at, config, data) => { for (const [f, x] of Object.entries({ [config + '/google-chrome/Local State']: '{"sentinel":1}', [config + '/google-chrome/Default/Preferences']: '{"sentinel":2}', [config + '/google-chrome/Default/Cookies']: 'SENTINELCOOKIE', [config + '/chromium/Default/Preferences']: '{"sentinel":3}', [config + '/chrome-flags.conf']: '--sentinel-switch\n', [config + '/chromium-flags.conf']: '--sentinel-switch\n', [data + '/fonts/own.txt']: 'a font' })) { mkdirSync(`${at}/${f}`.replace(/\/[^/]*$/, ''), { recursive: true }); writeFileSync(`${at}/${f}`, x); } };
  const NAMES = ['XDG_CONFIG_HOME', 'XDG_DATA_HOME', 'XDG_CACHE_HOME'];
  for (const named of [false, true]) test(`Chrome gets others beside its profile, ${named ? 'also where the system names them' : 'where the user has the usual ones'}, and only finds the fonts`, async () => {
    const p = person(), said = p.home + '/said', stand = `${dir}/stand${n}`; if (named) Object.assign(p.env, { XDG_CONFIG_HOME: p.user + '/c', XDG_DATA_HOME: p.user + '/d', XDG_CACHE_HOME: 'not/a/whole/path' }); const [config, data] = named ? ['c', 'd'] : ['.config', '.local/share']; lived(p.user, config, data); const was = tree(p.user);
    // a stand-in that says what it was given, writes where it was told to, and ends
    writeFileSync(stand, `#!/bin/sh\nenv > '${said}'\nfor d in "$XDG_CONFIG_HOME" "$XDG_DATA_HOME" "$XDG_CACHE_HOME"; do echo x > "$d/left"; done\nexit 3\n`); chmodSync(stand, 0o755);
    for (const _ of [1, 2]) await run({ ...p.env, WEB_READER_CHROME: stand }, [A + '/script', ASK, '--fresh']); const E = Object.fromEntries(readFileSync(said, 'utf8').split('\n').map(l => [l.split('=')[0], l.slice(l.indexOf('=') + 1)]));
    expect(NAMES.map(k => E[k])).toEqual(['config', 'data', 'cache'].map(f => `${p.home}/chrome/user/${f}`)); expect(E.HOME).toBe(p.user); expect([readlinkSync(E.XDG_DATA_HOME + '/fonts'), existsSync(E.XDG_CONFIG_HOME + '/fontconfig'), lstatSync(E.XDG_CONFIG_HOME).mode & 0o777]).toEqual([`${p.user}/${data}/fonts`, false, 0o700]); expect(tree(p.user)).toEqual(was);
  });
  test.skipIf(!REAL)('a real visit changes nothing in them, and takes none of the switches there', async () => {
    const p = person(); lived(p.user, '.config', '.local/share'); const was = tree(p.user), r = await run(p.env, [A + '/visit', ASK, '--private', '--browser', 'always']); expect([r.exit, r.out.includes(TEXT)]).toEqual([0, true]);
    // the switches are only looked for where a process can be looked at
    if (existsSync('/proc/self/cmdline')) { const C = readdirSync('/proc').filter(x => /^\d+$/.test(x)).map(x => { try { return readFileSync(`/proc/${x}/cmdline`, 'utf8').replaceAll('\0', ' '); } catch { return ''; } }).filter(c => c.includes(`--user-data-dir=${p.home}/chrome `)); expect(C.length).toBeGreaterThan(0); expect(C.filter(c => c.includes('sentinel'))).toEqual([]); }
    await run(p.env, ['--stop']); expect(tree(p.user)).toEqual(was); expect(files(p.home).filter(f => readFileSync(f, 'latin1').includes('SENTINELCOOKIE'))).toEqual([]);
  });
});

describe.skipIf(!REAL)('a browser without time', () => {
  // the answer to the very last question is held up. the visit has time left, and so the page has it too
  test('that hands the text over late loses nothing, as long as the visit has time', async () => { const { env } = person({ WEB_READER_CHROME: dir + '/late', REAL_CHROME: REAL, HOLD: '6500' }), r = await run(env, [A + '/script', ASK, '--browser', 'always']); expect([r.exit, r.out.includes(TEXT)]).toEqual([0, true]); });
  test('and one that never does is told by what it was, and is no "not found"', async () => { const { env } = person({ WEB_READER_CHROME: dir + '/late', REAL_CHROME: REAL, HOLD: '60000' }), r = await run(env, [A + '/script', ASK, '--browser', 'always', '--timeout', '9']); expect([r.exit, r.out.trim()]).toEqual([2, `NO PAGE: 127.0.0.1:${s.port} timed out: the page stood open in the browser and did not hand over its text.`]); });
  test('one that was ended is started again, behind the slow line as well', async () => { const { env, home } = person({ WEB_READER_CHROME: dir + '/late', REAL_CHROME: REAL }), go = () => run(env, [A + '/script', ASK, '--fresh', '--browser', 'always']); expect((await go()).exit).toBe(0); const pid = +readFileSync(home + '/chrome.pid', 'utf8'); process.kill(pid, 'SIGTERM'); for (let k = 0; k < 200 && existsSync(home + '/chrome.pid'); k++) await Bun.sleep(25); const r = await go(); expect([r.exit, r.out.includes(TEXT), +readFileSync(home + '/chrome.pid', 'utf8') !== pid]).toEqual([0, true, true]); });
});
