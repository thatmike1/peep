// look up the row only when the question supplies independent labels for all three axes.
// subjects are matched to the local group or caption, never just to the previous table.
import { spell } from './cases.js';
import { surroundings } from './context.js';
import { figuresOf } from './doubts.js';
import { RATE } from './price-cards.js';
import { footnotes, qualifiers } from './qualifiers.js';
import { gives, kindOf, namesKind, termsOf, wordsOf } from './seek.js';
import { line } from './view.js';

const key = s => wordsOf(spell(s)).join(' ');
const present = (q, name) => name && /\p{L}/u.test(name) && q.includes(' ' + name + ' ');
const visible = b => b.cells && !b.group && !b.head && !b.data && !b.hidden && !b.unseen && !b.by && !b.aside &&
  (!b.edge || b.main) && b.cells.length >= 2 && b.cells[0] && b.text.length <= 640;
const choice = (B, at) => ({ at, lines: new Map(at.map(i => [i, line(B[i])])), near: true, weak: true,
  doubt: 'check the selected row under the named column' });
const onePrice = (B, i, column, slot = null) => ({ ...choice(B, [i]), prices: new Map([[column, slot]]) });

const QUANTITY = /^(?:quantity|amount|units?|count|number|množství|počet)$/iu;
// only one unambiguous whole number. do not select a tier by a date, range or percentage.
function quantityOf(q) {
  if (/\d[.,:/]\d|%/.test(q)) return;
  const words = figuresOf(q.replace(/(?<!\p{L})sto(?!\p{L})/giu, 'one hundred')
    .replace(/(?<!\p{L})tisíc(?!\p{L})/giu, 'one thousand'));
  const digits = q.match(/\d+/g) || [];
  if (words.length + digits.length !== 1 || words[0]?.nth) return;
  const n = words[0]?.n || digits[0];
  if (/^(?:19|20)\d\d$/.test(n)) return;
  return { n, spelled: !digits.length };
}

