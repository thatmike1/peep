// look up the row only when the question supplies independent labels for all three axes.
// subjects are matched to the local group or caption, never just to the previous table.
import { spell } from './cases.js';
import { surroundings } from './context.js';
import { kindOf, wordsOf } from './seek.js';
import { line } from './view.js';

const key = s => wordsOf(spell(s)).join(' ');
const present = (q, name) => name && /\p{L}/u.test(name) && q.includes(' ' + name + ' ');
const visible = b => b.cells && !b.group && !b.head && !b.data && !b.hidden && !b.unseen && !b.by && !b.aside &&
  (!b.edge || b.main) && b.cells.length >= 2 && b.cells[0] && b.text.length <= 640;
const choice = (B, at) => ({ at, lines: new Map(at.map(i => [i, line(B[i])])), near: true, weak: true,
  doubt: 'check the selected row under the named column' });

export function intersection(ix, question) {
  if (!ix.table.size || !['number', 'money'].includes(kindOf(question))) return null;
  const { B } = ix, q = ' ' + key(question) + ' ', at = [];
  for (const [i, b] of B.entries()) {
    if (!visible(b) || !/\d/.test(b.text)) continue;
    const { heads, part, caption } = surroundings(B, i);
    if (!heads?.length || !part && !caption) continue;
    const place = key((part || caption).text);
    if (!present(q, place)) continue;
    const row = key(b.cells[0]);
    if (row === place || !present(q, row)) continue;
    const columns = b.cells.filter((value, k) => k && /\d/.test(value) && heads.some(h => {
      const field = key(h.cells[k] || '');
      return field !== row && field !== place && present(q, field);
    }));
    if (columns.length !== 1) continue;
    at.push(i);
    if (at.length > 3) return null;
  }
  return at.length ? choice(B, at) : null;
}
