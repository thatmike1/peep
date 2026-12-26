// the parts of a page that its plain text leaves out: what it hides, what its pictures are said to show, and data that only its scripts hold
import { WORD, KINDS, stem } from './lex.js';

// data of the page as lines of a table
export const dataBlocks = doc => { const out = [];
  for (const d of doc.data) {
    if (d.kind === 'json') out.push({ kind: 'p', text: d.text, path: ['page data'], data: true });
    else if (d.kind === 'qa') out.push({ kind: 'p', text: d.text, label: d.name, path: [d.name], data: true });
    else { const table = 'd' + out.length, cells = d.keys; out.push({ kind: 'tr', head: true, cells, text: cells.join(' | '), table, path: ['page data' + (d.name ? ': ' + d.name : '')], data: true });
      for (const r of d.rows.slice(0, 300)) { const c = d.keys.map(k => (r[k] ?? '').slice(0, 400)); out.push({ kind: 'tr', cells: c, text: c.join(' | '), table, path: ['page data' + (d.name ? ': ' + d.name : '')], data: true }); } }
    if (out.length > 3000) break;
  }
  return out; };

// some of the blocks of a page, and some more after the ones they stand with. places inside it are renumbered
export function arrange(blocks, keep, extra = new Map()) {
  const map = new Map(), out = [], shift = Math.max(0, blocks.findIndex(b => b.home !== undefined)), to = x => x >= 0 ? map.has(x + shift) ? map.get(x + shift) - first : -1 : x;
  for (const x of extra.get(-1) || []) out.push({ ...x }); blocks.forEach((b, i) => { if (keep(b, i)) { map.set(i, out.length); out.push({ ...b }); } for (const x of extra.get(i) || []) out.push({ ...x }); });
  // a place is counted from the first block that has one, as whoever reads it does. what stood before that one may be gone here, or there may be more of it
  const first = Math.max(0, out.findIndex(b => b.home !== undefined));
  for (const b of out) { if (b.home !== undefined) b.home = to(b.home); if (b.parent >= 0) b.parent = to(b.parent); } return out;
}

// a word that stands in a line which was left out for a question is mentioned on the page all the same
const allWords = new WeakMap(), stems = t => (t.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).map(stem);
export function absent(doc) {
  const P = doc.page; if (!P?.length || doc.blocks.filter(b => b.id !== undefined).length >= P.length) return () => true; let bag = allWords.get(P); if (!bag) allWords.set(P, bag = new Set(P.filter(b => b.text && !b.hidden).flatMap(b => stems(b.text)))); return w => { const W = stems(w); return !W.length || !W.every(x => bag.has(x)); };
}

// what pictures are said to show, each with the text it stands with. a page that says it only there still says it
export function pictures(doc, blocks) {
  const out = new Map(), shift = Math.max(0, blocks.findIndex(b => b.home !== undefined)), said = new Set(blocks.map(b => b.text.toLowerCase()));
  (doc.media || []).forEach((m, n) => { const text = (m.text || '').replace(/\s+/g, ' ').trim(); if (m.hidden || (text.match(WORD) || []).length < 3 || /\.(?:jpe?g|png|gif|webp|svg)$/i.test(text) || said.has(text.toLowerCase())) return; said.add(text.toLowerCase());
    const i = m.at >= 0 ? blocks.findIndex(b => b.id === m.at) : -1; if (m.at >= 0 && i < 0) return; const b = blocks[i], heads = b ? b.kind === 'h' ? [...b.path, b.text] : b.path : []; out.set(i, [...(out.get(i) || []), { kind: 'p', text, picture: n, id: b?.id, path: heads, home: b ? b.kind === 'h' ? i - shift : b.home : -1, edge: !!m.edge, main: !!m.main, link: 0 }]); });
  return out;
}

