#!/usr/bin/env node
// what the commands peep and peep-reader of the npm package lead to. it starts the Bun of this package with the words as they were typed, and ends as it ends.
// node could put Bun in its own place (process.execve), but before 26.1 it aborts when that fails, and so nobody would hear why
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { constants } from 'node:os';
import { basename, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SHUT, runtime } from './runtime.mjs';

const stop = why => { console.error(`FAILED: ${why}`); process.exit(2); }, own = f => fileURLToPath(new URL(f, import.meta.url)), named = process.env.WEB_READER_BUN; let bun, soon;
if (named && !isAbsolute(named)) stop('WEB_READER_BUN names a Bun by its full path'); try { bun = named || runtime(); } catch (e) { stop(e.message); }
// npx is one more program in front of this. it passes signals on, but ended outright it leaves this behind, and a crawl would go on for nobody. npm says in
// this one's own environment that npx started it, and as what. where that is the name alone, npx stands right above this, or behind a shell and at most one
// more. so when it isn't there it has been ended, and nothing is started. else it is a line of somebody's own after npx -c, or an old note that came down
// from there, and what such a line means isn't guessed at: this ends with npx if it's found there, and goes on if not
const env = process.env, byNpx = env.npm_lifecycle_event === 'npx', direct = byNpx && /^["']?(peep(?:-reader)?)["']?$/.exec(env.npm_lifecycle_script || '')?.[1] === basename(process.argv[1]);
// all that is read of a program above is its short name, its parent and its session. whoever is started is in the same session, unless it begins its own to
// be left alone. a parent in another one is what the system has put in the place of one that has ended
const stat = pid => { try { const [, name, up, session] = /^\d+ \((.*)\) \S (\d+) \d+ (\d+) /s.exec(readFileSync(`/proc/${pid}/stat`, 'latin1')); return { name, up: +up, session: +session }; } catch { return {}; } };
const above = (low, most) => { const { up, session } = stat(low), is = up ? stat(up) : {}; if (!most || !is.name || is.session !== session && !(direct && low === session)) return null; return /^npm (?:exec?|x)\b/.test(is.name) ? { low, up } : above(up, most - 1); };
const npx = byNpx ? above(process.pid, 3) : null; if (direct && !npx) stop("npx started this and has ended, or can't be seen in /proc. So nothing was started. Call it again, or install the package and call it without npx");
// argv0 is the name it was called by, and name.js prints that. Bun keeps the first -- for itself, so it gets one. the copies it makes of translated
// source files would lie in the home folder and save a few milliseconds. tied.mjs ends it when this is ended outright
const child = spawn(bun, [...SHUT, '--preload', own('tied.mjs'), own('../peep.js'), '--', ...process.argv.slice(2)], { argv0: process.argv[1], stdio: 'inherit', env: { BUN_RUNTIME_TRANSPILER_CACHE_PATH: '0', ...process.env, PEEP_STARTED_BY: String(process.pid) } });
// Ctrl-C reaches both, and a second one makes the reader stop without its last lines. so a signal is passed on only if nothing has come of it in a moment
const ENDS = ['SIGINT', 'SIGTERM', 'SIGHUP']; for (const s of ENDS) process.on(s, () => { soon ||= setTimeout(() => { soon = undefined; child.kill(s); }, 300); });
// npx waits for the one that it started. so when that one has another parent or is gone, npx has ended or is about to
if (npx) { const t = setInterval(() => { if (stat(npx.low).up !== npx.up) { clearInterval(t); child.kill('SIGTERM'); } }, 25); }
child.on('error', e => stop(`${bun} could not be started (${e.code || e.message})${named ? ', and WEB_READER_BUN names it' : '. Install peep-reader again'}`));
child.on('close', (code, by) => {
  clearTimeout(soon); if (code !== null) process.exit(code); if (!ENDS.includes(by)) { console.error(`FAILED: Bun was ended by ${by}`); process.exit(128 + constants.signals[by]); }
  // whoever started this sees the same end as without it
  process.removeAllListeners(by); process.kill(process.pid, by); setTimeout(() => process.exit(128 + constants.signals[by]), 1000);
});
