// the page itself: whole, as markdown, as data, its outline, one section, a literal text. all pages are served by the test.
import { test, expect, beforeAll, afterAll } from 'bun:test';
import { mkdtempSync, mkdirSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { fromHtml } from '../src/page.js';
import { parts, print, section, find } from '../src/view.js';

const READER = import.meta.dir + '/../read.js', dir = mkdtempSync(tmpdir() + '/web-reader-view-'), hits = new Map(), html = b => new Response(b, { headers: { 'content-type': 'text/html; charset=utf-8' } });
const PDF = `%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 400 200]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj
4 0 obj<</Length 66>>stream
BT /F1 12 Tf 20 100 Td (A locker costs 4 euros per day here.) Tj ET\x20
endstream endobj
5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj
trailer<</Root 1 0 R>>
`;
const HARBOUR = `<title>Harbour guide</title><meta name=description content="All about the harbour."><nav><a href=/x>Start</a></nav><main><h1 id=top>Harbour</h1><p>The harbour opens at 6:00. A &lt;b&gt; tag and [x](y).</p>
<h2 id=fees>Fees</h2><p># no heading</p><ol><li>Pay at the office<ul><li>cash<li>card</ul><li>Keep the ticket</ol><table><caption>Berths</caption><tr><th>Berth<th>Length<th>Free</tr><tr><td>A | 1<td>12 m<td></tr><tr><td>B<td>8 m<td>yes</tr></table>
<p>The fee is <del>20</del> 25 euros.</p><pre><code class="language-js">let a = 1;\n\n  if (a) go();\n</code></pre><h3>Late</h3><p>Five euros \u001b[31mper\u001b[0m hour\u202e.</p><h2>Storms</h2><p>Stay in the bay, and read this long line about the wind that turns every hour from the north to the west and back again before the evening comes and the lamps are lit.</p></main><footer>Call 555</footer><template><p>secret panel</p></template><script type=application/json>{"rows":[{"a":"1","b":"2"},{"a":"3","b":"4"}],"pad":"${'x'.repeat(30)}"}</script>`;
let changing = 'one', server, base, n = 0;
const REPLY = { '/h': () => html(HARBOUR), '/changing': () => html(`<title>News</title><h1>News</h1><p>Edition ${changing} is out.</p>`), '/flat': () => html('<title>Flat</title><p>No headings at all, only this sentence.</p>'), '/none': () => html('<title>None</title>'),
  '/doc.pdf': () => new Response(PDF, { headers: { 'content-type': 'application/pdf' } }), '/broken.pdf': () => new Response('not a pdf', { headers: { 'content-type': 'application/pdf' } }), '/no.pdf': () => new Response(PDF, { status: 403, headers: { 'content-type': 'application/pdf' } }),
  '/code.txt': () => new Response('first\nsecond\n\n    a = 1\n    b = 2\n', { headers: { 'content-type': 'text/plain' } }), '/403': () => new Response('<title>No</title>', { status: 403, headers: { 'content-type': 'text/html' } }), '/login': () => html('<title>Members</title><h1>Sign in</h1><form><input type=password></form>') };
beforeAll(() => { server = Bun.serve({ port: 0, fetch(q) { const p = new URL(q.url).pathname; hits.set(p, (hits.get(p) || 0) + 1); return REPLY[p]?.() || new Response('', { status: 404, headers: { 'content-type': 'text/html' } }); } }); base = `http://localhost:${server.port}`; });
afterAll(() => { server.stop(true); rmSync(dir, { recursive: true, force: true }); });
async function read(args, home = `${dir}/h${n++}`, env = {}) {
  mkdirSync(home, { recursive: true }); const c = Bun.spawn([process.execPath, READER, ...args], { env: { ...process.env, WEB_READER_HOME: home, WEB_READER_CHROME: '/nowhere', WEB_READER_NO_MODEL: '1', ...env }, stdout: 'pipe', stderr: 'pipe' });
  const out = await new Response(c.stdout).text(); return { out, exit: await c.exited, home, get json() { return JSON.parse(out); } };
}

test('--text prints the main part whole and says what it left out', async () => {
  const r = await read([base + '/h', '--text']); expect(r.exit, r.out).toBe(0);
  for (const s of ['Harbour guide\n', '[copy ', 'A <b> tag and [x](y).', '1. Pay at the office\n  - cash\n  - card\n2. Keep the ticket', 'Berths\nBerth | Length | Free\nA | 1 | 12 m |\nB | 8 m | yes', 'The fee is ~~20~~ 25 euros.', 'let a = 1;\n\n  if (a) go();', '(--rest)', 'data inside its scripts']) expect(r.out).toContain(s);
  for (const s of ['Start', 'Call 555', 'secret panel']) expect(r.out).not.toContain(s);
  const o = await read([base + '/h', '--rest'], r.home); expect(o.exit).toBe(0); for (const s of ['Start', 'Call 555', 'secret panel']) expect(o.out).toContain(s); expect(o.out).not.toContain('Keep the ticket');
});
test('--markdown keeps structure, and page text cannot become structure', async () => {
  const r = await read([base + '/h', '--markdown']); expect(r.exit).toBe(0); expect(r.out).toStartWith('---\ntitle: "Harbour guide"\n');
  for (const s of ['\n## Fees\n', '\\# no heading', 'A \\<b> tag and [x]\\(y).', '1. Pay at the office\n    - cash\n    - card\n2. Keep the ticket', '**Berths**\n\n| Berth | Length | Free |\n| --- | --- | --- |\n| A \\| 1 | 12 m |  |', '```js\nlet a = 1;\n\n  if (a) go();\n```']) expect(r.out).toContain(s);
});
test('a program can read a view and an answer', async () => {
  const v = (await read([base + '/h', '--json'])).json; expect([v.format, v.status, v.exit, v.view]).toEqual(['web-reader/1', 'ok', 0, 'page']);
  expect([v.source.requested, v.source.final, v.source.title, v.source.http, v.source.from_copy]).toEqual([base + '/h', base + '/h', 'Harbour guide', 200, false]); expect(Date.parse(v.source.fetched)).toBeGreaterThan(Date.now() - 60e3);
  const row = v.blocks.find(b => b.kind === 'row' && b.cells[0] === 'A | 1'); expect([row.cells, row.header]).toEqual([['A | 1', '12 m', ''], false]); expect(v.blocks.find(b => b.text === 'cash').parent).toBe(v.blocks.find(b => b.text === 'Pay at the office').id); expect(v.left_out.characters).toBeGreaterThan(0); expect(v.left_out.page_data).toBe(1);
  const q = await read([base + '/h', 'How much is the fee?', '--json']), a = q.json; expect([q.exit, a.exit, a.status, a.parts.length], q.out).toEqual([0, 0, 'answered', 1]);
  const p = a.parts[0].passages[0], l = p.lines.find(x => x.role === 'answer'); expect([p.address, l.text, l.id, l.from]).toEqual([base + '/h#fees', 'The fee is 25 euros.', v.blocks.find(b => b.with_struck).id, 'text']);
  const u = (await read([base + '/h', 'How much is the parking permit?', '--json'])).json; expect(u.status).not.toBe('answered'); expect(u.exit).not.toBe(0); expect(u.parts[0].missing.length).toBeGreaterThan(0);
});
test('every failure is an object too when data was asked for', async () => {
  for (const [args, status, exit] of [[[base + '/403', '--json'], 'no_page', 2], [[base + '/login', '--text', '--json'], 'no_page', 2], [[base + '/none', '--json'], 'no_page', 2], [['--json'], 'usage', 64], [['ftp://a.b', '--json'], 'usage', 64], [[base + '/h', '--find', 'zebra', '--json'], 'not_found', 1], [[base + '/flat', '--outline', '--json'], 'not_found', 1]]) { const r = await read(args), j = r.json; expect([r.exit, j.exit, j.status], r.out).toEqual([exit, exit, status]); if (exit !== 1) expect(j.error.length).toBeGreaterThan(5); }
});
test('the outline leads to a section, and an id stays good without a request', async () => {
  const o = (await read([base + '/h', '--outline', '--json'], `${dir}/ids`)).json; expect(o.headings.map(h => [h.level, h.text])).toEqual([[1, 'Harbour'], [2, 'Fees'], [3, 'Late'], [2, 'Storms']]); const before = hits.get('/h'), fees = o.headings[1].id;
  const s = await read([base + '/h', '--section', fees], `${dir}/ids`); expect(s.exit).toBe(0); for (const t of ['Keep the ticket', 'Late', 'Five euros']) expect(s.out).toContain(t); for (const t of ['opens at', 'Stay in the bay']) expect(s.out).not.toContain(t);
  expect((await read([base + '/h', '--section', fees, '--json'], `${dir}/ids`)).json.path).toEqual(['Harbour', 'Fees']); expect(hits.get('/h')).toBe(before);
});
test('an id of a copy that was replaced is refused, not guessed', async () => {
  const home = `${dir}/changed`, id = (await read([base + '/changing', '--outline', '--json'], home)).json.headings[0].id; changing = 'two'; await read([base + '/changing', '--text', '--fresh'], home);
  const r = await read([base + '/changing', '--section', id], home); expect(r.exit).toBe(64); expect(r.out).toContain('a newer one took its place'); expect(r.out).not.toContain('Edition');
});
test('an uncertain answer says where to look, a complete one adds nothing', async () => {
  const home = `${dir}/look`, r = await read([base + '/h', 'Who keeps the ticket at the office?'], home); expect(r.exit, r.out).toBe(3); const id = /around it: --section (\S+) in place of the question, or add --more\]$/.exec(r.out.trim())?.[1]; expect(id, r.out).toBeTruthy(); expect((await read([base + '/h', '--section', id], home)).exit).toBe(0);
  expect((await read([base + '/h', 'How much is the fee?'], home)).out).not.toContain('--section');
});
for (const how of ['--text', '--markdown', '--rest', '--json']) test(`${how} in small steps gives the same as in one`, async () => {
  const home = `${dir}/steps${how}`, body = r => how === '--json' ? r.json.blocks.map(b => b.text).join(' ') : r.out.replace(/^---\n[^]*?\n---\n/, '').replace(/^(?:.*\n){3}\n(?=)/, m => how === '--markdown' ? m : '').replace(/\n\n\[(?:left out|data inside|PARTIAL).*\]\s*$/, ''), flat = s => s.replace(/\| (?:Berth \| Length \| Free|--- \| --- \| ---) \|/g, '').replace(/\s+/g, '');
  const all = await read([base + '/h', how], home); expect(all.exit).toBe(0); let got = '', from = [], k = 0;
  for (; k < 30; k++) { const r = await read([base + '/h', how, '--limit', '200', ...from], home); got += ' ' + body(r); const next = how === '--json' ? r.json.next : /--from (\S+)/.exec(r.out)?.[1]; expect(r.exit).toBe(next ? 3 : 0); if (!next) break; from = ['--from', next]; }
  if (how !== '--rest') expect(k).toBeGreaterThan(1); expect(flat(got)).toBe(flat(body(all)));
});
test('--find takes the words literally, wherever they stand', async () => {
  const home = `${dir}/find`, f = async w => await read([base + '/h', '--find', w, '--json'], home); expect((await f('KEEP   the ticket')).json.count).toBe(1); expect((await f('keeps the ticket')).exit).toBe(1); expect((await f('call 555')).json.matches[0].part).toBe('rest'); expect((await f('.*')).exit).toBe(1);
  const raw = await read([base + '/h', '--find', 'language-js'], home); expect(raw.exit).toBe(1); expect(raw.out).toContain('source of the page');
});
test('control characters of a page do not reach the terminal', async () => { for (const a of ['--text', '--markdown', '--json', 'How much is it per hour when late?']) expect((await read([base + '/h', a])).out).not.toMatch(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/); });
test('a text file keeps its lines', async () => { const r = await read([base + '/code.txt', '--text']); expect(r.out).toContain('first\nsecond\n\n    a = 1\n    b = 2'); });
test('wrong combinations are 64 and fetch nothing', async () => {
  const home = `${dir}/wrong`, before = hits.get('/h') || 0; for (const a of [['What?', '--text'], ['--outline', '--find', 'x'], ['--text', '--markdown'], ['--text', '--limit', '5'], ['--text', '--limit', 'x'], ['--find'], ['--find', ' '], ['--section', '4'], ['--section', 'zzzzz:4'], ['--from', 'a:1', '--section', 'b:2'], ['--section', 'a:1', '--fresh'], ['What?', '--limit', '900'], ['--outline', '--rest'], ['--text', '--more'], []]) { const r = await read([base + '/h', ...a], home); expect([a, r.exit], r.out).toEqual([a, 64]); }
  expect(hits.get('/h') || 0).toBe(before);
});
test('an option between the words of a question is one of its words', async () => { for (const w of ['--json', '--text', '--limit', '--section', '--find']) { const r = await read([base + '/h', 'what', 'does', w, 'do']); expect([1, 3], r.out).toContain(r.exit); expect(r.out).not.toStartWith('{'); } });
test('every page of the help fits a screen', async () => { for (const t of ['', 'views', 'json', 'settings']) { const r = await read(['--help', ...(t ? [t] : [])]); expect(r.exit).toBe(0); const L = r.out.trimEnd().split('\n'); expect(Math.max(...L.map(l => l.length)), t).toBeLessThanOrEqual(80); if (!t) expect(L.length).toBeLessThan(24); } });
test('a pdf without the helper is trouble here, not a refusal of the site', async () => {
  const home = `${dir}/pdf`, q = [base + '/doc.pdf', 'How much does a locker cost?'], a = await read(q, home, { PATH: dir }); expect(a.exit).toBe(2); expect(a.out).toContain('pdftotext is not installed'); if (!Bun.which('pdftotext')) return;
  const b = await read(q, home); expect(b.exit, b.out).toBe(0); expect(b.out).toContain('4 euros'); expect(hits.get('/doc.pdf')).toBe(2);
  const c = await read([base + '/broken.pdf', '--text'], home); expect(c.exit).toBe(2); expect(c.out).not.toContain('Not asked again'); await read([base + '/broken.pdf', '--text'], home); expect(hits.get('/broken.pdf')).toBe(2);
});
test('a pdf the site refuses stays refused, with and without the helper', async () => { const home = `${dir}/nopdf`; for (const [x, env] of [[[], { PATH: dir }], [[], {}], [['--fresh'], {}]]) { const r = await read([base + '/no.pdf', '--text', ...x], home, env); expect(r.exit).toBe(2); expect(r.out).toContain('refused (403)'); } expect(hits.get('/no.pdf')).toBe(1); });
test('a view of a refusal is no page, asked once', async () => { const home = `${dir}/denied`; hits.delete('/403'); for (const v of [['--text'], ['--outline'], ['--json', '--fresh'], ['--find', 'x']]) expect((await read([base + '/403', ...v], home)).exit).toBe(2); expect(hits.get('/403')).toBe(1); });

