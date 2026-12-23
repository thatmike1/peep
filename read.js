#!/usr/bin/env bun
// read <address> "<question>": one call, the text on that page that answers it, and an exit code that says how completely.
// without a question it shows the page itself: whole, its outline, one section, or every place where a text stands.
import { fromHtml, fromScripts, fromPlain, refusal, wantsLogin, shell } from './src/page.js';
import { saved, save, plain, browser, sites, learn, stop } from './src/get.js';
import { answer } from './src/answer.js';
import { siteOf } from './src/site.js';
import { stem } from './src/lex.js';
import { HELP, TOPICS } from './src/help.js';
import { parts, parseId, section, outline, find, print, records, evidence, placeOf, clean } from './src/view.js';

let json = false, source;
const data = (status, exit, more) => JSON.stringify({ format: 'web-reader/1', status, exit, ...(source ? { source } : {}), ...more }, (k, v) => typeof v === 'string' ? clean(v) : v);
// a fault in the reader must never look like "not found", and an uncaught error would exit with 1
const fault = e => { const why = `the reader itself failed (${String(e?.message || e).slice(0, 160)}). This says nothing about the page.`; console.log(json ? data('no_page', 2, { error: why }) : 'NO PAGE: ' + clean(why)); process.exit(2); };
process.on('uncaughtException', fault); process.on('unhandledRejection', fault);
const out = async (s, code = 0) => { await Bun.write(Bun.stdout, clean(s.trimEnd()) + '\n'); process.exit(code); };
const usage = why => out(json ? data('usage', 64, { error: why }) : why, 64);
const noPage = why => out(json ? data('no_page', 2, { error: why }) : 'NO PAGE: ' + why, 2);

const KNOWN = /^--(?:more|fresh|stop|debug|help)$|^-h$/, NEW = /^--(?:text|markdown|rest|outline|json)$/, VALUE = /^--(find|section|from|limit)(?:=([^]*))?$/;
const args = process.argv.slice(2), flags = new Set(), words = [], given = {}, plainWord = a => !/^--?[a-z]/i.test(a);
for (let i = 0; i < args.length; i++) { const a = args[i], v = VALUE.exec(a);
  // "read <address> what does --json do": between the words of a question an option is one of its words
  const next = args[i + 1] ?? '', inside = words.length > 1 && !given.find && args.slice(i + 1).some(plainWord) && (!v ? NEW.test(a) : v[2] === undefined && (v[1] === 'find' ? words.length > 2 || (args.length > i + 2 && plainWord(args[i + 2])) : !/\d/.test(next)));
  if (KNOWN.test(a) || (NEW.test(a) && !inside)) flags.add(a); else if (v && !inside) { given[v[1]] = v[2] ?? args[++i]; if (given[v[1]] === undefined) given[v[1]] = ''; } else words.push(a); }
