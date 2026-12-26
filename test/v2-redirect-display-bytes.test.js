// where a site leads, in what a client gets to see: letters that stand in the header as raw bytes, an address that a shell would read, and one with
// something to ask in it. two invented sites on this machine write down the first line of each request as it comes in. nothing that is printed is run
import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync } from 'fs';
import net from 'net';
import { tmpdir } from 'os';
import { sent, unshelled, whither } from '../src/safe.js';
import { headsOf } from '../src/wire.js';
import { CLOSED, closed, recorders } from './v2-safety-closed.js';
setDefaultTimeout(60e3);
const ROOT = import.meta.dir + '/..', Q = 'When does the ferry leave?', NOT = 'letters that are not written in UTF-8', CHROME = ['google-chrome-stable', 'google-chrome', 'chromium', 'chromium-browser'].some(c => Bun.which(c));
const utf8 = s => Buffer.from(s), latin = s => Buffer.from(s, 'latin1'), log = [], page = p => `<!doctype html><title>Ferry</title><h1>Ferry</h1><p>The ferry leaves at nine in the morning. This is ${p.replace(/[<&]/g, '')}.</p>`;
// what stands behind /to/NAME on the same site and behind /off/NAME on the other one
const TO = { utf8: utf8('/café//řeka/'), latin: latin('/caf\xe9/'), half: Buffer.concat([utf8('/é/'), latin('\xe9/')]), escaped: utf8('/en//docs/%C5%99eka/caf%E9//'), amp: utf8('/a&b/'), end: utf8('/a&b.'), hyphens: utf8('/a--b/--text/'), ask: utf8('/route?from=a&to=b'), key: utf8('/x?token=INVENTEDSECRET1') };
let dir, A, B, a, b, n = 0;
const serve = name => new Promise(ok => { const s = net.createServer(c => { c.on('error', () => {}); c.once('data', d => { const p = d.toString('latin1').split(' ')[1], [, how, k] = /^\/(to|off|refresh)\/(\w+)$/.exec(p) || []; log.push(name + p); if (p === '/robots.txt') return c.end('HTTP/1.1 404 x\r\ncontent-length: 0\r\nconnection: close\r\n\r\n'); const body = how && how !== 'refresh' ? '' : p === '/loads' ? page(p) + '<script src="/to/latin"></script>' : page(p);
  c.end(Buffer.concat([utf8(`HTTP/1.1 ${how && how !== 'refresh' ? 302 : 200} x\r\n`), ...(how === 'refresh' ? [utf8('refresh: 0;url='), TO[k], utf8('\r\n')] : how ? [utf8('location: ' + (how === 'off' ? b : '')), TO[k], utf8('\r\n')] : []), utf8(`content-type: text/html\r\ncontent-length: ${Buffer.byteLength(body)}\r\nconnection: close\r\n\r\n${body}`)])); }); }); s.listen(0, '127.0.0.1', () => ok(s)); });
beforeAll(async () => { dir = mkdtempSync(tmpdir() + '/wr-rb-'); for (const d of ['bin', 'h', 't']) mkdirSync(`${dir}/${d}`, { mode: 0o700 }); recorders(dir + '/bin', dir + '/opened'); [A, B] = await Promise.all([serve('A'), serve('B')]); [a, b] = [A, B].map(s => `http://127.0.0.1:${s.address().port}`); });
afterAll(async () => { if (CHROME && CLOSED) await visit('--stop'); A.close(); B.close(); rmSync(dir, { recursive: true, force: true }); });
async function start(cmd, more = {}, input) { log.length = 0; const h = `${dir}/h${n++}`; mkdirSync(h, { mode: 0o700 }); const c = Bun.spawn(cmd, { env: { ...process.env, WEB_READER_HOME: h, WEB_READER_NO_MODEL: '1', PULSE_SINK: 'agent_silence', ...more }, stdin: input ? new Blob([input]) : 'ignore', stdout: 'pipe', stderr: 'pipe' }), [o, e] = await Promise.all([new Response(c.stdout).text(), new Response(c.stderr).text()]); return { exit: await c.exited, out: o + e, asked: [...log] }; }
const peep = (...x) => start([process.execPath, ROOT + '/peep.js', ...x]), visit = (...x) => start([...closed(dir, dir + '/bin'), process.execPath, ROOT + '/peep.js', ...x], { WEB_READER_HOME: dir + '/h', TMPDIR: dir + '/t' });
// what an MCP client gets for one call
async function tool(name, args) { const r = await start([process.execPath, ROOT + '/mcp.js', '--allow-local'], {}, [{ id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'x', version: '1' } } }, { method: 'notifications/initialized' }, { id: 2, method: 'tools/call', params: { name, arguments: args } }].map(m => JSON.stringify({ jsonrpc: '2.0', ...m })).join('\n') + '\n'), { result } = r.out.trim().split('\n').map(l => JSON.parse(l)).find(m => m.id === 2); return { text: result.content[0].text, data: result.structuredContent, error: !!result.isError, asked: r.asked }; }

