// a page that leads to another program is opened by a test only in a closed place. should the reader under test let it out one day, or the script that
// starts Chrome set a PATH of its own, it still reaches no program of whoever runs the tests. in there the openers of the system are recorders that
// open nothing, wherever they lie, and the user's session is out of sight: no bus, no display, nothing in /run/user and /tmp. that takes Linux and
// bwrap. anywhere else such a page is not opened at all, and there is no setting for it
import { chmodSync, existsSync, realpathSync, writeFileSync } from 'fs';
import { resolve } from 'path';
export const OPENERS = ['xdg-open', 'xdg-email'];
const BWRAP = process.platform === 'linux' && Bun.which('bwrap'), ROOT = resolve(import.meta.dir, '..'), PLACES = [...(process.env.PATH || '').split(':'), '/usr/local/bin', '/usr/bin', '/bin', '/snap/bin', '/run/current-system/sw/bin'].filter(p => p.startsWith('/'));
export const CLOSED = !!BWRAP && Bun.spawnSync([BWRAP, '--dev-bind', '/', '/', '--tmpfs', '/tmp', 'true'], { stdout: 'ignore', stderr: 'ignore' }).success;
// where the openers of this system lie
export const lie = () => OPENERS.flatMap(o => [...new Set(PLACES.map(p => `${p}/${o}`).filter(p => existsSync(p)).map(p => realpathSync(p)))].map(p => [o, p]));
// recorders in the folder BIN, which leave a line in the file SAID and do nothing else
export const recorders = (bin, said) => { for (const o of OPENERS) { writeFileSync(`${bin}/${o}`, `#!/bin/sh\necho "${o} $@" >> '${said}'\n`); chmodSync(`${bin}/${o}`, 0o755); } };
// what stands before a command that is to run in there. of /tmp it keeps the folder AT of the test, and the recorders come from BIN
export const closed = (at, bin) => [BWRAP, '--dev-bind', '/', '/', ...(existsSync('/run/user') ? ['--tmpfs', '/run/user'] : []), '--tmpfs', '/tmp', '--ro-bind', ROOT, ROOT, '--bind', at, at, ...lie().flatMap(([o, p]) => ['--ro-bind', `${bin}/${o}`, p]), ...['DISPLAY', 'WAYLAND_DISPLAY', 'XAUTHORITY', 'XDG_RUNTIME_DIR'].flatMap(v => ['--unsetenv', v]), '--setenv', 'DBUS_SESSION_BUS_ADDRESS', 'disabled:', '--'];
