// places that have a name of their own for what was asked: a declaration, the row of an option, a heading that tells the same trouble, a limit
// the asker's figure falls under. and what a page about one thing says of itself beside tiles for others
import { test, expect } from 'bun:test';
import { fromHtml } from '../src/page.js';
import { answer } from '../src/reply.js';

const page = (title, body, lang = 'en') => { const d = fromHtml(`<!doctype html><html lang="${lang}"><head><title>${title}</title></head><body><main><h1>${title}</h1>${body}</main></body></html>`, { url: 'https://example.org/' }); d.blocks.forEach((b, i) => { b.id = i; }); d.page = [...d.blocks]; d.data = []; d.media ||= []; d.size = 2000; return d; };
const p = (...t) => t.map(x => `<p>${x}</p>`).join(''), h = t => `<h2>${t}</h2>`, tb = (...R) => `<table>${R.map((r, i) => `<tr>${r.map(c => i ? `<td>${c}</td>` : `<th>${c}</th>`).join('')}</tr>`).join('')}</table>`, ul = (...t) => `<ul>${t.map(x => `<li>${x}</li>`).join('')}</ul>`;
const says = (r, exit, ...t) => { expect([r.exit, r.text]).toEqual([exit, r.text]); for (const x of t) x[0] === '!' ? expect(r.text).not.toContain(x.slice(1)) : expect(r.text).toContain(x); };

