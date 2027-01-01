import { test, expect } from 'bun:test';
import { read, saved, search, hits } from './context-kit.js';

const fares = '<h2>Fares</h2><table><caption>July</caption><thead><tr><th rowspan="2">Pass<th colspan="2">Day<th>Night</tr>' +
  '<tr><th>Adult<th>Junior<th>Adult</tr></thead><tbody><tr><th colspan="4">North</tr><tr><td>Return<td>16<td><td>21</tr>' +
  '<tr><th colspan="4">South</tr><tr><td>Return<td>22<td>12<td>30</tr></tbody></table>';

test('table captions, row groups and stacked column headers stay aligned through empty cells', () => {
  const lines = search(fares, 'Return').split('\n').filter(l => l.includes('Return'));
  expect(lines[0]).toMatch(/July.*North.*Return.*Day \/ Adult: 16.*Night \/ Adult: 21/);
  expect(lines[1]).toMatch(/July.*South.*Return.*Day \/ Junior: 12.*Night \/ Adult: 30/);
  expect(lines[1]).not.toContain('North');
  const [a, b] = hits(fares, 'Return');
  expect(a).toMatchObject({ caption: 'July', part_of: 'North', text: 'Return | 16 | | 21' });
  expect(a.fields[2]).toEqual({ name: 'Day / Junior', value: '', empty: true });
  expect(b.fields[3]).toEqual({ name: 'Night / Adult', value: '30' });
  expect(hits(fares, 'Night')).toHaveLength(1);
  expect(search(fares, 'Return | 22')).toContain('Return | 22');
});

test('each header applies only to its own rows and a missing value is not a new group', () => {
  const html = '<table><tr><th>Plan<th>Per week</tr><tr><td>Basic<td>12</tr><tr><th>Plan<th>Annual</tr>' +
    '<tr><td>Closed<td></tr><tr><td>Basic<td>99</tr></table><table><tr><td>Basic<td>9</tr></table>';
  const [first, second, third] = hits(html, 'Basic');
  expect(first.fields[1].name).toBe('Per week');
  expect(second.fields[1].name).toBe('Annual');
  expect(second.part_of).toBeUndefined();
  expect(third.fields).toBeUndefined();
  expect(search(html, 'Basic')).not.toContain('Closed');
});

test('a price list can mark group names with a bold first cell followed by blanks', () => {
  const html = '<table><tr><td><strong>Lost</strong></td><td></td></tr><tr><td>Book<td>12</tr>' +
    '<tr><td><b>Damaged</b></td><td>&nbsp;</td></tr><tr><td>Book<td>4</tr></table>';
  expect(hits(html, 'Book').map(x => x.part_of)).toEqual(['Lost', 'Damaged']);
});

test('a blank corner cell is not a reason to drop or reuse company headings', () => {
  const html = '<table><tr><td><th>Cove<th>Inlet</tr><tr><th>Agent<td>Lee<td>Bo</tr>' +
    '<tr><td><th>Port<th>Bay</tr><tr><th>Agent<td>Tim<td>Pia</tr></table>';
  const [a, b] = hits(html, 'Agent');
  expect(a.fields[2]).toEqual({ name: 'Inlet', value: 'Bo' });
  expect(b.fields[2]).toEqual({ name: 'Bay', value: 'Pia' });
  expect(search(html, 'Pia')).not.toContain('Inlet');
});

test('focused table evidence names the columns, section of the table and caption', () => {
  const question = 'What does a junior return cost in the south in July?';
  const lines = read(fares, question, '--json').parts.flatMap(p => p.passages.flatMap(g => g.lines));
  const row = lines.find(l => l.text.includes('22 | 12 | 30'));
  expect(row).toMatchObject({ caption: 'July', part_of: 'South', columns: ['Pass', 'Day / Adult', 'Day / Junior', 'Night / Adult'] });
  const answer = read(fares, question);
  expect(answer).toMatch(/July[^]*South[^]*Return \| 22 \| 12 \| 30/);
  expect(lines.find(l => l.text === 'South').id).toBe(hits(fares, 'South')[0].id);
});

