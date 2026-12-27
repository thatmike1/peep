// the sessions of the study: a wall with all of them, and one at a time to read. everything a person, an agent or a tool wrote comes from
// replays.js and goes in as text. nothing in it is a link, a command to copy or a picture, and no page is opened
globalThis.PEEP_SESSIONS = ({ $, el, num, many, say, arrows, flags, still, routes }) => {
  const D = globalThis.PEEP_STUDY; if (!D || D.schema !== 1) { $('study-gone').hidden = false; for (const id of ['duel', 'once', 'turn', 'walk']) $(id).hidden = true; return; }
  const NAME = { peep: 'peep', firecrawl: 'Firecrawl Local', crawl4ai: 'Crawl4AI', defuddle: 'Defuddle', jina: 'Jina', exa: 'Exa', oc: 'oc' }, ARM = { 'only peep': 'peep only', 'only the best alternative': 'Firecrawl Local only', 'free choice': 'free choice' };
  const ESTIMATE = { 0: 'likely match', 3: 'not sure', 1: 'not found', 2: 'no page' }, GUIDE = 'https://github.com/thatmike1/peep/blob/HEAD/study/', big = n => num(Math.round(n)), pct = (k, n) => `${Math.round(100 * k / n)}%`;
  const C = D.counts, P = C.arms.peepOnly, F = C.arms.firecrawlLocalOnly, link = (to, text) => el('a', { href: to }, text), more = (to, text) => link(GUIDE + to, text), words = list => list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`;

  // one run is one question in one session
  const runs = D.sessions.flatMap(s => s.tasks.map((t, i) => ({ ...t, s, n: i + 1, id: `session-${s.session}-task-${i + 1}`, ...D.asked[t.ask] }))), byId = new Map(runs.map(r => [r.id, r]));
  const scripted = r => ['supported', 'correct_absence'].includes(r.key), changed = r => scripted(r) !== r.right, free = r => r.s.arm === 'free choice', tools = r => r.calls.map(c => c.by);
  // a refused command belongs to no task in the record. where our comment names the task it goes with, it is shown there, and it says so
  for (const c of D.comments) if (c.refused_commands) { const r = byId.get(`session-${c.session}-task-${c.task ?? /task (\d+)/.exec(c.comment)[1]}`); r.refused = c.refused_commands.map(i => r.s.refused[i - 1]); }
  const steps = r => [...r.calls.map((c, i) => ({ ...c, i: i + 1 })), ...(r.refused ?? []).map(c => ({ ...c, no: true }))].sort((a, b) => a.at - b.at);
  const shape = c => el('i', { class: 't ' + (c.no ? 'no' : c.by === 'peep' ? 'dot' : c.by === 'firecrawl' ? 'leaf' : 'leaf other') });
  const course = r => { const out = []; for (const c of steps(r)) { const name = c.no ? 'refused' : NAME[c.by]; if (out.at(-1)?.name === name) out.at(-1).n++; else out.push({ name, n: 1 }); } return out.map(x => x.n > 1 ? `${x.name} ${x.n} times` : x.name).join(', then '); };
  const grade = r => r.right ? 'Right' : 'Wrong';

  // two kinds of gaps in a recorded text, and they say different things: words taken out before this was published, and lines that the test kit skipped
  const GAPS = { '[removed by hand]': ['gone-words', '[words removed]'], '[...]': ['gone-lines', '[lines skipped]'] };
  const told = (text, then = t => [t]) => text.split(/(\[removed by hand\]|\[\.\.\.\])/).flatMap((t, i) => i % 2 ? [el('span', { class: GAPS[t][0] }, GAPS[t][1])] : then(t));
  const kept = i => el('p', { class: 'kept' }, 'Kept back: ' + D.reasons[i].split(': ')[0]);
  const shell = s => /^[\w@%+=:,./-]+$/.test(s) ? s : `'${s.replaceAll("'", `'"'"'`)}'`, typed = (c, r) => told(`$ ./${alias(r.s, c.by)} ${c.typed.map(a => a === 0 ? r.page : a).map(shell).join(' ')}`, flags);
  const alias = (s, tool) => s.offered.find(o => o[1] === tool)[0];

  // ---- the numbers, few and with their limits
  const pair = (title, a, b, show, note, base) => { const top = Math.max(a, b), bar = (v, k, i) => el('tr', { class: k }, el('th', { scope: 'row' }, i ? 'Firecrawl Local' : 'peep'), el('td', {}, el('span', { class: 'bar', 'aria-hidden': 'true' }, base ? el('i', { class: 'base', style: `width:${(100 * base[i] / top).toFixed(2)}%` }) : null, el('i', { style: `width:${(100 * (v - (base ? base[i] : 0)) / top).toFixed(2)}%` })), el('b', {}, show(v))));
    return el('tbody', {}, el('tr', { class: 'what' }, el('th', { colspan: 2, scope: 'rowgroup' }, title, note ? el('span', {}, ' ' + note) : null)), bar(a, 'p', 0), bar(b, 'f', 1)); };
  $('duel').append(el('table', {}, el('caption', {}, `The same ${C.distinct} questions, once with peep alone and once with Firecrawl Local alone, a whole-page reader. ${P.sessions} sessions each.`),
    pair('Right answers', P.right, F.right, v => `${v} of ${P.tasks}`, `Before a blind review ${P.before} and ${F.before}.`),
    pair('Commands in a session', P.commands, F.commands, v => String(v)),
    pair('Printed in a session', P.printedBytes, F.printedBytes, v => `${big(v)} bytes`, `Firecrawl Local printed about ${Math.round(F.printedBytes / P.printedBytes)} times as many bytes.`),
    pair('Largest context', P.peakContextTokens, F.peakContextTokens, v => `${big(v)} tokens`, `Only ${Math.round(100 * (1 - P.peakContextTokens / F.peakContextTokens))}% lower with peep. The dim part is the median at the first reply.`, [P.contextTokensAtFirstReply, F.contextTokensAtFirstReply])),
    el('p', { class: 'fine' }, `The last three are medians. ${P.sessions} sessions can’t settle a small difference, and the tasks were easy. `, more('README.md#limits', 'What this can’t show')));
  const lost = runs.find(r => !r.right);
  $('loss-link').href = '#' + lost.id;
  $('once').append(el('p', {}, `In a test without an agent, each of ${C.questions} held-back questions was asked once. Of the ${C.answerable} that their page answers, peep showed everything needed for `, el('b', {}, `${C.peep.shown} (${pct(C.peep.shown, C.answerable)})`), ' and Firecrawl Local for ', el('b', {}, `${C.firecrawl.shown} (${pct(C.firecrawl.shown, C.answerable)})`), `. When peep ended with exit 0, it was wrong ${C.sure.wrong} times out of ${C.sure.of}.`),
    el('p', {}, el('strong', {}, 'So peep is early, and your agent needs a whole-page reader to fall back on.'), ` With a free choice of tools, agents went on to another reader in ${C.left.peep} of the ${C.first.peep} tasks they began with peep.`),
    el('p', {}, more('README.md', 'The whole study, with its limits'), `. The test can’t be run again from here. The ${globalThis.PEEP_BENCHMARK?.totals.cases ?? ''} examples `, link('#examples', 'above'), ' can.'));

  // ---- the description of a tool, word for word as the agent got it
  const ticks = t => t.split('`').map((x, i) => i % 2 ? el('code', {}, flags(x)) : x), PARTS = { takes: 'Takes', returns: 'Returns', limits: 'Limits', more: 'More', example: 'Example' };
  const card = ([name, tool], real) => el('div', { class: 'offer-card' }, el('h4', {}, el('code', {}, './' + name), real ? el('span', {}, NAME[tool]) : null), el('dl', {}, Object.entries(PARTS).map(([k, label]) => el('div', {}, el('dt', {}, label), el('dd', {}, ticks(D.cards[tool][k].replace('./{}', './' + name)))))));

  // ---- the guess: choose as the agent had to, from descriptions with made-up names. one task out of each free session, so names and order change
  const deals = [[8, 6], [5, 7], [13, 5], [2, 3], [11, 6], [14, 1], [15, 1], [6, 5]].map(([s, t]) => byId.get(`session-${s}-task-${t}`)).filter(r => r && free(r)); let deal = 0, mine = null;
  const FIRST = { firecrawl: C.first.firecrawlLocal }, firsts = tool => FIRST[tool] ?? C.first[tool] ?? 0, all64 = C.arms.freeChoice.tasks;
  function turn(focus) {
    const r = deals[deal], took = r.calls[0].by, over = mine !== null;
    $('turn-ask').replaceChildren(el('q', { lang: '' }, ...told(r.question)), el('span', { class: 'address' }, r.page));
    $('cards').replaceChildren(...r.s.offered.map((o, i) => { const c = card(o, over), yours = mine === i, its = over && o[1] === took;
      c.classList.toggle('its', its); c.append(over ? el('p', { class: 'got' }, el('b', {}, firsts(o[1])), ` of ${all64} first picks`, yours || its ? el('strong', {}, yours && its ? 'You and the agent' : yours ? 'You' : 'The agent') : null) : el('button', { type: 'button', class: 'button', onclick: () => { mine = i; turn(true); say($('turn-told').textContent); } }, 'Send ', el('code', {}, './' + o[0]), ' first')); return el('li', {}, c); }));
    const next = el('button', { type: 'button', class: 'button quiet', onclick: () => { deal = (deal + 1) % deals.length; mine = null; turn(); $('cards').scrollTo({ left: 0 }); $('turn-h').focus({ preventScroll: true }); if ($('turn').getBoundingClientRect().top < 0) $('turn').scrollIntoView({ block: 'start', behavior: still.matches ? 'auto' : 'smooth' }); } }, 'Deal again');
    if (!over) $('turn-told').replaceChildren(el('p', {}, el('strong', {}, 'That is what the agent was told. '), 'The names were made up, and names and order changed with each session.'), next);
    else $('turn-told').replaceChildren(el('p', {}, el('strong', {}, `./${r.s.offered[mine][0]} is ${NAME[r.s.offered[mine][1]]}. `), `The agent sent ${mine === r.s.offered.findIndex(o => o[1] === took) ? 'the same one' : `./${alias(r.s, took)}, ${NAME[took]},`} first${new Set(tools(r)).size > 1 ? `, and then went on: ${course(r)}` : ' and needed no other'}. `, link('#' + r.id, 'Read that run'), '. ',
      `This shows no preference. All ${C.arms.freeChoice.sessions} sessions sent off their first command for all 8 tasks before they had read a single reply.`), next);
    if (focus) { $('turn-told').querySelector('a').focus({ preventScroll: true }); }
  }
  turn();

  // ---- ways through the runs
  const PATHS = [
    ['All answers', () => true, n => `All ${n} answers. Each column is a session, each row a question. Blue is the only one that was wrong in the end.`],
    ['The only loss', r => !r.right, () => `One of ${runs.length} answers was wrong in the end. peep printed an address with one of two slashes missing, and the test kit refused it four times.`],
    ['One call to peep was enough', r => r.calls.length === 1 && r.calls[0].by === 'peep' && r.right, n => `In ${n} runs the agent asked peep once, read one short reply and handed in the right answer.`],
    ['peep alone, asked again', r => r.s.arm === 'only peep' && r.right && r.calls.length > 1, n => `${n} of the ${P.right} right answers with peep alone took more than one command.`],
    ['From peep to another reader', r => free(r) && tools(r)[0] === 'peep' && new Set(tools(r)).size > 1, (n, list) => `In ${n} of the ${C.first.peep} tasks that began with peep, the agent went on to another reader. It came back to peep in ${list.filter(r => tools(r).lastIndexOf('peep') > tools(r).findIndex(t => t !== 'peep')).length}.`],
    ['The page doesn’t say it', r => runs.some(x => x.ask === r.ask && x.key === 'correct_absence'), () => `${C.absent} of the ${C.distinct} questions have no answer on their page. Saying so is right then.`],
    ['Changed by the review', changed, (n, list) => `A blind review turned ${n} grades from wrong to right, ${Object.entries(ARM).map(([a, name]) => [list.filter(r => r.s.arm === a).length, name]).filter(x => x[0]).map(([k, name]) => `${k} with ${name.replace(' only', ' alone')}`).join(', ')}. None went down.`],
  ].map(([name, fits, text]) => { const list = runs.filter(fits); return { name, list, text: text(list.length, list), b: null }; });
  let way = PATHS[0], at = null;
  for (const p of PATHS) p.b = el('button', { type: 'button', role: 'radio', 'aria-checked': 'false', tabindex: -1, onclick: () => follow(p) }, p.name, ' ', el('small', {}, p.list.length));
  $('ways').append(...PATHS.map(p => p.b)); arrows($('ways'), () => PATHS.map(p => p.b), b => b.click());
  function follow(p) { way = p; paint(); if (!p.list.includes(at)) choose(p.list[0].id, { quiet: true }); say(`${p.text} ${heard()}`); const row = $('ways'), off = p.b.getBoundingClientRect().left - row.getBoundingClientRect().left - parseFloat(getComputedStyle(row).paddingLeft); if (row.scrollWidth > row.clientWidth && Math.abs(off) > 1) row.scrollTo({ left: row.scrollLeft + off, behavior: still.matches ? 'auto' : 'smooth' }); }
  function paint() {
    for (const p of PATHS) { p.b.setAttribute('aria-checked', p === way); p.b.tabIndex = p === way ? 0 : -1; }
    const i = way.list.indexOf(at), n = way.list.length, none = n < 2;
    $('way').textContent = way.text; $('run-next').replaceChildren(el('span', { class: none ? 'off' : null }, `${i + 1} of ${n}`), el('button', { type: 'button', class: 'button' + (none ? ' off' : ''), disabled: none, onclick: () => { choose(way.list[(way.list.indexOf(at) + 1) % n].id); $('run-question').focus({ preventScroll: true }); if ($('run').getBoundingClientRect().top < 0) $('run').scrollIntoView({ block: 'start' }); } }, 'Next'));
    for (const [r, b] of cells) b.classList.toggle('aside-of', !way.list.includes(r));
  }

  // ---- the wall: every question in four sessions. 4 sets of 8 questions, and the 4 sessions that got the same set stand side by side
  const LINE = ['only peep', 'only the best alternative', 'free choice'], cells = new Map(), sets = new Map(); for (const s of D.sessions) { const k = s.tasks.map(t => t.ask).sort((a, b) => a - b).join(); sets.set(k, [...(sets.get(k) ?? []), s]); }
  const quads = [...sets.values()].map(list => list.sort((a, b) => LINE.indexOf(a.arm) - LINE.indexOf(b.arm) || a.session - b.session));
  const cell = (r, extra) => el('button', { type: 'button', class: `cell${r.right ? '' : ' lost'}${changed(r) ? ' changed' : ''}`, tabindex: -1, 'aria-label': `Session ${r.s.session}, ${ARM[r.s.arm]}: ${r.question} ${course(r)}. ${grade(r)}${changed(r) ? ', changed by the review' : ''}.`, 'data-hint': `${course(r)}. ${grade(r)}${changed(r) ? ' after the review, wrong before it' : ''}.`, onclick: e => { choose(r.id); if (e.detail && $('run').getBoundingClientRect().top > innerHeight * .55) $('run').scrollIntoView({ block: 'start', behavior: still.matches ? 'auto' : 'smooth' }); }, ...extra }, el('span', { class: 'marks' }, steps(r).map(shape)));
  $('wall').append(el('div', { class: 'pager', role: 'radiogroup', 'aria-label': 'Eight questions at a time' }), ...quads.map((list, q) => el('div', { class: 'quad' }, el('div', { class: 'row names', 'aria-hidden': 'true' }, el('span', {}, `Questions ${8 * q + 1} to ${8 * q + 8}`), list.map(s => el('b', {}, s.arm === 'only the best alternative' ? 'Firecrawl' : ARM[s.arm], el('small', {}, `session ${s.session}`)))),
    list[0].tasks.map((t, i) => el('div', { class: 'row' }, el('span', { class: 'q', lang: '' }, el('b', {}, 8 * q + i + 1), el('span', {}, told(D.asked[t.ask].question))), list.map(s => { const r = runs.find(r => r.s === s && r.ask === t.ask), b = cell(r); cells.set(r, b); r.quad = q; return b; }))))));
  const pager = $('wall').firstChild, quadEls = [...$('wall').querySelectorAll('.quad')], pages = quads.map((_, q) => el('button', { type: 'button', role: 'radio', tabindex: -1, 'aria-checked': 'false', 'aria-label': `Questions ${8 * q + 1} to ${8 * q + 8}`, onclick: () => turnTo(q) }, `${8 * q + 1}–${8 * q + 8}`)); pager.append(...pages);
  function turnTo(q) { quadEls.forEach((e, i) => e.classList.toggle('here', i === q)); pages.forEach((b, i) => { b.setAttribute('aria-checked', i === q); b.tabIndex = i === q ? 0 : -1; }); }
  arrows(pager, () => pages, b => b.click()); arrows($('wall'), () => [...cells.values()].filter(b => b.offsetParent), b => b.click(), 4);

  // ---- one run
  // the five quotes that the automatic comparison didn't find, in the words of study/README.md. the full replies they were looked up in are private
  const SPREAD = 'Every line is there, but spread over several commands.', QUOTES = { 'session-10-task-5': SPREAD, 'session-16-task-2': SPREAD, 'session-5-task-8': 'Firecrawl Local had printed one word without two of its letters.', 'session-15-task-8': 'Two words have no space between them in the replies of two commands, and none on the saved page either.',
    'session-9-task-1': 'This quote is no exact copy. Firecrawl Local had garbled the text, a number had lost digits, and the agent put a remark of its own into the quote. The time that the task asked for is in all four replies.' };
  const asksIt = c => typeof c.typed[1] === 'string' && !c.typed[1].startsWith('-'), widest = Math.max(...runs.flatMap(r => r.calls.map(c => c.bytes)));
  function step(c, r) {
    const shown = typeof c.said === 'string', facts = [c.no ? 'exit 64, from the test kit and not from peep' : `exit ${c.exit}${c.by === 'peep' && (asksIt(c) || c.exit === 2) ? `, ${ESTIMATE[c.exit]}` : ''}`, `${num(c.bytes)} bytes`, c.no ? null : `${num(c.ms)} ms`];
    const marks = [c.cut && shown ? c.said.includes('[...]') ? 'Shortened by the test kit for this record.' : 'Shortened by the test kit, and no mark shows where.' : null, r.stands.includes(c.i) ? 'By a script’s comparison, it has every line of the quote that was handed in.' : null].filter(Boolean);
    return el('li', { class: 'step' + (c.no ? ' refused' : ''), id: c.no ? null : `call-${c.i}` },
      el('h4', {}, shape(c), c.no ? 'Refused' : NAME[c.by], el('span', {}, c.no ? 'before peep ran' : `call ${c.i}`), el('time', {}, `${c.at.toFixed(1)} s`)),
      el('pre', { class: 'typed', tabindex: 0, 'aria-label': 'What the agent typed' }, typed(c, r)),
      el('div', { class: 'printed' }, el('p', { class: 'facts' }, facts.filter(Boolean).map((f, i) => el('span', { class: i ? null : 'exit' }, f)), c.no ? null : el('i', { class: 'size-bar', style: `--w:${(100 * c.bytes / widest).toFixed(2)}%`, 'aria-hidden': 'true' })), shown ? el('pre', { class: 'said', tabindex: 0, lang: '', 'aria-label': 'What it printed' }, told(c.said.replace(/\n+$/, ''))) : kept(c.said), marks.length ? el('p', { class: 'marks-of' }, marks.join(' ')) : null));
  }
  const whole = (tag, props, t) => typeof t === 'string' ? el(tag, props, told(t)) : kept(t);
  function result(r) {
    const quoted = r.quote !== '', note = QUOTES[r.id], place = r.stands.length ? `Compared by a script, without case and most punctuation: every line of it stands in the reply of ${r.stands.length > 1 ? `each of the calls ${words(r.stands)}` : `call ${r.stands[0]}`}.` : 'Compared by a script: no single reply has every line of it.';
    const first = scripted(r), step = (name, word, kind, text) => el('li', { class: kind }, el('span', {}, name), el('b', {}, word), text ? el('small', {}, text) : null);
    return [el('section', { class: 'hand', 'aria-label': 'Handed in' }, el('h4', {}, 'Handed in'), whole('p', { class: 'answer', lang: '' }, r.answer), quoted ? [el('h5', {}, 'The quote it gave'), whole('p', { class: 'quote', lang: '' }, r.quote), el('p', { class: 'match' }, place, ' ', note ? el('strong', {}, note) : null)] : el('p', { class: 'match' }, 'No quote was handed in.')),
      el('section', { class: 'graded', 'aria-label': 'How it was graded' }, el('h4', {}, 'Graded'), el('ol', {}, step('Script, by the answer key', first ? 'right' : 'wrong', first ? 'good' : 'bad', `“${r.key.replaceAll('_', ' ')}”`), step('Blind reviewer: is the full answer there?', r.reviewer, '', r.key === 'correct_absence' ? 'The page has none, so “no” is right.' : null), step('Final', grade(r).toLowerCase(), (r.right ? 'good' : 'bad') + ' last', changed(r) ? 'The review changed it.' : null)),
        el('p', { class: 'fine' }, r.quote !== '' ? '“Right” is about the answer. It doesn’t say that the quote is exact. ' : null, r.id === 'session-9-task-1' ? 'Only the reviewer accepted this one. ' : null, more('README.md#the-agent-sessions', 'How answers and quotes were judged')))];
  }
  // the whole session on one line of time. commands that were sent off together stand on one band
  function strip(r) {
    const s = r.s, end = s.measured.seconds, x = t => `${(100 * Math.min(1, t / end)).toFixed(2)}%`, mates = runs.filter(y => y.s === s), every = mates.flatMap(y => steps(y)).sort((a, b) => a.at - b.at), bands = [];
    for (const c of every) { const to = c.at + (c.ms + (c.waited ?? 0)) / 1000, b = bands.at(-1); if (!b || c.at - b.to > 2) bands.push({ from: c.at, to }); else b.to = Math.max(b.to, to); }
    const pace = end > 45 ? 20 : 10, ticks = []; for (let t = 0; t < end * .94; t += pace) ticks.push(t);
    const sent = mates.every(y => y.calls[0].at <= bands[0].to);
    return [el('h4', {}, `Session ${s.session} from start to end`), el('p', {}, `${many(every.length, 'command')} in ${s.measured.seconds} seconds${s.refused.length ? `, ${s.refused.length} of them refused` : ''}.${sent ? ' The first command of all 8 tasks went off before the agent had read a reply.' : ''}`),
      el('div', { class: 'lanes' }, el('div', { class: 'time', 'aria-hidden': 'true' }, bands.map(b => el('i', { class: 'band', style: `left:${x(b.from)};width:calc(${x(b.to)} - ${x(b.from)})` })), ticks.map(t => el('span', { style: `left:${x(t)}` }, t ? t : '0 s'))),
        mates.map(y => el('button', { type: 'button', class: `lane${y.right ? '' : ' lost'}`, 'aria-current': y === r ? 'true' : null, 'aria-label': `Task ${y.n}: ${y.question} ${course(y)}. ${grade(y)}.`, onclick: () => choose(y.id, { keep: '.lanes' }) }, el('span', {}, y.n), el('span', { class: 'track' }, steps(y).map(c => { const m = shape(c); m.style.left = x(c.at); m.dataset.hint = `${c.at.toFixed(1)} s, ${c.no ? 'refused' : `${NAME[c.by]}, ${num(c.bytes)} bytes`}`; return m; }))))),
      el('p', { class: 'fine' }, 'On a lighter band, commands were sent off together. A new band begins when one starts more than 2 seconds after all before it have ended.'),
      el('h4', {}, s.offered.length > 1 ? 'Offered, in this order' : 'Offered'), el('ol', { class: 'aliases' }, s.offered.map(([a, t]) => el('li', {}, el('code', {}, './' + a), ` ${NAME[t]}`))),
      el('details', {}, el('summary', {}, s.offered.length > 1 ? 'What the agent was told about each' : 'What the agent was told about it'), el('div', { class: 'told-cards' }, s.offered.map(o => card(o, true))))];
  }
  const heard = () => `Session ${at.s.session}, ${ARM[at.s.arm]}. ${at.question} ${course(at)}. Handed in: ${at.status}. Final grade: ${grade(at).toLowerCase()}.`;
  function choose(id, { move = false, address = true, quiet = false, keep = null, far = false } = {}) {
    const r = byId.get(id); if (!r) return false; $('run').dataset.id = id;
    if (at !== r) {
      at = r; if (!way.list.includes(r)) way = PATHS[0]; for (const [x, b] of cells) { b.setAttribute('aria-current', x === r); b.tabIndex = x === r ? 0 : -1; } turnTo(r.quad); paint();
      $('run-kind').textContent = `Session ${r.s.session} of ${D.sessions.length}, ${ARM[r.s.arm]}${r.s.offered.length > 1 ? ` of ${r.s.offered.length} readers` : ''}. Task ${r.n} of ${r.s.tasks.length}`; $('run-question').replaceChildren(...told(r.question)); $('run-page').textContent = r.page;
      $('run-verdict').replaceChildren(el('div', { class: 'own' }, el('dt', {}, 'Handed in'), el('dd', {}, r.status[0].toUpperCase() + r.status.slice(1))), el('div', { class: 'by-key ' + (r.right ? 'whole' : 'gap') }, el('dt', {}, changed(r) ? 'Final grade, changed by the review' : 'Final grade'), el('dd', {}, grade(r))));
      $('run-same').replaceChildren(...quads[r.quad].map(s => { const x = runs.find(y => y.s === s && y.ask === r.ask); return cell(x, { tabindex: 0, 'data-hint': null, 'aria-current': x === r ? 'true' : null, onclick: () => choose(x.id, { keep: '#run-same' }) }); }).map((b, i) => { b.prepend(el('span', { class: 'arm' }, ARM[quads[r.quad][i].arm])); return b; }));
      const ours = D.comments.filter(c => c.session === r.s.session && (c.task === r.n || (c.refused_commands && r.refused) || (!c.task && !c.refused_commands)));
      $('run-ours').replaceChildren(...ours.map(c => el('p', {}, el('strong', {}, 'Note from the study, not from the agent. '), c.comment))); $('run-ours').hidden = !ours.length;
      $('calls').replaceChildren(...steps(r).map(c => step(c, r))); $('result').replaceChildren(...result(r)); $('session').replaceChildren(...strip(r)); $('run-text').href = `${GUIDE}replays.md#session-${r.s.session}-${r.s.arm.replaceAll(' ', '-')}`;
      const run = $('run'); run.classList.remove('fresh'); void run.offsetWidth; run.classList.add('fresh'); if (keep) $('run').querySelector(`${keep} [aria-current=true]`).focus({ preventScroll: true }); if (address && !quiet) say(heard());
    }
    if (address) history.replaceState(null, '', '#' + id);
    if (move) $('run').scrollIntoView({ block: 'start', behavior: far || still.matches ? 'instant' : 'smooth' });
    return true;
  }
  routes.push({ has: id => byId.has(id), go: choose, start: () => $('run-question'), box: $('run') });
  choose(lost.id, { address: false });
};
