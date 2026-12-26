// what the first public version left behind. it asked for an address whose path begins with two slashes with one of them, and kept the page that came
// under the address as it was given, or under the one that led there. such a copy may be another page, so nobody gets it. everything else that is
// kept is used as ever, nobody is asked in its place, and what a project holds stays as a record. the copies are written here as that version did it
import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from 'bun:test';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, utimesSync, writeFileSync } from 'fs';
import net from 'net';
import { tmpdir } from 'os';
import { CLOSED, closed, recorders } from './v2-safety-closed.js';
setDefaultTimeout(60e3);
const ROOT = import.meta.dir + '/..', Q = 'When does the last ferry leave?', WHY = 'its path begins with more than one slash, and this reader would ask for it with one, which may be another page', WRONG = /23:15|Wrong pier/, N = ['--browser', 'never'], P = ['--project', 'ferry'], CHROME = ['google-chrome-stable', 'google-chrome', 'chromium', 'chromium-browser'].some(c => Bun.which(c));
const page = (t, link = 'Right') => `<!doctype html><title>Ferry</title><main><h1>Ferry</h1><h2>Times</h2><p>The last ferry leaves at ${t}.</p><p><a href="/pier">${link} pier</a></p></main>`;
let dir, S, a, n = 0; const log = [], SITE = { '/go': () => ['302', ''], '//en/': () => ['200', page('21:40')], '/en/': () => ['200', page('23:15', 'Wrong')], '/bar': () => ['200', page('21:40')], '/hop': () => ['302', '', '/end/'], '/hop-in-chrome': () => ['302', '', '/end/'], '/via': () => ['302', '', '//en'], '/end/': () => ['200', page('21:40')], '/own': () => ['200', `<!doctype html><title>Ferry</title><main><h1>Ferry</h1><h2>Times</h2><p id=x>Loading.</p></main><script>history.replaceState(null, '', location.origin + '//own/'); document.getElementById('x').textContent = 'The last ferry leaves at 21:40.'</script>`], '/start': () => ['200', `<!doctype html><title>Pier</title><p>Harbour.</p><a href="/go">Last ferry</a>`] };
beforeAll(async () => { dir = mkdtempSync(tmpdir() + '/wr-sc-'); S = net.createServer(c => { c.on('error', () => {}); c.once('data', d => { const p = d.toString('latin1').split(' ')[1]; log.push(p); const [code, b, to = '//en/'] = SITE[p]?.() || ['404', '']; c.end(`HTTP/1.1 ${code} x\r\n${code === '302' ? `location: ${a}${to}\r\n` : ''}content-type: text/html\r\ncontent-length: ${Buffer.byteLength(b)}\r\nconnection: close\r\n\r\n${b}`); }); }); await new Promise(ok => S.listen(0, '127.0.0.1', ok)); a = `http://127.0.0.1:${S.address().port}`; });
afterAll(() => { S.close(); rmSync(dir, { recursive: true, force: true }); });

