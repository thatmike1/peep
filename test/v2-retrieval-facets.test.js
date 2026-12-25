// several things asked in one breath, and what people ask of a whole page in other words than the page has. each part is answered or named.
// all pages here are made up
import { test, expect } from 'bun:test';
import { fromHtml } from '../src/page.js';
import { answer } from '../src/reply.js';
const page = (title, body) => { const d = fromHtml(`<!doctype html><html><head><title>${title}</title></head><body><main><h1>${title}</h1>${body}</main></body></html>`); d.blocks.forEach((b, i) => { b.id = i; }); d.page = [...d.blocks]; d.data = []; d.media ||= []; return d; };
const p = t => `<p>${t}</p>`, h = t => `<h2>${t}</h2>`, ul = (...L) => `<ul>${L.map(l => `<li>${l}</li>`).join('')}</ul>`, table = (head, ...rows) => `<table><tr>${head.map(c => `<th>${c}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;
const says = (d, q, exit, has = [], lacks = []) => { const r = answer(d, q), text = r.text; expect([r.exit, has.filter(x => !text.includes(x)), lacks.filter(x => text.includes(x))], `${q}\n${text}`).toEqual([exit, [], []]); };
import { traits, clauses, usage } from '../src/facets.js';
const HEATER = page('Fjord heater', p('€129') + h('Specifications') + table(['Weight', '4.2 kg'], ['Cable', '1.8 m'], ['Guarantee', '2 years']).replace(/<th>/g, '<td>').replace(/<\/th>/g, '</td>'));
test('"compare" with a list of traits asks for each of them', () => {
  for (const q of ['Compare price, weight and guarantee', 'What are the price, weight and guarantee?', 'price, weight and guarantee', 'Compare price and weight']) says(HEATER, q, 0, ['€129', '4.2 kg']);
  expect(traits('Compare Alder and Birch')).toBe(null); expect(traits('compare postgres and sqlite')).toBe(null); expect(traits('What is the capital and population of Chile?')).toBe(null);
});
test('a trait the page does not state is named, and the others stay', () => { says(HEATER, 'What are the price, weight, noise and guarantee?', 3, ['€129', '4.2 kg', '2 years', 'not stated on this page: noise']); const r = answer(HEATER, 'What are the noise, colour and speed?'); expect(r.exit, r.text).toBe(1); });
test('two things that are compared are still two things', () => { const d = page('Stoves', h('Ember') + p('Ember burns wood and heats 60 m² in an hour.') + h('Flint') + p('Flint burns pellets and heats 90 m² in an hour.')); says(d, 'Compare Ember and Flint', 0, ['wood', 'pellets']); });

const LIB = page('Tallow', p('Tallow is a template engine for Go that compiles templates ahead of time.') + p('It is not meant for templates that users write.') + h('Install') + '<pre>go get example.org/tallow</pre>' + h('First template') + p('Write a file and render it:') + '<pre>t := tallow.Must("hello.tl")\nt.Render(os.Stdout, "Ada")</pre>' + h('Core ideas') + '<h3>Slot</h3><p>A slot is a named hole in a template. It can have a default.</p><h3>Layer</h3><p>A layer is a template that fills the slots of another one.</p>');
test('an overview is cut into what it wants, in any order and wording', () => {
  says(LIB, 'What is this library and how do I use it?', 0, ['template engine', 'tallow.Must']); says(LIB, 'I am new to this. What is it, what are the key concepts and what does the code look like?', 0, ['template engine', 'A slot is', 'A layer is', 'tallow.Must']);
  says(LIB, 'What are the main concepts?', 0, ['A slot is', 'A layer is'], ['tallow.Must']); says(LIB, 'Show me example code', 0, ['tallow.Must'], ['A slot is']); says(LIB, 'When should I not use Tallow?', 0, ['not meant for templates that users write']);
  says(LIB, 'Overview with the main concepts and pricing', 3, ['template engine', 'A slot is', 'not stated on this page: what it costs']);
});
test('a question about one thing is not taken for one about the page', () => { for (const q of ['What does render() do and how do I use it?', 'What is WAL and how does it work?', 'What is the refund policy and who do I contact?', 'How do I use slots?', 'What is the price of the library card?']) expect([q, clauses(q)]).toEqual([q, null]); expect(usage('Show me the signature of render() and an example')).toBe('How do I use render()?'); expect(usage('Show me an example of a good letter')).toBe(''); });
test('a page that has no code or concepts says so', () => { const d = page('Rowing club', p('We row on the lake every Tuesday evening, and beginners are welcome.')); expect(answer(d, 'Show me example code').exit).toBe(1); expect(answer(d, 'What are the main concepts?').exit).toBe(1); });

const CONF = page('Settings', table(['Option', 'Default'], ['cache_size', '64 MB'], ['timeout', '30']) + p('Set the options in one file.'));
test('a name in code is written one way, and one that is not there is missed by its name', () => { for (const q of ['What does the retries option do?', 'What is the default of cache_limit?', 'What does cache.limit do?']) { const r = answer(CONF, q); expect([q, r.exit, /retries|cache_limit|cache\.limit/.test(r.text)], r.text).toEqual([q, 1, true]); } says(CONF, 'What is the default of cache_size?', 0, ['64 MB']); says(CONF, 'What is the default of the timeout option?', 0, ['30']); });
test('a short form is read as the page spells it, and the other way round', () => { const d = page('People', h('Ines Dahl') + p('Head of data protection and chief financial officer.') + h('Jon Reed') + p('CEO since 2021.')); says(d, 'Who is the CFO?', 0, ['Ines Dahl']); says(d, 'Who is the chief executive officer?', 0, ['Jon Reed']); expect(answer(d, 'Who is the CTO?').exit).toBe(1); });
test('phone support is no phone number', () => { says(page('Plans', table(['', 'Pine', 'Oak'], ['Phone support', 'No', 'Weekdays'])), 'Which plans have phone support?', 0, ['Weekdays']); expect(answer(page('Help', p('We offer phone support on weekdays.')), 'What is the phone number?').exit).not.toBe(0); });
test('no page knows when somebody was here last', () => { const r = answer(LIB, 'What changed since my last visit?'); expect([r.exit, r.text.includes('--changes')]).toEqual([1, true]); });
