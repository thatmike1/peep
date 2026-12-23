import { unprinted } from './lex.js';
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
const SKIP = new Set(['script', 'style', 'noscript', 'svg', 'iframe', 'select', 'object', 'canvas', 'math']);
const INLINE = new Set(['a', 'abbr', 'b', 'bdi', 'cite', 'code', 'data', 'del', 'dfn', 'em', 'font', 'i', 'ins', 'kbd', 'label', 'mark', 'q', 's', 'samp', 'small', 'span', 'strong', 'sub', 'sup', 'time', 'tt', 'u', 'var', 'wbr', 'faceplate-number', 'faceplate-timeago', 'img', 'input']);
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr', 'path', 'use']);
const EDGE = new Set(['nav', 'footer', 'aside', 'menu', 'dialog', 'form', 'button']);
// a heading counts until the box it stands in is closed, so a sidebar title never names the text after it.
// a section that ends with its heading was only the wrapping of that heading
const BOX = new Set(['nav', 'footer', 'aside', 'menu', 'dialog', 'form', 'template', 'article', 'section', 'details']);
const STRUCK = /\ue000[^\ue001]*\ue001/g;
const dense = s => s.replace(/\s+/g, '').length;
const tidy = s => decode(s).replace(/[\s\u00ad\u200b]+/g, ' ').replace(/ ([,.;:!?)])(?=\s|$)/g, '$1').trim();

