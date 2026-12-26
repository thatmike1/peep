// what a page loads for itself from an address whose path begins with two slashes. the fetch of Bun would ask for it with one, and the text of that other
// address would stand in the page as if it were the right one. an invented site answers the address with one slash with a false time and writes down the
// first line of each request as it comes in. nobody asks it for that address, its time is in no reply, and the reply says that something is missing
import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync } from 'fs';
import net from 'net';
import { tmpdir } from 'os';
import { wire } from '../src/wire.js';
import { CLOSED, closed, recorders } from './v2-safety-closed.js';
setDefaultTimeout(60e3);
const ROOT = import.meta.dir + '/..', Q = 'When does the last ferry leave?', FALSE = '23:15', CHROME = ['google-chrome-stable', 'google-chrome', 'chromium', 'chromium-browser'].some(c => Bun.which(c));
const SAY = `const say=x=>{const p=document.createElement('p');p.textContent='The last ferry leaves at '+x+'.';document.querySelector('main').append(p)};`, ask = (u, how = '') => `<script>fetch('${u}'${how}).then(r=>r.text()).then(say).catch(()=>{})</script>`, xhr = u => `<script>{const x=new XMLHttpRequest();x.onload=()=>say(x.responseText);x.open('GET','${u}');x.send()}</script>`;
let dir, S, o; const log = [], PAGES = {
  scripts: () => `<script src="${o}//d/x.js"></script><script type=module src="${o}//d/m.js"></script><script type=module>import('${o}//d/i.js').catch(()=>{})</script>`,
  data: () => ask(o + '//d/x.txt') + xhr(o + '///d/y.txt') + `<script>new EventSource('${o}//d/x.events').onmessage=e=>say(e.data)</script>`,
  worker: () => `<script>new Worker(URL.createObjectURL(new Blob(["fetch('${o}//d/x.txt').then(r=>r.text()).then(t=>postMessage(t)).catch(()=>{})"]))).onmessage=e=>say(e.data)</script>`,
  'own-worker': () => `<script>new Worker('${o}//d/x.js?worker').onmessage=e=>say(e.data)</script>`,
  preload: () => `<link rel=preload as=fetch crossorigin href="${o}//d/x.txt">`,
  sheet: () => `<link rel=stylesheet href="${o}//d/x.css"><style>@import "${o}//d/y.css";</style>`,
  moved: () => `<script src="/to/x.js"></script><link rel=stylesheet href="/to/x.css">` + ask('/to/x.txt') + xhr('/to/y.txt'),
  hidden: () => ask(o + '//d/x.txt?token=INVENTEDSECRET1234567890') + ask(o + '//d/INVENTEDSECRET1234567890/x.txt'),
  fine: () => `<script src="/d//x.js/"></script>` + ask('/%2Fd/x.txt') + ask('/d///y.txt'),
  'fine-worker': () => `<link rel=preload as=fetch crossorigin href="/d//y.txt"><script>new Worker('/d//w.js?worker').onmessage=e=>say(e.data)</script>`, 'gone-worker': () => `<script>new Worker('/gone').onmessage=e=>say(e.data)</script>` };
// the false time stands behind one slash, the right one behind the addresses that may be asked for
const reply = p => { const [, name] = /^\/page\/([\w-]+)$/.exec(p) || [], t = /^\/d\/[^/]/.test(p) ? FALSE : '21:40'; if (name) return ['200', 'text/html', `<!doctype html><title>Ferry</title><main><h1>Ferry</h1><p>Tickets are sold at the pier, and dogs travel for free.</p></main><script>${SAY}</script>${PAGES[name]()}`]; if (p === '/gone') return ['404', 'text/plain', 'no']; if (p.endsWith('?worker')) return ['200', 'text/javascript', `postMessage('${t}')`]; if (p.startsWith('/to/')) return ['302', 'text/plain', '', `location: ${o}//d/${p.slice(4)}\r\n`]; return ['200', /\.js\/?$/.test(p) ? 'text/javascript' : /\.css$/.test(p) ? 'text/css' : /\.events$/.test(p) ? 'text/event-stream' : 'text/plain', /\.js\/?$/.test(p) ? `say('${t}')` : /\.css$/.test(p) ? `main::after{content:"${t}"}` : /\.events$/.test(p) ? `data: ${t}\n\n` : t]; };
beforeAll(async () => { dir = mkdtempSync(tmpdir() + '/wr-ru-'); for (const d of ['bin', 'h', 't']) mkdirSync(`${dir}/${d}`, { mode: 0o700 }); recorders(dir + '/bin', dir + '/opened'); S = net.createServer(c => { c.on('error', () => {}); c.once('data', d => { const p = d.toString('latin1').split(' ')[1]; log.push(p); const [code, type, body, more = ''] = reply(p); c.end(`HTTP/1.1 ${code} x\r\n${more}content-type: ${type}\r\ncontent-length: ${Buffer.byteLength(body)}\r\nconnection: close\r\n\r\n${body}`); }); }); await new Promise(ok => S.listen(0, '127.0.0.1', ok)); o = `http://127.0.0.1:${S.address().port}`; });
async function peep(...args) { log.length = 0; const c = Bun.spawn([...closed(dir, dir + '/bin'), process.execPath, ROOT + '/peep.js', ...args], { env: { ...process.env, WEB_READER_HOME: dir + '/h', TMPDIR: dir + '/t', WEB_READER_NO_MODEL: '1', PULSE_SINK: 'agent_silence' }, stdin: 'ignore', stdout: 'pipe', stderr: 'pipe' }), [out, err] = await Promise.all([new Response(c.stdout).text(), new Response(c.stderr).text()]); return { exit: await c.exited, out: out + err, asked: [...log].sort() }; }
const read = async (name, ...how) => { const r = await peep(`${o}/page/${name}`, ...how, '--browser', 'always'); expect([name, r.out.includes(FALSE), r.asked.filter(p => /^\/d\/[^/]/.test(p) && !name.startsWith('fine'))]).toEqual([name, false, []]); return r; };
afterAll(async () => { if (CHROME && CLOSED) await peep('--stop'); S.close(); rmSync(dir, { recursive: true, force: true }); });

