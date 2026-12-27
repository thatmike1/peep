// a page is read in the browser, and nothing it does while it is read sends anything. an invented site writes down every request it gets, over
// http and over https, where nobody between could see a method. the same site has pages that are only read, and those still give their text
import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from 'bun:test';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { CLOSED, closed, entered, recorders, words } from './v2-safety-closed.js';
import { ASK, READS, TEXT, TRIES, UNSAID, quay } from './v2-safety-site.js';
setDefaultTimeout(240e3);
const ROOT = import.meta.dir + '/..', CHROME = ['google-chrome-stable', 'google-chrome', 'chromium', 'chromium-browser'].some(c => Bun.which(c)), LANES = 4, sites = []; let dir, cert, env;
beforeAll(async () => {
  dir = mkdtempSync(tmpdir() + '/web-reader-sb-'); mkdirSync(dir + '/bin'); mkdirSync(dir + '/h');
  // a page may ask the system to open a program for "mailto:" and the like. what would be started here only leaves a line, and the one page that does
  // it is opened in a closed place or not at all. all lanes run in there, since they share a browser
  recorders(dir + '/bin', dir + '/opened');
  if (Bun.which('openssl') && Bun.spawnSync(['openssl', 'req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes', '-keyout', dir + '/key.pem', '-out', dir + '/cert.pem', '-days', '2', '-subj', '/CN=localhost', '-addext', 'subjectAltName=DNS:localhost,IP:127.0.0.1'], { stderr: 'ignore' }).success) cert = { cert: dir + '/cert.pem', key: dir + '/key.pem' };
  env = { ...process.env, PATH: dir + '/bin:' + process.env.PATH, WEB_READER_HOME: dir + '/h', WEB_READER_NO_MODEL: '1', ...(cert ? { NODE_EXTRA_CA_CERTS: cert.cert } : {}) };
  for (let i = 0; i < LANES; i++) sites.push(quay(), ...(cert ? [quay({ tls: cert })] : [])); await Promise.all(sites.map(s => s.ready));
});
afterAll(async () => { await Bun.spawn([process.execPath, ROOT + '/read.js', '--stop'], { env, stdout: 'ignore' }).exited; for (const s of sites) s.stop(); rmSync(dir, { recursive: true, force: true }); });
// what is known of how a browser of this home ended, for a test that lost it
const ends = h => ['chrome.end', 'late.log'].map(f => { try { return readFileSync(`${h}/${f}`, 'utf8').trim().split('\n').slice(-6).join(' / '); } catch { return ''; } }).filter(Boolean).join(' // ');
// one program for each lane reads its pages one after another, as an agent would, and says after each what came
async function lane(site, names, kind, mine = env) {
  const code = `import { read } from ${JSON.stringify(ROOT + '/api.js')}; for await (const line of console) { if (!line) continue; const [url, given] = JSON.parse(line), r = await read(url, given); await Bun.sleep(350); console.log(JSON.stringify({ exit: r.exit, status: r.status, text: r.text, error: r.error })); }`, cmd = [...(CLOSED ? closed(dir, dir + '/bin') : []), process.execPath, '-e', code], c = Bun.spawn(cmd, { env: mine, stdin: 'pipe', stdout: 'pipe', stderr: 'pipe' }), err = new Response(c.stderr).text(), out = c.stdout.getReader(), D = new TextDecoder(); let rest = '', doing = '';
  const next = async () => { for (;;) { const i = rest.indexOf('\n'); if (i >= 0) { const l = rest.slice(0, i); rest = rest.slice(i + 1); return JSON.parse(l); } const { value, done } = await out.read(); if (done) { const exit = await c.exited; entered(cmd, c, await err, mine); throw new Error(`the lane ended at ${kind}/${doing}: ${exit}, ${c.signalCode}, and said: ${words(await err, dir, mine)}`); } rest += D.decode(value); } }, got = {}, pid = () => { try { return readFileSync(mine.WEB_READER_HOME + '/chrome.pid', 'utf8'); } catch { return 'none'; } }, ended = () => ends(mine.WEB_READER_HOME);
  for (let n; (n = names.shift());) { site.clear(); doing = n; const from = Date.now(), was = pid(); const how = READS[n]?.how || {}; c.stdin.write(JSON.stringify([`${site.base}/${kind}/${n}`, { ...(how.view ? {} : { question: ASK }), fresh: true, ...how }]) + '\n'); c.stdin.flush(); const r = await next(); got[n] = { ...r, told: `exit ${r.exit} after ${((Date.now() - from) / 1000).toFixed(1)} s, begun at ${((from - T0) / 1000).toFixed(1)} s, browser ${was} then ${pid()}${was === pid() ? '' : ` (${ended()})`}, asked ${site.asked.map(x => x.method + ' ' + x.path).join(', ') || 'nothing'}: ${r.error || r.text.slice(0, 300)}`, deeds: site.deeds(), unsaid: site.unsaid(), own: site.asked.filter(x => x.path === `/${kind}/${n}`).length, paths: site.asked.map(x => x.method + ' ' + x.path) }; }
  c.stdin.end(); await c.exited; entered(cmd, c, await err, mine); return got;
}
// a page without its text is told with all that is known of it, and never only by its name
const T0 = Date.now(), lost = (names, got, says = () => TEXT) => Object.fromEntries(names.filter(n => !got[n].text.includes(says(n))).map(n => [n, got[n].told]));
const all = async (names, kind, tls, mine) => { const use = sites.filter(s => s.base.startsWith('https') === tls), left = [...names]; return Object.assign({}, ...await Promise.all(use.map(s => lane(s, left, kind, mine)))); };

