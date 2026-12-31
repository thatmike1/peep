// what the place of the words on a printed page tells: columns of figures, heads over them, what comes back on every page, headings by
// their size. the pages here are made up, word by word, in the form pdftotext gives them
import { test, expect, describe } from 'bun:test';
import { sheets, MARK, NOTICE } from '../src/sheet.js';
import { fromPlain } from '../src/page.js';
import { pdfText } from '../src/pdf.js';
import { mkdtempSync, writeFileSync, chmodSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

// [x, y, "words", size]: each entry is a line of its own, as it is where a column stands apart
const page = (L, n = 1, high = 800) => [[1, n, 0, 0, 0, 0, 0, 0, 600, high, -1, '###PAGE###'].join('\t'), ...L.flatMap(([x, y, text, h = 10], b) => { let at = x; return text.split(' ').map((w, k) => { const wide = w.length * h * .5, row = [5, n, 0, b, 0, k, at, y, wide, h, 100, w].join('\t'); at += wide + h * .25; return row; }); })].join('\n');
const tsv = (...pages) => 'level\tpage_num\tpar_num\tblock_num\tline_num\tword_num\tleft\ttop\twidth\theight\tconf\ttext\n' + pages.map((p, i) => page(p, i + 1)).join('\n'), read = (...pages) => fromPlain(sheets(tsv(...pages)).body, true), rows = d => d.blocks.filter(b => b.cells).map(b => b.cells);
const PROSE = [[50, 300, 'The ferry leaves the old pier every morning and comes back in the evening'], [50, 312, 'unless the wind is too strong for it and the captain decides to stay ashore']];

describe('tables', () => {
  const T = [[50, 100, 'Boat'], [200, 100, 'Seats'], [300, 100, 'Price'], [50, 115, 'Ferry'], [200, 115, '120'], [300, 115, '4.50'], [50, 130, 'Water taxi'], [200, 130, '8'], [300, 130, '19.00'], [50, 145, 'Night boat'], [200, 145, '60'], [300, 145, '12.00']];
  test('columns become cells, with their head, and the text around them stays', () => { const d = read([...T, ...PROSE]); expect(rows(d)).toEqual([['Boat', 'Seats', 'Price'], ['Ferry', '120', '4.50'], ['Water taxi', '8', '19.00'], ['Night boat', '60', '12.00']]); expect(d.blocks[0].head).toBe(true); expect(d.blocks[1].head).toBe(false); expect(d.blocks.at(-2).text).toContain('every morning'); });
  test('a head over two columns is said of both, and one cell over two is said of both, as in the table of a web page', () => {
    const d = read([[200, 88, 'Fare per trip'], [50, 100, 'Boat'], [180, 100, 'Child'], [260, 100, 'Adult'], [50, 115, 'Ferry'], [180, 115, '2.00'], [260, 115, '4.50'], [50, 130, 'Taxi'], [180, 130, '9.00'], [260, 130, '19.00'], [50, 145, 'Night boat'], [180, 145, '6.00'], [260, 145, '12.00'], [50, 160, 'Raft'], [180, 160, '1.00'], [260, 160, '1.50'], [50, 175, 'Canoe'], [195, 175, '3.00 for every hour']]);
    expect(rows(d)[0]).toEqual(['Boat', 'Fare per trip Child', 'Fare per trip Adult']); expect(rows(d).at(-1)).toEqual(['Canoe', '3.00 for every hour', '3.00 for every hour']); expect(d.blocks.filter(b => b.cells).at(-1).text).toBe('Canoe | 3.00 for every hour | 3.00 for every hour'); expect(d.blocks.filter(b => b.cells).at(-1).starts).toEqual([0, 1]);
  });
  // boat, seats, and a price for each of two seasons that is once the same for both
  const F = (...L) => [[50, 100, 'Boat'], [180, 100, 'Seats'], [280, 100, 'Winter'], [360, 100, 'Summer'], ...L.flatMap((r, i) => r.map(([x, t]) => [x, 115 + i * 15, t]))], N = [[[50, 'Ferry'], [180, '120'], [280, '14.50'], [360, '18.50']], [[50, 'Taxi'], [180, '8'], [280, '19.00'], [360, '21.00']], [[50, 'Raft'], [180, '4'], [280, '10.00'], [360, '12.00']]];
  test('a value in the middle of two columns belongs to both, though it fits between them', () => { const d = read(F(...N, [[50, 'Canoe'], [180, '2'], [322.5, '11.00']])), r = d.blocks.filter(b => b.cells).at(-1); expect(r.cells).toEqual(['Canoe', '2', '11.00', '11.00']); expect(r.starts).toEqual([0, 1, 2]); });
  test('one that stands under a column belongs to it alone, and an empty place stays empty', () => { const d = read(F(...N, [[50, 'Canoe'], [180, '2'], [360, '11.00']], [[50, 'Kayak'], [180, '1'], [280, '7.00']])); expect(rows(d).slice(-2)).toEqual([['Canoe', '2', '', '11.00'], ['Kayak', '1', '7.00', '']]); expect(d.blocks.filter(b => b.cells).at(-1).text).toBe('Kayak | 1 | 7.00 |'); });
  test('a long name that runs into the next column says nothing there', () => { const d = read(F(...N, ...N, [[50, 'Glass bottom boat for school'], [280, '30.00'], [360, '35.00']])); expect(rows(d).at(-1)).toEqual(['Glass bottom boat for school', '', '30.00', '35.00']); });
  test('the caption is tied to its table, above it or below, and a sentence about it is not', () => {
    const up = read([[50, 60, 'Table 1: Fares of all boats'], ...T.map(([x, y, t]) => [x, y, t]), ...PROSE]), c = up.blocks.find(b => b.kind === 'caption'); expect([c.text, c.of]).toEqual(['Table 1: Fares of all boats', up.blocks.find(b => b.cells).table]);
    const down = read([...T, [50, 185, 'Table 1. Fares of all boats'], ...PROSE]); expect(down.blocks.filter(b => b.kind === 'caption').map(b => b.text)).toEqual(['Table 1. Fares of all boats']); expect(read([[50, 60, 'Table 1 shows what every boat costs in the season.'], ...T, ...PROSE]).blocks.some(b => b.kind === 'caption')).toBe(false);
  });
  test('tables moved to the head of their page stand under the title alone, one in the text under its chapter', () => {
    const text = n => Array.from({ length: 12 }, (_, i) => [50, 420 + i * 12, `people came to the harbour ${n} and waited there for the boat to come`]), cap = n => [50, 80, `Table ${n}: Fares of all boats`], first = [[50, 60, 'Harbour Handbook', 20], [50, 100, '1 Mooring', 13], ...text(1)];
    const d = read(first, [cap(1), ...T, ...text(2)], [cap(2), ...T, ...text(3)]); expect(d.blocks.filter(b => b.kind === 'caption' || b.cells).every(b => b.path.join() === 'Harbour Handbook')).toBe(true); expect(d.blocks.filter(b => /harbour [23]/.test(b.text)).every(b => b.path.at(-1) === '1 Mooring')).toBe(true);
    const low = T.map(([x, y, t]) => [x, y + 100, t]), mid = n => [[50, 60, `before it ${n} people came to the harbour and waited there for the boat`], [50, 180, `Table ${n}: Fares of all boats`], ...low, ...text(n)], e = read(first, mid(2), mid(3)); expect(e.blocks.filter(b => b.cells).length).toBe(8); expect(e.blocks.filter(b => b.kind === 'caption' || b.cells).every(b => b.path.at(-1) === '1 Mooring')).toBe(true);
  });
  test('labels keep what stands beside them, also over two lines, and a form keeps its empty places', () => {
    const d = read([[50, 100, 'Published:'], [150, 100, 'June 2026'], [50, 113, 'Replaces:'], [150, 113, 'the rules of 2019 and 2022'], [50, 126, 'Written by:'], [150, 126, 'Ona Berg'], [260, 126, 'Bo Larsen'], [150, 139, 'Harbour office'], ...PROSE]); expect(rows(d)).toEqual([['Published:', 'June 2026'], ['Replaces:', 'the rules of 2019 and 2022'], ['Written by:', 'Ona Berg Bo Larsen Harbour office']]); expect(d.blocks.some(b => b.head)).toBe(false);
    expect(rows(read([[50, 100, 'Name:'], [250, 100, 'Boat:'], [50, 125, 'Street:'], [250, 125, 'Town:'], [50, 150, 'Date:'], [250, 150, 'Signature:']]))).toEqual([]);
  });
  test('parts under each other, each with a title and column names of its own', () => {
    const part = (y, t, f) => [[190, y, t], [170, y + 12, 'Fare for the way back'], [50, y + 24, 'Way out'], [150, y + 24, 'Skerry Bay'], [230, y + 24, 'Holm Island'], [320, y + 24, 'Old Pier'], ...['Ferry', 'Raft', 'Taxi'].flatMap((n, i) => [[50, y + 36 + i * 12, n], [160, y + 36 + i * 12, `${f + i}.50`], [245, y + 36 + i * 12, `${f + i + 3}.50`], [330, y + 36 + i * 12, `${f + i + 6}.50`]])], d = read([...part(100, 'Summer season', 11), ...part(180, 'Winter season', 41)]), B = d.blocks;
    expect(B.filter(b => b.kind === 'caption').map(b => b.text)).toEqual(['Summer season', 'Winter season']); const w = B.findIndex(b => b.text === 'Winter season'); expect(B[w + 1].table).toBe(B[w].of); expect([B[w + 1].head, B[w + 2].head, B[w + 3].head]).toEqual([true, true, false]); expect(B[w + 2].cells).toEqual(['Way out', 'Skerry Bay', 'Holm Island', 'Old Pier']); expect(B[w + 3].cells).toEqual(['Ferry', '41.50', '44.50', '47.50']); expect(B[w + 1].cells.slice(1)).toEqual(Array(3).fill('Fare for the way back'));
  });
  test('figures set close to each other are still two', () => { const d = read(Array.from({ length: 5 }, (_, i) => [50, 100 + i * 14, `Row${i} 1,${i}00 2,${i}00`])); expect(d.blocks.some(b => b.cells)).toBe(false); const e = read(Array.from({ length: 5 }, (_, i) => [[50, 100 + i * 14, `Row${i}`], [120, 100 + i * 14, `1,${i}00`], [151, 100 + i * 14, `2,${i}00`]]).flat()); expect(rows(e)[2]).toEqual(['Row2', '1,200', '2,200']); });
  test('a cell of several lines is one cell', () => {
    const d = read([[50, 100, 'Rule'], [180, 100, 'Small boats'], [380, 100, 'Large boats'], [50, 125, 'Life vests'], [180, 120, 'One for each'], [180, 131, 'person'], [380, 120, 'One for each'], [380, 131, 'seat'], [50, 155, 'Lights'], [180, 155, 'Not required'], [380, 155, 'Required'], [50, 180, 'Radio'], [180, 180, 'Not required'], [380, 180, 'Required'], [50, 205, 'Anchor'], [180, 205, 'Required'], [380, 205, 'Required']]);
    expect(rows(d)).toContainEqual(['Life vests', 'One for each person', 'One for each seat']); expect(rows(d)[0]).toEqual(['Rule', 'Small boats', 'Large boats']);
  });
  test('two columns of text, a list and the boxes of a drawing are no tables', () => {
    const left = 'the harbour was built by people', two = Array.from({ length: 12 }, (_, i) => [[50, 100 + i * 12, `${left} ${i % 2 ? 'who came' : 'from the'}`], [320, 100 + i * 12, `on the other side ${i % 2 ? 'of the bay' : 'they fished'} all year`]]).flat(); expect(rows(read(two))).toEqual([]);
    expect(rows(read(Array.from({ length: 6 }, (_, i) => [[50, 100 + i * 14, `${i + 1}.`], [80, 100 + i * 14, 'Tie the rope to the pier']]).flat()))).toEqual([]);
    expect(rows(read([0, 1, 2, 3].flatMap(i => [[50, 100 + i * 20, 'Hash'], [200, 100 + i * 20, 'Hash'], [350, 100 + i * 20, 'Hash']])))).toEqual([]);
  });
  test('sentences that would be cut line by line stay whole text', () => { const d = read(Array.from({ length: 5 }, (_, r) => [[50, 100 + r * 45, `Threat${r}`], ...[0, 1, 2].map(k => [160, 100 + r * 45 + k * 15, ['the attacker makes a', 'false statement about', 'who has signed it']][k] ? [160, 100 + r * 45 + k * 15, ['the attacker makes a', 'false statement about', 'who has signed it'][k]] : null), ...[0, 1, 2].map(k => [330, 100 + r * 45 + k * 15, ['a letter that was', 'never sent by the', 'person it names'][k]])].filter(Boolean)).flat()); for (const c of rows(d).flat()) expect(c).not.toMatch(/^false statement|^never sent/); });
});

describe('tables whose cells are paragraphs', () => {
  // each entry is one block, as it comes from pdftotext: x, y, the lines
  const blocks = L => 'level\n' + [[1, 1, 0, 0, 0, 0, 0, 0, 600, 800, -1, '#'], ...L.flatMap(([x, y, ...lines], b) => lines.flatMap((t, k) => { let at = x; return t.split(' ').map((w, i) => { const r = [5, 1, b, 0, k, i, at, y + k * 13, w.length * 5, 12, 100, w]; at += w.length * 5 + 3; return r; }); }))].map(r => r.join('\t')).join('\n'), d = L => fromPlain(sheets(blocks(L)).body, true);
  const RULES = [[60, 100, 'Boat'], [180, 100, 'In harbour'], [360, 100, 'At sea'], [60, 146, 'Ferry'], [180, 133, 'It may stay for', 'two nights, then', 'it has to leave'], [360, 140, 'Lights on from', 'dusk until dawn'], [60, 200, 'Rowing boat'], [180, 193, 'Free of charge at', 'the small pier'], [360, 186, 'Not further than one', 'mile, and never', 'alone'], [60, 252, 'Raft'], [180, 246, 'Only with a self-', 'inflating vest'], [360, 252, 'Not allowed']];
  test('every paragraph stands under its head and beside its name', () => { const r = d([...RULES, [60, 330, 'The harbour master decides on everything that is not in this table, and', 'he may close the harbour when a storm is near.']]); expect(rows(r)).toEqual([['Boat', 'In harbour', 'At sea'], ['Ferry', 'It may stay for two nights, then it has to leave', 'Lights on from dusk until dawn'], ['Rowing boat', 'Free of charge at the small pier', 'Not further than one mile, and never alone'], ['Raft', 'Only with a selfinflating vest', 'Not allowed']]); expect(r.blocks[0].head).toBe(true); expect(r.blocks.at(-1).text).toStartWith('The harbour master'); });
  test('a name beside two rows belongs to both, and two columns are a table where a caption says so', () => {
    const two = [[60, 100, 'Boat'], [180, 100, 'Danger'], [360, 100, 'What helps'], [60, 160, 'Rowing boat'], [180, 133, 'It fills with', 'water in rain'], [360, 133, 'A cover over', 'the whole boat'], [180, 186, 'It drifts off', 'in the night'], [360, 186, 'Two ropes and', 'a second knot'], [60, 240, 'Raft'], [180, 233, 'It breaks up', 'on the rocks'], [360, 233, 'Stay away from', 'the north shore']]; expect(rows(d(two)).slice(1).map(r => r[0] + ': ' + r[1])).toEqual(['Rowing boat: It fills with water in rain', 'Rowing boat: It drifts off in the night', 'Raft: It breaks up on the rocks']);
    const pairs = [[60, 100, 'Chapter'], [360, 100, 'Binding'], [60, 126, 'Mooring'], [360, 126, 'Yes'], [60, 152, 'Fishing'], [360, 152, 'No'], [60, 178, 'History'], [360, 178, 'No']]; expect(rows(d(pairs))).toEqual([]); const r = d([[180, 70, 'Table 2-1 Chapters of these rules'], ...pairs]); expect(rows(r)).toEqual([['Chapter', 'Binding'], ['Mooring', 'Yes'], ['Fishing', 'No'], ['History', 'No']]); expect(r.blocks.find(b => b.kind === 'caption').text).toBe('Table 2-1 Chapters of these rules');
  });
  test('columns of a newspaper, a form and boxes with arrows between them are none', () => {
    const para = k => Array.from({ length: 8 }, (_, i) => `they came over ${k} in the ${i}`); expect(rows(d([0, 1, 2].flatMap(c => [0, 1, 2].map(r => [40 + c * 180, 60 + r * 118 + c * 9, ...para(c * 3 + r)]))))).toEqual([]);
    expect(rows(d([[60, 100, 'Name of the boat:'], [300, 100, 'Length:'], [450, 100, 'Year:'], [60, 140, 'Name of the owner:'], [300, 140, 'Street and', 'number:'], [60, 180, 'Signature:'], [450, 180, 'Date:']]))).toEqual([]);
    expect(rows(d([[60, 100, 'Input'], [200, 100, 'Mixer'], [340, 100, 'Output'], [60, 160, 'Input'], [200, 160, 'Mixer'], [340, 160, 'Output'], [60, 220, 'Input'], [200, 220, 'Mixer'], [340, 220, 'Output']]))).toEqual([]);
  });
});
describe('a word cut at the end of a line', () => {
  const read_ = t => fromPlain(t, true).blocks.map(b => b.text).join('\n');
  test('it is one word, unless the rest of the text knows it with its hyphen or as two words', () => { expect(read_('The harbour is danger-\nous in winter, and nobody stays there for long.')).toContain('dangerous in winter'); expect(read_('A case-\ninsensitive name is fine.\n\nEvery name here is case-insensitive.')).toContain('A case-insensitive name'); expect(read_('It is a comma-\nseparated list, and a comma ends each part that is separated from the next.')).toContain('comma-separated list'); expect(read_('The old name x-\ncompress means the same.')).toContain('x-compress means'); expect(read_('An im-\nage of the age, and one more image.')).toContain('An image of'); expect(read_('We call it a one-size-\nfits-\nall rule, one that fits all of any size.')).toContain('one-size-fits-all'); });
  test('an address keeps every sign of it', () => { expect(read_('See https://www.rfc-\neditor.org/info/rfc5234 for the grammar.')).toContain('https://www.rfc-editor.org/info/rfc5234'); });
});
describe('words', () => {
  test('a power is no larger number', () => { const L = 'level\n' + [[1, 1, 0, 0, 0, 0, 0, 0, 600, 800, -1, '#'], [5, 1, 0, 0, 0, 0, 50, 100, 10, 10, 100, '10'], [5, 1, 0, 0, 0, 1, 60, 98, 7, 6, 100, '20'], [5, 1, 0, 0, 0, 2, 72, 100, 20, 10, 100, 'tons'], [5, 1, 0, 1, 0, 0, 50, 130, 25, 10, 100, 'boats'], [5, 1, 0, 1, 0, 1, 75, 128, 3, 6, 100, '1']].map(r => r.join('\t')).join('\n'); expect(sheets(L).body.trim()).toBe('10^20 tons\n\nboats1'); });
  test('what stands at the head of every page is no part of the text', () => { const d = read(...[1, 2, 3, 4].map(n => [[50, 20, 'Harbour rules 2026'], [280, 780, `Page ${n}`], ...PROSE.map(([x, y, t]) => [x, y, `${t} ${n}`])])); expect(d.blocks.filter(b => b.edge).length).toBe(8); expect(d.blocks.filter(b => !b.edge).every(b => /ferry|captain/.test(b.text))).toBe(true); });
  test('headings are told by their size, and nest by their number', () => { const body = Array.from({ length: 12 }, (_, i) => [50, 200 + i * 12, 'people came to the harbour and waited there for the boat to come']), d = read([[50, 60, 'Harbour Handbook', 20], [50, 100, '1', 13], [70, 100, 'Mooring', 13], [50, 130, 'Bo Larsen'], ...body, [50, 400, '1.1 Ropes', 13], [50, 420, 'Use two of them at least in winter and when it storms']]); expect(d.title).toBe('Harbour Handbook'); expect(d.blocks.filter(b => b.kind === 'h').map(b => [b.text, b.path])).toEqual([['Harbour Handbook', []], ['1 Mooring', ['Harbour Handbook']], ['1.1 Ropes', ['Harbour Handbook', '1 Mooring']]]); });
  test('bold headings as large as the text are told by their face, and bold words in the text are none', () => {
    const text = (y, n = 3) => Array.from({ length: n }, (_, i) => [50, y + i * 12, 'people came to the harbour and waited there for the boat to come', 10]), four = ['Mooring', 'Ropes and knots', 'Fishing', 'Fees'], heads = d => d.blocks.filter(b => b.kind === 'h').map(b => b.text), long = [...text(500, 12), ...text(650, 9)];
    const d = read([[50, 40, 'Harbour Handbook', 20], ...four.flatMap((t, i) => [[50, 80 + i * 70, t, 10.4], ...text(96 + i * 70)]), ...long]); expect(heads(d)).toEqual(['Harbour Handbook', ...four]); expect(d.blocks.find(b => b.kind === 'p').path).toEqual(['Harbour Handbook', 'Mooring']);
    // with other headings that are larger, a short line of the usual face is none
    const big = [[50, 20, 'Harbour Handbook', 20], [50, 50, 'Part one', 14], [50, 480, 'Part two', 14]], named = ['Harbour Handbook', 'Part one', 'Part two']; expect(heads(read([...big, ...four.flatMap((t, i) => [[50, 80 + i * 70, t, 10.4], ...text(96 + i * 70)]), ...long].sort((a, z) => a[1] - z[1])))).toEqual(['Harbour Handbook', 'Part one', ...four, 'Part two']);
    expect(heads(read([...big, ...four.flatMap((t, i) => [[50, 80 + i * 70, t, 10.4], [300, 80 + i * 70, 'see the board at the pier', 10], ...text(96 + i * 70)]), ...long].sort((a, z) => a[1] - z[1])))).toEqual(named); // names with something beside them
    expect(heads(read([...big, ...four.flatMap((t, i) => [[50, 80 + i * 70, 'Never tie two boats to one ring.', 10.4], ...text(96 + i * 70)]), ...long].sort((a, z) => a[1] - z[1])))).toEqual(named); // sentences
    expect(heads(read([...big, [50, 80, 'Mooring', 10.4], ...text(96), ...long].sort((a, z) => a[1] - z[1])))).toEqual(named); // one alone says too little
  });
  test('a table of contents heads nothing', () => { const d = read(Array.from({ length: 10 }, (_, i) => [50, 60 + i * 20, `${i + 1}. Part about ropes`, 13]), [[50, 60, '1. Part about ropes', 13], ...Array.from({ length: 12 }, (_, i) => [50, 100 + i * 12, 'people came to the harbour and waited there for the boat to come'])]); expect(d.blocks.filter(b => b.kind === 'h').map(b => [b.page, b.text])).toEqual([[2, '1. Part about ropes']]); });
  test('no mark reaches the text of a block', () => { const d = read([...PROSE, [50, 60, 'Title of it', 20], [50, 100, 'A'], [150, 100, 'B1'], [50, 115, 'C'], [150, 115, '2'], [50, 130, 'D'], [150, 130, '3'], [50, 145, 'E'], [150, 145, '4']]); for (const b of d.blocks) expect(b.text + (b.cells || []).join('')).not.toMatch(/[\x00-\x08\x0b-\x1f]/); expect(Object.values(MARK).length).toBe(8); });
  test('a page crowded with words beyond anything printed stays plain, whole and quick, and the next page is read as ever', () => {
    const row = i => [5, 1, 0, i, 0, 0, 40 + (i % 8) * 60, 20 + Math.floor(i / 8) * 12, 30, 10, 100, 'n' + i], L = ['l', [1, 1, 0, 0, 0, 0, 0, 0, 600, 800, -1, '#'].join('\t'), ...Array.from({ length: 30000 }, (_, i) => row(i).join('\t')), page([[50, 100, 'Boat'], [200, 100, 'Seats'], [300, 100, 'Price'], [50, 115, 'Ferry'], [200, 115, '120'], [300, 115, '4.50'], [50, 130, 'Taxi'], [200, 130, '8'], [300, 130, '19.00'], [50, 145, 'Raft'], [200, 145, '4'], [300, 145, '1.00']], 2)].join('\n');
    const t = performance.now(), body = sheets(L).body; expect(performance.now() - t).toBeLessThan(4000); expect(new Set(body.match(/\bn\d+\b/g)).size).toBe(30000); const d = fromPlain(body, true); expect(d.blocks.filter(b => b.cells).map(b => b.page)).toEqual([2, 2, 2, 2]);
  });
  test('a page without a word keeps its number', () => { const d = read(PROSE, [], PROSE); expect(d.blocks.map(b => b.page)).toEqual([1, 1, 3, 3]); });
});

describe('a real file', () => {
  const has = !!Bun.which('pdftotext'), pdf = L => { const s = L.map(([x, y, t, h = 10]) => `BT /F1 ${h} Tf ${x} ${800 - y} Td (${t}) Tj ET`).join('\n'), objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 800] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>', `<< /Length ${s.length} >>\nstream\n${s}\nendstream`, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>']; let out = '%PDF-1.4\n'; const at = objs.map((o, i) => { const n = out.length; out += `${i + 1} 0 obj\n${o}\nendobj\n`; return n; }), x = out.length; return new TextEncoder().encode(out + `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${at.map(n => String(n).padStart(10, '0') + ' 00000 n \n').join('')}trailer << /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`); };
  const file = pdf([[50, 60, 'Fares', 22], [50, 100, 'Boat'], [200, 100, 'Seats'], [300, 100, 'Price'], [50, 115, 'Ferry'], [200, 115, '120'], [300, 115, '4.50'], [50, 130, 'Taxi'], [200, 130, '8'], [300, 130, '19.00'], [50, 145, 'Raft'], [200, 145, '4'], [300, 145, '1.00']]);
  test.skipIf(!has)('its table is read as one', async () => { const r = await pdfText(file), d = fromPlain(r.body, true); expect(d.title).toBe('Fares'); expect(rows(d)).toEqual([['Boat', 'Seats', 'Price'], ['Ferry', '120', '4.50'], ['Taxi', '8', '19.00'], ['Raft', '4', '1.00']]); });
  test.skipIf(!has)('where the tool does not give places, the plain text stands', async () => { const dir = mkdtempSync(join(tmpdir(), 'pdf-')); try { writeFileSync(join(dir, 'pdftotext'), `#!/bin/sh\ncase "$*" in *-tsv*) exit 99;; esac\nexec ${Bun.which('pdftotext')} "$@"\n`); chmodSync(join(dir, 'pdftotext'), 0o755); writeFileSync(join(dir, 'a.pdf'), file);
    const p = Bun.spawnSync([process.execPath, '-e', `const { pdfText } = await import(${JSON.stringify(import.meta.dir + '/../src/pdf.js')}); console.log(JSON.stringify(await pdfText(new Uint8Array(await Bun.file(${JSON.stringify(join(dir, 'a.pdf'))}).arrayBuffer()))));`], { env: { ...process.env, PATH: dir + ':' + process.env.PATH } }), r = JSON.parse(p.stdout.toString()); expect(r.body).toContain('Ferry'); expect(r.body).not.toMatch(/[\x01\x1d\x1e]/); } finally { rmSync(dir, { recursive: true, force: true }); } });
});

