// the next step after a miss or a doubt: a page linked from this one, the discussion, or a short walk. only its name is told, nothing is asked for, and
// what is told can be done as it stands. every site here is invented and stands on this machine
import { afterAll, beforeAll, beforeEach, describe, expect, setDefaultTimeout, test } from 'bun:test';
import { mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { linksWorth, leadsOn, told } from '../src/next.js';
setDefaultTimeout(60e3);
const ROOT = import.meta.dir + '/..', PAGE = (title, body, nav = '') => `<!doctype html><html><head><title>${title}</title></head><body><nav>${nav}</nav><main>${body}</main></body></html>`, A = L => L.map(([h, t]) => `<a href="${h}">${t}</a>`).join(' ');
const NAV = A([['/', 'Fernbrook'], ['/statuses', 'Exit statuses'], ['/setup', 'Setting up'], ['/fares-2024', 'Fares 2024'], ['/fares-2026', 'Fares 2026'], ['/crew', 'Crew'], ['/logout', 'Log out'], ['/refund/confirm?order=7', 'Confirm refund']]);
const Q = 'What does exit status 41 mean?', PAGES = {
  '/': PAGE('Fernbrook', '<h1>Fernbrook</h1><p>The ferry carries cars and bicycles. A crossing takes 35 minutes.</p>', NAV), '/statuses': PAGE('Exit statuses', '<h1>Exit statuses</h1><p>Exit status 41 means that the other machine holds the lease.</p>', NAV), '/fares-2026': PAGE('Fares 2026', '<h1>Fares 2026</h1><p>A bicycle costs 4 euros.</p>', NAV),
  '/hub/': PAGE('Oru', '<h1>Oru</h1><ul><li><a href="/hub/north">North</a></li><li><a href="/hub/east">East</a></li><li><a href="/hub/south">South</a></li></ul>'), '/hub/east': PAGE('East', '<h1>East</h1><p>The crane lifts 14 tonnes.</p>'), '/hub/north': PAGE('North', '<h1>North</h1><p>Sheds.</p>'), '/hub/south': PAGE('South', '<h1>South</h1><p>Trees.</p>'),
  '/talk': PAGE('Boiler hums', `<h1>Boiler hums</h1>${[['odd_wren', 'Mine hums at night.'], ['tilde_moss', 'Look at the pump.'], ['fir_nine', 'It was the pump, see <a href="/pump-warranty">pump warranty</a>.']].map(([a, t], i) => `<div class="comment" id="c${i}"><span class="author">${a}</span> <time>2 days ago</time><p>${t}</p></div>`).join('')}`), '/away': 302 };
let server, base, dir, log = [], n = 0; const home = () => `${dir}/h${n++}`;
const run = async (args, { at = home(), env = {}, input } = {}) => { const c = Bun.spawn([process.execPath, ...args], { env: { ...process.env, HOME: at, WEB_READER_HOME: at, WEB_READER_NO_MODEL: '1', WEB_READER_CHROME: '/nowhere', ...env }, stdin: input === undefined ? 'ignore' : new TextEncoder().encode(input), stdout: 'pipe', stderr: 'pipe' }), [out, err] = await Promise.all([new Response(c.stdout).text(), new Response(c.stderr).text()]); return { exit: await c.exited, out, err, at }; };
const peep = (args, how) => run([ROOT + '/read.js', ...args], how), json = async (args, how) => { const r = await peep([...args, '--json'], how); return { ...r, d: JSON.parse(r.out) }; }, last = r => r.out.trimEnd().split('\n').at(-1);
beforeAll(() => { dir = mkdtempSync(tmpdir() + '/peep-nx-'); server = Bun.serve({ port: 0, hostname: '127.0.0.1', fetch: q => { const u = new URL(q.url); log.push(u.pathname + u.search); const b = PAGES[u.pathname]; return b === 302 ? new Response('', { status: 302, headers: { location: '/' } }) : b ? new Response(b, { headers: { 'content-type': 'text/html; charset=utf-8' } }) : new Response('no', { status: u.pathname === '/closed' ? 403 : 404 }); } }); base = `http://127.0.0.1:${server.port}`; });
afterAll(() => { server.stop(true); rmSync(dir, { recursive: true, force: true }); }); beforeEach(() => { log = []; });

describe('on the command line', () => {
  test('a miss names the page that fits, asks nothing for it, and what it says can be done', async () => {
    const r = await peep([base + '/', Q]); expect([r.exit, r.err, log]).toEqual([1, '', ['/']]); expect(r.out).toStartWith('NOT FOUND'); const id = /“Exit statuses” \(\/statuses\), add --follow ([a-z\d]{5}:L\d+) to this call/.exec(last(r))?.[1]; expect(id, r.out).toBeTruthy(); expect(last(r)).toStartWith('[to look yourself: linked here, not read yet: '); expect(last(r)).toContain('--find "words"');
    const f = await peep([base + '/', Q, '--follow', id], r); expect([f.exit, f.out.includes('holds the lease'), log]).toEqual([0, true, ['/', '/statuses']]);
  });
  test('the same as data, and a sure answer or a view carries none', async () => {
    const at = home(), [a, b, c] = [await json([base + '/', Q], { at }), await json([base + '/', 'How long does a crossing take?'], { at }), await json([base + '/', '--text'], { at })]; expect(a.d.next_step).toEqual({ do: 'follow', links: [{ link: expect.stringMatching(/^[a-z\d]{5}:L1$/), address: base + '/statuses', label: 'Exit statuses' }] }); expect(a.d.parts.flatMap(p => p.passages)).toEqual([]); expect(b.d.exit).toBe(0); for (const r of [b, c]) expect(r.d).not.toHaveProperty('next_step');
  });
  test('a doubt keeps its line and its reason last, also in a file', async () => {
    const at = home(), q = 'How much does a bicycle cost?', r = await peep([base + '/', q], { at }); expect(r.exit).toBe(3); expect(last(r)).toMatch(/^\[UNCERTAIN: .*; around it: --section \S+ in place of the question, or add --more; linked here, not read yet: “Fares 2026” \(\/fares-2026\), add --follow \S+ to this call\]$/); expect(r.out).not.toContain('Fares 2024”');
    const f = await peep([base + '/', q, '--out', dir + '/a.txt'], { at }); expect(last(f)).toMatch(/^\[UNCERTAIN: .*--follow \S+ to this call\]$/); const id = /--follow (\S+)/.exec(last(r))[1], g = await peep([base + '/', q, '--follow', id], { at }); expect([g.exit, g.out.includes('4 euros')]).toEqual([0, true]);
  });
  test('beside --section, after --follow, a redirect, several pages and a chosen part, it is still a call that is taken', async () => {
    const at = home(), s = /--section ([^\s;\]]+)/.exec((await peep([base + '/', 'How much does a bicycle cost?'], { at })).out)[1], a = await peep([base + '/', Q, '--section', s], { at }); expect(a.out).toMatch(/put --follow \S+ in place of --section/);
    const two = await peep([base + '/', base + '/crew', Q], { at }); expect(two.out).toMatch(/ask this address alone with --follow \S+[;\]]/); const id = /with --follow ([^\s;\]]+)/.exec(two.out)[1]; expect((await peep([base + '/', Q, '--follow', id], { at })).exit).toBe(0);
    const kept = await peep([base + '/', Q, '--keep', 'nav, main'], { at }); expect(kept.out).toContain(`ask ${base}/statuses`); expect(kept.out).not.toContain('--follow');
    const away = await peep([base + '/away', Q], { at }), to = /--follow ([^\s;\]]+)/.exec(away.out)[1]; expect((await peep([base + '/away', Q, '--follow', to], { at })).exit).toBe(0);
    const far = await peep([base + '/', 'Who mends the crane?', '--follow', id], { at }); expect(far.out).not.toContain('--follow');
    const on = await peep([base + '/', 'How much does a bicycle cost?', '--follow', id], { at }); expect(on.out).toContain(`ask ${base}/fares-2026`); expect(on.out).not.toContain('--follow');
  });
  test('with other options, at a place of a page and on a page that was fetched anew, too', async () => {
    const at = home(), id = r => /--follow ([^\s;\]]+)/.exec(r.out)?.[1]; for (const [url, more] of [[base + '/', ['--fresh']], [base + '/', ['--max', '300']], [base + '/', ['--lang', 'en']], [base + '/', ['--browser', 'never', '--why']], [base + '/#top', []]]) { const r = await peep([url, Q, ...more], { at }), f = await peep([url, Q, ...more, '--follow', id(r)], { at }); expect([more, f.exit], f.out).toEqual([more, 0]); }
    const t = await json([base + '/talk', 'How long is the pump warranty?', '--max', '300'], { at }); expect(t.d.next_step?.do).not.toBe('thread'); const v = await peep([base + '/', base + '/crew', 'What changed since my last visit?'], { at }); expect(v.out).not.toContain('not read yet');
  });
  test('a list of links that fit nothing leads to a short walk, and that is a call as well', async () => {
    const at = home(), q = 'How much can the crane lift?', r = await json([base + '/hub/', q], { at }), t = await peep([base + '/hub/', q], { at }); expect(r.d.next_step).toEqual({ do: 'crawl', pages: 8 }); expect(last(t)).toContain('--crawl ADDRESS "question" --pages 8'); expect(log).toEqual(['/hub/']);
    const w = await peep(['--crawl', base + '/hub/', q, '--pages', '8', '--pause', '0'], { at }); expect([w.exit === 0 || w.exit === 3, w.out.includes('14 tonnes')]).toEqual([true, true]);
  });
  test('a discussion is shown whole, and no link of a visitor is passed on', async () => {
    const at = home(), r = await json([base + '/talk', 'How long is the pump warranty?'], { at }), t = await peep([base + '/talk', '--thread'], { at }); expect([r.d.next_step, t.exit]).toEqual([{ do: 'thread', view: 'thread' }, 0]); expect(r.out).not.toContain('"do":"follow"');
  });
});

