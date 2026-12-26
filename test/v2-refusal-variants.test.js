// an older version noted where a site leads without its last slash, so an address in one of its refusals may be another one. such a refusal holds as
// long as it did, but its address is told to nobody: not where it is kept with a good page, not where another page leads there, and not in what is kept
// anew. what this version noted is exact and is told to its last slash, in every way of asking. the older copies are written here as that version wrote
// them. an invented site writes down what it is asked for
import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from 'bun:test';
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'fs';
import net from 'net';
import { tmpdir } from 'os';
import { afterwards, frank, heldBack, UNSAID, wide } from '../src/get.js';
import { CLOSED, closed, recorders } from './v2-safety-closed.js';
setDefaultTimeout(60e3);
const ROOT = import.meta.dir + '/..', Q = 'When does the last ferry leave?', N = ['--browser', 'never'], LEFT = 'may be shortened, so it is left out', CHROME = ['google-chrome-stable', 'google-chrome', 'chromium', 'chromium-browser'].some(c => Bun.which(c));
const page = more => `<!doctype html><title>Ferry</title><main><h1>Ferry</h1><p>The last ferry leaves at 21:40.</p></main>${more || ''}`;
let dir, S, a, n = 0; const log = [], SITE = { '/b': () => ['200', page(`<script>location.href='${a}/no//x/'</script>`)], '/no//x/': () => ['403', 'no'], '/to': () => ['302', '', '/no//x/'], '/a': () => ['302', '', '/to'], '/fine': () => ['200', page()], '/ok': () => ['302', '', '/fine'] };
beforeAll(async () => { dir = mkdtempSync(tmpdir() + '/wr-rv-'); for (const d of ['bin', 't']) mkdirSync(`${dir}/${d}`, { mode: 0o700 }); recorders(dir + '/bin', dir + '/opened'); S = net.createServer(c => { c.on('error', () => {}); c.once('data', d => { const p = d.toString('latin1').split(' ')[1]; log.push(p); const [code, b, to] = SITE[p]?.() || ['404', 'none']; c.end(`HTTP/1.1 ${code} x\r\n${to ? `location: ${a}${to}\r\n` : ''}content-type: text/html\r\ncontent-length: ${Buffer.byteLength(b)}\r\nconnection: close\r\n\r\n${b}`); }); }); await new Promise(ok => S.listen(0, '127.0.0.1', ok)); a = `http://127.0.0.1:${S.address().port}`; });
afterAll(() => { S.close(); rmSync(dir, { recursive: true, force: true }); });
const home = from => { const h = `${dir}/h${n++}`; if (from) cpSync(from, h, { recursive: true, preserveTimestamps: true }); else mkdirSync(h, { mode: 0o700 }); return h; }, at = x => x.map(v => /^\/[a-z]/.test(v) && !v.startsWith(dir) ? a + v : v);
async function start(h, cmd, more = {}) { log.length = 0; const c = Bun.spawn(cmd, { env: { ...process.env, WEB_READER_HOME: h, WEB_READER_NO_MODEL: '1', WEB_READER_CHROME: '/nowhere', PULSE_SINK: 'agent_silence', ...more }, stdin: 'ignore', stdout: 'pipe', stderr: 'pipe' }), [o, e] = await Promise.all([new Response(c.stdout).text(), new Response(c.stderr).text()]); return { exit: await c.exited, out: o + e, asked: [...log] }; }
const peep = (h, ...x) => start(h, [process.execPath, ROOT + '/peep.js', ...at(x)]), visit = (h, ...x) => start(h, [...closed(dir, dir + '/bin'), process.execPath, ROOT + '/peep.js', ...at(x)], { TMPDIR: dir + '/t', WEB_READER_CHROME: '' });
// what the older version wrote: /no//x/ refused, /to leads there, and /b is a good page whose script led there
const cut = () => `sends the reader on to ${a}/no/x, which refused (403) in the last 15 minutes, and that is not asked again`, exact = () => `sends the reader on to ${a}/no//x/, which refused (403) in the last 15 minutes, and that is not asked again`;
const kept = async (h, L) => { const r = await start(h, [process.execPath, '-e', `import { save } from ${JSON.stringify(ROOT + '/src/get.js')}; for (const [u, p, o] of ${JSON.stringify(L)}) save(${JSON.stringify(a)} + u, p, o || {});`]); expect(r).toEqual({ exit: 0, out: '', asked: [] }); return h; };
const no = why => ({ status: 403, type: 'text', via: 'request', refused: why, body: '' }), good = more => ({ status: 200, type: 'html', via: 'request', url: a + '/b', body: page(), ...more });
const older = how => kept(home(), [['/no//x/', no('refused (403)')], ['/to', no(cut())], ['/b', good({ barred: { why: cut(), status: 403 } }), how]]);
const files = h => readdirSync(h, { recursive: true }).filter(f => /(?:^|\/)pages\/[^/]+$/.test(f)).map(f => readFileSync(`${h}/${f}`, 'utf8')).join('\n'), SHORT = () => new RegExp(`${a}/no/x(?![/\\w])`), clean = r => expect(r.out).not.toMatch(SHORT());

