// where a text stands decides what it is worth: hidden or folded, in the part that was asked about or outside it, beside a picture,
// past a cut. every page is invented and served by this file.
import { test, expect, beforeAll, afterAll, setDefaultTimeout } from 'bun:test';
import { mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { fromHtml, refusal } from '../src/page.js';
import { print, records } from '../src/view.js';

const ROOT = import.meta.dir + '/..', dir = mkdtempSync(tmpdir() + '/web-reader-pl-'), T = (t, b) => `<title>${t}</title><h1>${t}</h1>${b}`; setDefaultTimeout(40e3); let server, base, n = 0;
const PRICE = '<h2>Canoes</h2><p>€12 per hour.</p>', veiled = h => T('Boat hire', h + PRICE);
const PAGE = {
  attribute: veiled('<div hidden><p>A canoe costs €31 per hour.</p></div>'), style: veiled('<section style="color:red; DISPLAY : none"><p>A canoe costs €31 per hour.</p></section>'), template: veiled('<template><p>A canoe costs €31 per hour.</p></template>'), dialog: veiled('<dialog><p>A canoe costs €31 per hour.</p></dialog>'), inline: veiled('<p>Bring a towel. <span hidden>A canoe costs €31 per hour.</span></p>'),
  only: T('Boat hire', '<p>Bring a towel.</p><div style="display:none"><p>A canoe costs €31 per hour.</p></div>'), details: T('Boat hire', '<details><summary>Prices</summary><p>A canoe costs €31 per hour.</p></details>'), panel: T('Boat hire', '<button aria-controls=p1>Prices</button><p>Ask us.</p><div id=p1 hidden><p>A canoe costs €31 per hour.</p></div>'),
  parts: T('Boat hire', '<p><a href="#kids">Children</a> <a href="#gone">Lost</a> <a href="#dogs">Dogs</a> <a href="#hours">Hours</a> <a href="/notes#pozn%C3%A1mka">Note</a></p><h2 id=all>Adults</h2><p>Boat hire costs €12 per hour.</p><h2 id=kids>Children</h2><p>€5 per hour.</p><h2 id=hours>Hours</h2><p>We open at 9:00.</p><h2 id=dogs>Dogs</h2><p>The kennel is €3.</p>'),
  notes: T('Boat hire', '<p>Boat hire costs €12 per hour.<sup><a href="#pozn%C3%A1mka">1</a></sup></p><h2>Way</h2><p>Take the bus.</p><h2>Notes</h2><p id="poznámka">On holidays the price doubles.</p>'),
  named: T('Boat hire', '<p>Boat hire costs €12 per hour.<sup><a href="#a&amp;b">1</a></sup></p><h2>Way</h2><p>Take the bus.</p><h2>Notes</h2><p><a name="a&amp;b"></a>On holidays the price doubles.</p>'),
  long: T('Rules', '<p>Please keep to the marked path and close every gate behind you, also when you come back the same way in the evening, because the sheep leave at once.</p><p>Dogs may run free.</p><p>Except in April.</p><p>Thank you.</p>'),
  image: T('Museum', '<h2>North hall</h2><img src=map.png alt="The lockers stand behind the ticket desk."><h2>South hall</h2><p>No lockers here.</p>'),
  quoted: T('Badge trouble', '<p>If the door shows “access denied”, hold the badge closer.</p><p>For a new badge call the porter at 555-0199.</p>'), wall: '<title>Harbour</title><h1>Access denied</h1><p>You have been blocked. Please verify you are human to continue.</p>',
  many: T('Trips', Array.from({ length: 6 }, (_, k) => `<p><a href="/trip/${k}">Boat trip number ${k} to the islands</a><img src="${k}.png" alt="Island ${k} seen from the harbour side"></p>`).join('')),
};
beforeAll(() => { server = Bun.serve({ port: 0, fetch: q => { const p = new URL(q.url).pathname.slice(1); return p === 'denied' ? new Response('no', { status: 403 }) : new Response(PAGE[p] || 'none', { status: PAGE[p] ? 200 : 404, headers: { 'content-type': 'text/html; charset=utf-8' } }); } }); base = `http://localhost:${server.port}/`; });
afterAll(() => { server.stop(true); rmSync(dir, { recursive: true, force: true }); });
const env = at => ({ ...process.env, WEB_READER_HOME: at, WEB_READER_CHROME: '/nowhere', WEB_READER_NO_MODEL: '1' }), home = () => `${dir}/h${n++}`;
async function cli(args, at = home()) { const c = Bun.spawn([process.execPath, ROOT + '/read.js', ...args], { env: env(at), stdout: 'pipe', stderr: 'pipe' }), out = await new Response(c.stdout).text(); return { out, exit: await c.exited, get json() { return JSON.parse(out); } }; }
async function api(call, at = home()) { const c = Bun.spawn([process.execPath, '-e', `import * as a from ${JSON.stringify(ROOT + '/api.js')}; console.log(JSON.stringify(await a.read(...${JSON.stringify(call)})))`], { env: env(at), stdout: 'pipe', stderr: 'pipe' }); return JSON.parse(await new Response(c.stdout).text()); }
async function mcp(name, args, at = home()) { const c = Bun.spawn([process.execPath, ROOT + '/mcp.js', '--allow-local'], { env: env(at), stdin: 'pipe', stdout: 'pipe', stderr: 'pipe' }); c.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }) + '\n'); c.stdin.end(); const r = JSON.parse(await new Response(c.stdout).text()).result; return { ...r.structuredContent, text: r.content[0].text }; }
const q = 'How much does a canoe cost?', lines = j => j.parts.flatMap(p => p.passages).flatMap(p => p.lines);

