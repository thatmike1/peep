// the same rule on every way into the reader: an address that says it does something to something is not asked for, whoever names it, and
// nothing in a call can change that. what is said about it holds no query and no key. and a question stays on this machine
import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from 'bun:test';
import { existsSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import net from 'net';
import { acting, declines, leads, ledger, mayHoldText, misled, placeOf } from '../src/safe.js';
import { gate, wall } from '../src/gate.js';
import { zip } from './zip.js';
setDefaultTimeout(60e3);
const ROOT = import.meta.dir + '/..', CHROME = ['google-chrome-stable', 'google-chrome', 'chromium', 'chromium-browser'].some(c => Bun.which(c)), log = [], heads = [], held = []; let dir, s, A, n = 0, turn = 0, wait = false;
const html = (b, h = '', headers = {}) => new Response(`<!doctype html><title>Quay</title>${h}${b}`, { headers: { 'content-type': 'text/html', ...headers } }), PRICE = '<main><h1>Quay</h1><p>A night at the quay costs 14 euros.</p><p>The harbour office keeps this list by hand and prints it every spring for the crews that come up the river.</p>', ASK = 'What does a night at the quay cost?', go = to => new Response(null, { status: 302, headers: { location: to } });
beforeAll(() => { dir = mkdtempSync(tmpdir() + '/web-reader-sa-');
  s = Bun.serve({ hostname: '127.0.0.1', port: 0, idleTimeout: 60, async fetch(q) { const u = new URL(q.url), p = u.pathname; log.push(`${q.method} ${p}${u.search}`); heads.push(JSON.stringify([q.url, ...q.headers]) + (q.method === 'GET' ? '' : await q.text()));
    if (p === '/robots.txt') return new Response('', { status: 404 }); if (p === '/links') return html(PRICE + '<p><a href="/cart/add/3">Berth</a> <a href="/x7?u=1">Unsubscribe</a> <a href="/more">Berths</a> <a href="/lead">Next</a></p></main>'); if (p === '/lead') return go('/item/12/delete?key=ZEBRA9'); if (p === '/feed') return html(PRICE + '</main>', '<link rel="alternate" type="application/rss+xml" title="News" href="/item/9/delete">');
    // every request gets another number, and a script that shows it. so a text tells which reply it came from
    if (p === '/turn') { const k = ++turn; return html(`<div id=r></div><script>fetch('/number?n=${k}').then(r=>r.text()).then(t=>{r.innerHTML='<main><h1>Quay</h1><p>A night at the quay costs '+t+' euros.</p></main>'})</script>`); }
    if (p === '/number') { if (wait) await new Promise(ok => held.push(ok)); return new Response(String(1000 + +u.searchParams.get('n'))); }
    // a full page, of which one part comes only in answer to something sent. on the other one the script only counts the visit
    if (p === '/half' || p === '/counted') return html(PRICE + `<iframe src="/more" width=300 height=200></iframe><div id=r></div><script>fetch('${p === '/half' ? '/graphql' : '/analytics/hit'}?key=ZEBRA9',{method:'POST',body:'{}'}).then(r=>r.text()).then(t=>{r.textContent=t}).catch(()=>{})</script></main>`);
    if (FILES[p]) { const [type, body, more] = FILES[p]; return new Response(body, { headers: { ...(type ? { 'content-type': type } : {}), ...more } }); }
    if (p === '/mine') return html(`<main><h1>Mine</h1><p>${q.headers.get('cookie') ? 'Signed in.' : 'Nobody.'}</p></main>`);
    if (p === '/drip') return new Response(new ReadableStream({ async pull(c) { c.enqueue(turn++ ? '<p>and more of it</p>' : ''); if (this.n) await Bun.sleep(150); else { this.n = 1; c.enqueue(PRICE); } } }), { headers: { 'content-type': 'text/html' } });
    return html(PRICE + '</main>'); } }); A = `http://127.0.0.1:${s.port}`; });
afterAll(async () => { held.forEach(f => f()); s.stop(true); rmSync(dir, { recursive: true, force: true }); });
const pdf = t => { const o = ['<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[3 0 R]/Count 1>>', '<</Type/Page/Parent 2 0 R/MediaBox[0 0 400 200]/Contents 4 0 R/Resources<</Font<</F 5 0 R>>>>>>', `<</Length ${t.length + 35}>>stream\nBT /F 14 Tf 20 100 Td (${t}) Tj ET    \nendstream`, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>']; let b = '%PDF-1.4\n'; const at = o.map((x, i) => { const k = b.length; b += `${i + 1} 0 obj${x}endobj\n`; return k; }), x = b.length; return b + `xref\n0 6\n0000000000 65535 f \n${at.map(k => String(k).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`; };
const WORD = zip({ 'word/document.xml': '<w:document xmlns:w="w"><w:body><w:p><w:r><w:t>A night at the quay costs 14 euros.</w:t></w:r></w:p></w:body></w:document>' }), LINE = 'A night at the quay costs 14 euros.', DOT = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
// files of the web: what the server calls them, and what they are
const FILES = { '/a.pdf': ['application/pdf', pdf(LINE)], '/b.pdf': ['application/octet-stream', pdf(LINE)], '/c.docx': ['application/octet-stream', WORD], '/plain': ['text/plain', WORD], '/not.docx': ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'Only words.'], '/not.pdf': ['application/pdf', 'Only words.'], '/dot.png': ['image/png', DOT], '/film': ['video/mp4', 'x'], '/unknown': ['application/octet-stream', 'x'], '/vast': ['text/html', LINE.repeat(800e3)], '/vast.docx': ['application/octet-stream', Buffer.alloc(26e6, 'PK')] };
const home = () => `${dir}/h${++n}`, env = (h, more) => ({ ...process.env, WEB_READER_HOME: h, WEB_READER_NO_MODEL: '1', WEB_READER_CHROME: '/nowhere', ...more });
const start = (args, h, more) => Bun.spawn([process.execPath, ...args], { env: env(h, more), stdin: 'pipe', stdout: 'pipe', stderr: 'pipe' }), end = async c => { const [out, err] = await Promise.all([new Response(c.stdout).text(), new Response(c.stderr).text()]); return { out, err, exit: await c.exited }; };
const cli = async (h, ...a) => { const from = log.length, c = start([ROOT + '/read.js', ...a], h); c.stdin.end(); return { ...await end(c), asked: log.slice(from) }; };
const mcp = async (h, calls, more) => { const from = log.length, c = start([ROOT + '/mcp.js', '--allow-local'], h, more); for (const [i, [name, args]] of calls.entries()) c.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: i, method: name ? 'tools/call' : 'tools/list', params: name ? { name, arguments: args } : {} }) + '\n'); c.stdin.end(); const r = await end(c), L = r.out.trim().split('\n').map(l => JSON.parse(l)).sort((a, b) => a.id - b.id); return { results: L.map(l => l.result), asked: log.slice(from) }; };
const DEEDS = ['/unsubscribe?u=17', '/item/12/delete', '/cart/add/3', '/index.php?title=Page&action=delete', '/verify?mail=ann@quay.test', '/list?_method=PUT'], quiet = r => { expect(r).not.toContain('u=17'); expect(r).not.toContain('ann@'); expect(r).not.toContain('ZEBRA9'); };

