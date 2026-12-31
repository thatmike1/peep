import { test, expect } from 'bun:test';
import { read, search, hits, saved } from './context-kit.js';

test('the cave answer includes the ID requirement in its own section, with the original IDs', async () => {
  const page = import.meta.dir + '/../benchmark/pages/havrani-komora.html';
  const ask = (...args) => Bun.spawnSync([process.execPath, import.meta.dir + '/../peep.js', '--file', page, ...args],
    { env: { ...process.env, WEB_READER_NO_MODEL: '1' } }).stdout.toString();
  const question = 'Kolik stojí vstupné na dlouhý okruh pro studenty?', answer = ask(question);
  expect(answer).toMatch(/Dlouhý okruh[^]*Studenti a senioři \| 430 Kč[^]*Slevy a příplatky[^]*jen s platným průkazem/);
  expect(answer).not.toContain('140 Kč');
  expect(answer).not.toContain('Skupiny nad');
  const data = JSON.parse(ask(question, '--json')), found = JSON.parse(ask('--find', 'student', '--json'));
  expect(data.exit).toBe(0);
  expect(found.count).toBe(3);
  const rule = data.parts[0].passages.flatMap(p => p.lines).find(l => l.text.includes('průkazem'));
  expect(rule).toMatchObject({ role: 'qualified', id: found.matches[2].id, path: ['Vstupné a prohlídky', 'Slevy a příplatky'] });
  expect(found.matches[1].context.some(c => c.id === rule.id)).toBe(true);
  expect(ask('--find', '430 Kč')).toContain('průkazem');
  expect(ask('--find', 'student').match(/Studentskou cenu/g)).toHaveLength(1);
  expect(ask('--section', found.matches[1].section)).not.toContain('průkazem');
});

test('eligibility follows a named rate without crossing to another tour or pass', () => {
  const html = '<h1>Prices</h1><h2>West crossing</h2><table><tr><th>Ticket<th>Price</tr><tr><td>Students<td>€18</tr><tr><td>Adults<td>€32</tr></table>' +
    '<h2>East crossing</h2><p>Students must book the east boat in advance.</p>' +
    '<h2>Discounts</h2><p>Students must carry a valid college card.</p><p>Pensioners must show proof of age.</p>'+
    '<p>Students on the East crossing must buy a day pass.</p><p hidden>Students must wear blue.</p>';
  const west = search(html, '€18');
  expect(west).toContain('valid college card');
  expect(west).not.toMatch(/east boat|day pass|Pensioners|wear blue/);
  expect(search(html, '€32')).not.toContain('card');
  expect(search(html, '€32')).not.toContain('proof of age');
});

test('a condition under another product with its own heading is not a shared rule', () => {
  const html = '<h2>Product One</h2><h3>Prices</h3><table><tr><td>Members<td>$23</tr></table>' +
    '<h2>Product Two</h2><h3>Discounts</h3><p>Members need a valid card.</p>';
  expect(search(html, '$23')).not.toContain('valid card');
});

test('a reduced-price row and its separately labelled list stay together', () => {
  const html = '<h2>Vstupné</h2><table><tr><td>Plné<td>580 Kč</tr><tr><td>Snížené<td>430 Kč</tr></table>' +
    '<p>SNÍŽENÉ VSTUPNÉ</p><ul><li>Hosté do 26 let po předložení dokladu.</li></ul>' +
    '<p>DĚTSKÉ VSTUPNÉ</p><ul><li>Děti do 15 let.</li></ul>';
  const low = search(html, '430');
  expect(low).toMatch(/SNÍŽENÉ VSTUPNÉ.*do 26 let/);
  expect(low).not.toContain('do 15 let');
  expect(search(html, '580')).not.toContain('dokladu');
  const single = html.split('<p>DĚTSKÉ')[0];
  expect(search(single, '430')).toMatch(/SNÍŽENÉ VSTUPNÉ.*do 26 let/);
  expect(hits(single, 'dokladu')[0].label).toBe('SNÍŽENÉ VSTUPNÉ');
  const wrong = single.replace('SNÍŽENÉ VSTUPNÉ', 'SNÍŽENÉ PARKOVNÉ');
  expect(search(wrong, '430')).not.toContain('dokladu');
  expect(hits(wrong, 'dokladu')[0].label).toBeUndefined();
});

