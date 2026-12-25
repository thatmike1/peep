// what stands in which relation to what: a name in full, a period, a place, a guess, a limit to what was just said, a hidden part,
// a page that breaks off. every page is invented, and most questions come in pairs, one the page answers and one it only seems to
import { test, expect, describe } from 'bun:test';
import { mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { apart, MODES } from './apart.js';

for (const mode of MODES) describe(mode.name, () => {
const { read, table } = apart(mode);
test('it reads the way it is asked to', async () => expect(await table()).toBe(mode.table));
const T = b => `<title>Guide</title><h1>Guide</h1>${b}`, rows = (head, ...r) => `<table><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${r.map(c => `<tr>${c.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</table>`;
const ask = (html, question, more = {}) => read({ ...(question.view || question.find || question.section ? question : { question }), ...more }, { file: { status: 200, type: 'html', body: html, via: 'file', url: 'file:///page.html' } });
// [exit, text that has to be there, text that must not]
async function holds(html, list) { for (const [q, exit, has = '', not] of list) { const r = await ask(html, q);
  expect([q, r.exit, r.text.includes(has), !not || !r.text.includes(not)], r.text).toEqual([q, exit, true, true]); } }

describe('a name in full', () => {
  const codes = T('<h2>Fault codes</h2>' + rows(['Code', 'Meaning'], ['12', 'Label Misprint'], ['21', 'Labels'], ['33', 'Too Many Labels'], ['40', 'Too Many Trays'], ['51', 'Valid Until Used']));
  test('beats an entry that shares a word with it', () => holds(codes, [['Which code means Too Many Labels?', 0, '33', 'Misprint'], ['Which code means "Too Many Labels"?', 0, '33', 'Misprint'], ['Which code means Too Many Trays?', 0, '40', '33 |'], ['Which code is Label Misprint?', 0, '12', '33 |'], ['Which code means Valid Until Used?', 0, '51']]));
  test('and one the page does not have is not answered by a part of it', async () => { for (const q of ['Which code means Too Many Labels Again?', 'Which code means Valid Until Sold?', 'Which code means Too Few Labels?']) { const r = await ask(codes, q); expect([q, r.exit === 0], r.text).toEqual([q, false]); } });
  test('a kind of support is not a kind of system', () => holds(T('<h2>Database</h2><p>It runs on many commercial systems.</p><p>The source is open.</p>'), [['What is the hourly commercial support rate?', 1, '', 'systems.']]));
  test('and is found where it stands', () => holds(T('<p>It runs on many commercial systems.</p><p>Commercial support costs $180 an hour.</p>'), [['What is the hourly commercial support rate?', 0, '$180']]));
});

describe('a period', () => {
  test('one price is not another', () => holds(T('<h2>Plans</h2><p>The Team plan costs $19 per month.</p>'), [['How much does the Team plan cost per month?', 0, '$19'], ['How much does the Team plan cost per year?', 3, '$19'], ['What is the annual price of the Team plan?', 3, '$19']]));
  test('also in the name of a column', () => holds(T(rows(['name', 'pricePerMonth'], ['Basic', '5'], ['Team', '12'])), [['What is the price per month of Team?', 0, '12'], ['What is the price per year of Team?', 3, '12']]));
  test('both stand there', () => holds(T('<p>The Team plan costs $19 per month or $190 per year.</p>'), [['How much does the Team plan cost per year?', 0, '$190']]));
});

describe('a guess in the question', () => {
  test('a size', () => holds(T('<h2>Uploads</h2><p>A file may have up to 5 MB.</p>'), [['Can I upload a file of 5 MB?', 0, '5 MB'], ['Can I upload a file of 6 MB?', 3, '5 MB']]));
  test('a size, where the page speaks of uploads and not of files', () => holds(T('<h2>Limits</h2><p>An upload may be 100 MB at most.</p>'), [['Can I upload a file of 200 MB?', 3, 'it does not say “200 MB”'], ['Can I print a poster of 200 MB?', 1, '', '100 MB']]));
  test('a day', () => holds(T('<h2>Hours</h2><p>The reading room is open daily except Mondays.</p>'), [['Is the reading room open on Monday?', 0, 'except Mondays'], ['Is the reading room open on Tuesday?', 0, 'except Mondays']]));
  test('paying nothing', async () => { await holds(T('<h2>Museum</h2><p>Entry is free.</p>'), [['Do I need to pay for entry?', 0, 'free']]); await holds(T('<h2>Museum</h2><p>Visitors pay nothing on Sundays.</p>'), [['How much is it on Sundays?', 0, 'nothing']]); });
});

describe('a limit to what was just said', () => {
  const dogs = (between, then) => T(`<h2>Beach</h2><p>Dogs are allowed on the beach.</p>${between}<p>${then}</p>`);
  test('comes along, also past a line about something else', () => holds(dogs('<p>Parking is behind the dunes.</p>', 'In July and August they must stay outside.'), [['Are dogs allowed on the beach?', 0, 'July and August']]));
  test('a row of equal figures is a row', async () => { const r = await ask(T(rows(['Home', 'Away'], ['2', '2'], ['3', '1']) + '<table><tr><td colspan=2>All day</td></tr><tr><td>a</td><td>b</td></tr></table>'), { view: 'text' }); expect(r.text).toContain('2 | 2\n3 | 1'); expect(r.text).toContain('All day\na | b'); });
  test('and right after it', () => holds(dogs('', 'In July and August they must stay outside.'), [['Are dogs allowed on the beach?', 0, 'July and August']]));
  test('what is said of others stays out', () => holds(dogs('<p>Horses are kept behind the dunes.</p>', 'In winter they must stay in the stable.'), [['Are dogs allowed on the beach?', 0, 'Dogs are allowed', 'stable']]));
});

describe('where', () => {
  test('a place answers, a time does not', async () => { await holds(T('<h2>Lockers</h2><p>The lockers open at 9:00.</p>'), [['Where are the lockers?', 3, '9:00']]); await holds(T('<h2>Lockers</h2><p>The lockers open at 9:00.</p><p>The lockers stand behind the desk.</p>'), [['Where are the lockers?', 0, 'behind the desk']]); });
  test('the place of something else is not it', async () => { for (const s of ['<img src=a.png alt="The toilets are next to the glasshouse.">', '<p>The toilets are next to the glasshouse.</p>']) await holds(T('<h2>Shop</h2><p>The shop sells seeds. It opens at 11:00.</p>' + s), [['Where is the shop?', 3, 'the place'], ['Where are the toilets?', 0, 'glasshouse']]); await holds(T('<h2>Shop</h2><p>Beside the pond, open from 11:00.</p>'), [['Where is the shop?', 0, 'pond']]); });
  test('a picture says it when the text does not', () => holds(T('<h2>Lift</h2><p>The lift opens at 9:00.</p><img src=a.png alt="The lift is behind the north staircase.">'), [['Where is the lift?', 0, 'north staircase']]));
});

describe('what follows from the page itself', () => {
  test('a month between two others', () => holds(T('<h2>Swimming</h2><p>Dogs are banned from the beach between May and September.</p>'), [['Can I take my dog to the beach in July?', 0, 'May and September'], ['Can I take my dog to the beach in December?', 3, 'May and September']]));
  test('a weekday under the heading that names the thing', () => holds(T('<h2>Pottery</h2><p>Saturdays 10:00 to 13:00.</p><h2>Yoga</h2><p>In the hall, with Ida.</p>'), [['What day is pottery?', 0, 'Saturdays', 'Ida'], ['What day is yoga?', 1, '', 'Saturdays']]));
  describe('"it" is the picture of the sentence before', () => {
    const page = T('<p>His best-known picture, Low Tide, hangs in Oslo. It was sold for 4,000 francs in 1903.</p><p>High Tide hangs in Paris.</p>');
    test('and has its price', () => holds(page, [['How much did Low Tide sell for?', 0, '4,000 francs']]));
    // the page names the other one and gives no price for it, and the one it has belongs to this one. that holds however the page is read
    test('the other picture has none', async () => { const r = await ask(page, 'How much did High Tide sell for?'), price = r.text.includes('4,000'); expect([r.exit, r.status, price], r.text).toEqual([1, 'not_found', false]); });
    // and where it has one of its own, that one is given, and not the first
    test('unless the page gives it one', async () => { const both = T('<p>His best-known picture, Low Tide, hangs in Oslo. It was sold for 4,000 francs in 1903.</p><p>High Tide hangs in Paris. It was sold for 6,500 francs in 1911.</p>'), r = await ask(both, 'How much did High Tide sell for?'); expect([r.exit, r.status, r.text.includes('6,500'), r.text.includes('4,000')], r.text).toEqual([0, 'answered', true, false]); await holds(both, [['How much did Low Tide sell for?', 0, '4,000 francs', '6,500']]); });
  });
});

describe('the measure asked for', () => {
  test('how long a battery lasts is a time', () => holds(T('<h2>Power</h2><p>A full charge of the battery lasts about 9 hours.</p>'), [['How long does the battery last?', 0, '9 hours'], ['How much does the battery cost?', 3]]));
  test('how many times a day', () => holds(T('<p>Dogs are fed twice a day.</p><p>Dogs must be 21 days old.</p>'), [['How many times a day are dogs fed?', 0, 'twice']]));
});

describe('what is hidden, and what belongs to which heading', () => {
  test('a class of the page itself hides, one for paper does not', async () => {
    const page = css => T(`<style>${css}</style><h2>Fees</h2><p class="old">A canoe costs €31.</p><p>A canoe costs €12.</p>`);
    for (const css of ['.old{display:none}', 'p.old { color:red; display: none }', '.old{visibility:hidden}']) await holds(page(css), [['How much does a canoe cost?', 0, '€12', '€31']]);
    for (const css of ['@media print{.old{display:none}}', '.old{display:none} .old{display:block}', '.box .old{display:none}']) expect([css, (await ask(page(css), 'How much does a canoe cost?')).text.includes('€31')]).toEqual([css, true]);
  });
  test('a part hidden inside a folded panel stays hidden', () => holds(T('<button aria-controls=p>Prices</button><div id=p style="display:none"><p>A canoe costs €12.</p><p hidden>A kayak costs €31.</p></div>'), [['How much does a canoe cost?', 0, '€12'], ['How much does a kayak cost?', 3, '€31']]));
  test('two sections side by side are not one inside the other', async () => { for (const [a, z] of [['<section>', '</section>'], ['<div>', '</div>'], ['<article>', '</article>'], ['', '']]) { const r = await ask(T(`${a}<h2 id=a>Adults</h2><p>€20</p>${z}${a}<h2>Juniors</h2><p>€15</p>${z}`), { view: 'outline' }); expect(r.data.headings.map(h => [h.text, h.level, h.characters])).toEqual([['Guide', 1, 19], ['Adults', 2, 3], ['Juniors', 2, 3]]); } });
});

describe('a page that breaks off', () => {
  const cut = '<title>Hire</title><h1>Hire</h1><p>A canoe costs €12 per hour. A kayak costs', whole = cut + ' €9 per hour.</p>';
  test('is never read as whole', async () => { for (const [q, x] of [['How much does a kayak cost?', 3], ['Where is the harbour?', 3], [{ view: 'text' }, 3], [{ find: 'harbour' }, 3]]) { const r = await ask(cut, q); expect([q, r.exit, r.text.includes('breaks off')], r.text).toEqual([q, x, true]); } });
  test('one that only leaves tags open is', async () => { expect((await ask(whole.replace('</p>', ''), 'How much does a kayak cost?')).exit).toBe(0); expect((await ask(whole, { view: 'text' })).exit).toBe(0); expect((await ask(whole, { find: 'harbour' })).exit).toBe(1); });
});

});

test('a piece of html on standard input is html', async () => { const home = mkdtempSync(tmpdir() + '/web-reader-tr-'); try { for (const tag of ['header', 'aside', 'figure', 'section', 'dl']) { const c = Bun.spawn([process.execPath, import.meta.dir + '/../read.js', '--file', '-', '--text'], { stdin: new TextEncoder().encode(`<${tag} class="a"><p>Opens at 9.</p></${tag}>`), stdout: 'pipe', env: { ...process.env, WEB_READER_HOME: home } }); const out = await new Response(c.stdout).text(); expect([tag, out.includes('Opens at 9.'), out.includes('<p>')]).toEqual([tag, true, false]); } } finally { rmSync(home, { recursive: true, force: true }); } });