test('a term inside the explanation of another stays under it', () => { const B = fromHtml('<dl><dt>options<dd>An object:<dl><dt>transfer<dd>What moves.</dl><dt>value<dd>The thing.</dl>').blocks, all = B.map((b, i) => i);
  expect(print(B, all).text).toBe('options\nAn object:\n\n  transfer\n  What moves.\n\nvalue\nThe thing.'); expect(print(B, all, { md: true }).text).toBe('**options**\n\nAn object:\n\n- **transfer**\n\n    What moves.\n\n**value**\n\nThe thing.'); });
test('a page that is one form is its own main part, and a marked banner is not the page', () => {
  const form = fromHtml(`<form><h1>Rules</h1><p>${'Everything on this page stands in a form. '.repeat(20)}</p></form>`).blocks, p = parts(form); expect(form.every(p.isMain)).toBe(true);
  const banner = fromHtml(`<main><p>Sale today</p></main><div><h1>Rules</h1><p>${'The text stands outside. '.repeat(30)}</p></div>`).blocks, b = parts(banner); expect(banner.every(b.isMain)).toBe(true);
});
test('a long passage is cut at a space and loses nothing', () => { const B = fromHtml(`<p>${'word and 😀 '.repeat(200)}</p>`).blocks; let out = '', skip = 0; for (let k = 0; k < 50; k++) { const r = print(B, [0], { limit: 300, skip }); expect(r.text.length).toBeLessThanOrEqual(301); out += r.text; if (!r.next) break; skip = r.next.skip; } expect(out).toBe(B[0].text); });
test('a section ends at the next heading of its rank', () => { const B = fromHtml('<p>top</p><h2>A</h2><p>a</p><h3>B</h3><p>b</p><h2>C</h2><p>c</p>').blocks; expect([section(B, 0), section(B, 1), section(B, 2), section(B, 4)]).toEqual([[0], [1, 2, 3, 4], [1, 2], [3, 4]]); expect(find(B, [0, 1, 2], 'A').map(h => h.at)).toEqual([1, 2]); });
test('a box with its own heading does not take over the text after it', () => { const B = fromHtml('<h1 id=a>Entry</h1><aside><h2 id=s>Schools</h2><p>Free.</p></aside><p>Everybody pays 9 euros.</p>').blocks; expect(section(B, 1)).toEqual([1, 2]); expect(section(B, 3)).toEqual([0, 3]); expect(section(B, 0)).toEqual([0, 1, 2, 3]); });
test('a list counts from where the page starts it', () => { const p = h => { const B = fromHtml(h).blocks; return print(B, B.map((b, i) => i)).text; }; expect(p('<ol start=4><li>D<li>E</ol>')).toBe('4. D\n5. E'); expect(p('<ol reversed><li>third<li>second<li>first</ol>')).toBe('3. third\n2. second\n1. first'); expect(p('<ol type=a><li>x<li value=5>y<li>z</ol>')).toBe('a. x\ne. y\nf. z'); });
test('a cut passage never brings back what was struck out', async () => { const { records } = await import('../src/view.js'), B = fromHtml(`<p>${'An hour on the lake is what most people come for. '.repeat(4)}It costs <del>99 euros, a price from years ago,</del> 18 euros.${' Bring a coat.'.repeat(20)}</p>`).blocks; let text = '', old = '', skip = 0; for (let k = 0; k < 20; k++) { const r = print(B, [0], { limit: 210, skip }), b = records(B, [0], i => i, () => true, { skip, next: r.next })[0]; text += b.text; old += b.with_struck || ''; expect((b.with_struck || '').split('~~').length % 2).toBe(1); if (!r.next) break; skip = r.next.skip; } expect(text).toBe(B[0].text); expect(text).not.toContain('99'); expect(old).toContain('~~99 euros'); });
test('words may run on into the next paragraph, and not into a cell, a menu or a hidden part', () => { const f = (h, w) => { const B = fromHtml(h).blocks; return find(B, B.map((b, i) => i), w); }; expect(f('<p>Bring your form to</p><p>the north office.</p>', 'form to the north')).toMatchObject([{ at: 0, through: 1, text: 'Bring your form to ¶ the north office.' }]); for (const h of ['<table><tr><td>Bring your form to<td>the north office</table>', '<p>Bring your form to</p><nav>the north office</nav>', '<p>Bring your form to</p><template><p>the north office</p></template>', '<p>Bring your form to</p><h2>the north office</h2>', '<p>Bring your form to</p><p>a desk</p><p>the north office</p>']) expect(f(h, 'form to the north'), h).toEqual([]); expect(f(`<p>Meet in İzmir. ${'Bring a coat. '.repeat(40)}Then ask for Marigold.</p>`, 'marigold')[0].text).toContain('Marigold'); });
