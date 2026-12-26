// owns the headless Chrome and closes it after ten minutes without a visit. what it is started with, its profile too, is told by browser.js
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, rmSync, statSync, symlinkSync, unlinkSync, writeFileSync } from 'fs';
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
// an address that is none of the web goes to a program of the system. a page in the browser cannot lead there (browser.js), and this holds if one ever
// does: Chrome finds these programs by their names, so it finds some here that only say no, before those of the system. the other way there is
// the bus of the user's session, and it is given none. macOS has neither, and there the rule in the browser is all there is
const SHUT = HOME + '/chrome.shut', NAMES = ['xdg-open', 'xdg-email', 'xdg-settings', 'xdg-mime', 'xdg-desktop-menu', 'xdg-icon-resource'], outside = process.platform !== 'darwin'; rmSync(SHUT, { force: true });
if (outside) { const bin = resolve(HOME, 'chrome/user/bin'); mkdirSync(bin, { recursive: true, mode: 0o700 }); for (const n of NAMES) { rmSync(bin + '/' + n, { force: true }); writeFileSync(bin + '/' + n, '#!/bin/sh\nexit 1\n'); chmodSync(bin + '/' + n, 0o700); } own.PATH = bin + ':' + (process.env.PATH || '/usr/local/bin:/usr/bin:/bin'); own.DBUS_SESSION_BUS_ADDRESS = 'disabled:'; }
// a script that starts Chrome may set its own, so what counts is what the running browser was given. it writes over that place soon after it began,
// so it is looked at from the first moment on, for each program that is run on the way to it. the one that holds the profile counts in the end, and
// where it was missed, the helper that it started with the same. until that is seen to be right nobody gets to the browser, and one that has
// something else, or that nobody can look at, is ended
const seen = new Map(), read = f => { try { return readFileSync(f, 'utf8'); } catch { return ''; } }, runs = pid => { try { return readlinkSync(`/proc/${pid}/exe`); } catch { return ''; } }, given = pid => { const E = read(`/proc/${pid}/environ`).split('\0'); return E.some(x => x.startsWith('PATH=')) ? E : null; };
const under = pid => [pid, ...read(`/proc/${pid}/task/${pid}/children`).split(' ').filter(Boolean).flatMap(under)], look = () => { for (const p of under(c.pid)) { const x = runs(p), id = p + ' ' + x; if (!x || seen.has(id)) continue; const E = given(p); if (E && runs(p) === x) seen.set(id, E); } };
const sealed = () => { if (!outside) return true; let pid = c.pid; try { pid = +/-(\d+)$/.exec(readlinkSync(HOME + '/chrome/SingletonLock'))[1]; } catch {} if (!under(c.pid).includes(pid)) return false;
  const helper = under(pid).map(p => /--crashpad-handler-pid=(\d+)/.exec(read(`/proc/${p}/cmdline`))?.[1]).find(Boolean), E = seen.get(pid + ' ' + runs(pid)) || helper && /crashpad/.test(runs(helper)) && given(helper); if (!E) return false;
  const PATH = E.find(x => x.startsWith('PATH=')).slice(5); return E.includes('DBUS_SESSION_BUS_ADDRESS=' + own.DBUS_SESSION_BUS_ADDRESS) && NAMES.every(n => Bun.which(n, { PATH }) === resolve(HOME, 'chrome/user/bin', n)); };
// whoever ends this program ends the browser with it, from the first moment on
let c, hard, asked = '', said = '', open = false; for (const s of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(s, () => { asked ||= s; if (!c) process.exit(1); c.kill(); hard ||= setTimeout(() => c.kill('SIGKILL'), 1500); });
c = Bun.spawn([process.env.WEB_READER_BIN, ...process.argv.slice(2), '--user-agent=' + process.env.WEB_READER_UA, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'], env: { ...process.env, ...own, ...(short ? { TMPDIR: short } : {}) } });
(async () => { for (const from = Date.now(); c.exitCode === null && !existsSync(HOME + '/chrome/DevToolsActivePort');) { if (outside) look(); await Bun.sleep(Date.now() - from < 1500 ? 2 : 15); } if (outside) look(); if (c.exitCode !== null) return; if (sealed()) return writeFileSync(SHUT, '', { mode: 0o600 }); open = true; asked ||= 'it could open other programs'; c.kill('SIGKILL'); })();
// its last words, for the case that it does not come up
const heard = (async () => { const d = new TextDecoder(); for await (const x of c.stderr) said = (said + d.decode(x, { stream: true })).slice(-4000); })().catch(() => {});
const t = setInterval(() => { let used = 0; try { used = statSync(HOME + '/chrome.used').mtimeMs; } catch {} if (Date.now() - used > 10 * 60e3) { asked ||= used ? 'no visit for 10 minutes' : 'the time of the last visit is gone'; c.kill(); } }, 15e3);
// how it ended is left behind in one line, since a visit that was in it can only say that it is gone. nothing of a page is in that
await c.exited; try { writeFileSync(HOME + '/chrome.end', `${new Date().toISOString()} ${asked ? 'told to: ' + asked : 'by itself'}, exit ${c.exitCode}${c.signalCode ? ' ' + c.signalCode : ''}\n`, { mode: 0o600 }); } catch {}
rmSync(SHUT, { force: true }); await Promise.race([heard, Bun.sleep(300)]); sweep(); if (c.exitCode || open) try { writeFileSync(WHY, open ? 'it could not be kept from opening other programs' : said, { mode: 0o600 }); } catch {} clearInterval(t); clearTimeout(hard); try { if (+readFileSync(PID, 'utf8') === process.pid) rmSync(PID); } catch {}
