// what moves, watched frame by frame at 2560x1300 with a mouse and at 360x800 with a finger: that it moves, where it ends, that it can be
// interrupted, that no word waits for it, and that nothing of it is left with reduced motion. check.mjs runs it as the parts "motion" and "touch"
// what is on the screen now. the look is where the eyes point, as site.js works it out: no unit, x to the right and y down
const NOW = `() => {
  const all = q => [...document.querySelectorAll(q)], css = (e, part) => getComputedStyle(e, part), move = new DOMMatrix(css(document.getElementById('pupils')).transform), veils = all('.veil > span');
  return { rests: !move.e && !move.f, eyes: [(move.e + 14.5) / 15, (move.f - 8.5) / 9.5], lids: all('.hero .lids').map(e => new DOMMatrix(css(e).transform).f), lit: all('.sheets .win').map(e => { const r = e.getBoundingClientRect(); return [css(e).visibility, css(e).opacity, Math.round(r.height)].join(' '); }).join(),
    lifted: document.getElementById('lift').getAttribute('aria-pressed') === 'true', cream: new DOMMatrix(css(document.querySelector('.sheets .sheet'), '::before').transform).d, read: veils.filter(e => css(e).visibility === 'visible').length / veils.length, far: document.querySelector('.far').getBoundingClientRect().height, inks: [...new Set(all('.sheets .l').map(e => css(e).color))].join() };
}`;
const CASE = `() => { const all = q => [...document.querySelectorAll(q)], css = e => getComputedStyle(e), card = document.querySelector('.page .card'); return { id: location.hash, question: document.getElementById('question').textContent, faint: Math.min(...all('.long pre, #case > header, .guess > *').map(e => +css(e).opacity)), marks: all('.long .need').map(e => parseFloat(css(e).backgroundSize)), drawn: all('.long .need').filter(e => e.getAnimations().length).length, card: css(card).visibility === 'visible', cut: /inset\\(0(px|%)?( 0(px|%)?)*\\)/.test(css(card).clipPath), names: all('.pane h4').map(e => e.textContent).join() }; }`;
// does something, and looks at every frame that follows. the first look is before the next frame, so at what the click itself has done
const WATCH = (what, ms, now = NOW) => `() => new Promise(yes => { const now = ${now}, list = [], from = performance.now(); { ${what} } const step = () => { list.push({ at: performance.now() - from, ...now() }); performance.now() - from < ${ms} ? requestAnimationFrame(step) : yes(list); }; step(); })`;
const LIFT = `document.getElementById('lift').click();`;
// how often both eyes, or one, went shut
const times = (list, shut) => list.filter((f, i) => shut(f) && !(i && shut(list[i - 1]))).length, both = f => f.lids.every(y => y > -20), some = f => f.lids.some(y => y > -60), MOVING = `() => document.getAnimations().filter(a => a.playState !== 'finished').map(a => [a.animationName || a.transitionProperty, a.effect.target.className.baseVal ?? a.effect.target.className, a.playState].join(' ')).join(', ')`;

