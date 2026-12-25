// powerpoint: the slides in the order they are shown, each under its title, with what its text boxes and tables say and what the speaker
// wrote below it. the numbers a chart was drawn from are saved beside it, so a chart is read as its table. pictures go by their description
import { tree, kids, textIn } from './formats.js';
import { PART, no, esc, tidy, local, all, under, attr, meta, MUTE, relations, core } from './zip.js';

const SLIDES = 1000;
// the numbers behind a chart, a row for each thing on its axis. what was never saved with the file stays unknown
export function chartOf(root) {
  const text = e => tidy(e ? all(e, 'v').map(textIn).join(' ') || all(e, 't').map(textIn).join('') : ''), points = e => { const out = new Map(); if (e) for (const p of all(e, 'pt')) out.set(+(attr(p, 'idx') || 0), tidy(all(p, 'v').map(textIn).join(' '))); return out; };
  const series = all(root, 'ser').slice(0, 60).map(s => ({ name: text(under(s, 'tx')), cats: points(under(s, 'cat') || under(s, 'xVal')), vals: points(under(s, 'val') || under(s, 'yVal')) })).filter(s => s.vals.size); if (!series.length) return '';
  const rows = [...new Set(series.flatMap(s => [...s.vals.keys(), ...s.cats.keys()]))].sort((a, b) => a - b).slice(0, 2000), title = tidy(all(under(all(root, 'chart')[0], 'title') || { k: [] }, 't').map(textIn).join(''));
  return `<table>${title ? `<caption>${esc(title)}</caption>` : ''}<tr><th></th>${series.map(s => `<th>${esc(s.name)}</th>`).join('')}</tr>${rows.map(i => `<tr><td>${esc(series.map(s => s.cats.get(i)).find(Boolean) || '')}</td>${series.map(s => `<td>${esc(s.vals.get(i) || '')}</td>`).join('')}</tr>`).join('')}</table>`;
}

