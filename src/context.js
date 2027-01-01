// read ownership once, in source order. use the page's original positions, even when a search has skipped hundreds of rows.
import { RATE, RESTRICTS } from './price-cards.js';
const flat = s => s.replace(/\s+/g, ' ').trim();
export const sameScope = (a, b) => a && b && a.home === b.home && a.enclosure === b.enclosure && a.by === b.by && !a.hidden === !b.hidden && !a.edge === !b.edge &&
  !a.main === !b.main && a.page === b.page && a.box === b.box && !a.unseen === !b.unseen;
// a label in the table head covers the table. a label in a body ends with that body.
export const coversRow = (label, b) => label.table === b.table && (label.rowGroup === 0 || label.rowGroup === b.rowGroup);
const labelLike = b => (b.kind === 'p' || b.emphatic) && !b.list && !b.cells && !b.byline && !b.field && !b.link &&
  b.text.length <= 160 && /\p{L}/u.test(b.text) && !/[.?,;…]$/.test(b.text);
const explicit = s => /:$/.test(s) || /^(?:as of|effective|valid|platnost|platné? od|stav k)\s/iu.test(s);
export const introducesRule = s => /(?<!\p{L})(?:must (?:include|contain|bring|show|provide|present)|(?:musí|musíte) (?:obsahovat|zahrnovat|předložit|doložit|uvést))(?:\s*[:.]?)$/iu.test(s);

// a lone list just after a tariff can spell out the requirements for one
// of its classes. match the entire class, with at most a generic price label.
function namedRate(B, { lead, start, end }) {
  const table = B[start - 2]?.table;
  if (!table || !B[start].list || !B.slice(start, Math.min(end + 1, start + 3)).some(x => RESTRICTS.test(x.text))) return false;
  const name = lead.text.trim().toLowerCase().replace(/\s+(?:prices?|fares?|rates?|admission|vstupné|jízdné|cen[ay])$/u, '');
  if (name.length < 4) return false;
  for (let j = start - 2; j >= 0 && j >= start - 14 && B[j].table === table; j--) {
    const b = B[j];
    if (!sameScope(b, lead) || b.group || b.head) break;
    if (b.cells?.[0]?.toLowerCase() === name && b.cells.slice(1).some(value => RATE.test(value))) return true;
  }
  return false;
}

// a repeated fragment target is ambiguous for both labels and notes. keep
// positions in this particular view of the page, including its hidden blocks.
const ids = new WeakMap();
export function uniqueTarget(B, name) {
  let index = ids.get(B);
  if (index?.length !== B.length) {
    const names = new Map();
    for (const [j, b] of B.entries()) for (const id of b.ids || []) names.set(id, names.has(id) ? -1 : j);
    index = { length: B.length, names };
    ids.set(B, index);
  }
  return index.names.get(name);
}

// a short paragraph can introduce a series of lists or tables, each with a separate name. a lone sentence is not a caption.
const rootKey = b => b.table ? 't' + (b.root || b.table) : b.lists?.length ? 'l' + b.lists[0] : '';
function leadIns(B) {
  const starts = new Map(), repeated = new Map();
  const referenced = (name, i) => {
    const j = uniqueTarget(B, name);
    if (j >= 0 && j < i && i - j <= 12) return B[j];
  };
  for (const [i, b] of B.entries()) {
    if (b.emptyList && !b.hidden && !b.edge && !b.unseen && labelLike(b)) {
      const group = 'l' + b.home;
      repeated.set(group, (repeated.get(group) || 0) + 1);
    }
    const key = rootKey(b);
    if (!key) continue;
    if (starts.has(key)) { starts.get(key).end = i; continue; }
    // a broken explicit reference cannot silently borrow the preceding paragraph.
    const prev = b.namedBy === undefined ? B[i - 1] : referenced(b.namedBy, i);
    const lead = sameScope(prev, b) && labelLike(prev) && (b.namedBy || b.id === undefined || prev.id === b.id - 1) ? prev : null;
    const group = key[0] + b.home;
    starts.set(key, { lead, group, start: i, end: i, named: !!b.namedBy });
    if (lead) repeated.set(group, (repeated.get(group) || 0) + 1);
  }
  for (const range of starts.values()) {
    const { lead, group } = range;
    if (!lead || range.named || lead.emphatic || explicit(lead.text)) continue;
    if (repeated.get(group) > 1 && lead.text.split(/\s+/).length <= 14) continue;
    if (B[range.start].list && (introducesRule(lead.text) || namedRate(B, range))) continue;
    range.lead = null;
  }
  return starts;
}

