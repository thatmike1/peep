// "tip | 443 m": a short label with a value, and the question names all of the label. in a long page every one of its words may
// stand in a hundred sentences, so counting words does not find such a row. what is left of the question has to be the subject of
// the page, the group the row stands in, or the sort of value it gives
import { coversRow } from './context.js';
import { WORD, stem, KINDS } from './lex.js';
import { isKind } from './rank.js';
import { vacant } from './claim.js';
import { sizeIn } from './frame.js';

const SMALL = /^(?:the|an?|of|in|on|at|to|for|by|with|and|or|per|no|v|ve|na|a|z|ze|s|se)$/i, COUNT = /^(?:count|number|total|amount|počet)s?$/iu;
export function labelled(ix, part) {
  const { B } = ix, { terms } = part; if (part.side || part.lists || part.nth || /^(?:reason|manner)$/.test(part.kind || '')) return [];
  const hard = terms.map((t, k) => k).filter(k => !terms[k].soft && !terms[k].light), many = /(?<!\p{L})(?:how many|kolik)(?!\p{L})/iu.test(part.text), out = []; let group = null; if (!hard.length) return out;
  B.forEach((b, i) => { if (b.cells && group && !coversRow(group, b)) group = null; if (b.cells && (b.group || b.cells.filter(c => c && !vacant(c, true)).length === 1 && b.cells.length > 1)) { group = b; return; }
    if (b.hidden || b.data || b.edge && !b.cells || b.head) return; let label, value; if (b.cells) { if (b.cells.length !== 2) return; [label, value] = b.cells; } else if (b.kind === 'dd' || b.dl && b.kind !== 'dt') { label = (b.label || '').split(' > ').at(-1); value = b.text; } else { const m = b.text.length < 160 && /^([^:.\n]{2,60}):\s+(\S.*)$/.exec(b.text); if (!m) return; [, label, value] = m; }
    if (!label || label.length > 60 || !value || value.length > 300 || vacant(value, true) || !isKind(part, value)) return; const bare = label.replace(/\([^)]*\)/g, ' '), W = (bare.match(WORD) || []).filter(w => !SMALL.test(w)); if (!W.length || W.length > 5) return;
    const own = W.filter(w => !(many && COUNT.test(w))); if (!own.length || !own.every(w => { const m = part.match(w); return terms.some((t, k) => !t.implied && m[k] >= .85 && t.key !== undefined); })) return;
    const said = part.match(bare), over = part.match([b.cells && group?.cells.find(Boolean) || '', b.path.at(-1) || ''].join('\n')), top = part.inTitle || part.match(ix.title), mine = hard.filter(k => said[k] >= .7); if (!mine.length || mine.every(k => top[k] >= .7)) return;
    if (!hard.every(k => said[k] >= .7 || over[k] >= .7 || top[k] >= .7 || terms[k].byKind || terms[k].kind || b.cells && !terms[k].name && terms[k].df > Math.max(4, B.length * .15))) return; out.push({ i, n: mine.length }); });
  const best = Math.max(0, ...out.map(x => x.n)); return out.filter(x => x.n === best).map(x => x.i);
}
// "how tall is it at the tip, according to the infobox": the box of facts itself is asked, so a line of it answers or nothing does. a
// line goes by its own name and by that of the group over it. several lines that fit equally are all given
export function fromBox(ix, part) {
  if (!part.boxed || part.side) return null; const { B } = ix, { terms } = part, size = sizeIn(part.text), top = part.inTitle || part.match(ix.title), rows = []; let group = null;
  B.forEach((b, i) => { if (!b.cells || b.hidden || b.data || b.edge) return; if (group !== null && !coversRow(B[group], b)) group = null; const full = b.cells.filter(c => c && !vacant(c, true)); if (b.group || full.length === 1 && b.cells.length > 1) { group = b.group || !group ? i : group; return; } if (b.cells.length === 2 && !b.head && b.cells[0].length < 80 && !B.some(x => x.head && x.table === b.table && x.cells?.length === 2 && x.cells.every(Boolean))) rows.push({ i, group }); });
  if (!rows.length) return null; const need = terms.map((t, k) => k).filter(k => { const t = terms[k]; return !t.implied && !t.byKind && !t.unit && !KINDS[part.kind]?.('5 ' + t.word) && !t.verb && t.role !== 'verb' && t.role !== 'adverb' && (!t.soft && !t.light || t.role === 'noun' || t.role === 'name') && sizeIn(t.word) < 0 && !(top[k] >= .7); });
  const fit = rows.filter(r => { const label = B[r.i].cells[0], over = r.group === null ? '' : B[r.group].text, m = part.match([label, over].join('\n')), own = part.match(label); if (part.kind && part.strict && !isKind(part, B[r.i].cells[1])) return false; if (size >= 0 && sizeIn(label) !== size && sizeIn(over) !== size && !(need.length && need.every(k => own[k] >= .7))) return false; return need.every(k => m[k] >= .7) && (need.length || size >= 0 || terms.some((t, k) => (t.byKind || t.verb || t.role === 'verb') && own[k] >= .7)); });
  if (!fit.length || fit.length > 8) return null; return { at: fit[0].i, show: [...new Set(fit.flatMap(r => [r.group, r.i]))].filter(i => i !== null).sort((a, b) => a - b), all: fit.map(r => r.i), ...(fit.length > 1 ? { doubt: `the box gives ${fit.length} figures for it, each under its own name` } : {}) };
}
