// links, several pages, the import, the stdio server and the login file. every page is invented and served by this file, and every
// request is written down, so a test can say what was asked for and what was not.
import { test, expect, beforeAll, afterAll, describe, setDefaultTimeout } from 'bun:test';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, chmodSync, symlinkSync, readdirSync, readFileSync } from 'fs';
import { tmpdir } from 'os';
import { fromHtml, fromPlain } from '../src/page.js';
import { linksOf, mediaOf } from '../src/view.js';

const ROOT = import.meta.dir + '/..', dir = mkdtempSync(tmpdir() + '/web-reader-if-'), log = [], H = (b, o = {}) => new Response(b, { ...o, headers: { 'content-type': 'text/html; charset=utf-8', ...(o.headers || {}) } });
// one test makes up to twenty calls, each a process of its own
setDefaultTimeout(40e3);
let busy = 0, most = 0, server, base, n = 0;
const PAGE = {
  '/guide/': () => H(`<title>Guide</title><nav><a href="/">Start</a><a href="/">Start</a></nav><main><h1 id=top>Guide</h1><p>See the <a href="fees.html">fee list</a>, the <a href="#bikes">bikes part</a>, <a href="//other.example/x?a=1&amp;b=2">a partner</a>, <a href="mailto:a@b.c">mail us</a>, <a href="/old">old rules</a>, <a href="/mine?sid=1">my area</a>, <a href="/denied">staff</a>, <a href="javascript:go()">menu</a> and <a href="fees.html#boats">boat fees</a>.</p><h2 id=bikes>Bikes</h2><p>Bikes park free.</p><figure><img src="a.jpg" alt="A crane" srcset="a-2.jpg 640w, a-3.jpg 1280w"><figcaption>At <i>dusk</i></figcaption></figure></main>`),
  '/guide/fees.html': () => H('<title>Fees</title><h1>Fees</h1><p>A tent costs 9 euros.</p><h2 id=boats>Boats</h2><p>A boat costs 20 euros.</p>', { headers: { 'set-cookie': 'track=1' } }),
  '/old': () => new Response('', { status: 302, headers: { location: '/rules/new/' } }), '/rules/new/': () => H('<title>Rules</title><h1>Rules</h1><p>Read the <a href="fire">fire rules</a>.</p>'), '/rules/new/fire': () => H('<title>Fire</title><h1>Fire</h1><p>No open fires after 22:00.</p>'),
  '/based': () => H('<title>B</title><base href="/guide/"><h1 id=x>B</h1><p><a href="fees.html">fees</a> <a href="#x">x</a></p>'), '/denied': () => H('no', { status: 403 }), '/quiet': () => H('no', { status: 429 }), '/never': () => H('<p>never asked</p>'),
  '/away': () => new Response('', { status: 302, headers: { location: 'https://other.example/' } }),
  '/member': () => H('<title>Members area - log in</title><h1>Log in</h1><p>Membership costs 30 euros per year.</p><form action=/send method=post><input name=u><input type=password></form>'),
  '/gate': () => H('<title>Log in</title><h1>Log in</h1><p>Please sign in to your account.</p><form><input type=password></form>'),
};
beforeAll(() => { server = Bun.serve({ port: 0, async fetch(q) { const u = new URL(q.url), m = /^\/n(\d)$/.exec(u.pathname); log.push({ path: u.pathname + u.search, method: q.method, cookie: q.headers.get('cookie'), referer: q.headers.get('referer') }); if (m) { busy++; most = Math.max(most, busy); await Bun.sleep(60); busy--; return H(`<title>N${m[1]}</title><p>Room ${m[1]} costs ${m[1]}0 euros.</p>`); } return PAGE[u.pathname]?.() || H('', { status: 404 }); } }); base = `http://localhost:${server.port}`; });
afterAll(() => { server.stop(true); rmSync(dir, { recursive: true, force: true }); });
const home = () => { const h = `${dir}/h${n++}`; mkdirSync(h, { recursive: true }); return h; }, asked = path => log.filter(l => l.path === path).length;
async function read(args, at = home(), env = {}) { const c = Bun.spawn([process.execPath, ROOT + '/read.js', ...args], { env: { ...process.env, WEB_READER_HOME: at, WEB_READER_CHROME: '/nowhere', WEB_READER_NO_MODEL: '1', ...env }, stdout: 'pipe', stderr: 'pipe' }); const [out, err] = await Promise.all([new Response(c.stdout).text(), new Response(c.stderr).text()]); return { out, err, exit: await c.exited, get json() { return JSON.parse(out); } }; }

