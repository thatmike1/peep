// what things cost, where a page sells several side by side: boxes under headings, rows, columns or items with a price each. "what does it
// cost" names none of them, so one alone is no answer to it, however well its words fit. all that the question fits equally are shown
import { wordsOf, termsOf, degree, gives, kindOf, namesKind } from './seek.js';
import { line } from './view.js';
import { surroundings } from './context.js';
import { rateTerms } from './qualifiers.js';
import { figuresOf } from './doubts.js';

export const PRICE = /\p{Sc}\s?\d|\d\s?(?:\p{Sc}|Kč|CZK|USD|EUR|GBP|CHF|zł)(?!\p{L})/u;
// what stands where a price would
const INSTEAD = /^\W*(?:free(?: forever)?|zdarma|kostenlos|gratuit|gratis|(?:talk|speak) to (?:us|sales)|contact (?:us|sales)|(?:let['’]s|let us) talk|get a quote|ask us|custom(?: pricing| price)?|(?:price )?on request|na vyžádání|na dotaz|auf anfrage|sur demande|individuell)\W*$/iu;
const priced = b => b.text.length < 200 && (PRICE.test(b.text) || INSTEAD.test(b.text)), shown = b => b.text && !b.hidden && !b.edge && !b.data && b.kind !== 'button' && b.kind !== 'option' && b.kind !== 'caption';
const HEAD = /(?<!\p{L})(?:prices?|pricing|costs?|fees?|rates?|fares?|tariffs?|charges?|cen[ay]|ceník|poplatek|preise?|kosten|prix|tarifs?|precios?|per (?:month|year|day|night|hour|person)|a (?:month|year|day|night))(?!\p{L})/iu;
// what is held, owed or paid on top is no thing with a price beside the others, and "prices" is the name of none
const ASIDE = /(?<!\p{L})(?:deposits?|fines?|penalt\p{L}*|late|damages?|cancell?\p{L}*|refunds?|insurance|extras?|taxe?s?|vat|kauce|pokut\p{L}*|kaution|caution)(?!\p{L})/iu, SAME = new RegExp(`^\\W*(?:our |the |all )?${HEAD.source}\\W*$`, 'iu');
const kept = new WeakMap();
// { kind, at: the place of the set, members: [{ name, lines, all }], heads }
export function sets(ix) {
  if (kept.has(ix)) return kept.get(ix); const { B } = ix, out = [], groups = new Map(), put = (k, i) => { const g = groups.get(k); if (g) g.push(i); else groups.set(k, [i]); };
  B.forEach((b, i) => { if (!shown(b)) return; if (b.kind === 'h') put('h' + b.level + '\n' + b.path.join('\n'), i); else if (b.table !== undefined && b.cells && !b.head && !b.group) put('t' + b.table, i); else if (b.kind === 'dd' && b.dl !== undefined) put('d' + b.dl, i); else if (b.list !== undefined && b.text.length < 200) put('l' + b.list, i); });
  for (const [key, all] of groups) {
    const kind = key[0], b0 = B[all[0]]; if (kind === 't') {
      const h = ix.table.get(b0.table), head = h !== undefined && h !== all[0] ? B[h].cells || [] : [], heads = h !== undefined && h !== all[0] ? [h] : [], wide = Math.max(...all.map(i => B[i].cells.length));
      // one row of prices, a column for each thing
      const row = all.find(i => (HEAD.test(B[i].cells[0] || '') || !B[i].cells[0]) && B[i].cells.slice(1).filter(c => PRICE.test(c) || INSTEAD.test(c)).length > 1 && B[i].cells.slice(1).some(c => PRICE.test(c))); if (row !== undefined && head.length > 2) { out.push({ kind: 'c', at: row, path: b0.path, heads, members: head.slice(1).map((name, k) => ({ name, i: row, lines: [row], all: all, text: `${name} ${B[row].cells[k + 1] || ''}` })).filter(m => m.name) }); continue; }
      let col = -1; for (let c = 1; c < wide && col < 0; c++) { const n = all.filter(i => PRICE.test(B[i].cells[c] || '')).length; if (n > 1 && n >= all.length * .5 && (HEAD.test(head[c] || '') || n >= all.length * .8)) col = c; } if (col > 0) out.push({ kind: 'r', at: all[0], path: b0.path, heads, about: head.join(' '), members: all.map(i => ({ name: B[i].cells[0], i, lines: [i], all: [i], text: B[i].text })) }); continue;
    }
    if (all.length < 2) continue; const M = kind === 'h' ? all.map(i => { const inside = []; for (let j = i + 1; j < B.length && B[j].kind !== 'h' && !B[j].edge && inside.length < 40; j++) if (shown(B[j])) inside.push(j); const at = inside.filter(j => priced(B[j])); return { name: B[i].text, i, has: at.length || (INSTEAD.test(B[i].text) ? 1 : 0), lines: [i, ...inside.filter((j, k) => at.includes(j) || B[j].kind === 'p' && B[j].text.length < 60 && k < 5)], all: [i, ...inside], text: B[i].text }; }) : all.map(i => ({ name: B[i].label || B[i].text.split(/[:–—|]|\s\p{Sc}?\d/u)[0], i, has: priced(B[i]) ? 1 : 0, lines: [i], all: [i], text: `${B[i].label || ''} ${B[i].text}` }));
    const L = M.filter(m => m.has && !ASIDE.test(m.name) && !SAME.test(m.name)); if (L.length > 1 && L.length >= M.length * .5 && M.some(m => m.lines.some(j => PRICE.test(B[j].text)))) out.push({ kind, at: L[0].i, path: b0.path, heads: [], members: L });
  }
  kept.set(ix, out); return out;
}
// the price of the one thing a page is about: short, near its name, and with what stands beside it, "sold out" or "member price"
function single(ix) {
  const { B } = ix, h1 = B.findIndex(b => b.kind === 'h' && b.level === 1 && !b.edge), out = []; let far = 0; for (let j = Math.max(0, h1 + 1); j < B.length && far < 6; j++) { const b = B[j]; if (b.kind === 'h') break; if (!b.text || b.hidden || b.kind === 'option') continue; far++; const bare = b.text.replace(/\p{Sc}?\s?\d[\d.,\s]*\s?(?:\p{Sc}|Kč|USD|EUR|GBP)?/gu, ' ').match(/\p{L}{2,}/gu) || []; if (b.kind !== 'button' && b.cells === undefined && (PRICE.test(b.text) && b.text.length < 160 && (bare.length < 5 || /^\W*(?:\p{L}{0,2}\p{Sc}|price|now|from|od|ab)/iu.test(b.text)) || /(?<!\p{L})price (?:is )?(?:up)?on request(?!\p{L})/i.test(b.text))) { out.push(j); if (B[j + 1]?.kind === 'button' && /(?<!\p{L})(?:sold out|out of stock|unavailable|pre-?order|vyprodáno|ausverkauft|épuisé|agotado)(?!\p{L})/iu.test(B[j + 1].text)) out.push(j + 1); break; } } return out;
}
// asked what it costs on a page without any price, not even in other words
export function priceless(ix, q) {
  if (kindOf(q) !== 'money') return false; const { B } = ix, h1 = B.find(b => b.kind === 'h' && b.level === 1 && !b.edge)?.text || '', known = new Set([...wordsOf(h1), ...ix.title]); if (termsOf(ix, q).some(t => !t.kind && !WORDS.test(t.word) && !known.has(t.key))) return false;
  return !B.some(b => b.text && !b.hidden && !b.edge && (PRICE.test(b.text) || INSTEAD.test(b.text) || gives('money', b.text) || /\d/.test(b.text) && wordsOf(b.text).some(w => known.has(w)) || /\d\s?(?:euros?|dollars?|pounds?|crowns?|korun\p{L}*|francs?|cents?|pence)(?!\p{L})|(?<!\p{L}|-)(?:free|costs?|priced?|charges?|fees?|paid|donat\p{L}*|zdarma|cen[ay]|kostenlos|gratuit|gratis)(?!\p{L}|-)/iu.test(b.text)));
}
const PLANS = /(?<!\p{L})(?:plans?|tiers?|packages?|subscriptions?|editions?|options?|tariffs?|tarif\p{L}*|balíč\p{L}*)(?!\p{L})/iu, WHOLE = /(?<!\p{L})(?:includ\p{L}*|contain\p{L}*|offer\p{L}*|differ\p{L}*|compar\p{L}*|get|features?|come with|obsahuj\p{L}*|liší|porovn\p{L}*)(?!\p{L})/iu;
const WORDS = /^(?:cost\p{L}*|pric\p{L}*|pay\p{L}*|fees?|rates?|charg\p{L}*|fares?|money|much|expensive|start|entry|per|each|every|all|month|months|monthly|year|years|yearly|annual\p{L}*|plans?|tiers?|packages?|subscriptions?|editions?|options?|offers?|product|item|service|tool|app|company|have|there|different|list|show|give|me|you|they|available|current|include\p{L}*|contain\p{L}*|compare|difference\p{L}*|differ|features?|stoj\p{L}*|cen\p{L}*|platí\p{L}*|kosten|kostet|preis\p{L}*|coûte|prix|cuesta|precio\p{L}*)$/iu, ENDS = /(?<!\p{L})(?:cheapest|lowest|least expensive|most expensive|dearest|priciest|highest|best|nejlevnějš\p{L}*|nejdražš\p{L}*|günstigst\p{L}*|teuerst\p{L}*|moins cher|plus cher)(?!\p{L})/iu;
// the name in the first column and a term over just one priced column can meet only in their shared row.
function namedRow(B, question) {
  const q = ' ' + wordsOf(question).join(' ') + ' ', asked = new Set(rateTerms(question));
  let answer = null;
  for (const [i, b] of B.entries()) {
    if (!shown(b) || !b.cells || b.head || b.group || b.cells.length < 3 || !PRICE.test(b.text)) continue;
    const name = wordsOf(b.cells[0]);
    if (name.length < 2 || !q.includes(' ' + name.join(' ') + ' ')) continue;
    const { heads } = surroundings(B, i);
    if (!heads?.length) continue;
    const fields = b.cells.filter((c, k) => k && PRICE.test(c) && heads.some(h =>
      rateTerms(h.cells[k] || '').some(t => asked.has(t) && !WORDS.test(t) && !rateTerms(b.cells[0]).includes(t))));
    if (!fields.length) continue;
    if (answer || fields.length !== 1) return null;
    answer = { at: [i], lines: new Map([[i, line(b)]]), sure: false, near: true, weak: true,
      doubt: 'check the conditions for the named row and column' };
  }
  return answer;
}

// a duration can appear inside an adjective, e.g. "dvouhodinová" for "2 hodiny".
const lengths = new Map([
  ...'jedno dvou tří čtyř pěti šesti sedmi osmi devíti deseti jedenácti dvanácti'.split(' ').map((s, i) => [s, i + 1]),
  ...'dvaceti třiceti čtyřiceti padesáti šedesáti sedmdesáti osmdesáti devadesáti'.split(' ').map((s, i) => [s, 20 + i * 10]),
  ['patnácti', 15],
]);
function periods(s) {
  const normal = s.toLowerCase().replace(/(?<![\p{L}\d])(\d{1,4}|\p{L}{3,16})(minut|hodin)ov\p{L}+(?!\p{L})/gu,
    (phrase, n, unit) => lengths.has(n) || /^\d+$/.test(n) ? (lengths.get(n) || n) + ' ' + unit : phrase);
  return wordsOf(normal.replace(/(?<=\d\s)(minut|hodin)[ayu](?!\p{L})/gu, '$1'));
}

// keep the unit with each number. "60 minutes, 2 zones" does not name a
// 30-minute product just because its second label says "2 zones".
function cardNames(question) {
  const raw = ' ' + periods(question).join(' ') + ' ';
  let text = raw;
  for (const { words, n, nth } of figuresOf(question)) {
    if (!nth) text = text.replace(' ' + wordsOf(words.join(' ')).join(' ') + ' ', ' ' + n + ' ');
  }
  const words = text.trim().split(' '), units = new Set();
  for (const [k, w] of words.entries()) if (k && /^\d+$/.test(words[k - 1]) && /\p{L}{2}/u.test(w)) {
    units.add(w);
  }
  return part => {
    if (!part) return 0;
    const name = periods(part), label = ' ' + name.join(' ') + ' ';
    if (text.includes(label) || raw.includes(label)) return 1;
    return name.length === 2 && /^\d+$/.test(name[0]) && units.has(name[1]) ? -1 : 0;
  };
}

// a literal card name and a distinctive field (such as "mobile app") are stronger than words in adjacent cards.
// keep distinct variants when the same name is used more than once. a match alone cannot establish eligibility.
function namedRates(ix, question) {
  const { B } = ix, q = wordsOf(question), candidates = [];
  let match, terms;
  const form = w => w.replace(/^(\p{L}{4,}?)(?:ého|ému|ých|ým|ý|á|é|ům|ů)$/u, '$1');
  const asks = new Set(q.filter(w => /\p{L}{3}/u.test(w)).map(form));
  for (const [i, b] of B.entries()) {
    if (!b.offer || b.offsetInOffer !== 0 || !shown(b)) continue;
    match ||= cardNames(question);
    const title = match(b.offer.title), detail = match(b.offer.detail);
    if (title !== 1 && detail !== 1) continue;
    terms ||= termsOf(ix, question);
    const on = b.offer.on && wordsOf(b.offer.on).some(w => w.length >= 4 &&
      terms.some(t => t.forms.get(w) >= .85 || t.forms.get(w) >= .75 && w.length >= 5 && t.key.startsWith(w.slice(0, 5))));
    for (const [k, f] of b.offer.fields.entries()) {
      const j = i + b.offer.firstField + 2 * k + 1;
      if (B[j]?.offer !== b.offer || B[j].text !== f.value) continue;
      const field = wordsOf(f.name).filter(w => w.length >= 3 && !WORDS.test(w) &&
        (q.includes(w) || w.length >= 5 && terms.some(t => t.forms.get(w) >= .85)));
      if (!field.length) continue;
      const code = f.name.split(/\s+/).some(w => /^[A-Z]{3,8}$/.test(w) && q.includes(w.toLowerCase()));
      const key = JSON.stringify([b.path, b.offer.scope, b.offer.title, b.offer.detail, f, b.offer.on, B[i + b.offer.condition]?.text]);
      const groups = b.offer.scope?.split(' > ') || [];
      const named = groups.filter(s => wordsOf(s).some(w => asks.has(form(w)))).length;
      candidates.push({ i, j, key, conflict: title < 0 || detail < 0, on,
        score: field.length + (code ? 2 : 0) + (title > 0 && detail > 0 ? 2 : 0) + named });
    }
  }
  if (!candidates.length) return null;
  const fits = candidates.filter(c => !c.conflict), choices = fits.length ? fits : candidates;
  const best = Math.max(...choices.map(c => c.score)), at = [], lines = new Map(), seen = new Set();
  const specific = choices.some(c => c.score === best && c.on);
  for (const c of choices) {
    if (c.score !== best || specific && !c.on || seen.has(c.key)) continue;
    seen.add(c.key);
    at.push(c.j);
    for (const j of [c.i, c.j - 1, c.j]) lines.set(j, line(B[j]));
  }
  if (at.length > 3 && !(specific && at.length <= 5 && at.every(i => B[i].offer.scope))) return null;
  if (!fits.length) return { at, lines, sure: false, near: true, doubt: 'no single option shown matches both requested quantities' };
  return { at, lines, sure: false, near: true, doubt: at.length > 1 ? 'more than one price matches the name' : 'check which conditions apply to this price' };
}

// "is it valid on trains?" refers to the same ticket. the whole subject
// of the follow-up must be a field inside each of the selected cards.
export function rateWithRule(ix, [first, second]) {
  const field = /^(?:(?:is (?:it|this|that) valid|does (?:it|this|that) (?:apply|work)) (?:on|in|for)|platí (?:to )?(?:v|ve|na|pro)) ([\p{L} -]{3,48})\??$/iu.exec(second);
  if (!field || kindOf(first) !== 'money') return null;
  const terms = termsOf(ix, field[1]), prices = terms.length && namedRates(ix, first + ' ' + second);
  if (!prices || !prices.at.every(i => {
    const name = ix.B[i].offer.on;
    return name && terms.every(t => wordsOf(name).some(w => t.forms.get(w) >= .85));
  })) return null;
  return prices;
}

// what a question about prices, or about all plans, gets: { at, lines, sure, doubt, note }, or null where it means one thing the search finds
// a parallel list of prices has two labels: the name above the list and the
// name before the amount. neither an adjacent list nor its first item owns it.
export const asksPrice = t => namesKind('money', t.key) || /^(?:pay|zaplatím|stojí|cena)$/iu.test(t.word);

function namedListPrice(ix, q) {
  const { B } = ix, asked = ' ' + wordsOf(q).join(' ') + ' ';
  const terms = termsOf(ix, q).filter(t => !asksPrice(t));
  if (terms.length < 2) return;
  const named = words => words.some(w => /\p{L}{3}/u.test(w)) && asked.includes(' ' + words.join(' ') + ' ');
  const at = [];
  for (const set of sets(ix)) {
    if (set.kind !== 'l') continue;
    const { intro, start, end } = surroundings(B, set.at);
    if (!intro || !shown(intro) || intro.unseen || intro.text.length > 100 || set.members.length !== end - start + 1) continue;
    const place = wordsOf(intro.text);
    if (!named(place)) continue;
    for (const { i, name } of set.members) {
      const b = B[i], item = wordsOf(name);
      if (!named(item) || !item.some(w => !place.includes(w)) || !place.some(w => !item.includes(w))) continue;
      if (terms.some(t => !place.includes(t.key) && !item.includes(t.key))) continue;
      if (b.by || b.aside || b.depth || b.n != null || b.unseen || b.link > .35 || !PRICE.test(b.text) || at.length >= 3) return;
      at.push(i);
    }
  }
  if (at.length) return { at, lines: new Map(at.map(i => [i, line(B[i])])), sure: at.length === 1,
    near: true, doubt: 'the same labels identify several prices' };
}

export function offered(ix, q) {
  const s = q.trim().replace(/[?？.!\s]+$/u, ''), ends = ENDS.test(q), bare = /^(?:the )?(?:pricing|prices?|costs?|plans?(?: and pric\p{L}+)?|pric\p{L}+ (?:and )?plans?|price list|ceník|ceny|cena|preise?|kosten|tarifs?|prix|precios?)$/iu.test(s), kind = kindOf(q), about = PLANS.test(q) && (WHOLE.test(q) || /^\W*(?:what|which|list|show|jaké|welche|quels?|quelles?)(?:['’]s)?\s+(?:(?:are|is|me|the|your|their|all|different|available)\s+)*(?:\p{L}+\s+)?(?:plans?|tiers?|packages?|editions?|subscriptions?)(?:\s+(?:are|do|does|is|there|have|you|they|available|offered?).*)?$/iu.test(s));
  if (!ends && (kind === 'money' || /^\s*(?:how much|kolik (?:stojí|zaplatím))\s/iu.test(q))) {
    const price = namedListPrice(ix, q);
    if (price) return price;
  }
  if (!bare && !about && kind !== 'money' && !(ends && (PLANS.test(q) || HEAD.test(q))) || /(?<!\p{L})(?:free|refund\p{L}*|save|discount\p{L}*|why|difference in price|more than|less than|cheaper|when)(?!\p{L})/iu.test(q)) return null;
  const { B } = ix, h1 = B.find(b => b.kind === 'h' && b.level === 1 && !b.edge)?.text || '', known = new Set([...wordsOf(h1), ...ix.title]), T = termsOf(ix, q.replace(ENDS, ' ')).filter(t => !t.kind && !WORDS.test(t.word)), hit = (t, text) => { const w = new Set(wordsOf(text)); return degree(t, x => w.has(x)) >= .7; };
  const cards = kind === 'money' && (namedRates(ix, q) || namedRow(B, q));
  if (cards) return cards;
  const L = sets(ix), found = L.map(set => {
    const names = T.filter(t => set.members.some(m => hit(t, m.name))), rest = T.filter(t => !names.includes(t)), over = [...(set.path || []), set.about || ''].join('\n'), lost = rest.filter(t => !known.has(t.key) && !hit(t, over)); if (lost.length) return null;
    const M = names.length ? set.members.filter(m => names.every(t => hit(t, m.name))) : set.members; if (!M.length) return null; return { set, M, names, near: (HEAD.test(over) ? 2 : 0) + (rest.some(t => hit(t, over)) ? 1 : 0) + (names.length ? 2 : 0) + (set.kind === 'h' || set.kind === 'c' ? 1 : 0) };
  }).filter(Boolean).sort((a, b) => b.near - a.near || a.set.at - b.set.at);
  const lines = new Map(), put = i => { if (!lines.has(i)) lines.set(i, line(B[i])); }, best = found[0];
  if (!best) { if (T.some(t => !known.has(t.key)) || about && !bare && kind !== 'money' || L.length > 1) return null; const at = single(ix); if (!at.length || L.length && Math.min(...L.map(x => x.at)) < at[0]) return null; at.forEach(put); return { at, lines, sure: !ends, doubt: '', weak: true }; }
  const { set, M } = best; // one that is named is found by the search, and "studio" beside "studio pro" is a name of its own
  if (M.length === 1 || M.length > 14 || best.names.length && M.some(m => new Set(wordsOf(m.name)).size === best.names.length)) return null;
  const full = about && WHOLE.test(q), size = () => { let n = 0; for (const t of lines.values()) n += t.length; return n; }; set.heads.forEach(put); if (full && set.kind === 'c') M[0].all.forEach(put); else for (const m of M) for (const j of full ? m.all : m.lines) if (size() < (full ? 3200 : 1800)) put(j);
  const others = found.slice(1).filter(f => !f.names.length && f.set.at !== set.at && f.near >= best.near).length, cut = full && M.some(m => m.all.some(j => !lines.has(j))); const at = [...new Set(M.map(m => m.lines.find(j => PRICE.test(B[j].text)) ?? m.lines[0]))];
  return { at, lines, plans: about, sure: !ends && !cut && !others, doubt: ends ? 'the page does not say which one that is, all it lists are here' : others ? 'the page has other prices as well, --find “price” lists them' : cut ? 'not all of it fits, --more' : '' };
}
