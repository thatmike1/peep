#!/usr/bin/env bun
// runs both readers on the same pages and compares what they print, byte for byte, with what is recorded here. README.md says how to use it
import { spawn, spawnSync } from 'child_process';
import { createHash } from 'crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'fs';
import { availableParallelism, tmpdir } from 'os';
import { delimiter, dirname, join, resolve } from 'path';
import { CLAIMS, holds, plain, score } from './score.js';

const HERE = import.meta.dir, ROOT = dirname(HERE), RESULTS = join(HERE, 'results.js'), TABLE = join(HERE, 'RESULTS.md'), OUTPUTS = join(HERE, 'outputs');
// the versions that Defuddle was recorded with. it reads HTML with linkedom and writes Markdown with turndown, so these two matter as well
const PINNED = { defuddle: '0.19.13', linkedom: '0.18.15', turndown: '7.2.5', temml: '0.13.5' };
const TOOLS = '../peep-benchmark-tools', INSTALL = `npm install --prefix ${TOOLS} --ignore-scripts --before 2026-12-26 ${Object.entries(PINNED).map(([name, v]) => `${name}@${v}`).join(' ')}`;
const USAGE = `bun benchmark/run.js [CASE...] [options]

  no CASE        runs all of them, one line for each
  CASE           runs this one and prints both replies in full
  --only NAME    peep or defuddle alone
  --defuddle P   the program to run. Otherwise DEFUDDLE, then ${TOOLS}, then your PATH
  --list         the cases and their questions
  --check        runs no reader: are the recorded files whole, and do the marks follow from them?
  --record       runs everything and writes the record again

Exit 0 all as recorded, 1 something differs, 2 a reader can't be run, 64 wrong usage`;

class Stop extends Error { constructor(exit, message) { super(message); this.exit = exit; } }
const read = (...p) => readFileSync(join(HERE, ...p), 'utf8');
const sha = data => createHash('sha256').update(data).digest('hex');
const bytes = text => Buffer.byteLength(text);
const shell = s => /^[\w@%+=:,./-]+$/.test(s) ? s : `"${s.replace(/["\\$`]/g, '\\$&')}"`;
const { cases, rule, invented } = JSON.parse(read('cases.json'));
const faulty = JSON.parse(read('faulty.json'));

// ---- the record

function recorded() {
  if (!existsSync(RESULTS)) throw new Stop(2, 'nothing is recorded yet: bun benchmark/run.js --record');
  const text = read('results.js'), start = text.indexOf('{');
  try { return JSON.parse(text.slice(start, text.lastIndexOf('}') + 1)); } catch (e) { throw new Stop(1, `benchmark/results.js is damaged: ${e.message}`); }
}
const written = data => `// written by "bun benchmark/run.js --record". The replies are complete and unedited\nglobalThis.PEEP_BENCHMARK = ${JSON.stringify(data, null, 1)};\n`;
// the same replies once more as plain files, to read and to compare
const files = data => Object.fromEntries(data.cases.flatMap(c => ['peep', 'defuddle'].flatMap(r =>
  [[`${c.id}/${r}.txt`, c[r].stdout], ...c[r].stderr ? [[`${c.id}/${r}.stderr.txt`, c[r].stderr]] : []])));

function unlocked() {
  const lock = JSON.parse(read('lock.json')), pages = readdirSync(join(HERE, 'pages')).map(f => 'pages/' + f);
  return [...Object.entries(lock).filter(([file, sum]) => !existsSync(join(HERE, file)) || sha(readFileSync(join(HERE, file))) !== sum).map(([file]) => file), ...pages.filter(p => !lock[p])];
}

// ---- the readers. each run gets an empty home of its own, so that nothing is remembered from one case to the next