describe('links', () => {
  test('every link has a number, its words and the address it really leads to', async () => {
    const at = home(), r = (await read([base + '/guide/', '--links', '--json'], at)).json, L = Object.fromEntries(r.links.map(l => [l.label, l])); expect(r.exit).toBe(0);
    expect([L['fee list'].address, L['fee list'].kind]).toEqual([base + '/guide/fees.html', 'page']); expect([L['bikes part'].kind, L['bikes part'].address]).toEqual(['here', base + '/guide/#bikes']); expect([L['a partner'].kind, L['a partner'].address]).toEqual(['other_site', 'http://other.example/x?a=1&b=2']); expect(L['mail us'].kind).toBe('none'); expect(L.menu.kind).toBe('none'); expect(r.left_out).toBe(2);
    const rest = (await read([base + '/guide/', '--links', '--rest', '--json'], at)).json; expect(rest.links.map(l => [l.label, l.address, l.times])).toEqual([['Start', base + '/', 2]]);
    expect((await read([base + '/old', '--links', '--json'], at)).json.links[0].address).toBe(base + '/rules/new/fire'); expect((await read([base + '/based', '--links', '--json'], at)).json.links.map(l => l.address)).toEqual([base + '/guide/fees.html', base + '/guide/#x']);
  });
  test('--follow opens the linked page alone, without the first page, a cookie or a referrer', async () => {
    const at = home(), id = (await read([base + '/guide/', '--links', '--json'], at)).json.links.find(l => l.label === 'fee list').id; log.length = 0;
    const r = await read([base + '/guide/', '--follow', id, 'How much does a tent cost?', '--json'], at), j = r.json; expect([r.exit, j.source.final, j.source.followed.label], r.out).toEqual([0, base + '/guide/fees.html', 'fee list']); expect(log).toEqual([{ path: '/guide/fees.html', method: 'GET', cookie: null, referer: null }]);
    expect((await read([base + '/guide/', '--follow', id], at)).out).toContain('A tent costs 9 euros.'); expect(log.length).toBe(1);
  });
  test('a link to a place opens that place', async () => {
    const at = home(), L = (await read([base + '/guide/', '--links', '--json'], at)).json.links, id = t => L.find(l => l.label === t).id; log.length = 0;
    const here = await read([base + '/guide/', '--follow', id('bikes part')], at); expect(here.out).toContain('Bikes park free.'); expect(here.out).not.toContain('fee list'); expect(log.length).toBe(0);
    const there = await read([base + '/guide/', '--follow', id('boat fees')], at); expect(there.out).toContain('A boat costs 20 euros.'); expect(there.out).not.toContain('A tent'); expect(asked('/guide/fees.html')).toBe(1);
  });
  test('other sites, other schemes, sessions, stale and made up ids are refused without a request', async () => {
    const at = home(), L = (await read([base + '/guide/', '--links', '--json'], at)).json.links, id = t => L.find(l => l.label === t).id; log.length = 0;
    for (const [t, why] of [['a partner', 'http://other.example/x?a=1&b=2'], ['mail us', 'not a page'], ['menu', 'not a page'], ['my area', 'session']]) { const r = await read([base + '/guide/', '--follow', id(t)], at); expect([t, r.exit]).toEqual([t, 64]); expect(r.out).toContain(why); }
    for (const bad of [id('staff').replace(/L\d+/, 'L99'), 'zzzzz:L1', id('staff').replace('L', ''), 'L3']) expect((await read([base + '/guide/', '--follow', bad], at)).exit).toBe(64); expect(log.length).toBe(0);
    expect((await read([base + '/guide/', '--follow', id('staff')], at)).exit).toBe(2); expect((await read([base + '/guide/', '--follow', id('staff')], at)).exit).toBe(2); expect(asked('/denied')).toBe(1);
  });
  test('a link that sends the reader off the site ends there', async () => { const at = home(); PAGE['/hop'] = () => H('<h1>Hop</h1><p><a href="/away">partner</a></p>'); const id = (await read([base + '/hop', '--links', '--json'], at)).json.links[0].id, r = await read([base + '/hop', '--follow', id], at); expect(r.exit).toBe(2); expect(r.out).toContain('another site, https://other.example/'); });
  test('from https nothing leads down to http', () => { const d = fromHtml('<p><a href="http://harbour.com/x">x</a> <a href="https://b.harbour.com/y">y</a> <a href="https://u:p@harbour.com/z">z</a></p>'); d.page = d.blocks; expect(linksOf(d, 'https://harbour.com/').map(l => l.kind)).toEqual(['other_site', 'page', 'other_site']); });
  test('pictures are listed and none is fetched', async () => { log.length = 0; const m = (await read([base + '/guide/', '--media', '--json'])).json.media; expect(m.map(({ kind, text, caption, address, variants }) => ({ kind, text, caption, address, variants }))).toEqual([{ kind: 'image', text: 'A crane', caption: 'At dusk', address: base + '/guide/a.jpg', variants: [{ address: base + '/guide/a-2.jpg', size: '640w' }, { address: base + '/guide/a-3.jpg', size: '1280w' }] }]); expect(log.map(l => l.path)).toEqual(['/guide/']); });
  test('odd markup: labels from pictures and names, late pictures, films, text files', () => {
    const d = fromHtml('<h1>A</h1><p><a href=" /x "><img src=i.png alt="Home page"></a> <a href="y" aria-label="Next"><svg><title>arrow</title></svg></a> <a href="http://[bad">bad</a></p><picture><source srcset="l.webp 2x" type="image/webp"><img data-src="p.jpg" src="data:image/gif;base64,AAAA" alt=""></picture><video poster=p.png><source src=v.mp4><track src=t.vtt srclang=en kind=captions></video><iframe src="//films.example/1" title="A film"></iframe><p data-x="<a href=/no>">end</p>'); d.page = d.blocks;
    expect(linksOf(d, 'https://a.example/d/').map(l => [l.label, l.address, l.kind])).toEqual([['Home page', 'https://a.example/x', 'page'], ['Next', 'https://a.example/d/y', 'page'], ['bad', 'http://[bad', 'none']]);
    const m = mediaOf(d, 'https://a.example/d/'); expect(m.map(x => [x.kind, x.address])).toEqual([['image', 'https://a.example/d/i.png'], ['image', 'https://a.example/d/p.jpg'], ['video', ''], ['embed', 'https://films.example/1']]); expect(m[1].variants).toEqual([{ address: 'https://a.example/d/l.webp', size: '2x', type: 'image/webp' }]); expect(m[2].tracks[0].address).toBe('https://a.example/d/t.vtt');
    const t = fromPlain('# T\n\n- see [the rules](r.md) and ![map](m.png)\n\nMore at https://b.example/c.\n'); t.page = t.blocks; expect(linksOf(t, 'https://a.example/d/t.md').map(l => [l.label, l.address, l.kind])).toEqual([['the rules', 'https://a.example/d/r.md', 'page'], ['https://b.example/c', 'https://b.example/c', 'other_site']]);
  });
});

