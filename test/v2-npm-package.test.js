// what the npm package says of itself, and what the reader calls itself inside one. nothing is packed, installed or fetched here: that is
// test/npm-package.mjs. a package is known by its place, so a copy in a folder of that name is one
import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from 'bun:test';
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from 'fs';
import { createHash } from 'crypto';
import { tmpdir } from 'os';
import { dirname, join, relative } from 'path';
setDefaultTimeout(30e3);
const ROOT = join(import.meta.dir, '..'), META = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')); let dir;
// in a folder of commands as npm makes it, in npx's own folder, and in a project. npm writes a note into the second one, with a range for what it got by name.
// it finds that one by what was asked for
const BOX = 'cache/_npx/' + createHash('sha512').update('peep-reader@' + META.version).digest('hex').slice(0, 16), PLACES = { global: 'prefix/lib/node_modules', npx: BOX + '/node_modules', project: 'project/node_modules' }, noted = is => writeFileSync(join(dir, BOX, 'package.json'), JSON.stringify({ dependencies: { 'peep-reader': is } })), BY = `npx -y --prefix / peep-reader@${META.version}`;
beforeAll(() => {
  dir = mkdtempSync(tmpdir() + '/peep-np-'); mkdirSync(dir + '/home');
  for (const [k, at] of Object.entries(PLACES)) { const own = join(dir, at, 'peep-reader'), bin = k === 'global' ? join(dir, 'prefix/bin') : join(dir, at, '.bin'); mkdirSync(own, { recursive: true }); mkdirSync(bin, { recursive: true }); for (const f of ['package.json', ...META.files.filter(f => !f.startsWith('!'))]) cpSync(join(ROOT, f), join(own, f), { recursive: true }); for (const n of Object.keys(META.bin)) symlinkSync(join(own, META.bin[n]), join(bin, n)); }
  noted('^' + META.version); mkdirSync(dir + '/theirs'); writeFileSync(dir + '/theirs/peep', '#!/bin/sh\n'); chmodSync(dir + '/theirs/peep', 0o755);
  // and one that has both names, and writes down when it is called
  mkdirSync(dir + '/both'); for (const n of ['peep', 'peep-reader']) { writeFileSync(`${dir}/both/${n}`, `#!/bin/sh\necho "${n} $*" >> '${dir}/told'\n`); chmodSync(`${dir}/both/${n}`, 0o755); }
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));
// as npm/start.mjs starts it, without its Node
const as = async (k, name, args, path = []) => { const own = join(dir, PLACES[k], 'peep-reader'), bin = k === 'global' ? join(dir, 'prefix/bin') : join(dir, PLACES[k], '.bin'), { SHUT } = await import(own + '/npm/runtime.mjs'), c = Bun.spawn([process.execPath, ...SHUT, own + '/peep.js', '--', ...args], { argv0: join(bin, name), cwd: dir, env: { HOME: dir + '/home', PATH: [...path, '/usr/bin'].join(':'), WEB_READER_CHROME: '/nowhere' }, stdin: 'ignore', stdout: 'pipe', stderr: 'pipe' }), [out, err] = await Promise.all([new Response(c.stdout).text(), new Response(c.stderr).text()]); return { exit: await c.exited, out, err }; };
const bins = k => k === 'global' ? join(dir, 'prefix/bin') : join(dir, PLACES[k], '.bin');

