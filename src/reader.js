// one page read: a question or a view in, text and data out. the command line, the import and the stdio server all come through
// here, so they fetch, refuse and judge alike. nothing in this file prints or ends the process.
import { LONG, MAIN, ROOM, SPENT } from './further.js';
import { fromHtml, fromScripts, fromPlain, refusal, wantsLogin, shell, blank, spotOf, framesOf } from './page.js';
import { saved, save, plain, browser, sites, learn, unsure, frank, afterwards, LED, UNSAID, unsaid } from './get.js';
import * as store from './get.js';
import { answer } from './reply.js';
import { inPart } from './answer.js';
import { siteOf, within, local, pageAt, bare } from './site.js';
import { SESSION, shown as printable, named, optionIn, secretIn, plainError } from './tell.js';
import { stem } from './lex.js';
import { leads, doubled, whither, DOUBLED, UNSENT } from './safe.js';
import { made as isOffice } from './office.js';
import { jsonOf, pageOf, pathOf, pick, fields, step, compact, plainOf, exact, isPlain } from './json.js';
import { select, selector } from './select.js';
import { formOf, isXml } from './formats.js';
import { about, headOf, leaves } from './about.js';
import { source as sourceOf, cleaned, slice } from './source.js';
import { recordsOf } from './rows.js';
import { describeHit, headingOf, ownersOf, saidWhen } from './context.js';
import { acrossPassages, markedColumn, noteSources, qualifiers } from './qualifiers.js';
import { told as toldWhy, outsideSheets } from './why.js';
import { withheldOf, toldOf, hinges } from './withheld.js';
import { feedsOf, meantFeed } from './feeds.js';
import { postLink, postOf, MOST as POST_MOST } from './posts.js';
import { cardsOf, columnOf, askedOf, regionsOf } from './cards.js';
import { threadOf } from './replies.js';
import { snapshot, compare } from './changes.js';
import { sinceRead } from './facets.js';
import { linksWorth, leadsOn, told as toldNext } from './next.js';
import { parts, guard, parseId, section, sectionShown, outline, find, print, records, evidence, pointers, placeOf, placeAt, clean, linksOf, mediaOf } from './view.js';

// does the question ask for an address, and which links of the printed passages are meant: those whose words it uses, else all of them
const asksLink = q => /(?<!\p{L})(?:url|urls|link|links|href|web ?address|web ?page|web ?site|download\p{L}*|odkaz\p{L}*|stáhn\p{L}*|stáhnout)(?!\p{L})/iu.test(q) || /^\W*(?:where|kde|kam)(?!\p{L})/iu.test(q);
function linksFor(L, units, q) {
  const at = new Set(units.flatMap(u => u.passages.flatMap(p => p.lines.map(l => l.id)))), mine = L.map((l, i) => ({ l, i })).filter(({ l }) => at.has(l.at) && l.label && l.kind !== 'none'), words = new Set((q.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).filter(w => w.length > 2).map(stem)), hits = x => (x.l.label.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).filter(w => words.has(stem(w))).length, most = Math.max(0, ...mine.map(hits));
  return (most ? mine.filter(x => hits(x) === most) : mine).slice(0, 4);
}
export const FORMAT = 'web-reader/1', EXIT = { answered: 0, ok: 0, not_found: 1, no_page: 2, partial: 3, uncertain: 3, usage: 64 };
export const VIEWS = ['text', 'markdown', 'outline', 'find', 'section', 'links', 'media', 'fields', 'field', 'meta', 'records', 'source', 'cleaned', 'changes', 'cards', 'form', 'thread', 'regions'], OPTIONS = ['url', 'question', 'view', 'rest', 'find', 'field', 'meta', 'max', 'why', 'keep', 'remove', 'rows', 'col', 'section', 'from', 'limit', 'follow', 'feed', 'api', 'more', 'fresh', 'browser', 'wait', 'scroll', 'lang', 'timeout', 'cache', 'space', 'ocr'];
class Wrong extends Error {}
const wrong = why => { throw new Wrong(why); };
// what a source says of its own limits, a few short lines at most
const listOf = x => (Array.isArray(x) ? x : []).filter(s => typeof s === 'string' && s.trim()).slice(0, 4).map(s => clean(s).replace(/\s+/g, ' ').trim().slice(0, 240));
export const tidyAll = x => typeof x === 'string' ? clean(x) : Array.isArray(x) ? x.map(tidyAll) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, tidyAll(v)])) : x;
const result = (status, source, more, text, exit = EXIT[status]) => ({ exit, status, data: tidyAll({ format: FORMAT, status, exit, ...(source ? { source } : {}), ...more }), text: clean(text.trimEnd()) });
export const usage = why => result('usage', null, { error: why }, why);
// a fault in the reader must never look like "not found"
export const fault = (e, source) => { const why = `the reader itself failed (${plainError(e)}). This says nothing about the page.`; return result('no_page', source, { error: why }, 'NO PAGE: ' + why); };

export const noFile = why => result('no_page', null, { error: why }, 'NO PAGE: ' + why + '.');

