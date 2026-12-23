// a read stays on the page's own site and goes by one name, in the plain request and in the browser.
// the browser part needs a real Chrome and is skipped without one. two loopback names stand for two sites.
import { test, expect, beforeAll, afterAll, describe } from 'bun:test';
import { mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { siteOf, plain } from '../src/get.js';
import { within, isPrivate, local } from '../src/site.js';
import { gate } from '../src/gate.js';

const READER = import.meta.dir + '/../read.js', home = mkdtempSync(tmpdir() + '/web-reader-edge-'), html = (s, h = {}) => new Response(s, { headers: { 'content-type': 'text/html', ...h } });
const CHROME = ['google-chrome-stable', 'google-chrome', 'chromium', 'chromium-browser'].some(c => Bun.which(c)), leaks = [], names = new Set();
const bomb = Bun.gzipSync(Buffer.alloc(120e6, 'a '));
let site, other, base, elsewhere;
const shell = script => html(`<!doctype html><title>App</title><div id="root"></div><script>${script}</script>`);
beforeAll(() => {
  other = Bun.serve({ port: 0, hostname: '127.0.0.1', fetch(q, srv) { leaks.push(`${q.method} ${new URL(q.url).pathname} from ${q.headers.get('referer')}`); if (q.headers.get('upgrade')) return srv.upgrade(q) ? undefined : new Response(''); return html('<title>Elsewhere</title><p>The storage limit is 7 GB.</p>', { 'access-control-allow-origin': '*' }); }, websocket: { message() {} } });
  elsewhere = `http://127.0.0.1:${other.port}`;
  site = Bun.serve({ port: 0, hostname: 'localhost', fetch(q) { const p = new URL(q.url).pathname; names.add(`${q.headers.get('user-agent')}|${/headless/i.test(q.headers.get('sec-ch-ua') || '')}`);
    if (p === '/near') return Response.redirect('/page', 302); if (p === '/far' || p === '/far-late') return Response.redirect(elsewhere + '/landing?secret=1', 302);
    if (p === '/page') return html('<title>Here</title><p>The storage limit is 100 GB per account.</p>');
    if (p === '/bomb') return new Response(bomb, { headers: { 'content-type': 'text/html', 'content-encoding': 'gzip' } });
    if (p === '/drip') return new Response(new ReadableStream({ async pull(c) { c.enqueue('<p>more</p>'); await Bun.sleep(100); } }), { headers: { 'content-type': 'text/html' } });
    if (p === '/data') return Response.json({ text: 'The storage limit is 250 GB per workspace.' });
    if (p === '/app') return shell(`fetch('/data').then(r=>r.json()).then(d=>{root.innerHTML='<p>'+d.text+'</p>'})`);
    if (p === '/leaky') return shell(`const E='${elsewhere}';new Image().src=E+'/pixel';fetch(E+'/api').catch(()=>{});navigator.sendBeacon(E+'/beacon','x');try{new WebSocket(E.replace('http','ws')+'/ws')}catch{};const l=document.createElement('link');l.rel='preconnect';l.href=E;document.head.append(l);const f=document.createElement('iframe');f.src=E+'/frame';document.body.append(f);new Worker(URL.createObjectURL(new Blob(["fetch('"+E+"/worker').catch(()=>{})"])));fetch('/data').then(r=>r.json()).then(d=>{root.innerHTML='<p>'+d.text+'</p>'})`);
    if (p === '/jump') return shell(`location.href='${elsewhere}/jumped'`); if (p === '/hop') return shell(`location.href='/far-late'`);
    if (p === '/fed') return shell(`fetch('${elsewhere}/feed').then(r=>r.text()).then(t=>{root.innerHTML=t}).catch(()=>{})`);
    if (p === '/turned-away') return q.headers.get('sec-fetch-dest') ? new Response('no', { status: 403 }) : shell('1');
    return new Response('', { status: 404 }); } });
  base = `http://localhost:${site.port}`;
});
const read = async p => { const c = Bun.spawn([process.execPath, READER, base + p, 'What is the storage limit?'], { env: { ...process.env, WEB_READER_HOME: home, WEB_READER_NO_MODEL: '1' }, stdout: 'pipe', stderr: 'pipe' }); const out = await new Response(c.stdout).text(); return { out, exit: await c.exited }; };
afterAll(async () => { await Bun.spawn([process.execPath, READER, '--stop'], { env: { ...process.env, WEB_READER_HOME: home, WEB_READER_NO_MODEL: '1' }, stdout: 'ignore' }).exited; site.stop(true); other.stop(true); await Bun.sleep(300); rmSync(home, { recursive: true, force: true }); });

test('one owner, one site', () => {
  const same = (a, b) => siteOf('https://' + a) === siteOf('https://' + b);
  expect(same('docs.example.com', 'www.example.com')).toBe(true); expect(same('a.example.co.uk', 'b.example.co.uk')).toBe(true); expect(same('example.com', 'example.org')).toBe(false);
  for (const [a, b] of [['north.k12.ca.us', 'south.k12.ca.us'], ['one.eu.org', 'two.eu.org'], ['a.ts.net', 'b.ts.net'], ['co.uk', 'a.co.uk'], ['one.internal', 'two.internal'], ['a.files.lan', 'b.files.lan']]) expect(same(a, b), a).toBe(false);
  expect(same('one.co.uk', 'two.co.uk')).toBe(false); expect(same('one.github.io', 'two.github.io')).toBe(false); expect(same('a.s3.amazonaws.com', 'b.s3.amazonaws.com')).toBe(false); expect(same('example.com', 'example.com.evil.net')).toBe(false);
});
test('the same owner on another scheme or port', () => {
  for (const [a, b, ok] of [['http://example.com/', 'https://www.example.com/', true], ['https://example.com/', 'http://example.com/', false], ['https://example.com/', 'https://example.com:8443/', false], ['https://example.com/', 'wss://live.example.com/', true], ['https://example.com/', 'ftp://example.com/', false], ['https://example.com/', 'file:///etc/passwd', false], ['http://localhost:81/', 'http://localhost:82/', false], ['http://localhost:81/', 'http://localhost:81/x', true]]) expect(within(a, b), a + ' to ' + b).toBe(ok);
});
test('a public name may not lead into the local network', async () => {
  for (const ip of ['127.0.0.1', '10.1.2.3', '192.168.1.1', '169.254.169.254', '100.100.100.100', '::1', 'fd00::1', 'fe80::1', '::ffff:192.168.1.1', '64:ff9b::7f00:1', '0.0.0.0', 'nonsense']) expect(isPrivate(ip), ip).toBe(true);
  for (const ip of ['1.1.1.1', '172.32.0.1', '2606:4700::1111', '::ffff:8.8.8.8']) expect(isPrivate(ip), ip).toBe(false);
  expect(local('http://localhost:1/')).toBe(true); expect(local('http://printer.lan/')).toBe(true); expect(local('http://example.com/')).toBe(false);
  let hits = 0; const inside = Bun.serve({ port: 0, hostname: '127.0.0.1', fetch: () => (hits++, html('<p>The storage limit is 3 GB.</p>')) }), resolve = async () => [{ address: '1.1.1.1' }, { address: '127.0.0.1' }];
  const r = await plain(`http://example.com:${inside.port}/`, { resolve }); inside.stop(true);
  expect(r.error).toContain('private address'); expect(r.body).toBe(''); expect(hits).toBe(0);
});
test('the gate passes the page\'s own site and nothing else', async () => {
  const g = await gate(base + '/'), ask = (u, o) => fetch(u, { proxy: g.address, headers: { 'user-agent': 'Mozilla/5.0 (compatible; web-reader/0.1; local reading tool)' }, ...o }).then(r => r.status, () => 0);
  expect(await ask(base + '/page')).toBe(200); expect(await ask(elsewhere + '/x')).toBe(403); expect(await ask('https://example.com/')).toBe(0); expect(leaks).toEqual([]); expect([...g.refused].sort()).toEqual(['127.0.0.1', 'example.com']);
  g.close(); const small = await gate(base + '/', { bytes: 50 }); expect(await fetch(base + '/page', { proxy: small.address, headers: { 'user-agent': 'Mozilla/5.0 (compatible; web-reader/0.1; local reading tool)' } }).then(r => r.text()).catch(() => 'cut')).not.toContain('100 GB per account.</p>'); expect(small.full).toBe(true); small.close();
});
test('NO_PROXY does not open a way around the gate', async () => { const c = Bun.spawn([process.execPath, READER, base + '/far', 'What is the storage limit?'], { env: { ...process.env, WEB_READER_HOME: home, NO_PROXY: '*', no_proxy: '*' }, stdout: 'pipe' }); await new Response(c.stdout).text(); expect(await c.exited).toBe(2); expect(leaks).toEqual([]); });
test('too much, and too slow, end the read', async () => {
  const before = process.memoryUsage().rss, r = await plain(base + '/bomb'); expect(r.error).toContain('too big'); expect(r.body).toBe(''); expect(process.memoryUsage().rss - before).toBeLessThan(110e6);
  const from = Date.now(), slow = await plain(base + '/drip', { limit: 700 }); expect(slow.error).toBe('timed out'); expect(Date.now() - from).toBeLessThan(1500);
}, 15000);
test('an address with a password in it is not read', async () => { const c = Bun.spawn([process.execPath, READER, 'https://me:secret@example.com/', 'What is it?'], { stdout: 'pipe', env: { ...process.env, WEB_READER_HOME: home, WEB_READER_NO_MODEL: '1' } }); const t = await new Response(c.stdout).text(); expect(await c.exited).toBe(64); expect(t).not.toContain('secret'); });
test('a redirect inside the site is followed, one to another site is not', async () => {
  const a = await read('/near'); expect(a.exit, a.out).toBe(0); expect(a.out).toContain('100 GB');
  const b = await read('/far'); expect(b.exit, b.out).toBe(2); expect(b.out).toContain('another site'); expect(b.out).not.toContain('secret'); expect(leaks).toEqual([]);
});
describe.skipIf(!CHROME)('in the browser', () => {
  test('a page built by script is read, and nothing it tries elsewhere gets out', async () => { for (const p of ['/app', '/leaky']) { const r = await read(p); expect(r.exit, r.out).toBe(0); expect(r.out).toContain('250 GB per workspace'); } expect(leaks).toEqual([]); }, 20000);
  test('a page that leaves for another site is not followed', async () => { for (const p of ['/jump', '/hop']) { const r = await read(p); expect(r.exit, r.out).toBe(2); } expect(leaks).toEqual([]); }, 20000);
  test('content that lives on another site is a page not read, not "not found"', async () => { const r = await read('/fed'); expect(r.exit, r.out).toBe(2); expect(r.out).toContain('outside the site'); expect(leaks).toEqual([]); }, 20000);
  test('a public name that leads into the local network is not opened', async () => {
    const code = `import { browser } from ${JSON.stringify(import.meta.dir + '/../src/get.js')}; const s = Bun.serve({ port: 0, hostname: '127.0.0.1', fetch: () => (console.log('HIT'), new Response('x')) }); console.log(JSON.stringify(await browser('http://example.com:' + s.port + '/', { resolve: async () => [{ address: '127.0.0.1' }] }))); process.exit()`;
    const c = Bun.spawn([process.execPath, '-e', code], { env: { ...process.env, WEB_READER_HOME: home, WEB_READER_NO_MODEL: '1' }, stdout: 'pipe' }), t = await new Response(c.stdout).text(); expect(t).toContain('private address'); expect(t).not.toContain('HIT');
  }, 20000);
  test('a refusal met in the browser is final', async () => { const r = await read('/turned-away'); expect(r.exit, r.out).toBe(2); }, 20000);
  test('the browser gives the same name as the plain request', () => { expect([...names].length, [...names].join('\n')).toBe(1); expect([...names][0]).toContain('web-reader'); });
});