// resolve an explicit column within the active header of this table only.
// a missing, repeated or ambiguous reference leaves the original grid alone.
function namedColumns(head, row) {
  const ids = head.columnIds;
  if (!ids || ids.length !== head.cells.length || row.references.length !== row.cells.length) return;
  const order = [];
  for (const [k, names] of row.references.entries()) {
    if (!k && !names.length) { order.push(0); continue; }
    if (names.length !== 1) return;
    const at = ids.indexOf(names[0]);
    if (at < 0 || !head.cells[at] || ids.lastIndexOf(names[0]) !== at || order.includes(at)) return;
    order.push(at);
  }
  if (order.every((x, k) => x === k)) return;
  return { ...head, sourceHead: head, cells: order.map(k => head.cells[k]),
    cellNotes: head.cellNotes && order.map(k => head.cellNotes[k]) };
}

const layouts = new WeakMap();
function layoutOf(B) {
  const saved = layouts.get(B);
  if (saved && saved.length === B.length) return saved;
  const position = new Map(B.map((b, i) => [b, i]));
  const captions = new Map(), tables = new Map(), rows = new Map(), ranges = leadIns(B);
  const terms = new Map(), definitions = new Map();
  for (const [i, b] of B.entries()) {
    if (b.dl && b.kind === 'dt') terms.set(b.dl, b);
    if (b.dl && b.label && b.kind !== 'dt') {
      const term = terms.get(b.dl);
      if (sameScope(term, b) && term.text === b.label && term.text.length <= 160) definitions.set(b, term);
    }
    if (b.of) captions.set(b.of, b);
    if (!b.table || !b.cells) continue;
    let group = tables.get(b.table);
    if (!group || !sameScope(group.first, b)) {
      group = { first: b, heads: [] };
      tables.set(b.table, group);
    }
    if (group.part && !coversRow(group.part, b)) group.part = null;
    if (b.group) { group.part = b; continue; }
    if (b.head) {
      if (group.started) { group.heads = []; group.started = false; }
      group.heads.push(b);
      continue;
    }
    group.started = true;
    const named = b.references && group.heads.length === 1 && namedColumns(group.heads[0], b);
    if (named) position.set(named, position.get(named.sourceHead));
    rows.set(i, { heads: named ? [named] : group.heads, part: group.part });
  }
  const above = i => {
    const b = B[i], { heads, part } = rows.get(i) || {}, t = b.root || b.table;
    const range = ranges.get(rootKey(b)), lead = sameScope(range?.lead, b) ? range.lead : null;
    const cap = t && captions.get(t), caption = cap && sameScope(cap, b) ? cap : t && lead;
    const intro = !t && (lead || definitions.get(b));
    return { caption, part, heads, intro, start: range?.start ?? i, end: range?.end ?? i };
  };
  const layout = { above, position, length: B.length };
  layouts.set(B, layout);
  return layout;
}

export const surroundings = (B, i) => B[i].table || B[i].list ? layoutOf(B).above(i) : { start: i, end: i };

// when an unlabelled body follows a named one, repeat the table title as a boundary.
export function leavesGroup(B, i, b) {
  const prev = B?.[i];
  return b.table && !b.head && !b.group && prev?.table === b.table && !coversRow(prev, b) &&
    (prev.group || layoutOf(B).above(i).part);
}

export function ownersOf(B) {
  let layout;
  return i => {
    const b = B[i], { caption, part, heads, intro } = b.table || b.list ? (layout ||= layoutOf(B)).above(i) : {};
    const label = [...new Set([intro?.text, b.label].filter(s => s && s !== b.text && !b.path?.includes(s)))].join(' > ');
    const columns = heads?.length ? Array.from({ length: heads.reduce((n, h) => Math.max(n, h.cells.length), b.cells.length) }, (_, k) => [...new Set(heads.map(h => h.cells[k]).filter(Boolean))].join(' / ')) : [];
    const offers = b.offer?.fields, offset = b.offer && b.offsetInOffer - b.offer.firstField;
    return {
      ...(label ? { label } : {}),
      ...(b.offer?.scope ? { panel: b.offer.scope } : {}),
      ...(b.offer?.detail && !b.offsetInOffer ? { detail: b.offer.detail } : {}),
      ...(offers && offset < 2 * offers.length ? { fields: offset < 0 ? offers : [offers[Math.floor(offset / 2)]] } : {}),
      ...(caption ? { caption: caption.text } : {}),
      ...(part ? { part_of: part.cells[0] } : {}),
      ...(columns.some(Boolean) ? { columns } : {}),
      ...(b.by ? { comment: b.by } : {}),
      ...(b.aside === 'quote' ? { quote: true } : {}),
      ...(b.page ? { page: b.page } : {}),
    };
  };
}