describe('what it says of itself', () => {
  test('one version everywhere, the Bun that peep was checked with, and no step of its own', async () => {
    const { VERSION } = await import('../src/name.js'), BUN = /const BUN = '([\d.]+)'/.exec(readFileSync(join(ROOT, 'pack.js'), 'utf8'))[1]; expect([META.name, META.version, META.license, META.scripts, META.private]).toEqual(['peep-reader', VERSION, 'Apache-2.0', undefined, undefined]);
    expect(META.publishConfig.tag).toBe('beta');
    expect([META.dependencies, META.optionalDependencies, META.peerDependencies, META.devDependencies]).toEqual([{ '@oven/bun-linux-x64': BUN }, undefined, undefined, undefined]); expect([META.os, META.cpu, META.libc]).toEqual([['linux'], ['x64'], ['glibc']]);
  });
  test('what it names is there, and nothing of the tests, the site or the measurements goes with it', () => {
    for (const f of [...META.files.map(f => f.replace(/^!/, '')), ...Object.values(META.bin), './LICENSE', './README.md', ...Object.values(META.exports['.'])]) expect([f, existsSync(join(ROOT, f))]).toEqual([f, true]); expect(META.files.filter(f => /^(?:test|site|study|benchmark|design-v2\/?$|\*|\.\/?$)/.test(f))).toEqual([]);
    for (const f of new Set(Object.values(META.bin))) expect([f, statSync(join(ROOT, f)).mode & 0o111, readFileSync(join(ROOT, f), 'utf8').split('\n')[0]]).toEqual([f, 0o111, '#!/usr/bin/env node']);
  });
  test('no guide in it leads to a file that stayed behind, and the version they name is this one', () => {
    const IN = ['package.json', 'LICENSE', 'README.md', ...META.files], inside = f => !IN.includes('!' + f) && IN.some(i => i === f || i.endsWith('/') && f.startsWith(i)), all = IN.flatMap(f => f.endsWith('.md') ? [f] : /^(?:docs|licenses)\/$/.test(f) ? readdirSync(join(ROOT, f)).map(n => f + n) : []), bad = []; expect(all.length).toBeGreaterThan(15);
    for (const f of all) { const t = readFileSync(join(ROOT, f), 'utf8'); if (!f.startsWith('licenses/')) for (const m of t.matchAll(/\]\(([^)\s]+)\)|\b(?:src|srcset|href)="([^"]+)"/g)) { const to = m[1] ?? m[2]; if (!/^(?:https?:|#)/.test(to) && !inside(relative('.', join(dirname(f), to.split('#')[0])))) bad.push(`${f}: ${to}`); } for (const [w, ...versions] of t.matchAll(/peep-reader-([\w.-]+)\.tgz|this is (\d+\.\d+\.\d+(?:-[\w.-]*\w)?)\b|peep-reader@(\d[\w.-]*\w)\b/g)) if (!versions.includes(META.version)) bad.push(`${f}: ${w}`); }
    expect(bad).toEqual([]); expect(readFileSync(join(ROOT, 'README.md'), 'utf8')).toContain(`peep-reader-${META.version}.tgz`);
  });
  test('the Bun of a project around it is not taken for its own', async () => {
    const own = join(dir, PLACES.project, 'peep-reader'), at = join(dir, PLACES.project, '@oven/bun-linux-x64'), { runtime } = await import(own + '/npm/runtime.mjs?none'); expect(() => runtime()).toThrow(/^Bun 1\.5\.0 belongs to peep-reader and is not here \(/);
    // each asked in a process of its own, because what was found once is remembered
    mkdirSync(at, { recursive: true }); const ask = version => { writeFileSync(at + '/package.json', JSON.stringify({ name: '@oven/bun-linux-x64', version })); return Bun.spawnSync([process.execPath, '-e', `const { runtime } = await import(${JSON.stringify(own + '/npm/runtime.mjs')}); try { console.log(runtime()); } catch (e) { console.log(e.message); }`]).stdout.toString().trim(); }; expect(ask('1.4.2')).toStartWith('Bun 1.5.0 belongs to peep-reader and is not here, only 1.4.2'); expect(ask('1.5.0')).toBe(at + '/bin/bun'); rmSync(dirname(at), { recursive: true });
  });
});

