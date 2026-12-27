// exit 0 stands for the very thing that was asked: the default of that one setting, which ones there are and not a sample of them, and the line about the place or
// the system of the question and not about its neighbour. where the page does not say it, the nearest lines come with a warning. every page is made up
import { describe, expect, test } from 'bun:test';
import { fromHtml } from '../src/page.js';
import { answer } from '../src/reply.js';
import { asksDefault, defaultOf, unheld } from '../src/asked.js';
import { evidence, pointers } from '../src/view.js';
import { indexOf } from '../src/seek.js';

const page = (title, body, lang = 'en') => { const d = fromHtml(`<!doctype html><html lang="${lang}"><head><title>${title}</title></head><body><main><h1>${title}</h1>${body}</main></body></html>`, { url: 'https://example.org/x' }); d.blocks.forEach((b, i) => { b.id = i; }); d.page = [...d.blocks]; d.data = []; d.media ||= []; d.size = 2000; return d; };
const p = (...t) => t.map(x => `<p>${x}</p>`).join(''), h = (t, n = 2) => `<h${n}>${t}</h${n}>`, list = (...t) => `<ul>${t.map(x => `<li>${x}</li>`).join('')}</ul>`, pre = t => `<pre>${t}</pre>`, terms = (...r) => `<dl>${r.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
const table = (head, ...rows) => `<table><tr>${head.map(x => `<th>${x}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</table>`;
// the same page is asked as it is and with a long tail, for a short one is read in another way than a long one
const tail = h('Visitors') + p(...Array.from({ length: 40 }, (_, i) => `Visitor ${i + 1} came by boat ${i % 5 + 1} and stayed for the evening.`));
const roles = (r, role) => (r.units || []).flatMap(u => u.passages.flatMap(g => g.lines)).filter(l => l.role === role).map(l => l.text);
// `has` is printed, `never` is in no line that is given for an answer. a warning always has its reason
const asks = (title, body, question, exit, has = [], never = [], lang) => { for (const more of ['', tail]) { const r = answer(page(title, body + more, lang), question), said = roles(r, 'answer'); expect({ question, exit: [exit].flat().includes(r.exit) ? exit : r.exit, missing: has.filter(x => !r.text.includes(x)), wrong: r.exit === 0 ? never.filter(x => said.some(s => s.includes(x))) : [], text: r.text }).toEqual({ question, exit, missing: [], wrong: [], text: r.text }); if (exit === 3) expect(r.text).toMatch(/\[(?:UNCERTAIN|PARTIAL)[:\s]/); } };

describe('the default of a setting', () => {
  const LOOM = h('Picking up a half-done cloth') + p('A cloth that was taken off the loom begins again from the first row. The new one has the default values of everything that is not named, for example rows=300, and thread_gap is read from the old card.') + h('Try it') + pre('weave(cloth="scarf", rows=300, thread_gap=11)') + h('Weaving') + table(['Name', 'Kind', 'Default', 'Meaning'], ['rows', 'number', '300', 'Rows of the finished cloth.'], ['thread_gap', 'number', '14', 'Gap between threads in tenths of a millimetre. An old card may bring another one, and for wool it is 22.'], ['thread_gap_edge', 'number', '6', 'The gap at both edges.'], ['card', 'text', '', 'The card to read.']) + h('Before you ask') + table(['Name', 'Seen', 'Advice'], ['thread_gap', '11', 'Wider gaps weave faster.']);
  test('is the row that has its name, with all that the row says', () => {
    asks('Loom', LOOM, 'What is the default value of thread_gap for weaving?', 0, ['thread_gap | number | 14', 'for wool it is 22'], ['half-done', 'taken off', 'thread_gap_edge', 'Wider gaps', 'weave(']);
    asks('Loom', LOOM, 'What is the default thread gap?', 0, ['| 14 |'], ['taken off', '| 6 |']); asks('Loom', LOOM, 'What is the default of thread_gap_edge?', 0, ['| 6 |'], ['| 14 |']); asks('Loom', LOOM, 'What is the default number of rows?', 0, ['rows | number | 300'], ['| 14 |']);
  });
  test('an empty cell, a setting without one and an example are none', () => { asks('Loom', LOOM, 'What is the default value of card?', 3, ['it gives no default for “card”']); asks('Loom', h('Weaving') + p('Every cloth has default values. Set thread_gap by hand.') + pre('weave(thread_gap=11)'), 'What is the default value of thread_gap?', 3); });
  test('two tables with two values: the one that the question names, or both and no choice', () => {
    const two = h('Weaving') + table(['Name', 'Default'], ['thread_gap', '14']) + h('Knitting') + table(['Name', 'Default'], ['thread_gap', '31']);
    asks('Loom', two, 'What is the default thread_gap for knitting?', 0, ['31'], ['14']); asks('Loom', two, 'What is the default thread_gap?', 3, ['14', '31', 'more than one default']);
  });
  test('an option in a list of terms, a line of a list, and prose that says it in one clause', () => {
    const line = terms(['--thread-gap N', 'Gap between threads (default: 14).'], ['--thread-gap-edge N', 'The gap at both edges. Defaults to 6.'], ['--rows N', 'Rows of the finished cloth.']);
    asks('Loom', line, 'What is the default of --thread-gap?', 0, ['default: 14'], ['Defaults to 6']); asks('Loom', line, 'What is the default of --rows?', 3, ['it gives no default for “rows”']);
    asks('Loom', list('<code>try_limit</code> (number, default 7): how often a torn thread is tied', '<code>try_limit_hard</code> (number, default 90): never more than this'), 'What is the default value of try_limit?', 0, ['default 7'], ['default 90']);
    asks('Loom', p('The loom holds its warp with a pull of 40 newtons by default, and it can be set from 10 to 90.', 'Most cloths have 12 threads.'), 'What is the default pull of the warp?', 0, ['40 newtons'], ['12 threads']);
  });
  test('in czech and german', () => {
    const cs = h('Navázání') + p('Sundaná látka začíná znovu od první řady, s výchozími hodnotami všeho, co není uvedeno, například počet_řad=300 (mezera_nití se vezme ze staré karty).') + h('Tkaní') + table(['Jméno', 'Výchozí hodnota', 'Význam'], ['počet_řad', '300', 'Řady hotové látky.'], ['mezera_nití', '14', 'Mezera v desetinách milimetru. Pro vlnu je to 22.']);
    asks('Stav', cs, 'Jaká je výchozí hodnota mezera_nití?', 0, ['mezera_nití | 14', 'Pro vlnu je to 22'], ['Sundaná', '300'], 'cs'); asks('Webstuhl', table(['Name', 'Standardwert'], ['fadenabstand', '14'], ['reihen', '300']), 'Was ist der Standardwert von fadenabstand?', 0, ['14'], ['300'], 'de');
  });
  test('a default that is a word, or is told in the next sentence', () => {
    asks('Loom', p('The default yarn is linen. Two others come with it.'), 'What is the default yarn?', 0, ['linen']); asks('Loom', p('The loom is in slow mode by default, and a switch makes it fast.'), 'What is the default mode of the loom?', 0, ['slow mode']); asks('Loom', terms(['--yarn NAME', 'The yarn of the cloth. Defaults to linen.'], ['--dye NAME', 'The colour of the cloth.']), 'What is the default of --yarn?', 0, ['Defaults to linen']);
    asks('Loom', p('A number behind the name is the queue size of the shuttle. The default is zero, and such a shuttle has no queue.'), 'What is the default queue size of a shuttle?', 0, ['The default is zero']); asks('Loom', p('The default yarn is set in the options.'), 'What is the default yarn?', 3, ['it gives no default for “yarn”']); asks('Stav', p('Výchozí příze je lněná.'), 'Jaká je výchozí příze?', 0, ['lněná'], [], 'cs');
  });
  test('two settings at once, and one beside another question', () => {
    asks('Loom', LOOM, 'What are the defaults of thread_gap and rows?', 0, ['| 14 |', '| 300 |'], ['taken off', '| 6 |']); asks('Loom', LOOM, 'What are the defaults of rows and card?', 3, ['| 300 |', 'it gives no default for “card”']);
    asks('Loom', h('Cost') + p('The loom costs 900 crowns.') + LOOM, 'What is the default value of thread_gap, and how much does the loom cost?', 0, ['| 14 |', '900 crowns'], ['taken off']);
  });
  test('a question that only has the word in it is no such question', () => { const ix = indexOf(page('Loom', LOOM)); expect(defaultOf(ix, 'Can the default thread_gap be changed?')).toBeNull(); expect(defaultOf(ix, 'What does thread_gap mean?')).toBeNull(); });
});

describe('which ones there are', () => {
  const DYE = h('Dyeing a scarf') + p('Dyeing a scarf again is common, and dip() does it.') + pre('from dyeworks import dip, Fixing\ndip(\n    scarf,\n    colour="blue",\n    fixing=Fixing.salt)') + p('Methods of the Basket class help with heavy scarves.') + h('Dyeing by marks') + p('A scarf with marks can be placed by them, for example for fixing and folding in one go.');
  test('a call that uses one is a sample, and is printed down to that one', () => { asks('Dye works', DYE, 'Which fixing methods can dip use?', 3, ['fixing=Fixing.salt', 'it does not say which “fixing methods”']); });
  test('a sentence and a list with its lead do say it', () => {
    for (const more of [p('dip() has three fixing methods: salt, vinegar and steam.'), p('These fixing methods can be used with dip():') + list('salt', 'vinegar', 'steam')]) asks('Dye works', DYE + h('Fixing') + more, 'Which fixing methods can dip use?', 0, ['salt', 'vinegar', 'steam'], ['Basket', 'scarf']);
  });
  test('a list or a table of them that does not say whose they are is given, and that is told. on a page about that one it is sure', () => {
    for (const more of [h('Fixing methods') + list('salt', 'vinegar', 'steam'), h('Fixing') + table(['Fixing method', 'Good for'], ['salt', 'cotton'], ['vinegar', 'wool'])]) { asks('Dye works', DYE + more, 'Which fixing methods can dip use?', 3, ['salt', 'vinegar', 'it does not say this of “dip”']); asks('dip()', p('Colours a scarf.') + more, 'Which fixing methods can dip use?', 0, ['salt', 'vinegar']); }
  });
  test('a page that only says that there are some is not sure', () => { asks('Dye works', p('dip() can use several fixing methods, see the page on fixing.'), 'Which fixing methods can dip use?', 3); asks('Audio walk', p('The audio walk can be borrowed at the desk.', 'Its languages are on the poster.'), 'Which languages is the audio walk available in?', 3); });
  test('what needs no such word stays sure: a row of things, one by its number, a line that has all the rest', () => {
    asks('Mill office', p('The editor opens PNG, JPEG and TIFF images.', 'It saves to PNG only.'), 'Which images does the editor open?', 0, ['PNG, JPEG and TIFF']); asks('Ferries', p('Bus 12 goes to the harbour every 20 minutes. Bus 9 goes to the hill.'), 'Which bus goes to the harbour?', 0, ['Bus 12']); asks('Ferries', p('The ferry to Lund leaves from pier 4. Pier 7 is for freight.'), 'Which pier does the ferry to Lund leave from?', 0, ['pier 4']);
    asks('Audio walk', p('The audio walk is available in English, Polish and Latvian.'), 'Which languages is the audio walk available in?', 0, ['Polish']);
  });
  test('in czech and french', () => {
    asks('Barvírna', p('Barvírna nabízí tyto způsoby ustálení: sůl, ocet a pára.'), 'Které způsoby ustálení barvírna nabízí?', 0, ['sůl, ocet a pára'], [], 'cs'); asks('Barvírna', p('Šátky se barví dvakrát. Způsoby skládání šátků popisuje jiná stránka.') + pre('namoc(šátek, ustálení=sůl)'), 'Které způsoby ustálení barvírna nabízí?', 3, [], [], 'cs');
    asks('Teinturerie', p('La cuve utilise trois méthodes de fixage : sel, vinaigre et vapeur.'), 'Quelles méthodes de fixage la cuve utilise-t-elle ?', 0, ['sel, vinaigre et vapeur'], [], 'fr');
  });
});

describe('of the thing that was asked about', () => {
  const NETS = h('2.1 Net LK-NET') + p('The mines were measured in the old Lomnice net (LK-NET), which is defined by the Orel frame and by a row of stones that an earlier survey had set.', 'Numbers of the Orel frame:') + h('2.2 Net V-40') + p('Net V-40 is measured on the Baum frame.', 'After 1961 every stone of LK-NET was measured in it too, and where they stood on the frame was close to what the neighbours had. The mines used it, and LK-NET took nothing from it.');
  test('the definition is the answer, and not the history of another system that names it', () => { for (const q of ['Which frame does LK-NET use?', 'Which frame defines LK-NET?']) asks('Mine nets', NETS, q, 0, ['Orel frame'], ['After 1961', 'Baum']); asks('Mine nets', NETS, 'Which frame does V-40 use?', 0, ['Baum frame'], ['Orel']); });
  test('without the definition the history is no answer', () => { asks('Mine nets', NETS.slice(NETS.indexOf('<h2>2.2')), 'Which frame does LK-NET use?', 3); });
  test('with the endings of czech words', () => {
    const cs = h('2.1 Síť LK-NET') + p('Doly se měřily ve staré lomnické síti (LK-NET), která je určena Orlovým rámem a řadou kamenů z dřívějšího měření.', 'Čísla Orlova rámu:') + h('2.2 Síť V-40') + p('Síť V-40 používá Baumův rám.', 'Po roce 1961 se v ní změřily i všechny kameny LK-NET a jejich poloha na rámu se blížila sousedům. Sloužila dolům a pro LK-NET se z ní nic nevzalo.');
    // on the short page the verb stands in the other section, and that is told
    asks('Důlní sítě', cs, 'Jaký rám používá LK-NET?', [0, 3], ['Orlovým rámem'], ['Po roce 1961', 'Baumův'], 'cs'); asks('Důlní sítě', cs, 'Jaký rám používá V-40?', 0, ['Baumův rám'], ['Orlovým'], 'cs');
  });
  test('a rule for the readers of another town is not theirs', () => {
    const other = h('Glass') + h('For homes in Westbrook', 3) + p('Glass is collected every second Tuesday.'), own = h('For homes in Eastbrook', 3) + p('Glass is collected every Friday.');
    const r = answer(page('Waste calendar', other + tail), 'How often is glass collected in Eastbrook?'); expect(r.exit).not.toBe(0); asks('Waste calendar', other + own, 'How often is glass collected in Eastbrook?', 0, ['every Friday'], ['second Tuesday']); asks('Waste calendar of Eastbrook', h('Glass') + p('Glass is collected every second Tuesday.'), 'How often is glass collected in Eastbrook?', 0, ['second Tuesday']);
  });
  test('a neighbour whose line alone has a word of the question leaves a doubt behind', () => {
    const ovens = h('The bread oven') + p('The bread oven takes 31 minutes.') + h('The small oven') + p('The small oven takes 74 minutes.', 'In winter the small oven takes 8 minutes longer.'); asks('Mill house', ovens, 'How long does the bread oven take in winter?', 3, ['31 minutes']); asks('Mill house', ovens, 'How long does the bread oven take?', 0, ['31 minutes'], ['74', '8 minutes']);
    expect(answer(page('Mine nets', NETS), 'Which frame did LK-NET use after 1961?').exit).not.toBe(0);
  });
  const HOURS = h('Chart room') + p('The chart room is open Monday to Friday from 9:00 to 17:00.'), DAY = 'Is the chart room open on 29 December 2026?';
  test('whether it is open on a day: the closure of a neighbour does not say it, nor do the usual hours', () => {
    const shop = HOURS + h('Rope shop') + p('The rope shop is closed from 24 December 2026 to 3 January 2027.'); asks('Harbour house', shop, DAY, 3, ['Monday to Friday']); const r = answer(page('Harbour house', shop + tail), DAY); expect(roles(r, 'answer').join('\n')).not.toContain('rope shop is closed'); asks('Harbour house', HOURS, DAY, 3, ['Monday to Friday']);
  });
  test('the same as one part of a question of two', () => {
    const r = answer(page('Harbour house', HOURS + p('Entry costs 4 euros.') + h('Rope shop') + p('The rope shop is closed from 24 December 2026 to 3 January 2027.') + tail), 'How much is entry to the chart room, and is it open on 29 December 2026?');
    expect(r.exit).toBe(3); expect(r.units.map(u => u.state)).toEqual(['full', 'partial']); expect(r.text).toContain('4 euros'); expect(r.text).toContain('“Rope shop” is not said of what was asked');
  });
  test('its own closure does', () => { asks('Harbour house', HOURS + p('From 24 December 2026 to 3 January 2027 the chart room is closed.'), DAY, 0, ['the chart room is closed']); });
});

describe('a text that the page hides right beside the answer', () => {
  const bubble = (shown, hidden, after = '') => page('Boat hire', `${h('What comes with a season ticket')}<ul><li>Free mooring<span style="visibility:hidden">${hidden}</span></li></ul>${p(shown)}${after}`), Q = 'Is mooring free with a season ticket?';
  test('puts a sure reply in doubt where it is about the same and has a limit or a price that is not shown', () => {
    for (const t of ['Mooring is free for the first 12 nights.', 'Mooring by day is free. A night costs 9 euros.']) { const r = answer(bubble('Tickets are sold at the pier.', t), Q); expect(r.exit).toBe(3); expect(r.text).toContain('Free mooring'); expect(r.text).toContain('the page hides a text right beside it'); expect(r.text).not.toContain(t); }
  });
  test('and leaves it alone where it only says the same, is about something else, or is shown as well', () => {
    for (const [shown, t] of [['Tickets are sold at the pier.', 'Free mooring with every season ticket.'], ['Tickets are sold at the pier.', 'Only 12 lockers are left.'], ['Mooring is free for the first 12 nights.', 'Mooring is free for the first 12 nights.']]) expect(answer(bubble(shown, t), Q).text).not.toContain('the page hides a text');
  });
});

test('as data the nearest lines of a doubt are the closest ones, and none of them is an answer', () => {
  const d = page('Dye works', p('Dyeing a scarf again is common, and dip() does it.') + pre('dip(\n    scarf,\n    fixing=Fixing.salt)') + p('Methods of the Basket class help with heavy scarves.') + tail), r = answer(d, 'Which fixing methods can dip use?'), lines = pointers(r.units.map(u => ({ ...u, state: u.state === 'full' ? 'answered' : 'partial' }))).flatMap(u => u.passages.flatMap(g => g.lines));
  expect(r.exit).toBe(3); expect(lines.some(l => l.role === 'answer')).toBe(false); expect(lines.some(l => l.role === 'closest')).toBe(true);
});
test('a comparison is answered by a line for each side', () => { asks('Tents', h('Weights') + table(['Tent', 'Weight'], ['Heron', '2.1 kg'], ['Plover', '3.4 kg']), 'What is the difference in weight between Heron and Plover?', 0, ['2.1 kg', '3.4 kg']); });
test('the check leaves other questions alone', () => { const ix = indexOf(page('Mill', p('The mill opens at 9:00.', 'Dogs are welcome on a lead.'))); for (const q of ['When does the mill open?', 'Are dogs allowed?', 'How much is a ticket?', 'What is the mill?']) expect(unheld(ix, q, [1], [1])).toBeNull(); });
describe('a name with the word in it, and the verbs of another language', () => {
  test('a file, a rule or an option that is called default is no question for a default', () => {
    const FILES = h('Building') + p('If a file named default.vela lies in the main folder, the loom uses it to choose the pattern of the cloth.', 'The first run is slow.'), Q = 'What does the loom do with a file called default.vela?';
    asks('Loom', FILES, Q, 0, ['choose the pattern'], ['slow']); asks('Loom', p('The default-thread rule names the thread that a cloth gets when it has no rule of its own.'), 'What does the default-thread rule name?', 0, ['no rule of its own']);
    asks('Loom', p('The default profile holds the patterns twill and satin.'), 'What does the default profile hold?', 0, ['twill and satin']); asks('Stav', p('Výchozí profil obsahuje vzory kepr a atlas.'), 'Co obsahuje výchozí profil?', 0, ['kepr a atlas'], [], 'cs');
  });
  test('and the default of a thing is asked for as before, also of one with such a name', () => {
    for (const q of ['What is the default of default_gap?', 'What is the default-value of rows?', 'What does the width default to?', 'Which file does the loom take by default, main.vela or default.vela?', 'What does the default value of rows depend on?', 'Jaká je výchozí šířka?', 'Co je výchozí hodnota rows?']) expect([q, asksDefault(q)]).toEqual([q, true]);
    for (const q of ['What does default.vela do?', 'What does --default-gap do?', 'What is in /etc/default/loom?', 'What does the file named default do?', 'What does the default profile do?']) expect([q, asksDefault(q)]).toEqual([q, false]);
    asks('Loom', p('The loom has default values for most settings, such as rows=300. The thread_gap of the last cloth is kept.') + pre('weave(thread_gap=11)'), 'What is the default value of thread_gap?', 3); asks('Loom', p('The pace defaults to slow.', 'The width is set by hand with a wheel.'), 'What does the width default to?', 3);
    asks('Loom', table(['Setting', 'Default', 'Meaning'], ['default_gap', '', 'Gap between threads.'], ['rows', '300', 'Rows of the cloth.']), 'What is the default of default_gap?', 3, ['it gives no default']);
  });
  test('"do roku" and "se používala" are no part of the thing that is asked for', () => {
    asks('Pekárna', p('V pekárně se do roku 1990 používala žitná mouka, potom pšeničná.', 'Pec stojí na dvoře.'), 'Jaká mouka se používala do roku 1990?', 0, ['žitná mouka'], ['Pec'], 'cs'); asks('Sbírka', p('Do sbírky se dostal obraz Zimní pole, který se maloval dva roky.'), 'Který obraz se dostal do sbírky?', 0, ['Zimní pole'], [], 'cs');
    asks('Dílna', p('V dílně se lepí tři druhy dřeva: buk, dub a jasan.'), 'Které druhy dřeva se v dílně lepí?', 0, ['buk, dub a jasan'], [], 'cs');
    // none of these lines has the verb of the question, and each has the thing and says which one it was
    for (const [title, line, q, has] of [['Mlýn', 'Mlýnský kámen z Hořic mlel obilí do roku 1920.', 'Jaký kámen se používal do roku 1920?', 'z Hořic'], ['Sady', 'V sadech do roku 1960 převládala odrůda Panenské.', 'Která odrůda se tu pěstovala do roku 1960?', 'Panenské'], ['Pekárna', 'Žitná mouka byla až do roku 1990 hlavní surovinou pekárny.', 'Jaká mouka se používala do roku 1990?', 'Žitná']]) asks(title, p(line, 'Dnes tu roste tráva.'), q, 0, [has], ['tráva'], 'cs');
  });
  test('and a line that has the thing and does not say which one keeps its warning', () => {
    asks('Dílna', p('V dílně se lepí dřevo. Druhy dřeva popisuje jiná stránka.'), 'Které druhy dřeva se v dílně lepí?', 3, ['it does not say which “druhy dřeva”'], [], 'cs'); asks('Sbírka', p('Obraz se do sbírky dostal až po opravě rámu.'), 'Který obraz se dostal do sbírky?', 3, [], [], 'cs');
    asks('Pekárna', p('Mouka se do roku 1990 vozila z mlýna na voze.', 'Pec stojí na dvoře.'), 'Jaká mouka se používala do roku 1990?', 3, [], [], 'cs'); asks('Färberei', p('Die Färberei verwendet drei Mittel: Salz, Essig und Dampf.'), 'Welche Mittel verwendet die Färberei?', 0, ['Salz, Essig und Dampf'], [], 'de');
  });
});
