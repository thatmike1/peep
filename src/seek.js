// finds where a page says what a question asks. every statement of the page is measured the same way, by what it, its heading, its label
// and its neighbours share with the question and by whether it holds the kind of thing that was asked for. how much each of these counts
// was fitted to questions with known answers (WEIGHTS in learned.js), and is no rule about any page. local arithmetic, no model
import { costIn, stem, synonyms, abroad, sameFamily, sentences, KINDS, IRREGULAR } from './lex.js';
import { concepts, written } from './concepts.js';
import { TONGUES, tongueOf, kindIn } from './tongues.js';

// one way of cutting text into words, for the page and for the question. "8.5", "--no-verify", "-C" and "move_and_slide" are words, the
// longer ones are also the words they are made of, and a script without spaces is read in pairs of signs
const TOKEN = /(?<![\p{L}\p{N}_-])--?[A-Za-z][\w-]*|(?<![\p{L}\p{N}])[vV]\d+(?:\.\d+)+(?![\p{L}\p{N}])|\d+(?:[.,:]\d+)+|[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}ー]+|[\p{L}\p{N}]+(?:[_'’][\p{L}\p{N}]+)*(?:(?<=(?<![\p{L}\p{N}])\p{L})(?:#(?![\p{L}\p{N}])|\+\+))?/gu;
const PLAIN = /^[a-z]+$/, SIGNS = /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}ー]/u, kept = new Map();
function cut(w) {
  if (SIGNS.test(w)) { const c = [...w]; return c.length < 3 ? [w] : c.slice(1).map((x, i) => c[i] + x); }
  if (w[0] === '-') return w.length === 2 ? [w] : [w.toLowerCase(), ...w.toLowerCase().split(/-+/).filter(x => x.length > 1).map(stem)];
  const glued = /^(\d+)(\p{L}{1,4})$/u.exec(w); if (glued) return [w.toLowerCase(), glued[1], stem(glued[2])];
  // "v5" is version 5 and "Q3" the third quarter. a V8 in capitals may be an engine
  const short = /^(?:v(\d+(?:\.\d+)*)|V(\d+(?:\.\d+)+)|Q([1-4]))$/.exec(w); if (short) return [w.toLowerCase(), short[3] ? 'quarter' : 'version', short[1] || short[2] || short[3]];
  if (/^\d/.test(w)) return [/^\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(w) ? w.replace(/,/g, '') : w];
  if (PLAIN.test(w)) return [stem(w)];
  const inner = /_|\p{Ll}\p{Lu}|\p{L}\d|\d\p{L}/u.test(w) ? w.split(/_|(?<=\p{Ll})(?=\p{Lu})|(?<=\p{L})(?=\d)|(?<=\d)(?=\p{L})/u).filter(x => x.length > 1 || /\d/.test(x)) : []; return [stem(w), ...(inner.length > 1 ? inner.map(stem) : [])];
}
export function wordsOf(text) { const out = []; for (const w of text.match(TOKEN) || []) { let r = kept.get(w); if (!r) { if (kept.size > 60000) kept.clear(); kept.set(w, r = cut(w)); } for (const x of r) out.push(x); } return out; }

// words that hold a question together and say nothing of what it is about
const SMALL = new Set(('a an the of to in on at by for from between with and or not no is are was were be been being do does did done has have had having will would can could should may might must shall it its itself this that these those there here their theirs them they themselves i me my mine we us our you your yours he she his her him as if than then so but about into onto until till while when where which what who whom whose why how many much any some one ones ever still just also only really please tell say says said get got gets getting im ive id ill dont doesnt didnt isnt arent wasnt cant couldnt wont am such too very thing things way ways page site website exactly actually anyone someone something anything everything whats whos theres hows wheres lets per ' +
  'a i o u v ve z ze s se si k ke na do za po od pro při je jsou byl byla bylo být to ten ta ty kdy kde kdo co jak jaký jaká jaké jakou jakých jakým který která které kterou kolik proč má mají můžu můžete může lze').split(' '));
