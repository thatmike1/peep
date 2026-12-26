// what a page states of itself in a field, short forms of a name, and who or which of two was asked for. beside every case stands one in
// which the same words mean something else. the pages were written for these tests. the sentence that no competing interests exist is the one an
// article in PLOS Medicine carries
import { test, expect } from 'bun:test';
import { fromHtml } from '../src/page.js';
import { answer } from '../src/reply.js';
import { stated } from '../src/layers.js';
import { headOf } from '../src/about.js';
import { indexOf, termsOf, wordsOf, kindOf, eitherOf, wantsName, namesSomebody } from '../src/seek.js';
const page = (title, body, { head = '', data = [] } = {}) => { const html = `<!doctype html><html><head><title>${title}</title>${head}</head><body><main><h1>${title}</h1>${body}</main></body></html>`, d = fromHtml(html); d.blocks.forEach((b, i) => { b.id = i; }); d.page = [...d.blocks]; d.data = data; d.media ||= []; d.about = () => headOf({ type: 'html', body: html }, d, 'https://example.org/'); return d; }, p = (...a) => a.map(t => `<p>${t}</p>`).join(''), h = t => `<h2>${t}</h2>`, row = (name, r) => ({ kind: 'data', name, rows: [r], keys: Object.keys(r) });
const PATH = p('The river path follows the old railway for most of its length.', 'Dogs are welcome on a lead, and there is a small car park at the northern end.');
const NEWS = page('New footbridge opens in Harrow Vale', p('The bridge was finished in March 2023 after two years of work. It was designed by Tomas Eklund and built by Marlow Civil.', 'A study of the river, published in 2019, had warned that the old crossing was unsafe. Its authors were Lena Fischer and Omar Haddad.', 'The bridge is closed to motorbikes and open to cyclists.') + PATH, { head: '<meta name="author" content="Priya Nandakumar"><meta property="article:published_time" content="2024-05-14T08:00:00Z"><meta property="article:modified_time" content="2024-06-02T10:00:00Z">' });

test('asked about the page itself, its head answers', () => { for (const [q, a] of [['Who wrote the article?', 'Priya Nandakumar'], ['Who is the author of this page?', 'Priya Nandakumar'], ['When was the article published?', '2024-05-14'], ['When was this page last updated?', '2024-06-02'], ['What is the publication date?', '2024-05-14']]) { const r = answer(NEWS, q); expect([q, r.exit, r.text.includes(a)]).toEqual([q, 0, true]); expect(r.text).toContain('# page data'); } });
test('asked about something on it, the head stays out', () => { for (const [q, a] of [['When was the bridge finished?', 'March 2023'], ['Who designed the bridge?', 'Tomas Eklund'], ['When was the study published?', '2019'], ['Who wrote the study?', 'Lena Fischer'], ['When was the old crossing closed?', ''], ['Who published the river study?', '']]) { const r = answer(NEWS, q); expect([q, r.text.includes(a)]).toEqual([q, true]); expect([q, /page data|Priya|2024-0/.test(r.text)]).toEqual([q, false]); } });
test('the head is only read when it is asked for', () => { let n = 0; const d = { ...NEWS, about: () => { n++; return {}; } }; for (const q of ['When was the bridge finished?', 'Are dogs welcome?', 'What is this page about?']) answer(d, q); expect(n).toBe(0); answer(d, 'Who wrote the article?'); expect(n).toBeGreaterThan(0); });

const COMMENTS = h('Comments') + p('I opened this file with the old build and it was open for hours.', 'Several others were closed as duplicate of this one.', 'We closed over that value by mistake.');
const issue = state => page('Crash when saving large files #412', COMMENTS, { data: [row('issue', { title: 'Crash when saving large files', state, labels: 'bug, editor' })] });
test('the state of a thing is its field and not what somebody says about others', () => { for (const [s, no] of [['Open', 'Closed'], ['Closed', 'Open'], ['Merged', 'Open']]) for (const q of ['Is the issue open or closed?', 'What is the status of this issue?', 'What state is the ticket in?', 'Is this issue still open?']) { const r = answer(issue(s), q); expect([s, q, r.exit, r.text.includes(`state | ${s}`), r.text.includes(`state | ${no}`)]).toEqual([s, q, 0, true, false]); } });
test('without the field a remark about others settles nothing', () => { const r = answer(page('Crash when saving large files #412', p('Several others were closed as duplicate of this one.') + PATH), 'Who closed the issue?'); expect(r.exit).not.toBe(0); });

