// everything that moves on the page. all counts, replies and commands come from benchmark/results.js, and every reply goes in as text
(() => {
  const shown = () => document.documentElement.classList.add('ready');
  const $ = id => document.getElementById(id), still = matchMedia('(prefers-reduced-motion: reduce)');
  const el = (tag, props = {}, ...inside) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) if (v === undefined || v === null || v === false) continue; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'class') e.className = v; else e.setAttribute(k, v === true ? '' : v); e.append(...inside.flat().filter(x => x !== null && x !== undefined && x !== false)); return e; };
  const num = n => n.toLocaleString('en-US'), many = (n, one, more = one + 's') => `${num(n)} ${n === 1 ? one : more}`;

  // ---- one toast, one way to copy
  let hush; const toast = text => { const t = $('toast'); t.textContent = text; t.classList.add('on'); clearTimeout(hush); hush = setTimeout(() => t.classList.remove('on'), 2600); };
  async function copy(pre) {
    const text = pre.textContent.replace(/\n$/, '');
    try { await navigator.clipboard.writeText(text); return toast('Copied. Paste it into your terminal'); } catch {}
    // without the clipboard of the browser: the old way, and when that is refused too, the text is left marked
    const area = el('textarea', { readonly: true, 'aria-hidden': 'true', class: 'aside' }); area.value = text; document.body.append(area); const back = document.activeElement; area.select();
    let done = false; try { done = document.execCommand('copy'); } catch {} area.remove(); back?.focus?.({ preventScroll: true });
    if (done) return toast('Copied. Paste it into your terminal');
    getSelection().selectAllChildren(pre); toast('Your browser didn’t allow copying. The text is selected, press Ctrl+C');
  }
  const dress = box => { if (box.querySelector('.copy')) return box; box.append(el('button', { class: 'copy', type: 'button', onclick: () => copy(box.querySelector('pre')) }, 'Copy')); return box; };
  const code = text => dress(el('div', { class: 'code' }, el('pre', { tabindex: 0 }, el('code', {}, text))));
  document.querySelectorAll('.code').forEach(dress);

  // ---- the eyes: they look at what is being pointed at, and blink when something new lies under the cover
  const mark = document.querySelector('.hero .mark'), pupils = mark.querySelector('.pupils');
  const look = (x, y) => { const r = mark.getBoundingClientRect(), dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height * .3), d = Math.hypot(dx, dy) || 1, near = Math.min(1, d / 260); pupils.style.transform = `translate(${(dx / d * 15 * near - 4).toFixed(1)}px, ${(dy / d * 13 * near + 4).toFixed(1)}px)`; };
  const blink = () => { mark.classList.remove('blink'); void mark.getBoundingClientRect(); mark.classList.add('blink'); };
  const lookAt = e => { if (!e) return; const r = e.getBoundingClientRect(); look(r.left + r.width / 2, r.top + r.height / 2); };
  if (matchMedia('(pointer: fine)').matches) { let due = 0; addEventListener('pointermove', e => { if (due || scrollY > innerHeight) return; due = requestAnimationFrame(() => { due = 0; look(e.clientX, e.clientY); }); }, { passive: true }); }

  const B = globalThis.PEEP_BENCHMARK;
  if (!B || B.schema !== 1) { $('try').hidden = true; $('gone').hidden = false; for (const id of ['index', 'case', 'sums']) $(id).hidden = true; document.querySelector('.again').hidden = true; return shown(); }
  const NAME = { peep: 'peep', defuddle: 'Defuddle' }, CLAIM = { sure: 'sure', unsure: 'not sure', 'not found': 'not found', 'no page': 'no page', usage: 'a wrong call' };
  const covers = new Map(), coverOf = c => covers.get(c.id) || covers.set(c.id, PEEP_COVER.cover(c)).get(c.id);
  const lower = s => s.replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase());

  // ---- the picture: the page under a card, and the card is cut open where peep printed something
  function sheet(c) {
    const v = coverOf(c), root = el('div', { class: 'sheet', lang: c.lang }); let win = null;
    for (const b of v.blocks) {
      const line = el('p', { class: `l l-${b.kind}${b.first ? ' l-names' : ''}` }, b.bits.map(x => x.missing ? el('span', { class: 'miss' }, x.text) : x.shown && !b.shown ? el('span', { class: 'cut' + (x.need ? ' need' : '') }, x.text) : x.need && x.shown ? el('mark', { class: 'need' }, x.text) : x.text));
      if (b.shown) { if (!win) root.append(win = el('div', { class: 'win' })); win.append(line); } else { win = null; root.append(line); }
    }
    return root;
  }
  // what happened, in one or two sentences. the only place where they are put together
  function told(c) {
    const e = c.peep.evidence, lost = c.expected.filter(x => e.missing.includes(x.id)), says = `Exit ${c.peep.exit}: ${{ sure: 'peep is sure.', unsure: 'peep isn’t sure, and says so.', 'not found': 'peep found nothing that fits.' }[c.peep.claim] || CLAIM[c.peep.claim] + '.'}`;
    const all = c.expected.length, holds = c.absent ? 'The page doesn’t say it.' : !lost.length ? 'Everything the answer needs is in the white lines.' : `It left out ${all === 1 ? 'what the answer needs' : `${lost.length === all ? `all ${all}` : `${lost.length} of ${all}`} things the answer needs`}: ${lost.map(x => lower(x.what)).join('; ')}.`;
    return { says, holds, lost, size: c.smaller ? `It printed ${num(c.peep.bytes)} bytes, and the whole main text is ${num(c.defuddle.bytes)}.` : '' };
  }

  // moves a page under its card until the part that matters shows: first what is missing, when asked for that, or what the answer needs
  function slide(box, room) { const first = box === page.card ? ['.miss', '.need', '.win'] : ['.need', '.miss', '.win'], key = first.map(q => box.querySelector(q)).find(Boolean), hole = key?.closest('.win') || key; box.scrollTop = hole ? hole.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - room : 0; return hole; }

  // ---- the first screen: three questions, one that went well, one that cost something, one without an answer
  const pick = (wanted, fits) => B.cases.find(c => c.id === wanted && fits(c)) || B.cases.find(c => !c.invalid && fits(c));
  const three = [pick('second-shop', c => c.smaller?.reader === 'peep' && c.peep.claim === 'sure'), pick('ferry-bicycle', c => c.peep.claim === 'sure' && c.peep.evidence.status === 'part') || pick('', c => c.peep.evidence.missing.length > 0), pick('keynote-2027', c => c.absent && c.peep.claim === 'not found') || pick('', c => c.absent)].filter((c, i, all) => c && all.indexOf(c) === i);
  const sheets = $('sheets'); sheets.replaceChildren(); let asked = null;
  const asks = three.map(c => { const s = el('div', { class: 'under', inert: true }, sheet(c)); sheets.append(s); return { c, s, b: el('button', { type: 'button', role: 'radio', 'aria-checked': 'false', tabindex: -1, onclick: () => ask(c.id) }, c.question) }; });
  $('asks').append(...asks.map(a => a.b));
  function ask(id, first) {
    if (asked === id) return; asked = id; lift(false);
    for (const a of asks) { const on = a.c.id === id; a.b.setAttribute('aria-checked', on); a.b.tabIndex = on ? 0 : -1; a.s.inert = !on; a.s.classList.toggle('on', on); }
    const a = asks.find(a => a.c.id === id), t = told(a.c);
    $('told').replaceChildren(el('span', {}, el('strong', {}, t.says), ' ', t.holds, ' ', t.size, t.size ? ' ' : '', el('a', { href: '#' + id }, 'See both replies')));
    $('hero-code').querySelector('code').textContent = [...B.readers.peep.install, a.c.rerun.peep].join('\n');
    $('k-miss').classList.toggle('off', !t.lost.length);
    // on a narrow screen the page slides under the card until the opening is in view
    const hole = slide(a.s, 90);
    if (!first) { blink(); lookAt(hole || a.b); }
  }
  function lift(up) { $('lift').setAttribute('aria-pressed', up); $('lift').textContent = up ? 'Put the cover back' : 'Lift the cover'; sheets.classList.toggle('up', up); }
  $('lift').addEventListener('click', () => lift(!sheets.classList.contains('up')));
  arrows($('asks'), () => asks.map(a => a.b), b => b.click());

  // arrow keys inside one group, the same everywhere
  function arrows(box, all, then) {
    box.addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return; const list = all(), at = list.indexOf(document.activeElement), to = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: list.length - 1 }[e.key];
      if (to === undefined || at < 0) return; e.preventDefault(); const b = list[(to + list.length) % list.length]; b.focus(); then(b);
    });
  }

  // ---- the examples: what the record says as a whole
  const T = B.totals, P = T.peep, D = T.defuddle, both = T.bothFull;
  $('invented').textContent = `${B.invented} There are ${many(T.cases, 'question')}, and the misses are listed like the rest.`;
  $('sums').append(...[
    el('table', {}, el('caption', {}, `Evidence in the reply, for the ${many(T.answerable, 'question')} that the pages answer`),
      el('thead', {}, el('tr', {}, el('td'), ...['all of it', 'some', 'none'].map(h => el('th', { scope: 'col' }, h)))),
      el('tbody', {}, ...[['peep', P], ['defuddle', D]].map(([k, r]) => el('tr', {}, el('th', { scope: 'row' }, NAME[k]), ...[r.full, r.part, r.none].map(n => el('td', {}, num(n))))))),
    D.full > P.full ? el('p', {}, el('strong', {}, 'Defuddle had all of the evidence more often.'), ' That is what printing the whole main part buys you.') : null,
    el('p', {}, `When both replies had all of it, ${many(both.cases, 'time')}, peep printed ${num(both.peepBytes)} bytes and Defuddle ${num(both.defuddleBytes)}. Only there does size count as a gain.`),
    el('p', {}, `peep said it was sure ${many(P.sureAndFull + P.sureNotFull + P.sureOnAbsent, 'time')}. ${P.sureNotFull ? `In ${num(P.sureNotFull)} of those something was missing.` : 'Nothing was missing in those.'}${T.absent ? ` It was sure about ${num(P.sureOnAbsent)} of the ${num(T.absent)} facts that the pages don’t have.` : ''}`)].filter(Boolean));
  const seen = n => el('p', { class: 'seen' }, `${num(n)} of ${num(T.cases)} in the examples`), exits = $('exits').children;
  [P.sureAndFull + P.sureNotFull + P.sureOnAbsent, P.unsure, P.notFound].forEach((n, i) => exits[i].lastElementChild.append(seen(n)));
  const trap = pick('ferry-bicycle', c => c.peep.claim === 'sure' && c.peep.evidence.missing.length > 0);
  if (trap) $('wrong').append(` Asked “${trap.question}” it was sure, and left out ${many(trap.peep.evidence.missing.length, 'thing')} the answer needs. `, el('a', { href: '#' + trap.id }, 'Look at that case'), '.');

  // ---- the list of cases: every one a small card with its openings
  function small(c) {
    const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), rows = [];
    for (const b of coverOf(c).blocks) { const n = Math.max(1, Math.ceil(b.text.length / 62)); for (let i = 0; i < n; i++) { const from = b.from + i * b.text.length / n, to = b.from + (i + 1) * b.text.length / n, here = b.bits.filter(x => x.from < to && x.from + x.text.length > from); rows.push({ kind: here.some(x => x.missing) ? 'm' : here.some(x => x.shown) ? 's' : 'c', wide: b.kind === 'head' ? .45 : i === n - 1 ? Math.max(.3, (b.text.length / 62) % 1 || 1) : 1 }); } }
    const pitch = Math.min(3.4, 46 / rows.length); svg.setAttribute('viewBox', '0 0 40 52'); svg.setAttribute('aria-hidden', 'true');
    rows.forEach((r, i) => { const x = document.createElementNS(NS, 'rect'), strong = r.kind !== 'c', h = strong ? Math.max(pitch, 1.7) : pitch * .5; for (const [k, v] of Object.entries({ class: r.kind, x: strong ? 3 : 4, y: (3 + i * pitch).toFixed(2), width: ((strong ? 34 : 32) * (strong ? 1 : r.wide)).toFixed(1), height: h.toFixed(2) })) x.setAttribute(k, v); r.kind === 'c' ? svg.prepend(x) : svg.append(x); });
    return svg;
  }
  const groups = [['peep had all of the evidence', c => c.peep.evidence.status === 'full'], ['peep had some of it', c => c.peep.evidence.status === 'part'], ['peep had none of it', c => c.peep.evidence.status === 'none'], ['The page doesn’t say it', c => c.absent]].map(([name, fits]) => [name, B.cases.filter(c => !c.invalid && fits(c))]);
  groups.push(['Faulty question, counted for neither', B.cases.filter(c => c.invalid)]);
  const order = groups.flatMap(g => g[1]), tiles = new Map(order.map(c => [c.id, el('button', { type: 'button', class: 'tile', tabindex: -1, 'aria-label': c.label, onclick: () => choose(c.id) }, small(c), el('span', {}, c.label))]));
  $('index').append(...groups.filter(g => g[1].length).map(([name, list]) => el('div', { class: 'set' }, el('h3', {}, name, ' ', el('b', {}, num(list.length))), el('div', { class: 'tiles' }, list.map(c => tiles.get(c.id))))));
  arrows($('index'), () => [...tiles.values()], b => b.click());

  // ---- one case. the names of the two readers stay hidden until somebody guesses or asks for them
  const known = new Map(); let always = false, at = null, told_at = 0, score = [0, 0];
  const sides = c => { let h = 0; for (const x of c.id) h = (h * 31 + x.charCodeAt(0)) >>> 0; return (h >>> 3) % 2 ? ['peep', 'defuddle'] : ['defuddle', 'peep']; };
  const open = c => always || known.has(c.id);
  const parts = {};
  function pane(letter) {
    const pre = el('pre', { tabindex: 0 }), more = el('button', { type: 'button', class: 'more' }), box = el('div', { class: 'long' }, pre), name = el('h4', {}), what = el('p', {}), root = el('section', { class: 'pane', 'aria-label': 'Reply ' + letter }, el('header', {}, name, what), box, more);
    more.addEventListener('click', () => { const up = box.classList.toggle('whole'); box.style.maxHeight = up ? pre.offsetHeight + 'px' : ''; more.textContent = up ? 'Show less' : more.dataset.all; if (!up && root.getBoundingClientRect().top < 0) root.scrollIntoView({ block: 'start' }); });
    return { letter, root, pre, more, box, name, what };
  }
  const page = { frame: el('div', { class: 'frame' }), card: el('div', { class: 'card' }), name: el('h4', {}, 'The page'), what: el('p', {}), swap: el('button', { type: 'button', class: 'button quiet small', 'aria-pressed': 'false' }, 'Lay peep’s cover over it') };
  page.root = el('section', { class: 'pane page', 'aria-label': 'The page' }, el('header', {}, page.name, page.what, page.swap), el('div', { class: 'both' }, page.frame, page.card));
  page.swap.addEventListener('click', () => laid(!page.root.classList.contains('laid')));
  function laid(on) { page.root.classList.toggle('laid', on); page.swap.setAttribute('aria-pressed', on); page.swap.textContent = on ? 'Show the page' : 'Lay peep’s cover over it'; page.frame.inert = on; page.card.inert = !on; if (on) slide(page.card, 60); }
  const A = pane('A'), Z = pane('B'); $('panes').append(page.root, A.root, Z.root);
  const measure = () => { for (const p of [A, Z]) { if (p.box.classList.contains('whole')) { p.box.style.maxHeight = p.pre.offsetHeight + 'px'; continue; } const over = p.pre.offsetHeight > p.box.clientHeight + 4; p.box.classList.toggle('over', over); p.more.classList.toggle('off', !over); } };
  new ResizeObserver(measure).observe($('panes'));

  // a new frame for each page, so that the way back in the browser isn't filled with them. a link inside that leads away is answered with the page again
  function framed(c) { const f = el('iframe', { sandbox: '', referrerpolicy: 'no-referrer', title: `The page: ${c.page.title}`, src: '../' + c.page.path }); let n = 0; f.addEventListener('load', () => { if (n++) framed(c); else f.classList.add('on'); }); page.frame.replaceChildren(f); }

  function choose(id, { move = false, address = true } = {}) {
    const c = B.cases.find(c => c.id === id); if (!c) return false;
    if (at !== c) {
      at = c; for (const [k, b] of tiles) { b.setAttribute('aria-current', k === id); b.tabIndex = k === id ? 0 : -1; }
      $('kind').textContent = c.label; $('question').textContent = c.question; $('note').textContent = c.invalid ? `This question is faulty and counts for neither: ${c.invalid.why}` : `What is hard here: ${lower(c.note)}`;
      page.what.replaceChildren(el('a', { href: '../' + c.page.path, target: '_blank', rel: 'noopener' }, 'Open it'), `, ${num(c.page.bytes)} bytes of HTML`); framed(c); page.card.replaceChildren(sheet(c)); laid(false);
      const [a, b] = sides(c); parts.a = { ...A, reader: a }; parts.b = { ...Z, reader: b };
      for (const { box } of [A, Z]) { box.style.transition = 'none'; box.classList.remove('whole'); box.style.maxHeight = ''; void box.offsetHeight; box.style.transition = ''; }
      show(); const kase = $('case'); kase.classList.remove('fresh'); void kase.offsetWidth; kase.classList.add('fresh');
    }
    if (address) history.replaceState(null, '', '#' + id);
    if (move) $('case').scrollIntoView({ block: 'start', behavior: still.matches ? 'auto' : 'smooth' });
    return true;
  }
  const said = o => [o.stdout, o.stderr].filter(Boolean).join(o.stdout && !o.stdout.endsWith('\n') ? '\n' : '');
  function show() {
    const c = at, on = open(c); $('case').classList.toggle('open', on);
    for (const p of [parts.a, parts.b]) {
      const o = c[p.reader], text = said(o);
      p.name.textContent = on ? NAME[p.reader] : 'Reply ' + p.letter; p.what.textContent = `${on ? (p.reader === 'peep' ? 'Got the page and the question. ' : 'Got only the page. ') : ''}${num(o.bytes)} bytes printed`;
      p.pre.replaceChildren(...(on ? PEEP_COVER.marked(text, c.expected, [...o.evidence.found, ...o.evidence.nameless]) : [{ text }]).map(x => x.need ? el('mark', { class: 'need' }, x.text) : x.text));
      p.more.dataset.all = `Show all ${num(o.bytes)} bytes`; if (!p.box.classList.contains('whole')) p.more.textContent = p.more.dataset.all;
    }
    page.swap.classList.toggle('off', !on); page.swap.disabled = !on; measure();
    // the guess
    const g = $('guess'), was = known.get(c.id), next = order[(order.indexOf(c) + 1) % order.length], hidden = always ? 'Ask me again' : 'Always show the names';
    const other = el('button', { type: 'button', class: 'button quiet', onclick: () => { always = !always; if (!always) known.delete(c.id); show(); g.querySelector('button').focus({ preventScroll: true }); } }, hidden), go = el('button', { type: 'button', class: 'button', onclick: () => { if (performance.now() - told_at < 300) return; choose(next.id); $('question').focus({ preventScroll: true }); if ($('case').getBoundingClientRect().top < 0) $('case').scrollIntoView({ block: 'start' }); } }, 'Next case');
    if (!on) { const say = p => el('button', { type: 'button', class: 'button', onclick: () => { const right = p.reader === 'peep'; score[0] += right; score[1]++; reveal(right); } }, `${p.letter} is peep`); g.replaceChildren(el('p', {}, el('strong', {}, 'Which one is peep? '), 'One reader was given the question. The other got only the page.'), el('div', {}, say(parts.a), say(parts.b), el('button', { type: 'button', class: 'button quiet', onclick: () => reveal(null) }, 'Just tell me'), other)); }
    else { const p = parts.a.reader === 'peep' ? 'A' : 'B', right = was?.right; g.replaceChildren(el('p', { role: 'status' }, el('strong', {}, right === true ? `Right, ${p} is peep. ` : right === false ? `No, ${p} is peep. ` : `${p} is peep. `), score[1] > 1 && was && right !== null ? `You have spotted it ${score[0]} of ${score[1]} times.` : `The other one is Defuddle. It gets no question and prints the whole main part.`), el('div', {}, go, other)); }
    proof(c, on);
  }
  // the button that had the focus is gone then, so it moves on. a second press that was still meant for the guess does nothing
  function reveal(right) { told_at = performance.now(); known.set(at.id, { right }); show(); $('guess').querySelector('button').focus({ preventScroll: true }); }

  // evidence, claim and size are three things, and no mark is made of them together
  function proof(c, on) {
    const cols = [parts.a, parts.b], cell = (text, kind) => el('td', { class: on ? kind : 'veiled' }, on ? text : '?');
    const has = (o, id) => o.evidence.found.includes(id) ? ['In it', 'yes'] : o.evidence.nameless.includes(id) ? ['The words are, the name isn’t', 'no'] : ['Missing', 'no'];
    const claim = r => r === 'peep' ? [`Exit ${c.peep.exit}, ${CLAIM[c.peep.claim]}`, ''] : ['Nothing. It isn’t asked', ''];
    const table = el('table', {}, el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, c.absent ? 'The page doesn’t have this fact' : 'What the answer needs'), cols.map(p => el('th', { scope: 'col' }, on ? NAME[p.reader] : p.letter)))),
      el('tbody', {}, c.expected.map(e => el('tr', {}, el('th', { scope: 'row' }, e.what, el('q', { lang: c.lang }, e.words)), cols.map(p => cell(...has(c[p.reader], e.id))))),
        c.absent ? el('tr', {}, el('th', { scope: 'row' }, 'There is nothing to find, so neither gets a mark.'), cols.map(() => el('td', {}, ''))) : null,
        el('tr', { class: 'apart' }, el('th', { scope: 'row' }, 'What the reader says about it'), cols.map(p => cell(...claim(p.reader)))),
        el('tr', {}, el('th', { scope: 'row' }, 'Bytes printed, notes included'), cols.map(p => el('td', {}, num(c[p.reader].bytes))))));
    const size = c.smaller ? `Both have everything here, so size counts: ${NAME[c.smaller.reader]}’s reply is ${num(c.smaller.bytes)} bytes smaller.` : c.absent ? 'Compare what you would have to read to notice that the fact isn’t there.' : 'One of them lacks something, so a smaller reply is no gain here.';
    $('proof').replaceChildren(el('div', {}, el('h4', { class: 'sr' }, 'Evidence, claim and size'), table, el('p', { class: 'size' + (on ? '' : ' veiled') }, on ? size : 'Guess first, or ask for the names, and the marks appear.')),
      el('div', { class: 'rerun' }, el('h4', {}, 'Run this case'), code(c.rerun.both), el('p', {}, 'From the repository. It prints both replies and compares them with the recorded ones. It needs Defuddle, ', el('a', { href: '#run-all' }, 'installed once'), '. peep alone needs nothing more:'), code(c.rerun.peep)));
  }

  // ---- all of them, and what they don't show
  $('run-all').append(
    el('p', {}, `peep alone. ${B.readers.peep.needs}.`), code([...B.readers.peep.install, B.commands.only].join('\n')),
    el('p', {}, `Both readers. Defuddle ${B.readers.defuddle.version} needs ${B.readers.defuddle.needs}, and goes into a folder beside the repository.`), code([...B.readers.defuddle.install, B.commands.all].join('\n')),
    el('p', {}, 'Work out all the marks again from the recorded replies, without running a reader.'), code(B.commands.check),
    el('p', { class: 'fine' }, `Recorded with peep ${B.readers.peep.version}, Bun ${B.recorded.bun} and Node ${B.recorded.node} on ${B.recorded.system}. `, el('a', { href: 'https://github.com/thatmike1/peep/tree/HEAD/benchmark' }, 'Pages, replies and runner')));
  $('scope').append(...B.scope.map(s => el('li', {}, s))); $('rule').append(...B.rule.map(s => el('li', {}, s)));

  // ---- where the address points
  const known_ids = new Set(B.cases.map(c => c.id)), asks_for = () => decodeURIComponent(location.hash.slice(1));
  addEventListener('hashchange', () => { if (known_ids.has(asks_for())) choose(asks_for(), { move: true }); });
  document.addEventListener('click', e => { const a = e.target.closest?.('a[href^="#"]'), id = a?.getAttribute('href').slice(1); if (!known_ids.has(id)) return; e.preventDefault(); history.pushState(null, '', '#' + id); choose(id, { move: true }); $('question').focus({ preventScroll: true }); });
  ask(three[0].id, true); const wanted = asks_for(); choose(known_ids.has(wanted) ? wanted : three[0].id, { address: false, move: false }); if (known_ids.has(wanted)) requestAnimationFrame(() => $('case').scrollIntoView({ block: 'start' }));
  measure(); shown();
})();