test('hidden text never beats what the page shows, whatever hides it', async () => { await Promise.all(['attribute', 'style', 'template', 'dialog', 'inline'].map(async k => { const r = await cli([base + k, q]); expect([k, r.exit, r.out.includes('€12'), r.out.includes('€31')]).toEqual([k, 0, true, false]); })); });
test('hidden text that is the only answer is shown for what it is', async () => {
  const [t, j, a, m] = await Promise.all([cli([base + 'only', q]), cli([base + 'only', q, '--json']), api([base + 'only', q]), mcp('read_page', { url: base + 'only', question: q })]); expect([t.exit, j.exit, a.exit, m.exit]).toEqual([3, 3, 3, 3]); expect(t.out).toContain('€31'); expect(t.out).toContain('hidden on the page (display:none)');
  for (const x of [j.json, a, m]) { const l = lines(x).find(l => l.text.includes('€31')); expect([l.from, l.hidden, l.hidden_by]).toEqual(['hidden part', true, 'display:none']); expect(x.parts[0].why.join()).toContain('hidden'); }
});
test('what a click unfolds is ordinary text', async () => { for (const k of ['details', 'panel']) { const r = await cli([base + k, q, '--json']); expect([k, r.exit]).toEqual([k, 0]); const l = lines(r.json).find(l => l.text.includes('€31')); expect([l.from, l.collapsed]).toEqual(['text', true]); expect((await cli([base + k, '--text'])).out).toContain('€31'); } });
test('views name hidden text and leave it out of the main part', async () => {
  const at = home(), main = await cli([base + 'attribute', '--text'], at); expect(main.out).not.toContain('€31'); for (const f of [['--rest'], ['--rest', '--markdown']]) expect((await cli([base + 'attribute', ...f], at)).out).toContain('[hidden on the page: hidden attribute]\n\nA canoe costs €31'); expect((await cli([base + 'attribute', '--find', '€31'], at)).out).toContain('[hidden] ');
  const j = (await cli([base + 'dialog', '--rest', '--json'], at)).json; expect(j.blocks.map(b => [b.hidden, b.hidden_by])).toEqual([[true, 'closed dialog']]);
});
test('a hidden heading names nothing after it, and lists and tables go on', () => {
  const B = fromHtml('<h2>Now</h2><div hidden><h2>Old</h2><ul><li>x</ul></div><p>a</p><ol><li>one<li hidden>no<li>two</ol><table><tr><th>A<th>B<tr hidden><td>1<td>2<tr><td>3<td>4</table>').blocks, see = B.filter(b => !b.hidden);
  expect(see.map(b => [b.text, b.path.join()])).toEqual([['Now', ''], ['a', 'Now'], ['one', 'Now'], ['two', 'Now'], ['A | B', 'Now'], ['3 | 4', 'Now']]); expect(see.filter(b => b.kind === 'li').map(b => b.n)).toEqual([1, 2]);
});
test('markup that never closes, or closes elsewhere, hides no more than its own', () => { const t = h => fromHtml(h).blocks.filter(b => !b.hidden).map(b => b.text).join('|'); expect(t('<p>a <span hidden>b</p><p>c</p>')).toBe('a|c'); expect(t('<p hidden>a<p>b')).toBe('b'); expect(t('<div hidden>a<div>b</div><script>"</div>"</script>c</div>d')).toBe('d'); expect(t('<body style="display:none"><p>all')).toBe('all'); expect(t('<p>E <span style="display:none"><math alttext="E=mc"><mi>E</mi></math></span></p>')).toContain('E=mc'); });