// a timeout ends a program outright, and nothing can pass that on. here the command is ended so, then a client of the server with its two ends, and npx in
// front of it: called for peep itself, by npm's short name for that, and with a line that has something before peep, a shell in it, or a shell around it
test('nothing is asked for once the one in front of it is gone', async () => {
  const seen = {}, site = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch(q) { const m = /^\/(\w+)\/p(\d+)$/.exec(new URL(q.url).pathname); if (!m) return new Response('no', { status: 404 }); (seen[m[1]] ||= []).push(performance.now()); const n = +m[2]; return new Response(`<title>P${n}</title><main><h1>Page ${n}</h1><p>Pitch ${n} costs ${n} euros.</p><a href="/${m[1]}/p${n + 1}">next page</a></main>`, { headers: { 'content-type': 'text/html' } }); } }), at = `http://127.0.0.1:${site.port}/`, start = join(dir, PLACES.global, 'peep-reader/npm/start.mjs'), PATH = `${dirname(Bun.which('node'))}:/usr/bin`;
  const talk = [{ id: 1, method: 'initialize', params: { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'test', version: '1' } } }, { id: 2, method: 'tools/call', params: { name: 'crawl_site', arguments: { url: at + 'client/p0', question: 'What does a pitch cost?', pages: 20, depth: 5 } } }].map(m => JSON.stringify({ jsonrpc: '2.0', ...m }) + '\n').join(''), client = join(dir, 'client.mjs'); writeFileSync(client, `import { spawn } from 'node:child_process'; const c = spawn(process.execPath, [${JSON.stringify(start)}, 'mcp', '--allow-local'], { stdio: ['pipe', 'pipe', 'inherit'] }); c.stdout.resume(); c.stdin.write(${JSON.stringify(talk)}); setInterval(() => {}, 1e3);`);
  const crawl = name => ['--crawl', `${at}${name}/p0?day=1&night=2`, 'What does a pitch cost?', '--pages', '20', '--depth', '10'], line = name => 'peep-reader ' + crawl(name).map(w => `"${w}"`).join(' '), stay = join(dir, 'stay'); writeFileSync(stay, '#!/bin/sh\n/bin/sh "$@"\nexit $?\n'); chmodSync(stay, 0o755);
  const byNpx = !Bun.which('npx') ? [] : [['direct', ['npx', '--no', '--', 'peep-reader', ...crawl('direct')]], ['exe', ['npm', 'exe', '--no', '--', 'peep-reader', ...crawl('exe')]], ['line', ['npx', '-c', 'cd / && ' + line('line')]], ['around', ['npx', '-c', 'cd / && ' + line('around')], { npm_config_script_shell: stay }], ['nested', ['npx', '-c', `sh -c 'cd / && ${line('nested')}; true'; true`]]];
  try { await Promise.all([['command', ['node', start, ...crawl('command')]], ['client', ['node', client]], ...byNpx].map(async ([name, cmd, more]) => { const c = Bun.spawn(cmd, { cwd: join(dir, 'project'), env: { HOME: join(dir, 'home-' + name), PATH, WEB_READER_BUN: process.execPath, npm_config_offline: 'true', npm_config_update_notifier: 'false', ...more }, stdin: 'ignore', stdout: 'ignore', stderr: 'ignore' }); while (!(seen[name]?.length > 1) && c.exitCode === null) await Bun.sleep(5); await Bun.sleep(300); const k = performance.now(); c.kill('SIGKILL'); await Bun.sleep(3000); expect([name, seen[name].filter(t => t > k).map(t => Math.round(t - k))]).toEqual([name, []]); })); } finally { site.stop(true); }
});

