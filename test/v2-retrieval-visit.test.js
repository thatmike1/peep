// the page the server sent in a visit goes along to the browser as the very same object, so nothing is asked twice. it never crosses
// from one visit to another, and a visit that starts in the browser has none
import { test, expect } from 'bun:test';
import { stem } from '../src/lex.js';
const ROOT = import.meta.dir + '/..';
const code = `import { mock } from 'bun:test'; const R = ${JSON.stringify(ROOT + '/src/')}, sent = new Map(), seen = [];
const SHELL = '<title>App</title><h1>App</h1><div id=app></div><script src=/a.js></script>', wait = ms => new Promise(r => setTimeout(r, ms));
mock.module(R + 'get.js', () => ({ saved: () => null, save() {}, plain: async u => { const p = { status: 200, type: 'html', body: SHELL, via: 'request', url: u }; sent.set(p, u); await wait(/slow/.test(u) ? 40 : 5); return p; }, browser: async (u, o) => { seen.push([u.split('/').at(-1), !!o && 'first' in o, o?.first ? sent.get(o.first)?.split('/').at(-1) ?? 'a copy' : null, o ? Object.keys(o).filter(k => k !== 'first') : []]); return { status: 200, type: 'html', via: 'browser', url: u, body: '<title>App</title><h1>App</h1><p>Lockers cost $4 a day, and the desk opens at nine.</p>' }; }, sites: () => ({}), learn() {}, stop() {}, textOf: String }));
const { read } = await import(R + 'reader.js'), ask = (u, more = {}) => read({ url: 'https://a.example/' + u, question: 'How much does a locker cost?', ...more });
const out = JSON.parse(process.env.CASE) === 'together' ? await Promise.all([ask('slow'), ask('fast')]) : [await ask('one'), await ask('two', { browser: 'always' }), await ask('three', { lang: 'cs' })];
console.log(JSON.stringify({ exits: out.map(r => r.exit), text: out.map(r => r.text + JSON.stringify(r.data)), seen }));`;
async function run(what) { const c = Bun.spawn([process.execPath, '-e', code], { env: { ...process.env, WEB_READER_NO_MODEL: '1', CASE: JSON.stringify(what) }, stdout: 'pipe', stderr: 'pipe' }), t = await new Response(c.stdout).text(); if (!t) throw Error(await new Response(c.stderr).text()); return JSON.parse(t); }
test('the browser gets the response of this visit, and none where nothing was asked before it', async () => {
  const { exits, seen, text } = await run('one by one'); expect(exits).toEqual([0, 0, 0]);
  expect(seen).toEqual([['one', true, 'one', []], ['two', false, null, ['forced']], ['three', true, 'three', ['lang']]]);
  for (const t of text) expect(t).not.toContain('"first"');
});
test('two visits at once keep to their own response', async () => { const { seen } = await run('together'); expect(seen.sort()).toEqual([['fast', true, 'fast', []], ['slow', true, 'slow', []]]); });
test('a word that every object carries as a name is a word', () => { for (const w of ['constructor', 'Constructor', '__proto__', 'toString']) expect(typeof stem(w)).toBe('string'); });
