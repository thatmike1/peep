// reading with a project: the same read as ever, and after it what was read is put into the history of the project that the call named. a call
// that names none goes straight through and leaves nothing here. a private one keeps no copy either, and no project goes with it
import { read as plainRead, readAll as plainAll, addressOf, copyOf } from '../reader.js';
import { saved } from '../get.js';
import { keyed } from '../tell.js';
import { day, difference, kept, moved, sinceOf, usage } from './look.js';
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

// a copy that lies in the project's place: the site may be asked with it whether it still holds. the history knows which copy belongs to this
// address, read in this way, and no other is taken
function holding(name, space, r) { try { const url = addressOf(r.url).url, names = using(name, {}, h => { const p = pageOf(h, url, wayOf(r)); return p ? h.all('SELECT copy FROM copy WHERE page = ? ORDER BY seen DESC', p.id).map(x => x.copy) : []; }) || []; if (!names.length) return null; const c = saved(url, { space, is: c => (c.etag || c.modified) && !c.nostore && names.includes(copyOf(url, c)) }); return c && !c.refused && !c.barred ? c : null; } catch { return null; } }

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
    return { project: name, kept: true, page: is === 'page' ? 'new' : is === 'same' ? 'unchanged' : ver.minor ? 'only counters or the order changed' : 'changed', version: ver.n, ref: ver.ref, whole: !!ver.whole, ...(ver.why ? { why_not_whole: ver.why } : {}), same_since: new Date(ver.first).toISOString(), ...(Object.keys(cites).length ? { cite: cites } : {}) };
  } catch (e) { return removed() || not(e instanceof Trouble ? e.message : `it could not be written (${String(e?.code || e?.name || 'unknown').slice(0, 40)})`); }
}
// is it still the project it was when the read began? one that cannot be opened has not been taken away
const sameProject = (name, space) => { try { return spaceOf(name) === space; } catch { return true; } };
// a place for copies whose project is gone holds what nobody can see or remove by name
const discard = space => rmSync(`${HOME}/spaces/${space}`, { recursive: true, force: true });
const linesOf = d => [...new Set((d.parts || []).flatMap(p => p.passages || []).flatMap(p => { const L = (p.lines || []).filter(l => l.id && /:\d+$/.test(l.id)), own = L.filter(l => l.role === 'answer'); return (own.length ? own : L).map(l => l.id); }))].slice(0, 12);
// the markup itself is kept only as long as an id of it may still be used. the words are in the history
function sweep(space) { const d = `${HOME}/spaces/${space}/pages`; if (!existsSync(d)) return; const old = Date.now() - 30 * DAY; for (const f of readdirSync(d)) try { if (statSync(`${d}/${f}`).mtimeMs < old) rmSync(`${d}/${f}`, { force: true }); } catch {} }

