// the same line when a script sends the page to another site while it is open in Chrome. ordinary web addresses of two invented sites, and only in the
// closed place, although none of them leads to another program
import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { CLOSED, closed, recorders } from './v2-safety-closed.js';
setDefaultTimeout(60e3);
const ROOT = import.meta.dir + '/..', CHROME = ['google-chrome-stable', 'google-chrome', 'chromium', 'chromium-browser'].some(c => Bun.which(c)), log = []; let dir, A, B, b, env, to = '';
beforeAll(() => { dir = mkdtempSync(tmpdir() + '/wr-rb-'); for (const d of ['bin', 'h', 't']) mkdirSync(`${dir}/${d}`, { mode: 0o700 }); recorders(dir + '/bin', dir + '/opened'); env = { ...process.env, WEB_READER_HOME: dir + '/h', TMPDIR: dir + '/t', WEB_READER_NO_MODEL: '1', PULSE_SINK: 'agent_silence' };
  B = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch: q => (log.push(q.url), new Response('no')) }); b = `http://127.0.0.1:${B.port}`; A = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch: () => new Response(`<!doctype html><title>Ferry</title><p>One moment.</p><script>location.href=${JSON.stringify(to)}</script>`, { headers: { 'content-type': 'text/html' } }) }); });
const peep = async args => { const c = Bun.spawn([...closed(dir, dir + '/bin'), process.execPath, ROOT + '/peep.js', ...args], { env, stdin: 'ignore', stdout: 'pipe', stderr: 'pipe' }), [o, e] = await Promise.all([new Response(c.stdout).text(), new Response(c.stderr).text()]); return { exit: await c.exited, out: o + e }; };
afterAll(async () => { if (CLOSED && CHROME) await peep(['--stop']); A.stop(true); B.stop(true); rmSync(dir, { recursive: true, force: true }); });
describe.skipIf(!CHROME || !CLOSED)('a page that a script sends to another site', () => {
  for (const [what, path, says] of [['is told to its last character', '/en//archive/', () => `another site, ${b}/en//archive/, and`], ['is not told in part, and what follows the # counts', '/doc#access_token=INVENTED', () => `another site, ${b.slice(7)} (not the whole address, left out: fragment), and`]]) test(what, async () => { to = b + path; log.length = 0; const r = await peep([A.url.origin + '/', 'When does the ferry leave?', '--browser', 'always', '--fresh']); expect(r.exit).toBe(2); expect(r.out).toContain(says()); expect(r.out).not.toContain('INVENTED'); expect(log).toEqual([]); });
});