// put missing structural lines back before the reader fits the passage to its budget. keep their own IDs and source order.
export function includeOwners(B, lines, first, attach) {
  const selected = [...lines.keys()].filter(i => (B[i]?.cells || B[i]?.list || B[i]?.dl && B[i].label) && !B[i].data);
  if (!selected.length) return;
  const { above, position } = layoutOf(B);
  let left = 900;
  for (const i of selected) {
    const { caption, part, heads, intro } = above(i);
    for (const b of [caption, intro, part, ...(heads || [])]) {
      if (!b) continue;
      if (lines.has(position.get(b))) { attach?.(position.get(b), i); continue; }
      if (b.text.length > Math.min(320, left)) continue;
      // some answers order sections by relevance. a label needs the position of its group in that order.
      if (first?.has(B[i].id) && b.id !== undefined && !first.has(b.id)) first.set(b.id, first.get(B[i].id));
      lines.set(position.get(b), b.text);
      attach?.(position.get(b), i);
      left -= b.text.length + 1;
    }
  }
}

// reserve a whole option within --max. a shared header or note only costs
// space the first time, just as when printing the result.
export function reserve(B, lines, rows, kept, left) {
  for (const j of rows) {
    if (kept.has(j) || B[j].kind === 'h') continue;
    left -= lines.get(j).length + 1;
    if (left < 0) return null;
  }
  for (const j of rows) kept.add(j);
  return left;
}

// a machine timestamp can resolve "yesterday", or distinguish two replies on the same day.
export const saidWhen = by => by.at && (!/\d{4}/.test(by.date || '') ||
  /T\d\d:\d\d/.test(by.at) && !/\d:\d\d/.test(by.date)) ? by.at : by.date;

// a label before an ellipsis can look as if it belongs to a different passage. show a selected term,
// list introduction or caption as a subheading. keep the original lines in evidence.
export function subheadings(items) {
  const key = b => b.id ?? b, shown = new Map(items.map(({ B, j }) => [key(B[j]), B[j]]));
  const children = new Map(), names = new Map();
  for (const { B, j } of items) {
    const b = B[j];
    if (b.enclosure && b.kind === 'summary' && !b.by && b.text.length <= 200) names.set(b, b);
    if (!(b.list || b.cells || b.dl && b.label) || b.data || b.offer || b.by) continue;
    const owner = layoutOf(B).above(j), intro = b.cells ? owner.caption : owner.intro;
    if (!intro || !shown.has(key(intro)) || intro.kind !== 'dt' && intro.text.length > 72) continue;
    const label = shown.get(key(intro));
    if (!children.has(label)) children.set(label, []);
    children.get(label).push(b);
  }
  for (const [label, group] of children) {
    if (group.length === 1 && group[0].id === label.id + 1) continue;
    names.set(label, label);
    for (const b of group) names.set(b, label);
  }
  return names;
}