test('a rendered grid carries its declared heading levels, spans and section boundary', () => {
  const page = '<div role="heading" aria-level="1">Fares</div><p role="heading" aria-level="2">West Pier</p>' +
    '<div role="grid"><div role="rowgroup"><div role="row"><span role="columnheader" aria-rowspan="2">Class</span>' +
    '<span role="columnheader" aria-colspan="2">Return</span><span role="columnheader" aria-colspan="2">Single</span></div>' +
    '<div role="row"><span role="columnheader">Web</span><span role="columnheader">Desk</span>' +
    '<span role="columnheader">Web</span><span role="columnheader">Desk</span></div></div>' +
    '<div role="rowgroup"><div role="row"><span role="rowheader">Junior</span><span role="gridcell">€13</span>' +
    '<span role="gridcell">€16</span><span role="gridcell">€7</span><span role="gridcell">€10</span></div></div></div>' +
    '<div role="heading" aria-level="2"><em>East</em> Pier</div><p>Junior tickets are unavailable.</p>';
  const [west, east] = hits(page, 'Junior');
  expect(west.path).toEqual(['Fares', 'West Pier']);
  expect(west.fields.map(f => f.name)).toEqual(['Class', 'Return / Web', 'Return / Desk', 'Single / Web', 'Single / Desk']);
  expect(east.path).toEqual(['Fares', 'East Pier']);
  expect(read(page, '--records')).toContain('Return / Web: €13 | Return / Desk: €16 | Single / Web: €7 | Single / Desk: €10');
  expect(read(page, 'How much is a Junior return on the Web at West Pier?')).toContain('Fares > West Pier');
});

test('a cell can name its column explicitly even when an earlier cell is missing or the order changes', () => {
  const table = '<h2>Fares</h2><table><caption>West ferry</caption>' +
    '<tr><th>Class<th id="d">Desk<th id="w">Web</tr>' +
    '<tr><th scope="row" id="a">Adult<td headers="a d">€30<td headers="a w">€26</tr>' +
    '<tr><th scope="row" id="j">Junior<td headers="j w">€13<td headers="d j">€18</tr>' +
    '<tr><th scope="row" id="s">Senior<td headers="s w">€19</tr></table>';
  expect(search(table, 'Junior')).toContain('Class: Junior | Web: €13 | Desk: €18');
  expect(search(table, 'Senior')).toContain('Class: Senior | Web: €19');
  expect(search(table, 'Adult')).toContain('Class: Adult | Desk: €30 | Web: €26');
  expect(read(table, '--records')).toContain('Class: Junior | Web: €13 | Desk: €18');
  expect(read(table, '--text')).toContain('Junior | €13 | €18');
  const ask = 'How much is a Junior ticket on the Web?';
  const text = read(table, ask);
  expect(text).toContain('Web: €13');
  expect(text).not.toContain('Desk: €13');
  const lines = read(table, ask, '--json').parts.flatMap(p => p.passages.flatMap(g => g.lines));
  const row = lines.find(l => l.text.includes('€13'));
  expect(row.columns).toEqual(['Class', 'Web', 'Desk']);
  expect(row.cells).toEqual(['Junior', '€13', '€18']);
  const notes = table.replace('Desk', 'Desk†').replace('Web', 'Web*') +
    '<p>* Online purchase only.</p><p>† Identification required at desk.</p>';
  expect(hits(notes, '€13')[0].context.map(c => c.text)).toEqual(['* Online purchase only.']);
  expect(hits(notes, '€18')[0].context.map(c => c.text)).toEqual(['† Identification required at desk.']);
});

test('duplicate, missing and out-of-table header IDs cannot silently move a value', () => {
  const table = '<h2>Fares</h2><table><tr><th>Class<th id="d">Desk<th id="w">Web</tr>' +
    '<tr><th scope="row" id="j">Junior<td headers="j w">€13<td headers="j d">€18</tr></table>';
  for (const html of [table.replace('id="d"', 'id="w"'), table.replace('j d', 'j w'), table.replace('j d', 'other'),
    '<table><tr><th id="w">Airport<th id="d">River</tr></table>' + table.replace('id="w"', '').replace('id="d"', '')]) {
    const [hit] = hits(html, 'Junior');
    expect(hit.fields.map(f => f.name)).toEqual(['Class', 'Desk', 'Web']);
  }
});

