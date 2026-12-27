// everything that moves on the page. the first screen stands in index.html and needs only the first half of this, which runs before the records have come.
// in the closed parts all counts, replies and commands come from benchmark/results.js, and every reply goes in as text
(() => {
  // a part shows as a whole. only from the frame after that on does a change take its time, or buttons and labels would come in behind the rest
  const shown = () => { const c = document.documentElement.classList; c.remove('wait'); requestAnimationFrame(() => requestAnimationFrame(() => c.add('live'))); };
  const $ = id => document.getElementById(id), still = matchMedia('(prefers-reduced-motion: reduce)');
  const el = (tag, props = {}, ...inside) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) if (v === undefined || v === null || v === false) continue; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'class') e.className = v; else e.setAttribute(k, v === true ? '' : v); e.append(...inside.flat().filter(x => x !== null && x !== undefined && x !== false)); return e; };
  const num = n => n.toLocaleString('en-US'), many = (n, one, more = one + 's') => `${num(n)} ${n === 1 ? one : more}`;

  // ---- one toast, one way to copy
  let hush; const toast = text => { const t = $('toast'); t.textContent = text; t.classList.add('on'); clearTimeout(hush); hush = setTimeout(() => t.classList.remove('on'), 2600); };
  const copied = pre => { toast('Copied. Paste it into your terminal'); if (pre.closest('.hero')) shut('wink'); };
  async function copy(pre) {
    const text = pre.textContent.replace(/\n$/, '');
    try { await navigator.clipboard.writeText(text); return copied(pre); } catch {}
    // without the clipboard of the browser: the old way, and when that is refused too, the text is left marked
    const area = el('textarea', { readonly: true, 'aria-hidden': 'true', class: 'aside' }); area.value = text; document.body.append(area); const back = document.activeElement; area.select();
    let done = false; try { done = document.execCommand('copy'); } catch {} area.remove(); back?.focus?.({ preventScroll: true });
    if (done) return copied(pre);
    getSelection().selectAllChildren(pre); toast('Your browser didn’t allow copying. The text is selected, press Ctrl+C');
  }
  const dress = box => { let b = box.querySelector('.copy'); if (!b) box.append(b = el('button', { class: 'copy', type: 'button' }, 'Copy')); b.addEventListener('click', () => copy(box.querySelector('pre'))); return box; };
  const code = text => dress(el('div', { class: 'code' }, el('pre', { tabindex: 0 }, el('code', {}, flags(text)))));
  // where a line wraps, a flag stays in one piece and an address breaks behind a slash. the text stays the same, letter for letter
  const flags = text => text.split(/(--[a-z-]+)/).flatMap((t, i) => i % 2 ? el('span', { class: 'flag' }, t) : t.split(/(?<=[^/]\/)(?=[^/])/).flatMap((s, n) => n ? [el('wbr'), s] : s));
  document.querySelectorAll('.code').forEach(dress); for (const e of document.querySelectorAll('.code code, .out')) for (const t of [...e.childNodes]) if (t.nodeType === 3) t.replaceWith(...flags(t.data));
  document.documentElement.classList.add('ready');

  // ---- the eyes: they look at what is being pointed at, and blink when the cover comes back
  // at rest they look up and to the right, as they were drawn. both move by the same amount, and never so far that a pupil leaves its eye
  const mark = document.querySelector('.hero .mark'), pupils = $('pupils'), follows = matchMedia('(pointer: fine)').matches; let steps = [], held = 0;
  const aim = (x, y) => { pupils.style.transform = x === undefined || still.matches ? '' : `translate(${(x * 15 - 14.5).toFixed(1)}px, ${(y * 9.5 + 8.5).toFixed(1)}px)`; };
  const look = (x, y) => { const r = mark.getBoundingClientRect(), dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height * .22), far = Math.max(260, Math.hypot(dx, dy)); aim(dx / far, dy / far); };
  const lookAt = e => { const r = e?.getBoundingClientRect(); if (r) look(r.left + r.width / 2, r.top + r.height / 2); };
  // a blink, or a wink with one eye. one that is under way comes to its end, so that quick clicks don't make them flicker
  const shut = how => { if (still.matches || mark.querySelector('.lids + .lids').getAnimations().length) return; mark.classList.remove('blink', 'wink'); void mark.getBoundingClientRect(); mark.classList.add(how); };
  // a few looks, each after its time. the next ones end them, and so does the pointer once they had their moment
  const glance = (hold, ...list) => { steps.forEach(clearTimeout); held = performance.now() + hold; steps = still.matches ? [] : list.map(([after, what]) => setTimeout(what, after)); };
  if (follows) { let due = 0; addEventListener('pointermove', e => { if (due || scrollY > innerHeight || performance.now() < held) return; due = requestAnimationFrame(() => { due = 0; glance(0); look(e.clientX, e.clientY); }); }, { passive: true }); document.documentElement.addEventListener('pointerleave', () => { if (performance.now() > held) { glance(0); aim(); } }); }

  // what a listener hears after something changed. one place, so that nothing is said twice
  const say = text => { $('say').textContent = ''; requestAnimationFrame(() => { $('say').textContent = text; }); };

  // ---- the parts below the first screen are closed until somebody wants them. an address that lies in one opens it: a part, a case of the examples, or an
  // answer of the study. whoever opens one by hand gets its address too, but no step more on the way back
  const routes = [], wanted = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch { return ''; } }, way_to = id => routes.find(r => r.has(id)), opened = new Map();
  const open_up = e => { for (let d = e?.closest('details'); d; d = d.parentElement.closest('details')) if (!d.open) { d.open = true; opened.get(d)?.(); } };
  function visit(id, more) { const r = way_to(id), e = r ? r.box : id && $(id); if (!e) return; const far = e.closest('details')?.open === false; open_up(e); if (r) r.go(id, { ...more, far }); else e.scrollIntoView({ block: 'start', behavior: 'instant' }); return r; }
  addEventListener('hashchange', () => visit(wanted(), { move: true }));
  document.addEventListener('click', e => { const a = e.target.closest?.('a[href^="#"]'), id = a?.getAttribute('href').slice(1); if (!id || e.ctrlKey || e.metaKey || e.shiftKey || !way_to(id) && !$(id)) return; e.preventDefault(); if (id !== wanted()) history.pushState(null, '', '#' + id); const r = visit(id, { move: true }), to = r ? r.start() : $(id).closest('details')?.querySelector('summary'); to?.focus({ preventScroll: true }); });
  for (const d of document.querySelectorAll('.part > details')) { d.addEventListener('toggle', () => { if (d.open) opened.get(d)?.(); });
    d.querySelector('summary').addEventListener('click', () => { if (!d.open) history.replaceState(null, '', '#' + d.querySelector('.in').id); else if (d.contains(way_to(wanted())?.box ?? $(wanted()))) history.replaceState(null, '', location.pathname + location.search); }); }
  const arrive = () => { const id = wanted(), r = visit(id, { address: false }); if (r) requestAnimationFrame(() => r.box.scrollIntoView({ block: 'start', behavior: 'instant' })); shown(); };

  // ---- a hint beside what is pointed at or has the focus. it repeats what stands elsewhere too, so a finger misses nothing
  const hint = el('div', { class: 'hint', 'aria-hidden': 'true' }); document.body.append(hint); let on_it = null, soon, last_hint = 0, stood = 0, by_key = false, missed = false;
  const unpoint = () => { clearTimeout(soon); on_it = null; by_key = false; hint.classList.remove('on'); last_hint = performance.now(); };
  const point = (e, wait) => { clearTimeout(soon); if (e === on_it) return; if (!e) { soon = setTimeout(unpoint, 60); return; }
    soon = setTimeout(() => { on_it = e; hint.textContent = e.dataset.hint; const r = e.getBoundingClientRect(), w = hint.offsetWidth, h = hint.offsetHeight, above = r.top > h + 14; hint.style.left = Math.max(8, Math.min(document.documentElement.clientWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px'; hint.style.top = (above ? r.top - h - 8 : r.bottom + 8) + 'px'; stood = scrollY; hint.classList.add('on'); }, wait && !on_it && performance.now() - last_hint > 300 ? 200 : 0); };
  const hover = e => { if (e.pointerType === 'mouse' && !hint.contains(e.target)) point(e.target.closest?.('[data-hint]') ?? null, true); else if (hint.contains(e.target)) clearTimeout(soon); };
  // when the page changes under a mouse that lies still, the browser says pointerover too, but no pointermove. so what the focus points at stays until the mouse really moves
  document.addEventListener('pointerover', e => { missed = by_key && e.pointerType === 'mouse'; if (!missed) hover(e); }); document.addEventListener('pointermove', e => { if (missed) { missed = by_key = false; hover(e); } }, { passive: true });
  // a focus can scroll the page to its cell, and the event for that comes before the new hint or after it. so the old hint goes first, and only a page that moved on since the new one came takes that away
  document.addEventListener('focusin', e => { const to = e.target.matches(':focus-visible[data-hint]') ? e.target : null; if (to && to !== on_it) unpoint(); by_key = !!to; point(to); }); addEventListener('scroll', () => { if (on_it && scrollY !== stood) unpoint(); }, { passive: true }); document.addEventListener('keydown', e => { if (e.key === 'Escape') { missed = false; unpoint(); } });

  // ---- the first screen: one page under a cover that is open where peep printed something. taken off, it shows all of the page, and the place grows with it
  const sheets = $('sheets'), leaf = sheets.querySelector('.sheet'), need = leaf.querySelector('.need');
  // the moment in which the edge of the cover has come a part of its way, by the curve --out of the styles
  const passes = way => { const at = (s, a, b) => 3 * (1 - s) ** 2 * s * a + 3 * (1 - s) * s * s * b + s ** 3; let low = 0, high = 1; for (let i = 0; i < 12; i++) { const s = (low + high) / 2; if (at(s, .8, 1) < way) low = s; else high = s; } return at(low, .2, .2); };
  function lift(up) {
    const top = leaf.getBoundingClientRect().top, high = leaf.firstElementChild.offsetHeight + leaf.lastElementChild.scrollHeight, lines = [...leaf.querySelectorAll('.l')].map(e => [e, e.getBoundingClientRect()]); for (const [e, l] of lines) { const above = ((l.top + l.bottom) / 2 - top) / high; e.style.setProperty('--edge', passes(Math.min(1, Math.max(0, up ? 1 - above : above))).toFixed(3)); }
    $('lift').setAttribute('aria-pressed', up); $('lift').textContent = up ? 'Hide the rest' : 'Show the whole page'; sheets.classList.toggle('up', up); leaf.setAttribute('aria-label', up ? 'The page, all of it' : 'The page. Lines that peep didn’t print are hidden');
    // the eyes go down the page while it is laid open. they close when the cover does, and open on what is still to be seen
    if (up) glance(1100, [0, () => aim(.5, -.2)], [200, () => aim(.55, .3)], [420, () => aim(.5, .8)], ...follows ? [] : [[1700, () => aim()]]); else glance(900, [0, () => shut('blink')], [120, () => lookAt(need)], ...follows ? [] : [[1700, () => aim()]]);
  }
  $('lift').addEventListener('click', () => lift(!sheets.classList.contains('up')));
  // once, when there was time to arrive: the eyes drop to the answer, and a blink later they are back, if the first screen is still what is being looked at. whoever moves the pointer or lifts the cover before that has them already
  const greet = () => scrollY < innerHeight / 3 && document.visibilityState === 'visible'; glance(0, [1500, () => greet() && lookAt(need)], [2700, () => greet() && shut('blink')], [2820, () => aim()]);

  // ---- the closed parts, once the records are there. they are filled at once and not only when one is opened
  addEventListener('load', shown); // whatever happens to them, nobody waits for more than the files
  addEventListener('DOMContentLoaded', () => {
  globalThis.PEEP_SESSIONS?.({ $, el, num, many, say, arrows, flags, still, routes });

  const B = globalThis.PEEP_BENCHMARK;
  if (!B || B.schema !== 1 || !globalThis.PEEP_COVER) { $('gone').hidden = false; $('by-hand').classList.remove('plain'); for (const id of ['index', 'case', 'sums']) $(id).hidden = true; document.querySelector('.again').hidden = true; return arrive(); }
  const NAME = { peep: 'peep', defuddle: 'Defuddle' }, ESTIMATE = { sure: 'likely match', unsure: 'not sure', 'not found': 'not found', 'no page': 'no page', usage: 'a wrong call' };
  const covers = new Map(), coverOf = c => covers.get(c.id) || covers.set(c.id, PEEP_COVER.cover(c)).get(c.id);
  const lower = s => s.replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase());

  // ---- the picture: the page under a card, and the card is cut open where peep printed something
  function sheet(c) {
    const v = coverOf(c), root = el('div', { class: 'sheet', lang: c.lang }), spoken = s => el('span', { class: 'sr', lang: 'en' }, s + ': '); let win = null, covered = false;
    let wins = 0; for (const b of v.blocks) {
      const line = el('p', { class: `l l-${b.kind}${b.first ? ' l-names' : ''}` }, b.bits.map(x => x.missing ? el('span', { class: 'miss' }, spoken('Needed, but not printed'), x.text) : x.shown && !b.shown ? el('span', { class: 'cut' + (x.need ? ' need' : '') }, spoken('Printed'), x.text) : x.need && x.shown ? el('mark', { class: 'need' }, x.text) : x.text));
      if (b.shown) { if (!win) { root.append(win = el('div', { class: 'win', style: `--i: ${wins++}` })); line.prepend(spoken('Printed by peep')); } win.append(line); covered = false; } else { if (!covered) line.prepend(spoken('Not printed')); covered = true; win = null; root.append(line); }
    }
    return root;
  }
  // two judgments that are easy to mix up, side by side before every reply: what the reader itself tells an agent, and what the key of the example
  // says, which no reader ever sees. nothing of this is printed by a command, so it never goes into a reply
  function key(c, o) {
    const all = c.expected.length, found = o.evidence.found.length;
    if (c.invalid) return { word: 'Faulty question', count: '', kind: 'open' }; if (c.absent) return { word: 'Not on the page', count: '', kind: 'open' };
    return { word: found === all ? 'Complete' : found ? 'Incomplete' : o.evidence.nameless.length ? 'Names missing' : 'Nothing of it', count: `${found} of ${all}`, kind: found === all ? 'whole' : 'gap' };
  }
  function verdict(c, reader, hidden) {
    const k = key(c, c[reader]), own = hidden ? ['Its own estimate', 'Hidden for now'] : reader === 'peep' ? ['peep’s estimate', `Exit ${c.peep.exit}, ${ESTIMATE[c.peep.claim]}`] : [`${NAME[reader]}’s estimate`, 'It gives none'];
    return [el('div', { class: 'own' + (hidden ? ' hidden' : '') }, el('dt', {}, own[0]), el('dd', {}, own[1])), el('div', { class: 'by-key ' + k.kind }, el('dt', {}, 'Answer key' + (k.count && ', ' + k.count)), el('dd', {}, k.word))];
  }
  const aloud = parts => parts.map(p => [...p.children].map(x => x.textContent).join(': ')).join('. ') + '. ';
  const whole = c => `bun peep.js --file ${c.page.path} --text`;
  // a question in another language has an English one beside it. that stands in the page, for whoever has no script, and is taken from there
  const english = c => document.querySelector(`[data-english="${c.id}"]`)?.textContent ?? '';

  // moves the page under its card until what the answer needs shows, or what is missing, or the first opening
  function slide(box, room) { const key = ['.need', '.miss', '.win'].map(q => box.querySelector(q)).find(Boolean), hole = key?.closest('.win') || key; box.scrollTop = hole ? hole.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - room : 0; }
  const pick = (wanted, fits) => B.cases.find(c => c.id === wanted && fits(c)) || B.cases.find(c => !c.invalid && fits(c));

  // arrow keys inside one group, the same everywhere. in a grid, up and down go by whole rows
  function arrows(box, all, then, across = 1) {
    box.addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return; const list = all(), at = list.indexOf(document.activeElement), to = { ArrowRight: at + 1, ArrowDown: at + across, ArrowLeft: at - 1, ArrowUp: at - across, Home: 0, End: list.length - 1 }[e.key];
      if (to === undefined || at < 0) return; e.preventDefault(); const b = list[(to + list.length) % list.length]; b.focus(); then(b);
    });
  }

  // ---- the examples: what the record says as a whole
  const T = B.totals, P = T.peep, D = T.defuddle, both = T.bothFull;
  $('invented').textContent = `${B.invented} The replies to the ${many(T.cases, 'question')} were recorded with one version of peep, ${B.readers.peep.version}. Yours may print something else. Run them again to see where.`;
  $('sums').append(...[
    el('table', {}, el('caption', {}, `Evidence in the reply, for the ${many(T.answerable, 'question')} that the pages answer`),
      el('thead', {}, el('tr', {}, el('td'), ...['all of it', 'some', 'none'].map(h => el('th', { scope: 'col' }, h)))),
      el('tbody', {}, ...[['peep', P], ['defuddle', D]].map(([k, r]) => el('tr', {}, el('th', { scope: 'row' }, NAME[k]), ...[r.full, r.part, r.none].map(n => el('td', {}, num(n))))))),
    D.full > P.full ? el('p', {}, el('strong', {}, 'Defuddle had all of the evidence more often.'), ' That’s the benefit of printing the whole main text.') : null,
    el('p', {}, `In the ${many(both.cases, 'case')} where both replies had all of it, peep printed ${num(both.peepBytes)} bytes and Defuddle ${num(both.defuddleBytes)}. A smaller reply only counts as a gain there.`),
    el('p', {}, `peep ended with exit 0, its own “likely match”, ${many(P.sureAndFull + P.sureNotFull + P.sureOnAbsent, 'time')}. ${P.sureNotFull ? `In ${num(P.sureNotFull)} of those something was missing.` : 'Nothing was missing in those.'}${T.absent ? ` Of the ${many(T.absent, 'question')} that the pages don’t answer, ${num(P.sureOnAbsent)} got exit 0.` : ''}`)].filter(Boolean));
  const seen = n => el('p', { class: 'seen' }, `${num(n)} of ${num(T.cases)} in the examples`), exits = $('exits').children;
  [P.sureAndFull + P.sureNotFull + P.sureOnAbsent, P.unsure, P.notFound].forEach((n, i) => exits[i].lastElementChild.append(seen(n)));
  const trap = pick('komora-student', c => c.peep.claim === 'sure' && c.peep.evidence.missing.length > 0);
  if (trap) {
    const lost = trap.expected.filter(e => trap.peep.evidence.missing.includes(e.id)).map(e => lower(e.what)).join(', '), en = english(trap);
    $('wrong').append(' Asked ', el('span', { lang: en ? trap.lang : null }, `“${trap.question}”`), `${en ? ` (“${en}”)` : ''} it ended with exit 0 and left out ${many(trap.peep.evidence.missing.length, 'thing')} the answer needs: ${lost}. `, el('a', { href: '#' + trap.id }, 'Look at that case'), '.');
  }

  // ---- the list of cases: every one a small card with its openings
  function small(c) {
    const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), rows = [];
    for (const b of coverOf(c).blocks) { const n = Math.max(1, Math.ceil(b.text.length / 62)); for (let i = 0; i < n; i++) { const from = b.from + i * b.text.length / n, to = b.from + (i + 1) * b.text.length / n, here = b.bits.filter(x => x.from < to && x.from + x.text.length > from); rows.push({ kind: here.some(x => x.missing) ? 'm' : here.some(x => x.shown) ? 's' : 'c', wide: b.kind === 'head' ? .45 : i === n - 1 ? Math.max(.3, (b.text.length / 62) % 1 || 1) : 1 }); } }
    const pitch = Math.min(3.4, 46 / rows.length); svg.setAttribute('viewBox', '0 0 40 52'); svg.setAttribute('aria-hidden', 'true');
    // first all lines as they lie under the card, then the openings, which show once the names are known
    [...rows.map((r, i) => [{ ...r, kind: 'c' }, i]), ...rows.map((r, i) => [r, i]).filter(([r]) => r.kind !== 'c')].forEach(([r, i]) => { const x = document.createElementNS(NS, 'rect'), strong = r.kind !== 'c', h = strong ? Math.max(pitch, 1.7) : pitch * .5; for (const [k, v] of Object.entries({ class: r.kind, x: strong ? 3 : 4, y: (3 + i * pitch).toFixed(2), width: ((strong ? 34 : 32) * (strong ? 1 : r.wide)).toFixed(1), height: h.toFixed(2) })) x.setAttribute(k, v); svg.append(x); });
    return svg;
  }
  const full = (c, k) => c[k].evidence.status === 'full', groups = [['Both replies are complete', c => full(c, 'peep') && full(c, 'defuddle')], ['One reply is incomplete', c => full(c, 'peep') !== full(c, 'defuddle')], ['Both replies are incomplete', c => !c.absent && !full(c, 'peep') && !full(c, 'defuddle')], ['The page doesn’t say it', c => c.absent]].map(([name, fits]) => [name, B.cases.filter(c => !c.invalid && fits(c))]);
  groups.push(['Faulty question, counted for neither', B.cases.filter(c => c.invalid)]);
  const order = groups.flatMap(g => g[1]), tiles = new Map(order.map(c => [c.id, el('button', { type: 'button', class: 'tile', tabindex: -1, 'aria-label': c.label, onclick: () => choose(c.id) }, small(c), el('span', {}, c.label))]));
  $('index').append(...groups.filter(g => g[1].length).map(([name, list]) => el('div', { class: 'set' }, el('h3', {}, name, ' ', el('b', {}, num(list.length))), el('div', { class: 'tiles' }, list.map(c => tiles.get(c.id))))), el('p', { class: 'fine' }, 'A card lights up once you know which reply is peep’s. White is what it printed, blue is what it left out.'));
  arrows($('index'), () => [...tiles.values()], b => b.click());

  // ---- one case. the names of the two readers stay hidden until somebody guesses or asks for them
  const known = new Map(); let always = false, at = null, told_at = 0, score = [0, 0];
  const sides = c => { let h = 0; for (const x of c.id) h = (h * 31 + x.charCodeAt(0)) >>> 0; return (h >>> 3) % 2 ? ['peep', 'defuddle'] : ['defuddle', 'peep']; };
  const open = c => always || known.has(c.id);
  const parts = {};
  function pane(letter) {
    const pre = el('pre', { tabindex: 0, role: 'region', 'aria-label': 'What it printed', 'aria-describedby': 'verdict-' + letter }), more = el('button', { type: 'button', class: 'more' }), box = el('div', { class: 'long' }, pre), name = el('h4', { id: 'name-' + letter }), what = el('p', {}), label = el('dl', { class: 'verdict', id: 'verdict-' + letter }), root = el('section', { class: 'pane', 'aria-labelledby': 'name-' + letter }, el('header', {}, name, what), label, box, more);
    more.addEventListener('click', () => { const up = box.classList.toggle('whole'); box.style.maxHeight = up ? pre.offsetHeight + 'px' : ''; more.textContent = up ? 'Show less' : more.dataset.all; if (!up && root.getBoundingClientRect().top < 0) root.scrollIntoView({ block: 'start' }); });
    return { letter, root, pre, more, box, name, what, label };
  }
  const page = { frame: el('div', { class: 'frame' }), card: el('div', { class: 'card' }), name: el('h4', {}, 'The page'), what: el('p', {}), swap: el('button', { type: 'button', class: 'button quiet small', 'aria-pressed': 'false' }, 'Show what peep printed') };
  page.root = el('section', { class: 'pane page', 'aria-label': 'The page' }, el('header', {}, page.name, page.what, page.swap), el('div', { class: 'both' }, page.frame, page.card));
  page.swap.addEventListener('click', () => laid(!page.root.classList.contains('laid')));
  function laid(on) { page.root.classList.toggle('laid', on); page.swap.setAttribute('aria-pressed', on); page.swap.textContent = on ? 'Show the page' : 'Show what peep printed'; page.frame.inert = on; page.card.inert = !on; if (on) slide(page.card, 60); }
  const A = pane('A'), Z = pane('B'); $('panes').append(A.root, Z.root, page.root);
  const measure = () => { for (const p of [A, Z]) { if (p.box.classList.contains('whole')) { p.box.style.maxHeight = p.pre.offsetHeight + 'px'; continue; } const over = p.pre.offsetHeight > p.box.clientHeight + 4; p.box.classList.toggle('over', over); p.more.classList.toggle('off', !over); } };
  new ResizeObserver(measure).observe($('panes'));

  // until the page itself is there, its main text lies in its place, pale. it is out of the record, so it needs no network, and it is only text
  const pale = c => el('div', { class: 'soon', 'aria-hidden': 'true', lang: c.lang }, el('p', { class: 'l-head' }, c.page.title), coverOf(c).blocks.map(b => el('p', { class: `l-${b.kind}` }, b.text)));

  // a new frame for each page, so that the way back in the browser isn't filled with them. a link inside that leads away is answered with the page again.
  // while the part is closed no page is asked for: its text lies there already, and it is asked for when the part opens
  const shelf = $('bench').closest('details'); opened.set(shelf, () => { if (at && !page.frame.querySelector('iframe')) framed(at); measure(); });
  function framed(c) { if (!shelf.open) return page.frame.replaceChildren(pale(c)); const f = el('iframe', { sandbox: '', referrerpolicy: 'no-referrer', title: `The page: ${c.page.title}`, src: '../' + c.page.path }); let n = 0; f.addEventListener('load', () => { if (n++) framed(c); else f.classList.add('on'); }); page.frame.replaceChildren(f, pale(c)); }

  function choose(id, { move = false, address = true, far = false } = {}) {
    const c = B.cases.find(c => c.id === id); if (!c) return false;
    if (at !== c) {
      at = c; for (const [k, b] of tiles) { b.setAttribute('aria-current', k === id); b.tabIndex = k === id ? 0 : -1; }
      $('kind').textContent = c.label; $('question').textContent = c.question; if (english(c)) $('question').setAttribute('lang', c.lang); else $('question').removeAttribute('lang'); $('note').textContent = c.invalid ? `This question is faulty and counts for neither: ${c.invalid.why}` : `${english(c) && `In English: ${english(c)} `}What is hard here: ${lower(c.note)}`;
      page.what.replaceChildren(el('a', { href: '../' + c.page.path, target: '_blank', rel: 'noopener' }, 'Open it'), `, ${num(c.page.bytes)} bytes of HTML`); framed(c); page.card.replaceChildren(sheet(c)); laid(false);
      const [a, b] = sides(c); parts.a = { ...A, reader: a }; parts.b = { ...Z, reader: b };
      // what belonged to the last case is gone at once. a cover that is still on its way back would show what peep printed of this one before the guess
      for (const box of [A.box, Z.box, page.card]) { box.style.transition = 'none'; box.classList.remove('whole'); box.style.maxHeight = ''; void box.offsetHeight; box.style.transition = ''; }
      show(); if (address || move) say(`${english(c) || c.question} ${heard()}`); const kase = $('case'); kase.classList.remove('fresh'); void kase.offsetWidth; kase.classList.add('fresh');
    }
    if (address) history.replaceState(null, '', '#' + id);
    if (move) $('case').scrollIntoView({ block: 'start', behavior: far || still.matches ? 'instant' : 'smooth' });
    return true;
  }
  const heard = () => [parts.a, parts.b].map(p => `${p.name.textContent}. ${aloud([...p.label.children].filter(x => !x.classList.contains('hidden')))}`).join('');
  const said = o => [o.stdout, o.stderr].filter(Boolean).join(o.stdout && !o.stdout.endsWith('\n') ? '\n' : '');
  function show() {
    const c = at, on = open(c); $('case').classList.toggle('open', on);
    for (const p of [parts.a, parts.b]) {
      const o = c[p.reader], text = said(o);
      p.name.textContent = on ? NAME[p.reader] : 'Reply ' + p.letter; p.what.textContent = `${on ? (p.reader === 'peep' ? 'Got the page and the question. ' : 'Got only the page. ') : ''}${num(o.bytes)} bytes printed`; p.label.replaceChildren(...verdict(c, p.reader, !on));
      if (!p.filled) p.pre.replaceChildren(...PEEP_COVER.marked(text, c.expected, [...o.evidence.found, ...o.evidence.nameless]).map(x => x.need ? el('mark', { class: 'need' }, x.text) : x.text)); p.filled = true;
      p.more.dataset.all = `Show all ${num(o.bytes)} bytes`; if (!p.box.classList.contains('whole')) p.more.textContent = p.more.dataset.all;
    }
    page.swap.classList.toggle('off', !on); page.swap.disabled = !on; for (const [id, b] of tiles) { const o = always || known.has(id), x = B.cases.find(x => x.id === id); b.classList.toggle('opened', o); b.setAttribute('aria-label', x.label + (o && !x.absent && !x.invalid ? `. peep’s reply: ${lower(key(x, x.peep).word)}` : '')); } measure();
    // the guess
    const g = $('guess'), was = known.get(c.id), next = order[(order.indexOf(c) + 1) % order.length], hidden = always ? 'Ask me again' : 'Always tell me';
    const other = el('button', { type: 'button', class: 'button quiet', onclick: () => { always = !always; if (!always) known.delete(c.id); show(); if (always) say(heard()); g.querySelector('button').focus({ preventScroll: true }); } }, hidden), go = el('button', { type: 'button', class: 'button', onclick: () => { if (performance.now() - told_at < 300) return; choose(next.id); $('question').focus({ preventScroll: true }); if ($('case').getBoundingClientRect().top < 0) $('case').scrollIntoView({ block: 'start' }); } }, 'Next case');
    if (!on) { const pick_ = p => el('button', { type: 'button', class: 'button', onclick: () => { const right = p.reader === 'peep'; score[0] += right; score[1]++; reveal(right); } }, `${p.letter} is peep`); g.replaceChildren(el('p', {}, el('strong', {}, 'Which one is peep? '), 'One reader was given the question. The other got only the page.'), el('div', {}, pick_(parts.a), pick_(parts.b), el('button', { type: 'button', class: 'button quiet', onclick: () => reveal(null) }, 'Just tell me'), other)); }
    else { const p = parts.a.reader === 'peep' ? 'A' : 'B', right = was?.right; g.replaceChildren(el('p', {}, el('strong', {}, right === true ? `Right, ${p} is peep. ` : right === false ? `No, ${p} is peep. ` : `${p} is peep. `), score[1] > 1 && was && right !== null ? `You have spotted it ${score[0]} of ${score[1]} times.` : `The other one is Defuddle. It gets no question and prints the whole main text.`), el('div', {}, go, other)); }
    proof(c, on);
  }
  // the button that had the focus is gone then, so it moves on. a second press that was still meant for the guess does nothing
  function reveal(right) { told_at = performance.now(); known.set(at.id, { right }); show(); say(`${$('guess').querySelector('strong').textContent}${heard()}`); $('guess').querySelector('button').focus({ preventScroll: true }); }

  // which words are there and how much was printed. what the reader itself says stands before its reply, and none of the three is added to another
  function proof(c, on) {
    // the rule takes some evidence in more than one wording. the table quotes the one that a reply has, and the first one where neither has any
    const has_it = (o, e) => o.evidence.found.includes(e.id) || o.evidence.nameless.includes(e.id), stands = (o, e, words) => PEEP_COVER.marked(said(o), [{ id: e.id, words }], [e.id]).some(x => x.need);
    const quotes = e => { const own = [c.peep, c.defuddle].filter(o => has_it(o, e)).map(o => [e.words, ...e.or ?? []].find(w => stands(o, e, w))).filter(Boolean); return own.length ? [...new Set(own)] : [e.words]; };
    const cols = [parts.a, parts.b], called = p => on ? NAME[p.reader] : 'Reply ' + p.letter;
    const has = (o, id) => o.evidence.found.includes(id) ? ['In it', 'yes'] : o.evidence.nameless.includes(id) ? ['The words are, the name isn’t', 'no'] : ['Missing', 'no'];
    const table = el('table', {}, el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, c.absent ? 'The page doesn’t have this fact' : 'What the answer needs'), cols.map(p => el('th', { scope: 'col' }, called(p))))),
      el('tbody', {}, c.expected.map(e => el('tr', {}, el('th', { scope: 'row' }, e.what, quotes(e).map(w => el('q', { lang: c.lang }, w))), cols.map(p => { const [text, kind] = has(c[p.reader], e.id); return el('td', { class: kind }, text); }))),
        c.absent ? el('tr', {}, el('th', { scope: 'row' }, 'There’s nothing to find, so neither is scored.'), cols.map(() => el('td', {}, ''))) : null,
        el('tr', { class: 'apart' }, el('th', { scope: 'row' }, 'Bytes printed, notes included'), cols.map(p => el('td', {}, num(c[p.reader].bytes))))));
    const size = c.smaller ? `Both have everything here, so size counts: the reply of ${called(cols.find(p => p.reader === c.smaller.reader)).replace('Reply ', '')} is ${num(c.smaller.bytes)} bytes smaller.` : c.absent ? 'Compare how much you’d have to read to see that the fact isn’t there.' : 'One reply is missing something, so size doesn’t count here.';
    $('proof').replaceChildren(el('div', {}, el('h4', { class: 'sr' }, 'The answer key'), table, el('p', { class: 'size' }, size)),
      el('div', { class: 'rerun' }, el('h4', {}, 'Run this case'), code(c.rerun.both), el('p', {}, 'From the repository. It prints both replies and compares them with the recorded ones. It needs Defuddle, ', el('a', { href: '#run-all' }, 'installed once'), '. peep alone needs nothing more:'), code(c.rerun.peep), el('p', {}, 'To read on after any reply, print the whole main text:'), code(whole(c))));
  }

  // ---- all of them, and what they don't show. steps that are copied together are one chain, so that none runs in the folder of whoever pasted them after another has failed
  $('run-all').append(
    el('p', {}, `peep alone. ${B.readers.peep.needs}.`), code([...B.readers.peep.install, B.commands.only].join(' &&\n')),
    el('p', {}, `Both readers. Defuddle ${B.readers.defuddle.version} needs ${B.readers.defuddle.needs}, and goes into a folder beside the repository.`), code([...B.readers.defuddle.install, B.commands.all].join(' &&\n')),
    el('p', {}, 'Recompute all the scores from the recorded replies, without running a reader.'), code(B.commands.check),
    el('p', {}, 'The runner compares each reply with the recorded one. If your peep is another version, it shows every difference and ends with exit 1.'),
    el('p', { class: 'fine' }, `Recorded with peep ${B.readers.peep.version}, Bun ${B.recorded.bun} and Node ${B.recorded.node} on ${B.recorded.system}. `, el('a', { href: 'https://github.com/thatmike1/peep/tree/HEAD/benchmark' }, 'Pages, replies and runner')));
  $('scope').append(...B.scope.map(s => el('li', {}, s))); $('rule').append(...B.rule.map(s => el('li', {}, s)));

  // without a script a link to a case leads to what stands in the page about it, and with one to the case itself. an address of the first kind that was passed on does so too
  const ids = new Set(B.cases.map(c => c.id)), same = new Map(); for (const a of document.querySelectorAll('[data-case]')) if (ids.has(a.dataset.case)) { same.set(a.getAttribute('href').slice(1), a.dataset.case); a.setAttribute('href', '#' + a.dataset.case); } routes.push({ has: id => ids.has(id) || same.has(id), go: (id, more) => choose(same.get(id) ?? id, more), start: () => $('question'), box: $('case') });
  choose(pick('pack-variant', c => c.smaller).id, { address: false }); measure(); arrive();
  });
})();