describe('price sheets', () => {
  const tariffs = [
    [270, 42, 'Students under 25'], [400, 42, 'Two adults'],
    [170, 55, 'Ordinary', 14], [270, 55, 'Reduced', 14], [400, 55, 'Family', 14],
    [20, 78, 'Bay', 14], [76, 80, 'Round trip'], [170, 78, '310 Kč', 14], [270, 78, '260 Kč', 14], [400, 78, '540 Kč', 14],
    [20, 110, 'Quay', 14], [76, 112, 'One way'], [170, 110, '260 Kč', 14], [270, 110, '190 Kč', 14], [400, 110, '440 Kč', 14],
    [20, 144, 'Museum entrance', 14], [170, 144, '180 Kč', 14], [270, 144, '90 Kč', 14], [400, 144, '290 Kč', 14],
    [20, 177, 'Free admission'], [103, 177, 'Preschool children and their guardians.'],
  ];
  test('a narrow legend belongs to its own price column, not to the next title', () => {
    const d = read([...tariffs, ...PROSE]);
    const [head, ...rs] = rows(d);
    expect(head?.at(-2)).toMatch(/Reduced.*Students under 25/);
    expect(head.at(-1)).toMatch(/Family.*Two adults/);
    expect(rs[0].at(-2)).toBe('260 Kč');
    expect(rs[0][0]).toContain('Bay');
    expect(rs[1].at(-3)).toBe('260 Kč');
    expect(rs[2].at(-1)).toBe('290 Kč');
    expect(d.blocks.find(b => b.text.includes('Preschool')).cells).toBeUndefined();
  });

  test('an out-of-order supplement just below the price stays with the rental, not the next service', () => {
    const d = read([[20, 55, 'RENTALS', 17], [250, 55, '£9 / day', 14], [20, 98, 'LESSONS', 17],
      [250, 98, '£40 per hour', 14], [250, 69, '+ refundable deposit £35', 9], ...PROSE]);
    const rate = d.blocks.find(b => b.text.includes('£9'));
    expect(rate.text).toContain('+ refundable deposit £35');
    expect(rate.text).not.toContain('£40');
    expect(d.blocks.filter(b => b.text.includes('£35'))).toHaveLength(1);
  });
});