async function start(cmd, h, input, more = {}) { log.length = 0; const c = Bun.spawn(cmd, { env: { ...process.env, WEB_READER_HOME: h, WEB_READER_NO_MODEL: '1', WEB_READER_CHROME: '/nowhere', PULSE_SINK: 'agent_silence', BUN_RUNTIME_TRANSPILER_CACHE_PATH: '0', ...more }, stdin: input === undefined ? 'ignore' : new TextEncoder().encode(input), stdout: 'pipe', stderr: 'pipe' }), [o, e] = await Promise.all([new Response(c.stdout).text(), new Response(c.stderr).text()]); return { exit: await c.exited, out: (o + e).trim(), asked: [...log] }; }
const peep = (h, ...args) => start([process.execPath, ROOT + '/peep.js', ...args], h);
// one home with copies as the first version wrote them. each one is [address, last address, time, how it came, what else stands in it]
// /bar and /shut are such that nobody can say whether a script wrote the last address. /hop and /via ended at an ordinary one, by way of nobody knows
// what: the site leads /via through //en, asked for as /en, which went on to /en/. /own and /led are of this version, which says so
const COPIES = () => [['//en/', '//en/', '23:15'], ['/go', '//en/', '23:15'], ['/en//', '/en//', '21:40'], ['/a//b', '/a//b', '21:40'], ['/%2F%2Fen/', '/%2F%2Fen/', '21:40'], ['/bar', '//bar/', '23:15', 'browser'], ['/shut', '//shut/', '23:15', 'browser', { barred: { why: 'answered 403', status: 403 } }], ['/hop', '/end/', '23:15'], ['/hop-in-chrome', '/end-in-chrome/', '23:15', 'browser'], ['/via', '/en/', '23:15'], ['/own', '//own/', '21:40', 'browser', { own: true }], ['/led', '/end-led/', '21:40', 'request', { own: true }]], FILES = COPIES().length + 1; // the refusal of /shut lies in a file of its own as well
async function home({ project, how = 'browser=never', led = 'request' } = {}) {
  const h = `${dir}/h${n++}`; mkdirSync(h, { mode: 0o700 }); const L = COPIES().map(([u, z, t, via = u === '/go' ? led : 'request', more]) => ({ url: a + u, page: { ...more, status: 200, type: 'html', via, url: a + z, body: page(t, t === '23:15' ? 'Wrong' : 'Right') } })), code = `import { save } from ${JSON.stringify(ROOT + '/src/get.js')}; import { copyOf } from ${JSON.stringify(ROOT + '/src/reader.js')}; import { keep, spaceOf, using } from ${JSON.stringify(ROOT + '/src/history/store.js')};
    const out = {}, space = ${!!project} && spaceOf('ferry', true); for (const { url, page } of ${JSON.stringify(L)}) { save(url, page, { how: ${JSON.stringify(how)} }); const copy = out[new URL(url).pathname] = copyOf(url, page); if (space) { save(url, page, { how: ${JSON.stringify(how)}, space }); const text = page.body.match(/The last[^<]*/)[0]; using('ferry', { write: true }, h => keep(h, { requested: url, final: page.url, how: ${JSON.stringify(how)}, at: Date.now(), whole: true, why: '', title: 'Ferry', type: 'html', via: page.via, http: 200, language: null, copy, passages: [{ at: 0, kind: 'heading', path: [], head: '', text: 'Ferry', extra: {} }, { at: 2, kind: 'p', path: ['Ferry'], head: '', text, extra: {} }], links: [] })); } } console.log(JSON.stringify(out));`;
  const r = await start([process.execPath, '-e', code], h); let ids; try { ids = JSON.parse(r.out); } catch { throw Error(r.out); } return { h, ids };
}
const copies = h => readdirSync(h, { recursive: true }).filter(f => /(?:^|\/)pages\/[^/]+$/.test(f)).sort().map(f => [f, readFileSync(`${h}/${f}`, 'utf8'), statSync(`${h}/${f}`).mtimeMs]), WAYS = id => [[Q], ['--text'], ['--text', '--json'], ['--links'], ['--outline'], ['--source'], [Q, '--cache', 'only'], ['--text', '--cache', 'only'], ['--section', id + ':1'], [Q, '--section', id + ':1'], ['--text', '--from', id + ':1'], ['--follow', id + ':L0'], [Q, '--follow', id + ':L0'], ['--changes', '--cache', 'only'], ['--feed'], ['What changed since my last visit?']];

