// a page may lead to an address that is none of the web, and Chrome hands that to a program of the system. nothing may come of it here. such a page is
// opened only in a closed place (v2-safety-closed.js), in Chrome as the reader starts it and with all that keeps it apart. where something is set wrong
// on purpose there is no browser at all, only a stand-in that opens nothing. Chrome asks for such a program only once after its start, so every case
// has a browser of its own
import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from 'bun:test';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { CLOSED, OPENERS, closed, lie, recorders } from './v2-safety-closed.js';
import { ASK, TEXT, quay } from './v2-safety-site.js';
setDefaultTimeout(120e3);
const ROOT = import.meta.dir + '/..', REAL = ['google-chrome-stable', 'google-chrome', 'chromium', 'chromium-browser'].map(c => Bun.which(c)).find(Boolean), used = []; let dir, site, plain, P, n = 0;
// what the reader takes for a browser that came up. it listens, answers to its name and does nothing else
const STAND_IN = `import { mkdirSync, writeFileSync } from 'fs'; const at = process.argv.find(a => a.startsWith('--user-data-dir=')).slice(16), name = '/devtools/browser/' + crypto.randomUUID(); mkdirSync(at, { recursive: true }); process.on('SIGTERM', () => process.exit(0));
const s = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch(q, s) { return q.headers.get('upgrade') ? s.upgrade(q) ? undefined : new Response('', { status: 400 }) : Response.json({ webSocketDebuggerUrl: 'ws://127.0.0.1:' + s.port + name }); }, websocket: { message(w, m) { const d = JSON.parse(m); if (d.method === 'Browser.close') process.exit(0); w.send(JSON.stringify({ id: d.id, error: { message: 'a stand-in' } })); } } }); writeFileSync(at + '/DevToolsActivePort', s.port + '\\n' + name);`;
const html = (b, more = {}) => new Response('<!doctype html><title>Quay</title>' + b, { headers: { 'content-type': 'text/html', ...more } }), show = `const show=x=>{const m=document.createElement('main');m.innerHTML='<h1>Quay</h1><p>'+x+'</p>';document.body.append(m)};`;
const PAGES = {
  // what a rule for documents could take from a page that is only read
  '/group': () => html(`<body><script>${show}show(${JSON.stringify(TEXT)})</script>`, { 'cross-origin-opener-policy': 'same-origin', 'content-security-policy': "script-src 'unsafe-inline'" }),
  '/domain': () => html(`<body><script>${show}document.domain=location.hostname;show(${JSON.stringify(TEXT)}+(document.domain===location.hostname?'':' no'))</script>`),
  '/keeps': () => html(`<body><iframe src="/part" width=500 height=300></iframe><script>${show}localStorage.k='14';document.cookie='c=quay';window.open('/part');const f=document.querySelector('iframe');f.onload=()=>show('A night at the '+document.cookie.slice(2)+' costs '+localStorage.k+' '+f.contentDocument.querySelector('b').textContent+'.')</script>`),
  '/part': () => html('<b>euros</b>'), '/off': () => new Response('', { status: 302, headers: { location: 'mailto:a@b.test?subject=x' } }), '/holds': () => html(`<body><p>${TEXT}</p><iframe src="/off" width=300 height=200></iframe>`),
};
beforeAll(async () => { dir = mkdtempSync(tmpdir() + '/wr-ou-'); site = quay(); await site.ready; plain = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch: q => PAGES[new URL(q.url).pathname]?.() || new Response('', { status: 404 }) }); P = `http://127.0.0.1:${plain.port}`; writeFileSync(dir + '/stand-in.js', STAND_IN); });
afterAll(async () => { await Promise.all(used.map(p => run(p, ['--stop']))); site.stop(); plain.stop(true); rmSync(dir, { recursive: true, force: true }); });
// nobody's user, nobody's home, and the recorder first in the PATH, as the real programs are found
const person = () => { const at = `${dir}/p${++n}`, bin = at + '/bin'; for (const d of [at, bin, at + '/user', at + '/home', at + '/tmp']) mkdirSync(d, { mode: 0o700 }); recorders(bin, at + '/opened'); const p = { at, bin, home: at + '/home', env: { PATH: bin + ':' + process.env.PATH, HOME: at + '/user', XDG_CONFIG_HOME: at + '/user/c', XDG_DATA_HOME: at + '/user/d', XDG_CACHE_HOME: at + '/user/k', TMPDIR: at + '/tmp', DBUS_SESSION_BUS_ADDRESS: 'disabled:', WEB_READER_HOME: at + '/home', WEB_READER_NO_MODEL: '1', PULSE_SINK: 'agent_silence', BUN_RUNTIME_TRANSPILER_CACHE_PATH: '0' } }; used.push(p); return p; };
async function start(p, cmd) { const c = Bun.spawn(cmd, { env: p.env, stdin: 'ignore', stdout: 'pipe', stderr: 'pipe' }), [out, err] = await Promise.all([new Response(c.stdout).text(), new Response(c.stderr).text()]); return { exit: await c.exited, out: out + err }; }
const run = (p, args, { file = 'read.js', within = [] } = {}) => start(p, [...within, process.execPath, `${ROOT}/${file}`, ...args]), inside = p => closed(p.at, p.bin);
const opened = p => existsSync(p.at + '/opened') ? readFileSync(p.at + '/opened', 'utf8').trim().split('\n') : [], visit = (p, u, more) => run(p, [u, ASK, '--fresh', '--browser', 'always', '--wait', '2s'], more);

