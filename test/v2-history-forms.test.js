// words that stand in a project in another form than they are looked for. czech bends its words, and "Brodkův přístroj" is on a page as "Brodkovým
// přístrojem". every name, page and number here is invented
import { describe, expect, setDefaultTimeout, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { kit, page, ROOT } from './v2-history-kit.js';
setDefaultTimeout(40e3);
const K = kit(), { base, paths, log, home, peep } = K, P = ['--project', 'muzeum'];

// one page of the given lines in a project of its own, looked up in a program of its own: for each search the exit code and, best first, the lines found
async function found(lines, searches, title = 'Muzeum přístrojů') {
  const at = mkdtempSync(tmpdir() + '/peep-forms-'); try {
    const c = Bun.spawn([process.execPath, '-e', `import { keep, using } from ${JSON.stringify(ROOT + '/src/history/store.js')}; import { recall } from ${JSON.stringify(ROOT + '/src/history/look.js')};
      const [title, lines, searches] = JSON.parse(await Bun.stdin.text()), passages = lines.map((text, at) => ({ at, kind: 'paragraph', path: [], text, extra: {} }));
      using('p', { create: true }, h => keep(h, { requested: 'https://a.example/', final: 'https://a.example/', how: '', at: Date.now(), whole: true, why: '', title, type: 'html', via: 'request', http: 200, language: null, copy: null, passages, links: [] }));
      console.log(JSON.stringify(searches.map(s => { const r = recall(s, { project: 'p', limit: 50 }); return { exit: r.exit, lines: r.data.matches.map(m => m.text), lacks: r.data.matches.map(m => (m.lacks || []).join(' ')) }; })));`],
    { env: { ...process.env, WEB_READER_HOME: at, WEB_READER_NO_MODEL: '1' }, stdin: new TextEncoder().encode(JSON.stringify([title, lines, searches])), stdout: 'pipe', stderr: 'pipe' }), [out, err] = await Promise.all([new Response(c.stdout).text(), new Response(c.stderr).text()]);
    if (!out) throw Error(err); return JSON.parse(out);
  } finally { rmSync(at, { recursive: true, force: true }); }
}
const NORTH = 'V severním sále se čas měří Brodkovým přístrojem, který visí na dlouhém ocelovém lanku a dvakrát denně se seřizuje.', LIST = 'Rozměry Brodkova přístroje:', SOUTH = 'Jižní sál má Lipenského přístroj a k němu hodiny. Rozměry Lipenského přístroje:', SHOP = 'Přístroj v dílně je stejný jako v jižním sále.';

test('through the real command: what was asked about comes before the same thing of somebody else, is still told as a half match, and can be cited', async () => {
  paths['/saly'] = page('Přístroje v muzeu', `<main><h1>Přístroje v muzeu</h1><h2 id=s>Severní sál</h2><p>${NORTH}</p><p>${LIST}</p><h2 id=j>Jižní sál</h2><p>${SOUTH}</p><h2 id=d>Dílna</h2><p>${SHOP}</p></main>`);
  const at = home(); expect((await peep([base + '/saly', '--text', ...P], at)).exit).toBe(0); const n = log.length, r = await peep(['recall', 'Brodkův přístroj', ...P, '--json'], at, { offline: true }), M = r.json.matches;
  expect(M.slice(0, 4).map(m => m.text)).toEqual([NORTH, LIST, SOUTH, SHOP]); expect([r.exit, r.json.status, M.map(m => m.lacks)]).toEqual([3, 'uncertain', M.map(() => ['Brodkův'])]); expect([M[0].path.at(-1), M[0].url, M[0].evidence.state, M[0].evidence.stale]).toEqual(['Severní sál', base + '/saly#s', 'seen', false]);
  const c = await peep(['cite', M[0].ref, ...P, '--json'], at, { offline: true }); expect([c.exit, c.json.quote, c.json.url]).toEqual([0, NORTH, base + '/saly#s']); expect([r.tried, c.tried, log.length]).toEqual([['on'], ['on'], n]);
  const t = await peep(['recall', 'Brodkův', 'přístroj', ...P], at, { offline: true }); expect(t.out).toContain('[without the word Brodkův]'); expect(t.out).toContain('[UNCERTAIN: no passage has all of the words]');
});

test('words that are all there as they were given are found as ever, and what stands in quotes is only itself', async () => {
  const [both, one, quoted, half] = await found([NORTH, LIST, SOUTH, SHOP], ['Brodkovým přístrojem', 'přístroj', '"Brodkův přístroj"', '"Brodkův" přístroj']);
  expect([both.exit, both.lines]).toEqual([0, [NORTH]]); expect([one.exit, one.lines.length]).toEqual([0, 4]); expect([quoted, half].map(r => [r.exit, r.lines])).toEqual([[1, []], [1, []]]);
});

describe('a word in another form', () => {
  // each search is kept from all the other lines
  const PAIRS = [['Karlův most', 'Sraz je na Karlově mostě.'], ['počet míst', 'S počtem míst se letos nehýbá.'], ['cena vstupenky', 'O cenách vstupenek se rozhoduje na jaře.'], ['výška hladiny', 'Tabulka s výškou hladin visí u vchodu.'], ['starého kamene', 'Starý kámen leží u cesty.'], ['stůl', 'U velkého stolu sedí osm lidí.'], ['řeka', 'V řece se tu nekoupe.'], ['Praha', 'Další pobočka je v Praze.'], ['mladého žáka', 'Mladým žákům se půjčují chrániče.'], ['konec výstavy', 'Před koncem výstav bývá plno.']];
  test('is found, and by itself too', async () => { const lines = PAIRS.map(x => x[1]), R = await found(lines, PAIRS.map(x => x[0])); expect(R.map((r, i) => [PAIRS[i][0], r.exit, r.lines[0]])).toEqual(PAIRS.map(([q, line]) => [q, 3, line])); });
  test('typed without accents as well', async () => { const [a, b, c] = await found([NORTH, SOUTH, 'Sraz je na Karlově mostě.'], ['Brodkuv pristroj', 'Karluv most', 'konec sveta']); expect([a.lines[0], a.lacks[0], b.lines[0], b.lacks[0], c.exit]).toEqual([NORTH, 'Brodkuv', 'Sraz je na Karlově mostě.', 'Karluv', 1]); });
  test('has to be a form of that word, and not only look like it', async () => {
    const lines = ['Večer se u nás nezamyká.', 'Vinou řidiče se stala nehoda.', 'Za hodinu se platí předem.', 'Bankéř přišel pozdě.', 'Kolonie ptáků je za plotem.', 'Řeč byla dlouhá.', 'Krásný den přeje obsluha.', 'Karel tu není.', 'Myší díra je za pecí.'], near = ['večeři', 'vína', 'hodinky', 'banka', 'kolona', 'řeka', 'krása', 'Karlštejn', 'mysů'];
    expect((await found(lines, near)).map((r, i) => [near[i], r.exit, r.lines])).toEqual(near.map(q => [q, 1, []]));
  });
  test('counts for less than the word itself, and two words of one thing for more than two of two things', async () => {
    const apart = 'Lipenského přístroj stojí tam, kde kdysi býval obraz z Brodkovy sbírky.', exact = 'Brodkův zápisník a jeho starý přístroj jsou ve skříni.', beside = 'Dnes se měří Brodkovým přístrojem.';
    const [a] = await found([SOUTH, apart, beside], ['Brodkův přístroj']); expect(a.lines).toEqual([beside, apart, SOUTH]);
    const [b] = await found([SOUTH, beside, exact], ['Brodkův přístroj']); expect([b.exit, b.lines, b.lacks]).toEqual([0, [exact], ['']]);
    // of three words the passage that has two of them in some form comes before those with one as it was given
    const [c] = await found([SOUTH, SHOP, beside], ['Brodkův přístroj zapůjčka']); expect([c.exit, c.lines[0], c.lacks[0]]).toEqual([3, beside, 'Brodkův zapůjčka']);
  });
  test('is shown where a long passage is cut', async () => { const long = `${'Muzeum má dvě patra a před vchodem lavičku. '.repeat(30)}Čas se tu měří Brodkovým chronometrem. ${'V neděli je zavřeno. '.repeat(30)}`, [r] = await found([long], ['Brodkův chronometr zapůjčka']), [s] = await found([long], ['Brodkův']); for (const x of [r, s]) { expect(x.lines[0].length).toBeLessThan(700); expect(x.lines[0]).toContain('Brodkovým chronometrem'); } });
});

describe('what has no other forms', () => {
  test('codes, short names in capitals and names of variables', async () => { const lines = ['Souřadnice jsou v systému KTSA a v příloze.', 'Verze B42a se už nepoužívá, správně je B43.', 'Funkce isOpena vrací číslo.', 'Zkratku MAPY tu nikdo nevysvětlil.'], codes = ['KTS', 'KTSU', 'B42u', 'isOpen', 'isOpeny', 'MAPA']; const R = await found(lines, codes); expect(R.map((r, i) => [codes[i], r.exit])).toEqual([['KTS', 0], ['KTSU', 1], ['B42u', 1], ['isOpen', 0], ['isOpeny', 1], ['MAPA', 1]]); });
  test('english, also where a czech name stands in it', async () => {
    const lines = ['Two men stood at the door and waited until the hall was open again for all of the visitors.', 'The date is painted on the wall beside the door, and Mr Dvořák keeps the only copy of it in his desk.', 'A pole marks the way to the station, and nobody needs a ticket on Sundays.'], near = ['menu', 'data', 'polo', 'station data'], R = await found(lines, near, 'Museum guide');
    expect(R.map((r, i) => [near[i], r.exit, r.lines])).toEqual([['menu', 1, []], ['data', 1, []], ['polo', 1, []], ['station data', 3, [lines[2]]]]);
  });
});
