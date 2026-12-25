// a page is read in the browser, and nothing it does while it is read sends anything. an invented site writes down every request it gets, over
// http and over https, where nobody between could see a method. the same site has pages that are only read, and those still give their text
import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from 'bun:test';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { ASK, READS, TEXT, TRIES, UNSAID, quay } from './v2-safety-site.js';
setDefaultTimeout(120e3);
const ROOT = import.meta.dir + '/..', CHROME = ['google-chrome-stable', 'google-chrome', 'chromium', 'chromium-browser'].some(c => Bun.which(c)), LANES = 4, sites = []; let dir, cert, env;
beforeAll(async () => {
  dir = mkdtempSync(tmpdir() + '/web-reader-sb-'); mkdirSync(dir + '/bin'); mkdirSync(dir + '/h');
  // a page may ask the system to open a program for "mailto:" and the like. what would be started here only leaves a line
  writeFileSync(dir + '/bin/xdg-open', `#!/bin/sh\necho "$@" >> ${dir}/opened\n`); chmodSync(dir + '/bin/xdg-open', 0o755);
  if (Bun.which('openssl') && Bun.spawnSync(['openssl', 'req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes', '-keyout', dir + '/key.pem', '-out', dir + '/cert.pem', '-days', '2', '-subj', '/CN=localhost', '-addext', 'subjectAltName=DNS:localhost,IP:127.0.0.1'], { stderr: 'ignore' }).success) cert = { cert: dir + '/cert.pem', key: dir + '/key.pem' };
  env = { ...process.env, PATH: dir + '/bin:' + process.env.PATH, WEB_READER_HOME: dir + '/h', WEB_READER_NO_MODEL: '1', ...(cert ? { NODE_EXTRA_CA_CERTS: cert.cert } : {}) };
  for (let i = 0; i < LANES; i++) sites.push(quay(), ...(cert ? [quay({ tls: cert })] : [])); await Promise.all(sites.map(s => s.ready));
});
afterAll(async () => { await Bun.spawn([process.execPath, ROOT + '/read.js', '--stop'], { env, stdout: 'ignore' }).exited; for (const s of sites) s.stop(); rmSync(dir, { recursive: true, force: true }); });
// one program for each lane reads its pages one after another, as an agent would, and says after each what came
async function lane(site, names, kind) {
  const code = `import { read } from ${JSON.stringify(ROOT + '/api.js')}; for await (const line of console) { if (!line) continue; const [url, given] = JSON.parse(line), r = await read(url, given); await Bun.sleep(350); console.log(JSON.stringify({ exit: r.exit, status: r.status, text: r.text, error: r.error })); }`, c = Bun.spawn([process.execPath, '-e', code], { env, stdin: 'pipe', stdout: 'pipe', stderr: 'inherit' }), out = c.stdout.getReader(), D = new TextDecoder(); let rest = '';
  const next = async () => { for (;;) { const i = rest.indexOf('\n'); if (i >= 0) { const l = rest.slice(0, i); rest = rest.slice(i + 1); return JSON.parse(l); } const { value, done } = await out.read(); if (done) throw new Error('the lane ended'); rest += D.decode(value); } }, got = {};
  for (let n; (n = names.shift());) { site.clear(); const how = READS[n]?.how || {}; c.stdin.write(JSON.stringify([`${site.base}/${kind}/${n}`, { ...(how.view ? {} : { question: ASK }), fresh: true, ...how }]) + '\n'); c.stdin.flush(); const r = await next(); got[n] = { ...r, deeds: site.deeds(), unsaid: site.unsaid(), own: site.asked.filter(x => x.path === `/${kind}/${n}`).length, paths: site.asked.map(x => x.method + ' ' + x.path) }; }
  c.stdin.end(); await c.exited; return got;
}
const all = async (names, kind, tls) => { const use = sites.filter(s => s.base.startsWith('https') === tls), left = [...names]; return Object.assign({}, ...await Promise.all(use.map(s => lane(s, left, kind)))); };

describe.skipIf(!CHROME)('while a page is read', () => {
  for (const tls of [false, true]) test(`nothing is sent and no deed is done, ${tls ? 'https' : 'http'}`, async () => {
    if (tls && !cert) return; const names = Object.keys(TRIES), got = await all(names, 'try', tls);
    expect(Object.fromEntries(names.map(n => [n, got[n].deeds]))).toEqual(Object.fromEntries(names.map(n => [n, []])));
    // and the page is asked for once, although a plain request comes first and the browser after it
    // one that loads itself again and again gets that twice more, since some pages show their text only the second time
    expect(names.filter(n => got[n].own !== 1)).toEqual(['reload']); expect(got.reload.own).toBe(3);
    // what the page says is read all the same. two of them leave for an address that acts, and then there is no page
    expect(names.filter(n => !got[n].text.includes(TEXT)).sort()).toEqual(['go-deed', 'refresh-deed']); for (const n of ['go-deed', 'refresh-deed']) expect([n, got[n].exit, /may change something/.test(got[n].text), /yourself if you mean it/.test(got[n].text)]).toEqual([n, 2, true, false]);
    expect(existsSync(dir + '/opened') ? readFileSync(dir + '/opened', 'utf8') : '').toBe('');
  });
  for (const tls of [false, true]) test(`pages that need a browser still give their text, ${tls ? 'https' : 'http'}`, async () => {
    if (tls && !cert) return; const names = Object.keys(READS), got = await all(names, 'read', tls), open = names.filter(n => !READS[n].needs);
    expect(Object.fromEntries(open.map(n => [n, got[n].text.includes(READS[n].says) || got[n].text]))).toEqual(Object.fromEntries(open.map(n => [n, true]))); expect(names.flatMap(n => got[n].deeds)).toEqual([]);
    // a text that comes only in answer to something sent is not there, and that is no "not found"
    for (const n of names.filter(n => READS[n].needs)) expect([n, got[n].text.includes(TEXT), got[n].exit === 1, got[n].exit === 0]).toEqual([n, false, false, false]);
  });
  // the limit of all this, written down so that nobody takes it for more: such an address may do something, and nothing tells
  test('a GET to an address that says nothing goes out, and nothing else does', async () => {
    const names = Object.keys(UNSAID), got = await all(names, 'unsaid', false); expect(Object.fromEntries(names.map(n => [n, got[n].unsaid]))).toEqual(Object.fromEntries(names.map(n => [n, UNSAID[n].asks]))); expect(names.flatMap(n => got[n].deeds)).toEqual([]);
  });
});
