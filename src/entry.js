// "bash-3.2 (or newer)", one line of a list of what one needs: a name, and the version that goes with it. a question that names several
// of them wants just these lines, each with its own figure, and what the page says over the list. so the entries are read as pairs
// first, wherever they stand, and a piece of code that has the same figures again is no entry. every other word of the question still
// has to be met by what stands around them, or else this says nothing
import { sentences, stem, WORD } from './lex.js';

const FIG = '(\\d+(?:\\.\\d+)+[\\p{L}\\d.+-]*|\\d{1,4}(?=\\s*(?:\\+|\\)|$|,|\\(|or\\s+(?:newer|later|higher|above|up))))', NAME = '([\\p{L}][\\p{L}\\p{N}+#_.]*(?:[ -](?!v?\\d)[\\p{L}][\\p{L}\\p{N}+#]*){0,2}?)', SAY = '(?:(?:version|versions|release|v|ver\\.?|at least|min\\.?|minimum|newer than|from|>=|≥|=|>|verze|alespoň)\\s*){0,3}';
const LINE = new RegExp(`^\\W*${NAME}(?:\\s*[-:–—,(]\\s*|\\s+|\\s*(?=[>≥=]))${SAY}${FIG}`, 'iu'), CELL = new RegExp(`^\\W*${SAY}${FIG}`, 'iu');
const WANTS = /(?<!\p{L})(?:versions?|releases?|verz[eií]\p{L}*|how (?:far back|old|new|recent|up[- ]to[- ]date)|oldest|earliest|newest|latest)(?!\p{L})/iu;
const LOW = /(?<!\p{L})(?:far back|how old|oldest|earliest|lowest|minimum|minimal|at least|nejstarší|nejnižší|minimáln\p{L}*)(?!\p{L})/iu, HIGH = /(?<!\p{L})(?:latest|newest|highest|maximum|most recent|at most|how new|how recent|nejnovější|nejvyšší)(?!\p{L})/iu;
const SAYS_LOW = /(?<!\p{L})(?:minim\p{L}*|at least|lowest|oldest|earliest|or (?:newer|later|higher|above|greater|up)|newer than|nejméně|alespoň|nejnižší|nebo novější)(?!\p{L})|[≥]|>=|\d\+/iu, SAYS_HIGH = /(?<!\p{L})(?:latest|newest|highest|maximum|up to|at most|current|most recent|nejnovější|aktuáln\p{L}*)(?!\p{L})/iu, NEEDS = /(?<!\p{L})(?:requir\p{L}*|needs?|needed|prerequisit\p{L}*|must have|should have|vyžad\p{L}*|potřeb\p{L}*)(?!\p{L})/iu;
// words that say no more than that somebody asks for a version
const PLAIN = /^(?:versions?|releases?|numbers?|minimum|minimal|lowest|oldest|earliest|newest|latest|highest|maximum|far|back|go|old|new|recent|use|used|using|run|have|has|get|need|needs|needed|requir\p{L}*|should|must|list|lists|listed|give|gives|given|say|says|name|names|page|table|text|accept\p{L}*|allow\p{L}*|work|works|least|most|install\p{L}*|software|packages?|programs?|tools?|system|machine|computer|verz\p{L}*|length|figure|figures|still|together|each|both|required|requirements?|supported|support)$/iu;