// a repeated heading followed by a date or delimiter needs printing only once.
const restated = (caption, heading) => heading && caption?.startsWith(heading) && /^(?:$|\s+\d|\s*[–—|:,(/-])/.test(caption.slice(heading.length));

// when a field is selected on its own, the card name still belongs above it, including after a gap.
export function passagePath(b, path = b.path, label) {
  const place = b.enclosure && b.label && !b.option && !b.by && !path.includes(b.label) ? [...path, b.label] : path;
  const here = b.kind === 'h' ? [...place, b.text] : place;
  if (label?.kind === 'caption' && restated(label.text, here.at(-1))) return [...here.slice(0, -1), label.text];
  if (label && !here.includes(label.text)) return [...here, label.text];
  const author = b.by?.author;
  if (author && here.at(-1) === author && here.at(-3) === author && /^re:\s*/i.test(here.at(-2))) {
    const topic = here.at(-2).replace(/^re:\s*/i, '');
    return here.slice(0, -3).includes(topic) ? here.slice(0, -2) : here.slice(0, -1);
  }
  if (!b.offer) return here;
  return [...new Set([b.offer.scope, ...here, b.offer.title].filter(Boolean))];
}

const clip = (s, n) => s.length <= n ? s : s.slice(0, n - 2).replace(/[\uD800-\uDBFF]$/, '').trimEnd() + ' …';
const squeeze = s => flat(s.normalize('NFC')).toLowerCase();
const pair = f => (f.name ? f.name + ': ' : '') + (f.value || '(empty)');

// use the same window around a literal hit in a paragraph or a single long cell.
export function matchWindow(t, p, len) {
  let a = Math.max(0, p - 100), z = Math.min(t.length, p + len + 140);
  if (a) a = t.indexOf(' ', a) + 1 || a;
  if (a > p) a = p;
  if (z < t.length) {
    const s = t.lastIndexOf(' ', z);
    if (s > p + len) z = s;
  }
  if (/[\uDC00-\uDFFF]/.test(t[a])) a--;
  if (/[\uD800-\uDBFF]/.test(t[z - 1])) z++;
  return (a ? '… ' : '') + t.slice(a, z) + (z < t.length ? ' …' : '');
}

// if the answer gives just one long row, put each value next to its heading. a
// comparison still needs the grid. keep both source lines intact in the evidence.
export function wideRows(items) {
  const rows = new Map(), shown = new Map(), paired = new Map();
  for (const { B, j, t } of items) {
    const b = B[j];
    if (!b.cells) continue;
    shown.set(b, t);
    if (b.head || b.group) continue;
    const { heads } = surroundings(B, j);
    if (heads?.length !== 1) continue;
    const head = heads[0], printed = head.sourceHead || head;
    if (!rows.has(printed)) rows.set(printed, []);
    rows.get(printed).push({ head, row: b });
  }
  for (const [printed, group] of rows) for (const { head, row } of group) {
    if (!head.sourceHead && (group.length > 1 || row.cells.length < 7 || !head.cells.every(Boolean) ||
        new Set(head.cells).size !== head.cells.length)) continue;
    if (row.by || row.aside || row.cells.length > 32 || shown.get(printed) !== printed.text ||
        shown.get(row) !== row.text || head.cells.length !== row.cells.length) continue;
    const text = row.cells.map((value, k) => pair({ name: head.cells[k], value })).join(' | ');
    if (text.length > 900 || text.length > head.text.length + row.text.length + 48) continue;
    if (group.length === 1) paired.set(printed, null);
    paired.set(row, text);
  }
  return paired;
}

// a single cell spanning a run of results names the run. equal names
// in separate header cells are independent, even when printed side by side.
function groupedPairs(B, i, fields, pairs) {
  const { heads } = surroundings(B, i), head = heads?.length === 1 && heads[0];
  if (!head?.starts || head.cells.length !== fields.length || head.starts.length === fields.length ||
      head.starts[0] !== 0 || B[i].starts?.length !== fields.length) return pairs;
  const out = [];
  for (const [k, start] of head.starts.entries()) {
    const end = head.starts[k + 1] ?? fields.length, part = fields.slice(start, end), name = part[0]?.name;
    if (name && part.length >= 3 && part.every(f => f.name === name && f.value.length < 45 && !/[\[\]|]/.test(f.value))) {
      out.push(name + ': [' + part.map(f => f.value || '(empty)').join(' | ') + ']');
    } else out.push(...pairs.slice(start, end));
  }
  return out;
}

// the normal search window may start halfway through a row. expand by whole cells, favouring the row key and the match.
function rowExcerpt(B, i, columns, what, excerpt, info, column) {
  const b = B[i];
  const fields = b.cells.map((value, k) => ({ name: columns[k] || null, value, ...(!value ? { empty: true } : {}) }));
  if (column) {
    info.fields = [0, column].map(k => ({ ...fields[k], column: k + 1 }));
    info.partial_fields = true;
    return info.fields.map(pair).join(column === 1 ? ' | ' : ' | … | ') + (column < fields.length - 1 ? ' | …' : '');
  }
  const needle = squeeze(what), pairs = fields.map(pair);
  const whole = (fields.length <= 32 ? groupedPairs(B, i, fields, pairs) : pairs).join(' | ');
  if (fields.length <= 32 && whole.length <= 540) {
    info.fields = fields;
    if (squeeze(whole).includes(needle) && fields.some(f => squeeze(f.value).includes(needle))) return whole;
    // a search can include the separators between cells. preserve that exact sequence.
    return '[' + columns.join(' | ') + '] ' + excerpt;
  }
  const hit = fields.findIndex(f => squeeze(f.value).includes(needle));
  if (hit < 0) return excerpt;
  const keep = new Set([0, hit]);
  // even a single field may exceed the budget. keep its heading and a window from
  // inside it, so words from the next cell cannot be attributed to this one.
  if (pairs[0].length + (hit ? pairs[hit].length : 0) > 500) {
    for (const k of keep) {
      const f = fields[k], name = f.name && clip(f.name, 90), text = flat(f.value.normalize('NFC'));
      const value = k === hit ? matchWindow(text, text.toLowerCase().indexOf(needle), needle.length) : clip(text, 150);
      if (k === hit && !squeeze(value).includes(needle)) return excerpt;
      if (name === f.name && value === f.value) continue;
      fields[k] = { name, value, partial: true };
      pairs[k] = pair(fields[k]);
    }
  }
  let room = 500 - pairs[0].length - (hit ? pairs[hit].length : 0);
  for (const k of [1, hit - 1, hit + 1, 2, 3, 4, 5]) {
    if (keep.has(k) || !pairs[k] || pairs[k].length + 3 > room) continue;
    room -= pairs[k].length + 3;
    keep.add(k);
  }
  const take = [...keep].sort((a, b) => a - b);
  if (take.length === fields.length && !fields.some(f => f.partial)) { info.fields = fields; return whole; }
  info.fields = take.map(k => ({ ...fields[k], column: k + 1 }));
  info.partial_fields = true;
  return take.map((k, j) => (j && k > take[j - 1] + 1 ? '… | ' : '') + pairs[k]).join(' | ') +
    (take.at(-1) < fields.length - 1 ? ' | …' : '');
}

// the final words of a long heading often give its date or location.
export function shortHeading(s, width = 140) {
  if (s.length <= width) return s;
  const tail = Math.floor(width / 3);
  const start = s.slice(0, width - tail - 3).replace(/[\uD800-\uDBFF]$/, '').replace(/\s\S{0,12}$/, '');
  const end = s.slice(-tail).replace(/^[\uDC00-\uDFFF]/, '').replace(/^\S{0,10}\s/, '');
  return start.trimEnd() + ' … ' + end.trimStart();
}

// a season or region in the middle may be the only difference between two
// otherwise identical prices. share the space across all the levels.
function shortPath(path) {
  const steps = path.length > 12 ? [...path.slice(0, 5), '…', ...path.slice(-6)] : path;
  const width = Math.min(150, Math.floor(600 / steps.length));
  return steps.map(s => shortHeading(s, width)).join(' > ');
}

export function headingOf(b, info, title) {
  const { caption, part_of: part, label, quote, page, comment } = info;
  const people = comment && new Set([...(b.speakers || []), comment.author, comment.reply_to]);
  const path = (b.path || []).filter((p, k, all) => {
    if (!k && title.startsWith(p) && /^\s*(?:[|–—:·•,(\/-]|$)/.test(title.slice(p.length))) return false;
    if (people && (people.has(p) || /^re:/i.test(p) && all.slice(0, k).includes(p.replace(/^re:\s*/i, '')))) return false;
    return !(restated(caption, p) || p === all[k - 1]);
  });
  const where = [...new Set([info.panel, ...path, caption, part, label && !caption?.includes(label) && !path.includes(label) && label].filter(Boolean))].map(flat);
  const by = comment && [comment.author || 'author unknown', saidWhen(comment), comment.reply_to && 'to ' + comment.reply_to].filter(Boolean).join(', ');
  return [page && 'p. ' + page, where.length && '# ' + shortPath(where), by && (quote ? 'quoted in ' : '') + flat(by)].filter(Boolean).join(' | ');
}

// the excerpt remains literal in JSON. the terminal can pair a cell with its own heading when doing so keeps the whole match.
export function describeHit(B, h, owner, title, what) {
  const b = B[h.at];
  const { columns, ...info } = owner, prefix = headingOf(b, info, title);
  let text = (columns || h.column) && !h.through ? rowExcerpt(B, h.at, columns || [], what, h.text, info, h.column) : h.text;
  if (b.offer && info.fields && !h.through) {
    const offset = b.offsetInOffer - b.offer.firstField;
    if (offset < 0) text += ' | ' + [info.detail, ...info.fields.map(pair)].filter(Boolean).join(' | ');
    else if (offset % 2 === 0) text = pair(info.fields[0]);
  }
  return { info, text: (prefix ? prefix + ' | ' : '') + (info.quote ? '> ' : '') + text };
}