test('the reader makes no such request for a page, and asks for all others as they stand', async () => {
  const w = await wire(o + '/', { left: most => most }); log.length = 0; try {
    for (const u of ['//d/x.txt', '///d/x.txt', '/.//d/x.txt', '/\\d/x.txt', '//d/x.txt?token=INVENTED']) expect([u, await w.get(o + u, { accept: '*/*' })]).toEqual([u, { error: 'was not asked for' }]); expect([log, w.gate.spent]).toEqual([[], 0]);
    for (const u of ['/a//x.txt', '/a/x//', '/%2Fd/x.txt', '/a?//d', '/a//?b=//c']) { const r = await w.get(o + u); expect([u, r.status, String(r.body)]).toEqual([u, 200, '21:40']); } expect(log).toEqual(['/a//x.txt', '/a/x//', '/%2Fd/x.txt', '/a?//d', '/a//?b=//c']);
    // what was refused took no place in the line of requests that may be under way at once
    await Promise.all(Array.from({ length: 30 }, () => w.get(o + '//d/x.txt'))); expect((await w.get(o + '/a')).status).toBe(200); expect(log.length).toBe(6);
  } finally { w.close(); }
});

describe.skipIf(!CHROME || !CLOSED)('a page open in the browser', () => {
  test('scripts, data and what a worker fetches stay away, and the reply says so, as text and as JSON', async () => {
    for (const [name, paths] of [['scripts', ['//d/x.js', '//d/m.js', '//d/i.js']], ['data', ['//d/x.txt', '///d/y.txt', '//d/x.events']], ['worker', ['//d/x.txt']]]) {
      const r = await read(name, '--text', '--json'), d = JSON.parse(r.out), note = d.notes.join(' '); expect([name, r.exit, d.status, r.asked]).toEqual([name, 3, 'partial', ['/page/' + name]]); expect(note).toContain('did not bring any'); expect(note).toContain('something may be missing'); for (const p of paths) expect(note).toContain(p + ' failed');
    }
    // the question that only the false address would answer. the copy says the same, and the site is not asked again
    for (let k = 0; k < 2; k++) { const q = await peep(o + '/page/data', Q, '--browser', 'always'); expect([q.exit, q.asked, q.out.includes(FALSE), q.out.includes('something may be missing')]).toEqual([3, [], false, true]); }
  });
  test('nor are they asked for where the site sends such a request on', async () => { const r = await read('moved', '--text', '--json'), d = JSON.parse(r.out); expect([r.exit, d.status, r.asked]).toEqual([3, 'partial', ['/page/moved', '/to/x.css', '/to/x.js', '/to/x.txt', '/to/y.txt']]); for (const p of ['//d/x.js', '//d/x.txt', '//d/y.txt']) expect(d.notes.join(' ')).toContain(p + ' failed'); });
  test('a key in such an address is not told, and nobody is told to ask for it', async () => { const r = await read('hidden', '--text', '--json'); expect([r.exit, r.asked]).toEqual([3, ['/page/hidden']]); expect(r.out).toContain('//d/x.txt failed'); expect(r.out).not.toContain('INVENTEDSECRET'); expect(r.out).not.toMatch(/Give that address|give its address/); });
  // Chrome calls the script of a worker by no kind of its own, and a page that waits for it would seem whole without it
  test('the script of a worker stays away, and a page that needs it is not whole. a preload counts the same', async () => {
    for (const [name, p] of [['own-worker', '//d/x.js'], ['preload', '//d/x.txt']]) { const r = await read(name, '--text', '--json'), d = JSON.parse(r.out); expect([name, r.exit, d.status, r.asked]).toEqual([name, 3, 'partial', ['/page/' + name]]); expect(d.notes.join(' ')).toContain(p + ' failed'); } const q = await peep(o + '/page/own-worker', Q, '--browser', 'always'); expect([q.exit, q.asked, q.out.includes(FALSE), q.out.includes('something may be missing')]).toEqual([3, [], false, true]);
    // an ordinary worker and preload are asked for and used, and a worker that the site does not have counts for as little as before
    const fine = await read('fine-worker', '--text', '--json'), gone = await read('gone-worker', '--text', '--json'); expect([fine.exit, JSON.parse(fine.out).notes, fine.asked]).toEqual([0, [], ['/d//w.js?worker', '/d//y.txt', '/page/fine-worker']]); expect(fine.out).toContain('The last ferry leaves at 21:40'); expect([gone.exit, JSON.parse(gone.out).notes, gone.asked]).toEqual([0, [], ['/gone', '/page/gone-worker']]);
  });
  // a sheet holds no text that peep would print, there or not
  test('a stylesheet stays away too, and changes nothing in the text', async () => { const r = await read('sheet', '--text'); expect([r.exit, r.asked]).toEqual([0, ['/page/sheet']]); expect(r.out).toContain('Tickets are sold at the pier'); });
  test('slashes further on and written as %2F are asked for as they stand, and such a page is whole', async () => { const r = await peep(o + '/page/fine', '--text', '--json', '--browser', 'always'), d = JSON.parse(r.out); expect([r.exit, d.status, d.notes]).toEqual([0, 'ok', []]); expect(r.asked).toEqual(['/%2Fd/x.txt', '/d///y.txt', '/d//x.js/', '/page/fine']); expect(r.out.split('The last ferry leaves at 21:40').length).toBe(4); });
});
