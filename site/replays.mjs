#!/usr/bin/env node
// makes replays.js, what the page needs of study/replays.json and study/counts.json, in a form that opens without a server. nothing is added, and
// a text that is kept back there is kept back here. needs Bun or Node 22, no network
//   bun site/replays.mjs          writes site/replays.js
//   bun site/replays.mjs --check  changes nothing. it makes the file again, compares every byte, then takes the one that is there apart and
//                                 compares every field with the study
import { createHash } from 'node:crypto'; import { readFileSync, writeFileSync } from 'node:fs'; import { dirname, join } from 'node:path'; import { isDeepStrictEqual } from 'node:util'; import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), OUT = join(here, 'replays.js'), START = 'globalThis.PEEP_STUDY = ', SLOT = './{}';
const load = () => { const file = f => readFileSync(join(here, '../study', f), 'utf8'), text = file('replays.json'), counts = JSON.parse(file('counts.json')), sha256 = createHash('sha256').update(text).digest('hex'); if (sha256 !== counts.replays.files['replays.json'].sha256) throw new Error('study/replays.json is not the file that study/counts.json names'); return { source: JSON.parse(text), counts, sha256 }; };

// what stays out: fields that the page doesn't show. a field that is in neither list stops the run, so that nothing gets lost in silence
const FIELDS = {
  top: ['sessions | about_this_file best_alternative builds context graded minutes model not_offered originals_sha256 pages_kept_from_before pages_saved results texts trace_sha256'],
  session: ['session arm offered measured tasks commands_for_no_task | looked_at_the_clock saved_after_the_time'],
  measured: ['context first_context seconds | built_in_reads cache_read cache_written fresh_input models other_ways output paths_outside replies'],
  offered: ['place command tool card'], card: ['takes returns limits more example'],
  task: ['task question page commands handed_in grade quote_stands_in_commands | tools_in_order'],
  handed_in: ['status answer quote'], grade: ['key reviewer right | out_for_every_arm'],
  command: ['command tool typed at_second ms waited_ms bytes exit state reply_is_cut reply_part | estimated_tokens has_expected_wording has_quote reply_sha256 requests_that_left tried_in_the_closed_copy'],
  comment: ['session task commands refused_commands comment'],
};
const only = (kind, o) => { const [keep, drop = ''] = FIELDS[kind][0].split(' | ').map(s => s.split(' ')); for (const k in o) if (!keep.includes(k) && !drop.includes(k)) throw new Error(`a field nobody decided about: ${kind}, ${k}`); return Object.fromEntries(keep.filter(k => k in o).map(k => [k, o[k]])); };
// the source, cut down to what the page shows. a kept back text is its reason, without the digest
const text = t => typeof t === 'string' ? t : { kept_back: t.kept_back };
const command = c => { const o = only('command', c); return { ...o, typed: JSON.parse(o.typed), reply_part: text(o.reply_part) }; };
const shown = source => ({
  sessions: only('top', source).sessions.map(x => { const s = only('session', x); return { ...s, offered: s.offered.map(o => ({ ...only('offered', o), card: only('card', o.card) })), measured: only('measured', s.measured), commands_for_no_task: s.commands_for_no_task.map(command),
    tasks: s.tasks.map(y => { const t = only('task', y), h = only('handed_in', t.handed_in); return { ...t, commands: t.commands.map(command), handed_in: { ...h, answer: text(h.answer), quote: text(h.quote) }, grade: only('grade', t.grade) }; }) }; }),
  comments: source.about_this_file.comments.map(c => only('comment', c)),
});

