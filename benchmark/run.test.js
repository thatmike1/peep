// the runner has to notice every kind of damage. a stand-in takes the place of the readers here, because this is about the comparison alone
import { afterAll, expect, test } from 'bun:test';
import { spawnSync } from 'child_process';
import { appendFileSync, chmodSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

const root = mkdtempSync(join(tmpdir(), 'peep-benchmark-test-')), at = (...p) => join(root, 'benchmark', ...p);
afterAll(() => rmSync(root, { recursive: true, force: true }));
const whole = () => { rmSync(at(), { recursive: true, force: true }); cpSync(import.meta.dir, at(), { recursive: true }); };
const run = (...args) => { const r = spawnSync(process.execPath, ['benchmark/run.js', ...args], { cwd: root, encoding: 'utf8', env: { ...process.env, DEFUDDLE: '' } }); return { exit: r.status, text: r.stdout + r.stderr }; };
const edit = (file, from, to) => { const old = readFileSync(at(file), 'utf8'); expect(old).toContain(from); writeFileSync(at(file), old.replace(from, () => to)); };
const standIn = () => { mkdirSync(join(root, 'src'), { recursive: true }); writeFileSync(join(root, 'read.js'), '');
  writeFileSync(join(root, 'peep.js'), `const c = (await import('./benchmark/results.js'), PEEP_BENCHMARK.cases.find(c => c.question === process.argv.at(-1)));
if (!c) console.log('{"version":"0.0.0"}'); else { const p = await Bun.file(import.meta.dir + '/reply').text().catch(() => c.peep.stdout); await Bun.write(Bun.stdout, p); await Bun.write(Bun.stderr, c.peep.stderr); process.exit(c.peep.exit); }`); };

test('the record as it is passes', () => { whole(); expect(run('--check')).toMatchObject({ exit: 0 }); });

for (const [name, damage, says] of [
  ['a word changed in a plain reply', () => edit('outputs/pool-sunday/defuddle.txt', 'closed', 'open'), 'outputs/pool-sunday/defuddle.txt'],
  ['a line end added to a plain reply', () => appendFileSync(at('outputs/pool-sunday/peep.txt'), '\n'), 'outputs/pool-sunday/peep.txt'],
  ['a plain reply gone', () => rmSync(at('outputs/pool-sunday/peep.txt')), 'is missing'],
  ['a file too many', () => writeFileSync(at('outputs/extra.txt'), 'x'), 'belongs to no case'],
  ['a mark made better', () => edit('results.js', '"status": "part"', '"status": "full"'), 'does not follow'],
  ['a total made better', () => edit('results.js', '"answerable": ', '"answerable": 9'), 'outside of the cases'],
  ['a table made better', () => edit('RESULTS.md', '[part]', '[full]'), 'RESULTS.md'],
  ['a page changed', () => edit('pages/northgate-pool.html', 'Sunday: closed', 'Sunday: open'), 'pages/northgate-pool.html'],
  ['a question changed', () => edit('cases.json', 'open on Sundays?', 'closed on Sundays?'), 'cases.json'],
  ['half a record', () => writeFileSync(at('results.js'), readFileSync(at('results.js'), 'utf8').slice(0, 5000)), 'damaged']
]) test(`--check notices ${name}`, () => { whole(); damage(); const r = run('--check'); expect(r.exit).toBe(1); expect(r.text).toContain(says); });

test('a reply that differs by one character ends with exit 1 and shows the line', () => {
  whole(); standIn(); const same = run('pool-sunday', '--only', 'peep'); expect(same.text).toContain('byte for byte'); expect(same.exit).toBe(0);
  writeFileSync(join(root, 'reply'), readFileSync(at('outputs/pool-sunday/peep.txt'), 'utf8').replace('closed', 'cl0sed'));
  const r = run('pool-sunday', '--only', 'peep'); expect(r.exit).toBe(1); expect(r.text).toMatch(/stdout differs from line \d+ on/); expect(r.text).toContain('cl0sed'); rmSync(join(root, 'reply'));
});

test('without Defuddle, or with another version of it, it says how to get the right one', () => {
  whole(); standIn(); const other = join(root, 'defuddle'); writeFileSync(other, '#!/bin/sh\necho 0.0.1\n'); chmodSync(other, 0o755);
  for (const [path, says] of [[join(root, 'nowhere'), 'Defuddle is not at'], [other, 'this is Defuddle 0.0.1']]) { const r = run('--defuddle', path); expect(r.exit).toBe(2); expect(r.text).toContain(says); expect(r.text).toContain('npm install'); }
});

test('wrong calls are told apart from differences', () => {
  whole(); for (const args of [['nonsense'], ['--nonsense'], ['--only', 'nonsense'], ['--record', 'pool-sunday']]) expect(run(...args).exit).toBe(64);
});