const REFS = /^(?:references?|citations?|notes|footnotes|bibliography|sources|works cited|further reading|external links|see also|literatura|odkazy|poznámky|reference|einzelnachweise|weblinks|références|liens externes|referencias|enlaces externos|脚注|出典|外部リンク|related (?:articles|pages|posts|reading))\W*$/i;

// what kind of thing would settle it, in the words of the question alone
const ASKS = [
  ['email', /\be-?mail address\b|\bwh(?:at|ich)(?: is| are)?(?: the| their| your)?(?: \w+)? e-?mail\W*$|\bwhich e-?mail\b|\be-?mail (?:do|can|should) i\b/], ['phone', /\b(?:tele)?phone number\b|\bwh(?:at|ich) number (?:do|can|should) i (?:call|ring|dial)\b|\bphone\W*$/], ['percent', /\bpercent(?:age)?\b|\bwhat (?:share|proportion|fraction)\b/], ['temperature', /\bhow (?:hot|cold|warm)\b|\btemperature\b/], ['country', /\b(?:what|which) (?:country|countries|nation)\b/], ['colour', /\b(?:what|which) colou?rs?\b/], ['license', /\b(?:what|which) licen[cs]e\b|\blicen[cs]ed under\b/], ['bytes', /\bhow (?:much|many) (?:storage|disk space|memory|ram|gigabytes|megabytes|terabytes)\b|\bwhat.{0,40}\b(?:file|download|database|storage|memory|cache|upload) size\b|\bhow (?:big|large) (?:can|may|is) (?:a|the|an) (?:file|database|download|image|upload)\b/],
  ['money', /\b(?:is|are|was) (?:it|this|that|they|the \w+|\w+) (?:really |still |completely )?free\W*$|\bfor free\b|\bfree of charge\b|\bhow (?:much|expensive)\b.*\b(?:cost|pay|charge|price|fee|owe)|\b(?:price|cost|fee|fare|charge|surcharge)s?\b|how much (?:is|are|do i|would i|does|more|less|extra|cheaper)\b|\bkolik (?:stojí|zaplatím|se platí)|\bcena\b/],
  ['duration', /\bhow (?:long|far apart|soon|quickly)\b|how many (?:days|hours|weeks|months|minutes|years|seconds)|jak dlouho/], ['often', /\bhow often\b/],
  ['date', /\b(?:what|which) (?:year|date|day|month)\b|\b(?:date|day|year) of\b|\bthe \w+ (?:date|day|year)\W*$|\bwhen (?:did|was|were|is|does|do|will)\b|^(?:until|since|from|by) when\b|\band when\b|^(?:od |do )?kdy\b/], ['time', /\bwhat time\b|\bhow late\b|open(?:ing)? (?:hours|and close)/],
  ['weight', /\bhow (?:heavy|much .* weigh)|\bweigh/], ['length', /\bhow (?:tall|high|deep|wide|far)\b|jak vysok/], ['age', /\bhow old\b/], ['version', /\b(?:which|what|from which|since which) .*\bversions?\b|\bk[tj]er\S+ verz/],
  ['number', /\bhow (?:many|much|big|large|small|strong)\b|\bkolik\b|\bmaximum|\bminimum|\blimit\b|what number/], ['reason', /^why\b|\bwhy\b|^proč/]];
export function kindOf(q) { const t = tongueOf(q), low = q.toLowerCase(); if (TONGUES[t]) { const k = kindIn(t, q); return KINDS[k.kind] ? k.kind : k.of?.[0] || null; } if (/\bhow much (?:do|does|did|will|would|can|may|must|should)\b.*\bweigh/.test(low)) return 'weight'; return costIn(low) || ASKS.find(([, re]) => re.test(low))?.[0] || null; }

// the word that names the kind of thing itself: "the date of the second draft" is answered by a day, and need not say date
const NAMES = Object.fromEntries(Object.entries({ date: 'date day month year', money: 'price cost fee charge amount fare', duration: 'length duration time period', percent: 'percentage percent share proportion', temperature: 'temperature', country: 'country nation', colour: 'colour color', license: 'license licence', version: 'version', email: 'email address', phone: 'phone telephone number', number: 'number amount count', bytes: 'size', weight: 'weight', length: 'height length width depth', age: 'age', time: 'time hour' }).map(([k, v]) => [k, new Set(v.split(' ').map(stem))]));