describe('what an address says', () => {
  test('a deed done to something is not asked for, a page about a deed is', () => {
    for (const p of [...DEEDS, '/accept-invitation/8f3a9c22b1', '/account/close?confirm=1', '/graphql?query=mutation{order}', '/confirm/8f3a9c22b1ffaa00']) expect([p, declines('https://quay.test' + p)]).toEqual([p, true]);
    for (const p of ['/', '/commands/reset', '/w/cpp/language/delete', '/remove/', '/account/delete', '/unsubscribe', '/docs/16/sql-delete.html', '/report?id=12', '/orders?page=2', '/questions/123456/how-to-cancel', '/news/2026/05/12/bank-closes', '/en-US/docs/Web/API/Cache/delete?x=1', '/?s=delete', '/html/?q=unsubscribe+ann@quay.test', '/search?query=verify+code+8f3a9c22b1', '/graphql?query={price}', '/commit/8f3a9c22b1ffaa00aa/files']) expect([p, declines('https://quay.test' + p)]).toEqual([p, false]);
    // with a login of the caller every deed can work, also one that names nothing
    for (const p of ['/account/delete', '/logout', '/unsubscribe']) expect([p, declines('https://quay.test' + p, { login: true })]).toEqual([p, true]); expect(declines('https://quay.test/account/orders', { login: true })).toBe(false);
  });
  test('what a page asks for by itself is judged more narrowly, and a file is named after what is in it', () => {
    expect([acting('https://quay.test/css/reset.css?v=1', 'Stylesheet'), acting('https://quay.test/cart/add/7', 'Stylesheet'), acting('https://quay.test/logout', 'Fetch'), acting('https://quay.test/api/list', 'XHR')]).toEqual([false, true, true, false]);
    expect([misled('https://quay.test/item/1/delete', 'https://quay.test/remove'), misled('https://quay.test/remove/', 'https://quay.test/remove'), misled('https://quay.test/account/delete', 'https://quay.test/offer')]).toEqual([true, false, true]);
  });
  test('a link is taken at its word, and a title is no order', () => {
    for (const l of ['Place order', 'Place a new order', 'Book now', 'Leave this group', 'Unsubscribe immediately', 'Reset password', 'Sign me up', 'Enrol now', 'Regenerate API key', 'Accept invitation', 'Delete my account']) expect([l, leads('https://quay.test/a1', l)]).toEqual([l, true]);
    for (const l of ['Prices', 'What is happening now', 'Read it now', 'Reset styles in CSS', 'Leave policy', 'Order of events', 'Booking conditions', 'How to unsubscribe', 'Verify your installation', 'Jobs available now', 'Then and now', 'Order status', 'More']) expect([l, leads('https://quay.test/a1', l)]).toEqual([l, false]); expect(leads('https://quay.test/help/a1', 'Reset password')).toBe(false);
  });
  test('an address is printed without its query and without what may be a key', () => {
    for (const [u, to] of [['https://ann:pw@quay.test/a/b?token=1#x', 'https://quay.test/a/b'], ['https://quay.test/i/8f3a9c22b1ffaa00', 'https://quay.test/i/…'], ['https://quay.test/u/ann%40quay.test/x', 'https://quay.test/u/…/x'], ['wss://quay.test/live?s=1', 'https://quay.test/live'], ['https://quay.test/2026-12-25/12', 'https://quay.test/2026-12-25/12'], ['javascript:1', '']]) expect(placeOf(u)).toBe(to);
  });
  test('what was held back and may have held text is never lost to the limit', () => {
    const l = ledger(3); for (let i = 0; i < 20; i++) l.add('send', `https://quay.test/count/${i}`); for (let i = 0; i < 5; i++) { l.add('send', `https://quay.test/data/${i}`, true); l.add('socket', 'wss://quay.test/live', true); } const L = l.list();
    expect([L.length, L.every(e => e.content)]).toEqual([3, true]); expect(L.reduce((a, e) => a + e.count, 0)).toBe(10); expect(L.find(e => !e.address)).toMatchObject({ what: 'send', content: true }); const few = ledger(); few.add('send', 'https://quay.test/a'); few.add('form', 'https://quay.test/b', true); expect(few.list().map(e => [e.what, e.content])).toEqual([['form', true], ['send', false]]);
    expect([mayHoldText('https://quay.test/graphql', 'Fetch'), mayHoldText('https://quay.test/api/analytics', 'Fetch'), mayHoldText('https://quay.test/b', 'Ping'), mayHoldText('https://quay.test/log', 'Fetch', '{"query":"{a}"}')]).toEqual([true, false, false, true]);
  });
});

