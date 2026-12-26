// what the reader could not see is no absence. text that a frame puts up late, a frame that does not answer, a browser that ends while the frames are
// taken over, and a short page that names another site. every page is invented and served here, and every request is written down
import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from 'bun:test';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
setDefaultTimeout(90e3);
const ROOT = import.meta.dir + '/..', dir = mkdtempSync(tmpdir() + '/web-reader-up-'), REAL = ['google-chrome-stable', 'google-chrome', 'chromium', 'chromium-browser'].map(c => Bun.which(c)).find(Boolean);
const PRICE = 'A night at the quay costs 12 euros.', ASK = 'What does a night at the quay cost?', OTHER = 'When does the sauna open?', FILL = '<h1>Quay</h1><p>This is the page of the old quay, with its walls, its stairs and its two bollards from 1890.</p>', H = (title, b) => `<!doctype html><html lang=en><title>${title}</title>${b}</html>`;
const count = (text, part) => text.split(part).length - 1;
let n = 0; const home = () => { const h = `${dir}/h${n++}`; mkdirSync(h, { mode: 0o700 }); return h; }; afterAll(() => rmSync(dir, { recursive: true, force: true }));

// the reader with a browser that gives back what the case says, so these need none
const inside = `import { mock } from 'bun:test'; const R = ${JSON.stringify(ROOT + '/src/')}, kept = new Map(), calls = [], { shows, steps } = JSON.parse(process.env.CASE), k = (u, o = {}) => u + '|' + (o.how || '');
mock.module(R + 'get.js', () => ({ saved: (u, o) => o?.is ? [...kept.values()].find(o.is) || null : kept.has(k(u, o)) ? { at: Date.now(), ...kept.get(k(u, o)) } : null, save: (u, p, o) => kept.set(k(u, o), p), plain: async () => { throw Error('not asked for'); }, browser: async u => { calls.push(u); const s = shows[Math.min(calls.length, shows.length) - 1]; return { status: 200, type: 'html', via: 'browser', url: u, ...s }; }, sites: () => ({}), learn() {}, stop() {}, clear() {}, textOf: String }));
const { read } = await import(R + 'reader.js'), out = []; for (const s of steps) { const r = await read({ url: 'https://a.example/x', browser: 'always', ...s }); out.push({ exit: r.exit, text: r.text, data: r.data }); } console.log(JSON.stringify({ out, calls: calls.length }));`;
const stand = async (shows, steps) => { const c = Bun.spawn([process.execPath, '-e', inside], { env: { ...process.env, CASE: JSON.stringify({ shows, steps }), WEB_READER_HOME: home(), WEB_READER_NO_MODEL: '1' }, stdout: 'pipe', stderr: 'pipe' }), [o, e] = await Promise.all([new Response(c.stdout).text(), new Response(c.stderr).text()]); if (await c.exited) throw Error(e.replaceAll(ROOT, '').replaceAll(dir, '')); return JSON.parse(o); };
const SHORT = '<h1>Marsh Camp fees</h1><h2>Tents</h2><p>A tent costs 9 euros per night.</p><h2>Dogs</h2><p>Dogs stay free, except in cabins.</p><p><a href="/sauna">Sauna and showers</a></p>', TRACK = { blocked: ['tracker.example'] }, NOTE = 'may come from tracker.example, outside the site, which was not requested';

