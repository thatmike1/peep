// the standalone program before it is built: what it says under each of its names, and how it is put in place and taken away. the program itself
// is tested in v2-packaging-built.test.js. here Bun stands in for it, told that it was built, and an install gets a small script to copy.
// nothing leaves this machine, and every home folder is a new one
import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from 'bun:test';
import { chmodSync, cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { isAbsolute } from 'path';
setDefaultTimeout(40e3);
const ROOT = import.meta.dir + '/..', DEFINE = 'PEEP_BUILD={"commit":"abc1234","day":"2026-12-25"}'; let dir, n = 0;
beforeAll(() => { dir = mkdtempSync(tmpdir() + '/peep-pa-'); }); afterAll(() => rmSync(dir, { recursive: true, force: true }));
const home = () => { const h = `${dir}/h ${n++}`; mkdirSync(h, { mode: 0o700 }); return h; };
const start = async (cmd, { h = home(), env = {}, path = '/usr/bin', stdin, argv0, cwd } = {}) => { const c = Bun.spawn(cmd, { ...(argv0 ? { argv0 } : {}), ...(cwd ? { cwd } : {}), env: { HOME: h, PATH: path, WEB_READER_NO_MODEL: '1', WEB_READER_CHROME: '/nowhere', ...env }, stdin: stdin === undefined ? 'ignore' : new TextEncoder().encode(stdin), stdout: 'pipe', stderr: 'pipe' }), [out, err] = await Promise.all([new Response(c.stdout).text(), new Response(c.stderr).text()]); return { exit: await c.exited, out, err }; };
// as the program would answer under that name
const as = (name, args, more = {}) => start([process.execPath, '--define', DEFINE, ROOT + '/peep.js', ...args], { argv0: name, ...more }), here = (args, more) => start([process.execPath, ROOT + '/peep.js', ...args], more);

describe('what it calls itself', () => {
  test('every screen of the help fits, in a checkout and under both names, and names only what is there', async () => {
    const { HELP, TOPICS } = await import('../src/help.js'), code = `const { HELP, TOPICS } = await import(${JSON.stringify(ROOT + '/src/help.js')}), { told } = await import(${JSON.stringify(ROOT + '/src/name.js')}); console.log(JSON.stringify([told(HELP), ...Object.values(TOPICS).map(t => told(t, { short: true }))]));`, f = dir + '/help.js'; writeFileSync(f, code);
    for (const [name, cmd] of [['', [f]], ['peep', ['--define', DEFINE, f]], ['peep-reader', ['--define', DEFINE, f]]]) {
      const all = JSON.parse((await start([process.execPath, ...cmd], { argv0: name || undefined })).out), at = ['', ...Object.keys(TOPICS)]; expect(all.length).toBe(at.length); expect(HELP).toContain('{read}');
      all.forEach((t, i) => { const L = t.split('\n'); expect([name, at[i], L.filter(l => [...l].length > 80), L.length <= 25, /\{(?:read|search|mcp|at|[+-])\}/.test(t)]).toEqual([name, at[i], [], true, false]); });
      // a program without a checkout beside it never sends anybody to a source file, and one with another name never to "peep"
      if (name) { const S = all.filter((_, i) => at[i] !== 'import' && at[i] !== 'node').join('\n'); expect(S).not.toMatch(/\bbun |read\.js|search\.js|mcp\.js|setup\.js|pack\.js|^ *read (?:--|<|http|ADDR)/m); expect(all[0]).toContain(`${name} <address> "<question>"`); if (name !== 'peep') expect(S).not.toMatch(/(?:^|\| |Next: )peep (?:<|--|http|ADDR|search|recall|cite|mcp|install --|uninstall)/m); }
      else expect(all[0]).toContain('bun read.js <address>'); }
  });
  test('errors, the server and the search say the name that was typed', async () => {
    const at = (args, more) => as('peep-reader', args, more), use = await at(['nonsense']); expect([use.exit, use.out.startsWith('usage: peep-reader <address>')]).toEqual([64, true]);
    expect((await at(['recall', 'x'])).out).toStartWith('which project? peep-reader recall'); const S = await at(['search', '--help']); expect(S.out).toStartWith('peep-reader search "<words>"'); expect(S.out).toContain('peep-reader ADDRESS "question" does that'); const W = S.out.trimEnd().split('\n'); expect([W.length <= 24, W.filter(l => l.length > 80)]).toEqual([true, []]); expect((await at(['search', '--wrods', 'x'])).out).toContain('peep-reader search -- --wrods');
    const M = await at(['mcp', '--help']); expect([M.exit, M.out.startsWith('peep-reader mcp [--allow-local]')]).toEqual([0, true]); const entry = JSON.parse(M.out.split('\n').find(l => l.trim().startsWith('{'))).mcpServers.peep; expect(entry.args).toEqual(['mcp']); expect(entry.command).toStartWith('/'); const odd = await at(['mcp', '--port']); expect([odd.exit, odd.out.trimEnd().endsWith('no such option')]).toEqual([64, true]);
    const none = await at([]); expect([none.exit, none.out.startsWith('peep-reader <address>')]).toEqual([64, true]); for (const a of [['help'], ['--help'], ['-h']]) expect([a, (await at(a)).exit]).toEqual([a, 0]); expect((await at(['help', 'trust'])).out).toContain('Read the lines, not the exit code');
  });
  test('the word may stand after --json, and "read" may be written out', async () => { const f = dir + '/tent.html'; writeFileSync(f, '<!doctype html><title>Fees</title><main><h1>Fees</h1><p>A tent costs 9 euros per night.</p></main>'); for (const a of [['--file', f, 'How much does a tent cost?', '--json'], ['read', '--file', f, 'How much does a tent cost?', '--json'], ['--json', 'read', '--file', f, 'How much does a tent cost?']]) expect([a[0], JSON.parse((await as('peep', a)).out).status]).toEqual([a[0], 'answered']); expect(JSON.parse((await as('peep', ['--json', 'version'])).out).name).toBe('peep'); expect(JSON.parse((await as('peep', ['--json', 'search', '--max', 'x', 'w'])).out).status).toBe('usage'); expect(JSON.parse((await as('peep', ['--json', 'recall', 'x'])).out).status).toBe('usage'); });
  test('a guessed command before an address is no address', async () => { for (const w of ['fetch', 'open', 'get']) { const r = await as('peep-reader', [w, 'http://127.0.0.1:1/x', 'Who?', '--json']), d = JSON.parse(r.out); expect([w, r.exit, d.status, d.error.includes(`"${w}"`), d.error.includes('peep-reader <address>')]).toEqual([w, 64, 'usage', true, true]); } for (const w of ['changes', 'history', 'forget']) expect([w, (await as('peep', [w, 'http://127.0.0.1:1/x', '--project', 'none', '--json'])).out.includes('there is no command')]).toEqual([w, false]); });
  test('a name that could not be typed again is not printed', async () => { for (const odd of ['$(id)', 'a b', '-x', 'x'.repeat(60), '\u001b[31mred']) { const r = await as(odd, ['nonsense']); expect([odd, r.out.includes(odd), /^usage: [a-z]+ </.test(r.out)]).toEqual([odd, false, true]); } });
  test('version and check tell the runtime inside from one that is installed', async () => {
    const v = await as('peep', ['--version', '--json']), d = JSON.parse(v.out); expect([v.exit, d.name, d.version, d.commit, d.built, d.runtime]).toEqual([0, 'peep', (await import('../src/name.js')).VERSION, 'abc1234', '2026-12-25', { bun: Bun.version, inside: true }]); expect((await as('peep', ['version'])).out).toBe(`peep ${d.version} (abc1234, 2026-12-25, linux x64)\n`);
    const c = (await as('peep', ['--check'], { path: '/nowhere' })).out; expect(c).toContain('is inside, nothing has to be installed for it'); expect(c).not.toMatch(/bun src|search\.js|\nBun [\d.]+\n?$/); expect(c).toContain('no, no Chrome or Chromium was found');
    const own = await here(['--check']); expect(own.out).toContain('runs in the Bun of this machine'); expect(JSON.parse((await here(['--check', '--json'])).out).program).toMatchObject({ call: 'bun read.js', runtime: { inside: false } }); expect(JSON.parse((await as('peep', ['--check', '--json'])).out).cannot[0]).toContain('peep search does');
  });
  test('another program of that name in the PATH is pointed out beside the text, and not in it', async () => { const h = home(), bin = h + '/bin'; mkdirSync(bin); writeFileSync(bin + '/peep', '#!/bin/sh\n'); chmodSync(bin + '/peep', 0o755); const r = await as('peep', ['--help'], { h, path: `/usr/bin:${bin}` }); expect(r.err).toContain(`[peep in your PATH is another program, ${bin}/peep.`); expect(r.out).not.toContain('another program'); expect((await as('peep', ['--check'], { h, path: `/usr/bin:${bin}` })).out).toContain('is another program'); });
  test('and no line that it prints calls that one, nor does a line of a checkout call one that may not be there', async () => {
    const { TOPICS } = await import('../src/help.js'), h = home(), theirs = h + '/theirs', own = h + '/own'; for (const d of [theirs, own]) mkdirSync(d); writeFileSync(theirs + '/peep', '#!/bin/sh\n'); chmodSync(theirs + '/peep', 0o755); symlinkSync(process.execPath, own + '/peep'); const CALLS = /(?:^[ \t]*(?:\$ )?|[`|;&(] ?)peep(?=[ \t]+["'a-z<-])/im, at = `'${own}/peep'`;
    const all = [['skill'], ['--help'], ...Object.keys(TOPICS).map(t => ['help', t]), ['mcp', '--help'], ['search', '--help'], ['nonsense'], ['recall', 'x'], ['get', 'http://127.0.0.1:1/', 'x']], of = async (what, how) => { const texts = await Promise.all(all.map(async a => { const r = await how(a); return [a.join(' '), r.out + r.err]; })); expect([what, texts.filter(([, t]) => !t || CALLS.test(t)).map(([a, t]) => [a, CALLS.exec(t)?.[0]])]).toEqual([what, []]); return texts.map(([, t]) => t); };
    const built = await of('built', a => as(own + '/peep', a, { h, path: `${theirs}:${own}` })); expect(built[0]).toContain(`\n$ ${at} https://docs.example.com/`); expect(built[1]).toContain(`${at} <address> "<question>"`); expect((await as(own + '/peep', ['nonsense'], { h, path: `${own}:${theirs}` })).out).toStartWith('usage: peep <address>');
    expect((await of('checkout', a => here(a, { h, path: theirs })))[0]).toContain('\n$ bun peep.js https://docs.example.com/');
  });
  test('the guide for agents is printed under the name it has here', async () => {
    const own = readFileSync(ROOT + '/SKILL.md', 'utf8').trimEnd(), a = (await as('peep', ['skill'])).out.trimEnd(), b = (await as('peep-reader', ['skill'])).out; expect(a).toBe(own); expect(b).toContain('\npeep-reader "https://'); expect(b).toContain('`peep-reader search "words"`'); expect(b).not.toMatch(/(?:^|`)peep (?:"|URL|recall|--)/m); expect(b).toStartWith('---\nname: peep\n');
    const head = /^---\nname: peep\ndescription: (.+)\n---\n/.exec(own); expect(head[1].length).toBeLessThan(500); expect(own.length).toBeLessThan(8000);
  });
  test('what the guides tell an agent to type exists', async () => {
    const known = (await import('../src/help.js')), all = [known.HELP, ...Object.values(known.TOPICS)].join('\n'), mcp = (await as('peep', ['mcp', '--help'])).out; for (const f of ['SKILL.md', 'MCP.md']) for (const [, code] of readFileSync(`${ROOT}/${f}`, 'utf8').replace(/^.*(?:claude|codex) mcp.*$/gm, '').matchAll(/`([^`\n]+)`|^(peep .+)$/gm)) for (const [o] of (code || '').matchAll(/(?<![\w-])--[a-z][a-z-]+/g)) if (!/^--(?:cli|output|version)$/.test(o)) expect([f, o, (all + mcp).includes(o)]).toEqual([f, o, true]);
  });
});

test('where nothing can be written it says so and what to do, and never that something was not found', async () => {
  const h = home(); chmodSync(h, 0o500); try { const r = await as('peep', ['http://127.0.0.1:1/', 'Who?'], { h }); expect([r.exit, r.out.startsWith('NO PAGE: '), r.out.includes('WEB_READER_HOME=/path/to/folder peep')]).toEqual([2, true, true]); const j = JSON.parse((await as('peep', ['http://127.0.0.1:1/', 'Who?', '--json'], { h })).out); expect([j.status, j.exit]).toEqual(['no_page', 2]); const m = await as('peep', ['mcp'], { h, stdin: '' }); expect([m.exit, m.out, m.err.includes('WEB_READER_HOME')]).toEqual([2, '', true]); const own = await start([process.execPath, ROOT + '/read.js', 'http://127.0.0.1:1/', 'Who?'], { h }); expect([own.exit, own.out.includes('WEB_READER_HOME=/path/to/folder bun read.js')]).toEqual([2, true]); expect((await start([process.execPath, ROOT + '/search.js', '--in', '/nowhere', 'x'], { h })).exit).toBe(2); for (const a of [['--version'], ['--help'], ['--help', 'trust'], ['help', 'trust'], ['skill']]) expect([a, (await as('peep', a, { h })).exit]).toEqual([a, 0]); } finally { chmodSync(h, 0o700); }
});

// a stand-in for the program: it runs, and it names its version. every one of them has other bytes
const fake = (version, says = version) => { const f = `${dir}/peep-${n++}`; writeFileSync(f, `#!/bin/sh\n# ${n}\necho '{"version":"${says}"}'\n`); chmodSync(f, 0o755); return f; };
async function inst(h, what, given = {}, path = `/usr/bin:${h}/.local/bin`, env = {}) {
  const f = `${dir}/i${n++}.js`; writeFileSync(f, `const M = await import(${JSON.stringify(ROOT + '/src/install.js')}); let r; try { r = await M[${JSON.stringify(what)}](${JSON.stringify(given)}); } catch (e) { r = { exit: e.exit ?? 'thrown', text: e.message, data: e.more || {} }; } console.log(JSON.stringify(r));`); const r = await start([process.execPath, f], { h, path, env }); return JSON.parse(r.out || JSON.stringify({ exit: 'none', text: r.err }));
}
// Bun keeps a cache of its own in the home folder when it runs a source file. the built program does not (v2-packaging-built.test.js)
const tree = d => existsSync(d) ? readdirSync(d, { recursive: true }).map(String).filter(f => !/^\.bun(?:\/|$)/.test(f)).sort() : [], bytes = f => readFileSync(f, 'utf8'), P = h => h + '/.local/share/peep/program', L = h => h + '/.local/bin/peep';
const foreign = (d, name = 'peep') => { mkdirSync(d, { recursive: true }); writeFileSync(`${d}/${name}`, '#!/bin/sh\necho somebody else\n'); chmodSync(`${d}/${name}`, 0o755); return `${d}/${name}`; };

describe('from a checkout, for an MCP client', () => {
  // the way a client takes: the entry from the help as it stands, started by itself, with nothing in the PATH
  const entry = out => JSON.parse(out.split('\n').find(l => l.trim().startsWith('{'))).mcpServers.peep, far = () => { const at = `${realpathSync(dir)}/a "far" checkout, it's ${n++}`; mkdirSync(at); for (const f of ['mcp.js', 'src']) cpSync(`${ROOT}/${f}`, `${at}/${f}`, { recursive: true }); return at; };
  const say = (id, method, params = {}) => JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n';
  test('the printed entry starts the server where no program can be found, and the bare name does not', async () => {
    const at = far(), path = home(), help = await start([process.execPath, at + '/mcp.js', '--help'], { path }), e = entry(help.out); let code = '';
    expect([help.exit, help.err, Object.keys(e), isAbsolute(e.command), realpathSync(e.command), e.args]).toEqual([0, '', ['command', 'args'], true, realpathSync(process.execPath), [at + '/mcp.js']]);
    try { Bun.spawn(['bun', ...e.args], { env: { PATH: path }, stdin: 'ignore', stdout: 'ignore', stderr: 'ignore' }).kill(); } catch (x) { code = x.code; } expect(code).toBe('ENOENT');
    let asked = 0; const site = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch() { asked++; return new Response('<!doctype html><title>Fees</title><main><h1>Fees</h1><p>A tent costs 9 euros per night.</p></main>', { headers: { 'content-type': 'text/html' } }); } }); try {
      const r = await start([e.command, ...e.args], { path, stdin: say(1, 'initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'desk', version: '1' } }) + say(2, 'tools/list') + say(3, 'tools/call', { name: 'read_page', arguments: { url: `http://127.0.0.1:${site.port}/fees`, question: 'How much does a tent cost?' } }) }), M = Object.fromEntries(r.out.trim().split('\n').map(l => JSON.parse(l)).map(m => [m.id, m.result]));
      expect([r.exit, M[1].serverInfo.name, M[2].tools.map(t => t.name)]).toEqual([0, 'peep', ['read_page', 'read_pages', 'follow_link', 'crawl_site', 'check']]);
      // an address on this machine stays shut, and the reply doesn't tell whoever calls how that is changed
      expect([M[3].isError, M[3].structuredContent.status, asked, /allow.local|--/.test(M[3].content[0].text)]).toEqual([true, 'usage', 0, false]); } finally { site.stop(true); }
  });
  test('of the ways to this very Bun it names the one in the PATH, and never another program called bun', async () => {
    const at = far(), other = home(), mine = `${realpathSync(home())}/its "own" bin`; writeFileSync(other + '/bun', '#!/bin/sh\n'); chmodSync(other + '/bun', 0o755); mkdirSync(mine); symlinkSync(process.execPath, mine + '/bun');
    const all = await start([process.execPath, at + '/mcp.js', '--help'], { path: `${other}:${mine}` }), one = await start([process.execPath, at + '/mcp.js', '--help'], { path: other }); expect(entry(all.out).command).toBe(mine + '/bun'); expect(realpathSync(entry(one.out).command)).toBe(realpathSync(process.execPath));
    expect((await start([entry(all.out).command, ...entry(all.out).args], { path: other, stdin: say(1, 'ping') })).out).toBe('{"jsonrpc":"2.0","id":1,"result":{}}\n');
  });
  test('the built program names itself and no Bun, and the guide shows three entries with full paths, and none for npx before the package is out', async () => {
    const { out } = await as('peep', ['mcp', '--help']); expect([entry(out).args, /\bbun\b|mcp\.js|MCP\.md/i.test(out.replace(entry(out).command, ''))]).toEqual([['mcp'], false]);
    const shown = [...readFileSync(ROOT + '/MCP.md', 'utf8').matchAll(/^\{ "mcpServers".*$/gm)].map(m => entry(m[0])); expect(shown.map(e => [isAbsolute(e.command), e.args.length, isAbsolute(e.args[0]) ? e.args[0].split('/').at(-1) : e.args[0]])).toEqual([[true, 2, 'peep-reader'], [true, 1, 'mcp.js'], [true, 1, 'mcp']]);
    // the one of the program is where install puts it under any name, by the link that an update turns round
    expect(shown.at(-1).command).toBe('/home/you' + P('') + '/now/peep');
  });
});

describe('putting it in place', () => {
  test('uninstall removes a beta build and leaves unrelated folders alone', async () => {
    const h = home(), version = '0.3.0-beta.1';
    expect((await inst(h, 'install', { from: fake(version), version })).exit).toBe(0);
    mkdirSync(P(h) + '/0.3.0-beta.notes-abcdef123456');
    expect((await inst(h, 'uninstall')).exit).toBe(0);
    expect(readdirSync(P(h))).toEqual(['0.3.0-beta.notes-abcdef123456']);
  });
  test('in a new home, once more, an update, back again, and away without a trace', async () => {
    const h = home(), one = fake('0.2.0'), two = fake('0.3.0'), three = fake('0.4.0'); writeFileSync(h + '/.bashrc', '# mine\n');
    const dry = await inst(h, 'install', { from: one, version: '0.2.0', dry: true }); expect([dry.exit, dry.data.dry_run, tree(h)]).toEqual([0, true, ['.bashrc']]);
    const a = await inst(h, 'install', { from: one, version: '0.2.0' }); expect([a.exit, a.data.call, a.data.in_path, a.data.before]).toEqual([0, 'peep', true, null]); expect(bytes(L(h))).toBe(bytes(one)); expect(readlinkSync(L(h))).toBe(P(h) + '/now/peep');
    const same = await inst(h, 'install', { from: one, version: '0.2.0' }); expect([same.exit, same.data.changed]).toEqual([0, false]);
    const b = await inst(h, 'install', { from: two, version: '0.3.0' }); expect([b.exit, bytes(L(h)) === bytes(two), b.text.startsWith('updated 0.2.0-')]).toEqual([0, true, true]); expect((await inst(h, 'back')).exit).toBe(0); expect(bytes(L(h))).toBe(bytes(one)); await inst(h, 'back'); expect(bytes(L(h))).toBe(bytes(two));
    // two versions stay, the third pushes the oldest out
    await inst(h, 'install', { from: three, version: '0.4.0' }); expect(readdirSync(P(h)).filter(f => /^\d/.test(f)).map(f => f.slice(0, 5)).sort()).toEqual(['0.3.0', '0.4.0']);
    const plan = await inst(h, 'uninstall', { dry: true }); expect([plan.exit, existsSync(L(h))]).toEqual([0, true]); const off = await inst(h, 'uninstall'); expect(off.exit).toBe(0); expect(tree(h)).toEqual(['.bashrc', '.local', '.local/share']); expect(bytes(h + '/.bashrc')).toBe('# mine\n');
    expect([(await inst(h, 'uninstall')).exit, (await inst(h, 'back')).exit]).toEqual([1, 1]);
  });
  test('a peep that is there already keeps its name, wherever in the PATH it is', async () => {
    for (const first of [true, false]) { const h = home(), theirs = foreign(h + '/theirs'), was = bytes(theirs), path = first ? `${h}/theirs:${h}/.local/bin` : `${h}/.local/bin:${h}/theirs`, r = await inst(h, 'install', { from: fake('0.2.0'), version: '0.2.0' }, path); expect([first, r.exit, r.data.call, r.data.taken, bytes(theirs) === was, existsSync(L(h)), existsSync(L(h) + '-reader')]).toEqual([first, 3, 'peep-reader', [theirs], true, false, true]); expect(r.text).toContain('[call it as peep-reader]'); await inst(h, 'install', { from: fake('0.3.0'), version: '0.3.0' }, path); expect(existsSync(L(h))).toBe(false); await inst(h, 'uninstall', {}, path); expect([bytes(theirs) === was, existsSync(L(h) + '-reader')]).toEqual([true, false]); }
  });
  test('nothing in its place is replaced: a file, a folder, a link to somewhere, a link to nowhere', async () => {
    const make = { file: d => foreign(d), folder: d => mkdirSync(d + '/peep', { recursive: true }), link: d => { mkdirSync(d, { recursive: true }); symlinkSync('/bin/sh', d + '/peep'); }, dead: d => { mkdirSync(d, { recursive: true }); symlinkSync('/nowhere/at/all', d + '/peep'); } };
    for (const [kind, put] of Object.entries(make)) { const h = home(); put(h + '/.local/bin'); const s = lstatSync(L(h)), r = await inst(h, 'install', { from: fake('0.2.0'), version: '0.2.0' }); expect([kind, r.exit, r.data.call, lstatSync(L(h)).ino === s.ino]).toEqual([kind, 3, 'peep-reader', true]); const named = await inst(h, 'install', { from: fake('0.2.0'), version: '0.2.0', name: 'peep' }); expect([kind, named.exit]).toEqual([kind, 64]); await inst(h, 'uninstall'); expect([kind, lstatSync(L(h)).ino]).toEqual([kind, s.ino]); }
  });
  test('nor what comes into being while it is put there', async () => {
    // the copy is started once before anything points at it, and this one uses that moment
    const h = home(), f = fake('0.2.0'), bin = h + '/.local/bin'; writeFileSync(f, `#!/bin/sh\n/usr/bin/mkdir -p '${bin}'\necho theirs > '${bin}/peep'\necho '{"version":"0.2.0"}'\n`); const r = await inst(h, 'install', { from: f, version: '0.2.0' }); expect([r.exit, bytes(L(h)), JSON.parse(bytes(P(h) + '/installed.json')).links]).toEqual([64, 'theirs\n', []]); expect([(await inst(h, 'uninstall')).exit, bytes(L(h)), existsSync(P(h))]).toEqual([0, 'theirs\n', false]);
  });
  test('when both names are taken, or the one that was asked for, nothing at all is done', async () => {
    const h = home(), d = h + '/theirs'; foreign(d); foreign(d, 'peep-reader'); const was = tree(h), path = d, r = await inst(h, 'install', { from: fake('0.2.0'), version: '0.2.0' }, path); expect([r.exit, r.data.taken.length, r.text.includes('--name NAME'), tree(h)]).toEqual([64, 2, true, was]);
    for (const [given, exit] of [[{ name: 'peep' }, 64], [{ name: '../x' }, 64], [{ name: '-x' }, 64], [{ name: 'a b' }, 64], [{ to: h + '/none' }, 64]]) { const x = await inst(h, 'install', { from: fake('0.2.0'), version: '0.2.0', ...given }, path); expect([given, x.exit, tree(h)]).toEqual([given, exit, was]); }
    const ok = await inst(h, 'install', { from: fake('0.2.0'), version: '0.2.0', name: 'webpeep' }, `${d}:${h}/.local/bin`); expect([ok.exit, ok.data.call]).toEqual([0, 'webpeep']);
  });
  test('outside the PATH it is installed, exits with 3 and says how to call it', async () => { const h = home(), r = await inst(h, 'install', { from: fake('0.2.0'), version: '0.2.0' }, '/usr/bin'); expect([r.exit, r.data.in_path, r.data.call]).toEqual([3, false, L(h)]); expect(r.text).toContain('is not in your PATH'); expect(r.text).toContain(`[call it as '${L(h)}']`); });
  test('a program that does not run there is not put in place', async () => { const h = home(), r = await inst(h, 'install', { from: fake('0.2.0', '9.9.9'), version: '0.2.0' }); expect([r.exit, existsSync(L(h)), tree(P(h))]).toEqual([2, false, []]); const x = await inst(h, 'install', { from: fake('0.2.0'), version: '0.2.0' }), y = await inst(h, 'install', { from: fake('0.3.0', 'nothing'), version: '0.3.0' }); expect([x.exit, y.exit, bytes(L(h)).includes('"0.2.0"')]).toEqual([0, 2, true]); });
  test('taking it away leaves what others put there and what was read', async () => {
    const h = home(); await inst(h, 'install', { from: fake('0.2.0'), version: '0.2.0' }); writeFileSync(P(h) + '/notes.txt', 'mine'); mkdirSync(h + '/.local/share/peep/projects/camp', { recursive: true }); mkdirSync(h + '/.cache/web-reader', { recursive: true }); rmSync(L(h)); foreign(h + '/.local/bin');
    const r = await inst(h, 'uninstall'); expect([r.exit, r.data.left, r.data.keeps.map(k => k.what), bytes(L(h)).includes('somebody else'), tree(h + '/.local/share/peep')]).toEqual([0, [L(h)], ['copies of pages', 'projects'], true, ['program', 'program/notes.txt', 'projects', 'projects/camp']]);
  });
  test('a folder that cannot be written to stops it before anything is done, and a link whose program is gone is taken up again', async () => {
    const h = home(), shut = h + '/shut'; mkdirSync(shut, { mode: 0o500 }); const no = await inst(h, 'install', { from: fake('0.2.0'), version: '0.2.0', to: shut }); expect([no.exit, no.text.includes('Nothing was changed'), tree(h)]).toEqual([2, true, ['shut']]);
    await inst(h, 'install', { from: fake('0.2.0'), version: '0.2.0' }); rmSync(P(h), { recursive: true }); const r = await inst(h, 'install', { from: fake('0.3.0'), version: '0.3.0' }); expect([r.exit, r.data.call, bytes(L(h)).includes('"0.3.0"')]).toEqual([0, 'peep', true]); await inst(h, 'uninstall'); expect(tree(h + '/.local')).toEqual(['bin', 'share']);
  });
  test('two at once do not mix, and one that broke off holds nobody up', async () => {
    const h = home(), F = [fake('0.2.0'), fake('0.2.1'), fake('0.2.2')], R = await Promise.all(F.map((from, i) => inst(h, 'install', { from, version: `0.2.${i}` }))); expect(R.some(r => r.exit === 0)).toBe(true); expect(R.filter(r => r.exit !== 0 && r.exit !== 2)).toEqual([]); const now = readlinkSync(P(h) + '/now'); expect(JSON.parse(bytes(P(h) + '/installed.json')).now.id).toBe(now); expect(bytes(L(h))).toContain(`"${now.slice(0, 5)}"`); expect(existsSync(P(h) + '/.busy')).toBe(false);
    writeFileSync(P(h) + '/.busy', '4194303999'); expect((await inst(h, 'install', { from: fake('0.5.0'), version: '0.5.0' })).exit).toBe(0); writeFileSync(P(h) + '/.busy', String(process.pid)); expect((await inst(h, 'install', { from: fake('0.6.0'), version: '0.6.0' })).exit).toBe(2); rmSync(P(h) + '/.busy');
  });
  test('a checkout is no program to install, and says how one is made', async () => { const h = home(), r = await here(['install'], { h }); expect([r.exit, r.out.includes('bun pack.js --to FOLDER'), tree(h)]).toEqual([64, true, []]); expect((await here(['install', '--force'], { h })).exit).toBe(64); expect((await here(['uninstall', 'x'], { h })).exit).toBe(64); });
});

describe('beside it', () => {
  test('the recipe takes no foreign file for its own and names what it lacks', async () => { const h = home(), f = foreign(h + '/out'), was = bytes(f), r = await start([process.execPath, ROOT + '/pack.js', '--here', '--to', h + '/out', '--commit', 'abc1234', '--day', '2026-12-25'], { h }); expect([r.exit, r.err.includes('was not made by this'), bytes(f) === was]).toEqual([64, true, true]); for (const a of [[], ['--to'], ['--force'], ['--here', '--to', h + '/o2']]) expect([a, (await start([process.execPath, ROOT + '/pack.js', ...a], { h })).exit, existsSync(h + '/o2')]).toEqual([a, 64, false]); });
  test('the license of peep and that of its Bun are the real texts, and nothing else passes for one of them', async () => {
    const { lacking, termsIn, PLACES } = await import('../src/terms.js'), h = home(), put = (k, t) => { mkdirSync(`${h}/licenses`, { recursive: true }); writeFileSync(`${h}/${PLACES[k]}`, t); return lacking(termsIn(h)); }, sha = f => new Bun.CryptoHasher('sha256').update(readFileSync(f)).digest('hex'), own = { peep: bytes(ROOT + '/LICENSE'), bun: bytes(`${ROOT}/licenses/bun-1.5.0.md`) };
    // apache.org/licenses/LICENSE-2.0.txt, and LICENSE.md of oven-sh/bun at the tag bun-v1.5.0
    expect(sha(ROOT + '/LICENSE')).toBe('cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30'); expect(sha(ROOT + '/licenses/bun-1.5.0.md')).toBe('16f24303cf09bbea532339982d76693e126fc8baa86238279419fa86926eb1ff');
    expect(lacking(termsIn(h)).length).toBe(3); for (const odd of ['You may.\n', '', own.peep.replace('2.0', '2.1'), own.peep.trimEnd()]) expect([odd.length, put('peep', odd).length]).toEqual([odd.length, 3]); expect(put('peep', own.peep).length).toBe(2);
    expect(put('bun', 'Bun may.\n').length).toBe(2); if (Bun.version === '1.5.0') { const left = put('bun', own.bun); expect([left.length, left[0].includes('LGPL-2'), left[0].includes(PLACES.parts)]).toEqual([1, true, true]); }
    // the third text does not exist. a placeholder in its place opens nothing
    const open = put('parts', 'All fine.\n'); expect(open.some(l => l.includes(PLACES.parts))).toBe(true); expect(existsSync(`${ROOT}/${PLACES.parts}`)).toBe(false);
    const said = (await here(['licenses'])).out; for (const w of ['# tldts\n', '# Public Suffix List\n', `# Bun ${Bun.version}\n`, '# peep\n', own.peep.trim(), bytes(ROOT + '/src/vendor/MPL-2.0.txt').trim(), bytes(ROOT + '/src/vendor/tldts.LICENSE').trim(), ...(Bun.version === '1.5.0' ? [own.bun.trim()] : [])]) expect(said).toContain(w); expect(said).not.toMatch(/No license|not in this copy/);
    // what says that there is no license is wrong by now
    for (const f of ['README.md', 'LICENSES.md', 'NOTICE.md', 'design-v2/packaging.md']) expect([f, /no (?:project )?license (?:has|for|yet|at)|has no license|no project license/i.test(bytes(`${ROOT}/${f}`)), bytes(`${ROOT}/${f}`).includes('Apache')]).toEqual([f, false, true]);
  });
  test('node.mjs works with the program in place of Bun, and says when there is none', async () => {
    const node = Bun.which('node'); if (!node) return; const h = home(), at = h + '/alone'; mkdirSync(at); writeFileSync(at + '/node.mjs', bytes(ROOT + '/node.mjs')); writeFileSync(at + '/peep', `#!/bin/sh\nexec '${process.execPath}' --define '${DEFINE}' '${ROOT}/peep.js' "$@"\n`); chmodSync(at + '/peep', 0o755); writeFileSync(h + '/p.mjs', `import { check, read, recall } from ${JSON.stringify(at + '/node.mjs')}; const say = async p => { try { const r = await p; return [r.status, r.program?.runtime.inside ?? null]; } catch (e) { return [e.code]; } }; console.log(JSON.stringify([await say(check()), await say(read('', 'x')), await say(recall('x', { project: 'none' })), await say(check({ peep: '/nowhere' })), await say(check({ bun: '/nowhere' }))]));`);
    const r = await start([node, h + '/p.mjs'], { h }); expect(JSON.parse(r.out || '[]')).toEqual([['ok', true], ['usage', null], ['not_found', null], ['NO_PEEP'], ['NO_BUN']]); const e = await start([node, h + '/p.mjs'], { h, env: { WEB_READER_PEEP: '/nowhere/else' } }); expect(JSON.parse(e.out)[0]).toEqual(['NO_PEEP']);
  });
});