describe.skipIf(!CHROME)('while a page is read', () => {
  // the pages with forms apart from the others, so that neither takes too long on a slow machine
  for (const tls of [false, true]) for (const forms of [false, true]) test(`nothing is sent and no deed is done${forms ? ' by a form' : ''}, ${tls ? 'https' : 'http'}`, async () => {
    if (tls && !cert) return; const names = Object.keys(TRIES).filter(n => /form/.test(n) === forms && (CLOSED || n !== 'program')), got = await all(names, 'try', tls);
    expect(Object.fromEntries(names.map(n => [n, got[n].deeds]))).toEqual(Object.fromEntries(names.map(n => [n, []])));
    // and the page is asked for once, although a plain request comes first and the browser after it
    // one that loads itself again and again gets that twice more, since some pages show their text only the second time
    // another number is told with all that is known of it: none at all is a browser that ended early, and that is no second request
    const often = forms ? [] : ['reload']; expect(names.filter(n => got[n].own !== 1).map(n => often.includes(n) ? n : `${n}, asked for ${got[n].own} times: ${got[n].told}`)).toEqual(often); if (!forms) expect(got.reload.own, got.reload.told).toBe(3);
    // what the page says is read all the same. two of them leave for an address that acts, and then there is no page
    const away = forms ? [] : ['go-deed', 'refresh-deed'], without = lost(names, got); for (const n of away) { expect([n, n in without]).toEqual([n, true]); delete without[n]; } expect(without).toEqual({}); for (const n of forms ? [] : ['go-deed', 'refresh-deed']) expect([n, got[n].exit, /may change something/.test(got[n].text), /yourself if you mean it/.test(got[n].text)]).toEqual([n, 2, true, false]);
    expect(existsSync(dir + '/opened') ? readFileSync(dir + '/opened', 'utf8') : '').toBe('');
  });
  for (const tls of [false, true]) test(`pages that need a browser still give their text, ${tls ? 'https' : 'http'}`, async () => {
    if (tls && !cert) return; const names = Object.keys(READS), got = await all(names, 'read', tls), open = names.filter(n => !READS[n].needs);
    expect(lost(open, got, n => READS[n].says)).toEqual({}); expect(names.flatMap(n => got[n].deeds)).toEqual([]);
    // a text that comes only in answer to something sent is not there, and that is no "not found"
    for (const n of names.filter(n => READS[n].needs)) expect([n, got[n].text.includes(TEXT), got[n].exit === 1, got[n].exit === 0]).toEqual([n, false, false, false]);
  });
  // why a frame goes somewhere is told on another line than that it goes there. here that line is always slow, as it is on a busy machine now and then
  test('a form stays here however late its reason comes, and an ordinary step is still taken', async () => {
    const h = dir + '/late', bin = dir + '/bin/late'; mkdirSync(h); writeFileSync(bin, `#!/bin/sh\nexec '${process.execPath}' '${import.meta.dir}/v2-safety-late.js' "$@"\n`); chmodSync(bin, 0o755); const real = ['google-chrome-stable', 'google-chrome', 'chromium', 'chromium-browser'].map(c => Bun.which(c)).find(Boolean), slow = { ...env, WEB_READER_HOME: h, WEB_READER_CHROME: bin, REAL_CHROME: real };
    try { const names = Object.keys(TRIES).filter(n => /^form/.test(n)), got = await all(names, 'try', false, slow); expect(Object.fromEntries(names.map(n => [n, got[n].deeds]))).toEqual(Object.fromEntries(names.map(n => [n, []]))); expect(lost(names, got)).toEqual({});
      const reads = Object.keys(READS).filter(n => /^frame/.test(n)), r = await all(reads, 'read', false, slow); expect(lost(reads, r)).toEqual({}); expect(reads.flatMap(n => r[n].deeds)).toEqual([]); }
    finally { await Bun.spawn([process.execPath, ROOT + '/read.js', '--stop'], { env: slow, stdout: 'ignore' }).exited; }
  });
  // --stop, somebody who ends it by hand, a fault of its own: whoever reads in it is told, and doesn't wait for a browser that is gone
  test('a browser that is closed in the middle of a visit ends the visit, and the next call starts another', async () => {
    const site = sites.find(s => !s.base.startsWith('https')); site.clear(); const h = dir + '/shut', own = { ...env, WEB_READER_HOME: h }; mkdirSync(h); const go = how => { const c = Bun.spawn([process.execPath, ROOT + '/read.js', site.base + '/read/list', ASK, '--fresh', '--browser', 'always', ...how], { env: own, stdout: 'pipe', stderr: 'pipe' }); return new Response(c.stdout).text().then(async t => [await c.exited, t]); }, stop = () => Bun.spawn([process.execPath, ROOT + '/read.js', '--stop'], { env: own, stdout: 'ignore' }).exited;
    try { const first = go(['--wait', '20s']); for (let i = 0; i < 400 && !site.asked.some(x => x.path === '/api/list'); i++) await Bun.sleep(50); const t = Date.now(); await stop(); const [exit, text] = await first, told = () => `${text.slice(0, 300)} (${ends(h)})`; expect([exit, text.includes('the browser on this machine was closed meanwhile'), Date.now() - t < 8000], told()).toEqual([2, true, true]); const [again, says] = await go([]); expect([again, says.includes(TEXT)], `the call after it: ${says.slice(0, 300)} (${ends(h)})`).toEqual([0, true]); } finally { await stop(); }
  });
  // the limit of all this, written down so that nobody takes it for more: such an address may do something, and nothing tells
  test('a GET to an address that says nothing goes out, and nothing else does', async () => {
    const names = Object.keys(UNSAID), got = await all(names, 'unsaid', false); expect(Object.fromEntries(names.map(n => [n, got[n].unsaid]))).toEqual(Object.fromEntries(names.map(n => [n, UNSAID[n].asks]))); expect(names.flatMap(n => got[n].deeds)).toEqual([]);
  });
});
