// a post of a wordpress site, read from the data the site itself keeps of it. only when the caller asks for it, only where the page names
// that one address in its head, and only when what comes is that very post, public and whole. nothing is guessed: no usual address is tried,
// and what does not fit in every point is told and not used
import { elements } from './select.js';
import { decode, fromHtml } from './page.js';

const INERT = new Set(['template', 'pre', 'code', 'textarea', 'noscript', 'script', 'style', 'xmp', 'iframe', 'svg', 'math', 'body']);
const POST = /^\/(?:[A-Za-z0-9_~.-]+\/){0,8}wp-json\/wp\/v2\/posts\/([1-9]\d{0,14})$/;
export function postLink(html, final) {
  let page; try { page = new URL(final); } catch { return { error: 'the page has no address of its own' }; } if (page.protocol !== 'https:' || page.username || page.password) return { error: 'it is read from https pages only' };
  const body = html.search(/<body\b/i), L = elements(html).filter(e => { if (e.tag !== 'link' || body >= 0 && e.at > body || !(e.a.rel || '').toLowerCase().split(/\s+/).includes('alternate') || (e.a.type || '').split(';')[0].trim().toLowerCase() !== 'application/json') return false; for (let u = e.up; u; u = u.up) if (INERT.has(u.tag)) return false; return true; });
  if (!L.length) return { none: true, error: 'the page names no such address in its head. None was guessed' }; if (L.length > 1) return { error: `the page names ${L.length} addresses for data, and none was picked` };
  // as it is written: whole, and without anything that an address reader would tidy away
  const raw = decode(L[0].a.href || '').trim(); let u; try { u = new URL(raw); } catch { return { error: 'the address it names is not a whole one' }; } const n = POST.exec(u.pathname)?.[1];
  if (u.protocol !== 'https:' || u.origin !== page.origin || u.username || u.password) return { error: 'the address it names is not on the very site of the page over https' }; if (u.search || u.hash || /[?#\\\s\u0000-\u001f]/.test(raw) || raw !== u.href || !n) return { error: 'the address it names is not that of one post (…/wp-json/wp/v2/posts/NUMBER)' };
  return { url: u.href, id: +n };
}
const when = s => { if (typeof s !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d$/.test(s)) return null; const d = new Date(s + 'Z'); return Number.isNaN(+d) || d.toISOString().slice(0, 19) !== s || +s.slice(0, 4) < 1990 ? null : s + 'Z'; };
const same = (a, b) => { try { const x = new URL(a), y = new URL(b); x.hash = y.hash = ''; return x.href === y.href && !x.username && !x.password; } catch { return false; } };
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const MOST = 5e6;
export function postOf(text, { id, final }) {
  const no = why => ({ error: `what came is not that post: ${why}` }); let o; try { o = JSON.parse(text); } catch { return no('it is no JSON'); } if (!o || typeof o !== 'object' || Array.isArray(o)) return no('it is no single record');
  if (!Number.isInteger(o.id) || o.id !== id) return no('it has another number'); if (o.type !== 'post') return no('it is no post'); if (o.status !== 'publish') return no('it is not published'); const c = o.content, t = o.title;
  if (!c || typeof c !== 'object' || c.protected !== false) return no(c?.protected === true ? 'it is behind a password' : 'it does not say that it is open to everybody'); if (typeof c.rendered !== 'string' || !t || typeof t !== 'object' || typeof t.rendered !== 'string') return no('its title or its text is missing');
  if (typeof o.link !== 'string' || !same(o.link, final)) return no('it belongs to another address than the page'); if (t.rendered.length > 2000) return no('its title is too long');
  // both are markup of a page and are read as such: nothing in them is run or fetched, and nothing in them can speak for the page around it
  const flat = s => fromHtml(`<p>${s.replace(/<\/?p\b[^>]*>/gi, ' ')}</p>`).blocks.filter(b => !b.hidden).map(b => b.text).join(' ').trim(), title = flat(t.rendered), inside = c.rendered.replace(/<(\/?)(?:base|title|meta|html|head|body|link)\b[^>]*>/gi, ' ');
  const dates = { published_gmt: when(o.date_gmt), modified_gmt: when(o.modified_gmt) }; for (const k in dates) if (!dates[k]) delete dates[k];
  return { title, dates, html: `<!doctype html><title>${esc(title)}</title><main><h1>${esc(title)}</h1>${inside}</main>`, fields: ['title.rendered', 'content.rendered', ...(dates.published_gmt ? ['date_gmt'] : []), ...(dates.modified_gmt ? ['modified_gmt'] : [])] };
}