json = flags.has('--json');
const [url0, ...rest] = words, has = f => flags.has('--' + f), view = ['outline', 'find', 'section'].filter(v => v in given || has(v));
if (has('help') || flags.has('-h')) await out(TOPICS[url0] || HELP);
if (has('stop') && !url0) await out(await stop() ? 'browser closed' : 'no browser was running');
const question = rest.join(' ').trim(), odd = rest.some(a => /\s/.test(a.trim())) && rest.find(a => /^--?[a-z][\w-]*$/i.test(a));
if (odd) await usage(`unknown option ${odd}, see --help`);
const page_ = view[0] || (['text', 'markdown', 'rest', 'from'].some(f => has(f) || f in given) ? 'page' : json && url0 && !question ? 'page' : ''), md = has('markdown');
if (!url0 || (!question && !page_)) await usage('usage: read <address> "<question>" [--more] [--fresh]   or   read <address> --text   (--help for the rest)');
if (question && page_) await usage(`a view of the page takes no question: leave out ${view[0] ? '--' + view[0] : ['text', 'markdown', 'rest', 'from'].filter(f => has(f) || f in given).map(f => '--' + f).join(', ')} or the question`);
if (question && 'limit' in given) await usage('--limit goes with a view of the page, not with a question');
if (view.length > 1) await usage(`one view at a time: --${view.join(' or --')}`);
if (page_ && has('more')) await usage('--more goes with a question. a view goes on with --from');
if ((has('text') && md) || (has('rest') && view.length)) await usage(has('rest') && view.length ? `--rest goes with --text or --markdown, --${view[0]} looks everywhere` : 'either --text or --markdown');
if ('find' in given && !given.find.trim()) await usage('--find needs the words to look for');
const limit = 'limit' in given ? /^\d+$/.test(given.limit) && +given.limit >= 200 ? +given.limit : await usage('--limit needs a number of characters, 200 or more') : Infinity;
const ids = {}; for (const f of ['section', 'from']) if (f in given) { ids[f] = parseId(given[f]); if (!ids[f]?.copy) await usage(`--${f} needs an id like k3f9z:12, as --outline and --find print them`); }
const named = ids.section || ids.from; if (ids.section && ids.from && ids.section.copy !== ids.from.copy) await usage('the two ids are from different copies of the page');
if (named && has('fresh')) await usage('an id belongs to a saved copy, so it does not go with --fresh. look the place up again');
// somebody's signed-in session, written into the address
const SESSION = /[;?&#](?:(?:j|php|asp(?:\.net)?_?)?sess(?:ion)?(?:[_-]?(?:id|key|token))?|sid|cookies?|(?:access|auth|id|refresh|bearer|session)[_-]?token|jwt|cftoken|cfid)=./i;
let url, host; try { const u = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(url0) ? url0 : 'https://' + url0); if (!/^https?:$/.test(u.protocol)) throw 0; if (u.username || u.password) await usage('the address carries a user name or password, and this reader sends none'); if (SESSION.test(u.pathname + u.search + u.hash)) await usage('the address carries a session or access token, and this reader sends none'); url = /^https?:\/\//i.test(url0) ? url0 : 'https://' + url0; host = u.host; } catch { await usage(`not a web address: ${url0}`); }

const began = performance.now(), more = has('more');
const parse = p => { const d = p.type === 'html' ? fromHtml(p.body || '') : fromPlain(p.body || '', p.type === 'pdf'); d.blocks.forEach((b, i) => { b.id = i; }); d.page = [...d.blocks]; d.data = fromScripts(d.scripts); d.site = stem(siteOf(url).split('.')[0]); d.size = d.blocks.reduce((a, b) => a + (b.edge ? 0 : b.text.length), 0); return d; };
// what a page said no with. a login form counts, unless the page answers the question beside it. a view is content with any page
// that is more than the shell of one
const attempt = page => { const doc = parse(page); let no = refusal(page, doc); const ans = no ? null : question ? answer(doc, question, { more, all: json }) : { exit: page.via !== 'browser' && shell(page, doc) === 2 ? 1 : 0 }; if (!no && !(question && ans.exit === 0) && !named && wantsLogin(page, doc, url)) no = 'asks for a login'; return { page, doc, no, ans }; };
// of a refusal only the refusal is kept, not what the page held
const PASSING = new Set([0, 404, 410, 500, 502, 504]), refused = r => ({ status: r.page.status, type: 'text', via: r.page.via, refused: r.no, ...(r.page.blocked ? { blocked: r.page.blocked } : {}), body: '' });
const RANK = { 0: 3, 3: 2, 1: 1 }, rank = r => r.no ? 0 : RANK[r.ans.exit];
const copyOf = p => Bun.hash(url + '\n' + (p.body || '')).toString(36).slice(0, 5);

let copy = saved(url, named ? { any: true } : undefined);
// trouble on this machine is not the page's answer. older copies kept it as if it were
if (copy?.refused && /is not installed|could not convert|^timed out/.test(copy.refused)) copy = null;
if (named && (!copy || copy.refused || copyOf(copy) !== named.copy)) await usage(`copy ${named.copy} of this page is not here any more${copy && !copy.refused ? ', a newer one took its place' : ''}. look the place up again with --outline or --find`);
let res = copy && attempt(copy), asked = false;
// a server that said no is not asked twice. a file with nothing in it said nothing
if (!res || (has('fresh') && (!res.no || /^sent /.test(res.no)))) {
  asked = true; res = sites()[host] === 'browser' ? null : attempt(await plain(url));
  // the browser is for a page that was served and is empty until its script runs. a refusal ends here
  const empty = res && !res.no ? shell(res.page, res.doc) : 0;
  if (!res || (empty && res.ans.exit !== 0)) {
    const b = attempt(await browser(url));
    if (!b.no && !b.page.error && (!res || b.doc.size > res.doc.size * 1.5)) learn(host, 'browser');
    if (!res) res = b;
    else if (!b.no && rank(b) >= rank(res)) res = b;
    else if (b.no && !b.page.error && res.ans.exit === 1) res = b;
    else if (empty === 2 && res.ans.exit !== 0) res = { ...b, no: b.no || 'is empty until its script runs' };
  }
  // copies are kept, and so is a refusal, so that the next question does not knock again. trouble on the way is not a refusal
  if (!res.no) save(url, res.page); else if (!res.page.passing && !PASSING.has(res.page.status)) save(url, refused(res));
}
const { page, doc, ans } = res, B = doc.page, name = copyOf(page), id = i => name + ':' + i, final = page.url || url, at = asked || !page.at ? Date.now() : page.at;
let no = res.no; if (!no && !question && ans.exit === 1) no = 'is empty until its script runs';
source = { requested: url, final, title: no ? '' : doc.title || '', description: no ? '' : doc.desc || '', type: page.type || '', http: page.status || null, via: page.via || '', fetched: new Date(at).toISOString(), age_seconds: Math.max(0, Math.round((Date.now() - at) / 1000)), from_copy: !asked, copy: no ? null : name };
if (has('debug')) console.error(JSON.stringify({ ms: Math.round(performance.now() - began), via: page.via, saved: !asked, status: page.status, size: doc.size, blocks: doc.blocks.length, data: doc.data.length, blocked: page.blocked, ...(ans?.debug || {}) }, null, 1));
// the browser stays on the page's site. a page that is empty because of that was not read
const outside = page.blocked?.slice(0, 3).join(', '), elsewhere = outside && (no || ans.exit === 1 || (!question && doc.size < 700)) ? ` Its content comes from ${outside}, outside the site, and was not requested.` : '';
if (!no && !question && !B.length) no = 'came out empty, without any text';
if (no) await noPage(`${host} ${no}.${!asked && !/no such/.test(no) ? ' Not asked again, this is the reply from a few minutes ago.' : ''}${elsewhere}`);
if (elsewhere && doc.size < 700) await noPage(`${host} came out nearly empty.${elsewhere}`);
const partly = outside ? `part of this page comes from ${outside}, outside the site, and was not requested` : '';

if (question) {
  const note = elsewhere || (json && partly) ? partly : '';
  if (json) { const heads = ans.exit === 1 ? outline(B, B.map((b, i) => i).filter(i => !B[i].edge && B[i].level < 4)).slice(0, 20).map(h => ({ id: id(h.at), text: h.text })) : null; await out(data(ans.status, ans.exit, { question, notes: note ? [note] : [], parts: evidence(ans.units, B, id, final), ...(heads ? { sections: heads } : {}) }), ans.exit); }
  // when it is not the whole answer, how to look at the page around it. a complete answer is left as the page has it
  const spot = ans.exit === 3 && [...ans.units].sort((a, b) => (a.state === 'full') - (b.state === 'full')).flatMap(u => u.passages).find(p => p.id !== undefined), look = spot ? `; around it: --section ${id(spot.id)}]` : ans.exit === 1 && B.length ? '\n[to look yourself: --outline, --find "words"]' : '';
  await out((spot ? ans.text.replace(/\]$/, '') : ans.text) + look + (note ? `\n[${note}]` : ''), ans.exit);
}

