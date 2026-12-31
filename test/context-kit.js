// read the same copy through the command an agent uses. keep the fixtures small enough to see the boundaries.
import { expect } from 'bun:test';

export function read(html, ...args) {
  const run = Bun.spawnSync([process.execPath, import.meta.dir + '/../peep.js', '--file', '-', ...args], {
    stdin: Buffer.from('<!doctype html><title>Harbour</title><main>' + html + '</main>'),
    env: { ...process.env, WEB_READER_NO_MODEL: '1' },
  });
  const out = run.stdout.toString();
  expect([0, 1, 3], out + run.stderr).toContain(run.exitCode);
  return args.includes('--json') ? JSON.parse(out) : out;
}
export const search = (html, word, ...other) => read(html, '--find', word, ...other);
export const hits = (html, word) => search(html, word, '--json').matches;
