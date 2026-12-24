// word documents and epub books: zip files with xml inside. the container is data and nothing else. a part is only read out of memory
// under its own name, nothing is written to disk, no address in it is opened, no macro, object or picture is looked at, and what
// unpacks to more than there is room for ends the reading
import { inflateRawSync } from 'zlib';
import { tree, kids, textIn, contained } from './formats.js';
import { attrs } from './page.js';

const ROOM = 40e6, PART = 25e6, NAMES = 5000, no = why => { throw Object.assign(new Error(why), { own: true }); };
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'), tidy = s => s.replace(/\s+/g, ' ').trim();
// where a picture stands that nobody described. it is never shown or listed, only said to be there beside an answer
const MUTE = '<img data-mute>';
export const isZip = b => b.length > 30 && b[0] === 0x50 && b[1] === 0x4b && b[2] === 3 && b[3] === 4;

// the parts of a zip file by name, each unpacked when it is asked for
function unpack(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), u16 = i => v.getUint16(i, true), u32 = i => v.getUint32(i, true); let e = b.length - 22; for (const end = Math.max(0, e - 65535); e >= end && u32(e) !== 0x06054b50; e--); if (e < 0 || u32(e) !== 0x06054b50) no('is a zip file that breaks off');
  const n = u16(e + 10), parts = new Map(); let i = u32(e + 16), left = ROOM; if (n === 0xffff || i === 0xffffffff || n > NAMES) no('is a zip file with too many parts to read');
  for (let k = 0; k < n; k++) { if (i + 46 > b.length || u32(i) !== 0x02014b50) no('is a damaged zip file'); const name = new TextDecoder().decode(b.subarray(i + 46, i + 46 + u16(i + 28))); if (parts.has(name)) no('is a zip file that has two parts of one name'); parts.set(name, { flags: u16(i + 8), how: u16(i + 10), crc: u32(i + 16), size: u32(i + 20), at: u32(i + 42) }); i += 46 + u16(i + 28) + u16(i + 30) + u16(i + 32); }
  return { names: [...parts.keys()], has: x => parts.has(x), read(name) {
    const p = parts.get(name); if (!p) return null; if (p.flags & 1) no('is protected with a password'); if (p.at + 30 > b.length || u32(p.at) !== 0x04034b50) no('is a damaged zip file');
    const from = p.at + 30 + u16(p.at + 26) + u16(p.at + 28), raw = b.subarray(from, from + p.size); let out; if (raw.length < p.size) no('is a zip file that breaks off'); const most = Math.min(left, PART);
    if (p.how === 0) out = raw; else if (p.how === 8) { try { out = inflateRawSync(raw, { maxOutputLength: Math.max(1, most) }); } catch (x) { no(/larger|too large|BUFFER/i.test(x.code + x.message) ? 'is bigger once unpacked than this reader takes' : 'is a damaged zip file'); } } else no('is packed in a way this reader does not know');
    if (out.length > most) no('is bigger once unpacked than this reader takes'); left -= out.length; if (Bun.hash.crc32(out) >>> 0 !== p.crc) no('is a damaged zip file'); return new TextDecoder(out[0] === 0xff && out[1] === 0xfe ? 'utf-16le' : out[0] === 0xfe && out[1] === 0xff ? 'utf-16be' : 'utf-8').decode(out); } };
}
const local = n => n.replace(/^[^:]*:/, ''), under = (e, ...path) => path.reduce((x, n) => x && kids(x).find(k => local(k.n) === n), e), all = (e, n, out = []) => { const open = [e]; while (open.length) { const x = open.pop(); for (const k of kids(x).reverse()) open.push(k); if (x !== e && local(x.n) === n) out.push(x); } return out; };
const attr = (e, n) => { for (const [k, v] of Object.entries(e?.a || {})) if (local(k) === n) return v; }, on = e => !!e && !/^(?:0|false|off|none)$/i.test(attr(e, 'val') ?? '1');
const meta = (title, told) => `<title>${esc(title)}</title>${Object.entries(told).filter(([, v]) => v).map(([k, v]) => `<meta name="${k}" content="${esc(v)}">`).join('')}`;

