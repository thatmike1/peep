// reading with a project: the same read as ever, and after it what was read is put into the history of the project that the call named. a call
// that names none goes straight through and leaves nothing here. a private one keeps no copy either, and no project goes with it
import { read as plainRead, readAll as plainAll, addressOf, copyOf } from '../reader.js';
import { saved } from '../get.js';
import { keyed } from '../tell.js';
import { closed, day, difference, kept, moved, sinceOf, usage } from './look.js';
import { sinceVisit } from './since.js';
import { READ, quoted } from '../name.js';
import { using, spaceOf, pageOf, pageState, keep, seen, failed, dropCopies, BOUNDS, NAME, SPACE, Trouble } from './store.js';
import { existsSync, readdirSync, rmSync, statSync } from 'fs';
import { HOME } from '../words.js';

export const secluded = () => /^(?:1|true|yes)$/i.test(process.env.WEB_READER_PRIVATE || '');
const WAY = ['browser', 'wait', 'scroll', 'lang', 'ocr'], DAY = 864e5;
// how a page was asked for. a page in czech is another one than the same address in english
export const wayOf = r => WAY.filter(k => (k === 'browser' && (r.wait !== undefined || r.scroll !== undefined) || r[k] !== undefined && r[k] !== false && r[k] !== null) && !(k === 'browser' && r.browser === 'auto' && r.wait === undefined && r.scroll === undefined)).map(k => `${k}=${k === 'browser' && (r.wait !== undefined || r.scroll !== undefined) ? 'always' : k === 'lang' ? String(r[k]).toLowerCase().replace(/\s+/g, '') : String(r[k]).trim()}`).join(' ');
const same = r => Object.fromEntries(WAY.filter(k => r[k] !== undefined).map(k => [k, r[k]]));

// an address that is itself the key: whoever has it gets in. what it opens was meant for few, so it is read and not kept
const TOKEN = /^(?=.*\d)(?=.*[a-z])(?=.*[A-Z])[\w-]{20,}$/, SHORT = /^(?=.*\d)(?=.*[a-z])[\w-]{8,}$/i, SHARED = /^(?:s|sh|share|shared|sharing|invite|invites|invitation|private|secret|unlisted|guest|magic|link|links|preview|draft|drafts)$/i, MAIL = /[^\s@/=&?]+(?:@|%40)[^\s@/=&?]+\.[^\s@/=&?]+/i;
export function guarded(url) { let u; try { u = new URL(url); } catch { return ''; } const S = u.pathname.split('/').filter(Boolean); if (keyed(u.href)) return 'its address carries something like a key'; if (MAIL.test(u.pathname + u.search)) return 'its address names somebody by e-mail'; if (S.some(s => TOKEN.test(s)) || S.some((s, i) => i && SHARED.test(S[i - 1]) && SHORT.test(s) && !/^[a-z]+(?:-[a-z\d]+)+$/.test(s)) || [...u.searchParams.values()].some(v => TOKEN.test(v))) return 'its address looks like a private link'; return ''; }

// what of a request does not go together with a project or a private read. '' when all does
export function clash(r, priv = {}) {
  if (secluded() && r.project !== undefined) return 'this is a private session (WEB_READER_PRIVATE), and nothing is kept in a project'; if (r.private && r.project !== undefined) return '--private keeps nothing, so it does not go with --project';
  if (r.space !== undefined && String(r.space).toLowerCase().startsWith(SPACE)) return 'that space belongs to a project, and only --project opens it';
  if (r.private) { const k = r.space !== undefined ? '--space' : r.cache === 'only' ? '--cache only' : r.view === 'changes' ? '--changes' : ''; return k ? `--private uses no copy and keeps none, so it does not go with ${k}` : ''; }
  if (r.project === undefined) return ''; if (typeof r.project !== 'string' || !NAME.test(r.project)) return '--project needs a short name of letters, digits, - and _';
  const k = priv.cookie ? '--login, which keeps nothing' : priv.file ? '--file, which is no web page' : priv.shot ? 'a screenshot or a PDF of the page' : r.space !== undefined ? '--space: a project has a place of its own for copies' : r.cache === 'no' ? '--cache no, which keeps nothing' : ''; return k ? `--project does not go with ${k}` : '';
}

