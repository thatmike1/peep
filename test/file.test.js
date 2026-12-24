// a page from this machine: the same answers and views, and not one request, whatever the page holds.
import { test, expect, beforeAll, afterAll, setDefaultTimeout } from 'bun:test';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, existsSync, readdirSync, symlinkSync } from 'fs';
import { tmpdir } from 'os';
const ROOT = import.meta.dir + '/..', dir = mkdtempSync(tmpdir() + '/web-reader-fi-'), at = n => `${dir}/${n}`; let server, asked = 0; setDefaultTimeout(30e3);
beforeAll(() => { server = Bun.serve({ port: 0, fetch: () => { asked++; return new Response('<p>fetched</p>', { headers: { 'content-type': 'text/html' } }); } }); const u = `http://localhost:${server.port}`;
  writeFileSync(at('page.html'), `<!doctype html><title>Mill</title><link rel=stylesheet href="${u}/a.css"><script src="${u}/a.js"></script><h1>Mill</h1><p>See <a href="/more">more</a> or <a href="#fees">fees</a>. <img src="${u}/i.png" alt="The wheel of the mill turns in May."></p><h2 id=fees>Fees</h2><p>A tour costs 7 euros.</p><h2>Hours</h2><p>Open from 9:00 to 17:00.</p>`);
  writeFileSync(at('shell.html'), `<!doctype html><title>App</title><div id=root></div><script src="${u}/app.js"></script>`); writeFileSync(at('notes.md'), '# Notes\n\n## Fees\n\nA tour costs 7 euros.\n'); writeFileSync(at('cz.html'), Buffer.concat([Buffer.from('<meta charset=windows-1250><h1>Ml'), Buffer.from([0xfd]), Buffer.from('n</h1><p>Vstup 70 K'), Buffer.from([0xe8]), Buffer.from('.</p>')])); writeFileSync(at('empty'), ''); writeFileSync(at('binary'), Buffer.from([1, 0, 2, 0, 3])); mkdirSync(at('folder')); });
afterAll(() => { server.stop(true); rmSync(dir, { recursive: true, force: true }); });
async function read(args, input) { const c = Bun.spawn([process.execPath, ROOT + '/read.js', ...args], { env: { ...process.env, WEB_READER_HOME: at('home'), WEB_READER_NO_MODEL: '1' }, stdin: input === undefined ? 'ignore' : new TextEncoder().encode(input), stdout: 'pipe', stderr: 'pipe' }), out = await new Response(c.stdout).text(); return { out, exit: await c.exited, get json() { return JSON.parse(out); } }; }
const ask = 'How much does a tour cost?', html = '<h1>Mill</h1><h2>Fees</h2><p>A tour costs 7 euros.</p>';

