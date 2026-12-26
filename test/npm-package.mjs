// packs the npm package and uses it the way a stranger would: installed from the archive into folders of its own under TMPDIR, with an empty home, a Node
// and no Bun in the PATH. it needs npm, a network (npm fetches the Bun, 81 MB) and some 600 MB there, publishes nothing, and takes everything away again.
// a registry on this machine hands out the archive, so that the commands are the ones in the guides, and passes on what else npm asks for
//
//   node test/npm-package.mjs [ARCHIVE.tgz]
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url)), T = mkdtempSync(join(tmpdir(), 'peep-npm-')), NODE = dirname(process.execPath), HOME = join(T, 'home'), WORK = join(T, 'a "work" folder'), CACHE = join(T, 'cache');
let bad = 0, count = 0; const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), check = (what, got, want) => { count++; if (same(got, want)) return console.log(`ok    ${what}`); bad++; console.log(`WRONG ${what}\n      got  ${JSON.stringify(got)}\n      want ${JSON.stringify(want)}`); };
const holds = (what, text, ...words) => check(what, words.filter(w => !text.includes(w)), []);
const env = (path = [], more = {}) => ({ HOME, PATH: [...path, NODE, '/usr/bin', '/bin'].join(':'), TMPDIR: T, PULSE_SINK: 'agent_silence', npm_config_cache: CACHE, npm_config_registry: at, npm_config_update_notifier: 'false', npm_config_fund: 'false', npm_config_audit: 'false', WEB_READER_CHROME: chrome, ...more });
const run = (cmd, args, { path, more, cwd = WORK, input, watch, group = false } = {}) => new Promise(ok => { const c = spawn(cmd, args, { cwd, env: env(path, { ...(cmd === 'npm' ? { HOME: join(T, 'home of npm') } : {}), ...more }), stdio: ['pipe', 'pipe', 'pipe'], detached: group }); let out = '', err = ''; c.stdout.setEncoding('utf8').on('data', s => { out += s; }); c.stderr.setEncoding('utf8').on('data', s => { err += s; }); c.stdin.on('error', () => {}); watch?.(c); if (input !== null) c.stdin.end(input ?? ''); c.on('error', e => ok({ exit: e.code, out, err })); c.on('close', (code, by) => ok({ exit: code ?? by, out, err })); });
const tree = d => existsSync(d) ? readdirSync(d, { recursive: true }).map(String).sort() : [], sum = f => createHash('sha256').update(readFileSync(f)).digest('hex'), mb = d => Math.round(+spawnSync('du', ['-sk', d]).stdout.toString().split('\t')[0] / 1000);
const program = (f, text) => { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, text); chmodSync(f, 0o755); return f; };

// no real browser is opened by this. the stand-in for Chrome says that it was started, and ends. a path that leads nowhere would not do: peep looks further then
const drove = join(T, 'drove'), chrome = program(join(T, 'chrome'), `#!/bin/sh\necho started >> "${drove}"\nexit 1\n`);
let at = '', tgz, meta, asked = []; for (const d of [HOME, WORK, CACHE, join(T, 'home of npm')]) mkdirSync(d);
const server = createServer(async (q, s) => {
  asked.push(q.url); if (q.method !== 'GET' && q.method !== 'HEAD') { s.writeHead(405).end(); return; }
  if (q.url === '/robots.txt') { s.writeHead(404).end(); return; } const page = /^\/(tarn[\w-]*\.html)$/.exec(q.url)?.[1]; if (page) { s.writeHead(200, { 'content-type': 'text/html' }).end(readFileSync(join(ROOT, 'examples', page))); return; }
  if (q.url === '/fees' || q.url === '/late') { s.writeHead(200, { 'content-type': 'text/html' }).end(q.url === '/fees' ? readFileSync(join(ROOT, 'examples/fees.html')) : '<!doctype html><title>Late</title><div id="root"></div><script src="/app.js"></script>'); return; } if (q.url.startsWith('/slow')) return;
  if (q.url === '/peep-reader') { s.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ name: 'peep-reader', 'dist-tags': { latest: meta.version }, versions: { [meta.version]: { ...meta, dist: { tarball: `${at}peep-reader.tgz`, integrity: 'sha512-' + createHash('sha512').update(readFileSync(tgz)).digest('base64') } } } })); return; }
  if (q.url === '/peep-reader.tgz') { s.writeHead(200).end(readFileSync(tgz)); return; }
  // npm keeps this Bun in its cache after the first time
  try { const r = await fetch('https://registry.npmjs.org' + q.url); s.writeHead(r.status, { 'content-type': r.headers.get('content-type') || '' }).end(Buffer.from(await r.arrayBuffer())); } catch (e) { s.writeHead(502).end(String(e)); }
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok)); at = `http://127.0.0.1:${server.address().port}/`; const FEES = at + 'fees';