// the inner name of the project's place for copies is nobody's business, and an option that names it would not be taken
function rename(x, space, name) { const text = s => s.replaceAll(`space ${space}`, `project ${name}`).replaceAll(space, name); return typeof x === 'string' ? text(x) : Array.isArray(x) ? x.map(y => rename(y, space, name)) : x && typeof x === 'object' && !Buffer.isBuffer(x) ? Object.fromEntries(Object.entries(x).map(([k, v]) => k === 'space' && v === space ? ['project', name] : [k, rename(v, space, name)])) : x; }
const quietly = x => typeof x === 'string' ? x.replaceAll('--cache no', '--private').replace(/\bcache no\b/g, 'private') : x;
const quiet = out => ({ ...out, data: out.data.error ? { ...out.data, error: quietly(out.data.error) } : out.data, text: quietly(out.text) });
// a request without what was left out, so that an option nobody gave is not told as one that does not fit
const filled = r => Object.fromEntries(Object.entries(r).filter(([, v]) => v !== undefined && v !== null && v !== false));

// a history that cannot be opened. a page can still be read, without any copy and without a trace, and that is what how() asks for. what needs a
// copy of the project cannot be had: only the history knows where they lie, and the ordinary cache or another project is no place to look instead
function shut(r, name, e, priv) {
  const k = r.cache === 'only' ? '--cache only' : ['section', 'from', 'follow'].filter(k => r[k] !== undefined).map(k => '--' + k)[0]; if (!k || r.cache === 'only' && r.fresh) return null;
  const why = `${e.message}. ${k} needs the copies of the project, and without the history nobody knows which they are. Nothing was asked and no other copy was used`; return closed(name, priv.plainNames ? why.replace(/--([a-z]+)/g, '$1') : why);
}
const copyless = ({ fresh, ...r }) => fresh && r.cache ? { ...r, fresh } : { ...r, cache: r.cache || 'no' };

// a copy that lies in the project's place: the site may be asked with it whether it still holds. the history knows which copy belongs to this
// address, read in this way, and no other is taken. the name of a copy goes by its words alone, so the same page in two languages may have one name
// and two marks. the copy of this very way is looked up by its place, which is named as in reader.js. where it is gone, another one does only when all
// that are left were asked for alike: which of them comes first in a folder says nothing
const wayAt = r => [r.browser && r.browser !== 'auto' ? `browser=${r.browser}` : '', r.lang ? `lang=${String(r.lang).trim().split(/\s*,\s*/).map((l, i) => i ? `${l};q=${(1 - i * .1).toFixed(1)}` : l).join(',')}` : '', r.ocr ? `ocr=${r.ocr}` : ''].filter(Boolean).join('\n');
function holding(name, space, r) {
  try {
    const url = addressOf(r.url).url, names = using(name, {}, h => { const p = pageOf(h, url, wayOf(r)); return p ? h.all('SELECT copy FROM copy WHERE page = ? ORDER BY seen DESC', p.id).map(x => x.copy) : []; }) || []; if (!names.length) return null;
    const fits = c => (c.etag || c.modified) && !c.nostore && !c.refused && names.includes(copyOf(url, c)), own = saved(url, { any: true, space, how: wayAt(r) }); if (own && fits(own)) return own.barred ? null : own;
    const L = []; saved(url, { space, is: c => { if (fits(c)) L.push(c); return false; } }); return L.length && L.every(c => c.variant === L[0].variant && !c.barred) ? L[0] : null;
  } catch { return null; }
}

