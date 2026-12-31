import { test, expect } from 'bun:test';
import { read, saved } from './context-kit.js';

test('a price column can name an alternative in its own marked note', async () => {
  const page = '<h2>Fares</h2><table><tr><th>Class<th>Single ticket<th>Annual ticket*</tr>' +
    '<tr><td>Students**<td>€23***<td>€99 (12 visits)</tr><tr><td>Adults<td>€41***<td>€198 (12 visits)</tr></table>' +
    '<p>* Annual ticket (membership) belongs to one named account and cannot be shared.</p>' +
    '<p>** Students need a valid card.</p><p>*** The gate is cash only until June.</p>';
  const question = 'How much is an annual membership for students?';
  const answer = read(page, question);
  expect(answer).toContain('€99 (12 visits)');
  expect(answer).toContain('cannot be shared');
  expect(answer).toContain('valid card');
  expect(answer).not.toContain('cash only');
  const { fromHtml } = await import('../src/page.js');
  const { indexOf } = await import('../src/seek.js');
  const { intersection } = await import('../src/intersection.js');
  const pick = (html, q = question) => intersection(indexOf(fromHtml('<main>' + html + '</main>')), q);
  expect([...pick(page).prices.keys()]).toEqual([2]);
  expect(pick(page.replace('ticket*', 'ticket'))).toBeNull();
  expect(pick(page.replace('Annual ticket (', 'Another ticket ('))).toBeNull();
  expect(pick(page.replace('(membership)', '(students)'))).toBeNull();
  expect(pick(page, 'How many students bought an annual membership?')).toBeNull();
  expect(pick(page, 'How much is membership for students?')).toBeNull();
  expect(pick(page, 'How much is an annual membership for adults and students?')).toBeNull();
  expect(pick(page + page)).toBeNull();
});

test('a ticket channel inside a shared price cell identifies its audience and stays with the proof', async () => {
  const page = '<h2>Vstupné</h2><table><tr><th>Typ<th>Na místě / e-vstupenka<th>Roční</tr>' +
    '<tr><td>Studenti (s průkazem**)<td>190 Kč* / 160 Kč<td>590 Kč</tr>' +
    '<tr><td>Dospělí<td>240 Kč / 190 Kč<td>800 Kč</tr>' +
    '<tr><td>Skupiny<td>110 Kč / 90 Kč<td>400 Kč</tr></table>' +
    '<p>* Platí jen při platbě v hotovosti.</p><p>** Předložte platný průkaz ISIC.</p>';
  const question = 'Kolik stojí studentovi e-vstupenka do parku a čím prokáže nárok?';
  const { fromHtml } = await import('../src/page.js');
  const { indexOf } = await import('../src/seek.js');
  const { intersection } = await import('../src/intersection.js');
  const ix = indexOf(fromHtml('<main>' + page + '</main>'));
  const r = intersection(ix, question);
  expect(r?.at).toHaveLength(1);
  expect(ix.B[r.at[0]].text).toContain('Studenti');
  const reply = read(page, question);
  expect(reply).toContain('160 Kč');
  expect(reply).toContain('průkaz ISIC');
  expect(reply).not.toContain('Dospělí');
});

test('a joint price field cannot resolve a second table, a missing price or two named audiences', async () => {
  const { fromHtml } = await import('../src/page.js');
  const { indexOf } = await import('../src/seek.js');
  const { intersection } = await import('../src/intersection.js');
  const grid = (fee = '€20 / €18') => '<table><tr><th>Class<th>Box office / e-ticket</tr>' +
    '<tr><td>Students<td>' + fee + '</tr><tr><td>Adults<td>€27 / €25</tr></table>';
  const pick = (s, q = 'How much do students pay at the box office?') => intersection(indexOf(fromHtml('<main>' + s + '</main>')), q);
  expect(pick(grid())?.at).toHaveLength(1);
  expect(pick(grid('€20'))).toBeNull();
  expect(pick(grid() + '<h2>Winter</h2>' + grid('-'))).toBeNull();
  expect(pick(grid(), 'How much for adults and students at the box office?')).toBeNull();
  expect(pick(grid(), 'How much is a box for students?')).toBeNull();
});

