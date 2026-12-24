// what a site asks of programs that go through it (robots.txt, RFC 9309), and the lists of addresses it publishes (sitemaps).
// nothing here fetches anything
const NAME = 'web-reader';

// one spelling for an address: what needs no % is written out, and the rest is written alike
const same = s => s.replace(/%([\da-f]{2})/gi, (m, h) => { const c = String.fromCharCode(parseInt(h, 16)); return /[A-Za-z\d\-._~]/.test(c) ? c : m.toUpperCase(); }).replace(/[^\x21-\x7e]+/g, c => { try { return encodeURIComponent(c); } catch { return ''; } });
export const pathOf = url => { const u = new URL(url); return u.pathname + u.search; };
// /docs/ is all that starts like that, * stands for anything and $ for the end. walked once from left to right, so that no pattern
// of a stranger can make it slow
const cut = new Map(), cutUp = pattern => { let c = cut.get(pattern); if (!c) { let p = same(pattern); const size = p.length, end = p.endsWith('$'); if (end) p = p.slice(0, -1); const [head, ...rest] = p.split('*'), only = !rest.length; c = { size, head, end, only, last: end && !only ? rest.pop() : null, rest }; if (cut.size > 5000) cut.clear(); cut.set(pattern, c); } return c; };
export const fits = (pattern, path) => runs(cutUp(pattern), same(path));
function runs({ head, rest, last, end, only }, s) {
  if (!s.startsWith(head)) return false; let at = head.length; if (only) return !end || at === s.length;
  for (const piece of rest) { const i = s.indexOf(piece, at); if (i < 0) return false; at = i + piece.length; }
  return last === null || s.length - last.length >= at && s.endsWith(last);
}

// the rules for this reader: those under its own name, else those for everybody. null: this text is no robots.txt
export function rulesOf(text) {
  const lines = text.slice(0, 500e3).replace(/^\ufeff/, '').split(/\r\n?|\n/); if (/^\s*<(?:!doctype|html|head|body|\?xml)/i.test(text)) return null;
  const groups = [], maps = []; let group = null, naming = false;
  for (const raw of lines) {
    const m = /^\s*([a-z-]+)\s*:\s*(.*?)\s*$/i.exec(raw.replace(/#.*/, '')); if (!m) continue; const key = m[1].toLowerCase(), value = m[2];
    if (key === 'sitemap') { if (value) maps.push(value); continue; }
    if (key === 'user-agent') { if (!naming) groups.push(group = { names: [], rules: [], delay: 0 }); naming = true; group.names.push(value.toLowerCase().split(/[/\s]/)[0]); continue; }
    if (!/^(?:allow|disallow|crawl-delay)$/.test(key)) continue; naming = false; if (!group) continue;
    if (key === 'crawl-delay') { if (+value > 0) group.delay = Math.max(group.delay, +value); } else if (value) group.rules.push({ allow: key === 'allow', path: value });
  }
  const mine = groups.filter(g => g.names.includes(NAME)), take = mine.length ? mine : groups.filter(g => g.names.includes('*'));
  return { rules: take.flatMap(g => g.rules), delay: Math.max(0, ...take.map(g => g.delay)), sitemaps: [...new Set(maps)], named: mine.length > 0 };
}
// the longest rule that fits decides, and of two alike the one that allows
export function allowed(robots, url) {
  const path = same(pathOf(url)); if (path === '/robots.txt') return true; let best = null;
  for (const r of robots?.rules || []) { const c = cutUp(r.path), n = c.size; if (best && n < best.n || !runs(c, path)) continue; if (!best || n > best.n || n === best.n && r.allow) best = { n, allow: r.allow }; }
  return !best || best.allow;
}

// the addresses in a sitemap, or the further sitemaps in a list of them. null: this is none
const ENTITY = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
export function sitemapOf(text) {
  const t = text.replace(/^\ufeff/, '').trimStart(), kind = /^(?:<\?xml[^>]*\?>\s*|<!--[^]*?-->\s*|<\?[^>]*\?>\s*|<!doctype[^>]*>\s*)*<(?:[\w-]+:)?(urlset|sitemapindex)\b/i.exec(t)?.[1]?.toLowerCase();
  if (!kind) { const L = t.split(/\r\n?|\n/).map(l => l.trim()).filter(Boolean); return L.length && L.every(l => /^https?:\/\/\S+$/i.test(l)) ? { index: false, list: L } : null; }
  // <image:loc> names a picture of the page and no page
  const list = [...t.matchAll(/<loc\b[^>]*>([^<]*(?:<!\[CDATA\[[^\]]*\]\]>)?[^<]*)<\/loc\s*>/gi)].map(m => m[1].replace(/<!\[CDATA\[|\]\]>/g, '').trim().replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (all, d, x, n) => n ? ENTITY[n.toLowerCase()] ?? all : String.fromCodePoint(Math.min(0x10ffff, d ? +d : parseInt(x, 16))))).filter(Boolean);
  return { index: kind === 'sitemapindex', list, cut: !new RegExp(`</(?:[\\w-]+:)?${kind}\\s*>\\s*(?:<!--[^]*-->\\s*)?$`, 'i').test(t) };
}