describe('a short page that names another site', () => {
  test('is read, and what it does not say is no absence', async () => {
    const { out: [hit, miss, text, links, scoped] } = await stand([{ body: H('Marsh Camp', SHORT), ...TRACK }], [{ question: 'How much does a tent cost?' }, { question: OTHER }, { view: 'text' }, { view: 'links' }, { question: OTHER, keep: 'h2' }]);
    expect([hit.exit, hit.text.includes('9 euros')], hit.text).toEqual([0, true]); expect([miss.exit, miss.data.status, miss.text.startsWith('[PARTIAL: '), miss.text.includes('/sauna')], miss.text).toEqual([3, 'partial', true, true]);
    // once in what is printed and once in the data, and as something that may be
    expect([count(miss.text, NOTE), miss.data.notes.filter(x => x.includes(NOTE)).length, /content comes from/.test(miss.text)], miss.text).toEqual([1, 1, false]);
    expect([text.exit, text.data.status, text.text.includes('Dogs stay free'), count(text.text, NOTE)], text.text).toEqual([0, 'ok', true, 1]); expect([links.exit, links.text.includes('/sauna')], links.text).toEqual([0, true]); expect(scoped.exit, scoped.text).toBe(3);
  });
  test('without text of its own it is no page, whatever it names', async () => {
    for (const body of ['<div id=root></div>', '<div id=root>Loading…</div>', '<h1>Marsh Camp</h1><p>Please enable JavaScript to see this page.</p>']) { const { out } = await stand([{ body: H('Marsh Camp', body), ...TRACK }], [{ question: OTHER }, { view: 'text' }]); for (const r of out) expect([body, r.exit, r.data.status, r.text.includes(NOTE)], r.text).toEqual([body, 2, 'no_page', true]); }
  });
  test('one that names nobody, and a longer one, end a miss as before', async () => {
    for (const p of [{ body: H('Marsh Camp', SHORT) }, { body: H('Marsh Camp', SHORT + '<p>The camp lies behind the dike and has forty places.</p>'.repeat(15)), ...TRACK }]) { const { out: [r] } = await stand([p], [{ question: OTHER }]); expect([r.exit, count(r.text, NOTE)], r.text).toEqual([1, p.blocked ? 1 : 0]); }
  });
});
describe('a page of which a part did not come', () => {
  test('a browser that ended early ends no question with "not found", and its copy is not used again', async () => {
    const lost = { body: H('Quay', FILL), cut: 'the browser on this machine was closed before all of this page was read' }, whole = { body: H('Quay', FILL + `<p>${PRICE}</p>`) }, { out: [first, second, third], calls } = await stand([lost, whole], [{ question: ASK }, { question: ASK }, { question: ASK }]);
    expect([first.exit, first.data.status, count(first.text, lost.cut), first.data.notes.filter(x => x.includes(lost.cut)).length], first.text).toEqual([3, 'partial', 1, 1]); expect([second.exit, third.exit, calls], second.text).toEqual([0, 0, 2]);
    const { out: [hit] } = await stand([lost], [{ question: 'From what year are the bollards?' }]); expect([hit.exit, hit.text.includes('1890'), hit.text.includes(lost.cut)], hit.text).toEqual([0, true, true]);
  });
  test('a frame whose script was not followed counts where nothing was found, and nowhere else', async () => {
    const { out } = await stand([{ body: H('Quay', FILL), unwatched: true }], [{ question: ASK }, { question: 'From what year are the bollards?' }, { view: 'text' }]); expect(out.map(o => [o.exit, o.text.includes('could not be followed from its start'), o.data.source.frame_unwatched])).toEqual([[3, true, true], [0, false, true], [0, false, true]]);
  });
});

