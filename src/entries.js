// places a page keeps under a name of its own, found when the words of the question did not lead there: the full form of a call, the row of an
// option, and the part whose heading tells the same trouble as the question. they are looked for where the search came back with nothing
import { termsOf, wordsOf, gives, kindOf, namesKind, degree } from './seek.js';
import { NEG, sentences } from './lex.js';
import { isLight } from './doubts.js';
import { asksPrice } from './offers.js';
import { RATE } from './price-cards.js';
import { line } from './view.js';
import { sameScope, surroundings } from './context.js';
import { proofLists } from './qualifiers.js';
import { casesOf, daysIn, holds, offDate, spansIn } from './cases.js';

const shown = b => b.text && !b.hidden && !b.edge && !b.data && b.kind !== 'button' && b.kind !== 'option', esc = t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const bare = t => t.trim().replace(/^[`"“'‘]+|[`"”'’:,;.?!]+$/gu, '').replace(/\(.*$/s, '').toLowerCase();
const under = (B, i, most) => { const out = [i]; let n = 0; for (let j = i + 1; j < B.length && !(B[j].kind === 'h' && B[j].level <= B[i].level); j++) { if (!shown(B[j])) continue; if (n && n + B[j].text.length > most) return { at: out, cut: true }; n += B[j].text.length; out.push(j); } return { at: out, cut: false }; };
const all = (B, L) => new Map(L.map(i => [i, line(B[i])]));

// the age can be in a parent heading, the pass in a subheading and its
// exception inside a proof list. match all three before narrowing the reply.
export function ageProof(ix, q) {
  if (!/\d/.test(q)) return null;
  const { B } = ix, numbers = q.match(/\d+/g);
  const [range] = numbers.length === 2 ? spansIn(q) : [], [age] = numbers.length === 1 ? casesOf(q) : [];
  if ((range || age)?.d !== 'age') return null;
  const terms = termsOf(ix, q).filter(t => t.n && /\p{L}{3}/u.test(t.key) && !t.kind && !/^(?:ages?|aged|years?|old|let|rok[uyů]|věk)$/u.test(t.key));
  if (terms.length < 3 || terms.length > 24) return null;
  const match = s => {
    const bag = new Set(wordsOf(s));
    return terms.filter(t => degree(t, w => bag.has(w)) >= .85);
  };
  const options = [], names = new Set();
  for (const { i, steps } of proofLists(B, q)) {
    const b = B[i], group = b.path.at(-2), title = b.path.at(-1), [band, extra] = spansIn(group);
    if (!shown(b) || band?.d !== 'age' || extra || !match(group).length) continue;
    if (age ? !holds(band, age.v) : band.a !== range.a || band.z !== range.z) continue;
    const lead = match(b.text), common = match(title).filter(t => lead.includes(t));
    if (!common.length) continue;
    for (const t of common) names.add(t);
    options.push({ i, steps, common, lead });
  }
  const [one, second] = options.filter(x => x.common.length === names.size);
  if (!one || second) return null;
  const { i, steps, lead } = one;
  // a sibling with no accessible list still owns its name. "Harbour pass"
  // must not match the River pass just because both say "pass".
  const heading = B[B[i].up];
  if (!heading || heading.kind !== 'h' || !shown(heading) || heading.text !== B[i].path.at(-1)) return null;
  const here = match(heading.text);
  for (const h of B) {
    if (h === heading || h.kind !== 'h' || !shown(h) || !sameScope(h, heading)) continue;
    if (match(h.text.split(/\s+[-–—]\s+|\s+\(/)[0]).some(t => !here.includes(t))) return null;
  }
  const items = steps.filter(j => B[j].list).map(j => ({ j, terms: match(B[j].text).filter(t => !lead.includes(t)) }));
  const distinct = new Set(items.flatMap(x => x.terms));
  const [item, tie] = items.filter(x => x.terms.length === distinct.size);
  if (!distinct.size || !item || tie) return null;
  // a preceding list can specify who is eligible before the second
  // lists how to prove it. bring that whole short preamble or abstain.
  const before = [];
  for (let j = i - 1; j >= 0 && sameScope(B[j], B[i]); j--) {
    const b = B[j];
    if (!shown(b) || b.by || b.aside || b.link > .35 || !['p', 'li'].includes(b.kind) || before.length >= 4) return null;
    before.unshift(j);
  }
  const rows = [...before, i, ...steps];
  if (rows.reduce((n, j) => n + B[j].text.length, 0) > 1250) return null;
  const covered = match([...B[i].path, ...rows.map(j => B[j].text)].join(' '));
  if (terms.some(t => t.n === 1 && !covered.includes(t))) return null;
  // don't suggest that one exception covers everybody. without a
  // distinguishing word in the request, point at the whole list.
  const unique = item.terms.some(t => t.n === 1 && ix.bag(item.j).has(t.key));
  const single = unique && /\b(?:one of|any of|jedn(?:ím|u|o) z)\b/iu.test(B[i].text) &&
    /(?<!\p{L})(?:only|exclusively|pouze|výhradně|jen)(?!\p{L})/iu.test(B[item.j].text);
  const shownRows = single ? rows.filter(j => j < i || !B[j].list || j === item.j) : rows;
  return { at: [unique ? item.j : i], lines: all(B, shownRows), near: true, weak: !unique, doubt: 'check the age band and the proof rule for this group' };
}

// an identical label under several parents (fares by age, hours by season).
// keep the complete short subsection only when the rest of the question
// distinguishes it from its siblings. a missing heading is not a match.
export function repeatedSection(ix, q) {
  const { B } = ix, terms = termsOf(ix, q).filter(t => t.n && !t.kind), numbers = wordsOf(q).filter(w => /^\d/.test(w));
  if (terms.length < 3 || terms.length > 24) return null;
  const headings = new Map(), repeated = new Set();
  for (const [i, h] of B.entries()) {
    if (h.kind !== 'h' || !h.path.length || !shown(h) || h.by || h.aside || h.unseen || h.text.length > 180) continue;
    for (const title of h.text.split(/\s+[-–—]\s+|\s+\(/)[0].split(',')) {
      const name = wordsOf(title);
      if (!name.some(w => /\p{L}{4}/u.test(w)) || !name.every(w => terms.some(t => t.forms.get(w) >= .85))) continue;
      const key = name.join(' ');
      if (headings.has(key)) repeated.add(key);
      else headings.set(key, []);
      headings.get(key).push(i);
    }
  }
  // when two labels match, keep a child of the other, never a competing sibling.
  if (!repeated.size || repeated.size > 6) return null;
  const names = [...repeated].filter(s => ![...repeated].some(t => s !== t && headings.get(t).every(i =>
    B[i].path.some(p => wordsOf(p).join(' ') === s))));
  if (names.length !== 1) return null;
  const [name] = names, group = headings.get(name), words = name.split(' '), single = words.length === 1;
  const other = terms.filter(t => !words.some(w => t.forms.get(w) >= .85));
  // don't take a month from the right schedule under the wrong town.
  const ancestors = group.map(i => {
    const path = new Set(wordsOf(B[i].path.join(' ')));
    return new Set(other.filter(t => degree(t, w => path.has(w)) >= .85));
  });
  const owners = new Set(ancestors.flatMap(a => [...a]));
  let answer;
  for (const [k, i] of group.entries()) {
    if (ancestors[k].size < owners.size) continue;
    const h = B[i], parent = new Set(wordsOf(h.path.at(-1)));
    const above = other.filter(t => degree(t, w => parent.has(w)) >= .85);
    if (single && (above.length < 2 || !above.some(t => /\p{L}/u.test(t.key)) || numbers.some(w => !parent.has(w)))) continue;
    const body = [];
    for (let j = i + 1; j < B.length && B[j].kind !== 'h'; j++) {
      const b = B[j];
      if (!shown(b) || b.kind !== 'p' || b.by || b.aside || b.unseen || b.up !== i || b.offer || b.link > .5 || body.length >= 3) return null;
      body.push(j);
    }
    if (!body.length || B[body.at(-1) + 1]?.level > h.level || body.reduce((n, j) => n + B[j].text.length, 0) > 650) return null;
    const at = body.find(j => other.some(t => !owners.has(t) && /\p{L}{3}/u.test(t.key) &&
      degree(t, w => ix.bag(j).has(w)) >= (single ? .85 : 1)));
    if (at == null) continue;
    if (answer || numbers.some(w => !parent.has(w) && !body.some(j => ix.bag(j).has(w)))) return null;
    answer = { at: [at], lines: all(B, body), near: true, doubt: 'check the rule in the matching subsection' };
  }
  return answer || null;
}

// the section name is itself part of the answer. "what changed" can otherwise
// lead to a sibling called "changed", even when the item is under "fixed".
const SECTION = /(?<!\p{L})(?:which|what) (?:[\p{L}-]+ )?(?:section|heading|category)\b|(?:kter\p{L}+|jak\p{L}+) (?:sekci|nadpisem|kategorii)\b/iu;
const CLASS = /^how (?:is|was) (?:it|(?:this|that|the) (?:change|entry|item|feature)) (?:classified|categorised|categorized|grouped)$/iu;
export function asksSection([first, second, more]) {
  return !more && (CLASS.test(second) && /^what changed\b/iu.test(first) ||
    SECTION.test(first) && (!second || /^(?:for (?:which|what)|pro (?:kter|jak))/iu.test(second)));
}

export function listedUnder(ix, texts) {
  if (!asksSection(texts)) return null;
  const { B } = ix, label = CLASS.test(texts[1]);
  const first = termsOf(ix, texts[0].replace(/^what changed\b/iu, '')
    .replace(/\b(?:section|heading|category|sekci|nadpisem|kategorii|listed)\b/giu, ''));
  const scope = !label && texts.length > 1, second = scope ? termsOf(ix, texts[1]) : [];
  if (first.length < 2 || scope && !second.length || !first.some(t => t.n === 1)) return null;
  let at;
  for (const [i, b] of B.entries()) {
    if (b.kind !== 'li' || b.by || b.aside || b.unseen || !shown(b) || !b.path.length || b.text.length > 600 ||
      b.lists?.length !== 1 || B[i + 1]?.lists?.length > 1 || b.cells) continue;
    const own = ix.bag(i), terms = first.filter(t => own.has(t.key));
    if (terms.length < 2 || !terms.some(t => t.n === 1) || second.some(t => !own.has(t.key))) continue;
    const path = new Set(wordsOf(b.path.join(' '))), body = ' ' + wordsOf(b.text).join(' ') + ' ';
    if (first.some(t => !own.has(t.key) && !path.has(t.key)) ||
      !terms.some((t, j) => j && (t.n === 1 || terms[j - 1].n === 1) &&
        body.includes(' ' + terms[j - 1].key + ' ' + t.key + ' '))) continue;
    if (at != null) return null;
    at = i;
  }
  if (at == null) return null;
  // a direct scope such as "for all groups" is stronger than mentioning the noun somewhere in the item.
  const name = second.map(t => esc(t.word)).join(' ');
  const explicit = scope && new RegExp('\\b(?:(?:for|on|in|to) (?:all|every)|pro všech\\p{L}*) (?:[\\p{L}-]+ ){0,2}' +
    name + '(?![\\p{L}\\d])', 'iu').test(B[at].text);
  return { at: [at], lines: all(B, [at]), near: true, explicit, doubt: 'check the heading of the matching list item' };
}

// read "Branch" followed by "Service: desk 5" like a two-dimensional
// table. the question has to identify the heading and an item independently.
export function listedValue(ix, q) {
  const { B } = ix, kind = kindOf(q);
  if (kind && !['number', 'length', 'weight', 'duration', 'bytes'].includes(kind) || /\d/.test(q) || NEG.test(q)) return;
  const terms = termsOf(ix, q).filter(t => !t.kind && !isLight(t.word) &&
    !(kind === 'length' && /^far$/i.test(t.word) && /^how far\b/i.test(q)));
  if (terms.length < 2) return;
  const matches = (t, keys) => degree(t, w => keys.includes(w)) >= .8;
  const named = keys => keys.some(w => /\p{L}{3}/u.test(w)) && terms.some((_, k) =>
    keys.every((w, j) => terms[k + j] && matches(terms[k + j], [w])));
  let sure = true;
  const at = [];
  for (const [i, b] of B.entries()) {
    if (b.kind !== 'li' || b.by || b.aside || b.unseen || !shown(b) || b.depth || b.n != null ||
        b.lists?.length !== 1 || b.cells || b.text.length > 200 || RATE.test(b.text)) continue;
    const { intro } = surroundings(B, i);
    if (!intro || !shown(intro) || intro.unseen || intro.text.length > 100) continue;
    const label = wordsOf(intro.text);
    if (!named(label)) continue;
    const prefix = /^(.{2,60}?)(?::\s+|\s+[–—-]\s+|\s+(?=[+]?\d|\S+@\S+\.))/.exec(b.text)?.[1];
    // a field can explicitly deny a value, e.g. "student extension not assigned"
    const negative = b.text.search(NEG);
    const field = prefix || negative > 0 && b.text.slice(0, negative);
    if (!field || kind && !gives(kind, b.text)) continue;
    const item = wordsOf(field), topic = terms.filter(t => !matches(t, label));
    if (!topic.some(t => matches(t, item)) || !terms.some(t => matches(t, label) && !matches(t, item))) continue;
    const owner = wordsOf((b.path || []).join(' '));
    if (topic.some(t => !matches(t, item) && !matches(t, owner) && (t.name || t.id || t.exact))) continue;
    if (!prefix || topic.some(t => !matches(t, item) && !matches(t, owner)) ||
        item.some(w => !terms.some(t => matches(t, [w])))) sure = false;
    at.push(i);
    if (at.length > 3) return;
  }
  if (at.length) return { at, lines: all(B, at), near: true, sure: sure && at.length === 1,
    doubt: at.length > 1 ? 'the same labels identify several entries' : 'check the matching item under the named label' };
}

// keep a header-only table and a genuinely empty list in this index too.
// the reader may check the same page several times for one question.
const inventories = new WeakMap();
function namedGroups(ix) {
  if (inventories.has(ix)) return inventories.get(ix);
  const { B } = ix, groups = new Map(), empty = [], populated = new Set();
  for (const [i, b] of B.entries()) {
    if (b.cells && !b.head) populated.add(b.root || b.table);
    if (b.emptyList || b.of && B[i + 1]?.head && B[i + 1].table === b.of) {
      if (shown(b) && !b.by && !b.aside && !b.unseen && !b.link) empty.push([b, i]);
    }
    if (!shown(b) || b.by || b.aside || b.unseen || b.head || b.group || b.link > .35 ||
        !(b.cells?.[0] || b.kind === 'li' && b.lists?.length === 1 && b.n == null)) continue;
    const { intro, part, caption, heads } = surroundings(B, i);
    const owner = intro || part || caption || B[b.up];
    if (!owner || !shown(owner) || owner.unseen || owner.text.length > 100) continue;
    const id = b.cells ? 'table' + b.table + ':' + (part?.id ?? part?.text ?? '') : 'list' + b.list;
    if (!groups.has(id)) groups.set(id, { owner, heads, rows: [] });
    groups.get(id).rows.push(i);
  }
  for (const [owner, i] of empty) if (!owner.of || !populated.has(owner.of)) {
    const heads = owner.of ? [B[i + 1]] : [];
    groups.set(owner, { owner, heads, rows: [] });
  }
  const out = [];
  if (groups.size > 1) for (const group of groups.values()) {
    const name = wordsOf(group.owner.text);
    out.push({ ...group, name, phrase: name.some(w => /\p{L}{3}/u.test(w)) && ' ' + name.join(' ') + ' ' });
  }
  inventories.set(ix, out);
  return out;
}

// a name shared by two tariffs cannot settle which price was asked for. keep
// each match under its own name, including a condition in place of a number.
function severalPrices(B, groups, terms, named) {
  const either = named.length ? named : groups.filter(g => g.phrase && terms.some(t => t.key.length >= 3 && g.name.includes(t.key)));
  if (either.length < 2 || either.length > 3) return;
  const item = terms.filter(t => !either.some(g => g.name.includes(t.key)));
  if (!item.length || !named.length && terms.some(t => !item.includes(t) && !either.every(g => g.name.includes(t.key)))) return;
  const at = [];
  for (const g of either) {
    const rows = g.rows.filter(i => {
      const row = B[i];
      if (row.cells && row.cells.length !== 2) return false;
      const label = wordsOf(row.cells ? row.cells[0] : row.text);
      return item.every((t, k) => label[k] === t.key);
    });
    if (rows.length !== 1 || !g.rows.some(i => RATE.test(B[i].text))) return;
    at.push(rows[0]);
  }
  if (!at.some(i => RATE.test(B[i].text))) return;
  return { at, lines: all(B, at), near: true, sure: false, doubt: 'more than one price list matches this name' };
}

function chooseGroup(groups, terms, asked, price, names) {
  let named = groups.filter(g => g.phrase && (asked.includes(g.phrase) || price && g.name.length >= 2 &&
    terms.some((_, k) => g.name.every((w, j) => names(terms[k + j], w)))));
  // “winter” may identify one of several “Green office” headings. take it
  // out of the item name only if it actually distinguishes those groups.
  const count = named.length;
  if (price && named.length > 1 && named.every(g => g.phrase === named[0].phrase)) {
    const paths = named.map(g => new Set(wordsOf((g.owner.path || []).join(' '))));
    const scope = terms.filter(t => t.key.length >= 3 && !named[0].name.includes(t.key) &&
      paths.some(p => p.has(t.key)) && !paths.every(p => p.has(t.key)));
    if (scope.length) {
      named = named.filter((_, k) => scope.every(t => paths[k].has(t.key)));
      if (!named.length) return;
      terms = terms.filter(t => !scope.includes(t));
    }
  }
  // the name East office is part of North East office. it counts twice only if the
  // shorter name occurs on its own as well.
  const longest = named.reduce((a, b) => !a || b.name.length > a.name.length ? b : a, null);
  const nested = price && named.length > 1 && asked.includes(longest.phrase) && named.every(g => g === longest ||
    g.phrase !== longest.phrase && longest.phrase.includes(g.phrase) && !asked.replace(longest.phrase, ' ').includes(g.phrase));
  return { group: named.length === 1 || nested ? longest : null, named, terms, narrowed: count > 1 };
}

// anchor to the requested list or table, even if the price is missing there.
// require a parallel group that gives a number for the same item.
export function parallelEntry(ix, q) {
  const { B } = ix, kind = kindOf(q);
  if (kind && kind !== 'number' && kind !== 'money' || /\d/.test(q) || NEG.test(q)) return;
  const price = kind === 'money' || /^\s*(?:how much|kolik (?:stojí|zaplatím))\s/iu.test(q);
  const words = termsOf(ix, q), implicit = t => price && !t.n && /^(?:admission|vstupné)$/iu.test(t.word);
  const allTerms = words.filter(t => !t.kind && !isLight(t.word) && !(price && asksPrice(t)) && !implicit(t));
  if (allTerms.length < 2 || allTerms.some(t => !t.n)) return;
  const asked = ' ' + wordsOf(q).join(' ') + ' ', groups = namedGroups(ix);
  // allow a change of ending on a name of at least two words. a synonym
  // (such as ticket and office) is not evidence that two names are the same.
  const names = (t, w, min = .75) => t && (t.key === w ||
    price && w.length >= 3 && t.key.startsWith(w.slice(0, 3)) && t.forms.get(w) >= min);
  const choice = chooseGroup(groups, allTerms, asked, price, names);
  if (!choice) return;
  const { group, terms, named, narrowed } = choice;
  if (!group) return price ? severalPrices(B, groups, terms, named) : undefined;
  const row = B[group.rows[0]] || group.heads[0], grid = !!row?.cells;
  const exact = asked.includes(group.phrase);
  const rest = terms.filter(t => exact ? !group.name.includes(t.key) : !group.name.some(w => names(t, w)));
  if (!rest.length || rest.length === terms.length) return;
  const header = group.heads?.at(-1)?.cells || [];
  const columns = header.flatMap((s, k) => k && rest.some(t => wordsOf(s).includes(t.key)) ? [k] : []);
  const col = columns.length === 1 ? columns[0] : grid && row.cells.length === 2 ? 1 : 0;
  if (grid && !col) return;
  const item = rest.filter(t => !col || !wordsOf(header[col] || '').includes(t.key));
  if (!item.length) return;
  const match = (i, literal = false) => {
    const prefix = wordsOf(grid ? B[i].cells[0] : B[i].text).slice(0, item.length);
    return item.every(t => literal ? prefix.includes(t.key) : prefix.some(w => names(t, w, .8)));
  };
  const value = i => grid ? B[i].cells[col] || '' : B[i].text;
  const valued = i => /\d/.test(value(i));
  const local = group.rows.filter(i => match(i));
  // ages, dates and room numbers can sit where the price would be. if another group
  // gives an explicit price, keep this entry without guessing what its number means.
  if (local.length > 1 || !local.length && group.rows.length && !group.rows.some(valued)) return;
  const figure = local.length && valued(local[0]);
  const direct = exact && local.length && match(local[0], true);
  // exact labels with a normal price already have a dedicated reader
  const explicit = figure && gives('money', value(local[0]));
  if (figure && (!price || explicit && direct && !narrowed && (!grid || RATE.test(value(local[0]))))) return;
  const peer = groups.some(g => g !== group && g.rows.length && !!B[g.rows[0]].cells === grid &&
    (!grid || g.heads?.at(-1)?.cells[col] === header[col]) && g.rows.some(i => match(i) && valued(i) && (!figure || gives('money', value(i)))));
  if (!peer) return;
  const at = local.length ? local : [B.indexOf(group.owner)];
  const free = price && local.length && /^(?:free|zdarma)$/iu.test(wordsOf(value(local[0])).slice(grid ? 0 : item.length).join(' '));
  const doubt = !group.rows.length ? 'no entries under this label in this copy' :
    !local.length ? 'the matching item is listed under a different name' :
    explicit || free ? 'check the matching price under the named label' :
    figure ? 'check whether the number in this entry is a price' : 'this entry gives no figure for that field';
  return { at, lines: all(B, at), near: true, sure: !!free && direct && !words.some(implicit), doubt };
}

// a method can share its flag and exception names with several others.
// the argument in the question selects a branch within one definition.
const CALL = /(?<![\p{L}\p{N}_$.])([\p{L}_$][\p{L}\p{N}_$.]{1,100})\s*\(/gu;
export function flagInCall(ix, q) {
  if (!q.includes('(') || !q.includes('=')) return null;
  const calls = [...q.matchAll(CALL)];
  if (calls.length !== 1) return null;
  const [call] = calls, name = call[1], rest = q.slice(call.index + call[0].length);
  const arg = /^\s*([\p{L}_][\p{L}\p{N}_]{0,80})\s*=\s*(true|false)\s*\)/iu.exec(rest);
  if (!arg) return null;
  const { B } = ix, field = esc(arg[1]);
  const declaration = new RegExp('^' + esc(name) + '\\s*\\((?:[^()]*,)?\\s*\\*{0,2}' + field + '\\s*(?=[,=:)]|$)');
  const definitions = B.flatMap((b, i) => b.kind === 'dt' && b.dl && shown(b) && !b.unseen && !b.by && !b.aside &&
    b.text.length <= 160 && declaration.test(b.text) ? [i] : []);
  if (definitions.length !== 1) return null;
  const [start] = definitions, term = B[start], rows = [start], at = [];
  const clause = new RegExp('(?<![\\p{L}\\d_.])(' + field + ')\\s*(?:is\\s+|je\\s+|={1,3}\\s*)(true|false)(?![\\p{L}\\d_])', 'iu');
  for (let j = start + 1; B[j]?.dl === term.dl && B[j].kind !== 'dt'; j++) {
    const b = B[j];
    if (!shown(b) || !sameScope(term, b) || b.label !== term.text || b.aside || b.cells || rows.length > 8) return null;
    rows.push(j);
    const match = clause.exec(b.text);
    if (match?.[1] === arg[1] && match[2].toLowerCase() === arg[2].toLowerCase()) at.push(j);
  }
  if (at.length !== 1 || rows.reduce((n, j) => n + B[j].text.length, 0) > 1100) return null;
  return { at, lines: all(B, rows), near: true, weak: true, doubt: 'check the named argument in this definition' };
}

// "what is the signature of push": the declaration itself, whole
const SIGN = /(?<!\p{L})(?:signatures?|prototype|declaration|declared|type definition|overloads?|signatur|signature)(?!\p{L})/iu, DECLARES = /(?<![\p{L}\p{N}_])(?:function|def|fn|func|fun|public|private|static|async|export|declare|class|interface|type|const|void|int|string|bool|template)\s/u;
export function signature(ix, q) {
  if (!SIGN.test(q)) return null; const { B } = ix, h1 = B.find(b => b.kind === 'h' && b.level === 1 && !b.edge)?.text || '', N = [...new Set([...(q.match(/[\p{L}_$][\p{L}\p{N}_$.]*/gu) || []).filter(w => !SIGN.test(w) && w.length > 1), ...(h1.match(/^[\p{L}_$][\p{L}\p{N}_$.]*$/u) || [])])];
  const calls = (t, n) => new RegExp(`(?<![\\p{L}\\p{N}_$])${esc(n)}\\s*(?:<[^>\\n]{0,80}>)?\\(`, 'u').test(t); let best = null;
  B.forEach((b, i) => { if (!shown(b) || b.kind !== 'pre' && b.kind !== 'h' && b.kind !== 'dt' || b.text.length > 2000) return; for (const n of N) { if (!calls(b.text, n)) continue; const first = b.text.split('\n').find(l => calls(l, n)) || '', s = (b.kind === 'pre' ? 0 : 1) + (DECLARES.test(first.slice(0, first.indexOf(n) + 1)) ? 3 : 0) + (/\)\s*(?:->|:)\s*\S|\(\s*[\p{L}\p{N}_$?]+\s*:/u.test(b.text) ? 2 : 0) - (/[=;]\s*(?:await |new )?$/u.test(first.slice(0, first.indexOf(n))) ? 3 : 0); if (s > 1 && (!best || s > best.s)) best = { i, s }; } });
  if (!best) return null; const at = [best.i]; if (B[best.i].kind !== 'pre' && B[best.i + 1]?.kind === 'p') at.push(best.i + 1); return { at: [best.i], lines: all(B, at), sure: true };
}
// names in code that are the key of a row, a term or a part: "I use onFail and attempts: 5"
const KEYED = /(?<![\p{L}\p{N}_./@-])(?:`([^`]{2,40})`|(--?[\p{L}][\p{L}\p{N}_-]+)|(\p{Ll}+\p{Lu}[\p{L}\p{N}]*)|([\p{L}\p{N}]+(?:[_.][\p{L}\p{N}]+)+)|([\p{L}_$][\p{L}\p{N}_$]*)(?=\(\)|\s?[:=]\s?["'\d\p{L}]))/gu;
export function entries(ix, q) {
  const { B } = ix, names = [...new Set([...q.matchAll(KEYED)].map(m => bare(m[1] || m[2] || m[3] || m[4] || m[5])))].filter(n => n.length > 1 && !/^(?:e\.g|i\.e|https?)$|\.(?:com|org|net|io|dev|cz)$/.test(n)); if (!names.length || names.length > 5) return null; const at = [], found = new Set(), heads = new Set();
  B.forEach((b, i) => { if (!shown(b) || b.head || b.group) return; const key = b.cells?.length > 1 ? b.cells.find(c => c) || '' : b.kind === 'dt' ? b.text : b.kind === 'h' && b.level > 1 ? b.text : ''; if (!key || key.length > 60) return; const n = names.find(n => bare(key) === n); if (!n || at.length > 8) return; at.push(i); found.add(n); if (b.table !== undefined && ix.table.has(b.table)) heads.add(ix.table.get(b.table)); });
  if (!at.length) return null; const lines = new Map([...heads].map(i => [i, line(B[i])])); for (const i of at) { if (B[i].kind === 'h') for (const j of under(B, i, 700).at) lines.set(j, line(B[j])); else { lines.set(i, line(B[i])); if (B[i].kind === 'dt') for (let j = i + 1; B[j]?.dl === B[i].dl && B[j].kind !== 'dt'; j++) lines.set(j, line(B[j])); } }
  const kind = kindOf(q), asked = new Set(wordsOf(q)), top = [...heads].some(h => wordsOf(B[h].text).some(w => asked.has(w))), lost = names.filter(n => !found.has(n)); return { at, lines, sure: !lost.length && top && (!kind || at.some(i => gives(kind, B[i].text))), doubt: lost.length ? `there is no entry for ${lost.join(', ')}` : 'these are the entries of what the question names, for the reader to judge' };
}
// "up to 10 km free, beyond that 12 a kilometre" also tells of 25 km
const BEYOND = /(?<!\p{L})(?:beyond|above|over|further|farther|more|then|after|past|dál\p{L}*|nad|více|potom|darüber|danach|jede[rs]? weitere|au-delà|ensuite|a partir|más)(?!\p{L})/iu, beyond = (s, v, text) => (s.a === -Infinity || s.a === null) && v > s.z && BEYOND.test(text.slice(s.end));
const POLAR_ = /^\W*(?:is|are|can|could|may|will|does|do|stačí|je|lze|můž\p{L}*|smí|hodí se|reicht|kann|darf|ist|passt|suffit|peut|puede|sirve)(?!\p{L})/iu;
// "can I rent a boat? I am 14" on the page of a kart track: nothing of the question but the figure is there, and a boat is something else
const ANYBODY = /^(?:daughters?|sons?|child\p{L}*|kids?|bab(?:y|ies)|boys?|girls?|brothers?|sisters?|mother|father|mum|mom|dad|(?:grand|step)\p{L}+|husband|wife|partner|niece|nephew|cousin|aunt|uncle|friends?|person|people|adults?|seniors?|pensioners?|students?|years?|olds?|enough|sufficient|apply|join|enter|attend|participate|register|buy|pay|pays|visit|start|dce[rř]\p{L}*|syn\p{L}*|dít\p{L}*|dět\p{L}*|let|letech|lety|roků?|důchod\p{L}*|senior\p{L}*|stačí|zaplat\p{L}*|plat\p{L}*|tochter|sohn\p{L}*|kind\p{L}*|jahre\p{L}*|alt|zahl\p{L}*|reicht|jährig\p{L}*|mein\p{L}*|unser\p{L}*|kter\p{L}*|jemuž|moj\p{L}*|můj|mého|enfants?|fils|fille|ans|hij[oa]s?|años)$/iu;
const foreign_ = (ix, q) => { const T = termsOf(ix, q).filter(t => !t.kind && t.word.length > 2 && !/^\d/.test(t.word)); return !T.some(t => t.n && !ANYBODY.test(t.word)) && T.some(t => !t.n && !ANYBODY.test(t.word) && !SMALL_VERB.test(t.word)); };
// "under 18 years" in the first cell of a row is an age, though no word there says of whom
const yearsOf = (s, c) => c.d === 'age' && s.d === 'time' && /(?<!\p{L})(?:years?|jahre\p{L}*|let|roků|ans|años)(?!\p{L})/iu.test(s.text) ? c.v * 365.25 : 0;
// a figure of the asker's own that falls into a limit the page has for some, "people over 65", with something of the question over it
export function fits(ix, q) {
  const { B } = ix, C = casesOf(q).filter(c => c.d && !/^count:(?!(?:uhr|am|pm|h|hod\p{L}*)$)/u.test(c.d)); if (C.length !== 1 || foreign_(ix, q)) return null; const c = C[0], T = termsOf(ix, `${q.slice(0, c.at)} ${q.slice(c.end)}`).filter(t => t.n && !t.kind), L = [];
  B.forEach((b, i) => { if (!shown(b) || b.kind === 'h' || b.kind === 'pre' || b.head || b.text.length > 400) return; const s = (b.cells ? b.cells.slice(0, 1) : sentences(b.text)).flatMap(t => spansIn(t)).find(s => (s.d === c.d || c.d === 'age' && !s.d && b.cells && c.v < 120 || yearsOf(s, c)) && (s.a === -Infinity || s.z === Infinity || s.a < s.z) && (holds(s, yearsOf(s, c) || c.v) || beyond(s, c.v, b.text) || POLAR_.test(q) && (s.a === -Infinity || s.a === null || s.z === Infinity || s.z === null))); if (!s) return; const head = b.table !== undefined && ix.table.has(b.table) ? B[ix.table.get(b.table)].text : '', bag = new Set(wordsOf([b.text, head, ...b.path.slice(1), b.label || ''].join('\n'))), n = T.filter(t => degree(t, w => bag.has(w)) >= .7).length; if (n || c.d === 'age' && !T.length || POLAR_.test(q) && c.d && !/^count/.test(c.d)) L.push({ i, n, s }); });
  const top = Math.max(0, ...L.map(x => x.n)), P = L.filter(x => x.n === top); if (!P.length || P.length > 2) return null; const lines = new Map(); for (const { i } of P) { if (B[i].table !== undefined) { if (ix.table.has(B[i].table)) lines.set(ix.table.get(B[i].table), line(B[ix.table.get(B[i].table)])); const rows = B.map((b, j) => j).filter(j => B[j].table === B[i].table); if (rows.length < 7) for (const j of rows) lines.set(j, line(B[j])); } lines.set(i, line(B[i])); }
  const square = (text, x) => x + (/^[²³]/.exec(text.slice(text.indexOf(x) + x.length))?.[0] || ''), mine = square(q, c.text), theirs = square(B[P[0].i].text, P[0].s.text);
  if (!holds(P[0].s, yearsOf(P[0].s, c) || c.v)) return { at: P.map(x => x.i), lines, sure: false, doubt: `${mine} is past “${theirs}”, and the rest of the question is in other words there` };
  return { at: P.map(x => x.i), lines, sure: false, doubt: `${mine} falls under “${theirs}”, and the rest of the question is in other words there` };
}
// trouble told in a sentence, and then only "what is wrong" or "what can I do": the page may tell the same trouble in a heading
const HELP = /^\W*(?:(?:and |so |but )?(?:what(?:['’]s| is| was| has| did| does| do| can| could| should| went| changed| happened| helps| causes| caused| now)?|how (?:do|can|could|should|to)|why(?: is| does| did)?|any|is there|can (?:i|we|this|it)|could (?:i|we)|please|help|co s tím|co je|proč|jak|was (?:tun|ist)|warum|wie)(?!\p{L}))/iu, WHY = /^\W*(?:why (?:is|are|does|do|did|has|have)|proč|warum|pourquoi)\s+/iu;
const HOLLOW = /^(?:change\p{L}*|wrong|fix\p{L}*|solve\p{L}*|help\p{L}*|do|stop\p{L}*|happen\p{L}*|cause\p{L}*|reason|problem|issue|idea|ideas|go|going|matter|since|upgrad\p{L}*|updat\p{L}*|yesterday|today|now|always|again|suddenly|keep|keeps|my|our|there|nothing|something)$/iu;
export function trouble(ix, q) {
  const S = sentences(q.trim()).flatMap(s => s.split(/(?<=[.!?;])\s+/)), told = S.filter(s => !/\?\s*$/.test(s) && !HELP.test(s)), asks = S.filter(s => !told.includes(s)); let text = told.join(' ');
  if (!told.length) { if (!WHY.test(q)) return null; text = q.replace(WHY, ' '); } else if (asks.some(s => termsOf(ix, s).filter(t => !t.kind && !HOLLOW.test(t.word)).length > 1)) return null; const { B } = ix, every_ = termsOf(ix, text), T = every_.filter(t => !HOLLOW.test(t.word)); if (T.length < 2) return null;
  const L = []; B.forEach((b, i) => { if (!shown(b)) return; const name = b.kind === 'h' && b.level > 1 || b.kind === 'dt' || b.kind === 'summary' ? b.text : b.cells?.length > 1 && !b.head ? b.cells.find(c => c) || '' : ''; if (!name || name.length > 160 || /^\W*\d+ (?:answers?|comments?|replies)/i.test(name)) return; const W = [...new Set(wordsOf(name))].filter(w => w.length > 1 && !/^(?:a|an|the|is|are|of|to|in|on|at|for|it|and|or|with|when|while|as|be)$/.test(w)); if (W.length < 2) return; const met = W.filter(w => every_.some(t => (t.forms.get(w) || 0) >= .75)); if (met.length > 1 && (T.length > 2 || met.length === W.length)) L.push({ i, n: met.length, part: met.length / W.length, s: met.length * met.length / W.length }); });
  L.sort((a, b) => b.s - a.s || a.i - b.i); const [x, y] = L; if (!x || x.part < .4 || y && y.s > x.s * .8) return null; const b = B[x.i], at = b.kind === 'h' ? under(B, x.i, 1500) : { at: [x.i], cut: false }, L2 = b.kind === 'dt' ? [x.i, ...B.map((c, j) => j).filter(j => j > x.i && B[j].dl === b.dl && !B.slice(x.i + 1, j + 1).some(c => c.kind === 'dt'))] : b.cells && ix.table.has(b.table) ? [ix.table.get(b.table), x.i] : at.at;
  return { at: L2.filter(j => B[j].kind !== 'h' && !B[j].head).slice(0, 8), lines: all(B, L2), part: x.part, sure: x.part >= .75 && !at.cut, doubt: at.cut ? 'there is more in this part, --section prints it' : 'this part tells of trouble much like it, in other words' };
}
// the statement that has every word of the question in it, itself or with its heading, where what was given lacks some of them. a sure answer
// is not given past it: { i, lost } or null
export function fuller(ix, q, given, skip = new Set()) {
  const { B, S } = ix, T = termsOf(ix, q).filter(t => t.word.length > 2 || /\d/.test(t.word)); if (T.length < 3 || !given.length) return null; const kind = kindOf(q), total = T.reduce((a, t) => a + t.idf, 0) || 1, met = (text, over) => { const bag = new Set(wordsOf(text)), up = new Set(wordsOf(over)); let own = 0, sum = 0; const lost = []; for (const t of T) { const a = kind && namesKind(kind, t.key) && gives(kind, text) ? 1 : degree(t, w => bag.has(w)), z = degree(t, w => up.has(w)); if (a >= .75) own++; if (Math.max(a, z) >= .75) sum += t.idf; else lost.push(t.word); } return { own, part: sum / total, lost }; };
  // a title does not name the subject of a sentence: "in July the cafe closes at 15:00" is no line about the library the page is of
  const title = new Set([ix.title, B.find(b => b.kind === 'h' && b.level === 1)?.text]), over = i => [...B[i].path.filter(h => !title.has(h)), B[i].label || ''].join('\n'), here = given.map(i => met(B[i].text, over(i))).reduce((a, x) => x.part > a.part ? x : a, { part: 0, own: 0, lost: [] }), all = met(given.map(i => B[i].text).join('\n'), given.map(over).join('\n')); if (!all.lost.length) return null;
  let best = null; for (const s of S) { const b = B[s.i]; if (!shown(b) || b.kind === 'h' || b.kind === 'pre' || s.nav || s.ref || b.by || given.includes(s.i) || skip.has(s.i)) continue; const m = met(s.text, over(s.i)); if (m.part >= .98 && m.own >= Math.max(2, here.own) && (!best || m.own > best.own)) best = { i: s.i, own: m.own, lost: all.lost }; } return best;
}
// a word of the question that the shown lines do not have, and that the page has in one or two places only: those places. "who paid for the
// study" is shown "paid for by the health fund" beside the line about the study
// a word that only says what sort of thing is asked for leads to that of anything: "a tent costs 9 euros" is no help with a canoe
const ASKING = /^(?:costs?|prices?|fees?|charges?|pay|much|many|long|often|times?|hours?|dates?|days?|open\p{L}*|clos\p{L}*|years?|old|cena|ceny|stojí|preis\p{L}*|kostet|kosten|prix|coûte\p{L}*|precio|cuesta\p{L}*)$/iu;
export function lacking(ix, q, missing, given, skip = new Set()) {
  const { B, S } = ix, gone = new Set(missing.map(w => w.toLowerCase())), kind = kindOf(q), has = new Set(given);
  const words = termsOf(ix, q).filter(t => t.n && !t.kind && !(kind && namesKind(kind, t.key)) && !ASKING.test(t.word));
  const T = words.filter(t => gone.has(t.word.toLowerCase()) && t.word.length > 2 && !/^\d/.test(t.word)).sort((a, b) => b.idf - a.idf);
  // a word like "over" can be rare without telling us what the other
  // passage is about. require a subject in common before crossing sections.
  const relevant = i => given.some(j => sameScope(B[i], B[j])) ||
    words.some(t => !isLight(t.word) && degree(t, w => ix.bag(i).has(w)) >= .85);
  for (const t of T) { const at = new Map(); for (const s of S) { const b = B[s.i]; if (!shown(b) || b.by || s.nav || s.ref || b.head || skip.has(s.i)) continue; const bag = new Set(wordsOf(s.text)); if (degree(t, w => bag.has(w)) >= .9 && !at.has(s.i)) at.set(s.i, b.text.length > 420 ? `… ${s.text} …` : line(b)); }
    const L = [...at].filter(([i]) => !has.has(i) && (!isLight(t.word) || relevant(i))); if (!L.length || at.size > 2 || L.some(([, x]) => x.length > 460)) continue; const H = L.filter(([i]) => B[i].kind === 'h'), P = L.filter(([i]) => B[i].kind !== 'h'); if (H.length && !P.length) { const own = under(B, H[0][0], 500); if (own.cut || own.at.length < 2 || own.at.some(i => has.has(i))) continue; return { word: t.word, at: own.at.slice(1), lines: all(B, own.at) }; } return { word: t.word, at: P.map(([i]) => i), lines: new Map(P) }; } return null;
}
// asked about a day that the hours of the page do not name, "monday" where it says "wednesday to saturday": the hours are the answer to that
const DAYWORDS = /(?<!\p{L})(?:(?:mon|tues|wednes|thurs|fri|satur|sun)days?|pondělí|úterý|střed[aeuy]|čtvrt\p{L}{1,2}|pát\p{L}{1,2}|sobot\p{L}|neděl\p{L}|(?:mon|diens|donners|frei|sams|sonn)tags?|mittwochs?|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|lunes|martes|miércoles|jueves|viernes|sábados?|domingos?)(?!\p{L})/giu, OPENS = /(?<!\p{L})(?:open\p{L}*|clos(?:e|es|ed|ing)|shut|hours|there|otev[řr]\p{L}*|zav[řr]\p{L}*|geöffnet|geschlossen|offen|zu|auf|ouvert\p{L}*|fermé\p{L}*|abiert[oa]s?|cerrad[oa]s?|abre\p{L}*)(?!\p{L})/iu;
export function dayOff(ix, q) {
  const D = q.match(DAYWORDS); if (D?.length !== 1 || !OPENS.test(q)) return null; const want = daysIn(D[0]); if (!want) return null; const { B } = ix, L = B.map((b, i) => i).filter(i => { const b = B[i], d = shown(b) && b.kind !== 'h' && !b.by && b.text.length < 300 && /\d/.test(b.text) && daysIn(b.text); return d && d.size > 1 && ![...want].some(x => d.has(x)); });
  if (!L.length || L.length > 3 || new Set(L.map(i => B[i].up)).size > 1) return null; return { at: L, lines: all(B, L), sure: false, doubt: `${D[0]} is not among the days it names` };
}
// "what was the default before", "in 6.3": the entry says what it is now, and a line elsewhere tells how the same thing changed
const PAST = /(?<!\p{L})(?:was|were|used to|did .+ (?:use|have)|before|previous(?:ly)?|earlier|formerly|original(?:ly)?|old(?:er)?|until|byl\p{L}*|dřív\p{L}*|předtím|původn\p{L}*|war|früher|vorher|ursprünglich|était|avant|era|antes)(?!\p{L})/iu, CHANGED = /(?<!\p{L})(?:went from|was|were|before|until|used to|changed?|raised|lowered|renamed|moved|formerly|previous(?:ly)?|now|no longer|instead of|byl\p{L}*|dřív\p{L}*|změn\p{L}*|war|früher|bisher|geändert|était|avant|antes|from \S+ to)(?!\p{L})/iu;
export function earlier(ix, q, given) {
  if (!PAST.test(q)) return null; const { B } = ix, names = [...new Set([...q.matchAll(KEYED)].map(m => bare(m[1] || m[2] || m[3] || m[4] || m[5])))].filter(n => n.length > 2 && !/^\d/.test(n)); if (names.length !== 1) return null; const re = new RegExp(`(?<![\\p{L}\\p{N}_.-])${esc(names[0])}(?![\\p{L}\\p{N}_-]|\\.\\p{L})`, 'iu'), has = new Set(given), L = B.map((b, i) => i).filter(i => shown(B[i]) && B[i].kind !== 'h' && B[i].kind !== 'pre' && !has.has(i) && B[i].text.length < 500 && re.test(B[i].text) && CHANGED.test(B[i].text)); if (!L.length || L.length > 3 || given.some(i => re.test(B[i].text) && CHANGED.test(B[i].text))) return null;
  const heads = L.filter(i => B[i].table !== undefined && ix.table.has(B[i].table)).map(i => ix.table.get(B[i].table)); return { word: names[0], why: `how “${names[0]}” changed stands in another place`, at: L, lines: all(B, [...new Set([...heads, ...L])].sort((a, b) => a - b)) };
}
// the page does not know Norway, but the part on delivery says what holds "elsewhere"
const REST = /(?<!\p{L})(?:elsewhere|everywhere else|anywhere else|everyone else|everybody else|all others?|any others?|other (?:countries|places|cities|days|cases|sizes|ages)|(?:the )?rest of (?:the world|\p{Lu}\p{L}+)|worldwide|abroad|international\p{L}*|jinam|jinde|ostatní\p{L}*|do zahraničí|sonst\p{L}*|übrige\p{L}*|andere länder|ins ausland|ailleurs|autres pays|resto del?)(?!\p{L})/iu;
const SMALL_VERB = /^(?:long|dlouho|lange|longtemps|wait|waits|waiting|ček\p{L}*|warte\p{L}*|attend\p{L}*|live|lives|živ\p{L}*|bydl\p{L}*|wohn\p{L}*|habit\p{L}*|can|may|do|does|is|will|take|takes|get|gets|need|needs|go|goes|come|comes|cost|costs|ship\p{L}*|send|sends|last|lasts|work|works|have|has|trvá|stojí|dauert|kostet|dure|coûte|tarda|cuesta)$/iu;
const named_ = w => `[${esc(w[0].toUpperCase())}]${esc(w.slice(1))}`, LIVES = /(?<!\p{L})(?:i (?:live|am|come)|we (?:live|are|come)|bydlím|žiju|ich (?:wohne|komme)|j[’']habite|vivo)(?!\p{L})/iu, HOME = /(?<!\p{L})(?:lives?|living|residents?|based|registered|bydl\p{L}*|trval\p{L}* poby\p{L}*|wohn\p{L}*|habit\p{L}*|viven?)\s+(?:in|of|v|ve|na|à|en)(?!\p{L})/iu;
export function elseThere(ix, q) {
  const { B } = ix, T = termsOf(ix, q).filter(t => !t.kind && t.word.length > 2), lost = T.filter(t => !t.n), met = T.filter(t => t.n); const lives = LIVES.test(q); if (!lost.length || !lives && !lost.every(t => SMALL_VERB.test(t.word) || new RegExp(`(?<=[\\p{L}\\p{N},]\\s)(?=\\p{Lu})${named_(t.word)}(?![\\p{L}])`, 'u').test(q)) || !lives && !met.length) return null; const names = lost.filter(t => new RegExp(`(?<=[\\p{L}\\p{N},]\\s)(?=\\p{Lu})${named_(t.word)}(?!\\p{L})`, 'u').test(q)); if (!names.length) return null; const L = [];
  B.forEach((b, i) => { if (!shown(b) || b.kind === 'h' || b.by || b.text.length > 400 || !REST.test(b.text) && !(LIVES.test(q) && HOME.test(b.text))) return; const over = new Set(wordsOf([b.path.slice(1).join('\n'), b.label || '', b.text].join('\n'))), n = met.filter(t => degree(t, w => over.has(w)) >= .75).length; if (n || LIVES.test(q) && HOME.test(b.text)) L.push({ i, n }); });
  const top = Math.max(0, ...L.map(x => x.n)), P = L.filter(x => x.n === top); if (!P.length || P.length > 2) return null; return { at: P.map(x => x.i), lines: all(B, P.map(x => x.i)), sure: false, doubt: `the page does not mention ${names.map(t => t.word).join(' or ')}, ${REST.test(B[P[0].i].text) ? 'this is said of all others' : 'this says where one has to live'}` };
}
// "can my 15 year old run": the rule about ages on the page is about that, in whatever words it is put
const AGES = /(?<!\p{L}|\d)\d{1,2} (?:or|and) (?:older|over|above|younger|under)(?!\p{L})|(?<!\p{L})(?:must be|have to be|at least|minimum age|over|under|from|up to|older than|younger than|ages?|aged)(?: \p{L}+){0,2} \d{1,2}(?!\d|[.,:]\d|\s*(?:%|\p{Sc}|km|kg|cm|m|min\p{L}*|h|hours?|days?|weeks?|months?|people|persons|metres|meters|steps|euros?|pounds)(?!\p{L}))/iu;
export function agesOf(ix, q) {
  const C = casesOf(q).filter(c => c.d === 'age'); if (C.length !== 1 || foreign_(ix, q) || !/(?:^|[.!;,]\s+)\W*(?:can|may|could|is|are|am|do|does|will|what|which|how|můž\p{L}*|smí|kann|darf|peut|puede)(?!\p{L})/iu.test(q)) return null; const { B } = ix, L = B.map((b, i) => i).filter(i => shown(B[i]) && !B[i].by && B[i].kind !== 'h' && B[i].kind !== 'pre' && B[i].text.length < 400 && (AGES.test(B[i].text) && /(?<!\p{L})(?:must|have to|minimum age|ages?|aged|years?|olds?|older|younger|children|kids|under|over)(?!\p{L})/iu.test(B[i].text) || spansIn(B[i].text).some(s => s.d === 'age')));
  return L.length && L.length < 4 ? { at: L, lines: all(B, L), sure: false, doubt: `this is what the page says about ages, ${C[0].text} is the asker's own` } : null;
}
// the statement with far more of the question in it than what was shown
export function nearer(ix, q, given, skip = new Set()) {
  const { B, S } = ix, T = termsOf(ix, q).filter(t => t.n && !ASKING.test(t.word) && t.word.length > 1), total = T.reduce((a, t) => a + t.idf, 0); if (T.length < 2 || !total) return null; const part = text => { const bag = new Set(wordsOf(text)); return T.reduce((a, t) => a + (degree(t, w => bag.has(w)) >= .75 ? t.idf : 0), 0) / total; };
  // a row and its headers, or an item and its list name, can cover the question
  // together. comparing them separately gives an unrelated paragraph an advantage.
  const has = new Set(given), seen = new Set(given.map(i => B[i]));
  const had = Math.max(0, ...given.map(i => {
    if (!B[i].cells && !B[i].list || B[i].head) return part(B[i].text);
    const { heads = [], caption, part: group, intro } = surroundings(B, i);
    return part([intro, caption, group, ...heads, B[i]].filter(b => seen.has(b?.sourceHead || b)).map(b => b.text).join(' '));
  }));
  let best = null;
  for (const s of S) { const b = B[s.i]; if (!shown(b) || b.by || b.kind === 'h' || b.kind === 'pre' || b.head || s.nav || s.ref || has.has(s.i) || skip.has(s.i) || b.text.length > 420) continue; const p = part(s.text); if (p >= .6 && p >= had + .3 && (!best || p > best.p)) best = { p, i: s.i }; }
  if (!best) return null; const head = B[best.i].table !== undefined && ix.table.get(B[best.i].table), L = [...(head !== undefined && head !== false ? [head] : []), best.i]; return { word: '', why: 'the line with most of the words stands in another place', at: [best.i], lines: all(B, L) };
}
// asked for one of them, and the line tells of all: "removes every item" does not say how to remove a single one
const ONLY = /(?<!\p{L})(?:only|just)\s+(?:one|a single|1|part|some)(?!\p{L})|(?<!\p{L})(?:a single|one single|individual|jen(?:om)? jed\p{L}+|pouze jed\p{L}+|nur ein\p{L}*|un seul|una sola?)(?!\p{L})/iu, EVERY = /(?<!\p{L})(?:every|all|whole|entire|everything|vš\p{L}+|každ\p{L}+|cel[ýáéou]\p{L}*|alle[sn]?|jede[rsn]?|ganze?[rsn]?|tou[ts]\p{L}*|todo[s]?)(?!\p{L})/iu, SINGLE = /(?<!\p{L})(?:one|single|only|each|individual|a given|jed\p{L}+|ein\p{L}*|une?|uno?|una)(?!\p{L})/iu;
const SORT = /(?<!\p{L})(?:only|just)\s+(?:one|a single|some|certain|specific)\s+(types?|kinds?|sorts?|groups?|categor(?:y|ies)|class(?:es)?|parts?)(?!\p{L})/iu;
export function tooWide(ix, q, given) {
  if (!ONLY.test(q) || !given.length || EVERY.test(q)) return ''; const L = given.map(i => ix.B[i].text), one = L.some(t => SINGLE.test(t)); if (!one && L.some(t => EVERY.test(t))) return 'it tells of all of them, and not of one alone';
  const s = SORT.exec(q), w = s && wordsOf(s[1])[0]; return s && !one && !given.some(i => ix.bag(i).has(w)) ? `it does not say so of one ${s[1]} alone` : '';
}
