// finds the words of the question on the page and scores every block for one part of the question. local arithmetic only.
import { hasModel, vec, cos } from './words.js';
import { LAPSED } from './unit.js';
import { countsHeads, spelledAs } from './frame.js';
import { tongueOf } from './tongues.js';
import { spelled, WORD, stem, synonyms, abroad, sameFamily, closed, KINDS } from './lex.js';

const CZ = /[ěřůčžš]|\b(?:jak|kde|kdo|kolik|jsou|který|která|podle|jako|nebo)\b/gi, EN = /\b(?:the|of|and|is|what|which|how|with|for|does)\b/gi;
export const langOf = t => { const c = (t.match(CZ) || []).length, e = (t.match(EN) || []).length, other = tongueOf(t); return other || (c > e ? 'cs' : e ? 'en' : ''); };
// --delete is not --delete-before
export const hasId = (low, id) => { let i = low.indexOf(id); while (i >= 0) { const a = low[i - 1], z = low[i + id.length]; if (!(a === '.' && /\d/.test(id[0]) && /\d/.test(low[i - 2] || '')) && !(a && /[\p{L}\p{N}_-]/u.test(a) && /[\p{L}\p{N}]/u.test(id[0])) && !(a === '-' && id[0] === '-') && !(z && /[\p{L}\p{N}_]/u.test(z)) && !(id[0] === '-' && z === '-' && /[\p{L}\p{N}]/u.test(low[i + id.length + 1] || ''))) return true; i = low.indexOf(id, i + 1); } return false; };

// which words sit in which block, built once per page and shared by every part of the question
export function index(doc) {
  const B = doc.blocks, stems = new Map(), inner1 = new Set(), one = new Map(), cache = new Map();
  const wordSet = text => {
    let r = cache.get(text); if (r) return r; r = new Set();
    for (const w of spelled(text).match(WORD) || []) {
      let list = one.get(w);
      if (!list) {
        // DataCloneError and move_and_slide also count as the words they are made of
        const inner = /_|\p{Ll}\p{Lu}/u.test(w) ? w.split(/_|(?<=\p{Ll})(?=\p{Lu})/u).filter(x => x.length > 2) : [];
        list = [w, ...inner].map(x => { const s = stem(x); if (x !== w) inner1.add(s); if (!stems.has(s)) stems.set(s, { df: 0, sample: x }); return s; }); one.set(w, list);
      }
      for (const s of list) r.add(s);
    }
    cache.set(text, r); return r;
  };
  for (const b of B) { b.set = wordSet(b.text); b.low = b.text.toLowerCase(); for (const s of b.set) stems.get(s).df++; }
  const short = new Map(); for (const b of B) if (b.kind !== 'pre') for (const m of b.text.matchAll(/((?:\p{L}+[ -]){2,5})\((\p{Lu}{2,5})s?\)/gu)) { const ws = m[1].match(WORD).slice(-m[2].length); if (ws.length === m[2].length && ws.every((w, i) => w[0].toUpperCase() === m[2][i])) short.set(stem(m[2]), ws.map(stem)); }
  // the heading a block sits under, and how far below it
  const from = Math.max(0, B.findIndex(b => b.home !== undefined)); let head = -1; B.forEach((b, i) => { if (b.kind === 'h') head = i; b.under = b.kind === 'h' || b.home === undefined ? head : b.home < 0 ? -1 : b.home + from; });
  doc.lang = langOf(B.filter(b => !b.edge).slice(0, 400).map(b => b.text).join(' ').slice(0, 20000)) || (doc.tongue === 'cs' ? 'cs' : '');
  return { B, stems, inner: inner1, wordSet, title: doc.title || '', lang: doc.lang, model: hasModel(), site: doc.site || '', short };
}

