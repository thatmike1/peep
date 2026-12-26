#!/usr/bin/env node
// what the commands peep and peep-reader of the npm package lead to. it starts the Bun of this package with the words as they were typed, and ends as it ends.
// node could put Bun in its own place (process.execve), but before 26.1 it aborts when that fails, and so nobody would hear why
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { constants } from 'node:os';
import { isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SHUT, runtime } from './runtime.mjs';

const stop = why => { console.error(`FAILED: ${why}`); process.exit(2); }, own = f => fileURLToPath(new URL(f, import.meta.url)), named = process.env.WEB_READER_BUN; let bun, soon;
if (named && !isAbsolute(named)) stop('WEB_READER_BUN names a Bun by its full path'); try { bun = named || runtime(); } catch (e) { stop(e.message); }
// argv0 is the name it was called by, and name.js prints that. Bun keeps the first -- for itself, so it gets one. the copies it makes of translated
// source files would lie in the home folder and save a few milliseconds. tied.mjs ends it when this is ended outright
const child = spawn(bun, [...SHUT, '--preload', own('tied.mjs'), own('../peep.js'), '--', ...process.argv.slice(2)], { argv0: process.argv[1], stdio: 'inherit', env: { BUN_RUNTIME_TRANSPILER_CACHE_PATH: '0', ...process.env, PEEP_STARTED_BY: String(process.pid) } });
// Ctrl-C reaches both, and a second one makes the reader stop without its last lines. so a signal is passed on only if nothing has come of it in a moment
const ENDS = ['SIGINT', 'SIGTERM', 'SIGHUP']; for (const s of ENDS) process.on(s, () => { soon ||= setTimeout(() => { soon = undefined; child.kill(s); }, 300); });
// npx is one more program in front of this, by itself or with a shell between them. it passes signals on, but ended outright it leaves this behind. so this
// looks whether it is still there. no other parent is looked after: a shell may end while what it started goes on
const read = (pid, f) => { try { return readFileSync(`/proc/${pid}/${f}`, 'latin1'); } catch { return ''; } }, over = pid => { const s = read(pid, 'stat'); return +s.slice(s.lastIndexOf(')') + 2).split(' ')[1]; };
const npx = [process.pid, process.ppid].map(low => [low, over(low)]).find(([, up]) => /^npm exec\b|\/npx(?:-cli\.js)?\0/.test(read(up, 'cmdline')));
if (npx) { const t = setInterval(() => { if (over(npx[0]) !== npx[1]) { clearInterval(t); child.kill('SIGTERM'); } }, 25); }
child.on('error', e => stop(`${bun} could not be started (${e.code || e.message})${named ? ', and WEB_READER_BUN names it' : '. Install peep-reader again'}`));
child.on('close', (code, by) => {
  clearTimeout(soon); if (code !== null) process.exit(code); if (!ENDS.includes(by)) { console.error(`FAILED: Bun was ended by ${by}`); process.exit(128 + constants.signals[by]); }
  // whoever started this sees the same end as without it
  process.removeAllListeners(by); process.kill(process.pid, by); setTimeout(() => process.exit(128 + constants.signals[by]), 1000);
});