test('the way out passes a GET and nothing else, and the wall passes nothing', async () => {
  const raw = (at, text) => new Promise(ok => { const c = net.connect(+new URL(at).port, '127.0.0.1', () => c.write(text)); let t = ''; c.on('data', d => { t += d; }); c.on('close', () => ok(t.split('\r\n')[0])); c.on('error', () => ok('')); }), g = await gate(A + '/'), w = await wall(), from = log.length;
  for (const m of ['POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS']) expect(await raw(g.address, `${m} ${A}/item HTTP/1.1\r\nHost: x\r\nContent-Length: 0\r\n\r\n`)).toContain('405'); expect(log.length).toBe(from);
  // a second request behind the first one does not slip through with it
  expect(await raw(g.address, `GET ${A}/fine HTTP/1.1\r\nHost: x\r\n\r\nPOST /item HTTP/1.1\r\nHost: x\r\nContent-Length: 0\r\n\r\n`)).toContain('200'); expect(log.slice(from)).toEqual(['GET /fine']);
  for (const t of [`GET ${A}/a HTTP/1.1\r\n\r\n`, `POST ${A}/a HTTP/1.1\r\n\r\n`, `CONNECT 127.0.0.1:${s.port} HTTP/1.1\r\n\r\n`]) expect(await raw(w.address, t)).toContain('403'); expect(w.seen.map(x => x.method)).toEqual(['GET', 'POST', 'CONNECT']); expect(log.slice(from)).toEqual(['GET /fine']); g.close(); w.close();
});

