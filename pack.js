#!/usr/bin/env bun
// makes the standalone program: one executable for this system with Bun, the reader and its texts inside, node.mjs beside it, and what both are
// made of. it asks nothing of the network and installs nothing. what goes in is what is committed, never what lies about in the folder
//
//   bun pack.js --to FOLDER [--commit REVISION] [--test]
//
// the same commit and the same Bun give the same bytes. --test then runs the tests of the finished program against it (test/v2-packaging-built.test.js)
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join, resolve } from 'path';
import { digest } from './src/install.js';
import { VERSION } from './src/name.js';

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
  if (!/^[\da-f]{7,40}$/.test(o.commit || '') || !/^\d{4}-\d\d-\d\d$/.test(o.day || '')) stop('--here builds the folder this lies in, and needs --commit and --day to write into it');
  if (existsSync(join(to, 'peep')) && !existsSync(join(to, 'build.json'))) stop(`${join(to, 'peep')} was not made by this, and is left alone`);
  mkdirSync(to, { recursive: true }); const work = mkdtempSync(join(realpathSync(to), '.new-')), exe = join(work, 'peep');
  try {
    // a settings file beside whoever calls it is none of the program's: no .env, no bunfig.toml, no package.json, no tsconfig.json
    run([process.execPath, 'build', '--compile', '--no-compile-autoload-dotenv', '--no-compile-autoload-bunfig', '--no-compile-autoload-tsconfig', '--no-compile-autoload-package-json', '--sourcemap=none', '--define', `PEEP_BUILD=${JSON.stringify({ commit: o.commit, day: o.day })}`, `--outfile=${exe}`, './peep.js'], { cwd: HERE, env: quiet });
    chmodSync(exe, 0o755); const said = JSON.parse(run([exe, '--version', '--json'], { cwd: '/', env: { HOME: work } })); if (said.version !== VERSION || said.commit !== o.commit) stop('the finished program names another version');
    copyFileSync(join(HERE, 'node.mjs'), join(work, 'node.mjs')); chmodSync(join(work, 'node.mjs'), 0o644);
    const files = {}; for (const f of ['peep', 'node.mjs']) files[f] = { sha256: await digest(join(work, f)), bytes: statSync(join(work, f)).size };
    writeFileSync(join(work, 'SHA256SUMS'), Object.entries(files).map(([f, x]) => `${x.sha256}  ${f}\n`).join('')); writeFileSync(join(work, 'build.json'), JSON.stringify({ name: 'peep', version: VERSION, commit: o.commit, day: o.day, system: `${process.platform} ${process.arch}`, bun: { version: Bun.version, revision: Bun.revision, sha256: await digest(process.execPath) }, files }, null, 1) + '\n');
    for (const f of ['peep', 'node.mjs', 'SHA256SUMS', 'build.json']) renameSync(join(work, f), join(to, f));
    console.log(`${join(to, 'peep')}\npeep ${VERSION}, commit ${o.commit}, ${(files.peep.bytes / 1e6).toFixed(1)} MB\nsha256 ${files.peep.sha256}\n\nput it in your PATH:  ${join(to, 'peep')} install`);
  } finally { rmSync(work, { recursive: true, force: true }); }
  if (o.test) { const c = Bun.spawnSync([process.execPath, 'test', '--timeout', '120000', './test/v2-packaging-built.test.js'], { cwd: HERE, env: { ...process.env, PEEP_ARTIFACT: to }, stdio: ['ignore', 'inherit', 'inherit'] }); process.exitCode = c.exitCode; }
}