test('one spanning heading labels a run of results once while the fields keep their positions', () => {
  const head = '<th colspan="4">Times';
  const page = '<h2>Regatta</h2><table><tr><th>Boat' + head + '<th>Place</tr>' +
    '<tr><td>Oriel<td>24.8<td>20.3<td><td>23.1<td>2</tr></table>';
  expect(search(page, 'Oriel')).toContain('Boat: Oriel | Times: [24.8 | 20.3 | (empty) | 23.1] | Place: 2');
  const [hit] = hits(page, '20.3');
  expect(hit.text).toBe('Oriel | 24.8 | 20.3 | | 23.1 | 2');
  expect(hit.fields.slice(1, 5).map(f => f.name)).toEqual(Array(4).fill('Times'));
  expect(hit.fields[3]).toMatchObject({ name: 'Times', empty: true });
  const separate = page.replace(head, '<th>Times'.repeat(4));
  expect(search(separate, 'Oriel').match(/Times:/g)).toHaveLength(4);
  const nested = page.replace('<tr><td>', '<tr><th><th>Out<th>Back<th>Out<th>Back<th></tr><tr><td>');
  expect(search(nested, 'Oriel')).toContain('Times / Out: 24.8 | Times / Back: 20.3');
  expect(search(page.replace('20.3', '20.3 [rain]'), 'Oriel')).toContain('Times: 20.3 [rain]');
});

test('a shared header, duplicate field names and a clipped row keep the original grid', async () => {
  const { fromHtml } = await import('../src/page.js');
  const { wideRows } = await import('../src/context.js');
  const items = (last = 'Score') => {
    const { blocks: B } = fromHtml('<main><table><tr><th>Class<th>Tue<th>Wed<th>Thu<th>Fri<th>Sat<th>' + last + '</tr>' +
      '<tr><td>West<td>6<td><td>8<td>1<td>0<td>22</tr><tr><td>North<td>4<td>2<td>1<td>3<td>5<td>10</tr></table></main>');
    return B.map((b, j) => ({ B, j, t: b.text }));
  };
  const full = items();
  expect(wideRows(full).size).toBe(0);
  expect(wideRows(full.slice(0, 2)).size).toBe(2);
  expect(wideRows(items('Fri').slice(0, 2)).size).toBe(0);
  expect(wideRows([full[0], { ...full[1], t: 'West | 6 | …' }]).size).toBe(0);
});

test('row spans go to the right boundary, including zero and attributes with spaces', () => {
  const page = span => '<table><thead><tr><th>Wing<th>Seat<th>Fee</tr></thead>' +
    '<tbody><tr><th scope="rowgroup" ' + span + '>North<td>B<td>€41</tr><tr><td>C<td>€42</tr></tbody>' +
    '<tbody><tr><th>South<td>A<td>€43</tr></tbody></table>';
  for (const span of ['rowspan="0"', 'rowspan = "2"', 'rowspan="8"']) {
    const reply = search(page(span), '€');
    expect(reply).toContain('Wing: North | Seat: C | Fee: €42');
    expect(reply).toContain('Wing: South | Seat: A | Fee: €43');
  }
  const real = page('data-rowspan=2').replace('<td>C', '<th>Central<td>C');
  expect(search(real, '€42')).toContain('Wing: Central | Seat: C | Fee: €42');
});

test('a long group still owns its last row and the first row after it owns itself', () => {
  const page = '<table><tr><th>Team<th>Member<th>Points</tr><tbody><tr><th rowspan="80">East<td>Bay<td>8</tr>' +
    '<tr><td>Reserve<td>14</tr>'.repeat(78) + '<tr><td>Dale<td>32</tr><tr><th>West<td>Wayne<td>18</tr></tbody></table>';
  expect(search(page, 'Dale')).toContain('Team: East | Member: Dale | Points: 32');
  expect(search(page, 'Wayne')).toContain('Team: West | Member: Wayne | Points: 18');
  const records = read(page, '--records', '--json').records;
  expect(records.at(-2).fields.map(f => f.value)).toEqual(['East', 'Dale', '32']);
});

