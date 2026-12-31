// page shapes that the general reading gets wrong: a table that is only a frame, a menu that no tag calls one, a name that belongs to
// the words under it. an adapter says of parts of the page's own source what they are. it never writes a word of its own, so what is
// printed is what the page says, and a page it does not know is read as any other. how to add one: design-v2/extraction.md
import { pageOf } from './page.js';
import { talkOf, typed } from './talk.js';
import { github } from './github.js';
import { papers } from './paper.js';
import { docs } from './docs.js';
import { shops } from './shop.js';
import { media } from './media.js';

const ALL = [typed, github, ...papers, ...docs, ...shops, ...media];
// name       what it is called
// might      a cheap look at the source: false for nearly every page. it goes by the markup, never by the address, so a saved page counts
// read       null when it is not that page after all, else any of
//   zones    [{ from, to, ...what }]  what: `edge` a menu, a button or a repeat   `open` text although it lies in a form or an aside
//            `main` the text itself   `wall` its headings and lists end with it   `byline` a line that names who wrote it and when
//            `label` what its lines belong to   `as` a heading or a paragraph: 'h2', 'p'   `one` one line, whatever boxes it is cut into
//            `aside` 'quote' or 'callout'   `lines` a line break ends the line   `apart` the headings before it do not stand over it
//   loose    tables that only set out the page          skip   what the page says twice
//   lift     notes that stand in the middle of a sentence    gaps   what the page itself says is missing
//   as       [[element, 'table' | 'tr' | 'th' | 'td', first of its row?]]  what a box is, whatever its tag
//   space    where two words touch that are not one             struck   prices crossed out by style alone
//   rows     facts of its data, as { name, rows } or { name, text }      taken    the scripts those came from
export function adapt(html, L = ALL) {
  if (html.length > 2e7 || html.length < 200 && !/\saria-level\s*=/i.test(html)) return null; let page; const out = { names: [], zones: [], loose: new Set(), skip: new Map(), lift: new Map(), gaps: [], rows: [], space: new Set(), as: new Map(), first: new Set(), struck: new Map(), taken: new Set() };
  const add = (name, r) => { if (!r || !Object.values(r).some(x => Array.isArray(x) && x.length)) return; out.names.push(name); out.zones.push(...(r.zones || [])); for (const e of r.loose || []) out.loose.add(e.at); for (const s of r.skip || []) out.skip.set(s.at, s.end); for (const s of r.lift || []) out.lift.set(s.at, s); out.gaps.push(...(r.gaps || [])); out.rows.push(...(r.rows || []));
    for (const n of r.space || []) out.space.add(n); for (const e of r.struck || []) out.struck.set(e.at, e.end); for (const e of r.taken || []) out.taken.add(e.at); for (const [e, as, first] of r.as || []) { out.as.set(e.at, as); if (e.end > e.inside) out.as.set(e.inside, as); if (first) out.first.add(e.at); } };
  const talk = talkOf(html); if (talk) add(talk.name, talk);
  for (const a of L) if (a.might(html)) add(a.name, a.read(page ||= pageOf(html)));
  if (!out.names.length) return null; out.zones = out.zones.filter(z => z.to > z.from).sort((a, b) => a.from - b.from || b.to - a.to); return out;
}
