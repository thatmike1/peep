// excel workbooks: every sheet under its name, its rows as rows, each cell as it is shown there. a formula stands for the result that was
// saved with it, and nothing is worked out here. no macro, no outside link and no query is looked at
import { tree, kids, textIn } from './formats.js';
import { PART, no, esc, tidy, all, under, attr, meta, relations, core } from './zip.js';
import { shown, formatOf } from './numbers.js';
import { decode } from './page.js';

// how much of a workbook is read, all its sheets together
const CELLS = 200000, WIDE = 400;
const column = ref => { let n = 0; for (const c of ref) { const k = c.charCodeAt(0) & 95; if (k < 65 || k > 90) break; n = n * 26 + k - 64; } return n - 1; }, row = ref => +(/\d+$/.exec(ref)?.[0] || 0) - 1;
const span = ref => { const [a, b = a] = ref.replace(/\$/g, '').split(':'); return { x: column(a), y: row(a), right: column(b), low: row(b) }; };
// words of a cell, without how they are read out
const words = e => e.k.map(x => typeof x === 'string' ? '' : /(?:^|:)rPh$/.test(x.n) ? '' : /(?:^|:)t$/.test(x.n) ? textIn(x) : words(x)).join('');
const lines = s => esc(s.trim()).replace(/\s*\n\s*/g, '<br>');