const link = async (at, label) => (await cli([base + 'parts', '--links', '--json'], at)).json.links.find(l => l.label === label).id;
test('a question through a link is answered where the link leads', async () => {
  const at = home(), ask = 'How much does boat hire cost?', kids = await link(at, 'Children'), t = await cli([base + 'parts', '--follow', kids, ask], at); expect([t.exit, t.out.includes('€5'), t.out.includes('€12')]).toEqual([0, true, false]);
  const m = await mcp('follow_link', { url: base + 'parts', link: kids, question: ask }, at), a = await api([base + 'parts', { follow: kids, question: ask }], at); for (const x of [m, a]) expect([x.exit, x.scope, lines(x).map(l => l.text)]).toEqual([0, 'section', ['€5 per hour.']]);
  const far = await cli([base + 'parts', '--follow', await link(at, 'Hours'), ask, '--json'], at); expect([far.exit, far.json.scope]).toEqual([3, 'page']); expect(far.json.parts[0].why.join()).toContain('outside the part');
  // a line with a subject of its own does not take over the heading further up
  expect((await cli([base + 'parts', '--follow', await link(at, 'Dogs'), ask], at)).exit).toBe(3); expect((await cli([base + 'parts', '--follow', await link(at, 'Dogs'), 'How much is the kennel?'], at)).exit).toBe(0);
  const lost = await cli([base + 'parts', '--follow', await link(at, 'Lost'), ask], at); expect(lost.exit).toBe(3); expect(lost.out).toContain('does not have');
  const note = await cli([base + 'parts', '--follow', await link(at, 'Note'), 'What happens on holidays?', '--json'], at); expect([note.exit, note.json.scope, note.json.source.final]).toEqual([0, 'section', base + 'notes#pozn%C3%A1mka']);
  const id = (await cli([base + 'parts', '--outline', '--json'], at)).json.headings.find(h => h.text === 'Children').id, s = await cli([base + 'parts', '--section', id, ask], at); expect([s.exit, s.out.includes('€5')]).toEqual([0, true]); const ms = await mcp('read_page', { url: base + 'parts', section: id, question: ask }, at); expect([ms.exit, ms.scope]).toEqual([0, 'section']); expect((await cli([base + 'parts', '--section', id, ask, '--text'], at)).exit).toBe(64);
});
test('a footnote is found under a name written in either way', async () => { for (const k of ['notes', 'named']) for (const f of [[], ['--json']]) { const r = await cli([base + k, 'How much does boat hire cost?', ...f]); expect([k, r.exit, r.out.includes('the price doubles')]).toEqual([k, 0, true]); } });
test('text, records and the next id are cut at the same place', async () => {
  for (const limit of [200, 210, 230, 260]) { const at = home(), t = await cli([base + 'long', '--text', '--limit', String(limit)], at), j = (await cli([base + 'long', '--json', '--limit', String(limit)], at)).json, a = await api([base + 'long', { view: 'text', limit }], at), m = await mcp('read_page', { url: base + 'long', view: 'text', limit }, at);
    const has = j.blocks.map(b => b.text), all = ['Dogs may run free.', 'Except in April.', 'Thank you.']; expect(a.blocks.map(b => b.text)).toEqual(has); expect([a.next, m.next, j.next]).toEqual([j.next, j.next, j.next]); expect(m.passages).toBe(has.length); for (const s of all) for (const x of [t.out, a.text, m.text]) expect([limit, s, x.includes(s)]).toEqual([limit, s, has.includes(s)]);
    let from = j.next, seen = [...has]; while (from) { const more = await api([base + 'long', { view: 'text', limit, from }], at); seen.push(...more.blocks.map(b => b.text)); from = more.next; } for (const s of all) expect(seen.filter(x => x === s).length).toBe(1); }
  const B = fromHtml(PAGE.long).blocks, ids = B.map((b, i) => i); for (let limit = 40; limit < 400; limit += 7) { const p = print(B, ids, { limit }), r = records(B, ids, i => i, () => true, { next: p.next }); expect(r.map(b => b.text.trim()).join('\n\n')).toBe(p.text.trim()); }
});
test('what a picture is described with can answer, and says where it is from', async () => { const ask = 'Where are the lockers in the North hall?', t = await cli([base + 'image', ask]); expect([t.exit, t.out.includes('behind the ticket desk')]).toEqual([0, true]); const j = (await cli([base + 'image', ask, '--json'])).json, l = lines(j).find(l => l.text.includes('ticket desk')); expect(l.from).toBe('image description'); expect(l.id).toMatch(/:M0$/); });
test('a picture stands with the text it is set beside', () => {
  const at = h => { const d = fromHtml(h); return [...d.media, ...d.links].map(x => d.blocks[x.at]?.text); };
  expect(at('<h2>A</h2><img src=x alt=a><h2>B</h2><p>b')).toEqual(['A']); expect(at('<h2>A</h2><div class=card><img src=x alt=a><h3>Card</h3><p>b</div>')).toEqual(['Card']); expect(at('<h2>A</h2><p>t</p><section><div><img src=x alt=a></div><div><h2>B</h2></div></section>')).toEqual(['B']); expect(at('<h2>A</h2><p>t</p><div><img src=x alt=a></div><section><h2>B</h2></section>')).toEqual(['t']);
  expect(at('<h2>A</h2><p>t</p><img src=x alt=a>')).toEqual(['t']); expect(at('<img src=x alt=a><h1>Top</h1>')).toEqual(['Top']); expect(at('<p>t</p><h2><a href=/x>B</a></h2>')).toEqual(['B']); expect(at('<h2>A</h2><img src=x alt=a><p>said')).toEqual(['said']);
});
test('a page that quotes a refusal is not one', async () => {
  const no = b => { const d = fromHtml(b); d.size = d.blocks.reduce((a, x) => a + x.text.length, 0); return refusal({ status: 200, type: 'html', body: b }, d); };
  expect(no(PAGE.quoted)).toBe(''); expect(no(PAGE.wall)).toBe('shows a bot check'); expect(no('<title>Just a moment...</title><p>Checking your browser before you go on.</p>')).toBe('shows a bot check'); expect(no('<p>Access to this page has been denied.</p>')).toBe('shows a bot check'); expect(no('<title>Attention Required!</title><h1>Sorry, you have been blocked</h1><p>This website uses a security service. What can I do? Email the site owner.</p>')).toBe('shows a bot check');
  const r = (await cli([base + 'quoted', base + 'notes', 'Which number do I call for a new badge?', '--json'])).json; expect(r.pages.map(p => p.status)).toEqual(['answered', 'not_found']);
});
test('a cut list goes on from the id it gives', async () => {
  for (const [view, L, other] of [['links', 'L', 'M'], ['media', 'M', 'L']]) { const at = home(); let seen = [], from; for (let k = 0; k < 9; k++) { const j = (await cli([base + 'many', '--' + view, '--json', '--limit', '200', ...(from ? ['--from', from] : [])], at)).json; seen.push(...j[view].map(x => x.id)); from = j.next; expect(j.exit).toBe(from ? 3 : 0); if (!from) break; expect(from).toContain(':' + L); } expect(new Set(seen).size).toBe(6); expect(seen.length).toBe(6);
    const id = seen[2]; expect((await api([base + 'many', { view, from: id }], at))[view][0].id).toBe(id); expect((await mcp('read_page', { url: base + 'many', view, from: id }, at))[view][0].id).toBe(id); expect((await cli([base + 'many', '--' + view, '--from', id.replace(':' + L, ':' + other)], at)).exit).toBe(64); expect((await cli([base + 'many', '--text', '--from', id], at)).exit).toBe(64); }
});
test('several pages: 0 all, 1 all read and none has it, 2 none could be read, 3 anything else', async () => {
  const A = base + 'notes', none = base + 'long', no = base + 'denied', run = async (...u) => { const r = await cli([...u, 'How much does boat hire cost?']); return [r.exit, r.out.trim().split('\n').at(-1)]; };
  expect(await run(A, base + 'named')).toEqual([0, '[2 pages: 2 answered]']); expect(await run(none, base + 'image')).toEqual([1, '[2 pages: 2 not found]']); expect(await run(no, base + 'missing')).toEqual([2, '[2 pages: 2 no page]']); expect(await run(no, none)).toEqual([3, '[2 pages: 1 no page, 1 not found]']); expect(await run(A, none)).toEqual([3, '[2 pages: 1 answered, 1 not found]']); expect((await run(A, no))[0]).toBe(3);
});
test('help says what --text prints, on one screen', async () => { const h = (await cli(['--help'])).out.trimEnd().split('\n'); expect(h.length).toBeLessThanOrEqual(24); expect(Math.max(...h.map(l => l.length))).toBeLessThanOrEqual(80); expect(h.join('\n')).toMatch(/--text or --markdown\s+the main part/); });
test('a "#place" in the address, or in a redirect, is where the question is asked', async () => {
  const s = Bun.serve({ port: 0, fetch: r => { const p = new URL(r.url).pathname; return p === '/moved' ? new Response('', { status: 302, headers: { location: '/fees#junior' } }) : new Response(T('Fees', '<h2 id=adult>Adult</h2><p>Membership costs £40.</p><h2 id=junior>Junior</h2><p>Membership costs £15.</p>'), { headers: { 'content-type': 'text/html' } }); } }), at = `http://localhost:${s.port}`, ask = 'How much does membership cost?';
  try { for (const [u, x, has, not] of [['/fees#junior', 0, '£15', '£40'], ['/fees#adult', 0, '£40', '£15'], ['/moved', 0, '£15', '£40'], ['/moved#adult', 0, '£40', '£15'], ['/fees#nope', 3, '£'], ['/fees#/route', 0, '£40'], ['/fees#top', 0, '£40']]) { const r = await cli([at + u, ask]); if (u !== '/moved#adult') expect([u, r.exit, r.out.includes(has), !not || !r.out.includes(not)], r.out).toEqual([u, x, true, true]); const j = JSON.parse((await cli([at + u, ask, '--json'])).out); expect([u, j.exit]).toEqual([u, r.exit]); }
    expect((await cli([at + '/fees#junior', '--outline'])).out).toContain('Adult'); } finally { s.stop(true); }
});
test('a picture answers inside its own section, and only there', async () => {
  const at = home(), o = (await cli([base + 'image', '--outline', '--json'], at)).json.headings, id = n => o.find(h => h.text === n).id; const a = await cli([base + 'image', '--section', id('North hall'), 'Where are the lockers?'], at); expect([a.exit, a.out.includes('behind the ticket desk')], a.out).toEqual([0, true]);
  const b = await cli([base + 'image', '--section', id('South hall'), 'Where are the lockers?'], at); expect([b.out.includes('No lockers here'), b.out.includes('ticket desk')], b.out).toEqual([true, false]);
});