// every word on the page that can stand for the term, with how close it is
export function weigh(ix, part, lang) {
  const { B, stems, model } = ix, foreign = !!ix.lang && !!lang && ix.lang !== lang, slavic = ix.lang === 'cs' || lang === 'cs';
  // "vstupenka neplatí" on a page that only says for what it is valid
  if (slavic) for (const t of part.terms) if (/^ne\p{L}{4,}$/u.test(t.key) && !t.name && !stems.has(t.key) && [...stems.keys()].some(s => s.length > 3 && sameFamily(t.key.slice(2), s, true))) { t.key = t.key.slice(2); part.neg = true; }
  for (const t of part.terms) {
    // String.isEmpty: the page about String calls it isEmpty
    if (t.id && t.strict && !t.cased && /^[\p{L}_$][\w$]*(?:(?:\.|::|#)[\p{L}_$][\w$]*)+$/u.test(t.word) && !B.some(b => hasId(b.low, t.key))) { const [, own, last] = /^(.*?)(?:\.|::|#)([^.:#]+)$/.exec(t.key); if (last.length > 2 && [ix.title, ...B.filter(b => b.kind === 'h').slice(0, 3).map(b => b.text)].some(x => hasId(x.toLowerCase(), own.split(/[.:#]+/).at(-1))) && B.some(b => hasId(b.low, last))) t.key = last; }
    // SSO on the question, Single Sign-On on the page
    if (t.id && !t.strict && t.word.length > 2 && !B.some(b => hasId(b.low, t.key))) { const re = new RegExp('\\b' + [...t.word].map(c => c + '[\\p{L}]*').join('[ -](?:of |and |the )?') + '\\b', 'u'); const hit = B.map(b => re.exec(b.text)?.[0]).find(Boolean); if (hit) t.alias = hit.toLowerCase(); }
    // "what ID do I need": papers, unless the page has an ID
    if (t.id && t.word === 'ID' && !B.some(b => hasId(b.low, 'id'))) { t.id = t.strict = t.name = false; t.key = 'identity'; }
    t.near = new Map(); let df = 0; const add = (s, c) => { if (c > (t.near.get(s) || 0)) t.near.set(s, c); df = Math.max(df, stems.get(s).df * c); };
    // TEXT on a page that writes both TEXT and text
    if (t.id && !t.strict && !t.cased && /^\p{Lu}{3,}$/u.test(t.word) && !new RegExp(`\\p{Lu}{2,} ${t.word}\\b|\\b${t.word} \\p{Lu}{2,}`, 'u').test(part.text) && B.filter(b => hasCaps(b.text, t.word)).length > 2) t.caps = true;
    if (t.id || t.qty || t.lit) { for (const b of B) if (find(t, b.set, b.low, b.text)) df++; }
    if (!t.qty && !t.lit && (!t.id || !t.strict)) {
      // "how do I pay" asks for the means, not for the price
      const means = /^pa(?:y|id)$/.test(t.key) && /(?<!\p{L})(?:(?:how|where|with what)\s(?:.*\s)?(?:i|we|you|one|people|guests?|visitors?|customers?)\s+pay|(?:i|we|you|one|people)\s+pay\s+(?:by|with|in)|ways? to pay|how to pay)(?!\p{L})(?!\s+(?:less|more))/iu.test(part.text) && !/how (?:much|many)/i.test(part.text);
      if (means) { for (const [s] of stems) if (/^(?:payment|paid|pay|cash|card|coin|accept|cheque|check|invoic|contactless|transfer|platb|hotov|kart)$/.test(s)) add(s, s === 'pay' ? 1 : .85); t.imp = 1; }
      // "do I have to pay" is answered by what is free
      if (/^pa(?:y|id)$/.test(t.key) && !means && (part.yes || part.duty || part.kind === 'money') && B.some(b => KINDS.money(b.text.replace(/\d/g, '')) && /(?<!\p{L})free(?!\p{L})/i.test(b.text) || /(?<!\p{L})(?:(?:is|are|be|entry|admission|for|enter|entrance)\s+(?:\p{L}+\s+)?free|free (?:of charge|entry|admission|for|to))(?!\p{L})/iu.test(b.text)) && stems.has('free')) add('free', .8);
      const syn = means ? new Set() : synonyms(t.key === 'book' && t.role === 'verb' ? 'reserv' : t.key), fam = foreign ? [...abroad(t.word)].map(stem) : [], tv = model && !t.num && !t.id && !(t.name && !foreign) && vec(t.word);
      t.imp = tv ? Math.min(1.25, .45 + tv.w / 20) : 1;
      if (!means) for (const [s, info] of stems) {
        if (s === t.key) { add(s, 1); continue; }
        if (t.num || s.length < 3) continue;
        // unsupported answers "not supported", and never "supported"
        if (s.length > t.key.length && s.endsWith(t.key) && /^(?:un|in|im|non|dis)$/.test(s.slice(0, -t.key.length))) { if (part.neg) add(s, 1); continue; }
        // "what would be uploaded without sending anything": who uses both words means two things
        // wifi and Wi-Fi, the widest and wide
        if (/-/.test(t.key + s) && s.replace(/-/g, '') === t.key.replace(/-/g, '')) { add(s, 1); continue; }
        if (/\p{L}{3}est$/u.test(t.key) && s === stem(t.key.slice(0, -3) + 'e') && !/^(?:lat|near|inter|for|requ|hon|mod|harv|conqu|sugg|cont|prot|dig|inv|arr)est$/.test(t.key)) { add(s, .85); continue; }
        if (syn.has(s) && part.terms.some(x => x !== t && x.key === s && !x.soft)) continue;
        if (syn.has(s) && !(t.name && !foreign && t.id !== true)) { add(s, .8); continue; }
        // "museum" on the page of a stadtmuseum
        if (lang === 'de' && t.key.length > 4 && s.length > t.key.length + 2 && s.endsWith(t.key)) { add(s, .85); continue; }
        if (!(closed(t.key) && !foreign)) { const f = sameFamily(t.key, s, slavic); if (f) { add(s, f); continue; } }
        // identifiers shorten words: abbrev, param, max
        if (ix.inner.has(s) && s.length > 3 && t.key.length > s.length + 1 && t.key.startsWith(s) && !stems.has(t.key.slice(s.length)) && !stems.has(t.key.slice(s.length + 1))) { add(s, .8); continue; }
        if (fam.some(x => x === s || sameFamily(x, s, true))) { add(s, .88); continue; }
        if (!tv || /^\d/.test(s) || (closed(t.key) && (!foreign || closed(s)))) continue;
        const v = vec(info.sample); if (!v) continue; const c = cos(tv.v, v.v);
        if (c > (t.name ? .55 : .42)) add(s, foreign ? Math.min(.92, .28 + c) : c >= .66 && !t.key.startsWith(s) && !s.startsWith(t.key) ? .8 : Math.min(.69, .5 + (c - .42) * .8));
      }
    }
    // when it is open is told under "hours"
    if (t.key === 'open' && part.attr === 'hour' && stems.has('hour') && B.some(b => /(?<!\p{L})hours\W+(?:(?:are|run|from|today)\s+){0,2}\d/iu.test(b.text) || (b.kind === 'h' || b.label || b.head) && /(?<!\p{L})hours(?!\p{L})/iu.test(b.kind === 'h' || b.head ? b.text : b.label))) add('hour', .8);
    // twelve and 12
    { const w = !t.id && !t.qty && spelledAs(t.word), s = w && (/^\d/.test(w) ? w : stem(w)); if (s && stems.has(s)) add(s, 1); }
    // the page has the very word: its distant relatives only blur how rare it is
    if (!foreign && !t.id && stems.has(t.key) && t.near.get(t.key) === 1) { for (const [s, c] of t.near) if (c < .55) t.near.delete(s); df = Math.max(stems.get(t.key).df, ...[...t.near].map(([s, c]) => c >= .7 ? stems.get(s).df * c : 0)); }
    // a page that has the name only in its title is still about it
    if (!df && (t.name || t.id) && find(t, ix.wordSet(ix.title), ix.title.toLowerCase(), ix.title)) df = 1;
    // the product a whole page is about is not repeated in every paragraph
    if ((t.name || (t.id && /^\p{Lu}\p{L}+$/u.test(t.word))) && !t.num && !t.qty) { const body = B.filter(b => !b.edge && b.text.length > 40 && b.kind !== "pre"), n = body.filter(b => find(t, b.set, b.low, b.text) >= .9).length; t.wide = (n > 2 && n > body.length * .2) || (!!n && ix.site === t.key); }
    // "is the limit 6 MB?", "is it open on Tuesday?": what is asked may be wrong, and then the page says something else in its place
    if ((part.yes || part.yesno) && !df && !t.lit && (t.qty || t.num && part.terms.some(x => x !== t && !x.soft) || days(t.key)) && B.some(b => !b.edge && (t.qty ? b.text.match(QTY)?.some(q => unitIn(q) === unitIn(t.word)) : t.num ? /\d/.test(b.text) : (b.text.match(WORD) || []).some(w => days(stem(w)) === days(t.key))))) { t.asked = t.word; t.soft = true; t.num = t.qty = t.name = t.strict = false; }
    t.said = (t.id || t.qty || t.lit) ? df > 0 : [...t.near.values()].some(c => c >= .7);
    t.df = df; t.idf = Math.log(1 + (B.length + 1) / (df + .5)) / Math.log(2 + 2 * B.length);
    t.weight = t.w * (t.id ? 1.5 : t.qty ? 1.4 : t.imp || 1) * (.35 + t.idf);
  }
  // "certificate authority (CA)": from then on the page says CA
  for (const [ac, ws] of ix.short) { const own = ws.map(w => part.terms.find(t => !t.id && t.key === w)); if (own.every(Boolean)) for (const t of own) t.near.set(ac, .9); }
  part.foreign = foreign;
  part.total = part.terms.reduce((a, t) => a + (t.soft ? 0 : t.weight), 0) || part.terms.reduce((a, t) => a + t.weight, 0) || 1;
  // names, code and figures that are nowhere on the page: whatever the page says, it is not about them
  part.gone = part.terms.filter(t => !t.soft && !t.scene && !t.byKind && (t.strict || t.qty || t.lit || t.num || t.name || t.id) && !t.df && !(foreign && t.name && !model));
  return part;
}
const QTY = /\d[\d.,]*\s?(?:%|\p{Sc}|\p{L}{1,9})(?!\p{L})/gu, unitIn = q => q.replace(/[\d.,\s]+/g, '').toLowerCase().replace(/(.{3,})s$/, '$1');
const DAY = new Set('monday tuesday wednesday thursday friday saturday sunday pondělí úterý středa čtvrtek pátek sobota neděle'.split(' ').map(stem)), MONTH = new Set('january february march april may june july august september october november december leden únor březen duben květen červen červenec srpen září říjen listopad prosinec'.split(' ').map(stem)), days = k => DAY.has(k) ? 'day' : MONTH.has(k) ? 'month' : '';
const hasCaps = (raw, w) => new RegExp(`(?<![\\p{L}\\p{N}_])${w}(?:s|['’]s)?(?![\\p{L}\\p{N}_])`, 'u').test(raw);
// a noun of contracts that pages like to put as an act: a refund is money "paid back", a cancellation is to "end the plan"
const BACK = /(?<!\p{L})(?:pa(?:y|ys|id)|giv(?:e|es|en)|gave|get|gets|got|hand(?:s|ed)?|send|sent|return(?:s|ed)?|claim(?:ed)?)\s+(?:(?!back)\p{L}+\s+){0,3}back(?!\p{L})|(?<!\p{L})(?:reimburs\p{L}*|money[- ]back|credited|vr[aá](?:tí|cen\p{L}*|cím\p{L}*))(?!\p{L})/iu, STOPS = /(?<!\p{L})(?:call(?:s|ed|ing)? off|back(?:s|ed|ing)? out|(?:can|cannot|can't|could)\s+no longer (?:come|attend|travel|make it)|(?:cannot|can['’]t) (?:come|attend|travel|make it))(?!\p{L})|(?<!\p{L})(?:end|ends|ending|stop|stops|leave|quit|terminat\p{L}*|call(?:ed)? off|close|give up)\s+(?:(?:the|their|your|my|its|a|an|his|her|this|any)\s+)?(?:\p{L}+\s+)?(?:plans?|subscriptions?|memberships?|contracts?|bookings?|orders?|accounts?|agreements?|policy|lease|at any time|any ?time|whenever)(?!\p{L})/iu;
// and other things a page tells with words of another kind than the question has: an act as its noun ("departures" for "leaves"), a rank
// or a state as a phrase ("final" for "last", "without a connection" for "offline"). a word of the question that is met like this counts as
// met, and all its other words still have to be there: the last ferry is not told by a bus that goes for the last time
const OTHERWISE = [
  ['last', /(?<!\p{L})(?:final|closing)(?!\p{L})/iu], ['first', /(?<!\p{L})(?:opening|earliest|initial)(?!\p{L})/iu], ['leave leaves depart departs', /(?<!\p{L})(?:departures?|sailings?|crossings?|sets? off|goes at)(?!\p{L})/iu], ['arrive arrives', /(?<!\p{L})(?:arrivals?|gets? in at|pulls? in)(?!\p{L})/iu],
  ['pick pickup', /(?<!\p{L})(?:collect(?:s|ed|ing|ions?)?|picked up|pick-?ups?)(?!\p{L})/iu], ['collect collection', /(?<!\p{L})(?:pick(?:s|ed|ing)?[ -]?ups?|fetch(?:ed)?)(?!\p{L})/iu], ['drop', /(?<!\p{L})(?:drop(?:ped)?[ -]?offs?|hand(?:ed)? in|deposit(?:ed)?)(?!\p{L})/iu],
  ['return returned returning', /(?<!\p{L})(?:hand|giv|bring|brought|tak|send|sent|gave|taken)(?:s|es|e|ed|en|ing)?\s+(?:(?!back)\p{L}+\s+){0,2}back(?!\p{L})/iu], ['unused', /(?<!\p{L})(?:never|not)\s+(?:(?:been|yet)\s+)?used(?!\p{L})/iu],
  ['offline', /(?<!\p{L})(?:without|no|not need|needs? no)\s+(?:an?\s+|any\s+|the\s+)?(?:(?:internet|network|web|data|online)\s+)?(?:connection|internet|network|signal)(?!\p{L})/iu], ['online', /(?<!\p{L})(?:over the (?:internet|web)|on (?:the|our) web(?:site)?)(?!\p{L})/iu],
  ['free', /(?<!\p{L})(?:costs? nothing|free of charge|no (?:extra )?charge|at no cost|for nothing|without charge|zdarma)(?!\p{L})/iu], ['wifi wi-fi', /(?<!\p{L})(?:wireless(?: internet)?|wlan)(?!\p{L})/iu],
  ['child children kid kids', /(?<!\p{L})(?:under[- ](?:\d+s?|(?:three|four|five|six|seven|eight|ten|twelve|fifteen|sixteen|eighteen)s?)|minors?|youngsters|little ones)(?!\p{L})/iu], ['park parking', /(?<!\p{L})(?:leave|put)\s+(?:(?:your|their|the|a)\s+)?(?:cars?|vehicles?)(?!\p{L})/iu]];
const TOLD = Object.assign(Object.create(null), Object.fromEntries([...['refund', 'refunds', 'refunded', 'reimbursement', 'reimbursed'].map(w => [stem(w), BACK]), ...['cancel', 'cancellation', 'cancelled', 'cancelling'].map(w => [stem(w), STOPS]), ...OTHERWISE.flatMap(([w, re]) => w.split(' ').map(x => [stem(x), re]))]));
export function find(t, set, low, raw = low) {
  if (t.caps && !hasCaps(raw, t.word)) return t.alias && low.includes(t.alias) ? 1 : near(t, set, low) * .5;
  // -p is not -P
  if (t.cased) return hasId(raw, t.word) ? 1 : 0;
  const m = near(t, set, low); return m < .9 && (t.unit?.test(raw) || t.bound?.test(low)) ? .9 : m < .8 && TOLD[t.key]?.test(low) ? .8 : m;
}
function near(t, set, low) {
  if (t.qty) { const flat = low.replace(/(\d)[\s\u00a0\u202f]+(?=[\p{L}%])/gu, '$1'); let i = flat.indexOf(t.key); while (i >= 0) { if (!/[\d.,]/.test(flat[i - 1] || ' ') && !/[\p{L}\p{N}]/u.test(flat[i + t.key.length] || ' ')) return 1; i = flat.indexOf(t.key, i + 1); } return 0; }
  if (t.lit) return ['\'', '"', '‘', '“', '`'].some((q, i) => low.includes(q + t.key + ['\'', '"', '’', '”', '`'][i])) || low.split(/[\s|]+/).includes(t.key) ? 1 : 0;
  if (t.id && (hasId(low, t.key) || (t.alias && low.includes(t.alias)))) return 1;
  if (t.id && t.strict) return 0;
  if (set.has(t.key)) return 1;
  let m = 0; if (t.near.size < set.size) { for (const [s, c] of t.near) if (c > m && set.has(s)) m = c; } else for (const s of set) { const c = t.near.get(s); if (c > m) m = c; }
  return m;
}
export const matcher = (ix, part) => text => { const set = ix.wordSet(text), low = text.toLowerCase(); return part.terms.map(t => find(t, set, low, text)); };
// "what fee for boats over 12 m": 12 came with the question and is not the answer
// "no longer opens at 7": from the words that say so to the end of the clause, nothing is a figure that holds today
const OVER = new RegExp(LAPSED.source + '.*?(?=\\s+(?:but|and now)\\s|[,;)]|[.!?](?:\\s|$)|\\n|$)', 'giu');
// "in one region" does not count regions, unless the question is how few or how many there may be
const fresh = (part, text) => { if (!part.past && LAPSED.test(text)) text = text.replace(OVER, ' '); if (part.nums) text = text.replace(part.nums, ' '); return part.count && !part.most && !part.cap ? text.replace(/(?<!\p{L})(?:one|a single)(?!\p{L})(?=\s+\p{L})(?<!\b(?:only|just|exactly|is|are|has|have|was|were|there['’]s) (?:one|a single))/giu, ' ') : text; };
// "hold it for six seconds" tells how long, never how often
const LASTS = /(?<!\p{L})(?:for|takes?|lasts?|po dobu|trvá)\s+(?:(?:about|around|at least|up to|another|the first|asi|zhruba)\s+)?(?:[\d.,–-]+|\p{L}+)\s+(?:to\s+\S+\s+)?(?:seconds?|minutes?|hours?|days?|weeks?|months?|years?|sekund\p{L}*|minut\p{L}*|hodin\p{L}*|dn[íůy]|týdn\p{L}*|měsíc\p{L}*|let|rok\p{L}*)(?!\p{L})/giu;
// "how big is it" is not told by the hour at which it opens
const HOURS = /(?<![\d.,])\d{1,2}(?:[:.]\d\d(?!\d)(?:\s?(?:am|pm))?|\s?(?:am|pm|uhr|h)(?!\p{L}))/giu;
export const isKind = (part, text) => !part.kind || (text = fresh(part, text), part.kind === 'number' && !part.count && /(?<!\p{L})how (?:big|large|small|fast|wide|tall|heavy)(?!\p{L})/iu.test(part.text || '') && (text = text.replace(HOURS, ' ')), part.kind === 'either' && part.of[0] === 'often' && (text = text.replace(LASTS, ' ')), part.paid && !KINDS.currency(text) ? false : part.year && part.kind === 'date' && !/(?<![\d.])(?:1\d|20)\d\d(?!\d|\.\d)|century|stolet/i.test(text) ? false : (part.kind === 'either' ? part.of.some(k => KINDS[k](text)) : KINDS[part.kind](text)) || ((part.kind === 'version' || part.of?.includes('version')) && part.terms.some(t => (t.name || t.id) && !t.num && new RegExp(`(?<![\\p{L}\\p{N}])${t.word.replace(/[^\p{L}\p{N}]/gu, '.')}\\s+v?\\d`, 'iu').test(text))));
// "what does the volume filter do": is the thing beside the name, and are the words in the same order
export function phrase(part, text) { if (!part.pairs.length) return 0; const w = (text.match(WORD) || []).map(stem); let n = 0; for (const [a, b] of part.pairs) for (let i = 0; i < w.length - 1; i++) if (w[i] === a && (w[i + 1] === b || w[i + 2] === b)) { n++; break; } return n / part.pairs.length; }

// "how many" asks for a number that counts the thing: "2 size charts", "8 parallel attention layers", "heads: 8",
// and with "can" or "maximum" also "columns ... (up to 32". "in three different ways" counts ways, not heads
// a statement that gives a figure of the same measure as the one a question guesses at: 200 MB asked, 100 MB said
export const rival = (part, text) => part.terms.some(t => t.asked && unitIn(t.asked) && text.match(QTY)?.some(q => unitIn(q) === unitIn(t.asked)));
export function tied(part, text) {
  const w = text.match(/[\p{L}\p{N}.,'’]+|[:=|()]/gu) || [], asked = part.terms.some(t => t.want) ? part.terms.filter(t => t.want) : part.terms.filter(t => !t.soft && !t.light), is = x => { const s = stem((x || '').replace(/[.,]+$/, '')); return asked.some(t => (t.near.get(s) || 0) >= .75); };
  if (part.count && asked.some(t => countsHeads(t.key, text))) return true;
  // "as much as twice the size of the file"
  if (part.count && /\b(?:twice|double|half|triple|\d+ times|dvojnásob\p{L}*|polovin\p{L}*)\b/iu.test(text) && w.some(is)) return true;
  // a default is told by the word default, or by the way it is set
  if (part.terms.some(t => t.key === 'default') && /\b(?:defaults?|výchozí\p{L}*)\b(?:[^\p{L}\p{N}]+[\p{L}]+){0,4}[^\p{L}\p{N}]+\d|\d\p{L}*\W+(?:\p{L}+\W+)?(?:by )?default|\w=\d/iu.test(text)) return true;
  for (let i = 0; i < w.length; i++) if (KINDS.number(fresh(part, w[i])) && KINDS.number(w.slice(Math.max(0, i - 2), i + 3).join(' '))) {
    for (let j = i + 1; j <= i + 4 && w[j] && !/^[:=|()]$/.test(w[j]); j++) if (is(w[j])) return true;
    const noun = (w[i + 1] || '').length > 3 && /\p{Ll}s$/u.test(w[i + 1]) || /\p{Ll}{3,}s$/u.test(w[i + 2] || '') && /^\p{Ll}+$/u.test(w[i + 1] || '');
    if (!noun && [1, 2, 3].some(d => is(w[i - d]) && w.slice(i - d + 1, i).every(x => /^(?:[:=|(,]|is|are|was|were|of|at|to|up|by|be|about|approximately|equals?|maximum|max|limit|limited|je|jsou|až|činí)$/i.test(x)))) return true;
    if (part.most && /^(?:to|most|than|maximum|max|limit|of|is|maximálně|nejvýše)$/i.test(w[i - 1] || '') && w.slice(Math.max(0, i - 12), i).some(is)) return true;
  }
  return false;
}

// the name an entry goes by: "max_connections (integer)", "--delete", "fs.mkdir(path)"
export const entry = (text, cased) => (cased ? text : text.toLowerCase()).replace(/^[^\p{L}\p{N}-]+/u, '').split(/[\s,=:([]/)[0];
// a first, cheap pass over all blocks. the judge in evidence.js only looks at the best of these.
export function shortlist(ix, part, size = 48) {
  const { B } = ix, { terms } = part, match = matcher(ix, part), memo = new Map(), m = text => { let r = memo.get(text); if (!r) memo.set(text, r = match(text)); return r; };
  const title = m(ix.title), own = B.map(b => terms.map(t => find(t, b.set, b.low, b.text))), none = terms.map(() => 0);
  part.own = own; part.inTitle = title; part.match = m;
  // "which algorithm limits traffic": when the page calls something in that very context an algorithm, the word counts after all
  terms.forEach((t, k) => { if (t.opt !== 'sort') return; const rest = terms.map((x, j) => j).filter(j => j !== k && !terms[j].soft && !terms[j].light && !terms[j].opt && title[j] < .8), all = rest.reduce((a, j) => a + terms[j].weight, 0); if (rest.length > 1 && B.some((b, i) => b.kind !== 'h' && b.text.length < 900 && own[i][k] >= .8 && rest.reduce((a, j) => a + (own[i][j] >= .7 ? terms[j].weight : 0), 0) >= all * .6)) t.opt = ''; });
  // things the question names that have an entry of their own on this page
  // "rmtree" on a page whose entries are called shutil.rmtree(path)
  for (const t of terms) if (!t.id && (!t.soft || t.topic) && !t.num && t.word.length > 3 && B.some(b => (b.kind === 'dt' || b.kind === 'h') && b.text.length < 260 && new RegExp(`(?:^|[\\s.:])${t.word.replace(/[^\p{L}\p{N}_]/gu, '')}(?:<[^(]*>)?\\(`).test(b.text))) t.member = t.word.toLowerCase();
  part.entries = new Set(terms.filter(t => t.id && t.strict && !t.soft && B.some(b => (b.kind === 'dt' || b.kind === 'h') && !b.edge && entry(b.text, t.cased) === (t.cased ? t.word : t.key))).map(t => t.key));
  const scored = [];
  B.forEach((b, i) => {
    if (b.head || b.beside || (b.kind === 'h' && !(part.kind && /\d/.test(b.text) && isKind(part, b.text)))) return;
    const inside = part.kind && b.path.length && /\d/.test(b.path.at(-1)) && isKind(part, b.path.at(-1));
    const near = b.path.length ? m(b.path.at(-1)) : none, up = b.path.length > 1 ? m(b.path.slice(0, -1).join('\n')) : none, label = b.label ? m(b.label) : none;
    const same = j => B[j] && B[j].under === b.under, short = b.text.length < 60, a = same(i - 1) ? own[i - 1] : none, a2 = same(i - 2) ? own[i - 2] : none, z = same(i + 1) ? own[i + 1] : none;
    let s = 0, local = 0;
    terms.forEach((t, k) => { const here = Math.max(own[i][k], label[k] * .95), c = Math.max(here, near[k] * .9, up[k] * .75, title[k] * .75, a[k] * (short ? .85 : .7), a2[k] * (short ? .75 : .5), z[k] * .6); s += t.weight * c; local += t.weight * Math.max(here, near[k] * .7); });
    if (!local) return;
    s = (s * .65 + local * .35) / part.total;
    // the first line under a heading or term that names the thing says what it is
    const over = B[i - 1]; if (over && (over.kind === 'h' || over.kind === 'dt' || over.asks) && terms.some((t, k) => !t.soft && Math.max(near[k], label[k]) >= .8)) s *= 1.15;
    if (terms.some(t => t.id && t.strict) && b.kind !== 'tr') { const w = entry(b.text); if (terms.some(t => t.id && t.strict && t.key === w)) s *= 1.3; }
    if (part.kind) s *= isKind(part, b.text) || inside ? 1.3 : part.strict ? .7 : .9;
    // a row that goes by the very name asked about
    if (b.cells) { const w = (b.cells.find(Boolean) || '').match(WORD) || [], mine = w.filter(x => !/^(?:the|and|for|with|of|to|in|on|an?)$/i.test(x)); if (mine.length && mine.length < 7 && mine.every(x => m(x).some((h, k) => h >= .8 && !terms[k].soft))) s *= 1.35; }
    if (b.edge) s *= .7; if (b.link > .8) s *= b.text.length < 200 ? .7 : .4; if (b.kind === 'pre' && !b.prose && !part.how) s *= .85;
    s /= 1 + .06 * Math.max(0, Math.log(b.text.length / 900));
    b.quick = s; scored.push([s, i]);
  });
  return scored.sort((x, y) => y[0] - x[0] || x[1] - y[1]).slice(0, size).map(x => x[1]);
}