const paper = r => page('Tides in narrow channels', p('We measure tides in narrow channels and compare them with a model.') + h('Competing interests') + p('The author has declared that no competing interests exist.') + h('References') + p('Marsh A, Boone C (1998) Harbours of the north.'), { data: [row('citation', r)] });
test('a field is found by what it means, whatever its name', () => {
  const d = paper({ citation_title: 'Tides in narrow channels', citation_author: 'Ines Okafor; Bram Visser', citation_date: '2011/03/09', citation_journal_title: 'Coastal Letters', citation_doi: '10.1000/xyz.42' });
  for (const [q, a] of [['Who wrote the paper?', 'Ines Okafor'], ['Who are the authors?', 'Bram Visser'], ['Who wrote the article?', 'Ines Okafor'], ['When was the paper published?', '2011/03/09'], ['What is the DOI?', '10.1000/xyz.42'], ['Who wrote Tides in narrow channels?', 'Ines Okafor']]) { const r = answer(d, q); expect([q, r.exit, r.text.includes(a)]).toEqual([q, 0, true]); }
  // the authors of something else are not these
  for (const q of ['Who wrote Harbours of the north?', 'Who built the model?']) { const r = answer(d, q); expect([q, r.exit === 0 && r.text.includes('Okafor')]).toEqual([q, false]); }
});
test('an author who is only mentioned is nobody', () => { const r = answer(page('Tides in narrow channels', p('The author has declared that no competing interests exist.') + PATH), 'Who is the author?'); expect(r.exit).not.toBe(0);
  for (const [t, yes] of [['Competing interests: The author has declared that none exist.', false], ['state | Open\nlabels | Discussion', false], ['It was built by the council in May.', false], ['Author | Martin', true], ['By octavia', true], ['Written by Jane.', true], ['made by NASA in Houston', true], ['Lena Fischer wrote it.', true], ['作者: 山田太郎', true]]) expect([t, namesSomebody(t, 'Who wrote the article?')]).toEqual([t, yes]);
  for (const [q, yes] of [['Who wrote it?', true], ['Who is the author of the paper?', true], ['Who first discovered it?', true], ['Who can apply?', false], ['Who owns my notes?', false], ['Who needs a permit?', false], ['Who gets an invoice?', false], ['When was it written?', false]]) expect([q, wantsName(q)]).toEqual([q, yes]); });
test('links and what the page shows as its title are no fields', () => { const d = stated(paper({ citation_title: 'Tides in narrow channels', citation_pdf_url: 'https://example.org/a.pdf', citation_author: 'Ines Okafor' }), 'Who wrote it?'); expect(d.blocks.filter(b => b.stated).map(b => b.text)).toEqual(['author | Ines Okafor']); const many = page('Quotes', p('Three quotes.'), { data: [{ kind: 'data', name: 'quotes', rows: [{ author: 'A' }, { author: 'B' }], keys: ['author'] }] }); expect(stated(many, 'Who is the author?').blocks).toBe(many.blocks); });