describe('a refusal of an older version that is kept with a good page', () => {
  test('holds in every way of asking, and names no address', async () => {
    const h = await older(); for (const [x, exit, left] of [[[Q], 0], [[Q, '--json'], 0, 1], [['--text', '--json'], 0, 1], [[Q, '--fresh'], 2, 1], [[Q, '--fresh', '--json'], 2, 1], [['--text', '--fresh'], 2, 1], [[Q, '--cache', 'no'], 2, 1], [[Q, '--cache', 'only', '--json'], 0, 1], [['--links', '--json'], 1, 1], [[Q, '--private'], 2, 1]]) { const r = await peep(home(h), '/b', ...x); expect([x, r.exit, r.asked, r.out.includes(LEFT)]).toEqual([x, exit, [], !!left]); clean(r); if (!exit && x[0] === Q) expect(r.out).toContain('21:40'); }
    // the copy of one way of asking, with the refusal beside it for all others
    const v = await older({ how: 'lang=cs' }); for (const x of [['--lang', 'cs', '--json'], ['--lang', 'cs', '--fresh'], ['--json']]) { const r = await peep(home(v), '/b', Q, ...x); expect([x, r.asked, r.out.includes(LEFT)]).toEqual([x, [], true]); clean(r); }
  });
  test('and stays so when the page goes: with --clear, or since its last address held a key', async () => {
    const h = await older(); await peep(h, '--clear', '/b'); const r = await peep(h, '/b', Q, ...N); expect([r.exit, r.asked]).toEqual([2, []]); expect(r.out).toContain(LEFT); clean(r);
    const k = await older(), f = readdirSync(k + '/pages').map(f => `${k}/pages/${f}`).find(f => readFileSync(f, 'utf8').includes('21:40')); writeFileSync(f, readFileSync(f, 'utf8').replace(`"url":"${a}/b"`, `"url":"${a}/b?access_token=INVENTEDSECRET1"`)); const s = await peep(k, '/b', Q, ...N); expect([s.exit, s.asked]).toEqual([2, []]); expect(s.out).toContain(LEFT); clean(s); expect(s.out + readFileSync(f, 'utf8')).not.toContain('INVENTED');
  });
});

describe('a page that leads to such a refusal', () => {
  test('says that it does, and neither says nor keeps the older address', async () => {
    const h = await older(), said = `sends the reader on to ${a}/to, which sends the reader on to another address. That one was noted earlier and ${LEFT}. It gave no page in the last 15 minutes, and that is not asked again`, before = files(h).split(cut()).length;
    for (const x of [[Q], [Q, '--fresh'], [Q, '--json'], ['--text']]) { const t = home(h), r = await peep(t, '/a', ...x, ...N); expect([x, r.exit, r.asked]).toEqual([x, 2, ['/a']]); expect(r.out).toContain(said); clean(r); const again = await peep(t, '/a', Q, ...N); expect([again.exit, again.asked]).toEqual([2, []]); expect(again.out).toContain(said); expect(files(t).split(cut()).length).toBe(before); }
    // a list that can go on, a project and a search in the page
    const t = home(h), list = dir + '/list', book = dir + '/book'; writeFileSync(list, a + '/a\n'); for (const earlier of [false, true]) { const r = await peep(t, '--list', list, Q, '--checkpoint', book, ...N); expect([r.exit, r.asked]).toEqual([2, earlier ? [] : ['/a']]); expect(r.out).toContain(said); clean(r); } expect(readFileSync(book, 'utf8')).not.toMatch(SHORT());
    const p = home(h); await peep(p, '/a', Q, '--project', 'ferry', ...N); for (const x of [['history', '/a'], ['recall', 'ferry']]) clean(await peep(p, ...x, '--project', 'ferry')); const s = await peep(home(h), 'search', '--in', '/a', 'ferry'); expect([s.exit, s.asked]).toEqual([2, ['/a']]); clean(s);
  });
});