const lineOf = k => { if (!k) return ''; if (!k.kept) return `[project ${k.project}: not kept, ${k.why}${k.last_read ? `. It was last read ${day(Date.parse(k.last_read))}, and what recall gives from then may be out of date` : ''}]`; const C = [...new Set(Object.values(k.cite || {}))]; return `[project ${k.project}: ${k.page === 'new' ? 'kept' : k.page === 'unchanged' ? `version ${k.version}, the same since ${day(Date.parse(k.same_since))}` : `version ${k.version}, ${k.page}`}${k.whole ? '' : ', only a part of the page'}. ${C.length ? `cite ${C.slice(0, 3).join(' ')}` : `its passages are ${k.ref}:0 and on`}]`; };
// it stands under the answer, and above the address that ends it
const beneath = (text, said) => { const m = /\nURL: https?:\/\/[^\n]+$/.exec(text); return m ? `${text.slice(0, m.index)}\n${said}${m[0]}` : `${text}\n${said}`; };
const stamped = (res, note) => note ? { ...res, data: { ...res.data, history: note }, text: beneath(res.text.replace(/^(?=[ \t]*\[project )/gm, '\\'), lineOf(note)), history: lineOf(note) } : res;
const bare = ({ project, private: _, ...r }) => r;
const settle = r => { if (secluded() && r.private === undefined && r.project === undefined) return { ...r, private: true }; return r; };
const named = (priv, why) => usage(priv.plainNames ? why.replace(/--([a-z]+)/g, '$1') : why);

export async function read(request, priv = {}, again = false) {
  let r = settle(request); const no = clash(r, priv); if (no) return named(priv, no); if (r.private) { if (priv.file || priv.cookie) return plainRead(bare(r), priv); const { fresh, ...own } = bare(r), out = await plainRead({ ...own, cache: 'no' }, priv); return { ...out, data: out.data.error ? { ...out.data, error: quietly(out.data.error) } : out.data, text: quietly(out.text) }; }
  if (!r.project) return plainRead('project' in r || 'private' in r ? bare(r) : r, priv);
  const name = r.project; r = bare(r); if (r.view === 'changes') { const { view, url, cache, fresh, ...rest } = r; return changes(url, { ...rest, project: name, ...(cache === 'only' ? { offline: true } : {}) }, priv); }
  // a history that cannot be opened is no reason not to read. it is read as if in private, and that nothing was kept is said
  let space; try { space = spaceOf(name, true); } catch (e) { if (!(e instanceof Trouble)) throw e; const res = await plainRead({ ...r, cache: r.cache || 'no' }, priv); return res.exit === 64 ? res : stamped(res, { project: name, kept: false, why: e.message }); }
  const had = r.cache === 'only' || r.follow || r.section || r.from ? null : holding(name, space, r), res = await plainRead({ ...r, space }, { ...priv, ...(had ? { kept: had } : {}) });
  // the project was taken away, and the place for its copies with it, while the page was being written there. that is no fault of the page
  if (!again && res.exit === 2 && /^the reader itself failed/.test(res.data.error || '') && !sameProject(name, space)) return read(request, priv, true);
  return rename(stamped(res, await remember(name, space, r, res)), space, name);
}
export async function readAll(urls, request, priv = {}) {
  const r = settle(request), no = clash(r, { ...priv, file: priv.files }); if (no) return named(priv, no); if (r.private) return priv.files ? plainAll(urls, bare(r), priv) : plainAll(urls, { ...bare(r), cache: 'no' }, priv); if (!r.project) return plainAll(urls, 'project' in r || 'private' in r ? bare(r) : r, priv);
  const name = r.project, own = bare(r); let space; try { space = spaceOf(name, true); } catch (e) { if (!(e instanceof Trouble)) throw e; const res = await plainAll(urls, { ...own, cache: own.cache || 'no' }, priv); return res.exit === 64 ? res : { ...res, data: { ...res.data, history: { project: name, kept: false, why: e.message } }, text: `${res.text}\n[project ${name}: nothing kept, ${e.message}]` }; } const { each } = priv;
  const out = await plainAll(urls, { ...own, space }, { ...priv, ...(each ? { each: (o, at) => each(rename(o, space, name), at) } : {}) }); if (!out.data.pages) return rename(out, space, name);
  const notes = []; for (const p of out.data.pages) { const note = await remember(name, space, own, { exit: p.exit, data: p }); if (note) p.history = note; notes.push(note); }
  const n = notes.filter(k => k?.kept).length, lost = notes.map((k, i) => k && !k.kept ? `${i + 1} ${k.why}` : '').filter(Boolean), said = `[project ${name}: ${n} of ${notes.length} pages kept${lost.length ? `, not ${lost.slice(0, 5).join(', ')}` : ''}]`; return rename({ ...out, data: { ...out.data, history: { project: name, kept: n, of: notes.length } }, text: `${out.text}\n${said}`, ...(out.total ? { total: `${out.total}\n${said}` } : {}) }, space, name);
}

// the site is asked now, unless offline says not to. what it says is kept, and compared with what it said before
export async function changes(url, given = {}, priv = {}) {
  const { project, offline, since, limit, ...r } = given, how = wayOf(r); if (typeof url !== 'string' || !url.trim()) return usage('changes needs an address'); let to; try { to = addressOf(url.trim()).url; } catch (e) { return usage(e.message); }
  if (offline) return secluded() ? usage(clash({ project: 'x' })) : kept(to, { project, since, limit, how }); if (project === undefined) return usage('which project? Name it with project, on the command line --project NAME or WEB_READER_PROJECT');
  const odd = Object.keys(r).find(k => ![...WAY, 'timeout'].includes(k)), at = sinceOf(since); if (odd) return usage(`${/^[a-z]{1,20}$/i.test(odd) ? odd : 'one option'} does not go with changes`); if (!at) return usage('since takes a day like 2026-12-24, a time like 2026-12-24T10:00, or the number of a version'); if (limit !== undefined && (!/^\d+$/.test(String(limit)) || +limit < 200)) return usage('the limit of changes is a number of characters, 200 or more');
  const request = { url: to, view: 'text', fresh: true, ...r }, no = clash({ ...request, project }, priv); if (no) return named(priv, no); const before = (() => { try { return using(project, {}, h => { const p = pageOf(h, to, how), s = p && pageState(h, p); return p && { ...p, last: (s.whole || s.newest).last }; }); } catch { return null; } })();
  const res = await read({ ...request, project }, priv), base = { project, offline: false, view: 'changes', url: to }; if (res.exit === 64) return res; const k = res.data.history;
  if (res.exit === 2 || !k?.kept) { const why = res.exit === 2 ? res.data.error || res.text : `it was read, and not kept: ${k?.why || 'no reason given'}`, data = { ...base, ...(res.data.source ? { source: res.data.source } : {}), error: why, ...(k?.last_read ? { last_read: k.last_read } : {}) }; return { exit: 2, status: 'no_page', data: { format: 'web-reader/1', status: 'no_page', exit: 2, ...data }, text: `NO PAGE: ${why}\n[nothing new is known, so nothing was compared${k?.last_read ? `. Project ${project} has the page as read ${day(Date.parse(k.last_read))}. --offline compares what is kept` : ''}]` }; }
  const said = res.debug?.steps?.some(s => /says that nothing has changed/.test(s)), old = res.data.source.from_copy, head = `[the site was asked now${old ? ' and gave no newer page' : said ? ', and says that nothing has changed' : ''}, project ${project}]\n`;
  const out = using(project, {}, h => { const page = pageOf(h, to, how); if (!k.whole) return { exit: 3, status: 'partial', data: { format: 'web-reader/1', status: 'partial', exit: 3, ...base, from: null, to: null, changed: [], added: [], removed: [], notes: [k.why_not_whole] }, text: `${page.title.replace(/^(?=\[)/, '\\')}\n${page.url}\n${head}[PARTIAL: not compared. What was read now is not the whole page: ${k.why_not_whole}. --offline compares the whole reads before it]` };
    return moved(h, to, how, page, difference(h, page, { since: at, asked: true, head, before: before?.id === page.id ? before.last : 0, ...(limit ? { limit: +limit } : {}) })); });
  if (priv.plainNames) out.text = out.text.replace(/--(offline|limit)\b/g, '$1'); return { ...out, debug: res.debug, data: { ...out.data, revalidated: said ? 'not_modified' : 'read_again' } };
}
