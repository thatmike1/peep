// papers on the web: a note set in the middle of a sentence, a formula with its number laid out as a table, the entries of the
// reference list, and the tools a journal puts around all of it
import { zones, zone, twice } from './page.js';

// what latexml makes of a paper: arxiv.org/html, ar5iv and others
const latexml = { name: 'latexml paper', might: h => /class="[^"]*\bltx_(?:document|page_main)\b/.test(h), read(p) {
  const notes = p.pick('.ltx_note').filter(e => /\bltx_role_(?:footnote|endnote|thanks|note)\b|\bltx_note\b/.test(e.a.class)), set = new Set(notes);
  const lift = notes.filter(e => !p.around(e, set)).flatMap((e, i) => { const body = p.first(e, '.ltx_note_content') || e, mark = p.text(p.first(e, '.ltx_note_mark')), tags = p.inside(body, '.ltx_note_mark, .ltx_tag_note, .ltx_note_type').filter(x => x.at - body.start < 400), from = tags.reduce((a, x) => p.html.slice(a, x.at).replace(/<[^>]*>/g, '').trim() ? a : Math.max(a, x.end), body.start); const text = p.plain(p.html.slice(from, body.inside)); return text ? [{ at: e.at, end: e.end, id: e.a.id || `note-${i + 1}`, mark: mark || String(i + 1), text }] : []; });
  const wrong = p.pick('.ltx_ERROR').length, rows = p.pick('tr.ltx_equation, tr.ltx_eqn_row');
  return { lift, space: p.pick('.ltx_bibblock, .ltx_tag_equation').map(e => e.at), loose: p.pick('table.ltx_equation, table.ltx_equationgroup, table.ltx_eqn_table'), gaps: wrong ? [`${wrong} command${wrong > 1 ? 's' : ''} of the paper's source ${wrong > 1 ? 'were' : 'was'} not understood when it was turned into a page, so something may be missing or odd there`] : [],
    zones: [...zones(rows, { one: true }), ...zones(p.pick('li.ltx_bibitem'), { one: true }), ...zones(p.pick('.ltx_page_footer, .ltx_page_logo, .ltx_page_navbar, .package-alerts, .ltx_role_navigation, #header, .html-header-nav'), { edge: true })] }; } };

const arxiv = { name: 'arxiv', might: h => /<meta name="citation_arxiv_id"/.test(h) && h.includes('submission-history'), read(p) {
  return { space: p.pick('.descriptor').map(e => e.inside), zones: [...zones(p.pick('.submission-history'), { lines: true }), ...zones(p.pick('.extra-services, #labstabs, .labstabs, .bookmarks, .endorsers, .slider-wrapper, .extra-ref-cite'), { edge: true })] }; } };

const plos = { name: 'plos', might: h => h.includes('xmlns:plos=') || /<meta name="citation_publisher" content="Public Library of Science"/.test(h), read(p) {
  // a table that is only a picture has its number in the caption and none of its figures in the text
  const drawn = p.pick('.figure').filter(f => !p.first(f, 'table') && p.first(f, 'img')).map(f => /^(?:Table|Tab\.?|Box)\s*\w?\d+/i.exec(p.text(p.first(f, '.figcaption')))?.[0]).filter(Boolean);
  return { gaps: drawn.length ? [`${drawn.join(', ')} ${drawn.length > 1 ? 'are pictures' : 'is a picture'} on this page, so what stands in ${drawn.length > 1 ? 'them' : 'it'} is not in the text`] : [], skip: p.pick('ol.references .order').map(e => ({ at: e.at, end: e.end })),
    zones: [...zones(p.pick('.figure-inline-download, .reflinks, .float-title, #floatTitleTop, .article-aside, #nav-article, .nav-article, .sidebar, .title-block .signposts, #almSignposts, .close-floater, .figshare_widget, .article-tab-panel, #nav-toc, .nav-page'), { edge: true }), ...zones(p.pick('.figcaption'), { as: 'caption' })] }; } };

// who wrote it, when and where it came out: what a journal tells the indexes in its head, under the names it uses there. the authors on the
// page itself often stand there with no word that calls them authors
const cited = { name: 'citation', might: h => /<meta\b[^>]*\bname=["']?citation_(?:title|author)/i.test(h.slice(0, 200000)), read(p) {
  const r = {}; for (const e of p.pick('meta[name^="citation_"]')) { const k = e.a.name.toLowerCase(), v = p.plain(e.a.content || ''); if (!v || v.length > 300 || /_(?:abstract|reference|references|keywords|pdf_url|html_url|fulltext\w*|abstract_html_url|author_email|author_orcid|author_institution)$/.test(k)) continue; if (r[k]?.includes(v)) continue; if (r[k] && !/author|editor|issn|isbn/.test(k)) continue; r[k] = [...(r[k] || []), v]; if (r[k].length > 200) break; }
  return Object.keys(r).length > 1 ? { rows: [{ name: 'citation', rows: [Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v.join('; ')]))] }] } : null; } };

export const papers = [latexml, arxiv, plos, cited];
