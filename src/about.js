// what a page says about itself, outside its text: its title, author and dates, every meta tag, and the data blocks it ships for
// machines. it becomes one tree like that of a json page, so a path names each value, and a value comes out as it was supplied
import { attrs, decode } from './page.js';
import { elements } from './select.js';
import { made } from './office.js';
import { jsonOf, isPlain, step } from './json.js';
import { SECRET, BLANK } from './source.js';

const str = v => ({ t: 'string', raw: JSON.stringify(v), v }), num = v => ({ t: 'number', raw: String(v), v }), obj = e => ({ t: 'object', e }), arr = L => ({ t: 'array', e: L.map((n, i) => [i, n]) }), tidy = s => (s || '').replace(/\s+/g, ' ').trim();
// a token in the head or in the data opens somebody's session. it is named, and its value stays out
const veil = (n, seen) => { if (isPlain(n)) return n; return { ...n, e: n.e.map(([k, x]) => typeof k === 'string' && SECRET.test(k) && x.t === 'string' && x.v ? (seen.n++, [k, str(BLANK)]) : [k, veil(x, seen)]) }; };
const get = (n, k) => n?.t === 'object' ? n.e.find(([x]) => x === k)?.[1] : undefined, plain = n => n && isPlain(n) && n.v !== null && n.v !== '' ? String(n.v) : '';
const named = n => !n ? '' : n.t === 'array' ? n.e.map(([, x]) => named(x)).filter(Boolean).join(', ') : plain(n) || plain(get(n, 'name'));
// the thing the data block is about: an entry with a headline, a date or an author, not the breadcrumbs beside it
const things = n => !n || isPlain(n) ? [] : n.t === 'array' ? n.e.flatMap(([, x]) => things(x)) : [n, ...things(get(n, '@graph'))];