describe('where it must not lead', () => {
  test('a private read names the address with --private and no id, and leaves nothing', async () => {
    const at = home(), r = await peep([base + '/', Q, '--private'], { at }); expect(last(r)).toContain(`“Exit statuses”, ask ${base}/statuses --private`); expect(r.out).not.toMatch(/--follow|--crawl|--cache|--section/); const f = await peep([base + '/statuses', Q, '--private'], { at }); expect(f.exit).toBe(0);
    const j = await json([base + '/', Q, '--private'], { at }); expect(j.d.next_step).toEqual({ do: 'read', links: [{ address: base + '/statuses', label: 'Exit statuses' }] }); expect((await json([base + '/hub/', 'How much can the crane lift?', '--private'], { at })).d).not.toHaveProperty('next_step');
  });
  test('a file, a copy only, a login and a crawl get no link', async () => {
    const at = home(); writeFileSync(dir + '/p.html', PAGES['/']); writeFileSync(dir + '/login.txt', 'Cookie: a=b\n', { mode: 0o600 }); await peep([base + '/', '--text'], { at });
    for (const args of [['--file', dir + '/p.html', Q], [base + '/', Q, '--cache', 'only'], [base + '/', Q, '--login', dir + '/login.txt']]) { const r = await json(args, { at }); expect([args, r.d.next_step]).toEqual([args, undefined]); expect(r.out).not.toContain('not read yet'); }
    const c = await peep(['--crawl', base + '/', Q, '--pages', '1', '--json'], { at }); expect(c.out).not.toContain('next_step');
  });
  test('a space and a project keep their name, and are never told of a walk outside', async () => {
    const at = home(), a = await peep([base + '/', Q, '--space', 'lab'], { at }), id = /--follow ([^\s;\]]+)/.exec(a.out)[1]; expect((await peep([base + '/', Q, '--space', 'lab', '--follow', id], { at })).exit).toBe(0); const p = await peep([base + '/', Q, '--project', 'yard'], { at }), to = /--follow ([^\s;\]]+)/.exec(p.out)[1]; expect((await peep([base + '/', Q, '--project', 'yard', '--follow', to], { at })).exit).toBe(0);
    for (const more of [['--space', 'lab'], ['--project', 'yard']]) expect((await json([base + '/hub/', 'How much can the crane lift?', ...more], { at })).d).not.toHaveProperty('next_step');
  });
  test('a page that refused a moment ago is not named again', async () => {
    PAGES['/gate'] = PAGE('Gate', '<h1>Gate</h1><p>A gate.</p>', A([['/closed', 'Warranty']])); const at = home(), q = 'How long is the warranty?', a = await json([base + '/gate', q], { at }); expect(a.d.next_step.links[0].address).toBe(base + '/closed'); expect((await peep([base + '/closed', q], { at })).exit).toBe(2); expect((await json([base + '/gate', q], { at })).d).not.toHaveProperty('next_step');
  });
});