export function fromHtml(html) {
  const blocks = [], scripts = [], path = [], boxes = [], tables = [], lists = [], terms = [];
  let title = '', desc = '', nojs = '', buf = '', linkChars = 0, pre = 0, inLink = 0, kind = 'p', edge = 0, said = 0, headed = -1, i = 0, inTitle = false, main = 0, ids = 0, hidden = 0, marks = [], coming = [], notes = [], link = null, lang = '';
  const push = b => { const d = terms.filter(x => x.in && x.names.length), l = lists.at(-1), s = boxes.findLast(x => x.label);
    // a term listed inside the definition of another keeps both names
    if (d.length) b.label = d.map(x => x.names.join(', ')).join(' > '); else if (s && b.kind !== 'summary') b.label = s.label;
    if (l && b.kind !== 'h') { b.list = l.id; b.lists = lists.map(x => x.id); if (lists.length > 1) b.depth = lists.length - 1; if (l.parent >= 0) b.parent = l.parent; if (b.kind === 'li') { l.last = blocks.length; if (l.ordered) b.n = l.n; } }
    if (terms.length > 1 && b.kind !== 'h') b.deep = terms.length - 1;
    if (hidden) b.hidden = true; if (b.kind !== 'h') said++;
    // where a footnote link goes, and which block it finds there
    if (marks.length) { b.ids = marks; marks = []; } if (notes.length) { b.notes = notes; notes = []; }
    blocks.push({ path: path.map(p => p.text), edge: edge > 0, link: 0, main: main > 0, ...b }); };
  const flush = () => {
    let raw = buf, full = ''; buf = '';
    if (raw.includes('\ue000')) { full = tidy(raw.replace(/\ue000/g, '~~').replace(/\ue001/g, '~~')); raw = raw.replace(STRUCK, ' '); }
    const links = linkChars; linkChars = 0;
    if (!raw || !/\S/.test(raw)) return;
    let text = kind === 'pre' ? decode(raw).replace(/[ \t]+$/gm, '').replace(/^\n+|\s+$/g, '') : tidy(raw);
    text = text.replace(/\s*(?:¶|\[edit\]|\[editovat[^\]]*\]|)$/, ''); if (/^(?:h[1-6]|dt)$/.test(kind)) text = text.replace(/(?:\s*#(?:\s*TOC)?)+$/, '');
    // placeholders of an unfilled template, and embedded files written out as text
    if (!text || /^\{\{[^}]*\}\}$/.test(text) || (text.length > 800 && !/\s/.test(text))) return;
    if (/^h[1-6]$/.test(kind)) {
      const level = +kind[1], floor = boxes.at(-1)?.depth || 0;
      while (path.length > floor && path.at(-1).level >= level) path.pop();
      const up = path.map(p => p.text); path.push({ level, text: text.slice(0, 140) });
      push({ kind: 'h', level, text, path: up }); headed = said;
      return;
    }
    if (kind === 'dt') { const d = terms.at(-1); if (d) { d.names.push(text); } }
    if (kind === 'summary' && boxes.at(-1)?.tag === 'details') { push({ kind, text }); boxes.at(-1).label = text.slice(0, 200); return; }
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
    push({ kind, text, link: links / (dense(raw) || 1), ...(full ? { raw: full } : {}), ...(kind === 'pre' && lang ? { lang } : {}) });
  };
  const endCell = t => { if (!t.cell) return; const cell = buf.slice(t.from), full = cell.includes('\ue000') ? tidy(cell.replace(/[\ue000\ue001]/g, '~~')) : ''; t.row.push({ text: tidy(cell.replace(STRUCK, ' ')), ...(full ? { raw: full } : {}), th: t.cell.th, span: t.cell.span, rows: t.cell.rows }); t.cell = null; buf += ' '; };
  const endRow = t => { endCell(t); const row = t.row; t.row = []; if (!row.length || t.loose) { kind = 'p'; flush(); return; }
    buf = ''; const cells = [], th = [];
    // a cell reaching over several rows or columns is repeated, so every row stands on its own
    const once = [], carry = () => { while (t.down[cells.length]?.left) { const d = t.down[cells.length]; d.left--; th.push(d.th); cells.push(d.text); once.push(null); } };
    for (const c of row) { carry(); once.push(c.text, ...Array(c.span - 1).fill(null)); for (let k = 0; k < c.span; k++) { if (c.rows > 1) t.down[cells.length] = { text: c.text, left: c.rows - 1, th: c.th }; cells.push(c.text); th.push(c.th); } }
    carry();
    if (!cells.some(Boolean)) return;
    const wide = cells.length > 1 && new Set(cells).size === 1, isHead = th.length > 0 && !wide && (t.thead || (th.every(Boolean) && cells.length > 1));
    // a cell reaching over several columns is printed once, except in a header, where the columns have to line up
const old = row.some(c => c.raw) ? row.map(c => c.raw || c.text).join(' | ') : '';
    const b = { kind: 'tr', cells, table: t.id, head: isHead, group: wide && th.every(Boolean), ...(old ? { raw: old } : {}) }; t.rows.push([b, wide ? 'wide' : isHead ? 'head' : t.down.length ? 'down' : '', once]);
    b.text = lineUp(...t.rows.at(-1)); push({ ...b, link: linkChars / (dense(b.text) || 1) }); t.rows.at(-1)[0] = blocks.at(-1); linkChars = 0; };
  const n = html.length;
  while (i < n) {
    const lt = html.indexOf('<', i);
    if (lt < 0) { buf += html.slice(i); break; }
    if (lt > i) {
      const t = html.slice(i, lt);
      if (inTitle) title ||= decode(t).replace(/\s+/g, ' ').trim();
      else { buf += t; if (inLink) linkChars += dense(t); }
    }
    if (html.startsWith('<!--', lt)) { const e = html.indexOf('-->', lt + 4); i = e < 0 ? n : e + 3; continue; }
    // find the end of the tag, stepping over quoted attribute values
    let e = lt + 1, quote = 0;
    for (; e < n; e++) {
      const c = html.charCodeAt(e);
      if (quote) { if (c === quote) quote = 0; } else if ((c === 34 || c === 39) && html.charCodeAt(e - 1) === 61) quote = c; else if (c === 62) break;
    }
    const m = /^<(\/?)([a-zA-Z][\w:-]*)/.exec(html.slice(lt, lt + 40));
    if (!m) { if (html[lt + 1] !== '!' && html[lt + 1] !== '?') { buf += '<'; i = lt + 1; } else i = e + 1; continue; }
    const close = !!m[1], tag = m[2].toLowerCase();
    i = e + 1;
    if (coming.length) { marks.push(...coming); coming = []; }
    if (!close) { const id = /\sid\s*=\s*["']?([^"'\s>]+)/i.exec(html.slice(lt, Math.min(e, lt + 600)))?.[1]; if (id) (INLINE.has(tag) ? marks : coming).push(id); }
    // text that is struck out has been taken back
    if ((tag === 'del' || tag === 's' || tag === 'strike') && !close) { const end = findClose(html, tag, i), x = html.indexOf('>', end); if (end < n && end - i < 2000) { const gone = html.slice(i, end).replace(/<[^>]+>/g, ' '); if (/\S/.test(gone) && !inTitle) buf += '\ue000' + gone.trim() + '\ue001'; i = x < 0 ? n : x + 1; continue; } }
    if (SKIP.has(tag) && !close) {
      const attrs = html.slice(lt, e);
      if (attrs.endsWith('/')) continue;
      const end = findClose(html, tag, i);
      if (tag === 'script' && !/\bsrc=/.test(attrs)) scripts.push({ type: (/\btype="?([^"\s>]+)/.exec(attrs) || [])[1] || '', body: html.slice(i, end) });
      if (tag === 'noscript') nojs += html.slice(i, Math.min(end, i + 2000)).replace(/<[^>]+>/g, ' ') + ' ';
      if (tag === 'math') { const alt = /\balttext="([^"]*)"/.exec(attrs); if (alt) buf += ' ' + alt[1] + ' '; }
      i = html.indexOf('>', end); i = i < 0 ? n : i + 1; continue;
    }
    if (tag === 'title') { inTitle = !close && !title; continue; }
    if (tag === 'meta') {
      const a = html.slice(lt, e);
      if (!desc && /(?:name|property)="?(?:og:)?description/i.test(a)) desc = decode((/content="([^"]*)"/i.exec(a) || /content='([^']*)'/i.exec(a) || [])[1] || '').replace(/\s+/g, ' ').trim();
      continue;
    }
    if (tag === 'a') { inLink = close ? 0 : 1; if (!close) { const to = /\shref\s*=\s*["']?#([^"'\s>]+)/i.exec(html.slice(lt, e))?.[1]; link = to ? { to, from: buf.length } : null; } else if (link) { const t = buf.slice(link.from).replace(/[\s()[\]]/g, ''); if (t && t.length < 4) { notes.push(link.to); if (/^\d+$/.test(t)) buf = buf.slice(0, link.from) + '[' + t + ']'; } link = null; } continue; }
    if (tag === 'br') { buf += kind === 'pre' ? '\n' : ' '; continue; }
    if (INLINE.has(tag)) continue;
    const t = tables.at(-1);
    if (tag === 'table') {
      if (!close) { if (t && !t.loose) { t.loose = true; t.cell = null; for (const c of t.row) push({ kind: 'p', text: c.text || '·' }); t.row = []; } flush(); tables.push({ id: ++ids, row: [], down: [], cell: null, thead: false, rows: [] }); }
      else if (t) { if (t.row.length || t.cell) endRow(t); square(t.rows); tables.pop(); }
      kind = 'p'; continue;
    }
    if (t && !t.loose) {
      if (tag === 'thead') { t.thead = !close; continue; }
      if (tag === 'tbody' || tag === 'tfoot') { t.thead = false; continue; }
      if (tag === 'caption') { if (!close) { buf = ''; t.caption = true; } else if (t.caption) { t.caption = false; const text = tidy(buf); buf = ''; linkChars = 0; if (text) push({ kind: 'caption', text, of: t.id }); } continue; }
      if (tag === 'tr') { if (t.caption) { t.caption = false; const text = tidy(buf); buf = ''; if (text) push({ kind: 'caption', text, of: t.id }); } if (t.row.length || t.cell) endRow(t); else flush(); continue; }
      if (tag === 'td' || tag === 'th') {
        endCell(t); if (close) continue;
        const a = html.slice(lt, e), num = x => Math.min(60, Math.max(1, +(new RegExp(x + '=["\']?(\\d+)', 'i').exec(a)?.[1] || 1)));
        t.cell = { th: tag === 'th', span: num('colspan'), rows: num('rowspan') }; t.from = buf.length; continue;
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
    if (tag === 'ul' || tag === 'ol') { if (close) lists.pop(); else lists.push({ id: ++ids, parent: lists.at(-1)?.last ?? -1, ordered: tag === 'ol', n: 0 }); }
    if (tag === 'dl') { if (close) terms.pop(); else terms.push({ names: [], in: false, used: false }); }
    if (tag === 'li' && lists.length) { const l = lists.at(-1); l.item = !close; if (!close) l.n = +(/\svalue\s*=\s*["']?(\d+)/i.exec(html.slice(lt, e))?.[1] || l.n + 1); }
    if (tag === 'dd' && terms.length) { terms.at(-1).in = !close; terms.at(-1).used = true; }
    if (tag === 'dt' && !close && terms.length) { const d = terms.at(-1); d.in = false; if (d.used) { d.names = []; d.used = false; } }
    if (BOX.has(tag) || EDGE.has(tag)) {
      if (!close) { const apart = tag === 'template' || tag === 'dialog'; boxes.push({ tag, depth: apart ? 0 : path.length, outer: apart ? path.splice(0) : null }); if (EDGE.has(tag)) edge++; if (tag === 'template') hidden++; }
      else if (boxes.some(b => b.tag === tag)) for (let b; (b = boxes.pop());) { if (b.outer) path.splice(0, path.length, ...b.outer); else if (!(/^(?:section|article)$/.test(b.tag) && path.length && said === headed)) path.length = Math.min(path.length, b.depth); if (EDGE.has(b.tag)) edge--; if (b.tag === 'template') hidden--; if (b.tag === tag) break; }
    }
    kind = close || VOID.has(tag) ? (!close && VOID.has(tag) ? 'p' : tag !== 'li' && lists.length && !close ? 'li' : 'p') : tag;
    if (kind === 'div' || kind === 'section') kind = 'p';
  }
  flush();
  // a question set as plain text (an accordion button, a bold line) names the answer that follows it
  let ask = null, left = 0;
  for (const b of blocks) {
    if (b.kind !== 'pre' && b.text.length < 180 && /\?["”]?$/.test(b.text) && b.link < .5) { ask = b.kind === 'h' ? null : b.text; left = 4; b.asks = true; } else if (b.kind === 'h') ask = null;
    else if (ask && left-- > 0 && !b.label) b.label = ask;
  }
  nameTerms(blocks);
  // "not allowed: / drones": an item is read under the items above it
  for (const b of blocks) if (b.kind === 'li' && b.parent >= 0 && !b.label && blocks[b.parent].text.length < 200) b.label = (blocks[b.parent].label && blocks[b.parent].parent >= 0 ? blocks[b.parent].label + ' > ' : '') + blocks[b.parent].text;
  // reference pages that open every entry with a small table: "Syntax: | proxy_buffering on | off;"
  let entry = ''; for (const b of blocks) { if (b.kind === 'h') entry = ''; const s = b.cells && /^syntax\W*$/i.test(b.cells[0] || '') && /[\p{L}_][\p{L}\p{N}_-]+/u.exec(b.cells[1] || ''); if (s) entry = s[0]; if (entry && !b.label) b.label = entry; }
  return { title, desc, blocks, scripts, nojs: tidy(nojs) };
}
// "--compressed", "28" or "Maximum length of a string" on a line of its own, with its explanation in the lines below
function nameTerms(blocks) {
  const term = b => b.kind !== 'h' && b.kind !== 'pre' && b.kind !== 'tr' && !b.edge && b.text.length < 90 && /^(?:--?[a-z\d#:][^.!?]*|\d{1,4})$/i.test(b.text), many = blocks.filter((b, i) => term(b) && blocks[i + 1]?.kind === 'p').length > 3;
  let name = null, list = 0;
  blocks.forEach((b, i) => { const n = blocks[i + 1];
    if (b.kind === 'h' || b.kind === 'dt') { name = null; return; }
    if (many && term(b) && n && !term(n)) { b.kind = 'dt'; name = b.text; list = 0; return; }
    if (b.kind === 'li' && n?.kind === 'p' && n.list === b.list && b.text.length < 120 && !/[.!?:;,]$/.test(b.text)) { b.asks = true; name = b.text; list = b.list; return; }
    if (list && (b.list !== list || b.kind === 'li')) name = null;
    if (name && !b.label && b.kind !== 'tr') b.label = name; });
}
const codeLike = t => { const l = t.split('\n').filter(x => x.trim()); return l.filter(x => /[;{}()=<>]\s*$|^\s*(?:\$|#|\/\/|import |from |const |let |var |def |return |if |for )/.test(x)).length > l.length * .3; };
// a row as a line. an empty cell keeps its place: "Friday | 08:00 |" has no closing time, and that has to show. a cell that reaches
// over several columns is printed once, except where that would move the cells after it out of line
const lineUp = (b, how, once) => (how === 'wide' ? [b.cells[0]] : how === 'head' ? once.map(c => c ?? '') : how === 'down' || (once.includes(null) && b.cells.some(c => !c)) ? b.cells : once.filter(c => c !== null)).join(' | ').trim();
// columns that are empty from top to bottom only make room between the others
function square(rows) {
  const n = Math.max(0, ...rows.map(r => r[0].cells.length)), bare = Array.from({ length: n }, (_, x) => x).filter(x => rows.every(([b]) => !b.cells[x])); if (!bare.length || rows.length < 2) return;
  for (const r of rows) { const keep = (_, x) => !bare.includes(x); r[0].cells = r[0].cells.filter(keep); r[0].text = lineUp(r[0], r[1], r[2].filter(keep)); }
}
const langIn = a => (/\b(?:language|lang|highlight-source|brush:)[-\s]?([a-z][\w+#-]{0,14})/i.exec(/class\s*=\s*["']([^"']*)/i.exec(a)?.[1] || '')?.[1] || '').toLowerCase();
function findClose(html, tag, from) {
  const re = new RegExp('</' + tag + '\\b', 'gi'); re.lastIndex = from;
  const m = re.exec(html); return m ? m.index : html.length;
}

// data the page ships inside its scripts: json blobs, or `var x = [...]` literals that are valid json.
export function fromScripts(scripts) {
  const out = [];
  for (const { type, body } of scripts) {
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
export function fromPlain(text, pdf) {
  const blocks = []; let head = [], colon = '';
  text = text.replace(/\r/g, '');
  // markdown keeps its headings, code and bullets
  if (/^#{1,6} \S/m.test(text) && /^(?:```|[-*] |#{2,6} )/m.test(text)) return fromMarkdown(text);
  text = unprinted(text);
  // a form feed ends a page
  const paged = text.includes('\f'); let sheet = 1; const count = () => { for (const b of blocks) if (paged && !b.page) b.page = sheet; };
  for (const chunk of text.split(/\n\s*\n|(?=\f)/)) {
    if (chunk[0] === '\f') { count(); sheet++; }
    const t = chunk.replace(/(\p{L})-\n\s*(\p{Ll})/gu, '$1$2').replace(/\s+/g, ' ').trim(), own = chunk.replace(/^(?:[ \t\f]*\n)+|\s+$/g, ''), lay = !pdf && /\n|^\s|\S {2,}/.test(own) ? { lay: own } : {};
    if (!t) continue;
    if (colon && t.length < 160 && !/:$/.test(t)) { blocks.push({ kind: 'p', text: t, label: colon, path: head.map(h => h.text), main: true, ...lay }); colon = ''; continue; }
    colon = t.length < 60 && /\p{L}:$/u.test(t) ? t : ''; if (colon) { blocks.push({ kind: 'dt', text: t, path: head.map(h => h.text), main: true }); continue; }
    if (t.length < 80 && /^(\d+(\.\d+)*\.?\s+)?(\d{3}\s+)?\p{Lu}/u.test(t) && !/[.,;:]$|@|:/.test(t) && !/\s\d+$/.test(t) && t.split(' ').length < 9) {
      // numbered headings nest: 10.4.5 sits under 10.4
      const num = /^(\d+(?:\.\d+)*)\.?\s/.exec(t), level = num ? num[1].split('.').length : 1; if (!num) head = [];
      head = head.filter(h => h.level < level); const up = head.map(h => h.text); head = [...head, { level, text: t }];
      blocks.push({ kind: 'h', level: level + 1, text: t, path: up, main: true }); continue;
    }
    blocks.push({ kind: 'p', text: t, path: head.map(h => h.text), main: true, ...lay });
  }
  count();
  return { title: blocks[0]?.text.slice(0, 120) || '', desc: '', blocks, scripts: [] };
}

// what kind of reply is this? a refusal ends the visit, an empty shell is the only thing worth opening a browser for.
const WALL = /verify (?:that )?you(?:'| a|’)re (?:a )?human|are you a (?:robot|human)|prove your humanity|(?:checking|check) your browser|complete the (?:captcha|security check)|you(?:'ve| have) been blocked|access (?:to this page has been )?denied|enable javascript and cookies|unusual traffic|request (?:was |has been )?blocked/i;
const WALL_TITLE = /^\W*(?:client challenge|just a moment|attention required|access denied|robot check|security (?:check|verification)|bot (?:check|verification)|human verification|pardon our interruption|ddos-guard|one moment|verifying)/i;
const WALL_CODE = /challenge-platform|cf-chl|_Incapsula_|px-captcha|captcha-delivery|awsWafCookie|awswaf\.com|\/_fs-ch-/;
export function refusal(page, doc) {
  if (page.refused) return page.refused;
  const s = page.status; if (s >= 400) return ({ 401: 'asks for a login', 402: 'asks for payment', 403: 'refused', 404: 'has no such page', 410: 'has no such page', 429: 'asks to slow down', 451: 'refused', 503: 'is not available' }[s] || 'answered with an error') + ` (${s})`;
  if (page.error) return /^(?:is|needs|timed|sends|keeps|leads) /.test(page.error) ? page.error : `could not be reached (${page.error})`;
  if (page.type !== 'html') return doc.blocks.length ? '' : page.type === 'pdf' ? 'sent a PDF without any text in it, probably a scan' : 'sent an empty file';
  const text = doc.title + ' ' + doc.blocks.slice(0, 60).map(b => b.text).join(' ');
  if (page.wall || (doc.size < 1500 && (WALL_TITLE.test(doc.title) || WALL.test(text))) || (doc.size < 600 && WALL_CODE.test(page.body))) return 'shows a bot check';
  return '';
}
const PASSWORD = /<input\b[^>]*\btype\s*=\s*["']?password/i;
const LOGIN = /log ?[io]n|sign ?in|přihl[aá]/i;
// a password field and next to nothing else is a login, whatever it calls itself
export const wantsLogin = (page, doc, asked) => page.type === 'html' && doc.size < 1500 && PASSWORD.test(page.body) && (doc.size < 200 || !LOGIN.test(asked) && (LOGIN.test(doc.title + ' ' + doc.blocks.filter(b => b.kind === 'h').map(b => b.text).join(' ')) || LOGIN.test(page.url || '')));
// 2: a page that is nothing until its script runs. 1: so little text that the script may add some. 0: a page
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
  const push = b => { if (b.kind !== 'pre') b.text = bare(b.text); if (b.text) blocks.push({ path: path.map(p => p.text), link: 0, main: true, ...b }); };
  const flush = () => { const t = buf.join(' ').replace(/\s+/g, ' ').trim(); buf = []; if (t) push({ kind: 'p', text: t }); };
  // how far an item is set in says which one it belongs to
  const deep = [], nest = l => { const at = /^\s*/.exec(l.replace(/\t/g, '    '))[0].length, n = /^\s*(\d+)[.)]/.exec(l)?.[1]; while (deep.length && deep.at(-1).at >= at) deep.pop(); const up = deep.at(-1); deep.push({ at, i: blocks.length }); return { lists: [list, ...deep.slice(1).map((_, d) => list + '.' + (d + 1))], ...(deep.length > 1 ? { depth: deep.length - 1, parent: up.i } : {}), ...(n ? { n: +n } : {}) }; };
  const L = text.split('\n');
  for (let i = 0; i < L.length; i++) {
    const l = L[i], h = /^(#{1,6})\s+(.*?)\s*#*$/.exec(l), li = /^\s*(?:[-*+]|\d+[.)])\s+(.*)/.exec(l); if (!list) deep.length = 0;
    if (/^\s*(?:```|~~~)/.test(l)) { flush(); const from = i + 1, code = /^\s*(?:```|~~~)\s*([\w+#-]+)/.exec(l)?.[1]?.toLowerCase(); while (++i < L.length && !/^\s*(?:```|~~~)/.test(L[i])); push({ kind: 'pre', text: L.slice(from, i).join('\n'), ...(code ? { lang: code } : {}) }); continue; }
    if (h) { flush(); list = 0; const level = h[1].length; while (path.length && path.at(-1).level >= level) path.pop(); push({ kind: 'h', level, text: h[2], path: path.map(p => p.text) }); path.push({ level, text: bare(h[2]).slice(0, 140) }); title ||= bare(h[2]); continue; }
    if (/^\s*\|.*\|\s*$/.test(l)) { flush(); const table = 'm' + ++ids, from = i; while (/^\s*\|.*\|\s*$/.test(L[i + 1] || '')) i++; for (let j = from; j <= i; j++) { const cells = L[j].trim().slice(1, -1).split('|').map(c => c.trim()); if (cells.every(c => /^:?-+:?$/.test(c))) continue; push({ kind: 'tr', cells, text: cells.join(' | '), table, head: j === from }); } continue; }
    if (li) { flush(); list ||= ++ids; let t = li[1]; while (/^\s{2,}\S/.test(L[i + 1] || '') && !/^\s*(?:[-*+]|\d+[.)])\s/.test(L[i + 1])) t += ' ' + L[++i].trim(); push({ kind: 'li', text: t, list, ...nest(l) }); continue; }
    if (!l.trim()) { flush(); if (!/^\s*(?:[-*+]|\d+[.)])\s/.test(L[i + 1] || '')) list = 0; } else buf.push(l);
  }
  flush(); nameTerms(blocks);
  return { title, desc: '', blocks, scripts: [] };
}