// a miss there is one in what was read, and is told as that right behind the name of the page. a page that came whole is told as before
describe('a miss on a page that did not come whole', () => {
  const PART = ', in the part that was read. No mention of: ', FRAME = '<iframe src="/part" width=600 height=300></iframe>', LAND = 'When does the zeppelin land?', file = (name, html) => { const f = `${dir}/${name}.html`; writeFileSync(f, html); return f; }, at = async (...args) => { const c = Bun.spawn([process.execPath, ROOT + '/read.js', ...args], { env: { ...process.env, WEB_READER_HOME: home(), WEB_READER_NO_MODEL: '1', WEB_READER_CHROME: '/nowhere' }, stdout: 'pipe', stderr: 'pipe' }), text = await new Response(c.stdout).text(); return { exit: await c.exited, text, two: text.split('\n').slice(0, 2) }; };
  test('says so on its second line, and keeps the first one, the code and its beginning', async () => {
    for (const [name, html, on] of [['frame', H('Visiting', FILL + FRAME), '"Visiting"'], ['broken', '<!doctype html><title>Visiting</title><h1>Visiting</h1><p>Adults pay 14 crowns.</p><p>The quay opens at ni', '"Visiting"'], ['quoted', H('Say "hi". Now', FILL + FRAME), '"Say "hi". Now"'], ['untitled', FILL + FRAME, 'a page without a title']]) for (const more of [[], ['--more']]) { const r = await at('--file', file(name, html), LAND, ...more); expect([name, r.exit, r.two[0].startsWith('[PARTIAL: '), r.two[1]], r.text).toEqual([name, 3, true, `NOT FOUND on ${on}${PART}zeppelin, land.`]); }
    const grows = `<script>addEventListener('scroll',()=>{document.body.append('x')})</script>`, s = Bun.serve({ port: 0, hostname: '127.0.0.1', fetch: () => new Response(H('Visiting', FILL.repeat(6) + grows), { headers: { 'content-type': 'text/html' } }) }); try { const r = await at(`http://127.0.0.1:${s.port}/`, LAND); expect([r.exit, r.two[0].includes('when it is scrolled'), r.two[1].startsWith('NOT FOUND on "Visiting"' + PART)], r.text).toEqual([3, true, true]); } finally { s.stop(true); }
  });
  test('and so do a view, a selector that fits nothing, the data and the call from code', async () => {
    const broken = file('broken-off', '<!doctype html><title>Visiting</title><h1>Visiting</h1><p>Adults pay 14 crowns.</p><p>The quay opens at ni'), frame = file('framed', H('Visiting', FILL + FRAME));
    const view = await at('--file', broken, '--find', 'zeppelin'); expect([view.exit, view.two[1]], view.text).toEqual([3, 'NOT FOUND in the part that was read: "zeppelin" is not in the text of "Visiting".']);
    for (const args of [[LAND], ['--text']]) { const r = await at('--file', frame, ...args, '--keep', '.none'); expect([r.exit, r.two[1].startsWith('NOT FOUND in the part that was read: nothing on "Visiting" matches --keep .none.')], r.text).toEqual([3, true]); }
    const d = JSON.parse((await at('--file', frame, LAND, '--json')).text); expect([d.status, d.exit, d.source.frames_unread.length, d.notes.some(x => x.includes('could not be read'))]).toEqual(['partial', 3, 1, true]);
    const { out: [r] } = await stand([{ body: H('Visiting', FILL), cut: 'the browser on this machine was closed before all of this page was read' }], [{ question: LAND }]); expect([r.exit, r.text.split('\n')[1].startsWith('NOT FOUND on "Visiting"' + PART)], r.text).toEqual([3, true]);
  });
  test('one part of a question is no surer than the whole', async () => {
    const walks = Array.from({ length: 25 }, (_, i) => `<h2>Walk ${i}</h2><p>Visitor ${i} walked along the quay and wrote down which birds were seen that day, and then went home.</p>`).join(''), html = '<h1>Quay</h1><h2>Dogs</h2><p>Dogs are not allowed in the sauna.</p>' + walks, q = 'When is the zeppelin closed and are dogs allowed in the sauna?';
    const part = await at('--file', file('two-part', H('Quay', html + FRAME)), q), torn = await at('--file', file('two-torn', '<!doctype html><title>Quay</title>' + html + '<p>The office opens at ni'), q), whole = await at('--file', file('two-whole', H('Quay', html)), q); expect([part.exit, torn.exit, whole.exit]).toEqual([3, 3, 3]); for (const r of [part, torn]) expect(r.text).toContain('nothing in the part that was read answers for “When is the zeppelin closed”'); expect(whole.text).toContain('nothing on the page answers for “When is the zeppelin closed”');
  });
  test('a page that came whole, and a miss that is not about its text, are told as before', async () => {
    const f = file('whole', H('Visiting', FILL)), r = await at('--file', f, LAND), v = await at('--file', f, '--find', 'zeppelin'), k = await at('--file', f, LAND, '--keep', '.none'); expect([r.exit, r.two[0].startsWith('NOT FOUND on "Visiting". No mention of: '), v.exit, v.two[0].startsWith('NOT FOUND: "zeppelin"'), k.exit, k.two[0].startsWith('NOT FOUND: nothing on "Visiting"')]).toEqual([1, true, 1, true, 1, true]);
  });
});