test('what an older refusal was about is told when it said so, and not when only its address has such a word', async () => {
  for (const [to, why, told] of [['/blogins/x', 'refused (403)', ''], ['/account/x', 'asks for a login (401)', '. It asks for a login'], ['/blogins/x', 'shows a bot check (403)', '. It shows a bot check']]) { const h = await kept(home(), [['/to', no(`sends the reader on to ${a}${to}, which ${why} in the last 15 minutes, and that is not asked again`)]]); for (const [u, ...x] of [['/to'], ['/to', '--fresh', '--json'], ...(/bot/.test(why) ? [] : [['/a'], ['/a']])]) { const r = await peep(h, u, Q, ...x, ...N); expect([u, x, r.exit, r.out.includes(`${LEFT}${told}`), r.out.includes(to), /login/.test(r.out), /bot check/.test(r.out)]).toEqual([u, x, 2, true, false, told.includes('login'), told.includes('bot')]); if (u === '/to') expect(r.asked).toEqual([]); } }
});

test('a list that an older version began tells its answers without that address', async () => {
  const list = dir + '/old-list', book = dir + '/old-book', h = await kept(home(), [['/b', good({ barred: { why: exact(), status: 403, own: true } })]]); writeFileSync(list, a + '/b\n'); await peep(h, '--list', list, Q, '--json', '--checkpoint', book);
  const was = readFileSync(book, 'utf8'); expect(was).toContain('refused_since'); writeFileSync(book, was.replaceAll(exact(), cut()).replace(/,"own":true|"own":true,/g, '')); const r = await peep(h, '--list', list, Q, '--json', '--checkpoint', book); expect([r.exit, r.asked, r.out.includes('21:40'), r.out.includes(LEFT)]).toEqual([0, [], true, true]); clean(r);
});

