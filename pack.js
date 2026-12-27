#!/usr/bin/env bun
// makes the standalone program: one executable for this system with Bun, the reader and its texts inside, node.mjs and the notices beside it, and
// what they are made of. it asks nothing of the network and installs nothing. what goes in is what is committed, never what lies about in the
// folder. the folder this lies in is all it needs, as a repository of its own or inside another one
//
//   bun pack.js --to FOLDER [--commit REVISION] [--test]
//
// the same commit and the same Bun give the same bytes. --test then runs the tests of the finished program against it (test/v2-packaging-built.test.js)
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join, resolve } from 'path';

// what this was made and checked with. another one can work, and then the bytes differ
const BUN = '1.5.0', HERE = import.meta.dir, args = process.argv.slice(2), o = {};
const stop = why => { console.error(why); process.exit(64); };
for (let i = 0; i < args.length; i++) { const m = /^--(to|commit|day|here|test)$/.exec(args[i]); if (!m) stop(`bun pack.js --to FOLDER [--commit REVISION] [--test], and not ${args[i]}`); o[m[1]] = /^(?:here|test)$/.test(m[1]) ? true : args[++i] || stop(`${m[0]} needs a value`); }
if (!o.to) stop('--to names the folder for the finished program'); if (process.platform !== 'linux' || process.arch !== 'x64') stop(`only Linux on x64 was tried, and this is ${process.platform} ${process.arch}`);
if (Bun.version !== BUN) console.error(`[this Bun is ${Bun.version}, and it was checked with ${BUN}. The bytes will not be the same]`);
const run = (cmd, more = {}) => { const c = Bun.spawnSync(cmd, { stdout: 'pipe', stderr: 'pipe', ...more }); if (c.exitCode) stop(`${cmd[0].split('/').at(-1)} ${cmd[1] || ''} ended with ${c.exitCode}\n${(c.stderr || '').toString().trim().slice(-2000)}`); return c.stdout?.toString().trim() || ''; };
const to = resolve(o.to), quiet = { PATH: process.env.PATH || '', HOME: process.env.HOME || '', TMPDIR: tmpdir() };

if (!o.here) {
  // the committed files go into a folder of their own, and the recipe of that commit builds them
  const git = (...a) => run(['git', '-C', HERE, ...a]), commit = git('rev-parse', '--verify', '--short=9', `${o.commit || 'HEAD'}^{commit}`), day = git('show', '-s', '--format=%cs', commit), tree = `${commit}:${git('rev-parse', '--show-prefix').replace(/\/$/, '')}`, dir = mkdtempSync(join(tmpdir(), 'peep-pack-'));
  try { run(['git', '-C', git('rev-parse', '--show-toplevel'), 'archive', '--format=tar', '-o', join(dir, 'tree.tar'), tree]); mkdirSync(join(dir, 'tree')); run(['tar', '-xf', join(dir, 'tree.tar'), '-C', join(dir, 'tree')]);
    const c = Bun.spawnSync([process.execPath, 'pack.js', '--here', '--to', to, '--commit', commit, '--day', day, ...(o.test ? ['--test'] : [])], { cwd: join(dir, 'tree'), stdio: ['ignore', 'inherit', 'inherit'] }); process.exitCode = c.exitCode;
  } finally { rmSync(dir, { recursive: true, force: true }); }
} else {
  // only here, where every file is a committed one. the folder of whoever calls it may be in the middle of a change
  const { digest } = await import('./src/install.js'), { VERSION } = await import('./src/name.js'), { lacking, termsIn } = await import('./src/terms.js');
  if (!/^[\da-f]{7,40}$/.test(o.commit || '') || !/^\d{4}-\d\d-\d\d$/.test(o.day || '')) stop('--here builds the folder this lies in, and needs --commit and --day to write into it');
  if (existsSync(join(to, 'peep')) && !existsSync(join(to, 'build.json'))) stop(`${join(to, 'peep')} was not made by this, and is left alone`);
  const terms = termsIn(HERE), lack = lacking(terms); mkdirSync(to, { recursive: true }); const work = mkdtempSync(join(realpathSync(to), '.new-')), exe = join(work, 'peep');
  try {
    // a settings file beside whoever calls it is none of the program's: no .env, no bunfig.toml, no package.json, no tsconfig.json
    run([process.execPath, 'build', '--compile', '--no-compile-autoload-dotenv', '--no-compile-autoload-bunfig', '--no-compile-autoload-tsconfig', '--no-compile-autoload-package-json', '--sourcemap=none', '--define', `PEEP_BUILD=${JSON.stringify({ commit: o.commit, day: o.day })}`, '--define', `PEEP_TERMS=${JSON.stringify(terms)}`, `--outfile=${exe}`, './peep.js'], { cwd: HERE, env: quiet });
    chmodSync(exe, 0o755); const said = JSON.parse(run([exe, '--version', '--json'], { cwd: '/', env: { HOME: work } })); if (said.version !== VERSION || said.commit !== o.commit) stop('the finished program names another version');
    copyFileSync(join(HERE, 'node.mjs'), join(work, 'node.mjs')); chmodSync(join(work, 'node.mjs'), 0o644); writeFileSync(join(work, 'NOTICES.txt'), run([exe, 'licenses'], { cwd: '/', env: { HOME: work } }) + '\n');
    const files = {}; for (const f of ['peep', 'node.mjs', 'NOTICES.txt']) files[f] = { sha256: await digest(join(work, f)), bytes: statSync(join(work, f)).size };
    writeFileSync(join(work, 'SHA256SUMS'), Object.entries(files).map(([f, x]) => `${x.sha256}  ${f}\n`).join('')); writeFileSync(join(work, 'build.json'), JSON.stringify({ name: 'peep', version: VERSION, commit: o.commit, day: o.day, system: `${process.platform} ${process.arch}`, bun: { version: Bun.version, revision: Bun.revision, sha256: await digest(process.execPath) }, files, lacks: lack }, null, 1) + '\n');
    for (const f of ['peep', 'node.mjs', 'NOTICES.txt', 'SHA256SUMS', 'build.json']) renameSync(join(work, f), join(to, f));
    console.log(`${join(to, 'peep')}\npeep ${VERSION}, commit ${o.commit}, ${(files.peep.bytes / 1e6).toFixed(1)} MB\nsha256 ${files.peep.sha256}\n\nput it in your PATH:  ${join(to, 'peep')} install${lack.length ? `\n\nthe build succeeded. Do not redistribute this standalone binary. It has Bun compiled in, and this is still outstanding:\n${lack.map(l => `  ${l}`).join('\n')}\nthe npm package peep-reader is not this binary: it holds no Bun, and npm fetches that separately` : ''}`);
  } finally { rmSync(work, { recursive: true, force: true }); }
  if (o.test) { const c = Bun.spawnSync([process.execPath, 'test', '--timeout', '120000', './test/v2-packaging-built.test.js'], { cwd: HERE, env: { ...process.env, PEEP_ARTIFACT: to }, stdio: ['ignore', 'inherit', 'inherit'] }); process.exitCode = c.exitCode; }
}
