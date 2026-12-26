// what a reply calls missing is not in the lines it gives. a word that a later step brought along, that stands beside the passage or that was cut
// away again is told as it is in the text, with --json and with --why, and what is really not there stays on the list. every page is made up
import { describe, expect, test } from 'bun:test';
import { fromHtml } from '../src/page.js';
import { answer } from '../src/reply.js';
import { read } from '../src/reader.js';
import { read as readAt } from '../api.js';

const p = (...t) => t.map(x => `<p>${x}</p>`).join(''), h = t => `<h2>${t}</h2>`, ul = (...t) => `<ul>${t.map(x => `<li>${x}</li>`).join('')}</ul>`, page = (t, body) => `<!doctype html><html lang="en"><head><title>${t}</title></head><body><main><h1>${t}</h1>${body}</main></body></html>`;
const ask = (html, q, o) => { const d = fromHtml(html, { url: 'https://example.org/x' }); d.blocks.forEach((b, i) => { b.id = i; }); d.page = [...d.blocks]; d.data = []; d.media ||= []; d.size = 2000; return answer(d, q, o); };
const last = r => r.text.split('\n').at(-1), missing = r => r.units.map(u => u.missing), lines = u => u.passages.flatMap(x => x.lines.map(l => l.text)).join('\n'), low = s => s.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];

// one page in the words of several trades, two of them words that no language has: what is said goes by the build and not by the words
const news = ([name, tool, old, fresh, thing, ware]) => page(`${name} news`, ul(`New tool ${tool} turns a ${old} ${thing} into a ${fresh} ${thing} and keeps the old one.`) + ul(`${fresh} pattern ${ware}. ${old} ${ware} still work but are discouraged and show a notice at the start.`) + ul(`Mended: seams at the end of a row in ${old} ${ware} were counted twice.`) + ul('New loom format. Rolls of series 3 are converted at the first start.'));
const TRADES = [['Loomwright', 'threadturn', 'WVN', 'TWL', 'drawing', 'sheets'], ['Vorlag', 'zimt', 'QRB', 'LUM', 'krell', 'dorns'], ['Pastrel', 'doughturn', 'RYE', 'OAT', 'recipe', 'cards']];
describe('a place that was added to an unsure answer', () => {
  test('its words are not called missing, and one that stands nowhere is', () => {
    for (const w of TRADES) { const q = `Which series of ${w[0]} stopped weaving ${w[2]} pattern ${w[5]}?`, r = ask(news(w), q); expect([w[0], r.exit, missing(r), last(r)]).toEqual([w[0], 3, [['weaving']], '[UNCERTAIN: the closest passages, not a sure answer. not in them: weaving. “series” stands in another place than the rest]']); for (const x of ['pattern', w[2]]) expect(low(lines(r.units[0]))).toContain(x.toLowerCase()); expect(r.why()[0].taken[0].why[0]).toBe('does not mention weaving'); }
  });
  test('where a limit cuts that place away again, its word is missing after all', () => {
    const w = TRADES[0], r = ask(news(w), `Which series of ${w[0]} stopped weaving ${w[2]} pattern ${w[5]}?`, { max: 120 }); expect([r.exit, r.status]).toEqual([3, 'partial']); expect(last(r)).toStartWith('[PARTIAL: cut to 120 characters'); expect(lines(r.units[0])).not.toContain('series'); expect(missing(r)).toEqual([['series', 'weaving', 'pattern']]);
  });
});

const NOTES = page('Release notes for thimble', h('3.2.0') + p('4 October 2026') + ul('Added <code>thimble.flush()</code>.', 'Reading is about twice as fast.') + h('3.1.0') + p('1 August 2026') + ul('Added <code>thimble.tail(n)</code>.', '<code>thimble.last(n)</code> is discouraged and goes in 4.0.') + h('3.0.0') + p('3 March 2026') + ul('Removed callbacks. Every call returns a promise.', '<code>thimble.open</code> now takes a path.'));
test('a short page that is given whole is not said to lack a word it has', () => {
  const a = ask(NOTES, 'When was thimble.tail added and which version removed thimble.last?'), b = ask(NOTES, 'When was thimble.tail added and which version removed the green thimble.last?'), whole = 'no passage matched for “When was thimble.tail added”. the page is short, and this is all of it]';
  expect([a.exit, missing(a), last(a)]).toEqual([3, [[]], `[UNCERTAIN: the closest passage, not a sure answer. ${whole}`]); expect([b.exit, missing(b), last(b)]).toEqual([3, [['green']], `[UNCERTAIN: the closest passage, not a sure answer. not in it: green. ${whole}`]);
});

