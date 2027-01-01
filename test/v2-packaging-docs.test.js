// the guides that go with the source: what they show is what the command prints, what they name is there, and no link leads nowhere. everything
// is asked of the invented pages in examples/, and nothing leaves this machine
import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from 'bun:test';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { dirname, join, relative } from 'path';
setDefaultTimeout(60e3);
const ROOT = join(import.meta.dir, '..'), text = f => readFileSync(join(ROOT, f), 'utf8'), GUIDES = ['README.md', 'SKILL.md', 'MCP.md', 'LICENSES.md', 'NOTICE.md', ...readdirSync(join(ROOT, 'docs')).map(f => 'docs/' + f), ...['packaging', 'safety', 'extraction', 'history'].map(f => `design-v2/${f}.md`)]; let home, serve, at;
const run = async args => { const c = Bun.spawn([process.execPath, 'peep.js', ...args], { cwd: ROOT, env: { HOME: home, PATH: '/usr/bin', WEB_READER_CHROME: '/nowhere' }, stdin: 'ignore', stdout: 'pipe', stderr: 'pipe' }), [out, err] = await Promise.all([new Response(c.stdout).text(), new Response(c.stderr).text()]); return { exit: await c.exited, out, err }; };
beforeAll(async () => { home = mkdtempSync(tmpdir() + '/peep-pd-'); serve = Bun.spawn([process.execPath, 'examples/serve.js', '0'], { cwd: ROOT, env: { HOME: home, PATH: '/usr/bin' }, stdout: 'pipe', stderr: 'inherit' }); const r = serve.stdout.getReader(); at = new TextDecoder().decode((await r.read()).value).trim(); });
afterAll(async () => { serve?.kill(); await serve?.exited; rmSync(home, { recursive: true, force: true }); });
const blocks = (f, kind = '[a-z]*') => [...text(f).matchAll(new RegExp('^```(' + kind + ')\\n([^]*?)^```$', 'gm'))].map(m => ({ kind: m[1], body: m[2].trimEnd() }));
// the paragraph above an answer that is shown. one that isn't the whole reply has to say so there
const above = (f, body) => text(f).split('```\n' + body + '\n```')[0].trimEnd().split('\n\n').at(-1), honest = (f, body, shown, out) => out.trimEnd() === shown || /\bexcerpt\b/.test(above(f, body));
const split = line => [...line.matchAll(/"([^"]*)"|(\S+)/g)].map(m => m[1] ?? m[2]);