test('a named route and fare pick their own table and take local conditions and shared eligibility with them', async () => {
  const page = '<h2>Fares</h2>' +
    '<p>High season – East ferry</p><table><tr><td>Adult<td>€41</tr><tr><td>Student<td>€30</tr></table>' +
    '<p>West ferry – only at high tide</p><table><tr><td>Adult<td>€35</tr><tr><td>Student<td>€21</tr></table>' +
    '<p>Student fares:</p><ul><li>Only for students under 25 with valid ID.</li></ul>';
  const question = 'How much is a student fare on the West ferry and what proof is required?';
  const reply = read(page, question);
  expect(reply).toContain('# Fares > West ferry – only at high tide');
  expect(reply).toContain('Student | €21');
  expect(reply).toContain('under 25 with valid ID');
  expect(reply).not.toContain('€30');
  expect(reply).not.toContain('€35');
  const { fromHtml } = await import('../src/page.js');
  const { indexOf } = await import('../src/seek.js');
  const { intersection } = await import('../src/intersection.js');
  const pick = (s, q = question) => intersection(indexOf(fromHtml('<main>' + s + '</main>')), q);
  const { withTableFollowUp } = await import('../src/intersection.js');
  const proof = (text, follow) => withTableFollowUp(indexOf(fromHtml('<main>' + text + '</main>')),
    ['How much is a student fare on the West ferry?', follow]);
  expect(proof(page, 'what proof is required?')?.at).toHaveLength(1);
  expect(proof(page, 'what proof is required for the East ferry?')).toBeNull();
  expect(proof(page.replace('with valid ID', ''), 'what proof is required?')).toBeNull();
  expect(pick(page)?.at).toHaveLength(1);
  expect(pick(page.replace('East ferry', 'West ferry'))).toBeFalsy();
  expect(pick(page.replace('€21', 'pending'))).toBeFalsy();
  expect(pick(page, 'How much are the student fares?')).toBeFalsy();
  expect(pick(page, 'How much are the student and adult fares on the West ferry?')).toBeFalsy();
});

test('a short tariff can show both choices under the requested label without silently choosing a class', async () => {
  const east = '<p>East ferry – every day</p><table><tr><td>Standard<td>€41</tr><tr><td>Reduced<td>€30</tr></table>';
  const west = '<p>West ferry – only at high tide</p><table><tr><td>Standard<td>€35</tr><tr><td>Reduced<td>€21</tr></table>';
  const page = '<h2>Fares</h2>' + east + west;
  const q = 'What does the West ferry cost for an adult?';
  const reply = read(page, q);
  expect(reply).toContain('West ferry – only at high tide');
  expect(reply).toContain('Standard | €35');
  expect(reply).toContain('Reduced | €21');
  expect(reply).not.toContain('€41');
  expect(reply).not.toContain('€30');
  expect(read(page, q, '--json').parts[0].state).toBe('partial');
  const { fromHtml } = await import('../src/page.js');
  const { indexOf } = await import('../src/seek.js');
  const { intersection } = await import('../src/intersection.js');
  const pick = (html, question) => intersection(indexOf(fromHtml('<main>' + html + '</main>')), question);
  expect(pick(page, q)?.at).toHaveLength(2);
  expect(pick(page.replace('€21', 'TBA'), q)).toBeNull();
  expect(pick(page + west, q)).toBeNull();
  expect(pick(page, 'How much is a ferry ticket?')).toBeNull();
  expect(pick(page, 'What is the reduced price for the West ferry?')?.at).toHaveLength(1);
});

test('a declined Czech fare label needs the entire name, even if it is only part of the caption', async () => {
  const tariff = (route, fee) => '<p>červen až září – ' + route + '</p><table><tr><td>Plné<td>380 Kč</tr>' +
    '<tr><td>Snížené<td>' + fee + ' Kč</tr><tr><td>Dětské<td>75 Kč</tr></table>';
  const east = tariff('Východní okruh', 160), west = tariff('Západní okruh', 230);
  const html = '<h2>Vstupné</h2>' + east + west +
    '<p>Snížené vstupné:</p><ul><li>Studující do 25 let po předložení dokladu.</li></ul>';
  const q = 'Jaká je studentská cena na Západním okruhu, v jaké sezóně a s jakým dokladem?';
  const { fromHtml } = await import('../src/page.js');
  const { indexOf } = await import('../src/seek.js');
  const { intersection } = await import('../src/intersection.js');
  const choose = (page, query) => intersection(indexOf(fromHtml('<main>' + page + '</main>')), query);
  expect(choose(html, q)?.at).toHaveLength(3);
  expect(choose(html + west, q)).toBeNull();
  expect(choose(html, q.replace('Západním ', ''))).toBeNull();
  expect(choose(html, q.replace('okruhu', 'nábřeží'))).toBeNull();
  const reply = read(html, q, '--json');
  expect(reply.exit).toBe(3);
  const lines = reply.parts[0].passages.find(p => p.lines.some(l => l.text.includes('230 Kč'))).lines;
  expect(lines.map(l => l.text).join(' ')).toContain('po předložení dokladu');
  expect(JSON.stringify(reply.parts)).not.toContain('160 Kč');
});