const GLUES = page('Three glues for a cold shed', h('Hoof glue') + p('Warm it for two hours. Holds for 7 years. Safe for boats.') + h('Bone glue') + p('Warm it for one hour. Holds for 12 years. Harmful to boats.') + h('Fish glue') + p('Warm it for half an hour. Holds for 6 years. Harmful to boats and harps.') + h('How cold is cold?') + p('If you can see your breath there at noon, all three will do.'));
test('a word that is only told of something else is there, and not where it would answer', () => {
  const has = 'it has harps, but not in the statement that would answer', a = ask(GLUES, 'Is the bone glue harmful to harps?'), b = ask(GLUES, 'Is the bone glue harmful to harps and violins?');
  expect([a.exit, a.units[0].missing, a.units[0].why, last(a)]).toEqual([3, [], [has], `[UNCERTAIN: the closest passages, not a sure answer. ${has}]`]); expect([b.exit, b.units[0].missing, b.units[0].why, last(b)]).toEqual([3, ['violins'], ['it does not mention violins', has], `[UNCERTAIN: the closest passages, not a sure answer. not in them: violins. it does not mention violins, ${has}]`]);
  // of the one passage alone it is true
  expect(a.why()[0].taken[0].why).toEqual(['does not mention harps']);
});

describe('a question in parts', () => {
  const PLOTS = page('Allotment rules', h('Sheds') + p('A shed may be two metres high. Paint it green or brown.') + h('Bees') + p('Hives stand by the north fence. Tell the neighbours before you bring one.') + h('Water') + p('The tap by the gate is open from April. Bring your own hose.'));
  test('each is held against its own lines: a word beside the other part is missing all the same', () => {
    const r = ask(PLOTS, 'May I paint the hose brown and when is the tap open?'); expect(r.units).toHaveLength(2); expect(low(lines(r.units[1]))).toContain('hose'); expect(low(lines(r.units[0]))).not.toContain('hose'); expect(r.units[0].missing).toContain('hose'); expect(last(r)).toMatch(/^\[UNCERTAIN for May I paint the hose brown: closest passage, it does not mention [^;\]]*hose/);
  });
  test('one part is mended and the other keeps what it lacks', () => {
    const r = ask(GLUES, 'Is the bone glue harmful to harps and is the hoof glue safe for violins?'), has = 'it has harps, but not in the statement that would answer'; expect(r.exit).toBe(3); expect(r.units.map(u => [u.missing, u.why])).toEqual([[[], [has]], [['violins'], ['it does not mention violins']]]);
    expect(last(r)).toBe(`[UNCERTAIN for Is the bone glue harmful to harps: closest passage, ${has}; UNCERTAIN for is the hoof glue safe for violins: closest passage, it does not mention violins]`);
  });
  test('a part without a passage does not deny what stands in the reply, and says what does not', () => {
    const LAMPS = page('Lamps', p('Tern reaches a beam length of 85 metres. Osprel has a new strap.')), q = 'what is the beam length of Tern?', a = ask(LAMPS, 'What is the beam length of Osprel and ' + q), b = ask(LAMPS, 'What is the beam length of Quorrin and ' + q);
    expect([a.exit, a.units[0].state, a.units[0].missing, last(a)]).toEqual([3, 'none', [], '[PARTIAL: no passage matched for What is the beam length of Osprel]']); expect([b.exit, b.units[0].state, b.units[0].missing, last(b)]).toEqual([3, 'none', ['Quorrin'], '[PARTIAL: no passage matched for What is the beam length of Quorrin (no Quorrin)]']);
  });
});

test('the command says the same in its text and as data', async () => {
  for (const [html, question] of [[news(TRADES[1]), 'Which series of Vorlag stopped weaving QRB pattern dorns?'], [GLUES, 'Is the bone glue harmful to harps and violins?'], [NOTES, 'When was thimble.tail added and which version removed the green thimble.last?']]) {
    const r = await read({ question }, { file: { status: 200, type: 'html', body: html, via: 'file', url: 'file:///x.html' }, all: true }), [part] = r.data.parts, given = new Set(low(part.passages.flatMap(x => x.lines.map(l => l.text)).join('\n'))); expect(r.exit).toBe(3); expect(part.missing).toHaveLength(1); expect(given.has(part.missing[0])).toBe(false); expect(r.text).toMatch(new RegExp(`(?:not in (?:it|them): |it does not mention )${part.missing[0]}[.,]`)); }
});

