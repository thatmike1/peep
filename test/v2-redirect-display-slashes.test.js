// an address whose path begins with two slashes. the fetch of Bun makes one of them, and that may be another page. so nobody is sent there, neither
// by the caller nor by a site, and every line about it says why. two invented sites write down the first line of each request as it comes in, before
// anything has read an address out of it
import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from 'bun:test';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import net from 'net';
import { tmpdir } from 'os';
import { plain } from '../src/get.js';
import { linksWorth } from '../src/next.js';
import { doubled } from '../src/safe.js';
import { CLOSED, closed, recorders } from './v2-safety-closed.js';
setDefaultTimeout(60e3);
const ROOT = import.meta.dir + '/..', Q = 'When does the ferry leave?', WHY = 'its path begins with more than one slash, and this reader would ask for it with one, which may be another page', CHROME = ['google-chrome-stable', 'google-chrome', 'chromium', 'chromium-browser'].some(c => Bun.which(c));
let dir, A, B, a, b, n = 0; const log = [], page = (p, body = '') => `<!doctype html><title>Ferry</title><h1>Ferry</h1><p>The ferry leaves at nine in the morning. This is ${p}.</p>${body}`;
const PAGES = { '/same': () => ['302', `${a}//en///x/`], '/other': () => ['302', `${b}//en///x/`], '/other-query': () => ['302', `${b}//en/?token=INVENTED`], '/two': () => ['302', a + '/same'], '/robots.txt': () => ['404', ''], '/links': p => ['200', page(p, `<a href="${a}//pier/">Pier</a> <a href="/quay//">Quay</a>`)], '/script': p => ['200', page(p, `<script>location.href=${JSON.stringify(a + '//en/')}</script>`)], '/frame': p => ['200', page(p, `<iframe src="${a}//in/" width=500 height=300></iframe>`)] };
const site = name => new Promise(ok => { const s = net.createServer(c => { c.on('error', () => {}); c.once('data', d => { const p = d.toString('latin1').split(' ')[1]; log.push(name + p); const [code, x] = PAGES[p]?.(p) || ['200', page(p)], body = code === '302' ? '' : x; c.end(`HTTP/1.1 ${code} x\r\n${code === '302' ? `location: ${x}\r\n` : ''}content-type: ${p === '/robots.txt' ? 'text/plain' : 'text/html'}\r\ncontent-length: ${Buffer.byteLength(body)}\r\nconnection: close\r\n\r\n${body}`); }); }); s.listen(0, '127.0.0.1', () => ok(s)); });
beforeAll(async () => { dir = mkdtempSync(tmpdir() + '/wr-rs-'); [A, B] = await Promise.all([site('A '), site('B ')]); [a, b] = [A, B].map(s => `http://127.0.0.1:${s.address().port}`); });
afterAll(() => { A.close(); B.close(); rmSync(dir, { recursive: true, force: true }); });
const home = () => { const h = `${dir}/h${n++}`; mkdirSync(h, { mode: 0o700 }); return h; };
async function start(cmd, h = home(), more = {}) { log.length = 0; const c = Bun.spawn(cmd, { env: { ...process.env, WEB_READER_HOME: h, WEB_READER_NO_MODEL: '1', PULSE_SINK: 'agent_silence', ...more }, stdin: 'ignore', stdout: 'pipe', stderr: 'pipe' }), [o, e] = await Promise.all([new Response(c.stdout).text(), new Response(c.stderr).text()]); return { exit: await c.exited, out: (o + e).trim(), asked: [...log], home: h }; }
const peep = (...args) => start([process.execPath, ROOT + '/peep.js', ...args]);