test('huge overlapping spans cannot multiply a short page without bound or consume the next table', async () => {
  const { fromHtml } = await import('../src/page.js');
  const page = '<main><table><tr><td rowspan="0" colspan="60">' + 'Long name '.repeat(120) + '<td>one</tr>' +
    '<tr><td>after</tr>'.repeat(1000) + '<tr><td>Last seat</tr></table>' +
    '<h2>Done</h2><table><tr><th>Name<th>Score</tr><tr><td>Mae<td>77</tr></table></main>';
  const { blocks } = fromHtml(page);
  expect(blocks.reduce((n, b) => n + b.text.length, 0)).toBeLessThan(2200000);
  expect(blocks.filter(b => b.text.includes('after'))).toHaveLength(1000);
  expect(blocks.some(b => b.text === 'Last seat')).toBe(true);
  expect(blocks.at(-1).cells).toEqual(['Mae', '77']);
});

test('hidden rows and headings do not consume a visible span or erase its column names', () => {
  const page = middle => '<table><caption>Summer</caption><thead><tr><th>Wing<th>Seat<th>Fee</tr></thead>' +
    '<tr><th rowspan="2">South<td>G<td>€41</tr>' + middle + '<tr><td>H<td>€42</tr></table>';
  for (const hidden of ['<tr hidden><td>Old<td>U<td>€19</tr>',
    '<tr hidden><th>Old<th>Row<th>Previous price</tr>',
    '<tbody hidden><tr><th>Old<th>Row<th>Previous price</tr><tr><td>North<td>B<td>€19</tr></tbody>']) {
    const reply = search(page(hidden), '€42');
    expect(reply).toContain('Summer | Wing: South | Seat: H | Fee: €42');
    expect(reply).not.toMatch(/Previous|North|Old/);
    const records = read(page(hidden), '--records', '--json').records;
    const positions = records.map(r => +r.id.split(':').at(-1));
    expect(positions).toEqual(positions.toSorted((a, b) => a - b));
    expect(records.at(-1).fields.map(f => f.name)).toEqual(['Wing', 'Seat', 'Fee']);
    expect(records.at(-1).fields.map(f => f.value)).toEqual(['South', 'H', '€42']);
  }
  const [old] = hits(page('<tbody hidden><tr><th>Old<th>Row<th>Previous price</tr><tr><td>North<td>B<td>€19</tr></tbody>'), '€19');
  expect(old.hidden).toBeTruthy();
  expect(old.fields.at(-1)).toMatchObject({ name: 'Previous price', value: '€19' });
});

const bodies = '<table><caption>Island prices</caption><thead><tr><th>Class<th>Fare</tr></thead>' +
  '<tbody><tr><th scope="rowgroup" colspan="2">Fast ferry</tr><tr><th scope="row">Students<td>12 EUR</tr></tbody>' +
  '<tbody><tr><th scope="row">Students<td>18 EUR</tr></tbody></table>';

