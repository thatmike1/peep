// an unfinished walk that the first public version began. that version asked for an address whose path begins with two slashes with one of them, and
// a walk of it took such a page from a copy without writing down where the copy came from. so a walk goes on only where nothing in it can be from
// there. the files are made by the real command from copies that lie here, and then get the number of that version and the copies the look they had
import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from 'bun:test';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'fs';
import net from 'net';
import { tmpdir } from 'os';
setDefaultTimeout(60e3);
const ROOT = import.meta.dir + '/..', Q = 'When does the last ferry leave?', WRONG = /23:15|\/wrong/, html = b => `<!doctype html><title>Pier</title><main><h1>Pier</h1>${b}</main>`, page = (t, to) => html(`<p>The last ferry leaves at ${t}.</p><p><a href="/${to}">More</a></p>`), urls = (...p) => `<?xml version="1.0"?><urlset>${p.map(x => `<url><loc>${a}/${x}</loc></url>`).join('')}</urlset>`;
let dir, S, a, n = 0; const log = [], SITE = { '/start': () => html('<p>Harbour.</p><p><a href="/go">Last ferry</a></p><p><a href="/fares">Fares</a></p>'), '/go': () => page('21:40', 'right'), '/en//': () => page('21:40', 'right'), '/right': () => html('<p>A new boat.</p>'), '/wrong': () => html('<p>Of somebody else.</p>'), '/fares': () => html('<p>It costs 9 euros.</p>'), '/list.xml': () => urls('right', 'fares') };
beforeAll(async () => { dir = mkdtempSync(tmpdir() + '/wr-sw-'); S = net.createServer(c => { c.on('error', () => {}); c.once('data', d => { const p = d.toString('latin1').split(' ')[1], got = SITE[p]?.() || '', b = got.to ? '' : got; log.push(p); c.end(`HTTP/1.1 ${got.to ? 302 : b ? 200 : 404} x\r\n${got.to ? `location: ${a}${got.to}\r\n` : ''}content-type: ${p.endsWith('.xml') ? 'application/xml' : 'text/html'}\r\ncontent-length: ${Buffer.byteLength(b)}\r\nconnection: close\r\n\r\n${b}`); }); }); await new Promise(ok => S.listen(0, '127.0.0.1', ok)); a = `http://127.0.0.1:${S.address().port}`; });
afterAll(() => { S.close(); rmSync(dir, { recursive: true, force: true }); });

async function start(h, ...cmd) { log.length = 0; const c = Bun.spawn([process.execPath, ...cmd], { env: { ...process.env, WEB_READER_HOME: h, WEB_READER_NO_MODEL: '1', WEB_READER_CHROME: '/nowhere', PULSE_SINK: 'agent_silence' }, stdin: 'ignore', stdout: 'pipe', stderr: 'pipe' }), [o, e] = await Promise.all([new Response(c.stdout).text(), new Response(c.stderr).text()]); return { exit: await c.exited, out: (o + e).trim(), asked: [...log] }; }
const peep = (h, ...x) => start(h, ROOT + '/peep.js', ...x), KINDS = { answer: ['--crawl', Q], links: ['--crawl', 'Is there a lighthouse?'], text: ['--crawl', '--text'], map: ['--map', '--depth', '3'] };
const copy = async (h, at, { final = at, via = 'request', body, own }) => { const r = await start(h, '-e', `import { save } from ${JSON.stringify(ROOT + '/src/get.js')}; save(${JSON.stringify(a + at)}, ${JSON.stringify({ status: 200, type: 'html', via, url: a + final, body, own })});`); if (r.exit) throw Error(r.out); };
// the walk takes its second page from a copy when there is one. what is done to the copies afterwards is what became of them until the walk goes on
async function begun(kind, { body, then, first = '/start', at = '/go', pages = '2', runs = 1, v = 1, change } = {}) {
  const h = `${dir}/h${n++}`, [mode, ...x] = KINDS[kind]; mkdirSync(h, { mode: 0o700 }); if (body) await copy(h, at, { body }); const r = await peep(h, mode, a + first, ...x, '--pages', pages, '--pause', '0'), id = /--resume (\w+)/.exec(r.out)?.[1]; if (!id) throw Error(r.out); for (let i = 1; i < runs; i++) await peep(h, '--resume', id, '--pages', pages); const file = `${h}/walks/${id}.json`, s = JSON.parse(readFileSync(file, 'utf8'));
  if (body) { expect(r.asked).not.toContain(at); if (first !== at) expect(s.done.find(d => d.url === a + at).copy).toBe(true); } s.v = v; if (v === 1) unmark(h, s); change?.(s); writeFileSync(file, JSON.stringify(s), { mode: 0o600 }); if (then) await then(h); return { h, id, file, state: () => [readFileSync(file, 'utf8'), statSync(file).mtimeMs, readdirSync(h + '/walks').length] };
}
// that version put no mark on the rules it read, in the walk and in the list of rules that all walks share
function unmark(h, s) { delete s.robots?.own; const f = h + '/site-rules.json', L = JSON.parse(readFileSync(f, 'utf8')); for (const k in L) delete L[k].own; writeFileSync(f, JSON.stringify(L), { mode: 0o600 }); }
const clear = h => rmSync(h + '/pages', { recursive: true });
// nothing of it is told, in words or as data, nobody is asked, and the file is what it was
async function refused(w, name) { const was = w.state(); for (const x of [[], ['--json']]) { const r = await peep(w.h, '--resume', w.id, ...x); expect([name, x, r.exit, r.asked, WRONG.exec(r.out)?.[0]]).toEqual([name, x, 2, [], undefined]); expect(r.out).toContain('Begin a new one with --crawl or --map'); } expect([name, w.state()]).toEqual([name, was]); }