test.skipIf(Bun.version !== '1.5.0')('the reason still holds: fetch sends another path than it was given, and only there', async () => { log.length = 0; for (const p of ['//en/', '///en//', '/en///x//', '/%2F%2Fen/', '/a?//b']) await (await fetch(a + p)).text(); expect(log).toEqual(['A /en/', 'A /en//', 'A /en///x//', 'A /%2F%2Fen/', 'A /a?//b']); });
test('it is known by its path, however it is written, and by nothing else', () => {
  for (const u of ['//', '//en/', '///en', '/.//en/', '/x/..//en/', '/\\en/', '//?a=1', '//#x']) expect([u, doubled('https://demo.invalid' + u)]).toEqual([u, true]); for (const u of ['', '/', '/en//', '/en///x//', '/%2Fen/', '/%2F%2Fen/', '/?u=//en', '/#//en']) expect([u, doubled('https://demo.invalid' + u)]).toEqual([u, false]); expect(doubled('no address')).toBe(false);
});

describe('given by the caller', () => {
  test('it is not asked for, nothing else is either, and no browser starts', async () => { for (const p of ['//en///x/', '/.//en/', '//en/?id=5']) for (const how of ['auto', 'always']) { const r = await peep(a + p, Q, '--browser', how); expect([p, how, r.exit, r.asked, existsSync(r.home + '/chrome')]).toEqual([p, how, 2, [], false]); expect(r.out).toStartWith('NO PAGE: '); expect(r.out).toContain(WHY); expect(r.out).not.toMatch(/id=5|a few minutes ago/); } });
  test('nor by any other way in', async () => {
    const u = a + '//en///x/', list = dir + '/list', cookies = []; writeFileSync(list, `${u}\n${a}/en///x//\n`); const L = await peep('--list', list, '--text', '--browser', 'never'); expect(L.out).toContain(WHY); expect(L.asked).toEqual(['A /en///x//']);
    const j = await peep(u, '--text', '--json'), d = JSON.parse(j.out); expect([d.status, d.exit, d.error.includes(WHY), j.asked]).toEqual(['no_page', 2, true, []]); for (const args of [['search', '--in', u, 'ferry'], ['--crawl', u, Q], ['--map', u], [u, '--feed', Q], [u, '--text', '--private']]) { const r = await peep(...args); expect([args, r.exit, r.asked]).toEqual([args, 2, []]); expect(r.out).toContain(WHY); expect(r.out).not.toMatch(/Give that address|give its address/); }
    const code = `import { read } from ${JSON.stringify(ROOT + '/api.js')}; const r = await read(${JSON.stringify(u)}, { question: ${JSON.stringify(Q)} }); console.log(JSON.stringify([r.exit, r.error]));`, api = await start([process.execPath, '-e', code]); expect(JSON.parse(api.out)).toEqual([2, expect.stringContaining(WHY)]); expect(api.asked).toEqual([]);
    log.length = 0; const own = await plain(u, { cookie: x => { cookies.push(x); return 'a=b'; } }); expect([own.error.includes(WHY), cookies, log]).toEqual([true, [], []]);
  });
  test('an MCP client is told the same', async () => {
    log.length = 0; const c = Bun.spawn([process.execPath, ROOT + '/mcp.js', '--allow-local'], { env: { ...process.env, WEB_READER_HOME: home(), WEB_READER_NO_MODEL: '1' }, stdin: 'pipe', stdout: 'pipe', stderr: 'ignore' }), say = o => { c.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...o }) + '\n'); c.stdin.flush(); }; say({ id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'x', version: '1' } } }); say({ method: 'notifications/initialized' }); say({ id: 2, method: 'tools/call', params: { name: 'read_page', arguments: { url: a + '//en/', question: Q } } });
    let t = '', got; for await (const x of c.stdout) { t += new TextDecoder().decode(x); got = t.split('\n').slice(0, -1).map(l => JSON.parse(l)).find(m => m.id === 2); if (got) break; } c.kill(); await c.exited; expect(got.result.content[0].text).toContain(WHY); expect(log).toEqual([]);
  });
  test('slashes further on and at the end go out as they are', async () => { for (const p of ['/en///x//', '/en//', '/%2F%2Fen/']) { const r = await peep(a + p, '--text', '--browser', 'never'); expect([p, r.exit, r.asked]).toEqual([p, 0, ['A ' + p]]); } });
});