export function entries(ix) {
  if (ix.versions) return ix.versions; const { B } = ix, out = []; B.forEach((b, i) => { if (b.hidden || b.data || b.edge || b.kind === 'h' || b.kind === 'pre' && !b.prose || b.head) return;
    if (b.cells) { const x = b.cells.findIndex((c, k) => k && CELL.test(c)), name = (b.cells[0] || '').trim(); if (x > 0 && name && name.length < 50 && /\p{L}/u.test(name)) { const heads = B.filter(h => h.head && h.table === b.table); if (/\d\.\d/.test(b.cells[x]) || heads.some(h => /version|release|verz/iu.test(h.cells[x] || ''))) out.push({ i, name, version: CELL.exec(b.cells[x])[1], heads: heads.map(h => B.indexOf(h)) }); } return; }
    if (b.kind !== 'li' && b.kind !== 'dt' && b.text.length > 160) return; const m = LINE.exec(b.text); if (m && (/\./.test(m[2]) || b.kind === 'li')) out.push({ i, name: m[1].trim(), version: m[2], heads: [] }); });
  return ix.versions = out.length > 1 ? out : [];
}
const inside = (name, q) => new RegExp(`(?<![\\p{L}\\p{N}])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}]|[+#])`, 'iu').test(q);
// { at: [blocks], show: [[block, text]], doubts } or null
export function versions(ix, parts, question) {
  if (!parts.length || parts.length > 2 || parts.some(p => p.side || p.neg || p.lists && !p.kind && !WANTS.test(question)) || !(WANTS.test(question) || parts.some(p => p.kind === 'version'))) return null; const L = entries(ix); if (!L.length) return null; const { B } = ix;
  let mine = L.filter(e => inside(e.name, question)); if (!mine.length) return null; mine = mine.filter(e => !mine.some(x => x !== e && x.name.length > e.name.length && inside(e.name, x.name) && !inside(e.name, question.toLowerCase().replaceAll(x.name.toLowerCase(), ' '))));
  // a list is meant as a whole: one line that happens to look like an entry is none
  const home = e => B[e.i].table ?? B[e.i].list ?? 'u' + B[e.i].under, group = e => B[e.i].under + '|' + B[e.i].kind; mine = mine.filter(e => L.filter(x => home(x) === home(e) || group(x) === group(e)).length > 1); if (!mine.length) return null;
  const names = new Set(mine.flatMap(e => (e.name.match(WORD) || []).map(stem))), before = e => { const b = B[e.i], out = []; for (let j = e.i - 1; j >= 0 && j >= b.under && B[j].under === b.under; j--) if (B[j].kind !== 'h' && !B[j].cells && B[j].kind !== 'li' && (B[j].kind !== 'pre' || B[j].prose)) out.push(j); return out; };
  const around = e => { const b = B[e.i]; return [ix.title, ...b.path, b.label || '', b.text, ...e.heads.map(h => B[h].text), ...before(e).map(j => B[j].text), ...B.filter(x => x.of === (b.root || b.table) && b.table).map(x => x.text)].join('\n'); };
  // where a name stands in two lists, the one that meets more of the question is meant
  const free = parts.map(p => p.terms.map((t, k) => k).filter(k => { const t = p.terms[k]; return !t.soft && !t.implied && !PLAIN.test(t.word) && !names.has(t.key) && !(t.byKind && !t.name); })), met = (e, p, ks) => { const m = p.match(around(e)); return ks.filter(k => m[k] >= .55); };
  const lost = new Map(); parts.forEach((p, n) => { for (const k of free[n]) if (!mine.some(e => met(e, p, [k]).length)) lost.set(p.terms[k].key, p.terms[k]); });
  // "alabaster and jade": a name beside the others that is in no list is told as missing. any other word that nothing meets ends it
  const near = t => new RegExp(`(?:${mine.map(e => e.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?:\\s*,[^,?]+)*,?\\s+(?:and|or|nor|plus|a|i|nebo)\\s+(?:for\\s+|of\\s+)?${t.word.replace(/[^\p{L}\p{N}]/gu, '.')}(?!\\p{L})|(?<!\\p{L})${t.word.replace(/[^\p{L}\p{N}]/gu, '.')}(?:\\s*,[^,?]+)*,?\\s+(?:and|or|nor|plus|a|i|nebo)\\s+(?:for\\s+|of\\s+)?(?:${mine.map(e => e.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?!\\p{L})`, 'iu').test(question);
  if ([...lost.values()].some(t => !near(t))) return null; const absent = [...lost.values()].map(t => t.word);
  const kept = []; for (const n of new Set(mine.map(e => e.name.toLowerCase()))) { const S = mine.filter(e => e.name.toLowerCase() === n), v = S.map(e => parts.reduce((a, p, k) => a + met(e, p, free[k]).length, 0) + (LOW.test(question) && SAYS_LOW.test(around(e)) || NEEDS.test(question) && (NEEDS.test(around(e)) || SAYS_LOW.test(around(e))) ? .5 : 0)), top = Math.max(...v); kept.push(...S.filter((e, i) => v[i] === top)); }
  const doubts = [], differ = [...new Set(kept.map(e => e.name.toLowerCase()))].filter(n => new Set(kept.filter(e => e.name.toLowerCase() === n).map(e => e.version)).size > 1); if (kept.length > 8) return null;
  if (absent.length) doubts.push(`it does not mention ${absent.join(', ')}`); if (differ.length) doubts.push(`the page gives more than one version for ${differ.map(n => kept.find(e => e.name.toLowerCase() === n).name).join(', ')}`);
  if (HIGH.test(question) && !kept.every(e => SAYS_HIGH.test(around(e)))) doubts.push('the page does not say that these are the newest'); else if (LOW.test(question) && !kept.every(e => SAYS_LOW.test(around(e)) || NEEDS.test(around(e)))) doubts.push('the page does not say that these are the lowest');
  // what the page says over the list: the sentence that tells what its figures are, and no more of it than that
  const show = new Map(); for (const e of kept) { for (const h of e.heads) show.set(h, null); for (const j of before(e)) { const S = sentences(B[j].text), s = S.find(x => SAYS_LOW.test(x) || SAYS_HIGH.test(x) || NEEDS.test(x)); if (!s) continue; show.set(j, B[j].text.length < 260 ? null : (S[0] === s ? '' : '… ') + s + (S.at(-1) === s ? '' : ' …')); break; } show.set(e.i, null); }
  return { at: kept.map(e => e.i), show, doubts };
}