describe('a walk of the first version that took a page from a copy', () => {
  test('is not gone on with when the copy was led to such an address: neither the answer, nor the text, nor a link of it is told or asked for', async () => { for (const kind of Object.keys(KINDS)) { const w = await begun(kind, { body: page('23:15', 'wrong'), then: h => copy(h, '/go', { final: '//en/', body: page('23:15', 'wrong') }) }); expect(w.state()[0]).toContain('/wrong'); await refused(w, kind); } });
  test('nor when nobody can say any more where the copy came from', async () => {
    const body = page('23:15', 'wrong'), GONE = { 'sent on, by a way that is not written down': h => copy(h, '/go', { final: '/en/', body }), 'made by the browser': h => copy(h, '/go', { via: 'browser', body }), 'removed since': clear, 'replaced since': h => copy(h, '/go', { body: page('21:40', 'right') }) };
    for (const [name, then] of Object.entries(GONE)) for (const kind of ['answer', 'map']) await refused(await begun(kind, { body, then }), `${name}, ${kind}`);
  });
  test('nor when it only may have begun with a list from a copy', async () => { await refused(await begun('answer', { first: '/list.xml', pages: '1' }), 'a list'); });
  test('goes on when the copy is still here and came from that very address', async () => { for (const kind of Object.keys(KINDS)) { const r = await peep(...(({ h, id }) => [h, '--resume', id])(await begun(kind, { body: page('21:40', 'right') }))); expect([kind, r.exit, r.asked.toSorted()]).toEqual([kind, kind === 'links' ? 1 : 0, ['/fares', '/right', '/robots.txt']]); if (kind === 'answer') expect(r.out).toContain('21:40'); } });
  test('a new walk after that asks the site itself', async () => { const body = page('23:15', 'wrong'), w = await begun('answer', { body, then: h => copy(h, '/go', { final: '//en/', body }) }), r = await peep(w.h, '--crawl', a + '/start', Q, '--pause', '0'); expect([r.exit, r.asked.includes('/go'), r.out.includes('21:40'), WRONG.test(r.out)]).toEqual([0, true, true, false]); });
  test('nor does a new walk take a copy that was sent on, wherever it says it ended', async () => { for (const final of ['//en/', '/en/']) { const h = `${dir}/h${n++}`; mkdirSync(h, { mode: 0o700 }); await copy(h, '/go', { final, body: page('23:15', 'wrong') }); const r = await peep(h, '--crawl', a + '/start', Q, '--pause', '0'); expect([final, r.exit, r.asked.toSorted(), WRONG.test(r.out)]).toEqual([final, 0, ['/fares', '/go', '/right', '/robots.txt', '/start'], false]); } });
  test('one that this version made is used, also where the site sent it on', async () => { const h = `${dir}/h${n++}`; mkdirSync(h, { mode: 0o700 }); await copy(h, '/go', { final: '/end', body: page('21:40', 'right'), own: true }); const r = await peep(h, '--crawl', a + '/start', Q, '--pause', '0'); expect([r.exit, r.asked.toSorted(), r.out.includes('21:40')]).toEqual([0, ['/fares', '/right', '/robots.txt', '/start'], true]); });
  test('names no more of an address than may be printed', async () => { SITE['/start'] = (was => () => was().replace('"/go"', '"/go?guest=INVENTED"'))(SITE['/start']); const w = await begun('answer', { at: '/go?guest=INVENTED', body: page('23:15', 'wrong'), then: clear }), r = await peep(w.h, '--resume', w.id); expect([r.exit, r.asked, r.out.includes('INVENTED')]).toEqual([2, [], false]); SITE['/start'] = () => html('<p>Harbour.</p><p><a href="/go">Last ferry</a></p><p><a href="/fares">Fares</a></p>'); });
});

