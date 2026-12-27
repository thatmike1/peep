// a page that leads to another program is opened by a test only in a closed place. should the reader under test let it out one day, or the script that
// starts Chrome set a PATH of its own, it still reaches no program of whoever runs the tests. in there the openers of the system are recorders that
// open nothing, wherever they lie, and the user's session is out of sight: no bus, no display, nothing in /run/user and /tmp. that takes Linux and
// bwrap. anywhere else such a page is not opened at all, and there is no setting for it
import { chmodSync, existsSync, realpathSync, rmSync, writeFileSync } from 'fs';
import { homedir } from 'os';
import { dirname, resolve } from 'path';
export const OPENERS = ['xdg-open', 'xdg-email'];
const BWRAP = process.platform === 'linux' && Bun.which('bwrap'), ROOT = resolve(import.meta.dir, '..'), PLACES = [...(process.env.PATH || '').split(':'), '/usr/local/bin', '/usr/bin', '/bin', '/snap/bin', '/run/current-system/sw/bin'].filter(p => p.startsWith('/'));
export const CLOSED = !!BWRAP && Bun.spawnSync([BWRAP, '--dev-bind', '/', '/', '--tmpfs', '/tmp', 'true'], { stdout: 'ignore', stderr: 'ignore' }).success;
// where the openers of this system lie
export const lie = () => OPENERS.flatMap(o => [...new Set(PLACES.map(p => `${p}/${o}`).filter(p => existsSync(p)).map(p => realpathSync(p)))].map(p => [o, p]));
// recorders in the folder BIN, which leave a line in the file SAID and do nothing else
export const recorders = (bin, said) => { for (const o of OPENERS) { writeFileSync(`${bin}/${o}`, `#!/bin/sh\necho "${o} $@" >> '${said}'\n`); chmodSync(`${bin}/${o}`, 0o755); } };
// what stands before a command that is to run in there. of /tmp it keeps the folder AT of the test, and the recorders come from BIN. the first thing to
// run in there leaves a file and then becomes the command, so that a place which bwrap could not set up is told from a command that failed in it
const ENTER = ': > "$1" && shift && exec "$@"'; let entries = 0;
export const closed = (at, bin) => [BWRAP, '--dev-bind', '/', '/', ...(existsSync('/run/user') ? ['--tmpfs', '/run/user'] : []), '--tmpfs', '/tmp', '--ro-bind', ROOT, ROOT, '--bind', at, at, ...lie().flatMap(([o, p]) => ['--ro-bind', `${bin}/${o}`, p]), ...['DISPLAY', 'WAYLAND_DISPLAY', 'XAUTHORITY', 'XDG_RUNTIME_DIR'].flatMap(v => ['--unsetenv', v]), '--setenv', 'DBUS_SESSION_BUS_ADDRESS', 'disabled:', '--', '/bin/sh', '-c', ENTER, 'sh', `${at}/entered-${++entries}`];

// what a program said, on one short line. nothing in it belongs to whoever runs the tests: no value of the environment, no address, no NAME=value and
// no path but those of the system, of this repository and of AT, the folder of the test
const GONE = '<left-out>', MOST = 300, KNOWN = /^\W*(<test-folder>|<repository>|(\/(old|new)root)?\/(usr|s?bin|lib(64)?|etc|dev|proc|sys|run\/user|tmp(?=\W*$)))(\/[\w./-]*)?\W*$/;
export function words(said, at, env = {}) {
  const values = [homedir(), ...Object.values({ ...process.env, ...env })].filter(v => v?.length > 2 && !KNOWN.test(v)).sort((a, b) => b.length - a.length);
  let t = said.replace(/\x1b\[[0-9;]*m/g, '').split('\n').filter(l => !/^\s*(\d+ \||\^|at )/.test(l)).join(' ').replace(/[\x00-\x1f\x7f-\x9f]+/g, ' '); if (at) t = t.replaceAll(at, '<test-folder>');
  t = t.replaceAll(ROOT, '<repository>'); for (const v of values) if (v.length > 5) t = t.replaceAll(v, GONE);
  t = t.split(/\s+/).map(w => (/[/=@\\~]/.test(w) && !KNOWN.test(w)) || values.includes(w.replace(/^\W+|\W+$/g, '')) ? GONE : w).join(' ').trim();
  return !t ? 'nothing' : t.length > MOST ? t.slice(0, MOST) + ' ...' : t;
}
const end = c => c.signalCode ? `was ended by ${c.signalCode}` : `ended with exit ${c.exitCode}`, folder = cmd => cmd.includes(ENTER) ? dirname(cmd[cmd.indexOf(ENTER) + 2]) : '';
// throws where CMD was to run in the closed place and never came into it. that is no reason to skip a test or to run it outside. C is the program, which
// has ended, and ERR all that it said on stderr
export function entered(cmd, c, err, env) {
  if (!cmd.includes(ENTER)) return; const file = cmd[cmd.indexOf(ENTER) + 2]; if (existsSync(file)) return rmSync(file);
  throw new Error(`the closed place could not be set up, so nothing was tested in it: bwrap ${end(c)} and said: ${words(err, folder(cmd), env)}`);
}
// runs a command, in the closed place or not, and keeps what it prints apart from what it says on stderr. json() reads the first alone, and rows() reads
// it line by line. with QUIET both of them also want nothing on stderr, and tell what stood there
export async function outcome(cmd, { env, stdin = 'ignore', quiet = false }) {
  const c = Bun.spawn(cmd, { env, stdin, stdout: 'pipe', stderr: 'pipe' }), [out, err, exit] = await Promise.all([new Response(c.stdout).text(), new Response(c.stderr).text(), c.exited]); entered(cmd, c, err, env);
  const parsed = how => { let got; try { got = how(); } catch { throw new Error(`no JSON came: the command ${end(c)}, printed: ${words(out, folder(cmd), env)}, and said on stderr: ${words(err, folder(cmd), env)}`); }
    if (quiet && err.trim()) throw new Error(`JSON came, but stderr was not empty: the command ${end(c)} and said there, in ${err.trim().length} characters: ${words(err, folder(cmd), env)}`); return got; };
  return { exit, out, err, json: () => parsed(() => JSON.parse(out)), rows: () => parsed(() => out.trim().split('\n').map(l => JSON.parse(l))) };
}
