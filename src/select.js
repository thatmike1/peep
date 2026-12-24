// a part of the page by what its author called it: "main", ".price", "#fees tr", "table[data-kind=fees] > tbody". the parts are cut
// out of the source, each inside the tags it stands in, so a hidden part stays hidden and a row stays a row. a selector that this
// file cannot read is refused, and one that fits nothing chooses nothing: neither ever means the whole page
import { attrs } from './page.js';

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']), RAW = /^(?:script|style|textarea|title)$/;
// what a start tag closes by itself, up to the element that holds it
const CELL = ['td', 'th'], ROW = ['tr', ...CELL], PART = ['thead', 'tbody', 'tfoot', 'caption', 'colgroup', ...ROW], ENDS = { li: [['li'], ['ul', 'ol', 'menu']], dt: [['dt', 'dd'], ['dl']], dd: [['dt', 'dd'], ['dl']], td: [CELL, ['table']], th: [CELL, ['table']], tr: [ROW, ['table']], tbody: [PART, ['table']], thead: [PART, ['table']], tfoot: [PART, ['table']], option: [['option'], ['select', 'datalist']], optgroup: [['option', 'optgroup'], ['select']] };
const ENDS_P = new Set(['address', 'article', 'aside', 'blockquote', 'details', 'div', 'dl', 'fieldset', 'figure', 'footer', 'form', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'header', 'hr', 'main', 'menu', 'nav', 'ol', 'p', 'pre', 'section', 'table', 'ul']);
export function elements(html) {
  const all = [], open = [], shut = (k, at) => { while (open.length > k) { const e = open.pop(); e.inside = e.end = at; } }, re = /<!--[^]*?(?:-->|$)|<(\/?)([a-zA-Z][\w:-]*)((?:=\s*"[^"]*"|=\s*'[^']*'|[^>])*)>/g;
  for (let m; (m = re.exec(html));) { if (!m[2]) continue; const tag = m[2].toLowerCase(), at = m.index, past = re.lastIndex;
    if (m[1]) { const k = open.findLastIndex(e => e.tag === tag), wall = open.findLastIndex(e => e.tag === 'table' || e.tag === 'template'); if (k < 0 || k < wall && !/^(?:table|template|body|html)$/.test(tag)) continue; shut(k + 1, at); const e = open.pop(); e.inside = at; e.end = past; continue; }
    const [ends, holder] = ENDS[tag] || []; if (ends) { const w = open.findLastIndex(e => holder.includes(e.tag)), k = open.findIndex((e, i) => i > w && ends.includes(e.tag)); if (k >= 0) shut(k, at); }
    if (ENDS_P.has(tag)) { const k = open.findLastIndex(e => e.tag === 'p'), w = open.findLastIndex(e => /^(?:table|td|th|button|template|object|caption)$/.test(e.tag)); if (k > w) shut(k, at); }
    const e = { tag, text: m[0], at, start: past, inside: past, end: past, up: open.at(-1) || null, get a() { return this.own ||= attrs(this.text.replace(/\/?>$/, '')); } }; all.push(e); if (VOID.has(tag) || /\/>$/.test(m[0]) && /^(?:path|circle|rect|line|use|g|polygon|ellipse)$/.test(tag)) continue;
    if (RAW.test(tag)) { const end = new RegExp('</' + tag + '\\s*>', 'gi'); end.lastIndex = past; const x = end.exec(html); e.inside = x ? x.index : html.length; e.end = x ? end.lastIndex : html.length; re.lastIndex = e.end; continue; }
    open.push(e); }
  shut(0, html.length); return all;
}
// a list of selectors as steps, each with the sign that leads to it. nothing at all when a part of it is not understood
const NAME = '(?:[\\w\\u00a0-\\uffff-]|\\\\.)+', ONE = new RegExp(`(\\*|^${NAME}|(?<=^)${NAME})|#(${NAME})|\\.(${NAME})|\\[\\s*(${NAME})\\s*(?:([~|^$*]?=)\\s*(?:"([^"]*)"|'([^']*)'|(${NAME}))\\s*)?\\]`, 'y'), plain = s => s?.replace(/\\(.)/g, '$1');
export function selector(text) {
  const out = []; for (const one of split(text, ',')) { const steps = []; let how = ' ', rest = one.trim(); if (!rest) return null;
    while (rest) { const word = split(rest, ' >')[0], step = { how, tag: '', tests: [] }; if (!word) return null; let i = 0; while (i < word.length) { ONE.lastIndex = i; const m = ONE.exec(word); if (!m || m[1] && i) return null; i += m[0].length; if (m[1]) step.tag = m[1] === '*' ? '' : plain(m[1]).toLowerCase(); else step.tests.push(m[2] ? ['id', '=', plain(m[2])] : m[3] ? ['class', '~=', plain(m[3])] : [m[4].toLowerCase(), m[5] || '', m[6] ?? m[7] ?? plain(m[8]) ?? '']); } steps.push(step);
      rest = rest.slice(word.length); const gap = /^\s*(>?)\s*/.exec(rest); rest = rest.slice(gap[0].length); how = gap[1] || ' '; if (gap[1] && !rest) return null; }
    out.push(steps); } return out;
}
function split(s, at) { const out = ['']; let quote = '', deep = 0; for (const c of s) { if (quote) { if (c === quote) quote = ''; } else if (c === '"' || c === "'") quote = c; else if (c === '[') deep++; else if (c === ']') deep--; if (!quote && !deep && (at === ',' ? c === ',' : c === '>' || /\s/.test(c))) { out.push(''); continue; } out[out.length - 1] += c; } return out; }
const fits = (e, s) => (!s.tag || s.tag === e.tag) && s.tests.every(([k, op, v]) => { const x = e.a[k]; if (x === undefined) return false; switch (op) { case '': return true; case '=': return x === v; case '~=': return !!v && x.split(/\s+/).includes(v); case '|=': return x === v || x.startsWith(v + '-'); case '^=': return !!v && x.startsWith(v); case '$=': return !!v && x.endsWith(v); default: return !!v && x.includes(v); } });
const leads = (e, steps, k) => { if (!fits(e, steps[k])) return false; if (!k) return true; if (steps[k].how === '>') return !!e.up && leads(e.up, steps, k - 1); for (let u = e.up; u; u = u.up) if (leads(u, steps, k - 1)) return true; return false; };
export const matching = (all, list) => all.filter(e => list.some(steps => leads(e, steps, steps.length - 1)));

// the source with only the chosen parts, and how many there were of each
export function select(html, { keep, remove }) {
  const all = elements(html), kept = keep ? matching(all, keep).filter(e => !/^(?:script|style|title|meta|link|base)$/.test(e.tag)) : null, gone = remove ? matching(all, remove) : [], count = { ...(kept ? { kept: kept.length } : {}), ...(remove ? { removed: gone.length } : {}) };
  let parts = [[0, html.length]];
  if (kept) { parts = []; const add = (a, z) => { if (a < z) parts.push([a, z]); }, chain = e => { const l = []; for (let u = e.up; u; u = u.up) l.unshift(u); return l; }, inside = (e, set) => { for (let u = e.up; u; u = u.up) if (set.has(u)) return true; return false; }, set = new Set(kept), top = new Set(kept.filter(e => !inside(e, set))), need = new Set([...top].flatMap(chain));
    // the title and the page's own styles say what the parts are and whether they show
    for (const e of all) if (top.has(e)) add(e.at, e.end); else if (need.has(e)) { add(e.at, e.start); add(e.inside, e.end); } else if (/^(?:title|style|base)$/.test(e.tag) && !inside(e, top)) add(e.at, e.end); parts.sort((a, b) => a[0] - b[0]); }
  const cut = gone.map(e => [e.at, e.end, /^t[dh]$/.test(e.tag) ? `<${e.tag}${['colspan', 'rowspan'].map(k => /^\d+$/.test(e.a[k] || '') ? ` ${k}="${e.a[k]}"` : '').join('')}></${e.tag}>` : ' ']).sort((a, b) => a[0] - b[0]); let out = '', k = 0;
  for (const [a, z] of parts) { let i = a; while (k < cut.length && cut[k][1] <= i) k++; for (let j = k; j < cut.length && cut[j][0] < z; j++) { if (cut[j][1] <= i) continue; if (cut[j][0] > i) out += html.slice(i, cut[j][0]); out += cut[j][0] >= i ? cut[j][2] : ' '; i = Math.max(i, cut[j][1]); } if (i < z) out += html.slice(i, z); if (kept) out += '\n'; }
  return { html: out, count, tail: parts.at(-1)?.[1] === html.length && cut.at(-1)?.[1] !== html.length };
}
