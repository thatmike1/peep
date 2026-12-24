// two ways to print what was read for somebody else's use: an answer as a quotation with its source, rows as csv. the exit code and
// every warning stay what they are, only the layout is another one
const cell = s => /[",\r\n]|^\s|\s$/.test(s) ? `"${s.replace(/"/g, '""')}"` : s, flat = s => String(s ?? '').replace(/\s+/g, ' ').trim();
export const PRESETS = ['quote', 'csv'];
export function lay(name, r) {
  const d = r.data, warn = r.text.split('\n').filter(l => (d.exit ? /^\[(?!copy )/ : /^\[note: /).test(l)).join('\n'); if (!/^(?:answered|ok|partial|uncertain)$/.test(d.status)) return null;
  if (name === 'quote') {
    const src = d.source || {}, seen = new Set(), out = (d.parts || []).flatMap(p => p.passages || []).map(p => { const said = p.lines.filter(l => l.text && !seen.has(l.id ?? l.text) && seen.add(l.id ?? l.text)); if (!said.length) return ''; const where = (p.path || []).at(-1); return said.map(l => l.text.split('\n').map(x => '> ' + x).join('\n')).join('\n>\n') + `\n\n${[src.title, where !== src.title && where].filter(Boolean).map(flat).join(', ')}${src.title || where ? ', ' : ''}<${p.address || src.final}>, read ${String(src.fetched || '').slice(0, 10)}`; }).filter(Boolean);
    return out.length ? { text: out.join('\n\n') + (warn ? '\n\n' + warn : ''), warn: '' } : null; }
  const rows = d.records || []; if (!rows.length) return null; const names = []; for (const r of rows) for (const f of r.fields) for (const n of [f.name || '', ...(f.url ? [`${f.name || ''} url`] : [])]) if (!names.includes(n)) names.push(n);
  const of = (r, n) => { const f = r.fields.filter(f => (f.name || '') === n); if (f.length) return f.map(f => f.value).join('\n'); const u = r.fields.find(f => f.url && `${f.name || ''} url` === n); return u ? u.url : ''; };
  return { text: [names, ...rows.map(r => names.map(n => of(r, n)))].map(L => L.map(x => cell(String(x))).join(',')).join('\n'), warn };
}
