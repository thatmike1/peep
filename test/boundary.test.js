// a read stays on the page's own site and goes by one name, in the plain request and in the browser.
// the browser part needs a real Chrome and is skipped without one. two loopback names stand for two sites.
import { test, expect, beforeAll, afterAll, describe } from 'bun:test';
import { mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { siteOf } from '../src/get.js';

const READER = import.meta.dir + '/../read.js', home = mkdtempSync(tmpdir() + '/web-reader-edge-'), html = (s, h = {}) => new Response(s, { headers: { 'content-type': 'text/html', ...h } });
const CHROME = ['google-chrome-stable', 'google-chrome', 'chromium', 'chromium-browser'].some(c => Bun.which(c)), leaks = [], names = new Set();
let site, other, base, elsewhere;
const shell = script => html(`<!doctype html><title>App</title><div id="root"></div><script>${script}</script>`);
beforeAll(() => {
  other = Bun.serve({ port: 0, hostname: '127.0.0.1', fetch(q, srv) { leaks.push(`${q.method} ${new URL(q.url).pathname} from ${q.headers.get('referer')}`); if (q.headers.get('upgrade')) return srv.upgrade(q) ? undefined : new Response(''); return html('<title>Elsewhere</title><p>The storage limit is 7 GB.</p>', { 'access-control-allow-origin': '*' }); }, websocket: { message() {} } });
  elsewhere = `http://127.0.0.1:${other.port}`;
  site = Bun.serve({ port: 0, hostname: 'localhost', fetch(q) { const p = new URL(q.url).pathname; names.add(`${q.headers.get('user-agent')}|${/headless/i.test(q.headers.get('sec-ch-ua') || '')}`);
    if (p === '/near') return Response.redirect('/page', 302); if (p === '/far' || p === '/far-late') return Response.redirect(elsewhere + '/landing?secret=1', 302);
    if (p === '/page') return html('<title>Here</title><p>The storage limit is 100 GB per account.</p>');
    if (p === '/data') return Response.json({ text: 'The storage limit is 250 GB per workspace.' });
    if (p === '/app') return shell(`fetch('/data').then(r=>r.json()).then(d=>{root.innerHTML='<p>'+d.text+'</p>'})`);
    if (p === '/leaky') return shell(`const E='${elsewhere}';new Image().src=E+'/pixel';fetch(E+'/api').catch(()=>{});navigator.sendBeacon(E+'/beacon','x');try{new WebSocket(E.replace('http','ws')+'/ws')}catch{};const l=document.createElement('link');l.rel='preconnect';l.href=E;document.head.append(l);const f=document.createElement('iframe');f.src=E+'/frame';document.body.append(f);new Worker(URL.createObjectURL(new Blob(["fetch('"+E+"/worker').catch(()=>{})"])));fetch('/data').then(r=>r.json()).then(d=>{root.innerHTML='<p>'+d.text+'</p>'})`);
    if (p === '/jump') return shell(`location.href='${elsewhere}/jumped'`); if (p === '/hop') return shell(`location.href='/far-late'`);
    if (p === '/fed') return shell(`fetch('${elsewhere}/feed').then(r=>r.text()).then(t=>{root.innerHTML=t}).catch(()=>{})`);
    if (p === '/turned-away') return q.headers.get('sec-fetch-dest') ? new Response('no', { status: 403 }) : shell('1');
    return new Response('', { status: 404 }); } });
  base = `http://localhost:${site.port}`;
});
const read = async p => { const c = Bun.spawn([process.execPath, READER, base + p, 'What is the storage limit?'], { env: { ...process.env, WEB_READER_HOME: home }, stdout: 'pipe', stderr: 'pipe' }); const out = await new Response(c.stdout).text(); return { out, exit: await c.exited }; };
afterAll(async () => { await Bun.spawn([process.execPath, READER, '--stop'], { env: { ...process.env, WEB_READER_HOME: home }, stdout: 'ignore' }).exited; site.stop(true); other.stop(true); await Bun.sleep(300); rmSync(home, { recursive: true, force: true }); });

test('one owner, one site', () => {
  const same = (a, b) => siteOf('https://' + a) === siteOf('https://' + b);
  expect(same('docs.example.com', 'www.example.com')).toBe(true); expect(same('a.example.co.uk', 'b.example.co.uk')).toBe(true); expect(same('example.com', 'example.org')).toBe(false);
  expect(same('one.co.uk', 'two.co.uk')).toBe(false); expect(same('one.github.io', 'two.github.io')).toBe(false); expect(same('a.s3.amazonaws.com', 'b.s3.amazonaws.com')).toBe(false); expect(same('example.com', 'example.com.evil.net')).toBe(false);
});
test('a redirect inside the site is followed, one to another site is not', async () => {
  const a = await read('/near'); expect(a.exit, a.out).toBe(0); expect(a.out).toContain('100 GB');
  const b = await read('/far'); expect(b.exit, b.out).toBe(2); expect(b.out).toContain('another site'); expect(b.out).not.toContain('secret'); expect(leaks).toEqual([]);
});
describe.skipIf(!CHROME)('in the browser', () => {
  test('a page built by script is read, and nothing it tries elsewhere gets out', async () => { for (const p of ['/app', '/leaky']) { const r = await read(p); expect(r.exit, r.out).toBe(0); expect(r.out).toContain('250 GB per workspace'); } expect(leaks).toEqual([]); }, 20000);
  test('a page that leaves for another site is not followed', async () => { for (const p of ['/jump', '/hop']) { const r = await read(p); expect(r.exit, r.out).toBe(2); } expect(leaks).toEqual([]); }, 20000);
  test('content that lives on another site is a page not read, not "not found"', async () => { const r = await read('/fed'); expect(r.exit, r.out).toBe(2); expect(r.out).toContain('outside the site'); expect(leaks).toEqual([]); }, 20000);
  test('a refusal met in the browser is final', async () => { const r = await read('/turned-away'); expect(r.exit, r.out).toBe(2); }, 20000);
  test('the browser gives the same name as the plain request', () => { expect([...names].length, [...names].join('\n')).toBe(1); expect([...names][0]).toContain('web-reader'); });
});
