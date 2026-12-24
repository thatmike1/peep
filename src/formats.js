// texts of another make, turned into plain html that the page parser then reads: feeds with their entries, and captions with their
// times. all of it is data: nothing is loaded, no entity of a document type is expanded, and every size has an end
import { decode } from './page.js';
import { cleaned } from './source.js';

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'), tidy = s => s.replace(/\s+/g, ' ').trim();
const MOST = 300000, DEEP = 200;

// xml as a tree of { n: name, a: attributes, k: children }, a child being a text or another element. read once from front to back.
// `broken` tells that it ended early or did not close what it opened
export function tree(xml) {
  const root = { n: '', a: {}, k: [] }, open = [root]; let i = 0, count = 0, broken = false; const text = s => { if (s) open.at(-1).k.push(s); };
  while (i < xml.length) {
    const lt = xml.indexOf('<', i); if (lt < 0) { text(decode(xml.slice(i))); break; } text(decode(xml.slice(i, lt)));
    const past = (from, mark) => { const z = xml.indexOf(mark, from); if (z < 0) broken = true; return z < 0 ? xml.length : z + mark.length; };
    if (xml.startsWith('<!--', lt)) { i = past(lt + 4, '-->'); continue; } if (xml.startsWith('<?', lt)) { i = past(lt + 2, '?>'); continue; }
    if (xml.startsWith('<![CDATA[', lt)) { i = past(lt + 9, ']]>'); text(xml.slice(lt + 9, broken && i === xml.length ? i : i - 3)); continue; }
    // a document type may hold declarations of its own. they are passed over, never used
    if (xml.startsWith('<!', lt)) { let z = lt + 2, inner = 0; for (; z < xml.length; z++) { const c = xml[z]; if (c === '[') inner++; else if (c === ']') inner--; else if (c === '>' && inner < 1) break; } if (z >= xml.length) broken = true; i = z + 1; continue; }
    let z = lt + 1, q = ''; for (; z < xml.length; z++) { const c = xml[z]; if (q) { if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if (c === '>') break; } if (z >= xml.length) { broken = true; break; }
    const inside = xml.slice(lt + 1, z); i = z + 1;
    if (inside[0] === '/') { const n = inside.slice(1).trim(), at = open.findLastIndex(e => e.n === n); if (at > 0) { if (at < open.length - 1) broken = true; open.length = at; } else broken = true; continue; }
    const n = /^[\p{L}_][\p{L}\p{N}_.:-]*/u.exec(inside)?.[0]; if (!n) { broken = true; continue; } if (++count > MOST || open.length > DEEP) { broken = true; break; }
    const a = {}; if (inside.length > n.length + 1) for (const m of inside.slice(n.length, 20000).matchAll(/([^\s=/"'<>]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) if (!Object.hasOwn(a, m[1])) a[m[1]] = decode(m[2] ?? m[3]);
    const e = { n, a, k: [] }; open.at(-1).k.push(e); if (!inside.endsWith('/')) open.push(e);
  }
  return { root, broken: broken || open.length > 1 };
}
export const kids = (e, n) => e.k.filter(x => typeof x === 'object' && (!n || x.n === n));
export const textIn = e => typeof e === 'string' ? e : e.k.map(textIn).join('');
const back = e => typeof e === 'string' ? esc(e) : `<${e.n.replace(/^\w+:/, '')}${Object.entries(e.a).map(([k, v]) => ` ${k}="${esc(v)}"`).join('')}>${e.k.map(back).join('')}</${e.n.replace(/^\w+:/, '')}>`;

// markup that somebody else put into an entry must not reach out of it: what it leaves open is closed at its end, what it closes
// without having opened it is dropped, and its headings go below that of the entry
const VOID = /^(?:area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/;
export function contained(html, below = 2) {
  const open = [], out = cleaned(html).text.replace(/<(\/?)([a-z][a-z\d]*)((?:\s[^<>]*)?)>/gi, (m, close, tag, rest) => {
    tag = tag.toLowerCase(); if (/^(?:html|head|body|main|title|article|section|header|footer|nav|aside)$/.test(tag)) return ' '; const h = /^h([1-6])$/.exec(tag), as = h ? 'h' + Math.min(6, +h[1] + below) : tag;
    if (close) { const at = open.lastIndexOf(as); if (at < 0) return ''; return open.splice(at).reverse().map(t => `</${t}>`).join(''); } if (!VOID.test(tag)) open.push(as); return `<${as}${rest}>`; });
  return out + open.reverse().map(t => `</${t}>`).join('');
}

// a feed, by what it says it is
const FEED = /^<(rss|feed|rdf:RDF)(?=[\s>])/i;
function rootOf(s) {
  let i = s[0] === '\ufeff' ? 1 : 0;
  for (;;) {
    while (/\s/.test(s[i] || '')) i++; let z = 0; const after = (mark, from = i) => { const at = s.indexOf(mark, from); return at < 0 ? 0 : at + mark.length; };
    if (s.startsWith('<?', i)) z = after('?>'); else if (s.startsWith('<!--', i)) z = after('-->');
    else if (/^<!doctype(?!\s+html)/i.test(s.slice(i, i + 20))) { const end = after('>'), own = after('['); z = own && own < end ? after('>', after(']', own)) : end; }
    else return FEED.exec(s.slice(i, i + 12))?.[1].toLowerCase() || '';
    if (z <= i) return ''; i = z;
  }
}
const TITLE = /^(?:title|media:title)$/, BODY = /^(?:content:encoded|content|description|summary|itunes:summary)$/, LEFT = /^(?:guid|id|generator|docs|ttl|cloud|textInput|skipHours|skipDays|sy:.*|atom:link|atom10:link|image|logo|icon|items?|entry|thr:in-reply-to)$/;
export function feedOf(body) {
  const head = body.slice(0, 8000), kind = rootOf(head); if (!kind || kind === 'rdf:rdf' && !/purl\.org\/rss/i.test(head)) return null;
  const { root, broken } = tree(body), top = kids(root).find(e => /^(?:rss|feed|rdf:RDF)$/i.test(e.n)); if (!top) return null; const channel = kids(top, 'channel')[0] || top, entries = [...kids(channel).filter(e => /^(?:item|entry)$/.test(e.n)), ...(channel === top ? [] : kids(top, 'item'))];
  // words are given as text, as escaped markup, or as markup
  const plain = e => { let t = textIn(e); if (/^(?:text\/)?html$/.test(e.a.type || '') || e.n !== 'title' || /&(?:amp|lt|gt|quot|#\d+|#x[\da-f]+);/i.test(t)) t = decode(t.replace(/<[a-z/!][^<>]*>/gi, ' ')); return tidy(t); };
  const rich = e => { const t = kids(e).length ? e.k.map(back).join('') : textIn(e); return !t.trim() ? '' : e.a.type === 'text' || !kids(e).length && !/<[a-z!/]|&(?:#?\w+);/i.test(t) ? `<p>${esc(t.trim()).replace(/\n\s*\n/g, '</p><p>')}</p>` : contained(t); };
  const href = u => /^\s*(?:https?:|\/|[^:]*$)/i.test(u) ? `<a href="${esc(u.trim())}">${esc(u.trim())}</a>` : esc(u.trim());
  const fields = e => { const rows = new Map(), put = (k, v) => { if (v) rows.set(k, [...(rows.get(k) || []), v]); };
    for (const x of kids(e)) { if (TITLE.test(x.n) || BODY.test(x.n) || LEFT.test(x.n)) continue;
      if (x.n === 'link') put(x.a.rel && x.a.rel !== 'alternate' ? `link (${x.a.rel})` : 'link', x.a.href ? href(x.a.href) : textIn(x).trim() ? href(textIn(x)) : ''); else if (x.n === 'enclosure') put('enclosure', x.a.url && href(x.a.url) + (x.a.type ? ' ' + esc(x.a.type) : ''));
      else if (/^(?:author|contributor)$/.test(x.n)) put(x.n, esc(kids(x).length ? kids(x).filter(y => /^(?:name|email)$/.test(y.n)).map(y => tidy(textIn(y))).join(', ') : plain(x))); else if (x.n === 'category') put('category', esc(tidy(textIn(x)) || x.a.label || x.a.term || ''));
      else if (!kids(x).length && textIn(x).trim() && textIn(x).length < 300) put(x.n, /^https?:\S+$/.test(textIn(x).trim()) ? href(textIn(x)) : esc(plain(x))); }
    return rows.size ? '<dl>' + [...rows].map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v.join(', ')}</dd>`).join('') + '</dl>' : ''; };
  const said = e => { const L = ['content:encoded', 'content', 'description', 'summary', 'itunes:summary'].flatMap(n => kids(e, n)).map(rich).filter(Boolean), bare = h => tidy(h.replace(/<[^>]*>/g, ' ')).replace(/[\s.…]+$/, ''), seen = []; return L.filter(h => { const t = bare(h); if (!t || seen.some(s => s.includes(t))) return false; seen.push(t); return true; }).join(''); };
  const named = e => { const t = kids(e).find(x => TITLE.test(x.n)); return t ? plain(t) : ''; }, title = named(channel);
  const html = `<title>${esc(title)}</title><main><h1>${esc(title)}</h1>${said(channel)}${fields(channel)}${entries.map((e, i) => `<h2>${esc(named(e) || `entry ${i + 1}`)}</h2>${fields(e)}${said(e)}`).join('')}</main>`;
  return { form: 'feed', html, cut: broken ? 'inside its entries' : '', count: entries.length };
}

// captions, webvtt or subrip: what is said, with the time it is said at. cues that belong to one sentence are put together, under
// the time the first one starts and the last one ends
const STAMP = '(?:\\d{1,3}:)?\\d{1,2}:\\d{2}[.,]\\d{1,3}', CUE = new RegExp(`^\\s*(${STAMP})\\s*-->\\s*(${STAMP})(?:\\s.*)?$`), secs = t => t.replace(',', '.').split(':').reduce((a, x) => a * 60 + +x, 0);
export function captionsOf(body) {
  const text = body.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n'), vtt = /^WEBVTT(?=[ \t\n]|$)/.test(text); if (!vtt && !new RegExp(`^\\s*\\d+[ \\t]*\\n\\s*${STAMP}[ \\t]*-->[ \\t]*${STAMP}`).test(text.slice(0, 400))) return null;
  const parts = text.split(/\n[ \t]*\n+/), cues = []; let bad = 0; const title = vtt ? /^WEBVTT[ \t]+(?:-[ \t]*)?(\S.*)/.exec(parts[0])?.[1] || '' : '';
  for (const p of vtt ? parts.map((x, i) => i ? x : x.replace(/^WEBVTT.*\n?/, '')) : parts) {
    const L = p.split('\n').filter(l => l.trim()); if (!L.length || vtt && /^(?:NOTE|STYLE|REGION)(?=\s|$)/.test(L[0])) continue; const at = L.findIndex(l => l.includes('-->')); if (at < 0) { if (cues.length || !vtt) bad++; continue; }
    const m = at < 2 && CUE.exec(L[at]); if (!m) { bad++; continue; }
    const lines = L.slice(at + 1).map(l => { let who = ''; const t = decode(l.replace(/<v(?:\.[^\s>]*)?\s+([^>]+)>/g, (_, w) => { who ||= w.trim(); return ''; }).replace(/<\/?(?:c|i|b|u|v|ruby|rt|lang|font)(?:[.\s][^<>]*)?>|<\d[\d:.]*>|\{\\[^}]*\}/gi, '')); return { who, t: tidy(t) }; }).filter(l => l.t);
    if (lines.length) cues.push({ from: m[1], to: m[2], lines }); }
  if (!cues.length) return null; const out = []; let last = '';
  for (const c of cues) { // captions that roll repeat the line above
    const L = c.lines.length > 1 && c.lines[0].t === last ? c.lines.slice(1) : c.lines.length === 1 && c.lines[0].t === last ? [] : c.lines; last = c.lines.at(-1).t; if (!L.length) { if (out.length) out.at(-1).to = c.to; continue; }
    for (const [i, l] of L.entries()) { const o = out.at(-1), on = o && !o.done && (!l.who || l.who === o.who) && !/^\s*[-–—]\s/.test(l.t) && secs(c.from) - secs(o.to) < 3 && secs(c.from) >= secs(o.from) && o.t.length < 240;
      if (on) { o.t += ' ' + l.t; o.to = c.to; } else out.push({ from: c.from, to: c.to, who: l.who, t: l.t }); out.at(-1).done = /[.!?…]["”’)\]]*$/.test(l.t); } }
  const html = `<title>${esc(title)}</title><main>${title ? `<h1>${esc(title)}</h1>` : ''}<dl>${out.map(o => `<dt>${o.from} --&gt; ${o.to}</dt><dd>${o.who ? esc(o.who) + ': ' : ''}${esc(o.t)}</dd>`).join('')}</dl></main>`;
  return { form: 'captions', html, cut: bad ? 'inside its captions' : '', count: cues.length };
}
export const formOf = body => feedOf(body) || captionsOf(body);