// the page itself
const { isMain, left, size } = parts(B), every = B.map((b, i) => i), from = ids.from?.at ?? 0, skip = ids.from?.skip || 0;
for (const f of ['section', 'from']) if (ids[f] && !B[ids[f].at]) await usage(`there is no ${given[f]}: this copy ends at ${id(B.length - 1)}`);
const days = s => s < 90 ? s + ' s' : s < 5400 ? Math.round(s / 60) + ' min' : s < 172800 ? Math.round(s / 3600) + ' h' : Math.round(s / 86400) + ' days', title = doc.title || host;
const when = `copy ${name}, fetched ${source.fetched.slice(0, 16).replace('T', ' ')} UTC${asked ? '' : `, ${days(source.age_seconds)} ago`}`, head = `${title}\n${final}\n[${when}]\n\n`;
const matter = `---\ntitle: ${JSON.stringify(title)}\nurl: ${JSON.stringify(final)}\n${doc.desc ? `description: ${JSON.stringify(doc.desc)}\n` : ''}fetched: ${source.fetched}\ncopy: ${name}\n---\n\n`;
const nf = n => n.toLocaleString('en-US'), quote = s => /^[\w.:+-]+$/.test(s) ? s : `'${s.replace(/'/g, `'\\''`)}'`;
// the call that goes on from a cut
const onward = (n, opts) => { const to = id(n.at) + (n.skip ? '+' + n.skip : ''); return { to, call: [...opts, '--from', to, ...(limit < Infinity ? ['--limit', limit] : [])].join(' ') }; };
const finish = async (what, exit, more, text) => out(json ? data(exit === 1 ? 'not_found' : exit ? 'partial' : 'ok', exit, { view: what, notes: partly ? [partly] : [], ...more }) : text + (partly ? `\n[${partly}]` : ''), exit);

if (page_ === 'page' || page_ === 'section') {
  const [a, z] = page_ === 'section' ? section(B, ids.section.at) : [0, B.length - 1], only = has('rest');
  if (ids.from && (from < a || from > z)) await usage(`${given.from} is not in the section of ${given.section}`);
  const list = every.filter(i => i >= Math.max(a, from) && i <= z && (page_ === 'section' ? !B[i].hidden : only ? !isMain(B[i]) : isMain(B[i]))), start = list[0] === from ? skip : 0;
  if (skip && start && skip >= (B[from].raw || B[from].lay || B[from].text).length) await usage(`${given.from} starts past the end of that passage`);
  if (!list.length) await finish(page_, 1, { blocks: [], next: null }, `NOT FOUND: ${only ? 'this page has nothing beside its main part' : ids.from ? 'nothing of that comes after ' + given.from : 'this page has no text'}${from || only ? '' : '. ' + (doc.data.length ? 'its scripts hold data that a question can reach' : '')}`);
  const got = json ? records(B, list, id, isMain, { limit, skip: start }) : print(B, list, { md, limit, skip: start });
  const opts = [...(page_ === 'section' ? ['--section', given.section] : []), ...(only ? ['--rest'] : []), ...(json ? ['--json'] : md ? ['--markdown'] : page_ === 'page' ? ['--text'] : [])], next = got.next && onward(got.next, opts);
  const over = page_ === 'page' ? { characters: only ? size : left, page_data: doc.data.length } : null;
  const notes = next ? [`PARTIAL: cut at ${nf(limit)} characters, it goes on with ${next.call}`] : [over?.characters ? `left out: ${nf(over.characters)} characters ${only ? 'of the main part (--text)' : 'of menus, forms and the like (--rest)'}` : '', over?.page_data && !only ? 'data inside its scripts is not printed, a question can reach it' : ''].filter(Boolean);
  await finish(page_ === 'section' ? 'section' : only ? 'rest' : 'page', next ? 3 : 0, { ...(page_ === 'section' ? placeOf(B, ids.section.at, id, final) : {}), blocks: got.blocks, ...(over ? { left_out: over } : {}), next: next?.to || null }, (md ? matter : head) + got.text + (notes.length ? `\n\n[${notes.join('; ')}]` : ''));
}
// a list of places: as many whole lines as fit
const listing = async (what, all, show, shape, more, opts, none, room) => {
  if (!all.length) await finish(what, 1, { ...more, [what === 'find' ? 'matches' : 'headings']: [], next: null }, `NOT FOUND: ${none}`);
  const rows = all.filter(x => x.at >= from), fit = []; let used = 0; for (const x of rows) { const n = show(x).length + 1; if (fit.length && used + n > room) break; used += n; fit.push(x); }
  const next = rows[fit.length] && onward({ at: rows[fit.length].at }, opts), ends = next ? `\n[PARTIAL: ${nf(rows.length - fit.length)} more, ${next.call}]` : '';
  if (!rows.length) await finish(what, 1, { ...more, [what === 'find' ? 'matches' : 'headings']: [], next: null }, `NOT FOUND: nothing after ${given.from}`);
  await finish(what, next ? 3 : 0, { ...more, [what === 'find' ? 'matches' : 'headings']: fit.map(shape), next: next?.to || null }, head + fit.map(show).join('\n') + ends);
};
const tag = i => isMain(B[i]) ? '' : '[rest] ', shown = i => isMain(B[i]) ? {} : { part: 'rest' };
if (page_ === 'outline') await listing('outline', outline(B, every.filter(i => !B[i].hidden)), h => `${id(h.at)}  ${tag(h.at)}${'#'.repeat(h.level)} ${h.text} (${nf(h.chars)})`, h => ({ id: id(h.at), level: h.level, text: h.text, characters: h.chars, address: placeOf(B, h.at, id, final).address, ...shown(h.at) }), {}, ['--outline', ...(json ? ['--json'] : [])], `"${title}" has no headings. --text prints it whole`, limit);
const hits = find(B, every, given.find), total = hits.reduce((a, h) => a + h.count, 0), squash = s => s.replace(/\s+/g, ' ').toLowerCase(), raw = !hits.length && squash(page.body || '').includes(squash(given.find.trim()));
await listing('find', hits, h => { const p = placeOf(B, h.at, id, final).path.at(-1); return `${id(h.at)}  ${tag(h.at)}${p && B[h.at].kind !== 'h' ? '# ' + p + ' | ' : ''}${h.text}${h.count > 1 ? ` (${h.count} times)` : ''}`; }, h => ({ id: id(h.at), count: h.count, text: h.text, ...placeOf(B, h.at, id, final), ...shown(h.at) }), { find: given.find, count: total, in_source: raw || !!hits.length }, ['--find', quote(given.find), ...(json ? ['--json'] : [])], `"${given.find}" is not in the text of "${title}".${raw ? ' It does stand in the source of the page, in its markup, an attribute or a script.' : ''}`, limit < Infinity ? limit : 6000);