// what a page states of itself in a field: the author of the paper it holds, the state of the issue it shows, the day it was published. a
// reader finds that at the top or in the head and not in a sentence, so each field is one more line to choose from, under its own name
const PAGE = /(?<!\p{L})(?:(?:this|the present) \p{L}+|it|articles?|page|webpage|(?:blog ?)?posts?|story|blog|entry|piece|text|document|news item)(?!\p{L})/giu, OF = { citation: /(?<!\p{L})(?:papers?|study|preprint|publication|manuscript|research|report|thesis)(?!\p{L})/giu, issue: /(?<!\p{L})(?:issues?|tickets?|threads?|discussion|bug|(?:pull|merge) request|pr|proposal)(?!\p{L})/giu, video: /(?<!\p{L})(?:video|clip|talk|episode|recording|film|stream)(?!\p{L})/giu };
// a field by its name, and the words that ask for it
const ASKED = [[/author|creator|byline/i, /^(?:author|writ|wrot|byline|who|by|creat|made|post)/i], [/^(?:publish|publication|date|created|posted|issued|online|upload)/i, /^(?:publi|writ|wrot|post|releas|date|day|year|came|come|out|appear|upload|creat|submi|issu)/i], [/journal|publisher|venue|conference|proceedings/i, /^(?:journal|publi|appear|present|conferenc|venue|magazin|print)/i], [/modif|updat|revis/i, /^(?:updat|modif|chang|revis|edit|date|last|late|day)/i], [/^(?:state|status)$/i, /^(?:stat|open|clos|merg|resolv|activ|draft|pending|accept|reject|done|still)/i]];
const EMPTY = /^(?:who|whom|whose|what|which|when|how|by|is|are|was|were|has|have|had|been|be|did|does|do|the|a|an|of|on|for|in|at|to|and|or|this|that|its|it|name|names|first|last|originally|recently|latest|currently|now|still|already|yet|exactly|time|kdo|kdy|je|byl|byla|tento|tato)$/i;
const plainKey = (k, name) => k.startsWith(name + '_') ? k.slice(name.length + 1) : k, isLink = v => /^(?:https?:)?\/\//.test(v), left = (q, name) => (q.replace(PAGE, ' ').replace(OF[name] || /$^/, ' ').match(/[\p{L}\p{N}]+/gu) || []).filter(w => !EMPTY.test(w));
// whether a question is about the page as such, going by a field of it. "when was the bridge finished" is not, and the day of the article
// would be a wrong answer to it. a paper may be called by its title as well
function meant(q, name, key, value, title) {
  const words = left(q, name), T = new Set((title || '').toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || []), hit = words.filter(w => T.has(w.toLowerCase())), named = name && T.size && new Set(hit.map(w => w.toLowerCase())).size >= T.size * .6, rest = named ? words.filter(w => !T.has(w.toLowerCase())) : words, low = key.toLowerCase().replace(/_/g, ' '), who = /(?<!\p{L})(?:who|whose|by whom|kdo)(?!\p{L})/iu.test(q), when = /(?<!\p{L})(?:when|what (?:day|date|year)|kdy)(?!\p{L})/iu.test(q);
  if (who && !/\p{Lu}|\p{Lo}/u.test(value) || who && KINDS.date(value) || when && !KINDS.date(value)) return false; const own = new Set(`${low} ${value.length < 40 ? value.toLowerCase() : ''}`.match(/[\p{L}\p{N}]+/gu) || []), ok = w => own.has(w.toLowerCase()) || [...own].some(o => stem(o) === stem(w.toLowerCase())) || ASKED.some(([k, re]) => k.test(low) && re.test(w));
  return rest.length > 0 && rest.every(ok) && (!who || ASKED[0][0].test(low) || rest.some(w => own.has(w.toLowerCase())));
}
export function stated(doc, q) {
  const rows = (doc.data || []).filter(d => d.kind === 'data' && d.name && d.rows?.length === 1), L = [], add = (name, key, v) => L.push({ kind: 'tr', cells: [key, v], text: `${key} | ${v}`, table: 'own ' + name, path: ['page data' + (name ? ': ' + name : '')], data: true, stated: meant(q, name, key, v, doc.title) ? 2 : 1 });
  for (const d of rows) for (const k of d.keys) { const v = String(d.rows[0][k] ?? '').trim(); if (v && v.length < 400 && !isLink(v) && !(/^(?:title|headline|name)$/i.test(plainKey(k, d.name)) && (doc.title || '').includes(v))) add(d.name, plainKey(k, d.name), v); }
  // the head of a page is only asked when nothing better says it, and only about the page itself
  if (doc.about && !L.some(b => b.stated > 1) && ['author', 'published', 'modified'].some(k => meant(q, '', k, k === 'author' ? 'A' : '1 May 2020', ''))) { const told = doc.about(); for (const k of ['author', 'published', 'modified']) if (told[k] && !isLink(told[k]) && meant(q, '', k, told[k], '')) add('', k, told[k]); }
  if (!L.length) return doc; const said = new Set(rows); return { ...doc, blocks: [...doc.blocks, ...L], data: doc.data?.filter(d => !said.has(d)) };
}