describe('what goes on as ever', () => {
  test('a walk of the first version that asked the site for every page, also with slashes further on in a path', async () => { for (const kind of Object.keys(KINDS)) { const w = await begun(kind, { then: clear }), r = await peep(w.h, '--resume', w.id); expect([kind, r.exit, r.asked[0], r.asked.toSorted()]).toEqual([kind, kind === 'links' ? 1 : 0, '/robots.txt', ['/fares', '/right', '/robots.txt']]); } const w = await begun('answer', { first: '/en//', pages: '1', then: clear }), r = await peep(w.h, '--resume', w.id); expect([r.exit, r.asked, r.out.includes('21:40')]).toEqual([0, ['/robots.txt', '/right'], true]); });
  test('one that goes on and stops again is a walk of this version from then on', async () => { const w = await begun('answer', { then: clear }), r = await peep(w.h, '--resume', w.id, '--pages', '1'); expect([r.asked[0], r.asked.length, JSON.parse(w.state()[0]).v]).toEqual(['/robots.txt', 2, 2]); const s = await peep(w.h, '--resume', w.id); expect([s.exit, s.asked.length]).toEqual([0, 1]); });
  test('a walk of this version, whatever became of its copies', async () => { for (const kind of Object.keys(KINDS)) { const w = await begun(kind, { body: page('21:40', 'right'), v: 2, then: clear }), r = await peep(w.h, '--resume', w.id); expect([kind, r.exit, r.asked.toSorted()]).toEqual([kind, kind === 'links' ? 1 : 0, ['/fares', '/right']]); } const w = await begun('answer', { v: 2, first: '/list.xml', pages: '1' }), r = await peep(w.h, '--resume', w.id); expect(r.asked.toSorted()).toEqual(['/fares', '/right']); });
});

