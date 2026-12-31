// what a page repeats in one shape, as records: a row of a table with each value under the name of its column, the terms of a list
// with what is said of them, and a list whose items all read "name: value". nothing is guessed: a value without a name has none
import { ownersOf, sameScope } from './context.js';

const clear = s => (s || '').replace(/\s+/g, ' ').trim();
export function recordsOf(B, feed) {
  // an entry of a feed is a record, however little it says: its title, its fields, its text
  if (feed) { const L = []; for (let i = 0; i < B.length; i++) { if (B[i].kind !== 'h' || B[i].level > 2) continue; const fields = [{ name: 'title', value: clear(B[i].text), at: i }], text = []; let j = i + 1, at = -1; for (; j < B.length && !(B[j].kind === 'h' && B[j].level <= 2); j++) { if (B[j].kind === 'dt') { fields.push({ name: clear(B[j].text), value: '', at: j }); if (at < 0) at = j; } else if (B[j].dl !== undefined && fields.length > 1 && B[j].label) { const f = fields.at(-1); f.value += (f.value ? '\n' : '') + clear(B[j].text); } else { text.push(clear(B[j].text)); if (at < 0) at = j; } }
      if (B[i].level === 1 && fields.length < 2) continue;
      if (text.length) fields.push({ name: 'text', value: text.join('\n'), at: i }); L.push({ at: at < 0 ? i : at, group: { kind: 'terms', caption: '' }, fields }); } return L; }
  // a table or list can contain a hidden run or a different speaker. never fold that run into
  // a visible record. index the runs once, even on a page with hundreds of small lists.
  const groups = new Map(), start = new Map(), owner = ownersOf(B);
  for (const [j, b] of B.entries()) {
    const key = b.kind === 'tr' ? 't' + b.table : b.kind === 'li' && b.list ? 'l' + b.list : null;
    if (!key || b.data) continue;
    let group = groups.get(key);
    if (!group || !sameScope(B[group[0]], b)) {
      group = [];
      groups.set(key, group);
      start.set(j, group);
    }
    group.push(j);
  }
  const out = [], done = new Set(), put = (at, group, fields) => { if (fields.some(f => f.value)) out.push({ at, group, fields }); };
  for (let i = 0; i < B.length; i++) {
    const b = B[i];
    if (done.has(i) || b.data) continue;
    if (b.kind === 'tr') {
      const rows = start.get(i);
      if (!rows) continue;
      const body = rows.filter(j => !B[j].head && !B[j].group), group = { kind: 'table' };
      const wide = rows.reduce((width, j) => Math.max(width, B[j].cells.length), 0);
      // two columns without a head are names and values of one thing
      if (body.length === rows.length && wide === 2 && body.length > 1 && body.every(j => clear(B[j].cells[0]))) {
        put(i, group, body.map(j => ({ name: clear(B[j].cells[0]), value: clear(B[j].cells[1]), at: j })));
        continue;
      }
      for (const j of body) {
        const { columns = [] } = owner(j);
        put(j, group, Array.from({ length: wide }, (_, k) => ({ name: clear(columns[k]) || null, value: clear(B[j].cells[k]) })).filter(f => f.name || f.value));
      }
      continue;
    }
    if (b.kind === 'dt') { const fields = []; let j = i; for (; sameScope(B[j], b) && (B[j].kind === 'dt' || B[j].label && B[j].home === b.home && B[j].kind !== 'h' && !B[j].cells) && (B[j].dl === undefined || b.dl === undefined || B[j].dl === b.dl || B[j].deep > (b.deep || 0)); j++) { if (B[j].kind === 'dt') { if (fields.length && !fields.at(-1).value && B[j - 1]?.kind === 'dt') fields.at(-1).name += ' / ' + clear(B[j].text); else fields.push({ name: clear(B[j].text), value: '', at: j }); } else if (fields.length) fields.at(-1).value += (fields.at(-1).value ? '\n' : '') + clear(B[j].text); done.add(j); }
      // name, role, name, role: the same names over again are the next one of its kind
      const names = fields.map(f => f.name), n = names.indexOf(names[0], 1); if (n > 1 && names.length % n === 0 && names.every((x, k) => x === names[k % n]) && new Set(names.slice(0, n)).size === n) for (let k = 0; k < fields.length; k += n) put(fields[k].at, { kind: 'terms', caption: '' }, fields.slice(k, k + n)); else put(i, { kind: 'terms', caption: '' }, fields); continue; }
    if (b.kind === 'li' && b.list) {
      const items = start.get(i);
      if (!items) continue;
      const read = items.map(j => /^([^:\n]{1,60}?):\s+(\S[^]*)$/.exec(B[j].text)); if (items.length > 1 && read.every(Boolean)) put(i, { kind: 'list', caption: '' }, read.map((m, k) => ({ name: clear(m[1]), value: clear(m[2]), at: items[k] })));
    }
  }
  // a hidden grid may sit between two rows of the same visible table.
  // continuations start at a source position, so emit the records in that order.
  return out.sort((a, b) => a.at - b.at);
}