// what the reader printed as the main part, as passages with the headings they stand under
function passagesFrom(blocks) {
  const out = [], heads = new Map(), rows = new Map(); let open = [];
  for (const b of blocks) { const at = +b.id.split(':')[1], text = b.text.replace(/\u0000/g, ''); if (!text.trim()) continue; const flat = text.replace(/\s+/g, ' ').trim(); let path, anchor = b.anchor;
    if (b.kind === 'heading') { const level = b.level || 1; open = open.filter(h => h.level < level); path = open.map(h => h.text); heads.set(b.id, { path: [...path, flat], anchor }); open.push({ level, text: flat }); }
    else { const h = b.section ? heads.get(b.section) : null; path = h ? h.path : []; anchor = h?.anchor; } if (b.table && b.header) rows.set(b.table, flat);
    out.push({ at, kind: b.kind, path, head: b.kind === 'row' && !b.header ? rows.get(b.table) || '' : '', text, extra: { ...(anchor ? { anchor } : {}), ...(b.comment ? { comment: b.comment } : {}), ...(b.label ? { label: b.label } : {}), ...(b.page ? { page: b.page } : {}) } }); }
  return out;
}

// puts one finished read into the project. returns what is to be said of it, and never fails the read
async function remember(name, space, r, res) {
  const s = res.data?.source, not = (why, more = {}) => ({ project: name, kept: false, why, ...more }); if (res.exit === 64) return null; const how = wayOf(r);
  // somebody may take the project away at any moment of this, and then that is the reason and not what it broke
  const removed = () => { if (sameProject(name, space)) return null; discard(space); return not('the project was removed meanwhile'); };
  try {
    // that an old copy is not used says nothing about the page: nobody asked for it, and what the project holds of it is as good as before
    if (res.exit === 2 && res.debug?.doubt) return not('nothing was read');
    if (res.exit === 2) { const url = s?.requested || (() => { try { return addressOf(r.url).url; } catch { return ''; } })(); if (!url || r.cache === 'only' || res.data.stopped || /the call was stopped/.test(res.data.error || '')) return not('nothing was read');
      const last = using(name, { write: true }, h => { const p = failed(h, { requested: url, how, at: Date.now(), why: res.data.error || 'could not be read' }); return p && pageState(h, p); }); const v = last && (last.whole || last.newest); return not('nothing was read', v ? { last_read: new Date(v.last).toISOString() } : {}); }
    if (res.data.earlier) return not('it was read in an earlier call'); if (s?.api) return not("it came from the site's own data and not from the page"); if (!s?.copy) return not(s?.not_kept || 'no copy of it is kept');
    const why = guarded(s.requested) || guarded(s.final); if (why) { dropCopies(space, [s.requested, s.final]); return not(why); } const at = Date.parse(s.fetched);
    const before = removed(); if (before) return before;
    let got = using(name, { write: true }, h => seen(h, { requested: s.requested, how, at, copy: s.copy }));
    if (!got) {
      const page = saved(s.requested, { space, is: c => copyOf(s.requested, c) === s.copy }); if (page?.nostore) { dropCopies(space, [s.requested, s.final]); return not('the site asks that nobody stores this page'); }
      const again = { url: s.requested, cache: 'only', space, ...same(r) }, view = await plainRead({ ...again, view: 'text' }, { all: true }), v = view.data; if (!v.blocks?.length || !v.source?.copy) return removed() || not('its text could not be read a second time');
      // the copy lies where every read of the project finds it. one that ended a moment later has put its own there, and keeps that itself
      if (v.source.copy !== s.copy) return not('another read of this page ended at the same moment, and that one is kept');
      const P = passagesFrom(v.blocks); if (!P.length) return not('it has no text'); if (P.reduce((n, p) => n + p.text.length, 0) > BOUNDS.text) return not(`its text is over ${BOUNDS.text / 1e6} million characters`);
      const L = (await plainRead({ ...again, view: 'links', limit: 1e9 }, { all: true })).data.links || [], links = L.filter(l => /^(?:page|other_site)$/.test(l.kind)).map(l => ({ k: l.block ? +l.block.split(':')[1] : null, label: l.label || '', url: l.address }));
      got = using(name, { write: true }, h => h.one(`SELECT v FROM meta WHERE k = 'space'`).v === space ? keep(h, { requested: s.requested, final: v.source.final, how, at: Date.parse(v.source.fetched), whole: view.exit === 0, why: view.exit ? (v.notes || []).join('; ') || 'a part of the page is missing' : '', title: v.source.title || '', type: v.source.type, via: v.source.via, http: v.source.http, language: v.source.language || null, copy: s.copy, passages: P, links }) : null); if (!got) return removed();
      dropCopies(space, got.dropped); sweep(space);
    }
    const { version: ver, is } = got, cites = {}; for (const id of linesOf(res.data)) { const k = got.at.indexOf(+id.split(':')[1]); if (k >= 0) cites[id] = `${ver.ref}:${k}`; }
    return { project: name, kept: true, page: is === 'page' ? 'new' : s.from_copy ? 'copy' : is === 'same' ? 'unchanged' : ver.minor ? 'only counters or the order changed' : 'changed', version: ver.n, ref: ver.ref, whole: !!ver.whole, ...(ver.why ? { why_not_whole: ver.why } : {}), ...(s.from_copy && is !== 'page' ? { read: new Date(at).toISOString() } : { same_since: new Date(ver.first).toISOString() }), ...(Object.keys(cites).length ? { cite: cites } : {}) };
  } catch (e) { return removed() || not(e instanceof Trouble ? e.message : `it could not be written (${String(e?.code || e?.name || 'unknown').slice(0, 40)})`); }
}
// is it still the project it was when the read began? one that cannot be opened has not been taken away
const sameProject = (name, space) => { try { return spaceOf(name) === space; } catch { return true; } };
// a place for copies whose project is gone holds what nobody can see or remove by name
const discard = space => rmSync(`${HOME}/spaces/${space}`, { recursive: true, force: true });
const linesOf = d => [...new Set((d.parts || []).flatMap(p => p.passages || []).flatMap(p => { const L = (p.lines || []).filter(l => l.id && /:\d+$/.test(l.id)), own = L.filter(l => l.role === 'answer'); return (own.length ? own : L).map(l => l.id); }))].slice(0, 12);
// the markup itself is kept only as long as an id of it may still be used. the words are in the history
function sweep(space) { const d = `${HOME}/spaces/${space}/pages`; if (!existsSync(d)) return; const old = Date.now() - 30 * DAY; for (const f of readdirSync(d)) try { if (statSync(`${d}/${f}`).mtimeMs < old) rmSync(`${d}/${f}`, { force: true }); } catch {} }

