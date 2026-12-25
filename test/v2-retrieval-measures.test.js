// what a page says in units and stock phrases, what is in a dish, and what changed between two versions
import { test, expect } from 'bun:test';
import { fromHtml } from '../src/page.js';
import { answer } from '../src/reply.js';
const ask = (title, body, q) => { const d = fromHtml(`<title>${title}</title><main><h1>${title}</h1>${body}</main>`, { url: 'https://example.org/' }); d.blocks.forEach((b, i) => b.id = i); d.page = [...d.blocks]; d.data = []; d.media ||= []; d.size = 1000; return answer(d, q); };
const p = (...t) => t.map(x => `<p>${x}</p>`).join(''), ul = (...t) => `<ul>${t.map(x => `<li>${x}</li>`).join('')}</ul>`, dl = o => `<dl>${Object.entries(o).map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
const says = (r, exit, ...t) => { expect([r.exit, r.text]).toEqual([exit, r.text]); for (const x of t) x[0] === '!' ? expect(r.text).not.toContain(x.slice(1)) : expect(r.text).toContain(x); };

test('a property is known by its unit, whatever the page calls it', () => {
  const fan = dl({ 'Air flow': '410 m³/h', 'Acoustic output': '31 dB(A)', 'Rated input': '38 W', Finish: 'white' }) + p('It stands on three feet and folds flat for the winter.');
  says(ask('Zephyr fan', fan, 'How loud is it?'), 0, '31 dB(A)', '!38 W'); says(ask('Zephyr fan', fan, 'What is the noise level of the Zephyr?'), 0, '31 dB(A)'); says(ask('Zephyr fan', fan, 'What is the power consumption?'), 0, '38 W', '!31 dB');
  says(ask('Zephyr fan', fan, 'Which is the quietest?'), 3, '31 dB(A)', 'compared');
  // nothing there is as good as nothing
  expect(ask('Zephyr fan', fan, 'What is the battery life?').exit).toBe(1); says(ask('Mill fan', p('It draws 40 W.', 'It has three speeds.'), 'How noisy is it?'), 1, '!40 W');
});
test('litres a day are no tank, and a mark at a figure is followed', () => {
  says(ask('Damp box', ul('Takes 9 litres a day', 'Water container: 1.8 l', '19 dB at night†') + p('† With the lid shut. 35 dB with it open.'), 'What is the tank size?'), 0, '1.8 l', '!9 litres');
  says(ask('Damp box', ul('Takes 9 litres a day', 'Water container: 1.8 l', '19 dB at night†') + p('† With the lid shut. 35 dB with it open.'), 'Compare noise and tank size'), 0, '19 dB', '35 dB', '1.8 l');
  expect(ask('Damp box', ul('Takes 9 litres a day', 'Two wheels'), 'What is the tank size?').exit).not.toBe(0);
});
test('whether there is any left is said in its own words', () => {
  const show = p('Doors open at 18:30.', 'Stalls tickets are £20. The gallery is fully booked. Standing places go on sale at the door.', 'Dogs are welcome in the foyer.');
  says(ask('Winter play', show, 'Can I still get gallery tickets?'), 0, 'fully booked'); says(ask('Winter play', show, 'Are there any gallery seats left?'), 0, 'fully booked');
  // the gallery is not the stalls
  expect(ask('Winter play', show, 'Can I still book the terrace?').exit).toBe(1);
  says(ask('Oak stool', p('€89') + p('Out of stock. Back in March.') + p('Made in Ghent from one plank.'), 'Is it in stock?'), 0, 'Out of stock');
});
test('a kind of food is found by what belongs to it', () => {
  const loaf = `<h2>Ingredients</h2>${ul('300 g spelt flour', '60 g walnuts', '200 ml oat milk', '1 tsp salt')}<h2>Method</h2>${p('Mix, wait and bake for 40 minutes.')}`;
  says(ask('Walnut-free? No: Seed loaf', loaf, 'Does it contain nuts?'), 0, 'walnuts', '!oat milk'); says(ask('Seed loaf', loaf, 'Is it gluten-free?'), 3, 'spelt flour');
  // oat milk is no milk
  expect(ask('Seed loaf', loaf, 'Does it contain dairy?').exit).toBe(1); expect(ask('Seed loaf', loaf, 'Does it contain eggs?').exit).toBe(1);
  // and a page that lists no ingredients is not searched for them
  expect(ask('Almond Street', p('Take tram 4 to Almond Street.', 'The gate is on the left.'), 'Does it contain nuts?').exit).toBe(1);
});
const log = `<h2>5.2.0 (2027-03-01)</h2>${ul('Exports run in the background.', 'The old key file is no longer read.')}<h2>5.1.0 (2027-01-10)</h2>${ul('New dark theme.')}<h2>5.0.0 (2026-10-02)</h2>${ul('Breaking: ids are strings.', 'Search is faster.')}<h2>4.9.0 (2026-06-20)</h2>${ul('Removed the ftp upload.')}`;
test('what lies between two versions is told version by version', () => {
  says(ask('Changes in Tern', log, 'What breaks when I go from 4.9 to 5.2?'), 0, 'ids are strings', 'no longer read', '!ftp upload', '!dark theme', '3 more changes'); says(ask('Changes in Tern', log, 'What changed since 5.0?'), 0, 'dark theme', 'background', '!ids are strings');
  says(ask('Changes in Tern', log, 'Did search change between 4.9 and 5.2?'), 0, 'Search is faster', '!dark theme');
  // a version that is not on the list, at either end
  says(ask('Changes in Tern', log, 'breaking changes from 4.9 to 6.0'), 3, 'ids are strings', '6.0 is not on the list'); says(ask('Changes in Tern', log, 'What breaks when upgrading from 2.0 to 5.2?'), 3, 'ftp upload', 'goes back to 4.9.0 only');
  says(ask('Changes in Tern', log, 'What is new in 5.1?'), 0, 'dark theme', '!background');
});
test('hours and years are no versions', () => { expect(ask('Changes in Tern', log + p('The office is open from 9 to 17.'), 'What changed in the office hours from 9 to 17?').text).not.toContain('ids are strings'); });
test('a price typed in two words is asked for like one in a sentence', () => {
  const pool = `<h2>Lockers</h2>${p('A locker is free up to two hours. After that it costs €3 a day.')}<h2>Towels</h2>${p('A towel costs €4.')}<h2>Older news</h2>${p('In 2023 the locker price was €2.')}`;
  says(ask('City pool', pool, 'locker price'), 0, '€3 a day'); says(ask('City pool', pool, 'cost of a towel'), 0, '€4', '!€3 a day'); expect(ask('City pool', pool, 'sauna price').exit).toBe(1);
});
test('how a question is put is not looked for on the page', () => {
  const inn = `<h2>Dogs</h2>${p('Dogs are not allowed in the breakfast room. They may sleep in the hut.')}<h2>Bikes</h2>${p('There is a shed for 12 bicycles.')}`;
  says(ask('Lake inn', inn, 'Can my dog come into the breakfast room?'), 0, 'not allowed'); expect(ask('Lake inn', inn, 'Can my horse come into the breakfast room?').exit).not.toBe(0);
});
test('whether a field has to be there is said of that field', () => {
  const form = `<h2>host</h2>${p('Where the relay is found.', 'Optional. Without it the relay on this machine is used.')}<h2>token</h2>${p('The token signs every call. It has 40 letters.')}<h2>name</h2>${p('A name is required.')}`;
  says(ask('Relay settings', form, 'Is the name optional?'), 0, 'A name is required', '!relay on this machine'); says(ask('Relay settings', form, 'Is the host required?'), 0, 'Optional.', '!name is required');
  // the page tells what the token does and not whether one can do without
  says(ask('Relay settings', form, 'Is the token required?'), 3, '40 letters', '!name is required'); expect(ask('Relay settings', form, 'Is the color required?').exit).not.toBe(0);
  const rows = '<table><tr><th>Field</th><th>Type</th><th>Required</th></tr><tr><td>host</td><td>text</td><td>no</td></tr><tr><td>name</td><td>text</td><td>yes</td></tr></table>'; says(ask('Relay settings', rows, 'Is host optional?'), 0, 'host | text | no', '!name | text'); says(ask('Relay settings', rows, 'Is the name required?'), 0, 'name | text | yes', '!host | text');
});
test('why it happens is asked about the trouble, and so is how to fix it', () => {
  const help = `<h2>ERR_TILT: the arm stopped</h2>${p('The floor under the machine moved, so the arm locked itself.', 'Fix: level the feet and press Reset twice.')}<h2>ERR_COLD: slow start</h2>${p('Below 5 °C the oil is thick.', 'Fix: wait ten minutes.')}`;
  says(ask('Arm trouble', help, 'The screen shows ERR_TILT. Why and how do I fix it?'), 0, 'so the arm locked itself', 'level the feet', '!wait ten minutes', '!does not say'); says(ask('Arm trouble', help, 'The screen shows ERR_TILT. Why?'), 0, 'so the arm locked itself', '!oil');
  says(ask('Arm trouble', help, 'The screen shows ERR_MELT. Why and how do I fix it?'), 1, '!level the feet');
});
test('since which version, without the word for being there', () => {
  const api = `<h2>resize(w, h)</h2>${p('Changes the size of the window.', 'New in version 2.4.')}<h2>close()</h2>${p('Closes the window.')}`; says(ask('Window API', api, 'Since which version is resize available?'), 0, 'version 2.4'); expect(ask('Window API', api, 'Since which version is close available?').exit).not.toBe(0);
});
test('a span of time or an age beside the word is not what was asked', () => {
  const tern = `<h2>Tern 9</h2>${p('Tern 9 supports any number of readers and one writer.', 'A write waits for 20 seconds at most.')}<h2>Tern 8</h2>${p('Tern 8 is supported until 1 May 2029.')}`;
  expect(ask('Tern', tern, 'How long is Tern 9 supported?').exit).not.toBe(0); says(ask('Tern', tern, 'How long is Tern 8 supported?'), 0, '1 May 2029');
  // an age there, and no price
  expect(ask('Reading club', p('The first group is for children between five and seven years.', 'The second group is for children from 8 to 12 years.', 'We meet in the red room.'), 'How much for a 7 year old?').exit).not.toBe(0);
  says(ask('Reading club', p('Children from 5 to 7 years pay €3.', 'Children from 8 to 12 years pay €5.', 'We meet in the red room.'), 'How much for a 7 year old?'), 0, '€3', '!€5');
});
test('that something can be had somewhere is no stock', () => {
  expect(ask('Lumen', p('The source code is publicly available on our own server.', 'Paid help costs €90 an hour.', 'Lumen draws maps.'), 'Is it in stock?').exit).not.toBe(0);
  expect(ask('Two guides', p('Version 2.0 builds on version 1.0 and adds nine rules.', 'It is used all over the world.', 'Read it before you begin.'), 'What changed between 1.0 and 2.0?').exit).not.toBe(1);
});
test('a source is named and not quoted as an answer', () => {
  const hill = p('Mount Tarn is 812 metres high.', 'A cable car goes up from the village.') + `<h2>References</h2>${ul('↑ Nadia Bell: The glacier on Mount Tarn is lost. Retrieved 4 May 2019.', '↑ Ivo Marsh: Walks around Tarn, p. 41.')}`;
  says(ask('Mount Tarn', hill, 'Is the glacier on Mount Tarn lost?'), 3, 'list of sources'); says(ask('Mount Tarn', hill, 'How high is Mount Tarn?'), 0, '812 metres');
  // a page called reference is no list of them
  says(ask('Reference', p('Set mode="?" to be asked each time.', 'Set mode="*" to use all of it.'), 'What does mode="*" do?'), 0, 'use all of it');
});
test('a line about something else that is available does not push the search aside', () => {
  const town = ['Tickets for the tram are sold at the yellow machines at every stop.', 'Taxis are available at the north gate.', ...Array.from({ length: 40 }, (_, i) => `House number ${i + 1} was built by a merchant in the old style.`)]; const r = ask('Old town', p(...town), 'Where can I buy tickets for the tram?'); expect(r.text).toContain('yellow machines');
  expect(ask('Old town', p(...town), 'Can I buy tickets for the tram at the airport?').text).toContain('yellow machines');
});
test('a guide from one version to the next is the list of what changed', () => {
  const guide = `<h2>Moving from 4 to 5</h2>${p('Set aside an hour.')}<h3>What stops working</h3>${ul('save() needs a path.', 'The old theme is gone.')}<h3>New</h3>${ul('Tabs can be pinned.')}<h2>Help</h2>${p('Write to the forum.')}`;
  says(ask('Quill manual', guide, 'What breaks when I upgrade from 4 to 5?'), 0, 'save() needs a path', 'old theme is gone', '!pinned', '!forum', '1 more under'); says(ask('Quill manual', guide, 'What is new?'), 0, 'pinned', '!needs a path'); expect(ask('Quill manual', guide, 'What breaks when I upgrade from 3 to 4?').exit).not.toBe(0);
});
test('a page that tells of no changes is not told as news, and an age is no figure to look for', () => {
  const shed = p('The shed holds 15 bicycles.', 'You can use it from dawn to dusk.', 'The roof is made of slate.');
  says(ask('The bicycle shed', shed, 'What is new?'), 3, 'no list of what is new'); expect(ask('The bicycle shed', shed, 'I am 15, can I use it?').exit).not.toBe(0);
  says(ask('Ferret 2.1 release notes', p('Ferret 2.1 digs faster.', 'It no longer needs a lamp.'), 'What is new?'), 0, 'digs faster');
});
test('a pasted message that the page only names is no answer, one that it explains is', () => {
  const kiln = p('Our kiln stops at 600 degrees and the panel shows F-31 probe lost. The door is shut and the fuse is fine.') + '<h2>2 replies</h2>' + p('Tighten the plug behind the panel. Mine was loose.', 'Same here, no idea.');
  says(ask('Kiln stops at night', kiln, 'F-31 probe lost'), 3, 'probe lost', 'neither a cause nor a way out'); says(ask('Kiln stops at night', kiln, 'What does F-31 mean?'), 3, 'what it means is not said');
  const list = '<h2>F-31 probe lost</h2>' + p('The plug behind the panel is loose.') + '<h2>F-32 door open</h2>' + p('Shut the door.'), rows = '<table><tr><th>Message</th><th>Meaning</th></tr><tr><td>F-31 probe lost</td><td>The plug behind the panel is loose</td></tr><tr><td>F-32 door open</td><td>Shut the door</td></tr></table>';
  for (const b of [list, rows]) says(ask('Messages', b, 'F-31 probe lost'), 0, 'plug behind the panel is loose'); says(ask('Upload help', p('The message "upload failed: quota exceeded" means that your space is full. Delete files or buy more.', 'Pictures are kept for a year.'), 'upload failed: quota exceeded'), 0, 'space is full');
  // words that are no message, and a code that is no error
  says(ask('Pier club', p('The pier is closed on Mondays in winter.'), 'closed on Mondays in winter'), 0, 'Mondays'); says(ask('Plug types', p('The C-13 is a plug for computers.', 'We sell C-13 cables in three lengths.'), 'What is C-13?'), 0, 'plug for computers');
});