describe('several pages', () => {
  test('keep their order and their own state', async () => {
    const r = await read([base + '/guide/fees.html', base + '/denied', base + '/rules/new/fire', 'How much does a tent cost?', '--json']), j = r.json; expect([r.exit, j.status, j.counts]).toEqual([3, 'mixed', { answered: 1, no_page: 1, not_found: 1 }]); expect(j.pages.map(p => [p.source.requested, p.status])).toEqual([[base + '/guide/fees.html', 'answered'], [base + '/denied', 'no_page'], [base + '/rules/new/fire', 'not_found']]); expect(JSON.stringify(j.pages[0].parts)).toContain('9 euros');
    const t = await read([base + '/guide/fees.html', base + '/denied', '--outline']); expect(t.exit).toBe(3); expect(t.out).toContain(`== 1/2 ${base}/guide/fees.html (exit 0)`); expect(t.out).toContain(`== 2/2 ${base}/denied (exit 2)\nNO PAGE`); expect(t.out.trim()).toEndWith('[2 pages: 1 ok, 1 no page]');
    expect((await read([base + '/denied', base + '/rules/new/fire', 'How much does a tent cost?'])).exit).toBe(3); expect((await read([base + '/denied', base + '/quiet', '--text'])).exit).toBe(2);
  });
  test('one request at a time for one site, the same page once, and none after it asks for quiet', async () => {
    most = 0; log.length = 0; const all = Array.from({ length: 6 }, (_, i) => `${base}/n${i + 1}`), r = await read([...all, all[0], 'How much does the room cost?', '--json']); expect(r.json.pages.map(p => p.exit)).toEqual(Array(7).fill(0)); expect(most).toBe(1); expect(log.length).toBe(6);
    const q = await read([base + '/quiet', base + '/never', '--text']); expect(q.exit).toBe(2); expect(q.out).toContain('was not asked'); expect(asked('/never')).toBe(0);
  });
  test('sites are read side by side, but not more than four', async () => {
    most = 0; const all = Array.from({ length: 6 }, (_, i) => `http://127.0.0.${i + 1}:${server.port}/n${i + 1}`), many = Bun.serve({ port: 0, hostname: '0.0.0.0', async fetch() { busy++; most = Math.max(most, busy); await Bun.sleep(120); busy--; return H('<p>Room 1 costs 10 euros.</p>'); } });
    const r = await read([...all.map(u => u.replace(server.port, many.port)), 'How much does the room cost?']); many.stop(true); expect(r.exit, r.out).toBe(0); expect(most).toBeGreaterThan(1); expect(most).toBeLessThanOrEqual(4);
  });
  test('a call that makes no sense asks no page', async () => { log.length = 0; const two = [base + '/guide/', base + '/denied']; for (const a of [[...Array(11).fill(base + '/guide/'), 'x y'], [...two, '--section', 'a1b2c:1'], [...two, '--follow', 'a1b2c:L1'], [...two, 'ftp://x y'.split(' ')[0], '--text', '--outline'], [base + '/guide/', base + '/x?sid=1', '--text'], [...two, 'What?', '--text']]) expect((await read(a)).exit).toBe(64); expect(log.length).toBe(0); });
});