test('proof for a named price stays with the buyer even when another visitor must show a document', async () => {
  const page = '<h2>Admission</h2><table><tr><th>Class<th>Admission at the desk / online<th>Season pass*</tr>' +
    '<tr><td>Students (valid ID**)<td>€23† / €16<td>€105</tr><tr><td>Teachers<td>€27 / €25<td>€113</tr>' +
    '<tr><td>Pets (vaccination record)<td>€7 / €6<td>-</tr></table>' +
    '<p>* Named pass, no transfers.</p><p>** Bring a valid university card or photo ID.</p><p>† Cash required at the desk.</p>' +
    '<h2>Pets</h2><p>You must show proof of vaccination.</p>';
  for (const q of ['How much is student admission and what do I have to show?',
    'How much is student admission and what proof do I need?',
    'I am a student. How much for admission online and what must I show?']) {
    const reply = read(page, q, '--json');
    expect(reply.parts).toHaveLength(2);
    for (const p of reply.parts) {
      const shown = p.passages.flatMap(t => t.lines).map(l => l.text).join('\n');
      expect(shown).toContain('Students');
      expect(shown).toContain('€16');
      expect(shown).toContain('university card');
      expect(shown).not.toContain('vaccination');
    }
  }
  const { fromHtml } = await import('../src/page.js');
  const { indexOf } = await import('../src/seek.js');
  const { withTableFollowUp } = await import('../src/intersection.js');
  const proof = (s, first = 'How much for student admission?', second = 'What must I show?') =>
    withTableFollowUp(indexOf(fromHtml('<main>' + s + '</main>')), [first, second]);
  expect(proof(page)?.at).toHaveLength(1);
  expect(proof(page + page)).toBeNull();
  expect(proof(page, 'How much for teacher admission?')).toBeNull();
  expect(proof(page, 'How much for student and teacher admission?')).toBeNull();
  expect(proof(page, 'How much for students?')).toBeNull();
  expect(proof(page, undefined, 'What must I show for my pet?')).toBeNull();
});

test('a later question about what to show keeps an inflected ticket class', () => {
  const page = '<table><tr><th>Kdo<th>Vstupné na pokladně / elektronicky<th>Permanentka</tr>' +
    '<tr><td>Studenti (s platným průkazem**)<td>280 Kč / 240 Kč<td>850 Kč</tr>' +
    '<tr><td>Děti<td>110 Kč / 95 Kč<td>440 Kč</tr></table><p>** Předložte průkaz ISIC.</p>' +
    '<h2>Zvířata</h2><p>Musíte ukázat doklad o očkování.</p>';
  const answer = read(page, 'Jsem student. Kolik dám za vstup přes internet a co musím ukázat?');
  expect(answer).toContain('Vstupné na pokladně / elektronicky');
  expect(answer).toContain('Studenti');
  expect(answer).toContain('240 Kč');
  expect(answer).toContain('Předložte průkaz ISIC.');
  expect(answer).not.toContain('očkování');
});