function word(zip) {
  let broken = false; const xml = n => { const t = zip.read(n); if (t === null) return null; const x = tree(t); if (x.broken) broken = true; return x.root; }, root = xml('word/document.xml'), body = root && all(root, 'body')[0]; if (!body) no('is a Word document without any text part');
  const heads = new Map(), styles = xml('word/styles.xml'); if (styles) for (const s of all(styles, 'style')) { const name = attr(under(s, 'name'), 'val') || '', lvl = attr(under(s, 'pPr', 'outlineLvl'), 'val'), h = /^heading (\d)/i.exec(name)?.[1] || (/^title$/i.test(name) ? 0 : lvl !== undefined && +lvl < 9 ? +lvl + 1 : null); if (h !== null) heads.set(attr(s, 'styleId'), +h); }
  const targets = new Map(), rels = xml('word/_rels/document.xml.rels'); if (rels) for (const r of all(rels, 'Relationship')) if (/\/hyperlink$/.test(r.a.Type || '') && /^https?:\/\//i.test(r.a.Target || '')) targets.set(r.a.Id, r.a.Target);
  // a picture is told by the text its author gave it. without one, a big one may well be what the document is about, a small one
  // is counted, and what is there for looks or no bigger than a stamp is left alone
  let seen = 0, big = 0; const picture = x => { if (!all(x, 'blip').length || all(x, 'decorative').some(on)) return ''; const alt = tidy(attr(all(x, 'docPr')[0], 'descr') || ''), e = all(x, 'extent')[0], size = (+(attr(e, 'cx') || 0) / 914400) * (+(attr(e, 'cy') || 0) / 914400); if (!alt && size < .1) return ''; if (!alt && size >= 1) size >= 12 ? big++ : seen++; return alt ? `<img alt="${esc(alt)}">` : MUTE; };
  // the words of a paragraph. what was struck out while changes were tracked is no longer there, and what an app would show twice is taken once
  const runs = (e, boxes, veiled) => { let out = ''; for (const x of e.k) { if (typeof x === 'string') continue; const n = local(x.n);
    if (n === 't') out += esc(textIn(x)); else if (n === 'tab') out += ' '; else if (n === 'br' || n === 'cr') out += attr(x, 'type') ? ' ' : '<br>'; else if (n === 'noBreakHyphen') out += '-'; else if (n === 'sym') out += ' ';
    else if (n === 'r') { const t = runs(x, boxes, veiled); if (on(under(x, 'rPr', 'vanish'))) { if (t.trim()) veiled.push(t); } else out += t; } else if (n === 'hyperlink') { const t = runs(x, boxes, veiled), to = targets.get(attr(x, 'id')); out += to ? `<a href="${esc(to)}">${t}</a>` : t; }
    else if (n === 'footnoteReference' || n === 'endnoteReference') out += `<sup><a href="#${n[0]}n${esc(attr(x, 'id') || '')}">[${esc(attr(x, 'id') || '')}]</a></sup>`; else if (n === 'txbxContent') boxes.push(x); else if (n === 'drawing') out += picture(x) + runs(x, boxes, veiled); else if (n === 'AlternateContent') out += runs(kids(x).find(k => local(k.n) === 'Choice') || x, boxes, veiled);
    else if (!/^(?:del|moveFrom|instrText|delText|pPr|rPr|Fallback|sdtPr|commentReference)$/.test(n)) out += runs(x, boxes, veiled); } return out; };
  const flow = (e, depth = 0) => { let out = ''; const open = []; const level = n => { while (open.length > n) { open.pop(); out += '</ul>'; } while (open.length < n) { open.push(1); out += '<ul>'; } }; if (depth > 30) return '';
    for (const x of kids(e)) { const n = local(x.n);
      if (n === 'p') { const boxes = [], veiled = [], text = runs(x, boxes, veiled), pr = under(x, 'pPr'), style = attr(under(pr, 'pStyle'), 'val'), own = attr(under(pr, 'outlineLvl'), 'val'), h = own !== undefined && +own < 9 ? +own + 1 : heads.get(style), num = under(pr, 'numPr'), item = num && attr(under(num, 'numId'), 'val') !== '0' && h === undefined; level(item ? Math.min(9, +(attr(under(num, 'ilvl'), 'val') || 0) + 1) : 0);
        if (text.trim()) out += h !== undefined ? `<h${Math.min(6, h + 1)}>${text}</h${Math.min(6, h + 1)}>` : item ? `<li>${text}</li>` : `<p>${text}</p>`; for (const t of veiled) out += `<p hidden>${t}</p>`; for (const t of boxes) out += flow(t, depth + 1); }
      else if (n === 'tbl') { level(0); out += table(x, depth); } else if (n === 'sdt') { level(0); const c = under(x, 'sdtContent'); if (c) out += flow(c, depth + 1); } else if (/^(?:ins|moveTo|smartTag|customXml)$/.test(n)) out += flow(x, depth + 1); }
    level(0); return out; };
  const table = (t, depth) => { const look = under(t, 'tblPr', 'tblLook'), first = attr(look, 'firstRow') === '1' || attr(look, 'firstRow') === undefined && !!(parseInt(attr(look, 'val') || '0', 16) & 0x20), rows = kids(t).flatMap(x => local(x.n) === 'tr' ? [x] : local(x.n) === 'sdt' ? all(x, 'tr') : []), from = new Map();
    const cells = rows.map((r, y) => { const pad = n => Math.min(60, Math.max(0, +(attr(under(r, 'trPr', n), 'val') || 0) || 0)), top = y === 0 && first || on(under(r, 'trPr', 'tblHeader')), gap = () => ({ html: '', span: 1, down: 1, head: top }), L = Array.from({ length: pad('gridBefore') }, gap); let col = L.length; for (const c of kids(r).flatMap(x => local(x.n) === 'tc' ? [x] : local(x.n) === 'sdt' ? all(x, 'tc') : [])) { const pr = under(c, 'tcPr'), span = Math.min(60, +(attr(under(pr, 'gridSpan'), 'val') || 1) || 1), m = under(pr, 'vMerge'); if (m && attr(m, 'val') !== 'restart' && from.has(col)) from.get(col).down++; else { const cell = { html: flow(c, depth + 1).replace(/^<p>([^]*)<\/p>$/, (all, x) => x.includes('<p>') ? all : x), span, down: 1, head: y === 0 && first || on(under(r, 'trPr', 'tblHeader')) }; L.push(cell); m ? from.set(col, cell) : from.delete(col); } col += span; } L.push(...Array.from({ length: pad('gridAfter') }, gap)); return L; });
    return '<table>' + cells.map(L => '<tr>' + L.map(c => `<${c.head ? 'th' : 'td'}${c.span > 1 ? ` colspan="${c.span}"` : ''}${c.down > 1 ? ` rowspan="${c.down}"` : ''}>${c.html}</${c.head ? 'th' : 'td'}>`).join('') + '</tr>').join('') + '</table>'; };
  let html = flow(body); for (const [part, one, sign] of [['footnotes', 'footnote', 'fn'], ['endnotes', 'endnote', 'en']]) { const r = xml(`word/${part}.xml`), L = r ? all(r, one).filter(x => !attr(x, 'type')) : []; if (L.length) html += L.map(x => `<p id="${sign}${esc(attr(x, 'id') || '')}">[${esc(attr(x, 'id') || '')}] ${flow(x).replace(/<\/?p>/g, ' ').trim()}</p>`).join(''); }
  // what repeats on every page, and what others wrote in the margin, stands apart
  let rest = zip.names.filter(n => /^word\/(?:header|footer)\d*\.xml$/.test(n)).slice(0, 40).map(n => { const r = xml(n), e = r && kids(r)[0]; return e ? flow(e) : ''; }).filter((x, i, L) => x && L.indexOf(x) === i).join(''); const notes = xml('word/comments.xml'); if (notes) rest += all(notes, 'comment').map(c => `<p>${esc(attr(c, 'author') || '')}: ${flow(c).replace(/<\/?p>/g, ' ').trim()}</p>`).join('');
  const core = zip.has('docProps/core.xml') && xml('docProps/core.xml'), told = n => core ? tidy(all(core, n).map(textIn)[0] || '') : '', title = told('title') || tidy(/<h1>([^]*?)<\/h1>/.exec(html)?.[1].replace(/<[^>]*>/g, '') || '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  const unread = [...(zip.names.some(n => /^word\/charts\/chart/.test(n)) ? ['charts'] : []), ...(zip.names.some(n => /^word\/embeddings\//.test(n)) ? ['embedded files'] : []), ...(big ? [big > 1 ? `${big} big pictures without a description` : 'a big picture without a description'] : [])];
  return { type: 'docx', body: `<html><head>${meta(title, { author: told('creator'), 'dcterms.created': told('created'), 'dcterms.modified': told('modified') })}</head><body><main>${html}</main>${rest ? `<footer>${rest}</footer>` : ''}</body></html>`, ...(unread.length ? { unread } : {}), ...(seen ? { pictures: seen } : {}), ...(broken ? { broken } : {}) };
}

function book(zip) {
  let broken = false; const xml = n => { const t = zip.read(n); if (t === null) return null; const x = tree(t); if (x.broken) broken = true; return x.root; }, box = xml('META-INF/container.xml'), at = box && all(box, 'rootfile')[0]?.a['full-path'], opf = at && xml(at); if (!opf) no('is an EPUB without a list of its chapters');
  const dir = at.includes('/') ? at.slice(0, at.lastIndexOf('/') + 1) : '', norm = h => { let p; try { p = decodeURIComponent(h.replace(/[#?].*$/, '')); } catch { p = h; } const out = []; for (const s of (dir + p).split('/')) if (s === '..') out.pop(); else if (s && s !== '.') out.push(s); return out.join('/'); };
  const items = new Map(all(opf, 'item').map(x => [x.a.id, x.a])), spine = all(opf, 'itemref').map(x => items.get(x.a.idref)).filter(x => x && /html/.test(x['media-type'] || '')), told = n => all(opf, n).map(x => tidy(textIn(x))).filter(Boolean), locked = zip.has('META-INF/encryption.xml') ? zip.read('META-INF/encryption.xml') : ''; if (!spine.length) no('is an EPUB without any chapter of text');
  // every chapter is a part of its own. one without a visible heading goes by the name the table of contents or its own title gives it
  const toc = new Map(), link = (h, t) => { if (h && !h.includes('#') && tidy(t)) { const k = norm(h); if (!toc.has(k)) toc.set(k, tidy(t)); } };
  const nav = [...items.values()].find(x => /(?:^|\s)nav(?:\s|$)/.test(x.properties || '')), ncx = [...items.values()].find(x => /ncx/.test(x['media-type'] || ''));
  for (const [x, read] of [[nav, r => all(r, 'a').forEach(a => link(a.a.href, textIn(a)))], [ncx, r => all(r, 'navPoint').forEach(p => link(under(p, 'content')?.a.src, textIn(under(p, 'navLabel') || '')))]]) if (x && !locked.includes(norm(x.href || ''))) { const n = norm(x.href || ''), r = zip.has(n) && xml(n); if (r) read(r); }
  const named = p => tidy(/<title\b[^>]*>([^<]*)<\/title/i.exec(p)?.[1] || ''); let drawn = 0, seen = 0;
  let html = '', missing = 0; for (const x of spine.slice(0, 2000)) { const name = norm(x.href || ''); if (locked.includes(name) || !zip.has(name)) { missing++; continue; } const page = zip.read(name), body = /<body\b[^>]*>([^]*?)(?:<\/body\s*>|$)/i.exec(page)?.[1] ?? page;
    // chapters point at each other and at pictures inside the book, and none of that has an address here
    const text = contained(body, 0), said = tidy(text.replace(/<[^>]*>/g, ' ')), own = named(page); if (!said) { if (/<(?:img|image|svg)\b/i.test(body) && x !== spine[0]) drawn++; continue; }
    const first = /^(?:\s|<(?!h[1-6]\b)[^>]*>)*<h[1-6]\b/i.test(text), title = first ? '' : toc.get(name) || (own && own.toLowerCase() !== (told('title')[0] || '').toLowerCase() ? own : '');
    html += '<section data-chapter>' + (title ? `<h1>${toc.get(name) ? esc(title) : title}</h1>` : '') + text.replace(/<img\b[^>]*>/gi, t => { const a = attrs(t), alt = tidy(a.alt || ''); if (!alt && +(a.width || 999) < 100 || a.alt === '' || a.role === 'presentation') return ''; if (!alt) seen++; return alt ? `<img alt="${esc(alt)}">` : MUTE; }).replace(/\s(?:href|src|cite)="(?!https?:\/\/)[^"]*"/gi, '').replace(/\sid="[^"]*"/gi, '') + '</section>'; if (html.length > PART) no('is bigger once unpacked than this reader takes'); }
  if (missing === spine.length) no('is a protected EPUB: its chapters are encrypted'); const title = told('title')[0] || '';
  return { type: 'epub', body: `<html${told('language')[0] ? ` lang="${esc(told('language')[0])}"` : ''}><head>${meta(title, { author: told('creator').join(', '), 'dc.date': told('date')[0] || '' })}</head><body><main>${html}</main></body></html>`, ...(missing || drawn ? { unread: [...(missing ? [`${missing} chapter${missing > 1 ? 's' : ''} that ${missing > 1 ? 'are' : 'is'} encrypted or not in the file`] : []), ...(drawn ? [`${drawn} page${drawn > 1 ? 's' : ''} with only a picture`] : [])] } : {}), ...(seen ? { pictures: seen } : {}), ...(broken ? { broken } : {}) };
}

// the text of such a file, or why there is none
export function officeText(b) {
  try { const zip = unpack(b); if (zip.has('word/document.xml')) return word(zip); if (zip.has('META-INF/container.xml')) return book(zip);
    no(zip.has('xl/workbook.xml') ? 'is a spreadsheet, and this reader takes Word documents and EPUB books only' : zip.has('ppt/presentation.xml') ? 'is a presentation, and this reader takes Word documents and EPUB books only' : 'is a zip file, and this reader takes Word documents and EPUB books only'); }
  catch (e) { return { error: e.own ? e.message : 'is a damaged document' }; }
}