test('the signature of a call is its declaration, whole, and not a call of it', () => {
  const d = page('openStore', p('Opens a store, or makes one.') + '<pre>const store = await openStore("notes", { fresh: true })</pre><pre>function openStore(\n  name: string,\n  options?: StoreOptions,\n): Promise&lt;Store&gt;</pre>' + h('Options') + tb(['Name', 'Default'], ['fresh', 'false'], ['lock', 'true']));
  says(answer(d, 'What is the exact signature of openStore?'), 0, 'name: string,', 'options?: StoreOptions', '): Promise<Store>', '!{ fresh: true }');
  expect(answer(page('Opening', p('Use a store.') + '<pre>const s = await openStore("notes")</pre>'), 'What is the signature of openStore?').exit).not.toBe(0);
});
test('options named in the question bring their rows', () => {
  const d = page('From 4 to 5', p('Most programs need a few minutes.') + tb(['4', '5'], ['maxTries', 'tries, counts the first one too'], ['onDone', 'gone, wait for the promise'], ['quiet', 'log: false']) + h('Node') + p('Version 5 needs Node 20.'));
  says(answer(d, 'I pass maxTries: 3 and onDone in version 4. What do I write in version 5?'), 3, 'counts the first one too', 'wait for the promise', '!log: false');
  const r = answer(d, 'I pass onFinish: fn in version 4. What do I write in version 5?'); expect(r.exit).not.toBe(0); expect(r.text).not.toContain('wait for the promise');
});
test('trouble told in other words leads to the part that tells of it, and never for sure', () => {
  const d = page('When things go wrong', h('The first copy takes hours') + p('Small files are slow. Pack them first.') + h('Every copy keeps a whole core busy for minutes') + p('Checksums are made anew each time. Set <code>trust_dates = true</code>.') + h('The copy stops at once') + p('The disk is full.'));
  says(answer(d, 'Since the update each copy pins a core for minutes. What changed and what can I do?'), 3, 'trust_dates = true', '!The disk is full');
  expect(answer(d, 'My printer prints blue pages since yesterday. What can I do?').exit).toBe(1);
});
test('a figure of the asker falls under a limit that only some have', () => {
  const d = page('Poplatky ze psů', h('Psi') + tb(['', 'První pes', 'Každý další pes'], ['Běžná sazba', '300 Kč', '450 Kč'], ['Lidé nad 65 let', '100 Kč', '180 Kč']) + p('Poplatek je splatný do konce února.') + h('Odpady') + p('Děti do 6 let neplatí nic.'), 'cs');
  const r = answer(d, 'Kolik zaplatí důchodce, kterému je 71, za druhého psa?'); expect(r.exit).toBe(3); expect(r.text).toContain('Lidé nad 65 let | 100 Kč | 180 Kč');
});
test('when a thing does not fit is said under a heading of its own', () => {
  const d = page('tinyqueue', p('tinyqueue runs jobs in the process you have.') + h('When it fits') + ul('mail after a request', 'small pictures') + h('When it does not') + p('Jobs live in memory. A crash loses them.') + h('Install') + '<pre>npm install tinyqueue</pre>');
  says(answer(d, 'What is tinyqueue and when should I not use it?'), 0, 'runs jobs in the process', 'A crash loses them');
});
test('traits under other names are found, and the tiles at the end are not', () => {
  const d = page('Lumo wall lamp', p('€72', 'Bright enough for a hall.') + h('In numbers') + ul('Light: 480 lumens at 3000 K', 'CRI 90', 'Guaranteed for 3 years') + h('You may also like') + '<div><a href="/sol">Sol</a> €99 800 lm, CRI 97</div>'), bare = page('Nox wall lamp', p('€58') + h('In numbers') + ul('Light: 300 lumens', 'Weighs 600 g', 'Two-year warranty') + h('You may also like') + '<div><a href="/sol">Sol</a> €99 800 lm, CRI 97</div>');
  says(answer(d, 'Compare price, brightness, colour rendering and warranty of these lamps'), 0, '€72', '480 lumens', 'CRI 90', 'Guaranteed for 3 years', '!CRI 97');
  says(answer(bare, 'Compare price, brightness, colour rendering and warranty of these lamps'), 3, '€58', '300 lumens', 'colour rendering', '!CRI 97');
});
test('a budget brings the price along, and which one is the brightest is left to compare', () => { const d = page('Lumo wall lamp', p('€72') + ul('Light: 480 lumens at 3000 K', 'CRI 90')); says(answer(d, 'Which is the brightest lamp under €80?'), 3, '€72', '480 lumens'); });
test('a free plan is one of the plans', () => { const d = page('Plans', h('Free') + p('2 lists') + h('Home') + p('€3 a month') + p('20 lists') + h('Work') + p('€9 a month') + p('No limit') + h('Support') + p('By mail, on weekdays.')); says(answer(d, 'What plans are there and what do they cost?'), 0, 'Free', '2 lists', '€3 a month', '€9 a month', '!on weekdays'); });
test('a line about the same day in another part does not hide the hours', () => {
  const d = page('Knihovna', h('Otevírací doba') + tb(['Den', 'Hodiny'], ['Pondělí', '9:00–12:00'], ['Úterý', 'zavřeno'], ['Středa', '13:00–18:00'], ['Čtvrtek', '9:00–12:00']) + h('Čtení pro děti') + p('Čteme v pondělí a ve středu v dětském oddělení.'), 'cs');
  says(answer(d, 'Kdy je knihovna otevřená ve středu?'), 0, 'Středa | 13:00–18:00', '!Pondělí | 9:00'); const shut = page('Library', h('Hours') + tb(['Day', 'Hours'], ['Monday', '9:00–12:00'], ['Tuesday', '9:00–12:00'], ['Wednesday', '13:00–18:00']) + h('News') + p('On the first Wednesday of the month we stay closed.')); expect(answer(shut, 'When is the library open on Wednesday?').text).toContain('stay closed');
});
test('a line that has the missing word but another subject adds nothing', () => {
  const d = page('Town library', p('On Fridays the library closes at 19:00.') + h('Food') + p('In July the cafe closes at 15:00 on Fridays.')); expect(answer(d, 'What time does the library close on Fridays in July?').text).not.toContain('15:00');
  says(answer(page('Inn', p('Breakfast is served from 7 to 10.') + h('Rooms') + p('A double is £88, breakfast included.')), 'Is breakfast included in the price of a room?'), 3, '£88, breakfast included', '!from 7 to 10');
});
test('a part about holidays is no rival of the thing that is for hire', () => {
  const d = page('Clay house', h('Studio hire') + p('A wheel is 11 euros an hour.', 'A kiln is 34 euros an hour.') + h('Holidays') + p('On public holidays we charge 6 euros an hour extra for a wheel.')), kiln = answer(d, 'How much is a kiln per hour on a public holiday?');
  says(kiln, 3, 'A kiln is 34 euros an hour.'); says(answer(d, 'How much is a wheel per hour on a public holiday?'), 0, 'A wheel is 11 euros', '6 euros an hour extra');
});
test('what a post quotes says what it answers, and is not among its words', () => {
  const box = (a, b) => `<div class="comment"><b class="author">${a}</b>${b}</div>`, d = page('Kiln', box('Mia', p('The kiln door sticks.')) + box('Tom', '<blockquote>The kiln door sticks.</blockquote>' + p('Mine opens well since I oiled the hinge.')));
  const r = answer(d, 'What does Tom say about the kiln door?'); expect(r.units.flatMap(u => u.passages).flatMap(x => x.lines).filter(l => l.role === 'answer').map(l => l.text)).toEqual(['Mine opens well since I oiled the hinge.']);
});
test('a description that the page also holds out of sight moves no heading, whatever was asked before', () => {
  const told = 'Boats, oars and lessons by the lake since 1931.', d = page('Boats', `<p hidden>${told}</p>` + p('Boats for hire on the lake.') + h('Rowing boat') + '<h3>Hire</h3>' + p('£9 an hour', 'Seats 3.') + h('Pedal boat') + '<h3>Hire</h3>' + p('£14 an hour', 'Seats 4.')); d.desc = told;
  const over = () => d.blocks.map(b => b.home ?? -1), was = over(); for (const q of ['How long does the ferry take to the island?', 'What is the deposit for the pedal boat?', 'How much is the rowing boat per hour?']) { answer(d, q); expect([q, over()]).toEqual([q, was]); }
});
test('a figure is about what was asked, though the word is not said, and only of the one who gave it', () => {
  const box = (a, b) => `<div class="comment"><b class="author">${a}</b><p>${b}</p></div>`, d = page('Pizza at home', box('Jo Pike', 'I bake at 220 °C for nine minutes.') + box('Marek Dub', '180 °C, and twice as long.') + box('Rita Holm', 'I buy mine.'));
  says(answer(d, 'What temperature does Jo Pike use?'), 0, '220', '!180'); says(answer(d, 'What temperature does Marek Dub use?'), 0, '180', '!220'); const none = answer(d, 'What temperature does Rita Holm use?'); expect(none.exit).not.toBe(0); expect(none.text).not.toMatch(/220|180/);
});
test('a heading in the foot of a page is nobody who writes', () => {
  const d = fromHtml('<title>Hosting for small shops</title><main><h1>Hosting for small shops</h1><p>We run web shops for small firms.</p><p>From €9 a month.</p></main><footer><div class="comment"><b class="author">Company</b><p>About Jobs</p></div></footer>', { url: 'https://example.org/' }); d.blocks.forEach((b, i) => { b.id = i; }); d.page = [...d.blocks]; d.data = []; d.media ||= []; d.size = 2000;
  expect(answer(d, 'What does this company offer?').text).not.toContain('Company writes');
});
test('two parts of one name, and both of them asked', () => {
  const d = page('Vesta 9 and Vesta 9 Mini', h('Vesta 9') + ul('5,000 mAh battery', '212 g', 'From €749') + h('Vesta 9 Mini') + ul('3,900 mAh battery', '168 g', 'From €629'));
  says(answer(d, 'How heavy is the Vesta 9?'), 0, '212 g', '!168 g'); says(answer(d, 'How heavy is the Vesta 9 Mini?'), 0, '168 g', '!212 g'); const both = answer(d, 'How heavy are the Vesta 9 and the Vesta 9 Mini?').text; expect(both).toContain('212 g'); expect(both).toContain('168 g');
});
test('a day that the hours do not name', () => { const d = page('Brewery', h('Visits') + p('The long visit takes 2 hours.') + h('Hours') + p('Wednesday to Saturday, at 11:00 and at 15:00.')); says(answer(d, 'Is the brewery open on Monday?'), 3, 'Wednesday to Saturday', 'Monday is not among the days it names'); expect(answer(d, 'Is the brewery open on Friday?').text).not.toContain('not among'); });
test('the one place that has a word the answer lacks is shown with it', () => { const d = page('Sleep and screens', p('We followed 412 teenagers.') + h('What others say') + p('Thirty-four minutes is a lot.', 'Prof. Ulla Berg, who was not part of the study') + h('Funding') + p('Paid for by the national health fund.')); says(answer(d, 'Who paid for the study?'), 3, 'national health fund');
  const camp = page('Lake camp', h('Camping') + p('A tent costs 9 euros per night.') + h('Boats') + tb(['Boat', 'One hour', 'One day'], ['Canoe', '8', '30'], ['Rowing boat', '9', '35'])); says(answer(camp, 'How much does a canoe cost for a day?'), 3, 'Canoe | 8 | 30', '!A tent'); });
