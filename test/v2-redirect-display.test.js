// where a site sends the reader and it does not go is told in one line, and whoever reads that may type the address. another slash can be another
// page, so the address stands there whole, to its last character, or it does not stand there at all and the line says what is left out. two
// invented sites on this machine, and what the second one was asked for is written down
import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { away, deed } from '../src/get.js';
import { DECLINED, placeOf, whither } from '../src/safe.js';
import { withheldOf } from '../src/withheld.js';
import { outcome } from './v2-safety-closed.js';
setDefaultTimeout(60e3);
const ROOT = import.meta.dir + '/..', Q = 'When does the ferry leave?', log = [], from = {}; let dir, A, B, a, b, n = 0;
const page = p => new Response(`<!doctype html><title>Ferry</title><h1>Ferry</h1><p>The ferry leaves at nine in the morning. This is ${p}.</p>`, { headers: { 'content-type': 'text/html' } });
beforeAll(() => { dir = mkdtempSync(tmpdir() + '/wr-rd-'); const raw = q => q.url.slice(q.url.indexOf('/', 8));
  B = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch: q => (log.push(raw(q)), page(raw(q))) }); b = `http://127.0.0.1:${B.port}`;
  A = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch: q => { const to = from[raw(q)]; return to ? new Response(null, { status: 302, headers: { location: to } }) : page(raw(q)); } }); a = `http://127.0.0.1:${A.port}`; });
afterAll(() => { A.stop(true); B.stop(true); rmSync(dir, { recursive: true, force: true }); });
const home = () => { const h = `${dir}/h${n++}`; mkdirSync(h, { mode: 0o700 }); return h; }, env = h => ({ ...process.env, WEB_READER_HOME: h, WEB_READER_NO_MODEL: '1' });
// OUT is all that came, on stdout and stderr. json() reads stdout alone, and what stood on stderr is in ERR
async function start(cmd, h) { const r = await outcome(cmd, { env: env(h) }); return { ...r, out: r.out + r.err }; }
const peep = (args, h = home()) => start([process.execPath, ROOT + '/peep.js', ...args], h), led = to => { const p = '/led' + n++; from[p] = to; return a + p; };

describe('an address that is safe to give', () => {
  const SAFE = ['https://demo.invalid/en//archive/paper.pdf', 'https://demo.invalid/en/archive/', 'https://demo.invalid//en///archive//', 'https://demo.invalid/', 'https://demo.invalid:8443/a/', 'https://demo.invalid/a%2Fb/c%20d/50%25/%C5%99eka/caf%E9', 'https://demo.invalid/a+b/~ann/2026-12-26/12/'];
  test('is printed to its last character', () => { for (const u of SAFE) { expect(new URL(u).href).toBe(u); expect(whither(u)).toEqual({ text: u, whole: true, web: true }); expect(placeOf(u)).toBe(u); } });
  test('is quoted where a shell would read it or where its end would not be seen', () => {
    for (const [u, text] of [['https://demo.invalid/a(b)/$(id)/', "'https://demo.invalid/a(b)/$(id)/'"], ['https://demo.invalid/a/b.', "'https://demo.invalid/a/b.'"], ['https://demo.invalid/a&b', "'https://demo.invalid/a&b'"], ["https://demo.invalid/ann's/", `"https://demo.invalid/ann's/"`]]) expect(whither(u)).toEqual({ text, whole: true, web: true });
    // no pair of quotes does for this one
    expect(whither("https://demo.invalid/ann's/$(id)").whole).toBe(false);
  });
  test('stands in every line that says where the reader does not go', () => {
    const to = new URL('https://demo.invalid/en//archive/'); for (const [t, s] of [[away(to, 'https://other.invalid/'), 'another site'], [away(new URL('http://demo.com/en//archive/'), 'https://demo.com/'), 'an unencrypted address'], [away(new URL('https://demo.com:8443/en//archive/'), 'https://demo.com/'), 'another port']]) { expect(t).toContain(`on to ${s}, http`); expect(t).toContain('/en//archive/, and is not followed there'); }
    expect(deed(new URL('https://demo.invalid/cart//add/3/'))).toBe('sends the reader on to https://demo.invalid/cart//add/3/, an address that may change something, and is not followed there');
  });
});

