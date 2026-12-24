// a part of the page by what its author called it: "main", ".price", "#fees tr", "table[data-kind=fees] > tbody". the parts are cut
// out of the source, each inside the tags it stands in, so a hidden part stays hidden and a row stays a row. a selector that this
// file cannot read is refused, and one that fits nothing chooses nothing: neither ever means the whole page
import { attrs } from './page.js';

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']), RAW = /^(?:script|style|textarea|title)$/;
// what a start tag closes by itself, up to the element that holds it
const CELL = ['td', 'th'], ROW = ['tr', ...CELL], PART = ['thead', 'tbody', 'tfoot', 'caption', 'colgroup', ...ROW], ENDS = { li: [['li'], ['ul', 'ol', 'menu']], dt: [['dt', 'dd'], ['dl']], dd: [['dt', 'dd'], ['dl']], td: [CELL, ['table']], th: [CELL, ['table']], tr: [ROW, ['table']], tbody: [PART, ['table']], thead: [PART, ['table']], tfoot: [PART, ['table']], option: [['option'], ['select', 'datalist']], optgroup: [['option', 'optgroup'], ['select']] };
const ENDS_P = new Set(['address', 'article', 'aside', 'blockquote', 'details', 'div', 'dl', 'fieldset', 'figure', 'footer', 'form', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'header', 'hr', 'main', 'menu', 'nav', 'ol', 'p', 'pre', 'section', 'table', 'ul']);
export function elements(html) {
  const all = [], open = [], roots = [], shut = (k, at) => { while (open.length > k) { const e = open.pop(); e.inside = e.end = at; } }, re = /<!--[^]*?(?:-->|$)|<(\/?)([a-zA-Z][\w:-]*)((?:=\s*"[^"]*"|=\s*'[^']*'|[^>])*)>/g;
  for (let m; (m = re.exec(html));) { if (!m[2]) continue; const tag = m[2].toLowerCase(), at = m.index, past = re.lastIndex;
    if (m[1]) { const k = open.findLastIndex(e => e.tag === tag), wall = open.findLastIndex(e => e.tag === 'table' || e.tag === 'template'); if (k < 0 || k < wall && !/^(?:table|template|body|html)$/.test(tag)) continue; shut(k + 1, at); const e = open.pop(); e.inside = at; e.end = past; continue; }
    const [ends, holder] = ENDS[tag] || []; if (ends) { const w = open.findLastIndex(e => holder.includes(e.tag)), k = open.findIndex((e, i) => i > w && ends.includes(e.tag)); if (k >= 0) shut(k, at); }
    if (ENDS_P.has(tag)) { const k = open.findLastIndex(e => e.tag === 'p'), w = open.findLastIndex(e => /^(?:table|td|th|button|template|object|caption)$/.test(e.tag)); if (k > w) shut(k, at); }
    const e = { tag, text: m[0], at, start: past, inside: past, end: past, up: open.at(-1) || null, kids: [], get a() { return this.own ||= attrs(this.text.replace(/\/?>$/, '')); } }; e.row = e.up ? e.up.kids : roots; e.i = e.row.push(e) - 1; all.push(e); if (VOID.has(tag) || /\/>$/.test(m[0]) && /^(?:path|circle|rect|line|use|g|polygon|ellipse)$/.test(tag)) continue;
    if (RAW.test(tag)) { const end = new RegExp('</' + tag + '\\s*>', 'gi'); end.lastIndex = past; const x = end.exec(html); e.inside = x ? x.index : html.length; e.end = x ? end.lastIndex : html.length; re.lastIndex = e.end; continue; }
    open.push(e); }
  shut(0, html.length); return all;
}
// a list of selectors as steps, each with the sign that leads to it. nothing at all when a part of it is not understood. with states:
// as a style sheet means them, before anybody has touched the page
const NAME = '(?:[\\w\\u00a0-\\uffff-]|\\\\.)+', ONE = new RegExp(`(\\*|(?<=^)${NAME})|#(${NAME})|\\.(${NAME})|\\[\\s*(${NAME})\\s*(?:([~|^$*]?=)\\s*(?:"([^"]*)"|'([^']*)'|(${NAME}))\\s*([is])?\\s*)?\\]|:([a-z-]+)(\\()?`, 'iy'), plain = s => s?.replace(/\\(.)/g, '$1');
const PLACE = { 'first-child': [0, 1, false, false], 'last-child': [0, 1, true, false], 'first-of-type': [0, 1, false, true], 'last-of-type': [0, 1, true, true] }, NTH = { 'nth-child': [false, false], 'nth-last-child': [true, false], 'nth-of-type': [false, true], 'nth-last-of-type': [true, true] }, UNTOUCHED = /^(?:hover|focus|focus-within|focus-visible|active|target|target-within|visited|fullscreen|popover-open|modal|autofill|user-invalid|user-valid)$/;
// "2", "odd", "3n+1", "-n+3"
const every = t => { t = t.trim().toLowerCase(); if (t === 'odd') return [2, 1]; if (t === 'even') return [2, 0]; const m = /^([+-]?\d*)n\s*(?:([+-])\s*(\d+))?$/.exec(t); if (m) return [/^[+-]?$/.test(m[1]) ? +(m[1] + '1') : +m[1], m[3] ? +(m[2] + m[3]) : 0]; return /^[+-]?\d+$/.test(t) ? [0, +t] : null; };
export function selector(text, states = false, deep = 0) {
  const out = []; if (deep > 6) return null; for (const one of split(text, ',')) { const steps = []; let how = deep && /^\s*([>+~])/.exec(one)?.[1] || ' ', rest = one.trim(); if (deep) rest = rest.replace(/^[>+~]\s*/, ''); if (!rest) return null;
    while (rest) { const word = split(rest, ' >')[0], step = { how, tag: '', tests: [] }; if (!word) return null; let i = 0; while (i < word.length) { ONE.lastIndex = i; const m = ONE.exec(word); if (!m || m[1] && i) return null; i += m[0].length; if (m[1]) step.tag = m[1] === '*' ? '' : plain(m[1]).toLowerCase();
          else if (m[10]) { const name = m[10].toLowerCase(); let of = null; if (m[11]) { let k = 1, q = '', j = i; for (; j < word.length && k; j++) { const c = word[j]; if (c === '\\') j++; else if (q) { if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if (c === '(') k++; else if (c === ')') k--; } if (k) return null; of = word.slice(i, j - 1); i = j; }
            if (of === null && PLACE[name]) step.tests.push(['', 'nth', ...PLACE[name]]); else if (of === null && /^only-(?:child|of-type)$/.test(name)) { const t = name === 'only-of-type'; step.tests.push(['', 'nth', 0, 1, false, t], ['', 'nth', 0, 1, true, t]); } else if (of !== null && NTH[name]) { const n = every(of); if (!n) return null; step.tests.push(['', 'nth', ...n, ...NTH[name]]); }
            else if (of !== null && /^(?:not|is|where|has)$/.test(name)) { const L = selector(of, states, name === 'has' ? deep + 1 : deep || 0); if (!L || name !== 'has' && split(of, ',').some(x => /^\s*[>+~]/.test(x))) return null; step.tests.push(['', name, L]); } else if (of === null && name === 'empty') step.tests.push(['', 'empty']); else if (of === null && name === 'root') step.tests.push(['', 'root']);
            else if (states && of === null && UNTOUCHED.test(name)) step.tests.push(['', 'never']); else if (states && of === null && /^(?:checked|disabled|open)$/.test(name)) step.tests.push([name, '']); else return null; }
          else step.tests.push(m[2] ? ['id', '=', plain(m[2])] : m[3] ? ['class', '~=', plain(m[3])] : [m[4].toLowerCase(), m[5] || '', m[6] ?? m[7] ?? plain(m[8]) ?? '', /i/i.test(m[9] || '')]); } steps.push(step);
      rest = rest.slice(word.length); const gap = /^\s*([>+~]?)\s*/.exec(rest); rest = rest.slice(gap[0].length); how = gap[1] || ' '; if (gap[1] && !rest) return null; }
    out.push(steps); } return out;
}
function split(s, at) { const out = ['']; let quote = '', deep = 0; for (let i = 0; i < s.length; i++) { const c = s[i]; if (c === '\\') { out[out.length - 1] += c + (s[++i] || ''); continue; } if (quote) { if (c === quote) quote = ''; } else if (c === '"' || c === "'") quote = c; else if (c === '[' || c === '(') deep++; else if (c === ']' || c === ')') deep--; if (!quote && !deep && (at === ',' ? c === ',' : /[>+~\s]/.test(c))) { out.push(''); continue; } out[out.length - 1] += c; } return out; }
// where an element stands among those beside it, from the front or from the back, of all or of its own kind
function place(e, back, kind) { const L = e.row; let own = L; if (kind) { L.kinds ||= new Map(); own = L.kinds.get(e.tag); if (!own) { L.kinds.set(e.tag, own = L.filter(x => x.tag === e.tag)); own.forEach((x, i) => { x.k = i; }); } } const i = kind ? e.k : e.i; return back ? own.length - i : i + 1; }
const inside = e => { const out = [], go = L => { for (const x of L) { out.push(x); if (out.length > 5000) return; go(x.kids); } }; go(e.kids); return out; };
const passes = (e, [k, op, v, w, back, kind]) => { switch (op) { case 'nth': { const at = place(e, back, kind) - w; return v ? at / v >= 0 && at % v === 0 : at === 0; } case 'never': return false; case 'root': return e.tag === 'html'; case 'empty': return !e.kids.length && e.inside === e.start; case 'not': return !v.some(s => leads(e, s, s.length - 1)); case 'is': case 'where': return v.some(s => leads(e, s, s.length - 1));
  // inside it, right after it, or anywhere after it
  case 'has': return v.some(s => (/[+~]/.test(s[0].how) ? e.row.slice(e.i + 1, s[0].how === '+' ? e.i + 2 : undefined).flatMap(x => s.length > 1 ? [x, ...inside(x)] : [x]) : s[0].how === '>' && s.length === 1 ? e.kids : inside(e)).some(x => leads(x, s, s.length - 1, e))); }
  let x = e.a[k]; if (x === undefined) return false; if (w === true) { x = x.toLowerCase(); v = v.toLowerCase(); } switch (op) { case '': return true; case '=': return x === v; case '~=': return !!v && x.split(/\s+/).includes(v); case '|=': return x === v || x.startsWith(v + '-'); case '^=': return !!v && x.startsWith(v); case '$=': return !!v && x.endsWith(v); default: return !!v && x.includes(v); } };
const fits = (e, s) => (!s.tag || s.tag === e.tag) && s.tests.every(t => passes(e, t));
export const leads = (e, steps, k, from = null) => { if (!fits(e, steps[k])) return false; const how = steps[k].how;
  if (!k) { if (!from) return true; if (how === '>') return e.up === from; if (how === '+') return e.row === from.row && e.i === from.i + 1; if (how === '~') return e.row === from.row && e.i > from.i; for (let u = e.up; u; u = u.up) if (u === from) return true; return false; }
  if (how === '>') return !!e.up && leads(e.up, steps, k - 1, from); if (how === '+') return e.i > 0 && leads(e.row[e.i - 1], steps, k - 1, from); if (how === '~') { for (let i = e.i - 1; i >= 0; i--) if (leads(e.row[i], steps, k - 1, from)) return true; return false; } for (let u = e.up; u; u = u.up) if (leads(u, steps, k - 1, from)) return true; return false; };
// which of two rules is the stronger one
export const weight = steps => steps.reduce((a, s) => a + (s.tag ? 1 : 0) + s.tests.reduce((b, [k, op, v]) => b + (op === 'where' ? 0 : /^(?:is|not|has)$/.test(op) ? Math.max(...v.map(weight)) : k === 'id' && op === '=' ? 1e4 : 100), 0), 0);
export const matching = (all, list) => all.filter(e => list.some(steps => leads(e, steps, steps.length - 1)));

// the source with only the chosen parts, and how many there were of each
export function select(html, { keep, remove }) {
  const all = elements(html), kept = keep ? matching(all, keep).filter(e => !/^(?:script|style|title|meta|link|base)$/.test(e.tag)) : null, gone = remove ? matching(all, remove) : [], count = { ...(kept ? { kept: kept.length } : {}), ...(remove ? { removed: gone.length } : {}) };
  let parts = [[0, html.length]];
  if (kept) { parts = []; const add = (a, z) => { if (a < z) parts.push([a, z]); }, chain = e => { const l = []; for (let u = e.up; u; u = u.up) l.unshift(u); return l; }, within = (e, set) => { for (let u = e.up; u; u = u.up) if (set.has(u)) return true; return false; }, set = new Set(kept), top = new Set(kept.filter(e => !within(e, set))), need = new Set([...top].flatMap(chain));
    // the title and the page's own styles say what the parts are and whether they show
    for (const e of all) if (top.has(e)) add(e.at, e.end); else if (need.has(e)) { add(e.at, e.start); add(e.inside, e.end); } else if (/^(?:title|style|base)$/.test(e.tag) && !within(e, top)) add(e.at, e.end); parts.sort((a, b) => a[0] - b[0]); }
  const cut = gone.map(e => [e.at, e.end, /^t[dh]$/.test(e.tag) ? `<${e.tag}${['colspan', 'rowspan'].map(k => /^\d+$/.test(e.a[k] || '') ? ` ${k}="${e.a[k]}"` : '').join('')}></${e.tag}>` : ' ']).sort((a, b) => a[0] - b[0]); let out = '', k = 0;
  for (const [a, z] of parts) { let i = a; while (k < cut.length && cut[k][1] <= i) k++; for (let j = k; j < cut.length && cut[j][0] < z; j++) { if (cut[j][1] <= i) continue; if (cut[j][0] > i) out += html.slice(i, cut[j][0]); out += cut[j][0] >= i ? cut[j][2] : ' '; i = Math.max(i, cut[j][1]); } if (i < z) out += html.slice(i, z); if (kept) out += '\n'; }
  return { html: out, count, tail: parts.at(-1)?.[1] === html.length && cut.at(-1)?.[1] !== html.length };
}