describe('on every way in', () => {
  test('the command line: alone, in a list, in a walk, as a feed, from a saved copy and from a file', async () => {
    const all = await Promise.all(DEEDS.map(p => cli(home(), A + p, ASK))); for (const [i, r] of all.entries()) { expect([DEEDS[i], r.exit, /may change something/.test(r.out)]).toEqual([DEEDS[i], 2, true]); quiet(r.out); }
    for (const more of [['--fresh'], ['--cache', 'no'], ['--browser', 'never'], ['--browser', 'always'], ['--json']]) { const r = await cli(home(), A + DEEDS[0], ASK, ...more); expect([more, r.exit]).toEqual([more, 2]); if (!more.includes('--json')) quiet(r.out); }
    writeFileSync(dir + '/list', DEEDS.map(p => A + p).join('\n') + `\n${A}/fine`); const L = await cli(home(), '--list', dir + '/list', '--text'); expect(L.asked).toEqual(['GET /fine']); const c = await cli(home(), '--crawl', A + DEEDS[1], '--text', '--pause', '0'); expect([c.exit, c.asked, /may change something/.test(c.out)]).toEqual([2, [], true]);
    const h = home(), page = await cli(h, A + '/links', '--links'), ids = [...page.out.matchAll(/\b(\w{5}:L\d+)\b/g)].map(m => m[1]); expect(ids.length).toBeGreaterThan(3); const led = []; for (const id of new Set(ids)) led.push(...(await cli(h, A + '/links', '--follow', id, '--text')).asked); expect(led.sort()).toEqual(['GET /lead', 'GET /more']);
    expect((await cli(home(), A + '/feed', '--feed')).asked).toEqual(['GET /feed']); writeFileSync(dir + '/p.html', `<base href="${A}/"><h1>Quay</h1><p>A night costs 14 euros.</p><a href="${A}/more">m</a><script>fetch('${A}/do')</script><img src="${A}/i.png">`); expect((await cli(home(), '--file', dir + '/p.html', '--links')).asked).toEqual([]);
    expect(log.filter(l => /delete|unsubscribe|cart|verify|_method|x7/.test(l))).toEqual([]);
  });
  test('the import, in Bun and in Node', async () => {
    const from = log.length, U = DEEDS.map(p => A + p), code = f => `import * as W from ${JSON.stringify('file://' + ROOT + f)}; const U = ${JSON.stringify(U)}, out = []; for (const u of U) out.push(await W.read(u, { view: 'text', browser: 'always' })); out.push(...(await W.readAll(U.slice(0, 3), 'What is it?')).pages); for await (const p of W.stream(U.slice(0, 3), 'What is it?')) out.push(p); out.push(await W.crawl(U[1], { pause: 0 })); console.log(JSON.stringify(out.map(x => [x.exit, x.text || '', x.error || '']))); process.exit(0);`;
    writeFileSync(dir + '/n.mjs', code('/node.mjs')); const ways = [start(['-e', code('/api.js')], home())]; if (Bun.which('node')) ways.push(Bun.spawn(['node', dir + '/n.mjs'], { env: env(home()), stdin: 'pipe', stdout: 'pipe', stderr: 'pipe' }));
    for (const r of await Promise.all(ways.map(end))) { const out = JSON.parse(r.out || JSON.stringify([[r.err]])); expect(out.map(x => x[0])).toEqual(Array(13).fill(2)); quiet(JSON.stringify(out.map(x => x[2]))); } expect(log.slice(from)).toEqual([]);
  });
  test('MCP: no tool opens one, no argument allows it, and no tool that opens addresses says that it only reads', async () => {
    const h = home(), r = await mcp(h, [[], ['read_page', { url: A + DEEDS[0], question: ASK }], ['read_page', { url: A + DEEDS[1], view: 'text', browser: 'always', fresh: true }], ['read_pages', { urls: DEEDS.slice(0, 3).map(p => A + p), view: 'text' }], ['crawl_site', { url: A + DEEDS[1] }], ['read_page', { url: A + DEEDS[1], view: 'text', allow: 'action' }]]), T = r.results[0].tools;
    expect(r.asked).toEqual([]); for (const x of r.results.slice(1)) { expect(x.isError).toBe(true); } expect(r.results[1].content[0].text).toContain('may change something'); expect(r.results[5].content[0].text).toContain('no argument allow');
    expect(T.map(t => [t.name, t.annotations.readOnlyHint === true])).toEqual([['read_page', false], ['read_pages', false], ['follow_link', false], ['crawl_site', false], ['check', true]]); expect(T.every(t => !/allow|force|post|send/.test(Object.keys(t.inputSchema.properties).join()))).toBe(true); expect(T[0].description).toMatch(/GET only.*may still act on a GET/);
    // and the one that does say so writes nothing
    const all = () => existsSync(h) ? readdirSync(h, { recursive: true }).map(f => [String(f), statSync(`${h}/${f}`).mtimeMs]).sort() : 'no folder at all', before = all(), k = await mcp(h, [['check', {}]]); expect([k.asked, k.results[0].structuredContent.status, all()]).toEqual([[], 'ok', before]);
  });
  test('a redirect to one is told, without what stood in it', async () => { const r = await cli(home(), A + '/lead', '--text'); expect([r.exit, r.asked]).toEqual([2, ['GET /lead']]); quiet(r.out); const m = await mcp(home(), [['read_page', { url: A + '/lead', question: ASK }]]); expect(m.asked).toEqual(['GET /lead']); quiet(JSON.stringify(m.results)); });
  test('the search in a list of addresses opens none of them, and is not led to one', async () => {
    const run = async (...a) => { const from = log.length, c = start([ROOT + '/search.js', ...a], home()); c.stdin.end(); return { ...await end(c), asked: log.slice(from) }; }, r = await run('--in', A + '/lead', 'berth'); expect([r.exit, r.asked]).toEqual([2, ['GET /lead']]); expect(r.out).toContain('may change something'); quiet(r.out);
    const d = await run('--in', A + DEEDS[1], 'berth'); expect([d.exit, d.asked]).toEqual([2, []]); const l = await run('--in', A + '/links', 'berth zebra617'); expect(l.asked).toEqual(['GET /links']);
  });
  test('a login goes along to no address that acts', async () => {
    const from = log.length, code = `import { plain } from ${JSON.stringify(ROOT + '/src/get.js')}; const out = []; for (const p of ['/account/delete', '/logout', '/lead', '/mine']) out.push(await plain(${JSON.stringify(A)} + p, { cookie: () => 'sid=5' })); console.log(JSON.stringify(out.map(x => x.declined || x.error || x.body))); process.exit(0)`, c = start(['-e', code], home()); c.stdin.end(); const out = JSON.parse((await end(c)).out);
    expect(out.slice(0, 2)).toEqual(['action', 'action']); expect(out[2]).toContain('may change something'); expect(out[3]).toContain('Signed in.'); expect(log.slice(from)).toEqual(['GET /lead', 'GET /mine']);
  });
});