describe('what the guides show', () => {
  test('the first steps of the README, in their order', async () => {
    const B = blocks('README.md').map(b => b.body), S = B.flatMap(b => b.split('\n')).filter(l => l.startsWith('bun peep.js --file ')), want = [[0, 'A tent costs 9 euros'], [0, '2twef:4  # Camping'], [0, 'On holiday weekends every pitch costs 4 euros more']]; expect(S.length).toBe(want.length);
    for (const [i, line] of S.entries()) { const r = await run(split(line).slice(2)); expect([line, r.exit, r.err, r.out.includes(want[i][1])]).toEqual([line, want[i][0], '', true]); if (i !== 1) { const b = B.find(b => r.out.trimEnd().endsWith(b)); expect([line, !!b, honest('README.md', b, b, r.out)]).toEqual([line, true, true]); } }
  });
  test('every call that is shown with its answer', async () => {
    let n = 0; const EXIT = [[/at Christmas/, 3]]; for (const f of GUIDES) for (const { body } of blocks(f)) { const [call, ...rest] = body.split('\n'); if (!/^\$ (?:peep|bun peep\.js) --file examples\//.test(call)) continue; n++; const r = await run(split(call.replace(/^\$ (?:peep|bun peep\.js) /, ''))); expect([f, call, r.exit, r.out.includes(rest.join('\n'))]).toEqual([f, call, EXIT.find(([re]) => re.test(call))?.[1] ?? 0, true]); expect([call, honest(f, body, rest.join('\n'), r.out)]).toEqual([call, true]); }
    expect(n).toBeGreaterThanOrEqual(3);
  });
  // the IDs in the guides are those of port 8321, since an ID is made of the address and the words of a page. the test has another port and so other IDs
  test('the next step after a miss: typed as shown, from code and over MCP', async () => {
    const GUIDE = 'http://127.0.0.1:8321', base = new URL(at).origin, js = (code, ...args) => { const c = Bun.spawnSync([process.execPath, '-e', code, ...args], { cwd: ROOT, env: { HOME: home, PATH: '/usr/bin' } }); return [c.stdout.toString().trim(), c.stderr.toString()]; };
    const ids = JSON.parse(js(`const { copyOf } = await import('./src/reader.js'), of = async (at, f) => copyOf(at + '/' + f, { body: await Bun.file('examples/' + f).text() }); console.log(JSON.stringify([await of('${GUIDE}', 'tarn.html'), await of('${base}', 'tarn.html'), await of('${GUIDE}', 'fees.html')]));`)[0]);
    expect([ids[0], ids[2]]).toEqual(['yab13', JSON.parse(blocks('docs/code.md', 'json')[0].body).source.copy]); const here = t => t.replaceAll(GUIDE, base).replaceAll(ids[0], ids[1]);
    let n = 0; for (const f of ['README.md', 'docs/next-read.md']) for (const { body } of blocks(f)) { const [call, ...rest] = here(body).split('\n'); if (!/^\$ (?:peep|bun peep\.js) http:/.test(call)) continue; n++; const r = await run(split(call.replace(/^\$ (?:peep|bun peep\.js) /, ''))); expect([f, call, r.exit, r.out.trimEnd()]).toEqual([f, call, call.includes('--follow') ? 0 : 1, rest.join('\n')]); } expect(n).toBe(4);
    const step = JSON.parse(here(blocks('docs/next-read.md', 'json')[0].body)), M = blocks('MCP.md', 'json').map(b => here(b.body)).filter(b => b.includes(ids[1])).map(b => JSON.parse(b)), Q = { url: M[1].url, question: M[1].question }, r = await run([Q.url, Q.question, '--json']); expect([JSON.parse(r.out).next_step, M[0], M[1].link]).toEqual([step, step, step.links[0].link]);
    const code = blocks('docs/code.md', 'js').map(b => b.body).find(b => b.includes('next_step')); expect(js(`import { read } from './api.js';\n${here(code)}`)).toEqual([here(/it prints `([^`]+)`/.exec(text('docs/code.md'))[1]), '']);
    const say = (id, method, params) => JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n', mcp = async (args, ...calls) => { const c = Bun.spawn([process.execPath, 'mcp.js', ...args], { cwd: ROOT, env: { HOME: home, PATH: '/usr/bin' }, stdin: new Blob([say(1, 'initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'guides', version: '1' } }), ...calls.map(([name, args], i) => say(i + 2, 'tools/call', { name, arguments: args }))]), stdout: 'pipe', stderr: 'inherit' }), out = await new Response(c.stdout).text(); await c.exited; return out.trim().split('\n').map(l => JSON.parse(l)).filter(m => m.id > 1).sort((a, b) => a.id - b.id).map(m => m.result.structuredContent); };
    const [miss, found] = await mcp(['--allow-local'], ['read_page', Q], ['follow_link', M[1]]); expect([miss.status, miss.next_step, found.status, found.source.final]).toEqual(['not_found', step, 'answered', step.links[0].address]);
    const [own] = await mcp(['--allow-local', '--private'], ['read_page', Q]), [shut] = await mcp([], ['read_page', Q]); expect([own.next_step.do, own.next_step.links[0].address, shut.status]).toEqual(['read', step.links[0].address, 'usage']);
  });
  test('the calls of the benchmark in the README', () => {
    const calls = text('README.md').split('\n').filter(l => l.startsWith('bun benchmark/run.js ')); expect(calls.length).toBe(3); const go = l => { const c = Bun.spawnSync([process.execPath, ...split(l).slice(1)], { cwd: ROOT, env: { HOME: home, PATH: '/usr/bin' } }); return { exit: c.exitCode, out: c.stdout.toString() }; };
    const one = split(calls[1]).at(-1), list = go(calls[0]), r = go(calls[1]), kept = text(`benchmark/outputs/${one}/peep.txt`); expect([list.exit, list.out.includes(one), existsSync(join(ROOT, `benchmark/outputs/${one}/defuddle.txt`)), kept.length > 0]).toEqual([0, true, true, true]);
    // whether the reply is still the recorded one is the business of benchmark/. here the call has to be one that it takes
    expect([0, 1]).toContain(r.exit); expect(r.out).toContain(one);
  });
  // the README says that this run fails on purpose, on the questions that are named as known failures and on no other. every set that has such names is in it
  test('the run with the known failures', () => {
    const L = text('README.md').split('\n').filter(l => l.startsWith('WEB_READER_ALL_CASES=1 bun test ')); expect(L.length).toBe(1);
    const c = Bun.spawnSync(['/bin/sh', '-c', L[0] + ' 2>&1'], { cwd: ROOT, env: { HOME: home, PATH: dirname(process.execPath) + ':/usr/bin' } }), out = c.stdout.toString(), of = kind => [...new Set(out.split('\n').filter(l => l.startsWith(`(${kind}) `)))], named = l => l.includes('[known failure: ');
    expect([c.exitCode, of('fail').length > 0, of('pass').length > 0, of('todo')]).toEqual([1, true, true, []]); expect(of('fail').filter(l => !named(l))).toEqual([]); expect(of('pass').filter(named)).toEqual([]);
    const sets = readdirSync(join(ROOT, 'test')).filter(f => f !== 'v2-packaging-docs.test.js' && f.endsWith('.test.js') && text('test/' + f).includes('WEB_READER_ALL_CASES')); expect(sets.length).toBeGreaterThan(0); expect(sets.filter(f => !out.includes(`test/${f}:`))).toEqual([]);
  });
  test('the object of --json and of the import', async () => {
    const shown = JSON.parse(blocks('docs/code.md', 'json')[0].body), clean = o => JSON.parse(JSON.stringify(o).replaceAll(/127\.0\.0\.1:\d+/g, 'HOST').replaceAll(/"(?:[a-z\d]{5})(:\d+)?"/g, '"ID$1"')), r = await run([at, shown.question, '--json']); expect(r.exit).toBe(0); expect(clean(JSON.parse(r.out))).toMatchObject(clean(shown));
    const c = Bun.spawnSync([process.execPath, '-e', `const { read } = await import('./api.js'); const r = await read(${JSON.stringify(at)}, ${JSON.stringify(shown.question)}); console.log(JSON.stringify(r));`], { cwd: ROOT, env: { HOME: home, PATH: '/usr/bin' } }); const d = JSON.parse(c.stdout.toString()); expect([d.status, d.text.includes('A tent costs 9 euros')]).toEqual(['answered', true]);
  });
  test('what changed since the last visit: first, nothing new, only the copies, without a project, and what does not fit', async () => {
    const ask = 'What changed since my last visit?', U = at.replace('fees', 'rules'), P = ['--project', 'visits'], said = text('docs/reading.md'); expect(said).toContain(`peep URL "${ask}" --project camp`); expect(text('SKILL.md')).toContain(`peep URL "${ask}" --project NAME`);
    for (const [args, exit, says] of [[[U, ask], 1, '--project NAME'], [[U, ask, '--private'], 1, ''], [[U, ask, ...P], 3, 'nothing older to compare it with'], [[U, ask, ...P, '--fresh', '--max', '500'], 0, 'no change'], [[U, ask, ...P, '--cache', 'only'], 3, ''], [[U, ask, ...P, '--why'], 64, '--why'], [[U, ask, ...P, '--section', 'abcde:1'], 64, '--section'], [[U, at, ask, ...P], 64, 'one page at a time']]) { const r = await run(args); expect([args.slice(1), r.exit, r.out.includes(says)], r.out).toEqual([args.slice(1), exit, true]); }
  });
  test('the project commands', async () => {
    const P = ['--project', 'camp'], a = await run([at, 'How much does a tent cost?', ...P]), id = /cite (\S+)\]/.exec(a.out)?.[1]; expect([a.exit, !!id]).toEqual([0, true]); serve.kill(); await serve.exited;
    const r = await run(['recall', 'sauna open', ...P]), c = await run(['cite', id, ...P]), gone = await run([at, 'How much does a tent cost?', '--fresh']); expect([r.exit, r.out.includes('The sauna is open on Fridays'), c.exit, c.out.includes('> A tent costs 9 euros'), gone.exit]).toEqual([0, true, 0, true, 2]);
  });
});

describe('what the guides name', () => {
  // as GitHub makes it of a heading
  const slug = h => h.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[`*]/g, '').trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-'), bare = s => s.replace(/^```[^]*?^```$/gm, ''), places = f => new Set([...bare(text(f)).matchAll(/^#{1,6} (.+)$/gm)].map(m => slug(m[1])));
  test('every link leads to a file and a heading that go with them', () => {
    const MAY = /^(?:(?:README|SKILL|MCP|LICENSES|NOTICE|KEEP-CONTEXT)\.md|LICENSE|(?:docs|examples|src|test|licenses|site|benchmark)(?:\/|$)|design-v2\/(?:packaging|safety|extraction|history)\.md|(?:peep|pack|read|search|mcp|api)\.js|node\.mjs|npm\/(?:start|tied)\.mjs$|study\/(?:README|replays)\.md$|study-3\/README\.md$)/, bad = [], OWN = /^https:\/\/(?:github\.com\/thatmike1\/peep\/blob|raw\.githubusercontent\.com\/thatmike1\/peep)\/main\//;
    // what isn't in the npm package is linked with its whole address, and is looked up here like the rest
    for (const f of GUIDES) for (const [, to] of bare(text(f)).replace(/`[^`\n]*`/g, '').matchAll(/\]\(([^)\s]+)\)/g)) { if (/^https?:/.test(to) && !OWN.test(to)) continue; const [path, place] = to.replace(OWN, '').split('#'), file = OWN.test(to) ? path : path ? relative(ROOT, join(ROOT, dirname(f), path)) : f; if (!MAY.test(file) || !existsSync(join(ROOT, file)) || place && !places(file).has(place)) bad.push(`${f}: ${to}`); }
    // the picture at the top of the README, light and dark
    const drawn = [...text('README.md').matchAll(/\b(?:src|srcset|href)="([^"]+)"/g)].map(m => [OWN.test(m[1]), m[1].replace(OWN, '')]); expect(drawn).toEqual([[true, 'site/wordmark-dark.svg'], [true, 'site/wordmark.svg']]); for (const [, f] of drawn) if (!existsSync(join(ROOT, f))) bad.push(`README.md: ${f}`);
    expect(bad).toEqual([]);
  });
  test('the README has the newest comparison first, as its totals say, and the earlier study under a heading of its own', () => {
    const T = JSON.parse(text('study-3/totals.json')), { newPeep, releasedPeep, firecrawlLocal, oc } = T.singleReplies, four = what => [newPeep, releasedPeep, firecrawlLocal, oc].map(r => r[what]).join(' | '), F = T.freeTasksBegunWith, A = T.sessions;
    const [now, before, ...more] = text('README.md').split('\n## How well it works\n')[1].split('\n## ')[0].split('\n### The earlier study\n'); expect([typeof before, more.length]).toEqual(['string', 0]);
    for (const s of ['**If your agent can filter long output, start with a reader that prints whole pages.**', `We compared readers on ${T.about.match(/\d+ December 2026/)[0]}, with one call per question. Saved pages fully answer ${T.questions.answeredFully} of ${T.questions.counted} questions. For how many of those did each reader return all the evidence the answer key requires?\n`, `| Automatic matches | peep \`${T.versions.newPeep.slice(0, 7)}\` | peep \`${T.versions.releasedPeep.slice(0, 7)}\` | Firecrawl Local | oc \`raw\` |\n`, `| In the whole reply | ${four('complete')} |`, `| In its first 6,000 bytes | ${four('completeInFirst6000Bytes')} |`, `disagreed with ${newPeep.exit0KeyDisagrees} of ${newPeep.exit0} such replies`, `they began ${F.firecrawlLocal} of ${F.newPeep + F.firecrawlLocal + F.oc} free-choice tasks with Firecrawl Local, ${F.newPeep} with peep and none with oc`,
      `${A.onlyPeep.matched} of ${A.onlyPeep.tasks} answers matched the key with peep, and ${A.onlyFirecrawlLocal.matched} of ${A.onlyFirecrawlLocal.tasks} with Firecrawl Local. peep took ${A.onlyPeep.readerCommands} commands instead of ${A.onlyFirecrawlLocal.readerCommands}`, 'These are automatic matches, not reviewed accuracy. We make peep and ran this ourselves.', "**We don't recommend changing any defaults because of these results.**", 'Both versions of peep ran from source, before 0.3.0 was packaged.', 'The study predates the changes to search labels', 'calls the two new and released', '](https://github.com/thatmike1/peep/blob/main/study-3/README.md)', '](https://github.com/thatmike1/peep/blob/main/benchmark/README.md)']) expect(now).toContain(s);
    // what belongs to the earlier one stands there and nowhere above, and it says first how old it is
    expect(before.trimStart()).toStartWith('**Historical, from 26 December 2026 with peep 0.2.0.**'); for (const s of ['331', '254', '321', '288', '425', '31 of 32', '16 agent sessions', 'Crawl4AI']) expect([s, now.includes(s), before.includes(s)]).toEqual([s, false, true]);
  });
  test('what the README says it won\'t do is what the page says, in the same words', () => {
    const page = [...text('site/index.html').split('<ul class="wont">')[1].split('</ul>')[0].matchAll(/<li><b>([^<]+)<\/b>/g)].map(m => m[1].replaceAll('’', "'"));
    const said = [...text('README.md').split("\n## What it won't do\n")[1].split('\n## ')[0].matchAll(/^- \*\*([^*]+)\*\*/gm)].map(m => m[1]);
    expect(page).toEqual(['It only reads.', "It doesn't get around blocks.", "It doesn't search on its own.", "There's no hosted service."]);
    expect(said).toEqual([page[0], page[1], "It doesn't follow a redirect to another host.", page[2], page[3], "It doesn't think."]);
  });
  test('every option is one that the help knows', async () => {
    const { HELP, TOPICS } = await import('../src/help.js'), help = [HELP, ...Object.values(TOPICS), (await run(['search', '--help'])).out, (await run(['mcp', '--help'])).out, 'npm install -g --prefix  npm pack --json --pack-destination  npx --package --no  bun pack.js --to --commit --test  bun build --compile  licenses --suffix-list --version --help', ...text('benchmark/run.js').match(/--(?:only|list)\b/g)].join('\n'), known = new Set([...help.matchAll(/(?<![\w-])--[a-z][a-z-]*/g)].map(m => m[0])), bad = [];
    for (const f of ['README.md', 'SKILL.md', 'MCP.md', 'design-v2/packaging.md', ...GUIDES.filter(f => f.startsWith('docs/'))]) for (const [, o] of text(f).replace(/^.*(?:claude|codex|curl|Inspector|MCPorter).*$/gm, '').matchAll(/(?<![\w-])(--[a-z][a-z-]*)/g)) if (!known.has(o)) bad.push(`${f}: ${o}`); expect(bad).toEqual([]);
  });
  // until the first release is out, somebody else can take the name on npm. so no guide has a command, or an entry
  // for a client, that gets peep from there by its name. what the guides run is the archive that their reader made
  const SITE = '](https://peep.thatmike1.dev/)';
  const RUNS = /\b(?:npx|bunx|pnpx|(?:npm|pnpm|yarn|bun)(?: -\S+| global)* (?:install|i|add|update|exec|x|dlx))(?= )/g;
  const OURS = /^(?:npm:)?peep(?:-reader)?(?:@.*|\W*)$/;
  // the packages that such a command asks for. with --no, npx takes only what is installed
  const asksFor = words => {
    const named = [];
    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      if (/^--no(?:-install)?$/.test(word)) return [];
      if (/^(?:-p|--package)$/.test(word)) named.push(words[++i] ?? '');
      else if (word.startsWith('--package=')) named.push(word.slice('--package='.length));
      else if (/^--(?:prefix|cache|registry)$/.test(word)) i++;
      else if (!word.startsWith('-')) return named.length ? named : [word];
    }
    return named;
  };
  // an entry for a client has its words in a list, and the program that gets them can stand before or after it.
  // a command can go on after a \
  const LIST = /(\bargs"?\s*[:=]\s*)?\[\s*((?:"[^"]*"\s*,?\s*)+)\]/g;
  const byName = guide => {
    const flat = (_, args, list) => `\n${args ? 'npx ' : ''}${list.replace(/["',\s]+/g, ' ')}\n`;
    const lines = guide.replace(/\\\n/g, ' ').replace(LIST, flat);
    return [...lines.matchAll(RUNS)].flatMap(run => {
      const rest = lines.slice(run.index + run[0].length).split(/[\n`;|&]/)[0];
      const words = rest.replace(/["']/g, ' ').trim().split(/\s+/);
      return asksFor(words).filter(name => OURS.test(name)).map(() => `${run[0]} ${words.join(' ')}`);
    });
  };
  test('before the release, no guide tells anybody to get peep from npm by its name', () => {
    // first the guard itself, so that it can't pass because it finds nothing any more
    const wrong = [
      'npm install -g peep-reader',
      'npm i peep-reader@latest',
      'npm install -g --prefix ~/.npm-global peep-reader',
      'npm exec -- peep-reader',
      'npx peep',
      'npx -y peep-reader https://example.com "What?"',
      'npx -y --prefix / peep-reader@0.3.0 https://example.com "What?"',
      'npx -y \\\n  peep-reader mcp',
      'npx --package=peep-reader peep',
      'bunx peep-reader',
      'pnpm dlx peep-reader',
      'claude mcp add peep -- npx -y peep-reader mcp',
      '{ "command": "npx", "args": ["-y", "peep-reader", "mcp"] }',
      '{ "args": [\n  "peep-reader@0.3.0",\n  "mcp"\n], "command": "npx" }',
      '{ "command": ["npx", "-y", "peep-reader", "mcp"] }',
      '{ "command": "npx", "args": ["-y", "--prefix", "/", "peep-reader@0.3.0", "mcp"] }',
      'command = "npx"\nargs = ["-y", "peep-reader", "mcp"]',
    ];
    const fine = [
      'npm pack && npm install -g ./peep-reader-0.3.0.tgz',
      'npx -y --package ./peep-reader-0.3.0.tgz peep-reader --file a.html "What?"',
      'npx -y --package "$PWD/peep-reader-0.3.0.tgz" peep-reader --file a.html "What?"',
      'npm install -g PACKAGE',
      'npx --no -- peep-reader',
      'npm uninstall -g peep-reader',
      '{ "command": "/usr/bin/node", "args": ["/home/you/.npm-global/bin/peep", "mcp"] }',
      '{ "command": ["peep", "mcp"] }',
      "don't install `peep-reader` from npm",
    ];
    expect(wrong.filter(line => !byName(line).length)).toEqual([]);
    expect(fine.filter(line => byName(line).length)).toEqual([]);
    for (const f of GUIDES) expect([f, byName(text(f))]).toEqual([f, []]);
    // who hears of an install and of such a call is told without one that could be copied
    expect(text('docs/privacy.md')).toContain('| Installing the npm package, and each call of it with `npx` |');
    // and none takes what a package says about itself for a proof of whose it is
    for (const f of GUIDES) expect([f, /repository\.url/.test(text(f))]).toEqual([f, false]);
  });
  // the command that npm installed, by the full path that only npm knows. the short name can be somebody else's in the PATH. where the lookup fails, && ends it:
  // without that, "$(npm prefix -g)/bin/peep-reader" would be /bin/peep-reader
  const OURS_BY_PATH = 'at=$(npm prefix -g) && "$at/bin/peep-reader"';
  test('a setup starts this peep, whatever else is called so', () => {
    const setups = [...blocks('MCP.md', 'sh').map(b => b.body), ...['## Get it\n', '## Give it to an agent\n'].flatMap(h => [...text('README.md').split(/\n(?=## )/).find(part => part.startsWith(h)).split('\nTo quote something later')[0].matchAll(/^```sh\n([^]*?)^```$/gm)].map(m => m[1].trimEnd()))];
    expect(setups.length).toBeGreaterThan(4); for (const s of setups) expect([s, /(?:^|&& )(?:peep|peep-reader) /m.test(s), /\$\(npm prefix[^)]*\)\//.test(s)]).toEqual([s, false, false]);
    expect(text('README.md')).toContain('## Give it to an agent\n\n`peep` stands for the command that you [checked](#get-it), or for its full path.\n');
  });
  test('the source comes first, then whose the name on npm is, then the archive beside another peep', () => {
    const { version } = JSON.parse(text('package.json')), archive = `./peep-reader-${version}.tgz`;
    const get = text('README.md').split(/\n(?=## )/).find(part => part.startsWith('## Get it\n'));
    // everything that can be copied there
    expect([...get.matchAll(/^```\w*\n([^]*?)^```$/gm)].map(m => m[1].trimEnd())).toEqual([
      `git clone https://github.com/thatmike1/peep.git && cd peep &&\nnpm pack && npm install -g ${archive}`,
      `${OURS_BY_PATH} --version`,
      // the full path, as peep prints it. with ./ npx would take what it prints next for another package, and keep a second Bun for it
      `npx -y --package "$PWD/peep-reader-${version}.tgz" peep-reader --file examples/fees.html "How much does a tent cost?"`,
    ]);
    const order = [
      'npm pack && npm install -g ',
      '**Check the name before you use it.**',
      'If the install ended without an error, this always starts the right one:',
      'Write just `peep` only if `command -v peep` prints `bin/peep` in the folder that `npm prefix -g` names.',
      '`npm prefix -g --prefix FOLDER`',
      SITE,
      "**If the site doesn't say so, don't install `peep-reader` from npm.** It isn't ours then",
      "**If npm stops with `EEXIST`,** another program has one of the two names in npm's folder. Nothing was installed, so don't call what is there.",
      'For a single try, `npx` can run the package without installing it:',
      'npx -y --package ',
      "**Don't run `npx` calls in parallel,**",
    ].map(words => get.indexOf(words));
    expect(order).not.toContain(-1);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(blocks('README.md', 'sh').map(b => b.body)).toContain('git clone https://github.com/thatmike1/peep.git && cd peep');
  });
  test('an MCP client gets peep from this machine, in three ways, and reads whose the name on npm is', () => {
    const guide = text('MCP.md');
    const entries = blocks('MCP.md', 'json').map(b => b.body).filter(body => body.includes('"mcpServers"'));
    const calls = entries.map(body => JSON.parse(body).mcpServers.peep).map(e => [e.command, ...e.args].join(' '));
    expect(calls).toEqual([
      '/usr/bin/node /home/you/.npm-global/bin/peep-reader mcp',
      '/home/you/.bun/bin/bun /home/you/peep/mcp.js',
      '/home/you/.local/share/peep/program/now/peep mcp',
    ]);
    expect(blocks('MCP.md', 'sh').map(b => b.body)).toEqual([`${OURS_BY_PATH} mcp --help`, 'bun mcp.js --help', '~/.local/share/peep/program/now/peep mcp --help']);
    expect(guide).toContain("After a failed install, don't use it: what is there can be somebody else's.");
    for (const client of ['claude', 'codex']) {
      for (const call of calls) expect(guide).toContain(`\`${client} mcp add peep -- ${call}\``);
    }
    expect(guide).toContain('**Permanent setup.** This entry needs no `PATH`');
    expect(guide).toContain(SITE);
    expect(guide).toContain('](README.md#get-it)');
    expect(guide).toContain("**If the site doesn't say so, don't put that name into an entry.** It isn't ours then");
  });
  // when several first calls start at once, npm can break its cache, and then the shell can start a namesake with the question. so every guide that shows a call for npx says that
  // it is for one try, and what to do instead. none promises more of npx than that, and none tells anybody to clean up in npm's folders
  test('npx is for a single try, and parallel calls go to the installed command', () => {
    const shown = GUIDES.filter(f => /\bnpx -y |"command": "npx"/.test(text(f)));
    expect(shown.sort()).toEqual(['README.md', 'design-v2/packaging.md']);
    for (const f of shown) {
      const said = text(f).split('\n\n').filter(p => /^\*\*(?:Don't run `npx` calls in parallel|Use this entry only for a single try)\b/.test(p));
      expect([f, said.length]).toEqual([f, 1]);
      for (const words of ['at once', 'npm can', 'a broken copy in its cache', 'called `peep-reader`', 'agents', 'install peep once', 'If the install reports an error, stop there.']) expect([f, words, said[0].includes(words)]).toEqual([f, words, true]);
    }
    for (const f of GUIDES) expect([f, /works in any (?:folder|case)|\bnpm cache\b|\b_npx\b|\brm -/.exec(text(f))?.[0]]).toEqual([f, undefined]);
  });
  test('no folder of whoever wrote them, no address of a person, and no download that is not there', () => { for (const f of GUIDES) { const t = text(f).replace(/\b(?:npx (?:-y |--no -- )?|npm install (?:-g )?(?:--prefix ~\/\.npm-global )?)(?:(?:--package )?(?:\.\/)?peep-reader\b(?:-[\d.]+\.tgz)?(?: peep-reader\b)?|--package "\$PWD\/peep-reader-[\d.]+\.tgz" peep-reader\b|(?:--package )?PACKAGE\b)/g, ''); expect([f, /\/home\/(?!you\b|agent\b)/.exec(t)?.[0], /[\w.+-]+@(?!example\.)[\w-]+\.[a-z]{2,}/i.exec(t.replaceAll(/https?:\S+/g, '')) ?.[0], /\b(?:npx [-\w@]+|bunx|npm i(?:nstall)?|bun add|brew install|curl [^\n]*\| *(?:ba)?sh)\b/.exec(t)?.[0]]).toEqual([f, undefined, undefined, undefined]); } });
});