test('a list can finish an explicit requirement without a colon', () => {
  const intro = '<h2>Student card</h2><p>The card must include</p>';
  const fields = '<ul><li>Full name</li><li>A recent photograph</li><li>Expiry date</li></ul>';
  expect(hits(intro + fields, 'Expiry date')[0].label).toBe('The card must include');
  expect(search(intro + fields, 'card must include')).toContain('A recent photograph');
  const czech = '<h2>Průkaz</h2><p>Průkaz <strong>musí obsahovat</strong></p><ul><li>Jméno žáka</li><li>Datum narození</li></ul>';
  expect(hits(czech, 'Datum narození')[0].label).toBe('Průkaz musí obsahovat');
  expect(search(czech, 'musí obsahovat')).toContain('Jméno žáka');
  expect(search(intro + '<h3>Elsewhere</h3>' + fields, 'Expiry date')).not.toContain('must include');
  expect(hits('<p>The card must include a photo</p>' + fields, 'Expiry date')[0].label).toBeUndefined();
  expect(search(intro + fields.replace('ul>', 'ul hidden>'), 'card must include')).not.toContain('Expiry date');
});

test('a budget can drop a condition but cannot silently turn a partial answer into a sure one', () => {
  const html = '<h2>Fares</h2><table><tr><th>Ticket<th>Price</tr><tr><td>Students<td>€18</tr></table>' +
    '<h2>Discounts</h2><p>Students must carry a valid college card and present it at the counter before starting their return journey.</p>';
  const result = read(html, 'How much do students pay?', '--max', '100', '--json');
  expect(result.exit).toBe(3);
  expect(result.parts[0].cut).toBeTruthy();
});

test('a shared first word does not move a permit requirement onto a different product', () => {
  const page = '<h1>Tickets</h1><h2>Fares</h2><table><tr><th>Class<th>Charge</tr>' +
    '<tr><td>Student day pass<td>€105</tr><tr><td>Student parking permit<td>€127</tr></table>' +
    '<h2>Discounts</h2><p>Student parking permit must be purchased by phone.</p>' +
    '<p>Student day pass requires a seat reservation.</p><p>Students must carry valid ID.</p>';
  const pass = search(page, '€105'), permit = search(page, '€127');
  expect(pass).toContain('seat reservation');
  expect(pass).not.toContain('by phone');
  expect(permit).toContain('by phone');
  expect(permit).not.toContain('seat reservation');
  for (const text of [pass, permit]) expect(text).toContain('carry valid ID');
});

test('a product absent from the table cannot claim its only price through an adjective', () => {
  const page = '<h1>Entrance</h1><table><tr><td>Reduced admission<td>35 Kč</tr></table>' +
    '<h2>Conditions</h2><p>Reduced equipment rental requires advance notice.</p>';
  expect(hits(page, '35 Kč')[0].context).toBeUndefined();
});

test('a student rule belongs only to the student column when a particular price matches', () => {
  const page = '<h1>Lift prices</h1><h2>High season</h2><table><tr><th>Class<th>Adult<th>Students</tr>' +
    '<tr><th>One way</th><td>€42<td>€17</tr></table><h2>Discounts</h2><p>Students must carry valid ID.</p>';
  expect(search(page, '€42')).not.toContain('carry valid ID');
  expect(search(page, '€17')).toContain('carry valid ID');
  expect(search(page, 'One way')).toContain('carry valid ID');
});

test('a price introducing alternative proofs of eligibility includes each option and the consequence', () => {
  const page = '<h2>Riverside</h2><p>Travel for €0 requires one of these documents:</p>' +
    '<ul><li>A blue card</li><li>A local school certificate</li></ul>' +
    '<p>Without one of these documents you must pay the full fare.</p><h2>Hill</h2>' +
    '<p>Without proof you must pay a €2 supplement.</p>';
  const terms = hits(page, '€0')[0].context;
  expect(terms?.map(l => l.text)).toEqual([
    'A blue card', 'A local school certificate', 'Without one of these documents you must pay the full fare.']);
  const card = hits(page, 'blue card')[0];
  expect(card.label).toContain('Travel for €0');
  expect(card.context?.map(l => l.text)).toEqual(['Without one of these documents you must pay the full fare.']);
  const answer = read(page, 'What documents are required for travel for €0?');
  expect(answer).toContain('full fare');
});

