// two ways to print what was read for somebody else's use: an answer as a quotation with its source, rows as csv. the exit code and
// every warning stay what they are, only the layout is another one
const cell = s => /[",\r\n]|^\s|\s$/.test(s) ? `"${s.replace(/"/g, '""')}"` : s, flat = s => String(s ?? '').replace(/\s+/g, ' ').trim();
export const PRESETS = ['quote', 'csv'];
export function lay(name, r) {
  const d = r.data, warn = r.text.split('\n').filter(l => (d.exit ? /^\[(?!copy )/ : /^\[note: /).test(l)).join('\n'); if (!/^(?:answered|ok|partial|uncertain)$/.test(d.status)) return null;
  if (name === 'quote') {
    const src = d.source || {}, P = (d.parts || []).flatMap(p => p.passages || []), key = l => l.id ?? l.text, says = l => l.role === 'answer' || l.role === 'closest', tells = new Set(P.flatMap(p => p.lines.filter(says).map(key))), seen = new Set();
    // every line is quoted under the section it stands in, and one that answers is never spent as a remark to another
    const groups = P.flatMap(p => { const out = []; for (const l of p.lines) { if (!l.text || seen.has(key(l)) || !says(l) && tells.has(key(l)) && !p.lines.some(x => says(x) && key(x) === key(l))) continue; seen.add(key(l)); const place = l.address ? { path: l.path, address: l.address } : { path: p.path, address: p.address }; if (out.at(-1) && String(out.at(-1).path) === String(place.path) && out.at(-1).address === place.address) out.at(-1).lines.push(l); else out.push({ ...place, lines: [l] }); } return out; });
    const out = groups.map(p => { const said = p.lines, where = (p.path || []).at(-1); return said.map(l => l.text.split('\n').map(x => '> ' + x).join('\n')).join('\n>\n') + `\n\n${[src.title, where !== src.title && where].filter(Boolean).map(flat).join(', ')}${src.title || where ? ', ' : ''}<${p.address || src.final}>, read ${String(src.fetched || '').slice(0, 10)}`; }).filter(Boolean);
    return out.length ? { text: out.join('\n\n') + (warn ? '\n\n' + warn : ''), warn: '' } : null; }
  const rows = d.records || []; if (!rows.length) return null; const names = []; for (const r of rows) for (const f of r.fields) for (const n of [f.name || '', ...(f.url ? [`${f.name || ''} url`] : [])]) if (!names.includes(n)) names.push(n);
  const of = (r, n) => { const f = r.fields.filter(f => (f.name || '') === n); if (f.length) return f.flatMap(f => [f.value, ...(f.more || [])]).join('\n'); const u = r.fields.find(f => f.url && `${f.name || ''} url` === n); return u ? [u.url, ...(u.more_urls || [])].join('\n') : ''; };
  // the values stay as the page has them. a spreadsheet would take some of them for a formula, and that is told beside them
  const odd = rows.flatMap(r => names.map(n => String(of(r, n)))).concat(names).filter(x => /^\s*[=+\-@]/.test(x) && !/^\s*[+-]?[\s\p{Sc}]*\d[\d\s.,:%\/\p{Sc}–-]*$/u.test(x) && !/^\s*[-+]+\s*$/.test(x)).length, formula = odd ? `[note: ${odd} value${odd > 1 ? 's begin' : ' begins'} like a formula of a spreadsheet (= + - @) and ${odd > 1 ? 'are' : 'is'} printed as the page has ${odd > 1 ? 'them' : 'it'}. Import the columns as text]` : '';
  // one empty cell alone on its line would read as no line at all
  return { text: [names, ...rows.map(r => names.map(n => of(r, n)))].map(L => L.length === 1 && String(L[0]) === '' ? '""' : L.map(x => cell(String(x))).join(',')).join('\n'), warn: [warn, formula].filter(Boolean).join('\n') };
}
