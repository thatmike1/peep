// "tip | 443 m": a short label with a value, and the question names all of the label. in a long page every one of its words may
// stand in a hundred sentences, so counting words does not find such a row. what is left of the question has to be the subject of
// the page, the group the row stands in, or the sort of value it gives
import { WORD, stem } from './lex.js';
import { isKind } from './rank.js';
import { vacant } from './claim.js';

const SMALL = /^(?:the|an?|of|in|on|at|to|for|by|with|and|or|per|no|v|ve|na|a|z|ze|s|se)$/i, COUNT = /^(?:count|number|total|amount|počet)s?$/iu;
export function labelled(ix, part) {
  const { B } = ix, { terms } = part; if (part.side || part.lists || part.nth || /^(?:reason|manner)$/.test(part.kind || '')) return [];
  const hard = terms.map((t, k) => k).filter(k => !terms[k].soft && !terms[k].light), many = /(?<!\p{L})(?:how many|kolik)(?!\p{L})/iu.test(part.text), out = []; let group = '', table = null; if (!hard.length) return out;
  B.forEach((b, i) => { if (b.cells && b.table !== table) { table = b.table; group = ''; } if (b.cells && (b.group || b.cells.filter(c => c && !vacant(c, true)).length === 1 && b.cells.length > 1)) { group = b.cells.find(Boolean) || ''; return; }
    if (b.hidden || b.data || b.edge && !b.cells || b.head) return; let label, value; if (b.cells) { if (b.cells.length !== 2) return; [label, value] = b.cells; } else if (b.kind === 'dd' || b.dl && b.kind !== 'dt') { label = (b.label || '').split(' > ').at(-1); value = b.text; } else { const m = b.text.length < 160 && /^([^:.\n]{2,60}):\s+(\S.*)$/.exec(b.text); if (!m) return; [, label, value] = m; }
    if (!label || label.length > 60 || !value || value.length > 300 || vacant(value, true) || !isKind(part, value)) return; const bare = label.replace(/\([^)]*\)/g, ' '), W = (bare.match(WORD) || []).filter(w => !SMALL.test(w)); if (!W.length || W.length > 5) return;
    const own = W.filter(w => !(many && COUNT.test(w))); if (!own.length || !own.every(w => { const m = part.match(w); return terms.some((t, k) => !t.implied && m[k] >= .85 && t.key !== undefined); })) return;
    const said = part.match(bare), over = part.match([group, b.path.at(-1) || ''].join('\n')), top = part.inTitle || part.match(ix.title), mine = hard.filter(k => said[k] >= .7); if (!mine.length || mine.every(k => top[k] >= .7)) return;
    if (!hard.every(k => said[k] >= .7 || over[k] >= .7 || top[k] >= .7 || terms[k].byKind || terms[k].kind || b.cells && !terms[k].name && terms[k].df > Math.max(4, B.length * .15))) return; out.push({ i, n: mine.length }); });
  const best = Math.max(0, ...out.map(x => x.n)); return out.filter(x => x.n === best).map(x => x.i);
}
