// conditions travel as separate evidence, with positions in the original page. they are never literal matches themselves.
import { introducesRule, reserve, sameScope, surroundings, uniqueTarget } from './context.js';
import { line } from './view.js';
import { RATE, RESTRICTS } from './price-cards.js';
import { stem } from './lex.js';
import { hoursNotes } from './timetables.js';

const MARK = /(?:(?<=[\p{L}\p{N}).,%€$£”"’'])|^)(\*{1,12}|[†‡§¹²³⁴⁵⁶⁷⁸⁹]+)(?=$|[\s|.,;:)])/gu;
// a digit or a letter set small behind a figure or a word: "€15 1", "Forever2", "£45 (a)". it is taken for a mark only where a line begins
// with the same one. "3 m2" is a measure
const LITTLE = /(?<=(?:\p{Sc}\s?\d[\d.,]*|\d\s?\p{Sc})) \^?(\d{1,2})(?=$|[\s|.,;:)])|(?<=\p{L}{2}|[%”")])\^?(\d{1,2})(?=$|[\s|.,;:)])|(?<=\S)\s?(\(\p{Ll}\)|\[(?:\d{1,2}|\p{Ll})\])(?=$|[\s|.,;:)])/gu, POWER = /(?<!\p{L})(?:mm|cm|dm|km|m|ft|in|yd|mi|μm|nm)$/iu;
const littles = t => { const out = new Set(); for (const m of t.matchAll(LITTLE)) { const k = m[1] || m[2] || m[3]; if (m[2] && /^[23]$/.test(k) && POWER.test(t.slice(0, m.index))) continue; out.add(k); } return out; };
const noted = (b, k) => b.kind !== 'h' && b.kind !== 'tr' && b.kind !== 'pre' && b.text.length < 700 && (/^\d/.test(k) ? new RegExp(`^(?:${k}[.)]?|\\[${k}\\]|\\(${k}\\))\\s+[\\p{Lu}“"(]`, 'u').test(b.text) : b.text.startsWith(k + ' '));
const CITES = /^\W*↑|\b(?:doi|isbn|retrieved|archived from|et al|pp?\.\s?\d|vol\.|dostupné|cit\. \d)\b/i;
const printed = (b, x) => x && !x.data && x.by === b.by && !x.hidden === !b.hidden && !x.unseen === !b.unseen &&
  (b.aside === 'quote' ? x.box === b.box && x.aside === 'quote' : x.aside !== 'quote');
const noteHeading = /^(?:(?:foot)?notes?|poznámky?|vysvětlivky)\s*[:.]?$/iu;

// a selected column can contain a further pair like "desk / online".
// don't split a hyperlink spanning the cell or guess from a single slash.
function withinPrice(s, prices, k) {
  const slot = prices?.get(k);
  return slot == null ? s : s.split('/')[slot]?.trim() || s;
}

// a real link identifies its target even across headings. a bare mark is local and can start over at the next table.
export function footnotes(B, i, prices) {
  const b = B[i];
  if (!b || b.kind === 'h' || b.kind === 'pre' || b.data) return [];
  const { end, heads = [] } = surroundings(B, i), out = new Set(), marks = new Set(), numbers = new Set();
  const links = new Set();
  const read = (text, refs) => {
    if (refs?.length) {
      for (const name of refs) {
        if (links.has(name) || links.size >= 12) continue;
        links.add(name);
        let j = uniqueTarget(B, name);
        if (j === undefined && name.includes('%')) {
          try { j = uniqueTarget(B, decodeURIComponent(name)); } catch {}
        }
        const x = B[j];
        if (j !== i && printed(b, x) && x.kind !== 'h' && !CITES.test(x.text) && x.text.length < 900) out.add(j);
      }
      return;
    }
    for (const m of text.matchAll(MARK)) if (m.index > 0) marks.add(m[1]);
    for (const n of littles(text)) numbers.add(n);
  };
  for (const source of [b, ...heads]) {
    if (!source.cellNotes && !(prices && source.cells && !source.notes?.length)) { read(source.text, source.notes); continue; }
    for (const [k, text] of source.cells.entries()) {
      if (prices && !prices.has(k) && (RATE.test(b.cells[k]) || !b.cells[k])) continue;
      if (text) read(withinPrice(text, prices, k), source.cellNotes?.[k]);
    }
  }
  if (b.label && !b.notes?.length) for (const n of littles(b.label)) numbers.add(n);
  for (let j = end + 1; (marks.size || numbers.size) && j < B.length && j <= end + 60; j++) {
    const x = B[j];
    if (x.table || x.page !== b.page || x.by !== b.by || x.enclosure && x.enclosure !== b.enclosure ||
        x.kind === 'h' && !noteHeading.test(x.text)) break;
    if (!printed(b, x) || x.kind === 'h' || x.kind === 'pre' || x.text.length >= 900 || CITES.test(x.text)) continue;
    const mark = /^[*†‡§¹²³⁴⁵⁶⁷⁸⁹]+/u.exec(x.text)?.[0];
    if (mark && x.text.length > mark.length && marks.delete(mark)) out.add(j);
    for (const n of numbers) if (noted(x, n)) { numbers.delete(n); out.add(j); }
  }
  return [...out];
}

// look for a restriction on the named rate, never for a second price. a restriction in another section needs a heading
// that makes it a shared rule and the same parent section. repeated headings have different positions.
const TERMS = /^(?:(?:general|ticket|fare|admission|important|obecné)\s+)?(?:discounts?|concessions?|eligibility|conditions|requirements|exceptions|rules|terms|notes|slevy|podmínky|výjimky|pravidla|upozornění|poznámky)(?:\s+(?:and|&|a)\s+[\p{L} ]{2,32})?[:.]?$/iu;
const WHOLE = /(?:^|[.!?]\s+)(?:it (?:is|requires)|this (?:tour|trip|offer|rate|service)|admission|entry|reservations?|advance booking|all (?:visitors|tickets|prices)|je (?:jen|nutn\p{L}*)|vstup|rezervace|všichni návštěvníci|všechny ceny)\s/iu;
const rateName = s => s.trim().toLowerCase().replace(/^(?:(?:the|a|an|for|pro)\s+)+/, '');
const keyOf = s => {
  const name = rateName(s).match(/^\p{L}{3,}/u)?.[0];
  return name ? stem(name.replace(/^(\p{L}{4,}?)(?:sk(?:ou|é|á|ý|ých|ým|ého|ém)|i|ům|ů)$/u, '$1')) : '';
};
const namesOf = s => s.split(/\s+(?:and|or|a|nebo)\s+|[,/&]/i);
export const rateTerms = s => (s.match(/\p{L}{5,}/gu) || []).map(w => keyOf(w).replace(/^(\p{L}{5,})y$/u, '$1'));
const textKey = s => ' ' + (s.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).join(' ') + ' ';
// “students must ...” and “student fares ...” can apply to several prices. a named
// product such as “student parking permit” needs the rest of that product's name too.
const generalRate = /^(?:prices?|rates?|fares?|discounts?|admission|cen[auy]|jízdné|vstupné|slev[auy]|aged?|are|is|may|can|have to|jsou|je|mohou)(?!\p{L})/iu;
function namesRate(names, key, rule) {
  if (!key || !names.has(key)) return false;
  const tail = rateName(rule).replace(/^\p{L}+\s*/u, '');
  if (!tail || /^[:;,–—(]/.test(tail) || generalRate.test(tail) || RESTRICTS.exec(tail)?.index === 0) return true;
  const rest = textKey(tail);
  return names.get(key).some(s => {
    const detail = textKey(rateName(s).replace(/^\p{L}+/u, '').split('(')[0]);
    return detail.trim() && rest.startsWith(detail);
  });
}

function priceColumns(B, i, what) {
  const b = B[i];
  if (!b.cells || !what || !/\d/u.test(what)) return null;
  const needle = what.trim().toLowerCase().normalize('NFC'), hit = new Map();
  const matches = text => text.toLowerCase().normalize('NFC').includes(needle);
  for (const [k, c] of b.cells.entries()) {
    if (!RATE.test(c) || !matches(c)) continue;
    hit.set(k, null);
    if (!c.includes('/')) continue;
    const { heads } = surroundings(B, i);
    if (heads?.length !== 1) continue;
    const fees = c.split('/'), labels = heads[0].cells[k]?.split('/');
    if (fees.length !== labels?.length || !fees.every(s => RATE.test(s)) || !labels.every(s => /\p{L}/u.test(s))) continue;
    if (fees.filter(matches).length === 1) hit.set(k, fees.findIndex(matches));
  }
  return hit.size ? hit : null;
}
const pages = new WeakMap();
// a blanket rule applies to concession rates. "parking discounts ..." is about
// a particular product, so require a whole sentence beginning with the general rule.
const NO_COMBINATION = /(?:^|[.!?]\s+)(?:discounts (?:cannot|can not|may not) be combined|(?:jednotlivé )?slevy (?:nelze|není možné) kombinovat)(?:[.!?]|$)/iu;
const REDUCED = /^(?:reduced|discount(?:ed)?|concession(?:s|ary)?|snížen\p{L}*|zlevněn\p{L}*|sleva)(?!\p{L})/iu;
function policyIndex(B) {
  const cached = pages.get(B);
  if (cached?.length === B.length) return cached;
  const first = Math.max(0, B.findIndex(b => b.home !== undefined));
  const parent = b => b?.home >= 0 ? b.home + first : -1;
  // index the first word of peer names once. a long list of tours shouldn't
  // need a scan of all its headings for every price and every restriction.
  const peers = new Map(), sections = new Map(), shared = new Map(), notices = new Map();
  const put = (map, at, rule) => {
    if (!map.has(at)) map.set(at, []);
    map.get(at).push(rule);
  };
  function remember(root, x) {
    if (!x || x.hidden || x.unseen || x.data || x.by || x.text.length < 3) return;
    const key = textKey(x.group ? x.cells[0] : x.text), word = key.split(' ')[1];
    if (!word) return;
    const at = root + ':' + word;
    if (!peers.has(at)) peers.set(at, new Set());
    peers.get(at).add(key);
  }
  for (const [j, x] of B.entries()) {
    if (x.kind === 'h') { remember(parent(x), x); continue; }
    if (x.table) {
      if (x.group || B[j - 1]?.table !== x.table) {
        const root = parent(B[parent(x)]);
        remember(root, surroundings(B, j).caption);
        if (x.group) remember(root, x);
      }
      continue;
    }
    if (!/^(?:p|li|dd)$/.test(x.kind) || x.hidden || x.data || x.by || x.unseen || x.aside || x.link > .5 ||
        x.text.length > 420 || RATE.test(x.text)) continue;
    const blanket = NO_COMBINATION.test(x.text);
    if (!blanket && !RESTRICTS.test(x.text)) continue;
    const h = parent(x), intro = x.list && surroundings(B, j).intro;
    const label = intro?.text || x.label;
    const rule = { j, h, label, blanket, name: keyOf(label || x.text) };
    put(sections, h, rule);
    if (h >= 0 && TERMS.test(B[h]?.text || '')) put(shared, parent(B[h]), rule);
    if (x.notice && x.page) put(notices, x.page, rule);
  }
  // search the enclosing section and its shared conditions only. cards can
  // also be covered by an unheaded restriction on the same payment channel.
  function rulesFor(b, hasColumns = false) {
    const home = parent(b), root = parent(B[home]), local = sections.get(home) || [];
    const extra = [shared.get(root), b.offer ? sections.get(-1) : shared.get(home),
      hasColumns && b.page && notices.get(b.page)].filter(Boolean);
    if (!extra.length) return local;
    return [...new Set(local.concat(...extra))].sort((a, b) => a.j - b.j);
  }
  const index = { length: B.length, parent, peers, rulesFor };
  pages.set(B, index);
  return index;
}

// several tariffs can share a final eligibility list. if a new table
// follows the list, its conditions belong to a new group of prices.
function sameTariffs(B, end, j) {
  if (j <= end || j - end >= 60) return false;
  let list = false;
  for (let k = end + 1; k < j; k++) {
    const b = B[k];
    if (b.hidden || b.unseen || b.aside || b.data) continue;
    if (b.kind === 'h' || list && b.table) return false;
    if (b.list) list = true;
  }
  return true;
}

function restrictions(B, i, hit) {
  const b = B[i];
  if (!b || b.head || b.group || b.by || b.hidden || b.unseen || b.data || b.aside || b.kind === 'pre' || b.kind === 'h') return [];
  const { start, end, heads = [], caption, part } = surroundings(B, i);
  const priced = RATE.test(b.text) || b.cells && /\d/.test(b.text) && heads.some(h => /\b(?:price|cost|fare|cena|usd|eur|czk)\b|\p{Sc}/iu.test(h.text));
  // a neighbouring restriction on the exact heading of a short passage
  if (!priced) {
    const next = B[i + 1], title = b.path?.at(-1);
    if (b.kind !== 'p' || !title || title.length < 6 || !next || next.kind !== 'p' || next.home !== b.home || next.page !== b.page ||
        next.text.length > 300 || !sameScope(b, next) || !printed(b, next) || !RESTRICTS.test(next.text) || !textKey(next.text).startsWith(textKey(title))) return [];
    return [{ at: i + 1, role: 'qualified' }];
  }
  const names = new Map();
  const labels = b.cells ? [b.cells[0], ...heads.flatMap(h => h.cells.map((s, k) =>
    (!hit || hit.has(k)) && withinPrice(s, hit, k)))].filter(Boolean).flatMap(namesOf) : [b.text];
  for (const s of labels) {
    const key = keyOf(s);
    if (!key) continue;
    if (!names.has(key)) names.set(key, []);
    names.get(key).push(s);
  }
  if (!names.size) return [];
  const { parent, peers, rulesFor } = policyIndex(B), home = parent(b), root = parent(B[home]), out = [];
  const own = [B[home]?.text, caption?.text, part?.cells[0]].filter(Boolean).map(textKey);
  const elsewhere = (x, h) => {
    const text = textKey(x.text), heading = B[h] && textKey(B[h].text);
    for (const word of text.split(' ')) for (const name of peers.get(root + ':' + word) || []) {
      if (name === heading || !text.includes(name)) continue;
      // the full name wins where two labels overlap, e.g. "East ferry express".
      if (!own.some(s => s.includes(name) && text.includes(s))) return true;
    }
    return false;
  };
  for (const { j, h, name, label, blanket } of rulesFor(b, heads.length)) {
    const x = B[j];
    if (j === i || x.page !== b.page || x.main !== b.main || x.edge !== b.edge || x.enclosure && x.enclosure !== b.enclosure || !printed(b, x)) continue;
    if (x.notice && heads.length && b.page && b.cells) {
      // a page-wide notice needs a subject from the column that actually contains the price.
      const offered = new Set(rateTerms(x.text));
      const labels = heads.flatMap(head => head.cells.filter((c, k) => b.cells[k] && RATE.test(b.cells[k]) &&
        (!hit || hit.has(k)) && rateTerms(c).some(t => offered.has(t))));
      if (labels.length === 1) out.push({ at: j, role: 'qualified', label: labels[0].split(' (')[0] });
      continue;
    }
    const local = h === home, beside = local && (j === start - 1 || j > end && j <= end + 4 && !B.slice(end + 1, j).some(s => s.table || s.kind === 'h'));
    const allReduced = blanket && !label && b.cells && labels.some(s => REDUCED.test(s.trim()));
    const named = allReduced || namesRate(names, name, label || x.text);
    if (beside && b.cells && !label && WHOLE.test(x.text)) {
      out.push({ at: j, role: 'qualified' });
      continue;
    }
    if (!named) continue;
    if (local && !beside && !((allReduced || label && x.list) && sameTariffs(B, end, j))) continue;
    if (elsewhere(x, h)) continue;
    out.push({ at: j, role: 'qualified', ...(label ? { label } : {}) });
  }
  const selected = out.slice(0, 3);
  // a bare category such as "local apprentices" need not repeat the words
  // "under" or "valid ID" used by its neighbours in the same list.
  for (const { at, label } of selected) {
    const item = B[at];
    if (!label || !item.list || !selected.some(n => n.at !== at && B[n.at].list === item.list)) continue;
    const { start, end } = surroundings(B, at);
    if (end - start > 4) continue;
    const list = B.slice(start, end + 1);
    if (list.some(x => x.list !== item.list || x.kind !== 'li' || !sameScope(x, item) || x.aside || x.by || x.data ||
        x.link > .5 || x.text.length > 200 || RATE.test(x.text) || elsewhere(x, parent(x)))) continue;
    if (list.reduce((n, x) => n + x.text.length, 0) > 600) continue;
    const others = selected.filter(n => B[n.at].list !== item.list);
    return [...others, ...list.map((_, k) => ({ at: start + k, role: 'qualified', label }))].sort((a, b) => a.at - b.at);
  }
  return selected;
}

function cardRules(B, i) {
  const b = B[i], { offer, offsetInOffer } = b, at = i - offsetInOffer + offer.condition;
  const out = offer.condition && at !== i && B[at]?.offer === offer ?
    [{ at, role: 'qualified', ...(offer.on ? { label: offer.on } : {}) }] : [];
  // a named channel can also have a general restriction, e.g. "ABC tickets are not valid on trains".
  // require its code both on the price and at the start of the heading and restriction, plus the same noun.
  const heading = b.path?.at(-1)?.match(/^([A-Z]{3,8})\s+(\p{L}{4,})/u);
  if (!heading || !offer.fields.every(f => f.name.split(/\s+/).includes(heading[1]))) return out;
  const noun = word => stem(word.toLowerCase().replace(/([bcčdďfghjklmnprřsštťvzž])[ay]$/u, '$1'));
  for (const { j } of policyIndex(B).rulesFor(b)) {
    const x = B[j];
    if (i === j || x.offer || x.page !== b.page || x.main !== b.main || x.edge !== b.edge || !printed(b, x)) continue;
    const subject = x.text.match(/^([A-Z]{3,8})\s+(\p{L}{4,})\s+(?:are |is |must |require|platí |neplatí |lze |nelze )/u);
    if (subject && subject[1] === heading[1] && noun(subject[2]) === noun(heading[2])) out.push({ at: j, role: 'qualified' });
  }
  return out.slice(0, 3);
}

// a table of observations is sometimes dated in the introduction, several hundred rows before
// the match. require an explicit date and a column named in that same statement.
const AT_DATE = /(?<!\p{L})(?:as (?:of|at)|effective (?:from|on)|current (?:on|through)|platn\p{L}* (?:od|k)|aktuální (?:k|ke dni)|stav k|ke dni|k datu)\s+[^;!?\n]{0,42}?\b(?:1[5-9]|20|21)\d\d\b/iu;
const subjectWords = s => (s.toLowerCase().match(/\p{L}{4,}/gu) || []).filter(w =>
  !/^(?:table|this|that|data|date|number|total|value|count|name|current|údaje|údajů|počet|počtu|datum|hodnota|celkem|stav|název|tabulka)$/u.test(w)).map(stem);
const COLUMN = /(?:column|sloup(?:ec|ci|ce|cích))\s+[“„«"‘']([^"”»“’']{2,64})["”»“’']|[“„«"‘']([^"”»“’']{2,64})["”»“’']\s+column/iu;
const PROVISIONAL = /^(?:all |these |the )?(?:measurements|results|readings|figures|values|data) (?:are|is) (?:preliminary|provisional|unverified|unconfirmed)\b|(?:^|\()(?:provisional|unverified|preliminary|neověřen[áé]|předběžn[áé]|neverifikovan[áé]) (?:data|readings|measurements|údaje|výsledky|hodnoty)\)?[.!]?$/iu;
const MEASUREMENT = /(?<!\p{L})(?:measured|recorded|sampled|tested|calculated|(?:na|z)?měřen\p{L}*|(?:na|z)?měřil\p{L}*|vypočten\p{L}*|zaznamenán\p{L}*)(?!\p{L})/iu;
function testCondition(heads, s) {
  if (!MEASUREMENT.test(s)) return false;
  const m = COLUMN.exec(s), name = m && textKey(m[1] || m[2]), words = textKey(s.replace(/^the\s+/iu, ''));
  return heads.some(h => h.cells.some(c => {
    if (!c || !/\p{L}/u.test(c)) return false;
    const key = textKey(c);
    if (name) return key === name;
    return words.startsWith(key) && /^(?:values?|results?|readings?|measurements?|figures?|hodnot[ay]|výsledky|údaje) /u.test(words.slice(key.length));
  }));
}
function tableNotes(B, i) {
  const b = B[i];
  if (!b?.cells || b.head || b.group || b.by || b.hidden || b.unseen || b.data || b.aside || b.page) return [];
  const { start, end, heads, caption } = surroundings(B, i);
  if (!heads?.length || !/\d/.test(b.text)) return [];
  const columns = heads.map(h => h.text).join(' '), details = [], dates = [];
  const dated = /\b(?:1[5-9]|20|21)\d\d\b/.test(columns) || caption && AT_DATE.test(caption.text);
  let home = b.home, crossed = false, adjacent = true;
  for (let j = start - 1; j >= 0 && j >= start - 6; j--) {
    const x = B[j];
    if (x.table || !printed(b, x) || b.main !== x.main || b.edge !== x.edge || x.box !== b.box) break;
    if (x.id !== undefined && B[j + 1].id !== x.id + 1) break;
    if (x.kind === 'h') {
      if (crossed || x.text !== b.path.at(-1)) break;
      crossed = true;
      home = x.home;
      continue;
    }
    if (x.home !== home) break;
    if (x.of === b.table) continue;
    if (x.kind !== 'p' || x.text.length > 360 || x.link > .5) { adjacent = false; continue; }
    // a column definition and a notice that the data are provisional can stand directly
    // above the table. the definition must quote a column this table actually has.
    if (adjacent && !crossed && details.length < 2) {
      const m = COLUMN.exec(x.text), key = m && textKey(m[1] || m[2]);
      if (key && heads.some(h => h.cells.some(c => c && textKey(c) === key)) ||
          x.text.length < 160 && PROVISIONAL.test(x.text)) details.push(j);
      else adjacent = false;
    }
    if (dated) continue;
    const when = AT_DATE.exec(x.text);
    if (!when) continue;
    const words = new Set(subjectWords(x.text.slice(0, when.index).split(/[.!?]\s+/u).at(-1)));
    if (!subjectWords(columns).some(w => words.has(w))) continue;
    dates.push(j);
    if (AT_DATE.test(x.text.slice(when.index + when[0].length))) dates.push(j);
  }
  if (dates.length === 1 && !details.includes(dates[0])) details.push(dates[0]);
  details.reverse();
  // a table can end with the test conditions for one of its columns.
  // stop at the first unrelated line, even when the heading is unchanged.
  for (let j = end + 1; j <= end + 2; j++) {
    const x = B[j];
    if (!sameScope(b, x) || !printed(b, x) || x.kind !== 'p' || x.link > .5 || x.text.length > 360 ||
        x.id !== undefined && x.id !== B[j - 1].id + 1 || !testCondition(heads, x.text)) break;
    details.push(j);
  }
  return details.map(at => ({ at, role: 'qualified' }));
}

// a short list may enumerate alternative ways to qualify. dropping all but the item
// containing "valid" would turn one acceptable document into the only acceptable one.
const EVIDENCE = /(?<!\p{L})(?:proof|eligib\p{L}*|(?:required|accepted|these|following) documents|documents (?:required|needed|accepted)|must (?:bring|show|present|have)|prok[áa][zž]\p{L}*|předlož\p{L}*|dolož\p{L}*|nárok\p{L}*)(?!\p{L})/iu;
const MISSING_PROOF = /(?:without (?:proof|one of these|a valid|any of these)|(?:fail(?:ure)? to|cannot|do not) (?:produce|show|provide|prove|present)|bez (?:doložení|předložení|platného)|ne(?:prokáž|dolož|předlož)\p{L}*)/iu;
function proofs(B, i) {
  const b = B[i], first = b.list ? i : i + 1;
  if (!B[first]?.list || b.hidden || b.data || b.unseen || b.by || b.aside) return [];
  const { start, end, intro } = surroundings(B, first);
  if (!intro || !b.list && intro !== b || end - start >= 6) return [];
  if (!introducesRule(intro.text) && !(/:$/.test(intro.text) && EVIDENCE.test(intro.text))) return [];
  const items = [];
  for (let j = start; j <= end; j++) {
    if (B[j].list !== B[first].list || !sameScope(intro, B[j])) return [];
    if (b === intro) items.push(j);
  }
  const after = B[end + 1];
  if (sameScope(after, intro) && after.kind === 'p' && after.text.length <= 350 && MISSING_PROOF.test(after.text) &&
      (after.id === undefined || after.id === B[end].id + 1)) items.push(end + 1);
  return items.reduce((n, j) => n + B[j].text.length, 0) <= 850 ? items.map(at => ({ at, role: 'qualified' })) : [];
}

// use the same test for a proof list whether the reader started on
// the lead sentence or is looking for a rule under an age band.
export function* proofLists(B, q) {
  if (!EVIDENCE.test(q)) return;
  for (const [i, b] of B.entries()) {
    if (b.kind !== 'p' || !B[i + 1]?.list || b.path.length < 2) continue;
    const steps = proofs(B, i);
    if (steps.length) yield { i, steps: steps.map(s => s.at) };
  }
}

export function qualifiers(B, i, what) {
  const prices = what instanceof Map ? what : priceColumns(B, i, what), notes = footnotes(B, i, prices);
  const limits = B[i].offer ? cardRules(B, i) : restrictions(B, i, prices);
  const out = notes.map(at => ({ at, role: 'footnote' })), steps = proofs(B, i);
  for (const note of [...steps, ...limits, ...tableNotes(B, i), ...hoursNotes(B, i)]) if (!out.some(x => x.at === note.at)) out.push(note);
  // one level only. a mark on an alternative qualifies that alternative,
  // even when the match was the sentence introducing the whole list.
  const marked = new Map();
  for (const { at: j } of steps) if (B[j].list) for (const at of footnotes(B, j)) {
    if (at === i || out.some(x => x.at === at)) continue;
    if (!marked.has(at)) marked.set(at, []);
    marked.get(at).push(j);
  }
  for (const [at, sources] of marked) out.push({ at, role: 'footnote', sources });
  return out;
}

// reverse only links that the forward lookup would accept. several rows
// can share a note, so finding one reference is not enough to name its owner.
export function noteSources(B, hits) {
  const targets = new Set(), sources = new Map();
  let lists = false;
  for (const { at, through } of hits) {
    const b = B[at];
    if (through || b.cells || b.hidden || b.unseen || b.data || b.by || b.aside || b.kind === 'h') continue;
    if (b.ids?.length || /^(?:[*†‡§¹²³⁴⁵⁶⁷⁸⁹]|(?:\d{1,2}[.)]?|\[[a-z\d]{1,2}\]|\([a-z\d]{1,2}\))\s)/u.test(b.text)) targets.add(at);
    if (b.list && surroundings(B, at).intro && RESTRICTS.test(b.text)) {
      targets.add(at);
      lists = true;
    }
  }
  if (!targets.size) return sources;
  for (const [i, b] of B.entries()) {
    if (b.head || b.group || b.hidden || b.unseen || b.data || b.by || b.aside || b.kind === 'h') continue;
    const link = j => {
      if (!targets.has(j) || i === j) return;
      if (!sources.has(j)) sources.set(j, i);
      else if (sources.get(j) !== i) sources.set(j, -1);
    };
    for (const at of footnotes(B, i)) link(at);
    if (lists && b.cells) for (const { at, label } of restrictions(B, i)) if (label && B[at].list) link(at);
  }
  return sources;
}

// retain just the marked price if the other prices carry different terms.
export function markedColumn(B, i, note) {
  const cells = B[i].cells;
  if (!cells || cells.length > 12) return;
  const columns = cells.flatMap((c, k) => k && RATE.test(c) ? [k] : []);
  if (columns.length < 2) return;
  const marked = columns.filter(k => footnotes(B, i, new Map([[k, null]])).includes(note));
  if (marked.length === 1) return marked[0];
}

// a rule can win its own passage, even in a different part of a question.
// link only lines already present in the answer, using their original page IDs.
// leave selected columns to the row lookup, which knows which price was asked for.
export function acrossPassages(B, units) {
  const passages = units.flatMap(u => u.passages);
  const shown = new Map(), links = new Map(), primary = new Set();
  for (const p of passages) for (const l of p.lines) {
    const b = B[l.id];
    if (!b || b.data || b.hidden || l.cut || l.picture >= 0 || b.text !== l.text) continue;
    if (['answer', 'closest', 'other', 'qualified', 'footnote'].includes(l.role)) primary.add(l.id);
    else if (!b.list) continue;
    if (!shown.has(l.id)) shown.set(l.id, new Set());
    shown.get(l.id).add(p);
    if (shown.size > 64) return;
  }
  for (const [i, sources] of shown) {
    const b = B[i];
    if (b.offer && !RATE.test(b.text) || b.cells?.filter(c => RATE.test(c)).length > 1 ||
        b.cells?.some(c => RATE.test(c) && c.includes('/'))) continue;
    // a list can carry several footnotes inside a single passage.
    const marked = b.list ? footnotes(B, i) : [];
    for (const at of marked) if (shown.has(at)) {
      if (!links.has(at)) links.set(at, []);
      links.get(at).push(i);
    }
    if (passages.length < 2 || !primary.has(i)) continue;
    for (const { at, sources: nested } of qualifiers(B, i)) {
      if (nested || marked.includes(at)) continue;
      const notes = shown.get(at);
      // a copy in the same passage may be suppressed when the note itself
      // also answers a second question. keep the link on that copy too.
      if (!notes || notes.size === sources.size && [...sources].every(p => notes.has(p))) continue;
      if (!links.has(at)) links.set(at, []);
      links.get(at).push(i);
    }
  }
  return links;
}

// a secondary list item and its notes either fit together or stay out.
// main answers retain their normal priority. a shared note is paid for once.
export function fitItems(B, lines, primary) {
  const pinned = new Set(primary), items = new Map(), owners = new Map();
  for (const i of primary) if (B[i]?.list) for (const at of footnotes(B, i)) pinned.add(at);
  for (const i of lines.keys()) {
    if (!B[i]?.list || pinned.has(i)) continue;
    const notes = footnotes(B, i).filter(j => lines.has(j) && !pinned.has(j) && !B[j].list);
    if (!notes.length) continue;
    items.set(i, [i, ...notes]);
    for (const at of notes) {
      if (!owners.has(at)) owners.set(at, new Set());
      owners.get(at).add(i);
    }
  }
  if (!items.size) return;
  return (j, kept, left) => {
    if (owners.has(j)) return left;
    const group = items.get(j);
    if (!group) return;
    const rest = reserve(B, lines, group, kept, left);
    if (rest === null) {
      lines.delete(j);
      for (const at of group.slice(1)) {
        const remaining = owners.get(at);
        remaining.delete(j);
        if (!remaining.size) lines.delete(at);
      }
    }
    return rest;
  };
}

// a specialised answer can bypass the regular passage builder, or choose a different subset of its lines
export function includeQualifiers(B, lines, primary, bound, { first, attach, prices } = {}) {
  let left = 900;
  const seen = new Set();
  const limit = primary.length <= 5 && primary.every(i => B[i]?.offer) ? 5 : 3;
  for (const i of [...primary, ...lines.keys()]) {
    const b = B[i], card = b?.offer;
    if (!card || !lines.has(i) || seen.has(card) || seen.size >= limit) continue;
    seen.add(card);
    const start = i - b.offsetInOffer, fieldStart = start + card.firstField, stop = fieldStart + 2 * card.fields.length;
    const end = card.condition ? start + card.condition : stop - 1;
    const price = i >= fieldStart && i < stop ? i + 1 - (i - fieldStart) % 2 : null;
    for (let j = start; j <= end; j++) {
      if (price && j >= fieldStart && j < stop && j !== price && j !== price - 1) continue;
      if (B[j]?.offer !== card) continue;
      if (lines.has(j)) { attach?.(j, i); continue; }
      if (B[j].text.length > left) continue;
      if (first?.has(b.id) && B[j].id !== undefined && !first.has(B[j].id)) first.set(B[j].id, first.get(b.id));
      lines.set(j, line(B[j]));
      bound.set(j, j === end && card.condition ? 'qualified' : 'context');
      attach?.(j, i);
      left -= B[j].text.length + 1;
    }
  }
  for (const i of primary.slice(0, limit)) {
    if (!lines.has(i)) continue;
    for (const { at, role, sources } of qualifiers(B, i, prices)) {
      if (sources && !sources.some(j => lines.has(j))) continue;
      if (lines.has(at)) { if (bound.has(at)) attach?.(at, i); continue; }
      if (B[at].text.length > left) continue;
      if (first?.has(B[i].id) && B[at].id !== undefined && !first.has(B[at].id)) first.set(B[at].id, first.get(B[i].id));
      lines.set(at, line(B[at]));
      bound.set(at, role);
      attach?.(at, i);
      left -= B[at].text.length + 1;
    }
  }
}
