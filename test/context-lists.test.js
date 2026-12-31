import { test, expect } from 'bun:test';
import { saved } from './context-kit.js';

const places = ['Market', 'Central', 'South', 'Library', 'Marina', 'Green', 'Mill', 'North'];
const list = (name, lines) => '<p>' + name + '</p><ul>' + lines.map(s => '<li>' + s + '</li>').join('') + '</ul>';

test('short gaps cannot pull an earlier list into the answer for another office', async () => {
  for (const first of [true, false]) {
    const html = '<h2>Distance from offices</h2>' + places.map((g, i) => {
      const pair = ['Station ' + (i + 1) + ' km', 'Airport ' + (15 + i) + ' km'];
      return list(g + ' office', first ? pair : pair.reverse());
    }).join('');
    const ask = await saved(html);
    const r = ask('How far is the station from the Library office?');
    expect(r.text).toContain('Library office');
    expect(r.text).toContain('Station 4 km');
    expect(r.text).not.toMatch(/Market office|Central office|South office|Station 3 km/);
  }
});