test('two columns of notices at the foot of the page read down each column, also when the first baselines merged', () => {
  const lines = [
    [20, 45, 'SPRING VISITS', 19],
    [20, 650, '• Students must'], [313, 650, '• Guides need'],
    [30, 664, 'show a current pass'], [323, 664, 'a valid licence.'],
    [30, 678, 'before boarding.'], [313, 678, '• No luggage.'],
    [20, 692, '• No refunds.'], [323, 692, 'Small bags excepted.'],
  ];
  const flat = tsv(lines).split('\n').map(s => {
    const row = s.split('\t');
    if (row[0] === '5' && +row[3] > 0) {
      row[4] = Math.max(2, Number(row[3]));
      row[3] = 1;
    }
    return row.join('\t');
  }).join('\n');
  const doc = fromPlain(sheets(flat).body, true);
  const notices = doc.blocks.filter(b => b.notice);
  expect(notices.map(b => b.text)).toEqual(['• Students must show a current pass before boarding.', '• No refunds.', '• Guides need a valid licence.', '• No luggage. Small bags excepted.']);
  expect(notices.every(b => b.home === -1)).toBe(true);
});

test('the same amount in an ordinary column does not acquire a student condition', async () => {
  const { qualifiers } = await import('../src/qualifiers.js');
  const source = [
    MARK.head + ['Route', 'Regular', 'Discount (Students)'].join(MARK.cell) + '\n' +
    MARK.row + ['Island circuit', '£45', '£30'].join(MARK.cell) + '\n' +
    MARK.row + ['Coast circuit', '£30', '£20'].join(MARK.cell),
    NOTICE + '• Students must present a current school ID.',
    NOTICE + '• Guides must present a licence.',
  ].join('\n\n') + '\f';
  const B = fromPlain(source, true).blocks;
  expect(qualifiers(B, 1, '£30')).toEqual([{ at: 3, role: 'qualified', label: 'Discount' }]);
  expect(qualifiers(B, 2, '£30')).toEqual([]);
  expect(qualifiers(B, 2, 'Coast circuit')).toEqual([{ at: 3, role: 'qualified', label: 'Discount' }]);
});