test('half a question without an answer on a short page brings the page', () => { const d = page('Service level', p('Your shop can be reached 99.9% of every month on Team and 99.95% on Harbour. Start has no promise.', 'If we miss it, you get 10% of the fee back for every full hour below the promise.', 'Write to billing within 14 days.')); says(answer(d, 'What uptime do I get on Start and what do I get back if they miss it on Harbour?'), 3, 'Start has no promise', '10% of the fee back'); });
test('a row and a column that are both named are found, though the cell is a bare figure', () => { const camp = page('Lake camp', h('Boats') + tb(['Boat', 'One hour', 'One day'], ['Canoe', '8', '30'], ['Rowing boat', '9', '35'])); says(answer(camp, 'How much does a canoe cost for a day?'), 3, 'One day', 'Canoe | 8 | 30', '!Rowing'); expect(answer(camp, 'How heavy is the canoe?').exit).not.toBe(0); expect(answer(camp, 'How much does a sailing dinghy cost for a day?').text).not.toContain('30'); });
test('a line that names another thing of the page is not brought in for its many words', () => {
  const d = page('Old mill', h('Mill') + p('Open daily from 10:15 to 16:45.') + h('Bakery') + p('Open daily from 7:05 to 13:30.') + h('News') + p('The bakery stays shut on 14 October.', 'The mill has a new wheel.'));
  says(answer(d, 'When does the mill open on 14 October?'), 3, '10:15 to 16:45', '!stays shut'); expect(answer(d, 'Is the bakery open on 14 October?').text).toContain('stays shut on 14 October');
});