// a frame whose address is its text. nothing opens or unpacks that address, and what stands in it is not repeated
describe('a frame that carries its text in its own address', () => {
  const SAYS = '%3Cp%3EStudents%20pay%207%20crowns%20on%20Wednesdays.%3C%2Fp%3E', FEE = '<h1>Museum</h1><p>Adults pay 14 crowns.</p>', ASKS = 'How much do students pay on Wednesdays?', KNOWN = 'How much do adults pay?', PLAIN = 'How much do students pay?', WHY = 'what it shows stands in its own address, and that is not read', data = (src, more = '') => `${FEE}<iframe src="${src}" ${more}></iframe>`;
  const SHOWN = { html: data('data:text/html,' + SAYS), 'with a charset': data('data:text/html;charset=utf-8,' + SAYS), base64: data('data:text/html;base64,' + btoa('<p>Students pay 7 crowns.</p>')), 'in capitals': data('DATA:Text/HTML,' + SAYS), plain: data('data:,Students%20pay%207%20crowns'), xhtml: data('data:application/xhtml+xml,' + SAYS), sandboxed: data('data:text/html,' + SAYS, 'sandbox') };
  const NOT = { 'display:none': data('data:text/html,' + SAYS, 'style="display:none"'), hidden: data('data:text/html,' + SAYS, 'hidden'), tiny: data('data:text/html,' + SAYS, 'width=1 height=1'), 'in a comment': `${FEE}<!-- <iframe src="data:text/html,${SAYS}"></iframe> -->`, 'in a template': `${FEE}<template><iframe src="data:text/html,${SAYS}"></iframe></template>`, empty: data('data:text/html,%20%0A'), 'a picture': data('data:image/png;base64,iVBORw0KGgo='), 'about:blank': data('about:blank') };
  const LOGIN = data('data:text/html,' + SAYS) + '<form><input name=u><input type=password></form>', pages = { ...SHOWN, ...NOT, login: LOGIN, own: data('data:text/html,' + SAYS) + '<iframe src="/part"></iframe>', bare: data('data:text/html,<p>Students pay 7 crowns.</p>') }, names = Object.keys(pages), h = home(), asked = [], s = Bun.serve({ port: 0, hostname: '127.0.0.1', fetch(q) { const p = new URL(q.url).pathname; asked.push(p); const b = pages[names[+p.slice(2)]]; return new Response(b ? H('Museum', b) : 'none', { status: b ? 200 : 404, headers: { 'content-type': 'text/html' } }); } }); afterAll(() => s.stop(true));
  const at = async (args, chrome = '/nowhere') => { asked.length = 0; const c = Bun.spawn([process.execPath, ROOT + '/read.js', ...args], { env: { ...process.env, WEB_READER_HOME: h, WEB_READER_NO_MODEL: '1', ...(chrome ? { WEB_READER_CHROME: chrome } : {}) }, stdout: 'pipe', stderr: 'pipe' }), [text, err] = await Promise.all([new Response(c.stdout).text(), new Response(c.stderr).text()]); return { exit: await c.exited, text, err, asked: asked.length }; }, web = n => `http://127.0.0.1:${s.port}/p${names.indexOf(n)}`, file = n => { const f = `${dir}/${names.indexOf(n)}.html`; writeFileSync(f, H('Museum', pages[n])); return f; };
  test('is told, on the web and in a file, and no browser is opened for it', async () => {
    for (const n of Object.keys(SHOWN)) for (const where of [[web(n)], ['--file', file(n)]]) { const r = await at([...where, ASKS, '--debug']); expect([n, where.length, r.exit, count(r.text, WHY), /Students pay|%3C|data:|base64/i.test(r.text), /browser/i.test((JSON.parse(r.err).steps || []).join())], r.text).toEqual([n, where.length, 3, 1, false, false]); }
  });
  test('an answer beside it stays one, a view says it once, and so does the data', async () => {
    for (const where of [[web('html')], ['--file', file('html')]]) { const hit = await at([...where, KNOWN]), view = await at([...where, '--text']), d = JSON.parse((await at([...where, ASKS, '--json'])).text); expect([hit.exit, hit.text.includes('14 crowns'), hit.text.includes(WHY)], hit.text).toEqual([0, true, false]); expect([view.exit, count(view.text, WHY)], view.text).toEqual([0, 1]); expect([d.status, d.source.frames_unread]).toEqual(['partial', [{ address: '', why: WHY }]]); }
  });
  test('one that shows nothing is not told, and a login stays one', async () => {
    for (const n of Object.keys(NOT)) for (const where of [[web(n)], ['--file', file(n)]]) { const r = await at([...where, ASKS]); expect([n, r.exit, r.text.includes(WHY)], r.text).toEqual([n, 1, false]); } const r = await at([web('login'), ASKS]); expect([r.exit, r.text.includes('asks for a login'), r.asked], r.text).toEqual([2, true, 1]);
  });
  test('beside a frame of the site both are told without a browser, and markup with a bare ">" in such an address is not repeated', async () => {
    const both = await at([web('own'), ASKS, '--browser', 'never']); expect([both.exit, both.text.includes(WHY), both.text.includes('/part was not opened')], both.text).toEqual([3, true, true]);
    for (const [where, why] of [[[web('bare'), '--browser', 'never'], 'needs the browser'], [['--file', file('bare')], 'stands in the markup as text']]) { const r = await at([...where, ASKS]); expect([r.exit, r.text.includes(why), /data:|%22/i.test(r.text)], r.text).toEqual([3, true, false]); }
  });
  test.skipIf(!REAL)('a browser that has the page open reads it, and nothing is told', async () => { try { for (const args of [[web('html'), PLAIN, '--browser', 'always'], [web('own'), PLAIN], [web('bare'), PLAIN]]) { const r = await at(args, ''); expect([r.exit, r.text.includes('Students pay 7 crowns'), r.text.includes(WHY)], r.text).toEqual([0, true, false]); } } finally { await at(['--stop'], ''); } });
});