test('a list of ordinary destinations or a hidden requirement is not a list of conditions', () => {
  const trips = '<p>Tickets cost €7 to:</p><ul><li>Elm</li><li>Oak</li></ul><p>If you visit you must register.</p>';
  const secret = '<p>Travel for €0 requires one of these documents:</p><ul hidden><li>A hidden code</li></ul>';
  expect(hits(trips, '€7')[0].context).toBeUndefined();
  expect(search(secret, '€0')).not.toContain('hidden code');
});

test('a series of prices can share one list, but a second table and list start over', () => {
  const table = (name, amount) => '<table><caption>' + name + ' ferry</caption>' +
    '<tr><td>Standard<td>€41</tr><tr><td>Reduced<td>€' + amount + '</tr></table>';
  const rule = note => '<p>Reduced fares:</p><ul><li>' + note + '</li></ul>';
  const west = '<h2>Fares</h2>' + table('West', 30), east = table('East', 23);
  const a = rule('Students under 25 with valid ID.'), b = rule('Residents must show their island pass.');
  const page = west + a + east + b;
  for (const result of [search(page, '€30'), read(page, 'How much is a reduced ticket on the West ferry?')]) {
    expect(result).toContain('valid ID');
    expect(result).not.toContain('island pass');
  }
  const [first, second] = hits(page, 'Reduced |');
  expect(first.context.map(x => x.text)).toEqual(['Students under 25 with valid ID.']);
  expect(second.context.map(x => x.text)).toEqual(['Residents must show their island pass.']);
  expect(search(west + east + b, '€30')).toContain('island pass');
});

test('a blanket rule on combining discounts travels with the reduced fare only', () => {
  const page = '<h2>Fares</h2><table><tr><th>Class<th>Charge</tr><tr><td>Standard<td>€105</tr>' +
    '<tr><td>Reduced fare<td>€85</tr></table><h2>Discounts</h2>' +
    '<p>Discounts cannot be combined.</p><p>Parking discounts cannot be combined with vouchers.</p>';
  const reduced = search(page, '€85');
  expect(reduced).toContain('Discounts cannot be combined.');
  expect(reduced).not.toContain('vouchers');
  expect(search(page, '€105')).not.toContain('combined');
  const cs = '<h2>Tarif</h2><table><tr><td>Plné<td>380 Kč</tr><tr><td>Snížené<td>240 Kč</tr></table>' +
    '<p>Skupiny nad 25 lidí mají slevu. Jednotlivé slevy nelze kombinovat.</p>';
  expect(search(cs, '240 Kč')).toContain('slevy nelze kombinovat');
  expect(search(cs, '380 Kč')).not.toContain('kombinovat');
});

test('a short eligibility list does not lose the exception between two recognised rules', () => {
  const page = '<h2>Fares</h2><table><tr><th>Class<th>Price</tr><tr><td>Standard<td>€41</tr>' +
    '<tr><td>Reduced<td>€15</tr></table><p>Reduced fares:</p>' +
    '<ul><li>Travellers under 20;</li><li>Local apprentices;</li><li>Visiting researchers with valid ID.</li></ul>' +
    '<p>Standard fares:</p><ul><li>Members aged 25 or older.</li></ul>';
  const terms = hits(page, '€15')[0].context;
  expect(terms.map(c => c.text)).toEqual(['Travellers under 20;', 'Local apprentices;', 'Visiting researchers with valid ID.']);
  expect(terms.every(c => c.label === 'Reduced fares:')).toBe(true);
  expect(search(page, '€41')).not.toContain('apprentices');
  expect(search(page.replace('Local apprentices;', 'Private hire €28;'), '€15')).not.toContain('Private hire');
  const other = page.replace('Local apprentices;', 'Hillside applicants must carry work papers;') +
    '<h2>Hillside</h2><p>Another area</p>';
  expect(search(other, '€15')).not.toContain('work papers');
  expect(search(page.replace('<li>Local apprentices;', '<li hidden>Local apprentices;'), '€15')).not.toContain('apprentices');
  expect(search(page.replace('Local apprentices;', 'A different venue. '.repeat(30)), '€15')).not.toContain('different venue');
});

