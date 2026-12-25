// what a page asked for and was not given: told where it could matter, kept out of the way where it could not, and never a reason to say
// that something is not there
import { test, expect } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { quay, ASK } from './v2-safety-site.js';
import { withheldOf, toldOf, hinges } from '../src/withheld.js';
const ROOT = import.meta.dir + '/..', PAGE = '<title>Lockers</title><main><h1>Lockers</h1><p>A locker costs $4 a day. The desk opens at nine every morning, and the last locker is handed out an hour before closing time in the evening.</p></main>';
const code = `import { mock } from 'bun:test'; const R = ${JSON.stringify(ROOT + '/src/')}, { shows, sends, steps } = JSON.parse(process.env.CASE), store = new Map(); let asked = 0;
mock.module(R + 'get.js', () => ({ saved: u => store.has(u) ? { at: Date.now(), ...store.get(u) } : null, save: (u, p) => store.set(u, p), plain: async u => (asked++, { status: 200, type: 'html', body: ${JSON.stringify(PAGE)}, via: 'request', url: u, ...sends }), browser: async u => (asked++, { status: 200, type: 'html', body: ${JSON.stringify(PAGE)}, via: 'browser', url: u, ...shows }), sites: () => ({}), learn() {}, stop() {}, clear() {}, textOf: String }));
const { read } = await import(R + 'reader.js'), out = []; for (const s of steps) { const r = await read({ url: 'https://a.example/x', browser: 'always', ...s }); out.push({ exit: r.exit, text: r.text, data: r.data }); } console.log(JSON.stringify({ out, asked, kept: [...store.values()] }));`;
async function run(shows, steps, sends = {}) { const c = Bun.spawn([process.execPath, '-e', code], { env: { ...process.env, WEB_READER_NO_MODEL: '1', CASE: JSON.stringify({ shows, sends, steps }) }, stdout: 'pipe', stderr: 'pipe' }), t = await new Response(c.stdout).text(); if (!t) throw Error(await new Response(c.stderr).text()); return JSON.parse(t); }
const FEED = { what: 'send', count: 2, address: 'https://api.a.example/feed?key=SECRET#x', content: true }, PING = { what: 'send', count: 1, address: 'https://stats.example/ping?id=SECRET', content: false };
const HIT = { question: 'How much does a locker cost?' }, MISS = { question: 'Who is the mayor of the town?' }, ALL = { question: 'Which locker is the cheapest?' }, VIEW = { view: 'text' };