describe('what this version noted', () => {
  test('is told to its last slash, in every way of asking', async () => {
    const h = home(); expect((await peep(h, '/no//x/', Q, ...N)).exit).toBe(2); expect((await peep(h, '/to', Q, ...N)).out).toContain(exact()); const r = await peep(h, '/a', Q, ...N); expect([r.exit, r.asked]).toEqual([2, ['/a']]); expect(r.out).toContain(`on to ${a}/to, which ${exact()}`);
    // with a page of this version or an older one, under the address alone or for one way of asking
    const own = () => ({ why: exact(), status: 403, own: true }); for (const p of [good({ own: true, barred: own() }), good({ barred: own() })]) for (const how of [undefined, { how: 'lang=cs' }]) { const t = await kept(home(), [['/b', p, how]]); for (const x of [['--json'], ['--fresh'], ['--cache', 'no'], ['--cache', 'only', '--json']]) { const r = await peep(home(t), '/b', Q, ...x, ...(how ? ['--lang', 'cs'] : [])); expect([x, r.asked, r.out.includes(exact()), r.out.includes(LEFT)]).toEqual([x, [], true, false]); } }
    const f = await peep(h, '/ok', Q, ...N); expect([f.exit, f.asked]).toEqual([0, ['/ok', '/fine']]);
  });
  test('says nothing of an older refusal beside it', async () => { const t = await kept(home(), [['/b', good({ own: true, barred: { why: cut(), status: 403 } })]]); for (const x of [['--json'], ['--fresh'], ['--cache', 'no']]) { const r = await peep(home(t), '/b', Q, ...x); expect([x, r.asked, r.out.includes(LEFT)]).toEqual([x, [], true]); clean(r); } });
  test('keeps who wrote it wherever a refusal is taken out of its copy', () => {
    const c = { status: 200, via: 'request', at: 1, since: 2, body: 'x', barred: { why: exact(), status: 403, own: true } }; expect(frank(c)).toBe(c); expect(afterwards(c)).toEqual({ at: 2, status: 403, type: 'text', via: 'request', refused: exact(), own: true, body: '', saved: true }); const o = frank({ ...c, own: true, barred: { why: cut(), status: 403 } }); expect(o.barred).toEqual({ why: UNSAID, status: 403 }); expect(frank(afterwards(o)).refused).toBe(UNSAID); expect(heldBack(a + '/a', afterwards(o))).not.toMatch(SHORT());
    // what others go by is still in it, also when it is told once more, by a page that leads there or by this same version later
    const LAST = ' in the last 15 minutes, and that is not asked again', forms = old => { const f = frank({ refused: old }); return [f.refused, frank(f).refused, frank({ barred: { why: old } }).barred.why, frank({ barred: { why: f.refused } }).barred.why, heldBack(a + '/a', f)]; };
    for (const about of ['asks for a login', 'shows a bot check']) for (const old of [`sends the reader on to ${a}/no/x, which ${about}${LAST}`, `sends the reader on to ${a}/no/x, which ${about} (403)${LAST}`, `sends the reader on to ${a}/to, which sends the reader on to ${a}/no/x, which ${about} (401)${LAST}${LAST}`]) for (const said of forms(old)) { expect(said).toContain(`left out. It ${about}`); expect(said).not.toMatch(SHORT()); expect(wide(403, said)).toBe(about === 'shows a bot check'); }
    // a word in an address is no reason, not even the whole sentence: the older version wrote a path decoded
    const refused = `refused (403)${LAST}`; for (const x of ['blogins/x', 'login', 'bot check', `x, which asks for a login (401)${LAST}`, `x, which shows a bot check${LAST}/y`]) for (const old of [`sends the reader on to ${a}/${x}, which ${refused}`, `sends the reader on to ${a}/to, which sends the reader on to ${a}/${x}, which ${refused}${LAST}`, `sends the reader on to another site, ${a}/${x}, and is not followed there`, `sends the reader on to ${a}/${x}, an address that may change something, and is not followed there`, `sends the reader on to ${a}/to, which sends the reader on to another site, ${a}/${x}, and is not followed there${LAST}`]) for (const said of forms(old)) { expect(said).toContain(LEFT); expect(said).not.toMatch(/log-?in|bot check|asks for/); expect(wide(403, said)).toBe(false); }
    for (const why of ['refused (403)', 'asks for a login', 'shows a bot check']) expect(frank({ refused: why }).refused).toBe(why);
  });
});

describe.skipIf(!CHROME || !CLOSED)('in the browser', () => {
  test('a redirect that leads there says the same, and what this version noted there stays exact', async () => {
    const h = await older(); try { const r = await visit(h, '/a', Q, '--browser', 'always'); expect([r.exit, r.asked]).toEqual([2, ['/a']]); expect(r.out).toContain(LEFT); clean(r); expect((await visit(h, '/a', Q, '--json')).asked).toEqual([]); } finally { await visit(h, '--stop'); }
    // all of it by this version: the good page, the script that leads on, and every way of asking after that
    const g = home(); try { await visit(g, '/no//x/', Q, ...N); await visit(g, '/b', Q); const b = await visit(g, '/b', Q, '--browser', 'always'); expect([b.exit, b.asked]).toEqual([2, ['/b']]); expect(b.out).toContain(exact()); for (const [x, exit] of [[['--json'], 0], [['--fresh'], 2], [['--cache', 'no'], 2], [['--cache', 'only', '--json'], 0]]) { const w = await visit(g, '/b', Q, ...x); expect([x, w.exit, w.asked, w.out.includes(exact()), w.out.includes(LEFT)]).toEqual([x, exit, [], true, false]); } } finally { await visit(g, '--stop'); }
  });
});
