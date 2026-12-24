// the source of a page to look at, as text and nothing else. nothing in it is run, loaded or opened, and what would open a session
// is taken out: the values of hidden and password fields, tokens in the head, in attributes, in scripts and in addresses
import { attrs } from './page.js';
import { elements } from './select.js';

export const BLANK = '[left out]', SECRET = /(?:csrf|xsrf|(?:^|[_.-])(?:nonce|jwt|sid)$|(?:access|auth|id|refresh|bearer|session|api|secret|verification|request)[_-]?(?:token|key|secret|id)$|(?:^|[_-])(?:token|passw(?:or)?d|secret|authorization|cookie)$|[a-z](?:Token|Nonce|Secret|Password)$|^sess(?:ion)?(?:id)?$)/i;
const inUrl = /([?&;#](?:(?:php|j|asp)?sess(?:ion)?(?:[_-]?(?:id|key|token))?|sid|(?:access|auth|id|refresh|bearer|session|csrf|xsrf)[_-]?token|token|jwt|api[_-]?key|password|cfid|cftoken)=)[^&"'<>\s;#]+/gi, inCode = /(["']?([\w$.-]{2,60})["']?\s*[:=]\s*)(["'`])((?:\\.|(?!\3)[^\\\n]){6,})\3/g, JWT = /\beyJ[\w-]{8,}\.[\w-]{8,}\.[\w-]*/g;
// what would log somebody in, by the name it goes by
function blot(s, seen) { const put = (all, lead) => { seen.n++; return lead + BLANK; }; return s.replace(inUrl, put).replace(inCode, (all, lead, name, q, v) => SECRET.test(name) && v !== BLANK ? (seen.n++, lead + q + BLANK + q) : all).replace(JWT, () => { seen.n++; return BLANK; }); }
function tagText(e, seen) {
  const kind = (e.a.type || '').toLowerCase(), field = e.tag === 'input' && /^(?:hidden|password)$/.test(kind) || /^(?:input|textarea|button)$/.test(e.tag) && SECRET.test(e.a.name || ''), token = e.tag === 'meta' && SECRET.test(e.a.name || e.a.property || '');
  return e.text.replace(/(\s)([^\s=>"'/]+)(\s*=\s*)("[^"]*"|'[^']*'|[^\s>]+)/g, (all, gap, k, eq, v) => { const name = k.toLowerCase(), bare = v.replace(/^["']|["']$/g, ''); if (bare && bare !== BLANK && (field && name === 'value' || token && name === 'content' || SECRET.test(name) && name !== 'id')) { seen.n++; return `${gap}${k}${eq}"${BLANK}"`; } return gap + k + eq + v; });
}
export function source(body, isHtml) {
  const seen = { n: 0 }; if (!isHtml) return { text: blot(body, seen), secrets: seen.n };
  const late = s => s.replace(/<(input|meta|textarea)\b[^<>]*>/gi, all => tagText({ text: all, tag: /\w+/.exec(all)[0].toLowerCase(), a: attrs(all.replace(/\/?>$/, '')) }, seen)); // in a comment, or behind a tag that never closed
  let out = '', i = 0; for (const e of elements(body)) { if (e.at < i) continue; out += body.slice(i, e.at) + tagText(e, seen); i = e.start; if (e.tag === 'textarea' && SECRET.test(e.a.name || '') && e.inside > i) { out += BLANK; seen.n++; i = e.inside; } } return { text: blot(late(out + body.slice(i)), seen), secrets: seen.n };
}

// the same source down to what says something: structure, text, links and pictures. no scripts, styles, forms or handlers
const DROP = new Set(['script', 'style', 'noscript', 'template', 'svg', 'canvas', 'iframe', 'frame', 'frameset', 'object', 'embed', 'applet', 'link', 'meta', 'base', 'input', 'select', 'textarea', 'button', 'datalist', 'dialog']), KEEP = new Set('html head title body main article section nav aside header footer h1 h2 h3 h4 h5 h6 p div ul ol li dl dt dd table caption thead tbody tfoot tr th td pre code kbd samp var blockquote q cite em strong b i s del ins sub sup mark small abbr time a img picture source figure figcaption video audio track details summary br hr address math'.split(' '));
const ATTR = new Set(['href', 'src', 'srcset', 'alt', 'title', 'id', 'colspan', 'rowspan', 'headers', 'scope', 'datetime', 'lang', 'dir', 'start', 'reversed', 'value', 'type', 'cite', 'hidden', 'open', 'poster', 'kind', 'srclang', 'label', 'width', 'height']), quote = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const safe = (k, v) => !/^(?:href|src|srcset|poster|cite)$/.test(k) || !/^[\s\u0000-\u0020]*(?:javascript|vbscript|data|blob|file)\s*:/i.test(v.replace(/[\u0000-\u0020]/g, ''));
export function cleaned(html) {
  const seen = { n: 0 }, cuts = [], gone = new Set(); let dropped = 0;
  for (const e of elements(html)) { if (e.up && gone.has(e.up)) { gone.add(e); continue; }
    if (DROP.has(e.tag)) { gone.add(e); dropped++; cuts.push([e.at, Math.max(e.end, e.start), '']); continue; }
    const veiled = /(?:display\s*:\s*none|visibility\s*:\s*hidden)/i.test(e.a.style || '') && !('hidden' in e.a);
    if (!KEEP.has(e.tag)) { cuts.push([e.at, e.start, veiled || 'hidden' in e.a ? '<div hidden>' : '']); if (e.end > e.inside) cuts.push([e.inside, e.end, veiled || 'hidden' in e.a ? '</div>' : '']); continue; }
    const own = Object.entries(e.a).filter(([k, v]) => ATTR.has(k) && safe(k, v)).map(([k, v]) => v === '' && /^(?:hidden|open|reversed)$/.test(k) ? ` ${k}` : ` ${k}="${quote(v)}"`).join(''); cuts.push([e.at, e.start, `<${e.tag}${own}${veiled ? ' hidden' : ''}>`]); if (e.end > e.inside && /^<\//.test(html.slice(e.inside, e.inside + 2))) cuts.push([e.inside, e.end, `</${e.tag}>`]); }
  cuts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); let out = '', i = 0; const loose = s => s.replace(/<!--[^]*?(?:-->|$)/g, '').replace(/<[!?/][^>]*>/g, '').replace(/</g, '&lt;'); // whatever is still open here is no tag

  for (const [a, z, put] of cuts) { if (a < i) continue; out += loose(html.slice(i, a)) + put; i = z; } out += loose(html.slice(i));
  // blank lines hold nothing, except in text that is set as it stands
  return { text: blot(out.split(/(<pre\b[^]*?<\/pre>)/i).map((s, k) => k % 2 ? s : s.replace(/[ \t]+/g, ' ').replace(/ ?\n[\s]*/g, '\n')).join('').trim(), seen), secrets: seen.n, dropped };
}
// a piece of it that ends with a line, or at least between two tags or words
export function slice(text, from, limit) { if (from + limit >= text.length) return { text: text.slice(from), next: null }; const z = from + limit, at = [text.lastIndexOf('\n', z - 1), text.lastIndexOf('>', z - 1), text.lastIndexOf(' ', z - 1)].find(x => x > from + limit / 2) ?? -1; let end = at >= 0 ? at + 1 : z; if (at < 0 && /[\ud800-\udbff]/.test(text[end - 1])) end--; return { text: text.slice(from, end), next: end }; }
