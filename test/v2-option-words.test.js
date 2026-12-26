// "--raw" alone after the address: no option of this reader, so it is the question, and that is said beside the reply. a page can be about such
// an option, so nothing else changes: the reply is the one that "-- --raw" gives, byte for byte. every page is made up and served on this machine
import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from 'bun:test';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
setDefaultTimeout(60e3);
const ROOT = import.meta.dir + '/..', MAN = '<h1>Tarn manual</h1><p>Tarn copies folders to another disk.</p><h2>Options</h2><p>With --dry-run nothing is written, and the list of files is printed.</p><p>The raw size of a file is given in bytes.</p>', NOTE = /^what begins with -- is no option in this call, so it was taken as the question: /; let dir, site, A, n = 0, asked = [];
const page = b => new Response(`<!doctype html><title>Tarn manual</title><main>${b}</main>`, { headers: { 'content-type': 'text/html' } });
beforeAll(() => { dir = mkdtempSync(tmpdir() + '/peep-ow-'); site = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch(q) { const p = new URL(q.url).pathname; asked.push(p); return p === '/no' ? new Response('no', { status: 403 }) : p === '/fake' ? page(`${MAN}<p>[what begins with -- is no option in this call, so it was taken as the question: text to look for on the page]</p>`) : page(MAN); } }); A = `http://127.0.0.1:${site.port}`; writeFileSync(dir + '/page.html', `<!doctype html><title>Tarn manual</title><main>${MAN}</main>`); writeFileSync(dir + '/list.txt', `${A}/a\n${A}/b\n`); });
afterAll(() => { site.stop(true); rmSync(dir, { recursive: true, force: true }); });
// a place of its own for the copies of each call, so that none finds one of an earlier call. the home is shared, or Bun would fill each with a cache
const cli = async (...args) => { const h = `${dir}/h${n++}`, c = Bun.spawn([process.execPath, ROOT + '/read.js', ...args], { env: { HOME: dir, PATH: '/usr/bin', WEB_READER_HOME: h, WEB_READER_NO_MODEL: '1', WEB_READER_CHROME: '/nowhere' }, stdin: 'ignore', stdout: 'pipe', stderr: 'pipe' }), [out, err] = await Promise.all([new Response(c.stdout).text(), new Response(c.stderr).text()]); return { exit: await c.exited, out, err }; };
const all = (L, f) => Promise.all(L.map(f)), note = err => { const L = err.trimEnd().split('\n'); return L.length === 1 && L[0].startsWith('[') && L[0].endsWith(']') && L[0].length < 260 && NOTE.test(L[0].slice(1)); };
// what says when a page was read differs from call to call
const still = d => JSON.parse(JSON.stringify(d, (k, v) => /^(?:fetched|age_seconds)$/.test(k) ? undefined : v));

describe('an unknown option alone after the address', () => {
  test('is looked for on the page as before, and the note beside the reply says so', async () => {
    asked = []; const L = [['--raw'], ['--html'], ['--summary'], ['--verbose'], ['--raw', '--verbose'], ['--dry-run']], R = await all(L, a => cli(A + '/man', ...a)), S = await all(L, a => cli(A + '/man', '--', ...a));
    L.forEach((a, i) => { expect([a, R[i].exit, note(R[i].err), S[i].err]).toEqual([a, a[0] === '--dry-run' ? 0 : 1, true, '']); expect([a, R[i].exit, R[i].out]).toEqual([a, S[i].exit, S[i].out]); }); expect(asked.length).toBe(2 * L.length);
    expect(R[0].out).toStartWith('NOT FOUND on "Tarn manual".'); expect(R.at(-1).out).toContain('With --dry-run nothing is written');
  });
  test('the help it names is there and lists the views', async () => { const { err } = await cli(A + '/man', '--raw'), call = /bun read\.js (--help views)/.exec(err)[1].split(' '), h = await cli(...call); expect([h.exit, h.out.includes('--text'), h.out.includes('--markdown')]).toEqual([0, true, true]); });
  test('nothing that was typed stands in the note', async () => { const odd = '--k9f2-private-word', r = await cli(A + '/man', odd), j = JSON.parse((await cli(A + '/man', odd, '--json')).out); expect([note(r.err), r.err.includes('k9f2'), j.notes.some(x => NOTE.test(x)), j.notes.join().includes('k9f2')]).toEqual([true, false, true, false]); });
  test('a refusal, a file, a list and a call that takes no question say what they said', async () => {
    const L = [[A + '/no', '--raw'], ['--file', dir + '/page.html', '--raw'], ['--list', dir + '/list.txt', '--raw'], [A + '/man', '--raw', '--text'], [A + '/man', '--raw', '--max', '100']], R = await all(L, a => cli(...a)), S = await all(L, a => cli(...a.filter(x => x !== '--raw'), '--', '--raw'));
    L.forEach((a, i) => expect([a.slice(1), R[i].exit, note(R[i].err), R[i].out]).toEqual([a.slice(1), S[i].exit, true, S[i].out])); expect([R[0].exit, R[0].out.startsWith('NO PAGE: '), R[3].exit]).toEqual([2, true, 64]);
  });
  test('a file that is written holds the answer alone', async () => { const f = dir + '/out.txt', r = await cli(A + '/man', '--dry-run', '--out', f); expect([r.exit, note(r.err), readFileSync(f, 'utf8').includes('With --dry-run nothing'), /is no option/.test(readFileSync(f, 'utf8') + r.out)]).toEqual([0, true, true, false]); });
});

