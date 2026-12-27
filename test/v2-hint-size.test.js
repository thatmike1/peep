// a hint that opens a long section says how long it is, and names a call that stays small first. the number is what --limit counts, and what the call
// prints. every page here is invented and stands on this machine
import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { read } from '../api.js';
import { LONG } from '../src/further.js';
setDefaultTimeout(60e3);
const ROOT = import.meta.dir + '/..', PAGE = (title, body) => `<!doctype html><html><head><title>${title}</title></head><body><main>${body}</main></body></html>`, fill = (n, f) => Array.from({ length: n }, (_, i) => `<p>${f(i)}</p>`).join('');
const talk = i => `Visitor ${i} walked along the lake and wrote down which birds were seen there.`, gast = i => `Besucher ${i} ging am See entlang und schrieb auf, welche Vögel dort zu sehen waren.`, LATERNE = '<p>Die Laterne am Tor kostet neun Kronen.</p>', LAMP = '<p>The blue lamp at the gate costs 9 crowns.</p>', PAGES = {
  '/short': PAGE('Lamps', `<h1>Lamps</h1><h2>Gate</h2>${LAMP}<p>It is lit at dusk.</p>`), '/long': PAGE('Lamps', `<h1>Lamps</h1><h2>Guest book</h2>${fill(90, talk)}${LAMP}${fill(90, talk)}`),
  // the lines of the subsections belong to them, and the hidden ones are not printed by --section
  '/nested': PAGE('Lamps', `<h1>Lamps</h1><h2>Guest book</h2>${LAMP}<p>It is lit at dusk.</p><h3>Birds</h3>${fill(200, talk)}`), '/veiled': PAGE('Lamps', `<h1>Lamps</h1><h2>Guest book</h2>${LAMP}<p>It is lit at dusk.</p><div style="display:none">${fill(200, talk)}</div>`),
  '/signs': PAGE('Lampy', `<h1>Lampy</h1><h2>Kniha hostů</h2>${fill(60, i => `Návštěvník ${i} šel podél jezera a zapsal si žluté kvítí 🌼 u břehu.`)}<p>Modrá lampa u brány stojí 9 korun.</p>${fill(60, i => `Druhý zápis ${i} mluví o přívozu a o řece.`)}`),
  '/bare': PAGE('Lamps', `${fill(120, talk)}${LAMP}${fill(60, talk)}`),
  // asked in another language, only one word meets. the last one has a paragraph before the place that is longer than what a hint would print
  '/two': PAGE('Lamps', `<h1>Lamps</h1><h2>Gate</h2>${LAMP}${fill(70, talk)}<h2>Pier</h2><p>The red lamp at the pier costs 7 crowns.</p>${fill(70, talk)}`),
  '/buch': PAGE('Buch', `<h1>Buch</h1><h2>Gäste</h2>${fill(60, gast)}${LATERNE}${fill(60, gast)}`), '/lose': PAGE('Buch', `${fill(60, gast)}${LATERNE}${fill(60, gast)}`), '/wand': PAGE('Buch', `<h1>Buch</h1><h2>Gäste</h2>${fill(60, gast)}<p>${'Die Fähre wartet auf den Wind und niemand hat es eilig. '.repeat(80)}</p>${LATERNE}${fill(20, gast)}`), '/kurz': PAGE('Buch', `<h1>Buch</h1><h2>Gäste</h2>${fill(20, gast)}${LATERNE}`) };
let server, base, dir, log = [], n = 0; const home = () => `${dir}/h${n++}`;
beforeAll(() => { dir = mkdtempSync(tmpdir() + '/peep-size-'); server = Bun.serve({ port: 0, hostname: '127.0.0.1', fetch: r => { const p = new URL(r.url).pathname; log.push(p); return PAGES[p] ? new Response(PAGES[p], { headers: { 'content-type': 'text/html; charset=utf-8' } }) : new Response('no', { status: 404 }); } }); base = `http://127.0.0.1:${server.port}`; });
afterAll(() => { server.stop(true); rmSync(dir, { recursive: true, force: true }); });
async function peep(args, at) { const p = Bun.spawn([process.execPath, ROOT + '/read.js', ...args], { env: { ...process.env, WEB_READER_HOME: at, WEB_READER_NO_MODEL: '1' }, stdin: 'ignore', stdout: 'pipe', stderr: 'pipe' }), out = await new Response(p.stdout).text(); return { exit: await p.exited, out, last: out.trimEnd().split('\n').at(-1) }; }
const Q = 'What does a green lamp cost?', num = s => +s.replace(/,/g, ''), HINT = /around it: add --more to this call; --section (\S+) in place of the question has ([\d,]+) characters\]$/;