// inflected labels may not occur literally in the question. ask the existing word index for
// strong matches, accounting for each word only once. a shared word alone is never a key.
function labelMatch(terms, s, used, inflected) {
  const words = wordsOf(s.replace(/\s*\(.*/, ''));
  if (!words.length || words.length > 5 || !words.some(w => /\p{L}{3}/u.test(w))) return;
  const out = new Set(used);
  for (const w of words) {
    const t = terms.find(t => !out.has(t) && (t.forms.get(w) >= .85 ||
      inflected && w.length >= 5 && t.forms.get(w) >= .75 && t.key.startsWith(w.slice(0, 5))));
    if (!t) return;
    out.add(t);
  }
  return out;
}

function namedFields(ix, question, count, quantity) {
  const { B } = ix, terms = termsOf(ix, question);
  if (terms.length < 2) return null;
  const q = ' ' + key(question) + ' ';
  // a pair like "box office / e-ticket" can share a cell. keep the two prices in their
  // original order. require the whole channel name and an independent audience.
  const channels = new Map();
  function paired(header) {
    if (count) return;
    if (!channels.has(header)) {
      const labels = [];
      header.forEach((s, k) => {
        if (!k || !s?.includes('/')) return;
        const titles = s.split('/');
        for (const [slot, t] of titles.entries()) {
          const label = key(t);
          if (label.includes(' ') && present(q, label)) labels.push({ k, size: titles.length, label, slot });
        }
      });
      channels.set(header, labels.length === 1 ? labels[0] : null);
    }
    return channels.get(header);
  }
  let answer = null;
  const otherAmounts = [];
  for (const [i, b] of B.entries()) {
    if (!visible(b)) continue;
    const { heads } = surroundings(B, i);
    if (heads?.length !== 1) continue;
    const header = heads[0].cells, channel = paired(header);
    if (!channel && b.cells.length < 3) continue;
    const name = labelMatch(terms, b.cells[0], null, channel || quantity);
    if (!name) continue;
    if (channel) {
      const prices = b.cells[channel.k]?.split('/');
      if (answer || prices?.length !== channel.size || !prices.every(v => RATE.test(v)) ||
        [...name].some(t => present(' ' + channel.label + ' ', key(t.word)))) return null;
      answer = onePrice(B, i, channel.k, channel.slot);
      continue;
    }
    let subject = name;
    if (count) {
      const positions = header.flatMap((s, k) => k >= 2 && QUANTITY.test(s) ? [k] : []);
      if (positions.length !== 1 || !/\d/.test(b.cells[positions[0]])) continue;
      subject = labelMatch(terms, b.cells[1], name);
      if (!subject) continue;
      if (quantity) {
        const k = positions[0];
        if (b.cells[k].trim() !== quantity.n) {
          if (otherAmounts.length < 4) otherAmounts.push(i);
          continue;
        }
        if (answer) return null;
        const given = header.some((s, n) => n > 1 && n !== k && s && /\d/.test(b.cells[n]));
        // the general reader can match digits directly, but may treat a missing
        // number word as optional and take a different pack size.
        answer = { ...choice(B, [i]), weak: given && !quantity.spelled, doubt: given ?
          'check the value for the stated quantity' : 'no other figure is given for this quantity' };
        continue;
      }
    }
    const fields = header.flatMap((s, k) => {
      if (k < (count ? 2 : 1) || !/\d/.test(b.cells[k])) return [];
      const all = labelMatch(terms, s, subject);
      return all && all.size >= 3 ? [k] : [];
    });
    if (!fields.length) continue;
    if (answer || fields.length !== 1) return null;
    answer = !count && RATE.test(b.cells[fields[0]]) ? onePrice(B, i, fields[0]) : choice(B, [i]);
  }
  if (!answer && otherAmounts.length && otherAmounts.length <= 3)
    return { ...choice(B, otherAmounts), weak: false, doubt: 'the listed quantities differ from the one requested' };
  return answer;
}

// a literal identifier can be anywhere in a row. it is useful only with an independent
// named column, and only if a single visible row fits across all matching tables.
const codesOf = s => new Set(s.match(/(?<![\p{L}\p{N}])(?:[A-Z]{3,8}|[A-Z]{1,6}\d{1,5})(?![\p{L}\p{N}])/gu));
function byCode(ix, question) {
  const { B } = ix, codes = codesOf(question);
  if (!codes.size) return null;
  const q = ' ' + key(question) + ' ', fields = new Map();
  // sometimes the code identifies a measurement column, and the row is identified by
  // a proper name. allow an inflected name only if it occurs in a single block.
  const measures = [...codes].filter(s => /\d/.test(s)), locations = new Set();
  if (measures.length) for (const t of termsOf(ix, question)) {
    if (t.n !== 1 || !/^\p{Lu}\p{L}{3,}$/u.test(t.word)) continue;
    for (const [w, weight] of t.forms) if (weight >= .9) locations.add(w);
  }
  let answer;
  for (const [i, b] of B.entries()) {
    if (!visible(b) || b.cells.length < 3) continue;
    let row = b.cells.findIndex(s => codes.has(s));
    if (row < 0 && !locations.size) continue;
    const { heads } = surroundings(B, i);
    if (heads?.length !== 1) continue;
    const h = heads[0];
    if (!fields.has(h)) fields.set(h, h.cells.map(s => (s || '').replace(/\s*\(.*/, '').trim()));
    const labels = fields.get(h), reading = row < 0;
    if (reading) {
      if (!labels.some(s => measures.includes(s))) continue;
      row = b.cells.findIndex(s => s && wordsOf(s).some(w => locations.has(w)));
      if (row < 0) continue;
    }
    const code = key(b.cells[row]);
    const named = labels.map((s, k) => k !== row && (reading ? measures.includes(s) : s.length >= 2 && key(s) !== code && present(q, key(s))));
    if (!named.some(Boolean)) continue;
    // a blank in one period is not a request for the value from another.
    if (answer || !named.some((yes, k) => yes && /\d/.test(b.cells[k]))) return null;
    answer = choice(B, [i]);
  }
  return answer || null;
}

// "at which competition?" names a field, not a second player. require the first
// reader's single answer and a unique row matching all the first question's terms.
// include rows with empty values in that comparison.
export function columnOfAnswer(ix, [first, second], id) {
  const field = /^(?:(?:at|in|from|under|for|on|by|v|ve|na|pod|od) )?(?:which|what|kter\p{L}+|jak\p{L}+) ([\p{L}\p{N} -]{2,60})\??$/iu.exec(second);
  if (!ix.table.size || !field || id == null) return null;
  const terms = termsOf(ix, first).map(t => t.key);
  if (terms.length < 2) return null;
  const want = key(field[1]), { B } = ix, fields = new Map();
  let found;
  for (const [i, b] of B.entries()) {
    if (!visible(b)) continue;
    const { heads, caption, part } = surroundings(B, i);
    if (heads?.length !== 1) continue;
    const columns = heads[0].cells;
    if (!fields.has(columns)) {
      const labels = columns.map(key), k = labels.indexOf(want);
      fields.set(columns, k === labels.lastIndexOf(want) ? k : -1);
    }
    const k = fields.get(columns);
    if (k < 0) continue;
    const labels = new Set(wordsOf(spell(b.cells.filter((_, n) => n !== k).join(' '))));
    if (!terms.some(w => labels.has(w))) continue;
    const names = new Set([...labels, ...wordsOf(spell([...b.path, caption?.text, part?.text, ...columns].join(' ')))]);
    if (!terms.every(w => names.has(w))) continue;
    if (found || b.id !== id) return null;
    const row = choice(B, [i]);
    const value = b.cells[k]?.trim();
    found = { row, value: !!value && !/^(?:[-–—]+|n\/?a)$/iu.test(value), empty: value === '' };
  }
  return found || null;
}

const PROOF = /(?<!\p{L})(?:id|identification|passport|document\p{L}*|proof|isic|doklad\p{L}*|průkaz\p{L}*)(?!\p{L})/iu;
export const asksProof = s => /^(?:(?:what|which) (?:proof|id|documents?) (?:(?:is|are) (?:required|needed|accepted)|do i need)|what (?:must i|should i|do i (?:have|need) to) (?:show|present|bring)|jak[ýé] (?:doklad\p{L}*|průkaz\p{L}*) (?:je potřeba|potřebuji)|co (?:musím|mám) (?:ukázat|předložit|doložit|přinést))\s*\??$/iu.test(s);

// the second question may name no one at all. match the entire class and
// an independent term in one priced column before consulting the row's notes.
function namedAdmission(ix, q) {
  const { B } = ix, terms = termsOf(ix, q);
  let answer;
  for (const [i, b] of B.entries()) {
    if (!visible(b)) continue;
    const name = labelMatch(terms, b.cells[0]);
    if (!name) continue;
    const { heads } = surroundings(B, i);
    if (heads?.length !== 1) continue;
    const matching = heads[0].cells.flatMap((s, k) => k && wordsOf(s).some(w =>
      w.length >= 4 && terms.some(t => !name.has(t) && t.forms.get(w) >= .85)) ? [k] : []);
    if (!matching.length) continue;
    const [k] = matching;
    if (answer || matching.length !== 1 || !RATE.test(b.cells[k])) return null;
    answer = onePrice(B, i, k);
  }
  return answer;
}

// a footnote can spell out a second name for the product, e.g.
// "* Annual ticket (membership) ...". require the whole column title
// in the note, and the audience, a title word and the alias in the question.
function explainedPrice(ix, question) {
  const row = namedAdmission(ix, question);
  if (!row) return null;
  const { B } = ix, [i] = row.at, [k] = row.prices.keys(), q = ' ' + key(question) + ' ';
  const head = surroundings(B, i).heads[0], column = key(head.cells[k]);
  if (!column.includes(' ')) return null;
  const known = ' ' + column + ' ' + key(B[i].cells[0]) + ' ';
  for (const j of footnotes(B, B.indexOf(head.sourceHead || head))) {
    const m = /^([^()]{1,120})\(([\p{L}-]{3,30})\)/u.exec(B[j].text);
    if (m && key(m[1]) === column && present(q, key(m[2])) && !present(known, key(m[2]))) return row;
  }
  return null;
}

// a follow-up can refer back to the row just asked about. require evidence for
// both values in that row or its own notes. keep both questions in the JSON reply.
export function withTableFollowUp(ix, [first, second]) {
  if (asksProof(second)) {
    if (!['money', 'number'].includes(kindOf(first))) return null;
    const row = intersection(ix, first) || ix.table.size && namedAdmission(ix, first);
    if (row?.at?.length !== 1) return null;
    const i = row.at[0], b = ix.B[i];
    if (!RATE.test(b.text)) return null;
    return PROOF.test(b.cells[0]) || qualifiers(ix.B, i, row.prices).some(n => PROOF.test(ix.B[n.at].text)) ? row : null;
  }
  if (!ix.table.size) return null;
  if (/^(?:how many (?:(?:of )?(?:those|them)|is that|are there)|kolik (?:jich|to|je jich)(?: to)?(?: je)?)\s*\??$/iu.test(second))
    return namedFields(ix, first, true);
  if (!/^(?:when was (?:it|that|this) (?:measured|recorded|observed)|kdy byl[ao]? (?:na)?měřen[ao]?)\s*\??$/iu.test(second)) return null;
  const found = byCode(ix, first);
  if (!found) return null;
  const i = found.at[0], { heads } = surroundings(ix.B, i);
  return heads[0].cells.some((s, k) => /(?:time|measur|recorded|observ|čas|měření)/iu.test(s) &&
    /\b\d{1,2}:\d{2}\b/.test(ix.B[i].cells[k])) ? found : null;
}

// a timetable may print the year only once, above all its dates. a year in
// another caption cannot fill the gap, even if the rest of the row is identical.
const YEAR = /(?<![\p{L}\d])(?:19|20)\d\d(?![\p{L}\d])/gu, RANGE = /\d{4}\s*[-–/]\s*\d\d\b/;
function inYear(ix, question) {
  const years = question.match(YEAR);
  if (years?.length !== 1 || RANGE.test(question)) return null;
  const year = years[0], wanted = termsOf(ix, question).filter(t => t.key !== year && !namesKind('date', t.key));
  if (!wanted.length || wanted.some(t => !t.n)) return null;
  const { B } = ix, at = [], close = [];
  for (const [i, b] of B.entries()) {
    if (!visible(b) || !gives('date', b.text)) continue;
    const { heads, caption, part } = surroundings(B, i);
    if (!heads?.length) continue;
    const where = [...b.path, b.label, caption?.text, part?.text].filter(Boolean).join(' ');
    if (!where.match(YEAR)?.includes(year) || RANGE.test(where) ||
      (where + ' ' + b.text).match(YEAR)?.some(y => y !== year)) continue;
    const owner = new Set(wordsOf(where + ' ' + heads.map(h => h.text).join(' '))), row = ix.bag(i);
    const names = wanted.filter(t => !owner.has(t.key));
    if (!names.length) continue;
    const missing = names.filter(t => !row.has(t.key));
    if (missing.length) {
      // a possessive in the question may not be printed in the event title.
      // require the named schedule and two adjacent words in a single cell.
      // keep this as a possible match only, behind any complete match.
      if (missing.length !== 1 || !/['’]s$/iu.test(missing[0].word)) continue;
      const location = new Set(wordsOf(where));
      if (!wanted.some(t => location.has(t.key))) continue;
      const phrase = names.some((t, k) => k && t !== missing[0] && names[k - 1] !== missing[0] &&
        b.cells.some(s => present(' ' + key(s) + ' ', names[k - 1].key + ' ' + t.key)));
      if (phrase) close.push({ i, word: missing[0].word, names });
      continue;
    }
    at.push(i);
    if (at.length > 3) return null;
  }
  if (!at.length && close.length === 1) {
    const { i, word, names } = close[0];
    if (B.some((b, j) => visible(b) && names.every(t => ix.bag(j).has(t.key)))) return null;
    return { ...choice(B, [i]), doubt: `the event name in this schedule does not include “${word}”` };
  }
  if (!at.length) return null;
  return { ...choice(B, at), weak: false, doubt: at.length === 1 ?
    'check the date under the named year' : 'several dated rows fit the question' };
}

// a product's variants may be a short two-column price list without a
// header. spaces can differ in "8 GB". the figure and the unit must agree,
// including case, and the product has to be named in the same scope.
const SIZE = /^(\d+(?:[.,]\d+)?)\s*(\p{L}{1,8})$/u;
function sizedRow(ix, question, price) {
  const amounts = new Map();
  for (const m of question.matchAll(/(?<![\p{L}\d.,+–-])(\d+(?:[.,]\d+)?)\s*(\p{L}{1,8})(?![\p{L}\d])/gu))
    amounts.set(m[1] + m[2], m);
  if (!amounts.size || !price && amounts.size !== 1) return;
  const { B } = ix, q = ' ' + key(question) + ' ';
  let answer;
  for (const [i, b] of B.entries()) {
    if (!b.table || !visible(b)) continue;
    if (price ? b.cells.length !== 2 || !RATE.test(b.cells[1]) : b.cells.length < 3) continue;
    const size = SIZE.exec(b.cells[0]), match = size && amounts.get(size[1] + size[2]);
    if (!match) continue;
    const { heads, caption, part } = surroundings(B, i);
    if (!price) {
      // several products can have the same size, column and caption.
      // match the model and column independently and account for every term.
      if (heads?.length !== 1 || !caption || heads[0].cells.length !== b.cells.length) continue;
      const owner = part?.cells[0] || b.path.at(-1), terms = match.owner ||= termsOf(ix, question.replace(match[0], ' '));
      const named = owner && labelMatch(terms, owner);
      if (!named) continue;
      const fields = heads[0].cells.flatMap((s, k) =>
        k && s && present(q, key(s)) && labelMatch(terms, s, named) ? [k] : []);
      if (fields.length !== 1) continue;
      const [k] = fields, scope = new Set(wordsOf([...b.path, owner, caption.text, heads[0].cells[k]].join(' ')));
      if (terms.some(t => !scope.has(t.key))) continue;
      if (answer || !/\d/.test(b.cells[k])) return;
      answer = { ...choice(B, [i]), doubt: 'check the named column and its units for this size' };
      continue;
    }
    if (!/\b(?:price|pricing|cost|cena|ceník)\b/iu.test([caption?.text, heads?.at(-1)?.cells[1]].join(' '))) continue;
    if (![B[i - 1], B[i + 1]].some(x => x?.table === b.table && SIZE.exec(x.cells?.[0])?.[2] === size[2] && RATE.test(x.cells[1]))) continue;
    const words = new Set(wordsOf([...b.path, b.label, caption?.text, part?.text].join(' ')));
    const owner = match.owner ||= termsOf(ix, question.replace(match[0], ' ')).filter(t =>
      !namesKind('money', t.key) && !/^(?:option|model|variant|varianta|variantu)$/iu.test(t.word));
    if (!owner.some(t => /\p{L}/u.test(t.key)) || !owner.every(t => words.has(t.key))) continue;
    if (answer) return;
    answer = { ...choice(B, [i]), doubt: 'check the price for the named option' };
  }
  return answer;
}

// the same item can have one fee for repair and another for replacement.
// when the wording identifies the item but leaves the group open, show
// just the parallel entries with their printed group labels.
function repeatedFees(ix, q) {
  const { B } = ix, terms = termsOf(ix, q), groups = new Set(), at = [];
  let name, table, related = false;
  for (const [i, b] of B.entries()) {
    if (!visible(b) || b.cells.length !== 2 || !b.table || b.cells[0].length > 100) continue;
    const { part, heads } = surroundings(B, i);
    if (!part || heads?.length) continue;
    const matched = labelMatch(terms, b.cells[0], null, true);
    if (!matched || matched.size < 2) continue;
    const row = key(b.cells[0]), group = key(part.cells[0]);
    if (at.length && (table !== b.table || name !== row) || !RATE.test(b.cells[1]) || groups.has(group) || at.length >= 3) return;
    if (group.split(' ').some(w => terms.some(t => !matched.has(t) && t.forms.get(w) >= .85))) related = true;
    name = row;
    table = b.table;
    groups.add(group);
    at.push(i);
  }
  if (related && at.length > 1) return { ...choice(B, at), doubt: 'the same item has several fees. check the group names' };
}

export function intersection(ix, question) {
  const kind = kindOf(question);
  const price = kind === 'money' || !kind && /\bpricing\b/i.test(question);
  if (/\d/.test(question) && (price || ix.table.size && kind !== 'date')) {
    const variant = sizedRow(ix, question, price);
    if (variant) return variant;
  }
  // ix.table indexes only tables that have headers.
  const alternatives = () => (kind === 'money' || kind === 'number' && /^\s*(?:how much|kolik)\s/iu.test(question))
    && repeatedFees(ix, question) || null;
  if (!ix.table.size && kind !== 'money') return alternatives();
  if (kind === 'date' || !kind && /\b(?:date|datum) (?:for|of|pro)\b/i.test(question)) return inYear(ix, question);
  if (ix.table.size && (!kind || kind === 'number' || kind === 'money')) {
    const coded = byCode(ix, question);
    if (coded) return coded;
  }
  if (kind && !['number', 'money'].includes(kind)) return null;
  if (ix.table.size && [...ix.table.values()].some(i => ix.B[i].cells?.some(s => QUANTITY.test(s)))) {
    const quantity = quantityOf(question), row = quantity && namedFields(ix, question, true, quantity);
    if (row) return row;
  }
  const { B } = ix, q = ' ' + key(question) + ' ', at = [], fares = [], options = [];
  let terms;
  const namedGroup = label => label.includes(' ') && (present(q, label) ||
    labelMatch(terms ||= termsOf(ix, question), label));
  for (const [i, b] of B.entries()) {
    if (!visible(b)) continue;
    const { heads, part, caption } = surroundings(B, i);
    if (!part && !caption) continue;
    const row = key(b.cells[0]), named = present(q, row);
    // a two-column tariff can have no header at all. the caption is its other
    // axis. keep the full caption, including any dates or restrictions on it.
    if (kind === 'money' && b.cells.length === 2 && row.length >= 3) {
      const owner = (part || caption).text.split(/\s+[-–—|]\s+/).map(key);
      if (owner.some(s => namedGroup(s) && !present(' ' + s + ' ', row))) {
        if (!named) { if (!heads?.length && options.length < 4) options.push(i); continue; }
        if (fares.length || !RATE.test(b.cells[1])) return null;
        fares.push(i);
        continue;
      }
    }
    if (!named || !heads?.length || kind && !/\d/.test(b.text)) continue;
    const place = key((part || caption).text);
    if (!present(q, place)) continue;
    if (row === place) continue;
    const columns = b.cells.filter((value, k) => k && (kind ? /\d/.test(value) : value) && heads.some(h => {
      const field = key(h.cells[k] || '');
      if (field === row || field === place || !present(q, field)) return false;
      if (kind) return true;
      // when the question specifies no type of value, require a literal
      // match for its whole subject within this particular set of headings.
      const here = new Set([place, row, field, key(caption?.text || ''), ...(b.path || []).map(key)].flatMap(t => t.split(' ')));
      return (terms ||= termsOf(ix, question)).every(t => here.has(t.key));
    }));
    if (columns.length !== 1) continue;
    at.push(i);
    if (at.length > 3) return null;
  }
  if (fares.length) return at.length ? null : { ...choice(B, fares), doubt: 'check the conditions for the named fare' };
  // when the user named the service but used a different word for the
  // passenger class, keep its short tariff intact and leave the choice open.
  if (!at.length && options.length >= 2 && options.length <= 3) {
    const { start, end } = surroundings(B, options[0]);
    if (options.length === end - start + 1 && options.every((i, k) => i === start + k && RATE.test(B[i].cells[1]))) {
      return { ...choice(B, options), doubt: 'the table lists several prices. check which one applies' };
    }
  }
  if (at.length) return choice(B, at);
  if (!ix.table.size || kind !== 'money' && !/(?<!\p{L})(?:costs?|price|pay|stojí|cen[auy]|zaplatím)(?!\p{L})/iu.test(question)) return alternatives();
  return (kind === 'money' && namedFields(ix, question, false)) || explainedPrice(ix, question) || alternatives();
}
