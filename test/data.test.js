// json as a page: every path, name, number and gap stays what it is, and a question to it is judged like any other
import { test, expect, describe } from 'bun:test';
import { mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { read } from '../src/reader.js';
import { apart, MODES } from './apart.js';
import { jsonOf, pathOf, pick, fields, compact, step } from '../src/json.js';

const DATA = `{"product":"Kestrel","currency":"EUR","maxUploadSize":25,"unit":"MB","big":12345678901234567890,"ratio":1.50,"none":null,"blank":"","2":"two","1":"one","tags":["a","b"],
 "support":{"email":"help@kestrel.example","hours":{"monday":"9-17","sunday":null}},
 "plans":[{"name":"Basic","pricePerMonth":5,"limits":{"seats":1,"storageGb":10}},{"name":"Team","pricePerMonth":12,"limits":{"seats":10},"addons":[{"name":"Audit log","price":3}]},{"name":"Trial","pricePerMonth":0,"limits":{"seats":1,"storageGb":null}}],
 "odd key":{"a.b":true},"empty":[]}`;
const file = (body, type = 'text') => ({ file: { status: 200, type, body, via: 'file', url: 'file:///shop.json' }, all: true }), get = (o, body = DATA) => read(typeof o === 'string' ? { question: o } : o, file(body)), values = r => r.data.values.map(v => [v.path, v.value]);

test('the text is read, not rounded, sorted or merged', () => {
  const r = jsonOf(DATA).root; expect(r.e.map(([k]) => k).slice(0, 10)).toEqual(['product', 'currency', 'maxUploadSize', 'unit', 'big', 'ratio', 'none', 'blank', '2', '1']);
  expect(compact(jsonOf('{"a":1.50,"a":-0,"b":1e400,"c":"\\u00e9\\n"}').root)).toBe('{"a": 1.50, "a": -0, "b": 1e400, "c": "\\u00e9\\n"}');
  for (const s of ['{a:1}', '{"a":1,}', '[1,,2]', '{"a":01}', '{"a":"\n"}', '[note] a text', '{ body }', 'null', '"x"', '', '[1] first note\n[2] second note', '{"a":1} and more']) expect([s, jsonOf(s)]).toEqual([s, null]);
  for (const s of ['[]', '{}', '[1]', '{"a":[{}]}', '\ufeff {"a":true}']) expect([s, jsonOf(s)?.cut]).toEqual([s, false]); expect(jsonOf('{"a":1}\n{"a":2}\n').root.e.length).toBe(2);
  expect(jsonOf('['.repeat(5000) + ']'.repeat(5000))).toBe(null);
  // any piece of it is either cut or no data, and never whole
  for (let i = 1; i < DATA.length; i++) { const x = jsonOf(DATA.slice(0, i)); if (x) expect([i, x.cut]).toEqual([i, true]); }
});
test('every path the fields name leads back to what stands there', () => {
  const r = jsonOf(DATA).root, walk = (n, p, out = []) => { if (p) out.push(p); for (const [k, x] of n.e || []) walk(x, step(p, k), out); return out; };
  for (const p of walk(r, '')) expect([p, pick(r, pathOf(p)).found.map(f => f.path)]).toEqual([p, [p]]); for (const f of fields(r)) expect([f.path, pick(r, pathOf(f.path)).found.length]).toEqual([f.path, f.count]);
  for (const p of ['', 'a..b', '.a', 'a[', 'a[x]', 'a]b', 'a.', '[1', 'a["b]']) expect([p, pathOf(p)]).toEqual([p, null]);
});
describe('one field', () => {
  test('a value, a list, a record', async () => {
    expect(values(await get({ field: 'plans[1].pricePerMonth' }))).toEqual([['plans[1].pricePerMonth', 12]]); expect(values(await get({ field: 'plans[].name' }))).toEqual([['plans[0].name', 'Basic'], ['plans[1].name', 'Team'], ['plans[2].name', 'Trial']]);
    expect(values(await get({ field: 'support' }))).toEqual([['support.email', 'help@kestrel.example'], ['support.hours', { monday: '9-17', sunday: null }]]); expect(values(await get({ field: '["odd key"]["a.b"]' }))).toEqual([['["odd key"]["a.b"]', true]]);
    const t = (await read({ field: 'ratio' }, { file: file(DATA).file })).text; expect(t.endsWith('\nratio: 1.50')).toBe(true);
  });
  test('a number that would be rounded brings its digits', async () => { const [v] = (await get({ field: 'big' })).data.values; expect([v.raw, v.type]).toEqual(['12345678901234567890', 'number']); expect((await get({ field: 'ratio' })).data.values).toEqual([{ path: 'ratio', type: 'number', value: 1.5 }]); });
  test('left out, null and empty are three things', async () => { const r = await get({ field: 'plans[].limits.storageGb' }); expect([r.exit, values(r), r.data.omitted]).toEqual([0, [['plans[0].limits.storageGb', 10], ['plans[2].limits.storageGb', null]], ['plans[1].limits.storageGb']]); expect(r.text).toContain('left out in 1 of 3 places: plans[1].limits.storageGb'); expect(values(await get({ field: 'blank' }))).toEqual([['blank', '']]); });
  test('a wrong path is not guessed at', async () => { for (const [f, has] of [['price', 'plans[].addons[].price'], ['plans[7]', 'has 3 entries'], ['plans.name', 'plans[]'], ['Product', 'product'], ['product.x', 'string'], ['empty[].x', 'empty list'], ['__proto__', 'there is no'], ['constructor', 'there is no']]) { const r = await get({ field: f }); expect([f, r.exit, r.status, r.text.startsWith('NOT FOUND: '), r.text.includes(has)], r.text).toEqual([f, 1, 'not_found', true, true]); } expect((await get({ field: 'a..b' })).exit).toBe(64); });
  test('cut lists go on, and long values are cut in the open', async () => {
    const many = JSON.stringify({ l: Array.from({ length: 200 }, (_, i) => ({ n: i })) }), all = []; let from; for (let k = 0; k < 40; k++) { const r = await read({ field: 'l[].n', limit: 400, ...(from ? { from } : {}) }, file(many)); all.push(...r.data.values.map(v => v.value)); expect(r.exit).toBe(r.data.next ? 3 : 0); if (!(from = r.data.next)) break; } expect(all).toEqual(Array.from({ length: 200 }, (_, i) => i));
    const r = await read({ field: 'x', limit: 300 }, file(JSON.stringify({ x: 'y'.repeat(5000) }))); expect([r.exit, r.data.exit, r.data.values[0].cut, r.text.length < 700]).toEqual([3, 3, true, true]);
  });
  test('html has no fields', async () => { for (const o of [{ field: 'a' }, { view: 'fields' }]) expect((await read(o, file('<h1>A</h1><p>b</p>', 'html'))).exit).toBe(64); });
});
test('every field once, with how often it stands', async () => { const f = Object.fromEntries((await get({ view: 'fields' })).data.fields.map(x => [x.path, x])); expect(f['plans[].limits.storageGb']).toEqual({ path: 'plans[].limits.storageGb', types: ['number', 'null'], count: 2, of: 3, example: '10' }); expect(f['plans[].addons']).toEqual({ path: 'plans[].addons', types: ['array'], count: 1, of: 3, size: 1 }); expect(f.plans.size).toBe(3); });
for (const mode of MODES) describe('questions, ' + mode.name, () => {
  const { read } = apart(mode), get = (o, body = DATA) => read(typeof o === 'string' ? { question: o } : o, file(body));
  test('are answered from the row and the field', async () => { for (const [q, x, has, not] of [['How much does the Team plan cost per month?', 0, 'EUR | Team | 12', 'Basic'], ['How much is the Audit log?', 0, 'Audit log | 3'], ['What is the maximum upload size?', 0, 'maxUploadSize | 25\nunit | MB'], ['What is the support email?', 0, 'help@kestrel.example'], ['What are the support hours on Monday?', 0, '9-17'], ['How much does Team cost per year?', 3, '12'], ['How much storage does Team have?', 3, 'left empty'], ['How much is the coffee?', 1, 'NOT FOUND'], ['Who is the mayor?', 1, 'NOT FOUND']]) { const r = await get(q); expect([q, r.exit, r.text.includes(has), !not || !r.text.includes(not)], r.text).toEqual([q, x, true, true]); } });
  test('markup inside a value is text', async () => { const r = await get({ view: 'text' }, '{"note":"<p hidden>5 < 6 &amp; <b>x</b></p><script>1</script>"}'); expect(r.text).toContain('<p hidden>5 < 6 &amp; <b>x</b></p><script>1</script>'); expect(r.data.source.type).toBe('json'); });
  test('the other views work, and their ids hold', async () => { const o = await get({ view: 'outline' }), id = o.data.headings.find(h => h.text === 'plans').id, s = await get({ section: id }); expect(s.text).toContain('EUR | Team | 12 | 10'); expect((await get({ question: 'How much does the Team plan cost?', section: id })).exit).toBe(0); expect((await get({ find: 'storageGb' })).exit).toBe(0); expect((await get({ view: 'markdown' })).text).toContain('| currency | name | pricePerMonth |'); });
  test('data that breaks off is never whole', async () => { const cut = DATA.slice(0, DATA.indexOf('"seats":10')); for (const o of [{ field: 'plans[].name' }, { field: 'plans[9]' }, { view: 'fields' }, { view: 'text' }, 'Who is the mayor?']) { const r = await get(o, cut); expect([o, r.exit, r.text.includes('breaks off')], r.text).toEqual([o, 3, true]); } });
});
test('data as the browser shows it is data, and a page with code on it is a page', async () => { const via = body => ({ file: { status: 200, type: 'html', via: 'browser', url: 'https://a.example/x.json', body }, all: true }), frame = s => `<html><head><meta name="color-scheme" content="light dark"></head><body><pre style="word-wrap: break-word">${s}</pre></body></html>`; const r = await read({ field: 'a' }, via(frame('{"a":"x &lt; y &amp;amp; z"}'))); expect([r.exit, r.data.values[0].value]).toEqual([0, 'x < y &amp; z']); expect((await read({ field: 'a' }, via('<h1>Docs</h1>' + frame('{"a":1}')))).exit).toBe(64); });
test('command line, import and server agree', async () => {
  const dir = mkdtempSync(tmpdir() + '/web-reader-da-'), root = import.meta.dir + '/..', server = Bun.serve({ port: 0, fetch: () => new Response(DATA, { headers: { 'content-type': 'application/json' } }) }), url = `http://localhost:${server.port}/shop.json`, env = { ...process.env, WEB_READER_HOME: dir + '/home', WEB_READER_CHROME: '/nowhere' }; try {
    const run = async (args, input) => { const c = Bun.spawn([process.execPath, ...args], { env, stdin: input ? new TextEncoder().encode(input) : 'ignore', stdout: 'pipe' }); const out = await new Response(c.stdout).text(); return { out, exit: await c.exited }; }, want = [['plans[0].name', 'Basic'], ['plans[1].name', 'Team'], ['plans[2].name', 'Trial']]; writeFileSync(dir + '/shop.json', DATA);
    for (const [a, i] of [[[url]], [['--file', dir + '/shop.json']], [['--file', '-'], DATA]]) { const r = await run([root + '/read.js', ...a, '--field', 'plans[].name', '--json'], i); expect([a, r.exit, JSON.parse(r.out).values.map(v => [v.path, v.value])]).toEqual([a, 0, want]); }
    const api = JSON.parse((await run(['-e', `import { read } from ${JSON.stringify(root + '/api.js')}; console.log(JSON.stringify(await read(${JSON.stringify(url)}, { field: 'plans[].name' })))`])).out); expect(api.values.map(v => [v.path, v.value])).toEqual(want);
    const m = JSON.parse((await run([root + '/mcp.js', '--allow-local'], JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'read_page', arguments: { url, field: 'plans[].name' } } }) + '\n')).out); expect(m.result.structuredContent.values.map(v => [v.path, v.value])).toEqual(want);
    const no = JSON.parse((await run([root + '/mcp.js', '--allow-local'], JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'read_page', arguments: { url: 'file://' + dir + '/shop.json', field: 'plans' } } }) + '\n')).out); expect(no.result.isError).toBe(true);
  } finally { server.stop(true); rmSync(dir, { recursive: true, force: true }); }
}, 30e3);
