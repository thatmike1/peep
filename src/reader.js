// one page read: a question or a view in, text and data out. the command line, the import and the stdio server all come through
// here, so they fetch, refuse and judge alike. nothing in this file prints or ends the process.
import { fromHtml, fromScripts, fromPlain, refusal, wantsLogin, shell, blank, spotOf, framesOf } from './page.js';
import { saved, save, plain, browser, sites, learn } from './get.js';
import { answer } from './answer.js';
import { siteOf, within, local } from './site.js';
import { stem } from './lex.js';
import { jsonOf, pageOf, pathOf, pick, fields, step, compact, plainOf, exact, isPlain } from './json.js';
import { select, selector } from './select.js';
import { formOf, isXml } from './formats.js';
import { about, leaves } from './about.js';
import { source as sourceOf, cleaned, slice } from './source.js';
import { recordsOf } from './rows.js';
import { snapshot, compare } from './changes.js';
import { parts, guard, parseId, section, outline, find, print, records, evidence, placeOf, placeAt, clean, linksOf, mediaOf } from './view.js';

// does the question ask for an address, and which links of the printed passages are meant: those whose words it uses, else all of them
const asksLink = q => /(?<!\p{L})(?:url|urls|link|links|href|web ?address|web ?page|web ?site|download\p{L}*|odkaz\p{L}*|stáhn\p{L}*|stáhnout)(?!\p{L})/iu.test(q) || /^\W*(?:where|kde|kam)(?!\p{L})/iu.test(q);
function linksFor(L, units, q) {
  const at = new Set(units.flatMap(u => u.passages.flatMap(p => p.lines.map(l => l.id)))), mine = L.map((l, i) => ({ l, i })).filter(({ l }) => at.has(l.at) && l.label && l.kind !== 'none'), words = new Set((q.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).filter(w => w.length > 2).map(stem)), hits = x => (x.l.label.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).filter(w => words.has(stem(w))).length, most = Math.max(0, ...mine.map(hits));
  return (most ? mine.filter(x => hits(x) === most) : mine).slice(0, 4);
}
export const FORMAT = 'web-reader/1', EXIT = { answered: 0, ok: 0, not_found: 1, no_page: 2, partial: 3, uncertain: 3, usage: 64 };
export const VIEWS = ['text', 'markdown', 'outline', 'find', 'section', 'links', 'media', 'fields', 'field', 'meta', 'records', 'source', 'cleaned', 'changes'], OPTIONS = ['url', 'question', 'view', 'rest', 'find', 'field', 'meta', 'max', 'keep', 'remove', 'section', 'from', 'limit', 'follow', 'more', 'fresh', 'browser', 'wait', 'scroll', 'lang', 'timeout', 'cache', 'space'];
class Wrong extends Error {}
const wrong = why => { throw new Wrong(why); };
const tidyAll = x => typeof x === 'string' ? clean(x) : Array.isArray(x) ? x.map(tidyAll) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, tidyAll(v)])) : x;
const result = (status, source, more, text, exit = EXIT[status]) => ({ exit, status, data: tidyAll({ format: FORMAT, status, exit, ...(source ? { source } : {}), ...more }), text: clean(text.trimEnd()) });
export const usage = why => result('usage', null, { error: why }, why);
// a fault in the reader must never look like "not found"
export const fault = (e, source) => { const why = `the reader itself failed (${String(e?.message || e).slice(0, 160)}). This says nothing about the page.`; return result('no_page', source, { error: why }, 'NO PAGE: ' + why); };

export const noFile = why => result('no_page', null, { error: why }, 'NO PAGE: ' + why + '.');