describe('an address that is not', () => {
  // what must not be seen, and what is said in its place
  const HELD = [['https://demo.invalid/doc?id=5', 'id=5', 'query'], ['https://demo.invalid/a?token=INVENTED', 'INVENTED', 'query'], ['https://demo.invalid/a#access_token=INVENTED', 'INVENTED', 'fragment'], ['https://ann:INVENTED@demo.invalid/a/', 'INVENTED', 'login'], ['https://demo.invalid/a;jsessionid=INVENTED/b', 'INVENTED', 'parameters in the path'], ['https://demo.invalid/a%3Bsid=INVENTED', 'INVENTED', 'part of the path'],
    ['https://demo.invalid/i/8f3a9c22b1ffaa00/', '8f3a', 'part of the path'], ['https://demo.invalid/i/x%2F8f3a9c22b1ffaa00', '8f3a', 'part of the path'], ['https://demo.invalid/i/%38f3a9c22b1ffaa00', 'f3a9', 'part of the path'], ['https://demo.invalid/u/ann%40quay.test/', 'ann', 'part of the path'], ['https://demo.invalid/u/ann%25252540quay.test/', 'ann', 'part of the path'], ['https://demo.invalid/u/ann%40quay.test%FF/', 'ann', 'part of the path'],
    ['https://demo.invalid/a%0Ab', '%0A', 'part of the path'], ['https://demo.invalid/a/%E2%80%AEfdp.exe', 'fdp', 'part of the path'], ['https://demo.invalid/a/%E2%80%8B', '%E2', 'part of the path'], [`https://demo.invalid/${'long-'.repeat(20)}`, 'long-', 'part of the path'], [`https://demo.invalid${'/abcdef'.repeat(40)}`, 'abcdef', 'part of the path']];
  test('is not printed, also not in part, and what is left out is said', () => { for (const [u, secret, what] of HELD) { const { text, whole } = whither(u); expect([u, whole, text]).toEqual([u, false, `demo.invalid (not the whole address, left out: ${what})`]); expect(text).not.toContain(secret); expect(text).not.toContain('://'); } expect(whither('https://ann:x@demo.invalid/a?b=1#c').text).toBe('demo.invalid (not the whole address, left out: login, query, fragment)'); });
  test('and one that is not on the web is not repeated', () => { for (const u of ['mailto:ann@quay.test', 'javascript:alert(1)', 'file:///etc/hosts', 'data:text/html,x', '']) expect(whither(u)).toEqual({ text: 'an address that is not on the web', whole: false, web: false }); expect(away(new URL('mailto:ann@quay.test'), 'https://demo.invalid/')).toBe('sends the reader on to an address that is not on the web, and is not followed there'); });
  test('nor is a shortened one offered where the caller gave it', () => { expect(DECLINED('https://demo.invalid/unsubscribe?u=1')).toStartWith('was not asked for demo.invalid (not the whole address, left out: query): by its own words'); expect(DECLINED('https://demo.invalid/item//12/delete/')).toStartWith('was not asked for https://demo.invalid/item//12/delete/: by'); });
  test('a name for what a page asked for marks a gap in its path, in the data too', () => {
    for (const [u, name] of [['https://demo.invalid/en//i/8f3a9c22b1ffaa00/', 'https://demo.invalid/en//i/…/'], ['https://demo.invalid/a;sid=INVENTED/b', 'https://demo.invalid/a;…/b'], ['https://demo.invalid/a?b=1', 'https://demo.invalid/a']]) { expect(placeOf(u)).toBe(name); expect(withheldOf({ withheld: [{ what: 'send', count: 1, address: placeOf(u), content: true }] })[0].address).toBe(name); } const long = placeOf(`https://demo.invalid${'/abcdef'.repeat(40)}`); expect([long.length, long.at(-1)]).toEqual([200, '…']);
  });
});