describe('where a site sends the reader', () => {
  test('it does not follow within the site, at the first step or later, and says why', async () => { for (const [p, asked] of [['/same', ['A /same']], ['/two', ['A /two', 'A /same']]]) { const r = await peep(a + p, Q); expect([r.exit, r.asked]).toEqual([2, asked]); expect(r.out).toContain(`sends the reader on to ${a}//en///x/, and is not followed there: ${WHY}`); } const s = await peep('search', '--in', a + '/same', 'ferry'); expect(s.asked).toEqual(['A /same']); expect(s.out).toContain(WHY); });
  test('to another site it says that a call of its own would not do either, and nobody is told to try', async () => {
    const r = await peep(a + '/other', Q); expect([r.exit, r.asked]).toEqual([2, ['A /other']]); expect(r.out).toContain(`another site, ${b}//en///x/, and is not followed there. This reader cannot ask for it either: ${WHY}`); const again = await peep(b + '//en///x/', Q); expect([again.exit, again.asked]).toEqual([2, []]);
    const h = await peep(a + '/other-query', Q); expect(h.out).toContain('(not the whole address, left out: query), and is not followed there. This reader cannot ask for it either'); expect(h.out).not.toContain('INVENTED');
    for (const args of [['search', '--in', a + '/other', 'ferry'], ['--crawl', a + '/other', Q, '--browser', 'never']]) { const x = await peep(...args); expect(x.asked.filter(l => l.startsWith('B'))).toEqual([]); expect(x.out).toContain(WHY); expect(x.out).not.toMatch(/Give that address|give its address/); }
  });
  test('a walk leaves such a link out, counts it under a reason of its own and asks for the rest', async () => { const r = await peep('--crawl', a + '/links', Q, '--browser', 'never'); expect(r.asked).toEqual(['A /robots.txt', 'A /links', 'A /quay//']); expect(r.out).toContain(`left out, begin with more than one slash, which this reader would ask for with one: 1, like ${a}//pier/`); expect(r.out).not.toContain('may change something'); const first = await peep('--crawl', a + '/same', Q, '--browser', 'never'); expect([first.exit, first.asked]).toEqual([2, ['A /robots.txt', 'A /same']]); expect(first.out).toContain('begin with more than one slash'); });
  test('and it is no link to go on with', () => { const B = Array.from({ length: 40 }, () => ({ kind: 'li', text: 'x'.repeat(300), path: [], edge: false })), pick = address => linksWorth({ question: 'What are the exit statuses?', title: 'Quill', L: [{ address, label: 'Exit statuses', kind: 'page', at: 0 }], B, here: ['https://quill.example/'] }).length; expect([pick('https://quill.example/statuses/'), pick('https://quill.example//statuses/')]).toEqual([1, 0]); });
});

describe.skipIf(!CHROME || !CLOSED)('open in the browser', () => {
  test('a script does not lead there, and a frame from there is told as not read', async () => {
    const at = dir + '/c'; for (const d of [at, at + '/bin', at + '/h', at + '/t']) mkdirSync(d, { mode: 0o700 }); recorders(at + '/bin', at + '/opened'); const go = (...args) => start([...closed(at, at + '/bin'), process.execPath, ROOT + '/peep.js', ...args], at + '/h', { TMPDIR: at + '/t' });
    try { const s = await go(a + '/script', Q, '--browser', 'always'); expect([s.exit, s.asked]).toEqual([2, ['A /script']]); expect(s.out).toContain(`sends the reader on to ${a}//en/, and is not followed there: ${WHY}`); const f = await go(a + '/frame', '--text', '--json', '--browser', 'always'); expect(f.asked).toEqual(['A /frame']); expect(f.out).toContain('was not asked for, since its path begins with more than one slash'); } finally { await go('--stop'); }
  });
});
