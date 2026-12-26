// what moves, watched frame by frame at 2560x1300 with a mouse and at 360x800 with a finger: that it moves, where it ends, that it can be
// interrupted, that no word waits for it, and that nothing of it is left with reduced motion. check.mjs runs it as the parts "motion" and "touch"
// what is on the screen now. the look is where the eyes point, as site.js works it out: no unit, x to the right and y down
const NOW = `() => {
  const all = (q, box = document) => [...box.querySelectorAll(q)], css = (e, part) => getComputedStyle(e, part), move = new DOMMatrix(css(document.getElementById('pupils')).transform), on = document.querySelector('.under.on');
  const cut = e => { const p = /inset\\(([^)]*?)( round|\\))/.exec(css(e).clipPath)?.[1].split(' ') || ['0']; const n = s => parseFloat(s) || 0; return Math.max(n(p[0]), n(p[2] ?? p[0])); };
  return { rests: !move.e && !move.f, eyes: [(move.e + 14.5) / 15, (move.f - 8.5) / 9.5], lids: all('.hero .lids').map(e => new DOMMatrix(css(e).transform).f),
    asked: all('#asks button').findIndex(b => b.getAttribute('aria-checked') === 'true'), told: document.getElementById('verdict').textContent, faint: Math.min(...all('#verdict div > *, #told > span').map(e => +css(e).opacity)),
    seen: all('.under').filter(e => css(e).visibility === 'visible').length, wins: all('.win', on).map(cut), marks: all('.need', on).map(e => parseFloat(css(e).backgroundSize)), cream: new DOMMatrix(css(on.firstChild, '::before').transform).d, inks: [...new Set(all('.sheet > .l', on).map(e => css(e).color + css(e).opacity))].join(),
    lifted: document.getElementById('lift').getAttribute('aria-pressed') === 'true' };
}`;
const CASE = `() => { const all = q => [...document.querySelectorAll(q)], css = e => getComputedStyle(e), card = document.querySelector('.page .card'); return { id: location.hash, question: document.getElementById('question').textContent, faint: Math.min(...all('.long pre, #case > header, .guess > *').map(e => +css(e).opacity)), marks: all('.long .need').map(e => parseFloat(css(e).backgroundSize)), drawn: all('.long .need').filter(e => e.getAnimations().length).length, card: css(card).visibility === 'visible', cut: /inset\\(0(px|%)?( 0(px|%)?)*\\)/.test(css(card).clipPath), names: all('.pane h4').map(e => e.textContent).join() }; }`;
// does something, and looks at every frame that follows. the first look is before the next frame, so at what the click itself has done
const WATCH = (what, ms, now = NOW) => `() => new Promise(yes => { const now = ${now}, list = [], from = performance.now(); { ${what} } const step = () => { list.push({ at: performance.now() - from, ...now() }); performance.now() - from < ${ms} ? requestAnimationFrame(step) : yes(list); }; step(); })`;
const ASK = n => `document.querySelectorAll('#asks button')[${n}].click();`, LIFT = `document.getElementById('lift').click();`;
// how often both eyes, or one, went shut
const times = (list, shut) => list.filter((f, i) => shut(f) && !(i && shut(list[i - 1]))).length, both = f => f.lids.every(y => y > -20), some = f => f.lids.some(y => y > -60), MOVING = `() => document.getAnimations().filter(a => a.playState !== 'finished').map(a => [a.animationName || a.transitionProperty, a.effect.target.className.baseVal ?? a.effect.target.className, a.playState].join(' ')).join(', ')`;

