// the feeds a page says it has, in the words of its own markup: <link rel="alternate" type="application/rss+xml" href="...">. nothing is
// guessed, no usual address is tried, and one that leaves the site, holds a login or may change something is named and not opened
import { elements } from './select.js';
import { decode } from './page.js';
import { within } from './site.js';
import { shown } from './tell.js';
import { acts } from './acts.js';
import { SECRET } from './source.js';

const TYPES = { 'application/rss+xml': 'rss', 'application/atom+xml': 'atom', 'application/feed+json': 'json', 'application/rdf+xml': 'rdf' };
export function feedsOf(html, final, base) {
  const out = []; for (const e of elements(html)) { if (e.tag !== 'link' && e.tag !== 'a' || !(e.a.rel || '').toLowerCase().split(/\s+/).includes('alternate')) continue; const kind = TYPES[(e.a.type || '').split(';')[0].trim().toLowerCase()]; if (!kind || !e.a.href) continue; let u; try { u = new URL(decode(e.a.href).trim(), base || final); } catch { continue; } if (!/^https?:$/.test(u.protocol)) continue; u.hash = '';
    if (out.some(x => x.url === u.href)) continue; const title = decode(e.a.title || '').replace(/\s+/g, ' ').trim().slice(0, 120), keys = [...u.searchParams.keys()].some(k => /^(?:token|key|auth|sig|signature|hash|secret|user_?key)$/i.test(k) || SECRET.test(k)), address = shown(keys ? u.href.replace(/\?.*$/, '?…') : u.href), why = u.username || u.password || address !== u.href ? 'it carries a login or a session' : !within(final, u) ? 'outside the site' : acts(u.href) ? 'its address may change something' : ''; out.push({ url: u.href, address, title, kind, ...(why ? { why } : {}) }); }
  return out.map((x, i) => ({ n: i + 1, ...x }));
}
// the one that was meant: the only one there is, one by its number, or the only one with these words in its title or address
export function meantFeed(list, which) {
  if (which === true) { const open = list.filter(f => !f.why); return open.length === 1 ? { feed: open[0] } : { open }; } const w = String(which).trim().toLowerCase(); if (/^\d+$/.test(w)) return list[w - 1] ? { feed: list[w - 1] } : { none: `there is no feed ${w}` };
  const same = list.filter(f => f.title.toLowerCase() === w), fit = same.length ? same : list.filter(f => (f.title + ' ' + f.address).toLowerCase().includes(w)); return fit.length === 1 ? { feed: fit[0] } : fit.length ? { open: fit } : { none: `no feed has “${w.slice(0, 80)}” in its title or address` };
}