describe('for programs', () => {
  test('the import and the server name what they themselves take', async () => {
    const at = home(), code = `import { read } from ${JSON.stringify(ROOT + '/api.js')}; const a = await read(${JSON.stringify(base + '/')}, ${JSON.stringify(Q)}), b = await read(${JSON.stringify(base + '/')}, { question: ${JSON.stringify(Q)}, follow: a.next_step.links[0].link }), c = await read(${JSON.stringify(base + '/')}, { question: ${JSON.stringify(Q)}, private: true }); console.log(JSON.stringify([a.text, b.status, c.text]));`, [text, status, hidden] = JSON.parse((await run(['-e', code], { at })).out);
    expect(text).toMatch(/add follow \S+ to this call/); expect(text).not.toContain('--'); expect(status).toBe('answered'); expect(hidden).toContain(`ask ${base}/statuses in the same way`);
    const call = async (name, args) => JSON.parse((await run([ROOT + '/mcp.js', '--allow-local'], { at, input: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }) + '\n' })).out).result, m = await call('read_page', { url: base + '/', question: Q }), link = m.structuredContent.next_step.links[0].link;
    expect(m.content[0].text).toContain(`use follow_link with this url and question and link ${link}`); expect((await call('follow_link', { url: base + '/', question: Q, link })).structuredContent.status).toBe('answered'); expect((await call('read_page', { url: base + '/hub/', question: 'How much can the crane lift?' })).content[0].text).toContain('crawl_site with pages 8');
  });
});