test('a public page with a login form is the same page whatever was asked before', async () => {
  const q = 'How much does membership cost per year?', calls = [[q], ['--text'], [q, '--fresh'], ['--outline'], ['Who is the director?'], [q], ['--text', '--fresh'], [q]], want = c => c[0] === 'Who is the director?' ? 2 : 0;
  for (const order of [calls, [...calls].reverse()]) { const at = home(); for (const c of order) { const r = await read([base + '/member', ...c], at); expect([c, r.exit], r.out).toEqual([c, want(c)]); if (c[0] === q) expect(r.out).toContain('30 euros'); } }
  const at = home(); log.length = 0; for (const c of calls) expect((await read([base + '/gate', ...c], at)).exit).toBe(2); expect(asked('/gate')).toBe(1); expect(log.every(l => l.method === 'GET')).toBe(true);
});

describe('import', () => {
  test('gives the same as the command line, and throws for nothing', async () => {
    const at = home(), file = `${dir}/use.js`; writeFileSync(file, `import { read, readAll, check } from ${JSON.stringify(ROOT + '/api.js')}; const b = process.argv[2]; console.log(JSON.stringify([await read(b + '/guide/fees.html', 'How much does a tent cost?'), await read(b + '/denied', { view: 'text' }), await read(b + '/guide/', { view: 'text', login: 'x' }), await read(b + '/guide/'), await readAll([b + '/guide/', b + '/denied'], { view: 'links' }), await check()]));`);
    const c = Bun.spawn([process.execPath, file, base], { env: { ...process.env, WEB_READER_HOME: at, WEB_READER_CHROME: '/nowhere', WEB_READER_NO_MODEL: '1' }, stdout: 'pipe' }), [a, no, odd, none, all, can] = JSON.parse(await new Response(c.stdout).text()), cli = (await read([base + '/guide/fees.html', 'How much does a tent cost?', '--json'], at)).json;
    expect(a.parts).toEqual(cli.parts); expect(a.text).toContain('A tent costs 9 euros.'); expect([no.status, odd.status, none.status]).toEqual(['no_page', 'usage', 'usage']); expect(all.pages.map(p => p.status)).toEqual(['ok', 'no_page']); expect(can.can.several.most).toBe(10);
  });
});

