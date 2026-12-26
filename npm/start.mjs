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
// npx is one more program in front of this, with a shell between them or without. it passes signals on, but ended outright it leaves this behind, and a
// crawl would go on for nobody. npm writes into the environment of what npx starts that npx did it and what for, and only this and what it starts itself
// has these names there. an & in it is a call that goes to the background on purpose
const read = (pid, f) => { try { return readFileSync(`/proc/${pid}/${f}`, 'latin1'); } catch { return ''; } }, stat = pid => { const s = read(pid, 'stat'), f = s.slice(s.lastIndexOf(')') + 2).split(' '); return { up: +f[1], session: +f[3] }; };
const byNpx = note => /(?:^|\0)npm_lifecycle_event=npx\0/.test(note) && /(?:^|\0)npm_lifecycle_script=["']?(?:[^\s\0]*\/)?peep(?:-reader)?(?![\w-])[^&\0]*\0/.test(note), isNpx = words => /^npm (?:exec|x)\b|\/npx(?:-cli\.js)?\0/.test(words);
// it may have been ended before this could look, and then the system has put another program in its place. that one is known by this: it is the first of all,
// or in another session than the one it stands above, which is in the session of who started it unless it began its own, or it has no such note, or it is
// at its end itself. where nothing can be seen this just goes on
const above = () => { for (let low = process.pid, n = 0; n < 99; n++) { const { up, session } = stat(low); if (!(up > 0)) { if (low === process.pid) return null; low = process.pid; continue; }
  const words = read(up, 'cmdline'), note = read(up, 'environ'), over = stat(up).session; if (isNpx(words)) return { low, up }; if (low === session) return null; if (up === 1) return 'gone';
  if (Number.isNaN(over)) { if (stat(low).up === up) return null; continue; } if (!words || over !== session || note && !byNpx(note)) return 'gone'; low = up; } return null; };
const npx = byNpx(read(process.pid, 'environ')) ? above() : null; if (npx === 'gone') stop('npx was ended, so nothing was started');
// argv0 is the name it was called by, and name.js prints that. Bun keeps the first -- for itself, so it gets one. the copies it makes of translated
// source files would lie in the home folder and save a few milliseconds. tied.mjs ends it when this is ended outright
const child = spawn(bun, [...SHUT, '--preload', own('tied.mjs'), own('../peep.js'), '--', ...process.argv.slice(2)], { argv0: process.argv[1], stdio: 'inherit', env: { BUN_RUNTIME_TRANSPILER_CACHE_PATH: '0', ...process.env, PEEP_STARTED_BY: String(process.pid) } });
// Ctrl-C reaches both, and a second one makes the reader stop without its last lines. so a signal is passed on only if nothing has come of it in a moment
const ENDS = ['SIGINT', 'SIGTERM', 'SIGHUP']; for (const s of ENDS) process.on(s, () => { soon ||= setTimeout(() => { soon = undefined; child.kill(s); }, 300); });
if (npx) { const t = setInterval(() => { if (stat(npx.low).up !== npx.up) { clearInterval(t); child.kill('SIGTERM'); } }, 25); }
child.on('error', e => stop(`${bun} could not be started (${e.code || e.message})${named ? ', and WEB_READER_BUN names it' : '. Install peep-reader again'}`));
child.on('close', (code, by) => {
  clearTimeout(soon); if (code !== null) process.exit(code); if (!ENDS.includes(by)) { console.error(`FAILED: Bun was ended by ${by}`); process.exit(128 + constants.signals[by]); }
  // whoever started this sees the same end as without it
  process.removeAllListeners(by); process.kill(process.pid, by); setTimeout(() => process.exit(128 + constants.signals[by]), 1000);
});