test('a shared restriction naming a table or row group stays with that service', async () => {
  const { fromHtml } = await import('../src/page.js');
  const { qualifiers } = await import('../src/qualifiers.js');
  const rules = '<h2>Discounts</h2><p>Students must carry an island pass for the East ferry.</p>' +
    '<p>Students must show valid ID on the West ferry.</p><p>Students must book in advance.</p>';
  const west = '<tr><td>Students<td>€30</tr>', east = '<tr><td>Students<td>€23</tr>';
  const section = '<h2>Fares</h2>';
  for (const service of [
    '<table><caption>West ferry</caption>' + west + '</table><table><caption>East ferry</caption>' + east + '</table>',
    '<p>West ferry</p><table>' + west + '</table><p>East ferry</p><table>' + east + '</table>',
    '<table><tr><th colspan="2">West ferry</tr>' + west + '<tr><th colspan="2">East ferry</tr>' + east + '</table>',
    '<h2>Dock A</h2><table><caption>West ferry</caption>' + west + '</table>' +
      '<h2>Dock B</h2><table><caption>East ferry</caption>' + east + '</table>',
  ]) {
    const prices = html => {
      const B = fromHtml('<main>' + html + '</main>').blocks;
      return B.flatMap((b, i) => b.cells?.[0] === 'Students' ? [qualifiers(B, i).map(x => B[x.at].text).join(' ')] : []);
    };
    const page = section + service + rules;
    const [a, b] = prices(page);
    expect(a).toMatch(/valid ID.*book in advance/);
    expect(a).not.toContain('island pass');
    expect(b).toMatch(/island pass.*book in advance/);
    expect(b).not.toContain('valid ID');
    const [express, regular] = prices(page.replaceAll('West ferry', 'East ferry express'));
    expect(express).toBe(a.replace('West ferry', 'East ferry express'));
    expect(regular).toBe(b);
  }
});

test('the proof for a named pass belongs to the right age band, list item and place', async () => {
  const page = '<h1>Season passes</h1><h2>Pupils aged 12 to 18</h2><h3>Harbour pass</h3>' +
    '<p>For a harbour pass pupils need proof of age:</p><ul><li>A school card.</li><li>Exchange pupils may show a letter.</li></ul>' +
    '<h2>Students aged 18 to 26</h2><h3>Harbour pass</h3><p>Only full time students qualify for a harbour pass, as follows:</p>' +
    '<ul><li>Register at a college.</li><li>Renew enrolment each autumn.</li></ul>' +
    '<p>For a harbour pass students must show one of these documents:</p>' +
    '<ul><li>Campus badge valid for the current year.</li><li>Student certificate.</li>' +
    '<li>Exchange students studying abroad can only use an international card.</li></ul>' +
    '<p>Without proof the pass is void.</p><h3>River pass</h3>' +
    '<p>For a river pass students must show proof:</p><ul><li>Any photo ID.</li><li>Exchange students may provide an email.</li></ul>' +
    '<h2>Visitors aged 18 to 26</h2><h3>Harbour pass</h3>' +
    '<p>For a harbour pass visitors must show proof:</p><ul><li>A hotel receipt.</li><li>Exchange guests can use a letter.</li></ul>';
  const ask = await saved(page);
  const question = who => 'What proof must ' + who + ' studying abroad show for a Harbour pass?';
  for (const who of ['an exchange student aged 22', 'a 22-year-old exchange student', 'an exchange student aged 18 to 26']) {
    const reply = ask(question(who));
    expect(reply.exit).toBe(3);
    expect(reply.text).toMatch(/Students aged 18 to 26 > Harbour pass[^]*full time[^]*each autumn[^]*international card[^]*void/);
    expect(reply.text).not.toMatch(/school card|hotel receipt|photo ID|email|Campus badge/);
    const primary = reply.units.flatMap(u => u.passages.flatMap(p => p.lines)).filter(l => l.role === 'closest');
    expect(primary.map(l => l.text)).toEqual(['Exchange students studying abroad can only use an international card.']);
  }
  const { fromHtml } = await import('../src/page.js');
  const { indexOf } = await import('../src/seek.js');
  const { ageProof } = await import('../src/entries.js');
  const pick = (q, html = page) => ageProof(indexOf(fromHtml('<main>' + html + '</main>')), q);
  const q = question('an exchange student aged 22');
  expect(pick(q)?.at).toHaveLength(1);
  const options = await saved(page.replace('can only use', 'can also use'));
  expect(options(q).text).toMatch(/Campus badge[^]*Student certificate[^]*international card/);
  for (const changed of ['aged 29', 'aged 19 to 21', 'aged 22 months', 'aged 22 and 23']) {
    expect(pick(q.replace('aged 22', changed))).toBeFalsy();
  }
  expect(pick(q.replace('student', 'worker'))).toBeFalsy();
  expect(pick(q.replace('Harbour', 'Harbour or River'))).toBeFalsy();
  expect(pick(q.replace('Harbour', 'Garden'))).toBeFalsy();
  expect(pick(q.replace('Harbour', 'River'))).toBeFalsy();
  expect(pick(q, page + page)).toBeFalsy();
  expect(pick(q, page.replace('<li>Exchange students studying', '<li hidden>Exchange students studying'))).toBeFalsy();
  expect(pick(q, page.replace('students must show one of these documents:', 'supplies:'))).toBeFalsy();
  expect(pick(q, page.replace('an international card.</li>', 'an international card.</li><li>Exchange students studying abroad can also present a licence.</li>'))).toBeFalsy();
});