test('a file and standard input answer like an address', async () => {
  for (const r of [await read(['--file', at('page.html'), ask]), await read([ask, '--file', at('page.html')]), await read(['--file=' + at('notes.md'), ask]), await read(['--file', '-', ask], html)]) { expect([r.exit, r.out.includes('7 euros')]).toEqual([0, true]); }
  const j = (await read(['--file', at('page.html'), ask, '--json'])).json; expect([j.status, j.source.via, j.source.http, j.source.from_copy]).toEqual(['answered', 'file', null, false]); expect((await read(['--file', at('page.html'), 'Who built the harbour?'])).exit).toBe(1); expect((await read(['--file', at('cz.html'), '--text'])).out).toContain('Vstup 70 Kč.');
});
test('every view works, and its ids hold while the content does', async () => {
  const f = ['--file', at('page.html')]; for (const v of [['--text'], ['--markdown'], ['--outline'], ['--find', '7 euros'], ['--links'], ['--media'], ['--json']]) expect([v[0], (await read([...f, ...v])).exit]).toEqual([v[0], 0]);
  const id = (await read([...f, '--outline', '--json'])).json.headings.find(h => h.text === 'Fees').id, s = await read([...f, '--section', id]); expect(s.out).toContain('7 euros'); expect(s.out).not.toContain('17:00'); expect((await read([...f, '--section', id, ask])).exit).toBe(0); expect((await read([...f, '--section', id, 'When is it open?'])).exit).toBe(3); expect((await read(['--file', at('notes.md'), '--section', id])).exit).toBe(64);
  const cut = (await read([...f, '--json', '--limit', '200'])).json; expect(cut.exit).toBe(cut.next ? 3 : 0); const l = (await read([...f, '--links', '--json'])).json.links; expect(l.map(x => x.kind)).toEqual(['none', 'here']);
});
test('nothing is fetched, run or kept', async () => { const r = await read(['--file', at('shell.html'), 'What is this?']); expect([r.exit, r.out.includes('without running anything')]).toEqual([2, true]); await read(['--file', at('page.html'), '--media']); expect(asked).toBe(0); expect(existsSync(at('home/pages')) ? readdirSync(at('home/pages')) : []).toEqual([]); });
test('what does not go together is said, and what cannot be read is no page', async () => {
  const f = ['--file', at('page.html')]; for (const a of [['https://a.example/', ask], [ask, '--fresh'], ['--follow', 'k3f9z:L1'], [ask, '--login', at('x')], ['--stop'], [], [ask, '--text']]) expect([a, (await read([...f, ...a])).exit]).toEqual([a, 64]); expect((await read(['--file'])).exit).toBe(64);
  for (const p of ['nothing-here', 'folder', 'empty', 'binary']) { const r = await read(['--file', at(p), ask]); expect([p, r.exit, r.out.startsWith('NO PAGE: ')]).toEqual([p, 2, true]); } expect((await read(['--file', '-', ask], '')).exit).toBe(2);
});
test('the import and the stdio server take no file', async () => {
  const c = Bun.spawn([process.execPath, '-e', `import { read } from ${JSON.stringify(ROOT + '/api.js')}; const r = []; for (const [u, o] of [[${JSON.stringify('file://' + at('page.html'))}, 'x y'], ['x.example', { file: ${JSON.stringify(at('page.html'))}, question: 'x y' }]]) r.push((await read(u, o)).status); console.log(r.join())`], { env: { ...process.env, WEB_READER_HOME: at('home2') }, stdout: 'pipe' }); expect((await new Response(c.stdout).text()).trim()).toBe('usage,usage');
  const m = Bun.spawn([process.execPath, ROOT + '/mcp.js', '--allow-local'], { env: { ...process.env, WEB_READER_HOME: at('home2') }, stdin: 'pipe', stdout: 'pipe' }); [{ url: 'file://' + at('page.html'), question: 'x y' }, { url: 'x.example', file: at('page.html') }].forEach((a, i) => m.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: i, method: 'tools/call', params: { name: 'read_page', arguments: a } }) + '\n')); m.stdin.end(); const out = (await new Response(m.stdout).text()).trim().split('\n').map(l => JSON.parse(l).result); expect(out.map(r => [r.isError, r.structuredContent.status])).toEqual([[true, 'usage'], [true, 'usage']]);
});
// until the fourteenth revision a second --file was wrong usage. now several files are read like several addresses
test('two files in a call are two pages, and a page with a script beside its text', async () => {
  const two = await read(['--file', at('page.html'), '--file', at('notes.md'), ask]); expect([two.exit, (two.out.match(/^== \d\/2 /gm) || []).length]).toEqual([0, 2]);
  const logs = '<title>Pool</title><h1>Pool</h1><p>A swim costs 4 euros.</p><script>console.log("ready")</script>'; expect((await read(['--file', '-', 'How much does a swim cost?'], logs)).exit).toBe(0); const none = await read(['--file', '-', 'When does the pool open?'], logs); expect([none.exit === 0, none.exit === 2]).toEqual([false, false]);
});