describe.skipIf(!CLOSED)('a page that leads to another program', () => {
  // without this one the others would prove nothing. no browser and no page: each opener is only asked for its version, by its name and by where it lies
  test('would leave a line in the closed place, which has no way to a session', async () => {
    const p = person(), all = lie(), r = await start(p, [...inside(p), '/bin/sh', '-c', `for o in "$@"; do "$o" --version; done; ls -A /run/user /tmp/.X11-unix 2>/dev/null | grep -v ':$'; echo "[$DISPLAY$WAYLAND_DISPLAY$XDG_RUNTIME_DIR$DBUS_SESSION_BUS_ADDRESS]"`, 'sh', ...OPENERS, ...all.map(([, at]) => at)]);
    expect(opened(p)).toEqual([...OPENERS, ...all.map(([o]) => o)].map(o => o + ' --version')); expect(r.out.trim()).toBe('[disabled:]');
  });
  for (const file of ['read.js', 'peep.js']) test.skipIf(!REAL)(`starts none by ${file}, and its text is read`, async () => { const p = person(), r = await run(p, [site.base + '/try/program', ASK, '--browser', 'always', '--wait', '2s'], { file, within: inside(p) }); expect([r.exit, r.out.includes(TEXT), opened(p)]).toEqual([0, true, []]); });
  test.skipIf(!REAL)('nor does a site that sends the browser or a frame there', async () => { const p = person(), within = inside(p), a = await visit(p, P + '/off', { within }), b = await visit(p, P + '/holds', { within }); expect([a.exit, a.out.includes('NO PAGE'), b.out.includes(TEXT), opened(p)]).toEqual([2, true, true, []]); });
});

// a script that starts Chrome and sets something of its own, as some systems have one. a stand-in is all it starts here
describe.skipIf(process.platform !== 'linux')('a browser that could reach the programs of the system', () => {
  const by = (p, line = ':') => { const own = p.at + '/starter'; writeFileSync(own, `#!/bin/sh\n${line}\nexec '${process.execPath}' '${dir}/stand-in.js' "$@"\n`); chmodSync(own, 0o755); p.env.WEB_READER_CHROME = own; site.clear(); return visit(p, site.base + '/read/list'); };
  test('is told from one that could not, and that one is used', async () => { const p = person(), r = await by(p); expect(r.out).not.toContain('Chrome did not start'); expect([existsSync(p.home + '/chrome.shut'), existsSync(p.home + '/chrome.pid')]).toEqual([true, true]); });
  for (const [what, line] of [['its PATH has them first', p => `export PATH='${p.bin}':"$PATH"`], ['it is given a bus', p => `export DBUS_SESSION_BUS_ADDRESS='unix:path=${p.at}/nobody'`]]) test(`since ${what}, no page is opened in it, that is said, and it is ended`, async () => {
    const p = person(), r = await by(p, line(p)); expect([r.exit, r.out.includes(TEXT)]).toEqual([2, false]); expect(r.out).toContain('Chrome did not start: it could not be kept from opening other programs'); expect([site.asked, opened(p)]).toEqual([[], []]);
    expect([existsSync(p.home + '/chrome.shut'), existsSync(p.home + '/chrome.pid')]).toEqual([false, false]); expect(readdirSync('/proc').filter(x => /^\d+$/.test(x)).filter(x => { try { return readFileSync(`/proc/${x}/cmdline`, 'utf8').includes(`--user-data-dir=${p.home}/chrome\0`); } catch { return false; } })).toEqual([]);
  });
});

describe.skipIf(!REAL)('pages that are only read', () => {
  test('give their text under that rule: one with a window group of its own, one that sets its domain, one with a frame, a store, a cookie and a second window', async () => { const p = person(); for (const u of ['/group', '/domain', '/keeps']) { const r = await visit(p, P + u); expect([u, r.exit, r.out.includes(TEXT), r.out.includes(' no')]).toEqual([u, 0, true, false]); } expect(opened(p)).toEqual([]); });
});