// somebody's signed-in session, written into the address
const SESSION = /[;?&#](?:(?:j|php|asp(?:\.net)?_?)?sess(?:ion)?(?:[_-]?(?:id|key|token))?|sid|cookies?|(?:access|auth|id|refresh|bearer|session)[_-]?token|jwt|cftoken|cfid)=./i;
export function addressOf(given) {
  let u; try { u = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(given) ? given : 'https://' + given); if (!/^https?:$/.test(u.protocol)) throw 0; } catch { wrong(`not a web address: ${given}`); }
  if (u.username || u.password) wrong('the address carries a user name or password, and this reader sends none');
  if (SESSION.test(u.pathname + u.search + u.hash)) wrong('the address carries a session or access token, and this reader sends none');
  return { url: /^https?:\/\//i.test(given) ? given : 'https://' + given, host: u.host };
}
// the place an address names after its #. an app's own route, or words to highlight, are no place on the page
const placeIn = url => { const h = new URL(url).hash.slice(1).replace(/:~:.*/, ''); return /^(?:top$|[/!]|$)/i.test(h) || /[=&]/.test(h) ? '' : h; };
// what was asked for, checked before anything is fetched
function check(req, file) {
  const r = { ...req }; for (const k of Object.keys(r)) { if (!OPTIONS.includes(k)) wrong(`unknown option ${k}`); if (r[k] === undefined || r[k] === null || r[k] === false) delete r[k]; }
  for (const k of ['url', 'question', 'view', 'find', 'field', 'meta', 'keep', 'remove', 'section', 'from', 'follow', 'browser', 'lang', 'cache', 'space']) if (k in r && typeof r[k] !== 'string') wrong(`${k} has to be a text`);
  for (const k of ['rest', 'more', 'fresh']) if (k in r && r[k] !== true) wrong(`${k} is either true or left out`);
  if (file) r.url = file.url; if (!r.url?.trim()) wrong('an address is needed'); r.url = r.url.trim(); r.question = (r.question || '').trim();
  if ('find' in r) r.view ||= 'find'; if ('field' in r) r.view ||= 'field'; if ('meta' in r) r.view ||= 'meta'; if ('section' in r && !r.question) r.view ||= 'section'; if (r.question && 'section' in r && r.view === 'section') delete r.view; if (!r.view && !r.question && (r.rest || r.from || r.keep || r.remove)) r.view = 'text';
  if (r.view && !VIEWS.includes(r.view)) wrong(`there is no view ${r.view}: it is one of ${VIEWS.join(', ')}`);
  const named = ['find', 'field', 'meta'].find(k => k in r && r.view !== k) || ''; if (named) wrong(`one view at a time: --${r.view} or --${named}`); if (r.view && 'section' in r && !/^(?:section|text|markdown)$/.test(r.view)) wrong(`one view at a time: --${r.view} or --section`);
  if (!r.question && !r.view && !r.follow) wrong('a question or a view is needed');
  if (r.question && r.view) wrong(`a view of the page takes no question: leave out --${r.view} or the question`);
  if (r.question && 'limit' in r) wrong('--limit goes with a view of the page, not with a question');
  if (!r.question && r.more) wrong('--more goes with a question. a view goes on with --from');
  if (r.rest && (r.question || !/^(?:text|markdown|links|media)$/.test(r.view) || 'section' in r)) wrong(r.question ? '--rest goes with a view, not with a question' : `--rest goes with --text, --markdown, --links or --media, --${'section' in r ? 'section' : r.view} looks everywhere`);
  if (r.view === 'find' && !r.find?.trim()) wrong('--find needs the words to look for');
  if (r.view === 'field' && !(r.path = pathOf(r.field || ''))) wrong('--field needs the path of a field, like plans[1].price, plans[].price for all of them, or a["odd name"]. --fields lists them');
  if (r.view === 'meta' && !(r.path = pathOf(r.meta?.trim() || '.'))) wrong('--meta needs nothing, or the path of one value, like author, meta["og:title"] or data[0].offers.price. --meta alone lists them');
  if (/^(?:meta|source)$/.test(r.view) && (r.keep || r.remove)) wrong(`--${r.view} is about the whole page, so it does not go with --keep or --remove${r.view === 'source' ? '. --cleaned does' : ''}`);
  if ('max' in r) { if (!r.question) wrong('--max goes with a question. a view takes --limit'); if (!/^\d+$/.test(String(r.max)) || +r.max < 100) wrong('--max needs a number of characters, 100 or more'); r.max = +r.max; }
  for (const k of ['keep', 'remove']) if (k in r && !(r.chosen = { ...r.chosen, [k]: selector(r[k]) })[k]) wrong(`--${k} takes simple selectors like main, .note, #fees tr, "a[rel=next]" or "ul > li", with commas between them, and not "${r[k].slice(0, 80)}"`);
  if (r.chosen && r.follow) wrong('--follow opens another page, and --keep and --remove are about this one');
  if (r.view === 'section' && !('section' in r)) wrong('--section needs an id like k3f9z:12, as --outline and --find print them');
  if ('limit' in r) { if (!/^\d+$/.test(String(r.limit)) || +r.limit < 200) wrong('--limit needs a number of characters, 200 or more'); r.limit = +r.limit; } else r.limit = Infinity;
  r.at = {}; for (const f of ['section', 'from', 'follow']) if (f in r) { const p = parseId(r[f]); const list = f === 'from' && r.view === 'links' ? 'L' : f === 'from' && r.view === 'media' ? 'M' : '', kind = f === 'follow' ? 'L' : list; const mine = p?.link ? 'L' : p?.media ? 'M' : ''; if (list && p?.copy && mine !== list) wrong(`--from goes on in --${r.view} with an id like k3f9z:${list}5, as the cut list named it`); if (!p?.copy || mine !== kind) wrong(f === 'follow' ? '--follow needs the id of a link like k3f9z:L5, as --links prints them' : `--${f} needs an id like k3f9z:12, as --outline and --find print them`); r.at[f] = p; }
  if (/^(?:source|cleaned)$/.test(r.view) && r.at.from?.at) wrong(`--from goes on in --${r.view} with an id like k3f9z:0+20000, as the cut text named it`);
  if (r.question && r.at.from) wrong('--from goes with a view of the page, not with a question');
  if (r.at.section && r.at.from && r.at.section.copy !== r.at.from.copy) wrong('the two ids are from different copies of the page');
  if (r.follow && (r.at.section || r.at.from)) wrong('--follow opens another page, and ids of this one do not go with it');
  manner(r, file);
  if (file) { if (r.follow) wrong('--follow opens another page, and with --file nothing is fetched'); if (r.fresh) wrong('--fresh fetches again, and with --file nothing is fetched'); r.named = r.at.section || r.at.from || null; return { ...r, url: file.url, host: file.via === 'stdin' ? 'standard input' : 'the file' }; }
  if (r.fresh && (r.at.section || r.at.from)) wrong('an id belongs to a saved copy, so it does not go with --fresh. look the place up again');
  r.named = r.at.section || r.at.from || null; Object.assign(r, addressOf(r.url)); if (r.question) r.hash = placeIn(r.url); return r;
}

// how the page is to be got, all of it settled before the first request. r.how holds what sets this copy apart from others of the
// same address: a page in czech is no answer about the one in english, nor one without its script about the one with it
function manner(r, file) {
  const own = ['browser', 'wait', 'scroll', 'lang', 'timeout', 'cache', 'space'].filter(k => k in r); if (file && own.length) wrong(`--${own[0]} is about reading from the web, and with --file nothing is fetched`);
  if ('browser' in r && !/^(?:never|auto|always)$/.test(r.browser)) wrong('--browser is never, auto or always');
  if ('wait' in r) { const w = String(r.wait).trim(), m = /^(\d+(?:\.\d+)?)\s*(ms|s)$/i.exec(w); if (!w || /^\d+(?:\.\d+)?$/.test(w)) wrong('--wait needs ready, a time like 2s or 500ms, or a selector like "#prices tr"'); r.wait = m ? Math.round(+m[1] * (/^s$/i.test(m[2]) ? 1000 : 1)) : w; if (m && r.wait > 60000) wrong('--wait goes up to 60s'); if (!m && w !== 'ready' && (w.length > 300 || /[{};]/.test(w))) wrong('--wait needs ready, a time like 2s or 500ms, or a selector like "#prices tr"'); }
  if ('scroll' in r) { if (!/^\d+$/.test(String(r.scroll)) || +r.scroll < 1 || +r.scroll > 100) wrong('--scroll needs the number of screens to go down, 1 to 100'); r.scroll = +r.scroll; }
  if ('lang' in r) { r.lang = r.lang.trim(); if (!/^[a-z]{2,3}(?:-[a-z\d]{2,8})*(?:\s*,\s*[a-z]{2,3}(?:-[a-z\d]{2,8})*){0,4}$/i.test(r.lang)) wrong('--lang needs a language like cs or en-GB, or several with commas, the best one first'); r.lang = r.lang.split(/\s*,\s*/).map((l, i) => i ? `${l};q=${(1 - i * .1).toFixed(1)}` : l).join(','); }
  if ('timeout' in r) { if (!/^\d+(?:\.\d+)?$/.test(String(r.timeout)) || +r.timeout < 1 || +r.timeout > 300) wrong('--timeout needs a number of seconds for the whole call, 1 to 300'); r.timeout = +r.timeout; }
  if ('cache' in r && !/^(?:no|only)$/.test(r.cache)) wrong('--cache is no (read and keep no copy) or only (fetch nothing). --clear removes copies');
  if ('space' in r && !/^[a-z\d][\w-]{0,39}$/i.test(r.space)) wrong('--space needs a short name of letters, digits, - and _');
  const looks = ['wait', 'scroll'].filter(k => k in r); if (looks.length && r.browser === 'never') wrong(`--${looks[0]} needs the browser, and --browser never rules it out`); if (looks.length) r.browser = 'always';
  if (typeof r.wait === 'number' && r.timeout && r.wait >= r.timeout * 1000) wrong('--wait is as long as the whole call may take, see --timeout');
  if (r.browser === 'always' && /^(?:fields?)$/.test(r.view)) wrong(`--${r.view} reads json as the server sent it, so the browser has no part in it`);
  if (r.fresh && r.cache) wrong(r.cache === 'only' ? '--fresh fetches again, and --cache only fetches nothing' : '--cache no reads no copy anyway, so --fresh adds nothing'); if (r.cache === 'no' && (r.at.section || r.at.from || r.follow)) wrong('an id belongs to a saved copy, and --cache no uses none');
  if (r.cache === 'only' && r.timeout) wrong('--timeout is about fetching, and --cache only fetches nothing');
  // what a page says now is only known by asking it now
  if (r.view === 'changes') { if (file) wrong('--changes compares an address with what it said before, and a file has no before'); if (r.cache === 'no') wrong('--changes keeps two copies on this machine, and --cache no keeps none'); if (r.keep || r.remove || r.limit < Infinity) wrong(`--changes is about the whole main part, so it does not go with --${r.keep ? 'keep' : r.remove ? 'remove' : 'limit'}`); if (r.cache !== 'only') r.fresh = true; }
  if (r.browser === 'auto') delete r.browser; r.how = ['browser', 'wait', 'scroll', 'lang'].filter(k => k in r).map(k => k + '=' + r[k]).join('\n');
}
// how a copy is found and kept. the plain case names nothing, and the calls stay the bare ones
const where = r => r.space || r.how ? [{ ...(r.space ? { space: r.space } : {}), ...(r.how ? { how: r.how } : {}) }] : [], place = r => r.space ? [{ space: r.space }] : [];
const PASSING = new Set([0, 404, 410, 500, 502, 504]), refused = r => ({ status: r.page.status, type: 'text', via: r.page.via, refused: r.no, ...(r.page.blocked ? { blocked: r.page.blocked } : {}), body: '' });
const RANK = { 0: 3, 3: 2, 1: 1 }, rank = r => r.no ? 0 : RANK[r.ans.exit];
// what was chosen of a page is a copy of its own, so no id of the one leads into the other
export const copyOf = (url, p, r) => Bun.hash((/^file:/.test(url) ? 'file' : url) + '\n' + (p.body || '') + (r?.chosen ? '\n' + JSON.stringify(r.chosen) : '')).toString(36).slice(0, 5);
const lastOf = url => { if (/stdin$/.test(url) && /^file:/.test(url)) return 'data'; const u = new URL(url), n = u.pathname.split('/').filter(Boolean).at(-1); try { return n ? decodeURIComponent(n) : u.host; } catch { return n; } };
// the browser shows data in a page of its own, with the text in one <pre>
const viewed = p => { const m = p.via === 'browser' && /^\s*(?:<!doctype html>)?<html[^>]*><head>[^]{0,600}?<\/head><body[^>]*><pre[^>]*>([^]*?)<\/pre>(?:<div class="json-formatter-container">[^]{0,200}?<\/div>)?\s*<\/body><\/html>\s*$/i.exec(p.body || ''); return m ? m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&') : null; };
function parse(p, url) { const data = /^(?:pdf|docx|epub)$/.test(p.type) ? null : jsonOf(viewed(p) ?? p.body), made = /^(?:docx|epub)$/.test(p.type), form = made ? { form: p.type, html: p.body, cut: p.broken ? 'inside its markup' : '' } : data || p.type === 'pdf' || p.via === 'browser' ? null : formOf(p.body || ''); const d = form ? { ...fromHtml(form.html), form: form.form } : data ? { ...fromHtml(pageOf(data.root, lastOf(p.url || url))), title: lastOf(p.url || url), json: data.root } : p.type === 'html' ? fromHtml(p.body || '') : fromPlain(p.body || '', p.type === 'pdf'); if (data) d.named = true; if ((p.type !== 'html' || form) && !d.title) { d.title = lastOf(p.url || url); d.named = true; } d.blocks.forEach((b, i) => { b.id = i; }); if (form?.cut) d.cut = form.cut; if (data?.cut) { d.cut = 'inside its data'; const z = d.blocks.at(-1); for (const b of d.blocks) if (b === z || z.table && b.table === z.table) b.torn = true; } d.page = [...d.blocks]; d.data = fromScripts(d.scripts); d.site = /^file:/.test(url) ? '' : stem(siteOf(url).split('.')[0]); d.size = d.blocks.reduce((a, b) => a + (b.edge || b.hidden ? 0 : b.text.length), 0); return d; }
// the copy an id was printed from, and no other
function copyNamed(url, id, r) { const o = { any: true, ...(r?.space ? { space: r.space } : {}) }, c = saved(url, { ...o, is: c => copyOf(url, c, r) === id.copy }) || saved(url, o); if (!c || c.refused || copyOf(url, c, r) !== id.copy) wrong(`copy ${id.copy} of this page is not here any more${c && !c.refused ? ', a newer one took its place, or it was printed with another --keep or --remove' : ''}. look the place up again with --outline, --find or --links`); return c; }

// a question asked of one place: the section with that id, or the one a link points into
function aim(doc, r, page) {
  // a redirect may name a place of its own, and then that one counts
  const hash = page.place || r.hash, at = r.at.section ? r.at.section.at : hash ? spotOf(doc.page, hash) : null; if (at === null) return {}; if (!doc.page[at]) return r.at.section ? wrong(`there is no ${r.section}: this copy ends at ${r.at.section.copy}:${doc.page.length - 1}`) : { lost: true };
  return { scope: !r.at.section ? placeAt(doc.page, at) : section(doc.page, at) };
}
// the frames of a page as the server sent it are documents of their own, and nothing of them has been read
function framed(page, url) {
  if (page.via === 'browser' || page.type !== 'html') return []; const file = /^file:/.test(url), base = page.url || url;
  return framesOf(page.body || '').flatMap(f => { if (f.inside) return [{ address: '', why: file ? 'stands in the markup as text' : 'needs the browser' }]; if (file) return [{ address: /^https?:/.test(f.src) ? f.src.replace(/[?#].*/, '') : f.src.slice(0, 80), why: 'is not in the file' }]; let to; try { to = new URL(f.src, base); } catch { return []; } return /^https?:$/.test(to.protocol) ? [{ address: to.origin + to.pathname, why: within(base, to) ? 'was not opened' : 'outside the site' }] : []; });
}
// the page for one request. priv.cookie: read with what the user handed over for this one address, and keep nothing of it
async function visit(r, priv) {
  const { url, host, question } = r, secret = priv.cookie;
  // a login form counts when the page says nothing beside it. that is a matter of the page alone, not of the question
  // whether it was served at all, and whether its script still has to run, is a matter of the whole page. what was chosen comes after
  const husk = (page, doc) => (doc = doc.all || doc).json || doc.form ? 0 : shell(page, doc), chosen = (page, all) => { if (page.type !== 'html' || all.json || all.form) wrong(`--${r.chosen.keep ? 'keep' : 'remove'} chooses elements of an html page, and this one is ${all.json ? 'json' : all.form || page.type}`); const s = select(page.body || '', r.chosen), doc = parse({ ...page, body: s.html }, url); if (all.cut) doc.cut = all.cut; else delete doc.cut; if (all.cut && s.tail && doc.blocks.length) doc.blocks.at(-1).torn = true; doc.scripts = []; doc.data = []; return Object.assign(doc, { all, base: all.base, count: s.count }); };
  let shot = null; const attempt = page => { if (page.shot) { const { shot: got, pictures, ...rest } = page; shot = { ...got, pictures }; page = rest; } let doc = parse(page, url); let no = refusal(page, doc); const gate = no || doc.json || doc.form ? '' : wantsLogin(page, doc); if (r.chosen && !no) doc = chosen(page, doc); if (/^fields?$/.test(r.view) && !doc.json && !no && (page.via === 'browser' || priv.file || !shell(page, doc))) wrong(`--${r.view} reads json, and this page is ${page.type}${page.type === 'html' ? '. --meta reads what html says about itself, its data blocks too' : ''}`); if (gate === 'only') no = secret ? 'still asks for a login: it did not take what the login file holds' : 'asks for a login';
    return { page, doc, no, gate, ans: no ? null : question ? answer(doc, question, { ...aim(doc, r, page), more: r.more, all: priv.all, cap: priv.cap, max: r.max }) : { exit: r.view !== 'source' && page.via !== 'browser' && !page.unrendered && husk(page, doc) === 2 ? 1 : 0 } }; };
  const trail = [], kb = p => `${((p.body || '').length / 1e3).toFixed(1)} kB`, step = s => { trail.push(s); }, until = priv.until || (r.timeout ? Date.now() + r.timeout * 1000 : 0), rest = () => until ? Math.max(1, until - Date.now()) : 0, spent = () => until && Date.now() >= until - 20;
  // what goes along with a request, and nothing at all in the plain case
  const terms = () => { const o = { ...(until ? { limit: rest() } : {}), ...(r.lang ? { lang: r.lang } : {}) }; return Object.keys(o).length ? [o] : []; }, sight = () => { const o = { ...terms()[0], ...(r.wait !== undefined ? { wait: r.wait } : {}), ...(r.scroll ? { scroll: r.scroll } : {}), ...(r.browser === 'always' ? { forced: true } : {}), ...(priv.shot ? { shot: priv.shot } : {}) }; return Object.keys(o).length ? [o] : []; };
  const over = () => ({ status: 0, error: `was not asked, the ${r.timeout || Math.round((priv.span || 0) / 1000)} s for the whole call were used up`, body: '', via: 'none', passing: true });
  const fetchIt = async () => { if (spent()) { step('no time left for a request'); return over(); } const p = await plain(url, ...terms()); step(p.error ? `plain request: ${p.error}` : `plain request: ${p.status}, ${p.type}, ${kb(p)}`); return p; }, showIt = async () => { if (spent()) { step('no time left for the browser'); return over(); } const p = await browser(url, ...sight()); step(p.error ? `browser: ${p.error}` : `browser: ${p.status}, ${kb(p)}${p.unready ? ', ' + p.unready : ''}${p.scrolled ? `, ${p.scrolled} screens down` : ''}`); return p; };
  if (secret) { const c = saved(url); if (c?.refused && !/login/.test(c.refused)) return { ...attempt(c), asked: false, at: c.at }; const got = await plain(url, { cookie: secret, ...terms()[0] }), res = attempt(got); if (!res.no && husk(res.page, res.doc) === 2 && !(question && res.ans.exit === 0)) res.no = 'is empty until its script runs, and a page read with a login is not opened in the browser'; return { ...res, asked: true, trail, at: Date.now() }; }
  // a file is read as it is. a page that would need its script stays as empty as it came
  if (priv.file) { if (r.named && copyOf(url, priv.file, r) !== r.named.copy) wrong(`copy ${r.named.copy} is not what the file holds now. look the place up again with --outline or --find`); const res = attempt(priv.file); const bare = !/^(?:source|meta)$/.test(r.view) && !res.no && husk(res.page, res.doc) === 2 && !(question && res.ans.exit === 0); if (bare && blank(res.doc.all || res.doc)) res.no = 'is empty until its script runs, and a file is read without running anything'; else if (bare && !question) res.ans.exit = 0; return { ...res, asked: true, at: Date.now(), still: bare }; }
  let copy = r.named ? copyNamed(url, r.named, r) : r.cache === 'no' ? saved(url, { only: true }) : r.cache === 'only' ? saved(url, { any: true, ...where(r)[0] }) : saved(url, ...where(r)); if (copy) step(copy.refused ? 'a refusal from the last 15 minutes holds' : `a saved copy, ${Math.round((Date.now() - copy.at) / 1000)} s old`);
  if (r.cache === 'only' && !copy) { step('no copy'); return { ...attempt({ status: 0, error: `has no saved copy${r.space ? ` in the space ${r.space}` : ''}${r.how ? ' that was read this way' : ''}, and --cache only fetches nothing`, body: '', via: 'none' }), asked: true, trail, at: Date.now() }; }
  // trouble on this machine is not the page's answer. older copies kept it as if it were
  if (copy?.refused && /is not installed|could not convert|^timed out/.test(copy.refused)) copy = null;
  let res = copy && attempt(copy), asked = false;
  // a page kept without its script having run is tried again, and is not fetched again for that
  const again = r.browser !== 'never' && !r.named && !r.fresh && r.cache !== 'only' && copy && !res.no && (copy.unrendered && res.ans.exit !== 0 || question && res.ans.exit === 1 && !r.browser && !r.chosen && framed(res.page, url).some(f => f.why !== 'outside the site')), late = copy?.unready && !r.named && r.cache !== 'only';
  // a server that said no is not asked twice. a file with nothing in it said nothing
  if (again || late || !res || (r.fresh && (!res.no || /^sent /.test(res.no)))) {
    const known = r.browser || r.cache === 'no' ? '' : sites(...place(r))[host];
    if (r.browser === 'always') { asked = true; step('the browser was asked for'); res = attempt(await showIt()); }
    else if (!again) { asked = true; if (known === 'browser' && !/^(?:fields?|source)$/.test(r.view)) step('pages of this host came out empty before without their script, so the browser goes first'); res = known === 'browser' && !/^(?:fields?|source)$/.test(r.view) ? null : attempt(await fetchIt()); }
    // a frame of the same site may hold what the page itself does not say. the browser reads both
    const inner = res && !res.no && question && res.ans.exit === 1 && !r.browser && !r.chosen ? framed(res.page, url).some(f => f.why !== 'outside the site') : false;
    // the browser is for a page that was served and is empty until its script runs. a refusal ends here
    const empty = res && !res.no && r.browser !== 'always' ? husk(res.page, res.doc) : 0; if (empty) step(empty === 2 ? 'it is empty until its script runs' : 'it says little without its script');
    if (r.browser === 'never') { if (empty === 2 && res.ans.exit !== 0) { step('the browser was ruled out'); res = attempt({ ...res.page, unrendered: 'the browser was ruled out with --browser never' }); } }
    else if (inner && !(empty && res.ans.exit !== 0)) { step('it has a frame of its own site, and the page around it does not answer'); const b = attempt(await showIt()); if (!b.no && !b.page.error) res = b; }
    else if (!res || (empty && res.ans.exit !== 0)) {
      const b = attempt(await showIt());
      if (r.cache !== 'no' && !b.no && !b.page.error && (!res || b.doc.size > res.doc.size * 1.5)) learn(host, 'browser', ...place(r));
      if (!res) res = b;
      else if (!b.no && rank(b) >= rank(res)) res = b;
      else if (b.no && !b.page.error && res.ans.exit === 1) res = b;
      // the browser on this machine failed, and that says nothing about the page. what the server sent is still there to be read
      else if (empty === 2 && b.page.error && !blank(res.doc.all || res.doc) && (question ? res.ans.exit === 3 : true)) res = attempt({ ...res.page, unrendered: b.page.error });
      else if (empty === 2 && res.ans.exit !== 0) res = { ...b, no: b.no || 'is empty until its script runs' };
    }
    // copies are kept, and so is a refusal, so that the next question does not knock again. trouble on the way is not a refusal
    // the source of a page that is built by its script is only half of what a question needs, so the copy says that it was not run
    if (!res.no) { if (r.cache !== 'no') save(url, r.view === 'source' && res.page.via !== 'browser' && !res.page.unrendered && husk(res.page, res.doc) ? { ...res.page, unrendered: 'only its source was asked for' } : res.page, ...where(r)); } else if (!res.page.passing && !PASSING.has(res.page.status)) save(url, refused(res));
  }
  if (res.page.unrendered && !res.no && r.view !== 'source') { if (question && res.ans.exit === 1) res = { ...res, no: `is empty until its script runs, and the script could not be run here (${String(res.page.unrendered).slice(0, 120)})` }; else res = { ...res, still: res.page.unrendered }; }
  return { ...res, asked, trail, shot, at: asked || !res.page.at ? Date.now() : res.page.at };
}

// a link of a saved copy: where it leads, and whether the reader may go there on the strength of that link alone
function follow(r) {
  const page = copyNamed(r.url, r.at.follow, { space: r.space }), doc = parse(page, r.url), L = linksOf(doc, page.url || r.url), l = L[r.at.follow.at]; if (!l) wrong(`there is no link ${r.follow}: this copy has ${L.length ? 'links up to ' + r.at.follow.copy + ':L' + (L.length - 1) : 'no links'}`);
  if (l.kind === 'none') wrong(`link ${r.follow} leads to ${l.address.slice(0, 200) || 'nothing'}, which is not a page`);
  if (l.kind === 'other_site') wrong(`link ${r.follow} leads to ${siteOf(l.address) === siteOf(page.url || r.url) ? 'an unencrypted address or another port' : 'another site'}: ${l.address}. The reader goes there only when you give it that address yourself`);
  return { ...l, doc, from: r.follow };
}

// hints name the options as the caller writes them: --more on a command line, more in a call
const sayFor = priv => priv.plainNames ? s => s.replace(/--([a-z]+)/g, '$1') : s => s;
export async function read(request, priv = {}) {
  let source = null; const say = sayFor(priv); try { return await run(check(request, priv.file)); } catch (e) { return e instanceof Wrong ? usage(e.message) : fault(priv.cookie ? 'something went wrong while reading with a login' : e, source); }

  async function run(r, via = null) {
    if (priv.publicOnly && local(r.url)) wrong('that is an address on this machine or its network, which this server was not started for');
    if (r.follow) {
      const l = follow(r), step = { link: l.from, label: l.label, page: r.url }, next = { ...r, follow: undefined, at: {}, named: null };
      // a link within the page opens that place of the same copy
      if (l.kind === 'here') { if (r.question || r.view) return run({ ...next, hash: r.question ? placeIn(l.address) : '', named: { copy: r.at.follow.copy } }, step); if (l.target < 0) return run({ ...next, view: 'text', named: { copy: r.at.follow.copy } }, step); return run({ ...next, view: 'section', section: `${r.at.follow.copy}:${l.target}`, named: { copy: r.at.follow.copy }, at: { section: { copy: r.at.follow.copy, at: l.target, skip: 0 } } }, step); }
      const to = addressOf(l.address); return run({ ...next, ...to, ...(r.view ? {} : { hash: placeIn(to.url) }), ...(r.question || r.view ? {} : { view: 'text', land: true }) }, step);
    }
    if (priv.cookie && /^(?:source|cleaned)$/.test(r.view)) wrong(`--${r.view} prints markup, and a page read with a login may hold keys in it. --text and a question read such a page`);
    const { url, host, question } = r, got = await visit(r, priv), of_ = got.no || got.page.unread_frames ? [] : framed(got.page, url), page = of_.length ? { ...got.page, unread_frames: of_.slice(0, 6), still_frames: true } : got.page, { doc, no: verdict, gate, asked, at, still, trail } = got; let { ans } = got;
    // a copy that is not kept has no ids, and a login leaves none
    const login = !!priv.cookie, secret = login || r.cache === 'no', B = doc.page, name = copyOf(url, page, r), id = i => secret ? null : name + ':' + i, final = page.url || url;
    let no = verdict; if (!no && !question && ans.exit === 1 && !(r.view === 'meta' && priv.file)) no = 'is empty until its script runs'; if (!(r.view === 'meta' && about(page, doc.all || doc, final, () => true).given) && !no && (!question || ans.exit === 1) && !B.length && !doc.json && !doc.count && r.view !== 'source') no = 'came out empty, without any text';
    const asks = Object.fromEntries(['browser', 'wait', 'scroll', 'lang', 'timeout', 'cache', 'space'].filter(k => r[k] !== undefined).map(k => [k, r[k]])), tongue = r.lang && !no && /<html\b[^>]*\slang\s*=\s*["']?([\w-]+)/i.exec((page.body || '').slice(0, 4000))?.[1] || '', asking = Object.keys(asks).length ? asks : null;
    source = { requested: url, final, title: no || doc.named ? '' : doc.title || '', ...(no || page.type === 'html' && !priv.file && !doc.named ? {} : { file: priv.file?.via === 'stdin' ? '' : lastOf(final) }), description: no ? '' : doc.desc || '', type: doc.json ? 'json' : doc.form || page.type || '', http: priv.file ? null : page.status || null, via: page.via || '', fetched: new Date(at).toISOString(), age_seconds: Math.max(0, Math.round((Date.now() - at) / 1000)), from_copy: !asked, copy: no || secret ? null : name, ...(via ? { followed: via } : {}), ...(doc.count ? { chosen: { ...(r.keep ? { keep: r.keep } : {}), ...(r.remove ? { remove: r.remove } : {}), ...doc.count } } : {}), ...(login ? { login_file: true } : {}), ...(asking ? { asked_for: asking } : {}), ...(tongue ? { language: tongue } : {}), ...(page.frames ? { frames_read: page.frames } : {}), ...(page.unread_frames ? { frames_unread: page.unread_frames } : {}), ...(page.scrolled ? { screens_scrolled: page.scrolled } : {}), ...(page.rows_kept ? { rows_kept: page.rows_kept } : {}), ...(page.sparse ? { rows_unread: page.sparse } : {}), ...(page.later ? { due_later_seconds: page.later } : {}), ...(page.held ? { form_not_sent: true } : {}) };
    const debug = { via: page.via, saved: !asked, status: page.status, size: doc.size, blocks: doc.blocks.length, data: doc.data.length, blocked: page.blocked, bytes: { body: (page.body || '').length, ...(page.bytes ? { transferred: page.bytes } : {}) }, ...(trail?.length ? { steps: trail } : {}), cuts: { page: '25 MB', pdf: '60 MB', answer: r.max || (r.more ? 14000 : 3400), ...(r.limit < Infinity ? { view: r.limit } : {}) }, ...(asking ? { asked_for: asking } : {}), ...(ans?.debug || {}) }, done = (...a) => ({ ...result(...a), ...(login ? {} : { debug }) });
    // the browser stays on the page's site. a page that is empty because of that was not read
    const whole = doc.all || doc, outside = page.blocked?.slice(0, 3).join(', '), elsewhere = outside && (no || ans.exit === 1 || (!question && whole.size < 700)) ? ` Its content comes from ${outside}, outside the site, and was not requested.` : '';
    const noPage = why => done('no_page', source, { error: why }, 'NO PAGE: ' + why);
    // the page came, and what was asked for is data that it does not hold
    if (/^fields?$/.test(r.view) && !doc.json && !verdict) wrong(`--${r.view} reads json, and this page is ${page.type}. --meta reads what html says about itself, its data blocks too`);
    if (no) return noPage(`${host} ${priv.file ? no.replace(/^sent (?=an? )/, 'is ') : no}.${!asked && !/no such/.test(no) ? ' Not asked again, this is the reply from a few minutes ago.' : ''}${elsewhere}`);
    if (elsewhere && whole.size < 700 && !page.unread_frames) return noPage(`${host} came out nearly empty.${elsewhere}`);
    // a form beside public text: what it guards may hold the answer, so its absence here proves nothing
    if (question && gate === 'beside' && ans.exit === 1) return noPage(`${host} asks for a login. The part of the page that everybody sees does not answer this, ${say('--text')} shows it.`);
    const unread = page.unread_frames || [], frames = unread.length && !(page.still_frames && question && ans.exit === 0) ? `${unread.length > 1 ? unread.length + ' frames' : 'a frame'} in this page could not be read (${unread.slice(0, 3).map(f => `${f.address ? f.address.replace(/^https?:\/\//, '').slice(0, 80) + ' ' : ''}${f.why}`).join(', ')})` : '', spoken_ = r.lang ? `asked for in ${r.lang.split(/[,;]/)[0]}${tongue ? tongue.toLowerCase().split('-')[0] === r.lang.toLowerCase().split(/[-,;]/)[0] ? '' : `, and the page says it is in ${tongue}` : ', and the page does not say in which language it is'}` : '';
    // on a page that was not opened in the browser a frame is told of, and it only counts where something was asked and not found
    const some = page.sparse && (page.sparse.of ? `a list in this page has ${page.sparse.of} rows, and ${page.sparse.shown} of them were read` : 'a list in this page shows only the rows in sight') + (page.scrolled ? '' : ' (--scroll reads more)'), later = page.later ? `this page had something set for ${page.later} s later, and it was not waited for (--wait ${Math.ceil(page.later + 1)}s)` : page.waiting ? `${page.waiting > 1 ? page.waiting + ' requests' : 'a request'} of this page had not come back yet (--wait ready)` : page.held ? 'this page sends a form off by itself to go on, and that was not done' : '';
    const missing = !!(page.unready || page.beyond || page.closed || page.sparse || page.still_frames !== true && unread.some(f => f.why !== 'outside the site')), unsure = missing || unread.length > 0 || !!later;
    const partly = page.unready ? page.unready + ', so part of the page may be missing' : page.beyond ? `the page goes on after ${page.scrolled} screens (--scroll reads more)` : some ? some : frames ? frames : page.closed ? `${page.closed > 1 ? page.closed + ' parts' : 'a part'} of this page ${page.closed > 1 ? 'are' : 'is'} closed to readers and could not be read` : still ? priv.file ? 'the script of this page may add more. a file is read without running it' : `the script of this page may add more, and it could not be run here (${String(still).slice(0, 120)})`   : outside ? `part of this page comes from ${outside}, outside the site, and was not requested` : '', gap = partly && missing ? partly : frames || later || partly, scan = page.unread?.length ? `this file also holds ${page.unread.join(' and ')}, and those are not read` : page.scans?.length ? `page${page.scans.length > 1 ? 's' : ''} ${page.scans.slice(0, 12).join(', ')}${page.scans.length > 12 ? ' …' : ''} of this PDF ${page.scans.length > 1 ? 'are pictures' : 'is a picture'} without text, a scan perhaps, and could not be read` : page.bare?.length ? `page${page.bare.length > 1 ? 's' : ''} ${page.bare.slice(0, 12).join(', ')}${page.bare.length > 12 ? ' …' : ''} of this PDF gave${page.bare.length > 1 ? '' : ''} no text. ${page.bare.length > 1 ? 'they' : 'it'} may be blank or a scan, and pdfimages, which could tell, is not installed` : '', torn = [doc.cut ? `the page breaks off ${doc.cut}, so something may be missing at its end` : '', scan].filter(Boolean).join('; '), sums = doc.lossy ? `${doc.lossy} formula${doc.lossy > 1 ? 's are' : ' is'} set in a way that one line of text cannot show in full` : '', drawn = page.pictures ? page.pictures > 1 ? `${page.pictures} pictures in this file have no description, and what they show is not read` : 'a picture in this file has no description, and what it shows is not read' : '', odd = !doc.form && page.type !== 'html' && page.type !== 'pdf' && !doc.json && isXml(page.body || '') ? 'this is XML of a kind the reader does not know, printed as it is' : '', guarded = gate === 'beside' ? 'this page also has a login form. what is behind it was not read' : '';

    // a selector that fits nothing has chosen nothing, and the rest of the page is not read in its place
    const words = [r.keep && `--keep ${r.keep}`, r.remove && `--remove ${r.remove}`].filter(Boolean).join(' '), idle = doc.count?.removed === 0 ? `nothing matches --remove ${r.remove}, so nothing was taken out` : '';
    if (doc.count?.kept === 0) { const open = torn || (still && !priv.file || unsure ? gap : ''); return done(open ? 'partial' : 'not_found', source, { ...(question ? { question, parts: [] } : { view: r.view, next: null }), notes: [gap, torn].filter(Boolean) }, say(`${open ? `[PARTIAL: ${open}]\n` : ''}NOT FOUND: nothing on "${doc.title || host}" matches --keep ${r.keep}. The rest of the page was not read`)); }
    const scoped = [idle, doc.count && (r.keep || !idle) ? `only ${r.keep ? `what matches --keep ${r.keep}` : 'the rest of the page'} was read${r.remove && !idle ? `, without what matches --remove ${r.remove}` : ''}` : ''].filter(Boolean).map(say);
    if (question) {
      // the answer may stand on a page that is only a picture
      if (scan && ans.exit === 1) ans = { ...ans, exit: 3, status: 'partial', text: `[PARTIAL: ${page.unread ? 'the text does not answer, and part of the file could not be read' : 'the pages with text do not answer, and not every page has text'}]\n` + ans.text };
      if (unsure && ans.exit === 1) ans = { ...ans, exit: 3, status: 'partial', text: `[PARTIAL: what was read does not answer, and not all of the page was: ${gap}]\n` + ans.text };
      // what the caller asked to wait for did not come. what stands there meanwhile may be the old state of it
      if (page.unready && ans.exit === 0) ans = { ...ans, exit: 3, status: 'uncertain', text: ans.text + `\n[UNCERTAIN: ${page.unready}, so this may not be what the page says in the end]`, units: ans.units.map(u => ({ ...u, state: u.state === 'none' ? 'none' : 'partial', why: [...(u.why || []), page.unready] })) };
      const miss = ans.status === 'not_found' || !ans.units.some(u => u.passages.length), heads = miss ? outline(B, B.map((b, i) => i).filter(i => !B[i].edge && B[i].level < 4)).slice(0, 20).map(h => ({ id: id(h.at), text: h.text })) : null, L = linksOf(doc, final);
      // when it is not the whole answer, how to look at the page around it. a complete answer is left as the page has it
      // after a miss: where the page comes closest, one place of each section
      const near = !miss ? [] : [...new Map((ans.near || []).map(i => [B[i].home ?? -1, i])).values()].slice(0, 3).map(i => ({ id: id(i), path: placeOf(B, i, id, final).path, text: B[i].text.length > 200 ? B[i].text.slice(0, B[i].text.lastIndexOf(' ', 200)) + ' …' : B[i].text }));
      const spot = !secret && ans.exit === 3 && [...ans.units].sort((a, b) => (a.state === 'full') - (b.state === 'full')).flatMap(u => u.passages).find(p => p.id !== undefined), aside = r.space ? say(' --space ') + r.space : '', look = spot ? say('; around it: --section ') + id(spot.id) + aside + ']' : miss && B.length ? `\n[${near.length && !secret ? `nearest, though none of it answers: ${near.map(n => `${say('--section')} ${n.id}${aside}${n.path.length ? ` (${n.path.at(-1).slice(0, 60)})` : ''}`).join(', ')}; or ` : 'to look yourself: '}${say('--outline, --find "words"')}]` : '', own = ans.exit === 3 ? ans.text.replace(/\n\[[^\n]*\]$/, say) : ans.text;
      const told = ans.text.startsWith('[PARTIAL: what was read'), notes = [told && !elsewhere && !still ? '' : elsewhere || still || missing ? page.unready && ans.text.includes('so this may not be what') ? '' : partly : ans.exit ? frames || later : '', ans.exit ? guarded : '', ans.exit ? torn : '', ans.exit ? drawn : '', ans.exit ? odd : '', ...(ans.exit ? scoped : idle ? [scoped[0]] : [])].filter(Boolean), beside = ans.exit ? [spoken_].filter(Boolean) : [partly, guarded, torn, odd, spoken_].filter(n => n && !notes.includes(n));
      // "where can i download it" is answered by where the link leads. the words of the page alone would not tell
      const led = miss || !asksLink(question) ? [] : linksFor(L, ans.units, question).map(({ l, i }) => `${l.label} → ${l.address}${secret ? '' : ` (${id('L' + i)})`}`);
      return done(ans.status, source, { question, notes: [partly, guarded, torn, drawn, odd, spoken_, ...scoped].filter(Boolean), ...(ans.scope ? { scope: ans.scope } : {}), parts: evidence(ans.units, B, id, final, L.map((l, i) => ({ ...l, id: id('L' + i) }))), ...(heads ? { sections: heads, nearest: near } : {}) }, (spot ? own.replace(/\]$/, '') : own) + look + (notes.length ? `\n[${notes.join('; ')}]` : '') + (led.length ? `\n[link${led.length > 1 ? 's' : ''}: ${led.join('; ')}]` : '') + (beside.length ? `\n[note: ${beside.join('; ')}]` : ''), ans.exit);
    }

    // a picture or a print of the page, for the one who asked for it on the command line. it says nothing of any question
    if (priv.shot) {
      const { data, error, ...size } = got.shot || {}, kind = priv.shot === 'pdf' ? 'pdf' : 'picture', short = [torn, partly && (missing || still) ? partly : '', later, size.cut ? `it holds ${size.cut}` : ''].filter(Boolean), notes = [...short, ...(partly && !(missing || still) ? [partly] : []), size.pictures ? `${size.pictures} picture${size.pictures > 1 ? 's' : ''} of the page ${size.pictures > 1 ? 'were' : 'was'} not loaded, and the places are empty` : '', guarded, spoken_].filter(Boolean);
      if (!data) return noPage(`${host} was read, but no ${kind} of it could be made${error ? ': ' + error : ''}.`); const what = kind === 'pdf' ? `${size.pages} page${size.pages === 1 ? '' : 's'}, laid out for paper` : `${size.width} × ${size.height} pixels${priv.shot === 'view' && size.of > size.height ? `, the top of a page ${size.of} high` : ''}`;
      return { ...done(short.length ? 'partial' : 'ok', source, { view: priv.shot === 'pdf' ? 'pdf' : priv.shot === 'full' ? 'full_page' : 'screenshot', ...(kind === 'pdf' ? { pages: size.pages } : { width: size.width, height: size.height, page_height: size.of }), notes }, `${doc.title ? guard(doc.title) + '\n' : ''}${final}\n${kind === 'pdf' ? 'pdf' : 'png'}, ${what}${notes.map((x, i) => `\n[${i < short.length ? 'PARTIAL' : 'note'}: ${x}]`).join('')}`), file: data };
    }
    // the page itself
    if (r.land && (page.place || r.hash)) { const spot = spotOf(B, page.place || r.hash); if (spot >= 0) { r.at = { section: { copy: name, at: spot, skip: 0 } }; r.view = 'section'; r.section = id(spot); } }
    const { limit } = r, md = r.view === 'markdown', part = r.at.section, what = part ? 'section' : r.view, { isMain, left, size } = parts(B), every = B.map((b, i) => i), from = r.at.from?.at ?? 0, skip = r.at.from?.skip || 0;
    for (const f of ['section', 'from']) if (r.at[f] && !(/^(?:links|media|fields?|meta)$/.test(what) ? true : B[r.at[f].at])) wrong(`there is no ${r[f]}: this copy ends at ${id(B.length - 1)}`);
    const days = s => s < 90 ? s + ' s' : s < 5400 ? Math.round(s / 60) + ' min' : s < 172800 ? Math.round(s / 3600) + ' h' : Math.round(s / 86400) + ' days', title = guard(doc.title || host);
    const when = `${secret ? '' : `copy ${name}, `}${priv.file ? 'read' : 'fetched'} ${source.fetched.slice(0, 16).replace('T', ' ')} UTC${priv.file ? ' from this machine, nothing fetched' : asked ? login ? ' with a login file, not kept' : secret ? ', not kept' : '' : `, ${days(source.age_seconds)} ago`}`, head = `${title}\n${final}\n[${when}]\n\n`;
    const matter = `---\ntitle: ${JSON.stringify(title)}\nurl: ${JSON.stringify(final)}\n${doc.desc ? `description: ${JSON.stringify(doc.desc)}\n` : ''}fetched: ${source.fetched}\n${secret ? '' : `copy: ${name}\n`}---\n\n`;
    const nf = n => n.toLocaleString('en-US'), quote = s => /^[\w.:+-]+$/.test(s) ? s : `'${s.replace(/'/g, `'\\''`)}'`, mark = priv.all ? ['--json'] : [];
    const picks = ['keep', 'remove', 'space'].flatMap(k => r[k] ? ['--' + k, quote(r[k])] : []);
    // the call that goes on from a cut
    const onward = (n, opts) => { const to = id(n.at) + (n.skip ? '+' + n.skip : ''); return { to, call: say([...opts, ...picks, '--from', to, ...(limit < Infinity ? ['--limit', limit] : [])].join(' ')) }; };
    const finish = (exit, more, text) => { const open = torn || (still && !priv.file || missing ? partly : ''); if (open && exit === 1) text = `[PARTIAL: ${open}]\n${text}`; const lead = open && exit === 1; if (open) exit = 3; return done(exit === 1 ? 'not_found' : exit ? 'partial' : 'ok', source, { view: what === 'text' && r.rest ? 'rest' : what === 'text' ? 'page' : what === 'markdown' ? r.rest ? 'rest' : 'page' : what, notes: [partly, guarded, torn, sums, drawn, odd, spoken_, ...scoped].filter(Boolean), ...more }, text + [open && !lead ? 'PARTIAL: ' + open : '', open === partly ? '' : partly, guarded, sums, drawn, odd, spoken_, ...scoped].filter(Boolean).map(n => `\n[${n}]`).join('')); };

    // the page against what it said when it was last looked at this way
    if (what === 'changes') {
      if (login) wrong('--changes keeps two copies on this machine, and a page read with a login is not kept'); const o = { space: r.space, how: r.how }, now = { at, title: doc.title || '', lines: B.filter(b => isMain(b) && !b.hidden && b.text.trim()).map(b => [b.kind === 'h' ? '#' : b.path.join(' > '), b.text]) }, day = t => new Date(t).toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
      // half a page would look like a page that lost its other half. without a new read the two that are kept are compared, whatever the last try was like
      const offline = r.cache === 'only', open = torn || (still || missing ? partly : ''), half = 'the last read of this page was not whole, so it is not one of the two'; if (open && !offline) return finish(3, { from: null, to: null, added: [], removed: [] }, `${head}Not compared: what was read is not the whole page.`);
      const { old, last, same } = snapshot(url, offline ? null : now, o); if (!last) return finish(1, { from: null, to: null, added: [], removed: [] }, `NOT FOUND: no snapshot of this page is kept${r.space ? ` in the space ${r.space}` : ''}. --changes without --cache only takes one`);
      if (!old) return done('partial', source, { view: 'changes', notes: [], from: null, to: new Date(last.at).toISOString(), added: [], removed: [] }, `${title}\n${final}\n\n[PARTIAL: ${same ? `the same as the first snapshot, from ${day(last.at)}` : `the first snapshot of this page is kept, ${day(last.at)}`}. There is nothing older to compare it with]`);
      const { lines: d, rough } = compare(old.lines, last.lines), also = [open && offline ? half : '', rough ? 'PARTIAL: a long stretch of the two is too different to be lined up, so lines of it may stand here as gone and as new' : ''].filter(Boolean), n = d.filter(x => x.sign === '-').length, m = d.filter(x => x.sign === '+').length; let text = '', place = null; for (const x of d) { if (x.place !== '#' && x.place !== place) { text += `\n# ${guard(x.place || title)}`; place = x.place; } text += `\n${x.sign} ${x.place === '#' ? '# ' : ''}${guard(x.text).replace(/\n/g, '\n  ')}`; }
      return done(rough ? 'partial' : 'ok', source, { view: 'changes', notes: also, from: new Date(old.at).toISOString(), to: new Date(last.at).toISOString(), changed_since_last: r.cache === 'only' ? null : !same, removed: d.filter(x => x.sign === '-').map(({ place, text }) => ({ path: place === '#' ? null : place, text })), added: d.filter(x => x.sign === '+').map(({ place, text }) => ({ path: place === '#' ? null : place, text })) }, `${title}\n${final}\n[${same && r.cache !== 'only' ? `no change since ${day(last.at)}. The change before that` : 'what changed'}, from ${day(old.at)} to ${day(last.at)}: ${n} line${n === 1 ? '' : 's'} gone, ${m} new]\n${text}${also.map(x => `\n[${x}]`).join('')}`);
    }
    // the source, or what is left of it without scripts, styles and forms. it is text here, whatever it would do in a browser
    if (/^(?:source|cleaned)$/.test(what)) {
      if (what === 'cleaned' && (page.type !== 'html' || doc.json)) wrong(`--cleaned is about html, and this page is ${doc.json ? 'json' : page.type}. --text prints it`); if (/^(?:docx|epub)$/.test(page.type)) wrong(`the source of a ${page.type} file is no text. --text or --markdown prints what is in it`); if (page.type === 'pdf') wrong('the source of a PDF is no text. --text prints what it says');
      const body = page.body || '', all = what === 'source' ? sourceOf(body, page.type === 'html') : cleaned(r.chosen ? select(body, r.chosen).html : body); if (skip && skip >= all.text.length) wrong(`${r.from} starts past the end of it`); if (!all.text.trim()) return finish(1, { markup: '', next: null }, 'NOT FOUND: there is nothing left to print');
      const room = limit < Infinity ? limit : 20000, got = slice(all.text, skip, room), next = got.next && onward({ at: 0, skip: got.next }, ['--' + what, ...mark]), veils = what === 'cleaned' ? doc.page.filter(b => b.hidden).length : 0, notes = [what === 'source' && page.via === 'browser' ? 'this is the page as the browser built it, not what the server sent' : '', all.secrets ? `${nf(all.secrets)} value${all.secrets > 1 ? 's' : ''} that could open a session ${all.secrets > 1 ? 'are' : 'is'} left out` : '', veils ? `${veils > 1 ? `${nf(veils)} passages are` : 'a passage is'} hidden on the page. what a tag hides is marked hidden here, what a style sheet hides is not` : ''].filter(Boolean);
      const res = finish(next ? 3 : 0, { markup: got.text, from: skip, of: all.text.length, next: next?.to || null }, `${title}\n${final}\n[${when}; ${what === 'source' ? 'the source as text' : 'the markup without scripts, styles and forms, as text'}, characters ${nf(skip)} to ${nf(skip + got.text.length)} of ${nf(all.text.length)}]\n\n` + guard(got.text) + (next ? `\n[PARTIAL: ${nf(all.text.length - got.next)} characters more, ${next.call}]` : '') + notes.map(n => `\n[${n}]`).join('')); return { ...res, data: { ...res.data, notes: [...res.data.notes, ...notes] } };
    }
    if (/^(?:text|markdown|section)$/.test(what)) {
      const inside = part ? section(B, part.at) : every, only = r.rest, veiled = part && B[part.at].hidden;
      if (r.at.from && !inside.includes(from)) wrong(`${r.from} is not in the section of ${r.section}`);
      const list = inside.filter(i => i >= from && (part ? veiled || !B[i].hidden : only ? !isMain(B[i]) : isMain(B[i]))), start = list[0] === from ? skip : 0;
      if (skip && start && skip >= (B[from].lay || B[from].text).length) wrong(`${r.from} starts past the end of that passage`);
      if (!list.length) return finish(1, { blocks: [], next: null }, `NOT FOUND: ${only ? 'this page has nothing beside its main part' : r.at.from ? 'nothing of that comes after ' + r.from : doc.count && B.some(b => b.hidden) ? `what was chosen is hidden on the page, ${say('--rest')} prints it` : doc.count ? 'what was chosen has no text' : 'this page has no text'}${from || only || !doc.data.length ? '' : '. its scripts hold data that a question can reach'}`);
      const L = linksOf(doc, final), anchors = md && !secret ? new Map() : null; if (anchors) for (const l of L) if (l.at >= 0) anchors.set(l.at, [...(anchors.get(l.at) || []), l]); const got = print(B, list, { md, limit, skip: start, links: anchors }), own = records(B, list, id, isMain, { skip: start, next: got.next }), blocks = secret ? own : own.map(b => { const at = +b.id.split(':')[1], l = L.map((x, i) => x.at === at ? id('L' + i) : '').filter(Boolean); return l.length ? { ...b, links: l } : b; });
      const opts = [...(part ? ['--section', r.section] : []), ...(only ? ['--rest'] : []), ...(md ? ['--markdown'] : priv.all ? mark : part ? [] : ['--text'])], cut = got.next, next = cut && onward(cut, opts);
      const adrift = md ? L.filter(l => l.unplaced).length : 0, over = part ? null : { characters: only ? size : left, page_data: doc.data.length, ...(adrift ? { links: adrift } : {}) }, unseen = part && !veiled ? inside.filter(i => B[i].hidden).length : 0;
      const notes = next ? [`PARTIAL: cut at ${nf(limit)} characters, it goes on with ${next.call}`] : [over?.characters ? `left out: ${nf(over.characters)} characters ${say(only ? 'of the main part (--text)' : 'of menus, forms and the like (--rest)')}` : '', unseen ? `${unseen} hidden passages of this section are not printed (${say('--rest')})` : '', adrift ? `${adrift} link${adrift > 1 ? 's' : ''} could not be placed on the words ${adrift > 1 ? 'they have' : 'it has'} (${say('--links')})` : '', over?.page_data && !only ? 'data inside its scripts is not printed, a question can reach it' : ''].filter(Boolean);
      return finish(next ? 3 : 0, { ...(part ? placeOf(B, part.at, id, final) : {}), blocks, ...(over ? { left_out: over } : unseen ? { left_out: { hidden_passages: unseen } } : {}), next: next?.to || null }, (md ? matter : head) + got.text + (notes.length ? `\n\n[${notes.join('; ')}]` : ''));
    }
    // a list of places: as many whole lines as fit
    const tag = x => x.hidden ? '[hidden] ' : isMain(x) ? '' : '[rest] ', shown = x => isMain(x) ? {} : { part: 'rest', ...(x.hidden ? { hidden: true, hidden_by: x.hidden } : {}) }, spot = i => i < 0 ? null : placeOf(B, i, id, final), pre = i => secret ? '' : id(i) + '  ';
    const listing = (key, all, show, shape, more, opts, none, room = limit) => {
      if (!all.length) return finish(1, { ...more, [key]: [], next: null }, `NOT FOUND: ${none}`);
      const rows = all.filter(x => x.at >= from), fit = []; let used = 0; for (const x of rows) { const n = show(x).length + 1; if (fit.length && used + n > room) break; used += n; fit.push(x); }
      if (!rows.length) return finish(1, { ...more, [key]: [], next: null }, `NOT FOUND: nothing after ${r.from}`);
      const more_ = rows[fit.length], next = more_ && (secret ? { to: null, call: login ? 'nothing: a page read with a login is not kept' : 'nothing: --cache no keeps no copy to go on in' } : onward({ at: more_.at }, opts)), ends = next ? `\n[PARTIAL: ${nf(rows.length - fit.length)} more, ${next.call}]` : '';
      return finish(next ? 3 : 0, { ...more, [key]: fit.map(shape), next: next?.to || null }, head + fit.map(show).join('\n') + ends);
    };
    if (what === 'outline') return listing('headings', outline(B, every.filter(i => !B[i].hidden)), h => `${pre(h.at)}${tag(B[h.at])}${'#'.repeat(h.level)} ${h.text} (${nf(h.chars)})`, h => ({ id: id(h.at), level: h.level, text: h.text, characters: h.chars, address: spot(h.at).address, ...shown(B[h.at]) }), {}, ['--outline', ...mark], `"${title}" has no headings. ${say('--text')} prints it whole`);
    if (what === 'find') {
      const hits = find(B, every, r.find), total = hits.reduce((a, h) => a + h.count, 0), squash = s => s.replace(/\s+/g, ' ').toLowerCase(), raw = !hits.length && squash(page.body || '').includes(squash(r.find.trim()));
      return listing('matches', hits, h => { const p = spot(h.at).path.at(-1); return `${pre(h.at)}${tag(B[h.at])}${p && B[h.at].kind !== 'h' ? '# ' + p + ' | ' : ''}${h.text}${h.through ? ` (runs on to ${id(h.through)})` : ''}${h.count > 1 ? ` (${h.count} times)` : ''}`; }, h => ({ id: id(h.at), ...(h.through ? { through: id(h.through) } : {}), count: h.count, text: h.text, ...spot(h.at), ...shown(B[h.at]) }), { find: r.find, count: total, in_source: raw || !!hits.length }, ['--find', quote(r.find), ...mark], `"${r.find}" is not in the text of "${title}".${raw ? ' It does stand in the source of the page, in its markup, an attribute or a script.' : ''}`, limit < Infinity ? limit : 6000);
    }
    if (what === 'records') {
      const all = recordsOf(B, doc.form === 'feed'), show = x => { const g = B[x.at], h = g.path?.at(-1), where = [h, x.group.caption, x.part].filter(Boolean).join(' | '); return `${x.first ? `# ${where || title}\n` : ''}${pre(x.at)}${tag(g)}${x.fields.map(f => `${f.name ? f.name + ': ' : ''}${f.value || '(empty)'}`).join(' | ').replace(/\n/g, ' ')}`; }; let last = ''; for (const x of all) { const k = JSON.stringify([x.group, x.part, B[x.at].path, B[x.at].table || B[x.at].list || 0]); x.first = k !== last; last = k; }
      return listing('records', all, show, x => ({ id: id(x.at), kind: { table: 'row', terms: 'terms', list: 'list' }[x.group.kind], ...spot(x.at), ...(x.group.caption ? { caption: x.group.caption } : {}), ...(x.part ? { part_of: x.part } : {}), fields: x.fields.map(f => ({ name: f.name, value: f.value, ...(f.value ? {} : { empty: true }) })), ...shown(B[x.at]) }), {}, ['--records', ...mark], `"${title}" has no table, no list of terms and no list of names with values`, limit < Infinity ? limit : 12000); }
    if (what === 'fields') { const n = x => x.size === undefined ? '' : ` of ${nf(x.size)}${x.count > 1 ? ' in all' : ''}`;
      return listing('fields', fields(doc.json).map((x, at) => ({ ...x, at })), x => `${x.path}  ${x.types.join(' or ')}${n(x)}${x.of > x.count ? `, in ${nf(x.count)} of ${nf(x.of)}` : x.count > 1 ? `, ${nf(x.count)} times` : ''}${x.example !== null && x.example !== undefined ? `, like ${x.example.length > 60 ? x.example.slice(0, 60) + ' …' : x.example}` : ''}`, ({ at, example, ...x }) => ({ ...x, ...(example !== null ? { example: example.length > 200 ? example.slice(0, 200) + ' …' : example } : {}) }), {}, ['--fields', ...mark], '', limit < Infinity ? limit : 12000); }
    if (what === 'field' || what === 'meta') {
      const own = what === 'meta' ? about(page, doc, final, isMain, r.path) : null, root = own ? own.root : doc.json, asked_ = own ? r.meta?.trim() || '' : r.field, plainAll = own && !r.path.length;
      const { found, missing } = plainAll ? { found: leaves(root), missing: [] } : pick(root, r.path), one = !plainAll && found.length === 1 && !isPlain(found[0].n) && found[0].n.e.length ? found[0] : null, room = limit < Infinity ? limit : 12000, list = (one ? one.n.e.map(([k, n]) => ({ path: step(one.path, k), n })) : found).map((x, at) => ({ path: x.path || '.', n: x.n, at }));
      const gap = missing[0], at_ = gap && (gap.at || 'the top'), why = !gap ? `${asked_ || title} is an empty list` : gap.type === 'array' ? /\]$/.test(gap.path) && /^\[\d+\]$/.test(gap.path.slice(gap.at.length)) ? `${at_} has ${nf(gap.size)} entries, so there is no ${gap.path}` : `${at_} is a list of ${nf(gap.size)}. ${gap.at}[0] is its first entry and ${gap.at}[] means all of them` : gap.type === 'object' ? `there is no ${gap.path}. ${at_} has ${gap.names.length ? gap.names.slice(0, 40).join(', ') + (gap.names.length > 40 ? ` and ${gap.names.length - 40} more` : '') : 'no fields'}` : `${at_} is a ${gap.type}, with nothing inside it`;
      const leaf = r.path.at(-1)?.key, others = !found.length && typeof leaf === 'string' ? fields(root).filter(f => f.path !== '.' && pathOf(f.path)?.at(-1)?.key === leaf).map(f => f.path) : [], left = found.length ? missing.map(m => m.path) : [], long = x => compact(x.n).length > room, value = x => long(x) ? compact(x.n).slice(0, room) + ' …' : compact(x.n), big = list.some(long);
      const res = listing('values', list, x => `${x.path}: ${value(x)}`, x => ({ path: x.path, type: x.n.t, ...(long(x) ? { cut: true, raw: value(x) } : { value: plainOf(x.n), ...(exact(x.n) ? {} : { raw: compact(x.n) }) }) }), { ...(own ? { meta: asked_ || null } : { field: r.field }), count: list.length, ...(one ? { of: { path: one.path || '.', type: one.n.t } } : {}), omitted: left }, [own ? '--meta' : '--field', ...(asked_ ? [quote(asked_)] : []), ...mark], why + (others.length ? `. A field of that name is at ${others.slice(0, 5).join(', ')}` : ''), room);
      const said = own ? own.notes(found.length > 0, list.map(x => compact(x.n)).join(' ')) : [], tail = [left.length ? `left out in ${nf(left.length)} of ${nf(left.length + found.length)} places: ${left.slice(0, 8).join(', ')}${left.length > 8 ? ' …' : ''}` : '', big ? `PARTIAL: a value is longer than ${nf(room)} characters. name a field inside it, or raise ${say('--limit')}` : '', ...said].filter(Boolean); if (!tail.length) return res; if (said.length) res.data.notes = [...res.data.notes, ...said];
      // an unreadable block may be the one that says it
      if (own?.broken && res.exit === 1) return { ...res, exit: 3, status: 'partial', data: { ...res.data, exit: 3, status: 'partial' }, text: '[PARTIAL: a data block of this page could not be read]\n' + res.text + tail.map(t => `\n[${t}]`).join('') };
      const text = res.text + tail.map(t => `\n[${t}]`).join(''); return big && !res.exit ? { ...res, exit: 3, status: 'partial', text, data: { ...res.data, exit: 3, status: 'partial' } } : { ...res, text }; }
    // links and pictures have numbers of their own
    const isLink = what === 'links', all = (isLink ? linksOf(doc, final) : mediaOf(doc, final)).map((x, i) => ({ ...x, n: i })), mine = all.filter(x => r.rest ? !isMain(x) : isMain(x)), others = all.length - mine.length, letter = isLink ? 'L' : 'M', ref = n => secret ? null : `${name}:${letter}${n}`;
    // the same link again right after itself, or further down, is one line
    const seen = new Map(), rows = []; for (const x of mine) { const k = isLink ? x.address + '\n' + x.label : 'm' + x.n; if (seen.has(k)) { seen.get(k).again++; continue; } x.again = 0; seen.set(k, x); rows.push(x); }
    const mean = { page: '', here: '[on this page] ', other_site: '[other site] ', none: '[not a page] ' }, lineOf = isLink ? x => `${secret ? '' : ref(x.n) + '  '}${x.hidden ? '[hidden] ' : ''}${mean[x.kind]}${x.label || '(no text)'} → ${x.address}${x.again ? ` (${x.again + 1} times)` : ''}` : x => `${secret ? '' : ref(x.n) + '  '}${x.hidden ? '[hidden] ' : ''}${x.kind}${x.text ? ` "${x.text}"` : x.text === '' ? ' (decorative)' : ' (no description)'}${x.caption ? `, caption "${x.caption}"` : ''} → ${x.address || x.files?.[0]?.address || '(no address)'}${x.variants?.length ? ` | ${x.variants.map(v => v.size + ' ' + v.address).join(', ')}` : ''}${x.files?.length > (x.address ? 0 : 1) ? ` | ${x.files.map(f => f.address).join(', ')}` : ''}${x.poster ? ` | poster ${x.poster}` : ''}${x.tracks?.length ? ` | ${x.tracks.map(t => `${t.kind} ${t.language || t.label} ${t.address}`).join(', ')}` : ''}`;
    const shape = x => { const { at: b, n, edge, main, hidden, home, again, href, src, target, pos, cell, ...own } = x; return { id: ref(n), ...own, ...(isLink && target >= 0 ? { target: id(target) } : {}), ...(again ? { times: again + 1 } : {}), block: b >= 0 ? id(b) : null, section: home === undefined ? spot(b)?.section ?? null : home >= 0 ? id(home) : null, ...shown(x) }; };
    const start = r.at.from ? rows.filter(x => x.n >= from) : rows, sized = start.map(x => ({ ...x, at0: x.at })), room = limit < Infinity ? limit : 12000, fit = []; let used = 0; for (const x of sized) { const n = lineOf(x).length + 1; if (fit.length && used + n > room) break; used += n; fit.push(x); }
    const key = what, rem = sized[fit.length], word = isLink ? 'links' : 'pictures, films or sounds', elsewhere_ = others ? `${nf(others)} more ${say(r.rest ? `in the main part (--${what})` : `in menus, footers and the like (--${what} --rest)`)}` : '';
    if (!fit.length) return finish(1, { [key]: [], left_out: others, next: null }, `NOT FOUND: ${r.at.from ? 'nothing after ' + r.from : `no ${word} in ${r.rest ? 'the rest' : 'the main part'} of "${title}"`}${elsewhere_ ? '. ' + elsewhere_ : ''}`);
    const to = rem && ref(rem.n), tail = rem ? say(`\n[PARTIAL: ${nf(sized.length - fit.length)} more, --${what}${r.rest ? ' --rest' : ''}${priv.all ? ' --json' : ''} ${[...picks, '--from'].join(' ')} ${to}${limit < Infinity ? ' --limit ' + limit : ''}]`) : `${isLink && !secret ? `\n[${priv.file ? 'a file is read offline: read an address to open it' : doc.count ? 'read an address to open it' : `open one: ${say('--follow ID')}`}${elsewhere_ ? '; ' + elsewhere_ : ''}]` : elsewhere_ ? `\n[${elsewhere_}]` : ''}`;
    return finish(rem ? 3 : 0, { [key]: fit.map(shape), left_out: others, next: to || null }, head + fit.map(lineOf).join('\n') + tail);
  }
}

// several pages, each named by the caller. every one is read and judged for itself, and one that fails takes no other with it
export const MOST = 10, AT_ONCE = 4;
export async function readAll(urls, request, priv = {}) {
  if (!Array.isArray(urls) || !urls.length) return usage('a list of addresses is needed'); if (urls.length > MOST) return usage(`at most ${MOST} addresses in one call, these are ${urls.length}`);
  for (const k of ['section', 'from', 'follow']) if (request[k] !== undefined) return usage(`--${k} names a place on one page, so it goes with one address`);
  if (request.view === 'changes') return usage('--changes compares one page with itself, so it goes with one address');
  for (const k of ['wait', 'scroll']) if (request[k] !== undefined) return usage(`--${k} is about how one page loads, so it goes with one address`);
  // nothing is asked of any page when the call itself is wrong
  let checked; try { checked = urls.map(url => check({ ...request, url })); } catch (e) { if (e instanceof Wrong) return usage(e.message); throw e; }
  const view = checked[0].view, each = { ...request, ...(view && request.limit === undefined ? { limit: 6000 } : {}) }, own = { ...priv, cap: 2400, ...(checked[0].timeout ? { until: Date.now() + checked[0].timeout * 1000, span: checked[0].timeout * 1000 } : {}) };
  // one site gets one request at a time, and one that asks for quiet gets no other from this call
  const lines = new Map(); checked.forEach((c, i) => { const s = siteOf(c.url); lines.set(s, [...(lines.get(s) || []), i]); });
  const out = Array(urls.length), first = new Map(), queue = [...lines.values()], work = async () => { for (let line; (line = queue.shift());) { let hush = ''; for (const i of line) { const url = checked[i].url;
    if (first.has(url)) { out[i] = out[first.get(url)]; continue; } first.set(url, i);
    if (hush) { const why = `${checked[i].host} was not asked: ${hush}`; out[i] = result('no_page', { requested: url }, { error: why }, 'NO PAGE: ' + why); continue; }
    out[i] = await read({ ...each, url }, own); if (out[i].status === 'no_page' && /asks to slow down|shows a bot check/.test(out[i].text)) hush = `an earlier page of this site ${/slow down/.test(out[i].text) ? 'asked to slow down' : 'showed a bot check'}`; } } };
  await Promise.all(Array.from({ length: AT_ONCE }, work));
  // 1 says that every page was read and none of them has it, 2 that none could be read. anything else is a part
  const exits = out.map(o => o.exit), same = exits.every(x => x === exits[0]), exit = same ? exits[0] : 3, status = out.every(o => o.status === out[0].status) ? out[0].status : 'mixed';
  const count = {}; for (const o of out) count[o.status] = (count[o.status] || 0) + 1; const sum = Object.entries(count).map(([k, n]) => `${n} ${{ not_found: 'not found', no_page: 'no page', usage: 'wrong address' }[k] || k}`).join(', ');
  // a page cannot pass for the head of the next one
  const text = out.map((o, i) => `== ${i + 1}/${out.length} ${checked[i].url} (exit ${o.exit})\n${o.text.replace(/^(?=== \d+\/\d+ )/gm, ' ')}`).join('\n\n');
  return { exit, status, data: { format: FORMAT, status, exit, ...(checked[0].question ? { question: checked[0].question } : { view }), counts: count, pages: out.map(o => { const { format, ...d } = o.data; return d; }) }, text: `${text}\n\n[${out.length} pages: ${sum}]` };
}