describe('an address with two slashes at the start of its path', () => {
  test('its old copy is given to nobody, whatever is asked, and the site is not asked either', async () => {
    const { h, ids } = await home(), was = copies(h); expect(was.length).toBe(FILES); for (const x of WAYS(ids['//en/'])) { const r = await peep(h, a + '//en/', ...x, ...N); expect([x, r.exit, r.asked]).toEqual([x, 2, []]); expect(r.out).toContain(WHY); expect(r.out).not.toMatch(WRONG); expect(r.out).not.toContain('a few minutes ago'); }
    // the same copies under an address of the usual kind are given, so it is the address that is turned down
    for (const x of [[Q], ['--text', '--cache', 'only'], ['--section', ids['/en//'] + ':1'], [Q, '--section', ids['/en//'] + ':1']]) { const r = await peep(h, a + '/en//', ...x, ...N); expect([x, r.exit, r.asked, r.out.includes('21:40')]).toEqual([x, 0, [], true]); } expect(copies(h)).toEqual(was);
  });
  test('however it is written, and however old the copy is', async () => { const { h } = await home(); for (const f of copies(h)) utimesSync(`${h}/${f[0]}`, Date.now() / 1e3 - 3e4, Date.now() / 1e3 - 3e4); for (const u of ['//en/', '//en/#times', '/.//en/', '/\\en/']) { const r = await peep(h, a + u, '--text', '--cache', 'only', ...N); expect([u, r.exit, r.asked]).toEqual([u, 2, []]); expect(r.out).toContain(WHY); } });
  test('after --fresh the old copy does not come back, and --clear with the address removes that one alone', async () => {
    const { h } = await home(); for (const x of [['--fresh'], []]) { const r = await peep(h, a + '//en/', Q, ...x, ...N); expect([x, r.exit, r.asked]).toEqual([x, 2, []]); expect(r.out).not.toMatch(WRONG); } const c = await peep(h, '--clear', a + '//en/'); expect([c.exit, c.asked, FILES - copies(h).length, copies(h).some(f => f[1].includes('23:15') && !f[1].includes('/go'))]).toEqual([0, [], 1, true]);
    const r = await peep(h, a + '/en//', Q, ...N); expect([r.exit, r.asked]).toEqual([0, []]);
  });
});

describe('an address that led to such a one', () => {
  test('its old copy says where the site led, and none of what it holds', async () => { const { h, ids } = await home(); for (const x of WAYS(ids['/go'])) { const r = await peep(h, a + '/go', ...x, ...N); expect([x, r.exit, r.asked]).toEqual([x, 2, []]); expect(r.out).toContain(`sends the reader on to ${a}//en/, and is not followed there: ${WHY}`); expect(r.out).not.toMatch(WRONG); } const f = await peep(h, a + '/go', Q, '--fresh', ...N); expect([f.exit, f.asked]).toEqual([2, ['/go']]); expect(f.out).not.toMatch(WRONG); });
  // it may ask that page anew, as a walk does with a page of which there is no copy
  test('a walk that meets it goes on without it', async () => { const { h } = await home({ how: '' }), r = await peep(h, '--crawl', a + '/start', Q, '--pause', '1', ...N); expect(r.asked.slice(0, 2)).toEqual(['/robots.txt', '/start']); expect(['', '/go']).toContain(r.asked.slice(2).join(' ')); expect(r.out).toContain(`${a}//en/`); expect(r.out).toContain('more than one slash'); expect(r.out).not.toMatch(WRONG); });
});