async function run(program, args, env = {}) {
  const home = mkdtempSync(join(tmpdir(), 'peep-benchmark-')), out = { stdout: [], stderr: [] };
  try {
    const child = spawn(program, args, { cwd: ROOT, timeout: 120_000, stdio: ['ignore', 'pipe', 'pipe'],
      env: { PATH: process.env.PATH, HOME: home, TMPDIR: home, LANG: 'C.UTF-8', TZ: 'UTC', NO_COLOR: '1', ...env, ...env.WEB_READER_HOME === '' && { WEB_READER_HOME: home } } });
    for (const part of ['stdout', 'stderr']) child[part].on('data', data => out[part].push(data));
    const exit = await new Promise((done, fail) => { child.on('error', fail); child.on('close', (code, signal) => code === null ? fail(new Error(signal)) : done(code)); })
      .catch(e => { throw new Stop(2, `${program} ended without a result: ${e.message}`); });
    return { exit, stdout: Buffer.concat(out.stdout).toString('utf8'), stderr: Buffer.concat(out.stderr).toString('utf8') };
  } finally { rmSync(home, { recursive: true, force: true }); }
}

// a few at a time. they share nothing, so the order makes no difference to a reply
async function all(jobs) {
  const left = [...jobs]; let failed = false;
  await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, async () => { while (left.length && !failed) await left.shift()().catch(e => { failed = true; throw e; }); }));
}