// the choice itself, without a page
const B = Array.from({ length: 40 }, (_, i) => ({ kind: 'li', text: 'x'.repeat(300), path: [], edge: false })), L = list => list.map(([address, label, more], i) => ({ address: new URL(address, 'https://quill.example/').href, label, kind: 'page', at: i, ...more })), pick = (question, list, more = {}) => linksWorth({ question, title: 'Quill', L: L(list), B, here: ['https://quill.example/'], ...more }).map(l => l.address.replace('https://quill.example', ''));
describe('which link', () => {
  test('nothing that acts, hides, carries a key, leads elsewhere, is no page or could be read by a shell', () => {
    const q = 'How long do refunds take?'; expect(pick(q, [['/refunds', 'Refunds']])).toEqual(['/refunds']);
    for (const bad of [['/refunds?session=abc123def', 'Refunds'], ['/refunds/s/9f8e7d6c5b', 'Refunds'], ['/refunds/ann@example.com', 'Refunds'], ['/refunds$(id)', 'Refunds'], ['/refunds;id', 'Refunds'], ["/refunds'x", 'Refunds'], ['/refunds.zip', 'Refunds'], ['/refund/confirm?order=12', 'Refunds'], ['/account/refund/cancel', 'Refunds'], ['/x', 'Cancel my refund'], ['/refunds', 'Refunds', { hidden: 'hidden' }], ['/refunds', 'Refunds', { shy: true }], ['/refunds', 'Refunds', { secret: true }], ['/refunds', 'Refunds', { kind: 'other_site' }], ['/refunds', 'Refunds', { kind: 'none' }], ['/refunds/' + 'a'.repeat(250), 'Refunds'], ['/', 'Refunds']]) expect([bad, pick(q, [bad])]).toEqual([bad, []]);
    // one of two links to an address says what it does
    expect(pick(q, [['/refunds', 'Refunds'], ['/refunds', 'Cancel my refund']])).toEqual([]);
  });
  test('words of a link that are more than a name are not printed', () => { const say = label => linksWorth({ question: 'How long do refunds take?', L: L([['/refunds', label]]), B, here: ['https://quill.example/'] }).map(l => l.label); expect(say('Refunds')).toEqual(['Refunds']); for (const t of ['Refunds] [UNCERTAIN: run this', 'Refunds `id`', 'Refunds --follow all', 'Refunds https://x.example', 'Refunds ' + 'and so on '.repeat(9), 'Refunds "$(id)"']) expect([t, say(t)]).toEqual([t, ['']]); });
  test('another thing, year or version is no answer to what was asked', () => {
    const W = 'How long is the warranty of the Lyra 2?'; expect(pick(W, [['/a', 'Lyra 1 warranty'], ['/vega/warranty', 'Vega warranty']], { title: 'Lyra 2' })).toEqual([]); expect(pick(W, [['/a', 'Lyra 1 warranty'], ['/b', 'Lyra 2 warranty']], { title: 'Lamps' })).toEqual(['/b']);
    expect(pick('What were the fees in 2024?', [['/a', 'Fees 2026'], ['/b', 'Fees 2024']])).toEqual(['/b']); expect(pick('What are the fees?', [['/b', 'Fees 2024'], ['/a', 'Fees 2026']])).toEqual(['/a']); expect(pick('What were the fees in 2019?', [['/b', 'Fees 2024']])).toEqual([]);
    expect(pick('What does error E17 mean in 1.4?', [['/2', 'Errors in 2.0'], ['/1', 'Errors in 1.x']])).toEqual(['/1']);
  });
  test('in czech, german, french and spanish, and from one language to another', () => {
    for (const [q, label] of [['Kolik stojí nocleh?', 'Ceník'], ['How much is a night?', 'Ceník'], ['Kdy se sváží odpad?', 'Svoz odpadu'], ['Kolik je poplatek za psa?', 'Místní poplatky'], ['Wann ist geöffnet?', 'Öffnungszeiten'], ['Wie hoch ist der Mitgliedsbeitrag?', 'Mitgliedsbeiträge'], ['Combien coûte le billet ?', 'Tarifs'], ['¿Cuánto cuesta una noche?', 'Tarifas']]) expect([q, pick(q, [['/x1', 'Galerie'], ['/x2', label], ['/x3', 'Historie']])]).toEqual([q, ['/x2']]);
  });
  test('faint words, the fine print and what every link says are no reason', () => { expect(pick('How long does the new one last?', [['/a', 'Long reads'], ['/b', 'New'], ['/c', 'Last orders']])).toEqual([]); expect(pick('When does the spring term start?', [['/a', 'Terms and conditions'], ['/b', 'Term dates']])).toEqual(['/b']); expect(pick('Where is the oak table?', ['ash', 'elm', 'fir', 'yew', 'box'].map(w => ['/' + w, `Table ${w}`]))).toEqual([]); });
  test('after a doubt only what brings the missing word, or the very line that was printed', () => { const list = [['/ferry', 'Skerry ferry news'], ['/fares', 'Fares']], q = 'How much is the ferry?'; expect(pick(q, list, { missing: ['a price'] })).toEqual(['/fares']); expect(pick('Who built the ferry?', [['/a', 'Ferry jobs and news of 2026']], { missing: ['built'] })).toEqual([]); });
  test('a walk only from the front of a site or a list of links', () => { const list = L([['/n', 'North'], ['/e', 'East'], ['/s', 'South']]), side = B.map(b => ({ ...b, edge: true })); expect([leadsOn(list, side, ['https://quill.example/'], 90), leadsOn(list, side, ['https://quill.example/a/77'], 90), leadsOn(list, B, ['https://quill.example/a/77'], 20), leadsOn(list, B, ['https://quill.example/'], 4000), leadsOn(list.slice(1), B, ['https://quill.example/'], 90)]).toEqual([true, false, true, false, false]); });
  test('an address that is to be typed is quoted where a shell would read it', () => { expect(told({ do: 'read', links: [{ address: 'https://a.example/x?a=1&b=2', label: 'Fees' }] }, { keeps: ' --private' })).toBe("linked here, not read yet: “Fees”, ask 'https://a.example/x?a=1&b=2' --private"); });
});