// where robots.txt led to an address with two slashes, that version went by the file with one of them, and wrote down nothing of it. here the site gives
// one file to the walk that begins and another one to the walk that goes on, which is what it comes to
describe('the rules that a walk of the first version went by', () => {
  const rules = (...L) => ['User-agent: *', ...L].join('\n') + '\n', by = x => { if (x) SITE['/robots.txt'] = () => x; else delete SITE['/robots.txt']; }, led = { to: '//rules.txt' }, rest = t => { const { last, ...s } = JSON.parse(t); return s; };
  // two pages are read, /start and /go. /fares and /right wait
  const ruledBy = async (kind, was, now, more = {}) => { by(was); let w; try { w = await begun(kind, { then: clear, ...more }); } finally { by(now); } return w; };
  // robots.txt alone is asked for, and not again where it was read, nothing the walk holds is told, and its file keeps all but the time of the last request
  async function ends(name, w, why, first = ['/robots.txt'], then = []) { const was = rest(w.state()[0]); for (const x of [[], ['--json']]) { const r = await peep(w.h, '--resume', w.id, ...x); const asked = x.length ? then : first; expect([name, x, r.exit, r.asked, /21:40|Harbour|\/(?:start|go|fares|right|wrong|other)\b/.exec(r.out)?.[0]]).toEqual([name, x, 2, asked, undefined]); expect(r.out).toContain(why); if (!asked.length) expect(r.out).toContain('Nothing was asked'); } expect([name, rest(w.state()[0])]).toEqual([name, was]); }
  beforeAll(() => { SITE['/other.xml'] = () => urls('wrong'); }); afterAll(() => by());
  test('are asked for again, and where they cannot be had it is not gone on with', async () => {
    for (const kind of Object.keys(KINDS)) await ends(kind, await ruledBy(kind, '', led), 'was not asked for', undefined, ['/robots.txt']); by({ to: '/plain-rules' }); SITE['/plain-rules'] = () => rules('Disallow: /none');
    // where they are elsewhere at an ordinary address, they are read there
    const w = await ruledBy('answer', rules('Disallow: /none'), { to: '/plain-rules' }), r = await peep(w.h, '--resume', w.id); expect([r.exit, r.asked.slice(0, 2), r.asked.slice(2).toSorted()]).toEqual([0, ['/robots.txt', '/plain-rules'], ['/fares', '/right']]);
  });
  test('allowed too much: what waits and may not be read is not asked for, and not in a map', async () => {
    for (const kind of Object.keys(KINDS)) for (const x of [[], ['--json']]) { const w = await ruledBy(kind, '', rules('Disallow: /fares')), r = await peep(w.h, '--resume', w.id, ...x); expect([kind, r.asked]).toEqual([kind, ['/robots.txt', '/right']]); if (kind === 'map') { const told = x.length ? r.out.split('\n').map(l => JSON.parse(l)).find(l => l.type === 'end').urls.map(u => u.url) : r.out.split('\n').map(l => l.split(' ')[0]); expect([told.includes(a + '/right'), told.includes(a + '/fares')]).toEqual([true, false]); } }
    for (const kind of ['answer', 'map']) await ends(kind, await ruledBy(kind, '', rules('Disallow: /go')), 'it has read a page that robots.txt asks to leave alone');
  });
  test('allowed too little, or named a list of its own: it is not gone on with', async () => {
    for (const kind of ['answer', 'map']) await ends(kind, await ruledBy(kind, rules('Disallow: /fares'), ''), 'it has left an address alone that robots.txt allows');
    for (const pages of ['1', '2']) for (const kind of ['answer', 'map']) await ends(`${kind}, ${pages}`, await ruledBy(kind, rules(`Sitemap: ${a}/other.xml`), rules(`Sitemap: ${a}/list.xml`), { pages }), 'it has a sitemap that robots.txt does not name');
    // one that was only noted, since it is at another origin
    await ends('noted', await ruledBy('answer', rules('Sitemap: http://127.0.0.2:9/other.xml'), ''), 'it has a sitemap that robots.txt does not name');
  });
  // a list of lists. what it names and was not read has a note of its address and the reason, and nothing there says that it came out of a list
  const index = (...L) => `<?xml version="1.0"?><sitemapindex>${L.map(x => `<sitemap><loc>${/^http/.test(x) ? x : a + x}</loc></sitemap>`).join('')}</sitemapindex>`, FAR = 'http://127.0.0.2:9/far.xml', TOP = () => `Sitemap: ${a}/top.xml`, lists = (n, at = '/m') => Array.from({ length: n }, (_, i) => `${at}${i}.xml`);
  function top(...L) { SITE['/top.xml'] = () => index(...L); for (const l of L) if (l.startsWith('/')) SITE[l] ||= () => urls('right'); }
  const unread = async (w, ...x) => { const r = await peep(w.h, '--resume', w.id, '--json', ...x); expect([r.exit === 2, r.asked[0], r.asked.filter(p => p.endsWith('.xml'))]).toEqual([false, '/robots.txt', []]); return r.out.split('\n').map(l => JSON.parse(l)).find(l => l.type === 'end').sitemaps.unread; };
  for (const [name, L, n, why] of [['more than there is room for', lists(12), 3, /^is one more than 10/], ['at another origin', ['/m0.xml', FAR], 1, /^is at another origin/], ['more than are written down', lists(70), 50, /^is one more than 10/]]) test(`name one list, and what that names was not all read, ${name}: it goes on, after one run and after more, with the same rules and with one more that is about nothing in it`, async () => {
    for (const [runs, more] of [[1, []], [1, ['Disallow: /none']], [2, []], [3, ['Disallow: /none']]]) {
      top(...L); const R = [TOP(), 'Disallow: /closed'], make = () => ruledBy('answer', rules(...R), rules(...R, ...more), { pages: '1', runs }), w = await make(), U = await unread(w); expect([name, runs, more, U.length, U.filter(u => !why.test(u.why))]).toEqual([name, runs, more, n, []]);
      // after one run it is known that a list named them. after more it is not, and then they are counted and their addresses are not told
      expect([name, runs, more, U.filter(u => u.url === '[left out]').length]).toEqual([name, runs, more, runs > 1 ? n : 0]);
      if (runs === 2) { const v = await make(), r = await peep(v.h, '--resume', v.id); expect([name, r.out.includes(n > 1 ? `[${n} sitemaps not read: [left out] ` : '[sitemap not read: [left out] '), /\/m1[01]\.xml|far\.xml/.test(r.out)]).toEqual([name, true, false]); }
    }
  });
  const why = 'it has read a sitemap that robots.txt asks to leave alone', shut = () => rules(TOP(), 'Disallow: /shut/');
  for (const runs of [1, 2]) test(`close a list that was read: it is not gone on with, since nothing says which address came from there, runs: ${runs}`, async () => {
    top('/shut/m.xml', '/m0.xml'); for (const kind of runs > 1 ? ['answer', 'map'] : Object.keys(KINDS)) { const w = await ruledBy(kind, rules(TOP()), shut(), { pages: '1', runs }); expect(JSON.parse(w.state()[0]).lists.map(l => [l.url.slice(a.length), l.deep, l.state])).toContainEqual(['/shut/m.xml', 1, 'read']); await ends(`${kind}, ${runs}`, w, why); }
  });
  test('close one that only led on, or that they name themselves: the same. one that gave nothing or was not asked for is no reason to stop', async () => {
    SITE['/shut/led.xml'] = () => ({ to: '/m0.xml' }); top('/shut/led.xml'); await ends('led on', await ruledBy('answer', rules(TOP()), shut(), { pages: '1' }), why);
    const own = ['Sitemap: /shut/m.xml', TOP()]; await ends('named by them', await ruledBy('answer', rules(...own), rules(...own, 'Disallow: /shut/'), { pages: '1' }), why);
    for (const [name, L] of [['gave nothing', ['/shut/none.xml', '/m0.xml']], ['not read', [...lists(11), '/shut/m.xml']]]) { SITE['/shut/none.xml'] = () => ''; top(...L); for (const runs of [1, 2]) expect([name, runs, (await unread(await ruledBy('answer', rules(TOP()), shut(), { pages: '1', runs }))).length > 0]).toEqual([name, runs, true]); }
  });
  test('were closed to a list for the version before, and it is open: it was left alone for nothing', async () => {
    top('/m0.xml'); await ends('left alone', await ruledBy('answer', rules(TOP()), rules(TOP()), { pages: '1', runs: 2, change: s => { const l = s.lists.find(l => l.deep); l.state = 'failed'; delete l.count; s.unlisted.push({ url: l.url, why: 'robots.txt asks to leave it' }); } }), 'it has left an address alone that robots.txt allows');
  });
  test('were others in an earlier run, and only the last ones are written down: a list of those ends it where it can be told from what a list named, and else its address is not told', async () => {
    const why = 'it has a sitemap that robots.txt does not name', later = s => { s.robots.sitemaps = s.robots.sitemaps.filter(x => x !== FAR); s.spent.runs = 2; }, was = (...L) => rules(`Sitemap: ${FAR}`, ...L), look = w => JSON.stringify((({ lists, unlisted, queue, done, skips }) => [lists, unlisted, queue.map(q => q.url), done.map(d => d.url), skips])(JSON.parse(w.state()[0]))).replaceAll(a, '');
    // no list was read, or all that one gave is found again
    await ends('no list', await ruledBy('answer', was(), '', { pages: '1', change: later }), why); SITE['/top.xml'] = () => urls('right'); await ends('a list of pages', await ruledBy('answer', was(TOP()), rules(TOP()), { pages: '1', change: later }), why); top('/m0.xml'); await ends('a list of lists', await ruledBy('answer', was(TOP()), rules(TOP()), { pages: '1', change: later }), why);
    // the last rules named it, and those of now don't
    top('/m0.xml', FAR); for (const runs of [1, 2]) await ends(`named by the last, ${runs}`, await ruledBy('answer', was(TOP()), rules(TOP()), { pages: '1', runs }), why);
    // the very same is written down where a list named one address twice and the rules the other, and where the list named both
    top('/m0.xml', '/m0.xml'); const one = await ruledBy('answer', was(TOP()), rules(TOP()), { pages: '1', change: later }); top('/m0.xml', FAR); const two = await ruledBy('answer', rules(TOP()), rules(TOP()), { pages: '1', runs: 1, change: later }); expect(look(one)).toBe(look(two)); expect(look(one)).toContain(FAR);
    for (const w of [one, two]) { expect((await unread(w, '--pages', '1')).map(u => u.url)).toEqual(['[left out]']); expect(w.state()[0]).not.toContain(FAR); }
    // where the notes ended before there was no room for another list, nobody knows what is missing
    top('/m0.xml', ...Array.from({ length: 60 }, (_, i) => `http://127.0.0.2:9/f${i}.xml`)); for (const [runs, more] of [[2, []], [1, ['Disallow: /none']]]) await ends(`many, ${runs}`, await ruledBy('answer', rules(TOP()), rules(TOP(), ...more), { pages: '1', runs }), 'it has met more addresses than it wrote down');
    const same = await ruledBy('answer', rules(TOP()), rules(TOP()), { pages: '1' }); expect((await unread(same)).length).toBe(50);
  });
  test('were the same: it goes on, with what they left alone and the lists they named', async () => { for (const kind of Object.keys(KINDS)) { const R = rules('Disallow: /fares', `Sitemap: ${a}/list.xml`, 'Sitemap: http://127.0.0.2:9/more.xml'), w = await ruledBy(kind, R, R), r = await peep(w.h, '--resume', w.id); expect([kind, r.asked, r.out.includes('goes on after 2 pages')]).toEqual([kind, ['/robots.txt', '/right'], true]); } });
  test('changed since, and all of it fits them still: it goes on, also after more than one run', async () => { const w = await ruledBy('answer', '', rules('Disallow: /none', `Sitemap: ${a}/list.xml`), { change: s => { s.spent.runs = 3; } }), r = await peep(w.h, '--resume', w.id); expect([r.exit, r.asked[0], r.asked.slice(1).toSorted()]).toEqual([0, '/robots.txt', ['/fares', '/list.xml', '/right']]); });
  test('in the list that all walks share count only with the mark of this version', async () => {
    // the version before may have read them after a walk of this version stopped. they are read again then, and what they named is not taken up
    const later = (w, x) => { const f = w.h + '/site-rules.json'; writeFileSync(f, JSON.stringify({ [a]: { at: Date.now(), status: 200, state: 'read', rules: [{ allow: false, path: '/fares' }], delay: 0, named: false, sitemaps: [a + '/other.xml'], ...x } }), { mode: 0o600 }); };
    for (const [own, asked] of [[undefined, ['/fares', '/right', '/robots.txt']], [true, ['/other.xml', '/right', '/wrong']]]) { const w = await ruledBy('answer', '', '', { v: 2 }); later(w, { own }); const r = await peep(w.h, '--resume', w.id); expect([own, r.asked.toSorted()]).toEqual([own, asked]); }
    // and what this version read a moment ago does for an older walk as well, without a request
    const w = await ruledBy('answer', '', ''); later(w, { own: true, rules: [], sitemaps: [] }); const r = await peep(w.h, '--resume', w.id); expect([r.exit, r.asked.toSorted()]).toEqual([0, ['/fares', '/right']]);
  });
  test('are not asked for while the site is left alone after a refusal', async () => { const w = await ruledBy('answer', '', ''); writeFileSync(w.h + '/probe.mjs', `import { rests } from ${JSON.stringify(ROOT + '/src/get.js')}; rests(${JSON.stringify(a)}, 'answered 429', 429, 'read');`); await start(w.h, w.h + '/probe.mjs'); const was = w.state(); await ends('held', w, 'the site said no', []); expect(w.state()).toEqual(was); });
});

test('a list of addresses that was read under such an address ends a walk too, and one that only waits does not', async () => { for (const state of ['read', 'moved']) await refused(await begun('answer', { change: s => { s.lists.push({ url: a + '//map.xml', deep: 0, state, count: 2 }); } }), state); const w = await begun('answer', { change: s => { s.lists.push({ url: a + '//map.xml', deep: 0, state: 'waits' }); } }), r = await peep(w.h, '--resume', w.id); expect(r.asked.toSorted()).toEqual(['/fares', '/right', '/robots.txt']); });
test('a new walk has a number that the first version does not take up, and one with a later number is left alone', async () => { const w = await begun('answer', { v: 2 }), fresh = `${dir}/h${n++}`; mkdirSync(fresh, { mode: 0o700 }); await peep(fresh, '--crawl', a + '/start', Q, '--pages', '1', '--pause', '0'); expect(JSON.parse(readFileSync(`${fresh}/walks/${readdirSync(fresh + '/walks').find(f => /^\w{8}\.json$/.test(f))}`, 'utf8')).v).toBe(2); const later = await begun('answer', { v: 3 }), was = later.state(), r = await peep(later.h, '--resume', later.id); expect([r.exit, r.asked, later.state()]).toEqual([64, [], was]); });