// smaller, because nothing is written twice: a question and its page, the description of a tool, a reason, the address of the task in a command
function pack({ source, counts, sha256 }) {
  const { sessions, comments } = shown(source), cards = {}, asked = [], reasons = [], at = (list, x) => { const i = list.findIndex(y => isDeepStrictEqual(x, y)); return i < 0 ? list.push(x) - 1 : i; };
  const small = t => typeof t === 'string' ? t : at(reasons, t.kept_back);
  const call = page => c => ({ by: c.tool, typed: c.typed.map(a => a === page ? 0 : a), at: c.at_second, ms: c.ms, ...(c.waited_ms && { waited: c.waited_ms }), bytes: c.bytes, exit: c.exit, ...(c.reply_is_cut && { cut: 1 }), said: small(c.reply_part) });
  const list = sessions.map(s => ({ session: s.session, arm: s.arm, measured: s.measured,
    offered: [...s.offered].sort((a, b) => a.place - b.place).map(o => { const card = { ...o.card, example: o.card.example.replace('./' + o.command, SLOT) }; if (!isDeepStrictEqual(cards[o.tool] ??= card, card)) throw new Error(`two descriptions of ${o.tool}`); return [o.command, o.tool]; }),
    tasks: s.tasks.map(t => ({ ask: at(asked, { question: t.question, page: t.page }), calls: t.commands.map(call(t.page)), status: t.handed_in.status, answer: small(t.handed_in.answer), quote: small(t.handed_in.quote), stands: t.quote_stands_in_commands, key: t.grade.key, reviewer: t.grade.reviewer, right: t.grade.right })),
    refused: s.commands_for_no_task.map(call(null)) }));
  const A = counts.afterReview, S = counts.sessions, one = t => ({ shown: A.tools[t].evidenceShown, tokens: A.tools[t].medianOutputEstimatedTokens });
  return { schema: 1, sha256, model: S.model, counts: { questions: counts.set.questions, answerable: A.answerable, peep: one('peep'), firecrawl: one('firecrawlLocal'), sure: { wrong: A.tools.peep.outcomes.sureAndWrong, of: counts.rates.afterReview.wrongWhenSure.n }, arms: Object.fromEntries(Object.entries(S.arms).map(([k, a]) => [k, { sessions: a.sessions, tasks: a.tasks, before: a.rightBeforeReview, right: a.rightAfterReview, ...a.medianPerSession }])), first: S.choice.firstPickAllTasks, left: S.choice.leftForAnotherTool, commands: counts.replays.readerCommands, refused: counts.replays.refused, distinct: S.distinctTasks, absent: S.unanswerableTasks }, reasons, cards, asked, comments, sessions: list };
}
// and back again, from nothing but the packed file
function unpack(d) {
  const long = t => typeof t === 'string' ? t : { kept_back: d.reasons[t] };
  return { comments: d.comments, sessions: d.sessions.map(s => { const name = Object.fromEntries(s.offered.map(([a, t]) => [t, a])), call = (page, state) => c => ({ command: name[c.by], tool: c.by, typed: c.typed.map(a => a === 0 ? page : a), at_second: c.at, ms: c.ms, waited_ms: c.waited ?? 0, bytes: c.bytes, exit: c.exit, state, reply_is_cut: !!c.cut, reply_part: long(c.said) });
    return { session: s.session, arm: s.arm, measured: s.measured, offered: s.offered.map(([a, t], i) => ({ place: i + 1, command: a, tool: t, card: { ...d.cards[t], example: d.cards[t].example.replace(SLOT, './' + a) } })), commands_for_no_task: s.refused.map(call(null, 'refused')),
      tasks: s.tasks.map((t, i) => ({ task: i + 1, ...d.asked[t.ask], commands: t.calls.map(call(d.asked[t.ask].page, 'ok')), handed_in: { status: t.status, answer: long(t.answer), quote: long(t.quote) }, grade: { key: t.key, reviewer: t.reviewer, right: t.right }, quote_stands_in_commands: t.stands })) }; }) };
}
// one line for each task, so that a change can be read. < never stands in it, whatever a record says
const line = x => JSON.stringify(x).replaceAll('<', '\\u003c'), rows = (list, f) => `[\n${list.map(f).join(',\n')}\n]`;
const write = d => { const { asked, comments, sessions, cards, ...rest } = d; return `// made by site/replays.mjs from study/replays.json and study/counts.json. not written by hand\n${START}{\n${Object.entries(rest).map(([k, v]) => `${line(k)}: ${line(v)}`).join(',\n')},\n"cards": {\n${Object.entries(cards).map(([k, v]) => `${line(k)}: ${line(v)}`).join(',\n')}\n},\n"asked": ${rows(asked, line)},\n"comments": ${rows(comments, line)},\n"sessions": ${rows(sessions, ({ tasks, ...s }) => `${line(s).slice(0, -1)}, "tasks": ${rows(tasks, line)}}`)}\n};\n`; };

export function check() {
  const s = load(), want = write(pack(s)), have = readFileSync(OUT, 'utf8'), wrong = []; if (have !== want) wrong.push('site/replays.js is not what site/replays.mjs makes of the study. Run it again');
  const d = JSON.parse(have.slice(have.indexOf(START) + START.length).trim().replace(/;$/, '')), real = shown(s.source), mine = unpack(d); let fields = 0;
  const walk = (a, b, at) => { if (a && b && typeof a === 'object' && typeof b === 'object') { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) walk(a[k], b[k], `${at}.${k}`); return; } fields++; if (!Object.is(a, b)) wrong.push(`${at} differs from the study`); };
  walk(mine, real, 'replays'); const n = real.sessions.flatMap(x => x.tasks); return { wrong, fields, sessions: real.sessions.length, tasks: n.length, commands: n.flatMap(t => t.commands).length + real.sessions.flatMap(x => x.commands_for_no_task).length };
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (process.argv.includes('--check')) { const r = check(); for (const w of r.wrong.slice(0, 20)) console.error(w); console.log(r.wrong.length ? `${r.wrong.length} differences` : `${r.fields} fields are those of the study: ${r.sessions} sessions, ${r.tasks} answers, ${r.commands} commands.`); process.exit(r.wrong.length ? 1 : 0); }
  const made = write(pack(load())); writeFileSync(OUT, made); console.log(`site/replays.js, ${Buffer.byteLength(made).toLocaleString('en-US')} bytes`);
}