export async function motion(b, ok, part, { HOME, B, rest, SIZES }) {
  const touch = part === 'touch', name = touch ? 'phone' : 'wide', [width, height] = SIZES[name], mouse = touch ? '' : `const asks = matchMedia; matchMedia = q => q === '(pointer: fine)' ? { matches: true } : asks(q);`, clip = `Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} } });`;
  const open = (address = HOME, more = {}) => b.page(address, { width, height, touch, before: mouse + clip, ...more }), line = l => JSON.stringify(l).slice(0, 600);
  // where the eyes should point to see something
  const TO = (q, at = 0) => `() => { const m = document.querySelector('.hero .mark').getBoundingClientRect(), e = [...document.querySelectorAll(${JSON.stringify(q)})].at(${at}).getBoundingClientRect(), x = e.left + e.width / 2 - m.left - m.width / 2, y = e.top + e.height / 2 - m.top - m.height * .22, far = Math.max(260, Math.hypot(x, y)); return [x / far, y / far]; }`, near = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < .03);

  // once after the page has come: a look at the answer, a blink, and back. after that nothing moves by itself
  const p = await open(), hello = await p.run(WATCH('', 3400)), there = await p.run(TO('.under.on .need'));
  ok(hello.some(f => near(f.eyes, there)), `${name}: the eyes find the answer once the page is there`, line([there, hello.filter((f, i) => i % 20 === 0).map(f => f.eyes)])); ok(times(hello, both) === 1 && hello.at(-1).rests, `${name}: they blink once and are back`, line(hello.at(-1)));
  ok(hello.every(f => f.asked === 0 && !f.lifted && f.told === hello[0].told && f.wins.join() === hello[0].wins.join() && f.faint === 1), `${name}: only the eyes move, the example doesn't play by itself`);
  const quiet = await p.run(WATCH('', 1500)); ok(quiet.every(f => f.rests && !some(f)) && !(await p.run(MOVING)), `${name}: then the page is still`, await p.run(MOVING));

  // another question whose reply lacks something
  const lacks = await p.run(`() => [...document.querySelectorAll('.under')].findIndex(e => e.querySelector('.need') && e.querySelector('.miss'))`), none = await p.run(`() => [...document.querySelectorAll('.under')].findIndex(e => !e.querySelector('.need'))`); ok(lacks > 0 && none > 0, 'one question has a reply that lacks something, and one has no answer');
  const one = await p.run(WATCH(ASK(lacks), 1600)), last = one.at(-1), told = one[0];
  ok(told.asked === lacks && told.told !== hello[0].told && one.every(f => f.told === told.told && f.faint >= .39), `${name}: the new words stand there with the click, and can be read`, line([told.told, Math.min(...one.map(f => f.faint))]));
  ok(times(one, both) === 1 && !some(last), `${name}: one blink for another question`); ok(told.wins.every(w => w > 40) && one.some(f => f.wins.some(w => w > 2 && w < 45)) && last.wins.every(w => w === 0), `${name}: the slab opens where the reply stands`, line(one.map(f => f.wins[0])));
  ok(one.every((f, i) => !i || f.wins.every((w, k) => w <= one[i - 1].wins[k] + .01) && f.marks.every((m, k) => m >= one[i - 1].marks[k] - .01)), `${name}: and never closes a little again`); ok(told.marks.every(m => m < 5) && last.marks.length && last.marks.every(m => m === 100), `${name}: the evidence is marked along the line, all of it`, line(last.marks));
  const open_at = one.find(f => f.wins.every(w => w < 1))?.at, marked_at = one.find(f => f.marks.every(m => m > 99))?.at; ok(open_at < 700 && marked_at < 1000, `${name}: the reply is open in well under a second`, [open_at, marked_at]);
  const saw = one.filter(f => f.at > 500 && f.at < 900), was = await p.run(TO('.under.on .miss', -1)), first = await p.run(TO('.under.on .need'));
  ok(saw.some(f => near(f.eyes, first)) && near(last.eyes, was), `${name}: the eyes go to the evidence, and then to what was left out`, line([first, saw.at(-1)?.eyes, was, last.eyes]));
  await rest(touch ? 1500 : 300); ok(!(await p.run(MOVING)) && (!touch || (await p.run(NOW)).rests), `${name}: all of it comes to an end${touch ? ', and without a mouse the eyes come back' : ''}`, await p.run(MOVING));
  // no answer on the page: they look around once
  const no = await p.run(WATCH(ASK(none), 1500)); ok(no.some(f => f.eyes[0] < -.8) && no.some(f => f.eyes[0] > .85 && f.eyes[1] > .2) && no.at(-1).rests && times(no, both) === 1, `${name}: without an answer they look around once and rest`, line(no.filter((f, i) => i % 8 === 0).map(f => f.eyes)));

  // interrupted: four questions in half a second, and the cover turned round halfway
  const fast = await p.run(WATCH(`${ASK(0)} setTimeout(() => { ${ASK(none)} }, 160); setTimeout(() => { ${ASK(0)} }, 320); setTimeout(() => { ${ASK(lacks)} }, 480);`, 2200)), end = fast.at(-1);
  ok(end.asked === lacks && end.told === told.told && end.seen === 1 && end.wins.every(w => w === 0) && end.marks.every(m => m === 100) && end.inks === last.inks && near(end.eyes, was), `${name}: after quick clicks only the last question is there, whole`, line(end)); ok(times(fast, both) <= 2 && !some(end), `${name}: and the eyes don't flicker`, times(fast, both));
  const under = await p.run(WATCH(`${LIFT} setTimeout(() => { ${LIFT} }, 130);`, 900)); ok(under[0].lifted && under.some(f => f.cream > .05) && !under.at(-1).lifted && under.at(-1).cream === 0 && under.at(-1).inks === last.inks, `${name}: a cover that is turned round halfway lies as before`, line(under.at(-1)));
  const up = await p.run(WATCH(LIFT, 800)); ok(up.at(-1).cream === 1 && up.at(-1).inks !== last.inks && !up.at(-1).inks.includes('),') && up.every((f, i) => !i || f.cream >= up[i - 1].cream), `${name}: the cover comes off in one go`, line(up.at(-1)));
  const other = await p.run(WATCH(ASK(0), 1200)); ok(other.every(f => f.cream === 0 && !f.lifted) && other.at(-1).seen === 1 && other.at(-1).wins.every(w => w === 0), `${name}: another question finds the cover in its place`, line(other.map(f => f.cream)));

  // the wink belongs to a copied command, and to one eye
  await rest(300); const wink = await p.run(WATCH(`document.querySelector('#hero-code .copy').click();`, 700)); ok(wink.every(f => f.lids[0] < -70) && times(wink, f => f.lids[1] > -20) === 1 && wink.at(-1).lids[1] < -70, `${name}: one eye closes for a copied command`, line(wink.map(f => f.lids)));
  // the keyboard does the same, and keeps its place
  await p.run(`() => document.querySelector('#asks [aria-checked=true]').focus()`); await p.key('ArrowRight', 39); await rest(1200); const key = await p.run(NOW); ok(key.asked === 1 && key.wins.every(w => w === 0) && await p.run(`() => document.activeElement === document.querySelectorAll('#asks button')[1]`), `${name}: an arrow key does what a click does`, line(key));

  // the examples: another case never shows its cover before the guess, and its evidence is marked once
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
  for (const [what, act] of [['another question', ASK(lacks)], ['no answer', ASK(none)], ['the cover', LIFT], ['a copied command', `document.querySelector('#hero-code .copy').click();`]]) { const l = (await r.run(WATCH(act, 1200))), e = l.at(-1); ok(l.every(f => f.rests && !some(f) && f.faint === 1 && f.wins.every(w => w === 0) && f.marks.every(m => m === 100) && f.cream === e.cream && f.inks === e.inks && f.seen === 1), `${name}: with reduced motion, ${what} is there at once`, line(l.find(f => f.wins.some(w => w)) || l[0])); }
  const c = (await r.run(WATCH(tile(3), 500, CASE))); ok(c.every(f => f.faint === 1 && !f.drawn && f.marks.every(m => m === 100)), `${name}: with reduced motion, another case is there at once`, line(c[0])); ok(!r.errors.length, `${name}: no errors with reduced motion`, r.errors.join()); await r.close();
}
