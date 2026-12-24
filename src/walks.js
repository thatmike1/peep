// a walk through one site for code and for an MCP client: what --map and --crawl do, asked for with an object instead of a command line. the
// same bounds and rules hold, and one origin is all it ever asks. it keeps no state and has no id, so nothing can be gone on with, and nobody
// can name the walk of somebody else
import { siteRequest, walk } from './crawl.js';
import { usage } from './reader.js';
import { local } from './site.js';
import { listener, ending } from './flow.js';

const NUMBERS = ['pages', 'depth', 'timeout', 'megabytes', 'pause'], OF = { crawl: [...NUMBERS, 'max', 'limit', 'question', 'view', 'find', 'first', 'include', 'exclude'], map: [...NUMBERS, 'urls', 'include', 'exclude'] };
export const CRAWL_VIEWS = ['text', 'markdown', 'outline', 'links', 'records', 'meta'];
function asked(mode, url, given) {
  if (typeof url !== 'string' || !url.trim()) return { error: 'an address is needed' }; const args = ['--' + mode], bad = error => ({ error });
  for (const [k, v] of Object.entries(given)) { if (v === undefined) continue; if (!OF[mode].includes(k)) return bad(`${/^[a-z][a-z_-]{0,24}$/i.test(k) ? k : 'one option'} is no option of ${mode}. It takes ${OF[mode].join(', ')}`);
    if (k === 'include' || k === 'exclude') { const L = [v].flat(); if (!L.length || L.length > 40 || L.some(x => typeof x !== 'string' || !x || x.includes(','))) return bad(`${k} takes one to 40 paths`); for (const x of L) args.push(`--${k}=${x}`); }
    else if (k === 'first') { if (typeof v !== 'boolean') return bad('first is true or false'); if (v) args.push('--first'); } else if (k === 'view') { if (!CRAWL_VIEWS.includes(v)) return bad(`view is one of ${CRAWL_VIEWS.join(', ')}`); args.push('--' + v); }
    else if (k === 'question') { if (typeof v !== 'string' || !v.trim()) return bad('question has to be a text'); } else if (k === 'find') { if (typeof v !== 'string' || !v) return bad('find has to be a text'); args.push('--find=' + v); }
    else { if (typeof v !== 'number' || !Number.isFinite(v)) return bad(`${k} has to be a number`); args.push(`--${k}=${v}`); } }
  return siteRequest([...args, '--', url.trim(), ...(given.question ? [given.question] : [])]);
}
// room: so many characters of page text and no more. a page that has no room left is named with its state, and that is said
export async function walkSite(mode, url, given, { signal, onPage, publicOnly, room = Infinity } = {}) {
  const r = asked(mode, url, given); if (r.error) return usage(r.error.replace(/--([a-z]+)/g, '$1')); if (publicOnly && local(r.url)) return usage('that is an address on this machine or its network, which this server was not started for');
  const { end, free } = ending(signal), take = onPage && listener(onPage, end), pages = [], texts = []; let head = '', foot = '', sum = null, used = 0, bare = 0;
  const tell = (text, { type, ...d }) => { if (type === 'start') head = text; else if (type === 'end') { foot = text; sum = d; } else { const full = d.answer && used + text.length > room; if (full) { const { answer, ...rest } = d; d = { ...rest, note: 'not shown, the reply is full' }; text = `== ${d.n} ${d.url} (${d.status}) not shown, the reply is full`; bare++; } used += text.length; pages.push(d); texts.push(text); take?.hear({ ...d, text }); } };
  // a map that is longer than the room there is
  const fit = () => { if (!sum.urls || foot.length <= room) return 0; const L = foot.split('\n'), n = sum.urls.length; let k = 0, size = 0; while (k < n && (size += L[k].length + 1) < room) k++; foot = [...L.slice(0, k), ...L.slice(n)].join('\n'); sum.urls = sum.urls.slice(0, k); return n - k; };
  try { const out = await walk(r, { tell, signal: end.signal, alone: true, pace: take?.pace }); await take?.done(); if (!sum) return out;
    const { pages: _, resume, id, ...rest } = sum; let { exit, status } = sum; const notes = [], over = fit(); if (over) { notes.push(`[PARTIAL: ${over} more addresses, the reply is full. include and depth make it smaller]`); if (exit === 0) [exit, status] = [3, 'partial']; } if (bare) { notes.push(`[PARTIAL: ${bare} ${bare > 1 ? 'pages are' : 'page is'} named without what was found there, the reply is full]`); if (exit === 0) [exit, status] = [3, 'partial']; }
    return { exit, status, data: { ...rest, status, exit, ...(sum.urls ? { urls: sum.urls } : {}), ...(over ? { more_urls: over } : {}), ...(bare ? { not_shown: bare } : {}), pages }, text: [head, ...texts, foot, ...notes].filter(Boolean).join('\n') }; } finally { free(); }
}