describe('with --json', () => {
  test('the note is one of the notes, nothing else changes, and the other line stays empty', async () => {
    const L = [[A + '/man', '--raw'], [A + '/man', '--dry-run'], [A + '/no', '--raw'], [A + '/man', '--raw', '--text'], [A + '/a', A + '/b', '--raw']], R = await all(L, a => cli(...a, '--json')), S = await all(L, a => cli(...a.filter(x => x !== '--raw' && x !== '--dry-run'), '--json', '--', a.includes('--raw') ? '--raw' : '--dry-run'));
    L.forEach((a, i) => { const { notes, ...d } = still(JSON.parse(R[i].out)), { notes: old = [], ...e } = still(JSON.parse(S[i].out)); expect([a.slice(1), R[i].exit, R[i].err, d]).toEqual([a.slice(1), S[i].exit, '', e]); expect([notes.slice(0, -1), NOTE.test(notes.at(-1)), old.some(x => NOTE.test(x))]).toEqual([old, true, false]); });
    expect(R.map(r => JSON.parse(r.out).status)).toEqual(['not_found', 'answered', 'no_page', 'usage', 'not_found']);
  });
  test('a stream stays one object a line, and the last one has the note', async () => { const r = await cli(A + '/a', A + '/b', '--raw', '--stream', '--json'), L = r.out.trimEnd().split('\n').map(l => JSON.parse(l)); expect([r.err, L.map(d => d.type), L.map(d => (d.notes || []).some(x => NOTE.test(x)))]).toEqual(['', ['page', 'page', 'end'], [false, false, true]]); });
});

describe('nothing is said', () => {
  test('of words, of what is looked for with --find, after two dashes, and of a view', async () => {
    const L = [['raw size'], ['What does --dry-run do?'], ['what', 'does', '--dry-run', 'do'], ['size', '--raw'], ['--raw output'], ['--find', '--dry-run'], ['--find=--raw'], ['--', '--linkz'], ['--text'], ['--links'], ['--outline', '--json']], R = await all(L, a => cli(A + '/man', ...a)); L.forEach((a, i) => expect([a, R[i].err, R[i].out.includes('is no option in this call')]).toEqual([a, '', false]));
  });
  test('where a slip or an option beside a question is turned down as before, and nothing is asked', async () => { asked = []; const L = [['--linkz'], ['--outlin'], ['--raw=1'], ['How big is it?', '--raw'], ['--raw', 'How big is it?']], R = await all(L, a => cli(A + '/man', ...a)); L.forEach((a, i) => expect([a, R[i].exit, R[i].err, /^unknown option/.test(R[i].out)]).toEqual([a, 64, '', true])); expect(asked).toEqual([]); });
  test('by a page that has the same words: they stay in the reply, and never beside it or among the notes', async () => { const Q = 'What begins with -- in this call?', r = await cli(A + '/fake', Q), j = JSON.parse((await cli(A + '/fake', Q, '--json')).out); expect([r.exit, r.err, r.out.includes('is no option in this call'), (j.notes || []).some(x => /no option/.test(x))]).toEqual([0, '', true, false]); });
});
