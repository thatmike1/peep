// a picture or a print of a page that lacks something of its own looks whole, and may show what the page hides. so it says what did not come. the text
// of the same page is the same with and without its style sheet, and says nothing of it. an invented site writes down what it was asked for
import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, statSync } from 'fs';
import net from 'net';
import { tmpdir } from 'os';
import { CLOSED, closed, recorders } from './v2-safety-closed.js';
setDefaultTimeout(60e3);
const ROOT = import.meta.dir + '/..', SKIP = 'was not asked for, since its path begins with more than one slash', CHROME = ['google-chrome-stable', 'google-chrome', 'chromium', 'chromium-browser'].some(c => Bun.which(c));
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'), sheet = u => `<link rel=stylesheet href="${u}">`;
let dir, S, o; const log = [], PAGES = { sheet: () => sheet(o + '//d/x.css') + sheet('/to/y.css'), imported: () => `<style>@import "${o}//d/i.css";</style>`, busy: () => sheet('/busy.css'), object: () => `<object data="${o}//d/o.html" type="text/html" width=300 height=100></object>`, image: () => `<img src="${o}//d/p.png" width=40 height=40><img src="/ok//p.png" width=40 height=40>`, whole: () => sheet('/ok//x.css') + sheet('/gone.css') + `<object data="/ok//o.html" type="text/html" width=300 height=100></object>` };
beforeAll(async () => { dir = mkdtempSync(tmpdir() + '/wr-rp-'); for (const d of ['bin', 'h', 't']) mkdirSync(`${dir}/${d}`, { mode: 0o700 }); recorders(dir + '/bin', dir + '/opened');
  S = net.createServer(c => { c.on('error', () => {}); c.once('data', d => { const p = d.toString('latin1').split(' ')[1]; log.push(p); const k = p.slice(1), to = p.startsWith('/to/') ? `location: ${o}//d/${p.slice(4)}\r\n` : '', code = to ? 302 : p === '/gone.css' ? 404 : p === '/busy.css' ? 503 : 200, body = to ? '' : p.endsWith('.css') ? '.old{display:none}' : p.endsWith('.png') ? PNG : p.endsWith('.html') ? '<p>A small table.</p>' : `<!doctype html><title>Ferry</title>${PAGES[k]?.() || ''}<p class=old>A ticket costs 19 euros.</p><p>A ticket costs 26 euros.</p>`;
    c.end(Buffer.concat([Buffer.from(`HTTP/1.1 ${code} x\r\n${to}content-type: ${p.endsWith('.css') ? 'text/css' : p.endsWith('.png') ? 'image/png' : 'text/html'}\r\ncontent-length: ${Buffer.byteLength(body)}\r\nconnection: close\r\n\r\n`), Buffer.from(body)])); }); }); await new Promise(ok => S.listen(0, '127.0.0.1', ok)); o = `http://127.0.0.1:${S.address().port}`; });
async function peep(...args) { log.length = 0; const c = Bun.spawn([...closed(dir, dir + '/bin'), process.execPath, ROOT + '/peep.js', ...args], { env: { ...process.env, WEB_READER_HOME: dir + '/h', TMPDIR: dir + '/t', WEB_READER_NO_MODEL: '1', PULSE_SINK: 'agent_silence' }, stdin: 'ignore', stdout: 'pipe', stderr: 'pipe' }), [out, err] = await Promise.all([new Response(c.stdout).text(), new Response(c.stderr).text()]); return { exit: await c.exited, out: out + err, asked: [...log].sort() }; }
let n = 0; const take = async (name, how = '--screenshot', ...more) => { const f = `${dir}/t/${n++}.${how === '--pdf' ? 'pdf' : 'png'}`, r = await peep(`${o}/${name}`, how, f, '--json', ...more), d = JSON.parse(r.out); return { exit: r.exit, status: d.status, notes: d.notes, asked: r.asked, size: statSync(f).size }; };
afterAll(async () => { if (CHROME && CLOSED) await peep('--stop'); S.close(); rmSync(dir, { recursive: true, force: true }); });

describe.skipIf(!CHROME || !CLOSED)('what a page lacks', () => {
  test('a style sheet is told in every kind of picture, and none is taken from another address', async () => {
    for (const how of ['--screenshot', '--full-page', '--pdf']) { const r = await take('sheet', how); expect([how, r.exit, r.status, r.size > 500, r.asked]).toEqual([how, 3, 'partial', true, ['/sheet', '/to/y.css']]); expect(r.notes.filter(x => x.includes('2 style sheets of this page did not come')).length).toBe(1); for (const p of ['//d/x.css', '//d/y.css']) expect(r.notes.join(' ')).toContain(`${p} ${SKIP}`); }
    const t = await peep(o + '/sheet', '--screenshot', `${dir}/t/text.png`); expect(t.exit).toBe(3); expect(t.out).toContain('[PARTIAL: 2 style sheets of this page did not come'); expect((await take('imported')).notes.join(' ')).toContain(`a style sheet of this page did not come (//d/i.css ${SKIP})`);
  });
  test('so are one that the site held back, a document inside the page and a picture', async () => {
    const d = await take('object'); expect([d.exit, d.asked]).toEqual([3, ['/object']]); expect(d.notes.join(' ')).toContain(`a document inside this page did not come (//d/o.html ${SKIP})`);
    const p = await take('image', '--screenshot', '--pictures'); expect([p.exit, p.status, p.asked]).toEqual([3, 'partial', ['/image', '/ok//p.png']]); expect(p.notes.join(' ')).toContain('1 picture of the page loaded. Not in it: 1 that did not come or are broken');
    // last, since the site has asked for a rest with it
    const b = await take('busy'); expect([b.exit, b.status]).toEqual([3, 'partial']); expect(b.notes.join(' ')).toContain('(/busy.css answered 503)');
  });
  test('a whole page stays whole, also where the site itself has no such sheet, and the text says nothing of sheets', async () => {
    const w = await take('whole'); expect([w.exit, w.status, w.notes, w.asked]).toEqual([0, 'ok', [], ['/gone.css', '/ok//o.html', '/ok//x.css', '/whole']]); const t = await peep(o + '/sheet', '--text', '--json', '--browser', 'always', '--fresh'), d = JSON.parse(t.out); expect([t.exit, d.status, d.notes, t.asked]).toEqual([0, 'ok', [], ['/sheet', '/to/y.css']]);
  });
});