const PEEP = { WEB_READER_HOME: '', WEB_READER_NO_MODEL: '1' };
async function findPeep() {
  if (!existsSync(join(ROOT, 'peep.js'))) throw new Stop(2, 'peep.js is not in the folder above benchmark/. Run this in a checkout of peep');
  const v = await run(process.execPath, ['peep.js', '--version', '--json'], PEEP); let version; try { version = JSON.parse(v.stdout).version; } catch {}
  if (!version) throw new Stop(2, `peep did not tell its version:\n${v.stdout}${v.stderr}`);
  // a checksum of the reader itself, to tell another reader from another reply
  const sum = createHash('sha256'), src = readdirSync(join(ROOT, 'src'), { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => join(f.parentPath, f.name));
  for (const file of [join(ROOT, 'peep.js'), join(ROOT, 'read.js'), ...src].map(f => f.slice(ROOT.length + 1)).sort()) sum.update(file + '\0' + sha(readFileSync(join(ROOT, file))) + '\n');
  return { version, source: sum.digest('hex'), call: page => question => run(process.execPath, ['peep.js', '--file', page, question], PEEP) };
}

async function findDefuddle(given) {
  const local = join(resolve(ROOT, TOOLS), 'node_modules/.bin/defuddle'), named = given || process.env.DEFUDDLE;
  const program = named ? resolve(named) : existsSync(local) ? local : Bun.which('defuddle');
  const how = `Install it next to this repository, and it will be found there:\n  ${INSTALL}\nOr leave it out: bun benchmark/run.js --only peep`;
  if (!program || !existsSync(program)) throw new Stop(2, `Defuddle is not ${named ? `at ${named}` : 'here'}. ${how}`);
  // version managers put a stand-in for node into PATH, and that one fails in an empty home. ask it where the real one is
  const node = spawnSync('node', ['-p', 'process.execPath + "\\n" + process.versions.node'], { encoding: 'utf8' }), [path, version] = (node.stdout || '').trim().split('\n');
  if (!version) throw new Stop(2, 'Defuddle needs Node.js 18 or later, and node could not be started');
  const env = { PATH: dirname(path) + delimiter + process.env.PATH }, own = (await run(program, ['--version'], env)).stdout.trim();
  if (own !== PINNED.defuddle) throw new Stop(2, `this is Defuddle ${own || 'of an unknown version'}, and ${PINNED.defuddle} is recorded. ${how}`);
  const others = Object.entries(PINNED).slice(1).map(([name, v]) => { for (let d = dirname(realpathSync(program)); d !== dirname(d); d = dirname(d)) {
    const p = join(d, 'node_modules', name, 'package.json'); if (existsSync(p)) { const is = JSON.parse(readFileSync(p, 'utf8')).version; return is === v ? '' : `${name} ${is} in place of ${v}`; } } return `${name} not found`; }).filter(Boolean);
  return { version: own, node: version, others, call: page => () => run(program, ['parse', page, '--markdown'], env) };
}

// ---- from replies to results

// what the rule calls missing although the words are there: the name of the speaker or of the section is not
function marks(said, c) { const e = score(said, c), text = plain(said); return { ...e, nameless: c.expected.filter(x => e.missing.includes(x.id) && x.under && holds(text, { ...x, under: null })).map(x => x.id) }; }

const commands = (c, page) => ({ peep: `bun peep.js --file ${page} ${shell(c.question)}`, defuddle: `${TOOLS}/node_modules/.bin/defuddle parse ${page} --markdown`, both: `bun benchmark/run.js ${c.id}` });

function results(replies, about) {
  const all = cases.map(c => {
    const page = `benchmark/pages/${c.page}`, html = readFileSync(join(ROOT, page)), cmd = commands(c, page);
    const reply = (r, claim) => { const { exit, stdout, stderr } = replies[c.id][r], said = stdout + stderr; return { command: cmd[r], exit, stdout, stderr, bytes: bytes(said), evidence: marks(said, c), claim: claim(exit) }; };
    const peep = reply('peep', exit => CLAIMS[exit] || 'usage'), defuddle = reply('defuddle', () => 'none'), invalid = faulty[c.id] || null;
    const both = !invalid && peep.evidence.status === 'full' && defuddle.evidence.status === 'full', saved = defuddle.bytes - peep.bytes;
    return { id: c.id, label: c.label, kind: c.kind, lang: c.lang, question: c.question, page: { path: page, title: /<title>([^<]*)/.exec(html)[1].replaceAll('&quot;', '"').replaceAll('&amp;', '&'), bytes: html.length, sha256: sha(html) },
      absent: !!c.absent, expected: c.expected.map(({ id, what, words, or }) => ({ id, what, words: words.join(' … '), ...or && { or: or.map(w => w.join(' … ')) } })), note: c.note, invalid, peep, defuddle,
      smaller: both && saved ? { reader: saved > 0 ? 'peep' : 'defuddle', bytes: Math.abs(saved) } : null, rerun: cmd };
  });
  const valid = all.filter(c => !c.invalid), open = valid.filter(c => !c.absent), full = open.filter(c => c.peep.evidence.status === 'full' && c.defuddle.evidence.status === 'full');
  const count = (list, f) => list.filter(f).length, sum = (list, r) => list.reduce((n, c) => n + c[r].bytes, 0), tally = r => ({ ...Object.fromEntries(['full', 'part', 'none'].map(s => [s, count(open, c => c[r].evidence.status === s)])), bytes: sum(valid, r) });
  return {
    schema: 1, title: 'Peep and Defuddle on the same pages', invented,
    scope: [
      `${cases.length} questions on ${new Set(cases.map(c => c.page)).size} short to medium pages, all written by the makers of peep for this benchmark. That is a set of examples to look into, not a survey of the web, and percentages from it mean little.`,
      'These are development examples, not unseen ones. They were fixed before either reader was first run on them, and after that they could be seen while Peep was tuned further. So they show how the two behave, and they do not estimate how Peep does on pages it has not met.',
      'The two do different jobs. Defuddle takes the main part out of a page and knows of no question. Peep picks passages for one question. A whole-page reader is the better choice if you want all of a page.',
      'It shows if the words that answer a question are in the reply. It does not show if an agent then answers correctly, how much it costs, or which reader is better in general.',
      'Bytes are not tokens. How many tokens a reply has depends on the model.',
      'The pages are plain files without scripts, logins or refusals. How well either reader gets a page from the web is not tested here.',
      'Defuddle is one widely used whole-page reader. Others were not run in this benchmark.'
    ],
    rule,
    readers: {
      peep: { name: 'Peep', version: about.peep.version, source: about.peep.source, url: 'https://github.com/thatmike1/peep', license: 'Apache-2.0', kind: 'Prints the passages that answer one question', needs: 'Bun, checked with 1.5.0 on Linux with an x86_64 processor', install: ['git clone https://github.com/thatmike1/peep.git', 'cd peep'], call: 'bun peep.js --file PAGE "QUESTION"' },
      defuddle: { name: 'Defuddle', version: about.defuddle.version, url: 'https://github.com/kepano/defuddle', license: 'MIT', kind: 'Prints the main part of the page as Markdown', needs: 'Node.js 18 or later and npm', install: [INSTALL], call: `${TOOLS}/node_modules/.bin/defuddle parse PAGE --markdown` }
    },
    recorded: { bun: Bun.version, node: about.defuddle.node, system: `${process.platform} ${process.arch}` },
    commands: { all: 'bun benchmark/run.js', one: 'bun benchmark/run.js CASE', only: 'bun benchmark/run.js --only peep', check: 'bun benchmark/run.js --check', record: 'bun benchmark/run.js --record', test: 'bun test ./benchmark' },
    totals: {
      cases: all.length, valid: valid.length, answerable: open.length, absent: valid.length - open.length,
      peep: { ...tally('peep'), sureAndFull: count(open, c => c.peep.claim === 'sure' && c.peep.evidence.status === 'full'), sureNotFull: count(open, c => c.peep.claim === 'sure' && c.peep.evidence.status !== 'full'), sureOnAbsent: count(valid, c => c.absent && c.peep.claim === 'sure'), unsure: count(valid, c => c.peep.claim === 'unsure'), notFound: count(valid, c => c.peep.claim === 'not found') },
      defuddle: tally('defuddle'),
      bothFull: { cases: full.length, peepBytes: sum(full, 'peep'), defuddleBytes: sum(full, 'defuddle'), peepSmaller: count(full, c => c.smaller?.reader === 'peep'), defuddleSmaller: count(full, c => c.smaller?.reader === 'defuddle') }
    },
    cases: all
  };
}

// the same as a page to read. it is made from the record alone
function table(data) {
  const t = data.totals, cell = s => s.replaceAll('|', '\\|'), one = (c, r) => `[${c[r].evidence.status}](outputs/${c.id}/${r}.txt), ${c[r].bytes}`;
  return `# What both readers returned

This file is written by \`bun benchmark/run.js --record\`. [How to read it, and what it doesn't show](README.md).

Peep ${data.readers.peep.version}, Defuddle ${data.readers.defuddle.version}. ${t.answerable} questions that the pages answer, ${t.absent} about facts that they don't have. These are development examples that could be seen while Peep was tuned, not a blind test.

| | Peep | Defuddle |
| --- | --- | --- |
| All of the evidence | ${t.peep.full} | ${t.defuddle.full} |
| Some of it | ${t.peep.part} | ${t.defuddle.part} |
| None of it | ${t.peep.none} | ${t.defuddle.none} |
| Bytes in all ${t.valid} replies | ${t.peep.bytes} | ${t.defuddle.bytes} |
| Bytes in the ${t.bothFull.cases} cases where both had all of it | ${t.bothFull.peepBytes} | ${t.bothFull.defuddleBytes} |

Peep also says how sure it is. With exit 0, which means sure, it had all of the evidence ${t.peep.sureAndFull} times and did not have all of it ${t.peep.sureNotFull} times. Defuddle makes no such claim. About the ${t.absent} facts that aren't there, Peep was sure ${t.peep.sureOnAbsent} times.

Each link leads to the complete reply. The number after it is its size in bytes.

| Case | Question | Peep | Peep says | Defuddle |
| --- | --- | --- | --- | --- |
${data.cases.map(c => `| [${c.id}](pages/${c.page.path.split('/').pop()}) | ${cell(c.question)}${c.invalid ? ` (doesn't count: ${cell(c.invalid.why)})` : ''} | ${one(c, 'peep')} | ${c.peep.claim} | ${one(c, 'defuddle')} |`).join('\n')}

## What was missing

${data.cases.flatMap(c => ['peep', 'defuddle'].filter(r => c[r].evidence.missing.length).map(r => `- **${c.id}**, ${data.readers[r].name}: ${c[r].evidence.missing.map(id => c.expected.find(e => e.id === id).what + (c[r].evidence.nameless.includes(id) ? ' (the words are there, the name is not)' : '')).join('. ')}.`)).join('\n') || 'Nothing.'}
`;
}

// ---- what the terminal says

// "| head" closes the pipe early. that is no failure to explain, but it is no success either
const closed = e => { if (e.code !== 'EPIPE') throw e; process.exit(141); };
process.stdout.on('error', closed);
const say = text => { try { process.stdout.write(text + '\n'); } catch (e) { closed(e); } };
const mark = o => `${o.evidence.status}, ${o.bytes} bytes`;
function difference(was, is) {
  const out = []; if (was.exit !== is.exit) out.push(`exit ${is.exit}, recorded ${was.exit}`);
  for (const part of ['stdout', 'stderr']) if (was[part] !== is[part]) {
    const a = was[part].split('\n'), b = is[part].split('\n'); let n = 0; while (n < a.length && n < b.length && a[n] === b[n]) n++;
    const cut = s => s === undefined ? '(end)' : JSON.stringify(s.length > 160 ? s.slice(0, 160) + '…' : s); out.push(`${part} differs from line ${n + 1} on\n    recorded: ${cut(a[n])}\n    now:      ${cut(b[n])}`);
  }
  return out;
}

function summary({ totals: t }) {
  say(`\nAll of the evidence there, in ${t.answerable} questions that the pages answer: Peep ${t.peep.full}, Defuddle ${t.defuddle.full}. Some of it: Peep ${t.peep.part}, Defuddle ${t.defuddle.part}. None: Peep ${t.peep.none}, Defuddle ${t.defuddle.none}.`);
  say(`Peep said it was sure (exit 0) with all of the evidence ${t.peep.sureAndFull} times, without all of it ${t.peep.sureNotFull} times, and ${t.peep.sureOnAbsent} times about a fact that isn't there (of ${t.absent}).`);
  say(`Where both had all of it (${t.bothFull.cases}): Peep ${t.bothFull.peepBytes} bytes, Defuddle ${t.bothFull.defuddleBytes}.`);
}

function check() {
  const was = recorded(), wrong = unlocked().map(f => `${f} is not the file that was locked`), known = new Set(cases.map(c => c.id));
  if (JSON.stringify(was.cases?.map(c => c.id)) !== JSON.stringify([...known])) return [...wrong, 'results.js does not have the same cases as cases.json'];
  const again = results(Object.fromEntries(was.cases.map(c => [c.id, c])), { peep: was.readers.peep, defuddle: { ...was.readers.defuddle, node: was.recorded.node } }); again.recorded = was.recorded;
  for (const [i, c] of again.cases.entries()) if (JSON.stringify(c) !== JSON.stringify(was.cases[i])) wrong.push(`${c.id}: what results.js says does not follow from its replies, the page and the rule`);
  if (!wrong.length && written(again) !== read('results.js')) wrong.push('results.js: something outside of the cases was changed');
  if (!existsSync(TABLE) || readFileSync(TABLE, 'utf8') !== table(was)) wrong.push('RESULTS.md is not what results.js has');
  const want = files(was), have = existsSync(OUTPUTS) ? readdirSync(OUTPUTS, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => join(f.parentPath, f.name).slice(OUTPUTS.length + 1)) : [];
  for (const f of new Set([...Object.keys(want), ...have])) if (!(f in want)) wrong.push(`outputs/${f} belongs to no case`); else if (!have.includes(f)) wrong.push(`outputs/${f} is missing`); else if (read('outputs', f) !== want[f]) wrong.push(`outputs/${f} is not what results.js has`);
  return wrong;
}

async function main(args) {
  const opt = { ids: [] };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--help' || a === '-h') { say(USAGE); return 0; }
    if (a === '--check' || a === '--record' || a === '--list') opt[a.slice(2)] = true;
    else if (a === '--only' || a === '--defuddle') { if (!args[i + 1]) throw new Stop(64, `${a} needs a word after it`); opt[a.slice(2)] = args[++i]; }
    else if (a.startsWith('-')) throw new Stop(64, `there is no option ${a}\n\n${USAGE}`);
    else if (!cases.some(c => c.id === a)) throw new Stop(64, `there is no case ${a}. These are the cases: ${cases.map(c => c.id).join(', ')}`);
    else opt.ids.push(a);
  }
  if (opt.only && !['peep', 'defuddle'].includes(opt.only)) throw new Stop(64, '--only takes peep or defuddle');
  if (opt.record && (opt.only || opt.ids.length)) throw new Stop(64, '--record always takes all cases and both readers');
  if (opt.list) { for (const c of cases) say(`${c.id.padEnd(18)} ${c.question}`); return 0; }
  if (opt.check) { const wrong = check(); say(wrong.length ? wrong.join('\n') : `The record is whole: ${cases.length} cases, and every mark follows from the replies.`); if (!wrong.length) summary(recorded()); return wrong.length ? 1 : 0; }

  const changed = unlocked(); if (changed.length) throw new Stop(1, `not the locked files: ${changed.join(', ')}. Restore them, so that both readers get what the record is about`);
  const was = opt.record ? null : recorded(), names = opt.only ? [opt.only] : ['peep', 'defuddle'];
  const about = { peep: names.includes('peep') && await findPeep(), defuddle: names.includes('defuddle') && await findDefuddle(opt.defuddle) };
  if (about.defuddle?.others?.length) { const text = `Defuddle came with ${about.defuddle.others.join(', ')}`; if (opt.record) throw new Stop(2, `${text}. Install it as recorded:\n  ${INSTALL}`); say(`Note: ${text}. Its replies may differ.`); }
  const picked = cases.filter(c => !opt.ids.length || opt.ids.includes(c.id)), replies = Object.fromEntries(picked.map(c => [c.id, {}])); let drift = 0;
  await all(picked.flatMap(c => names.map(r => async () => { replies[c.id][r] = await about[r].call(`benchmark/pages/${c.page}`)(c.question); })));
  for (const c of picked) {
    const page = `benchmark/pages/${c.page}`, old = was?.cases.find(x => x.id === c.id), lines = [];
    for (const r of names) {
      const is = replies[c.id][r], evidence = score(is.stdout + is.stderr, c), size = bytes(is.stdout + is.stderr), diff = old ? difference(old[r], is) : [];
      if (opt.ids.length) say(`---- ${r}, exit ${is.exit}, ${size} bytes, evidence: ${evidence.status}${evidence.missing.length ? ` (missing: ${evidence.missing.join(', ')})` : ''}\n$ ${commands(c, page)[r]}\n${is.stdout}${is.stderr}`);
      lines.push(`${r} ${evidence.status} ${size}`); if (diff.length) { drift++; lines.push(...diff.map(d => `\n  ${r}: ${d}`)); }
    }
    say(`${c.id.padEnd(18)} ${lines.join(', ').replace(/, \n/g, '\n')}`);
  }
  if (opt.record) {
    const data = results(replies, about); rmSync(OUTPUTS, { recursive: true, force: true });
    for (const [f, text] of Object.entries(files(data))) { mkdirSync(dirname(join(OUTPUTS, f)), { recursive: true }); writeFileSync(join(OUTPUTS, f), text); }
    writeFileSync(RESULTS, written(data)); writeFileSync(TABLE, table(data)); summary(data); say(`Recorded: benchmark/results.js (${bytes(written(data))} bytes) and benchmark/outputs/`); return 0;
  }
  if (!opt.ids.length && !opt.only && !drift) summary(was);
  say(drift ? `\n${drift} of ${picked.length * names.length} replies differ from the record.` : `\nAll ${picked.length * names.length} replies are the same as recorded, byte for byte.`);
  if (drift && about.peep && about.peep.source !== was.readers.peep.source) say('Peep itself is not the one that was recorded: its source has changed since. After a change on purpose: bun benchmark/run.js --record');
  return drift ? 1 : 0;
}

try { process.exitCode = await main(process.argv.slice(2)); } catch (e) { if (!(e instanceof Stop)) throw e; console.error(e.message); process.exitCode = e.exit; }