describe('a doubt', () => {
  test('in a short section keeps the hint it had, without a number', async () => { const r = await peep([base + '/short', Q], home()); expect(r.exit).toBe(3); expect(r.last).toMatch(/around it: --section \S+ in place of the question, or add --more\]$/); expect(r.last).not.toContain('characters'); });
  for (const p of ['/long', '/bare']) test(`in a long one, ${p}: --more first, and the number is the smallest --limit that prints it whole`, async () => {
    const at = home(); log = []; const r = await peep([base + p, Q], at), [, id, size] = HINT.exec(r.last) || []; expect(id, r.out).toBeTruthy(); expect([r.exit, log]).toEqual([3, [p]]); const N = num(size); expect(N).toBeGreaterThan(LONG);
    const all = await peep([base + p, '--section', id, '--limit', String(N)], at), cut = await peep([base + p, '--section', id, '--limit', String(N - 1)], at), free = await peep([base + p, '--section', id], at); expect([all.exit, cut.exit, free.exit]).toEqual([0, 3, 0]); const words = r => r.out.replace(/^\[copy .*\]$/m, ''); expect(words(free)).toBe(words(all)); expect(free.out).toContain('Visitor 59 ');
    const more = await peep([base + p, Q, '--more'], at); expect(more.exit).toBe(3); expect(more.out.length).toBeLessThan(N); expect(more.out).toContain('Visitor'); expect(more.last).not.toContain('add --more'); expect(more.last).toMatch(new RegExp(`more stands in this section: --section \\S+ \\((?:Guest book, )?${size} characters\\), in place of the question and --more\\]$`)); expect(log).toEqual([p]);
  });
  test('from several long sections: once --more was used, each of them with its length', async () => {
    const at = home(), a = await peep([base + '/two', Q], at), b = await peep([base + '/two', Q, '--more'], at), L = [...b.last.matchAll(/--section (\S+) \([^()]*?([\d,]+) characters\)/g)].map(m => [m[1], num(m[2])]); expect(a.last).toEndWith('; around it: add --more to this call]'); expect(L.length, b.out).toBeGreaterThan(1);
    for (const [id, N] of L) expect([(await peep([base + '/two', '--section', id, '--limit', String(N)], at)).exit, (await peep([base + '/two', '--section', id, '--limit', String(N - 1)], at)).exit]).toEqual([0, 3]);
  });
  test('counts what the call prints: not the subsections, not what is hidden', async () => { for (const p of ['/nested', '/veiled']) { const r = await peep([base + p, Q], home()); expect([p, r.exit]).toEqual([p, 3]); expect(r.last).toMatch(/around it: --section \S+ in place of the question, or add --more\]$/); } });
  test('counts characters and not bytes', async () => {
    const at = home(), r = await peep([base + '/signs', 'Kolik stojí zelená lampa?'], at), [, id, size] = HINT.exec(r.last) || []; expect(id, r.out).toBeTruthy(); const ok = await peep([base + '/signs', '--section', id, '--limit', size.replace(/,/g, '')], at); expect(ok.exit).toBe(0); expect(Buffer.byteLength(ok.out)).toBeGreaterThan(num(size) + 500); expect(ok.out).toContain('🌼');
  });
});
describe('a miss', () => {
  const near = r => /nearest, for you to check, not taken as an answer: --section (\S+) --from (\S+) --limit (\d+) \((?:[^()]*, )?([\d,]+) characters in all\)/.exec(r.last);
  for (const p of ['/buch', '/lose', '/wand']) test(`that comes close in a long section, ${p}, opens it at the place`, async () => {
    const at = home(), q = 'How much does a Laterne cost?', r = await peep([base + p, q], at), m = near(r); expect(m, r.out).toBeTruthy(); expect(r.exit).toBe(1); const s = await peep([base + p, '--section', m[1], '--from', m[2], '--limit', m[3]], at); expect(s.out).toContain('Die Laterne am Tor kostet neun Kronen.'); expect(s.out.length).toBeLessThan(+m[3] + 500);
    const d = JSON.parse((await peep([base + p, q, '--json'], at)).out); expect(d.nearest[0].section_characters).toBe(num(m[4])); expect((await peep([base + p, '--section', d.nearest[0].id, '--limit', String(num(m[4]))], at)).exit).toBe(0);
  });
  test('in a short one is as it was', async () => { const r = await peep([base + '/kurz', 'How much does a Laterne cost?'], home()); expect(r.last).toMatch(/--section \S+ \(Gäste\), in place/); expect(r.last).not.toContain('--limit'); });
});
test('from code it is the same hint without dashes', async () => {
  const r = await read(base + '/long', { question: Q }), m = /around it: add more to this call; section (\S+) in place of the question has ([\d,]+) characters\]$/.exec(r.text.trimEnd()); expect(m, r.text).toBeTruthy(); const s = await read(base + '/long', { view: 'section', section: m[1], limit: num(m[2]) }); expect(s.exit).toBe(0);
});