const OFFLINE = id => [[Q, '--cache', 'only'], ['--text', '--cache', 'only'], ['--section', id + ':1'], [Q, '--section', id + ':1'], ['--text', '--from', id + ':1'], ['--follow', id + ':L0'], ['--changes', '--cache', 'only']];
describe('a copy whose last address does not tell where it came from', () => {
  test('is not given where nobody may be asked, and it is not said that the site led there', async () => { for (const u of ['/bar', '/hop', '/hop-in-chrome', '/via']) for (const p of u === '/bar' || u === '/hop' ? [[], P] : [[]]) { const { h, ids } = await home({ how: '', project: true }), was = copies(h); for (const x of OFFLINE(ids[u]).filter(x => !p.length || x[0] !== '--changes')) { const r = await peep(h, a + u, ...x, ...p); expect([u, p, x, r.exit, r.asked]).toEqual([u, p, x, 2, []]); expect(r.out).toContain("was not asked, and its old copy can't be used"); expect(r.out).not.toMatch(WRONG); expect(r.out).not.toMatch(/sends the reader on|a few minutes ago/); } expect(copies(h)).toEqual(was); } });
  test('counts as none in an ordinary read: the page is asked for once, and what comes is kept and used', async () => {
    for (const [u, once] of [['/bar', ['/bar']], ['/hop', ['/hop', '/end/']], ['/hop-in-chrome', ['/hop-in-chrome', '/end/']]]) for (const p of u === '/hop-in-chrome' ? [[]] : [[], P]) { const { h } = await home({ how: '', project: true }); for (const [x, asked] of [[[], once], [[], []], [['--cache', 'only'], []]]) { const r = await peep(h, a + u, Q, ...x, ...p); expect([u, p, x, r.exit, r.asked, r.out.includes('21:40'), WRONG.test(r.out)]).toEqual([u, p, x, 0, asked, true, false]); } }
    // where the site still leads through such an address, that is what the page says now
    const { h } = await home({ how: '' }), r = await peep(h, a + '/via', Q); expect([r.exit, r.asked, WRONG.test(r.out), r.out.includes(WHY)]).toEqual([2, ['/via'], false, true]);
  });
  test('nor is a list to search in taken from it', async () => { const { h } = await home({ how: '' }); for (const [u, exit, asked, link] of [['/via', 2, ['/via'], false], ['/hop', 0, ['/hop', '/end/'], true], ['/hop', 0, [], true], ['/led', 0, [], true], ['/en//', 0, [], true]]) { const r = await peep(h, 'search', '--in', a + u, 'pier'); expect([u, r.exit, r.asked, r.out.includes('Right pier'), WRONG.test(r.out)]).toEqual([u, exit, asked, link, false]); } });
  test('and a refusal that came after it holds', async () => { const { h } = await home({ how: '' }); for (const x of [[Q], [Q, '--fresh']]) { const r = await peep(h, a + '/shut', ...x); expect([x, r.exit, r.asked, r.out.includes('answered 403'), WRONG.test(r.out)]).toEqual([x, 2, [], true, false]); } });
  test('is given when it says that this version made it', async () => { const { h, ids } = await home({ how: '' }); for (const u of ['/own', '/led']) for (const x of [[Q], ...OFFLINE(ids[u]).filter(x => !/^--(?:follow|changes)/.test(x[0]))]) { const r = await peep(h, a + u, ...x); expect([u, x, r.exit, r.asked, r.out.includes('21:40')]).toEqual([u, x, 0, [], true]); } });
  describe.skipIf(!CHROME || !CLOSED)('in Chrome', () => {
    test('a page that writes such an address itself is read, kept and told again, and an old copy of one that led there is not', async () => {
      const at = dir + '/c'; for (const d of [at, at + '/bin', at + '/t']) mkdirSync(d, { mode: 0o700 }); recorders(at + '/bin', at + '/opened'); const { h } = await home({ how: 'browser=always', led: 'browser' }), B = ['--browser', 'always'], inside = (...cmd) => start([...closed(dir, at + '/bin'), process.execPath, ...cmd], h, undefined, { TMPDIR: at + '/t', WEB_READER_CHROME: '' }), go = (...args) => inside(ROOT + '/peep.js', ...args);
      // the home lies in the folder of this test, and that has to be in sight in there, also where it is in /tmp. otherwise an old copy is not used because there is none
      const there = await inside('-e', `import { readdirSync, readFileSync } from 'fs'; const d = ${JSON.stringify(h + '/pages/')}; console.log(JSON.stringify(readdirSync(d).map(f => readFileSync(d + f, 'utf8').split('\\n')[0]).toSorted()));`), planted = copies(h).map(f => f[1].split('\n')[0]).toSorted(); expect([JSON.parse(there.out), planted.length]).toEqual([planted, FILES]); expect(planted.some(p => p.includes(a + '//en/') && p.includes('"via":"browser"'))).toBe(true);
      try {
        for (const [x, asked] of [[['--cache', 'only'], []], [[], ['/go']]]) { const r = await go(a + '/go', Q, ...B, ...x); expect([x, r.exit, r.asked, WRONG.test(r.out)]).toEqual([x, 2, asked, false]); if (!asked.length) expect(r.out).toContain('the browser of an older version ended at'); }
        const f = await go(a + '/own', '--outline', '--json', ...B, '--fresh'), d = JSON.parse(f.out); expect([f.exit, f.asked, d.source.final, d.source.via]).toEqual([0, ['/own'], a + '//own/', 'browser']);
        for (const x of [[Q], [Q, '--cache', 'only'], ['--section', d.source.copy + ':1']]) { const r = await go(a + '/own', ...x, ...B); expect([x, r.exit, r.asked, r.out.includes('21:40')]).toEqual([x, 0, [], true]); }
        const list = dir + '/own', cp = dir + '/own-checkpoint'; writeFileSync(list, a + '/own\n'); for (const again of [false, true]) { const r = await go('--list', list, Q, ...B, '--checkpoint', cp, ...(again ? ['--json'] : [])); expect([r.exit, r.asked, r.out.includes('21:40'), r.out.includes('"own"')]).toEqual([0, [], true, false]); }
      } finally { await go('--stop'); }
    });
  });
});