// a sheet may hold a million cells, so it is read from front to back and not made into a tree first
function* cellsOf(xml) {
  const re = /<(?:\w+:)?(row|c)\b((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>/g, get = (a, n) => new RegExp(`(?:^|\\s)${n}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`).exec(a)?.slice(1).find(x => x !== undefined); let y = -1, x = -1;
  for (let m; (m = re.exec(xml));) {
    if (m[1] === 'row') { y = +(get(m[2], 'r') || y + 2) - 1; x = -1; yield { row: y, hidden: /^(?:1|true)$/.test(get(m[2], 'hidden') || '') }; continue; }
    const ref = get(m[2], 'r'); x = ref ? column(ref) : x + 1; if (m[3]) continue; const end = xml.slice(re.lastIndex).search(/<\/(?:\w+:)?c\s*>/), inner = end < 0 ? xml.slice(re.lastIndex) : xml.slice(re.lastIndex, re.lastIndex + end); re.lastIndex += end < 0 ? inner.length : end;
    const of = n => { const t = new RegExp(`<(?:\\w+:)?${n}\\b[^>]*?(?:/>|>([^]*?)</(?:\\w+:)?${n}\\s*>)`).exec(inner); return t ? t[1] ?? '' : null; };
    yield { x, y, type: get(m[2], 't') || 'n', style: +(get(m[2], 's') || 0), value: of('v'), formula: of('f'), rich: /<(?:\w+:)?is\b/.test(inner) ? inner : null };
  }
}

export function workbook(zip) {
  let broken = false; const xml = n => { const t = zip.read(n); if (t === null) return null; const x = tree(t); if (x.broken) broken = true; return x.root; }, root = xml('xl/workbook.xml'); if (!root || !all(root, 'sheet').length) no('is a spreadsheet without any sheet in it');
  const book = relations(xml, zip, 'xl/workbook.xml'), old = /^(?:1|true)$/.test(attr(all(root, 'workbookPr')[0], 'date1904') || ''), at = kind => [...book.values()].find(r => r.type === kind)?.to;
  const shared = zip.has(at('sharedStrings') || '') ? all(xml(at('sharedStrings')), 'si').map(words) : [], styles = zip.has(at('styles') || '') ? xml(at('styles')) : null, own = new Map(styles ? all(styles, 'numFmt').map(f => [+f.a.numFmtId, f.a.formatCode || '']) : []), looks = styles ? kids(all(styles, 'cellXfs')[0] || { k: [] }).map(x => formatOf(x.a.numFmtId, own)) : [];
  let html = '', left = CELLS, blank = 0; const unread = [], over = [];
  for (const s of all(root, 'sheet')) {
    const part = book.get(attr(s, 'id'))?.to, name = tidy(s.a.name || ''); if (!part || !zip.has(part)) { unread.push(`the sheet “${name}”, which is not in the file`); continue; } if (/chartsheets\//.test(part)) { unread.push(`the chart “${name}”`); continue; }
    if (left <= 0) { over.push(name); continue; } const text = zip.read(part), out = sheet(text, part); if (out) html += `<section data-chapter="sheet"${/hidden/i.test(s.a.state || '') ? ' hidden' : ''}><h2>${esc(name)}</h2>${out}</section>`; if (html.length > PART) no('is bigger once unpacked than this reader takes');
    if (out && left <= 0) over.push(`the rest of ${name}`);
  }
  if (over.length) unread.push(`${over.length > 3 ? over.slice(0, 3).join(', ') + ' and more' : over.join(' and ')}, beyond the first ${CELLS.toLocaleString('en')} cells`); if (blank) unread.push(`${blank} formula${blank > 1 ? 's' : ''} without a saved result`);
  const told = core(xml, zip);
  return { type: 'xlsx', body: `<html><head>${meta(told('title') || '', { author: told('creator'), 'dcterms.created': told('created'), 'dcterms.modified': told('modified') })}</head><body><main>${html}</main></body></html>`, ...(unread.length ? { unread } : {}), ...(broken ? { broken } : {}) };

  function sheet(text, part) {
    const grid = new Map(), hiddenRows = new Set(), links = relations(xml, zip, part), tail = text.slice(text.search(/<\/(?:\w+:)?sheetData\s*>|<(?:\w+:)?sheetData\s*\/>/) + 1), top = text.slice(0, Math.max(0, text.search(/<(?:\w+:)?sheetData\b/)));
    const off = [...top.matchAll(/<(?:\w+:)?col\b[^>]*>/g)].map(m => /\bhidden\s*=\s*["'](?:1|true)/.test(m[0]) ? [+(/\bmin\s*=\s*["'](\d+)/.exec(m[0])?.[1] || 0) - 1, +(/\bmax\s*=\s*["'](\d+)/.exec(m[0])?.[1] || 0) - 1] : null).filter(Boolean), aside = x => off.some(([a, z]) => a <= x && x <= z);
    for (const c of cellsOf(text)) {
      if (c.row !== undefined) { if (c.hidden) hiddenRows.add(c.row); continue; } if (c.x >= WIDE) continue; let t = '', plain = true;
      if (c.type === 's') t = shared[+c.value] ?? ''; else if (c.type === 'inlineStr' || c.rich) t = words(tree(c.rich || '').root); else if (c.type === 'str' || c.type === 'e') t = decode(c.value || ''); else if (c.type === 'b') t = c.value === '1' ? 'TRUE' : c.value === '0' ? 'FALSE' : ''; else if (c.type === 'd') t = c.value || ''; else if (c.value !== null && c.value !== '') { t = shown(decode(c.value), looks[c.style], old); plain = false; }
      // a formula nobody ever worked out: what it says is all there is
      if (!t && c.formula && c.value === null) { t = '=' + decode(c.formula); blank++; } if (!t.trim()) continue; if (left-- <= 0) break;
      if (!grid.has(c.y)) grid.set(c.y, new Map()); grid.get(c.y).set(c.x, { t, plain });
    }
    if (!grid.size) return '';
    for (const m of tail.matchAll(/<(?:\w+:)?hyperlink\b[^>]*>/g)) { const r = tree(m[0].replace(/\/?>$/, '/>')).root, e = kids(r)[0], to = links.get(attr(e, 'id'))?.to, a = to && span(attr(e, 'ref') || 'A1'), cell = a && grid.get(a.y)?.get(a.x); if (cell) cell.to = to; }
    const joined = new Map(), under_ = new Set(); for (const m of tail.matchAll(/<(?:\w+:)?mergeCell\b[^>]*\bref\s*=\s*["']([^"']+)/g)) { const a = span(m[1]); if (a.right - a.x > WIDE || a.low - a.y > 5000 || a.right < a.x || a.low < a.y) continue; joined.set(a.y + ':' + a.x, a); if (under_.size < CELLS) for (let y = a.y; y <= a.low; y++) for (let x = a.x; x <= a.right; x++) if (y > a.y || x > a.x) under_.add(y + ':' + x); }
    // rows with nothing between them belong together, and a gap begins something new
    const rows = [...grid.keys()].sort((a, b) => a - b), parts = []; for (const y of rows) { const last = parts.at(-1), end = last && Math.max(last.at(-1), ...[...grid.get(last.at(-1)).keys()].map(x => joined.get(last.at(-1) + ':' + x)?.low ?? 0)); if (last && y <= end + 1) last.push(y); else parts.push([y]); }
    const heads = [...links.values()].filter(r => r.type === 'table' && zip.has(r.to)).map(r => { const t = under(xml(r.to), 'table'); return t && attr(t, 'headerRowCount') !== '0' ? span(attr(t, 'ref') || 'A1').y : -1; });
    return parts.map(P => block(P)).join('') + notes();

    function block(P) {
      const all_ = P.flatMap(y => [...grid.get(y).keys()]), from = Math.min(...all_), to = Math.max(...all_, ...P.flatMap(y => [...grid.get(y).keys()].map(x => joined.get(y + ':' + x)?.right ?? 0))); const say = c => { const s = lines(c.t); return c.to ? `<a href="${esc(c.to)}">${s}</a>` : s; };
      // one cell alone in its row, over the others, is a title or a remark
      if (from === to || P.every(y => grid.get(y).size === 1)) return P.map(y => [...grid.get(y).values()].map(c => `<p${hiddenRows.has(y) ? ' hidden' : ''}>${say(c)}</p>`).join('')).join('');
      let k = 0, lead = ''; while (k < P.length - 1 && grid.get(P[k]).size === 1 && !heads.includes(P[k])) { lead += `<p${hiddenRows.has(P[k]) ? ' hidden' : ''}>${[...grid.get(P[k]).values()].map(say).join('')}</p>`; k++; }
      const body = P.slice(k), first = [...grid.get(body[0]).values()], after = body.slice(1).flatMap(y => [...grid.get(y).values()]), named = body.find(y => heads.includes(y));
      // the first row names the columns when the file says so, or when it is all words over rows that are not
      const head = named ?? (first.length > 1 && body.length > 1 && first.every(c => c.plain && c.t.length < 80) && (after.some(c => !c.plain) || body.length > 3 && new Set(first.map(c => c.t)).size === first.length) ? body[0] : -1);
      return lead + '<table>' + body.map(y => { const cells = grid.get(y); let out = ''; for (let x = from; x <= to; x++) { if (under_.has(y + ':' + x)) continue; const c = cells.get(x), a = joined.get(y + ':' + x), tag = y === head ? 'th' : 'td'; out += `<${tag}${a && a.right > a.x ? ` colspan="${Math.min(a.right, to) - a.x + 1}"` : ''}${a && a.low > a.y ? ` rowspan="${a.low - a.y + 1}"` : ''}${aside(x) ? ' hidden' : ''}>${c ? say(c) : ''}</${tag}>`; } return `<tr${hiddenRows.has(y) ? ' hidden' : ''}>${out}</tr>`; }).join('') + '</table>';
    }
    // what people wrote beside a cell, each with the cell it belongs to
    function notes() {
      const L = [...links.values()].filter(r => r.type === 'comments' && zip.has(r.to)).flatMap(r => { const c = xml(r.to), by = all(c, 'author').map(a => tidy(textIn(a))); return all(c, 'comment').map(n => ({ at: attr(n, 'ref') || '', who: by[+attr(n, 'authorId')] || '', t: tidy(words(n)) })); }).filter(n => n.t).slice(0, 2000);
      return L.length ? `<dl>${L.map(n => `<dt>${esc(n.at)}</dt><dd>${esc(n.who && !n.t.startsWith(n.who) ? n.who + ': ' + n.t : n.t)}</dd>`).join('')}</dl>` : '';
    }
  }
}