export const namesKind = (kind, key) => !!NAMES[kind]?.has(key);
const memo = new WeakMap();
// a page of raw data is one line without a sentence in it. it falls apart where the data does: every object that is small enough stays whole, the plain values
// between them go together, and the pieces are the text as it was
export function records(t, most = 1200) {
  if (!/^\s*[[{]/.test(t) || !/[\]}]\s*$/.test(t)) return null; const out = [];
  const cut = (a, z) => {
    if (z - a <= most) { out.push(t.slice(a, z)); return; } let open = -1, depth = 0, text = false, from = a, plain = -1; const flush = to => { if (plain >= 0 && t.slice(plain, to).trim()) out.push(t.slice(plain, to)); plain = -1; };
    const piece = to => { if (/[[{]/.test(t.slice(from, to).replace(/"(?:[^"\\]|\\.)*"/g, ''))) { flush(from); if (open >= 0 && (from > a || to < z)) cut(from, to); else out.push(t.slice(from, to)); } else { if (plain < 0) plain = from; if (to - plain > most / 2) flush(to); } from = to; };
    let i = a; while (i < z && !/[[{]/.test(t[i])) { if (t[i] === '"') { for (i++; i < z && t[i] !== '"'; i++) if (t[i] === '\\') i++; } i++; } if (i >= z) { out.push(t.slice(a, z)); return; } open = i;
    for (i = open + 1; i < z; i++) { const c = t[i]; if (text) { if (c === '\\') i++; else if (c === '"') text = false; } else if (c === '"') text = true; else if (c === '{' || c === '[') depth++; else if (c === '}' || c === ']') depth--; else if (c === ',' && !depth) piece(i + 1); } piece(z); flush(z); };
  cut(0, t.length); return out.length > 2 ? out : null;
}
export function indexOf(doc) {
  if (memo.has(doc)) return memo.get(doc);
  const B = doc.blocks, S = [], posts = new Map(), bags = new Map(), byBlock = [], refs = new Set(), table = new Map();
  // the heading each block stands under, the way unit.js reads it
  const from = Math.max(0, B.findIndex(b => b.home !== undefined)); let last = -1; B.forEach((b, i) => { if (b.kind === 'h') last = i; b.up = b.home === undefined || b.home < 0 ? -1 : b.home + from; b.under = b.kind === 'h' || b.home === undefined ? last : b.up; });
  const bag = i => { let b = bags.get(i); if (!b) bags.set(i, b = new Set(wordsOf(B[i].text))); return b; };
  B.forEach((b, i) => {
    if (b.kind === 'h' && REFS.test(b.text) || refs.has(b.up)) refs.add(i); if (b.table !== undefined && b.head && !table.has(b.table)) table.set(b.table, i);
    if (b.kind === 'button' || b.kind === 'option' || !b.text) return;
    const list = b.cells || b.kind === 'h' || b.kind === 'pre' || b.text.length < 140 ? [b.text] : b.text.length > 2000 && records(b.text) || sentences(b.text), mine = byBlock[i] = [];
    list.forEach((text, k) => { const w = wordsOf(text); if (!w.length) return; const n = S.length, at = new Map(); w.forEach((x, j) => { if (!at.has(x)) { at.set(x, j); let p = posts.get(x); if (!p) posts.set(x, p = []); p.push(n); } }); mine.push(n); S.push({ n, i, k, of: list.length, text, size: w.length, at, ref: refs.has(i) || /^\s*[\^↑]/.test(b.text), nav: !!b.edge && !b.aside || b.link > .9 && b.text.length < 120 }); });
  });
  // a page that is read without some of its lines is no smaller page for that
  const ix = { doc, B, S, posts, N: Math.max(S.length, doc.full || 0) || 1, bag, table, byBlock, title: new Set(wordsOf(doc.title || '')), tongue: '' };
  memo.set(doc, ix); return ix;
}
const count = (ix, x) => ix.posts.get(x)?.length || 0;
// two words of one family in a language without a word list: the same beginning and a short ending
function akin(a, b) { if (a === b) return 1; const n = Math.min(a.length, b.length); if (n < 4) return 0; let k = 0; while (k < n && a[k] === b[k]) k++; return k >= Math.max(4, n - 3) && Math.max(a.length, b.length) - k < 4 ? .75 : 0; }
// one letter too many, too few, wrong or swapped, in a word the page does not have
function slip(a, b) { if (Math.abs(a.length - b.length) > 1 || a.length < 5 || b.length < 4 || a[0] !== b[0] || /\d/.test(b)) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; let j = 0; while (j < Math.min(a.length, b.length) - i && a.at(-1 - j) === b.at(-1 - j)) j++; const x = a.length - i - j, y = b.length - i - j; return x < 2 && y < 2 && x + y > 0 && Math.min(a.length, b.length) > 4 || x === 2 && y === 2 && a[i] === b[i + 1] && a[i + 1] === b[i]; }
export function termsOf(ix, q) {
  const out = [], seen = new Set(), tongue = tongueOf(q), czech = /[ěščřžýáíéůúťďň]/i.test(q) && !tongue, small = TONGUES[tongue]?.small, foreign = !!tongue || czech;
  // "Free and Pro", "US law", "when is May Day": a small word with a capital inside a question is somebody's name
  const plainly = (q.match(/(?<!\p{L})\p{Ll}{2,}/gu) || []).length > 2, begins = /^\W*(\S+)/.exec(q)?.[1] || '', called = w => plainly && w.length > 1 && !/^I['’]/.test(w) && /^\p{Lu}/u.test(w) && !begins.startsWith(w);
  // "any more" asks whether it is still so, and is no amount
  q = q.replace(/(?<!\p{L})(?:any ?more|no longer|at all|as well|right now|in total|per se)(?!\p{L})/giu, ' ');
  // "how much salt goes in", "brauche ich einen Termin": these words ask, and no page repeats them
  q = q.replace(/(?<!\p{L})(?:goes? in(?:to)?(?: (?:it|them|this))?(?=\W*$)|brauch(?:e|en|t)(?= (?:ich|man|wir|du|sie|ihr|es)(?!\p{L}))|potřebuj(?:i|u|eš|e|eme|ete|í|ou)|je potřeba|avez-vous besoin|(?:ai|a-t-on|faut)-(?:je|il)|necesito|hace falta|(?<=(?:^|[^\p{L}])wie )(?:hoch|teuer|groß|viel|lang[e]?)(?= (?:ist|sind|war|wird)(?!\p{L})))(?!\p{L})/giu, ' ').replace(/(?<!\p{L})(montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)(vormittag|nachmittag|mittag|abend|morgen)(s|e)?(?!\p{L})/giu, '$1 $2');
  // a short form the page does not use is read as what it stands for. in czech "v 10 letech" is no version
  q = q.replace(/(?<![\p{L}\p{N}])(?:v(?:er)?\.? ?(\d+(?:\.\d+)*)|q([1-4]))(?![\p{L}\p{N}])/giu, (all, v, k) => count(ix, all.toLowerCase()) || czech && /^v\s/i.test(all) ? all : v ? `version ${v}` : `quarter ${k}`);
  q = q.replace(/(?<!\p{L})(first|1st|second|2nd|third|3rd|fourth|4th) quarter(?!\p{L})/giu, (_, w) => `quarter ${{ f: 1, 1: 1, s: 2, 2: 2, t: 3, 3: 3, 4: 4 }[/^fo/i.test(w) ? 4 : w[0].toLowerCase()]}`);
  for (const raw of q.replace(/(?<!\p{L})(?:l|d|qu|j|n|s|m|c|t|jusqu)['’](?=\p{L})/giu, foreign ? ' ' : '$&').match(TOKEN) || []) {
    const low = raw.toLowerCase().replace(/['’]/g, ''); if ((small?.has(raw.toLowerCase()) || !tongue && SMALL.has(low)) && !called(raw) || raw.length === 1 && /[a-z]/.test(raw)) continue;
    const list = cut(raw), whole = list[0], signs = SIGNS.test(raw), letters = /^\p{L}+$/u.test(raw);
    for (const key of signs ? list : [whole]) {
      if (seen.has(key)) continue; seen.add(key); const forms = new Map([[key, 1]]), add = (x, f) => { if (count(ix, x) && !(forms.get(x) >= f)) forms.set(x, f); }; for (const x of written(key)) add(x, .9);
      if (!signs && !/^[-\d]/.test(key)) {
        if (list.length > 1) for (const x of list.slice(1)) add(x, .45);
        for (const x of synonyms(key)) add(x, .7); for (const x of concepts(key)) add(x, .55); for (const x of abroad(raw)) add(stem(x), .8); if (IRREGULAR[low]) add(stem(IRREGULAR[low]), 1);
        for (const x of ix.posts.keys()) if (x !== key && x[0] === key[0] && !(forms.get(x) >= .9)) { const f = Math.max(sameFamily(key, x, czech), foreign ? akin(key, x) : 0); if (f) add(x, f); }
      } else if (/^\d+\.\d/.test(key)) for (const x of ix.posts.keys()) if (x.startsWith(key + '.') || key.startsWith(x + '.') && x.includes('.')) add(x, .6);
      if (!signs && letters && raw.length > 4 && forms.size === 1 && !count(ix, key)) for (const x of ix.posts.keys()) if (slip(key, x)) add(x, .75);
      const exact = [...forms].reduce((a, [x, f]) => a + (f >= .75 ? count(ix, x) : 0), 0), n = Math.min(exact || [...forms.keys()].reduce((a, x) => a + count(ix, x), 0), ix.N);
      out.push({ word: raw, key, forms, n, exact, idf: Math.min(6, Math.log(1 + (ix.N - n + .5) / (n + .5))), id: /^-|_|\d|\p{Ll}\p{Lu}/u.test(raw), name: /^\p{Lu}/u.test(raw) && !new RegExp(`^\\W*${raw.replace(/[^\p{L}\p{N}]/gu, '.')}`, 'u').test(q) });
    }
  }
  // "open or closed" wants one of the two. finding either of them is finding what was asked for
  const two = eitherOf(q); if (two && !foreign) { const [a, z] = two.map(w => out.find(t => t.word.toLowerCase() === w)); if (a && z && a !== z) { for (const [x, f] of z.forms) if (!(a.forms.get(x) >= f)) a.forms.set(x, f); a.either = [a.key, z.key]; a.word = two.join(' or '); a.n = Math.min(a.n + z.n, ix.N); a.exact += z.exact; a.idf = Math.max(a.idf, z.idf); out.splice(out.indexOf(z), 1); } }
  return out;
}
// the two things a question chooses between: "is it open or closed", and not "does it run on linux or windows", which asks about both
export function eitherOf(q) { const m = /^\W*(?:is|are|was|were|has|have|does|do|did|will|can|whether)\s(?:.*\s)?((?!(?:an?|the)\s)\S+)\s+(?:(?:an?|the)\s+)?([\p{L}-]+)\s+or\s+(?:an?\s+|the\s+)?([\p{L}-]+)\W*$/iu.exec(q); return m && !/^(?:on|in|for|with|at|by|to|of|from|as|via|under|over|per|like|than|into|any|more|less)$/i.test(m[1]) && !SMALL.has(m[3].toLowerCase()) ? [m[2].toLowerCase(), m[3].toLowerCase()] : null; }
// a question that only a name settles, and whether some lines hold one. a role is no name: "the author has declared" does not say who that is
const DEED = /^\W*(?:and |so )?(?:who|by whom)(?:['’]s)?\s+(?:(?:is|was|are|were)\s+(?:the |its |their |his |her |this |that )?(?:\p{L}+['’]?s? ){0,3}?(?:authors?|writers?|creators?|founders?|inventors?|maintainers?|ceo|directors?|editors?|designers?|architects?|composers?|translators?|photographers?|mayor|president|publisher)|(?:\p{L}+ly |first |has |have |had )?(?:wrote|written|created|founded|invented|designed|discovered|directed|composed|painted|developed|translated|edited|authored|came up with|maintains|leads|opened|reported|submitted|posted|asked|built|made|started|signed))(?!\p{L})/iu;
export const wantsName = q => DEED.test(q);
export function namesSomebody(text, q) {
  if (PERSON.test(text) || /\p{Lo}{2}/u.test(text) || /(?:^|\s)@\w|(?<!\p{L})by \p{Lu}|(?:^|\n)\W*by \S+\s*(?:$|\n)/iu.test(text) && !/(?<!\p{L})by (?:the|a|an|its|their) \p{Ll}/u.test(text)) return true; const known = new Set((q.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []));
  // "Author: Martin" names somebody, "State: Open" does not
  return [...text.matchAll(/(?<![\p{L}\p{N}])\p{Lu}[\p{L}\p{N}’'-]+/gu)].some(m => !(at => /(?:^|[.!?…]["”’)]?\s|\n)\W*$/u.test(at) || /[:|]\s*$/.test(at) && !/(?:author|by|from|name|\p{L}{3}(?:er|or))s?\W*$/iu.test(at))(text.slice(Math.max(0, m.index - 60), m.index)) && !SMALL.has(m[0].toLowerCase()) && !known.has(m[0].toLowerCase()) && !/^(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|(?:mon|tues|wednes|thurs|fri|satur|sun)day)$/i.test(m[0]));
}
// whether some lines give the kind of thing that was asked for. "Cost (FLOPs)" over a figure says itself what the cost is counted in
// the headings over a line, without the name of the page. a page whose name is no heading of its own has parts from the first one on
export const headsOf = (ix, i) => { ix.tops ||= new Set(ix.B.filter(b => b.kind === 'h' && b.level === 1).map(b => b.text)); return (ix.B[i].path || []).filter((h, k) => k || !ix.tops.has(h)); };
export const gives = (kind, text) => KINDS[kind](text) || kind === 'money' && /(?<!\p{L})(?:costs?|price)\s*[([]\s*\p{L}[^)\]]*[)\]]/iu.test(text) && /\d/.test(text);
const PERSON = /\p{Lu}[\p{Ll}’'-]+\s+(?:\p{Lu}\.?\s+)?(?:v[ao]n |de[rl]? |of )?\p{Lu}[\p{Ll}’'-]+|[A-Z][a-z]+\d*[A-Z_][A-Za-z]+/u;
export const FEATURES = ['own', 'block', 'head', 'upper', 'label', 'before', 'after', 'union', 'exact', 'rarest', 'pair', 'tight', 'kindHit', 'kindMiss', 'isHead', 'nav', 'ref', 'early', 'long', 'short', 'hidden', 'asks', 'pre', 'cell', 'dense', 'named', 'leads', 'defines', 'fresh', 'person', 'place', 'code', 'faq', 'topic', 'echo', 'first', 'kindHead', 'kindNear', 'said'];
export const degree = (t, has) => { let m = 0; for (const [x, f] of t.forms) if (f > m && has(x)) m = f; return m; };
const fresh = (s, asked) => { let n = 0; for (const x of s.at.keys()) if (x.length > 3 && !asked.has(x)) n++; return n; };
// skip: a heading kept out of sight, for questions that were made from headings
export function candidates(ix, q, { skip = -1, kind = kindOf(q) } = {}) {
  const { B, S } = ix, T = termsOf(ix, q); for (const t of T) if (kind && NAMES[kind]?.has(t.key)) t.kind = kind;
  const K = T.length, byKind = T.findIndex(t => t.kind), total = T.reduce((a, t) => a + t.idf, 0) || 1, rare = K ? Math.max(...T.map(t => t.idf)) : 0, out = [];
  // what the question wants besides a kind of figure: somebody, some place, what a thing is, something to type
  const low = q.toLowerCase(), who = /(?<!\p{L})(?:who|whom|whose|by whom|kdo|kým|wer|wem|wen|qui|quién|quien)(?!\p{L})|誰/u.test(low), where = /(?<!\p{L})(?:where|in which (?:country|city|town|place)|kde|wo|où|dónde|donde)(?!\p{L})/u.test(low), what = K <= 3 && /^\W*(?:what (?:is|are|does \S+ mean|do(?:es)? \S+ stand for)|co (?:je|to je|znamená)|was (?:ist|sind|bedeutet)|qu['’]est|qué (?:es|son))/u.test(low), type = /(?<!\p{L})(?:command|commands|flag|option|cli|terminal|install|pip|npm|syntax|run|příkaz|befehl|commande|comando)(?!\p{L})|^how (?:do|can|to|would)/u.test(low), asked = new Set(T.flatMap(t => [...t.forms.keys()])), whole = new Set(wordsOf(q)), heavy = T.map((t, k) => k).sort((a, b) => T[b].idf - T[a].idf)[0];
  if (!K && !kind && !who && !where) return { T, kind, total, out, thing: '' };
  // a statement that shares no word with the question may still be of the kind that was asked for: a size for "how big", a name for "who"
  const alone = t => kind && KINDS[kind](t) || who && PERSON.test(t) || where && KINDS.place(t);
  const zero = new Float32Array(K), own = new Map(), get = n => own.get(n) || zero; T.forEach((t, k) => { for (const [x, f] of t.forms) for (const n of ix.posts.get(x) || []) { let v = own.get(n); if (!v) own.set(n, v = new Float32Array(K)); if (f > v[k]) v[k] = f; } });
  const heads = new Map(), headed = h => { let v = heads.get(h); if (!v) heads.set(h, v = Float32Array.from(T, t => degree(t, x => ix.bag(h).has(x)))); return v; }, labels = new Map(), labelled = l => { let v = labels.get(l); if (!v) { const s = new Set(wordsOf(l)); labels.set(l, v = Float32Array.from(T, t => degree(t, x => s.has(x)))); } return v; };
  const echoes = new Map(), echo = h => { let v = echoes.get(h); if (v === undefined) { const w = new Set(wordsOf(B[h].text)); let n = 0; for (const x of w) if (whole.has(x)) n++; echoes.set(h, v = n / (w.size + whole.size - n || 1)); } return v; };
  const ups = new Map(), upper = h => { let v = ups.get(h); if (v) return v; v = new Float32Array(K); for (let u = h < 0 ? -1 : B[h].up, n = 0; u >= 0 && n < 5; u = B[u].up, n++) if (u !== skip) { const x = headed(u); for (let k = 0; k < K; k++) if (x[k] > v[k]) v[k] = x[k]; } ups.set(h, v); return v; };
  const sum = v => { let a = 0; for (let k = 0; k < K; k++) a += T[k].idf * v[k]; return a / total; }, title = Float32Array.from(T, t => degree(t, x => ix.title.has(x))), names = T.map((t, k) => t.name || t.id ? k : -1).filter(k => k >= 0);
  for (const s of S) {
    if (s.i === skip) continue; const b = B[s.i]; let o = get(s.n); if (byKind >= 0 && o[byKind] < .9 && KINDS[kind](s.text)) { o = o.slice(); o[byKind] = .9; } const h = b.up === skip ? -1 : b.up, near = h >= 0 ? headed(h) : zero, up = upper(b.up), L = b.label ? labelled(b.label) : b.cells ? labelled(b.cells[0]) : zero, blk = new Float32Array(K); for (const n of ix.byBlock[s.i]) { const v = get(n); for (let k = 0; k < K; k++) if (v[k] > blk[k]) blk[k] = v[k]; }
    const side = z => z && z.i !== skip && B[z.i].up === b.up ? get(z.n) : zero, P = side(S[s.n - 1]), X = side(S[s.n + 1]), top = b.cells && ix.table.has(b.table) ? labelled(B[ix.table.get(b.table)].text) : zero, uni = new Float32Array(K); for (let k = 0; k < K; k++) uni[k] = Math.max(o[k], blk[k] * .9, near[k] * .9, L[k] * .9, top[k] * .8, up[k] * .7, P[k] * .6, title[k] * .6); const cov = sum(uni); if (cov < .1 && (s.nav || s.ref || b.kind === 'h' || !alone(s.text))) continue;
    const at = []; let pair = 0; for (let k = 0; k < K; k++) if (o[k]) { let m = Infinity; for (const [x, f] of T[k].forms) { const p = s.at.get(x); if (p !== undefined && f >= o[k] - .3 && p < m) m = p; } at.push(m); if (k && o[k - 1] > .8 && o[k] > .8) { const d = m - at.at(-2); if (d > 0 && d < 5) pair++; } }
    const span = at.length > 1 ? Math.max(...at) - Math.min(...at) + 1 : 0, hit = o.reduce((a, x) => a + (x > .5), 0);
    out.push({ s, i: s.i, cov, own: o, uni, f: { own: sum(o), block: sum(blk), head: sum(near), upper: sum(up), label: Math.max(sum(L), sum(top)), before: sum(P), after: sum(X), union: cov, exact: sum(o.map(x => x >= .75 ? 1 : 0)), rarest: T.some((t, k) => t.idf >= rare - .01 && uni[k] >= .5) ? 1 : 0, pair: K > 1 ? pair / (K - 1) : 0, tight: span ? Math.min(1, at.length / span) : 0, kindHit: kind && KINDS[kind](s.text) ? 1 : 0, kindMiss: kind && !KINDS[kind](b.text) ? 1 : 0, isHead: b.kind === 'h' ? 1 : 0, nav: s.nav ? 1 : 0, ref: s.ref ? 1 : 0, early: 1 / (1 + Math.log2(1 + s.n / 12)), long: Math.max(0, Math.log2((s.size + 1) / 40)), short: s.size < 5 ? 1 : 0, hidden: b.hidden ? 1 : 0, asks: /[?？]\s*$/.test(s.text) ? 1 : 0, pre: b.kind === 'pre' ? 1 : 0, cell: b.cells ? 1 : 0, dense: hit / Math.sqrt(s.size), named: names.length ? names.filter(k => uni[k] >= .6).length / names.length : 0,
      leads: at.length ? 1 / (1 + Math.min(...at) / 3) : 0, defines: what && at.length && Math.min(...at) < 4 && /^.{0,80}?(?<!\p{L})(?:is|are|was|means?|refers? to|stands? for|denotes?|je|jsou|znamená|ist|sind|bedeutet|est|sont|es|son)(?!\p{L})|とは|は.*(?:です|である)/u.test(s.text) ? 1 : 0, fresh: Math.min(1, fresh(s, asked) / 8), person: who && PERSON.test(s.text) ? 1 : 0, place: where && KINDS.place(s.text) ? 1 : 0, code: type && (b.kind === 'pre' || /(?<![\p{L}\p{N}])--?[a-z]|[$>] \w|\w\(\)/u.test(s.text)) ? 1 : 0, faq: h >= 0 && /[?？]\s*$/.test(B[h].text) ? sum(near) : 0, topic: heavy === undefined ? 0 : Math.max(o[heavy], near[heavy] * .8, L[heavy] * .9), echo: h >= 0 ? echo(h) : 0, first: b.up >= 0 ? 1 / (s.i - b.up + s.k) : 0, said: s.size < 4 ? 0 : sum(o.map((x, k) => T[k].forms.size && x >= .9 ? 1 : 0)), kindHead: 0, kindNear: 0 } }); const f = out.at(-1).f; f.kindHead = f.kindHit * Math.max(f.head, f.label); f.kindNear = f.kindHit * f.own;
  }
  return { T, kind, total, out, thing: who ? 'person' : where ? 'place' : what ? 'defines' : type ? 'code' : '' };
}
