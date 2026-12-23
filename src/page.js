// turns html, embedded data or pdf text into a flat list of blocks, each knowing its section.
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', mdash: '—', ndash: '–', hellip: '…', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', bdquo: '„', middot: '·', bull: '•', copy: '©', reg: '®', trade: '™', times: '×', para: '¶', larr: '←', rarr: '→', laquo: '«', raquo: '»', euro: '€', pound: '£', deg: '°', shy: '', zwnj: '', le: '≤', ge: '≥', ne: '≠', minus: '−' };
export const decode = s => s.includes('&') ? s.replace(/&(?:#(\d+)|#x([\da-f]+)|([a-z]+\d?));?/gi, (m, d, x, n) => {
  if (d || x) { const c = d ? +d : parseInt(x, 16); return c > 0 && c < 0x110000 ? String.fromCodePoint(c) : ''; }
  return NAMED[n] ?? NAMED[n.toLowerCase()] ?? m;
}) : s;
const SKIP = new Set(['script', 'style', 'noscript', 'template', 'svg', 'iframe', 'select', 'object', 'canvas', 'math']);
const INLINE = new Set(['a', 'abbr', 'b', 'bdi', 'cite', 'code', 'data', 'del', 'dfn', 'em', 'font', 'i', 'ins', 'kbd', 'label', 'mark', 'q', 's', 'samp', 'small', 'span', 'strong', 'sub', 'sup', 'time', 'tt', 'u', 'var', 'wbr', 'faceplate-number', 'faceplate-timeago', 'img', 'input']);
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr', 'path', 'use']);
const EDGE = new Set(['nav', 'footer', 'aside', 'menu', 'dialog', 'form', 'button']);

export function fromHtml(html) {
  const blocks = [], scripts = [], path = [];
  let title = '', desc = '', buf = '', linkChars = 0, pre = 0, inLink = 0, kind = 'p', edge = 0, i = 0, inTitle = false, main = 0;
  const edges = [];
  const flush = () => {
    const raw = buf; buf = '';
    const links = linkChars; linkChars = 0;
    if (!raw || !/\S/.test(raw)) return;
    let text = decode(raw);
    text = kind === 'pre' ? text.replace(/[ \t]+$/gm, '').replace(/^\n+|\s+$/g, '') : text.replace(/[\s\u00ad\u200b]+/g, ' ').replace(/ ([,.;:!?)])(?=\s|$)/g, '$1').trim();
    text = text.replace(/\s*[¶]$/, '');
    if (!text) return;
    if (/^h[1-6]$/.test(kind)) {
      const level = +kind[1];
      while (path.length && path.at(-1).level >= level) path.pop();
      path.push({ level, text: text.slice(0, 140) });
      blocks.push({ kind: 'h', level, text, path: path.slice(0, -1).map(p => p.text), edge: edge > 0 });
      return;
    }
    // a whole document inside one <pre> (an rfc) is really many paragraphs
    if (kind === 'pre' && text.length > 1500 && /\n\s*\n/.test(text)) {
      for (const part of text.split(/\n\s*\n/)) if (/\S/.test(part)) blocks.push({ kind: 'pre', text: part.replace(/^\n+|\s+$/g, ''), path: path.map(p => p.text), edge: edge > 0, link: 0, main: main > 0 });
      return;
    }
    blocks.push({ kind, text, path: path.map(p => p.text), edge: edge > 0, link: links / raw.length, main: main > 0 });
  };
  const n = html.length;
  while (i < n) {
    const lt = html.indexOf('<', i);
    if (lt < 0) { buf += html.slice(i); break; }
    if (lt > i) {
      const t = html.slice(i, lt);
      if (inTitle) title ||= decode(t).replace(/\s+/g, ' ').trim();
      else { buf += t; if (inLink) linkChars += t.length; }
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
    if (SKIP.has(tag) && !close) {
      const attrs = html.slice(lt, e);
      if (attrs.endsWith('/')) continue;
      const end = html.toLowerCase === undefined ? n : findClose(html, tag, i);
      if (tag === 'script' && !/\bsrc=/.test(attrs)) scripts.push({ type: (/\btype="?([^"\s>]+)/.exec(attrs) || [])[1] || '', body: html.slice(i, end) });
      i = html.indexOf('>', end); i = i < 0 ? n : i + 1; continue;
    }
    if (tag === 'title') { inTitle = !close && !title; continue; }
    if (tag === 'meta') {
      const a = html.slice(lt, e);
      if (!desc && /(?:name|property)="?(?:og:)?description/i.test(a)) desc = decode((/content="([^"]*)"/i.exec(a) || /content='([^']*)'/i.exec(a) || [])[1] || '').replace(/\s+/g, ' ').trim();
      continue;
    }
    if (tag === 'a') { inLink = close ? 0 : 1; continue; }
    if (tag === 'br') { buf += kind === 'pre' ? '\n' : ' '; continue; }
    if (tag === 'td' || tag === 'th') { if (close) buf += ' | '; continue; }
    if (INLINE.has(tag)) { continue; }
    if (tag === 'pre') { flush(); pre += close ? -1 : 1; kind = pre > 0 ? 'pre' : 'p'; continue; }
    if (pre > 0) { if (tag === 'div' && close) buf += '\n'; continue; }
    // paragraphs inside a table row stay on the row
    if ((tag === 'p' || tag === 'div') && kind === 'tr') { buf += ' '; continue; }
    flush();
    if (tag === 'main' || tag === 'article') main += close ? -1 : 1;
    if (EDGE.has(tag)) { if (!close) { edges.push(tag); edge++; } else if (edges.includes(tag)) { while (edges.pop() !== tag) edge--; edge--; } }
    kind = close || VOID.has(tag) ? 'p' : tag;
    if (kind === 'div' || kind === 'section') kind = 'p';
  }
  flush();
  return { title, desc, blocks, scripts };
}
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
    const objs = v.filter(x => x && typeof x === 'object' && !Array.isArray(x));
    if (objs.length > 1 && objs.length === v.length) {
      const rows = objs.map(o => flat(o)), keys = Object.keys(rows[0]).filter(k => rows.filter(r => k in r).length > rows.length * .6);
      if (keys.length) { out.push({ kind: 'data', name, rows: rows.map(r => Object.fromEntries(keys.filter(k => k in r).map(k => [k, clean(r[k])]))), keys }); }
    }
    for (const x of v) walk(x, name, out, d + 1);
    return;
  }
  for (const [k, x] of Object.entries(v)) {
    if (typeof x === 'string') { const t = clean(x); if (t.length > 60 && /\s/.test(t) && t.split(' ').length > 8) for (const p of t.length > 1200 ? t.match(/.{1,600}(?:[.!?] |$)/g) || [] : [t]) out.push({ kind: 'json', name: k, text: p.trim() }); } else walk(x, k, out, d + 1);
  }
}

export function fromPlain(text) {
  const blocks = []; let head = [];
  for (const chunk of text.replace(/\r/g, '').split(/\n\s*\n|\f/)) {
    const t = chunk.replace(/(\p{L})-\n\s*(\p{Ll})/gu, '$1$2').replace(/\s+/g, ' ').trim();
    if (!t) continue;
    if (t.length < 80 && /^(\d+(\.\d+)*\.?\s+)?\p{Lu}/u.test(t) && !/[.,;:]$|@|:/.test(t) && !/\s\d+$/.test(t) && t.split(' ').length < 9) head = [t];
    blocks.push({ kind: 'p', text: t, path: head[0] === t ? [] : head, main: true });
  }
  return { title: blocks[0]?.text.slice(0, 120) || '', desc: '', blocks, scripts: [] };
}
