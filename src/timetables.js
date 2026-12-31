// read the name and days of a timetable once. a notice may be printed after
// all the lists in a section, including one for a different place.
import { days } from './agree.js';
import { sameScope, surroundings } from './context.js';
import { RATE, RESTRICTS } from './price-cards.js';
import { gives, wordsOf } from './seek.js';

const CLOSED = /(?<!\p{L})(?:closed|shut|zavřeno|uzavřen\p{L}*|geschlossen|fermé|cerrado)(?!\p{L})/iu;
const LIMIT = /(?<!\p{L})(?:holidays?|last|latest|before|after|entry|admission|booking|reservations?|appointments?|except|svát\p{L}*|poslední|nejpozději|před|vstup|rezervac\p{L}*|výjim\p{L}*)(?!\p{L})/iu;
const ALL = /(?<!\p{L})(?:all|every|both|všechny|všech|obě|každ\p{L}*)(?!\p{L})/iu;
const named = t => ' ' + wordsOf(t).join(' ') + ' ';
const pages = new WeakMap();

function times(B) {
  const saved = pages.get(B);
  if (saved?.length === B.length) return saved;
  const rows = new Map(), sections = new Map();
  for (const [i, b] of B.entries()) {
    if (!b.text || b.text.length > 300 || b.data || b.by || b.edge || b.unseen || b.hidden || b.head || b.group ||
        b.kind === 'h' || b.aside || b.link > .5 || RATE.test(b.text)) continue;
    const clock = gives('time', b.text) || CLOSED.test(b.text);
    if (!clock && !RESTRICTS.test(b.text)) continue;
    const when = days(b.text), limit = LIMIT.test(b.text);
    if (!(clock && when.size) && !(limit && (clock || when.size))) continue;
    if (!sections.has(b.home)) sections.set(b.home, { names: new Set(), notices: [] });
    const section = sections.get(b.home), { intro, caption, part } = surroundings(B, i);
    const head = intro?.text || part?.cells[0] || caption?.text;
    const change = limit || RESTRICTS.test(b.text) || head && (LIMIT.test(head) || RESTRICTS.test(head));
    if ((b.list || b.cells) && clock && when.size && !change) {
      const name = head && named(head);
      if (name) section.names.add(name);
      rows.set(i, { name, when, section });
    } else if (change || CLOSED.test(b.text)) {
      section.notices.push({ at: i, role: 'qualified', ...(head ? { label: head } : {}) });
    }
  }
  const value = { length: B.length, rows };
  pages.set(B, value);
  return value;
}

export function otherHours(B, i, j) {
  if (!B[j] || !B[i]?.list && !B[i]?.cells) return false;
  const { rows } = times(B), row = rows.get(i);
  if (!row) return false;
  const b = B[j], next = rows.get(j);
  const when = next?.when || days(b.text);
  if (when.size && ![...when].some(d => row.when.has(d))) return true;
  if (!row.name || !sameScope(B[i], b)) return false;
  const { intro, caption, part } = surroundings(B, j);
  const heading = intro?.text || part?.cells[0] || caption?.text || '';
  if (ALL.test(heading) || ALL.test(b.text)) return false;
  if (next?.name) return next.name !== row.name;
  // choose the longest matching name, so East office and North East office
  // can be distinguished even when mentioned in a paragraph.
  const text = named(heading + ' ' + b.text);
  let length = 0;
  for (const name of row.section.names) if (name.length > length && text.includes(name)) length = name.length;
  return length > 0 && (!text.includes(row.name) || length > row.name.length);
}

export function hoursNotes(B, i) {
  const b = B[i];
  if (!b.list && !b.cells) return [];
  const row = times(B).rows.get(i);
  if (!row) return [];
  return row.section.notices.filter(({ at }) => sameScope(b, B[at]) && !otherHours(B, i, at)).slice(0, 3);
}
