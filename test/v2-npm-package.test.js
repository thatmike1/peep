// what the npm package says of itself, and what the reader calls itself inside one. nothing is packed, installed or fetched here: that is
// test/npm-package.mjs. a package is known by its place, so a copy in a folder of that name is one
import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from 'bun:test';
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { dirname, join, relative } from 'path';
setDefaultTimeout(30e3);
const ROOT = join(import.meta.dir, '..'), META = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')); let dir;
// in a folder of commands as npm makes it, in npx's own folder, and in a project
const PLACES = { global: 'prefix/lib/node_modules', npx: 'cache/_npx/0a1b2c/node_modules', project: 'project/node_modules' };
beforeAll(() => {
  dir = mkdtempSync(tmpdir() + '/peep-np-'); mkdirSync(dir + '/home');
  for (const [k, at] of Object.entries(PLACES)) { const own = join(dir, at, 'peep-reader'), bin = k === 'global' ? join(dir, 'prefix/bin') : join(dir, at, '.bin'); mkdirSync(own, { recursive: true }); mkdirSync(bin, { recursive: true }); for (const f of ['package.json', ...META.files.filter(f => !f.startsWith('!'))]) cpSync(join(ROOT, f), join(own, f), { recursive: true }); for (const n of Object.keys(META.bin)) symlinkSync(join(own, META.bin[n]), join(bin, n)); }
  mkdirSync(dir + '/theirs'); writeFileSync(dir + '/theirs/peep', '#!/bin/sh\n'); chmodSync(dir + '/theirs/peep', 0o755);
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));
// as npm/start.mjs starts it, without its Node
const as = async (k, name, args, path = []) => { const own = join(dir, PLACES[k], 'peep-reader'), bin = k === 'global' ? join(dir, 'prefix/bin') : join(dir, PLACES[k], '.bin'), { SHUT } = await import(own + '/npm/runtime.mjs'), c = Bun.spawn([process.execPath, ...SHUT, own + '/peep.js', '--', ...args], { argv0: join(bin, name), cwd: dir, env: { HOME: dir + '/home', PATH: [...path, '/usr/bin'].join(':'), WEB_READER_CHROME: '/nowhere' }, stdin: 'ignore', stdout: 'pipe', stderr: 'pipe' }), [out, err] = await Promise.all([new Response(c.stdout).text(), new Response(c.stderr).text()]); return { exit: await c.exited, out, err }; };
const bins = k => k === 'global' ? join(dir, 'prefix/bin') : join(dir, PLACES[k], '.bin');

describe('what it says of itself', () => {
  test('one version everywhere, the Bun that peep was checked with, and no step of its own', async () => {
    const { VERSION } = await import('../src/name.js'), BUN = /const BUN = '([\d.]+)'/.exec(readFileSync(join(ROOT, 'pack.js'), 'utf8'))[1]; expect([META.name, META.version, META.license, META.scripts, META.private]).toEqual(['peep-reader', VERSION, 'Apache-2.0', undefined, undefined]);
    expect([META.dependencies, META.optionalDependencies, META.peerDependencies, META.devDependencies]).toEqual([{ '@oven/bun-linux-x64': BUN }, undefined, undefined, undefined]); expect([META.os, META.cpu, META.libc]).toEqual([['linux'], ['x64'], ['glibc']]);
  });
  test('what it names is there, and nothing of the tests, the site or the measurements goes with it', () => {
    for (const f of [...META.files.map(f => f.replace(/^!/, '')), ...Object.values(META.bin), './LICENSE', './README.md', ...Object.values(META.exports['.'])]) expect([f, existsSync(join(ROOT, f))]).toEqual([f, true]); expect(META.files.filter(f => /^(?:test|site|study|benchmark|design-v2\/?$|\*|\.\/?$)/.test(f))).toEqual([]);
    for (const f of new Set(Object.values(META.bin))) expect([f, statSync(join(ROOT, f)).mode & 0o111, readFileSync(join(ROOT, f), 'utf8').split('\n')[0]]).toEqual([f, 0o111, '#!/usr/bin/env node']);
  });
  test('no guide in it leads to a file that stayed behind, and the version they name is this one', () => {
    const IN = ['package.json', 'LICENSE', 'README.md', ...META.files], inside = f => !IN.includes('!' + f) && IN.some(i => i === f || i.endsWith('/') && f.startsWith(i)), all = IN.flatMap(f => f.endsWith('.md') ? [f] : /^(?:docs|licenses)\/$/.test(f) ? readdirSync(join(ROOT, f)).map(n => f + n) : []), bad = []; expect(all.length).toBeGreaterThan(15);
    for (const f of all) { const t = readFileSync(join(ROOT, f), 'utf8'); if (!f.startsWith('licenses/')) for (const m of t.matchAll(/\]\(([^)\s]+)\)|\b(?:src|srcset|href)="([^"]+)"/g)) { const to = m[1] ?? m[2]; if (!/^(?:https?:|#)/.test(to) && !inside(relative('.', join(dirname(f), to.split('#')[0])))) bad.push(`${f}: ${to}`); } for (const [w, v] of t.matchAll(/peep-reader-([\d.]+)\.tgz|this is (\d+\.\d+\.\d+)\b/g)) if (!w.includes(META.version)) bad.push(`${f}: ${w}`); }
    expect(bad).toEqual([]); expect(readFileSync(join(ROOT, 'README.md'), 'utf8')).toContain(`peep-reader-${META.version}.tgz`);
  });
  test('the Bun of a project around it is not taken for its own', async () => {
    const own = join(dir, PLACES.project, 'peep-reader'), at = join(dir, PLACES.project, '@oven/bun-linux-x64'), { runtime } = await import(own + '/npm/runtime.mjs?none'); expect(() => runtime()).toThrow(/^Bun 1\.5\.0 belongs to peep-reader and is not here \(/);
    // each asked in a process of its own, because what was found once is remembered
    mkdirSync(at, { recursive: true }); const ask = version => { writeFileSync(at + '/package.json', JSON.stringify({ name: '@oven/bun-linux-x64', version })); return Bun.spawnSync([process.execPath, '-e', `const { runtime } = await import(${JSON.stringify(own + '/npm/runtime.mjs')}); try { console.log(runtime()); } catch (e) { console.log(e.message); }`]).stdout.toString().trim(); }; expect(ask('1.4.2')).toStartWith('Bun 1.5.0 belongs to peep-reader and is not here, only 1.4.2'); expect(ask('1.5.0')).toBe(at + '/bin/bun'); rmSync(dirname(at), { recursive: true });
  });
});