try {
  // ---- the archive
  if (process.argv[2]) tgz = resolve(process.argv[2]); else { const r = spawnSync(join(NODE, 'npm'), ['pack', '--pack-destination', T], { cwd: ROOT, env: env() }); if (r.status) throw new Error(`npm pack: ${r.stderr}`); tgz = join(T, r.stdout.toString().trim().split('\n').at(-1)); }
  mkdirSync(join(T, 'look')); spawnSync('tar', ['-xzf', tgz, '-C', join(T, 'look')]); const look = join(T, 'look/package'), files = tree(look).filter(f => statSync(join(look, f)).isFile()); meta = JSON.parse(readFileSync(join(look, 'package.json'), 'utf8'));
  const MAY = /^(?:(?:peep|read|search|mcp|api)\.js|node\.mjs|package\.json|LICENSE|(?:README|SKILL|MCP|LICENSES|NOTICE)\.md|npm\/(?:start\.mjs|runtime\.mjs|bunfig\.toml|tsconfig\.json)|src\/[\w./-]+|docs\/\w[\w-]*\.md|design-v2\/(?:packaging|safety|extraction|history)\.md|licenses\/bun-[\d.]+\.md|examples\/[\w-]+\.(?:html|json|js))$/;
  console.log(`${basename(tgz)}, ${statSync(tgz).size} bytes, ${files.length} files, sha256 ${sum(tgz)}`);
  check('nothing in the archive but what belongs to it', files.filter(f => !MAY.test(f) || f === 'src/setup.js'), []); check('every file is that of the source', files.filter(f => sum(join(look, f)) !== sum(join(ROOT, f))), []);
  holds('the texts that go with it', files.join('\n'), 'LICENSE', 'LICENSES.md', 'NOTICE.md', 'licenses/bun-1.5.0.md', 'src/vendor/tldts.LICENSE', 'src/vendor/MPL-2.0.txt', 'src/vendor/public_suffix_list.dat', 'examples/fees.html', 'SKILL.md');
  check('no step of its own when it is installed, one dependency', [meta.scripts, meta.dependencies, meta.optionalDependencies, meta.private], [undefined, { '@oven/bun-linux-x64': '1.5.0' }, undefined, undefined]);
  rmSync(join(T, 'look'), { recursive: true });

  // ---- somebody else's peep and bun, and a folder that wants to have a say
  const other = join(T, 'other'), theirs = program(join(other, 'bin/peep'), '#!/bin/sh\necho somebody else\n'), before = sum(theirs), touched = join(T, 'touched'); program(join(T, 'badbun/bun'), `#!/bin/sh\necho called >> "${touched}"\n`);
  const evil = join(T, 'evil'); mkdirSync(evil); const hook = `require('fs').appendFileSync(${JSON.stringify(touched)}, 'loaded\\n');`; writeFileSync(join(evil, 'hook.js'), hook); writeFileSync(join(evil, 'bunfig.toml'), 'preload = ["./hook.js"]\n'); writeFileSync(join(evil, '.env'), 'WEB_READER_HOME=/nowhere/at/all\nWEB_READER_BUN=/nowhere/bun\n'); writeFileSync(join(evil, 'tsconfig.json'), JSON.stringify({ compilerOptions: { baseUrl: '.', paths: { '*': ['./hook.js'], './src/*': ['./hook.js'] } } })); writeFileSync(join(evil, 'package.json'), '{"type":"commonjs","imports":{"#x":"./hook.js"}}'); cpSync(join(ROOT, 'examples/fees.html'), join(evil, 'fees.html')); cpSync(join(ROOT, 'examples/fees.html'), join(WORK, 'fees and times.html'));

  // ---- npx, with that peep in the PATH
  const ASK = ['--file', 'fees and times.html', 'How much does a "tent" cost?'], TENT = 'A tent costs 9 euros per night.';
  let r = await run('npx', ['-y', 'peep-reader', ...ASK], { path: [join(other, 'bin')] }); check('npx peep-reader: a question with quotes in it', [r.exit, r.out.includes(TENT)], [0, true]);
  asked = []; r = await run('npx', ['-y', 'peep-reader', '--file', 'fees and times.html', 'What does exit status 41 mean?'], { path: [join(other, 'bin')] }); check('npx: not found is exit 1', [r.exit, r.out.startsWith('NOT FOUND')], [1, true]); console.log(`      a second npx asked the registry for ${JSON.stringify(asked)}`);
  r = await run('npx', ['-y', 'peep-reader', '--help'], { path: [join(other, 'bin')] }); check('npx: the help names a command that works', r.out.split('\n')[0].startsWith('npx -y peep-reader <address>'), true);
  r = await run('npx', ['-y', 'peep-reader', 'mcp', '--help']); check('npx: the entry for a client is npx again', JSON.parse(r.out.split('\n').find(l => l.trim().startsWith('{'))), { mcpServers: { peep: { command: 'npx', args: ['-y', 'peep-reader', 'mcp'] } } });
  // what it prints to go on with is typed into a shell afterwards, where npx has ended and its folders are not in the PATH
  r = await run('npx', ['-y', 'peep-reader', at + 'tarn.html', 'What does exit status 41 mean?', '--crawl', '--pages', '1'], { path: [join(other, 'bin')] }); const on = /\[go on: (.+)\]/.exec(r.out)?.[1] || 'false'; check('npx: the call to go on with is npx again', on.startsWith('npx -y peep-reader --resume '), true); r = await run('/bin/sh', ['-c', on], { path: [join(other, 'bin')] }); check('and it goes on', [r.exit, r.out.includes('A file changed while it was being copied')], [0, true]);
  r = await run('npx', ['-y', 'peep-reader', at + 'tarn.html', 'What does exit status 41 mean?'], { path: [join(other, 'bin')] }); r = await run('npx', ['-y', 'peep-reader', at + 'tarn.html', 'What does exit status 41 mean?', '--follow', /--follow (\S+)/.exec(r.out)?.[1] || ''], { path: [join(other, 'bin')] }); check('npx: a linked page is followed by its ID', [r.exit, r.out.includes('A file changed while it was being copied')], [0, true]);
  r = await run('peep', ['x'], { path: [join(other, 'bin')] }); check('npx: the other peep is as it was', [r.out, sum(theirs), readdirSync(join(other, 'bin'))], ['somebody else\n', before, ['peep']]); rmSync(join(CACHE, '_npx'), { recursive: true });

  // ---- npm install -g
  r = await run('npm', ['install', '-g', '--prefix', other, 'peep-reader']); check('install where another peep stands: npm stops, and leaves it and nothing else', [r.exit !== 0, r.err.includes('EEXIST'), sum(theirs), tree(other).filter(f => !/^lib(?:\/node_modules)?$/.test(f))], [true, true, before, ['bin', 'bin/peep']]);
  const own = join(T, 'own prefix'), bin = join(own, 'bin'), lib = join(own, 'lib/node_modules/peep-reader'); r = await run('npm', ['install', '-g', '--prefix', own, '--ignore-scripts', 'peep-reader']); check('install into a folder of its own, with scripts off', [r.exit, readdirSync(bin)], [0, ['peep', 'peep-reader']]); console.log(`      ${mb(own)} MB on disk, ${mb(CACHE)} MB in npm's cache`);
  const peep = (args, o = {}) => run('peep', args, { path: [bin], ...o });
  r = await peep(['--version', '--json']); check('the version', (({ version, package: p, runtime }) => [version, p, runtime.bun])(JSON.parse(r.out)), [meta.version, 'peep-reader', '1.5.0']);
  for (const [what, args, exit, ...words] of [['an answer', ASK, 0, TENT], ['a doubt', ['--file', 'fees and times.html', 'How much does a canoe cost for a day?'], 3, 'Canoe | 8 | 30', '--section'], ['a miss', ['--file', 'fees and times.html', 'What does exit status 41 mean?'], 1, 'NOT FOUND'], ['no page', [at + 'late', 'When does the sauna open?'], 2, 'NO PAGE'], ['a page from a server', [FEES, 'How much does a tent cost?'], 0, TENT], ['a call that makes no sense', ['nonsense'], 64, 'usage: peep <address>'], ['words after --', ['--file', 'fees and times.html', '--', '--tent'], 1, 'NOT FOUND'], ['a -- that comes first', ['--', '--help'], 64, '--help'], ['npm, not peep, removes it', ['uninstall'], 64, 'npm uninstall -g peep-reader'], ['the guide for agents', ['skill'], 0, 'name: peep\n', 'peep "https://'], ['the licenses', ['licenses'], 0, 'Apache License', 'Mozilla Public License', 'Thomas Parisot', 'JavaScriptCore'], ['the help', ['help', 'install'], 0, 'npm uninstall -g peep-reader']]) { r = await peep(args); check(`${what}: exit ${exit}`, [r.exit, words.filter(w => !r.out.includes(w)), r.err], [exit, [], '']); }
  r = await run('peep-reader', ['--help'], { path: [join(other, 'bin'), bin] }); check('behind another peep it calls itself peep-reader', r.out.split('\n')[0].startsWith('peep-reader <address>'), true); r = await run('peep-reader', ['skill'], { path: [join(other, 'bin'), bin] }); check('and so does its guide', [/^peep-reader "https:/m.test(r.out), /(?:^|`)peep (?:"|URL|--)/m.test(r.out)], [true, false]);
  r = await run(join(bin, 'peep'), ['--help']); check('outside the PATH it calls itself by the whole path', r.out.split('\n')[0].startsWith(`'${bin}/peep' <address>`), true);
  r = await run('peep', ['--file', 'fees.html', 'How much does a tent cost?'], { cwd: evil, path: [bin, join(T, 'badbun')] }); check('settings of the folder and a bun in the PATH have no say', [r.exit, r.out.includes(TENT), existsSync(touched)], [0, true, false]);
  // the browser is started by a second Bun, in the same folder
  rmSync(drove, { force: true }); r = await run('peep', [FEES, 'How much does a tent cost?', '--browser', 'always', '--timeout', '15'], { cwd: evil, path: [bin, join(T, 'badbun')]}); check('nor when the browser is started', [r.exit, existsSync(drove), existsSync(touched)], [2, true, false]);
  // a signal to it alone, and one to all of its group as Ctrl-C is. both leave the page that was read, and no process
  for (const [what, args, group] of [['a signal', [FEES, at + 'slow?1'], false], ['Ctrl-C', [FEES, at + 'slow?2'], true]]) { r = await run('peep', [...args, 'How much does a tent cost?'], { path: [bin], group, watch: c => { const f = setInterval(() => { if (!asked.some(u => args[1].endsWith(u))) return; clearInterval(f); setTimeout(() => process.kill(group ? -c.pid : c.pid, 'SIGINT'), 200); }, 20); } }); check(`${what} stops it after the last lines`, [r.exit, r.out.includes(TENT), r.out.trimEnd().endsWith('[2 pages: 1 answered, 1 not read]')], [3, true, true]); }
  check('nothing of it goes on running', readdirSync('/proc').filter(p => { try { return readFileSync(`/proc/${p}/cmdline`, 'utf8').includes(T); } catch { return false; } }), []);
  const text = program(join(T, 'text'), 'x\n'); chmodSync(text, 0o644); for (const f of ['/nowhere/bun', text]) { r = await run(join(bin, 'peep'), ['--version'], { more: { WEB_READER_BUN: f } }); check(`a Bun that cannot be started, ${basename(f)}`, [r.exit, r.out, r.err.startsWith(`FAILED: ${f} could not be started (E`), r.err.trim().split('\n').length], [2, '', true, 1]); }
  r = await run(join(bin, 'peep'), ['--version'], { more: { WEB_READER_BUN: 'bun' } }); check('a Bun of your own is named by its full path', [r.exit, r.err.includes('full path')], [2, true]);

  // ---- as a server, started with what it prints and with nothing in the PATH
  const say = (id, method, params) => JSON.stringify({ jsonrpc: '2.0', ...(id ? { id } : {}), method, ...(params ? { params } : {}) }) + '\n', talk = [say(1, 'initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'test', version: '1' } }), say(0, 'notifications/initialized'), say(2, 'tools/list'), say(3, 'tools/call', { name: 'read_page', arguments: { url: FEES, question: 'How much does a tent cost?' } })].join('');
  const entry = JSON.parse((await peep(['mcp', '--help'])).out.split('\n').find(l => l.trim().startsWith('{'))).mcpServers.peep; check('the entry for a client has full paths', [entry.command.startsWith('/'), entry.args], [true, [join(bin, 'peep'), 'mcp']]);
  r = await run(entry.command, [...entry.args, '--allow-local'], { more: { PATH: '/nowhere' }, input: talk }); const M = r.out.trim().split('\n').map(l => JSON.parse(l)), of = n => M.find(m => m.id === n)?.result; check('the server answers without a PATH', [of(1)?.serverInfo?.name, of(1)?.serverInfo?.version, of(2)?.tools?.length, of(3)?.structuredContent?.status], ['peep', meta.version, 5, 'answered']);

  // ---- and goes again
  const kept = tree(HOME).filter(f => !f.startsWith('.cache/web-reader')); check('nothing in the home folder but its own copies', kept, ['.cache']);
  r = await run('npm', ['uninstall', '-g', '--prefix', own, 'peep-reader']); check('uninstall takes all of it, and no more', [r.exit, tree(own).filter(f => !/^(?:bin|lib(?:\/node_modules)?)$/.test(f)), sum(theirs), readdirSync(join(other, 'bin'))], [0, [], before, ['peep']]);

  // ---- as a part of somebody's project
  const site = join(T, 'project'); mkdirSync(site); writeFileSync(join(site, 'package.json'), '{"name":"project","private":true}'); writeFileSync(join(site, 'bunfig.toml'), 'preload = ["./hook.js"]\n'); writeFileSync(join(site, 'hook.js'), hook); r = await run('npm', ['install', 'peep-reader'], { cwd: site }); check('npm install in a new project', r.exit, 0);
  const code = `import { read, stream, check, ReaderError } from 'peep-reader';\nconst r = await read(${JSON.stringify(FEES)}, 'How much does a tent cost?'); let n = 0; for await (const p of stream([${JSON.stringify(FEES)}, ${JSON.stringify(at + 'late')}], 'How much does a tent cost?')) n += p.exit + 1;\nconsole.log(JSON.stringify([r.status, r.text.includes('9 euros'), n, (await check()).status, typeof ReaderError]));`; writeFileSync(join(site, 'use.mjs'), code);
  r = await run('node', ['use.mjs'], { cwd: site, path: [join(T, 'badbun')] }); check("import from 'peep-reader' in Node, past the bun in the PATH", [r.exit, r.out.trim(), r.err, existsSync(touched)], [0, '["answered",true,4,"ok","function"]', '', false]);
  const bun = join(site, 'node_modules/@oven/bun-linux-x64/bin/bun'); rmSync(join(site, 'bunfig.toml')); writeFileSync(join(site, 'use.ts'), code.replace(', ReaderError', '').replace('typeof ReaderError', "'function'")); r = await run(bun, ['use.ts'], { cwd: site }); check("import from 'peep-reader' in Bun", [r.exit, r.out.trim(), r.err], [0, '["answered",true,4,"ok","function"]', '']);
  r = await run('npx', ['peep-reader', '--help'], { cwd: site }); check('npx in the project runs its own', [r.exit, r.out.split('\n')[0].startsWith('npx -y peep-reader <address>')], [0, true]);
  rmSync(join(site, 'node_modules/@oven'), { recursive: true }); r = await run('node', ['--input-type=module', '-e', "import { read } from 'peep-reader'; try { await read('https://example.com', 'What?'); } catch (e) { console.log(e.code, e.message); }"], { cwd: site, path: [join(T, 'badbun')] }); check('without its Bun it says so, and takes no other', [r.out.startsWith('NO_BUN Bun 1.5.0 belongs to peep-reader'), existsSync(touched)], [true, false]); r = await run('npx', ['peep-reader', '--version'], { cwd: site, path: [join(T, 'badbun')] }); check('and so does the command', [r.exit, r.err.includes('FAILED: Bun 1.5.0 belongs to peep-reader'), existsSync(touched)], [2, true, false]);
} finally { server.closeAllConnections(); server.close(); rmSync(T, { recursive: true, force: true }); }
console.log(`${count - bad} of ${count} right`); process.exit(bad ? 1 : 0);