export function about(page, doc, final, isMain, path = []) {
  const html = (page.type === 'html' || made(page.type)) && !doc.json ? page.body || '' : '', all = html ? elements(html) : [], hidden = { n: 0 }, tags = new Map(), links = [], broken = [], data = [], other = []; let lang = '', charset = '', base = final;
  const go = href => { try { return new URL(href, base).href; } catch { return href; } };
  for (const e of all) { if (e.up && /^(?:svg|template)$/.test(e.up.tag)) continue;
    if (e.tag === 'html') lang ||= tidy(e.a.lang || e.a['xml:lang']); else if (e.tag === 'base' && e.a.href) { base = final; base = go(e.a.href); }
    else if (e.tag === 'meta') { if (e.a.charset) { charset ||= tidy(e.a.charset); continue; } const k = tidy(e.a.name || e.a.property || e.a['http-equiv'] || e.a.itemprop); if (!k || e.a.content === undefined) continue; const v = SECRET.test(k) ? (hidden.n++, BLANK) : e.a.content.trim(); tags.set(k, [...(tags.get(k) || []), v]); }
    else if (e.tag === 'link' && e.a.rel && e.a.href) links.push([e.a.rel.toLowerCase().split(/\s+/), e.a.href]);
    else if (e.tag === 'script' && /^application\/(?:[\w.-]+\+)?json$/i.test(tidy(e.a.type).split(';')[0])) { const body = html.slice(e.start, e.inside).trim().replace(/^<!--\s*|\s*-->$/g, '').replace(/^\s*(?:\/\/\s*|\/\*\s*)?<!\[CDATA\[(?:\s*\*\/)?|(?:\/\/\s*|\/\*\s*)?\]\]>(?:\s*\*\/)?\s*$/g, '').trim(), ld = /ld\+json/i.test(e.a.type), got = jsonOf(body); if (!body) continue; if (!got || got.cut || got.lines) { broken.push(ld ? 'structured data' : 'data'); continue; } (ld ? data : other).push(veil(got.root, hidden)); } }
  const low = new Map([...tags].map(([k, v]) => [k.toLowerCase(), v])), meta = (...ks) => ks.flatMap(k => (low.get(k) || []).filter(Boolean).map(v => [`meta ${k}`, tidy(v)])), main = data.flatMap(things).filter(n => ['headline', 'datePublished', 'dateModified', 'author'].some(k => get(n, k))), ld = (k, how = plain) => main.map(n => ['structured data', tidy(how(get(n, k)))]).filter(([, v]) => v), rel = r => links.filter(([rs]) => rs.includes(r)).map(([, h]) => [`link ${r}`, go(h)]);
  const text = doc.page.filter(b => isMain(b)).map(b => b.text).join('\n'), words = (text.match(/[\p{L}\p{N}]+(?:['’.,:-][\p{L}\p{N}]+)*/gu) || []).length, abs = L => L.map(([o, v]) => [o, go(v)]);
  // the first one counts, in the order a browser or a search engine would look. another value beside it is told
  const picture = n => !n ? '' : n.t === 'array' ? picture(n.e[0]?.[1]) : plain(n) || plain(get(n, 'url')), told = { title: [['title', doc.title || '']], description: [...meta('description', 'og:description'), ...(doc.desc ? [['description', doc.desc]] : [])], language: [['html lang', lang], ...meta('content-language')], site: meta('og:site_name', 'application-name'), author: [...meta('author', 'article:author', 'dc.creator', 'citation_author'), ...ld('author', named)], published: [...meta('article:published_time', 'datepublished', 'date', 'dc.date', 'citation_publication_date'), ...ld('datePublished')], modified: [...meta('article:modified_time', 'datemodified', 'last-modified', 'og:updated_time', 'dcterms.modified'), ...ld('dateModified')], canonical: rel('canonical'), image: abs([...meta('og:image', 'og:image:url', 'twitter:image'), ...ld('image', picture)]), icon: [...rel('icon'), ...rel('apple-touch-icon')] };
  const e = [], differ = []; for (const [k, L] of Object.entries(told)) { const mine = L.filter(([, v]) => v); if (!mine.length) continue; e.push([k, str(mine[0][1])]); const rest = /^(?:author|published|modified)$/.test(k) ? mine.filter(([, v]) => v.toLowerCase() !== mine[0][1].toLowerCase() && !(k !== 'author' && v.slice(0, 10) === mine[0][1].slice(0, 10))) : []; if (rest.length && mine[0][0] !== rest[0][0]) differ.push([k, `${k} is “${mine[0][1].slice(0, 80)}” in ${mine[0][0]} and “${rest[0][1].slice(0, 80)}” in ${rest[0][0]}`]); }
  e.push(['type', str(doc.json ? 'json' : doc.form || page.type || '')], ['words', num(words)]); if (charset) e.push(['charset', str(charset)]); const sheets = page.type === 'pdf' ? (page.body || '').split('\f') : [], pages = sheets.length - (sheets.length > 1 && !sheets.at(-1).trim() ? 1 : 0); if (pages > 0) e.push(['pages', num(pages)]);
  if (tags.size) e.push(['meta', obj([...tags].map(([k, v]) => [k, v.length > 1 ? arr(v.map(str)) : str(v[0])]))]); if (data.length) e.push(['data', arr(data)]); if (other.length) e.push(['json', arr(other)]);
  // for one value only what touches it
  const root = obj(e), first = path[0]?.key, whole = !path.length;
  return { root, given: tags.size > 0 || !!doc.title || data.length > 0 || other.length > 0, notes: (found, value) => [...differ.filter(([k]) => whole || k === first).map(([, t]) => t), ...(broken.length && (whole || !found || first === 'data' || first === 'json') ? [`${broken.length} block${broken.length > 1 ? 's' : ''} of ${broken[0]} ${broken.length > 1 ? 'are' : 'is'} not valid json, and ${broken.length > 1 ? 'were' : 'was'} left out`] : []), ...(hidden.n && (whole || value.includes(BLANK)) ? [`${hidden.n} value${hidden.n > 1 ? 's' : ''} that open${hidden.n > 1 ? '' : 's'} a session ${hidden.n > 1 ? 'are' : 'is'} left out`] : [])], broken: broken.length };
}
// the few plain values of it that a question about the page itself may ask for
export const headOf = (page, doc, final) => Object.fromEntries(about(page, doc, final, () => false).root.e.filter(([, n]) => n.t === 'string').map(([k, n]) => [k, n.v]));
// every value with its path, one after the other
export function leaves(root) { const out = []; const go = (n, path) => { if (isPlain(n) || !n.e.length) out.push({ path, n }); else for (const [k, x] of n.e) go(x, step(path, k)); }; go(root, ''); return out; }