describe.skipIf(!REAL)('in the browser', () => {
  const W = 'width=600 height=200', BOX = 'sandbox="allow-scripts"', late = (ms, say = PRICE) => H('In', `<h2>Prices</h2><p id=o></p><script>setTimeout(()=>{o.textContent=${JSON.stringify(say)}},${ms})</script>`), frame = (src, more = BOX) => `<iframe ${W} ${more} src="${src}"></iframe>`, built = b => `<div id=root></div><script>setTimeout(()=>{root.innerHTML=${JSON.stringify(b)}},100)</script>`, page = b => H('Quay', FILL + b);
  const asked = [], SITE = {
    '/boxed': () => page(frame('/in/1200')), '/boxed-in-plain': () => page(frame('/nest/boxed', '')), '/plain-in-boxed': () => page(frame('/nest/plain')), '/boxed-in-boxed': () => page(frame('/nest/boxed')), '/nest/boxed': () => H('Nest', frame('/in/1200')), '/nest/plain': () => H('Nest', frame('/in/1200', '')),
    '/later': () => page(frame('/in/15000')), '/later-nested': () => page(frame('/nest/later')), '/nest/later': () => H('Nest', frame('/in/15000')), '/markup': () => page(`<iframe ${W} ${BOX} srcdoc="${late(15000).replaceAll('"', '&quot;')}"></iframe>`),
    // nobody sees these two, and what they have set brings nothing to the page
    '/unseen': () => page(frame('/in/2600?a', BOX + ' style="display:none"') + `<iframe width=1 height=1 ${BOX} src="/in/2600?b"></iframe>`), '/stuck': () => page(frame('/in/stuck') + frame('/in/fine')), '/in/stuck': () => H('In', '<p>x</p><script>setTimeout(()=>{for(;;);},150)</script>'), '/in/fine': () => H('In', '<p>The harbour master sits by the gate.</p>'),
    '/many': () => page(Array.from({ length: 30 }, (_, i) => frame('/in/300?' + i)).join('')), '/fees': () => H('Marsh Camp', built(SHORT) + '<script src="https://tracker.invalid/t.js"></script>') };
  const s = Bun.serve({ port: 0, hostname: '127.0.0.1', fetch(q) { const u = new URL(q.url), ms = /^\/in\/(\d+)$/.exec(u.pathname), b = SITE[u.pathname]?.() || (ms && late(+ms[1], u.search ? `Berth ${u.search.slice(1)} is taken.` : PRICE)); asked.push(u.pathname + u.search); return new Response(b || 'none', { status: b ? 200 : 404, headers: { 'content-type': 'text/html' } }); } }), base = `http://127.0.0.1:${s.port}`, usual = home(), slow = `${dir}/late`;
  beforeAll(() => { writeFileSync(slow, `#!/bin/sh\nexec '${process.execPath}' '${import.meta.dir}/v2-safety-late.js' "$@"\n`); chmodSync(slow, 0o755); });
  const env = (h, more = {}) => ({ ...process.env, WEB_READER_HOME: h, WEB_READER_NO_MODEL: '1', ...more }), over = h => Bun.spawn([process.execPath, ROOT + '/read.js', '--stop'], { env: env(h), stdout: 'ignore' }).exited; afterAll(async () => { await over(usual); s.stop(true); });
  // told: all that is known of a read that went wrong, without a place on this machine
  const read = async (path, args = [], h = usual, more) => { asked.length = 0; const t = Date.now(), c = Bun.spawn([process.execPath, ROOT + '/read.js', base + path, ...args], { env: env(h, more), stdout: 'pipe', stderr: 'pipe' }), [text, err] = await Promise.all([new Response(c.stdout).text(), new Response(c.stderr).text()]), exit = await c.exited, took = Date.now() - t, end = ['chrome.end', 'late.log'].map(f => { try { return readFileSync(`${h}/${f}`, 'utf8').trim().split('\n').slice(-3).join(' / '); } catch { return ''; } }).filter(Boolean).join(' // ');
    return { exit, text, took, asked: [...asked].sort(), told: `${path}: exit ${exit} after ${took} ms, asked ${asked.join(' ') || 'nothing'}, browser: ${end || 'no note'}\n${(text + err).slice(0, 700)}`.replaceAll(dir, '').replaceAll(ROOT, '') }; };

  test('text that a sandboxed frame puts up late is waited for, however it is nested, and each address is asked for once', async () => {
    for (const [p, ...frames] of [['/boxed'], ['/boxed-in-plain', '/nest/boxed'], ['/plain-in-boxed', '/nest/plain'], ['/boxed-in-boxed', '/nest/boxed']]) { const r = await read(p, [ASK]); expect([p, r.exit, r.text.includes(PRICE), r.asked], r.told).toEqual([p, 0, true, [p, '/in/1200', ...frames].sort()]); }
  });
  test('what is set for later than that is told', async () => {
    for (const [p, why] of [['/later', 'had something set for'], ['/later-nested', 'had something set for'], ['/markup', 'could not be followed from its start']]) { const r = await read(p, [ASK]); expect([p, r.exit, r.text.includes(why)], r.told).toEqual([p, 3, true]); }
  });
  test('a frame that nobody sees is not waited for and not told', async () => { const r = await read('/unseen', [ASK, '--browser', 'always']); expect([r.exit, r.text.includes('PARTIAL'), r.text.includes('had something set')], r.told).toEqual([1, false, false]); });
  test('a frame that stops answering is named, and the limit of the call holds', async () => { const r = await read('/stuck', [ASK, '--timeout', '9']); expect([r.exit, r.text.includes('/in/stuck'), r.took < 20e3], r.told).toEqual([3, true, true]); });
  test('of many frames the first are read, and the others are told', async () => { const r = await read('/many', [ASK, '--json']), d = JSON.parse(r.text); expect([d.source.frames_read, d.source.frames_unread.length, d.source.frames_unread[0].why, d.exit, r.asked.length], r.told).toEqual([20, 6, 'was not read, since 20 frames and 3 levels of them are the most', 3, 31]); expect(d.notes.join(), r.told).toContain('at least 6 frames'); });
  // the browser ends, or an answer gets lost, at one question of the many with which the frames are taken over
  test('a browser that ends while the frames are taken over leaves no "not found", and the next call reads the page', async () => {
    for (const step of ['Page.getFrameTree', 'DOM.getFrameOwner', 'Page.createIsolatedWorld:2']) { const h = home(); try { const r = await read('/boxed', [ASK], h, { WEB_READER_CHROME: slow, REAL_CHROME: REAL, LATE: '1', ENDS: step }); expect([step, r.exit, count(r.text, 'the browser on this machine was closed before all of this page was read'), r.asked], r.told).toEqual([step, 3, 1, ['/boxed', '/in/1200']]); if (step === 'DOM.getFrameOwner') { const again = await read('/boxed', [ASK], h); expect([again.exit, again.text.includes(PRICE)], again.told).toEqual([0, true]); } } finally { await over(h); } }
  });
  test('an answer that never comes leaves none either', async () => { const h = home(); try { const r = await read('/boxed', [ASK], h, { WEB_READER_CHROME: slow, REAL_CHROME: REAL, LATE: '1', LOSES: 'Page.getFrameTree' }); expect([r.exit, count(r.text, 'was not handed over')], r.told).toEqual([3, 1]); } finally { await over(h); } });
  test('the command line, the library and an MCP client get the same', async () => {
    const cli = await read('/fees', [OTHER, '--json']), of = d => [d.status, d.exit, d.notes.filter(x => x.includes('may come from tracker.invalid')).length], want = ['partial', 3, 1]; expect(of(JSON.parse(cli.text)), cli.told).toEqual(want);
    const lib = Bun.spawn([process.execPath, '-e', `import { read } from ${JSON.stringify(ROOT + '/api.js')}; const r = await read(${JSON.stringify(base + '/fees')}, { question: ${JSON.stringify(OTHER)} }), t = await read(${JSON.stringify(base + '/fees')}, { view: 'text' }); console.log(JSON.stringify([r, t.exit, t.text]))`], { env: env(usual), stdout: 'pipe' }), [r, exit, text] = JSON.parse(await new Response(lib.stdout).text()); expect([r.status, r.exit, exit, text.includes('9 euros')], r.text).toEqual(['partial', 3, 0, true]);
    const c = Bun.spawn([process.execPath, ROOT + '/mcp.js', '--allow-local'], { env: env(usual), stdin: 'pipe', stdout: 'pipe', stderr: 'ignore' }), calls = [{ question: OTHER }, { view: 'text' }]; c.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 0, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '1' } } }) + '\n'); calls.forEach((a, i) => c.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: i + 1, method: 'tools/call', params: { name: 'read_page', arguments: { url: base + '/fees', ...a } } }) + '\n')); c.stdin.end();
    const L = (await new Response(c.stdout).text()).trim().split('\n').map(x => JSON.parse(x)).filter(x => x.id).sort((a, b) => a.id - b.id).map(x => x.result); expect([!!L[0].isError, L[0].structuredContent.status, count(L[0].content[0].text, 'may come from tracker.invalid')], L[0].content[0].text).toEqual([false, 'partial', 1]); expect([!!L[1].isError, L[1].structuredContent.status, L[1].content[0].text.includes('9 euros')], L[1].content[0].text).toEqual([false, 'ok', true]);
  });
});