// npx itself can be ended in the first moment, when there is no command yet that could look for it. its shell waits here until that has happened
describe('npx and the command it starts', () => {
  const PATH = `${dirname(Bun.which('node'))}:/usr/bin`, project = () => join(dir, 'project'), run = (cmd, more = {}) => Bun.spawn(cmd, { cwd: project(), env: { PATH, WEB_READER_BUN: process.execPath, npm_config_update_notifier: 'false', npm_config_offline: 'true', ...more }, stdin: 'ignore', stdout: 'pipe', stderr: 'pipe' }), all = async c => { const [out, err] = await Promise.all([new Response(c.stdout).text(), new Response(c.stderr).text()]); return { out, err, exit: await c.exited }; };
  test.skipIf(!Bun.which('npx'))('without npx nothing is started, with a shell between them or without', async () => {
    // only a call for peep itself is known to have npx right above it. an & in an address changes nothing. a line of somebody's own is run as it is
    let asked = 0; const at = name => `http://127.0.0.1:${site.port}/${name.replace(/ /g, '-')}?day=1&night=2`, site = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch() { asked++; return new Response('<title>Fees</title><main><p>A tent &amp; pegs cost 9 euros.</p></main>', { headers: { 'content-type': 'text/html' } }); } });
    const ASK = 'What do a tent & pegs cost?', args = name => ['--no', '--', 'peep-reader', at(name), ASK], text = name => ['-c', `peep-reader "${at(name)}" '${ASK}' 2>&1 && true`], one = async (name, last, ends, words = args) => { const HOME = join(dir, 'early ' + name), sh = join(HOME, 'sh'); mkdirSync(HOME); writeFileSync(sh, `#!/bin/sh\n: > "$HOME/ready"\nwhile [ ! -e "$HOME/go" ]; do sleep 0.02; done\n${last}\n`); chmodSync(sh, 0o755); const c = run(['npx', ...words(name)], { HOME, npm_config_cache: HOME + '/cache', npm_config_script_shell: sh }), done = all(c); while (!existsSync(HOME + '/ready') && c.exitCode === null) await Bun.sleep(5); if (ends) { c.kill('SIGKILL'); await c.exited; } writeFileSync(HOME + '/go', ''); return done; };
    try { const STAY = '/bin/sh "$@"\nexit $?', GO = 'exec /bin/sh "$@"', L = await Promise.all([one('direct', GO, true), one('between', STAY, true)]); expect(L.map(r => /^FAILED: npx started this and has ended, [^\n]+\n$/.test(r.out + r.err) || r)).toEqual(L.map(() => true)); expect(asked).toBe(0);
      const G = await Promise.all([one('direct alive', GO, false), one('between alive', STAY, false), one('line alive', GO, false, text), one('line between alive', STAY, false, text)]); expect(asked).toBe(4); expect(G.map(r => [r.exit, r.out.includes('9 euros')])).toEqual(G.map(() => [0, true])); } finally { site.stop(true); }
  });
  test('where npm says that npx started it, and there is none, it says so and what to do', async () => {
    for (const name of ['peep', "'peep-reader'"]) { const r = await all(run(['node', join(project(), 'node_modules/.bin', name.replaceAll("'", '')), '--version'], { HOME: dir, npm_lifecycle_event: 'npx', npm_lifecycle_script: name })); expect([name, r.exit, r.out, /^FAILED: npx started this .+ without npx\n$/.test(r.err)]).toEqual([name, 2, '', true]); }
  });
  test('no program above it is asked for its words or its settings', () => { const t = readFileSync(join(ROOT, 'npm/start.mjs'), 'utf8'); expect([...t.matchAll(/\/proc\/[^`]*/g)].map(m => m[0]).filter(p => !p.startsWith('/proc. '))).toEqual(['/proc/${pid}/stat']); expect(t).not.toMatch(/environ\b|cmdline/); });
  test.skipIf(!Bun.which('npx'))('a line of your own, whatever is in it, and an old note of npx are no reason to refuse', async () => {
    const R = join(project(), 'node_modules/.bin/peep-reader'), HOME = join(dir, 'late'), later = c => `(sleep 0.3; ${c} --version) & true`; mkdirSync(HOME); writeFileSync(project() + '/package.json', JSON.stringify({ name: 'project', scripts: { bg: later('peep-reader') } })); writeFileSync(dir + '/agent.mjs', "import { spawnSync } from 'node:child_process'; spawnSync('/bin/sh', ['-c', process.argv[2]], { stdio: 'inherit' });");
    // where a program stands that takes in the ones left behind differs from machine to machine, and so does what they see above them
    const deep = `peep-reader --version > /dev/null; sh -c 'sh -c "sh -c \\"peep-reader --version; true\\"; true"; true'`, L = [['npx -c with &', ['npx', '-c', 'peep-reader --version &']], ['npm exe', ['npm', 'exe', '--no', '--', 'peep-reader', '--version']], ['npm x', ['npm', 'x', '--no', '--', 'peep-reader', '--version']], ['npx -c with cd first', ['npx', '-c', 'cd / && peep-reader --version']], ['npx -c, three shells down after a simple call', ['npx', '-c', deep]], ['npm run with &', ['npm', 'run', '--silent', 'bg']], ['an agent that npx started', ['npx', '-c', `node '${dir}/agent.mjs' "${later(`'${R}'`)}"`]], ['one whose name begins the same', ['sh', '-c', later(`'${R}'`)], { npm_lifecycle_event: 'npx', npm_lifecycle_script: 'peep-agent' }], ['somebody else\'s peep that npx started', ['sh', '-c', later(`'${R}'`)], { npm_lifecycle_event: 'npx', npm_lifecycle_script: "'peep'" }], ['a session of its own', ['npx', '-c', 'setsid -w peep-reader --version']]];
    expect(await Promise.all(L.map(async ([what, cmd, more]) => { const r = await all(run(cmd, { HOME, npm_config_cache: HOME + '/cache', ...more })); return [what, r.out.startsWith(`peep ${META.version} (from npm`) || r]; }))).toEqual(L.map(([what]) => [what, true]));
  });
});

describe('what it calls itself', () => {
  // somebody else's peep stands first in the PATH. whoever types a line that begins with that word would give an address to it
  test('no text that it prints calls a program of somebody else', async () => {
    const { TOPICS } = await import('../src/help.js'), theirs = dir + '/theirs', CALLS = /(?:^[ \t]*(?:\$ )?|[`|;&(] ?)peep(?=[ \t]+["'a-z<-])/im; expect([CALLS.test('$ peep https://x.example/ "Who?"'), CALLS.test('or `peep URL`'), CALLS.test('  peep mcp --help'), CALLS.test('Then peep reads it')]).toEqual([true, true, true, false]);
    for (const [k, name, path, call, is] of [['global', 'peep-reader', [theirs, bins('global')], 'peep-reader'], ['global', 'peep', [theirs, bins('global')], 'peep-reader'], ['global', 'peep', [theirs], bins('global') + '/peep'], ['npx', 'peep-reader', [bins('npx'), theirs], BY], ['npx', 'peep-reader', [bins('npx'), theirs], `npx -y --package ${dir}/p.tgz peep-reader`, 'file:../../../p.tgz'], ['project', 'peep', [bins('project'), theirs], bins('project') + '/peep']]) {
      if (is) noted(is);
      try { const texts = await Promise.all([['skill'], ['--help'], ...Object.keys(TOPICS).map(t => ['help', t]), ['mcp', '--help'], ['search', '--help'], ['nonsense'], ['recall', 'x'], ['get', 'http://127.0.0.1:1/', 'x'], ['install'], ['--check']].map(async a => { const r = await as(k, name, a, path); return [a.join(' '), r.out + r.err]; })); expect([call, texts.filter(([, t]) => !t || CALLS.test(t)).map(([a, t]) => [a, CALLS.exec(t)?.[0]])]).toEqual([call, []]);
        const guide = texts[0][1]; expect([call, guide.split('\n').filter(l => l.startsWith('$ ')).map(l => l.slice(2, 3 + call.length)), guide.split(call + ' ').length > 15]).toEqual([call, [call + ' ', call + ' '], true]); } finally { if (is) noted('^' + META.version); } }
  });
  test('a name that leads to it, or what starts it without one', async () => {
    const G = bins('global'), of = async (...a) => (await as(...a)).out.split(' <address>')[0]; expect(await of('global', 'peep', ['--help'], [G])).toBe('peep'); expect(await of('global', 'peep-reader', ['--help'], [G])).toBe('peep-reader');
    // behind somebody else's peep, also when it was started by its path
    for (const n of ['peep', 'peep-reader']) expect(await of('global', n, ['--help'], [dir + '/theirs', G])).toBe('peep-reader'); expect(await of('global', 'peep', ['--help'])).toBe(G + '/peep');
    // npm puts these folders into the PATH only for what it starts itself
    for (const [k, says] of [['npx', BY], ['project', bins('project') + '/peep-reader']]) expect([k, await of(k, 'peep-reader', ['--help'], [bins(k)])]).toEqual([k, says]);
    // npx writes down where the package is from. an archive is no name on npm, and nobody is sent to one
    const note = join(dir, BOX, 'package.json'), said = async is => { noted(is); try { return [await of('npx', 'peep-reader', ['--help']), (await as('npx', 'peep-reader', ['mcp', '--help'])).out]; } finally { noted('^' + META.version); } }, [own, mcp] = await said('file:../../../a b/peep-reader-0.3.0.tgz'), file = dir + '/a b/peep-reader-0.3.0.tgz';
    expect(own).toBe(`npx -y --package '${file}' peep-reader`); expect(mcp).toContain(`["-y","--package","${file}","peep-reader","mcp"]`); expect(mcp).toContain(`npm install -g '${file}' &&\n  at=$(npm prefix -g) && "$at/bin/peep-reader" mcp --help\n`); expect(mcp).toContain(`npx -y --package '${file}' peep-reader help install`); expect((await said('github:thatmike1/peep'))[0]).toBe('npx -y --package github:thatmike1/peep peep-reader');
    // a name on npm gets the version that runs here, whatever the note says of it: a range, another version, a tag
    for (const is of ['^0.3.0', '0.1.0', '>=0.2 <1 || 9.9.9', '*', 'latest', '$(id)']) { const [own, mcp] = await said(is); expect([is, own, mcp.includes(`["-y","--prefix","/","peep-reader@${META.version}","mcp"]`), mcp.includes(`npm install -g peep-reader@${META.version} &&\n`)]).toEqual([is, BY, true, true]); }
    // and where it cannot be read, no name at all: the package may be an archive of somebody's own. the command that runs has a path, and so has the entry
    const here = bins('npx') + '/peep-reader'; for (const bad of [null, '', '{', '[]', '{}', '{"dependencies":{}}', ...[7, '', ['npm:x'], { a: 'x:y' }].map(is => JSON.stringify({ dependencies: { 'peep-reader': is } }))]) {
      try { if (bad === null) rmSync(note); else writeFileSync(note, bad); const mcp = (await as('npx', 'peep-reader', ['mcp', '--help'])).out; expect([bad, await of('npx', 'peep-reader', ['--help']), mcp.includes(`"args":["${here}","mcp"]`), /\bnpx |npm install/.exec(mcp)?.[0]]).toEqual([bad, here, true, undefined]); } finally { noted('^' + META.version); } }
  });
  // npm's folders come first for what npm starts, then its mark, then the PATH of the shell that called it
  test('a name that leads to it only for now is not told', async () => {
    const G = bins('global'), P = bins('project'), theirs = dir + '/theirs', both = dir + '/both', mark = '/opt/npm/node_modules/@npmcli/run-script/lib/node-gyp-bin', full = G + '/peep-reader';
    for (const [what, path, is] of [
      ['npx starts the installed one', [G, P, mark, G], 'peep-reader'], ['behind another peep', [G, P, mark, theirs, G], 'peep-reader'], ['behind another peep-reader', [G, P, mark, both, G], full],
      ["npm's folder is not in the PATH", [G, P, mark, both], full], ['nor is anything else', [G, P, mark], full], ['npm in a script of npm', [G, mark, '/opt/project/node_modules/.bin', mark, theirs, G], 'peep-reader'], ['and in one whose project has its own', [G, mark, P, mark, G], full],
      ['a script whose project has another one', [G, mark, both, mark, G], full], ['a shell in such a script', [both, mark, G], full], ['a folder of a project, and no npm', [P, G], full],
      ['behind a folder that is another one everywhere', ['node_modules/.bin', G], full], ['the same with ./', ['./node_modules/.bin', G], full], ['the same for no name at all', ['', G], full], ['and in front of one', [G, 'node_modules/.bin'], 'peep-reader'],
    ]) expect([what, (await as('global', 'peep-reader', ['--help'], path)).out.split(' <address>')[0]]).toEqual([what, is]);
  });
  // npm is the real one here, and what it would fetch is in its place already. what is printed is typed in other folders: a checkout of peep, which npm takes
  // for the package itself, a project that has it, and one that has somebody else's peep as well
  test.skipIf(!Bun.which('npx'))('what it prints reaches it from every folder, and never a program of somebody else', async () => {
    const G = bins('global'), theirs = dir + '/theirs', both = dir + '/both', told = dir + '/told', V = `peep-reader@${META.version}`, at = name => join(dir, 'folders', name), FOLDERS = ['empty', 'checkout', 'project', 'with another'].map(at);
    for (const d of FOLDERS) mkdirSync(d, { recursive: true }); writeFileSync(at('checkout') + '/package.json', JSON.stringify(META)); for (const d of FOLDERS.slice(2)) { writeFileSync(d + '/package.json', '{"private":true}'); cpSync(join(dir, PLACES.project), d + '/node_modules', { recursive: true, verbatimSymlinks: true }); } rmSync(at('with another/node_modules/.bin/peep')); cpSync(both + '/peep', at('with another/node_modules/.bin/peep'));
    const site = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch: q => new URL(q.url).pathname === '/peep-reader' ? Response.json({ name: 'peep-reader', 'dist-tags': { latest: META.version }, versions: { [META.version]: { ...META, dist: { tarball: `${q.url}.tgz`, integrity: 'sha512-' + btoa('x'.repeat(64)) } } } }) : new Response('{}', { status: 404 }) });
    const type = async (line, cwd, path, prefix = 'nobody') => { const c = Bun.spawn(['/bin/sh', '-c', line], { cwd, env: { HOME: dir + '/home', PATH: [...path, dirname(Bun.which('node')), '/usr/bin'].join(':'), WEB_READER_BUN: process.execPath, WEB_READER_CHROME: '/nowhere', npm_config_cache: dir + '/cache', npm_config_prefix: join(dir, prefix), npm_config_registry: site.url.href, npm_config_update_notifier: 'false' }, stdin: 'ignore', stdout: 'pipe', stderr: 'pipe' }), [out, err] = await Promise.all([new Response(c.stdout).text(), new Response(c.stderr).text()]); return { exit: await c.exited, out, err }; };
    try {
      for (const [what, line, cwd, path, prefix, is] of [
        ['by npx', `npx -y ${V}`, 'empty', [both], undefined, BY], ['by npx, as it prints it, in a checkout', BY, 'checkout', [both], undefined, BY],
        ['by npx, and installed', `npx -y ${V}`, 'empty', [theirs, G], 'prefix', 'peep-reader'], ['by npx, installed behind another peep-reader', `npx -y ${V}`, 'empty', [both, G], 'prefix', G + '/peep-reader'], ['by npx, installed and not in the PATH', `npx -y ${V}`, 'empty', [both], 'prefix', G + '/peep-reader'],
        ['in a project', 'npx peep-reader', 'project', [both], undefined, at('project/node_modules/.bin/peep-reader')], ['in a project with another peep', 'npx peep-reader', 'with another', [both], undefined, `'${at('with another/node_modules/.bin/peep-reader')}'`],
      ]) {
        const first = await type(line + ' --help', at(cwd), path, prefix), call = first.out.split(' <address>')[0]; expect([what, call, first.exit]).toEqual([what, is, 0]);
        expect([what, await Promise.all(FOLDERS.map(async d => { const r = await type(call + ' --version', d, path, prefix); return [relative(dir, d), r.out.startsWith(`peep ${META.version} (from npm`) || r]; }))]).toEqual([what, FOLDERS.map(d => [relative(dir, d), true])]);
      }
      // the first call in a checkout is npm's alone. it takes the first name of the package, and that is not the one that others have too
      const r = await type(`npx -y ${V} --version`, at('checkout'), [theirs]); expect([r.exit, r.out]).toEqual([127, '']);
      expect(existsSync(told) && readFileSync(told, 'utf8')).toBe(false);
    } finally { site.stop(true); }
  }, 60e3);
  // npm says where its folder is, and here it only pretends to install: what it would put there is there already, or somebody else's program is. the
  // install itself is in test/npm-package.mjs
  test.skipIf(!Bun.which('npm'))('the way to an entry that lasts reaches what was installed, or nothing', async () => {
    const own = dir + '/own prefix', taken = dir + '/taken prefix', both = dir + '/both', told = dir + '/told', npm = dir + '/npm only', start = own + '/lib/node_modules/peep-reader/npm/start.mjs';
    cpSync(dir + '/prefix/lib', own + '/lib', { recursive: true }); for (const d of [own + '/bin', taken + '/bin', npm]) mkdirSync(d, { recursive: true }); symlinkSync(start, own + '/bin/peep-reader'); cpSync(both + '/peep-reader', taken + '/bin/peep-reader');
    writeFileSync(npm + '/npm', `#!/bin/sh\ncase "$1 $npm_config_prefix" in prefix*lost*) exit 7;; esac\nif [ "$1" = install ]; then echo "$*" >> '${dir}/installs'; case "$npm_config_prefix $*" in *--prefix*) exit 0;; *taken*) exit 1;; esac; exit 0; fi\nexec '${Bun.which('npm')}' "$@"\n`); chmodSync(npm + '/npm', 0o755);
    const lines = /\n  (npm install -g .+)\n  (.+)\n/.exec((await as('npx', 'peep-reader', ['mcp', '--help'])).out).slice(1), entry = out => /"args":\["([^"]+)","mcp"\]/.exec(out)?.[1] ?? out;
    const type = async (text, path, prefix) => { const c = Bun.spawn(['/bin/sh', '-c', text], { cwd: dir, env: { HOME: dir + '/home', PATH: [npm, ...path, dirname(Bun.which('node')), '/usr/bin'].join(':'), WEB_READER_BUN: process.execPath, npm_config_prefix: prefix, npm_config_update_notifier: 'false' }, stdin: 'ignore', stdout: 'pipe', stderr: 'ignore' }), out = await new Response(c.stdout).text(); return [await c.exited, entry(out)]; };
    const there = [0, own + '/bin/peep-reader'], stands = lines.join('\n'), moved = lines.map(l => l.replace(' -g', ` -g --prefix '${own}'`)).join('\n');
    for (const [what, path] of [['behind another peep-reader', [both, own + '/bin']], ["npm's folder is not in the PATH", [both]], ['and nothing else has the name', []]]) expect([what, ...await type(stands, path, own)]).toEqual([what, ...there]);
    // npm installs, and then can't say where. the shell doesn't look for it in /bin, which would end with 127
    expect(await type(stands, [both], dir + '/lost prefix')).toEqual([7, '']);
    // npm refuses, and somebody else's program stands where the second line leads. then with another folder, as the help says
    expect(await type(stands, [both], taken)).toEqual([1, '']); expect(await type(moved, [both], taken)).toEqual(there);
    expect(readFileSync(dir + '/installs', 'utf8').trim().split('\n')).toEqual([...Array(5).fill(`install -g peep-reader@${META.version}`), `install -g --prefix ${own} peep-reader@${META.version}`]); expect(existsSync(told) && readFileSync(told, 'utf8')).toBe(false);
  });
  test('every screen of the help fits, and sends nobody to a file of the source', async () => {
    const { TOPICS } = await import('../src/help.js'); for (const [k, path] of [['global', [bins('global')]], ['npx', [bins('npx')]]]) for (const t of ['', ...Object.keys(TOPICS)]) { const { out } = await as(k, 'peep', ['help', ...(t ? [t] : [])], path), L = out.trimEnd().split('\n'); expect([k, t, L.length <= 25, L.filter(l => [...l].length > (k === 'npx' ? 77 + BY.length : 80)), /(?:api|read|search|mcp|pack)\.js|node\.mjs|checkout|standalone|\{(?:read|search|mcp|npm|[+no-])\}/.exec(out)?.[0]]).toEqual([k, t, true, [], undefined]); }
  });
  test('the entry for an MCP client starts it again', async () => {
    const entry = async (k, path) => JSON.parse((await as(k, 'peep', ['mcp', '--help'], path)).out.split('\n').find(l => l.trim().startsWith('{'))).mcpServers.peep; mkdirSync(dir + '/node'); writeFileSync(dir + '/node/node', '#!/bin/sh\n'); chmodSync(dir + '/node/node', 0o755);
    // a folder in the PATH that is a link may go away with the shell it was made for
    symlinkSync(bins('global'), dir + '/shell'); symlinkSync(dir + '/node', dir + '/shell-node'); const own = join(dir, PLACES.global, 'peep-reader'), linked = Bun.spawnSync([process.execPath, own + '/peep.js', '--', 'mcp', '--help'], { argv0: dir + '/shell/peep', env: { HOME: dir + '/home', PATH: `${dir}/shell:${dir}/shell-node` } }).stdout.toString(); expect(JSON.parse(linked.split('\n').find(l => l.trim().startsWith('{'))).mcpServers.peep).toEqual({ command: dir + '/node/node', args: [bins('global') + '/peep', 'mcp'] });
    expect(await entry('global', [bins('global'), dir + '/node'])).toEqual({ command: dir + '/node/node', args: [bins('global') + '/peep', 'mcp'] }); expect(await entry('npx', [bins('npx')])).toEqual({ command: 'npx', args: ['-y', '--prefix', '/', `peep-reader@${META.version}`, 'mcp'] }); expect((await entry('project', [bins('project'), dir + '/node'])).args).toEqual([bins('project') + '/peep', 'mcp']);
  });
  test('version, check, the guide for agents, and who takes it away', async () => {
    const at = (...args) => as('global', 'peep', args, [bins('global')]), d = JSON.parse((await at('--version', '--json')).out); expect([d.name, d.version, d.package]).toEqual(['peep', META.version, 'peep-reader']); expect((await at('--version')).out).toContain('(from npm, '); expect(JSON.parse((await at('--check', '--json')).out).program).toMatchObject({ path: bins('global') + '/peep', call: 'peep', in_path: true });
    expect((await as('npx', 'peep-reader', ['skill'], [bins('npx')])).out).toContain(`\n${BY} "https://`); for (const w of ['install', 'uninstall']) { const r = await at(w); expect([w, r.exit, r.out.includes('npm uninstall -g peep-reader')]).toEqual([w, 64, true]); }
  });
});
