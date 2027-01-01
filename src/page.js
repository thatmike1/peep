import { priceCards } from './price-cards.js';
import { sameScope, shortHeading, uniqueTarget } from './context.js';
import { unprinted } from './lex.js';
import { spoken, NAMES } from './thread.js';
import { sheetOf, concealed, offstage, OUTSIDE } from './css.js';
import { otherwise } from './formats.js';
import { adapt } from './adapters/index.js';
import { MARK as SIGN, NOTICE, mender } from './sheet.js';
import { SCAN, reads } from './ocr.js';
// turns html, embedded data or pdf text into a flat list of blocks, each knowing its section.
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', mdash: '—', ndash: '–', hellip: '…', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', bdquo: '„', middot: '·', bull: '•', copy: '©', reg: '®', trade: '™', times: '×', para: '¶', larr: '←', rarr: '→', laquo: '«', raquo: '»', euro: '€', pound: '£', deg: '°', shy: '', zwnj: '', le: '≤', ge: '≥', ne: '≠', minus: '−', sbquo: '‚', lsaquo: '‹', rsaquo: '›', prime: '′', Prime: '″', dagger: '†', Dagger: '‡', permil: '‰', harr: '↔', uarr: '↑', darr: '↓', rArr: '⇒', infin: '∞', asymp: '≈', approx: '≈', equiv: '≡', radic: '√', sum: '∑', prod: '∏', part: '∂', int: '∫', isin: '∈', cap: '∩', cup: '∪', and: '∧', or: '∨', forall: '∀', exist: '∃', empty: '∅', check: '✓', cross: '✗', star: '☆', starf: '★', hearts: '♥', loz: '◊', ensp: ' ', emsp: ' ', thinsp: ' ', numsp: ' ', zwj: '', lrm: '', rlm: '', szlig: 'ß', aelig: 'æ', AElig: 'Æ', oelig: 'œ', OElig: 'Œ', oslash: 'ø', Oslash: 'Ø', eth: 'ð', ETH: 'Ð', thorn: 'þ', THORN: 'Þ', lstrok: 'ł', Lstrok: 'Ł', dstrok: 'đ', Dstrok: 'Đ', imath: 'ı', inodot: 'ı', fnof: 'ƒ', num: '#', dollar: '$', percnt: '%', lpar: '(', rpar: ')', lsqb: '[', rsqb: ']', lbrack: '[', rbrack: ']', lcub: '{', rcub: '}', lbrace: '{', rbrace: '}', ast: '*', plus: '+', comma: ',', period: '.', colon: ':', semi: ';', equals: '=', quest: '?', excl: '!', commat: '@', sol: '/', bsol: '\\', lowbar: '_', vert: '|', verbar: '|', grave: '`', Tab: ' ', NewLine: ' ', hyphen: '‐', dash: '‐', horbar: '―' };
['iexcl cent pound curren yen brvbar sect uml copy ordf laquo not shy reg macr deg plusmn sup2 sup3 acute micro para middot cedil sup1 ordm raquo frac14 frac12 frac34 iquest', 161, 'Alpha Beta Gamma Delta Epsilon Zeta Eta Theta Iota Kappa Lambda Mu Nu Xi Omicron Pi Rho - Sigma Tau Upsilon Phi Chi Psi Omega', 913, 'alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi omicron pi rho sigmaf sigma tau upsilon phi chi psi omega', 945].forEach((names, i, all) => { if (typeof names === 'string') names.split(' ').forEach((n, k) => { NAMED[n] ??= String.fromCharCode(all[i + 1] + k); }); });
// aacute, Scaron, uring: a letter and its mark
const MARK = { grave: '\u0300', acute: '\u0301', circ: '\u0302', tilde: '\u0303', macr: '\u0304', breve: '\u0306', dot: '\u0307', uml: '\u0308', ring: '\u030a', dblac: '\u030b', caron: '\u030c', cedil: '\u0327', ogon: '\u0328' };
const marked = n => { const m = /^([A-Za-z])(grave|acute|circ|tilde|macr|breve|dot|uml|ring|dblac|caron|cedil|ogon)$/.exec(n); const c = m && (m[1] + MARK[m[2]]).normalize('NFC'); return c?.length === 1 ? c : null; };
export const decode = s => s.includes('&') ? s.replace(/&(?:#(\d+)|#x([\da-f]+)|([a-z]+\d{0,2}));?/gi, (m, d, x, n) => {
  if (d || x) { const c = d ? +d : parseInt(x, 16); return c > 0 && c < 0x110000 ? String.fromCodePoint(c) : ''; }
  return NAMED[n] ?? marked(n) ?? NAMED[n.toLowerCase()] ?? m;
}) : s;
// a request to turn scripts on, or to get another browser. a price that somebody gives in such a place is a price
const PLEA = /(?=[^]*(?<!\p{L})(?:javascript|scripts?|scripting|cookies?|javascriptu?|skript\p{L}*)(?!\p{L}))(?=[^]*(?<!\p{L})(?:enabled?|activate|allow|turn(?:ed)? (?:it |them )?on|switch(?:ed)? (?:it |them )?on|requires?|needs?|disabled|turned off|please|povol\p{L}*|zapn\p{L}*|vyžad\p{L}*)(?!\p{L}))|browser[^.]{0,40}(?:not support|unsupported|out ?dated|too old)|(?:upgrade|update)[^.]{0,20}browser/iu;
const SKIP = new Set(['script', 'style', 'noscript', 'svg', 'iframe', 'select', 'object', 'canvas', 'math']);
const INLINE = new Set(['a', 'abbr', 'b', 'bdi', 'cite', 'code', 'data', 'del', 'dfn', 'em', 'font', 'i', 'ins', 'kbd', 'label', 'mark', 'q', 's', 'samp', 'small', 'span', 'strong', 'sub', 'sup', 'time', 'tt', 'u', 'var', 'wbr', 'faceplate-number', 'faceplate-timeago', 'img', 'input']);
const CONTROL = /<(?:select|textarea|input(?![^>]*\stype\s*=\s*["']?(?:hidden|checkbox|radio|submit|button|reset|image)))\b/i;
// what sort of a field it is, told from the tag that opens it
const controlOf = tag => { const t = /^<(\w+)/.exec(tag)[1].toLowerCase(), type = /\stype\s*=\s*["']?([\w-]+)/i.exec(tag)?.[1].toLowerCase(); return t === 'select' ? 'select' : t === 'textarea' || !type || /^(?:text|email|tel|url|password|search)$/.test(type) ? 'text' : /^(?:date|datetime-local|month|week|time)$/.test(type) ? 'date' : type; };
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr', 'path', 'use']);
const EDGE = new Set(['nav', 'footer', 'aside', 'menu', 'dialog', 'form', 'button']);
// a heading counts until the box it stands in is closed, so a sidebar title never names the text after it.
// a section that ends with its heading was only the wrapping of that heading
const BOX = new Set(['nav', 'footer', 'aside', 'menu', 'dialog', 'form', 'template', 'article', 'section', 'details', 'fieldset']);
// a menu, a search field or the foot of the page, said by its role and not by its tag. inside the text itself the role is also given to
// what belongs to it, such as a note that leads to another article
const ROLE = /\srole\s*=\s*["']?(?:navigation|menubar|menu|search|contentinfo|toolbar)\b/i;
const STRUCK = /\ue000[^\ue001]*\ue001/g;
const dense = s => s.replace(/\s+/g, '').length;
const tidy = s => decode(s).replace(/[\s\u00ad\u200b]+/g, ' ').replace(/ ([,.;:!?)])(?=\s|$)/g, '$1').trim();

// a box set apart from the text around it: a note, a warning. only what the page itself calls so
const BOXED = /^<(?:div|aside|section|p)\b[^>]*\s(?:role\s*=\s*["']?note\b|class\s*=\s*(?:"|'|)(?:[^"'>]*[\s_-])?(?:admonition|callout|notecard|markdown-alert)(?=["'\s>_-]))/i;
// a formula without a text of its own: its tex source when the page supplies it, else its signs. katex sets the same formula
// once more in plain sight right after it
const formula = (inner, before) => /katex-mathml|mjx-assistive/i.test(before) ? '' : (/<annotation\b[^>]*encoding\s*=\s*["']application\/x-tex["'][^>]*>([^]*?)<\/annotation/i.exec(inner)?.[1] || mathText(inner.replace(/<annotation(?:-xml)?\b[^]*?<\/annotation(?:-xml)?\s*>/gi, ' '))).trim();
// the signs of a formula in one line, with what stands over, under or beside kept apart: 1/2, r^2, (a + b)/(c), sqrt(x)
export function mathText(html) {
  const root = { tag: 'mrow', kids: [] }, open = [root]; for (const m of html.matchAll(/<(\/?)([a-z][\w:-]*)([^>]*)>|([^<]+)/gi)) { if (m[4] !== undefined) { const t = decode(m[4]).replace(/[\s\u2061-\u2064]+/g, ' ').trim(); if (t) open.at(-1).kids.push(t); continue; } const tag = m[2].toLowerCase().replace(/^.*:/, ''); if (m[1]) { const k = open.findLastIndex(x => x.tag === tag); if (k > 0) open.length = k; continue; } const n = { tag, kids: [] }; open.at(-1).kids.push(n); if (!/\/\s*$/.test(m[3])) open.push(n); }
  const whole = s => /^(?:[\p{L}\p{N}.,]+|\([^()]*\)|sqrt\([^()]*\))$/u.test(s) ? s : `(${s})`, say = n => { if (typeof n === 'string') return n; const k = n.kids.map(say), [a = '', b = '', c = ''] = k; switch (n.tag) {
    case 'mfrac': return `${whole(a)}/${whole(b)}`; case 'msup': return `${whole(a)}^${whole(b)}`; case 'msub': return `${whole(a)}_${whole(b)}`; case 'msubsup': return `${whole(a)}_${whole(b)}^${whole(c)}`;
    case 'msqrt': return `sqrt(${join(k)})`; case 'mroot': return `root(${a}, ${b})`; case 'munder': return `${whole(a)}_${whole(b)}`; case 'mover': return `${whole(a)}^${whole(b)}`; case 'munderover': return `${whole(a)}_${whole(b)}^${whole(c)}`;
    case 'mfenced': return `(${k.join(', ')})`; case 'mtr': case 'mlabeledtr': return k.join(', '); case 'mtable': return `[${k.join('; ')}]`; case 'mn': case 'mi': case 'mo': case 'mtext': case 'ms': return k.join(''); default: return join(k); } };
  // letters and figures side by side are multiplied, and a sign stands between blanks
  const join = k => k.filter(Boolean).join(' ').replace(/([([]) /g, '$1').replace(/ ([)\],])/g, '$1'); return say(root).replace(/\s+/g, ' ').trim();
}
// what a field for a number starts with and how far it goes. that is the page's own word, given in its markup and seen in the field. a
// value that may be somebody's own is never shown, and neither is any of a field that is not for a plain amount
const OWN_VALUE = /pass|pin|code|token|secret|card|cvc|cvv|iban|account|phone|tel|mobil|fax|birth|born|year|age|dob|ssn|social|tax|salary|income|wage|earn|weight|height|zip|post|house|street|address|user|login|member|customer|patient|order.?(?:no|number|id)|(?:^|[^a-z])(?:id|no|nr)(?:[^a-z]|$)|balance|heslo|telefon|naroz|věk|vek|plat|příjem|prijem|číslo|cislo|psč|psc/i;
function boundsOf(tag, label) {
  const a = attrs(tag); if (!/^(?:number|range)$/i.test(a.type || '')) return null; const fig = x => /^-?\d{1,7}(?:\.\d{1,4})?$/.test((x || '').trim()) ? x.trim() : '', min = fig(a.min), max = fig(a.max), names = [label, a.name, a.id, a.autocomplete, a.placeholder, a['aria-label']].filter(Boolean).join(' '), own = OWN_VALUE.test(names.replace(/\p{L}*(?:p|stor|mess|ver|ack|gar|ill|olt|mile|gu|im)ages?/giu, ' ')) || a.autocomplete && !/^(?:on|off)$/i.test(a.autocomplete), value = own || !min && !max && !a.step ? '' : fig(a.value);
  const kept = !value && fig(a.value) ? { kept: true } : {}; return min || max || value ? { ...kept, ...(value ? { value } : {}), ...(min ? { min } : {}), ...(max ? { max } : {}) } : null;
}
// a block that nobody sees, or that is kept from a screen reader. where most of a page is marked aria-hidden, a dialog stood open over it when
// it was sent, and that says nothing of any single line
const MAYBE = new Set(['aria-hidden', 'named hidden']);
function unwatched(blocks, off) {
  const why = b => { const L = off.filter(x => x.from < b.pos && b.pos <= x.end); return (L.find(x => !MAYBE.has(x.why)) || L[0])?.why; }; const size = L => L.reduce((n, b) => n + (b.kind === 'h' ? 0 : b.text.length), 0), seen = blocks.filter(b => !b.hidden && !b.edge);
  for (const b of seen) { const w = why(b); if (w) b.unseen = w; } if (seen.length > 3 && size(seen.filter(b => MAYBE.has(b.unseen))) > size(seen) / 2) for (const b of seen) if (MAYBE.has(b.unseen)) delete b.unseen;
}
// a jump target may refer to a point before a block. only use its words as
// a name if the referenced element itself contains those visible words.
function namedBlocks(html, blocks) {
  if (!/\saria-labelledby\s*=/i.test(html)) return;
  const targets = new Map();
  function record(id, tag, from) {
    targets.set(id, targets.has(id) || !/^(?:p|div|span|li|button|strong|b|label|a)$/.test(tag) ? null : { tag, from });
  }
  function resolve(id) {
    const ref = targets.get(id);
    if (!ref) return;
    if ('at' in ref) return ref.at;
    const j = uniqueTarget(blocks, id), candidate = blocks[j];
    if (!candidate || candidate.hidden || candidate.unseen || candidate.text.length > 160) return;
    const sample = html.slice(ref.from, ref.from + 1024), end = findClose(sample, ref.tag, 0);
    ref.at = end < sample.length && flatText(sample.slice(0, end)) === candidate.text ? j : undefined;
    return ref.at;
  }
  return { record, resolve };
}
export function fromHtml(html, known) {
  // what is known of this page's shape: parts that are menus, lines that name an author, tables that are only a frame
  const plan = known && adapt(html), zones = plan?.zones || [], inside = []; let nextZone = 0, solid = 0, lifted = [];
  const blocks = [], scripts = [], path = [], boxes = [], tables = [], lists = [], terms = [];
  const names = namedBlocks(html, blocks);
  let title = '', desc = '', nojs = '', buf = '', linkChars = 0, pre = 0, inLink = 0, kind = 'p', edge = 0, said = 0, headed = -1, i = 0, inTitle = false, main = 0, ids = 0, hidden = '', folded = false, veil = null, asides = [], holds = [], lossy = 0, shut = '', marks = [], coming = [], notes = [], link = null, lang = '', seam = '', base = '', links = [], media = [], figure = null, sources = [], loose = [];
  // the fields a page asks to fill in, by their id, and what their labels say, wherever the two stand
  const inputs = new Map(), labels = new Map(), claimed = new Set(); let as = '', ctl = '', nameless = [], form = null; if (/<label\b|<form\b/i.test(html)) { for (const m of html.matchAll(new RegExp(CONTROL.source + '[^>]*>', 'gi'))) { const id = attrs(m[0]).id; if (id && !inputs.has(id)) inputs.set(id, { at: m.index, as: controlOf(m[0]) }); } for (const m of html.matchAll(/<label\b([^>]*)>([^]*?)<\/label\s*>/gi)) { const to = attrs('<label ' + m[1] + '>').for; if (to && inputs.has(to) && !labels.has(to)) labels.set(to, flatText(m[2]).trim()); } }
  let panels; const opens = () => panels ||= panelsOf(html); const off = []; let field = 0, choice = '', choices = []; let here = 0; const push = b => { b.pos = here < 0 ? html.length : here; if (b.kind !== 'h') past(); if (figure && (b.cells || b.kind === 'figcaption')) b.figure = figure; const d = terms.filter(x => x.in && x.names.length), l = lists.at(-1), s = boxes.findLast(x => x.enclosure);
    // a term listed inside the definition of another keeps both names
    if (d.length) b.label = d.map(x => x.names.join(', ')).join(' > ');
    if (s) {
      if (b.kind === 'summary') b.outerPanel = s.enclosure;
      else b.enclosure = s.enclosure;
    }
    if (names && !b.enclosure && b.kind !== 'h') {
      const box = holds.findLast(h => h.region && h.at <= blocks.length);
      if (box) b.region = box.region;
    }
    if (l && b.kind !== 'h') { b.list = l.id; b.lists = lists.map(x => x.id); if (lists.length > 1) b.depth = lists.length - 1; if (l.parent >= 0) b.parent = l.parent; if (b.kind === 'li') { l.last = blocks.length; if (l.ordered) { b.n = l.n; if (l.mark) b.sign = lettered(l.n, l.mark); } } }
    if (terms.length && b.kind !== 'h') b.dl = terms.at(-1).id; if (terms.length > 1 && b.kind !== 'h') b.deep = terms.length - 1;
    const own = holds.findLast(h => h.aside); if (own) { b.aside = own.aside; b.box = own.no; } if (inside.length) { const z = inside.findLast(x => x.label && !x.edge), q = inside.findLast(x => x.aside); if (z) b.zoned = z.label; if (q) { b.aside = q.aside; b.box = q.no; } if (inside.some(x => x.byline)) b.byline = true; } const sheet = boxes.findLast(x => x.page); if (sheet) b.page = sheet.page;
    if (hidden) b.hidden = hidden; else if (b.kind !== 'h') said++;
    // what waits behind a click is still said to everybody
    if (folded || (b.kind !== 'summary' && boxes.some(x => x.shut))) b.collapsed = true;
    const home = b.home ?? path.at(-1)?.at ?? -1; settle(b.kind === 'h', home);
    // where a footnote link goes, and which block it finds there
    if (marks.length) { b.ids = marks; marks = []; } if (notes.length) { b.notes = notes; notes = []; }
    const put = { path: path.map(p => p.text), home, edge: edge > 0, link: 0, main: main > 0, ...b }; blocks.push(put);
    // a note that stood in the middle of the sentence comes after it, and the two know of each other
    if (lifted.length && !hidden) { const own = lifted; lifted = []; for (const x of own) blocks.push({ path: path.map(p => p.text), home: path.at(-1)?.at ?? -1, edge: edge > 0, link: 0, main: main > 0, kind: 'p', text: x.text, ids: [x.id], pos: b.pos }); }
    // what is hidden inside a line stands right after it, on its own
    if (asides.length && (!hidden || b.cells && veil?.table)) { const own = asides; asides = []; for (const x of own) { for (const l of x.loose) l.at = blocks.length; blocks.push({ path: path.map(p => p.text), home: path.at(-1)?.at ?? -1, edge: edge > 0, link: 0, main: main > 0, kind: 'p', text: x.text, hidden: x.why }); } } return put; };
  // cards in a row, each a box of the same sort with a heading and some text: what comes after the last one belongs to none of them. a box
  // that only heads the text after it, a title with a line under it, has that text between itself and the next of its sort
  const offers = priceCards(blocks);
  const ground = {}, carded = (h, up) => { const own = path.find(x => x.at >= h.at); if (!own || !/^(?:div|li)$/.test(h.tag) || !blocks.slice(own.at + 1).some(b => b.kind !== 'h' && !b.hidden)) return; const key = own.level + ' ' + (/\sclass\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(html.slice(h.from, h.from + 600).split('>')[0] + '>')?.slice(1).find(Boolean) || '').trim() + ' ' + h.tag, run = up.cards; up.cards = own.cards = run?.key === key && run.end === h.at ? { key, n: run.n + 1, end: blocks.length } : { key, n: 1, end: blocks.length }; };
  const past = () => { const k = path.findIndex(x => x.cards?.n > 1); if (k >= 0) { path.length = k; for (const b of boxes) b.depth = Math.min(b.depth, k); } };
  // a picture or a link stands with the text after it, unless that text belongs somewhere else: a heading only takes what shares
  // a box of its own with it, a card for example. everything else stays with the text before it
  const settle = (heading, home, end) => { for (const x of loose) { const next = !end && x.edge === edge > 0 && (x.hidden || '') === hidden && (heading ? x.boxes.some(h => holds.includes(h)) : home === x.home); x.at = next || x.after < 0 && !end ? blocks.length : x.after; if (next && heading) x.home = x.at; delete x.after; delete x.boxes; } loose = []; };
  const flush = () => {
    let raw = buf, full = ''; buf = '';
    if (raw.includes('\ue000')) { full = tidy(raw.replace(/\ue000/g, '~~').replace(/\ue001/g, '~~')); raw = raw.replace(STRUCK, ' '); }
    const links = linkChars; linkChars = 0;
    if (!raw || !/\S/.test(raw)) return;
    let text = kind === 'pre' ? decode(raw).replace(/[ \t]+$/gm, '').replace(/^\n+|\s+$/g, '') : tidy(raw);
    text = text.replace(/\s*(?:¶|\[edit\]|\[editovat[^\]]*\]|)$/, ''); if (/^(?:h[1-6]|dt)$/.test(kind)) text = text.replace(/(?:\s+#(?:\s*TOC)?)+$/, '');
    // placeholders of an unfilled template, and embedded files written out as text
    if (!text || /^\{\{[^}]*\}\}$/.test(text) || (text.length > 800 && !/\s/.test(text))) return;
    if (/^h[1-6]$/.test(kind)) {
      past();
      // a section or an article is only a wrapper: a heading in it ends an earlier one of its own rank, as it would without it.
      // what a menu or a panel holds stays in there, and so does a first-rank heading, which many pages give to every section
      let wall = boxes.length - 1; if (kind !== 'h1') while (wall >= 0 && /^(?:section|article)$/.test(boxes[wall].tag)) wall--;
      // a main title starts its own outline even if a navigation heading stood outside <main>
      const level = +kind[1], restart = level === 1 && main && path.length && !blocks[path.at(-1).at].main;
      const floor = restart ? 0 : Math.min(boxes.at(-1)?.depth || 0, wall < boxes.length - 1 ? wall >= 0 ? boxes[wall].depth : 0 : Infinity);
      while (path.length > floor && path.at(-1).level >= level) path.pop(); for (const b of boxes) b.depth = Math.min(b.depth, path.length);
      const up = path.map(p => p.text), home = path.at(-1)?.at ?? -1; path.push({ level, text: shortHeading(text), at: blocks.length });
      push({ kind: 'h', level, text, path: up, home }); headed = said;
      return;
    }
    if (kind === 'dt') { const d = terms.at(-1); if (d) { d.names.push(text); } }
    if (kind === 'summary' && boxes.at(-1)?.tag === 'details' || kind === 'legend' && boxes.at(-1)?.tag === 'fieldset') {
      kind = 'summary';
      const position = blocks.length + 1, owner = push({ kind, text });
      if (!owner.hidden) {
        const box = boxes.at(-1);
        owner.enclosure = box.enclosure = position;
      }
      return;
    }
    // a whole document inside one <pre> (an rfc) is really many paragraphs
    if (kind === 'pre' && text.length > 1500 && /\n\s*\n/.test(text) && !codeLike(text)) {
      // in a manual page an option stands on its own line and what it does is set further in
      let term = null; const deep = l => /^\s*/.exec(l.replace(/\t/g, '        '))[0].length;
      for (const part of unprinted(text).split(/\n\s*\n/)) { if (!/\S/.test(part)) continue; const t = part.replace(/^\s*\n|\s+$/g, ''), L = t.split('\n'), at = deep(L[0]);
        if (/^\s*--?[\p{L}\d]/u.test(L[0]) && L[0].trim().length < 90 && (!L[1] || deep(L[1]) > at)) { term = { name: L[0].trim(), at }; push({ kind: 'dt', text: term.name }); if (L[1]) push({ kind: 'pre', prose: true, text: L.slice(1).join('\n'), label: term.name }); continue; }
        if (term && at <= term.at) term = null; push({ kind: 'pre', prose: true, text: t, ...(term ? { label: term.name } : {}) }); }
      return;
    }
    // the first line of a list item is the item, also when the page wraps it in a paragraph
    const it = lists.at(-1); if (kind === 'li' && it) it.item = false; if (kind === 'p' && it?.item) { kind = 'li'; it.item = false; }
    if (kind === 'legend') kind = 'p'; if (field) { choice = text; field = 0; push({ kind: 'p', text, field: true, control: as, ...(nameless.length ? { nameless } : {}) }); nameless = []; if (form) form.last = blocks.at(-1); return; }
    push({ kind, text, link: links / (dense(raw) || 1), ...(full ? { raw: full } : {}), ...(kind === 'pre' && lang ? { lang } : {}) });
  };
  // what one can choose stands under the name of the field
  const bounded = (tag, label) => { const L = tag && blocks.at(-1)?.field && boundsOf(tag, label); if (L) push({ kind: 'p', text: `[${['value', 'min', 'max'].filter(k => L[k]).map(k => k + ' ' + L[k]).join(', ')}]`, label, limits: L }); };
  const offer = () => { const L = choices; choices = []; if (!L.length || !choice) return; const own = ++ids, over = choice; for (const text of L) push({ kind: 'li', text, option: true, label: over, list: own, lists: [own] }); };
  const groupLabels = new Map(), groupId = a => {
    const id = ++ids, ref = a?.['aria-labelledby']?.trim();
    if (ref) groupLabels.set(id, ref);
    return id;
  };
  const newTable = (thead = false, a) => ({ id: groupId(a), row: [], down: [], cell: null, thead, rows: [] });
  const endCell = t => {
    if (!t.cell) return;
    const cell = buf.slice(t.from), full = cell.includes('\ue000') ? tidy(cell.replace(/[\ue000\ue001]/g, '~~')) : '';
    const { th, scope, bold, span, rows, noteStart, id, headers } = t.cell;
    t.row.push({ text: tidy(cell.replace(STRUCK, ' ')), ...(full ? { raw: full } : {}), th, scope, bold, span, rows,
      id, headers, notes: notes.length > noteStart ? notes.slice(noteStart) : null });
    t.cell = null;
    buf += ' ';
  };
  // a declared span allocates nothing up front. bound the actual text and slots
  // repeated across rows, so a short file cannot expand into a huge grid.
  let carryBudget = 2e6;
  const endRow = t => { endCell(t); const row = t.row; t.row = []; if (!row.length || t.loose) { kind = 'p'; flush(); return; }
    buf = ''; const cells = [], th = [];
    // a cell reaching over several rows or columns is repeated, so every row stands on its own
    const once = [], starts = [], cellNotes = [];
    const put = c => { cells.push(c.text); th.push(c.th); cellNotes.push(c.notes); };
    const carry = () => {
      while (t.down[cells.length]?.left) {
        const d = t.down[cells.length];
        carryBudget -= d.text.length + 32;
        if (carryBudget < 0) { t.loose = true; break; }
        d.left--; put(d); once.push(null);
      }
    };
    for (const c of row) {
      carry(); starts.push(cells.length); once.push(c.text, ...Array(c.span - 1).fill(null));
      for (let k = 0; k < c.span; k++) {
        if (c.rows > 1) t.down[cells.length] = { text: c.text, left: c.rows - 1, th: c.th, notes: c.notes };
        put(c);
      }
    }
    carry();
    if (t.loose) {
      push({ kind: 'p', text: row.map(c => c.text).join(' | ') });
      linkChars = 0; kind = 'p'; return;
    }
    if (!cells.some(Boolean)) return;
    // one cell over all columns. two cells that say the same are two
    const wide = cells.length > 1 && new Set(cells).size === 1 && row.length === 1 && row[0].span > 1;
    // a scoped row header can be bold or have other th cells beside it. a
    // corner may itself say "row" when the cells beside it name the columns.
    const across = row.some(c => c.scope === 'col' || c.scope === 'colgroup');
    const down = row.some(c => c.scope === 'row' || c.scope === 'rowgroup');
    const titled = th.every(Boolean) || cells.slice(1).some(Boolean) && th.every((v, k) => v || !cells[k]);
    const amounts = titled && t.data && !across && cells.slice(1).some(Boolean) && cells.slice(1).every(c =>
      !c || /^\W*(?!(?:19|20)\d\d\W*$)[\d.,\s]*\d[\d.,\s]*(?:%|\p{Sc}|\p{L}{1,4})?\W*$/u.test(c));
    const isHead = th.length > 0 && !wide && (t.thead || cells.length > 1 && titled && (across || !down && !amounts));
    // a head under rows of data opens a part of its own: "station, travel time" says nothing of the fares above it. the same head once more
    // is only repeated, and heads that follow each other belong together
    if (isHead && t.data) { const say = cells.join('\n'); if (say !== t.over) { t.root ||= t.id; t.id = ++ids; t.over = say; } t.data = false; } else if (isHead) t.over = t.over && !t.data ? t.over + '\n' + cells.join('\n') : cells.join('\n'); else if (!wide) t.data = true;
    // a cell reaching over several columns is printed once, except in a header, where the columns have to line up
const old = row.some(c => c.raw) ? row.map(c => c.raw || c.text).join(' | ') : '';
    if (isHead && cells.length > 1) t.named = true;
    // a bold title in the first cell with the others blank can divide a price list into sections
    const band = !isHead && (row[0].scope === 'rowgroup' || row[0].bold && row[0].scope !== 'row') && cells.length > 1 && /\p{L}/u.test(cells[0]) && (wide || cells.slice(1).every(c => !c));
    const b = { kind: 'tr', cells, starts, table: t.id, ...(t.root ? { root: t.root } : {}), head: isHead, group: wide && th.every(Boolean) && row[0].scope !== 'row' || !!band, ...(old ? { raw: old } : {}) }; t.rows.push([b, wide ? 'wide' : isHead ? 'head' : t.down.length || (t.named && once.includes(null)) ? 'down' : '', once]);
    if (cellNotes.some(Boolean)) b.cellNotes = cellNotes;
    // a headers attribute may name a different column on each row.
    // use only plain grids, where the parent cells have distinct positions.
    if (row.length === cells.length && cells.length <= 64 && row.some(c => c.id || c.headers)) {
      if (isHead) b.columnIds = row.map(c => c.th && c.id || '');
      else if (row.some(c => c.headers) && row.every(c => !c.headers || c.headers.length <= 512)) {
        const label = row[0].th && row[0].id;
        b.references = row.map(c => c.headers?.trim().split(/\s+/).filter(id => id && id !== label) || []);
      }
    }
    if (t.thead) b.rowGroup = 0;
    else if (t.rowGroup) b.rowGroup = t.rowGroup;
    b.text = lineUp(...t.rows.at(-1)); t.rows.at(-1)[0] = push({ ...b, link: linkChars / (dense(b.text) || 1) }); linkChars = 0; };
  // where links lead and what pictures there are, each with the block it stands in. nothing of it is requested
  const where = () => ({ at: -1, after: blocks.length - 1, home: path.at(-1)?.at ?? -1, boxes: holds.slice(-40).filter(h => h.at === blocks.length), edge: edge > 0, main: main > 0, ...(hidden ? { hidden } : {}) }), note = (list, x) => { x = { ...x, ...where() }; list.push(x); loose.push(x); };
  function collect(tag, text, from) { const a = attrs(text);
    if (tag === 'base') { if (!base && a.href) base = a.href; return; }
    if (tag === 'a' || tag === 'area') { if (a.href === undefined) return; const inner = tag === 'a' ? html.slice(from, Math.min(findClose(html, 'a', from), from + 6000)) : ''; const T = tables.at(-1), in_ = T && !T.loose && T.cell; note(links, { href: a.href.trim(), ...(tag === 'a' && !hidden ? { pos: dense(tidy((in_ ? buf.slice(T.from) : buf).replace(STRUCK, ' '))), ...(in_ ? { cell: T.row.length } : {}) } : {}), label: (flatText(inner) || [...inner.matchAll(/<img\b[^>]*>/gi)].map(m => attrs(m[0]).alt || '').join(' ').trim() || a['aria-label'] || a.title || a.alt || '').replace(/\s+/g, ' ').trim().slice(0, 300), ...(a.download !== undefined || /(?:^|\s)(?:nofollow|ugc|sponsored)(?:\s|$)/i.test(a.rel || '') ? { shy: true } : {}) }); return; }
    if (tag === 'source') { if (media.at(-1)?.open) media.at(-1).files.push({ src: a.src || '', type: a.type || '' }); else if (a.srcset) sources.push({ set: variants(a.srcset), type: a.type || '', when: a.media || '' }); return; }
    if (tag === 'track') { media.at(-1)?.open && media.at(-1).tracks.push({ src: a.src || '', kind: a.kind || 'subtitles', label: a.label || '', language: a.srclang || '' }); return; }
    const caption = figure && from < figure.end ? figure.text : '';
    if (tag === 'img' && 'data-mute' in a) { note(media, { kind: 'image', mute: true, src: '', text: null, caption: '', variants: [] }); return; } if (tag === 'img') { const late = a['data-src'] || a['data-original'] || '', src = a.src && !(late && /^data:/.test(a.src)) ? a.src : late || a.src || ''; note(media, { kind: 'image', src, text: a.alt ?? null, caption, variants: [...variants(a.srcset || a['data-srcset'] || ''), ...sources.flatMap(s => s.set.map(v => ({ ...v, ...(s.type ? { type: s.type } : {}), ...(s.when ? { when: s.when } : {}) })))], ...(a.width && a.height ? { size: a.width + 'x' + a.height } : {}) }); sources = []; return; }
    if (tag === 'video' || tag === 'audio') { note(media, { kind: tag, src: a.src || '', text: a['aria-label'] || a.title || null, caption, poster: a.poster || '', files: [], tracks: [], open: true }); return; }
    if (tag === 'iframe' || tag === 'embed' || tag === 'object') { const src = a.src || a['data-src'] || a.data || ''; if (src) note(media, { kind: 'embed', src, text: a.title || a['aria-label'] || null, caption }); }
  }
  let torn = '', outside; const n = html.length, sheet = sheetOf(html);
  // the panel of a button that says it opens something is folded up, like a closed <details>
  const opened = new Set([...html.matchAll(/<(?:button|a|summary|div|li|span)\b[^>]*\saria-controls\s*=\s*["']?([^"'>]+)/gi)].flatMap(m => /aria-haspopup/i.test(m[0]) ? [] : m[1].trim().split(/\s+/)));
  const folds = (lt, e) => opened.has(/\sid\s*=\s*["']?([^"'\s>]+)/i.exec(html.slice(lt, e))?.[1]) || /<button\b[^>]*\saria-expanded\b[^>]*>(?:(?!<button)[^])*<\/button>\s*(?:<\/(?:h[1-6]|div|span|dt)>\s*){0,3}$/i.test(html.slice(Math.max(0, lt - 800), lt));
  // true when the element is to be read on as hidden text of its own. inside a line, a heading or a cell it is lifted out whole
  function cover(why, tag, lt, e) {
    if (VOID.has(tag)) { hidden = why; if (LINKED.has(tag)) collect(tag, html.slice(lt, e), e + 1); hidden = ''; return false; }
    const t = tables.at(-1), live = t && !t.loose, rows = live && /^(?:tr|tbody|tfoot|thead)$/.test(tag), line = !rows && (INLINE.has(tag) || live || pre > 0 || /^(?:h[1-6]|dt|summary)$/.test(kind) && /\S/.test(buf)), [end, after] = endOf(html, tag, e + 1, INLINE.has(tag));
    if (line) { const inner = html.slice(lt, end), own = inner.replace(/<math\b[^]*?<\/math\s*>/gi, ''), text = flatText(inner);
      // a formula is hidden behind the picture of itself
      if (own.length < inner.length && !/\S/.test(flatText(own))) return true;
      const before = loose, was = hidden; loose = []; hidden = why; for (const m of inner.matchAll(/<(a|area|img)\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi)) collect(m[1].toLowerCase(), m[0].slice(0, -1), lt + m.index + m[0].length); hidden = was;
      if (/[\p{L}\p{N}]/u.test(text)) asides.push({ text, why, loose }); else for (const x of loose) x.at = Math.max(0, blocks.length - 1); loose = before; i = after; return false; }
    if (rows) { if (t.row.length || t.cell) endRow(t); } else flush();
    veil = { end, after, outer: veil, folded, path: [...path], lists: lists.map(l => [l, { ...l }]), terms: terms.map(d => [d, { ...d, names: [...d.names] }]), boxes: boxes.length, tables: tables.length, table: rows ? t : null, edge, main, figure };
    // a pending anchor or footnote in a hidden part must not name the
    // first visible paragraph that follows it, or consume its parent's id.
    veil.anchors = { marks, coming, notes };
    marks = []; coming = []; notes = [];
    // hidden rows form a separate grid. keep their headers and spans out of
    // the visible one, then resume the table that was open at the boundary.
    if (rows) tables[tables.length - 1] = newTable(t.thead);
    if (why === 'until found') folded = true; else hidden = why; return true;
  }
  function unveil() { while (inside.length && inside.at(-1).veil === veil) { const x = inside.pop(); if (x.one) solid--; } path.splice(0, path.length, ...veil.path); for (const [list, was] of [[lists, veil.lists], [terms, veil.terms]]) list.splice(0, list.length, ...was.map(([x, old]) => Object.assign(x, old))); boxes.length = Math.min(boxes.length, veil.boxes); tables.length = Math.min(tables.length, veil.tables);
    ({ marks, coming, notes } = veil.anchors);
    if (veil.table && tables.length === veil.tables) {
      square(tables.at(-1).rows);
      tables[tables.length - 1] = veil.table;
    }
    ({ edge, main, figure } = veil); hidden = ''; folded = veil.folded; pre = 0; kind = 'p'; seam = ''; veil = veil.outer; i = Math.max(i, 0); }
  // a part whose shape is known opens and closes. what a menu holds, its headings too, names nothing that comes after it
  const live = () => { const t = tables.at(-1); return t && !t.loose && (t.cell || t.row.length) ? t : null; };
  const enter = x => { if (live() || hidden || inTitle || pre) return; const was = kind; flush(); inside.push({ ...x, kind: was, was: x.edge || x.wall ? x.apart ? path.splice(0) : [...path] : null, ...(x.wall || x.edge && !x.role ? { lists: lists.splice(0), terms: terms.splice(0) } : {}), boxes: boxes.length, edge0: edge, veil, no: x.aside ? ++ids : 0 }); if (x.edge) edge++; if (x.edge || x.wall) boxes.push({ tag: '#zone', depth: path.length }); if (x.open) edge = 0; if (x.main) main++; if (x.one) solid++; kind = x.as || (x.edge ? 'p' : was); };
  const leave = () => { const t = live(), x = inside.at(-1); if (t) endRow(t); else flush(); inside.pop(); if (x.one) solid--; if (x.main) main--; if (x.open) edge = x.edge0; if (x.was) { path.splice(0, path.length, ...x.was); boxes.length = Math.min(boxes.length, x.boxes); edge = x.edge0; } if (x.lists) { lists.splice(0, lists.length, ...x.lists); terms.splice(0, terms.length, ...x.terms); } if (x.edge || x.as) kind = 'p'; };
  scan: while (i < n) {
    for (; nextZone < zones.length && zones[nextZone].from <= i; nextZone++) if (zones[nextZone].to > i) enter(zones[nextZone]);
    const lt = here = html.indexOf('<', i);
    if (lt < 0) { buf += html.slice(i); break; }
    if (lt > i) {
      const t = html.slice(i, lt);
      if (inTitle) title ||= decode(t).replace(/\s+/g, ' ').trim();
      else { if (seam && !pre && /\d$/.test(buf) && /^\d/.test(t)) buf += between(buf, t, seam); seam = ''; buf += t; if (inLink) linkChars += dense(t); }
    }
    while (inside.length && lt >= inside.at(-1).to) leave();
    if (plan) { const past = plan.skip.get(lt), note = plan.lift.get(lt); if (past) { i = past; continue; } if (plan.space.has(lt) && /\S$/.test(buf)) buf += ' '; if (note && !hidden && !live()) { buf = buf.replace(/\s+$/, '') + (note.mark ? ' [' + note.mark + ']' : ''); notes.push(note.id); lifted.push(note); i = note.end; continue; } }
    if (html.startsWith('<!--', lt)) { const e = html.indexOf('-->', lt + 4); if (e < 0) torn = 'in a comment'; i = e < 0 ? n : e + 3; continue; }
    // find the end of the tag, stepping over quoted attribute values
    let e = lt + 1, quote = 0;
    for (; e < n; e++) {
      const c = html.charCodeAt(e);
      if (quote) { if (c === quote) quote = 0; } else if ((c === 34 || c === 39) && html.charCodeAt(e - 1) === 61) quote = c; else if (c === 62) break;
    }
    const m = /^<(\/?)([a-zA-Z][\w:-]*)/.exec(html.slice(lt, lt + 40));
    if (!m) { if (html[lt + 1] !== '!' && html[lt + 1] !== '?') { buf += '<'; i = lt + 1; } else i = e + 1; continue; }
    const close = !!m[1], own = m[2].toLowerCase(), tag = plan?.as.get(lt) || own; if (e >= n) torn = 'in a tag';
    i = e + 1; if (plan?.first.has(lt)) { const t = tables.at(-1); if (t && !t.loose && (t.row.length || t.cell)) endRow(t); }
    // a name and a time set side by side are two things, also where only the style sheet keeps them apart
    if (/[\p{L}\p{N}\])]$/u.test(buf) && (tag === 'time' ? !close || /^(?:<[^<>]*>)*[\p{L}\p{N}]/u.test(html.slice(i, i + 200)) : !close && html[lt - 1] === '>' && INLINE.has(tag) && NAMES(html.slice(lt, Math.min(i, lt + 400))) || !close && INLINE.has(tag) && (tag !== 'a' || holds.at(-1)?.tag !== 'p' && !UNSPACED.test(buf)) && beside_(tag, html, lt, i))) buf += ' ';
    if (shut) { const k = holds.findLastIndex(h => h.tag === shut); if (k >= 0) { offers.close(holds[k], holds[k - 1] || ground); carded(holds[k], holds[k - 1] || ground); holds.length = k; } shut = ''; }
    if (coming.length) { marks.push(...coming); coming = []; }
    // the end of a hidden part. nothing it opened or named reaches past it
    while (veil && lt >= veil.end) { const t = tables.at(-1); if (t && !t.loose && (t.row.length || t.cell)) endRow(t); else flush(); const past = veil.after; unveil(); if (lt < past) continue scan; }
    if ((!veil || !hidden) && !close && !SKIP.has(tag)) {
      let why = concealed(own, html.slice(lt, e), sheet, lt);
      if (/^(?:hidden attribute|display:none)$/.test(why) && !veil && folds(lt, e)) why = 'until found';
      // a closed filter can hold hundreds of options. they belong in --rest, outside the name of the column.
      if (!why && live()?.cell?.th && /\saria-expanded\s*=/i.test(html.slice(lt, e))) {
        const a = attrs(html.slice(lt, e));
        if (a['aria-expanded'] === 'false' && /^(?:listbox|combobox)$/.test(a.role)) {
          const end = endOf(html, own, i)[0];
          if (end < n && !/<\/?(?:th|td|tr|table)\b/i.test(html.slice(i, end))) why = 'closed filter';
        }
      }
      if (why && !cover(why, own, lt, e)) continue;
    }
    if (!close && !hidden && !INLINE.has(tag) && !VOID.has(tag) && !SKIP.has(tag)) { const why = offstage(tag, html.slice(lt, e), sheet, lt, (outside ??= OUTSIDE(html))); if (why && !(why === 'aria-hidden' && opens().get(attrs(html.slice(lt, e)).id)?.shut)) off.push({ from: lt, end: findClose(html, own, i), why }); }
    if (close) shut = own; else if (!INLINE.has(tag) && !VOID.has(tag) && !SKIP.has(tag)) holds.push({ tag: own, from: lt, at: blocks.length + (/\S/.test(buf) ? 1 : 0), ...(tag === 'blockquote' || BOXED.test(html.slice(lt, Math.min(e, lt + 600))) ? { aside: tag === 'blockquote' ? 'quote' : 'callout', no: ++ids } : {}) });
    if (!close) {
      const start = html.slice(lt, Math.min(e, lt + 600)), id = /\sid\s*=\s*["']?([^"'\s>]+)/i.exec(start)?.[1] || (tag === 'a' && /\sname\s*=\s*["']?([^"'\s>]+)/i.exec(start)?.[1]);
      if (id) {
        const key = decode(id);
        (INLINE.has(tag) ? marks : coming).push(key);
        if (names && attrs(start).id === key) names.record(key, own, i);
      }
    }
    if (names && !close && !hidden && /^(?:div|section|article)$/.test(tag) && /\saria-labelledby\s*=/i.test(html.slice(lt, e))) {
      const a = attrs(html.slice(lt, e)), ref = a['aria-labelledby']?.trim(), box = holds.at(-1);
      if (box?.from === lt && ref && !/\s/.test(ref) && (tag !== 'div' || /^(?:region|group|tabpanel)$/i.test(a.role)))
        box.region = { ref, start: box.at };
    }
    // text that is struck out has been taken back
    if (plan?.struck.has(lt)) { const gone = html.slice(i, plan.struck.get(lt)).replace(/<[^>]*>/g, ' ').trim(); buf += '\ue000' + gone + '\ue001'; i = plan.struck.get(lt); continue; }
    if ((tag === 'del' || tag === 's' || tag === 'strike') && !close) { const end = findClose(html, tag, i), x = html.indexOf('>', end); if (end < n && end - i < 2000) { const gone = html.slice(i, end).replace(/<[^>]+>/g, ' '); if (/\S/.test(gone) && !inTitle) buf += '\ue000' + gone.trim() + '\ue001'; i = x < 0 ? n : x + 1; continue; } }
    if (LINKED.has(tag) && !close) { const was = hidden; if (!hidden && SKIP.has(tag)) hidden = concealed(tag, html.slice(lt, e), sheet, lt); collect(tag, html.slice(lt, e), i); hidden = was; }
    if (tag === 'figure') figure = close ? null : figcaption(html, i); if (tag === 'picture') sources = [];
    // the label of a field in a form is a thing of its own, and so is each choice of a list that opens
    if (tag === 'label' && !hidden && !pre && !(tables.at(-1) && !tables.at(-1).loose) && !/^(?:h[1-6]|dt|summary|legend)$/.test(kind)) {
      if (!close) { const end = findClose(html, 'label', i), inner = html.slice(i, end), own = inputs.get(attrs(html.slice(lt, e)).for), gap = /^<\/label\s*>(?:\s|<br\s*\/?>|<\/?(?:div|span|p)\b[^>]*>)*/i.exec(html.slice(end, end + 400))?.[0].length ?? 0, at = own ? own.at : CONTROL.test(inner) ? i + inner.search(CONTROL) : html.slice(end + gap, end + gap + 400).search(CONTROL) === 0 ? end + gap : -1; if (at >= 0) { flush(); field = 1; choices = []; choice = ''; claimed.add(at); ctl = html.slice(at, at + 2000).split('>')[0] + '>'; as = controlOf(ctl); } }
      else if (field) { flush(); field = 0; bounded(ctl, choice); offer(); }
    }
    if (tag === 'form') { if (form && nameless.length && form.last) form.last.after = nameless; nameless = []; form = close ? null : { many: (html.slice(i, findClose(html, 'form', i)).match(new RegExp(CONTROL.source, 'gi')) || []).length > 1 }; }
    // a field without a label in sight: it goes by the name it has for a screen reader, or by the hint inside it. one without any
    // name is still a field, and the ones after it do not move up
    if (!close && form?.many && !hidden && !field && (tag === 'input' || tag === 'select' || tag === 'textarea') && !claimed.has(lt) && !(tables.at(-1) && !tables.at(-1).loose) && CONTROL.test(html.slice(lt, e + 1))) {
      const a = attrs(html.slice(lt, e)); if (a.id && labels.get(a.id)) choice = labels.get(a.id); else { const by = (a['aria-labelledby'] || '').split(/\s+/).filter(Boolean).map(id => { const m = new RegExp(`<(\\w+)\\b[^>]*\\sid\\s*=\\s*["']?${id.replace(/[^\w-]/g, '\\$&')}(?=["'\\s>])[^>]*>`, 'i').exec(html); return m ? flatText(html.slice(m.index + m[0].length, findClose(html, m[1].toLowerCase(), m.index + m[0].length))).trim() : ''; }).filter(Boolean).join(' '), name = tidy(by || a['aria-label'] || a.title || a.placeholder || '');
        flush(); if (name) { choice = name; push({ kind: 'p', text: name, field: true, control: controlOf(html.slice(lt, e + 1)), ...(nameless.length ? { nameless } : {}) }); nameless = []; form.last = blocks.at(-1); bounded(html.slice(lt, e + 1), name); } else { nameless.push(controlOf(html.slice(lt, e + 1))); choice = ''; } }
    }
    if (SKIP.has(tag) && !close) {
      const attrs = html.slice(lt, e);
      if (attrs.endsWith('/')) continue;
      const end = findClose(html, tag, i); if (tag === 'select' && !hidden && (field || choice)) { choices = [...html.slice(i, end).matchAll(/<option\b([^>]*)>([^<]*)/gi)].filter(m => !/\s(?:disabled|hidden|value\s*=\s*(?:""|''))(?=[\s>=]|$)/i.test(m[1])).map(m => tidy(m[2])).filter(Boolean); if (choices.length > 40) choices = []; if (!field) offer(); } if (end >= n && /^(?:script|style)$/.test(tag)) torn = 'in a script';
      if (tag === 'script' && !/\bsrc=/.test(attrs) && !plan?.taken.has(lt)) scripts.push({ type: (/\btype="?([^"\s>]+)/.exec(attrs) || [])[1] || '', body: html.slice(i, end) });
      // what is written for those without scripts, when it is more than a request to turn them on. nobody else sees it
      if (tag === 'noscript' && !hidden && !inTitle && blocks.length) for (const x of html.slice(i, end).replace(/<(script|style|iframe|svg|title)\b[^]*?<\/\1\s*>|<!--[^]*?-->/gi, ' ').split(/<\/?(?:p|div|li|h[1-6]|tr|dt|dd|section|article)\b[^>]*>/i)) { const text = flatText(x).trim(); if ((text.match(/\p{L}{2,}/gu) || []).length > 2 && !PLEA.test(text)) asides.push({ text, why: 'shown without scripts only', loose: [] }); }
      if (tag === 'noscript') nojs += html.slice(i, Math.min(end, i + 2000)).replace(/<[^>]+>/g, ' ') + ' ';
      if (tag === 'math') { if (/<m(?:over|under|underover|multiscripts|enclose|table|phantom|longdiv|stack)\b/i.test(html.slice(i, end)) && !/\balttext="|application\/x-tex/.test(attrs + html.slice(i, end))) lossy++; const alt = /\balttext="([^"]*)"/.exec(attrs)?.[1] ?? formula(html.slice(i, end), html.slice(Math.max(0, lt - 200), lt)); if (alt) buf += ' ' + alt + ' '; }
      i = html.indexOf('>', end); i = i < 0 ? n : i + 1; continue;
    }
    if (tag === 'title') { inTitle = !close && !title; continue; }
    if (tag === 'meta') {
      const a = html.slice(lt, e);
      if (!desc && /(?:name|property)="?(?:og:)?description/i.test(a)) desc = decode((/content="([^"]*)"/i.exec(a) || /content='([^']*)'/i.exec(a) || [])[1] || '').replace(/\s+/g, ' ').trim();
      continue;
    }
    if (tag === 'a') { inLink = close ? 0 : 1; if (!close) { const to = /\shref\s*=\s*["']?#([^"'\s>]+)/i.exec(html.slice(lt, e))?.[1]; link = to ? { to: decode(to), from: buf.length } : null; } else if (link) { const t = buf.slice(link.from).replace(/[\s()[\]]/g, ''); if (/^[#¶§]$/.test(t)) buf = buf.slice(0, link.from); else if (t && t.length < 4) { notes.push(link.to); if (/^\d+$/.test(t) && !/\[[^\[\]]{0,60}$/.test(buf.slice(0, link.from))) buf = buf.slice(0, link.from) + '[' + t + ']'; } link = null; } continue; }
    if (tag === 'br' && inside.some(x => x.lines) && !solid && !live()) { flush(); continue; } if (tag === 'br') { buf += kind === 'pre' ? '\n' : ' '; continue; }
    if (tag === 'q' && kind !== 'pre' && !hidden && !inTitle) { if (close) buf = buf.replace(/\s+$/, '') + '”'; else buf += '“'; } if (INLINE.has(tag)) { seam = tag === 'sup' ? 'sup' : seam === 'close' && !close ? 'beside' : close ? 'close' : 'open'; continue; }
    seam = ''; const t = tables.at(-1); if (solid) { buf += ' '; continue; }
    if (tag === 'table') {
      if (!close) { if (t && !t.loose) { t.loose = true; t.cell = null; for (const c of t.row) push({ kind: 'p', text: c.text || '·' }); t.row = []; } flush(); tables.push({ ...newTable(false, /\saria-labelledby\s*=/i.test(html.slice(lt, e)) ? attrs(html.slice(lt, e)) : null), ...(plan?.loose.has(lt) || /\srole\s*=\s*["']?(?:presentation|none)\b/i.test(html.slice(lt, e)) ? { loose: true } : {}) }); }
      else if (t) { if (t.row.length || t.cell) endRow(t); square(t.rows); tables.pop(); }
      kind = 'p'; continue;
    }
    if (t && !t.loose) {
      if (tag === 'thead' || tag === 'tbody' || tag === 'tfoot') {
        if (t.row.length || t.cell) endRow(t);
        t.rowGroup = (t.rowGroup || 0) + 1;
        t.thead = tag === 'thead' && !close;
        t.down = [];
        continue;
      }
      if (tag === 'caption') { if (!close) { buf = ''; t.caption = true; } else if (t.caption) { t.caption = false; const text = tidy(buf); buf = ''; linkChars = 0; if (text) push({ kind: 'caption', text, of: t.root || t.id }); } continue; }
      if (tag === 'tr') { if (t.caption) { t.caption = false; const text = tidy(buf); buf = ''; if (text) push({ kind: 'caption', text, of: t.root || t.id }); } if (t.row.length || t.cell) endRow(t); else flush(); continue; }
      if (tag === 'td' || tag === 'th') {
        endCell(t); if (close) continue;
        const a = html.slice(lt, e), field = /\s(?:(?:row|col)span|scope|role|id|headers)\s*=/i.test(a) ? attrs(a) : null;
        // a workbook can hide both a column and a row. lift a hidden cell
        // out of that row too, keeping the other fields in column order.
        if (hidden && veil?.table && tag === own) {
          const why = concealed(own, a, sheet, lt);
          if (why && !cover(why, own, lt, e)) continue;
        }
        const role = field?.role?.toLowerCase(), scope = field?.scope?.trim().toLowerCase() ||
          (role === 'columnheader' ? 'col' : role === 'rowheader' ? 'row' : '');
        const num = s => +(s?.trim().match(/^\+?\d+/)?.[0] ?? 1);
        // zero extends to the end of this row group. no span crosses a group boundary.
        const colSpan = field?.colspan ?? (tag !== own ? field?.['aria-colspan'] : undefined);
        const rowSpan = field?.rowspan ?? (tag !== own ? field?.['aria-rowspan'] : undefined);
        const span = Math.min(60, num(colSpan) || 1), rows = Math.min(65534, num(rowSpan) || 65534);
        t.cell = { th: tag === 'th' || role === 'columnheader' || role === 'rowheader', scope, bold: !t.row.length && /^\s*<(?:strong|b)\b/i.test(html.slice(i, i + 80)),
          id: field?.id, headers: field?.headers, span, rows, noteStart: notes.length }; t.from = buf.length; continue;
      }
      // text laid out with a table is not a table: past a paragraph's worth in one cell, read it as ordinary text
      if (t.cell && buf.length - t.from > 900) { t.loose = true; t.cell = null; for (const c of t.row) if (c.text) push({ kind: 'p', text: c.text }); t.row = []; kind = 'p'; flush(); }
      else { buf += ' '; continue; }
    } else if (t?.loose && (tag === 'td' || tag === 'th' || tag === 'tr' || tag === 'tbody')) { flush(); kind = 'p'; continue; }
    if (tag === 'pre') { flush(); pre = close ? 0 : 1; lang = close ? '' : langIn(html.slice(lt, e)) || (/^\s*<code\b[^>]*>/i.exec(html.slice(i, i + 400)) || []).map(langIn)[0] || ''; kind = pre ? 'pre' : 'p'; continue; }
    if (pre > 0) { if (tag === 'div' && close) buf += '\n'; continue; }
    // a button or a div inside a heading is still the heading
    if (/^h[1-6]$/.test(kind) && !/^h[1-6]$/.test(tag) && !BOX.has(tag) && !close) { buf += ' '; continue; }
    if (/^h[1-6]$/.test(kind) && close && tag !== kind && !BOX.has(tag)) { buf += ' '; continue; }
    flush();
    if (tag === 'main' || tag === 'article') main += close ? -1 : 1;
    if (tag === 'ul' || tag === 'ol') {
      if (close) lists.pop();
      else {
        const a = attrs(html.slice(lt, e)), back = 'reversed' in a && tag === 'ol', prev = blocks.at(-1);
        // an empty list leaves no items behind. retain its boundary when a
        // short paragraph immediately precedes the visible, unlabelled list.
        if (!lists.length && !hidden && !a.role && !a['aria-labelledby'] && !a['aria-label'] && !/^true$/i.test(a['aria-hidden']) &&
            prev?.kind === 'p' && prev.text.length <= 100 && lt - prev.pos <= 100 &&
            /^<\/p>\s*$/i.test(html.slice(prev.pos, lt)) && /^\s*<\/(ul|ol)\s*>/i.exec(html.slice(i, i + 120))?.[1].toLowerCase() === tag) prev.emptyList = true;
        lists.push({ id: groupId(a), parent: lists.at(-1)?.last ?? -1, ordered: tag === 'ol', step: back ? -1 : 1,
          mark: /^[aAiI]$/.test(a.type || '') ? a.type : '',
          n: tag === 'ol' && /^-?\d+$/.test(a.start || '') ? +a.start - (back ? -1 : 1) : back ? items(html, i) + 1 : 0 });
      }
    }
    if (tag === 'dl') { if (close) terms.pop(); else terms.push({ id: ++ids, names: [], in: false, used: false }); }
    if (tag === 'li' && lists.length) { const l = lists.at(-1); l.item = !close; if (!close) l.n = +(/\svalue\s*=\s*["']?(\d+)/i.exec(html.slice(lt, e))?.[1] || l.n + l.step); }
    if (tag === 'dd' && terms.length) { terms.at(-1).in = !close; terms.at(-1).used = true; }
    if (tag === 'dt' && !close && terms.length) { const d = terms.at(-1); d.in = false; if (d.used) { d.names = []; d.used = false; } }
    if (BOX.has(tag) || EDGE.has(tag)) {
      if (!close) { const apart = tag === 'template' || tag === 'dialog' || tag === 'section' && /\sdata-chapter(?=[\s=>])/i.test(html.slice(lt, e)); boxes.push({ tag, depth: apart ? 0 : path.length, outer: apart ? path.splice(0) : null, ...(apart && /\sdata-page="\d+"/.test(html.slice(lt, e)) ? { page: +/\sdata-page="(\d+)"/.exec(html.slice(lt, e))[1] } : {}), shut: tag === 'details' && !('open' in attrs(html.slice(lt, e))) }); if (EDGE.has(tag)) edge++; }
      else if (boxes.some(b => b.tag === tag)) for (let b; (b = boxes.pop());) { if (b.outer) path.splice(0, path.length, ...b.outer); else if (!(/^(?:section|article)$/.test(b.tag) && path.length && said === headed)) path.length = Math.min(path.length, b.depth); if (EDGE.has(b.tag)) edge--; if (b.tag === tag) break; }
    }
    if (!close && !main && !EDGE.has(tag) && !VOID.has(tag) && ROLE.test(html.slice(lt, e))) { kind = 'p'; enter({ to: endOf(html, own, i, false)[0], edge: true, role: true }); }
    kind = close || VOID.has(tag) ? (!close && VOID.has(tag) ? 'p' : tag !== 'li' && lists.length && !close ? 'li' : 'p') : tag;
    if (kind === 'div' || kind === 'section') kind = 'p';
  }
  const cut = brokenOff(); while (inside.length) leave(); flush(); if (plan) for (const x of plan.rows) scripts.push({ type: 'known', ...x }); while (veil) unveil(); if (off.length) unwatched(blocks, off); for (const x of asides.splice(0)) push({ kind: 'p', text: x.text, hidden: x.why });
  // a question set as plain text (an accordion button, a bold line) names the answer that follows it
  for (const x of opens().values()) if (x.shut) for (const b of blocks) if (!b.hidden && b.pos >= x.at && b.pos <= x.end) b.collapsed = true;
  // where a button says which part it opens, the question on it goes with that part and with nothing after it
  const summaries = new Map();
  let ask = null, asker = null, left = 0, room = null;
  for (const b of blocks) {
    // a summary can turn out to be offstage after its box closes. inherit
    // only visible names, from the outermost group to the term or option.
    const name = summaries.get(b.kind === 'summary' ? b.outerPanel : b.enclosure);
    if (name) b.label = [name, b.label].filter(Boolean).join(' > ');
    if (b.kind === 'summary') {
      if (b.enclosure) summaries.set(b.enclosure, shortHeading([name, !b.unseen && shortHeading(b.text, 200)].filter(Boolean).join(' > '), 360));
      delete b.outerPanel;
    }
    if (b.kind !== 'pre' && b.text.length < 180 && /\?["”]?$/.test(b.text) && b.link < .5) { ask = b.kind === 'h' ? null : b.text; asker = b; left = 4; room = ask && [...opens().values()].find(x => x.from <= b.pos && b.pos <= x.till && x.end > b.pos) || null; b.asks = true; } else if (b.kind === 'h') ask = null;
    else if (ask && room && b.pos > room.end) ask = null;
    else if (ask && left-- > 0 && !b.label && !(room && b.pos < room.at)) {
      b.label = ask;
      b.asker = asker;
      if (room && !asker.hidden && !asker.unseen) b.controlled = true;
    }
  }
  nameTables(blocks); nameTerms(blocks); spoken(blocks, html, known?.said); // what somebody asks is not what the next one speaks of
  offers.mark(html, sheet?.all, flatText);
  for (const [j, b] of blocks.entries()) {
    // use a panel's named, visible label in preference to the nearest
    // paragraph. an id by itself is not text from the page.
    if (b.region) {
      const { ref, start } = b.region, at = names.resolve(ref), title = blocks[at];
      delete b.region;
      if (at <= start && start - at <= 12 && at < j && !b.label && !b.by && !b.offer && !title.link &&
          /^(?:p|button|li)$/.test(title.kind) && !b.path.includes(title.text) &&
          sameScope(title.kind === 'button' ? { ...title, edge: b.edge } : title, b)) {
        b.label = title.text;
        b.enclosure = -1 - start;
      }
    }
    const ref = groupLabels.get(b.root || b.table || b.lists?.[0]);
    if (ref) b.namedBy = names?.resolve(ref) === undefined ? null : ref;
    // a paragraph in bold from start to finish can introduce a single list.
    // a bold phrase inside a longer instruction cannot.
    const next = blocks[j + 1];
    if (/^(?:p|main|article)$/.test(b.kind) && b.text.length <= 160 && (next?.table || next?.list)) {
      const end = html.slice(Math.max(0, b.pos - 640), b.pos);
      const mark = /<(strong|b)\b[^>]*>((?:(?!<\/?(?:strong|b)\b)[^])*)<\/\1>\s*$/i.exec(end);
      if (mark && flatText(mark[2]) === b.text) b.emphatic = true;
    }
    delete b.pos;
  }
  for (const b of blocks) if (b.asker) {
    // a button can stand at the edge of its own panel. the explicit link ends at that panel.
    const linked = b.controlled && b.asker.by === b.by && b.asker.box === b.box;
    if (!linked && !sameScope(b.asker, b)) delete b.label;
    delete b.asker;
    delete b.controlled;
  }
  // "not allowed: / drones": an item is read under the items above it
  for (const b of blocks) if (b.kind === 'li' && b.parent >= 0 && !b.label && sameScope(blocks[b.parent], b) && blocks[b.parent].text.length < 200) b.label = (blocks[b.parent].label && blocks[b.parent].parent >= 0 ? blocks[b.parent].label + ' > ' : '') + blocks[b.parent].text;
  // the name of a tab or of a card stands behind every name that the text gives itself
  if (plan) for (const b of blocks) { if (b.zoned && !b.label && b.text !== b.zoned) b.label = b.zoned; delete b.zoned; }
  // reference pages that open every entry with a small table: "Syntax: | proxy_buffering on | off;"
  let entry;
  for (const b of blocks) {
    if (b.kind === 'h' || entry && !sameScope(entry.owner, b)) entry = null;
    const s = b.cells && /^syntax\W*$/i.test(b.cells[0] || '') && /[\p{L}_][\p{L}\p{N}_-]+/u.exec(b.cells[1] || '');
    if (s) entry = { owner: b, text: s[0] };
    if (entry && !b.label) b.label = entry.text;
  }
  for (const x of loose) x.after = blocks.length - 1; settle(false, -1, true); for (const m of media) delete m.open;
  // a table that breaks off may lack rows as well as cells
  if (cut && blocks.length) { const z = blocks.at(-1); for (const b of blocks) if (b === z || z.table && b.table === z.table) b.torn = true; }
  // the language it is declared in counts where the text is too short to tell
  const tongue = /<html\b[^>]*?\slang\s*=\s*["']?([a-z]{2,3})(?![a-z])/i.exec(html.slice(0, 5000))?.[1].toLowerCase() || '';
  return { title, desc, blocks, scripts, ...(tongue ? { tongue } : {}), nojs: tidy(nojs), base, links, media, ...(lossy ? { lossy } : {}), ...(cut ? { cut } : {}), ...(plan ? { adapters: plan.names, ...(plan.gaps.length ? { gaps: plan.gaps } : {}) } : {}) };
  // does the file end in the middle of something? many pages leave tags open, so an open tag alone proves nothing
  function brokenOff() {
    if (torn) return torn; if (shut) { const k = holds.findLastIndex(h => h.tag === shut); if (k >= 0) holds.length = k; } if (tables.length) return 'in a table';
    const tail = decode(html.slice(html.lastIndexOf('>') + 1)).trim(), top = holds.at(-1)?.tag; if (!top || !/[\p{L}\p{N}]/u.test(tail) || /[.!?…:;)\]"”’'»]$/.test(tail)) return '';
    return html.toLowerCase().includes('</' + top) || /[.!?]\s+\S/.test(tail) || holds.some(h => MUST_CLOSE.has(h.tag)) ? 'in a sentence' : '';
  }
}
// "--compressed", "28" or "Maximum length of a string" on a line of its own, with its explanation in the lines below
// the caption of a table where no tag ties the two: the caption of the figure it stands in, or a line beside it that opens with its number,
// "Table 4. Weight of each engine". a sentence about the table is none, and between two tables it goes the way the others on the page go
const NUMBERED = /^(?:table|tab|tabulka|tabelle|tableau|tabla|tabela|tabel|exhibit)\.?\s+(?:[a-z]{1,2}[.-]?)?(?:\d+|[ivxl]+\b)(?:[.–-]\d+)*[a-z]?/i;
const captions = t => { const m = NUMBERED.exec(t), rest = m && t.slice(m[0].length); return !!m && t.length < 700 && /^\s*[:.–—|]\s*\S|^\s+-\s+\S|^\s+\p{Lu}(?![^]*[.!?]$)|^\s*$/u.test(rest); };
function nameTables(blocks) {
  const T = []; blocks.forEach((b, i) => { if (!b.cells || b.table === undefined) return; const id = b.root || b.table, t = T.at(-1); if (t?.id === id) t.end = i; else T.push({ id, from: i, end: i, b }); }); if (!T.length) return;
  const named = new Set(blocks.map(b => b.of).filter(x => x !== undefined)), beside = (i, step) => { let k = i + step; while (blocks[k]?.edge && !blocks[i].edge) k += step; return blocks[k]; };
  const fits = (c, t) => !!c && !c.cells && c.of === undefined && !c.hidden && !!c.edge === !!t.b.edge && (c.kind === 'caption' || c.kind === 'figcaption' && c.figure && c.figure === t.b.figure || /^(?:p|figcaption|dt)$/.test(c.kind) && !c.figure && captions(c.text));
  const open = T.filter(t => !named.has(t.id)).map(t => { const a = beside(t.from, -1), z = beside(t.end, 1); return { t, a: fits(a, t) && a, z: fits(z, t) && z }; }), above = open.filter(x => x.a && !x.z).length >= open.filter(x => x.z && !x.a).length;
  for (const { t, a, z } of open) { const c = [above ? a : z, above ? z : a].find(c => c && c.of === undefined); if (c) { c.kind = 'caption'; c.of = t.id; } }
  for (const b of blocks) delete b.figure;
}
function nameTerms(blocks) {
  const term = b => b.kind !== 'h' && b.kind !== 'pre' && b.kind !== 'tr' && !b.edge && b.text.length < 90 && /^(?:--?[a-z\d#:][^.!?]*|\d{1,4})$/i.test(b.text), many = blocks.filter((b, i) => term(b) && blocks[i + 1]?.kind === 'p').length > 3;
  let name = null, list = 0;
  blocks.forEach((b, i) => { const n = blocks[i + 1];
    if (b.kind === 'h' || b.kind === 'dt') { name = null; return; }
    if (many && term(b) && n && !term(n)) { b.kind = 'dt'; name = b; list = 0; return; }
    if (b.kind === 'li' && n?.kind === 'p' && n.list === b.list && b.text.length < 120 && !/[.!?:;,]$/.test(b.text)) { b.asks = true; name = b; list = b.list; return; }
    if (list && (b.list !== list || b.kind === 'li')) name = null;
    if (name && !b.label && b.kind !== 'tr' && sameScope(name, b)) { b.label = name.text; b.asker = name; } });
}
// where an element ends: at its own closing tag, or where html closes it by itself. [the end of its content, the place after it]
const ENDS = { li: ['li', 'ul|ol|menu'], dt: ['dt|dd', 'dl'], dd: ['dt|dd', 'dl'], tr: ['tr|tbody|tfoot|thead', 'table'], td: ['td|th|tr|tbody|tfoot', 'table'], th: ['td|th|tr|tbody|tfoot', 'table'], tbody: ['tbody|tfoot|thead', 'table'], thead: ['tbody|tfoot|thead', 'table'], tfoot: ['tbody|tfoot|thead', 'table'], p: ['p|div|ul|ol|dl|table|section|article|aside|nav|header|footer|main|form|fieldset|details|pre|blockquote|figure|hr|h[1-6]', ''] }, BLOCKS = /^(?:p|div|ul|ol|li|dl|dt|dd|table|tr|td|th|section|article|aside|nav|header|footer|main|h[1-6])$/i;
function endOf(html, tag, from, inline) {
  const [next, around] = ENDS[tag] || ['', ''], re = new RegExp('<!--[^]*?-->|<(script|style)\\b[^]*?</\\1\\s*>|<(/?)(' + (inline ? '[a-z][a-z0-9]*' : [tag, next, around].filter(Boolean).join('|')) + ')(?=[\\s/>])', 'gi'), stops = next && new RegExp('^(?:' + next + ')$', 'i'), holder = around && new RegExp('^(?:' + around + ')$', 'i'); re.lastIndex = from; let deep = 0, inner = 0;
  const past = at => { const x = html.indexOf('>', at); return x < 0 ? html.length : x + 1; };
  for (let m; (m = re.exec(html));) { if (!m[3]) continue; const name = m[3].toLowerCase(), shut = !!m[2];
    if (holder && holder.test(name)) { if (!shut) inner++; else if (inner-- === 0) return [m.index, m.index]; continue; } if (inner) continue;
    if (next) { if (shut && name === tag) return [m.index, past(m.index)]; if (stops.test(name) && (!shut || tag !== 'p')) return [m.index, m.index]; continue; }
    if (name === tag) { if (!shut) deep++; else if (deep-- === 0) return [m.index, past(m.index)]; } else if (inline && shut && !deep && BLOCKS.test(name)) return [m.index, m.index]; }
  return [html.length, html.length];
}
// the block a "#place" leads to: the name as it is written, or else with its %C3%AD read as letters
export function spotOf(blocks, name) { if (!name) return -1; let at = blocks.findIndex(b => b.ids?.includes(name)); if (at < 0 && name.includes('%')) { try { const plain = decodeURIComponent(name); at = blocks.findIndex(b => b.ids?.includes(plain)); } catch {} } return at; }
const MUST_CLOSE = new Set(['div', 'main', 'article', 'section', 'ul', 'ol', 'dl', 'nav', 'aside', 'header', 'footer', 'form', 'details', 'pre', 'blockquote', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6']);
const LINKED = new Set(['a', 'area', 'base', 'img', 'source', 'track', 'video', 'audio', 'iframe', 'embed', 'object']);
const flatText = s => tidy(s.replace(/<(script|style|svg)\b[^]*?<\/\1\s*>/gi, ' ').replace(/<[^>]*>/g, ' '));
const figcaption = (html, from) => { const end = findClose(html, 'figure', from), m = /<figcaption\b[^>]*>([^]*?)<\/figcaption/i.exec(html.slice(from, Math.min(end, from + 20000))); return { end, text: m ? flatText(m[1]).slice(0, 500) : '' }; };
// "small.jpg 320w, large.jpg 1280w"
const variants = set => [...set.matchAll(/\s*(\S*[^\s,])(?:\s+([\d.]+[wxh]))?[^,]*(?:,|$)/g)].map(m => ({ src: m[1], size: m[2] || '1x' })).slice(0, 40);
// links and pictures of a text without tags
function written(blocks) { const links = [], media = [];
  blocks.forEach((b, at) => { const own = b.source || b.text, x = { at, edge: false, main: true }; let left = own;
    if (b.kind === 'pre') return; for (const m of own.matchAll(/(!?)\[([^\]\n]*)\]\(\s*<?([^)\s>]+)>?(?:\s+["'][^)]*)?\)/g)) { left = left.replace(m[0], ' '); if (m[1]) media.push({ kind: 'image', src: m[3], text: m[2], caption: '', variants: [], ...x }); else links.push({ href: m[3], label: m[2] || m[3], ...x }); }
    for (const m of left.matchAll(/\bhttps?:\/\/[^\s<>"'“”]+/g)) { let u = m[0].replace(/[.,;:!?*_]+$/, ''); if (u.endsWith(')') && !u.includes('(')) u = u.replace(/\)+[.,]*$/, ''); links.push({ href: u, label: u, ...x }); } delete b.source; });
  return { base: '', links, media }; }
// the attributes of a tag, by name, each as the page means it
export function attrs(tag) { const out = {}; for (const m of tag.replace(/^<[\w:-]+/, '').matchAll(/([^\s=>"'/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) { const k = m[1].toLowerCase(); if (!Object.hasOwn(out, k)) out[k] = decode(m[2] ?? m[3] ?? m[4] ?? ''); } return out; }
// "$4.99" and "99 Kč" set side by side are two figures, and 10 with a small 6 over it is not 106
// writing that sets no blanks between its words
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}ー]$/u;
// two links with nothing between them are two things, outside a paragraph at least, and so is what only a screen reader is told after a word, or a count set in a box of its own
const APART = /\sclass\s*=\s*["'][^"']*(?<![\w-])(?:sr-only|visually-?hidden|screen-reader(?:-text)?|[Cc]ounter|badge|descriptor)(?![\w-])/, beside_ = (tag, html, lt, i) => tag === 'a' ? /<\/a\s*>(?:<\/(?:span|b|strong|em|i|small)\s*>|<(?:span|b|strong|em|i|small)\b[^>]*>)*$/i.test(html.slice(Math.max(0, lt - 160), lt)) && /^(?:<svg\b[^]*?<\/svg\s*>|<[^<>]*>)*[\p{L}\p{N}]{2}/u.test(html.slice(i, i + 3000)) : APART.test(html.slice(lt, Math.min(i, lt + 400)));
const between = (buf, t, how) => { const left = /\S+$/.exec(buf)[0], money = /\p{Sc}/u.test(left); if (how === 'sup') return money || !/^\d+$/.test(t) ? ' ' : '^'; return how === 'beside' || how === 'close' ? (money || /\d[.,]\d/.test(left) || (/^\d[\d.,\s]*(?:\p{Sc}|\p{L})/u.test(t) && how === 'beside') ? ' ' : '') : ''; };
// how many items a list has, for one that counts down
function items(html, from) { let deep = 0, n = 0; for (const m of html.slice(from, from + 2e5).matchAll(/<(\/?)(ul|ol|li)\b/gi)) { if (m[2].toLowerCase() === 'li') n += !m[1] && !deep; else if (!m[1]) deep++; else if (deep-- === 0) break; } return n; }
const lettered = (n, how) => { if (n < 1) return String(n); let s = ''; if (/a/i.test(how)) for (let x = n; x > 0; x = Math.floor((x - 1) / 26)) s = String.fromCharCode(97 + (x - 1) % 26) + s; else for (const [v, r] of [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']]) while (n >= v) { s += r; n -= v; } return /[AI]/.test(how) ? s.toUpperCase() : s; };
// text without tags has its headings in reading order
// tables that a printer moves to the head or the foot of a page do not belong to the chapter that happens to run there. they are known by
// all of them standing so. then only the title stands over them, and their caption says what they are
function afloat(blocks, titled) {
  const T = blocks.flatMap((c, i) => { if (c.kind !== 'caption') return []; const own = blocks.map((b, k) => k).filter(k => blocks[k] === c || blocks[k].table === c.of), a = own[0], z = own.at(-1), rest = (from, to) => blocks.slice(Math.max(0, from), to).some(b => b.page === c.page && !b.edge); return [{ own, moved: !rest(blocks.findIndex(b => b.page === c.page), a) || !rest(z + 1, blocks.length) }]; });
  if (T.length < 2 || T.filter(t => t.moved).length < T.length * .75) return; for (const t of T) if (t.moved) for (const k of t.own) blocks[k].path = titled ? blocks[k].path.slice(0, 1) : [];
}
export function homes(blocks) { const open = []; blocks.forEach((b, i) => { if (b.kind === 'h') { while (open.length && B(open.at(-1)).level >= b.level) open.pop(); b.home = open.at(-1) ?? -1; open.push(i); } else b.home = b.notice ? -1 : open.at(-1) ?? -1; }); function B(i) { return blocks[i]; } return blocks; }
const codeLike = t => { const l = t.split('\n').filter(x => x.trim()); return l.filter(x => /[;{}()=<>]\s*$|^\s*(?:\$|#|\/\/|import |from |const |let |var |def |return |if |for )/.test(x)).length > l.length * .3; };
// a row as a line. an empty cell keeps its place: "Friday | 08:00 |" has no closing time, and that has to show. a cell that reaches
// over several columns is printed once, except where that would move the cells after it out of line
const lineUp = (b, how, once) => (how === 'wide' ? [b.cells[0]] : how === 'head' ? once.map(c => c ?? '') : how === 'down' || (once.includes(null) && b.cells.some(c => !c)) ? b.cells : once.filter(c => c !== null)).join(' | ').trim();
// columns that are empty from top to bottom only make room between the others
function square(rows) {
  const n = Math.max(0, ...rows.map(r => r[0].cells.length)), bare = Array.from({ length: n }, (_, x) => x).filter(x => rows.every(([b]) => !b.cells[x])); if (!bare.length || rows.length < 2) return;
  for (const r of rows) { const keep = (_, x) => !bare.includes(x); r[0].cells = r[0].cells.filter(keep); if (r[0].cellNotes) r[0].cellNotes = r[0].cellNotes.filter(keep); r[0].starts = r[0].starts?.map(s => s - bare.filter(x => x < s).length); r[0].text = lineUp(r[0], r[1], r[2].filter(keep)); }
}
const langIn = a => (/\b(?:language|lang|highlight-source|brush:)[-\s]?([a-z][\w+#-]{0,14})/i.exec(/class\s*=\s*["']([^"']*)/i.exec(a)?.[1] || '')?.[1] || '').toLowerCase();
function findClose(html, tag, from) {
  const re = new RegExp('</' + tag + '\\b', 'gi'); re.lastIndex = from;
  const m = re.exec(html); return m ? m.index : html.length;
}

// the parts that the buttons of a page open, by their id: where the button stands, where the part does, and whether the button says it is shut
function panelsOf(html) {
  const out = new Map(); if (!/\saria-controls\s*=/i.test(html)) return out; const at = new Map(); for (const m of html.matchAll(/<([a-z][a-z0-9]*)\b[^>]*?\sid\s*=[^>]*>/gi)) { const id = attrs(m[0]).id; if (id && !at.has(id)) at.set(id, { at: m.index, end: endOf(html, m[1].toLowerCase(), m.index + m[0].length)[0] }); }
  for (const m of html.matchAll(/<([a-z][a-z0-9]*)\b[^>]*?\saria-controls\s*=[^>]*>/gi)) { const a = attrs(m[0]), t = at.get((a['aria-controls'] || '').trim()); if (!t || !/^(?:button|summary|a)$/i.test(m[1]) && a.role !== 'button' || t.at < m.index || out.has(a['aria-controls'].trim())) continue; out.set(a['aria-controls'].trim(), { from: m.index, till: endOf(html, m[1].toLowerCase(), m.index + m[0].length)[1], ...t, shut: a['aria-expanded'] === 'false' && !('disabled' in a) }); }
  return out;
}

// data the page ships inside its scripts: json blobs, or `var x = [...]` literals that are valid json.
export function fromScripts(scripts) {
  const out = [];
  for (const { type, body, name, rows, text } of scripts) {
    if (text) { out.push({ kind: 'json', name, text }); continue; } if (rows) { out.push({ kind: 'data', name, rows, keys: [...new Set(rows.flatMap(r => Object.keys(r)))] }); continue; }
    if (body.length < 40 || body.length > 6e6) continue;
    if (/json/.test(type)) { try { walk(JSON.parse(body), '', out, 0); } catch {} continue; }
    const re = /(?:var|let|const|window\.)\s*([\w$.]+)\s*=\s*(?=[[{])/g;
    for (let m; (m = re.exec(body));) {
      const end = matchBracket(body, re.lastIndex);
      if (end < 0) continue;
      try { walk(JSON.parse(body.slice(re.lastIndex, end)), m[1], out, 0); re.lastIndex = end; } catch {}
    }
  }
  return out;
}
function matchBracket(s, i) {
  let depth = 0, str = 0;
  for (; i < s.length; i++) {
    const c = s[i];
    if (str) { if (c === '\\') i++; else if (c === str) str = 0; } else if (c === '"' || c === "'") str = c;
    else if (c === '[' || c === '{') depth++; else if (c === ']' || c === '}') { if (--depth === 0) return i + 1; }
  }
  return -1;
}
const flat = (o, pre = '', acc = {}, d = 0) => {
  for (const [k, v] of Object.entries(o)) {
    const key = pre ? pre + '.' + k : k;
    if (v == null || v === '') continue;
    if (Array.isArray(v)) { if (v.length && v.every(x => typeof x === 'string' || typeof x === 'number')) acc[key] = v.join(', '); } else if (typeof v === 'object') { if (d < 3) flat(v, key, acc, d + 1); } else acc[key] = String(v);
  }
  return acc;
};
const clean = s => decode(s.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
function walk(v, name, out, d) {
  if (d > 9 || v == null || typeof v !== 'object' || out.length > 4000) return;
  if (Array.isArray(v)) {
    const objs = v.filter(x => x && typeof x === 'object' && !Array.isArray(x)); if (objs.some(o => o['@type'] === 'ListItem')) return;
    if (objs.length > 1 && objs.length === v.length && !objs.every(o => o['@type'] === 'Question' || (o.question && o.answer))) {
      const rows = objs.map(o => flat(o)), keys = Object.keys(rows[0]).filter(k => rows.filter(r => k in r).length > rows.length * .6);
      if (keys.length) { out.push({ kind: 'data', name, rows: rows.map(r => Object.fromEntries(keys.filter(k => k in r).map(k => [k, clean(r[k])]))), keys }); }
    }
    for (const x of v) walk(x, name, out, d + 1);
    return;
  }
  const q = v.question || (v['@type'] === 'Question' && v.name), a = v.acceptedAnswer?.text || v.answer?.text || v.answer;
  if (typeof q === 'string' && typeof a === 'string') { out.push({ kind: 'qa', name: clean(q), text: clean(a) }); return; }
  for (const [k, x] of Object.entries(v)) {
    if (typeof x === 'string') { const t = clean(x); if (t.length > 60 && /\s/.test(t) && t.split(' ').length > 8) for (const p of t.length > 1200 ? t.match(/.{1,600}(?:[.!?] |$)/g) || [] : [t]) out.push({ kind: 'json', name: k, text: p.trim() }); } else walk(x, k, out, d + 1);
  }
}

// pdf: line ends come from the paper. in a text file they are the author's own, and a whole page is printed with them (lay)
export function fromPlain(text, pdf, marked) {
  const blocks = []; let head = [], colon = '';
  text = text.replace(/\r/g, '');
  // markdown keeps its headings, code and bullets
  if (marked && /^(?:#{1,6} |[-*] |\d+\. |```|> |\|)/m.test(text) || /^#{1,6} \S/m.test(text) && /^(?:```|[-*] |#{2,6} |\[\^[^\]\s]+\]:)/m.test(text)) return fromMarkdown(text);
  text = unprinted(text);
  // a hyphen between two lines of capitals stays on the page. keep its two
  // halves together so the usual hyphenated-word lookup can find it too.
  if (pdf) text = text.replace(/(?<=\p{Lu}{2})[-‐][ \t]*\r?\n[ \t]*(?=\p{Lu}{2})/gu, '-');
  // a form feed ends a page
  // a word cut at the end of a line
  const mend = mender(() => text), CUT = /(\p{L}+)-\n\s*(?=(\p{Ll}\p{L}*))/gu, mended = (_, a, b, at, all) => a + mend(all.slice(Math.max(0, at - 300), at) + a, b);
  const tabled = pdf && /[\x1d\x1e]/.test(text), paged = text.includes('\f'), sized = pdf && (text.match(/\x01\d/g) || []).length, ranks = pdf ? [...new Set([...text.matchAll(/\x01(\d)/g)].map(m => +m[1]))].sort() : [], holds = (h, num) => !pdf || !num || !h.num || num[1].startsWith(h.num + '.'), foremost = sized ? Math.min(...[...text.split('\f')[0].matchAll(/\x01(\d)/g)].map(m => +m[1])) : 0, seats = new Map(); let table = 0, over = false; let sheet = 1; const count = () => { for (const b of blocks) if (paged && !b.page) b.page = sheet; };
  for (const chunk of text.split(/\n\s*\n|(?=\f)/)) {
    if (chunk[0] === '\f') { count(); sheet++; }
    // what the place of the words on a printed page told: a table, a line that comes back on every page, a heading by its size
    const sign = pdf ? chunk.replace(/^\s+/, '')[0] : ''; if (sign === SIGN.row || sign === SIGN.head) { table++; let named = false; for (const line of chunk.trim().split('\n')) { const raw = line.slice(1).split(SIGN.cell).map(c => c.trim()), cells = []; for (const c of raw) cells.push(c === SIGN.same ? cells.at(-1) || '' : c); const isHead = line[0] === SIGN.head, once = raw.map(c => c === SIGN.same ? null : c), own = raw.filter(c => c && c !== SIGN.same), across = raw.filter(c => c === SIGN.same).length, wide = !isHead && raw.length > 2 && own.length === 1 && across > 1 && /\p{L}{3}/u.test(own[0]); named ||= isHead; if (wide) cells.fill(own[0]); const names = across > 1 && own.every(c => !/^\W*\d/.test(c)); const b = { kind: 'tr', cells, starts: wide ? [0] : raw.flatMap((c, i) => c === SIGN.same ? [] : [i]), table, head: isHead, group: wide, path: head.map(h => h.text), main: true }; b.text = lineUp(b, wide ? 'wide' : isHead || names ? 'head' : named && once.includes(null) ? 'down' : '', once); blocks.push(b); } colon = ''; continue; }
    if (sign === SIGN.over) { blocks.push({ kind: 'caption', text: chunk.trim().slice(1).trim(), of: table + 1, path: head.map(h => h.text), main: true }); colon = ''; continue; }
    if (sign === SIGN.plain && chunk.trim().startsWith(NOTICE)) { blocks.push({ kind: 'p', text: chunk.trim().slice(NOTICE.length).trim(), notice: true, path: [], main: true }); colon = ''; continue; }
    if (sign === SIGN.edge) { blocks.push({ kind: 'p', text: chunk.trim().slice(1).replace(/\s+/g, ' ').trim(), path: [], edge: true, main: false }); continue; }
    if (sign === SIGN.title) { const t = chunk.trim().slice(2).replace(/\s+/g, ' ').trim(), rank = ranks.indexOf(+chunk.trim()[1]) + 1, num = /^(\d+(?:\.\d+)*)\.?\s/.exec(t); if (!t) continue; // the largest line of the first page is the title over all of it. a heading without a number ranks like one with a number of the same size
      const first = !num && !over && sheet === 1 && +chunk.trim()[1] === foremost; if (first) over = true; const level = first ? 1 : num ? num[1].split('.').length + (over ? 1 : 0) : seats.get(rank) ?? Math.max(over ? 2 : 1, rank); if (num) seats.set(rank, Math.min(level, seats.get(rank) ?? 9)); head = head.filter(h => h.level < level && holds(h, num)); blocks.push({ kind: 'h', level: Math.min(6, level + 1), text: t, path: head.map(h => h.text), main: true }); head = [...head, { level, text: t, num: num?.[1] }]; colon = ''; continue; }
    if (sign === SIGN.plain) { blocks.push({ kind: 'p', text: chunk.trim().slice(1).replace(CUT, mended).replace(/\s+/g, ' ').trim(), path: head.map(h => h.text), main: true }); colon = ''; continue; }
    const t = chunk.replace(CUT, mended).replace(/\s+/g, ' ').trim(), own = chunk.replace(/^(?:[ \t\f]*\n)+|\s+$/g, ''), lay = !pdf && /\n|^\s|\S {2,}/.test(own) ? { lay: own } : {};
    if (!t) continue;
    if (colon && t.length < 160 && !/:$/.test(t)) { blocks.push({ kind: 'p', text: t, label: colon, path: head.map(h => h.text), main: true, ...lay }); colon = ''; continue; }
    colon = t.length < 60 && /\p{L}:$/u.test(t) ? t : ''; if (colon) { blocks.push({ kind: 'dt', text: t, path: head.map(h => h.text), main: true }); continue; }
    if (t.length < 80 && !(tabled && captions(t)) && /^(\d+(\.\d+)*\.?\s+)?(\d{3}\s+)?\p{Lu}/u.test(t) && !/[.,;:]$|@|:/.test(t) && !/\s\d+$/.test(t) && t.split(' ').length < 9) {
      // numbered headings nest: 10.4.5 sits under 10.4
      // where headings are told by their size, a short line of the usual size is none unless it has a number
      const num = /^(\d+(?:\.\d+)*)\.?\s/.exec(t); if (!num && sized > 2) { blocks.push({ kind: 'p', text: t, path: head.map(h => h.text), main: true, ...lay }); continue; } const level = num ? num[1].split('.').length + (over ? 1 : 0) : over ? 2 : 1; if (!num) head = over ? head.slice(0, 1) : [];
      head = head.filter(h => h.level < level && holds(h, num)); const up = head.map(h => h.text); head = [...head, { level, text: t, num: num?.[1] }];
      blocks.push({ kind: 'h', level: level + 1, text: t, path: up, main: true }); continue;
    }
    blocks.push({ kind: 'p', text: t, path: head.map(h => h.text), main: true, ...lay });
  }
  count(); if (table) { nameTables(blocks); if (pdf) afloat(blocks, over); } homes(blocks);
  // the first line is a title when it stands over something. a text of one line has none
  if (sized) { const T = blocks.filter(b => b.kind === 'h' && (b.page || 1) === 1), top = Math.min(...T.map(b => b.level)), own = T.find(b => b.level === top); if (own) return { title: own.text.slice(0, 120), desc: '', blocks, scripts: [], ...written(blocks) }; }
  const first = blocks[0], titled = first && (first.kind === 'h' || blocks.length > 1 && first.text.length < 90 && !/[.!?…:;,]$/.test(first.text));
  return { title: titled ? first.text.slice(0, 120) : '', desc: '', blocks, scripts: [], ...written(blocks) };
}

// what kind of reply is this? a refusal ends the visit, an empty shell is the only thing worth opening a browser for.
const WALL = /verify (?:that )?you(?:'| a|’)re (?:a )?human|are you a (?:robot|human)|prove your humanity|(?:checking|check) your browser|complete the (?:captcha|security check)|you(?:'ve| have) been blocked|access to this page has been denied|(?<=^\W*|[.!?:|]\s+)access denied(?=\W*$|[.!:|]|\s+[–—-]|\s+you\b)|enable javascript and cookies|unusual traffic|request (?:was |has been )?blocked/im;
// a page that writes about such a message quotes it, or says when it shows up, and goes on about something else
const ABOUT_WALL = /human|robot|\bbots?\b|browser|captcha|javascript|cookie|secur|verif|access|denied|block|traffic|request|ray id|reference|incident|support|network|administrator|permission|\bip\b|moment|automat|website|this (?:page|site)|try again|refresh|reload|enable|continue|copyright|©/i, QUOTED = /[“„"][^“”„"\n]{0,200}[”“"]|[‘'](?<!\p{L}['‘])[^‘’'\n]{0,200}[’'](?!\p{L})/gu, WHENEVER = /^\W*(?:if|when|whenever|why|how|what|pokud|když|jestliže)\b/i;
function walled(doc) {
  const seen = doc.blocks.filter(b => !b.hidden && b.kind !== 'pre').slice(0, 60), parts = b => b.text.match(/[^.!?…]+(?:[.!?…]+|$)/g) || [], own = seen.map(b => parts(b).filter(s => !WHENEVER.test(s)).join(' ').replace(QUOTED, ' ')).join('\n');
  if (!WALL_TITLE.test(doc.title) && !WALL.test(doc.title.replace(QUOTED, ' ')) && !WALL.test(own)) return false;
  return seen.filter(b => !b.edge && b.kind !== 'h').flatMap(parts).filter(s => s.trim().length > 24 && s.trim().split(/\s+/).length > 4 && !ABOUT_WALL.test(s)).length < 2;
}
const WALL_TITLE = /^\W*(?:client challenge|just a moment|attention required|access denied|robot check|security (?:check|verification)|bot (?:check|verification)|human verification|pardon our interruption|ddos-guard|one moment|verifying)/i;
const WALL_CODE = /challenge-platform|cf-chl|_Incapsula_|px-captcha|captcha-delivery|awsWafCookie|awswaf\.com|\/_fs-ch-/;
const EMPTY = { docx: 'a Word document', odt: 'a text document', xlsx: 'a workbook', ods: 'a workbook', pptx: 'a presentation', odp: 'a presentation', epub: 'a book' };
export function refusal(page, doc) {
  if (page.refused) return page.refused;
  // asking whether a person is there is no plain refusal, whatever number it comes with
  const s = page.status; if (s >= 400 && s !== 429 && (page.wall || /^\W*(?:just a moment|client challenge|robot check|(?:bot|human) (?:check|verification))/i.test(doc?.title || ''))) return `shows a bot check (${s})`;
  if (s >= 400) return ({ 401: 'asks for a login', 402: 'asks for payment', 403: 'refused', 404: 'has no such page', 410: 'has no such page', 429: 'asks to slow down', 451: 'refused', 503: 'is not available' }[s] || 'answered with an error') + ` (${s})`;
  if (page.error) return /^(?:is|needs|timed|sends|keeps|leads|was not) /.test(page.error) ? page.error : `could not be reached (${page.error})`;
  const other = !doc.form && page.type !== 'pdf' && otherwise(page.body || ''); if (other) return `sent ${other}, and this reader does not take those`;
  if (page.type !== 'html') { return doc.blocks.length ? '' : page.type === 'pdf' ? page.told ? 'sent a PDF without any text in it, and OCR read none off its pages' : SCAN + (reads() ? '. --ocr reads the words off its pages, on this machine' : '') : EMPTY[page.type] ? `sent ${EMPTY[page.type]} without any text in it${page.pictures || page.unread ? ', only pictures or other parts that are not read' : ''}` : 'sent an empty file'; }
  if (page.wall || (doc.size < 1500 && walled(doc)) || (doc.size < 600 && WALL_CODE.test(page.body))) return 'shows a bot check';
  return '';
}
const PASSWORD = /<input\b[^>]*\btype\s*=\s*["']?password/i;
const LOGIN = /log ?[io]n|sign ?in|přihl[aá]/i;
const ABOUT_LOGIN = /log(?:ged)? ?[io]n|sign(?:ed)? ?(?:in|up)|password|user ?name|your account|(?:an|no|create|need) account|registe?r|forgot|members only|private|restricted|authori[sz]ed|cookies?|javascript|přihl[aá]|hesl[oa]|účet|registr/i;
// a password field and nothing said beside it is a login: 'only'. a page that also says something to everybody is a page: 'beside'.
// this looks at the page alone, so that every question about it, in any order, gets the same page
export function wantsLogin(page, doc) {
  if (page.type !== 'html' || doc.size >= 1500 || !PASSWORD.test(page.body)) return '';
  const open = doc.blocks.some(b => !b.edge && !b.hidden && b.kind !== 'h' && !ABOUT_LOGIN.test(b.text) && (b.cells ? b.cells.filter(Boolean).length > 1 : (b.text.length > 24 && /[.!?…]["”’)]*$/.test(b.text)) || (/\d/.test(b.text) && b.text.length > 11 && !/©|\(c\)|copyright|version/i.test(b.text))));
  return open ? 'beside' : doc.size < 200 || LOGIN.test(doc.title + ' ' + doc.blocks.filter(b => b.kind === 'h').map(b => b.text).join(' ')) || LOGIN.test(page.url || '') ? 'only' : 'beside';
}
// nothing for a reader to read: no text, or only a word about loading and scripts
export const blank = doc => !doc.blocks.some(b => !b.hidden && !b.edge && b.kind !== 'h' && /[\p{L}\p{N}]/u.test(b.text) && b.text !== doc.title && !(b.text.length < 200 && /javascript|(?<!\p{L})(?:loading|načítá\p{L}*|please wait|moment)(?!\p{L})/iu.test(b.text)));
// 2: a page that is nothing until its script runs. 1: so little text that the script may add some. 0: a page
// the frames a visitor sees in a page, by their markup. one that is hidden, tiny or without an address shows nothing to read
// inline: what it shows is written out in its own address, text/html above all. it is only recognised, never taken apart. a picture there holds no text, and an
// empty one shows nothing. where such an address has a bare ">" in it the tag was cut there, and it counts as markup that stands in the page, like srcdoc
const WRITTEN = /^data:(?:text\/(?:html|plain)|application\/xhtml\+xml|(?=[;,]))[^,]*,(?!(?:\s|%(?:09|0a|0d|20))*$)/i;
export function framesOf(html) {
  const out = []; if (!/<i?frame\b/i.test(html)) return out; const bare = html.replace(/<!--[^]*?-->|<(script|noscript|template|style|textarea)\b[^]*?<\/\1\s*>/gi, ' ');
  for (const m of bare.matchAll(/<(?:iframe|frame)\b[^>]*>/gi)) { const a = attrs(m[0]), src = decode((a.src || a['data-src'] || '').trim()), small = x => /^\s*\d+(?:px)?\s*$/.test(x || '') && parseInt(x) <= 40, css = a.style || '', inline = !a.srcdoc && WRITTEN.test(src); if (!src && !a.srcdoc || /^(?:about:|javascript:|data:|blob:)/i.test(src) && !a.srcdoc && !inline || 'hidden' in a || a['aria-hidden'] === 'true' || small(a.width) || small(a.height) || /display\s*:\s*none|visibility\s*:\s*hidden|(?<![-\w])(?:width|height)\s*:\s*[0-3]?\d(?:px)?\s*(?:;|$)/i.test(css)) continue; out.push({ src, ...(a.srcdoc || /^["']data:/i.test(src) ? { inside: true } : inline ? { inline } : {}) }); }
  return out;
}
export function shell(page, doc) {
  // a page that asks for a password is finished: what is behind it is not for a browser to fetch either
  if (page.type !== 'html' || doc.size >= 2500 || PASSWORD.test(page.body)) return 0; const scripts = (page.body.match(/<script\b(?![^>]*json)/gi) || []).length; if (!scripts) return 0;
  const empty = /<(?:div|main|app-root)[^>]*(?:id=["']?(?:root|app|__next|__nuxt|main|application|react\w*)["']?)?[^>]*>\s*<\/(?:div|main|app-root)>/i.test(page.body);
  // "This domain is for use in documentation examples.": short, and finished
  const said = doc.blocks.some(b => !b.edge && b.text.length > 60 && /[.!]$/.test(b.text) && !/javascript|loading|načítá|please wait/i.test(b.text));
  return (doc.size < 200 && !said) || (doc.size < 1200 && (/javascript/i.test(doc.nojs) || /\b(?:loading|načítá)/i.test(doc.blocks.map(b => b.text).join(' ').slice(0, 400)) || empty)) ? 2 : 1;
}

function fromMarkdown(text) {
  const blocks = [], path = []; let buf = [], list = 0, ids = 0, title = '';
  // markdown may carry html of its own
  const bare = t => decode(t.replace(/<\/?[a-z][^>]*>/gi, ' ')).replace(/^(?:>\s?)+/, '').replace(/[ \t]+/g, ' ').trim();
  // "[^1]" points at the line that opens with "[^1]:"
  const push = b => { if (b.kind !== 'pre' && b.text.includes('[^')) { const own = /^\[\^([^\]\s]+)\]:\s*/.exec(b.text); if (own) { b.ids = ['fn:' + own[1]]; } const to = [...b.text.slice(own?.[0].length || 0).matchAll(/\[\^([^\]\s]+)\]/g)].map(m => 'fn:' + m[1]); if (to.length) b.notes = to; } if (b.kind !== 'pre') { if (/\]\(|:\/\//.test(b.text)) b.source = b.text; b.text = bare(b.text); } if (b.text) blocks.push({ path: path.map(p => p.text), link: 0, main: true, ...b }); };
  const flush = () => { const t = buf.join(' ').replace(/\s+/g, ' ').trim(); buf = []; if (t) push({ kind: 'p', text: t }); };
  // how far an item is set in says which one it belongs to
  const deep = [], nest = l => { const at = /^\s*/.exec(l.replace(/\t/g, '    '))[0].length, n = /^\s*(\d+)[.)]/.exec(l)?.[1]; while (deep.length && deep.at(-1).at >= at) deep.pop(); const up = deep.at(-1); deep.push({ at, i: blocks.length }); return { lists: [list, ...deep.slice(1).map((_, d) => list + '.' + (d + 1))], ...(deep.length > 1 ? { depth: deep.length - 1, parent: up.i } : {}), ...(n ? { n: +n } : {}) }; };
  const L = text.split('\n');
  for (let i = 0; i < L.length; i++) {
    const l = L[i], h = /^(#{1,6})\s+(.*?)\s*#*$/.exec(l), li = /^\s*(?:[-*+]|\d+[.)])\s+(.*)/.exec(l); if (!list) deep.length = 0;
    if (/^\s*(?:```|~~~)/.test(l)) { flush(); const from = i + 1, code = /^\s*(?:```|~~~)\s*([\w+#-]+)/.exec(l)?.[1]?.toLowerCase(); while (++i < L.length && !/^\s*(?:```|~~~)/.test(L[i])); push({ kind: 'pre', text: L.slice(from, i).join('\n'), ...(code ? { lang: code } : {}) }); continue; }
    if (h) { flush(); list = 0; const level = h[1].length; while (path.length && path.at(-1).level >= level) path.pop(); push({ kind: 'h', level, text: h[2], path: path.map(p => p.text) }); path.push({ level, text: shortHeading(bare(h[2])) }); title ||= bare(h[2]); continue; }
    if (/^\s*\|.*\|\s*$/.test(l)) { flush(); const table = 'm' + ++ids, from = i; while (/^\s*\|.*\|\s*$/.test(L[i + 1] || '')) i++; for (let j = from; j <= i; j++) { const cells = L[j].trim().slice(1, -1).split('|').map(c => c.trim()); if (cells.every(c => /^:?-+:?$/.test(c))) continue; push({ kind: 'tr', cells, text: cells.join(' | '), table, head: j === from }); } continue; }
    if (li) { flush(); list ||= ++ids; let t = li[1]; while (/^\s{2,}\S/.test(L[i + 1] || '') && !/^\s*(?:[-*+]|\d+[.)])\s/.test(L[i + 1])) t += ' ' + L[++i].trim(); push({ kind: 'li', text: t, list, ...nest(l) }); continue; }
    if (/^\[\^[^\]\s]+\]:/.test(l)) { flush(); list = 0; buf.push(l); while (/^\s{2,}\S/.test(L[i + 1] || '') || L[i + 1]?.trim() && !/^(?:\[\^|#|\s*(?:[-*+]|\d+[.)])\s|\s*[|`~])/.test(L[i + 1])) buf.push(L[++i]); flush(); continue; }
    if (!l.trim()) { flush(); if (!/^\s*(?:[-*+]|\d+[.)])\s/.test(L[i + 1] || '')) list = 0; } else buf.push(l);
  }
  flush(); nameTerms(blocks); homes(blocks);
  return { title, desc: '', blocks, scripts: [], ...written(blocks) };
}