export async function motion(b, ok, part, { HOME, B, rest, SIZES }) {
  const touch = part === 'touch', name = touch ? 'phone' : 'wide', [width, height] = SIZES[name], mouse = touch ? '' : `const asks = matchMedia; matchMedia = q => q === '(pointer: fine)' ? { matches: true } : asks(q);`, clip = `Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} } });`;
  const open = (address = HOME, more = {}) => b.page(address, { width, height, touch, before: mouse + clip, ...more }), line = l => JSON.stringify(l).slice(0, 600);
  // where the eyes should point to see something
  const TO = (q, at = 0) => `() => { const m = document.querySelector('.hero .mark').getBoundingClientRect(), e = [...document.querySelectorAll(${JSON.stringify(q)})].at(${at}).getBoundingClientRect(), x = e.left + e.width / 2 - m.left - m.width / 2, y = e.top + e.height / 2 - m.top - m.height * .22, far = Math.max(260, Math.hypot(x, y)); return [x / far, y / far]; }`, near = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < .03);

  // once after the page has come: a look at the answer, a blink, and back. after that nothing moves by itself
  const p = await open(), hello = await p.run(WATCH('', 3400)), there = await p.run(TO('.sheets .need')), same = (a, b) => ['lifted', 'cream', 'read', 'far', 'inks', 'lit'].every(k => a[k] === b[k]);
  ok(hello.some(f => near(f.eyes, there)), `${name}: the eyes find the answer once the page is there`, line([there, hello.filter((f, i) => i % 20 === 0).map(f => f.eyes)])); ok(times(hello, both) === 1 && hello.at(-1).rests, `${name}: they blink once and are back`, line(hello.at(-1)));
  const lies = hello[0]; ok(!lies.lifted && !lies.cream && !lies.read && !lies.far && hello.every(f => same(f, lies)), `${name}: only the eyes move, the example doesn't play by itself`, line(lies));
  const quiet = await p.run(WATCH('', 1500)); ok(quiet.every(f => f.rests && !some(f)) && !(await p.run(MOVING)), `${name}: then the page is still`, await p.run(MOVING));

  // the cover comes off from below, and the lines can be read as its edge passes them. what was lit stays lit
  const grows = (l, k, way = 1) => l.every((f, i) => !i || way * (f[k] - l[i - 1][k]) >= -.01), up = await p.run(WATCH(LIFT, 1100)), off = up.at(-1);
  ok(up[0].lifted && off.cream === 1 && off.read === 1 && off.far > 150 && ['cream', 'read', 'far'].every(k => grows(up, k)), `${name}: the cover comes off in one go`, line(off)); ok(up.some(f => f.read > .1 && f.read < .9) && up.find(f => f.read === 1 && f.cream > .99)?.at < 700, `${name}: line by line, and in well under a second`, line(up.map(f => +f.read.toFixed(2)))); ok(up.every(f => f.lit === lies.lit), `${name}: and what was lit stays where it is`, line([lies.lit, off.lit]));
  ok(up.some(f => f.eyes[1] > .6) && !up.some(some), `${name}: the eyes go down the page with it`, line(up.filter((f, i) => i % 8 === 0).map(f => f.eyes))); await rest(touch ? 1100 : 200); ok(!(await p.run(MOVING)) && (!touch || (await p.run(NOW)).rests), `${name}: all of it comes to an end${touch ? ', and without a mouse the eyes come back' : ''}`, await p.run(MOVING));
  const down = await p.run(WATCH(LIFT, 1100)); ok(!down[0].lifted && same(down.at(-1), lies) && ['cream', 'read', 'far'].every(k => grows(down, k, -1)), `${name}: and it goes back as it lay`, line(down.at(-1))); ok(times(down, both) === 1 && !some(down.at(-1)) && down.some(f => near(f.eyes, there)), `${name}: the eyes close with it, and open on the answer`, line(down.filter((f, i) => i % 8 === 0).map(f => f.eyes))); await rest(touch ? 1100 : 0);

  // interrupted: turned round halfway, and four times in half a second
  const under = await p.run(WATCH(`${LIFT} setTimeout(() => { ${LIFT} }, 130);`, 1100)); ok(under[0].lifted && under.some(f => f.cream > .05) && same(under.at(-1), lies), `${name}: a cover that is turned round halfway lies as before`, line(under.at(-1)));
  const fast = await p.run(WATCH([0, 140, 280, 420].map(t => `setTimeout(() => { ${LIFT} }, ${t});`).join(' '), 1700)); ok(same(fast.at(-1), lies) && times(fast, both) <= 2 && !some(fast.at(-1)), `${name}: after quick clicks it lies as before, and the eyes don't flicker`, line([times(fast, both), fast.at(-1)])); await rest(touch ? 1100 : 300);

  // the wink belongs to a copied command, and to one eye
  for (const id of ['get-code', 'hero-code']) { const wink = await p.run(WATCH(`document.querySelector('#${id} .copy').click();`, 700)); ok(wink.every(f => f.lids[0] < -70) && times(wink, f => f.lids[1] > -20) === 1 && wink.at(-1).lids[1] < -70, `${name}: one eye closes for a copied command, ${id}`, line(wink.map(f => f.lids))); }
  // the keyboard does the same, and keeps its place
  await p.run(`() => document.getElementById('lift').focus()`); await p.key('Enter', 13); await rest(900); const key = await p.run(NOW); ok(key.lifted && key.read === 1 && await p.run(`() => document.activeElement.id === 'lift'`), `${name}: a key does what a click does`, line(key)); await p.key('Enter', 13); await rest(900);

  // a part that opens has its words there with the click
  const IN = `() => ({ open: document.getElementById('reply').closest('details').open, faint: +getComputedStyle(document.getElementById('reply')).opacity, high: document.getElementById('reply').getBoundingClientRect().height })`, part_ = await p.run(WATCH(`document.querySelector('.part.reply summary').click();`, 600, IN)); ok(part_.every(f => f.open && f.faint >= .39 && f.high === part_[0].high && f.high > 200) && part_.at(-1).faint === 1, `${name}: a part is there with the click, at its size`, line([part_[0], part_.at(-1)]));

  // the examples: another case never shows its cover before the guess, and its evidence is marked once
  await p.run(`() => { location.hash = 'examples'; }`); await rest(900);
  const tile = n => `document.querySelectorAll('.tile')[${n}].click();`, first_case = await p.run(WATCH(tile(3), 900, CASE)); ok(first_case[0].marks.length && first_case[0].marks.every(m => m < 5) && first_case.at(-1).marks.every(m => m === 100) && first_case.every(f => f.faint >= .39), `${name}: the evidence of another case is marked, and its words are there at once`, line(first_case.at(-1)));
  const guess = await p.run(WATCH(`document.querySelectorAll('#guess button')[2].click();`, 500, CASE)); ok(guess.every(f => !f.drawn && f.marks.every(m => m === 100)) && guess.at(-1).names !== first_case.at(-1).names, `${name}: a guess doesn't mark it again`);
  const laid = await p.run(WATCH(`document.querySelector('.page .button').click();`, 700, CASE)); ok(laid[0].card && !laid[0].cut && laid.at(-1).cut, `${name}: peep's cover comes down over the page`);
  const next = await p.run(WATCH(tile(4), 700, CASE)); ok(next[0].question !== laid.at(-1).question && next.every(f => !f.card), `${name}: the next case shows no cover before the guess`, line(next.filter(f => f.card).length));
  ok(!p.errors.length, `${name}: no errors while it moves`, p.errors.join()); await p.close();

  // who comes for an example isn't greeted, and who moves the pointer has the eyes already
  const far = await open(HOME + '#' + B.cases[1].id); ok((await far.run(WATCH('', 2200))).every(f => f.rests && !some(f)), `${name}: no greeting for who comes to an example`); await far.close();
  if (!touch) { const m = await open(), mine = await m.run(WATCH(`setTimeout(() => dispatchEvent(new PointerEvent('pointermove', { clientX: 30, clientY: 1200, pointerType: 'mouse' })), 900);`, 3000)), at = mine.at(-1); ok(!at.rests && at.eyes[1] > .8 && !mine.some(some) && mine.filter(f => f.at > 1400).every(f => near(f.eyes, at.eyes)), `${name}: the pointer has the eyes, and no greeting takes them away`, line(at.eyes)); await m.close(); }

  // reduced motion: the same ends, with the click itself, and no eye moves
  const r = await open(HOME, { reduce: true }), calm = await r.run(WATCH('', 3000)); ok(calm.every(f => f.rests && !some(f)), `${name}: with reduced motion nobody is greeted by the eyes`);
  for (const [what, act] of [['the page without its cover', LIFT], ['the cover', LIFT], ['a copied command', `document.querySelector('#hero-code .copy').click();`]]) { const l = (await r.run(WATCH(act, 1200))), e = l.at(-1); ok(l.every(f => f.rests && !some(f) && same(f, e)) && (what === 'the page without its cover') === e.lifted && e.read === +e.lifted && (e.far > 150) === e.lifted, `${name}: with reduced motion, ${what} is there at once`, line([l[0], e])); }
  await r.run(`() => { location.hash = 'examples'; }`); await rest(500);
  const c = (await r.run(WATCH(tile(3), 500, CASE))); ok(c.every(f => f.faint === 1 && !f.drawn && f.marks.every(m => m === 100)), `${name}: with reduced motion, another case is there at once`, line(c[0])); ok(!r.errors.length, `${name}: no errors with reduced motion`, r.errors.join()); await r.close();
}
