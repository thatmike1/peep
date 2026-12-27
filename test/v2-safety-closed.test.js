// the closed place of the tests itself. where bwrap cannot set it up, each test that needs it says so and fails: none passes, none reads the words of
// bwrap as an answer, and nothing runs outside instead. a stand-in for bwrap fails here, so that this is seen on every Linux
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'fs';
import { homedir, tmpdir } from 'os';
import { CLOSED, closed, outcome, recorders, words } from './v2-safety-closed.js';
let dir; const SECRET = 'INVENTED-7f3a', env = () => ({ ...process.env, SOME_KEY: SECRET, SOME_PIN: 'q7x', TMPDIR: dir });
beforeAll(() => { dir = mkdtempSync(tmpdir() + '/wr-cl-'); mkdirSync(dir + '/bin'); recorders(dir + '/bin', dir + '/opened'); });
afterAll(() => rmSync(dir, { recursive: true, force: true }));
const why = async (cmd, then = r => r) => { try { then(await outcome(cmd, { env: env() })); return 'no error'; } catch (e) { return e.message; } };
const standIn = lines => { writeFileSync(dir + '/bwrap', `#!/bin/sh\n${lines}\n`); chmodSync(dir + '/bwrap', 0o755); return (...cmd) => [dir + '/bwrap', ...closed(dir, dir + '/bin').slice(1), ...cmd]; };

describe.skipIf(process.platform !== 'linux')('a closed place that could not be set up', () => {
  test('is told with the exit and the words of bwrap, whatever it printed, and the command never ran', async () => {
    for (const [lines, says] of [[`echo 'bwrap: setting up uid map: Permission denied' >&2; exit 1`, 'bwrap ended with exit 1 and said: bwrap: setting up uid map: Permission denied'], [`echo '{"status":"ok"}'; exit 0`, 'bwrap ended with exit 0 and said: nothing'], ['kill -9 $$', 'bwrap was ended by SIGKILL and said: nothing']])
      expect(await why(standIn(lines)('/bin/sh', '-c', `: > '${dir}/ran'`), r => r.json())).toBe('the closed place could not be set up, so nothing was tested in it: ' + says); expect(existsSync(dir + '/ran')).toBe(false);
  });
  test('and nothing in it belongs to whoever runs the tests', async () => {
    const said = await why(standIn(`echo "bwrap: Can't bind mount /oldroot${homedir()}/notes/x on /newroot/srv/own/x: see https://a.test/?q=1, TOKEN=abc $SOME_KEY me@a.test, no_\${SOME_KEY}_, $SOME_PIN, in ${dir}/bin and /newroot/run/user" >&2; exit 1`)('true'));
    expect(said).toEndWith("said: bwrap: Can't bind mount <left-out> on <left-out> see <left-out> <left-out> <left-out> <left-out> no_<left-out>_, <left-out> in <test-folder>/bin and /newroot/run/user"); for (const x of [homedir(), 'notes', 'a.test', 'abc', SECRET, 'q7x', dir]) expect(said).not.toContain(x);
    expect(words('x '.repeat(5000), dir).length).toBeLessThan(310);
  });
});
describe.skipIf(!CLOSED)('a closed place that is there', () => {
  const run = (...cmd) => [...closed(dir, dir + '/bin'), ...cmd];
  test('gives what the command prints, its own words apart from it, and its exit', async () => {
    const r = await outcome(run('/bin/sh', '-c', `echo '{"n":1}'; echo '{"n":2}'; echo 'a warning' >&2; exit 3`), { env: env() }); expect([r.exit, r.rows(), r.err]).toEqual([3, [{ n: 1 }, { n: 2 }], 'a warning\n']);
    expect((await outcome(run('/bin/sh', '-c', `echo '{"n":1}'; echo 'a warning' >&2`), { env: env() })).json()).toEqual({ n: 1 }); expect(readdirSync(dir).filter(f => f.startsWith('entered-'))).toEqual([]);
  });
  test('and a command that fails in it is told as that', async () => {
    expect(await why(run('/bin/sh', '-c', 'echo "error: no such page" >&2; exit 4'), r => r.json())).toBe('no JSON came: the command ended with exit 4, printed: nothing, and said on stderr: error: no such page');
    expect(await why(run(dir + '/nothing-here'), r => r.json())).toMatch(/^no JSON came: the command ended with exit 127, printed: nothing, and said on stderr: .*<test-folder>\/nothing-here/);
  });
});