describe('several at once', () => {
  test('in a list each one is judged for itself, and a list that was begun by the old version does not tell its answers again', async () => {
    const { h } = await home(), U = [a + '//en/', a + '/go', a + '/en//', a + '/a//b', a + '/%2F%2Fen/'], list = dir + '/list', cp = dir + '/checkpoint'; writeFileSync(list, U.join('\n') + '\n'); const all = (r, more = 2) => { expect([r.exit, r.asked]).toEqual([3, []]); expect(r.out.split(WHY).length - 1).toBe(more); expect(r.out).toContain('21:40'); expect(r.out).not.toMatch(WRONG); };
    all(await peep(h, ...U, Q, ...N)); all(await peep(h, '--list', list, Q, ...N, '--stream')); all(await peep(h, '--list', list, Q, ...N, '--checkpoint', cp));
    // the file as the first version would have left it: five answers, four of them from the wrong page. one of these came by the browser, and one was sent on to an ordinary address
    const good = JSON.parse(readFileSync(cp, 'utf8').trim().split('\n').find(l => /"n":2,"result"/.test(l)).replace(/,"own":true|"own":true,/, '')).result, old = (i, u) => JSON.stringify({ n: i, result: JSON.parse(JSON.stringify(good).replaceAll('21:40', i < 2 ? '23:15' : '21:40').replaceAll(a + '/en//', u)) }), lines = [readFileSync(cp, 'utf8').split('\n')[0], old(0, U[0]), old(1, U[1]).replace(/"final":"[^"]*"/, `"final":"${a}//en/"`), old(2, U[2]), old(3, U[3]).replace(/"final":"[^"]*"/, `"final":"${a}//b/"`).replace('"via":"request"', '"via":"browser"').replaceAll('21:40', '23:15'), old(4, U[4]).replace(/"final":"[^"]*"/, `"final":"${a}/en/"`).replaceAll('21:40', '23:15')].join('\n') + '\n'; writeFileSync(cp, lines);
    const r = await peep(h, '--list', list, Q, ...N, '--checkpoint', cp); all(r, 2); expect(r.out.split('ended at').length - 1).toBe(2); expect(r.out).toContain('[checkpoint: 1 read in an earlier call and not asked again]'); expect(readFileSync(cp, 'utf8')).toBe(lines);
    // what this version read is told again, also where the site sent it on
    writeFileSync(list, a + '/hop\n'); const own = cp + '-own'; for (const asked of [['/hop', '/end/'], []]) { const r = await peep((await home()).h, '--list', list, Q, ...N, '--checkpoint', own, '--json'); expect([r.exit, r.asked, r.out.includes('21:40'), r.out.includes('"own"')]).toEqual([0, asked, true, false]); }
  });
});

// the first version wrote down where a site leads without its last slash, and repeated ones as one: http://127.0.0.2:9/en//x/ is http://127.0.0.2:9/en/x
describe('an older refusal that names where the site led', () => {
  const CUT = 'http://127.0.0.2:9/en/x', OLD = `sends the reader on to another site, ${CUT}, and is not followed there`, LEFT = 'sends the reader on to another address, and is not followed there. That address was noted earlier and may be shortened, so it is left out', EXACT = () => `sends the reader on to ${a}//en, and is not followed there: ${WHY}`;
  const planted = async () => { const { h } = await home(), r = await start([process.execPath, '-e', `import { save } from ${JSON.stringify(ROOT + '/src/get.js')}; for (const [u, status, refused] of ${JSON.stringify([[a + '/moved', 302, OLD], [a + '/no', 403, 'answered 403']])}) save(u, { status, type: 'text', via: 'request', refused, body: '' });`], h); expect(r.exit).toBe(0); return h; };
  test('holds as it did, without that address. any other is told as it stands', async () => {
    const h = await planted(), was = copies(h); for (const x of [[Q], [Q, '--fresh'], ['--text', '--json'], ['--links'], [Q, '--cache', 'only']]) for (const [u, said] of [['/moved', LEFT], ['/no', 'answered 403']]) { const r = await peep(h, a + u, ...x, ...N); expect([u, x, r.exit, r.asked, r.out.includes(said), r.out.includes(CUT), r.out.includes('left out')]).toEqual([u, x, 2, [], true, false, u === '/moved']); }
    expect(copies(h)).toEqual(was);
  });
  // the version before told of another refusal in the same words, and what that one was decides what may be done, so it counts for as much as it did
  const BY = why => `sends the reader on to ${CUT}, which ${why} in the last 15 minutes, and that is not asked again`, more = (h, L) => start([process.execPath, '-e', `import { save } from ${JSON.stringify(ROOT + '/src/get.js')}; for (const [u, status, refused] of ${JSON.stringify(L.map(([u, ...x]) => [a + u, ...x]))}) save(u, { status, type: 'text', via: 'request', refused, body: '' });`], h);
  test('a search in it and a new crawl leave the address out too, and ask no more than before', async () => {
    const link = (...L) => () => ['200', `<!doctype html><title>Pier</title><main><h1>Pier</h1><p>Harbour.</p>${L.map(u => `<p><a href="${u}">Page ${u}</a></p>`).join('')}</main>`]; SITE['/pier'] = link('/moved', '/quay'); SITE['/quay'] = link(); SITE['/pier-2'] = link('/kept-out'); const said = r => { expect(r.out).toContain('sends the reader on to another address'); expect(r.out).not.toContain(CUT); };
    { const h = await planted(); for (const x of [[], ['--json']]) { const r = await peep(h, 'search', '--in', a + '/moved', 'pier', ...x); expect([r.exit, r.asked]).toEqual([2, []]); said(r); } }
    for (const x of [[], ['--json']]) { const r = await peep(await planted(), '--crawl', a + '/moved', Q, '--pause', '0', ...x); expect([r.exit, r.asked]).toEqual([2, ['/robots.txt']]); said(r); }
    for (const [mode, ...x] of [['--crawl', Q], ['--crawl', Q, '--json'], ['--map', '--depth', '3']]) { const r = await peep(await planted(), mode, a + '/pier', ...x, '--pause', '0'); expect([mode, r.asked]).toEqual([mode, ['/robots.txt', '/pier', '/quay']]); said(r); }
    // one that ends a crawl ends it all the same: before its first request, and on the way. so does one that needs a login
    { const h = await planted(); await more(h, [['/kept-out', 403, BY('answered 403')]]); const r = await peep(h, '--crawl', a + '/kept-out', Q, '--pause', '0'); expect([r.exit, r.asked, r.out.includes('the site said no')]).toEqual([2, [], true]); said(r); }
    { const h = await planted(); await more(h, [['/kept-out', 403, BY('answered 403')]]); const r = await peep(h, '--crawl', a + '/pier-2', Q, '--pause', '0'); expect([r.asked, r.out.includes('the site said no')]).toEqual([['/robots.txt', '/pier-2'], true]); said(r); }
    { const h = await planted(); await more(h, [['/kept-out', 302, BY('asks for a login')]]); const r = await peep(h, '--crawl', a + '/pier-2', Q, '--pause', '0', '--json'); expect(r.out).toContain('"status":"login"'); said(r); }
  });
  test('and so does everything that leaves the whole site alone', async () => { const h = (await home()).h; await more(h, [['/slow', 429, BY('asks to slow down')]]); for (const x of [[a + '/quay', Q], [a + '/quay', Q, '--fresh'], ['--crawl', a + '/quay', Q], ['search', '--in', a + '/quay', 'pier'], ['--list', '-', Q]]) { const r = await start([process.execPath, ROOT + '/peep.js', ...x, ...(x[0] === 'search' ? [] : N)], h, x[0] === '--list' ? a + '/quay\n' : undefined); expect([x, r.exit, r.asked, r.out.includes(CUT)]).toEqual([x, 2, [], false]); expect(r.out).toContain('the reader on to an address that refuses'); } });
  test('one of this version names the exact address, also later', async () => { const { h } = await home(); for (const [x, asked] of [[[], ['/via']], [[], []], [['--fresh'], []]]) { const r = await peep(h, a + '/via', Q, ...x, ...N); expect([x, r.exit, r.asked]).toEqual([x, 2, asked]); expect(r.out).toContain(EXACT()); expect(r.out).not.toContain('left out'); } });
  test('the same goes for a checkpoint', async () => {
    const list = dir + '/led-list', cp = dir + '/led-checkpoint', h = await planted(), read = (...x) => peep(h, '--list', list, Q, ...N, '--checkpoint', cp, ...x); writeFileSync(list, ['/moved', '/via', '/no', '/en//'].map(u => a + u + '\n').join('')); await peep(h, a + '/via', Q, '--fresh', ...N);
    for (const x of [[], [], ['--json']]) { const r = await read(...x); expect([x, r.exit, r.asked, r.out.split('left out').length - 1, r.out.includes(EXACT()), r.out.includes('answered 403'), r.out.includes('21:40'), r.out.includes('"own"')]).toEqual([x, 3, [], 1, true, true, true, false]); }
    // as the first version left it: no line says whose it is
    const old = readFileSync(cp, 'utf8').replace(/,"own":true|"own":true,/g, '').replaceAll(LEFT, OLD); expect([old.includes(CUT), old.includes('"own"')]).toEqual([true, false]); writeFileSync(cp, old, { mode: 0o600 });
    for (const x of [[], ['--json']]) { const r = await read(...x); expect([x, r.exit, r.asked, r.out.split(LEFT).length - 1, r.out.split('name a new file with --checkpoint').length - 1, r.out.includes(CUT), r.out.includes(a + '//en'), r.out.includes('answered 403'), r.out.includes('21:40')]).toEqual([x, 3, [], 2, 2, false, false, true, true]); } expect(readFileSync(cp, 'utf8')).toBe(old);
  });
});

describe('a project', () => {
  test('gives no such copy, and keeps what it holds as a record until that page is removed', async () => {
    const { h, ids } = await home({ project: true }), record = async exit => { const r = await peep(h, 'recall', 'last ferry leaves', ...P); expect([r.exit, r.asked]).toEqual([exit, []]); expect(r.out).toContain('23:15'); return r.out; }; await record(0);
    // what changed since the last visit is the one question for which a project asks the site, and then it is told where the site leads now
    for (const u of ['//en/', '/go']) for (const x of [[Q], [Q, '--cache', 'only'], ['--section', ids[u] + ':1'], ['--follow', ids[u] + ':L0'], ['What changed since my last visit?']]) { const r = await peep(h, a + u, ...x, ...P, ...N); expect([u, x, r.exit, r.asked]).toEqual([u, x, 2, u === '/go' && /^What changed/.test(x[0]) ? ['/go'] : []]); expect(r.out).toContain(WHY); expect(r.out).not.toMatch(WRONG); }
    const good = await peep(h, a + '/en//', Q, ...P, ...N); expect([good.exit, good.asked, good.out.includes('21:40')]).toEqual([0, [], true]);
    // from then on it is told as out of date, with the reason, and it is all still there
    expect(await record(3)).toContain('more than one slash'); const past = await peep(h, 'history', a + '//en/', ...P); expect([past.exit, past.asked]).toEqual([0, []]); const now = await peep(h, 'changes', a + '//en/', ...P, ...N); expect([now.exit, now.asked]).toEqual([2, []]);
    const gone = await peep(h, 'forget', a + '//en/', ...P); expect([gone.exit, gone.asked]).toEqual([0, []]); const left = await peep(h, 'recall', 'last ferry leaves', ...P); expect(left.out).not.toContain(a + '//en/'); expect(left.out).toContain('21:40');
  });
});

describe('what a project holds of a page', () => {
  test('does not count as out of date because an old copy of it is not used, and does after a read that failed', async () => {
    const { h, ids } = await home({ project: true }), ask = (...x) => peep(h, ...x, ...P);
    const told = async () => { const r = await ask('history', a + '/hop'); expect([r.exit, r.asked]).toEqual([0, []]); return /the last try/.test(r.out); }; expect(await told()).toBe(false);
    // by the name of the copy, in each way that takes one. nobody is asked, and nothing is written down
    for (const x of [['--section', ids['/hop'] + ':1'], [Q, '--section', ids['/hop'] + ':1'], ['--text', '--from', ids['/hop'] + ':1'], ['--follow', ids['/hop'] + ':L0'], [Q, '--cache', 'only']]) { const r = await ask(a + '/hop', ...x, ...N); expect([x, r.exit, r.asked]).toEqual([x, 2, []]); expect([x, await told()]).toEqual([x, false]); }
    // a page that is gone now is another matter
    const was = SITE['/hop']; SITE['/hop'] = () => ['404', '']; try { const r = await ask(a + '/hop', Q, ...N); expect([r.exit, r.asked]).toEqual([2, ['/hop']]); expect(await told()).toBe(true); } finally { SITE['/hop'] = was; }
    // and so it is after a good read
    const good = await ask(a + '/hop', Q, '--fresh', ...N); expect([good.exit, good.asked]).toEqual([0, ['/hop', '/end/']]); expect(await told()).toBe(false);
  });
});

describe('in code', () => {
  const code = file => `const m = await import(${JSON.stringify(ROOT + '/' + file)}), U = ${JSON.stringify(a)} + '//en/', Q = ${JSON.stringify(Q)}, B = { browser: 'never' }, out = []; for (const r of [await m.read(U, { question: Q, ...B }), await m.read(U, { view: 'text', cache: 'only', ...B }), await m.read(${JSON.stringify(a)} + '/go', { question: Q, ...B }), await m.readAll([U], { question: Q, ...B }), await m.read(${JSON.stringify(a)} + '/en//', { question: Q, ...B })]) out.push([r.exit, JSON.stringify(r)]); console.log(JSON.stringify(out)); process.exit(0);`;
  const check = r => { const L = JSON.parse(r.out); expect([L.map(x => x[0]), r.asked]).toEqual([[2, 2, 2, 2, 0], []]); for (const [, t] of L.slice(0, 4)) { expect(t).toContain(WHY); expect(t).not.toMatch(WRONG); } expect(L[4][1]).toContain('21:40'); };
  test('with bun', async () => { const { h } = await home(); check(await start([process.execPath, '-e', code('api.js')], h)); });
  test.skipIf(!Bun.which('node'))('with node', async () => { const { h } = await home(); check(await start([Bun.which('node'), '--input-type=module', '-e', code('node.mjs')], h)); });
  test('an MCP client', async () => {
    const { h } = await home(), L = [{ id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'x', version: '1' } } }, { method: 'notifications/initialized' }, ...['//en/', '/go', '/en//'].map((u, i) => ({ id: i + 2, method: 'tools/call', params: { name: 'read_page', arguments: { url: a + u, question: Q, browser: 'never' } } }))], r = await start([process.execPath, ROOT + '/mcp.js', '--allow-local'], h, L.map(o => JSON.stringify({ jsonrpc: '2.0', ...o }) + '\n').join(''));
    const said = r.out.split('\n').map(l => JSON.parse(l)).filter(m => m.id > 1).sort((x, y) => x.id - y.id).map(m => m.result.content[0].text); expect(said.map(t => [t.includes(WHY), WRONG.test(t), t.includes('21:40')])).toEqual([[true, false, false], [true, false, false], [false, false, true]]); expect(r.asked).toEqual([]);
  });
});

describe('what is as it was', () => {
  test('slashes further on, at the end and encoded: the copy is given and nobody is asked', async () => { const { h } = await home(); for (const u of ['/en//', '/a//b', '/%2F%2Fen/']) for (const x of [[], ['--cache', 'only']]) { const r = await peep(h, a + u, Q, ...x, ...N); expect([u, x, r.exit, r.asked, r.out.includes('21:40')]).toEqual([u, x, 0, [], true]); } });
  test('a file, whatever slashes its path has', async () => { const { h } = await home(), f = dir + '/page.html'; writeFileSync(f, page('21:40')); for (const x of [f, '/' + f, f.replace(/\/page/, '//page')]) { const r = await peep(h, '--file', x, Q); expect([x, r.exit, r.asked, r.out.includes('21:40')]).toEqual([x, 0, [], true]); } expect(existsSync(f)).toBe(true); });
});
