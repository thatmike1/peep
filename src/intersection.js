// look up the row only when the question supplies independent labels for all three axes.
// subjects are matched to the local group or caption, never just to the previous table.
import { spell } from './cases.js';
import { surroundings } from './context.js';
import { kindOf, termsOf, wordsOf } from './seek.js';
import { line } from './view.js';

const key = s => wordsOf(spell(s)).join(' ');
const present = (q, name) => name && /\p{L}/u.test(name) && q.includes(' ' + name + ' ');
const visible = b => b.cells && !b.group && !b.head && !b.data && !b.hidden && !b.unseen && !b.by && !b.aside &&
  (!b.edge || b.main) && b.cells.length >= 2 && b.cells[0] && b.text.length <= 640;
const choice = (B, at) => ({ at, lines: new Map(at.map(i => [i, line(B[i])])), near: true, weak: true,
  doubt: 'check the selected row under the named column' });

// inflected labels may not occur literally in the question. ask the existing word index for
// strong matches, accounting for each word only once. a shared word alone is never a key.
function namedFields(ix, question, count) {
  const { B } = ix, terms = termsOf(ix, question);
  if (terms.length < 3) return null;
  const match = (s, used) => {
    const words = wordsOf(s.replace(/\s*\(.*/, ''));
    if (!words.length || words.length > 5 || !words.some(w => /\p{L}{3}/u.test(w))) return;
    const out = new Set(used);
    for (const w of words) {
      const t = terms.find(t => !out.has(t) && t.forms.get(w) >= .85);
      if (!t) return;
      out.add(t);
    }
    return out;
  };
  let answer;
  for (const [i, b] of B.entries()) {
    if (!visible(b) || b.cells.length < 3 || !/\d/.test(b.text)) continue;
    const { heads } = surroundings(B, i);
    if (heads?.length !== 1) continue;
    const header = heads[0].cells, name = match(b.cells[0]);
    if (!name) continue;
    let subject = name;
    if (count) {
      if (!header.some((s, k) => /^(?:quantity|amount|units?|count|number|množství|počet)$/iu.test(s) && /\d/.test(b.cells[k]))) continue;
      subject = match(b.cells[1], name);
      if (!subject) continue;
    }
    const fields = header.filter((s, k) => {
      if (k < (count ? 2 : 1) || !/\d/.test(b.cells[k])) return false;
      const all = match(s, subject);
      return all && all.size >= 3;
    });
    if (!fields.length) continue;
    if (answer || fields.length !== 1) return null;
    answer = choice(B, [i]);
  }
  return answer;
}

// a literal identifier can be anywhere in a row. it is useful only with an independent
// named column, and only if a single visible row fits across all matching tables.
const codesOf = s => new Set(s.match(/(?<![\p{L}\p{N}])(?:[A-Z]{3,8}|[A-Z]{1,6}\d{1,5})(?![\p{L}\p{N}])/gu));
function byCode(ix, question) {
  const { B } = ix, codes = codesOf(question);
  if (!codes.size) return null;
  const q = ' ' + key(question) + ' ', fields = new Map();
  let answer;
  for (const [i, b] of B.entries()) {
    if (!visible(b) || b.cells.length < 3) continue;
    const row = b.cells.findIndex(s => codes.has(s));
    if (row < 0) continue;
    const { heads } = surroundings(B, i);
    if (heads?.length !== 1) continue;
    const h = heads[0], code = key(b.cells[row]);
    if (!fields.has(h)) fields.set(h, h.cells.map(s => key((s || '').replace(/\s*\(.*/, ''))));
    const named = fields.get(h).map((name, k) => k !== row && name !== code && name.length >= 2 && present(q, name));
    if (!named.some(Boolean)) continue;
    // a blank in one period is not a request for the value from another.
    if (answer || !named.some((yes, k) => yes && /\d/.test(b.cells[k]))) return null;
    answer = choice(B, [i]);
  }
  return answer || null;
}

// a quantity follow-up refers back to the row just asked about. require the table to show
// both a quantity and the other requested measure. keep both questions in the JSON reply.
export function withQuantity(ix, [first, second]) {
  if (!ix.table.size || !/^(?:how many (?:(?:of )?(?:those|them)|is that|are there)|kolik (?:jich|to|je jich)(?: to)?(?: je)?)\s*\??$/iu.test(second)) return null;
  return namedFields(ix, first, true);
}

export function intersection(ix, question) {
  if (!ix.table.size) return null;
  const kind = kindOf(question);
  if (!kind || kind === 'number' || kind === 'money') {
    const coded = byCode(ix, question);
    if (coded) return coded;
  }
  if (!['number', 'money'].includes(kind)) return null;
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
  return at.length ? choice(B, at) : kind === 'money' ? namedFields(ix, question, false) : null;
}