describe('stdio server', () => {
  // a client written from the protocol's own rules, sharing no code with the server
  function client(args = [], env = {}) { const p = Bun.spawn([process.execPath, ROOT + '/mcp.js', ...args], { env: { ...process.env, WEB_READER_HOME: home(), WEB_READER_CHROME: '/nowhere', WEB_READER_NO_MODEL: '1', ...env }, stdin: 'pipe', stdout: 'pipe', stderr: 'pipe' }), got = new Map(), waits = new Map(), lines = []; let id = 0;
    const loop = (async () => { let rest = ''; const d = new TextDecoder(); for await (const c of p.stdout) { rest += d.decode(c, { stream: true }); const L = rest.split('\n'); rest = L.pop(); for (const l of L) { const m = JSON.parse(l); lines.push(m); if (waits.has(m.id)) { waits.get(m.id)(m); waits.delete(m.id); } else got.set(m.id, m); } } })();
    const raw = s => { p.stdin.write(s); p.stdin.flush(); }, wait = k => got.has(k) ? Promise.resolve(got.get(k)) : new Promise(ok => waits.set(k, ok)), ask = (method, params, k = ++id) => { raw(JSON.stringify({ jsonrpc: '2.0', id: k, method, ...(params ? { params } : {}) }) + '\n'); return wait(k); };
    return { p, raw, wait, ask, lines, tool: async (name, a) => (await ask('tools/call', { name, arguments: a })).result, end: async () => { p.stdin.end(); const x = await p.exited; await loop; return x; } }; }
  const hello = c => c.ask('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '1' } });
  test('introduces itself, lists its tools and ends with its input', async () => {
    const c = client(), h = await hello(c); expect(h.result.protocolVersion).toBe('2025-06-18'); expect(h.result.capabilities).toEqual({ tools: {} }); c.raw('{"jsonrpc":"2.0","method":"notifications/initialized"}\n');
    const { tools } = (await c.ask('tools/list')).result; expect(tools.map(t => t.name)).toEqual(['read_page', 'read_pages', 'follow_link', 'crawl_site', 'check']); for (const t of tools) expect([t.inputSchema.type, t.inputSchema.additionalProperties]).toEqual(['object', false]); expect(JSON.stringify(tools)).not.toMatch(/login|cookie|password|profile|command|file/i);
    expect((await c.ask('ping')).result).toEqual({}); expect((await client().ask('initialize', { protocolVersion: '1999-01-01' })).result.protocolVersion).toBe('2025-11-25'); expect(await c.end()).toBe(0); expect(await new Response(c.p.stderr).text()).toBe('');
  });
  test('answers with text and with the same evidence as the command line', async () => {
    const c = client(['--allow-local']); await hello(c); const a = await c.tool('read_page', { url: base + '/guide/fees.html', question: 'How much does a tent cost?' }), s = a.structuredContent; expect(a.isError).toBeUndefined(); expect(a.content[0].text).toContain('A tent costs 9 euros.'); expect([s.status, s.parts[0].passages[0].lines.at(-1).text]).toEqual(['answered', 'A tent costs 9 euros.']);
    const no = await c.tool('read_page', { url: base + '/guide/fees.html', question: 'Who is the captain?' }); expect([no.structuredContent.status, no.isError]).toEqual(['not_found', undefined]); const x = await c.tool('read_page', { url: base + '/denied', view: 'text' }); expect([x.isError, x.structuredContent.status]).toEqual([true, 'no_page']);
    const l = (await c.tool('read_page', { url: base + '/guide/', view: 'links' })).structuredContent.links, id = t => l.find(k => k.label === t).id; expect((await c.tool('follow_link', { url: base + '/guide/', link: id('fee list'), question: 'How much does a boat cost?' })).content[0].text).toContain('20 euros'); expect((await c.tool('follow_link', { url: base + '/guide/', link: id('a partner') })).isError).toBe(true);
    const all = await c.tool('read_pages', { urls: [base + '/guide/fees.html', base + '/denied'], question: 'How much does a tent cost?' }); expect(all.structuredContent.pages.map(p => p.status)).toEqual(['answered', 'no_page']);
    const cut = await c.tool('read_page', { url: base + '/guide/', view: 'text', limit: 200 }); expect(cut.structuredContent.status).toBe('ok'); expect(cut.content[0].text).not.toContain('--'); await c.end();
  });
  test('says what is wrong with a call and goes on', async () => {
    const c = client(['--allow-local']); await hello(c); log.length = 0;
    for (const [a, word] of [[{}, 'url'], [{ url: 5, question: 'x' }, 'type string'], [{ url: base, cookies: 'a=b' }, 'no argument cookies'], [{ url: base, login: '/etc/passwd' }, 'no argument login'], [{ url: 'file:///etc/passwd', view: 'text' }, 'not a web address'], [{ url: base }, 'a question or a view'], [{ url: base, view: 'dom' }, 'one of'], [{ url: base, view: 'text', limit: 5 }, 'between'], [{ url: base, question: 'a b', view: 'text' }, 'no question']]) { const r = await c.tool('read_page', a); expect([r.isError, r.structuredContent.status]).toEqual([true, 'usage']); expect(r.content[0].text).toContain(word); expect(r.content[0].text).not.toContain('--'); }
    expect((await c.tool('read_pages', { urls: Array(11).fill(base) })).isError).toBe(true); expect(log.length).toBe(0);
    expect((await c.ask('tools/call', { name: 'shell', arguments: {} })).error.code).toBe(-32602); expect((await c.ask('resources/list')).error.code).toBe(-32601); expect((await c.ask('initialize', {})).error.code).toBe(-32602); c.raw('{nope\n'); expect((await c.wait(null)).error.code).toBe(-32700); c.raw('{"id":77,"method":"ping"}\n[]\n'); expect((await c.ask('ping')).result).toEqual({}); expect(c.lines.filter(l => l.error?.code === -32600).length).toBe(2); await c.end();
  });
  test('a message may come in pieces, two at once, and a cancelled one gets no answer', async () => {
    const c = client(['--allow-local']); await hello(c); const m = JSON.stringify({ jsonrpc: '2.0', id: 'š', method: 'ping' }) + '\n', b = new TextEncoder().encode(m); c.p.stdin.write(b.slice(0, 24)); c.p.stdin.flush(); await Bun.sleep(30); c.p.stdin.write(b.slice(24)); c.p.stdin.flush(); expect((await c.wait('š')).result).toEqual({});
    const call = k => JSON.stringify({ jsonrpc: '2.0', id: k, method: 'tools/call', params: { name: 'read_page', arguments: { url: `${base}/n${k}`, question: 'How much does the room cost?' } } }) + '\n'; c.raw(call(1 + 6) + call(2 + 6) + '{"jsonrpc":"2.0","method":"notifications/cancelled","params":{"requestId":8}}\n'); expect((await c.wait(7)).result.content[0].text).toContain('70 euros'); await c.end(); expect(c.lines.some(l => l.id === 8)).toBe(false);
  });
  test('without --allow-local this machine is out of reach', async () => { const c = client(); await hello(c); log.length = 0; for (const url of [base + '/guide/', 'http://192.168.0.1/', 'http://[::1]/', 'printer.lan']) expect((await c.tool('read_page', { url, view: 'text' })).content[0].text).toContain('on this machine or its network'); expect((await c.tool('read_pages', { urls: [base + '/guide/'], view: 'text' })).structuredContent.pages[0].status).toBe('usage'); expect(log.length).toBe(0); await c.end(); });
  test('opens no port', async () => { const c = client(); await hello(c); if (process.platform === 'linux') { const mine = new Set(readdirSync(`/proc/${c.p.pid}/fd`).map(f => { try { return require('fs').readlinkSync(`/proc/${c.p.pid}/fd/${f}`); } catch { return ''; } }).filter(x => x.startsWith('socket:')).map(x => x.slice(8, -1))), open = ['tcp', 'tcp6'].flatMap(f => readFileSync(`/proc/${c.p.pid}/net/${f}`, 'utf8').split('\n').slice(1)).map(l => l.trim().split(/\s+/)).filter(f => f[3] === '0A' && mine.has(f[9])); expect(open).toEqual([]); } await c.end(); });
});

describe('login file', () => {
  const SECRET = 'inv3nted-value-for-this-test', PRIVATE = 'Your balance is 4711 credits.', seen = []; let tls, site, other, ca, file;
  const write = (o, mode = 0o600, name = 'login.json') => { const f = `${dir}/${name}`; rmSync(f, { force: true }); writeFileSync(f, typeof o === 'string' ? o : JSON.stringify(o)); chmodSync(f, mode); return f; }, good = (more = {}) => ({ origin: site, paths: ['/account/'], expires: new Date(Date.now() + 36e5).toISOString(), cookies: { sid: SECRET }, ...more });
  const kept = at => readdirSync(at, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => f.name + readFileSync(`${f.parentPath}/${f.name}`, 'utf8')).join('\n'), go = (path, args, at, f = file) => read([(path.startsWith('http') ? '' : site) + path, ...args, '--login', f], at, { NODE_EXTRA_CA_CERTS: ca });
  beforeAll(() => {
    if (!Bun.which('openssl')) return; ca = dir + '/cert.pem'; const r = Bun.spawnSync(['openssl', 'req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes', '-keyout', dir + '/key.pem', '-out', ca, '-days', '2', '-subj', '/CN=localhost', '-addext', 'subjectAltName=DNS:localhost,IP:127.0.0.1'], { stderr: 'ignore' }); if (!r.success) return;
    tls = Bun.serve({ port: 0, tls: { cert: readFileSync(ca), key: readFileSync(dir + '/key.pem') }, fetch(q) { const u = new URL(q.url), own = q.headers.get('cookie') === 'sid=' + SECRET; seen.push([u.host, u.pathname, q.headers.get('cookie')]); const go = to => new Response('', { status: 302, headers: { location: to } });
      if (u.pathname === '/account/out') return go('/public/'); if (u.pathname === '/account/host') return go(`https://127.0.0.1:${tls.port}/account/`); if (u.pathname === '/account/in') return go('/account/'); if (u.pathname === '/account/no') return H('no ' + SECRET, { status: 403 }); if (u.pathname === '/account/form') return H('<title>Log in</title><form><input type=password></form>'); if (u.pathname === '/account/shell') return H('<title>App</title><div id=root></div><script src=/a.js></script><script>1</script>');
      return own && u.pathname.startsWith('/account') ? H(`<title>Account</title><h1>Account</h1><p>${PRIVATE}</p>`, { headers: { 'set-cookie': 'sid=other' } }) : H('<title>Hello</title><h1>Hello</h1><p>Anybody can read this short line.</p>'); } });
    site = `https://localhost:${tls.port}`; other = `https://127.0.0.1:${tls.port}`; file = write(good());
  });
  afterAll(() => tls?.stop(true));
  const can = () => !!tls;
  test('the cookies reach the named host and path, and nothing of the page is kept', async () => { if (!can()) return; const at = home(); seen.length = 0;
    const r = await go('/account/', ['What is my balance?'], at); expect(r.exit, r.out + r.err).toBe(0); expect(r.out).toContain('4711'); expect(seen).toEqual([[new URL(site).host, '/account/', 'sid=' + SECRET]]); expect(r.out + r.err).not.toContain(SECRET); expect(kept(at)).not.toMatch(/4711|inv3nted|localhost/);
    const j = await go('/account/in', ['--text', '--json'], at); expect(j.exit, j.out).toBe(0); expect([j.json.source.copy, j.json.blocks.at(-1).id, j.json.blocks.at(-1).text]).toEqual([null, null, PRIVATE]); expect(kept(at)).not.toMatch(/4711|inv3nted|localhost/);
    // the next ordinary call knows nothing of it
    const after = await read([site + '/account/', '--text'], at, { NODE_EXTRA_CA_CERTS: ca }); expect(after.out).toContain('Anybody can read this'); expect(seen.at(-1)[2]).toBe(null);
  });
  test('they go nowhere else, also when the page sends the reader on', async () => { if (!can()) return; const at = home(); seen.length = 0;
    for (const p of ['/account/out', '/account/host']) { const r = await go(p, ['--text'], at); expect([p, r.exit], r.out).toEqual([p, 2]); expect(r.out).not.toContain(SECRET); } expect(seen.map(s => s[1])).toEqual(['/account/out', '/account/host']);
    for (const p of ['/public/', '/accounting', '/account/../public/', '/account/%2e%2e%2fpublic', other + '/account/', site.replace('https', 'http') + '/account/']) expect([p, (await go(p, ['--text'], at)).exit]).toEqual([p, 64]); expect(seen.length).toBe(2);
  });
  test('a refusal ends the call, and nothing is tried in another way', async () => { if (!can()) return; const at = home(); seen.length = 0;
    for (const [p, why] of [['/account/no', 'refused (403)'], ['/account/form', 'still asks for a login'], ['/account/shell', 'not opened in the browser']]) { const r = await go(p, ['--text'], at); expect([p, r.exit], r.out).toEqual([p, 2]); expect(r.out).toContain(why); expect(r.out + r.err).not.toContain(SECRET); } expect(seen.length).toBe(3); expect(kept(at)).not.toMatch(/inv3nted|localhost/);
    // the site refused an ordinary reader: a login is not a second try
    await read([site + '/account/no', '--text'], at, { NODE_EXTRA_CA_CERTS: ca }); seen.length = 0; expect((await go('/account/no', ['--text'], at)).exit).toBe(2); expect(seen.length).toBe(0);
  });
  test('a file that is open to others, not a file, expired or not exact is not used, and the message does not repeat it', async () => { if (!can()) return; const at = home(); seen.length = 0; const link = dir + '/link.json'; rmSync(link, { force: true }); symlinkSync(file, link); mkdirSync(dir + '/folder', { recursive: true });
    const bad = [write(good(), 0o640, 'a'), link, dir + '/folder', dir + '/missing', write('{"cookies":{"sid":"' + SECRET + '"', 0o600, 'b'), ...[{ expires: '2020-01-01T00:00:00Z' }, { expires: '2099-01-01T00:00:00Z' }, { expires: SECRET }, { origin: 'https://localhost' }, { origin: site + '/' }, { origin: site.replace('https', 'http') }, { origin: 'https://*.example.com' }, { paths: [] }, { paths: ['account'] }, { paths: ['/a/../'] }, { cookies: {} }, { cookies: { sid: SECRET + '\r\nx: y' } }, { cookies: { 'a b': SECRET } }, { password: SECRET }].map((m, i) => write(good(m), 0o600, 'c' + i))];
    for (const f of bad) { const r = await go('/account/', ['--text'], at, f); expect([f, r.exit], r.out).toEqual([f, 64]); expect(r.out + r.err).not.toContain('inv3nted'); } expect(seen.length).toBe(0); });
  test('only one plain read takes it', async () => { if (!can()) return; const at = home(); seen.length = 0; for (const a of [['--debug', '--text'], ['--text', '--fresh'], ['--follow', 'a1b2c:L1'], ['--section', 'a1b2c:1'], ['--text', '--limit', '500'], [site + '/account/x', '--text']]) expect([a, (await go('/account/', a, at)).exit]).toEqual([a, 64]); expect(seen.length).toBe(0); });
});
