// what --more owes to the one who asks for it: all that a search with more room finds, each line under the part of the question it is for, and the truth
// about what is still not printed. every page here is invented, is read from a file, and nothing is asked for
import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from 'bun:test';
import { mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { read } from '../src/reader.js';
import { pageFrom } from '../src/file.js';
import { further } from '../src/further.js';
import { fromHtml } from '../src/page.js';
setDefaultTimeout(60e3);
const ROOT = import.meta.dir + '/..', PAGE = (title, body) => `<!doctype html><html><head><title>${title}</title></head><body><main>${body}</main></body></html>`, fill = (n, f) => Array.from({ length: n }, (_, i) => f(i)), talk = i => `Visitor ${i} walked along the lake and wrote down which birds were seen there.`, P = L => L.map(t => `<p>${t}</p>`).join('');
const FEE = 'Every participant also pays a compulsory 35 crown insurance fee.', PORTS = ['North', 'South', 'East', 'West', 'Upper', 'Lower', 'Old', 'New', 'Birch'], COST = { New: 12, Birch: 55 };
const PAGES = {
  long: PAGE('Rowing school', `<h1>Rowing school</h1><h2>Course fee</h2><p>The beginner course costs 90 crowns.</p><p>${[...fill(48, i => `The course of day ${i} meets at the boat house and nobody has to bring an oar.`), FEE].join(' ')}</p>`),
  under: PAGE('Lamps', `<h1>Lamps</h1><h2>Blue lamp price</h2><p>See the table.</p><h3>Birds</h3>${P(fill(200, talk))}`), little: PAGE('Lamps', `<h1>Lamps</h1><h2>Blue lamp price</h2><p>See the table.</p><h2>Birds</h2>${P(fill(60, talk))}`), veiled: PAGE('Lamps', `<h1>Lamps</h1><h2>Blue lamp price</h2><p>See the table.</p><div style="display:none"><p>The table is on the pier.</p></div><h2>Birds</h2>${P(fill(60, talk))}`),
  ports: PAGE('Rowing', `<h1>Rowing</h1><h2>Harbours</h2>${P(PORTS.map((x, i) => `Rowing boat hire at the ${x} harbour costs ${COST[x] || 40 + i} crowns an hour. ${fill(5, k => talk(i * 5 + k)).join(' ')}`))}<h2>Winter</h2>${P(fill(50, talk))}`),
  two: PAGE('Rowing school', `<h1>Rowing school</h1><h2>Course fee</h2><p>The beginner course costs 90 crowns.</p><p>Children pay half.</p>${P(fill(12, talk))}<h2>Cancellation</h2><p>A booking can be cancelled until 14 days before the start.</p><p>After that the whole fee is kept.</p>`) };
const FEE_Q = 'How much does the beginner course cost per week?', PORT_Q = 'How much does rowing boat hire cost at the Birch harbour in winter, and where is it cheaper?', TWO_Q = 'How much does the beginner course cost, and until when can a booking be cancelled?', LAMP_Q = 'What is the blue lamp price?';
let dir, n = 0; beforeAll(() => { dir = mkdtempSync(tmpdir() + '/peep-keep-'); for (const k in PAGES) writeFileSync(`${dir}/${k}.html`, PAGES[k]); }); afterAll(() => rmSync(dir, { recursive: true, force: true }));
const spawn = async (file, args, input) => { const p = Bun.spawn([process.execPath, ROOT + file, ...args], { env: { ...process.env, WEB_READER_HOME: `${dir}/h${n++}`, WEB_READER_NO_MODEL: '1' }, stdin: input ? new Blob([input]) : 'ignore', stdout: 'pipe', stderr: 'pipe' }), out = await new Response(p.stdout).text(); return { exit: await p.exited, out }; };
const cli = (page, ...args) => spawn('/read.js', ['--file', `${dir}/${page}.html`, ...args]), json = async (page, ...args) => JSON.parse((await cli(page, ...args, '--json')).out), lines = p => p.passages.flatMap(g => g.lines), inCode = async (page, given) => read(given, { all: true, plainNames: true, file: await pageFrom(`${dir}/${page}.html`, {}) });

describe('what a wider search finds is all there', () => {
  test('a sentence out of a long paragraph, as it was cut, and what is left is named with a call for it', async () => {
    const r = await cli('long', FEE_Q, '--more'); expect(r.exit).toBe(0); expect(r.out).toContain('The beginner course costs 90 crowns.'); expect(r.out).toContain('… ' + FEE); expect(r.out).not.toContain('nothing more'); const [, id, size] = /more stands in this section: --section (\S+) \(Course fee, ([\d,]+) characters\)/.exec(r.out) || []; expect(id, r.out).toBeTruthy();
    const N = +size.replace(/,/g, ''), all = await cli('long', '--section', id, '--limit', String(N)); expect(all.exit).toBe(0); expect(all.out).toContain('course of day 47 '); expect((await cli('long', '--section', id, '--limit', String(N - 1))).exit).toBe(3);
    const d = await json('long', FEE_Q, '--more'), l = d.parts.flatMap(lines).find(l => l.text.includes(FEE)); expect([d.status, l.cut, l.role]).toEqual(['answered', true, 'context']); expect(d.notes.some(x => x.includes('more stands in this section'))).toBe(true);
  });
  test('every match, also the last and cheapest one', async () => { const r = await cli('ports', PORT_Q, '--more'), d = await json('ports', PORT_Q, '--more'), t = d.parts.flatMap(lines).map(l => l.text).join('\n'); for (const x of PORTS) for (const s of [r.out, t]) expect(s).toContain(`at the ${x} harbour costs ${COST[x] || 40 + PORTS.indexOf(x)} crowns`); });
  test('under --max as many as fit, that the rest does not is told', async () => {
    for (const max of [300, 700, 1500]) { const r = await cli('ports', PORT_Q, '--more', '--max', String(max)), text = r.out.split('\n').slice(1).filter(l => l && !/^(?:\[|#|…$)/.test(l)).join(''); expect(text.length).toBeLessThanOrEqual(max); expect(text).toContain('Birch harbour costs 55'); expect(r.out).not.toContain('nothing more'); }
    const w = { exit: 3, units: [{ passages: [{ id: 3, place: [], lines: [4, 5].map(id => ({ id, role: 'answer', text: '', cut: false })) }] }] }, d0 = fromHtml(PAGE('A', `<h1>A</h1><h2>B</h2><p>One.</p><h2>C</h2>${P([talk(1), talk(2)])}`), 'http://a.invalid/'), d = { ...d0, page: d0.blocks.map((b, id) => ({ ...b, id })) }, r = further(d, { exit: 3, text: 'One.', units: [{ passages: [{ id: 2, place: [], lines: [{ id: 2, role: 'answer', text: 'One.', cut: false }] }] }] }, { print: (d, B, L) => [...L.values()].join('\n'), wider: w, max: 100 }); expect(r.beyond.missed).toBe(true);
  });
  test('two cuts of one paragraph become one, in the order of the text', () => {
    const b = 'First come the birds. Then the boats go out. Last the lamps are lit.', d0 = fromHtml(PAGE('A', `<h1>A</h1><p>${b}</p>`), 'http://a.invalid/'), d = { ...d0, page: d0.blocks.map((b, id) => ({ ...b, id })) }, of = text => [{ passages: [{ id: 1, place: ['A'], lines: [{ id: 1, role: 'answer', text, cut: true }] }] }], print = (d, B, L) => [...L.values()].join('\n');
    const r = further(d, { exit: 0, text: '… Last the lamps are lit.', units: of('… Last the lamps are lit.') }, { print, wider: { exit: 0, units: of('First come the birds. …') }, max: 60 }); expect(r.text).toBe('First come the birds. … Last the lamps are lit.'); expect(r.units[0].passages[0].lines[0]).toMatchObject({ text: r.text, cut: true, role: 'answer' });
  });
});
test('a cut line that is made whole is not printed twice, also in a reply with a layout of its own', () => {
  const d0 = fromHtml(PAGE('A', '<h1>A</h1><p>First come the birds. Then the boats go out.</p><p>Last the lamps are lit.</p>'), 'http://a.invalid/'), d = { ...d0, page: d0.blocks.map((b, id) => ({ ...b, id })) }, r = further(d, { exit: 3, text: 'By day:\nFirst come the birds. …\n[PARTIAL: cut]', units: [{ passages: [{ id: 1, place: ['A'], lines: [{ id: 1, role: 'answer', text: 'First come the birds. …', cut: true }] }] }] }, { print: (d, B, L) => '\n' + [...L.values()].join('\n') });
  expect(r.text).toBe('By day:\nFirst come the birds. Then the boats go out.\nLast the lamps are lit.\n[PARTIAL: cut]');
});
test('two cuts of one line for two parts are one line', async () => {
  const f = `${dir}/cuts.html`; writeFileSync(f, PAGE('Rowing school', `<h1>Rowing school</h1><h2>Course fee</h2><p>${fill(7, talk).join(' ')} Boats with a list price of more than 90,000 crowns pay an extra 460 crowns a year. ${fill(6, i => talk(i + 8)).join(' ')}</p><p>Every guest also pays a compulsory 35 crown harbour fee.</p><p>Electric boats do not pay the extra sum.</p><p>On Sundays students pay 70 crowns more at the ferry.</p>`));
  for (const max of [undefined, 645]) { const r = await inCode('cuts', { question: 'How much is the 6 month payment for an electric boat, and does a hybrid boat pay it too?', more: true, max }); expect(r.text.split('an extra 460 crowns').length, r.text).toBe(2); if (max) expect(r.text.split('\n').slice(1).filter(l => l && !/^(?:\[|#|…$)/.test(l)).join('').length).toBeLessThanOrEqual(max); }
});
describe('nothing more is said only where it is so', () => {
  test('not where subsections hold text: they are read on into, and that the rest does not is told', async () => { const a = await cli('under', LAMP_Q), b = await cli('under', LAMP_Q, '--more'); expect(a.out).toMatch(/has [\d,]+ characters\]/); expect(b.exit).toBe(3); expect(b.out).toContain('Visitor 0 '); expect(b.out).not.toContain('nothing more'); expect(b.out).toMatch(/more stands in this section: --section \S+ \(Blue lamp price, [\d,]+ characters\), in place of the question and --more\]/); });
  test('where the section is over', async () => { const r = await cli('little', LAMP_Q, '--more'); expect(r.out).toContain('; nothing more stands in those sections]'); });
  test('where only hidden text is left, that is said, with the view that prints it', async () => { const r = await cli('veiled', LAMP_Q, '--more'); expect(r.out).not.toContain('nothing more'); if (!r.out.includes('[hidden] The table')) { expect(r.out).toContain('text that is hidden on the page is left in those sections, --rest prints it'); expect((await cli('veiled', '--rest')).out).toContain('The table is on the pier.'); } });
});
describe('as data and from code', () => {
  test('a condition stays under the part of the question it is for', async () => { const d = await json('two', TWO_Q, '--more'), at = t => d.parts.map(p => lines(p).some(l => l.text === t)); expect(at('After that the whole fee is kept.')).toEqual([false, true]); expect(at('Children pay half.')).toEqual([true, false]); });
  test('no hint has dashes there, on a sure answer either', async () => { for (const [page, question] of [['long', FEE_Q], ['little', LAMP_Q], ['under', LAMP_Q], ['veiled', LAMP_Q], ['two', TWO_Q]]) { const r = await inCode(page, { question, more: true }); expect(r.text).not.toMatch(/--[a-z]/); for (const x of r.data.notes) expect(x).not.toMatch(/--[a-z]/); } expect((await inCode('long', { question: FEE_Q, more: true })).text).toMatch(/more stands in this section: section \S+ \(/); });
});
test('the server says the same as the command line', async () => {
  const web = Bun.serve({ port: 0, hostname: '127.0.0.1', fetch: r => new Response(PAGES[new URL(r.url).pathname.slice(1)], { headers: { 'content-type': 'text/html' } }) }), call = (id, page, question) => JSON.stringify({ jsonrpc: '2.0', id, method: 'tools/call', params: { name: 'read_page', arguments: { url: `http://127.0.0.1:${web.port}/${page}`, question, more: true } } });
  const r = await spawn('/mcp.js', ['--allow-local'], [JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'x', version: '1' } } }), call(2, 'long', FEE_Q), call(3, 'under', LAMP_Q), call(4, 'two', TWO_Q)].join('\n') + '\n'), of = id => r.out.trim().split('\n').map(l => JSON.parse(l)).find(m => m.id === id).result, text = id => of(id).content.map(c => c.text).join('\n'); web.stop(true);
  expect(text(2)).toContain(FEE); for (const id of [2, 3]) { expect(text(id)).toMatch(/more stands in this section: section \S+ \(/); expect(text(id)).not.toContain('nothing more'); } expect(of(4).structuredContent.parts.map(p => lines(p).some(l => l.text === 'After that the whole fee is kept.'))).toEqual([false, true]);
});
test('an address with a space in it is an address, a question is not', async () => {
  for (const view of [['--text'], ['--outline'], ['--find', 'fee']]) { const r = await spawn('/read.js', ['http://harbour.invalid/summer fees', ...view, '--cache', 'only']); expect([view[0], r.exit === 64, r.out.includes('goes with the address')], r.out).toEqual([view[0], false, false]); }
  for (const a of [['What does it cost?', '--text'], ['What does it cost?', '--section', 'ab3de:4']]) { const r = await spawn('/read.js', a); expect([r.exit, r.out.includes('goes with the address of the page')]).toEqual([64, true]); }
});