describe('letters that a site sends as raw bytes', () => {
  test('are written the way they go out when they are UTF-8, and are no address when they are not', () => {
    const as = x => x.toString('latin1'); for (const [x, out] of [[TO.utf8, '/caf%C3%A9//%C5%99eka/'], [utf8('/en//docs/%C5%99eka/caf%E9//?a=b%20c#d'), '/en//docs/%C5%99eka/caf%E9//?a=b%20c#d'], [TO.latin, null], [TO.half, null], [latin('/\xc0\xaf/'), null], [latin('/\xed\xa0\x80/'), null]]) expect(sent(as(x))).toBe(out); expect(sent('/\u0159eka/')).toBe(null);
    // what the browser is handed: nothing of a line that leads on where nobody knows where, and all else as it came
    const h = headsOf({ headers: new Headers({ location: as(TO.utf8), refresh: '0;url=' + as(TO.latin), 'x-name': as(TO.latin) }) }); expect(h).toEqual([{ name: 'location', value: '/caf%C3%A9//%C5%99eka/' }, { name: 'x-name', value: as(TO.latin) }]);
  });
  test('a redirect within the site goes to that very page, or nowhere', async () => {
    const r = await peep(a + '/to/utf8', '--text', '--browser', 'never'); expect([r.exit, r.asked]).toEqual([0, ['A/to/utf8', 'A/caf%C3%A9//%C5%99eka/']]); const same = await peep(a + '/to/escaped', '--text', '--browser', 'never'); expect(same.asked).toEqual(['A/to/escaped', 'A/en//docs/%C5%99eka/caf%E9//']);
    for (const k of ['latin', 'half']) for (const args of [[a + '/to/' + k, Q], ['--crawl', a + '/to/' + k, Q, '--browser', 'never'], ['search', '--in', a + '/to/' + k, 'ferry']]) { const w = await peep(...args); expect([k, args[0] === '--crawl', w.exit, w.asked.filter(x => x !== 'A/robots.txt')]).toEqual([k, args[0] === '--crawl', 2, ['A/to/' + k]]); expect(w.out).toContain(NOT); expect(w.out).not.toMatch(/caf|%C3|%E9/i); }
  });
  test('to another site it is printed exactly, or not at all', async () => { const r = await peep(a + '/off/utf8', Q); expect([r.exit, r.asked]).toEqual([2, ['A/off/utf8']]); expect(r.out).toContain(`another site, ${b}/caf%C3%A9//%C5%99eka/, and is not followed there`); const x = await peep(a + '/off/latin', Q, '--json'), d = JSON.parse(x.out); expect([x.exit, x.asked, d.error.includes(NOT)]).toEqual([2, ['A/off/latin'], true]); expect(x.out).not.toContain(b.slice(7)); });
  test.skipIf(!CHROME || !CLOSED)('the browser goes to that very page too, or nowhere', async () => {
    const r = await visit(a + '/to/utf8', '--text', '--browser', 'always'); expect([r.exit, r.asked]).toEqual([0, ['A/to/utf8', 'A/caf%C3%A9//%C5%99eka/']]); const w = await visit(a + '/to/latin', Q, '--browser', 'always'); expect([w.exit, w.asked]).toEqual([2, ['A/to/latin']]); expect(w.out).toContain(NOT);
    const f = await visit(a + '/refresh/utf8', '--text', '--browser', 'always'); expect(f.asked).toEqual(['A/refresh/utf8', 'A/caf%C3%A9//%C5%99eka/']); expect((await visit(a + '/refresh/latin', '--text', '--browser', 'always')).asked).toEqual(['A/refresh/latin']); const s = await visit(a + '/loads', '--text', '--browser', 'always'); expect([s.exit, s.asked]).toEqual([3, ['A/loads', 'A/to/latin']]); expect(s.out).toContain('something may be missing');
  });
});