const lineOf = k => { if (!k) return ''; if (!k.kept) return `[project ${k.project}: not kept, ${k.why}${k.last_read ? `. It was last read ${day(Date.parse(k.last_read))}, and what recall gives from then may be out of date` : ''}]`; const C = [...new Set(Object.values(k.cite || {}))]; return `[project ${k.project}: ${k.page === 'new' ? 'kept' : k.page === 'copy' ? `version ${k.version}, from the copy of ${day(Date.parse(k.read))}, and the site was not asked again` : k.page === 'unchanged' ? `version ${k.version}, the same since ${day(Date.parse(k.same_since))}` : `version ${k.version}, ${k.page}`}${k.whole ? '' : ', only a part of the page'}. ${C.length ? `cite ${C.slice(0, 3).join(' ')}` : `its passages are ${k.ref}:0 and on`}]`; };
// it stands under the answer, and above the address that ends it
const beneath = (text, said) => { const m = /\nURL: https?:\/\/[^\n]+$/.exec(text); return m ? `${text.slice(0, m.index)}\n${said}${m[0]}` : `${text}\n${said}`; };
const stamped = (res, note) => note ? { ...res, data: { ...res.data, history: note }, text: beneath(res.text.replace(/^(?=[ \t]*\[project )/gm, '\\'), lineOf(note)), history: lineOf(note) } : res;
const bare = ({ project, private: _, ...r }) => r;
const settle = r => { if (secluded() && r.private === undefined && r.project === undefined) return { ...r, private: true }; return r; };
const named = (priv, why) => usage(priv.plainNames ? why.replace(/--([a-z]+)/g, '$1') : why);

// ---- "what changed since my last visit?"
const BOTH = '--fresh fetches again, and --cache only fetches nothing', FITS = ['url', 'question', 'fresh', 'more', 'max', 'cache', 'timeout', ...WAY];
// in a project that is what changes tells, asked with the options of a question. what is about one place of the page, or about the way an answer
// is chosen, has no part in it and is turned down before anybody is asked
function visit({ view, ...r }, project, priv) {
  const odd = Object.keys(r).find(k => !FITS.includes(k)) || (priv.as ? 'as' : ''), no = why => named(priv, why); if (odd) return no(`what changed since your last visit is told of the whole page, so ${/^[a-z]{1,20}$/i.test(odd) ? '--' + odd : 'one of the options'} does not go with that question`);
  if (r.fresh && r.cache) return no(BOTH); if (r.cache !== undefined && r.cache !== 'only') return no('--cache is no (read and keep no copy) or only (fetch nothing)'); if (r.cache && r.timeout !== undefined) return no('--timeout is about fetching, and --cache only fetches nothing');
  for (const k of ['more', 'fresh']) if (k in r && r[k] !== true) return no(`${k} is either true or left out`); if ('max' in r && (!/^\d+$/.test(String(r.max)) || +r.max < 100)) return no('--max needs a number of characters, 100 or more');
  const { url, question, fresh, more, max, cache, ...how } = r, subject = sinceVisit(question), size = max !== undefined ? { most: +max, further: `--max ${+max * 4} shows more` } : more ? { limit: 48000, further: 'changes ADDRESS --limit 200000 shows more' } : { ...(subject.words.length ? { limit: 6000 } : {}), further: '--more shows more' };
  return changes(url, { ...how, project, ...(cache ? { offline: true } : {}) }, { ...priv, visit: { question, subject, size: { ...size, subject } } });
}
// how the question was taken is said, and so is what cannot be known without asking the site
function visited(out, { question, subject }, project, offline, more = {}) {
  if (out.exit === 64) return out; const { format, status, exit, ...rest } = out.data, last = offline && rest.to ? day(Date.parse(rest.to.last_seen)) : '', doubt = last ? `the site was not asked, so what changed after the last read, ${last}, is not known. This is what that read had found new` : '';
  const sure = !doubt || exit ? { status, exit } : { status: 'uncertain', exit: 3 }; return { ...out, ...sure, data: { format, ...sure, question, ...more, ...rest, parts: [], notes: [...(rest.notes || []), ...(doubt ? [doubt] : [])] }, text: `${out.text}${doubt ? `\n[UNCERTAIN: ${doubt}]` : ''}${rest.to ? `\n[taken as a question about your earlier reads of this page in project ${project}. ${subject.words.length ? 'To ask what the page says now, leave the last time out of the question' : 'For such words on the page itself: --find "last visit"'}]` : ''}` };
}
// without a project nobody knows of an earlier read. that is said with the way to have it from now on, and nothing is begun by itself. an address
// is only written into that command when a project would take it: not one that was read in private or lets somebody in, and never a path
function guide(r, priv, ...urls) {
  const file = priv.file || priv.files, key = file || priv.cookie ? '' : urls.map(u => guarded(u || '')).find(Boolean) || '', url = !file && !priv.cookie && !key && !r.private && urls[0]?.length <= 300 ? quoted(urls[0]) : 'ADDRESS';
  const why = file ? 'a file on this machine is never kept' : priv.cookie ? 'nothing is ever kept of a page read with a login' : r.private ? 'a private read keeps nothing and sees no project' : key ? `${key}, so it is kept in no project` : 'no project is named, so no earlier read is known here';
  const what = priv.plainNames ? 'changes(address, { project: NAME }) in code, or the tool changes of an MCP server started with --project NAME' : `${READ} changes ${url} --project NAME`, first = 'keeps the page on this machine, and the first time there is nothing older to compare with';
  const how = file || priv.cookie || key ? `a project cannot compare it either. If the page also has a public address${file ? '' : priv.cookie ? ' that opens without a login' : ' without a key or an invitation in it'}, a call with that one can begin: ${what}. It ${first}` : r.private ? `to compare from now on takes a call of its own that is not private, for a page that may be kept: ${what}. It ${first}` : `to compare from now on: ${what}. It ${first}`;
  return { why, how, ...(file || priv.cookie || key || r.private ? {} : { snapshot: `${priv.plainNames ? 'the view changes' : '--changes'} in place of the question compares with the snapshot that an earlier ${priv.plainNames ? 'one' : '--changes'} left in the cache, if there is one` }) };
}
// the question in the words that every part of the reader knows, for what is read all the same
const PLAIN = 'What changed since my last visit?', isVisit = r => !r.view || r.view === 'section' && !!r.section ? sinceVisit(r.question) : null;
// no page can answer it, so no site is asked: the reader gets the call as one that was stopped before it began. it still checks every option, and
// looks into a copy that is here. a file is read, because that asks nobody
async function guided(r, priv) {
  const { private: secluded_, project, ...given } = r, { fresh, ...rest } = given, still = { ...priv, cookie: undefined, signal: AbortSignal.abort() }, ask = { ...(secluded_ && !priv.file || priv.cookie ? { ...rest, cache: 'no' } : given), question: PLAIN };
  const res = priv.signal?.aborted ? await plainRead(ask, priv) : await plainRead(ask, priv.file ? priv : still), unread = res.status === 'no_page' && /the call was stopped/.test(res.data.error || '') && !priv.signal?.aborted, out = secluded_ ? quiet(res) : res;
  if (res.exit === 64 || res.exit === 2 && !unread) return out; const src = out.data.source || {}, asked = src.requested || r.url, g = guide(r, priv, asked, src.final, r.url), notes = [...(unread ? ['the site was not asked, because no page can answer this'] : out.data.notes || []), ...Object.values(g)], end = /\nURL: https?:\/\/[^\n]+$/.exec(res.text)?.[0] || '';
  return { ...out, status: 'not_found', exit: 1, data: { format: out.data.format, status: 'not_found', exit: 1, source: unread ? { requested: asked } : src, question: r.question, notes, parts: [], sections: unread ? [] : out.data.sections || [], nearest: [] }, text: `NOT FOUND: a page cannot say what changed since your last visit, and ${g.why}.${priv.file ? '' : ' The site was not asked.'}\n[${g.how}]${g.snapshot ? `\n[${g.snapshot}]` : ''}${end}` };
}
// several pages are read as before, each with its own line, and the hint stands once below them
async function guidedAll(urls, r, priv) {
  const { private: secluded_, project, ...given } = r, { fresh, ...rest } = given, ask = { ...(secluded_ && !priv.files ? { ...rest, cache: 'no' } : given), question: PLAIN }, { each } = priv, own = d => 'question' in d ? { ...d, question: r.question } : d;
  const res = await plainAll(urls, ask, { ...priv, ...(each ? { each: (o, at) => each({ ...o, data: own(o.data) }, at) } : {}) }), out = secluded_ ? quiet(res) : res; if (!out.data.pages) return out;
  const g = guide(r, priv), line = `[a page cannot say what changed since your last visit, and ${g.why}. ${g.how[0].toUpperCase() + g.how.slice(1)}. One page at a time]`;
  return { ...out, data: { ...own(out.data), pages: out.data.pages.map(p => p.status === 'not_found' ? { ...own(p), notes: [...(p.notes || []), ...Object.values(g)] } : own(p)) }, text: `${out.text}\n${line}`, ...(out.total ? { total: `${out.total}\n${line}` } : {}) };
}

export async function read(request, priv = {}, again = false) {
  let r = settle(request); const no = clash(r, priv); if (no) return named(priv, no); if (!r.project && isVisit(r)) return guided(r, priv); if (r.private) { if (priv.file || priv.cookie) return plainRead(bare(r), priv); const { fresh, ...own } = bare(r); return quiet(await plainRead({ ...own, cache: 'no' }, priv)); }
  if (!r.project) return plainRead('project' in r || 'private' in r ? bare(r) : r, priv);
  const name = r.project; r = filled(bare(r)); if (r.view === 'changes' && !r.question) { const { view, url, cache, fresh, ...rest } = r; if (fresh && cache === 'only') return named(priv, BOTH); return changes(url, { ...rest, project: name, ...(cache === 'only' ? { offline: true } : {}) }, priv); }
  if (isVisit(r)) return visit(r, name, priv);
  // a history that cannot be opened is no reason not to read. it is read as if in private, and that nothing was kept is said
  let space; try { space = spaceOf(name, true); } catch (e) { if (!(e instanceof Trouble)) throw e; const no = shut(r, name, e, priv); if (no) return no; const res = await plainRead(copyless(r), priv); return res.exit === 64 ? res : stamped(res, { project: name, kept: false, why: e.message }); }
  const had = r.cache === 'only' || r.follow || r.section || r.from ? null : holding(name, space, r), res = await plainRead({ ...r, space }, { ...priv, ...(had ? { kept: had } : {}) });
  // the project was taken away, and the place for its copies with it, while the page was being written there. that is no fault of the page
  if (!again && res.exit === 2 && /^the reader itself failed/.test(res.data.error || '') && !sameProject(name, space)) return read(request, priv, true);
  return rename(stamped(res, await remember(name, space, r, res)), space, name);
}
export async function readAll(urls, request, priv = {}) {
  const r = settle(request), no = clash(r, { ...priv, file: priv.files }); if (no) return named(priv, no); if (!r.project && isVisit(r)) return guidedAll(urls, r, priv); if (r.private) { if (priv.files) return plainAll(urls, bare(r), priv); const { fresh, ...own } = bare(r); return quiet(await plainAll(urls, { ...own, cache: 'no' }, priv)); } if (!r.project) return plainAll(urls, 'project' in r || 'private' in r ? bare(r) : r, priv);
  if (isVisit(r)) return usage(`what changed since your last visit is told of one page at a time: ${priv.plainNames ? 'ask it of one address, or use changes' : `${READ} changes ADDRESS --project ${NAME.test(r.project) ? r.project : 'NAME'}`}. Nothing was asked or kept`);
  const name = r.project, own = bare(r); let space; try { space = spaceOf(name, true); } catch (e) { if (!(e instanceof Trouble)) throw e; const no = shut(own, name, e, priv); if (no) return no; const res = await plainAll(urls, copyless(own), priv); return res.exit === 64 ? res : { ...res, data: { ...res.data, history: { project: name, kept: false, why: e.message } }, text: `${res.text}\n[project ${name}: nothing kept, ${e.message}]` }; } const { each } = priv;
  const out = await plainAll(urls, { ...own, space }, { ...priv, ...(each ? { each: (o, at) => each(rename(o, space, name), at) } : {}) }); if (!out.data.pages) return rename(out, space, name);
  const notes = []; for (const p of out.data.pages) { const note = await remember(name, space, own, { exit: p.exit, data: p }); if (note) p.history = note; notes.push(note); }
  const n = notes.filter(k => k?.kept).length, lost = notes.map((k, i) => k && !k.kept ? `${i + 1} ${k.why}` : '').filter(Boolean), said = `[project ${name}: ${n} of ${notes.length} pages kept${lost.length ? `, not ${lost.slice(0, 5).join(', ')}` : ''}]`; return rename({ ...out, data: { ...out.data, history: { project: name, kept: n, of: notes.length } }, text: `${out.text}\n${said}`, ...(out.total ? { total: `${out.total}\n${said}` } : {}) }, space, name);
}

// the site is asked now, unless offline says not to. what it says is kept, and compared with what it said before
export async function changes(url, given = {}, priv_ = {}) {
  const { project, offline, since, limit, ...rest } = given, r = filled(rest), how = wayOf(r), { visit: asked, ...priv } = priv_; if (typeof url !== 'string' || !url.trim()) return usage('changes needs an address'); let to; try { to = addressOf(url.trim()).url; } catch (e) { return usage(e.message); }
  const LATER = asked ? 'changes ADDRESS --offline' : '--offline', own = (out, more) => ending(asked ? visited(out, asked, project, !!offline, more) : out, priv);
  if (offline) return secluded() ? usage(clash({ project: 'x' })) : own(kept(to, { project, since, limit, how, ...asked?.size })); if (project === undefined) return usage('which project? Name it with project, on the command line --project NAME or WEB_READER_PROJECT');
  const odd = Object.keys(r).find(k => ![...WAY, 'timeout'].includes(k)), at = sinceOf(since); if (odd) return usage(`${/^[a-z]{1,20}$/i.test(odd) ? odd : 'one option'} does not go with changes`); if (!at) return usage('since takes a day like 2026-12-24, a time like 2026-12-24T10:00, or the number of a version'); if (limit !== undefined && (!/^\d+$/.test(String(limit)) || +limit < 200)) return usage('the limit of changes is a number of characters, 200 or more');
  const request = { url: to, view: 'text', fresh: true, ...r }, no = clash({ ...request, project }, priv); if (no) return named(priv, no); let before; try { before = using(project, {}, h => { const p = pageOf(h, to, how), s = p && pageState(h, p); return p && { ...p, last: (s.whole || s.newest).last }; }); } catch (e) { if (!(e instanceof Trouble)) throw e; return own(closed(project, `${e.message}. There is nothing to compare with, so the site was not asked`)); }
  const base = { project, offline: false, view: 'changes', url: to }, no_ = guarded(to); if (no_ && !before) { const why = `${no_}, and such a page is kept in no project. There is nothing to compare it with, so the site was not asked`; return own({ exit: 2, status: 'no_page', data: { format: 'web-reader/1', status: 'no_page', exit: 2, ...base, error: why }, text: `NO PAGE: ${why}.` }); }
  const res = await read({ ...request, project }, priv); if (res.exit === 64) return res; const k = res.data.history, about = { ...(res.data.source ? { source: res.data.source } : {}), ...(k ? { history: k } : {}) };
  if (res.exit === 2 || !k?.kept) { const why = res.exit === 2 ? res.data.error || res.text : `it was read, and not kept: ${k?.why || 'no reason given'}`, data = { ...base, ...(res.data.source ? { source: res.data.source } : {}), error: why, ...(k?.last_read ? { last_read: k.last_read } : {}) }; return own({ exit: 2, status: 'no_page', data: { format: 'web-reader/1', status: 'no_page', exit: 2, ...data }, text: `NO PAGE: ${why}\n[nothing new is known, so nothing was compared${k?.last_read ? `. Project ${project} has the page as read ${day(Date.parse(k.last_read))}. ${LATER} compares what is kept` : ''}]` }, about); }
  const same_ = res.debug?.steps?.some(s => /says that nothing has changed/.test(s)), old = res.data.source.from_copy, head = `[the site was asked now${old ? ' and gave no newer page' : same_ ? ', and says that nothing has changed' : ''}, project ${project}]\n`;
  let out; try { out = using(project, {}, h => { const page = pageOf(h, to, how); if (!page) return null; if (!k.whole) return { exit: 3, status: 'partial', data: { format: 'web-reader/1', status: 'partial', exit: 3, ...base, from: null, to: null, changed: [], added: [], removed: [], notes: [k.why_not_whole] }, text: `${page.title.replace(/^(?=\[)/, '\\')}\n${page.url}\n${head}[PARTIAL: not compared. What was read now is not the whole page: ${k.why_not_whole}. ${LATER} compares the whole reads before it]` };
    return moved(h, to, how, page, difference(h, page, { since: at, asked: true, head, before: before?.id === page.id ? before.last : 0, ...(limit ? { limit: +limit } : {}), ...asked?.size })); }); } catch (e) { if (!(e instanceof Trouble)) throw e; return own(closed(project, e.message), about); }
  if (!out) return own(closed(project, `the page was read, and somebody removed it from project ${project} meanwhile`), about); if (out.exit === 64) return ending(out, priv);
  return own({ ...out, debug: res.debug, data: { ...out.data, revalidated: same_ ? 'not_modified' : 'read_again' } }, about);
}
// code and tools have no dashes before their options. only the reader's own lines are written so, and never a word of the page
const ending = (out, priv) => priv.plainNames ? { ...out, text: out.text.replace(/^(?:\[|NO (?:PAGE|HISTORY)|NOT FOUND).*$/gm, l => l.replace(/--(offline|limit|max|more|find)\b/g, '$1')) } : out;
