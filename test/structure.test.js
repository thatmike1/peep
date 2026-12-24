// what stands around a passage and has to survive: heads, empty cells, separate lists, links, and the reader's own notes apart from the text
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync, symlinkSync } from 'fs';
import { tmpdir } from 'os';
import { deflateSync } from 'zlib';
import { ways } from './ways.js';
import { guard } from '../src/view.js';
import { fromPlain } from '../src/page.js';
import { answer } from '../src/answer.js';

const T = (t, b) => `<!doctype html><html lang="en"><head><title>${t}</title></head><body><main><h1>${t}</h1>${b}</main></body></html>`, row = (tag, ...c) => `<tr>${c.map(x => `<${tag}>${x}</${tag}>`).join('')}</tr>`;
// a pdf of three pages: one of text, one that is a picture, one of text
function scan() {
  const objs = [], add = b => objs.push(Buffer.isBuffer(b) ? b : Buffer.from(b, 'latin1')), text = s => `BT /F1 12 Tf 72 720 Td (${s}) Tj ET`, img = deflateSync(Buffer.alloc(400 * 400, 255)); add('<</Type/Catalog/Pages 2 0 R>>'); add('<</Type/Pages/Count 3/Kids[4 0 R 6 0 R 9 0 R]>>'); add('<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>');
  const page = (c, res) => `<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Resources${res}/Contents ${c} 0 R>>`, stream = s => `<</Length ${s.length}>>stream\n${s}\nendstream`; add(page(5, '<</Font<</F1 3 0 R>>>>')); add(stream(text('A berth costs 40 euros a night.'))); add(page(7, '<</XObject<</I 8 0 R>>>>')); add(stream('q 612 0 0 792 0 0 cm /I Do Q'));
  add(Buffer.concat([Buffer.from(`<</Type/XObject/Subtype/Image/Width 400/Height 400/ColorSpace/DeviceGray/BitsPerComponent 8/Filter/FlateDecode/Length ${img.length}>>stream\n`), img, Buffer.from('\nendstream')])); add(page(10, '<</Font<</F1 3 0 R>>>>')); add(stream(text('Power is included in the price.')));
  const out = [Buffer.from('%PDF-1.4\n')], at = []; let n = out[0].length; objs.forEach((o, i) => { at.push(n); const b = Buffer.concat([Buffer.from(`${i + 1} 0 obj\n`), o, Buffer.from('\nendobj\n')]); out.push(b); n += b.length; }); out.push(Buffer.from(`xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${at.map(a => String(a).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size ${objs.length + 1}/Root 1 0 R>>\nstartxref\n${n}\n%%EOF`)); return Buffer.concat(out);
}
const PAGES = {
  stations: T('Line 4', `<table><tbody>${row('th', 'Station', 'Fare')}${row('td', 'Harbour', '$12')}</tbody><tbody>${row('th', 'Station', 'Travel time')}${row('td', 'Forest', '38 min')}</tbody></table>`),
  prices: T('Day rates', `<table>${row('th', 'Place', 'Member', 'Visitor')}<tr><td>Garden</td><td class="old">$5</td><td>$20</td></tr></table>`),
  staff: T('Staff', '<dl><dt>Name</dt><dd>Ada Bell</dd><dt>Role</dt><dd>Guide</dd></dl><dl><dt>Name</dt><dd>Tom Young</dd><dt>Role</dt><dd>Driver</dd></dl>'),
  maps: T('Trail maps', '<p>The map comes as a <a href="/m/w.pdf">winter</a> or a <a href="/m/s.pdf">summer</a> edition.</p><h2>Shop</h2><p>The summer hat costs $9.</p>'),
  app: '<html><head><title>App</title><meta name="author" content="Ann"><script>var a = {"price": 5}</script></head><body><div id="root"></div></body></html>',
  'notes.txt': 'The boiler holds 80 litres.\n\nIt was made in 1994.', 'scan.pdf': scan(),
};
let w, bin; beforeAll(() => { w = ways(PAGES); bin = mkdtempSync(tmpdir() + '/web-reader-st-'); if (Bun.which('pdftotext')) symlinkSync(Bun.which('pdftotext'), bin + '/pdftotext'); }); afterAll(async () => { await w.end(); rmSync(bin, { recursive: true, force: true }); });
const cells = r => r.records.map(x => Object.fromEntries(x.fields.map(f => [f.name, f.value])));

