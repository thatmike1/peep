// "the last field under contact details", "what comes after unpacking the archive": the place in a run of things is the answer. the
// page shows its things in order and numbers few of them, so the run is counted here, the whole of it, and what does not exist is
// told as such: a form of three fields has no fourth
import { WORD, stem } from './lex.js';

const NTH = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'], CZ = ['první', 'druh', 'třetí', 'čtvrt', 'pát', 'šest', 'sedm', 'osm', 'devát', 'desát'];
const SORTS = { field: /^(?:field|input|box|question|dropdown|políčk|pol[ei])/i, step: /^(?:step|stage|instruction|krok)/i, row: /^(?:row|řád)/i, column: /^(?:column|sloup)/i, part: /^(?:section|chapter|part|heading|kapitol|oddíl)/i, item: /^(?:item|entry|point|bullet|option|choice|line|value|element|polož|bod|možnost)/i };
const ASKED = /^\W*(?:(?:what|which)(?:['’]s|\s+(?:is|are|was|were|comes?))?|(?:name|give|show|tell)(?:\s+me)?|jak(?:ý|á|é)(?:\s+(?:je|jsou))?|kter(?:ý|á|é)(?:\s+(?:je|jsou))?)\s+(?:(?:the|its)\s+)?(?:very\s+)?(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|last|final|\d{1,2}(?:st|nd|rd|th|\.)|první|druh(?:ý|á|é)|třetí|čtvrt(?:ý|á|é)|pát(?:ý|á|é)|poslední)\s+(?:(\p{Ll}+)\s+)?(\p{L}+)(?:\s+(?:under|in|inside|within|on|of|from|for|to|when|if|while|pod|v|ve|na|z|ze)\s+(.+?))?\W*$/iu;
const NEXT = /^\W*(?:(?:what|which)\s+(?:(?:do|should|must|does|can)\s+\p{L}+\s+(?:do|happens?)|(?:step|item|field)?\s*(?:comes?|follows?|happens?|goes|is (?:done|next)|is the (?:next )?step)|(?:step|item|field)\s+(?:do|should)\s+\p{L}+\s+\p{L}+)|co\s+(?:mám |se )?(?:dělat|udělat|děje|následuje|je))\s+(?:next\s+|right\s+|directly\s+|straight\s+|immediately\s+)?(after|before|po|před)\s+(.+?)\W*$/iu;
// "which fields does the form have", "how many steps are there"
const ALL = /^\W*(?:(?:what|which|list|name|how many)(?:\s+(?:are|all|the))*)\s+(\p{L}+s)\s+(?:(?:are|is|does|do|can|there|listed|shown|stand|come)\s+)*(?:(?:under|in|inside|within|on|of|from|for)\s+)?(.*?)\s*(?:(?:have|has|contain|include|there|listed|consist of)\s*)?\W*$/iu;
// "which flavours can i choose": the choices a form offers under that name
const CHOICE = /^\W*(?:(?:what|which)\s+|what (?:kinds?|sorts?|types?) of\s+)(.+?)\s+(?:can|could|may|do|are|is)\s+(?:(?:i|you|we|one|they|people|there)(?!\p{L})\s*)?(?:(?:choose|pick|select|get|have|offer|available|offered|on offer)(?:\s+from)?)?(?:\s+in the form)?\W*$/iu;
const GROUP = /(?:^|\s)(?:the|this|that|its|section|part|form|list|table|page|group|box|panel|tab|menu|heading|area|fields?|steps?)(?=\s|$)/giu;

// "changing the filter": a list under that tells how
const DOING = /^\W*\p{L}{3,}ing\s+(?:the|an?|your|up|out|in|on|off)(?!\p{L})/iu;
const STEPS = /(?<!\p{L})(?:steps?|instructions?|procedure|method|directions|preparation|postup|kroky|how to)(?!\p{L})/iu, content = s => (s.replace(GROUP, ' ').match(WORD) || []).length > 0;
// a numbered list of beaches holds no steps. it may be meant, and that is all
const unlike = (ix, sort, run, name) => sort === 'step' && !content(name) && ![...run.names, ix.title].some(n => STEPS.test(n) || DOING.test(n)) ? { doubt: 'the page does not call this list steps' } : {};

// what stands in a run, with the names it goes by from the nearest to the widest
function runs(B, sort) {
  const out = new Map(), put = (key, i, names) => { if (!out.has(key)) out.set(key, { at: [], names }); out.get(key).at.push(i); }, seen = b => !b.hidden && !b.data;
  B.forEach((b, i) => { if (!seen(b)) return; const top = b.path.at(-1) || '', wide = b.path.slice(0, -1).join('\n');
    if (sort === 'part') { if (b.kind === 'h' && b.level > 1 && !b.edge) put('h' + b.level + '\n' + b.path.join('\n'), i, ['', b.path.join('\n')]); return; }
    if (sort === 'field') { if (b.field) { const key = 'f' + b.under + '\n' + (b.label || ''), names = [b.label || top, top, wide]; for (const as of b.nameless || []) put(key, { as }, names); put(key, i, names); for (const as of b.after || []) put(key, { as }, names); } return; }
    if (b.cells && (sort === 'row' || sort === 'item')) { if (!b.head && !b.group) put('t' + b.table, i, [B.findLast((x, j) => j < i && x.kind === 'caption' && (x.of === b.table || x.of === b.root))?.text || top, top, wide]); return; }
    if (!b.list || b.kind !== 'li' || !(sort === 'step' || sort === 'item') || b.edge && !b.option || b.option && sort === 'step') return; const over = B.findLast((x, j) => j < i && x.under === b.under && !x.list && x.kind !== 'h' && x.kind !== 'li');
    put('l' + b.list, i, [b.label || (over && /[:：]\W*$/.test(over.text) ? over.text : top), top, wide]); });
  // "1, 2", a note, and on with 3: one run, as its own numbers tell
  const all = []; for (const r of out.values()) { const last = all.at(-1), a = B[last?.at.at(-1)], b = B[r.at[0]]; if (a && b && a.kind === 'li' && b.kind === 'li' && b.n > 1 && b.n === a.n + 1 && a.under === b.under && (a.depth || 0) === (b.depth || 0)) last.at.push(...r.at); else all.push(r); }
  if (sort === 'step') { const own = all.filter(r => B[r.at[0]].n !== undefined || r.names.some(n => STEPS.test(n))); return own; } return all;
}
// the runs that go by the asked name. the nearest name that holds all of its words counts most
function named(ix, part, list, name, wide = false) {
  const words = (name.replace(GROUP, ' ').match(WORD) || []).filter(w => w.length > 1 && !/^(?:the|of|in|on|under|and|for|to|my|our|your)$/i.test(w)); if (!words.length) return list;
  const has = (text, w) => { const s = ix.wordSet(text), k = stem(w); return s.has(k) || [...s].some(x => (part.terms.find(t => t.key === k)?.near.get(x) || 0) >= .8); }, rate = r => { const said = []; let v = 0; for (const [k, n] of [...r.names, ...(wide ? [ix.title] : [])].entries()) { said.push(n); if (words.every(w => has(said.join('\n'), w))) { v = 4 - k; break; } } return v; };
  const seen = list.map(r => [rate(r), r]), top = Math.max(0, ...seen.map(x => x[0])); return top ? seen.filter(x => x[0] === top).map(x => x[1]) : [];
}
// a pump has parts too. only a page has those that are headings
const OF_PAGE = s => !s.replace(GROUP, ' ').trim() || /(?<!\p{L})(?:page|article|document|guide|manual|book|report|text|site|stránk|člán|dokument|knih)/iu.test(s);
const headOf = (B, i) => { const l = B[i].label; return l ? B.findLastIndex((x, j) => j < i && (x.kind === 'summary' || x.asks || x.field) && l.split(' > ').at(-1) === x.text) : -1; };
const place = (of, n) => n < 0 ? of.length + n : n, FIELDS = /(?<!\p{L})(?:fields?|inputs?|form|columns?|políčk\p{L}*|formulář\p{L}*)(?!\p{L})/iu,
  // a text field is no dropdown, and a dropdown no date
  TYPES = [['text', /^(?:text|textov\p{L}+)$/iu], ['select', /^(?:dropdown|drop-down|select|menu)s?$/i], ['date', /^date$/i], ['number', /^numbers?$/i]], quote = s => `“${s.slice(0, 80)}”`;
export function position(ix, part) {
  const { B } = ix, q = part.text, m = ASKED.exec(q); if (m) {
    const w = m[1].toLowerCase(), noun = m[3], sort = Object.keys(SORTS).find(k => SORTS[k].test(noun));
    const n = /^(?:last|final|poslední)$/.test(w) ? -1 : /^\d/.test(w) ? parseInt(w) - 1 : NTH.includes(w) ? NTH.indexOf(w) : CZ.findIndex(c => w.startsWith(c)); if (n < -1) return null;
    // "the third method": a section that is called methods holds them, one under each of its own headings, or as a list
    if (!sort) { if (m[4] || m[2]) return null; const own = B.map((b, i) => i).filter(i => B[i].kind === 'h' && stem(B[i].text.trim()) === stem(noun)); if (own.length !== 1) return null; const up = B[own[0]].text, parts = B.map((b, i) => i).filter(i => B[i].kind === 'h' && B[i].path.at(-1) === up && !B[i].edge), items = B.map((b, i) => i).filter(i => B[i].kind === 'li' && B[i].path.at(-1) === up && !(B[i].parent >= 0)), run = parts.length > 1 ? parts : new Set(items.map(i => B[i].list)).size === 1 ? items : []; if (run.length < 2) return null; const k = place(run, n); if (run[k] === undefined) return { none: `${quote(up)} has ${run.length}` }; return { at: run[k], show: parts.length > 1 ? [run[k], ...B.map((b, i) => i).filter(i => i > run[k] && B[i].under === run[k] && B[i].kind !== 'h').slice(0, 3)] : shown(B, run, k).show, says: `${quote(B[run[k]].text)} is ${n < 0 ? 'the last, ' : ''}${k + 1} of ${run.length} under ${quote(up)}`, n: k + 1, of: run.length }; }
    if (sort === 'column') { const heads = named(ix, part, runs(B, 'row').map(r => ({ ...r, head: B.findIndex(x => x.head && x.table === B[r.at[0]].table) })).filter(r => r.head >= 0), m[4] || ''); if (heads.length !== 1) return null; const h = heads[0].head, C = B[h].cells, k = place(C, n); return C[k] ? { at: h, show: [h], says: `${n < 0 ? 'the last' : 'the ' + w} column is ${quote(C[k])}, ${k + 1} of ${C.length}`, n: k + 1, of: C.length } : { none: `the table has ${C.length} columns` }; }
    // "the first step is to call the office": the page says it in so many words
    const told = B.map((b, i) => i).filter(i => !B[i].hidden && B[i].kind !== 'h' && new RegExp(`(?<!\\p{L})${m[1]}\\s+(?:\\p{L}+\\s+)?${noun}(?!\\p{L})`, 'iu').test(B[i].text));
    if (told.length) { const is = told.filter(i => new RegExp(`(?<!\\p{L})(?:the|its|your)\\s+${m[1]}\\s+${noun}\\s+(?:is|was|:)`, 'iu').test(B[i].text)); return told.length === 1 && is.length === 1 && !m[2] && !content(m[4] || '') ? { at: is[0], show: is } : null; }
    let list = runs(B, sort); if (!list.length && sort !== 'item') { list = runs(B, 'item'); if (sort === 'step') list = list.filter(r => !B[r.at[0]].option); if (sort === 'field' && (list = list.filter(r => r.names.some(x => FIELDS.test(x)))).length === 0) return { none: 'the page shows no form with fields to fill in' }; } if (!list.length) return null;
    const type = sort === 'field' && TYPES.find(([k, re]) => (re.test(m[2] || '') || re.test(noun)) && (k !== 'number' && k !== 'date' || list.some(r => r.at.some(i => (i.as || B[i].control) === k))))?.[0]; if (type) list = list.map(r => ({ ...r, at: r.at.filter(i => (i.as || B[i].control) === type) }));
    // "the second name field": what is counted has a name of its own, and that is another run
    if (m[2] && !type && !/^(?:form|input|list|table|numbered|bullet|menu)$/.test(m[2])) { const own = named(ix, part, list, m[2]); if (!own.length) return null; list = own; }
    if (sort === 'part' && !OF_PAGE(m[4] || '')) return null; const mine = named(ix, part, list, sort === 'part' ? '' : m[4] || '', sort === 'step' || sort === 'field'); if (!mine.length) return null; // the form as a whole, however many parts it is set in
    if (mine.length > 1 && sort === 'field' && /^(?:the |this )?(?:whole |entire )?(?:form|page)$/i.test(m[4] || '')) mine.splice(0, mine.length, { at: mine.flatMap(r => r.at), names: [ix.title] }); if (type && mine.length > 1) mine.splice(0, mine.length, ...mine.filter(r => r.at.length)); if (!mine.length) return { none: `the form has no ${m[2] ? m[2] + ' ' : ''}${noun}` }; if (mine.length > 1) return { many: mine.length, what: noun };
    const run = mine[0].at, own = n >= 0 && run.every((i, j) => B[i]?.kind === 'li' && B[i].n !== undefined && (!j || B[i].n > B[run[j - 1]].n)) ? run.map(i => B[i].n) : null, said = own && own.indexOf(n + 1), k = own && said >= 0 ? said : place(run, n), over = mine[0].names.find(Boolean) || ix.title; if (run[k] === undefined) return { none: `${quote(over)} has ${run.length} ${noun.replace(/s$/, '')}${run.length === 1 ? '' : 's'}` };
    // what has no name on the page is told as such, never the next one in its place
    const real = run.filter(i => !i.as), lone = run.length - real.length; if (run[k].as) { const near = real.filter(i => Math.abs(run.indexOf(i) - k) < 2); return near.length ? { at: near[0], show: near, doubt: `the ${w} ${noun} has no name on the page, these are the ones beside it` } : { none: `the ${w} ${noun} has no name on the page` }; }
    if (own && said < 0 && own[k] !== n + 1) return { ...shown(B, run, k), doubt: `the page gives it the number ${own[k]}, its numbers begin at ${own[0]}` };
    return { ...shown(B, real, real.indexOf(run[k])), ...unlike(ix, sort, mine[0], m[4] || ''), says: `${quote(B[run[k]].text)} is ${n < 0 ? 'the last, ' : ''}${k + 1} of ${run.length} under ${quote(over)}${lone ? `, counting ${lone} without a name` : ''}`, n: k + 1, of: run.length };
  }
  const l = ALL.exec(q), sort = l && Object.keys(SORTS).find(k => SORTS[k].test(l[1])); if (sort && sort !== 'item' && sort !== 'column') {
    if (sort === 'part' && !OF_PAGE(l[2] || '')) return null;
    // "the tower has 214 steps" is what is asked, however many steps there are to get to it
    if (/^\W*how many/i.test(q) && B.some(b => !b.hidden && new RegExp(`\\d\\s+(?:\\p{L}+\\s+)?${l[1]}(?!\\p{L})`, 'iu').test(b.text))) return null;
    const mine = named(ix, part, runs(B, sort), sort === 'part' ? '' : l[2] || '', sort === 'step' || sort === 'field'); if (mine.length !== 1 || !l[2] && runs(B, sort).length > 1) return null;
    const run = mine[0].at.filter(i => !i.as), lone = mine[0].at.length - run.length, head = headOf(B, run[0]), size = run.reduce((a, i) => a + B[i].text.length, 0), over = mine[0].names.find(Boolean) || ix.title; const some = size > 2400 ? run.slice(0, 12) : run, part_ = some.length < run.length && !/^\W*how many/i.test(q) ? { doubt: `these are the first ${some.length} of ${run.length}` } : {}; return { at: run[0], show: [...(head >= 0 ? [head] : []), ...some], all: some, ...part_, ...unlike(ix, sort, mine[0], l[2] || ''), says: `${mine[0].at.length} ${mine[0].at.length > 1 ? l[1].toLowerCase() : sort} under ${quote(over)}${lone ? `, ${lone} of them without a name` : ''}`, of: mine[0].at.length };
  }
  const c = CHOICE.exec(q); if (c && B.some(b => b.option)) { const mine = named(ix, part, runs(B, 'item').filter(r => B[r.at[0]].option).map(r => ({ ...r, names: [B[r.at[0]].label.split(' > ').at(-1)] })), c[1]); if (mine.length === 1 && c[1].match(WORD)) { const run = mine[0].at, head = headOf(B, run[0]); return { at: run[0], show: [...(head >= 0 ? [head] : []), ...run], all: run, says: `${run.length} to choose from under ${quote(mine[0].names[0])}`, of: run.length }; } }
  const x = NEXT.exec(q); if (!x) return null; const back = /^(?:before|před)$/i.test(x[1]), wants = part.terms.map((t, k) => k).filter(k => !part.terms[k].soft && !part.terms[k].opt && (x[2].match(WORD) || []).some(w => stem(w) === part.terms[k].key)); if (!wants.length) return null;
  const hit = runs(B, 'step').flatMap(r => r.at.map((i, k) => ({ r, k, h: part.match(B[i].text) }))).filter(({ h }) => wants.every(k => h[k] >= .7)); if (!hit.length) return null; if (hit.length > 1) { const near = hit.flatMap(({ r, k }) => [r.at[k], r.at[k + (back ? -1 : 1)]]).filter(i => i !== undefined); return hit.length > 4 ? null : { at: near[0], show: [...new Set(near)].sort((a, b) => a - b), doubt: `${hit.length} steps say that, each in its place` }; }
  const { r, k } = hit[0], to = k + (back ? -1 : 1); if (r.at[to] === undefined) return { at: r.at[k], show: [r.at[k]], doubt: `it is the ${back ? 'first' : 'last'} of ${r.at.length} steps` };
  return { at: r.at[to], show: [r.at[k], r.at[to]], says: `step ${to + 1} of ${r.at.length}`, n: to + 1, of: r.at.length };
}
// a short run is shown whole, so that its order can be seen. of a long one the thing itself and its neighbours
function shown(B, run, k) { const all = run.reduce((a, i) => a + B[i].text.length, 0), own = all < 500 && run.length < 13 ? run : run.filter((_, j) => Math.abs(j - k) < 2), heads = own.map(i => headOf(B, i)).filter(i => i >= 0); return { at: run[k], show: [...new Set([...heads, ...own])].sort((a, b) => a - b) }; }
