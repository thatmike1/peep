// what --text leaves out is told as what it is: text that the page hides, apart from what stands outside its main part. every page here is invented
import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
setDefaultTimeout(60e3);
const ROOT = import.meta.dir + '/..', PAGE = (body, more = '', head = '') => `<!doctype html><html><head><title>Prices</title>${head}</head><body><main>${body}</main>${more}</body></html>`;
const STORE = '<h1>Prices</h1><p>Storage costs 6 euros per month. Downloads are free up to three times what you store.</p><h2>Questions</h2><h3>What about more downloads?</h3>', FOOT = '<footer><p>Written by the harbour office.</p></footer>', LATE = 'Beyond that, every gigabyte costs 2 cents.', PAGES = {
  '/inline': PAGE(`${STORE}<div style="display:none"><p>${LATE}</p></div>`), '/sheet': PAGE(`<h1>Boats</h1><p>A canoe costs 8 euros an hour.</p><span class="tip">Only for members, guests pay 14 euros.</span>`, FOOT, '<style>.tip { visibility: hidden }</style>'),
  '/dialog': PAGE('<h1>Tickets</h1><p>A ticket can be given back until noon.</p><dialog><p>Tickets of the night ferry cannot be given back.</p><p>Nor can those of a group.</p></dialog>'), '/plain': PAGE('<h1>Hours</h1><p>The office opens at nine and closes at noon.</p>', FOOT), '/whole': PAGE('<h1>Hours</h1><p>The office opens at nine.</p>'), '/open': PAGE('<h1>Hours</h1><p>The office opens at nine.</p><details><summary>In winter</summary><p>From ten on.</p></details>'),
  '/links': PAGE('<h1>Ways</h1><p>See <a href="/a">the map</a>.</p><div hidden><a href="/b">Night way</a></div>', '<footer><a href="/c">Imprint</a></footer>') };
let server, base, dir, log = [], n = 0;
beforeAll(() => { dir = mkdtempSync(tmpdir() + '/peep-rest-'); server = Bun.serve({ port: 0, hostname: '127.0.0.1', fetch: r => { const p = new URL(r.url).pathname; log.push(p); return PAGES[p] ? new Response(PAGES[p], { headers: { 'content-type': 'text/html' } }) : new Response('no', { status: 404 }); } }); base = `http://127.0.0.1:${server.port}`; });
afterAll(() => { server.stop(true); rmSync(dir, { recursive: true, force: true }); });
async function peep(path, ...args) { log = []; const p = Bun.spawn([process.execPath, ROOT + '/read.js', base + path, ...args], { env: { ...process.env, WEB_READER_HOME: `${dir}/h${n++}`, WEB_READER_NO_MODEL: '1' }, stdin: 'ignore', stdout: 'pipe', stderr: 'pipe' }), out = await new Response(p.stdout).text(); return { exit: await p.exited, out, last: out.trimEnd().split('\n').at(-1), log }; }

describe('the last line of --text', () => {
  test('names a condition that the page hides, and --rest prints it with a mark', async () => {
    const t = await peep('/inline', '--text'), r = await peep('/inline', '--rest'); expect([t.exit, t.log]).toEqual([0, ['/inline']]); expect(t.out).not.toContain('2 cents'); expect(t.last).toBe(`[left out: ${LATE.length} characters in 1 passage hidden on the page (--rest)]`); expect(r.out).toContain(LATE); expect(r.out).toMatch(/hidden/); expect((await peep('/inline', '--markdown')).last).toBe(t.last);
  });
  test('one that a style sheet of the page hides, beside a footer', async () => {
    const t = await peep('/sheet', '--text'), r = await peep('/sheet', '--rest'); expect(t.out).not.toContain('guests pay'); expect(t.last).toBe('[left out: 38 characters in 1 passage hidden on the page and 30 characters outside the main part (--rest)]'); for (const s of ['guests pay 14 euros', 'Written by the harbour office.']) expect(r.out).toContain(s);
  });
  test('a closed dialog', async () => { const t = await peep('/dialog', '--text'); expect(t.last).toContain('in 2 passages hidden on the page (--rest)]'); expect(t.last).not.toContain('outside'); expect((await peep('/dialog', '--rest')).out).toContain('night ferry'); });
  test('speaks of nothing hidden where nothing is', async () => { expect((await peep('/plain', '--text')).last).toBe('[left out: 30 characters outside the main part (--rest)]'); expect((await peep('/whole', '--text')).out).not.toContain('left out'); const d = await peep('/open', '--text'); expect(d.out).toContain('From ten on.'); expect(d.out).not.toContain('hidden'); });
  test('as data, counted apart', async () => { const of = async p => JSON.parse((await peep(p, '--text', '--json')).out).left_out; expect(await of('/sheet')).toMatchObject({ characters: 68, hidden_passages: 1, hidden_characters: 38 }); expect(await of('/plain')).not.toHaveProperty('hidden_passages'); });
});
test('links that are hidden are counted as such', async () => { const r = await peep('/links', '--links'); expect(r.out).toContain('2 more outside the main part, 1 of them hidden on the page (--links --rest)'); expect((await peep('/links', '--links', '--rest')).out).toContain('Night way'); });