describe('price rows inside a list of specifications', () => {
  const overview = [
    [50, 90, 'Battery life'], [200, 90, '10 hours'],
    [50, 117, 'Dimensions'], [200, 117, '19 by 17 centimetres'],
    [50, 144, 'Materials'], [200, 144, 'Aluminium enclosure and'],
    [200, 159, 'glass screen'],
  ];
  const pairs = [[50, 186, 'List price'], [200, 186, '8GB'], [265, 186, '$109'],
    [200, 201, '16GB'], [265, 201, '$155'], [200, 216, '32GB'], [265, 216, '$175'],
    [200, 231, '64GB'], [265, 231, '$226'], [200, 246, '128GB'], [265, 246, '$394']];
  test('a shared label and aligned size and price columns form one row per item', () => {
    const d = read([...overview, ...pairs]);
    expect(rows(d).slice(-5)).toEqual([['8GB', '$109'], ['16GB', '$155'], ['32GB', '$175'], ['64GB', '$226'], ['128GB', '$394']]);
    const b = d.blocks.find(b => b.text.includes('$175'));
    expect(d.blocks.find(x => x.of === b.table)?.text).toBe('List price');
    expect(d.blocks.filter(x => x.text.includes('List price'))).toHaveLength(1);
  });
  test('one missing price never shifts an amount to the row above', () => {
    const d = read([...overview, ...pairs.filter(([, , s]) => s !== '$155')]);
    expect(d.blocks.map(b => b.text).join(' ')).toContain('$175');
    expect(rows(d)).not.toContainEqual(['16GB', '$175']);
  });
});