// what was turned down is told by its reason alone
export function addressOf(given) {
  // a path is not looked up as if its first folder were a host
  if (/^\s*(?:[/~\\-]|\.{1,2}(?:[/\\]|$))/.test(given) && !/^\s*\/\/[^/]/.test(given)) wrong('not a web address: it reads like a path (a file on this machine is read with --file, on the command line only)');
  if (/^\s*(?:https?:(?!\/\/)|[a-z][a-z\d+.-]*:\/(?!\/))/i.test(given)) wrong('not a web address: it needs two slashes after its https:');
  let u; try { u = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(given) ? given : 'https://' + given); if (!/^https?:$/.test(u.protocol)) throw 0; } catch { wrong('not a web address'); }
  if (u.username || u.password) wrong('the address carries a user name or password, and this reader sends none');
  if (SESSION.test(u.pathname + u.search + u.hash)) wrong('the address carries a session or access token, a key, a sign-in code or an invitation, and this reader sends none'); const inner = secretIn(u.pathname + u.search + u.hash); if (inner) wrong(`the address holds another one with ${inner} in it, and this reader sends none`);
  return { url: /^https?:\/\//i.test(given) ? given : 'https://' + given, host: u.host };
}
// the place an address names after its #. an app's own route, or words to highlight, are no place on the page
const placeIn = url => { const h = new URL(url).hash.slice(1).replace(/:~:.*/, ''); return /^(?:top$|[/!]|$)/i.test(h) || /[=&]/.test(h) ? '' : h; };
// what was asked for, checked before anything is fetched
function check(req, file) {
  for (const [k, v] of Object.entries(req)) if (k !== 'url') for (const x of [v].flat()) { const no = secretIn(x); if (no) wrong(`${k === 'question' ? 'the question' : OPTIONS.includes(k) ? k : 'an option'} holds an address with ${no} in it, and none is taken. leave it out`); }
  const r = { ...req }; for (const k of Object.keys(r)) { if (!OPTIONS.includes(k)) wrong(optionIn('--' + k).replace('--', '')); if (r[k] === undefined || r[k] === null || r[k] === false) delete r[k]; }
  for (const k of ['url', 'question', 'view', 'find', 'field', 'meta', 'keep', 'remove', 'rows', 'section', 'from', 'follow', 'api', 'browser', 'lang', 'cache', 'space']) if (k in r && typeof r[k] !== 'string') wrong(`${k} has to be a text`);
  for (const k of ['rest', 'more', 'fresh', 'why', 'ocr']) if (k in r && r[k] !== true) wrong(`${k} is either true or left out`);
  if (file) r.url = file.url; if (!r.url?.trim()) wrong('an address is needed'); r.url = r.url.trim(); r.question = (r.question || '').trim();
  if ('find' in r) r.view ||= 'find'; if ('field' in r) r.view ||= 'field'; if ('meta' in r) r.view ||= 'meta'; if ('rows' in r) r.view ||= 'cards'; if ('col' in r && !('rows' in r)) wrong('--col names a field of a row, so it needs --rows "selector"'); if ('section' in r && !r.question) r.view ||= 'section'; if (r.question && 'section' in r && r.view === 'section') delete r.view; if (!r.view && !r.question && (r.rest || r.from || r.keep || r.remove)) r.view = 'text';
  if (r.view && !VIEWS.includes(r.view)) wrong(`there is no such view: it is one of ${VIEWS.join(', ')}`);
  const named = ['find', 'field', 'meta'].find(k => k in r && r.view !== k) || ''; if (named) wrong(`one view at a time: --${r.view} or --${named}`); if (r.view && 'section' in r && !/^(?:section|text|markdown)$/.test(r.view)) wrong(`one view at a time: --${r.view} or --section`);
  if (!r.question && !r.view && !r.follow && !r.feed && !r.api) wrong('a question or a view is needed');
  if ('api' in r) { if (r.api !== 'wordpress') wrong('--api takes one name, wordpress'); if (file) wrong('--api opens the data a page names, and with --file nothing is fetched'); const x = ['follow', 'feed', 'section', 'from', 'keep', 'remove', 'rows', 'browser', 'wait', 'scroll'].find(k => k in r && !(k === 'browser' && r.browser === 'never')) || (r.cache === 'only' ? 'cache' : ''); if (x) wrong(`--api makes two plain requests, so it does not go with --${x}`); if (!r.question) r.view ||= 'text'; if (r.view && !/^(?:text|markdown|outline|find|links)$/.test(r.view)) wrong(`--api goes with a question, --text, --markdown, --outline, --find or --links, and not with --${r.view}`); if (!/^(?:https:\/\/|(?![a-z][a-z\d+.-]*:\/\/))/i.test(r.url)) wrong('--api reads https addresses only'); }
  if ('feed' in r) { if (r.feed !== true && !/^[\w\p{L}\p{N}][^\n]{0,200}$/u.test(String(r.feed).trim())) wrong('--feed stands alone, or names one of several: --feed=2, or --feed=releases'); if (file) wrong('--feed opens the feed a page offers, and with --file nothing is fetched'); const x = ['follow', 'section', 'from', 'keep', 'remove', 'rows', 'space'].find(k => k in r && k !== 'space') || (r.cache === 'only' ? 'cache' : ''); if (x) wrong(`--feed opens another address, so it does not go with --${x}`); }
  if (r.question && r.view) wrong(`a view of the page takes no question: leave out --${r.view} or the question`);
  if (r.question && 'limit' in r) wrong('--limit goes with a view of the page, not with a question');
  if (!r.question && r.why) wrong('--why goes with a question: it says what the answer was chosen from. --regions tells what a view left out');
  if (!r.question && r.more) wrong('--more goes with a question. a view goes on with --from');
  if (r.rest && (r.question || !/^(?:text|markdown|links|media)$/.test(r.view) || 'section' in r)) wrong(r.question ? '--rest goes with a view, not with a question' : `--rest goes with --text, --markdown, --links or --media, --${'section' in r ? 'section' : r.view} looks everywhere`);
  if (r.view === 'find' && !r.find?.trim()) wrong('--find needs the words to look for');
  if (r.view === 'field' && !(r.path = pathOf(r.field || ''))) wrong('--field needs the path of a field, like plans[1].price, plans[].price for all of them, or a["odd name"]. --fields lists them');
  if (r.view === 'meta' && !(r.path = pathOf(r.meta?.trim() || '.'))) wrong('--meta needs nothing, or the path of one value, like author, meta["og:title"] or data[0].offers.price. --meta alone lists them');
  if (/^(?:meta|source)$/.test(r.view) && (r.keep || r.remove)) wrong(`--${r.view} is about the whole page, so it does not go with --keep or --remove${r.view === 'source' ? '. --cleaned does' : ''}`);
  if ('max' in r) { if (!r.question) wrong('--max goes with a question. a view takes --limit'); if (!/^\d+$/.test(String(r.max)) || +r.max < 100) wrong('--max needs a number of characters, 100 or more'); r.max = +r.max; }
  for (const k of ['keep', 'remove']) if (k in r && !(r.chosen = { ...r.chosen, [k]: selector(r[k]) })[k]) wrong(`--${k} takes selectors like main, .note, #fees tr, "a[rel=next]" or "li:nth-child(2)", with commas between them (--help select)`);
  if ('rows' in r) { if (r.view !== 'cards') wrong('--rows is a view of its own'); if (!(r.each = selector(r.rows))) wrong('--rows takes a selector like .card or "ul.menu > li" (--help cards)'); if ('col' in r) { const L = [r.col].flat(); if (!L.length || L.length > 40 || L.some(c => typeof c !== 'string')) wrong('--col takes one to 40 texts like "price=.price"'); r.cols = L.map(columnOf); const k = r.cols.indexOf(null); if (k >= 0) wrong(`--col number ${k + 1} is not like name=selector or name=selector@href (--help cards)`); if (new Set(r.cols.map(c => c.name)).size < r.cols.length) wrong('two of --col have the same name'); } }
  if (r.view === 'regions' && !r.chosen) r.chosen = {};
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
  if (r.browser === 'auto') delete r.browser; r.how = ['browser', 'wait', 'scroll', 'lang', 'ocr'].filter(k => k in r).map(k => k + '=' + r[k]).join('\n');
}
// how a copy is found and kept. the plain case names nothing, and the calls stay the bare ones
const where = r => r.space || r.how ? [{ ...(r.space ? { space: r.space } : {}), ...(r.how ? { how: r.how } : {}) }] : [], place = r => r.space ? [{ space: r.space }] : [];
const PASSING = new Set([0, 404, 410, 500, 502, 504]), refused = r => ({ status: r.page.status, type: 'text', via: r.page.via, refused: r.no, own: true, ...(r.page.again ? { again: r.page.again } : {}), ...(r.page.blocked ? { blocked: r.page.blocked } : {}), body: '' });
const RANK = { 0: 3, 3: 2, 1: 1 }, rank = r => r.no ? 0 : RANK[r.ans.exit];
// what was chosen of a page is a copy of its own, so no id of the one leads into the other
export const copyOf = (url, p, r) => Bun.hash((/^file:/.test(url) ? 'file' : p.via === 'browser' ? url : pageAt(url)) + '\n' + (p.body || '') + (r?.chosen ? '\n' + JSON.stringify(r.chosen) : '')).toString(36).slice(0, 5);
const lastOf = url => { if (/stdin$/.test(url) && /^file:/.test(url)) return 'data'; const u = new URL(url), n = u.pathname.split('/').filter(Boolean).at(-1); try { return n ? decodeURIComponent(n) : u.host; } catch { return n; } };
// the browser shows data in a page of its own, with the text in one <pre>
const viewed = p => { const m = p.via === 'browser' && /^\s*(?:<!doctype html>)?<html[^>]*><head>[^]{0,600}?<\/head><body[^>]*><pre[^>]*>([^]*?)<\/pre>(?:<div class="json-formatter-container">[^]{0,200}?<\/div>)?\s*<\/body><\/html>\s*$/i.exec(p.body || ''); return m ? m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&') : null; };
function parse(p, url) { const data = p.type === 'pdf' || isOffice(p.type) ? null : jsonOf(viewed(p) ?? p.body), made = isOffice(p.type), form = made ? { form: p.type, html: p.body, cut: p.broken ? 'inside its markup' : '' } : data || p.type === 'pdf' || p.via === 'browser' ? null : formOf(p.body || ''); const d = form ? { ...fromHtml(form.html), form: form.form } : data ? { ...fromHtml(pageOf(data.root, lastOf(p.url || url))), title: lastOf(p.url || url), json: data.root } : p.type === 'html' ? fromHtml(p.body || '', { url: p.url || url }) : fromPlain(p.body || '', p.type === 'pdf', /\.(?:md|markdown)$/i.test(bare(p.url || url).replace(/\?.*/, ''))); if (data) d.named = true; if ((p.type !== 'html' || form) && !d.title) { d.title = lastOf(p.url || url); d.named = true; } d.blocks.forEach((b, i) => { b.id = i; }); if (form?.cut) d.cut = form.cut; if (data?.cut) { d.cut = 'inside its data'; const z = d.blocks.at(-1); for (const b of d.blocks) if (b === z || z.table && b.table === z.table) b.torn = true; } d.page = [...d.blocks]; d.data = fromScripts(d.scripts); d.site = /^file:/.test(url) ? '' : stem(siteOf(url).split('.')[0]); d.size = d.blocks.reduce((a, b) => a + (b.edge || b.hidden ? 0 : b.text.length), 0); return d; }
// the copy an id was printed from, and no other
function copyNamed(url, id, r) { const o = { any: true, ...(r?.space ? { space: r.space } : {}) }, c = saved(url, { ...o, is: c => copyOf(url, c, r) === id.copy }) || saved(url, o); if (!c || c.refused || copyOf(url, c, r) !== id.copy) wrong(`copy ${id.copy} of this page is not here any more${c && !c.refused ? ', a newer one took its place, or it was printed with another --keep or --remove' : ''}. look the place up again with --outline, --find or --links`); return c; }

// the first public version asked for a path that begins with two slashes with one of them, and kept what came under the address as it was given.
// that may be another page, so such a copy is not read, however old it is and whoever asks. it stays where it is until --clear
const astray = (url, c) => doubled(url) ? UNSENT(url) : c && !c.refused && c.via === 'request' && doubled(c.url) ? unsure(new URL(c.url)) : '';
// the end of a way tells nothing about the steps before it. where a site leads through such an address and on to an ordinary one, the old copy names only
// the last, and a script may write any address into the bar of the browser. this version takes no page by such a way, so what it reads it calls its
// own. an older copy that ended at another address than it was asked for counts as none where the site may be asked, and where it may not, that is said
const plainly = u => { try { return bare(new URL(printable(u)).href); } catch { return u; } }, apart = (url, end) => !!end && plainly(end) !== plainly(url);
export const doubtful = (url, c) => !!c && !c.refused && !c.own && apart(url, c.url);
const DOUBT = (c, anew = '--fresh asks again') => `was not asked, and its old copy can't be used: ${c.via === 'browser' ? 'the browser of an older version ended' : 'an older version was sent on, and ended'} at ${whither(c.url).text}. ${doubled(c.url) ? DOUBLED[0].toUpperCase() + DOUBLED.slice(1) : 'On the way it may have asked for another page than the site meant'}. ${anew}`;
// what a refusal of an older version names is left out where the copies are opened (get.js), and here it is for a list that such a version began
export { frank }; const ANEW = 'Read it in a call of its own, or name a new file with --checkpoint';
const unnamed = had => { const why = had.data?.source?.refused_since, text = s => JSON.stringify(s).slice(1, -1); return why?.startsWith(LED) ? JSON.parse(JSON.stringify(had).replaceAll(text(why), text(unsaid(why)))) : had; };
const unusable = (url, c) => astray(url, c) || (doubtful(url, c) ? DOUBT(c) : '');

// a question asked of one place: the section with that id, or the one a link points into
function aim(doc, r, page) {
  // a redirect may name a place of its own, and then that one counts
  const hash = page.place || r.hash, at = r.at.section ? r.at.section.at : hash ? spotOf(doc.page, hash) : null; if (at === null) return {}; if (!doc.page[at]) return r.at.section ? wrong(`there is no ${r.section}: this copy ends at ${r.at.section.copy}:${doc.page.length - 1}`) : { lost: true };
  return { scope: !r.at.section ? placeAt(doc.page, at) : section(doc.page, at) };
}
// how a reply says that it holds all lines of a short page. only the last line, and not what it says of one matter
const ALL_OF_IT = /the page is short, and this is all of it(?! on )(?=[^\n]*\]$)/;
// the frames of a page as the server sent it are documents of their own, and nothing of them has been read
const INLINE = 'what it shows stands in its own address, and that is not read', opens = f => f.why !== 'outside the site' && f.why !== INLINE;
function framed(page, url) {
  if (page.via === 'browser' || page.type !== 'html') return []; const file = /^file:/.test(url), base = page.url || url;
  return framesOf(page.body || '').flatMap(f => { if (f.inline) return [{ address: '', why: INLINE }]; if (f.inside) return [{ address: '', why: file ? 'stands in the markup as text' : 'needs the browser' }]; if (file) return [{ address: /^https?:/.test(f.src) ? f.src.replace(/[?#].*/, '') : f.src.slice(0, 80), why: 'is not in the file' }]; let to; try { to = new URL(f.src, base); } catch { return []; } return /^https?:$/.test(to.protocol) ? [{ address: to.origin + to.pathname, why: within(base, to) ? page.barred ? `was not opened: the site ${page.barred.why} when the browser asked for the page, and it is not asked again` : 'was not opened' : 'outside the site' }] : []; });
}
// the address the page really came from. one copy serves every place on a page the server sent, so the place is that of this call, or
// the one a redirect named. a browser says itself where it ended
const finalOf = (page, url) => !page.url || page.via === 'browser' || /^file:/.test(page.url) ? page.url || url : bare(page.url) + (page.place ? '#' + page.place : /#/.test(url) ? url.slice(url.indexOf('#')) : '');
// the page for one request. priv.cookie: read with what the user handed over for this one address, and keep nothing of it
async function visit(r, priv) {
  const { url, host, question } = r, secret = priv.cookie;
  // a login form counts when the page says nothing beside it. that is a matter of the page alone, not of the question
  // whether it was served at all, and whether its script still has to run, is a matter of the whole page. what was chosen comes after
  const husk = (page, doc) => (doc = doc.all || doc).json || doc.form ? 0 : shell(page, doc), chosen = (page, all) => { if (page.type !== 'html' || all.json || all.form) wrong(`--${r.chosen.keep ? 'keep' : 'remove'} chooses elements of an html page, and this one is ${all.json ? 'json' : all.form || page.type}`); const s = select(page.body || '', r.chosen), doc = parse({ ...page, body: s.html }, url); if (all.cut) doc.cut = all.cut; else delete doc.cut; if (all.cut && s.tail && doc.blocks.length) doc.blocks.at(-1).torn = true; doc.scripts = []; doc.data = []; return Object.assign(doc, { all, base: all.base, count: s.count }); };
  let shot = null; const attempt = page => { if (page.shot) { const { shot: got, pictures, fonts, art, ...rest } = page; shot = { ...got, pictures, fonts, ...(art ? { art } : {}) }; page = rest; } let doc = parse(page, url); let no = page.held && page.error ? page.error : refusal(page, doc); const gate = no || doc.json || doc.form ? '' : wantsLogin(page, doc); if (r.chosen && !no) doc = chosen(page, doc); if (/^fields?$/.test(r.view) && !doc.json && !no && (page.via === 'browser' || priv.file || !shell(page, doc))) wrong(`--${r.view} reads json, and this page is ${page.type}${page.type === 'html' ? '. --meta reads what html says about itself, its data blocks too' : ''}`); if (gate === 'only') no = secret ? 'still asks for a login: it did not take what the login file holds' : 'asks for a login';
    // who wrote it and when may only stand in the head, and that is looked up when it is asked for
    if (question && !no && !r.chosen) doc.about = () => headOf(page, doc, finalOf(page, url));
    return { page, doc, no, gate, ans: no ? null : question ? answer(doc, question, { ...aim(doc, r, page), more: r.more, all: priv.all, cap: priv.cap, max: r.max }) : { exit: r.view !== 'source' && page.via !== 'browser' && !page.unrendered && husk(page, doc) === 2 ? 1 : 0 } }; };
  const trail = [], kb = p => `${((p.body || '').length / 1e3).toFixed(1)} kB`, step = s => { trail.push(s); }, until = priv.until || (r.timeout ? Date.now() + r.timeout * 1000 : 0), rest = () => until ? Math.max(1, until - Date.now()) : 0, spent = () => until && Date.now() >= until - 20;
  // what goes along with a request, and nothing at all in the plain case
  const stopped = () => priv.signal?.aborted ? { status: 0, error: 'was not read, the call was stopped', body: '', via: 'none', passing: true } : null;
  const terms = () => { const o = { ...(priv.signal ? { signal: priv.signal } : {}), ...(until ? { limit: rest() } : {}), ...(r.lang ? { lang: r.lang } : {}) }; return Object.keys(o).length ? [o] : []; }, sight = () => { const o = { ...terms()[0], ...(r.wait !== undefined ? { wait: r.wait } : {}), ...(r.scroll ? { scroll: r.scroll } : {}), ...(r.browser === 'always' ? { forced: true } : {}), ...(priv.shot ? { shot: priv.shot, ...(priv.pictures ? { show: true } : {}) } : {}) }; return Object.keys(o).length ? [o] : []; };
  const over = () => ({ status: 0, error: `was not asked, the ${r.timeout || Math.round((priv.span || 0) / 1000)} s for the whole call were used up`, body: '', via: 'none', passing: true });
  // what the server sent in this very visit. the browser takes it from there instead of asking for the page again. it is known by being the same object, so it is never copied and never comes from an earlier call
  let first = null;
  const fetchIt = async () => { if (stopped()) return stopped(); if (spent()) { step('no time left for a request'); return over(); } const p = first = await plain(url, ...(r.ocr || priv.kept ? [{ ...terms()[0], ...(r.ocr ? { ocr: true } : {}), ...(priv.kept ? { kept: priv.kept } : {}) }] : terms())); if (!p.error) p.own = true; step(p.confirmed ? 'plain request: the site says that nothing has changed' : p.error ? `plain request: ${p.error}` : `plain request: ${p.status}, ${p.type}, ${kb(p)}`); return p; }, showIt = async () => { if (stopped()) return stopped(); if (spent()) { step('no time left for the browser'); return over(); } const p = await browser(url, ...(first ? [{ ...sight()[0], first }] : sight())); if (!p.error) p.own = true; step(p.error ? `browser: ${p.error}` : `browser: ${p.status}, ${kb(p)}${p.unready ? ', ' + p.unready : ''}${p.scrolled ? `, ${p.scrolled} screens down` : ''}`); return p; };
  // before any copy, any id and any request
  const turned = (why, at, doubt) => { step('it is not asked for, and no copy of it is used'); return { ...attempt({ status: 0, error: why, body: '', via: 'none', passing: true, ...(doubt ? { doubt } : {}) }), asked: !at, trail, at: at || Date.now() }; }; if (!priv.file) { const why = unusable(url, priv.page); if (why) return turned(why); }
  // the feed that was asked for by its own address is here already
  if (r.got) return { ...attempt(r.got.page), asked: r.got.asked, trail: r.got.trail || trail, at: r.got.at };
  // the site told an earlier call to slow down, or asked whether a person was there: that holds for one more call too, however it is made
  const quiet = priv.file || priv.page || r.named || r.cache === 'only' ? null : store.paused?.(url), calm = () => { step('the site is left alone'); return { ...attempt({ status: 0, error: `was not asked: the site ${past(quiet.why)} ${store.until(quiet)}`, body: '', via: 'none', passing: true }), asked: true, trail, at: quiet.at }; };
  if (secret && quiet) return calm();
  if (secret) { const c = saved(url); if (c?.refused && !store.asksLogin(c.refused)) return { ...attempt(c), asked: false, at: c.at }; const got = await plain(url, { cookie: secret, ...terms()[0] }), res = attempt(got); if (!res.no && husk(res.page, res.doc) === 2 && !(question && res.ans.exit === 0)) res.no = 'is empty until its script runs, and a page read with a login is not opened in the browser'; return { ...res, asked: true, trail, at: Date.now() }; }
  // a file is read as it is. a page that would need its script stays as empty as it came
  if (priv.file) { if (r.named && copyOf(url, priv.file, r) !== r.named.copy) wrong(`copy ${r.named.copy} is not what the file holds now. look the place up again with --outline or --find`); const res = attempt(priv.file); const bare = !/^(?:source|meta)$/.test(r.view) && !res.no && husk(res.page, res.doc) === 2 && !(question && res.ans.exit === 0); if (bare && blank(res.doc.all || res.doc)) res.no = 'is empty until its script runs, and a file is read without running anything'; else if (bare && !question) res.ans.exit = 0; return { ...res, asked: true, at: Date.now(), still: bare }; }
  // a page of a walk through a site: it is here already, no script is run for it, and it is kept like any other
  if (priv.page) { let res = attempt(priv.page), empty = res.no ? 0 : husk(res.page, res.doc); if (empty === 2 && res.ans.exit !== 0) res = attempt({ ...res.page, unrendered: 'a crawl runs no script' }); priv.seen = { doc: res.doc, no: res.no, empty }; if (!priv.page.saved) { if (!res.no) save(url, empty === 2 ? { ...res.page, unrendered: 'a crawl runs no script' } : res.page, ...where(r)); else if (!res.page.passing && !PASSING.has(res.page.status)) save(url, refused(res)); } if (empty === 2 && question && res.ans.exit === 1) res.no = 'is empty until its script runs, and a crawl runs none'; return { ...res, asked: !priv.page.saved, trail, at: priv.page.at || Date.now(), still: res.page.unrendered }; }
  let copy = r.named ? copyNamed(url, r.named, r) : r.cache === 'no' ? saved(url, { only: true }) : r.cache === 'only' ? saved(url, { any: true, ...where(r)[0] }) : saved(url, ...where(r)); if (copy) step(copy.refused ? 'a refusal from the last 15 minutes holds' : `a saved copy, ${Math.round((Date.now() - copy.at) / 1000)} s old`);
  // where the site led is known from the copy, so that is said and nobody is asked again
  { const why = r.fresh ? '' : astray(url, copy); if (why) return turned(why, copy.at); }
  // a refusal that came after a doubtful copy holds all the same
  if (doubtful(url, copy)) { if (r.cache === 'only' || r.named) return turned(DOUBT(copy), 0, true); step('it is of an older version and may be another page, so it is left aside'); copy = copy.barred ? afterwards(copy) : null; }
  if (r.cache === 'only' && !copy) { step('no copy'); return { ...attempt({ status: 0, error: `has no saved copy${r.space ? ` in the space ${r.space}` : ''}${r.how ? ' that was read this way' : ''}, and --cache only fetches nothing`, body: '', via: 'none' }), asked: true, trail, at: Date.now() }; }
  // trouble on this machine is not the page's answer. older copies kept it as if it were
  if (copy?.refused && /is not installed|could not convert|^timed out/.test(copy.refused)) copy = null;
  // a copy with a refusal after it is as new as this page gets
  if (copy?.barred && r.fresh) copy = afterwards(copy);
  if (quiet && (!copy || r.fresh && !copy.refused)) return calm();
  let res = copy && attempt(copy), asked = false;
  // a page kept without its script having run is tried again, and is not fetched again for that
  const again = r.browser !== 'never' && !copy?.barred && !r.named && !r.fresh && r.cache !== 'only' && copy && !res.no && (copy.unrendered && res.ans.exit !== 0 || question && /^[13]$/.test(res.ans.exit) && !r.browser && !r.chosen && framed(res.page, url).some(opens)), late = (copy?.unready || copy?.cut) && !copy.barred && !r.named && r.cache !== 'only';
  // the page came, and the browser that asked for it once more was turned away. what came is kept with that, and nothing is asked again
  const bar = b => { if (res && !res.no && b.no && !b.page.error && b.page.status >= 400 && !PASSING.has(b.page.status)) { step('the site refused the second visit, and is not asked again'); res = { ...res, page: { ...res.page, barred: { why: b.no, status: b.page.status, own: true } } }; } };
  // a server that said no is not asked twice. a file with nothing in it said nothing
  if (again || late || !res || (r.fresh && (!res.no || /^sent /.test(res.no)))) {
    const known = r.browser || r.cache === 'no' ? '' : sites(...place(r))[host];
    if (r.browser === 'always') { asked = true; step('the browser was asked for'); res = attempt(await showIt()); }
    else if (!again) { asked = true; if (known === 'browser' && !/^(?:fields?|source)$/.test(r.view)) step('pages of this host came out empty before without their script, so the browser goes first'); res = known === 'browser' && !/^(?:fields?|source)$/.test(r.view) ? null : attempt(await fetchIt()); }
    // a frame of the same site may hold what the page itself does not say. the browser reads both
    const inner = res && !res.no && question && /^[13]$/.test(res.ans.exit) && !r.browser && !r.chosen ? framed(res.page, url).some(opens) : false;
    // the browser is for a page that was served and is empty until its script runs. a refusal ends here
    const empty = res && !res.no && r.browser !== 'always' ? husk(res.page, res.doc) : 0; if (empty) step(empty === 2 ? 'it is empty until its script runs' : 'it says little without its script');
    if (r.browser === 'never') { if (empty === 2 && res.ans.exit !== 0) { step('the browser was ruled out'); res = attempt({ ...res.page, unrendered: 'the browser was ruled out with --browser never' }); } }
    else if (inner && !(empty && res.ans.exit !== 0)) { step('it has a frame of its own site, and the page around it does not answer'); const b = attempt(await showIt()); if (!b.no && !b.page.error) res = b; else bar(b); }
    else if (!res || (empty && res.ans.exit !== 0)) {
      const b = attempt(await showIt()); bar(b);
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
    // a page that is not to be kept is not kept, and a refusal that came after it is
    if (!res.no && r.cache === 'no' && res.page.barred) save(url, { status: res.page.barred.status, type: 'text', via: 'browser', refused: res.page.barred.why, ...(res.page.barred.own ? { own: true } : {}), body: '' });
    if (!res.no) { if (r.cache !== 'no') save(url, r.view === 'source' && res.page.via !== 'browser' && !res.page.unrendered && husk(res.page, res.doc) ? { ...res.page, unrendered: 'only its source was asked for' } : res.page, ...where(r)); } else if (!res.page.passing && !PASSING.has(res.page.status)) { save(url, refused(res)); const end = res.page.url && /^https?:/.test(res.page.url) && res.page.url.replace(/#.*$/, ''); if (end && end !== url.replace(/#.*$/, '') && res.page.status >= 400) save(end, refused(res)); }
  }
  if (res.page.unrendered && !res.no && r.view !== 'source') { if (question && res.ans.exit === 1) res = { ...res, no: `is empty until its script runs, and the script could not be run here (${String(res.page.unrendered).slice(0, 120)})` }; else res = { ...res, still: res.page.unrendered }; }
  return { ...res, asked, trail, shot, at: asked || !res.page.at ? Date.now() : res.page.at };
}

// a link of a saved copy: where it leads, and whether the reader may go there on the strength of that link alone
// both in one script written into the page: it waits for scrolling, and it puts elements in. a script that loads pictures or moves a menu does not
function growing(html) {
  return [...html.matchAll(/<script\b([^>]*)>([^]*?)<\/script>/gi)].some(([, a, s]) => !/\bsrc\s*=|json/i.test(a) && s.length < 2e5 && /(?:addEventListener\s*\(\s*['"`]scroll['"`]|\bonscroll\s*=|new\s+IntersectionObserver\b)/.test(s) && /\.(?:insertAdjacentHTML|insertAdjacentElement|appendChild|append|insertRow)\s*\(|\.innerHTML\s*\+=/.test(s));
}
function follow(r) {
  const page = copyNamed(r.url, r.at.follow, { space: r.space }), doc = parse(page, r.url), L = linksOf(doc, page.url || r.url), l = L[r.at.follow.at]; if (!l) wrong(`there is no such link: this copy has ${L.length ? 'links up to ' + r.at.follow.copy + ':L' + (L.length - 1) : 'no links'}`);
  if (l.secret) wrong(`link ${r.follow} carries a login, a session, a key or an invitation, and this reader sends none`); if (l.kind === 'none') wrong(`link ${r.follow} leads to ${l.address.slice(0, 200) || 'nothing'}, which is not a page`);
  // what a walk leaves alone is not opened from an id either. whoever means it gives the address
  if (l.kind !== 'here' && leads(l.address, l.label)) wrong(`link ${r.follow} may change something or ends a session, by what it or its address says (${printable(l.address).slice(0, 200)}), and was not opened`);
  if (l.kind === 'other_site') wrong(`link ${r.follow} leads to ${siteOf(l.address) === siteOf(page.url || r.url) ? 'an unencrypted address or another port' : 'another site'}: ${l.address}. The reader goes there only when you give it that address yourself`);
  return { ...l, doc, from: r.follow };
}

// hints name the options as the caller writes them: --more on a command line, more in a call
const sayFor = priv => priv.plainNames ? s => s.replace(/--([a-z]+)/g, '$1') : s => s;
export async function read(request, priv = {}) {
  let source = null; const say = sayFor(priv); try { return await run(check(request, priv.file)); } catch (e) { return e instanceof Wrong ? usage(e.message) : fault(priv.cookie ? 'something went wrong while reading with a login' : e, source); }

  async function run(r, via = null) {
    // a page read with its pictures is a copy of its own. nobody who did not ask for them gets that one
    if (priv.pictures && !/pictures=/.test(r.how || '')) r = { ...r, how: [r.how, 'pictures=on'].filter(Boolean).join('\n') };
    if (priv.publicOnly && local(r.url)) wrong('that is an address on this machine or its network, which this server was not started for');
    // nor is a link opened that stands on such a page
    if (r.follow && unusable(r.url, doubled(r.url) ? null : copyNamed(r.url, r.at.follow, { space: r.space }))) r = { ...r, follow: undefined, named: r.at.follow, at: {} };
    if (r.follow) {
      const l = follow(r), step = { link: l.from, label: l.label, page: r.url }, next = { ...r, follow: undefined, at: {}, named: null };
      // a link within the page opens that place of the same copy
      if (l.kind === 'here') { if (r.question || r.view) return run({ ...next, hash: r.question ? placeIn(l.address) : '', named: { copy: r.at.follow.copy } }, step); if (l.target < 0) return run({ ...next, view: 'text', named: { copy: r.at.follow.copy } }, step); return run({ ...next, view: 'section', section: `${r.at.follow.copy}:${l.target}`, named: { copy: r.at.follow.copy }, at: { section: { copy: r.at.follow.copy, at: l.target, skip: 0 } } }, step); }
      const to = addressOf(l.address); return run({ ...next, ...to, ...(r.view ? {} : { hash: placeIn(to.url) }), ...(r.question || r.view ? {} : { view: 'text', land: true }) }, step);
    }
    // a post as the site's own data has it. the page is asked first, and only what it names is asked after it
    if (r.api) {
      if (priv.cookie) wrong('--api opens another address, and a login is sent to one only'); const { api, ...bare_ } = r, got = await visit({ ...bare_, question: '', view: 'text', browser: 'never' }, priv), last = printable(finalOf(got.page, r.url)), from = { requested: r.url, final: last, title: got.no ? '' : got.doc.title || '', via: got.page.via || '', http: got.page.status || null }, stop = (why, more = {}) => result('no_page', { ...from, ...more }, { error: why }, `NO PAGE: ${why}`);
      if (got.no) return stop(`${r.host} ${got.no}. Its data was not asked for`); if (got.gate) return stop(`${r.host} asks for a login on that page. Its data was not asked for`); if (got.page.type !== 'html' || got.page.status !== 200 || got.page.barred) return stop(`${r.host} did not send an ordinary page. Its data was not asked for`); if (got.page.via === 'browser') return stop('the copy of that page was made by the browser, and only what the server sent names its data. --fresh reads it again');
      const p = postLink(got.page.body || '', finalOf(got.page, r.url)); if (p.error) return stop(`--api=wordpress: ${p.error}. The page itself reads without --api`); const held = saved(p.url, { only: true }), quiet = store.resting?.(p.url), of = { api: { kind: 'wordpress', page: last, post: p.url, id: p.id } };
      if (held?.refused) return stop(`${r.host} ${held.refused}, asked for the data of this post in the last 15 minutes. It is not asked again`, of); if (quiet?.wide) return stop(`the data of this post was not asked for: ${r.host} ${past(quiet.why)} ${store.until(quiet)}`, of);
      const how = [{ ...(r.space ? { space: r.space } : {}), how: [r.how, 'api=wordpress'].filter(Boolean).join('\n') }], old = r.fresh || r.cache === 'no' ? null : saved(p.url, ...how), copy = old && !old.refused && !old.barred ? old : null; if (priv.signal?.aborted) return stop('was not read, the call was stopped', of);
      const d = copy || await plain(p.url, { step: { most: POST_MOST, ...(priv.signal ? { signal: priv.signal } : {}) }, ...(r.lang ? { lang: r.lang } : {}), ...(r.timeout ? { limit: r.timeout * 1000 } : {}) }), denied = why => { save(p.url, { status: d.status, type: 'text', via: 'request', refused: why, body: '' }); return stop(`${r.host} ${why}, asked for the data of this post. Nothing else was tried`, of); };
      if (priv.signal?.aborted) return stop('was not read, the call was stopped', of); if (d.to !== undefined) return stop('the data of this post is sent on to another address, and that is not followed', of); if (d.error) return stop(`the data of this post could not be read (${d.error})`, of); if (d.status !== 200) { const why = refusal(d, { size: 0, blocks: [] }) || `answered ${d.status}`; return PASSING.has(d.status) ? stop(`${r.host} ${why}, asked for the data of this post`, of) : denied(why); } if (d.wall) return denied('shows a bot check'); if (d.type !== 'text') return stop('what came for the data of this post is a page and no data', of);
      const post = postOf(d.body || '', { id: p.id, final: finalOf(got.page, r.url) }); if (post.error) return stop(`--api=wordpress: ${post.error}. The page itself reads without --api`, of); if (!copy && r.cache !== 'no') save(p.url, d, ...how);
      const at = copy?.at || Date.now(), tale = { ...of.api, fields: post.fields, ...post.dates, page_from_copy: !got.asked, from_copy: !!copy, fetched: new Date(at).toISOString() }, out = await run({ ...bare_, got: { page: { status: 200, type: 'html', via: 'request', url: finalOf(got.page, r.url), body: post.html }, asked: !copy, at } }), head = `[from the site's own data, not from the page as shown: post ${p.id}, ${p.url}${post.dates.published_gmt ? `; published ${post.dates.published_gmt}` : ''}${post.dates.modified_gmt ? `; changed ${post.dates.modified_gmt}` : ''}]`;
      return { ...out, data: { ...out.data, source: { ...out.data.source, copy: null, api: tale } }, text: clean(r.question ? beneath(out.text, head) : `${head}\n${out.text}`) };
    }
    // the feed a page offers is read in its place, and only when the page leaves no doubt which one that is
    if (r.feed) {
      if (priv.cookie) wrong('--feed opens another address, and a login is sent to one only'); const got = await visit({ ...r, question: undefined, view: 'text', feed: undefined }, priv), last = printable(finalOf(got.page, r.url)), from = { requested: r.url, final: last, title: got.no ? '' : got.doc.title || '', via: got.page.via || '', http: got.page.status || null };
      if (got.no) return result('no_page', from, { error: `${r.host} ${got.no}` }, `NO PAGE: ${r.host} ${got.no}. Its feeds are not known`); if (got.doc.form === 'feed') return run({ ...r, feed: undefined, got, view: r.view || (r.question ? undefined : 'text') });
      const all = got.page.type === 'html' ? feedsOf(got.page.body || '', finalOf(got.page, r.url), got.doc.base ? new URL(got.doc.base, finalOf(got.page, r.url)).href : '') : [], line = f => `${f.n}  ${f.title || '(no title)'}, ${f.kind}: ${f.address}${f.why ? ` [not opened: ${f.why}]` : ''}`, listed = all.map(({ url, ...f }) => f), show = say(' --feed=');
      const bare = p => result(p.status, from, { feeds: listed, ...(p.error ? { error: p.error } : {}) }, p.text); if (!all.length) return bare({ status: 'not_found', text: `NOT FOUND: "${from.title || r.host}" names no feed in its markup. No address was guessed` });
      const p = meantFeed(all, r.feed); if (p.none) return bare({ status: 'not_found', text: `NOT FOUND: ${p.none}. The page offers\n${all.map(line).join('\n')}` });
      if (!p.feed) return bare(p.open.length ? { status: 'partial', text: `${(r.feed === true ? all : p.open).map(line).join('\n')}\n[PARTIAL: ${p.open.length} feeds fit, and none was opened. Say which:${show}${p.open[0].n}]` } : { status: 'partial', text: `${all.map(line).join('\n')}\n[PARTIAL: none of them is opened from here. Give the address yourself]` });
      if (p.feed.why) return bare({ status: 'partial', text: `${line(p.feed)}\n[PARTIAL: it was not opened. Give the address yourself]` });
      const quiet = r.cache === 'only' ? null : store.resting?.(p.feed.url); if (quiet?.wide) return bare({ status: 'partial', text: `${line(p.feed)}\n[PARTIAL: it was not opened, the site ${past(quiet.why)} ${store.until(quiet)}]` });
      const out = await run({ ...r, ...addressOf(p.feed.url), feed: undefined, hash: '', named: null, view: r.view || (r.question ? undefined : 'text') }, { feed: p.feed.n, of: all.length, label: p.feed.title, page: r.url });
      const said = `the feed ${p.feed.title ? `“${p.feed.title}”` : p.feed.address} of ${last}`, is = /^(?:feed|json)$/.test(out.data?.source?.type || ''); if (!out.data?.source || out.exit === 2) return out; if (is) return { ...out, text: r.question ? beneath(out.text, `[${said}]`) : `[${said}]\n${out.text}` };
      return { ...out, exit: 3, status: 'uncertain', data: { ...out.data, status: 'uncertain', exit: 3 }, text: (odd => r.question ? beneath(out.text, `${odd}\n[${said}]`) : `[${said}]\n${out.text}\n${odd}`)(`[UNCERTAIN: the page calls it a feed, and what came is ${out.data.source.type || 'something else'}]`) };
    }
    if (priv.cookie && /^(?:source|cleaned)$/.test(r.view)) wrong(`--${r.view} prints markup, and a page read with a login may hold keys in it. --text and a question read such a page`);
    const { url, host, question } = r, got = await visit(r, priv), of_ = got.no || got.page.unread_frames ? [] : framed(got.page, url), page = of_.length ? { ...got.page, unread_frames: of_.slice(0, 6), still_frames: true } : got.page, { doc, no: verdict, gate, asked, at, still, trail } = got; let { ans } = got;
    // a copy that is not kept has no ids, and a login leaves none
    const login = !!priv.cookie, unkept = !login && !priv.file && r.cache !== 'no' && store.led?.(page), secret = login || unkept || r.cache === 'no', B = doc.page, name = copyOf(url, page, r), id = i => secret ? null : name + ':' + i, final = printable(finalOf(page, url));
    // what the page asked for by itself and was not given. where that would have brought text, a part of the page is missing
    const withheld = withheldOf(page), unsaid = toldOf(withheld);
    let no = verdict; if (!no && !question && ans.exit === 1 && !(r.view === 'meta' && priv.file)) no = 'is empty until its script runs'; if (!(r.view === 'meta' && about(page, doc.all || doc, final, () => true).given) && !no && (!question || ans.exit === 1) && !B.length && !doc.json && !doc.count && r.view !== 'source') no = 'came out empty, without any text';
    if (unsaid && /^(?:came out empty|is empty until)/.test(no || '')) no = `came out empty: ${unsaid}`;
    const asks = Object.fromEntries(['browser', 'wait', 'scroll', 'lang', 'timeout', 'cache', 'space', 'ocr'].filter(k => r[k] !== undefined).map(k => [k, r[k]])), tongue = r.lang && !no && /<html\b[^>]*\slang\s*=\s*["']?([\w-]+)/i.exec((page.body || '').slice(0, 4000))?.[1] || '', asking = Object.keys(asks).length ? asks : null;
    source = { requested: url, final, title: no || doc.named ? '' : doc.title || '', ...(no || page.type === 'html' && !priv.file && !doc.named ? {} : { file: priv.file?.via === 'stdin' ? '' : lastOf(final) }), description: no ? '' : doc.desc || '', type: doc.json ? 'json' : doc.form || page.type || '', http: priv.file ? null : page.status || null, via: page.via || '', fetched: new Date(at).toISOString(), age_seconds: Math.max(0, Math.round((Date.now() - at) / 1000)), from_copy: !asked, copy: no || secret ? null : name, ...(via ? { followed: via } : {}), ...(doc.count ? { chosen: { ...(r.keep ? { keep: r.keep } : {}), ...(r.remove ? { remove: r.remove } : {}), ...doc.count } } : {}), ...(login ? { login_file: true } : {}), ...(unkept ? { not_kept: 'the site led to this page through an address with a key or an invitation in it' } : {}), ...(asking ? { asked_for: asking } : {}), ...(tongue ? { language: tongue } : {}), ...(page.frames ? { frames_read: page.frames } : {}), ...(page.unread_frames ? { frames_unread: page.unread_frames } : {}), ...(page.scrolled ? { screens_scrolled: page.scrolled } : {}), ...(page.rows_kept ? { rows_kept: page.rows_kept } : {}), ...(page.sparse ? { rows_unread: page.sparse } : {}), ...(page.later ? { due_later_seconds: page.later } : {}), ...(page.busy ? { still_counting: true } : {}), ...(page.unwatched ? { frame_unwatched: true } : {}), ...(page.barred ? { refused_since: page.barred.why } : {}), ...(page.held ? { form_not_sent: true } : {}), ...(page.deeds ? { actions_not_done: page.deeds } : {}), ...(withheld.length ? { withheld } : {}) };
    const debug = { via: page.via, ...(page.doubt ? { doubt: true } : {}), saved: !asked, status: page.status, size: doc.size, blocks: doc.blocks.length, data: doc.data.length, blocked: page.blocked, bytes: { body: (page.body || '').length, ...(page.bytes ? { transferred: page.bytes } : {}) }, ...(trail?.length ? { steps: trail } : {}), cuts: { page: '25 MB', pdf: '60 MB', answer: r.max || (r.more ? 14000 : 3400), ...(r.limit < Infinity ? { view: r.limit } : {}) }, ...(asking ? { asked_for: asking } : {}), ...(ans?.debug || {}) }, done = (...a) => ({ ...result(...a), ...(login ? {} : { debug }) });
    // the browser stays on the page's site. a page that is empty because of that was not read
    const whole = doc.all || doc, outside = page.blocked?.slice(0, 3).join(', '), elsewhere = outside && (no || ans.exit === 1 || (!question && whole.size < 700)) ? ` Its content may come from ${outside}, outside the site, which was not requested.` : '';
    const noPage = why => done('no_page', source, { error: why }, 'NO PAGE: ' + why);
    // the page came, and what was asked for is data that it does not hold
    if (/^fields?$/.test(r.view) && !doc.json && !verdict) wrong(`--${r.view} reads json, and this page is ${page.type}. --meta reads what html says about itself, its data blocks too`);
    if (no) return noPage(`${host} ${priv.file ? no.replace(/^sent (?=an? )/, 'is ') : no}.${!asked && !/no such/.test(no) ? ' Not asked again, this is the reply from a few minutes ago.' : ''}${page.again > Date.now() + (page.status === 429 ? 15 * 60e3 : 0) ? store.cutToDay(page.again, page.at || Date.now()) ? ` The site asked for a wait of a day or longer. This reader waits one day at most, until ${store.when(page.again)}.` : ` The site asked for nothing more before ${store.when(page.again)}.` : ''}${elsewhere}`);
    // so is one that names another site and shows no text. a short one that has text is read: a tracker may be all it names, and what it does not say may come from there
    const scant = !!elsewhere && whole.size < 700 && !page.unread_frames; if (scant && blank(whole)) return noPage(`${host} came out nearly empty.${elsewhere}`);
    // a form beside public text: what it guards may hold the answer, so its absence here proves nothing
    if (question && gate === 'beside' && ans.exit === 1) return noPage(`${host} asks for a login. The part of the page that everybody sees does not answer this, ${say('--text')} shows it.`);
    const unread = page.unread_frames || [], frames = unread.length && !(page.still_frames && question && ans.exit === 0) ? `${unread.length > 1 ? (unread.length > 5 ? 'at least ' : '') + unread.length + ' frames' : 'a frame'} in this page could not be read (${unread.slice(0, 3).map(f => `${f.address ? f.address.replace(/^https?:\/\//, '').slice(0, 80) + ' ' : ''}${f.why}`).join(', ')})` : '', spoken_ = r.lang ? `asked for in ${r.lang.split(/[,;]/)[0]}${tongue ? tongue.toLowerCase().split('-')[0] === r.lang.toLowerCase().split(/[-,;]/)[0] ? '' : `, and the page says it is in ${tongue}` : ', and the page does not say in which language it is'}` : '';
    // on a page that was not opened in the browser a frame is told of, and it only counts where something was asked and not found
    const some = page.sparse && (page.sparse.of ? `a list in this page has ${page.sparse.of} rows, and ${page.sparse.shown} of them were read` : 'a list in this page shows only the rows in sight') + (page.scrolled ? '' : ' (--scroll reads more)'), later = page.later ? `this page had something set for ${page.later} s later, and it was not waited for (--wait ${Math.min(60, Math.ceil(page.later + 1))}s)` : page.busy ? 'this page was still counting down to something by itself when it was read (--wait 10s waits longer)' : page.waiting ? `${page.waiting > 1 ? page.waiting + ' requests' : 'a request'} of this page had not come back yet (--wait ready)` : page.unwatched ? 'a frame in this page runs a script that could not be followed from its start, so more may come (--wait 5s)' : withheld.length ? '' : page.held ? 'this page sends a form off by itself to go on, and that was not done' : page.deeds ? 'this page asked by itself for an address that may change something, and that was not done' : '';
    const lacks = page.missed?.length ? `${page.missed.length > 1 ? 'requests' : 'a request'} of this page for its own data did not bring any (${page.missed.slice(0, 3).map(m => `${m.address.replace(/^https?:\/\/[^/]*/, '').slice(0, 80)} ${m.status ? 'answered ' + m.status : 'failed'}`).join(', ')}), so something may be missing` : '';
    const missing = !!(lacks || unsaid || page.unready || page.cut || page.beyond || page.closed || page.sparse || page.still_frames !== true && unread.some(f => f.why !== 'outside the site')), unsure = missing || unread.length > 0 || !!later || scant;
    const gaps = listOf(doc.gaps), partly = lacks ? lacks : page.unready || page.cut ? (page.unready || page.cut) + ', so part of the page may be missing' : unsaid ? `${unsaid}, so something may be missing` : page.beyond ? `the page goes on after ${page.scrolled} screens (--scroll reads more)` : some ? some : frames ? frames : page.closed ? `${page.closed > 1 ? page.closed + ' parts' : 'a part'} of this page ${page.closed > 1 ? 'are' : 'is'} closed to readers and could not be read` : still ? priv.file ? 'the script of this page may add more. a file is read without running it' : `the script of this page may add more, and it could not be run here (${String(still).slice(0, 120)})`   : outside ? `part of this page may come from ${outside}, outside the site, which was not requested` : '', gap = partly && missing ? partly : frames || later || partly, scan = page.unread?.length ? `this file also holds ${page.unread.join(' and ')}, and those are not read` : page.scans?.length ? `page${page.scans.length > 1 ? 's' : ''} ${page.scans.slice(0, 12).join(', ')}${page.scans.length > 12 ? ' …' : ''} of this PDF ${page.scans.length > 1 ? 'are pictures' : 'is a picture'} without text, a scan perhaps, and could not be read` : page.bare?.length ? `page${page.bare.length > 1 ? 's' : ''} ${page.bare.slice(0, 12).join(', ')}${page.bare.length > 12 ? ' …' : ''} of this PDF gave${page.bare.length > 1 ? '' : ''} no text. ${page.bare.length > 1 ? 'they' : 'it'} may be blank or a scan, and pdfimages, which could tell, is not installed` : '', torn = [doc.cut ? `the page breaks off ${doc.cut}, so something may be missing at its end` : '', scan, ...gaps].filter(Boolean).join('; '), sums = doc.lossy ? `${doc.lossy} formula${doc.lossy > 1 ? 's are' : ' is'} set in a way that one line of text cannot show in full` : '', drawn = page.pictures ? page.pictures > 1 ? `${page.pictures} pictures in this file have no description, and what they show is not read` : 'a picture in this file has no description, and what it shows is not read' : '', odd = [!doc.form && page.type !== 'html' && page.type !== 'pdf' && !doc.json && isXml(page.body || '') ? 'this is XML of a kind the reader does not know, printed as it is' : '', ...listOf(page.told), ...listOf(ans?.told)].filter(Boolean).join('; '), guarded = gate === 'beside' ? 'this page also has a login form. what is behind it was not read' : '';

    // a selector that fits nothing has chosen nothing, and the rest of the page is not read in its place
    if (unsaid && !doc.count && (!question || ans.exit === 1) && blank(whole)) return noPage(`${host} came out empty: ${unsaid}.`);
    const words = [r.keep && `--keep ${r.keep}`, r.remove && `--remove ${r.remove}`].filter(Boolean).join(' '), idle = doc.count?.removed === 0 ? `nothing matches --remove ${r.remove}, so nothing was taken out` : '';
    if (doc.count?.kept === 0) { const open = torn || (still && !priv.file || unsure ? gap : ''); return done(open ? 'partial' : 'not_found', source, { ...(question ? { question, parts: [] } : { view: r.view, next: null }), notes: [gap, torn].filter(Boolean) }, say(`${open ? `[PARTIAL: ${open}]\nNOT FOUND in the part that was read` : 'NOT FOUND'}: nothing on "${doc.title || host}" matches --keep ${r.keep}. The rest of the page was not read`)); }
    const scoped = [idle, doc.count && (r.keep || !idle) ? `only ${r.keep ? `what matches --keep ${r.keep}` : 'the rest of the page'} was read${r.remove && !idle ? `, without what matches --remove ${r.remove}` : ''}` : ''].filter(Boolean).map(say);
    if (question) {
      // the answer may stand on a page that is only a picture
      if ((scan || gaps.length) && ans.exit === 1) ans = { ...ans, exit: 3, status: 'partial', text: `[PARTIAL: ${!scan ? 'the text does not answer, and not all of the page is in it' : page.unread ? 'the text does not answer, and part of the file could not be read' : 'the pages with text do not answer, and not every page has text'}]\n` + inPart(ans.text, doc.title) };
      // a script of the page itself that adds to it when it is scrolled, by its own words. nothing was scrolled, so what is not here may come then
      const grows = ans.exit === 1 && page.type === 'html' && !page.scrolled && !priv.file && growing(page.body || '') ? 'a script of this page adds more to it when it is scrolled, and that was not done (--scroll 20 reads further)' : '';
      if (grows && !unsure) ans = { ...ans, exit: 3, status: 'partial', text: `[PARTIAL: what was read does not answer, and ${grows}]\n` + inPart(ans.text, doc.title) };
      if (unsure && ans.exit === 1) ans = { ...ans, exit: 3, status: 'partial', text: `[PARTIAL: what was read does not answer, and not all of the page was: ${gap}]\n` + inPart(ans.text, doc.title) };
      // the same of one part of a question, where another part was answered
      if (ans.exit === 3 && (unsure || torn || scan || gaps.length)) ans = { ...ans, text: ans.text.replace(/\n\[PARTIAL[^\n]*\]$/, t => t.replaceAll('nothing on the page answers', 'nothing in the part that was read answers')) };
      if (ans.exit === 3 && (unsure || torn || scan || gaps.length)) ans = { ...ans, text: ans.text.replace(ALL_OF_IT, t => t + ' that was read') };
      // what the caller asked to wait for did not come. what stands there meanwhile may be the old state of it
      if (page.unready && ans.exit === 0) ans = { ...ans, exit: 3, status: 'uncertain', text: ans.text + `\n[UNCERTAIN: ${page.unready}, so this may not be what the page says in the end]`, units: ans.units.map(u => ({ ...u, state: u.state === 'none' ? 'none' : 'partial', why: [...(u.why || []), page.unready] })) };
      // an answer that stands there is one. but the newest, the cheapest or all of them may have been in what is missing
      if ((unsaid || gaps.length) && ans.exit === 0 && hinges(question)) ans = { ...ans, exit: 3, status: 'uncertain', text: ans.text + '\n[UNCERTAIN: this is what the page shows without the part that is missing]', units: ans.units.map(u => ({ ...u, state: u.state === 'none' ? 'none' : 'partial', why: [...(u.why || []), unsaid || gaps[0]] })) };
      const miss = ans.status === 'not_found' || !ans.units.some(u => u.passages.length), heads = miss ? outline(B, B.map((b, i) => i).filter(i => !B[i].edge && B[i].level < 4)).slice(0, 20).map(h => ({ id: id(h.at), text: h.text })) : null, L = linksOf(doc, final);
      // when it is not the whole answer, how to look at the page around it. a complete answer is left as the page has it
      // after a miss: where the page comes closest, one place of each section
      // how much a view of a place would print, in the characters that --limit counts. it is named where that is a lot (LONG)
      const sizeOf = L => print(B, L).text.length, chars = n => `${n.toLocaleString('en-US')} characters`, pricey = t => t.replace(/--text (?:has the main part of the page|prints all)/, m => { const p = parts(B), n = sizeOf(B.map((b, i) => i).filter(i => p.isMain(B[i]))); return n > LONG ? `${m} (${chars(n)})` : m; });
      const near = !miss ? [] : [...new Map((ans.near || []).map(i => [B[i].home ?? -1, i])).values()].slice(0, 3).map(i => ({ id: id(i), path: placeOf(B, i, id, final).path, text: B[i].text.length > 200 ? B[i].text.slice(0, B[i].text.lastIndexOf(' ', 200)) + ' …' : B[i].text, section_characters: sizeOf(sectionShown(B, i)) }));
      // the call that a hint is about: what goes only with a question has to go with it
      const instead = `in place of the question${r.more && r.max ? say(', --more and --max') : r.more ? say(' and --more') : r.max ? say(' and --max') : ''}`;
      const spot = !secret && ans.exit === 3 && [...ans.units].sort((a, b) => (a.state === 'full') - (b.state === 'full')).flatMap(u => u.passages).find(p => p.id !== undefined), aside = r.space ? say(' --space ') + r.space : '';
      // lines from several sections: no one of them is the place to look at, and --more reads on around them all
      const homes = new Set(ans.exit === 3 ? ans.units.flatMap(u => u.passages.flatMap(p => p.lines)).filter(l => B[l.id]).map(l => B[l.id].kind === 'h' ? l.id : B[l.id].home ?? -1) : []), again = r.more || /--more[^\n]*\]$/.test(ans.text);
      const long = spot && homes.size < 2 && B[spot.id] ? sizeOf(sectionShown(B, spot.id)) : 0, there = spot && say('--section ') + id(spot.id) + aside + ' ' + instead;
      // --text has only the main part of the page. where a line stands elsewhere, or is hidden, it takes --rest too
      const isMain = parts(B).isMain, given = [...new Set(ans.units.flatMap(u => u.passages.flatMap(p => p.lines)).map(l => l.id))].filter(i => B[i]), inText = given.every(i => isMain(B[i])), whole_ = t => inText ? pricey(t) : t.replace('--text prints all', '--text and --rest print all');
      // after --more: which of those sections go on, each with the call that prints it whole, and whether hidden text is left. it makes no doubt about the answer
      const by = r.more && ans.exit !== 1 ? ans.beyond : null, rest_ = by?.veiled ? (n => `${say('--rest')} prints it${n > LONG ? ` (${chars(n)})` : ''}${by.open.length ? ' the same way' : `, ${instead}`}`)(sizeOf(B.map((b, i) => i).filter(i => !isMain(B[i])))) : '', name_ = h => (B[h].kind === 'h' ? B[h].text : B[h].path.at(-1) || '').slice(0, 60);
      const goes = !by?.open.length ? '' : secret ? `more stands in those sections, ${say([by.open.some(x => x.rest.some(i => isMain(B[i]))) ? '--text' : '', by.open.some(x => x.rest.some(i => !isMain(B[i]))) ? '--rest' : ''].filter(Boolean).join(' and '))} prints it, ${instead}` : `more stands in ${by.open.length > 1 ? 'these sections' : 'this section'}: ${by.open.slice(0, 3).map(({ at: h }) => `${say('--section')} ${id(h)}${aside} (${[name_(h), chars(sizeOf(sectionShown(B, h)))].filter(Boolean).join(', ')})`).join(', ')}${by.open.length > 3 ? ` and ${by.open.length - 3} more` : ''}, ${instead}`;
      const beyond = !by ? [] : [by.missed ? say('not all that --more finds fits into --max') : '', goes, by.veiled ? `text that is hidden on the page is left in those sections, ${rest_}` : '', goes || by.veiled || by.missed ? '' : unsure || torn || scan || gaps.length ? 'nothing more of those sections was read' : SPENT].filter(Boolean);
      // a reply that says it is all of a short page has nothing around it to read on in. what it leaves out all the same, a heading of its own, a menu, hidden
      // text, is named with the view that prints it, and where nothing is left there is no other call to make
      const whole_page = !r.more && !r.at.section && ans.exit === 3 && ALL_OF_IT.test(ans.text), lines_ = whole_page ? ans.units.flatMap(u => u.passages.flatMap(p => p.lines)).filter(l => !l.cut && B[l.id]) : [], had = new Set(lines_.map(l => l.id)), heads_ = new Set(lines_.flatMap(l => B[l.id].path));
      const left_ = whole_page ? B.filter((b, i) => b.text.trim() && !b.data && !had.has(i) && !(b.kind === 'h' && heads_.has(b.text))) : [], kind_ = b => b.hidden ? 'hidden text' : /^(?:h|button|option)$/.test(b.kind) ? 'headings and labels' : b.edge ? 'menus, footers and the like' : 'other lines';
      const views_ = [['--text', isMain], ['--rest', b => !isMain(b)]].map(([v, f]) => [v, f, [...new Set(left_.filter(f).map(kind_))]]).filter(([, , K]) => K.length).map(([v, f, K]) => `${K.join(', ')}: ${say(v)} (${chars(sizeOf(B.map((b, i) => i).filter(i => f(B[i]))))})`);
      const around = !spot ? '' : whole_page ? views_.length ? `; except for ${views_.join(' and ')}, ${instead}` : '' : beyond.length ? beyond.map(x => '; ' + x).join('') : homes.size > 1 ? say(!again ? '; around it: add --more to this call' : inText ? pricey(`; ${MAIN}`) : '') : long > LONG ? `${again ? '' : say('; around it: add --more to this call')}; ${there} has ${chars(long)}` : `; around it: ${there}${again ? '' : say(', or add --more')}`;
      // and where to look next: a page it links to, the whole discussion, or a short walk. only its name is known, so it is told apart from what the page says
      const way = { origin: /^https?:/.test(final) ? new URL(final).origin : '', keeps: priv.plainNames ? ' in the same way' : (r.cache === 'no' ? ' --cache no' : '') + aside + (r.browser === 'never' ? ' --browser never' : ''), tool: 'publicOnly' in priv, code: !!priv.plainNames, alone: !!priv.cap, section: !!r.at.section };
      const step = ans.exit === 1 || ans.exit === 3 ? nextStep(ans, miss, L) : null, onward = step ? toldNext(step, way) : '';
      const size_ = miss ? parts(B).size : 0, open_ = size_ > 0 && size_ <= 1200 ? say(`--text (${size_.toLocaleString('en-US')} characters), --find "words"`) : say('--outline, --find "words"');
      // --more has nothing to read on from after a miss, so a long section is opened at the place, a little before it, and goes on from there
      const toldNear = n => { const i = +n.id.split(':')[1], L = sectionShown(B, i), k = L.indexOf(i), far = n.section_characters > LONG, at = far ? id([2, 1, 0].map(n => k - n).filter(n => n >= 0 && (n === k || B[L[n]].kind !== 'h' && sizeOf(L.slice(n, k + 1)) <= ROOM.near)).map(n => L[n])[0]) : n.id, of = [n.path.at(-1)?.slice(0, 60), far && `${chars(n.section_characters)} in all`].filter(Boolean).join(', '); return `${say('--section')} ${at}${aside}${far ? say(` --from ${at} --limit ${ROOM.near}`) : ''}${of ? ` (${of})` : ''}`; };
      const look = spot ? around + (onward ? '; ' + onward : '') + ']' : miss && B.length ? `\n[${near.length && !secret ? `nearest, for you to check, not taken as an answer: ${near.map(toldNear).join(', ')}, in place of the question; or ` : 'to look yourself: '}${onward ? onward + '; or ' : ''}${open_}]` : '', own_ = ans.text.replace(/\n\[[^\n]*\]$/, t => ans.exit === 3 || /--text prints all/.test(t) ? say(whole_(t)) : t), own = !look && onward && /\n\[(?:UNCERTAIN|PARTIAL)[^\n]*\]$/.test(own_) ? own_.replace(/\]$/, `; ${onward}]`) : own_;
      // a picture without a word about it, right beside what was printed: it may show what the text only points to
      const at_ = ans.exit ? [] : ans.units.flatMap(u => u.passages.flatMap(p => p.lines.map(l => l.id))), mute = at_.length && (doc.media || []).some(m => m.mute && !m.hidden && at_.some(i => Math.abs(m.at - i) < 2 && B[i]?.home === (B[m.at] || B[i])?.home)) ? 'a picture without a description stands beside this, and what it shows is not read' : '';
      const told = ans.text.startsWith('[PARTIAL: what was read'), lead = elsewhere || still || missing ? page.unready && ans.text.includes('so this may not be what') ? '' : partly : ans.exit ? frames || later : '', notes = [told && ans.text.includes(lead) ? '' : lead, ans.exit ? guarded : '', ans.exit ? torn : '', ans.exit ? drawn : '', ans.exit ? odd : '', ...(ans.exit ? scoped : idle ? [scoped[0]] : []), ...(spot ? [] : beyond)].filter(Boolean), beside = ans.exit ? [spoken_].filter(Boolean) : [partly, guarded, torn, odd, mute, spoken_].filter(n => n && !notes.includes(n));
      // "where can i download it" is answered by where the link leads. the words of the page alone would not tell
      const led = miss || !asksLink(question) ? [] : linksFor(L, ans.units, question).map(({ l, i }) => `${l.label} → ${l.address}${secret ? '' : ` (${id('L' + i)})`}`);
      // a page without a title, one that another address led to, or one that was reached by a link or a feed of the address that was given, says where this was read. it is the last line: the first one is a line of the
      // page or says that there is none, and nobody has to look further to tell them apart
      const level = u => u.replace(/#.*$/, '').replace(/\/$/, ''), whence = !priv.file && !doc.named && (!doc.title || via || level(final) !== level(printable(url))) ? `\nURL: ${clean(final.replace(/#.*$/, '')).replace(/\s+/g, ' ')}` : '';
      // the reasons, for the one who asks for them
      const reasons = r.why ? ans.why?.() || [] : null, sheets = r.why && page.type === 'html' ? outsideSheets(page.body || '') : 0, tidied = x => ({ ...(secret || x.id === undefined ? {} : { id: id(x.id) }), under: x.under, why: x.why });
      const answerParts = pointers(evidence(ans.units, B, id, final, L.map((l, i) => ({ ...l, id: id('L' + i) })), acrossPassages(B, ans.units)));
      return done(ans.status, source, { question, ...(reasons ? { why: { parts: reasons.map(w => ({ ...w, taken: w.taken.map(tidied), passed: w.passed.map(tidied) })), unread_sheets: sheets } } : {}), notes: [partly, grows, guarded, torn, drawn, odd, mute, spoken_, ...scoped, ...beyond, ...ans.units.flatMap(u => u.cautions || [])].filter(Boolean), ...(ans.scope ? { scope: ans.scope } : {}), parts: answerParts, ...(heads ? { sections: heads, nearest: near } : {}), ...(step ? { next_step: step } : {}) }, (spot ? own.replace(/\]$/, '') : own) + look + (notes.length ? `\n[${notes.join('; ')}]` : '') + (led.length ? `\n[link${led.length > 1 ? 's' : ''}: ${led.join('; ')}]` : '') + (beside.length ? `\n[note: ${beside.join('; ')}]` : '') + (reasons ? '\n' + (reasons.length ? toldWhy(reasons, i => secret || i === undefined ? '' : id(i), sheets) : '[why: the answer was read from the data of the page, not from its text]') : '') + whence, ans.exit);
    }

    // what may be asked after this, when that would be taken as it is told here. a login, a page that is not to be kept, a file and a crawl lead nowhere from
    // here, and neither does a site that said no. a view of this very page asks nobody anything new
    function nextStep(ans, miss, L) {
      if (login || unkept || r.got || priv.page || page.barred || sinceRead(question)) return null;
      if (page.type === 'html' && !doc.json && !doc.count && !r.at.section && !r.max && !r.more && !r.why && B.filter(b => b.by).length > 2 && threadOf(page.body || '').list.length > 2) return { do: 'thread', view: 'thread' };
      if (priv.file || r.cache === 'only' || !/^https?:/.test(final) || store.resting?.(final)) return null;
      const here = [final, printable(url), ...(via ? [via.page] : [])], lacks = miss ? null : ans.units.flatMap(u => [...(u.sought || u.missing || []), ...(u.state === 'none' ? [u.part] : [])]), printed = new Set(ans.units.flatMap(u => u.passages.flatMap(p => p.lines.map(l => l.id)))), byId = !secret && !doc.count && !via;
      const found = linksWorth({ question, title: doc.title || '', L, B, here, missing: lacks, printed, most: priv.cap ? 1 : 2, open: l => !store.barred?.(l.address) && !store.resting?.(l.address) });
      if (found.length) return { do: byId ? 'follow' : 'read', links: found.map(({ n, ...l }) => ({ ...(byId ? { link: id('L' + n) } : {}), ...l })) };
      // a page that says little and leads on: its site may be walked, as far as is said here. a walk keeps copies and runs no script
      return miss && !secret && !via && new URL(final).origin === new URL(url).origin && !doc.count && !r.space && !r.lang && !priv.cap && page.via !== 'browser' && r.browser !== 'always' && leadsOn(L, B, here, parts(B).size) ? { do: 'crawl', pages: 8 } : null;
    }
    // a picture or a print of the page, for the one who asked for it on the command line. it says nothing of any question
    if (priv.shot) {
      const { data, error, ...size } = got.shot || {}, kind = priv.shot === 'pdf' ? 'pdf' : 'picture', art = size.art, lost_ = art ? Math.max(art.broken, art.blank - art.outside - art.deeds - art.over - art.refused) : 0, came_ = art ? art.loaded - (lost_ - art.broken) : 0, left_ = art ? [[art.outside, 'from another site'], [art.deeds, 'whose address may change something'], [art.over, 'over the limit of 40 pictures and 15 MB'], [art.refused, 'that the site refused, now or in the last 15 minutes'], [lost_, 'that did not come or are broken'], [art.late, 'that load only when scrolled to (--scroll 5)']].filter(([n]) => n > 0) : [], short = [art && left_.length ? `${came_} picture${came_ === 1 ? '' : 's'} of the page loaded. Not in it: ${left_.map(([n, why]) => `${n} ${why}`).join(', ')}` : '', torn, partly && (missing || still) ? partly : '', page.barred ? '' : later, size.cut ? `it holds ${size.cut}` : '', size.panel || '', priv.shot !== 'view' && (page.rows_kept || page.sparse) && !(partly && missing) ? 'a list in the page keeps only the rows in sight, and the others are not in it' : ''].filter(Boolean), notes = [...short, art && !left_.length ? `${came_} picture${came_ === 1 ? '' : 's'} of the page loaded` : '', ...(partly && !(missing || still) ? [partly] : []), size.art ? '' : size.pictures ? `${size.pictures} picture${size.pictures > 1 ? 's' : ''} of the page ${size.pictures > 1 ? 'were' : 'was'} not loaded, and the places are empty` : '', size.fonts ? `${size.fonts} web font${size.fonts > 1 ? 's were' : ' was'} not loaded, so letters may look different and signs drawn with a font may be missing` : '', priv.shot === 'view' && page.rows_kept ? 'a list in the page keeps only the rows in sight' : '', guarded, spoken_].filter(Boolean);
      if (!data) return noPage(`${host} was read, but no ${kind} of it could be made${error ? ': ' + error : ''}.`); const what = kind === 'pdf' ? `${size.pages} page${size.pages === 1 ? '' : 's'}, laid out for paper` : `${size.width} × ${size.height} pixels${priv.shot === 'view' && size.of > size.height ? size.top > 0 ? `, from ${size.top} to ${size.top + size.height} of a page ${size.of} high` : page.scrolled ? `, a page ${size.of} high after ${page.scrolled} screens of scrolling in it` : `, the top of a page ${size.of} high` : priv.shot === 'view' && page.scrolled ? `, after ${page.scrolled} screens of scrolling` : ''}`;
      return { ...done(short.length ? 'partial' : 'ok', source, { view: priv.shot === 'pdf' ? 'pdf' : priv.shot === 'full' ? 'full_page' : 'screenshot', ...(kind === 'pdf' ? { pages: size.pages } : { width: size.width, height: size.height, page_height: size.of, ...(priv.shot === 'view' ? { from_top: size.top || 0 } : {}) }), notes }, `${doc.title ? guard(doc.title) + '\n' : ''}${final}\n${kind === 'pdf' ? 'pdf' : 'png'}, ${what}${notes.map((x, i) => `\n[${i < short.length ? 'PARTIAL' : 'note'}: ${x}]`).join('')}`), file: data };
    }
    // the page itself
    if (r.land && (page.place || r.hash)) { const spot = spotOf(B, page.place || r.hash); if (spot >= 0) { r.at = { section: { copy: name, at: spot, skip: 0 } }; r.view = 'section'; r.section = id(spot); } }
    const { limit } = r, md = r.view === 'markdown', part = r.at.section, what = part ? 'section' : r.view, { isMain, left, size } = parts(B), every = B.map((b, i) => i), from = r.at.from?.at ?? 0, skip = r.at.from?.skip || 0;
    for (const f of ['section', 'from']) if (r.at[f] && !(/^(?:links|media|fields?|meta|cards|form|thread|regions)$/.test(what) ? true : B[r.at[f].at])) wrong(`there is no ${r[f]}: this copy ends at ${id(B.length - 1)}`);
    const days = s => s < 90 ? s + ' s' : s < 5400 ? Math.round(s / 60) + ' min' : s < 172800 ? Math.round(s / 3600) + ' h' : Math.round(s / 86400) + ' days', title = guard(doc.title || host);
    const when = `${secret ? '' : `copy ${name}, `}${priv.file ? 'read' : 'fetched'} ${source.fetched.slice(0, 16).replace('T', ' ')} UTC${priv.file ? ' from this machine, nothing fetched' : asked ? login ? ' with a login file, not kept' : secret ? ', not kept' : '' : `, ${days(source.age_seconds)} ago`}`, head = `${title}\n${final}\n[${when}]\n\n`;
    const matter = `---\ntitle: ${JSON.stringify(title)}\nurl: ${JSON.stringify(final)}\n${doc.desc ? `description: ${JSON.stringify(doc.desc)}\n` : ''}fetched: ${source.fetched}\n${secret ? '' : `copy: ${name}\n`}---\n\n`;
    const nf = n => n.toLocaleString('en-US'), quote = s => /^[\w.:+-]+$/.test(s) ? s : `'${s.replace(/'/g, `'\\''`)}'`, mark = priv.as ? ['--as', priv.as] : priv.all ? ['--json'] : [];
    const picks = ['keep', 'remove', 'space'].flatMap(k => r[k] ? ['--' + k, quote(r[k])] : []);
    // the call that goes on from a cut. where no copy is kept there is nothing to go on in, and no id to name
    const unkept_ = login ? 'a page read with a login is not kept' : unkept ? 'the site led here through an address with a key or an invitation in it, and no copy of that is kept. --limit prints more at once' : '--cache no keeps no copy to go on in', onward = (n, opts) => { if (secret) return { to: null, call: 'nothing: ' + say(unkept_) }; const to = id(n.at) + (n.skip ? '+' + n.skip : ''); return { to, call: say([...opts, ...picks, '--from', to, ...(limit < Infinity ? ['--limit', limit] : [])].join(' ')) }; };
    const finish = (exit, more, text) => { const open = torn || (still && !priv.file || missing ? partly : ''); if (open && exit === 1) text = `[PARTIAL: ${open}]\n${what === 'changes' ? text : inPart(text)}`; const lead = open && exit === 1; if (open) exit = 3; return done(exit === 1 ? 'not_found' : exit ? 'partial' : 'ok', source, { view: what === 'text' && r.rest ? 'rest' : what === 'text' ? 'page' : what === 'markdown' ? r.rest ? 'rest' : 'page' : what, notes: [partly, guarded, torn, sums, drawn, odd, spoken_, ...scoped].filter(Boolean), ...more }, text + [open && !lead ? 'PARTIAL: ' + open : '', open === partly ? '' : partly, guarded, sums, drawn, odd, spoken_, ...scoped].filter(Boolean).map(n => `\n[${n}]`).join('')); };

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
      if (what === 'cleaned' && (page.type !== 'html' || doc.json)) wrong(`--cleaned is about html, and this page is ${doc.json ? 'json' : page.type}. --text prints it`); if (isOffice(page.type)) wrong(`the source of a ${page.type} file is no text. --text or --markdown prints what is in it`); if (page.type === 'pdf') wrong('the source of a PDF is no text. --text prints what it says');
      const body = page.body || '', all = what === 'source' ? sourceOf(body, page.type === 'html') : cleaned(r.chosen ? select(body, r.chosen).html : body); if (skip && skip >= all.text.length) wrong(`${r.from} starts past the end of it`); if (!all.text.trim()) return finish(1, { markup: '', next: null }, 'NOT FOUND: there is nothing left to print');
      const room = limit < Infinity ? limit : 20000, got = slice(all.text, skip, room), next = got.next && onward({ at: 0, skip: got.next }, ['--' + what, ...mark]), veils = what === 'cleaned' ? doc.page.filter(b => b.hidden).length : 0, notes = [what === 'source' && page.via === 'browser' ? 'this is the page as the browser built it, not what the server sent' : '', all.secrets ? `${nf(all.secrets)} value${all.secrets > 1 ? 's' : ''} that could open a session ${all.secrets > 1 ? 'are' : 'is'} left out` : '', veils ? `${veils > 1 ? `${nf(veils)} passages are` : 'a passage is'} hidden on the page. what a tag hides is marked hidden here, what a style sheet hides is not` : ''].filter(Boolean);
      const res = finish(next ? 3 : 0, { markup: got.text, from: skip, of: all.text.length, next: next?.to || null }, `${title}\n${final}\n[${when}; ${what === 'source' ? 'the source as text' : 'the markup without scripts, styles and forms, as text'}, characters ${nf(skip)} to ${nf(skip + got.text.length)} of ${nf(all.text.length)}]\n\n` + guard(got.text) + (next ? `\n[PARTIAL: ${nf(all.text.length - got.next)} characters more, ${next.call}]` : '') + notes.map(n => `\n[${n}]`).join('')); return { ...res, data: { ...res.data, notes: [...res.data.notes, ...notes] } };
    }
    if (/^(?:text|markdown|section)$/.test(what)) {
      const inside = part ? section(B, part.at) : every, only = r.rest, veiled = part && B[part.at].hidden;
      if (r.at.from && !inside.includes(from)) wrong(`${r.from} is not in the section of ${r.section}`);
      const list = (part ? sectionShown(B, part.at) : inside.filter(i => isMain(B[i]) !== !!only)).filter(i => i >= from), start = list[0] === from ? skip : 0;
      if (skip && start && skip >= (B[from].lay || B[from].text).length) wrong(`${r.from} starts past the end of that passage`);
      if (!list.length) return finish(1, { blocks: [], next: null }, `NOT FOUND: ${only ? 'this page has nothing beside its main part' : r.at.from ? 'nothing of that comes after ' + r.from : doc.count && B.some(b => b.hidden) ? `what was chosen is hidden on the page, ${say('--rest')} prints it` : doc.count ? 'what was chosen has no text' : 'this page has no text'}${from || only || !doc.data.length ? '' : '. its scripts hold data that a question can reach'}`);
      const L = linksOf(doc, final), anchors = md && !secret ? new Map() : null; if (anchors) for (const l of L) if (l.at >= 0) anchors.set(l.at, [...(anchors.get(l.at) || []), l]); const got = print(B, list, { md, limit, skip: start, links: anchors }), own = records(B, list, id, isMain, { skip: start, next: got.next }), blocks = secret ? own : own.map(b => { const at = +b.id.split(':')[1], l = L.map((x, i) => x.at === at ? id('L' + i) : '').filter(Boolean); return l.length ? { ...b, links: l } : b; });
      const opts = [...(part ? ['--section', r.section] : []), ...(only ? ['--rest'] : []), ...(md ? ['--markdown'] : priv.all ? mark : part ? [] : ['--text'])], cut = got.next, next = cut && onward(cut, opts);
      const adrift = md ? L.filter(l => l.unplaced).length : 0, veil = part || only ? [] : B.filter(b => b.hidden && !isMain(b) && b.text.length), under_ = veil.reduce((n, b) => n + b.text.length, 0), over = part ? null : { characters: only ? size : left, ...(veil.length ? { hidden_passages: veil.length, hidden_characters: under_ } : {}), page_data: doc.data.length, ...(adrift ? { links: adrift } : {}) }, unseen = part && !veiled ? inside.filter(i => B[i].hidden).length : 0;
      const notes = next ? [`PARTIAL: cut at ${nf(limit)} characters, it goes on with ${next.call}`] : [over?.characters ? `left out: ${only ? `${nf(over.characters)} characters of the main part (${say('--text')})` : `${[veil.length ? `${nf(under_)} characters in ${nf(veil.length)} passage${veil.length > 1 ? 's' : ''} hidden on the page` : '', left > under_ ? `${nf(left - under_)} characters outside the main part` : ''].filter(Boolean).join(' and ')} (${say('--rest')})`}` : '', unseen ? `${unseen} hidden passages of this section are not printed (${say('--rest')})` : '', adrift ? `${adrift} link${adrift > 1 ? 's' : ''} could not be placed on the words ${adrift > 1 ? 'they have' : 'it has'} (${say('--links')})` : '', over?.page_data && !only ? 'data inside its scripts is not printed, a question can reach it' : ''].filter(Boolean);
      return finish(next ? 3 : 0, { ...(part ? placeOf(B, part.at, id, final) : {}), blocks, ...(over ? { left_out: over } : unseen ? { left_out: { hidden_passages: unseen } } : {}), next: next?.to || null }, (md ? matter : head) + got.text + (notes.length ? `\n\n[${notes.join('; ')}]` : ''));
    }
    // a list of places: as many whole lines as fit
    const tag = x => x.hidden ? '[hidden] ' : isMain(x) ? '' : '[rest] ', shown = x => isMain(x) ? {} : { part: 'rest', ...(x.hidden ? { hidden: true, hidden_by: x.hidden } : {}) }, spot = i => i < 0 ? null : placeOf(B, i, id, final), pre = i => secret ? '' : id(i) + '  ';
    const listing = (key, all, show, shape, more, opts, none, room = limit, beforePrint) => {
      if (!all.length) return finish(1, { ...more, [key]: [], next: null }, `NOT FOUND: ${none}`);
      // a continuation opens a whole block. two excerpts starting in it must travel together.
      const rows = all.filter(x => x.at >= from), fit = []; let used = 0; for (const x of rows) { const n = show(x).length + 1; if (fit.length && used + n > room && x.at !== fit.at(-1).at) break; used += n; fit.push(x); }
      if (!rows.length) return finish(1, { ...more, [key]: [], next: null }, `NOT FOUND: nothing after ${r.from}`);
      const more_ = rows[fit.length], next = more_ && onward({ at: more_.at }, opts), ends = next ? `\n[PARTIAL: ${nf(rows.length - fit.length)} more, ${next.call}]` : '';
      beforePrint?.(fit);
      return finish(next ? 3 : 0, { ...more, [key]: fit.map(shape), next: next?.to || null }, head + fit.map(show).join('\n') + ends);
    };
    if (what === 'outline') return listing('headings', outline(B, every.filter(i => !B[i].hidden)), h => `${pre(h.at)}${tag(B[h.at])}${'#'.repeat(h.level)} ${h.text} (${nf(h.chars)})`, h => ({ id: id(h.at), level: h.level, text: h.text, characters: h.chars, address: spot(h.at).address, ...shown(B[h.at]) }), {}, ['--outline', ...mark], `"${title}" has no headings. ${say('--text')} prints it whole`);
    // search hits and records have the same source positions. print a shared note once, keeping the
    // association in each JSON record. a whole list can make up one record.
    const support = (positions, seen, needle) => {
      const context = [], extra = [], included = new Set();
      let left = 900;
      for (const i of positions) {
        for (const { at, role, label, sources } of qualifiers(B, i, needle)) {
          const b = B[at], t = b.text.replace(/\s+/g, ' ');
          if (included.has(at) || t.length > left) continue;
          const owners = sources?.filter(j => included.has(j) || positions.includes(j));
          if (owners && !owners.length) continue;
          included.add(at);
          context.push({ id: id(at), role, text: t, ...(label ? { label } : {}),
            ...(owners ? { applies_to: owners.map(j => id(j)) } : {}), ...spot(at), ...shown(b) });
          if (!seen.has(at)) {
            const path = [...(b.home !== B[i].home ? b.path || [] : []), ...(label ? [label] : [])];
            const heading = path.length ? '# ' + path.join(' > ') + ' | ' : '';
            extra.push({ at, text: '\n    ↳ ' + pre(at) + tag(b) + guard(heading + t) });
            seen.add(at);
          }
          left -= t.length + 1;
        }
        if (left <= 0) break;
      }
      return { context, extra };
    };
    if (what === 'find') {
      const hits = find(B, every, r.find), total = hits.reduce((a, h) => a + h.count, 0), squash = s => s.replace(/\s+/g, ' ').toLowerCase(), raw = !hits.length && squash(page.body || '').includes(squash(r.find.trim()));
      const owner = ownersOf(B), seen = new Set(), direct = new Set(), sources = noteSources(B, hits);
      // reserve room for each condition once. only a complete match on this page can stand in for it.
      const onPage = fit => {
        for (const h of fit) if (!h.through && h.text === B[h.at].text.normalize('NFC').replace(/\s+/g, ' ')) direct.add(h.at);
      };
      const describe = h => {
        if (h.description) return h.description;
        const result = describeHit(B, h, owner(h.at), title, r.find);
        const { context, extra } = support([h.at], seen, r.find);
        const at = sources.get(h.at), b = B[at];
        if (b && b.text.length <= 420 && !context.length) {
          const row = { at, text: b.text, column: markedColumn(B, at, h.at) };
          const source = describeHit(B, row, owner(at), title, b.cells?.find(Boolean) || b.text);
          if (source.text.length <= 540) {
            result.info.applies_to = [id(at)];
            context.push({ id: id(at), role: 'source', text: b.text, ...source.info, ...spot(at), ...shown(b) });
            if (!seen.has(at)) extra.push({ at, text: '\n    ↳ for ' + pre(at) + tag(b) + guard(source.text) });
            seen.add(at);
          }
        }
        if (context.length) result.info.context = context;
        return h.description = { ...result, extra };
      };
      const show = h => {
        const { text, extra } = describe(h), more = extra.filter(x => !direct.has(x.at)).map(x => x.text).join('');
        return `${pre(h.at)}${tag(B[h.at])}${guard(text)}${h.through ? ` (runs on to ${id(h.through)})` : ''}${h.count > 1 ? ` (${h.count} times)` : ''}${more}`;
      };
      return listing('matches', hits, show, h => ({ id: id(h.at), ...(h.through ? { through: id(h.through) } : {}), count: h.count, text: h.text, ...describe(h).info, ...spot(h.at), ...shown(B[h.at]) }), { find: r.find, count: total, in_source: raw || !!hits.length }, ['--find', quote(r.find), ...mark], `"${r.find}" is not in the text of "${title}".${raw ? ' It does stand in the source of the page, in its markup, an attribute or a script.' : ''}`, limit < Infinity ? limit : 6000, onPage);
    }
    if (what === 'records') {
      const all = recordsOf(B, doc.form === 'feed'), owner = ownersOf(B), seen = new Set();
      let last;
      const describe = x => {
        if (x.description) return x.description;
        const b = B[x.at], { columns, fields, ...info } = owner(x.at);
        const key = JSON.stringify([b.path, b.table || b.list || 0, info]), first = key !== last;
        last = key;
        if (first) seen.clear();
        const where = first ? guard(headingOf(b, info, title) || '# ' + title) + '\n' : '';
        const positions = new Set([x.at, ...x.fields.flatMap(f => f.at == null ? [] : [f.at])]);
        const { context, extra } = support(positions, seen);
        if (context.length) info.context = context;
        const row = x.fields.map(f => (f.name ? f.name + ': ' : '') + (f.value || '(empty)')).join(' | ').replace(/\n/g, ' ');
        const text = where + pre(x.at) + tag(b) + guard(row) + extra.map(y => y.text).join('');
        return x.description = { text, info };
      };
      return listing('records', all, x => describe(x).text, x => ({
        id: id(x.at), kind: x.group.kind === 'table' ? 'row' : x.group.kind, ...spot(x.at), ...describe(x).info,
        fields: x.fields.map(f => ({ name: f.name, value: f.value, ...(f.value ? {} : { empty: true }) })), ...shown(B[x.at]),
      }), {}, ['--records', ...mark], `"${title}" has no table, no list of terms and no list of names with values`, limit < Infinity ? limit : 12000);
    }
    // what is taken from the markup itself. each has a number on the page, and says so when a browser built what it was taken from
    if (/^(?:cards|form|thread|regions)$/.test(what)) {
      if (page.type !== 'html' || doc.json) wrong(`--${what} is about html, and this page is ${doc.json ? 'json' : page.type}`); const body = page.body || '', html = what !== 'regions' && r.chosen ? select(body, r.chosen).html : body, base = (() => { try { return new URL(doc.base || '', final).href; } catch { return final; } })(), room = limit < Infinity ? limit : 12000, num = x => secret ? '' : `${x.at + 1}  `, built = page.via === 'browser' ? 'taken from the page as the browser built it, not from what the server sent' : '';
      const end = (res, notes) => { const L = [...notes, built].filter(Boolean); if (!L.length) return res; const part = L.some(n => /^PARTIAL/.test(n)); return { ...res, ...(part && !res.exit ? { exit: 3, status: 'partial' } : {}), data: { ...res.data, ...(part && !res.exit ? { exit: 3, status: 'partial' } : {}), notes: [...(res.data.notes || []), ...L] }, text: res.text + L.map(n => `\n[${/^PARTIAL/.test(n) ? n : 'note: ' + n}]`).join('') }; }, flat = s => s.replace(/\n/g, ' ; ');
      if (what === 'cards') { const { groups, notes } = cardsOf(html, base, { rows: r.each, cols: r.cols }), gaps = r.cols ? notes.filter(n => /^nothing in any row/.test(n)) : [], all = groups.flatMap((g, k) => g.rows.map((x, i) => ({ ...x, nth: i, group: k, first: !i, by: g.by, of: g.rows.length }))).map((x, at) => ({ ...x, at }));
        return end(listing('records', all, x => guard(`${x.first && !r.rows ? `# ${x.of} × ${x.by}\n` : ''}${num(x)}${x.fields.map(f => `${f.name}: ${flat(f.value) || (f.url ? '' : '(empty)')}${f.more ? ' ; ' + f.more.map(flat).join(' ; ') : ''}${f.url ? `${f.value ? ' ' : ''}${[f.url, ...(f.more_urls || [])].map(u => `<${u}>`).join(' ')}` : ''}`).join(' | ')}`), x => ({ n: x.at + 1, kind: 'card', group: x.group + 1, ...(x.inside !== undefined ? { inside: x.at + 1 - (x.nth - x.inside) } : {}), ...(x.by ? { element: x.by } : {}), fields: x.fields.map(({ value, ...f }) => ({ name: f.name, value, ...(value || f.url ? {} : { empty: true }), from: f.from, ...(f.url ? { url: f.url } : {}), ...(f.more_urls ? { more_urls: f.more_urls } : {}), ...(f.date ? { date: f.date } : {}), ...(f.more ? { more: f.more } : {}) })) }), r.rows ? { rows: r.rows } : {}, [...(r.rows ? ['--rows', quote(r.rows), ...[r.col || []].flat().flatMap(c => ['--col', quote(c)])] : ['--cards']), ...mark], r.rows ? `nothing that shows fits --rows ${r.rows}` : `"${title}" repeats no boxes that name their parts. --records has tables and lists, --rows takes a selector`, room), notes.map(n => gaps.includes(n) ? 'PARTIAL: ' + n : n)); }
      if (what === 'form') { const { fields: F, notes } = askedOf(html), all = F.map((x, at) => ({ ...x, at })); return end(listing('form_fields', all, x => guard(`${x.form !== undefined && (!x.at || F[x.at - 1].form !== x.form) ? `# ${x.form ? 'form ' + x.form : 'in no form'}\n` : ''}${num(x)}${x.group ? x.group + ' > ' : ''}${x.name || '(no name)'}: ${x.type}${x.required ? ', required' : ''}${x.disabled ? ', switched off' : ''}${x.min || x.max ? `, ${x.min || '…'} to ${x.max || '…'}` : ''}${x.maxlength ? `, up to ${x.maxlength} characters` : ''}${x.options?.length ? `: ${x.options.join(' / ')}` : ''}`), ({ at, ...x }) => ({ n: at + 1, ...x, name: x.name || null }), {}, ['--form', ...mark], `"${title}" has no form a visitor can fill in`, room), notes); }
      if (what === 'thread') {
        const t = threadOf(html), all = t.list.map((x, at) => ({ ...x, at })), who = x => x.by.author || '(no name)';
        const show = x => {
          const pad = '  '.repeat(Math.min(x.depth, 8)), when = saidWhen(x.by), prev = x.at > from && all[x.at - 1];
          const up = x.to ? `, to ${x.to} ${who(t.list[x.to - 1])}` : x.lost ? ', to something not on this page' : x.by.reply_to ? `, to ${x.by.reply_to}` : '';
          const group = t.talks > 1 && prev?.talk !== x.talk ? `# discussion ${x.talk}\n` : '';
          const topic = prev?.topic !== x.topic || group && x.topic ? '# ' + guard(x.topic || title) + '\n' : '';
          const votes = x.by.votes !== undefined && x.by.votes !== '' ? `, ${x.by.votes} vote${+x.by.votes === 1 ? '' : 's'}` : '';
          const text = x.parts.map(p => p.quote ? p.text.replace(/^/gm, '> ') : guard(p.text)).filter(Boolean).join('\n') || '(no text)';
          return group + topic + `${pad}${x.n}  ${who(x)}${when ? ` (${when})` : ''}${up}${x.kind === 'post' ? ', the post' : ''}${x.by.accepted ? ', accepted' : ''}${votes}\n` +
            text.split('\n').map(l => pad + '   ' + l).join('\n');
        };
        return end(listing('comments', all, show, x => ({
          n: x.n, kind: x.kind, ...(x.topic ? { topic: x.topic } : {}), author: x.by.author || null, date: x.by.date || null,
          ...Object.fromEntries(['name', 'role', 'votes', 'reactions', 'accepted', 'at'].filter(k => x.by[k] !== undefined && x.by[k] !== '').map(k => [k === 'at' ? 'time' : k, x.by[k]])),
          reply_to: x.to ? { n: x.to, author: t.list[x.to - 1].by.author || null } : x.lost ? { n: null, missing: true } : x.by.reply_to ? { n: null, author: x.by.reply_to } : null,
          depth: x.depth, discussion: x.talk, text: x.text, ...(x.quotes.length ? { quotes: x.quotes } : {}), ...(x.parts.some(p => p.quote) ? { parts: x.parts } : {}),
        }), { discussions: t.talks }, ['--thread', ...mark], `"${title}" has no comments or replies that its markup names`, room), t.notes);
      }
      const all = regionsOf(body, r.chosen.keep || r.chosen.remove ? r.chosen : null).map((x, i) => ({ ...x, at: i })); return end(listing('regions', all, x => `${num(x)}${x.state.padEnd(7)}  ${x.element}${x.inside ? ` in ${x.inside}` : ''}, ${nf(x.words)} word${x.words === 1 ? '' : 's'}${/^--/.test(x.why) ? '' : ` (${x.why})`}`, ({ at, ...x }) => ({ n: at + 1, ...x }), {}, ['--regions', ...mark], `nothing on "${title}" was chosen, cut out or hidden by its own markup`, room), [/<link\b[^>]*\brel\s*=\s*["']?stylesheet/i.test(body) ? 'style sheets from elsewhere are not read, so more may be hidden than is said here' : '']);
    }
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
    const isLink = what === 'links', all = (isLink ? linksOf(doc, final) : mediaOf(doc, final)).map((x, i) => ({ ...x, n: i })), mine = all.filter(x => r.rest ? !isMain(x) : isMain(x)), others = all.length - mine.length, veiled = r.rest ? 0 : all.filter(x => x.hidden && !isMain(x)).length, letter = isLink ? 'L' : 'M', ref = n => secret ? null : `${name}:${letter}${n}`;
    // the same link again right after itself, or further down, is one line
    const seen = new Map(), rows = []; for (const x of mine) { const k = isLink ? x.address + '\n' + x.label : 'm' + x.n; if (seen.has(k)) { seen.get(k).again++; continue; } x.again = 0; seen.set(k, x); rows.push(x); }
    const mean = { page: '', here: '[on this page] ', other_site: '[other site] ', none: '[not a page] ' }, lineOf = isLink ? x => `${secret ? '' : ref(x.n) + '  '}${x.hidden ? '[hidden] ' : ''}${mean[x.kind]}${x.label || '(no text)'} → ${x.address}${x.again ? ` (${x.again + 1} times)` : ''}` : x => `${secret ? '' : ref(x.n) + '  '}${x.hidden ? '[hidden] ' : ''}${x.kind}${x.text ? ` "${x.text}"` : x.text === '' ? ' (decorative)' : ' (no description)'}${x.caption ? `, caption "${x.caption}"` : ''} → ${x.address || x.files?.[0]?.address || '(no address)'}${x.variants?.length ? ` | ${x.variants.map(v => v.size + ' ' + v.address).join(', ')}` : ''}${x.files?.length > (x.address ? 0 : 1) ? ` | ${x.files.map(f => f.address).join(', ')}` : ''}${x.poster ? ` | poster ${x.poster}` : ''}${x.tracks?.length ? ` | ${x.tracks.map(t => `${t.kind} ${t.language || t.label} ${t.address}`).join(', ')}` : ''}`;
    const shape = x => { const { at: b, n, edge, main, hidden, home, again, href, src, target, pos, cell, shy, secret: _, ...own } = x; return { id: ref(n), ...own, ...(isLink && target >= 0 ? { target: id(target) } : {}), ...(again ? { times: again + 1 } : {}), block: b >= 0 ? id(b) : null, section: home === undefined ? spot(b)?.section ?? null : home >= 0 ? id(home) : null, ...shown(x) }; };
    const start = r.at.from ? rows.filter(x => x.n >= from) : rows, sized = start.map(x => ({ ...x, at0: x.at })), room = limit < Infinity ? limit : 12000, fit = []; let used = 0; for (const x of sized) { const n = lineOf(x).length + 1; if (fit.length && used + n > room && x.at !== fit.at(-1).at) break; used += n; fit.push(x); }
    const key = what, rem = sized[fit.length], word = isLink ? 'links' : 'pictures, films or sounds', elsewhere_ = others ? `${nf(others)} more ${say(r.rest ? `in the main part (--${what})` : `${veiled === others ? 'hidden on the page' : `outside the main part${veiled ? `, ${nf(veiled)} of them hidden on the page` : ''}`} (--${what} --rest)`)}` : '';
    if (!fit.length) return finish(1, { [key]: [], left_out: others, next: null }, `NOT FOUND: ${r.at.from ? 'nothing after ' + r.from : `no ${word} in ${r.rest ? 'the rest' : 'the main part'} of "${title}"`}${elsewhere_ ? '. ' + elsewhere_ : ''}`);
    const to = rem && ref(rem.n), tail = rem ? say(secret ? `\n[PARTIAL: ${nf(sized.length - fit.length)} more, nothing: ${unkept_}]` : `\n[PARTIAL: ${nf(sized.length - fit.length)} more, --${what}${r.rest ? ' --rest' : ''}${priv.all ? ' --json' : ''} ${[...picks, '--from'].join(' ')} ${to}${limit < Infinity ? ' --limit ' + limit : ''}]`) : `${isLink && !secret ? `\n[${priv.file ? 'a file is read offline: read an address to open it' : doc.count ? 'read an address to open it' : `open one: ${say('--follow ID')}`}${elsewhere_ ? '; ' + elsewhere_ : ''}]` : elsewhere_ ? `\n[${elsewhere_}]` : ''}`;
    return finish(rem ? 3 : 0, { [key]: fit.map(shape), left_out: others, next: to || null }, head + fit.map(lineOf).join('\n') + tail);
  }
}

// several pages, or several files, each named by the caller. every one is read and judged for itself, and one that fails takes no other
// with it. priv.each(result, place) hears of every one as soon as it is ready, priv.signal ends the call, and with priv.loose a wrong
// address is told in its place while the others are read
export const MOST = 10, LISTED = 50, AT_ONCE = 4, REST = 500;
// what is said of where an answer comes from goes under it, and above the address that ends it
const beneath = (text, said) => { const m = /\nURL: https?:\/\/[^\n]+$/.exec(text); return m ? `${text.slice(0, m.index)}\n${said}${m[0]}` : `${text}\n${said}`; };
// a site that is left alone is known by its host. the address that an earlier call was led to is not told with it, since an older version may have shortened it
export const brief = why => why.startsWith(LED) ? 'sends the reader on to an address that refuses' : why;
export const past = why => brief(why).replace(/^sends/, 'sent').replace(/^asks/, 'asked').replace(/^shows/, 'showed').replace(/^is /, 'was ');
export async function readAll(urls, request, priv = {}) {
  const { each: hear, signal, loose, files, most = MOST, pace, book, ...inner } = priv, inputs = files || urls, what = files ? 'files' : 'addresses';
  if (!Array.isArray(inputs) || !inputs.length) return usage(`a list of ${what} is needed`); if (inputs.length > most) return usage(`at most ${most} ${what} in one call, these are ${inputs.length}`);
  for (const k of ['feed', 'api']) if (request[k] !== undefined) return usage(`--${k} opens one more address for a page, so it goes with one page`);
  for (const k of ['section', 'from', 'follow']) if (request[k] !== undefined) return usage(`--${k} names a place on one page, so it goes with one address`);
  if (request.view === 'changes') return usage('--changes compares one page with itself, so it goes with one address');
  for (const k of ['wait', 'scroll']) if (request[k] !== undefined) return usage(`--${k} is about how one page loads, so it goes with one address`);
  // nothing is asked of any page when the call itself is wrong. of a list that may hold wrong lines, only those are wrong
  let whole; try { whole = check({ ...request, url: 'http://127.0.0.1/' }); } catch (e) { if (e instanceof Wrong) return usage(e.message); throw e; }
  let checked; try { checked = inputs.map((url, i) => { if (files) return { url }; if (loose === 'list' && !/^https?:\/\/\S+$/i.test(url)) return { url: null, bad: `line ${i + 1} is not a web address. In a list each line is one, written out with https://` }; try { return check({ ...request, url }); } catch (e) { if (!(e instanceof Wrong)) throw e; const why = `address ${i + 1} of ${inputs.length}: ${e.message}`; if (loose) return { url: null, bad: why }; throw new Wrong(why); } }); } catch (e) { if (e instanceof Wrong) return usage(e.message); throw e; }
  const view = whole.view, each = { ...request, ...(view && request.limit === undefined ? { limit: 6000 } : {}) }, own = { ...inner, ...(signal ? { signal } : {}), cap: 2400, ...(whole.timeout ? { until: Date.now() + whole.timeout * 1000, span: whole.timeout * 1000 } : {}) };
  // one site gets one request at a time, with a short rest after each, and one that asks for quiet gets no other from this call
  const lines = new Map(); checked.forEach((c, i) => { const s = files ? 'files' : c.bad ? 'bad ' + i : siteOf(c.url); lines.set(s, [...(lines.get(s) || []), i]); });
  const out = Array(inputs.length), first = new Map(), queue = [...lines.values()], ready = (i, o, same) => { if (signal?.aborted) return; out[i] = o; hear?.(o, { n: i + 1, of: inputs.length, input: checked[i].bad ? null : files ? named(checked[i].url, null) : checked[i].url, ...(same === undefined ? {} : { same_as: same + 1 }) }); return pace?.(); }, nap = ms => new Promise(done => { const t = setTimeout(done, ms); signal?.addEventListener('abort', () => { clearTimeout(t); done(); }, { once: true }); });
  const work = async () => { for (let line; !signal?.aborted && (line = queue.shift());) { let hush = '', tired = false; for (const i of line) { if (signal?.aborted) return; const url = checked[i].url;
    if (checked[i].bad) { await ready(i, usage(checked[i].bad)); continue; }
    if (first.has(url)) { await ready(i, out[first.get(url)], first.get(url)); continue; } first.set(url, i);
    // what an earlier call with the same checkpoint read is told again. what it was asking for when it ended is not sent a second time by itself
    const kept_ = book?.done(i), { own: mine, ...told } = kept_?.data || {}, had = kept_ && (mine ? { ...kept_, data: told } : unnamed({ ...kept_, data: told })), src = told.source, end = src && { url: src.final, via: src.via, own: mine }, off = had && (astray(url, end) || (had.exit !== 2 ? doubtful(url, end) && DOUBT(end, ANEW) : !mine && `${told.error}`.startsWith(`${checked[i].host} ${LED}`) && `${UNSAID}. ${ANEW}`)); if (off) { const why = `${checked[i].host} ${off}`; await ready(i, result('no_page', { requested: url }, { error: why }, `NO PAGE: ${why}.`)); continue; } if (had) { await ready(i, { ...had, data: { ...had.data, earlier: true } }); continue; } if (book?.lost(i)) { const why = `${checked[i].host} was being asked when an earlier call ended. The site may have got that request, so it is not sent again from here. Read it in a call of its own`; await ready(i, result('no_page', { requested: url }, { error: why, unknown: true }, 'NO PAGE: ' + why)); continue; }
    if (files) { let page; try { page = await files.open(url); } catch (e) { await ready(i, noFile(e.message)); continue; } await ready(i, await read({ ...each }, { ...own, file: page })); continue; }
    // what asked every call to wait, this one a moment ago or another in the last 15 minutes, is not asked by a list of addresses
    const held = !hush && request.cache !== 'only' && store.resting?.(url); if (held?.wide) hush = `the site ${past(held.why)} ${store.until(held)}`;
    if (hush) { const why = `${checked[i].host} was not asked: ${hush}`; await ready(i, result('no_page', { requested: url }, { error: why }, 'NO PAGE: ' + why)); continue; }
    if (tired) await nap(REST); if (signal?.aborted) return; book?.begin(i); const got = await read({ ...each, url }, own); if (book && !signal?.aborted) book.finish(i, { ...got, data: { ...got.data, own: true } }); tired = got.data.source?.from_copy === false && request.cache !== 'only' && !local(url); if (got.status === 'no_page' && /asks to slow down|shows a bot check/.test(got.text)) hush = `an earlier page of this site ${/slow down/.test(got.text) ? 'asked to slow down' : 'showed a bot check'}`; await ready(i, got); } } };
  const all = Promise.all(Array.from({ length: AT_ONCE }, work)); await (signal ? Promise.race([all, new Promise(done => signal.aborted ? done() : signal.addEventListener('abort', done, { once: true }))]) : all);
  const cut = !!signal?.aborted; for (let i = 0; i < out.length; i++) out[i] ||= { ...result('no_page', { requested: checked[i].url }, { error: 'was not read, the call was stopped', stopped: true }, 'NO PAGE: was not read, the call was stopped') };
  // 1 says that every page was read and none of them has it, 2 that none could be read. anything else is a part
  const exits = out.map(o => o.exit), same = !cut && exits.every(x => x === exits[0]), exit = same ? exits[0] : 3, status = cut ? 'stopped' : out.every(o => o.status === out[0].status) ? out[0].status : 'mixed';
  const count = {}; for (const o of out) { const k = o.data.stopped ? 'stopped' : o.status; count[k] = (count[k] || 0) + 1; } const sum = Object.entries(count).map(([k, n]) => `${n} ${{ not_found: 'not found', no_page: files ? 'not readable' : 'no page', usage: 'wrong address', stopped: 'not read' }[k] || k}`).join(', ');
  // a page cannot pass for the head of the next one
  const text = out.map((o, i) => headed(o, { n: i + 1, of: out.length, input: checked[i].bad ? null : files ? named(checked[i].url, null) : checked[i].url })).join('\n\n'), total = `[${out.length} ${files ? 'file' : 'page'}${out.length === 1 ? '' : 's'}: ${sum}]`;
  return { exit, status, total, data: { format: FORMAT, status, exit, ...(whole.question ? { question: whole.question } : { view }), counts: count, pages: out.map(o => { const { format, ...d } = o.data; return d; }) }, text: `${text}\n\n${total}` };
}
export const headed = (o, { n, of, input, same_as }) => `== ${n}/${of} ${input === null ? 'not shown' : clean(input)} (exit ${o.exit}${o.data?.earlier ? ', read in an earlier call' : ''}${same_as ? `, the same as ${same_as}` : ''})\n${o.text.replace(/^(?=== \d+\/\d+ )/gm, ' ')}`;