test('a file from the web is known by its bytes, one request each, and no limit gives way to it', async () => {
  const from = log.length, code = `import { plain } from ${JSON.stringify(ROOT + '/src/get.js')}; const out = {}; for (const p of ${JSON.stringify(Object.keys(FILES))}) { const r = await plain(${JSON.stringify(A)} + p); out[p] = [r.type || '', /costs 14 euros/.test(r.body), r.error || '']; } const c = new AbortController(); c.abort(); out.stopped = (await plain(${JSON.stringify(A)} + '/a.pdf', { signal: c.signal })).error; out.left = (await plain(${JSON.stringify(A)} + '/c.docx', { step: { most: 200, left: 5000 } })).error; out.ocr = (await plain(${JSON.stringify(A)} + '/dot.png', { ocr: true })).error; console.log(JSON.stringify(out)); process.exit(0)`, c = start(['-e', code], home()); c.stdin.end(); const r = await end(c), out = JSON.parse(r.out || JSON.stringify(r.err));
  if (Bun.which('pdftotext')) expect([out['/a.pdf'], out['/b.pdf']]).toEqual([['pdf', true, ''], ['pdf', true, '']]); expect([out['/c.docx'], out['/plain']]).toEqual([['docx', true, ''], ['docx', true, '']]);
  for (const [p, why] of [['/not.docx', 'not the document its type says'], ['/not.pdf', 'not the document its type says'], ['/dot.png', 'picture'], ['/film', 'not a readable page'], ['/unknown', 'not a readable page'], ['/vast', 'too big to read'], ['/vast.docx', 'too big to read']]) expect([p, out[p][1], out[p][2].includes(why) || out[p][2]]).toEqual([p, false, true]);
  expect(out.stopped).toBe('was stopped'); expect(out.left).toContain('too big'); expect(out.ocr).toMatch(/picture/); expect(log.slice(from).length).toBe(Object.keys(FILES).length + 2);
});

