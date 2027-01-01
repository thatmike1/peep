// check that a reader can get back to each cited block through the full page.
// the count includes repeated citations. a valid ID alone cannot prove attribution.
import { createHash } from 'node:crypto';
import { join, resolve } from 'node:path';
import { readFileSync } from 'node:fs';

export function references(data) {
  const refs = [];
  function visit(row, kind) {
    if (row.id || kind !== 'passage') refs.push([kind, row.id]);
    if (row.section) refs.push(['section', row.section]);
    if (row.through) refs.push(['end', row.through]);
    for (const id of row.applies_to || []) refs.push(['link', id]);
  }
  for (const match of data.matches || []) {
    visit(match, 'match');
    for (const note of match.context || []) visit(note, 'note');
  }
  for (const part of data.parts || []) for (const passage of part.passages || []) {
    visit(passage, 'passage');
    for (const line of passage.lines) visit(line, 'line');
  }
  return refs;
}

if (import.meta.main) {
  const [split, run, reader = resolve(import.meta.dir, '..')] = process.argv.slice(2);
  if (!['dev', 'reword', 'hold'].includes(split) || !/^[a-z0-9][a-z0-9-]*$/.test(run || '')) {
    throw Error('usage: bun context-check/references.js dev|reword|hold RUN [reader-directory]');
  }
  const local = join(import.meta.dir, '.local'), read = path => JSON.parse(readFileSync(path, 'utf8'));
  const pages = read(join(import.meta.dir, (split === 'reword' ? 'dev' : split) + '.json'));
  const rows = read(join(local, run + '-' + split + '-evidence.json'));
  let replies = 0, cited = 0, unresolved = 0, unnumbered = 0;
  const counts = {};
  for (const page of pages) {
    const path = join(local, page.at.slice(0, 10), page.file), blocks = new Map();
    if (createHash('sha256').update(readFileSync(path)).digest('hex') !== page.sha256) throw Error('different copy: ' + page.file);
    for (const view of ['--text', '--rest']) {
      const r = Bun.spawnSync([process.execPath, 'peep.js', '--file', path, view, '--limit', '5000000', '--json'], {
        cwd: resolve(reader), env: { PATH: process.env.PATH, HOME: local, PULSE_SINK: 'agent_silence', WEB_READER_NO_MODEL: '1',
          LANG: 'C.UTF-8', TZ: 'UTC' }, timeout: 90000, maxBuffer: 24 * 1024 * 1024,
      });
      if (![0, 1, 3].includes(r.exitCode)) throw Error('failed to read ' + page.id + ' ' + view);
      const data = JSON.parse(r.stdout.toString());
      if (!data.blocks || data.next) throw Error('incomplete page: ' + page.id + ' ' + view);
      for (const b of data.blocks) {
        if (blocks.has(b.id) && blocks.get(b.id) !== b.text) throw Error('ambiguous block ID: ' + b.id);
        blocks.set(b.id, b.text);
      }
    }
    const views = split === 'reword' ? ['question'] : ['find', 'question'];
    const tasks = new Set(page.tasks.flatMap((_, i) => views.map(v => page.id + '-' + (i + 1) + '/' + v)));
    for (const r of rows.filter(r => tasks.has(r.id + '/' + r.view))) {
      if (!tasks.delete(r.id + '/' + r.view)) throw Error('duplicate result: ' + r.id);
      replies++;
      for (const [kind, id] of references(JSON.parse(r.text))) {
        if (!id) { unnumbered++; continue; }
        counts[kind] = (counts[kind] || 0) + 1;
        cited++;
        if (!blocks.has(id)) { console.error(r.id, r.view, kind, id); unresolved++; }
      }
    }
    if (tasks.size) throw Error('missing results: ' + [...tasks].join(', '));
  }
  if (replies !== rows.length || !replies || !cited) throw Error('no citations or unmatched replies');
  console.log({ replies, cited, counts, unresolved, unnumbered });
  if (unresolved) process.exitCode = 1;
}