describe('what it calls itself', () => {
  test('a name that leads to it, or what starts it without one', async () => {
    const G = bins('global'), of = async (...a) => (await as(...a)).out.split(' <address>')[0]; expect(await of('global', 'peep', ['--help'], [G])).toBe('peep'); expect(await of('global', 'peep-reader', ['--help'], [G])).toBe('peep-reader');
    // behind somebody else's peep, also when it was started by its path
    for (const n of ['peep', 'peep-reader']) expect(await of('global', n, ['--help'], [dir + '/theirs', G])).toBe('peep-reader'); expect(await of('global', 'peep', ['--help'])).toBe(G + '/peep');
    // npm puts these folders into the PATH only for what it starts itself
    for (const k of ['npx', 'project']) expect([k, await of(k, 'peep-reader', ['--help'], [bins(k)])]).toEqual([k, 'npx -y peep-reader']);
  });
  test('every screen of the help fits, and sends nobody to a file of the source', async () => {
    const { TOPICS } = await import('../src/help.js'); for (const [k, path] of [['global', [bins('global')]], ['npx', [bins('npx')]]]) for (const t of ['', ...Object.keys(TOPICS)]) { const { out } = await as(k, 'peep', ['help', ...(t ? [t] : [])], path), L = out.trimEnd().split('\n'); expect([k, t, L.length <= 25, L.filter(l => [...l].length > (k === 'npx' ? 95 : 80)), /(?:api|read|search|mcp|pack)\.js|node\.mjs|checkout|standalone|\{(?:read|search|mcp|npm|[+no-])\}/.exec(out)?.[0]]).toEqual([k, t, true, [], undefined]); }
  });
  test('the entry for an MCP client starts it again', async () => {
    const entry = async (k, path) => JSON.parse((await as(k, 'peep', ['mcp', '--help'], path)).out.split('\n').find(l => l.trim().startsWith('{'))).mcpServers.peep; mkdirSync(dir + '/node'); writeFileSync(dir + '/node/node', '#!/bin/sh\n'); chmodSync(dir + '/node/node', 0o755);
    expect(await entry('global', [bins('global'), dir + '/node'])).toEqual({ command: dir + '/node/node', args: [bins('global') + '/peep', 'mcp'] }); expect(await entry('npx', [bins('npx')])).toEqual({ command: 'npx', args: ['-y', 'peep-reader', 'mcp'] }); expect((await entry('project', [bins('project'), dir + '/node'])).args).toEqual([bins('project') + '/peep', 'mcp']);
  });
  test('version, check, the guide for agents, and who takes it away', async () => {
    const at = (...args) => as('global', 'peep', args, [bins('global')]), d = JSON.parse((await at('--version', '--json')).out); expect([d.name, d.version, d.package]).toEqual(['peep', META.version, 'peep-reader']); expect((await at('--version')).out).toContain('(from npm, '); expect(JSON.parse((await at('--check', '--json')).out).program).toMatchObject({ path: bins('global') + '/peep', call: 'peep', in_path: true });
    expect((await as('npx', 'peep-reader', ['skill'], [bins('npx')])).out).toContain('\nnpx -y peep-reader "https://'); for (const w of ['install', 'uninstall']) { const r = await at(w); expect([w, r.exit, r.out.includes('npm uninstall -g peep-reader')]).toEqual([w, 64, true]); }
  });
});
