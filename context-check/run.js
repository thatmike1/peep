// read the dated browser copies offline, one call at a time. keep all answers, including misses, for the attribution check.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { grade, summary } from './score.js';

const [split, run, reader = resolve(import.meta.dir, '..')] = process.argv.slice(2);
if (!['dev', 'hold', 'reword'].includes(split) || !/^[a-z0-9][a-z0-9-]*$/.test(run || '')) throw Error('usage: bun context-check/run.js dev|hold|reword RUN [reader-directory]');
const at = import.meta.dir, local = join(at, '.local'), read = name => JSON.parse(readFileSync(join(at, name + '.json')));
const reword = split === 'reword' && read('reword'), cases = read(reword ? 'dev' : split);
const file = join(local, run + '-' + split + '.json'), rows = [];
mkdirSync(local, { recursive: true });
for (const page of cases) {
  const path = join(local, page.at.slice(0, 10), page.file);
  const bytes = readFileSync(path);
  if (bytes.length !== page.bytes || createHash('sha256').update(bytes).digest('hex') !== page.sha256) throw Error('different copy: ' + page.file);
  for (const [k, task] of page.tasks.entries()) for (const view of reword ? ['question'] : ['find', 'question']) {
    const id = page.id + '-' + (k + 1), args = view === 'find' ? ['--find', task.find] : [reword ? reword[page.id][k] : task.question];
    if (!args.at(-1)) throw Error('missing prompt for ' + id);
    const r = Bun.spawnSync([process.execPath, 'peep.js', '--file', path, ...args], {
      cwd: resolve(reader), env: { PATH: process.env.PATH, HOME: local, PULSE_SINK: 'agent_silence', WEB_READER_NO_MODEL: '1', LANG: 'C.UTF-8', TZ: 'UTC' },
      timeout: 90000, stdout: 'pipe', stderr: 'pipe',
    });
    const text = r.stdout.toString() + r.stderr.toString();
    if (![0, 1, 2, 3].includes(r.exitCode) || !text || text.includes('reader itself failed')) throw Error(id + ' ' + view + ': ' + (r.signalCode || r.exitCode) + ' ' + text.slice(0, 240));
    rows.push({ id, view, exit: r.exitCode, bytes: Buffer.byteLength(text), ...grade(text, task, view), text });
  }
}
writeFileSync(file, JSON.stringify(rows), { flag: 'wx', mode: 0o600 });
if (process.env.SEALED === '1') console.log('Saved without displaying scores or answers.');
else console.log(reword ? summary(rows).split('\n')[1] : summary(rows));