describe('an address that a shell would read', () => {
  test('stands without quotes where there is no shell, and alone on a line where its end would not be seen', () => {
    for (const u of ['https://demo.invalid/a&b/', 'https://demo.invalid/a(b)/c=1', "https://demo.invalid/ann's/"]) expect(unshelled(`on to ${whither(u).text}, and more`)).toBe(`on to ${u}, and more`); for (const u of ['https://demo.invalid/a&b.', 'https://demo.invalid/a,']) expect(unshelled(`on to ${whither(u).text}, and more\nlast`)).toBe(`on to the address on the next line, and more\n${u}\nlast`);
    // quotes that the reader did not set stay, and so does all that is no address as it goes out
    for (const t of ["'https://demo.invalid/a/'", "'https://demo.invalid/a b'", '"https://demo.invalid/a&b/"', "'mailto:x&y'", "it's 'a&b'", "'https://DEMO.invalid/a&b/'"]) expect(unshelled(t)).toBe(t);
  });
  test('an MCP client gets it as it is, and it leads to that very page', async () => {
    for (const [k, p] of [['amp', '/a&b/'], ['hyphens', '/a--b/--text/']]) { const r = await tool('read_page', { url: `${a}/off/${k}`, question: Q }); expect([k, r.error, r.asked]).toEqual([k, true, [`A/off/${k}`]]); const at = /another site, (\S+), and/.exec(r.text)?.[1]; expect([at, r.data.error.includes(`another site, ${b + p}, and`)]).toEqual([b + p, true]); const next = await tool('read_page', { url: at, view: 'text' }); expect([next.error, next.asked]).toEqual([false, ['B' + p]]); }
    const r = await tool('read_page', { url: a + '/off/end', question: Q }), at = r.text.split('\n')[1]; expect([at, r.data.error.split('\n')[1]]).toEqual([b + '/a&b.', b + '/a&b.']); expect((await tool('read_page', { url: at, view: 'text' })).asked).toEqual(['B/a&b.']);
    const L = await tool('read_pages', { urls: [a + '/off/amp', a + '/page'], view: 'text' }); expect(L.text).toContain(`another site, ${b}/a&b/, and`); const w = await tool('crawl_site', { url: a + '/off/amp', question: Q }); expect(w.text).toContain(`give its address: ${b}/a&b/`); expect(JSON.stringify([L, w])).not.toContain("'http"); expect(L.asked.concat(w.asked).filter(x => x.startsWith('B'))).toEqual([]);
  });
  test('on the command line it keeps its quotes, and one that is given with quotes is told as that', async () => {
    expect((await peep(a + '/off/amp', Q)).out).toContain(`another site, '${b}/a&b/', and is not followed there`); for (const r of [await tool('read_page', { url: `'${b}/a&b/'`, question: Q }), await tool('crawl_site', { url: `'${b}/a&b/'`, question: Q })]) { expect([r.error, r.asked]).toEqual([true, []]); expect(r.text).toContain('a quote mark stands before the address'); expect(r.text).not.toContain('slash'); }
  });
});

test('a crawl offers no address with something to ask in it, and keeps to an exact one', async () => {
  for (const k of ['ask', 'key']) { const r = await peep('--crawl', a + '/off/' + k, Q, '--browser', 'never'); expect([k, r.exit, r.asked]).toEqual([k, 2, ['A/robots.txt', 'A/off/' + k]]); expect(r.out).toContain(`→ ${b.slice(7)} (not the whole address, left out: query)`); expect(r.out).toContain('Look up the whole one before you give it'); expect(r.out).not.toMatch(/from=a|INVENTED|give its address: /); }
  const r = await peep('--crawl', a + '/off/amp', Q, '--browser', 'never'); expect(r.out).toContain(`give its address: '${b}/a&b/'`); expect((await peep('--crawl', a + '/off/escaped', Q, '--browser', 'never')).out).toContain(`give its address: ${b}/en//docs/%C5%99eka/caf%E9//`);
});