const CREW = h('Crew') + p(...Array.from({ length: 40 }, (_, i) => `Boat ${'abcdefghijklmnopqrstuvwxyz'[i % 26]} has a cook and a helmsman who like the sea.`));
const LOG = page('Marlin changelog', '<table><tr><th>Release</th><th>Day</th></tr><tr><td>v3</td><td>4 March 2021</td></tr><tr><td>v4</td><td>19 August 2022</td></tr><tr><td>v5</td><td>7 January 2024</td></tr><tr><td>v5.1</td><td>30 April 2024</td></tr></table>' + h('Engines') + p('The V8 engine was tuned again.', 'Sales rose to 40 million in Q3 and fell to 31 million in Q4.') + CREW);
test('a short form and the full one are the same thing', () => {
  expect(wordsOf('[v5] and v1.12.134')).toEqual(expect.arrayContaining(['v5', 'version', '5', 'v1.12.134', '1.12.134'])); expect(wordsOf('Q3')).toEqual(['q3', 'quarter', '3']);
  for (const [q, a] of [['When was version 5 released?', '7 January 2024'], ['What is the date of v4?', '19 August 2022'], ['When did v5.1 come out?', '30 April 2024']]) { const r = answer(LOG, q); expect([q, r.exit, r.text.includes(a)]).toEqual([q, 0, true]); }
  const third = answer(LOG, 'How much were sales in the third quarter?'); expect([third.exit === 1, third.text.includes('40 million')]).toEqual([false, true]);
  const spelled = page('Marlin changelog', p('Version 5 came out on 7 January 2024.', 'Version 4 came out on 19 August 2022.') + CREW); for (const [q, a] of [['When did v5 come out?', '7 January 2024'], ['When did v4 come out?', '19 August 2022']]) { const r = answer(spelled, q); expect([q, r.exit, r.text.includes(a)]).toEqual([q, 0, true]); }
});
test('what only looks like a short form stays what it is', () => { expect(wordsOf('V8')).toEqual(['v8']); expect(wordsOf('Q7 S3 e2')).not.toContain('quarter'); const t = q => termsOf(indexOf(LOG), q).map(t => t.word); expect(t('What was done to V8?')).toContain('V8'); const r = answer(LOG, 'When was version 6 released?'); expect(r.exit).not.toBe(0); });
test('one of two is enough where a question chooses between them, and only there', () => {
  for (const [q, two] of [['Is the issue open or closed?', ['open', 'closed']], ['Is it free or paid?', ['free', 'paid']], ['Is coffee a fruit or a vegetable?', ['fruit', 'vegetable']], ['Does it run on Linux or Windows?', null], ['Is it fine on a phone or a TV?', null], ['Which files are larger, AOF or RDB?', null], ['Where can I eat or drink?', null]]) expect([q, eitherOf(q)]).toEqual([q, two]);
  const r = answer(NEWS, 'Is the bridge open or closed to motorbikes?'); expect([r.exit, r.text.includes('closed to motorbikes')]).toEqual([0, true]); const none = answer(page('Bridge', p('The bridge is 40 m long and made of oak.')), 'Is the bridge open or closed?'); expect(none.exit).not.toBe(0);
});
test('a day that was asked for has to be there', () => { const d = page('Marlin 5.2', p('Marlin 5.2 supports Node 20.10, 20.11 and 20.12 (as of 5.2.8). It is the latest release of its series.') + PATH), r = answer(d, 'When was Marlin 5.2 released?'); expect(r.exit).not.toBe(0); expect(r.text).toMatch(/UNCERTAIN|NOT FOUND/); expect(kindOf('What is the date of the second draft?')).toBe('date'); });
test('a day is no answer to where, not even as the second half of a question', () => {
  const d = page('Tide notes', '<table><tr><th>Stream:</th><td>Harbour office</td></tr><tr><th>Published:</th><td>June 2022</td></tr></table><p>The tide notation is defined in the Pilot Book of 1987.</p><p>The notes are for sailors.</p>');
  for (const q of ['Where was it published?', 'Which book defines the tide notation, and where is it published?']) { const r = answer(d, q); expect([q, r.exit]).not.toEqual([q, 0]); }
  expect(answer(d, 'When was it published?').text).toContain('June 2022');
  const e = page('Fair', '<p>The fair is held on 5 May 2026 at the old mill.</p>'); expect(answer(e, 'Where is the fair held?').exit).toBe(0);
});
// a price is not whole without what it is counted per, or what is still to be added
test('a line that says what all prices beside it include, or are counted per, comes with each of them', () => {
  const T = '<table><tr><th>Plan</th><th>Price</th></tr><tr><td>Solo</td><td>€4 a month</td></tr><tr><td>Team</td><td>€19 a month</td></tr></table>', q = 'How much is the Team plan?';
  for (const [before, after, line] of [['All prices are in euros and exclude VAT.', '', 'exclude VAT'], ['', 'Prices exclude VAT.', 'exclude VAT'], ['Prices are per user.', '', 'per user'], ['Alle Preise verstehen sich ohne MwSt.', '', 'MwSt']]) { const r = answer(page('Tern', h('Pricing') + (before && p(before)) + T + (after && p(after))), q); expect([r.exit, r.text.includes('€19'), r.text.includes(line)], r.text).toEqual([0, true, true]); }
  // what is said of something else, or says nothing about the price, stays away
  for (const other of [h('Hardware') + p('Hardware prices exclude VAT.'), p('Every plan includes support.')]) expect(answer(page('Tern', h('Pricing') + T + other), q).text).not.toMatch(/VAT|support/);
});