test('a row group stops at the end of its body but the column headings continue', () => {
  for (const html of [bodies, bodies.replace('</tbody><tbody>', '<tbody>'), bodies.replace('</tbody><tbody>', '</tbody><tfoot>').replace('</tbody></table>', '</tfoot></table>')]) {
    const [first, next] = hits(html, 'Students');
    expect(first.part_of).toBe('Fast ferry');
    expect(next.part_of).toBeUndefined();
    expect(next.fields[1]).toMatchObject({ name: 'Fare', value: '18 EUR' });
    const [a, b] = read(html, '--records', '--json').records;
    expect(a.part_of).toBe('Fast ferry');
    expect(b.part_of).toBeUndefined();
    expect(b.fields[1]).toMatchObject({ name: 'Fare', value: '18 EUR' });
  }
  expect(read(bodies, '--records')).toMatch(/Fast ferry[^]*12 EUR\n# Island prices\n[^\n]*18 EUR/);
  const answer = read(bodies, 'Which class costs 18 EUR?');
  expect(answer).toContain('Students | 18 EUR');
  expect(answer).not.toMatch(/Fast ferry\n(?:Students \| 12 EUR\n)?Students \| 18 EUR/);
});

test('a scoped row with bold or all-header cells cannot rename the following fares', () => {
  const page = '<table><tr><th>Class<th>Fare<th>Days</tr>' +
    '<tr><th scope="row"><strong>Adults</strong><td><td></tr>' +
    '<tr><th scope="row">Students<td>12 EUR<td>Any</tr>' +
    '<tr><th scope="ROW">Children<th>5 EUR<th>Weekends</tr>' +
    '<tr><th scope="row">Seniors<td>9 EUR<td>Monday</tr></table>';
  for (const html of [page, page.replace(/scope="row"/gi, 'role="rowheader"')]) {
    const rows = read(html, '--records', '--json').records;
    expect(rows).toHaveLength(4);
    expect(rows[0].fields[1]).toMatchObject({ name: 'Fare', empty: true });
    expect(rows[1].part_of).toBeUndefined();
    expect(rows[2].fields[1]).toMatchObject({ name: 'Fare', value: '5 EUR' });
    expect(hits(html, 'Seniors')[0].fields).toEqual([
      { name: 'Class', value: 'Seniors' }, { name: 'Fare', value: '9 EUR' }, { name: 'Days', value: 'Monday' },
    ]);
  }
});

test('column roles, scoped row-group labels and a row header at the table corner are distinct', () => {
  const html = '<table><tr><th scope="row">Class<td role="columnheader">Fare</tr>' +
    '<tr><th scope="rowgroup">Ferry<td></tr><tr><th scope="row">Students<td>12 EUR</tr>' +
    '<tr><th scope="rowgroup">Bus<td></tr><tr><th scope="row">Students<td>5 EUR</tr></table>';
  const items = hits(html, 'Students');
  expect(items.map(h => h.part_of)).toEqual(['Ferry', 'Bus']);
  expect(items.map(h => h.fields[1])).toEqual([{ name: 'Fare', value: '12 EUR' }, { name: 'Fare', value: '5 EUR' }]);
  const grid = '<div role="grid"><div role="row"><div role="columnheader">Route</div>' +
    '<div role="columnheader">Fare</div></div><div role="row"><div role="rowheader">Bus</div>' +
    '<div role="gridcell">7 EUR</div></div></div>';
  expect(hits(grid, 'Bus')[0].fields[1]).toEqual({ name: 'Fare', value: '7 EUR' });
});

test('three literal labels can pick a row under a later column header, including text values', async () => {
  const part = (title, first, second) => '<tr><th>Plan<th>' + title + '<th>Setup</tr>' +
    '<tr><td>Basic<td>' + first + '<td>None</tr><tr><td>Family<td>' + second + '<td>Manual</tr>';
  for (const [label, one, two, three, four] of [
    ['Colour', 'Blue', 'White', 'Green', 'Ivory'], ['Allocation', '19', '38', '77', '95'],
  ]) {
    const groups = [part('Monthly', one, two), part('Annual', three, four)];
    for (const first of [true, false]) {
      const page = '<h2>Plans</h2><table><caption>' + label + '</caption>' +
        (first ? groups : groups.reverse()).join('') + '</table>';
      const ask = await saved(page);
      for (const [column, value, other] of [['Annual', four, two], ['Monthly', two, four]]) {
        const r = ask('What is the ' + column.toLowerCase() + ' ' + label.toLowerCase() + ' for Family?');
        expect(r.text).toContain(label);
        expect(r.text).toContain('Plan | ' + column);
        expect(r.text).toContain('Family | ' + value);
        expect(r.text).not.toContain('Family | ' + other);
      }
    }
  }
});

test('a hidden column inside a hidden row cannot shift the next field or hide the rest of the table', async () => {
  const { fromHtml } = await import('../src/page.js');
  for (const attr of ['hidden', 'style="display:none"']) {
    const row = (name, code, fare, hide = '') =>
      '<tr ' + hide + '><td>' + name + '</td><td ' + attr + '>' + code + '</td><td>' + fare + '</td></tr>';
    const html = '<table><tr><th>Class</th><th ' + attr + '>Code</th><th>Price</th></tr>' +
      row('Adults', 'ID1', '€24') + row('Partners', 'Internal', '€12', 'hidden') + row('Students', '', '€8') + '</table>';
    const { blocks } = fromHtml('<main>' + html + '</main>');
    expect(blocks.filter(b => b.cells).map(b => b.cells)).toEqual([
      ['Class', 'Price'], ['Adults', '€24'], ['Partners', '€12'], ['Students', '€8'],
    ]);
    expect(blocks.filter(b => b.hidden).map(b => b.text)).toEqual(['Code', 'ID1', 'Partners | €12', 'Internal']);
  }
});