test('a capitalised word broken across a printed heading can be asked for in one piece', async () => {
  const { answer } = await import('../src/reply.js');
  const { find } = await import('../src/view.js');
  const d = fromPlain('PRONÁJEM\n\nAUDIO-\nPRŮVODCE\n\n350 Kč / 3 hod. + vratná záloha 500 Kč / 1 ks\n\nRODINNÝ OKRUH\n\n400 Kč / 90 min.', true);
  d.blocks.forEach((b, i) => { b.id = i; });
  const reply = answer({ ...d, page: d.blocks, data: [], site: '', size: 180 },
    'Na jak dlouho je audioprůvodce za 350 Kč a je k němu potřeba záloha?', {});
  expect(reply.units).toHaveLength(2);
  expect(reply.units[0].state).toBe('full');
  for (const part of reply.units) {
    expect(part.state).not.toBe('none');
    expect(part.passages.flatMap(p => p.lines).some(l => l.text.includes('3 hod. + vratná záloha 500 Kč'))).toBe(true);
  }
  expect(reply.text).toContain('# AUDIO-PRŮVODCE');
  expect(find(d.blocks, d.blocks.map(b => b.id), 'audioprůvodce')).toHaveLength(0);
});

test('a rental interval abbreviated in hours is separate from the time of day', async () => {
  const { gives } = await import('../src/seek.js');
  for (const s of ['€12 / 3 hod.', 'Na 2 hod.', 'Pronájem trvá 3,5 hod.']) expect(gives('duration', s)).toBe(true);
  for (const s of ['Začátek v 8 hod.', 'Začátek představení v 19 hod.']) {
    expect(gives('duration', s)).toBe(false);
    expect(gives('time', s)).toBe(true);
  }
  const text = fromPlain('WEST- EAST\n\nWEST-\nEAST\n\nWEST-\n\nEAST', true).blocks.map(b => b.text);
  expect(text).toEqual(['WEST- EAST', 'WEST-EAST', 'WEST-', 'EAST']);
});