test('a request that would bring no text changes nothing but the data', async () => {
  const quiet = await run({}, [HIT, MISS, VIEW]), { out } = await run({ withheld: [PING] }, [HIT, MISS, VIEW]);
  expect(out.map(o => [o.exit, o.text.replace(/fetched [^\]]*/, '')])).toEqual(quiet.out.map(o => [o.exit, o.text.replace(/fetched [^\]]*/, '')]));
  for (const o of out) { expect(o.data.source.withheld).toEqual([{ what: 'send', count: 1, address: 'https://stats.example/ping', content: false }]); expect(JSON.stringify(o)).not.toContain('SECRET'); }
  for (const o of quiet.out) expect('withheld' in o.data.source).toBe(false);
});
test('where text is missing an answer stays, an absence is none, and a view is a part', async () => {
  const { out: [hit, miss, view] } = await run({ withheld: [FEED] }, [HIT, MISS, VIEW]);
  expect(hit.exit).toBe(0); expect(hit.text).toContain('A locker costs $4 a day'); expect(hit.text).toContain('2 requests of this page would have sent something, and were not made (api.a.example/feed)');
  expect(miss.exit).toBe(3); expect(miss.text).toStartWith('[PARTIAL: what was read does not answer'); expect(miss.data.status).toBe('partial');
  expect(view.exit).toBe(3); expect(view.text).toContain('A locker costs'); expect(view.text).toContain('were not made'); for (const o of [hit, miss, view]) expect(JSON.stringify(o)).not.toContain('SECRET');
});
test('a question that one more line could turn around is not settled', async () => { const { out: [o] } = await run({ withheld: [FEED] }, [ALL]); expect(o.exit).toBe(3); expect(o.text).toMatch(/UNCERTAIN|PARTIAL/); });
test('nothing left to read is no page', async () => { const { out } = await run({ withheld: [{ ...FEED, what: 'form', count: 1 }], body: '<title>App</title><div id=app></div>' }, [HIT, VIEW]); for (const o of out) { expect(o.exit).toBe(2); expect(o.text).toStartWith('NO PAGE'); expect(o.text).not.toContain('SECRET'); } });
test('told once, and older copies are told as they were', async () => {
  const old = await run({ deeds: ['https://a.example/logout'], held: true }, [MISS]), now = await run({ deeds: ['https://a.example/logout'], held: true, withheld: [{ what: 'form', count: 1, address: 'https://a.example/go', content: true }] }, [MISS]);
  const n = t => t.split('that was not done').length - 1; expect(n(old.out[0].text)).toBeGreaterThan(0); expect(old.out[0].exit).toBe(3); expect(n(now.out[0].text)).toBe(1); expect(now.out[0].exit).toBe(3);
});
test('an address that may act is no page, and no refusal of the site', async () => {
  const no = { status: 0, error: 'was not opened: the address may change something', body: '', passing: true, declined: 'action' }, { out, asked, kept } = await run(no, [{ ...HIT, browser: 'auto' }, { ...HIT, browser: 'auto' }], no);
  for (const o of out) { expect(o.exit).toBe(2); expect(o.text).toContain('may change something'); expect(o.text).not.toMatch(/again|retry|later/i); } expect(kept).toEqual([]); expect(asked).toBe(2);
});
test('an entry that makes no sense is no trouble', () => {
  expect(withheldOf({})).toEqual([]); expect(withheldOf({ withheld: 'x' })).toEqual([]); expect(withheldOf({ withheld: [null, { what: 'constructor', count: -1, address: 'javascript:alert(1)', content: 'yes' }] })).toEqual([{ what: 'other', count: 1, address: '', content: false }, { what: 'other', count: 1, address: '', content: false }]);
  expect(withheldOf({ withheld: Array(20).fill(FEED) }).length).toBe(8); expect(toldOf([])).toBe(''); expect(withheldOf({ withheld: [{ ...FEED, address: 'wss://u:p@a.example/live?t=1' }] })[0].address).toBe('wss://a.example/live');
  expect(['What is the latest version?', 'Which plans are there?', 'Which one is cheapest?'].every(hinges)).toBe(true); expect(hinges('How much does a locker cost?')).toBe(false);
});
// the real browser on the invented site of the safety tests: two pages that show nothing before something was sent
const CHROME = ['google-chrome-stable', 'google-chrome', 'chromium', 'chromium-browser'].some(c => Bun.which(c));
test.skipIf(!CHROME)('a page that stays empty without sending says that this is why', async () => {
  const site = quay(); await site.ready; const home = mkdtempSync(tmpdir() + '/told-'), env = { ...process.env, WEB_READER_HOME: home, WEB_READER_NO_MODEL: '1' }, call = async (...a) => { const c = Bun.spawn([process.execPath, ROOT + '/read.js', ...a], { env, stdout: 'pipe', stderr: 'ignore' }); return { text: await new Response(c.stdout).text(), exit: await c.exited }; };
  try { for (const [page, why] of [['graph', /would have sent something, and was not made \(localhost:\d+\/graphql\)/], ['live', /a live connection of this page was not opened \(localhost:\d+\/live\)/]]) for (const a of [[ASK], ['--text']]) { const r = await call(`${site.base}/read/${page}`, ...a); expect([page, a[0], r.exit]).toEqual([page, a[0], 2]); expect(r.text).toMatch(/^NO PAGE: /); expect(r.text).toMatch(why); expect(r.text).not.toContain('NOT FOUND'); } expect(site.deeds()).toEqual([]); }
  finally { await call('--stop'); site.stop(); rmSync(home, { recursive: true, force: true }); }
}, 60000);