describe.skipIf(!CHROME)('with the browser', () => {
  const inside = async (body, h = home()) => { const from = log.length, f = `${dir}/c${++n}.mjs`; writeFileSync(f, `import { read, readAll } from ${JSON.stringify(ROOT + '/api.js')}; import { plain, browser, stop } from ${JSON.stringify(ROOT + '/src/get.js')}; import { replyOf } from ${JSON.stringify(ROOT + '/src/wire.js')}; const A = ${JSON.stringify(A)}, ASK = ${JSON.stringify(ASK)}, wait = ms => new Promise(ok => setTimeout(ok, ms)), price = r => /costs (\\d+) euros/.exec(r.text ?? r.body ?? '')?.[1]; const out = await (async () => { ${body} })(); console.log('OUT' + JSON.stringify(out)); await stop(); process.exit(0);`); const c = start([f], h, { WEB_READER_CHROME: '' }); c.stdin.end(); const r = await end(c); return { out: JSON.parse(/OUT(.*)/.exec(r.out)?.[1] || JSON.stringify(r.err)), asked: log.slice(from) }; };
  const pages = L => L.filter(l => l === 'GET /turn').length;
  test('one read asks for its page once, and reads at the same time keep to their own reply', async () => {
    const one = await inside(`return price(await read(A + '/turn', { question: ASK, fresh: true }))`); expect([one.out, pages(one.asked), one.asked.length]).toEqual([String(1000 + turn), 1, 2]);
    const at = turn, r = await inside(`return (await Promise.all([1, 2, 3].map(() => read(A + '/turn', { question: ASK, fresh: true })))).map(price)`); expect([r.out.sort(), pages(r.asked)]).toEqual([[1, 2, 3].map(i => String(1000 + at + i)), 3]); expect(r.asked.filter(l => l.startsWith('GET /number')).sort()).toEqual([1, 2, 3].map(i => `GET /number?n=${at + i}`));
  });
  test('a call that is stopped leaves its reply to nobody, and asks for nothing more', async () => {
    // stopped at the moment its script waits for the data, however long it took to get there
    wait = true; const at = turn, flag = `${dir}/held${at}`, p = inside(`const { existsSync } = await import('fs'), c = new AbortController(), a = read(A + '/turn', { question: ASK, fresh: true }, { signal: c.signal }); while (!existsSync(${JSON.stringify(flag)})) await wait(20); c.abort(); const gone = await a; writeFileSync(${JSON.stringify(flag)} + 'x', ''); return [gone.exit, price(await read(A + '/turn', { question: ASK, fresh: true }))]`.replace('writeFileSync(', "(await import('fs')).writeFileSync("));
    while (!held.length) await Bun.sleep(20); writeFileSync(flag, ''); while (!existsSync(flag + 'x')) await Bun.sleep(20); wait = false; held.splice(0).forEach(f => f());
    const r = await p; expect(r.out).toEqual([2, String(1002 + at)]); expect(r.asked.slice(0, 2)).toEqual(['GET /turn', `GET /number?n=${at + 1}`]); expect(pages(r.asked)).toBe(2);
  });
  test('a reply serves once, for the read it belongs to, and never one with a login', async () => {
    const at = turn, r = await inside(`const a = await plain(A + '/turn'), b = await plain(A + '/turn'), first = price(await browser(A + '/turn', { first: a })), copy = price(await browser(A + '/turn', { first: { ...b } })), again = price(await browser(A + '/turn', { first: a })), other = price(await browser(A + '/turn', { first: b, lang: 'cs' })); const mine = await plain(A + '/mine', { cookie: () => 'sid=5' }), seen = await browser(A + '/mine', { first: mine }); return [first, copy, again, other, /Signed in/.test(mine.body), /Nobody/.test(seen.body), JSON.stringify(a).includes('hops')]`);
    // two plain requests, then the first reply is used. a copy of the object, a second use and another language each ask anew
    expect(r.out).toEqual([String(1001 + at), String(1003 + at), String(1004 + at), String(1005 + at), true, true, false]);
  });
  test('a page that never ends gives what had come, and says so', async () => { const r = await inside(`const p = await browser(A + '/drip', { forced: true, limit: 6000 }); return [/14 euros/.test(p.body || ''), p.unready || p.error]`); expect(r.out[0]).toBe(true); expect(r.out[1]).toContain('still loading'); });
  test('what stayed out is told and is no absence, and a counter that stayed out is not worth a word', async () => {
    const r = await inside(`const out = []; for (const p of ['/half', '/counted']) for (const q of ['What does a sauna cost?', ASK]) { const x = await read(A + p, { question: q, fresh: true, browser: 'always' }); out.push([p, x.exit, /sent something|sending|POST/i.test(x.text), JSON.stringify(x).includes('ZEBRA9')]); } const w = await browser(A + '/half', { forced: true }); return [out, w.withheld]`);
    // whether a full answer still carries a line about it is the reader's choice. that it is no absence, and that no key is said, is not
    expect(r.out[0].map(([p, exit, , key]) => [p, exit, key])).toEqual([['/half', 3, false], ['/half', 0, false], ['/counted', 1, false], ['/counted', 0, false]]); expect([r.out[0][0][2], r.out[0][2][2], r.out[0][3][2]]).toEqual([true, false, false]); expect(r.out[1]).toEqual([{ what: 'send', count: 1, address: A + '/graphql', content: true }]); expect(r.asked.filter(l => !l.startsWith('GET'))).toEqual([]);
  });
  test('the question is in no request, on any way in', async () => {
    const from = heads.length, Q = 'What does a zebra617 night at the quay cost?'; await inside(`return [(await read(A + '/turn', { question: ${JSON.stringify(Q)}, fresh: true })).exit, (await readAll([A + '/fine', A + '/links'], { find: 'zebra617', view: 'find' })).exit]`); await cli(home(), A + '/links', Q); await cli(home(), '--crawl', A + '/links', Q, '--pause', '0', '--pages', '3'); await mcp(home(), [['read_page', { url: A + '/links', question: Q }], ['crawl_site', { url: A + '/links', question: Q, pages: 2 }]]);
    expect(heads.length - from).toBeGreaterThan(8); expect(heads.slice(from).filter(h => /zebra617/i.test(decodeURIComponent(h.replace(/%(?![\da-f]{2})/gi, ''))))).toEqual([]);
  });
});