test('the age of a Czech passenger selects the row with its own proof requirement', async () => {
  const { casesOf } = await import('../src/cases.js');
  const page = '<h2>Jízdné</h2><table><tr><th>Věk<th>Cena jízdenky<th>Co je potřeba</tr>' +
    '<tr><td>Děti do 6 let<td>0 Kč<td>pouze s dospělým</tr>' +
    '<tr><td>Děti od 6 do 15 let<td>100 Kč<td>doklad o věku</tr>' +
    '<tr><td>Studenti od 15 do 18 let<td>120 Kč<td>průkaz s fotografií</tr>' +
    '<tr><td>Studenti od 18 do 26 let<td>170 Kč<td>platný průkaz ISIC</tr>' +
    '<tr><td>Dospělí od 26 do 65 let<td>220 Kč<td>bez podmínek</tr></table>';
  for (const who of ['Studentovi je 22 let.', 'Studentce je už 22 let.', 'Je studentovi 22 let.']) {
    const reply = read(page, who + ' Kolik stojí jízdenka?');
    expect(reply).toContain('Studenti od 18 do 26 let | 170 Kč | platný průkaz ISIC');
    expect(reply).not.toContain('120 Kč');
  }
  const child = read(page, 'Dítěti je 12 let. Kolik stojí jízdenka?');
  expect(child).toContain('100 Kč | doklad o věku');
  expect(child).not.toContain('120 Kč');
  for (const q of ['Dceři jsou 3 roky.', 'Synovi bude 17 let.', 'Je mu 10 let.', 'Je žákovi 12 let?']) {
    expect(casesOf(q)[0]?.d).toBe('age');
  }
  for (const q of ['Platnost je 10 let.', 'Doba studia je 3 roky.', 'Studentovi platí průkaz 3 roky.', 'Dceři je 15 minut.']) {
    expect(casesOf(q)[0]?.d).toBe('time');
  }
});

test('a different passenger class in the right age band leaves the fare uncertain', () => {
  const page = '<h2>Jízdné</h2><table><tr><th>Věk<th>Cena jízdenky</tr>' +
    '<tr><td>Děti do 15 let<td>100 Kč</tr><tr><td>Studenti od 15 do 18 let<td>120 Kč</tr>' +
    '<tr><td>Studenti od 18 do 26 let<td>170 Kč</tr><tr><td>Dospělí od 26 do 65 let<td>220 Kč</tr></table>';
  for (const [q, row] of [['Studentovi je 30 let.', 'Dospělí od 26 do 65 let'], ['Dítěti je 16 let.', 'Studenti od 15 do 18 let']]) {
    const reply = read(page, q + ' Kolik stojí jízdenka?', '--json');
    expect(reply.status).toBe('uncertain');
    const lines = reply.parts.flatMap(p => p.passages.flatMap(x => x.lines));
    expect(lines.some(l => l.text.includes(row))).toBe(true);
    expect(lines.some(l => l.role === 'answer')).toBe(false);
  }
});

test('Czech fare classes still own their ages under an ordinary group header', async () => {
  const page = '<h2>Jízdné</h2><table><tr><th>Skupina<th>Cena jízdenky<th>Co je potřeba</tr>' +
    '<tr><td>Dítě do 6 let<td>0 Kč<td>pouze s dospělým</tr>' +
    '<tr><td>Dítě od 6 do 12 let<td>60 Kč<td>doklad o věku</tr>' +
    '<tr><td>Žáci od 12 do 15 let<td>100 Kč<td>žákovský průkaz</tr>' +
    '<tr><td>Studenti od 15 do 18 let<td>120 Kč<td>průkaz s fotografií</tr>' +
    '<tr><td>Studenti od 18 do 26 let<td>170 Kč<td>platný průkaz ISIC</tr>' +
    '<tr><td>Dospělí od 26 do 65 let<td>220 Kč<td>bez podmínek</tr>' +
    '<tr><td>Senioři od 65 do 70 let<td>90 Kč<td>občanský průkaz</tr>' +
    '<tr><td>Senioři od 70 let<td>0 Kč<td>doklad o věku</tr></table>';
  const ask = await saved(page);
  const fare = who => ask(who + ' let. Kolik stojí jízdenka?');
  for (const [q, target] of [
    ['Dítěti je 11', '60 Kč | doklad o věku'], ['Žákovi je 14', '100 Kč | žákovský průkaz'],
    ['Studentovi je 16', '120 Kč | průkaz s fotografií'], ['Studentce je 23', '170 Kč | platný průkaz ISIC'],
    ['Je mi 34', '220 Kč | bez podmínek'], ['Seniorovi je 68', '90 Kč | občanský průkaz'],
    ['Seniorce je 74', '0 Kč | doklad o věku'],
  ]) {
    const reply = fare(q).text;
    expect(reply).toContain(target);
    expect(reply.match(/Kč/g)).toHaveLength(1);
  }
  for (const q of ['Dítěti je 23', 'Žákovi je 29', 'Seniorovi je 15', 'Je mi 12']) {
    expect(fare(q).exit).toBe(3);
  }
  expect(fare('Je mi 12').text).toMatch(/60 Kč[^]*100 Kč/);
});