describe('a caller', () => {
  test('gets the address, nothing goes there by itself, and typing it asks for that very page', async () => {
    // one that begins with two slashes is printed as it is and not asked for: v2-redirect-display-slashes.test.js
    for (const p of ['/en//archive/paper.html', '/en/archive/', '/en///archive//', '/a%2Fb/c%20d/', '/a(b)/$(id)/c,']) {
      const h = home(), at = led(b + p); log.length = 0; const r = await peep([at, Q, '--browser', 'never'], h), said = /another site, (\S+), and is not followed there\.\s*$/.exec(r.out)?.[1]; expect([p, r.exit, log]).toEqual([p, 2, []]);
      // as a shell reads the line, and nothing else than that address
      const typed = (await start(['/bin/sh', '-c', `printf %s ${said}`], h)).out; expect(typed).toBe(b + p); const again = await peep([typed, '--text', '--browser', 'never'], h); expect([again.exit, log, again.out.includes('nine in the morning')]).toEqual([0, [p], true]);
    }
  });
  test('gets the same by --json, from a list, from the API and with little room', async () => {
    const p = '/en//archive/', at = led(b + p), hidden = led(b + '/a?token=INVENTED'), whole = `another site, ${b + p}, and is not followed there`, part = `another site, ${b.slice(7)} (not the whole address, left out: query), and is not followed there`, list = dir + '/list'; writeFileSync(list, `${at}\n${hidden}\n`); log.length = 0;
    const one = await peep([at, Q, '--json', '--browser', 'never']), j = one.json(), L = await peep(['--list', list, Q, '--browser', 'never']), few = await peep([at, Q, '--max', '100', '--browser', 'never']), code = `import { read } from ${JSON.stringify(ROOT + '/api.js')}; const o = []; for (const u of ${JSON.stringify([at, hidden])}) { const r = await read(u, { question: ${JSON.stringify(Q)}, browser: 'never' }); o.push([r.exit, r.text, r.error]); } console.log(JSON.stringify(o));`, two = await start([process.execPath, '-e', code], home()), api = two.json();
    expect([j.exit, j.error]).toEqual([2, `127.0.0.1:${A.port} sends the reader on to ${whole}.`]); expect([one.err, two.err]).toEqual(['', '']); expect(L.out).toContain(whole); expect(L.out).toContain(part); expect(few.out).toContain(whole); expect(api.map(x => x[0])).toEqual([2, 2]); for (const i of [1, 2]) { expect(api[0][i]).toContain(whole); expect(api[1][i]).toContain(part); } expect(JSON.stringify([L.out, api])).not.toContain('INVENTED'); expect(log).toEqual([]);
  });
  test('is told by a search and by a walk to give an address only where it is whole', async () => {
    const good = led(b + '/en//feed/'), bad = led(b + '/a?token=INVENTED'), user = led(b.replace('//', '//ann:INVENTED@') + '/doc/'), out = {}; log.length = 0; for (const [k, u] of Object.entries({ good, bad, user })) out[k] = [(await peep(['search', '--in', u, 'ferry'])).out, (await peep(['--crawl', u, Q, '--browser', 'never'])).out];
    expect(out.good[0]).toContain(`on to ${b}/en//feed/, and it is not followed there. Give that address yourself`); expect(out.good[1]).toContain(`To read that one, give its address: ${b}/en//feed/`);
    for (const k of ['bad', 'user']) { expect(out[k][0]).toContain('Look up the whole address before you give it'); expect(out[k][1]).toContain('a part of that address is left out here'); for (const t of out[k]) { expect(t).not.toMatch(/INVENTED|Give that address|give its address/); } } expect(log).toEqual([]);
  });
  test('is led to nothing that acts, and an address that acts is refused when it is typed', async () => {
    const h = home(), at = led('/cart//add/3/'); log.length = 0; const r = await peep([at, Q, '--browser', 'never'], h); expect(r.exit).toBe(2); expect(r.out).toContain(`on to ${a}/cart//add/3/, an address that may change something, and is not followed there`); const typed = await peep([b + '/cart//add/3/', Q, '--browser', 'never'], h); expect([typed.exit, log]).toEqual([2, []]); expect(typed.out).toContain('may change something');
  });
});
