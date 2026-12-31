// what a page repeats in one shape, as records: a row of a table with each value under the name of its column, the terms of a list
// with what is said of them, and a list whose items all read "name: value". nothing is guessed: a value without a name has none
const clear = s => (s || '').replace(/\s+/g, ' ').trim();
export function recordsOf(B, feed) {
  // an entry of a feed is a record, however little it says: its title, its fields, its text
  if (feed) { const L = []; for (let i = 0; i < B.length; i++) { if (B[i].kind !== 'h' || B[i].level > 2) continue; const fields = [{ name: 'title', value: clear(B[i].text), at: i }], text = []; let j = i + 1, at = -1; for (; j < B.length && !(B[j].kind === 'h' && B[j].level <= 2); j++) { if (B[j].kind === 'dt') { fields.push({ name: clear(B[j].text), value: '', at: j }); if (at < 0) at = j; } else if (B[j].dl !== undefined && fields.length > 1 && B[j].label) { const f = fields.at(-1); f.value += (f.value ? '\n' : '') + clear(B[j].text); } else { text.push(clear(B[j].text)); if (at < 0) at = j; } }
      if (B[i].level === 1 && fields.length < 2) continue;
      if (text.length) fields.push({ name: 'text', value: text.join('\n'), at: i }); L.push({ at: at < 0 ? i : at, group: { kind: 'terms', caption: '' }, fields }); } return L; }
  const out = [], done = new Set(), put = (at, group, fields, more = {}) => { if (fields.some(f => f.value)) out.push({ at, group, fields, ...more }); };
  for (let i = 0; i < B.length; i++) { const b = B[i]; if (done.has(i) || b.data) continue;
    if (b.kind === 'tr') { const rows = []; for (let j = i; j < B.length; j++) if (B[j].kind === 'tr' && B[j].table === b.table) { rows.push(j); done.add(j); }
      const caption = clear(B.find(x => x.of && x.of === (b.root || b.table))?.text), heads = rows.filter(j => B[j].head && !B[j].group), body = rows.filter(j => !B[j].head && !B[j].group), wide = Math.max(...rows.map(j => B[j].cells.length)), group = { kind: 'table', caption };
      const names = Array.from({ length: wide }, (_, x) => [...new Set(heads.map(j => clear(B[j].cells[x])).filter(Boolean))].join(' / '));
      // two columns without a head are names and values of one thing
      if (!heads.length && !rows.some(j => B[j].group) && wide === 2 && body.length > 1 && body.every(j => clear(B[j].cells[0]))) { put(body[0], group, body.map(j => ({ name: clear(B[j].cells[0]), value: clear(B[j].cells[1]), at: j }))); continue; }
      let part = ''; for (const j of rows) { if (B[j].group) { part = clear(B[j].cells[0]); continue; } if (B[j].head) continue; put(j, group, Array.from({ length: wide }, (_, x) => ({ name: names[x] || null, value: clear(B[j].cells[x]) })).filter(f => f.name || f.value), part ? { part } : {}); } continue; }
    if (b.kind === 'dt') { const fields = []; let j = i; for (; B[j] && (B[j].kind === 'dt' || B[j].label && B[j].home === b.home && B[j].kind !== 'h' && !B[j].cells) && (B[j].dl === undefined || b.dl === undefined || B[j].dl === b.dl || B[j].deep > (b.deep || 0)); j++) { if (B[j].kind === 'dt') { if (fields.length && !fields.at(-1).value && B[j - 1]?.kind === 'dt') fields.at(-1).name += ' / ' + clear(B[j].text); else fields.push({ name: clear(B[j].text), value: '', at: j }); } else if (fields.length) fields.at(-1).value += (fields.at(-1).value ? '\n' : '') + clear(B[j].text); done.add(j); }
      // name, role, name, role: the same names over again are the next one of its kind
      const names = fields.map(f => f.name), n = names.indexOf(names[0], 1); if (n > 1 && names.length % n === 0 && names.every((x, k) => x === names[k % n]) && new Set(names.slice(0, n)).size === n) for (let k = 0; k < fields.length; k += n) put(fields[k].at, { kind: 'terms', caption: '' }, fields.slice(k, k + n)); else put(i, { kind: 'terms', caption: '' }, fields); continue; }
    if (b.kind === 'li' && b.list) { const items = []; for (let j = i; j < B.length; j++) if (B[j].list === b.list && B[j].kind === 'li') items.push(j); items.forEach(j => done.add(j)); const read = items.map(j => /^([^:\n]{1,60}?):\s+(\S[^]*)$/.exec(B[j].text)); if (items.length > 1 && read.every(Boolean)) put(i, { kind: 'list', caption: '' }, read.map((m, k) => ({ name: clear(m[1]), value: clear(m[2]), at: items[k] }))); } }
  return out;
}