test('no word that is called missing stands in the lines of its part, however much is asked for', () => {
  const Q = [[GLUES, ['Is the bone glue harmful to harps?', 'Which glue is harmful to violins and harps?', 'Does the hoof glue smell and how long does fish glue hold?', 'Who warms the bone glue at noon?']], [NOTES, ['Which version removed thimble.tail?', 'Is thimble.last faster in 3.2.0?', 'When was thimble.open added and what goes in 4.0?']], ...TRADES.map(w => [news(w), [`Which series of ${w[0]} dropped ${w[2]} ${w[5]}?`, `Who mended the seams of ${w[2]} ${w[5]} and when are rolls converted?`]])]; let held = 0;
  for (const [html, L] of Q) for (const q of L) for (const o of [{}, { max: 100 }, { max: 180 }, { more: true }]) { const r = ask(html, q, o); for (const u of r.units.filter(u => u.state === 'partial')) { const given = new Set(low(lines(u))); for (const w of u.missing) if (low(q).includes(w.toLowerCase())) { held++; expect([q, o, w, low(w).every(x => given.has(x))]).toEqual([q, o, w, false]); } } }
  expect(held).toBeGreaterThan(10);
});

// a word that is only named here is no longer missing, and the page about it is still the one to open. the choice goes by the list as it was before it was
// held against the lines, and that list is told to nobody
describe('a link to look at next', () => {
  const FARM = (label, w = ['Hill', 'orchard', 'ladder']) => page(`${w[0]} house`, h('Gate') + p('The gate opens at 8. A lost card costs 9 euros.') + h(w[1][0].toUpperCase() + w[1].slice(1)) + p(`The ${w[1]} is shut in March. Aprons are lent for 3 euros.`) + ul('Dogs wait outside.', `${w[2][0].toUpperCase() + w[2].slice(1)}s are sold at the counter.`) + h('More') + `<ul><li><a href="/there">${label}</a></li><li><a href="/bus">Bus</a></li></ul>`);
  const pages = new Map(), serve = async f => { const s = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch: q => { const x = pages.get(new URL(q.url).pathname); asked.push(new URL(q.url).pathname); return x ? new Response(x, { headers: { 'content-type': 'text/html; charset=utf-8' } }) : new Response('', { status: 404 }); } }), asked = []; try { return await f(`http://127.0.0.1:${s.port}`, asked); } finally { s.stop(true); } };
  const look = (html, question, more = {}) => serve(async (at, asked) => { pages.set('/p', html); const r = await readAt(at + '/p', { question, cache: 'no', browser: 'never', ...more }); expect(asked.filter(x => x !== '/robots.txt')).toEqual(['/p']); return r; }), names = r => (r.next_step?.links || []).map(l => l.label);
  test('is offered for a word that is only named in passing, by the title that says more than the word too', async () => {
    for (const w of [['Hill', 'orchard', 'ladder'], ['Brack', 'vantle', 'sorrip']]) for (const label of [`${w[2][0].toUpperCase() + w[2].slice(1)}s`, `Rental ${w[2]}s`, `${w[2][0].toUpperCase() + w[2].slice(1)} storage`]) {
      const r = await look(FARM(label, w), `Does the ${w[1]} lend ${w[2]}s?`); expect([label, r.exit, names(r)]).toEqual([label, 3, [label]]); expect(r.text).toContain(`it has ${w[2]}s, but not in the statement that would answer`); expect(r.text).not.toContain('does not mention'); expect(r.parts[0].missing).toEqual([]); }
    for (const label of ['Lost cards', 'Lost property']) { const r = await look(FARM(label), 'What does a lost gate apron cost?'); expect([label, r.exit, names(r)]).toEqual([label, 3, [label]]); expect(r.text).toContain('it has lost'); }
  });
  test('is offered for what is really missing as before, and not for what nobody asked', async () => {
    const q = 'Does the orchard lend ladders and gloves?', a = await look(FARM('Rental gloves'), q), b = await look(FARM('Rental boats'), q); expect([a.exit, a.parts[0].missing, names(a)]).toEqual([3, ['gloves'], ['Rental gloves']]); expect(a.text).toContain('it does not mention gloves'); expect([b.exit, names(b)]).toEqual([3, []]);
  });
  test('and the list it was chosen by is in no reply', async () => {
    for (const more of [{}, { max: 100 }, { more: true }, { why: true }]) { const r = await look(FARM('Rental ladders'), 'Does the orchard lend ladders?', more), keys = new Set(); JSON.stringify(r, (k, v) => { keys.add(k); return v; }); expect(keys.has('sought')).toBe(false); expect(keys.has('missing')).toBe(true); if (!more.max) expect(names(r)).toEqual(['Rental ladders']); }
  });
});
