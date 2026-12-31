// reference pages for developers: tables made of boxes, tabs that hold the same thing for several tools, line numbers beside code, and the
// frame that a documentation tool puts around its text
import { zones, zone } from './page.js';

const cls = e => (e.a.class || '').split(/\s+/);
// the summary of a class: a grid of boxes, as many to a row as there are heads over it
const javadoc = { name: 'javadoc', might: h => /<meta name="generator" content="javadoc/i.test(h) || /class="summary-table\b/.test(h) && /class="member-signature"/.test(h), read(p) {
  const as = []; for (const t of p.pick('.summary-table')) { const heads = t.kids.filter(e => cls(e).includes('table-header')), wide = heads.length; if (wide < 2 || t.kids.length % wide || t.kids.some(e => e.tag !== 'div')) continue;
    as.push([t, 'table']); t.kids.forEach((e, i) => as.push([e, i < wide ? 'th' : 'td', i % wide === 0])); }
  return { as, zones: zones(p.pick('.sub-nav, .top-nav, .nav-bar, .skip-nav, #navbar-top, .search-input-container'), { edge: true }) }; } };

const rustdoc = { name: 'rustdoc', might: h => /<rustdoc-topbar\b|class="(?:[^"]*\s)?rustdoc(?:\s|")|class="rustdoc-page"/.test(h), read(p) {
  // the version stands in the side bar and in the site's own menu, nowhere in the text
  return { space: p.pick('.sidebar-crate .version').map(e => e.at), zones: [...zones(p.pick('rustdoc-topbar, .nav-container, .mobile-topbar, #copy-path, .rustdoc-breadcrumbs, .out-of-band, .sub-heading .src, h1 > button, rustdoc-toolbar'), { edge: true }), ...zones(p.pick('summary.hideme'), { edge: true, as: 'p' }), ...zones(p.pick('.sidebar-crate'), { open: true, one: true })] }; } };

// which tab opens which part: told by the page's own ids, or by their order where there are as many tabs as parts
const words = (p, e) => { const t = p.text(e); return t && t.length <= 60 ? t : ''; };
const tabs = { name: 'tabs', might: h => /role=["']?tabpanel|class=["'][^"']*(?<![\w-])(?:tabbed-set|sd-tab-set)(?![\w-])/.test(h), read(p) {
  const out = [], put = (e, t) => { if (t && !p.inside(e, 'h1, h2, h3, h4').slice(0, 1).some(h => p.text(h) === t)) out.push(zone(e, { label: t })); }, named = id => id && p.all.find(e => e.text.includes(id) && e.a.id === id), opens = new Map(), many = new Set();
  // tabs that all open the same part only sift what it shows, and none of them is its name
  for (const e of p.pick('[role="tab"][aria-controls]')) { const id = e.a['aria-controls']; if (opens.has(id)) many.add(id); opens.set(id, e); }
  for (const e of p.pick('[role="tabpanel"]')) { if (many.has(e.a.id)) continue; const own = opens.get(e.a.id) || named((e.a['aria-labelledby'] || '').split(/\s+/)[0]); if (own) { put(e, words(p, own)); continue; }
    const beside = e.up?.kids.filter(x => x.a.role === 'tabpanel') || []; let u = e.up, list = null; for (let k = 0; u && k < 3 && !list; k++, u = u.up) { const L = p.inside(u, '[role="tablist"]'); if (L.length === 1) list = L[0]; else if (L.length) break; } const T = list ? p.inside(list, '[role="tab"]') : []; if (T.length === beside.length) put(e, words(p, T[beside.indexOf(e)])); }
  const sets = new Set(p.pick('.tabbed-set')); for (const s of sets) { const own = x => p.around(x, sets) === s, L = p.inside(s, '.tabbed-labels > label').filter(own), B = p.inside(s, '.tabbed-content > .tabbed-block').filter(own); if (L.length === B.length) B.forEach((b, i) => put(b, words(p, L[i]))); }
  for (const e of p.pick('.sd-tab-content')) { const l = e.row[e.i - 1]; if (l?.tag === 'label') put(e, words(p, l)); }
  return out.length ? { zones: out } : null; } };

// a rendered heading can stand on a plain box. a level establishes how it
// nests, while a button or an unranked label does not start a new section.
const headings = { name: 'heading by role', might: h => /\saria-level\s*=/i.test(h) && /\srole\s*=\s*["']?heading\b/i.test(h), read(p) {
  const as = [], panels = new Set(), inserts = new Set(p.pick('ins, [role="dialog"], [role="complementary"]'));
  const controls = new Set(p.pick('button, [role="button"], [role="tab"], h1, h2, h3, h4, h5, h6'));
  for (const e of p.pick('[role="heading"]')) {
    const level = e.a['aria-level'];
    if (!/^[1-6]$/.test(level) || !/^(?:div|p|span|b|strong)$/.test(e.tag) || e.end <= e.inside ||
        p.around(e, controls) || e.inside - e.start > 2000 || !p.text(e)) continue;
    const panel = p.around(e, inserts);
    if (panel) panels.add(panel);
    as.push([e, 'h' + level]);
  }
  return as.length ? { as, zones: zones([...panels], { wall: true }) } : null;
} };

// a table by its roles, whatever its tags are
const ROLES = { table: 'table', grid: 'table', treegrid: 'table', row: 'tr', cell: 'td', gridcell: 'td', columnheader: 'th', rowheader: 'th' };
const grid = { name: 'table by roles', might: h => /role\s*=\s*["']?(?:cell|gridcell)\b/i.test(h) && /role\s*=\s*["']?row\b/i.test(h), read(p) {
  const as = []; for (const t of p.pick('[role="table"], [role="grid"], [role="treegrid"]')) { if (t.tag === 'table') continue; const rows = p.inside(t, '[role="row"]'), cells = p.inside(t, '[role="cell"], [role="gridcell"], [role="columnheader"], [role="rowheader"]'); if (rows.length < 2 || cells.length < rows.length * 2 || [...rows, ...cells].some(e => /^(?:table|tr|td|th|tbody|thead)$/.test(e.tag))) continue;
    const groups = p.inside(t, '[role="rowgroup"]');
    as.push([t, 'table'], ...groups.map(e => [e, 'tbody']), ...rows.map(e => [e, 'tr']), ...cells.map(e => [e, ROLES[e.a.role]])); }
  return as.length ? { as } : null; } };

// numbers beside the lines of a listing. only where there is nothing but numbers
const lines = { name: 'line numbers', might: h => /class=["'][^"']*(?<![\w-])(?:linenos?|gutter|line-numbers-rows|linenodiv|hljs-ln-numbers|blob-num|lineno|react-line-number|rouge-gutter)(?![\w-])/.test(h), read(p) {
  const skip = p.pick('.linenos, .lineno, .gutter, .line-numbers-rows, .linenodiv, .hljs-ln-numbers, .blob-num, .react-line-number, .rouge-gutter').filter(e => /^[\d\s]*$/.test(p.text(e)) && e.inside - e.start < 200000).map(e => ({ at: e.at, end: e.end })); return skip.length ? { skip } : null; } };

export const docs = [javadoc, rustdoc, tabs, headings, grid, lines];
