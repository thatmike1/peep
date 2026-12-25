// a link id opens a page to read. a link that does something by itself, by its address or by what it says, is not opened from an id
import { test, expect } from 'bun:test';
const ROOT = import.meta.dir + '/..', LINKS = [['/basket/confirm', 'Place order'], ['/r/104/go', 'Book now'], ['/groups/7/out', 'Leave group'], ['/mail/u7', 'Unsubscribe immediately'], ['/account/key', 'Reset password'], ['/guide/ordering', 'How ordering works'], ['/guide/password', 'A guide to resetting a password']];
const HOME = `<title>Yard</title><main><h1>Yard</h1><p>Everything about the yard, its opening hours and its people stands on the pages below, one page for each question.</p><ul>${LINKS.map(([a, t]) => `<li><a href="${a}">${t}</a></li>`).join('')}</ul></main>`, GUIDE = '<title>Guide</title><main><h1>Guide</h1><p>An order is placed at the desk, and the desk opens at nine every morning of the week.</p></main>';
const code = `import { mock } from 'bun:test'; const R = ${JSON.stringify(ROOT + '/src/')}, asked = [], store = new Map();
const page = u => (asked.push(new URL(u).pathname), { status: 200, type: 'html', body: new URL(u).pathname === '/' ? ${JSON.stringify(HOME)} : ${JSON.stringify(GUIDE)}, via: 'request', url: u });
mock.module(R + 'get.js', () => ({ saved: u => store.has(u) ? { at: Date.now(), ...store.get(u) } : null, save: (u, p) => store.set(u, p), plain: async u => page(u), browser: async u => page(u), sites: () => ({}), learn() {}, stop() {}, clear() {}, textOf: String }));
const { read } = await import(R + 'reader.js'), say = async o => { const r = await read({ url: 'https://yard.example/', ...o }); return { exit: r.exit, text: r.text, data: r.data }; };
const list = await say({ view: 'links' }), ids = Object.fromEntries((list.data.links || []).map(l => [l.text || l.label, l.id])), out = {}; for (const [t, id] of Object.entries(ids)) out[t] = await say({ follow: id }); console.log(JSON.stringify({ list, out, asked }));`;
test('an action is not opened from a link id, and a guide about one is', async () => {
  const c = Bun.spawn([process.execPath, '-e', code], { env: { ...process.env, WEB_READER_NO_MODEL: '1' }, stdout: 'pipe', stderr: 'pipe' }), t = await new Response(c.stdout).text(); if (!t) throw Error(await new Response(c.stderr).text()); const { list, out, asked } = JSON.parse(t);
  expect(Object.keys(out)).toEqual(LINKS.map(l => l[1])); for (const [, label] of LINKS.slice(0, 5)) { expect([label, out[label].exit]).toEqual([label, 64]); expect(out[label].text).toContain('may change something or ends a session'); }
  for (const [, label] of LINKS.slice(5)) { expect(out[label].exit).toBe(0); expect(out[label].text).toContain('An order is placed at the desk'); }
  expect(asked).toEqual(['/', '/guide/ordering', '/guide/password']);
});