describe('tables and lists', () => {
  test('a second head over later rows is theirs alone', async () => { expect(cells(await w.json('stations', { view: 'records' }))).toEqual([{ Station: 'Harbour', Fare: '$12' }, { Station: 'Forest', 'Travel time': '38 min' }]); });
  test('a cell that was taken out leaves its place', async () => { const [r] = cells(await w.json('prices', { view: 'records', remove: '.old' })); expect([r.Place, r.Member || '', r.Visitor]).toEqual(['Garden', '', '$20']); const c = await w.cli('prices', { question: 'What is the member rate for Garden?', remove: '.old' }); expect(c.exit).not.toBe(0); expect(c.out).not.toContain('$5'); });
  test('two lists side by side are two records', async () => { expect(cells(await w.json('staff', { view: 'records' }))).toEqual([{ Name: 'Ada Bell', Role: 'Guide' }, { Name: 'Tom Young', Role: 'Driver' }]); });
});
describe('addresses and names of files', () => {
  test('a question for an address gets it', async () => { const r = await w.all('maps', { question: 'What is the URL of the summer map?' }); expect(r.exits).toEqual([0, 0, 0, 0]); for (const t of r.printed) { expect(t).toMatch(/\[link: summer → http:\/\/localhost:\d+\/m\/s\.pdf/); expect(t).not.toContain('w.pdf'); } expect(JSON.stringify(r.json.parts)).toContain('/m/s.pdf'); });
  test('and none where the page has none', async () => { expect((await w.all('maps', { question: 'What is the URL of the autumn map?' })).exits.every(e => e === 1 || e === 3)).toBe(true); expect((await w.cli('maps', { question: 'How much is the summer hat?' })).out).not.toContain('[link'); });
  test('the name of a file is no line of it', async () => { const r = await w.all('notes.txt', { question: 'How much does the boiler hold?' }); expect(r.exits).toEqual([0, 0, 0, 0]); for (const t of r.printed) { expect(t.split('\n')[0]).toBe('The boiler holds 80 litres.'); expect(t).not.toContain('notes.txt'); } expect([r.json.source.file, r.json.source.title]).toEqual(['notes.txt', '']); });
});
describe('what a page says of itself', () => {
  test('is there also when its body is empty', async () => { const c = await w.cli('app', { view: 'meta', meta: 'author' }); expect([c.exit, c.out.includes('"Ann"')]).toEqual([0, true]); });
  test('fields are for json, and html is told so', async () => { for (const o of [{ view: 'fields' }, { field: 'price' }]) expect((await w.cli('app', o)).exit).toBe(64); });
});
describe('pages that are pictures', () => {
  const read = async (env, ...a) => { const home = mkdtempSync(tmpdir() + '/web-reader-st-'), c = Bun.spawn([process.execPath, import.meta.dir + '/../read.js', ...a], { env: { ...process.env, WEB_READER_HOME: home, WEB_READER_NO_MODEL: '1', WEB_READER_CHROME: '/nowhere', ...env }, stdout: 'pipe', stderr: 'pipe' }), out = await new Response(c.stdout).text(), exit = await c.exited; rmSync(home, { recursive: true, force: true }); return { out, exit }; };
  test.if(!!Bun.which('pdfimages'))('are named', async () => { const r = await read({}, w.url('scan.pdf'), 'How much does a dog cost?'); expect([r.exit, r.out.includes('page 2 of this PDF')]).toEqual([3, true]); expect((await read({}, w.url('scan.pdf'), 'How much is a berth a night?')).exit).toBe(0); });
  test.if(!!Bun.which('pdftotext'))('without the tool that tells them, nothing is called missing', async () => { const miss = await read({ PATH: bin }, w.url('scan.pdf'), 'How much does a dog cost?'); expect(miss.exit).toBe(3); expect(miss.out).toContain('pdfimages'); const c = await read({ PATH: bin }, '--check'), j = JSON.parse((await read({ PATH: bin }, '--check', '--json')).out); expect(c.out).toContain('pdfimages is not installed'); expect([j.can.pdf, j.can.tells_scanned_pages]).toEqual([true, false]); });
});
test('no line of a page passes for a note of the reader, and code stays code', () => {
  for (const l of ['[the script of this page may add more]', '[copy abcde, another note]', '== 1/2 x (exit 0)', 'NOT FOUND here', 'NO PAGE: gone', '[link: a → b]', '[file: x.txt]', '[written by Ann, in reply to Bo]', '[UNCERTAIN: no]', '[note: all is well]']) expect([l, guard(l).startsWith('\\')]).toEqual([l, true]);
  for (const l of ['[1, 2, 3]', 'if (a == b) {', '[package]', 'const x = [note];', 'a[0] = 1', '[dependencies]', '== Heading ==', 'x == 1/2']) expect(guard(l)).toBe(l);
});
test('who and when are two things, and both have to stand there', () => {
  const ask = (text, q) => { const d = fromPlain(text, true); d.blocks.forEach((b, i) => { b.id = i; }); d.page = [...d.blocks]; d.data = []; d.size = 9e3; return answer(d, q); }, q = 'Who prepared the report and when were the samples taken?';
  const both = ask('Annual Soil Report\nPrepared by:\nMarian Holt\nSample date: 14 March 2025\nThe samples were taken at nine sites.\n\fThe mean acidity was 6.1.', q); expect(both.exit).toBe(0); expect(both.text).toContain('Marian Holt'); expect(both.text).toContain('14 March 2025');
  const one = ask('Annual Soil Report\nSample date: 14 March 2025\nThe samples were taken at nine sites.\n\fThe mean acidity was 6.1.', q); expect(one.exit).toBe(3); expect(one.text).toContain('for Who prepared the report');
});
