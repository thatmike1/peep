// owns the headless Chrome and closes it after ten minutes without a visit. what it is started with, its profile too, is told by browser.js
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, unlinkSync, writeFileSync } from 'fs';
import { homedir, tmpdir } from 'os';
import { isAbsolute, resolve } from 'path';
import { HOME } from './words.js';
// its number is left where --stop finds it, and the browser never outlives it
const PID = HOME + '/chrome.pid'; writeFileSync(PID, String(process.pid), { mode: 0o600 });
// chrome puts a socket into the folder for temporary files, and a socket's path has little room. where that folder's own path is long, it
// gets a short one that belongs to nobody else and goes when it ends. one that was left behind goes with the next start
const NOTE = HOME + '/chrome.tmp', WHY = HOME + '/chrome.why', sweep = () => { try { const d = readFileSync(NOTE, 'utf8'); if (/^\/tmp\/wr-\w{6}$/.test(d)) rmSync(d, { recursive: true, force: true }); rmSync(NOTE, { force: true }); } catch {} };
sweep(); let short = ''; if (tmpdir().length > 40) try { short = mkdtempSync('/tmp/wr-'); writeFileSync(NOTE, short, { mode: 0o600 }); } catch {} rmSync(WHY, { force: true });
// wherever its profile lies, Chrome and the script that starts it keep some things of their own in the user's folders, and read switches and settings
// there that are meant for the browser of the user. so it gets folders beside its profile instead. what is taken from the user's is where the fonts are.
// macOS has no such setting, and there it is as it was
const own = {}; if (process.platform !== 'darwin') for (const [name, folder, usual, fonts] of [['XDG_CONFIG_HOME', 'config', '.config', 'fontconfig'], ['XDG_DATA_HOME', 'data', '.local/share', 'fonts'], ['XDG_CACHE_HOME', 'cache', '.cache']]) {
  const at = own[name] = resolve(HOME, 'chrome/user', folder); mkdirSync(at, { recursive: true, mode: 0o700 }); if (!fonts) continue;
  const said = process.env[name], from = resolve(said && isAbsolute(said) ? said : resolve(homedir(), usual), fonts); try { unlinkSync(at + '/' + fonts); } catch {} if (existsSync(from) && !existsSync(at + '/' + fonts)) symlinkSync(from, at + '/' + fonts);
}
// whoever ends this program ends the browser with it, from the first moment on
let c, hard, asked = ''; for (const s of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(s, () => { asked ||= s; if (!c) process.exit(1); c.kill(); hard ||= setTimeout(() => c.kill('SIGKILL'), 1500); });
c = Bun.spawn([process.env.WEB_READER_BIN, ...process.argv.slice(2), '--user-agent=' + process.env.WEB_READER_UA, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'], env: { ...process.env, ...own, ...(short ? { TMPDIR: short } : {}) } });
// its last words, for the case that it does not come up
let said = ''; const heard = (async () => { const d = new TextDecoder(); for await (const x of c.stderr) said = (said + d.decode(x, { stream: true })).slice(-4000); })().catch(() => {});
const t = setInterval(() => { let used = 0; try { used = statSync(HOME + '/chrome.used').mtimeMs; } catch {} if (Date.now() - used > 10 * 60e3) { asked ||= used ? 'no visit for 10 minutes' : 'the time of the last visit is gone'; c.kill(); } }, 15e3);
// how it ended is left behind in one line, since a visit that was in it can only say that it is gone. nothing of a page is in that
await c.exited; try { writeFileSync(HOME + '/chrome.end', `${new Date().toISOString()} ${asked ? 'told to: ' + asked : 'by itself'}, exit ${c.exitCode}${c.signalCode ? ' ' + c.signalCode : ''}\n`, { mode: 0o600 }); } catch {}
await Promise.race([heard, Bun.sleep(300)]); sweep(); if (c.exitCode) try { writeFileSync(WHY, said, { mode: 0o600 }); } catch {} clearInterval(t); clearTimeout(hard); try { if (+readFileSync(PID, 'utf8') === process.pid) rmSync(PID); } catch {}
