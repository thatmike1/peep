// compare with the original published replies, keeping the locked questions, scorer and answers to absent questions intact
import '../benchmark/results.js';
import { score } from '../benchmark/score.js';
import { mkdtempSync, rmSync, mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import suite from '../benchmark/cases.json';

const here = import.meta.dir, cwd = resolve(here, '..'), totals = {}, local = join(here, '.local');
mkdirSync(local, { recursive: true });
let changes = 0, bytes = 0, lost = 0, gained = 0, worse = 0;
for (const task of suite.cases) {
  const { id } = task, old = globalThis.PEEP_BENCHMARK.cases.find(x => x.id === id).peep;
  const home = mkdtempSync(join(local, 'case-'));
  try {
    const run = Bun.spawnSync([process.execPath, 'peep.js', '--file', 'benchmark/pages/' + task.page, task.question], {
      cwd, env: { PATH: process.env.PATH, HOME: home, TMPDIR: home, LANG: 'C.UTF-8', TZ: 'UTC', NO_COLOR: '1',
        WEB_READER_HOME: home, WEB_READER_NO_MODEL: '1', PULSE_SINK: 'agent_silence' }, timeout: 90000,
    });
    const text = run.stdout.toString(), current = score(text, task), exit = run.exitCode;
    const added = current.found.filter(x => !old.evidence.found.includes(x));
    const dropped = old.evidence.found.filter(x => !current.found.includes(x));
    const drift = text !== old.stdout || run.stderr.toString() !== old.stderr || exit !== old.exit;
    if (drift) console.log(id, old.evidence.status, '→', current.status, 'exit', old.exit, '→', exit,
      'bytes', old.bytes, '→', run.stdout.length + run.stderr.length, ...added.map(a => '+' + a), ...dropped.map(a => '-' + a));
    gained += added.length;
    lost += dropped.length;
    changes += +drift;
    if (exit !== old.exit || run.stderr.toString() !== old.stderr || task.absent && drift) worse++;
    bytes += run.stdout.length + run.stderr.length;
    totals[current.status] = (totals[current.status] || 0) + 1;
  } finally { rmSync(home, { recursive: true, force: true }); }
}
console.log({ ...totals, bytes, changes, gained, lost, statusOrAbsentChanges: worse });
if (lost || worse) process.exitCode = 1;