export function slides(zip) {
  let broken = false; const xml = n => { const t = zip.read(n); if (t === null) return null; const x = tree(t); if (x.broken) broken = true; return x.root; }, root = xml('ppt/presentation.xml'), rels = relations(xml, zip, 'ppt/presentation.xml');   const list = all(root, 'sldId').map(s => rels.get(Object.entries(s.a).find(([k]) => /:id$/.test(k))?.[1])?.to).filter(Boolean); if (!list.length) no('is a presentation without any slide in it'); let html = '', seen = 0, big = 0, missing = 0, drawn = 0; const tell = new Set();
  // a paragraph with its lines and links. a field like the number of the slide is no text
  const runs = (e, links) => { let out = ''; for (const x of kids(e)) { const n = local(x.n); if (n === 'r') { const t = esc(all(x, 't').map(textIn).join('')), to = links.get(attr(under(x, 'rPr', 'hlinkClick'), 'id')); out += to?.web && to.to && t.trim() ? `<a href="${esc(to.to)}">${t}</a>` : t; } else if (n === 'br') out += '<br>'; else if (n === 'fld' && !/^slidenum/.test(x.a.type || '')) out += esc(all(x, 't').map(textIn).join('')); else if (n === 'm' || n === 'AlternateContent') out += esc(all(x, 't').map(textIn).join('')); } return out; };
  const paragraphs = (body, links, item) => { let out = '', open = 0; const level = n => { while (open > n) { open--; out += '</ul>'; } while (open < n) { open++; out += '<ul>'; } };
    for (const p of kids(body).filter(x => local(x.n) === 'p')) { const t = runs(p, links), pr = under(p, 'pPr'), dot = !under(pr, 'buNone') && (item || under(pr, 'buChar') || under(pr, 'buAutoNum')); if (!t.replace(/<[^>]*>/g, '').trim()) continue; level(dot ? Math.min(9, +(attr(pr, 'lvl') || 0) + 1) : 0); out += dot ? `<li>${t}</li>` : `<p>${t}</p>`; } level(0); return out; };
  const table = (t, links) => `<table>${kids(t).filter(x => local(x.n) === 'tr').map((r, y) => `<tr>${kids(r).filter(x => local(x.n) === 'tc').map(c => { if (/^(?:1|true)$/.test(attr(c, 'hMerge') || attr(c, 'vMerge') || '')) return ''; const tag = !y && attr(under(t, 'tblPr'), 'firstRow') === '1' ? 'th' : 'td', n = k => Math.min(60, +(attr(c, k) || 1) || 1); return `<${tag}${n('gridSpan') > 1 ? ` colspan="${n('gridSpan')}"` : ''}${n('rowSpan') > 1 ? ` rowspan="${n('rowSpan')}"` : ''}>${kids(under(c, 'txBody') || { k: [] }).filter(x => local(x.n) === 'p').map(p => runs(p, links)).filter(s => s.trim()).join('<br>')}</${tag}>`; }).join('')}</tr>`).join('')}</table>`;
  const describe = x => { const at = all(x, 'cNvPr')[0], alt = tidy(attr(at, 'descr') || ''); if (all(x, 'decorative').some(d => attr(d, 'val') !== '0')) return ''; const e = all(x, 'ext').find(k => attr(k, 'cx')), size = (+(attr(e, 'cx') || 0) / 914400) * (+(attr(e, 'cy') || 0) / 914400); if (alt) return `<img alt="${esc(alt)}">`; if (size < 1) return ''; size >= 12 ? big++ : seen++; return MUTE; };
  function shapes(e, links, role, deep = 0) {
    let out = ''; if (deep > 20) return out;
    for (const x of kids(e)) { const n = local(x.n), ph = under(x, 'nvSpPr', 'nvPr', 'ph') || under(x, 'nvPicPr', 'nvPr', 'ph') || under(x, 'nvGraphicFramePr', 'nvPr', 'ph'), kind = ph ? attr(ph, 'type') || 'body' : ''; if (/^(?:1|true)$/.test(attr(all({ k: [x] }, 'cNvPr')[0], 'hidden') || '')) continue;
      if (n === 'grpSp') out += shapes(x, links, role, deep + 1); else if (n === 'AlternateContent') out += shapes(kids(x).find(k => local(k.n) === 'Choice') || x, links, role, deep + 1);
      else if (n === 'sp') { const body = under(x, 'txBody'); if (!body || /^(?:dt|sldNum|ftr|hdr|sldImg)$/.test(kind)) continue; if (role === 'notes') { if (kind === 'body') out += paragraphs(body, links, false); continue; } if (/^(?:title|ctrTitle)$/.test(kind)) { const t = tidy(kids(body).filter(k => local(k.n) === 'p').map(p => runs(p, links)).join(' ')); if (t) out = `<h2>${t}</h2>` + out; } else out += paragraphs(body, links, kind === 'body'); }
      else if (n === 'pic' && role !== 'notes') out += describe(x);
      else if (n === 'graphicFrame' && role !== 'notes') { const t = all(x, 'tbl')[0]; if (t) { out += table(t, links); continue; } const id = k => links.get(attr(all(x, k)[0], k === 'chart' ? 'id' : 'dm'))?.to;
        const chart = id('chart'), words = id('relIds'); if (chart && zip.has(chart)) { const c = /charts?\/chart/.test(chart) && chartOf(xml(chart)); if (c) out += c; else tell.add('charts'); } else if (words && zip.has(words)) { const L = all(xml(words), 'pt').map(p => tidy(all(p, 't').map(textIn).join(' '))).filter(Boolean); if (L.length) out += `<ul>${L.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`; } else if (all(x, 'oleObj').length) tell.add('embedded files'); }
    }
    return out;
  }
  for (const [i, part] of list.slice(0, SLIDES).entries()) {
    if (!zip.has(part)) { missing++; continue; } const x = xml(part), links = relations(xml, zip, part), own = all(x, 'spTree')[0], off = attr(kids(x)[0], 'show') === '0', body = own ? shapes(own, links) : '', notes = [...links.values()].find(r => r.type === 'notesSlide')?.to;
    const beside = notes && zip.has(notes) ? shapes(all(xml(notes), 'spTree')[0] || { k: [] }, relations(xml, zip, notes), 'notes') : ''; if (!body.replace(/<img data-mute>/g, '').trim() && !beside) { if (body) drawn++; continue; }
    html += `<section data-chapter="slide" data-page="${i + 1}"${off ? ' hidden' : ''}>${body}${beside ? `<section><h3>Notes</h3>${beside}</section>` : ''}</section>`; if (html.length > PART) no('is bigger once unpacked than this reader takes');
  }
  if (list.length > SLIDES) tell.add(`the slides after number ${SLIDES}`); if (missing) tell.add(`${missing} slide${missing > 1 ? 's' : ''} that ${missing > 1 ? 'are' : 'is'} not in the file`); if (drawn) tell.add(`${drawn} slide${drawn > 1 ? 's' : ''} with only a picture`); if (big) tell.add(big > 1 ? `${big} big pictures without a description` : 'a big picture without a description');
  const told = core(xml, zip), title = told('title'), first = tidy((/<h2>([^]*?)<\/h2>/.exec(html)?.[1] || '').replace(/<[^>]*>/g, ''));
  return { type: 'pptx', body: `<html><head>${/^(?:powerpoint presentation|prezentace aplikace powerpoint|presentation)?$/i.test(title) ? `<title>${first}</title>` + meta('', { author: told('creator'), 'dcterms.created': told('created'), 'dcterms.modified': told('modified') }).replace('<title></title>', '') : meta(title, { author: told('creator'), 'dcterms.created': told('created'), 'dcterms.modified': told('modified') })}</head><body><main>${html}</main></body></html>`, ...(tell.size ? { unread: [...tell] } : {}), ...(seen ? { pictures: seen } : {}), ...(broken ? { broken } : {}) };
}
