// a walk through one site, only when the command line asks for it: --map lists its addresses, --crawl reads its pages one after another.
// it stays at exactly the origin it was given, reads robots.txt before anything else, asks for one address at a time with a pause in
// between, runs no script, and ends at the first refusal. what was asked is never asked twice, not even when the walk goes on later:
// its state stands in a private file on this machine. what was not read is counted by reason, and then nothing is said to be absent
import { lstatSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'fs';
import { HOME } from './words.js';
import { plain, saved, resting, rests, until, asksLogin } from './get.js';
import { clash } from './agree.js';
import { read, addressOf, usage, noFile, doubtful, frank, brief, FORMAT } from './reader.js';
import { rulesOf, allowed, fits, sitemapOf, pathOf } from './robots.js';
import { linksOf, clean } from './view.js';
import { bare as unplaced, local } from './site.js';
import { declines, DECLINED, leads, whither, doubled, unfit, DOUBLED, UNSENT } from './safe.js';
import { plainly } from './acts.js';
import { optionIn, shown, secretIn } from './tell.js';
import { READ } from './name.js';
export { acts } from './acts.js';
import { stem } from './lex.js';

const ROOM = HOME + '/walks', HOLD = 15 * 60e3, OLD = 7 * 864e5, KNOWN = 5000, LISTS = 10, NOTES = 50, HOPS = 5, PAGE = 5e6;
export const BOUNDS = { pages: { usual: 20, most: 500 }, depth: { crawl: 2, map: 1, most: 10 }, timeout: { usual: 120, most: 3600 }, megabytes: { usual: 20, most: 500 }, pause: { usual: 1, most: 60 }, urls: { usual: 500, most: 5000 } };
const nf = n => n.toLocaleString('en-US'), many = (n, w) => `${nf(n)} ${n === 1 ? w : /ss$/.test(w) ? w + 'es' : w + 's'}`;

// ---- what was asked for
const TAKES = /^--(pages|depth|include|exclude|timeout|megabytes|pause|urls|space|max|limit|find|resume|browser)(?:=([^]*))?$/, VIEWS = ['text', 'markdown', 'outline', 'links', 'records', 'meta'], NOTHERE = /^--(login|file|screenshot|full-page|pdf|out|follow|section|from|wait|scroll|lang|cache|fresh|more|keep|remove|rows|col|as|cards|form|thread|regions|field|fields|media|source|cleaned|changes|rest|stop|clear|debug)(?:=|$)/;
// is this command line one for a site? only where --map, --crawl or --resume stands as an option of its own: before the question, or
// after one that came in quotes. what follows an option that takes a value is that value, whatever it looks like, and nothing after -- is one
const VALUED = /^--(?:find|field|keep|remove|section|from|limit|max|follow|login|file|browser|wait|scroll|lang|timeout|cache|space|out|screenshot|full-page|pdf|pages|depth|include|exclude|megabytes|pause|urls|list)$/;
export function forSite(args) {
  let asked = 0, quoted = false, address = false, site = false, help = false;
  for (let i = 0; i < args.length; i++) { const a = args[i]; if (a === '--') break; if (/^(?:--help|-h)$/.test(a) && (!asked || quoted)) help = true; if (/^--(?:map|crawl|resume)(?:=\S*)?$/.test(a)) { if (!asked || quoted) site = true; if (a === '--resume') i++; continue; }
    if (VALUED.test(a) && (!asked || quoted)) { i++; continue; } if (/^--?[a-z][\w-]*(?:=[^]*)?$/i.test(a)) continue; if (!address || /^https?:\/\/\S+$/i.test(a)) address = true; else { asked++; if (/\s/.test(a.trim())) quoted = true; } }
  return { site: site && !help, help: site && help };
}
// only what came out of here whole is ever walked
const PARSED = new WeakSet();
export function siteRequest(args) { const r = parsed(args); if (!r.error) PARSED.add(r); return r; }
function parsed(args) {
  const r = { include: [], exclude: [] }, words = [], bad = error => ({ ...r, error }), modes = new Set(), views = []; r.json = args.includes('--json');
  for (let i = 0; i < args.length; i++) { const a = args[i], v = TAKES.exec(a); if (a === '--') { words.push(...args.slice(i + 1)); break; } if (a === '--json') continue; if (a === '--first') { r.first = true; continue; }
    if (a === '--map' || a === '--crawl') { modes.add(a.slice(2)); continue; }
    if (v) { const value = v[2] ?? args[++i]; if (value === undefined || value === '' || v[2] === undefined && v[1] !== 'find' && /^--[a-z]/.test(value)) return bad(`--${v[1]} needs a value`); if (v[1] === 'include' || v[1] === 'exclude') r[v[1]].push(...value.split(',').map(s => s.trim()).filter(Boolean)); else { if (v[1] in r) return bad(`--${v[1]} is given twice`); r[v[1]] = value; } continue; }
    if (/^--/.test(a) && VIEWS.includes(a.slice(2))) { views.push(a.slice(2)); continue; }
    const no = NOTHERE.exec(a); if (no) return bad(`--${no[1]} is for one page, and does not go with --map, --crawl or --resume (--help site)`); if (/^--(?:map|crawl)=\S*$/.test(a)) return bad(`${a.split('=')[0]} takes no =. the address follows it: read ${a.split('=')[0]} ADDRESS`); if (/^--?[a-z][\w-]*(?:=\S*)?$/i.test(a)) return bad(`${optionIn(a)}, see --help site`); words.push(a); }
  if ('find' in r) views.push('find'); if (modes.size > 1) return bad('either --map or --crawl'); r.mode = [...modes][0];
  for (const [k, whole, low] of [['pages', true, 1], ['depth', true, 0], ['timeout', false, 1], ['megabytes', false, .1], ['pause', false, 0], ['urls', true, 1], ['max', true, 100], ['limit', true, 200]]) if (k in r) { const top = BOUNDS[k]?.most ?? 1e6, n = +r[k]; if (!(whole ? /^\d+$/ : /^\d+(?:\.\d+)?$/).test(r[k]) || n < low || n > top) return bad(`--${k} needs a number from ${low} to ${nf(top)}`); r[k] = n; }
  if ('browser' in r && r.browser !== 'never') return bad('a crawl runs no script, so --browser can only be never'); if ('space' in r && !/^[a-z\d][\w-]{0,39}$/i.test(r.space)) return bad('--space needs a short name of letters, digits, - and _');
  if ('resume' in r) { const own = Object.keys(r).filter(k => !['resume', 'json', 'pages', 'timeout', 'megabytes', 'include', 'exclude', 'mode'].includes(k)).concat(r.include.length ? 'include' : [], r.exclude.length ? 'exclude' : [], r.mode || [], views)[0]; if (own || words.length) return bad(`--resume goes on with what was asked, so it takes no ${own ? '--' + own : 'address or question'}. --pages, --timeout and --megabytes set how much more to read`); if (!/^[a-z\d]{8}$/.test(r.resume)) return bad('--resume needs the name of a crawl, eight letters and digits as it was printed'); return r; }
  if (!r.mode) return bad('--map ADDRESS, --crawl ADDRESS or --resume ID, see --help site'); if (!words.length) return bad(`--${r.mode} needs an address`); let at; try { at = addressOf(words[0]); } catch (e) { return bad(e.message); } const u = new URL(at.url); u.hash = ''; r.url = u.href; r.question = words.slice(1).join(' ').trim(); { const no = [r.question, r.find, ...r.include, ...r.exclude].map(secretIn).find(Boolean); if (no) return bad(`an address with ${no} in it stands among the words, and none is taken`); }
  if (words.slice(1).some(w => /^https?:\/\/\S+$/i.test(w))) return bad('one site at a time: a second address takes a call of its own'); if (views.length > 1) return bad(`one view at a time: --${views.join(' or --')}`); r.view = views[0];
  if (r.mode === 'map') { const k = r.question ? 'a question' : views.length ? '--' + views[0] : ['first', 'max', 'limit'].find(k => k in r); if (k) return bad(`--map lists addresses, so it takes no ${k.replace(/^(?=[fml])/, '--')}. --crawl reads the pages`); }
  else { if ('urls' in r) return bad('--urls goes with --map'); if (r.question && r.view) return bad(`either a question or --${r.view}`); if ('max' in r && !r.question) return bad('--max goes with a question. a view takes --limit'); if ('limit' in r && !r.view) return bad('--limit goes with a view'); if (r.first && !r.question) return bad('--first goes with a question'); }
  if (r.pause < 1 && !local(r.url)) return bad('--pause can be under 1 second only for an address on this machine or its network'); const odd = [...r.include, ...r.exclude].find(p => !/^[/*]/.test(p)); if (odd) return bad(`--include and --exclude take paths that begin with / or *, like /docs/ or */api/*`);
  return r;
}

// ---- which addresses are looked at
const FILES = /\.(?:png|jpe?g|gif|svg|webp|avif|ico|bmp|tiff?|css|js|mjs|map|woff2?|ttf|otf|eot|mp3|mp4|m4a|webm|ogg|wav|mov|avi)$/i, PACKED = /\.(?:zip|gz|tgz|bz2|xz|7z|rar|tar|dmg|exe|msi|deb|rpm|apk|iso|bin|jar|whl|xlsx?|pptx?|od[sp])$/i;
// why an address is left out, in words, and whether that leaves something of the site unread
const WHY = { robots: ['robots.txt asks to leave them', 1], depth: ['further away than --depth', 1], pages: ['over --pages', 1], time: ['no time left', 1], bytes: ['over --megabytes', 1], action: ['may change something or ask for a login', 1], session: ['carry a session or a token', 1], slashes: ['begin with more than one slash, which this reader would ask for with one', 1], nofollow: ['marked as not to be followed', 1], hidden: ['links nobody sees', 1], packed: ['archives, programs and sheets', 1], long: ['over 2,000 characters long', 1], many: [`more than ${nf(KNOWN)} addresses`, 1], outside: ['not in --include', 0], excluded: ['in --exclude', 0], other_site: ['at another origin', 0], file: ['pictures, styles, scripts, sound and film', 0] };
const TRACK = /^(?:utm_\w+|gclid|fbclid|msclkid|mc_[ce]id)$/i, STOP = new Set('the and for are was were what which who whom whose how when where why does did can may will with from this that these those there have has had you your its into about per one not any all jak jaký jaká jaké kolik který která které kde kdy proč nebo pro jsou není'.split(' '));
// how much an address, the words of its link and the words beside it have in common with the question. a name may hold a word: pnmrotate
function nearness(words, name, beside) { if (!words.size) return {}; const own = wordsIn(name), by = wordsIn(beside), low = name.toLowerCase(), out = {}; for (const w of words) { const n = own.has(w) ? 3 : w.length > 3 && low.includes(w) ? 2 : by.has(w) ? 1 : 0; if (n) out[w] = n; } return out; }
const wordsIn = s => new Set((s.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).filter(w => w.length > 2 && !STOP.has(w)).map(stem));

// ---- the state on disk
// it holds a question and what was read. one that belongs to somebody else, or that others may read or write, is not gone on with
const opened = f => { let s; try { s = lstatSync(f); } catch { return ''; } if (!s.isFile()) return 'its file is no plain file'; if (process.platform === 'win32' || typeof process.getuid !== 'function') return ''; return s.uid !== process.getuid() ? 'its file belongs to another user' : s.mode & 0o077 ? `other users can read or change its file (mode ${(s.mode & 0o777).toString(8)})` : ''; };
const fileOf = id => `${ROOM}/${id}.json`, write = (f, x) => { mkdirSync(ROOM, { recursive: true, mode: 0o700 }); const t = `${f}.${process.pid}.tmp`; writeFileSync(t, JSON.stringify(x), { mode: 0o600 }); renameSync(t, f); }, load = f => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return null; } };
// the newest rules any walk got from a site. one that goes on later keeps to them, not to those it began with
const RULES = HOME + '/site-rules.json', rulesKept = () => Object.fromEntries(Object.entries(load(RULES) || {}).filter(([, v]) => Date.now() - v.at < 3600e3)), keepRules = (origin, x) => write(RULES, { ...rulesKept(), [origin]: { at: Date.now(), ...x } });
const myself = () => { try { return readFileSync(`/proc/${process.pid}/cmdline`, 'utf8'); } catch { return ''; } };
// one walk through a site at a time on this machine. a lock whose owner is gone counts for nothing
function lock(origin) {
  mkdirSync(ROOM, { recursive: true, mode: 0o700 }); const f = `${ROOM}/${Bun.hash(origin).toString(36)}.lock`, mine = JSON.stringify({ pid: process.pid, line: myself() });
  for (let n = 0; n < 2; n++) { try { writeFileSync(f, mine, { flag: 'wx', mode: 0o600 }); return () => { try { if (readFileSync(f, 'utf8') === mine) rmSync(f, { force: true }); } catch {} }; } catch (e) { if (e.code !== 'EEXIST') throw e; }
    const held = load(f); let alive = false; if (held?.pid) try { process.kill(held.pid, 0); alive = !existsSync('/proc') || readFileSync(`/proc/${held.pid}/cmdline`, 'utf8') === held.line; } catch (e) { alive = e.code === 'EPERM'; } if (alive) return null; rmSync(f, { force: true }); }
  return null;
}
// walks that could go on, away with them: all, or those of one space
export function forgetWalks(space) { let gone = 0; if (existsSync(ROOM)) for (const f of readdirSync(ROOM)) if (/^[a-z\d]{8}\.json$/.test(f)) { const s = load(`${ROOM}/${f}`); if (!s || (s.space || undefined) === space) { rmSync(`${ROOM}/${f}`, { force: true }); gone++; } } return gone; }
const sweep = () => { if (existsSync(ROOM)) for (const f of readdirSync(ROOM)) try { if (/^[a-z\d]{8}\.json$/.test(f) && Date.now() - statSync(`${ROOM}/${f}`).mtimeMs > OLD) rmSync(`${ROOM}/${f}`, { force: true }); } catch {} };

// ---- an unfinished walk that an earlier version began
// the first public version asked for a path that begins with two slashes with one of them. what a walk got there may be another page, and what it found
// after that came from it. an address that only waits was never asked for, and one that failed gave nothing. a page or a list that was read under such
// an address is seen here. one that came from a copy is not: the walk kept the name it was asked by, and nothing of where the copy came from
const V = 2;
// so a copy counts only when it is still here, is the one that was used, and came from the server and from the very address it stands under. where a
// site sent it on, or the browser made it, nobody can say any more what was asked for on the way
const proven = (S, d) => { const c = saved(d.url, { any: true, ...(S.space ? { space: S.space } : {}) }), body = c?.body || '', first = S.sums?.[Bun.hash(body).toString(36)]; if (!c || c.refused || c.via !== 'request' || !c.url || unplaced(new URL(c.url).href) !== d.url || body.length !== d.bytes) return false; return first === d.url || !!first && d.status === 'same' || S.spent?.runs === 1 && c.at <= S.robots?.at; };
// why a walk is not gone on with, or ''. a walk of this version uses no copy that led to such an address and says so by its number. the version before
// does not know that number and leaves the file alone, so nothing that it reads gets in there afterwards
function strayed(S) {
  const gave = (S.done || []).filter(d => !/^(?:failed|refused|login)$/.test(d.status)), lists = (S.lists || []).filter(l => /^(?:read|moved)$/.test(l.state)), by = [S, ...gave, ...lists].find(x => doubled(x.url));
  if (by) return `It has read ${whither(by.url).text}, and the version of peep that did it asked for that address with one slash at the start of its path instead of two. That may be another page`;
  // a list that a walk begins with is written down without a word about a copy
  const d = S.v === V ? null : gave.find(d => (d.copy || d.status === 'sitemap') && !proven(S, d)); return d ? `An older version of peep began it, and ${d.copy ? 'took' : 'may have taken'} ${whither(d.url).text} from a copy on this machine. Whether that copy came from the right page can't be told any more` : '';
}
// the rules it kept may be of another file as well: where robots.txt led to such an address, the version before read the one with one slash, and nothing
// in the walk says so. so they are read again, and then this tells what does not fit them, as no. one run went by one set of rules, so where the site
// gives the very same now, all of it is right. otherwise what was read, what was left alone and which lists were named has to fit. no address is told,
// since it may have come from the wrong file. loose: notes of lists nobody read that may go on only without their address
function unruled(was, robots, origin) {
  const by = r => JSON.stringify([r?.rules, r?.sitemaps]), once = !!was.robots && was.spent?.runs === 1; if (once && by(was.robots) === by(robots)) return {};
  const hidden = u => /\[left out\]/.test(u), may = u => hidden(u) || allowed(robots, u), lists = was.lists || [], notes = was.unlisted || [], gave = lists.filter(l => /^(?:read|moved)$/.test(l.state));
  if ((was.done || []).some(d => !allowed(robots, d.url))) return { no: 'it has read a page that robots.txt asks to leave alone' };
  // what a list named went in among the rest, and which list it was is not written down, so it cannot be taken out again
  if (gave.some(l => !allowed(robots, l.url))) return { no: 'it has read a sitemap that robots.txt asks to leave alone' };
  if (Object.entries(was.skips || {}).some(([u, x]) => x.why === 'robots' && may(u)) || notes.some(x => /^robots\.txt/.test(x.why) && may(x.url))) return { no: 'it has left an address alone that robots.txt allows' };
  const names = r => new Set((r?.sitemaps || []).flatMap(m => { try { const u = new URL(m, origin); u.hash = ''; return [u.href, shown(u.href)]; } catch { return []; } })), named = names(robots), before = names(was.robots); for (const d of was.done || []) if (d.status === 'sitemap') named.add(d.url);
  // a list that was not read has a note with its address and the reason, and not who named it: the rules, or another list. the rules of the only run are
  // here, and what they do not name is out of a list. after more runs they may be the last of several. then a note can be out of a list only where the
  // lists gave more addresses than are found again, each of which left one trace at most
  const rest = notes.filter(x => !named.has(x.url) && !lists.some(l => l.url === x.url || shown(l.url) === x.url)), traces = lists.filter(l => l.deep).length + [...was.queue || [], ...was.done || [], ...Object.values(was.skips || {}).filter(x => x.why !== 'action')].filter(x => x.from === 'sitemap').length, given = gave.reduce((n, l) => n + (l.state === 'moved' ? 1 : l.count || 0), 0);
  if (lists.some(l => !l.deep && !named.has(l.url)) || rest.some(x => before.has(x.url)) || !once && rest.length > given - traces) return { no: 'it has a sitemap that robots.txt does not name' };
  // only the first NOTES were written down. where there was no room for another list any more, nothing that is missing here would have been read
  if (was.over || rest.length && notes.length >= NOTES && !notes.some(x => /^is one more than/.test(x.why))) return { no: 'it has met more addresses than it wrote down' };
  return { loose: once ? [] : rest.map(x => x.url) };
}
// ---- the walk. tell(text, data) prints what is finished, signal ends it
// alone: for code, which cannot go on with it, so nothing of it is kept. pace: what has to be done with a page before the next one is asked for
export async function walk(r, { tell = () => {}, signal, alone, pace } = {}) {
  if (!PARSED.has(r)) return usage('a site is walked only on a command line that says so: --map, --crawl or --resume (--help site)');
  if (!r.resume && declines(r.url)) return noFile(DECLINED(r.url)); if (!r.resume && unfit(r.url)) return noFile(UNSENT(r.url)); sweep(); let S, again = false;
  if (r.resume) { const open = opened(fileOf(r.resume)); if (open) return usage(`--resume does not take up this crawl: ${open}. It is left as it is, and nothing was asked for`); S = load(fileOf(r.resume)); if (S?.v !== 1 && S?.v !== V || !/^(?:map|crawl)$/.test(S.mode) || !S.url || !S.origin) return usage(`there is no such crawl to go on with: it was finished, removed, or is over 7 days old`); const wrong = strayed(S); if (wrong) return noFile(`--resume does not go on with crawl ${S.id}. ${wrong}, so nothing of this crawl is shown and nothing was asked for. It is left as it is. ${doubled(S.url) ? 'Begin a new one with --crawl or --map at another page of that site' : 'Begin a new one with --crawl or --map and the address it began at'}`); again = true; }
  else S = { v: V, id: Array.from(crypto.getRandomValues(new Uint8Array(8)), b => 'abcdefghjkmnpqrstvwxyz23456789'[b % 30]).join(''), mode: r.mode, url: r.url, origin: new URL(r.url).origin, question: r.question || '', view: r.view || '', ...(r.max ? { max: r.max } : {}), ...(r.limit ? { limit: r.limit } : {}), ...(r.find ? { find: r.find } : {}), first: !!r.first, include: r.include || [], exclude: r.exclude || [], depth: r.depth ?? BOUNDS.depth[r.mode], pause: r.pause ?? BOUNDS.pause.usual, urls: r.urls ?? BOUNDS.urls.usual, space: r.space || '', robots: null, lists: [], unlisted: [], queue: [], known: {}, skips: {}, done: [], sums: {}, count: 0, spent: { requests: 0, bytes: 0, runs: 0 }, last: 0 };
  const cap = { pages: r.pages ?? BOUNDS.pages.usual, timeout: r.timeout ?? BOUNDS.timeout.usual, megabytes: r.megabytes ?? BOUNDS.megabytes.usual };
  const free = lock(S.origin); if (!free) return noFile(`another crawl of ${S.origin} is running on this machine, and a site gets one at a time`);
  try { return await go(S, cap, { tell, signal, again, alone, pace }); } finally { free(); }
}

async function go(S, cap, { tell, signal, again, alone, pace }) {
  // a walk that an older version began stays as it was on disk until the rules it goes by are known to be those of the site
  let was = S.v === V ? null : structuredClone(S);
  const began = Date.now(), end = began + cap.timeout * 1000, run = { asked: 0, bytes: 0, requests: 0 }, words = wordsIn(S.question || S.find || ''), bytes = cap.megabytes * 1e6, keep = () => { if (!alone && !was) write(fileOf(S.id), S); }, room = S.space ? [{ space: S.space }] : [];
  let stop = null, bad = 0; const halt = (why, say, more) => { stop ||= { why, say: shown(say), ...more }; };
  const refuse = (url, why, status, again) => { S.refused = { at: Date.now(), url, why }; if (status) rests(S.origin, why, status, 'crawl', again); halt('refused', `the site said no at ${url}: ${why}. Nothing more was asked`); };
  S.spent.runs++;

  // one request, after its pause. null: the walk is over, and this address was not asked or its answer was lost
  async function ask(url) {
    const wait = Math.max(0, S.last + Math.max(S.pause, S.robots?.delay || 0) * 1000 - Date.now()); if (signal?.aborted) return halt('interrupted', 'it was interrupted'), null;
    if (Date.now() + wait >= end) return halt('time', S.robots?.delay > cap.timeout ? `the site asks for ${S.robots.delay} s between two requests, and --timeout is ${cap.timeout} s` : `the ${cap.timeout} s of --timeout are used up`), null;
    if (wait) await new Promise(done => { const t = setTimeout(end_, wait); function end_() { clearTimeout(t); signal?.removeEventListener('abort', end_); done(); } signal?.addEventListener('abort', end_, { once: true }); }); if (signal?.aborted) return halt('interrupted', 'it was interrupted'), null;
    const left = bytes - run.bytes; if (left < 1000) return halt('bytes', `the ${cap.megabytes} MB of --megabytes are used up`), null; const limit = Math.min(10e3, end - Date.now()), step = { most: Math.min(PAGE, left), left, signal };
    S.asking = url; keep(); run.requests++; S.spent.requests++; const p = await plain(url, { limit, step }); S.last = Date.now(); S.asking = ''; run.bytes += step.bytes || 0; S.spent.bytes += step.bytes || 0;
    if (signal?.aborted && p.error) return halt('interrupted', 'it was interrupted'), null; if (p.error === 'timed out' && limit < 10e3) return halt('time', `the ${cap.timeout} s of --timeout are used up`), null; if (p.error && (run.bytes >= bytes || /^is too big/.test(p.error) && step.most < PAGE)) return halt('bytes', `the ${cap.megabytes} MB of --megabytes are used up`), null;
    return p;
  }
  const NO = new Set([401, 402, 403, 429, 451, 503]), denies = (p, no = '') => NO.has(p.status) || p.status >= 600 || !!p.wall || /bot check/.test(no);

  async function robots() {
    // another call may have read newer rules since, or found them closed. only what this version read and marked is gone by without asking
    const newer = rulesKept()[S.origin]; if (S.robots && newer && newer.at > S.robots.at) { S.robots = newer.unknown ? null : newer; if (S.robots?.own) for (const m of S.robots.sitemaps || []) list(m, 0); }
    if (S.robots?.own && Date.now() - S.robots.at < 3600e3) return; const lost = say => { S.robots = null; keepRules(S.origin, { unknown: true }); halt('robots', say); }; let url = S.origin + '/robots.txt', p;
    for (let hop = 0; ; hop++) { p = await ask(url); if (!p) return; if (p.to === undefined) break; let to; try { to = new URL(p.to); } catch {} if (!to || to.origin !== S.origin || hop >= HOPS || leads(to.href)) return lost(`robots.txt ${to && to.origin !== S.origin ? `is sent on to another origin, ${to.origin}` : to && leads(to.href) ? 'is sent on to an address that may change something' : 'keeps redirecting'}, so the rules of this site are not known and nothing else was asked`); url = to.href; }
    if (denies(p)) return S.robots = null, keepRules(S.origin, { unknown: true }), refuse(url, `robots.txt answered ${p.status}, so its rules are not known`, p.status || 403, p.again); if (p.status >= 500 || p.error || !p.status) return lost(`robots.txt could not be read (${p.error || p.status}), so the rules of this site are not known and nothing else was asked`);
    const got = p.status >= 400 ? null : rulesOf(p.body); S.robots = { own: true, at: Date.now(), status: p.status, state: got ? 'read' : p.status >= 400 ? 'none' : 'no robots file came at its address', rules: got?.rules || [], delay: got?.delay || 0, named: !!got?.named, sitemaps: got?.sitemaps || [] }; keepRules(S.origin, S.robots);
    for (const m of got?.sitemaps || []) list(m, 0);
  }
  // a sitemap the site names. one that is elsewhere is told and not asked
  function list(given, deep) { let u; try { u = new URL(given, S.origin); } catch { return; } u.hash = ''; const url = u.href; if (S.lists.some(l => l.url === url) || S.unlisted.some(l => l.url === shown(url))) return; const why = u.origin !== S.origin ? 'is at another origin' : u.username || u.password ? 'carries a password' : !allowed(S.robots, url) ? 'robots.txt asks to leave it' : !/\.(?:xml|txt|gz)$/i.test(u.pathname) && leads(url) ? 'may change something' : deep > 2 ? 'is too deep in lists of lists' : S.lists.length >= LISTS ? `is one more than ${LISTS}` : ''; if (why) { if (S.unlisted.length < NOTES) S.unlisted.push({ url: shown(url), why }); } else S.lists.push({ url, deep, state: 'waits' }); }
  function listed(l, page) { const got = page.error || page.status >= 400 ? null : sitemapOf(page.body || ''); if (!got) { l.state = 'failed'; S.unlisted.push({ url: l.url, why: page.error ? page.error : page.status >= 400 ? `answered ${page.status}` : 'is no sitemap' }); return; }
    l.state = 'read'; l.count = got.list.length; if (got.cut) S.unlisted.push({ url: l.url, why: 'breaks off before its end' }); for (const a of got.list) got.index ? list(a, l.deep + 1) : admit(a, { depth: 1, from: 'sitemap', label: '' }); }

  // an address that was found: into the queue, or the reason why not. a nearer way to a page that is known counts for its links too
  function admit(given, { depth, from, label, beside = '', shy, hidden, first, secret, hops = 0 }) {
    let u; try { u = new URL(given); } catch { return ''; } if (!/^https?:$/.test(u.protocol)) return ''; u.hash = ''; if ([...u.searchParams.keys()].some(k => TRACK.test(k))) for (const k of [...u.searchParams.keys()]) if (TRACK.test(k)) u.searchParams.delete(k); const url = u.href;
    // one link says what an address does, another one only "here": what was said counts, in whatever order they are found
    const waits = S.queue.find(q => q.url === url && !q.first); if (waits && !first && leads(url, label)) { drop(waits); const at = shown(url); if (!S.skips[at]) S.aside = (S.aside || 0) + 1; S.skips[at] = { why: 'action', from }; return 'action'; }
    if (Object.hasOwn(S.known, url)) { if (depth < S.known[url]) { S.known[url] = depth; const q = S.queue.find(q => q.url === url); if (q) q.depth = depth; for (const [k, s] of Object.entries(S.skips)) if (s.why === 'depth' && s.from === url) admit(k, { depth: depth + 1, from: url, label: s.label }); } return 'known'; }
    let token = !!secret; if (!token) try { addressOf(url); } catch { token = true; }
    const why = u.origin !== S.origin || u.username || u.password ? 'other_site' : token ? 'session' : doubled(url) ? 'slashes' : first ? hops && leads(url, label) ? 'action' : '' : url.length > 2000 ? 'long' : S.count >= KNOWN ? 'many' : leads(url, label) || S.skips[shown(url)]?.why === 'action' ? 'action' : FILES.test(u.pathname) ? 'file' : PACKED.test(u.pathname) ? 'packed' : S.exclude.some(p => fits(p, pathOf(url))) ? 'excluded' : S.include.length && !S.include.some(p => fits(p, pathOf(url))) ? 'outside' : !allowed(S.robots, url) ? 'robots' : hidden ? 'hidden' : shy ? 'nofollow' : depth > S.depth ? 'depth' : '';
    if (why) { const url = shown(u.href); if (S.skips[url] ? why === 'depth' && S.skips[url].why !== 'depth' : (S.aside || 0) < KNOWN) { if (!S.skips[url]) S.aside = (S.aside || 0) + 1; S.skips[url] = { why, from, ...(why === 'depth' && label ? { label } : {}) }; } else if (!S.skips[url]) S.over = (S.over || 0) + 1; return why; }
    if (S.skips[url]) { delete S.skips[url]; S.aside--; } S.known[url] = depth; S.queue.push({ url, depth, from, label: (label || '').slice(0, 120), n: S.count++, near: nearness(words, (label || '') + ' ' + plainly(pathOf(url)), beside), ...(first ? { first } : {}), ...(hops ? { hops } : {}) }); return '';
  }
  // the page whose address and link have most of the rare words of the question goes first, then the nearest, then the one found first
  // a word that many of the addresses have singles none of them out, and every fourth page is simply the nearest one: it may be the
  // list that leads to the right page
  const next = () => { const N = S.queue.length, met = Object.create(null), rare = w => met[w] <= Math.max(2, N / 10), plain_ = S.done.length % 4 === 3; for (const q of S.queue) for (const w in q.near) met[w] = (met[w] || 0) + 1; for (const q of S.queue) q.score = plain_ || !Object.keys(q.near || {}).some(rare) ? 0 : Math.round(Object.entries(q.near).reduce((a, [w, n]) => a + n * Math.log(1 + N / met[w]), 0) * 1e3); let best = null; for (const q of S.queue) if (!best || !!q.first > !!best.first || !!q.first === !!best.first && (q.score > best.score || q.score === best.score && (q.depth < best.depth || q.depth === best.depth && q.n < best.n))) best = q; return best; };
  const drop = q => { S.queue = S.queue.filter(x => x !== q); };
  const finish = (q, status, exit, more = {}) => { drop(q); const d = { n: S.done.length + 1, url: q.url, status, exit, depth: q.depth, ...(q.from ? { from: q.from } : {}), ...more, ...(more.to ? { to: shown(more.to) } : {}), ...(more.note ? { note: shown(more.note) } : {}) }; if (more.trouble) bad++; else bad = 0; delete d.trouble; S.done.push(d); keep(); say(d); if (bad >= 3) halt('failing', 'three pages in a row could not be read'); return d; };
  const say = d => tell(lineOf(S, d.status === 'uncertain' || far(d) ? { ...d, text: '', note: d.note || lacksOf(d) } : d), { type: 'page', ...bare(d) });

  // a site that said no a few minutes ago is not asked again by anything here. what is told of an older refusal is without the address it names, and
  // what follows from it is judged by its own words
  async function gate() {
    const held = resting(S.origin), start = saved(S.url, ...room);
    if (held) halt('refused', `the site said no ${Math.max(1, Math.round((Date.now() - held.at) / 60e3))} min ago (${brief(held.why)})${held.until > held.at + 9e5 ? ' ' + until(held) : ', and that holds for 15 minutes'}. Nothing was asked`); else if (!S.count && (start?.refused || start?.barred) && denies({ status: start.barred?.status || start.status }, start.refused || start.barred.why)) refuse(S.url, `${frank(start).refused || start.barred.why}, a few minutes ago`, start.barred?.status || start.status);
    if (!stop) { keep(); await robots(); }
  }
  const older = !!was; if (was) {
    await gate(); const { no, loose = [] } = stop ? {} : unruled(was, S.robots, S.origin); if (stop || no) { if (run.requests) write(fileOf(S.id), { ...was, last: S.last });
      return noFile(`--resume does not go on with crawl ${S.id}. An older version of peep began it and may have kept the wrong rules for this site, so they are read again first${stop ? `: ${stop.say}. Nothing of this crawl is shown, and it is left as it is. It can go on once robots.txt can be read, and a new one needs that too` : `. They don't fit this crawl: ${no}. ${run.requests ? 'Only robots.txt' : 'Nothing'} was asked for, and nothing of this crawl is shown. It is left as it is. Begin a new one with --crawl or --map and the address it began at`}`); }
    for (const x of S.unlisted) if (loose.includes(x.url)) { x.url = '[left out]'; x.why += ', as an older version of peep noted without saying what named it'; }
    was = null; S.v = V;
  }
  tell(`[${S.mode} ${alone ? '' : S.id + ' '}of ${S.origin}: ${scopeOf(S, cap)}${again ? `; goes on after ${many(S.done.length, 'page')}` : ''}]`, { type: 'start', format: FORMAT, id: S.id, mode: S.mode, url: S.url, ...(S.question ? { question: S.question } : S.view ? { view: S.view } : {}), scope: { origin: S.origin, include: S.include, exclude: S.exclude, depth: S.depth }, limits: { ...cap, pause: S.pause, ...(S.mode === 'map' ? { urls: S.urls } : {}) }, ...(again ? { resumed: true, done_before: S.done.length } : {}) });
  if (again) for (const d of S.done) if (d.text && S.question && d.status !== 'uncertain' && !far(d)) tell(lineOf(S, d, ', read in an earlier run'), { type: 'page', earlier: true, ...bare(d) });
  if (!older) await gate();
  if (!stop && !S.count) { if (!allowed(S.robots, S.url)) halt('robots', `robots.txt asks programs to leave ${pathOf(S.url)} alone, so it was not read`); else admit(S.url, { depth: 0, from: '', label: '', first: true }); }
  // what a lost connection kept back is asked once more when a walk goes on. an answer never is
  if (!stop && again) for (const d of S.done.filter(d => d.lost && !d.retried)) { S.done = S.done.filter(x => x !== d); S.queue.push({ url: d.url, depth: d.depth, from: d.from || '', label: '', n: -1, near: {}, retried: true, ...(d.depth === 0 ? { first: true } : {}) }); } S.done.forEach((d, i) => { d.n = i + 1; });
  // a map prints what waits, too, so what the rules of now ask to leave alone goes before that
  if (!stop && again) for (const q of S.queue) ruled(q);

  while (!stop) {
    if (signal?.aborted) { halt('interrupted', 'it was interrupted'); break; }
    // the lists of the site come right after its first page
    const l = S.done.length ? S.lists.find(l => l.state === 'waits') : null;
    if (l) { if (!allowed(S.robots, l.url)) { l.state = 'failed'; S.unlisted.push({ url: l.url, why: 'robots.txt asks to leave it' }); continue; } const p = await ask(l.url); if (!p) break; if (p.to !== undefined) { l.state = 'moved'; if (p.to) list(p.to, l.deep + 1); else S.unlisted.push({ url: l.url, why: 'is sent on to nowhere' }); keep(); continue; } if (denies(p)) { l.state = 'failed'; S.unlisted.push({ url: l.url, why: `answered ${p.status}` }); refuse(l.url, `answered ${p.status}`, p.status || 403, p.again); break; } listed(l, p); keep(); continue; }
    const q = next(); if (!q) break; if (S.mode === 'map' && q.depth >= S.depth && !q.first) break;
    const more = await one(q); await pace?.(); if (!more) break;
  }

  function admitted(q, to) { S.skips[shown(to)] ||= (S.aside = (S.aside || 0) + 1, { why: 'action', from: q.from || q.url }); if (to === q.url) { drop(q); delete S.known[q.url]; } else finish(q, 'moved', 2, { to, note: 'not asked: it leads to an address that may change something or ask for a login' }); }
  function ruled(q) { if (allowed(S.robots, q.url)) return false; drop(q); delete S.known[q.url]; S.skips[q.url] = { why: 'robots', from: q.from }; return true; }
  async function one(q) {
    if (run.asked >= cap.pages) return halt('pages', `the ${many(cap.pages, 'page')} of --pages are read`), false;
    if (ruled(q)) return true;
    if (doubled(q.url)) { if (q.first) finish(q, 'failed', 2, { note: UNSENT(q.url) }); else { drop(q); delete S.known[q.url]; S.skips[shown(q.url)] ||= (S.aside = (S.aside || 0) + 1, { why: 'slashes', from: q.from }); } return true; }
    // a copy of the last minutes does as well as a request, and a refusal among them ends the walk
    let page = saved(q.url, ...room); if (page?.refused || page?.barred) { const why = page.refused || page.barred.why, told = frank(page).refused || why, status = page.barred?.status || page.status; if (denies({ status }, why)) { finish(q, 'refused', 2, { http: status, note: `${told}, a few minutes ago` }); refuse(q.url, `${told}, a few minutes ago`, 0); return false; } run.asked++; finish(q, asksLogin(why) ? 'login' : 'failed', 2, { http: status, note: told, copy: true }); return true; }
    // where an older copy ended elsewhere, nobody knows by which way. the walk goes there itself, one step after the other
    if (doubtful(q.url, page)) page = null;
    if (page && page.url && page.url !== q.url && (new URL(page.url).origin !== S.origin || doubled(page.url) || !allowed(S.robots, page.url))) page = null;
    // a walk that was begun by an older reader, and a copy of a page that led somewhere else, come by the same gate
    const reached = page?.url && page.url !== q.url ? page.url : q.url; if ((reached !== q.url || q.hops || !q.first) && leads(reached, reached === q.url ? q.label : '')) { admitted(q, reached); return true; }
    const copy = !!page; if (!page) { page = await ask(q.url); if (!page) return false; } run.asked++;
    if (page.to !== undefined) { const why = page.to ? admit(page.to, { depth: q.depth, from: q.url, label: q.label, hops: (q.hops || 0) + 1, ...(q.first && new URL(page.to).origin === S.origin && allowed(S.robots, page.to) ? { first: true } : {}) }) : 'nowhere', off = why === 'other_site', deed = why === 'action', loop = (q.hops || 0) >= HOPS || page.to === q.url; if (loop) S.queue = S.queue.filter(x => x.url !== page.to);
      finish(q, 'moved', loop || deed || (off || why === 'slashes') && q.first ? 2 : 0, { http: page.status, to: page.to, note: loop ? 'keeps redirecting' : why && why !== 'known' ? why === 'nowhere' ? 'leads nowhere' : `not asked: ${off ? 'another origin' : deed ? 'it leads to an address that may change something or ask for a login' : WHY[why][0]}` : '' }); if (off && q.first) halt('moved', doubled(page.to) ? `it leads to another origin. This reader cannot ask for that address: ${DOUBLED}` : whither(page.to).whole ? `it leads to another origin. To read that one, give its address: ${whither(page.to).text}` : 'it leads to another origin, and a part of that address is left out here. Look up the whole one before you give it'); return true; }
    if (denies(page)) { const why = page.wall ? 'shows a bot check' : `answered ${page.status}`; await read({ url: q.url, view: 'outline', ...(S.space ? { space: S.space } : {}) }, { page }); finish(q, 'refused', 2, { http: page.status, note: why }); refuse(q.url, why, page.status || 403, page.again); return false; }
    if (page.error) { finish(q, 'failed', 2, { http: page.status || null, note: page.error, trouble: true, ...(page.passing || page.status >= 500 ? { lost: true } : {}), ...(q.retried ? { retried: true } : {}) }); return true; }
    if (page.status === 404 || page.status === 410) { finish(q, 'gone', 1, { http: page.status }); return true; } if (page.status >= 400) { finish(q, 'failed', 2, { http: page.status, note: `answered ${page.status}`, trouble: page.status >= 500, ...(page.status >= 500 ? { lost: true } : {}), ...(q.retried ? { retried: true } : {}) }); return true; }
    // the address that was given may be a sitemap itself
    if (q.first) { const m = sitemapOf(page.body || ''); if (m && page.type !== 'pdf' && /^\s*</.test(page.body)) { let l = S.lists.find(l => l.url === q.url); if (!l) S.lists.push(l = { url: q.url, deep: 0, state: 'waits' }); listed(l, page); finish(q, 'sitemap', 0, { http: page.status, bytes: page.body.length, note: `${many(m.list.length, 'address')}` }); return true; } }
    const sum = Bun.hash(page.body || '').toString(36), twin = S.sums[sum], mine = !S.include.length || S.include.some(p => fits(p, pathOf(q.url))), links = S.mode === 'map' || q.first && (!mine || S.exclude.some(p => fits(p, pathOf(q.url)))), priv = { page, all: true, cap: 2400 }, base = { url: q.url, ...(S.space ? { space: S.space } : {}) };
    const res = await read(!links && S.question ? { ...base, question: S.question, ...(S.max ? { max: S.max } : {}) } : !links && S.view ? { ...base, view: S.view, ...(S.find ? { find: S.find } : {}), limit: S.limit || 2000 } : { ...base, view: 'outline' }, priv), seen = priv.seen || { doc: null, no: res.data.error || 'could not be read', empty: 0 }, no = seen.no;
    if (denies(page, no || '')) { finish(q, 'refused', 2, { http: page.status, note: no }); refuse(q.url, no, page.status || 403, page.again); return false; }
    if (no) { finish(q, asksLogin(no) ? 'login' : 'failed', 2, { http: page.status, note: no, bytes: (page.body || '').length }); return true; }
    const quiet = [...(page.body || '').slice(0, 2e5).matchAll(/<meta\b[^>]*>/gi)].some(m => /\bname\s*=\s*["']?(?:robots|web-reader)["'\s>]/i.test(m[0]) && /\bcontent\s*=\s*["'][^"']*\b(?:nofollow|none)\b/i.test(m[0]));
    if (seen.doc) for (const l of linksOf(seen.doc, page.url || q.url)) if (l.kind === 'page' || l.kind === 'other_site') admit(l.address, { depth: q.depth + 1, from: q.url, label: l.label || '', beside: besides(seen.doc.page, l.at), shy: l.shy || quiet, hidden: l.hidden, secret: l.secret });
    const about_ = { http: page.status, bytes: (page.body || '').length, title: res.data.source?.title || '', ...(copy ? { copy: true } : {}) }; if (seen.empty === 2) about_.unrendered = true; else if (seen.empty === 1) about_.thin = true;
    // only a page that was asked the same thing stands for this one, not one that was read for its links
    if (twin && !links) { finish(q, 'same', 1, { ...about_, note: 'the same page as ' + twin }); return true; }
    if (links) { finish(q, 'links', 0, { ...about_, ...(about_.unrendered ? { note: 'empty until its script runs, and a crawl runs none' } : S.mode === 'map' ? {} : { note: 'only for its links, it is not in the scope' }) }); return true; }
    if (res.status === 'no_page') { finish(q, 'unread', 2, { ...about_, note: 'empty until its script runs, and a crawl runs none', unrendered: true }); return true; }
    S.sums[sum] = q.url; const none = !S.question && !S.view, status = none ? 'read' : res.status === 'ok' ? 'read' : res.status, d = finish(q, about_.unrendered && status === 'read' ? 'unread' : status, none ? 0 : res.exit, { ...about_, ...(none ? { characters: seen.doc?.size || 0 } : res.exit === 1 ? {} : { text: res.text, answer: slim(res.data) }), ...(about_.unrendered ? { note: 'its script may add more, and a crawl runs none' } : about_.thin && res.exit === 1 ? { note: 'it says little without its script, and a crawl runs none' } : {}) });
    if (S.first && d.status === 'answered') { halt('first', 'a page answered, and --first ends there'); return false; } return true;
  }
  return close(S, cap, run, stop, began, tell, alone);
}

// what stands around a link: its own line, and the explanation of a term
const besides = (B, at) => { const b = B[at], z = B[at + 1], t = b && !/^h/.test(b.kind) && b.text.length <= 400 ? b.text : ''; return b?.kind === 'dt' && z?.kind === 'dd' ? t + ' ' + z.text.slice(0, 400) : t; };
const slim = d => { const { format, status, exit, source, question, ...rest } = d; return { ...(source?.copy ? { copy: source.copy } : {}), ...rest }; }, bare = d => { const { text, retried, ...x } = d; return x; };
const scopeOf = (S, cap) => [S.include.length ? 'only ' + S.include.join(', ') : 'all paths', S.exclude.length ? 'not ' + S.exclude.join(', ') : '', `depth ${S.depth}`, `up to ${many(cap.pages, 'page')}, ${cap.megabytes} MB, ${cap.timeout} s`, `${Math.max(S.pause, S.robots?.delay || 0)} s between requests`].filter(Boolean).join('; ');
const SAID = { not_found: 'not found', gone: 'no such page', links: 'links read', same: 'read before' };
function lineOf(S, d, more = '') {
  const head = `== ${d.n} ${d.url} (${SAID[d.status] || d.status}${d.http && !/^(?:200|404|410)$/.test(d.http) ? ' ' + d.http : ''}${more})${d.to ? ` → ${new URL(d.to).origin === S.origin || whither(d.to).whole ? d.to : whither(d.to).text}` : ''}${d.note ? ' ' + d.note : !d.text && d.title && !S.question ? ' ' + d.title : ''}`; return clean(d.text ? `${head}\n${d.text.replace(/^(?=== \d+ )/gm, ' ')}\n` : head);
}
// a page that is only close is told in a line. its text is printed at the end, when no other page answers
const far = d => d.exit === 3 && d.answer?.parts?.length > 0 && d.answer.parts.every(p => p.state !== 'answered' && p.missing?.length), missed = d => (d.answer?.parts || []).reduce((a, p) => a + (p.missing?.length || 0), 0), lacksOf = d => [...new Set((d.answer?.parts || []).flatMap(p => p.why || []))].slice(0, 2).join('; ');
// two pages that both answer and do not say the same: nothing here knows which one holds
const saidBy = d => (d.answer?.parts || []).flatMap(p => (p.passages || []).flatMap(x => (x.lines || []).filter(l => l.role === 'answer' || l.role === 'closest').map(l => l.text || ''))).join('\n');
function apart(L, question) { for (let i = 0; i < L.length; i++) for (let j = 0; j < i; j++) { const why = clash(question, saidBy(L[j]), saidBy(L[i])); if (why) return { why, pages: [L[j], L[i]] }; } return null; }

function close(S, cap, run, stop, began, tell, alone) {
  const map = S.mode === 'map', left = S.queue.filter(q => !map || q.depth < S.depth || q.first), cut = { time: 'time', bytes: 'bytes' }[stop?.why] || 'pages', by = {}; for (const [url, s] of Object.entries(S.skips)) (by[s.why] ||= []).push(url);
  // a list, or pages printed one by one, is whole without what was left out on purpose. an answer is absent only where nothing was left out
  const asked = !S.question, reasons = Object.entries(by).filter(([k]) => !(map && k === 'depth')).map(([k, L]) => ({ reason: k, why: WHY[k][0], count: L.length, unread: !!WHY[k][1] && !(asked && /^(?:robots|action|nofollow|hidden|session)$/.test(k)), examples: L.slice(0, 5) })); if (left.length) reasons.unshift({ reason: stop ? stop.why : cut, why: stop ? { pages: 'over --pages', time: 'no time left', bytes: 'over --megabytes', first: 'after the first answer' }[stop.why] || 'the crawl ended before them' : WHY[cut][0], count: left.length, unread: true, examples: left.slice(0, 5).map(q => q.url) });
  const failed = S.done.filter(d => /^(?:failed|refused|login|unread)$/.test(d.status) || d.status === 'moved' && d.exit === 2), dim = S.done.filter(d => (d.unrendered || d.thin && d.exit === 1) && !failed.includes(d)), partly = S.question ? S.done.filter(d => d.exit === 3) : [], got = S.done.filter(d => /^(?:answered|partial|uncertain|not_found|read|same|links|sitemap)$/.test(d.status)), hits = S.done.filter(d => d.status === 'answered');
  // nothing is absent as long as something of the scope was not read
  const gaps = [stop && stop.why !== 'first' ? stop.say : '', ...reasons.filter(x => x.unread).map(x => `${many(x.count, 'address')} not read: ${x.why}`), S.over ? `${nf(S.over)} more addresses were not looked at` : '', failed.length ? `${many(failed.length, 'page')} could not be read` : '', dim.length ? `${many(dim.length, 'page')} may say more once a script runs` : '', S.unlisted.length ? `${many(S.unlisted.length, 'sitemap')} not read` : ''].filter(Boolean);
  let whole = !gaps.length && !stop;
  const odds = hits.length > 1 ? apart(hits, S.question) : null, notes = odds ? [`two pages give ${/^(?:“|one)/.test(odds.why) ? 'different answers, ' + odds.why : odds.why}: ${odds.pages[0].url} and ${odds.pages[1].url}`] : [];
  let exit, status; if (!got.length) [exit, status] = [2, 'no_page']; else if (map) [exit, status] = whole ? [0, 'ok'] : [3, 'partial']; else if (S.question) [exit, status] = odds ? [3, 'uncertain'] : hits.length ? [0, 'answered'] : partly.length ? [3, 'partial'] : whole ? [1, 'not_found'] : [3, 'partial']; else [exit, status] = whole && S.done.every(d => d.exit !== 3) ? [0, 'ok'] : [3, 'partial'];
  let urls = null, more = ''; if (map) { const dead = new Set(S.done.filter(d => /^(?:gone|moved|failed|refused)$/.test(d.status)).map(d => d.url)), labels = Object.fromEntries(S.queue.map(q => [q.url, q])), D = Object.fromEntries(S.done.map(d => [d.url, d])); const all = Object.entries(S.known).filter(([u]) => !dead.has(u) && D[u]?.status !== 'sitemap').map(([url, depth]) => ({ url, depth, from: (labels[url] || D[url])?.from || '', label: labels[url]?.label || D[url]?.title || '' })); urls = all.slice(0, S.urls); if (all.length > urls.length) { exit = 3; status = 'partial'; more = `${nf(all.length - urls.length)} more addresses are known, --urls prints more`; gaps.push(more); whole = false; } }
  // one page answers, and another one that nobody read may say otherwise
  if (S.question && hits.length && !odds && !whole) notes.push(`${many(hits.length, 'page')} ${hits.length === 1 ? 'answers' : 'answer'}, and not everything in the scope was read`);
  // the closest pages, only when nothing better was printed
  const near = S.question && !hits.length && partly.every(d => d.status === 'uncertain' || far(d)) ? partly.filter(d => missed(d) === Math.min(...partly.map(missed))).slice(0, 2) : [];
  // what can go on keeps its state, and what is finished leaves nothing behind
  const waits = S.lists.some(l => l.state === 'waits'), on = !alone && (!!stop && !/^(?:first|moved)$/.test(stop.why) && (stop.why === 'refused' ? !!S.robots && (left.length > 0 || waits) : left.length > 0 || waits || !S.count && stop.why !== 'robots') || !/^(?:refused|first)$/.test(stop?.why) && S.done.some(d => d.lost && !d.retried)); if (on) write(fileOf(S.id), S); else if (!alone) rmSync(fileOf(S.id), { force: true });
  const counts = {}; for (const d of S.done) counts[d.status] = (counts[d.status] || 0) + 1; const sum = Object.entries(counts).map(([k, n]) => `${n} ${SAID[k] || k}`).join(', '), took = Math.round((Date.now() - began) / 100) / 10;
  const rob = S.robots ? S.robots.state === 'read' ? `read, ${many(S.robots.rules.length, 'rule')} for ${S.robots.named ? 'this reader' : 'everybody'}${S.robots.delay ? `, ${S.robots.delay} s between requests` : ''}` : S.robots.state === 'none' ? `none (${S.robots.status})` : S.robots.state : 'not read';
  const data = { type: 'end', format: FORMAT, status, exit, id: S.id, mode: S.mode, url: S.url, ...(S.question ? { question: S.question } : S.view ? { view: S.view } : {}), whole, notes, gaps, ended: stop ? stop.why : 'done', counts, scope: { origin: S.origin, include: S.include, exclude: S.exclude, depth: S.depth }, limits: { ...cap, pause: Math.max(S.pause, S.robots?.delay || 0), ...(map ? { urls: S.urls } : {}) }, robots: { state: S.robots?.state || 'not read', http: S.robots?.status ?? null, rules: S.robots?.rules.length || 0, delay: S.robots?.delay || 0 }, sitemaps: { read: S.lists.filter(l => l.state === 'read').map(l => ({ url: l.url, addresses: l.count })), unread: S.unlisted }, requests: run.requests, requests_in_all: S.spent.requests, bytes: run.bytes, seconds: took, pages: S.done.map(d => ({ url: d.url, status: d.status, exit: d.exit })), failed: failed.map(d => ({ url: d.url, status: d.status, why: d.note || '' })), left_out: reasons, ...(urls ? { urls } : {}), resume: on ? S.id : null };
  const text = [...near.map(d => lineOf(S, d, ', the closest')), urls ? urls.map(u => `${u.url}${u.label ? '  ' + u.label : ''}`).join('\n') + (urls.length ? '\n' : '') : '', S.question && exit === 1 ? `NOT FOUND: none of the ${many(got.length, 'page')} in the scope answers it` : S.question && exit === 3 && !hits.length && !partly.length ? `PARTIAL: none of the ${many(got.length, 'page')} that were read answers it, and not everything was read` : exit === 2 ? `NO PAGE: ${stop?.say || failed[0]?.note || 'nothing could be read'}` : '', ...notes.map(n => exit === 0 ? `[${n}]` : `[UNCERTAIN: ${n}]`),
    `[${urls ? many(urls.length, 'address') + '; ' : ''}${many(S.done.length, 'page')}${sum ? ': ' + sum : ''}; ${many(run.requests, 'request')}, ${(run.bytes / 1e6).toFixed(2)} MB, ${took} s]`, `[robots.txt ${rob}${S.lists.some(l => l.state === 'read') ? `; ${many(S.lists.filter(l => l.state === 'read').length, 'sitemap')} read` : ''}]`,
    more ? `[${more}]` : '', stop && exit !== 2 ? `[ended: ${stop.say}]` : '', ...reasons.filter(x => x.unread).map(x => `[left out, ${x.why}: ${nf(x.count)}, like ${x.examples.slice(0, 3).join(' ')}]`), reasons.some(x => !x.unread) ? `[left out on purpose: ${reasons.filter(x => !x.unread).map(x => `${nf(x.count)} ${x.why}`).join('; ')}]` : '', S.over ? `[left out, not looked at any more: ${nf(S.over)}]` : '', ...failed.slice(0, 10).map(d => `[not read: ${d.url} ${d.note || d.status}]`), failed.length > 10 ? `[not read: ${failed.length - 10} more]` : '', ...Object.entries(Object.groupBy(S.unlisted, l => `${l.url} ${l.why}`)).slice(0, 5).map(([l, all]) => `[${all.length > 1 ? many(all.length, 'sitemap') : 'sitemap'} not read: ${l}]`), dim.length && !failed.length ? `[${many(dim.length, 'page')} may say more once a script runs. Read one alone for that]` : '', on ? `[go on: ${READ} --resume ${S.id}]` : ''].filter(Boolean).join('\n');
  tell(clean(text), data); return { exit, status, data, text: '', told: true };
}
