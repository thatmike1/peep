// read the name and days of a timetable once. a notice may be printed after
// all the lists in a section, including one for a different place.
import { days } from './agree.js';
import { daysIn } from './cases.js';
import { sameScope, surroundings } from './context.js';
import { RATE, RESTRICTS } from './price-cards.js';
import { gives, wordsOf } from './seek.js';

const CLOSED = /(?<!\p{L})(?:closed|shut|zavřeno|uzavřen\p{L}*|geschlossen|fermé|cerrado)(?!\p{L})/iu;
const CUTOFF = /(?<!\p{L})(?:holidays?|last|latest|before|after|entry|admission|svát\p{L}*|poslední|nejpozději|před|vstup)(?!\p{L})/iu;
const LIMIT = /(?<!\p{L})(?:booking|reservations?|appointments?|except|rezervac\p{L}*|výjim\p{L}*)(?!\p{L})/iu;
const SLOT = /(?:^|\|\s*)\d{1,2}[:.]\d\d\b|\b\d{1,2}[:.]\d\d\s*$/;
const ALL = /(?<!\p{L})(?:all|every|both|všechny|všech|obě|každ\p{L}*)(?!\p{L})/iu;
const EXCEPT = /(?<!\p{L})(?:except|excluding|apart from|kromě|mimo|s výjimkou)(?!\p{L})/iu;
const CHANGE = /(?<!\p{L})(?:opens?|closes?|opening|closing|otev[řr]\p{L}*|zav[řr]\p{L}*)(?!\p{L})/iu;
const pages = new WeakMap();

// take the longest name at each position. "North East office" is one
// name, "East office and South office" names both. "all day" names nobody.
function addressed(section, label, text) {
  const names = new Set();
  if (!section.names.size || ALL.test(text) && EXCEPT.test(text)) return names;
  const tokens = wordsOf([label, text].filter(Boolean).join(' '));
  for (let i = 0; i < tokens.length; i++) {
    const max = section.lengths.get(tokens[i]);
    if (!max) continue;
    for (let end = Math.min(tokens.length, i + max); end > i; end--) {
      const phrase = tokens.slice(i, end).join(' ');
      if (!section.names.has(phrase)) continue;
      names.add(phrase);
      i = end - 1;
      break;
    }
  }
  return names;
}

function heading(B, i) {
  const { intro, caption, part } = surroundings(B, i);
  return intro?.text || part?.cells[0] || caption?.text;
}

function times(B) {
  const saved = pages.get(B);
  if (saved?.length === B.length) return saved;
  const rows = new Map(), sections = new Map(), notices = new Map();
  for (const [i, b] of B.entries()) {
    if (!b.text || b.text.length > 300 || b.data || b.by || b.edge || b.unseen || b.hidden || b.head || b.group ||
        b.kind === 'h' || b.aside || b.link > .5 || RATE.test(b.text)) continue;
    const timed = gives('time', b.text), clock = timed || CLOSED.test(b.text);
    if (!clock && !RESTRICTS.test(b.text)) continue;
    const except = EXCEPT.exec(b.text);
    const when = except && daysIn(b.text) || days(b.text), cutoff = CUTOFF.test(b.text), limit = cutoff || LIMIT.test(b.text);
    if (!(clock && when.size) && !(limit && (clock || when.size))) continue;
    if (!sections.has(b.home)) sections.set(b.home, { names: new Set(), lengths: new Map(), byName: new Map() });
    const section = sections.get(b.home), head = heading(B, i);
    // “16:05 | daily except Sunday” qualifies that departure, not its neighbours.
    // a separately labelled holiday timetable or a last entry notice still applies.
    const schedule = timed && SLOT.test(b.text) && !CHANGE.test(b.text) && !CLOSED.test(b.text) &&
      (!cutoff || except && !CUTOFF.test(b.text.slice(0, except.index)));
    const special = head && (CUTOFF.test(head) || LIMIT.test(head) || RESTRICTS.test(head));
    const change = limit || RESTRICTS.test(b.text);
    if ((b.list || b.cells) && clock && when.size && !special && (!change || schedule)) {
      const tokens = head && wordsOf(head), name = tokens?.join(' ');
      if (name && !section.names.has(name)) {
        section.names.add(name);
        section.lengths.set(tokens[0], Math.max(tokens.length, section.lengths.get(tokens[0]) || 0));
      }
      rows.set(i, { name, when, section });
    } else if (special || change || CLOSED.test(b.text) || CHANGE.test(b.text)) {
      notices.set(i, { section, when, head });
    }
  }
  // names can be introduced below their notices. resolve each notice once.
  for (const [at, note] of notices) {
    const { section, head } = note;
    note.names = addressed(section, head, B[at].text);
    const item = { at, role: 'qualified', ...(head ? { label: head } : {}) };
    for (const name of note.names.size ? note.names : ['']) {
      if (!section.byName.has(name)) section.byName.set(name, []);
      section.byName.get(name).push(item);
    }
  }
  const value = { length: B.length, rows, notices };
  pages.set(B, value);
  return value;
}

export function otherHours(B, i, j) {
  if (!B[j] || !B[i]?.list && !B[i]?.cells) return false;
  const { rows, notices } = times(B), row = rows.get(i);
  if (!row) return false;
  const b = B[j], next = rows.get(j), note = notices.get(j);
  const when = next?.when || note?.when || days(b.text);
  if (when.size && ![...when].some(d => row.when.has(d))) return true;
  if (!row.name || !sameScope(B[i], b)) return false;
  if (next?.name) return next.name !== row.name;
  const names = note?.names || addressed(row.section, heading(B, j), b.text);
  return names.size > 0 && !names.has(row.name);
}

export function hoursNotes(B, i) {
  const b = B[i];
  if (!b.list && !b.cells) return [];
  const row = times(B).rows.get(i);
  if (!row) return [];
  const notes = row.section.byName, shared = notes.get('') || [], own = row.name && notes.get(row.name);
  const candidates = own ? [...shared, ...own].sort((a, b) => a.at - b.at) : shared;
  const out = [];
  for (const note of candidates) {
    if (sameScope(b, B[note.at]) && !otherHours(B, i, note.at)) out.push(note);
    if (out.length === 3) break;
  }
  return out;
}