test('notes on alternatives keep their source even when the proof list is only supporting evidence', async () => {
  const page = '<h2>Harbour pass</h2><p>Travel for €0 requires one of these documents:</p>' +
    '<ul><li>A library card*</li><li>A local school certificate**</li></ul>' +
    '<p>Without one of these documents you must pay the full fare.</p>' +
    '<p>*Cards valid for the current year only.</p><p>**Printed certificates must bear an original stamp.</p>' +
    '<h2>Hill pass</h2><p>*Cards accepted until next July.</p>';
  const list = hits(page, '€0')[0].context;
  const [cards, certificate, consequence, cardNote, stamp] = list;
  expect(consequence.text).toContain('pay the full fare');
  expect(cardNote?.text).toContain('current year');
  expect(stamp?.text).toContain('original stamp');
  expect(cardNote.applies_to).toEqual([cards.id]);
  expect(stamp.applies_to).toEqual([certificate.id]);
  const searchText = search(page, '€0');
  expect(searchText).toMatch(/library card\*[^]*current year[^]*original stamp/);
  expect(searchText).not.toContain('next July');
  expect(search(page, 'library card')).not.toContain('original stamp');
  const result = read(page, 'What documents are required for travel for €0?', '--json');
  const lines = result.parts.flatMap(p => p.passages.flatMap(u => u.lines));
  expect(lines.find(l => l.text.includes('current year')).applies_to).toEqual([lines.find(l => l.text.includes('library card')).id]);
  expect(lines.find(l => l.text.includes('original stamp')).applies_to).toEqual([lines.find(l => l.text.includes('certificate**')).id]);
  expect(lines.some(l => l.text.includes('next July'))).toBe(false);
  const ask = await saved(page);
  let paired = 0;
  for (let max = 100; max <= 300; max += 5) {
    const reply = ask('What documents are required for travel for €0?', { max });
    for (const [source, note] of [['library card*', 'current year'], ['certificate**', 'original stamp']]) {
      expect(reply.text.includes(source)).toBe(reply.text.includes(note));
      if (reply.text.includes(source)) paired++;
    }
  }
  expect(paired).toBeGreaterThanOrEqual(36);
});

test('two alternatives can share a note, even when only one fits in the reply', async () => {
  const page = '<h2>Trips</h2><p>Travel for €0 requires one of these documents:</p>' +
    '<ul><li>A library card*</li><li>A local school certificate*</li></ul>' +
    '<p>*Both must be valid in the current year.</p>';
  const [a, b, note] = hits(page, '€0')[0].context;
  expect(note.applies_to).toEqual([a.id, b.id]);
  const ask = await saved(page);
  const shown = new Set();
  for (const max of [100, 110, 125, 150, 200]) {
    const { text } = ask('What documents are required for travel for €0?', { max });
    const kept = Number(text.includes('library card*')) + Number(text.includes('certificate*'));
    shown.add(kept);
    expect(text.match(/current year/g)?.length || 0).toBe(kept ? 1 : 0);
  }
  expect(shown.has(1)).toBe(true);
  expect(shown.has(2)).toBe(true);
});
