#!/usr/bin/env bun
// read <address> "<question>": one call, the text on that page that answers it, and an exit code that says how completely.
// this file only turns the words of a command line into a request and prints what comes back. the reading is in src/reader.js
import { read, readAll, usage, fault, noFile, tidyAll } from './src/reader.js';
import { stop } from './src/get.js';
import { clean } from './src/view.js';
import { say } from './src/say.js';
import { optionIn, holdsLogin } from './src/tell.js';
import { HELP, TOPICS } from './src/help.js';

let json = false, secret = false; const files = [];
const out = async (s, code = 0) => { await Bun.write(Bun.stdout, s + '\n'); process.exit(code); };
let keep = null;
const show = r => { if (keep) r = kept(r); return out(json ? JSON.stringify(r.data) : r.text, r.exit); }, wrong = why => show(usage(why));
// an uncaught error would exit with 1, and that means "not found"
const trouble = e => { const r = fault(secret ? 'something went wrong while reading with a login' : e); console.log(json ? JSON.stringify(r.data) : r.text); process.exit(2); };
process.on('uncaughtException', trouble); process.on('unhandledRejection', trouble);

// what was asked for goes into the new file, whole or cut, with its last lines. here stands where it went and how far to trust it. what was
// not found or not read leaves no file
function kept(r) {
  const { path, put, shot } = keep, whole = r.exit === 0 || r.exit === 3; keep = null; if (!whole || shot && !r.file) return { ...r, text: r.exit === 64 ? r.text : r.text + '\n[no file was written]', data: { ...r.data, saved: null } };
  const w = put(path, shot ? r.file : (json ? JSON.stringify(r.data) : r.text) + '\n'); if (w.error) return { exit: 2, data: { ...(shot ? r.data : { format: r.data.format, source: r.data.source }), status: 'not_saved', exit: 2, error: w.error, saved: null }, text: 'NOT SAVED: ' + w.error };
  const saved = { path, bytes: w.bytes, status: r.data.status, exit: r.exit }, last = shot ? '' : r.exit === 3 ? r.text.split('\n').filter(l => /^\[/.test(l)).slice(-2).join('\n') : ''; return { exit: r.exit, data: shot ? { ...r.data, saved } : { format: r.data.format, status: r.data.status, exit: r.exit, ...(r.data.source ? { source: r.data.source } : {}), ...(r.data.question ? { question: r.data.question } : {}), ...(r.data.view ? { view: r.data.view } : {}), notes: r.data.notes || [], saved }, text: shot ? `${r.text}\n[saved to ${path}, ${w.bytes} bytes. It answers no question]` : `[saved to ${path}, ${w.bytes} bytes, ${r.data.status} (exit ${r.exit})]${last ? '\n' + last : ''}` };
}
const KNOWN = /^--(?:more|fresh|stop|debug|help)$|^-h$/, NEW = /^--(?:clear|changes|text|markdown|rest|outline|links|media|fields|json|check|records|source|cleaned|meta|stream|cards|form|thread|regions)$/, VALUE = /^--(list|as|find|field|keep|remove|rows|col|section|from|limit|max|follow|login|file|browser|wait|scroll|lang|timeout|cache|space|out|screenshot|full-page|pdf|meta(?==))(?:=([^]*))?$/;
const args = process.argv.slice(2);
// a whole site is asked for in so many words, and never by reading a page
if (args.some(a => /^--(?:map|crawl|resume)(?:=|$)/.test(a))) { const { forSite, siteRequest, walk } = await import('./src/crawl.js'), it = forSite(args); if (it.help) await out(TOPICS.site); if (it.site) await site(siteRequest(args), walk); }
async function site(r, walk) {
  json = !!r.json; if (r.error) await wrong(r.error); const end = new AbortController();
  // every page is printed when it is finished. whoever stops listening, or stops the call, stops the walk
  const tell = (text, data) => { if (!say(json ? JSON.stringify(tidyAll({ ...data })) : text)) end.abort(); };
  let asked = 0; for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { if (asked++) process.exit(130); end.abort(); });
  const r_ = await walk(r, { tell, signal: end.signal }); if (r_.told) process.exit(r_.exit); await show(r_);
}
const flags = new Set(), words = [], given = {}, plainWord = a => !/^--?[a-z]/i.test(a), isWeb = a => /^https?:\/\/\S+$/i.test(a);
const NAMES = { list: 'a file name', out: 'a file name', screenshot: 'a file name', 'full-page': 'a file name', pdf: 'a file name', file: 'a file name', login: 'a file name', follow: 'the id of a link', section: 'an id', from: 'an id' }; let lacks = '';
const SITE = /^--(?:map|crawl|resume|pages|depth|include|exclude|megabytes|pause|urls|first)(?:=\S*)?$/; let plainly = false;
for (let i = 0; i < args.length; i++) { const a = args[i], v = VALUE.exec(a);
  // after -- everything is a word, also what looks like an option
  if (a === '--') { words.push(...args.slice(i + 1)); plainly = true; break; }
  // "read <address> what does --json do": between the words of a question an option is one of its words. one that came in quotes is whole
  const next = args[i + 1] ?? '', asked = words.slice(1).filter(w => !isWeb(w)).length, inside = asked > 0 && !words.slice(1).some(w => /\s/.test(w.trim())) && !given.find && args.slice(i + 1).some(plainWord) && (!v ? NEW.test(a) : v[2] === undefined && (/^(?:list|as|find|field|keep|remove|rows|col|login|file|browser|wait|lang|cache|space|out|screenshot|full-page|pdf)$/.test(v[1]) ? asked > 1 || (args.length > i + 2 && plainWord(args[i + 2])) : !/\d/.test(next)));
  // --meta stands alone, or before the path of one value
  if (a === '--meta' && !inside && (words.length || 'file' in given) && next && !/^-/.test(next) && !isWeb(next) && (!/\s/.test(next) || /[["]/.test(next))) { given.meta = next; i++; continue; }
  if (KNOWN.test(a) || (NEW.test(a) && !inside)) flags.add(a); else if (v && !inside) {
    // "--out --json": the name was forgotten, and the option after it is none. what is looked for on a page may well be an option
    if (v[2] === undefined && v[1] !== 'find' && (KNOWN.test(next) || NEW.test(next) || VALUE.test(next) || SITE.test(next))) lacks ||= `--${v[1]} needs ${NAMES[v[1]] || 'a value'}, and ${next.replace(/=(?!\d{1,6}$).*/s, '')} is an option${NAMES[v[1]] === 'a file name' ? ` (a file that is really called that is ./${next.split('=')[0]})` : ''}`;
    if (v[1] === 'col') { (given.col ||= []).push(v[2] ?? args[++i] ?? ''); continue; }
    given[v[1]] = v[2] ?? args[++i]; if (given[v[1]] === undefined) given[v[1]] = ''; if (v[1] === 'file') files.push(given.file); } else words.push(a); }
json = flags.has('--json'); secret = 'login' in given;
const has = f => flags.has('--' + f);
if (lacks) { json ||= args.includes('--json'); await wrong(lacks); }
if (has('help') || flags.has('-h')) await out(TOPICS[words[0]] || HELP);
if (has('check') && !words.length) await show((await import('./src/check.js')).check());
if (has('stop') && !words.length && !('file' in given)) await out(await stop() ? 'browser closed' : 'no browser was running');
if (has('clear')) {
  const { addressOf } = await import('./src/reader.js'), other = [...flags].find(f => !/^--(?:clear|json)$/.test(f)) || Object.keys(given).filter(k => k !== 'space').map(k => '--' + k)[0]; if (other || words.length > 1) await wrong(`--clear takes an address or none, and --space, and not ${other || 'a question'}`); if ('space' in given && !/^[a-z\d][\w-]{0,39}$/i.test(given.space)) await wrong('--space needs a short name of letters, digits, - and _');
  let url; if (words.length) try { url = addressOf(words[0]).url; } catch (e) { await wrong(e.message); }
  const { clear } = await import('./src/get.js'); (await import('./src/changes.js')).forget(url, given.space); const walks = url ? 0 : (await import('./src/crawl.js')).forgetWalks(given.space), { gone, kept } = clear(url, given.space ? { space: given.space } : {}), what = `${gone} ${gone === 1 ? 'copy' : 'copies'} removed${given.space ? ` from the space ${given.space}` : ''}${kept ? `, ${kept} ${kept === 1 ? 'refusal' : 'refusals'} of the last 15 minutes kept` : ''}${walks ? `, ${walks} unfinished ${walks === 1 ? 'crawl' : 'crawls'} removed` : ''}`; await show({ exit: 0, text: what, data: { status: 'ok', exit: 0, removed: gone, refusals_kept: kept, ...(walks ? { crawls_removed: walks } : {}), ...(given.space ? { space: given.space } : {}) } });
}
// the addresses come first, then the question. a second address has to be written out in full
const local = 'file' in given, batch = 'list' in given; if (batch && local) await wrong('either --list, a file with addresses, or --file, a page that is here'); let n = words.length && !local && !batch ? 1 : 0; if (local && words.some(isWeb)) await wrong('--file reads what is on this machine, so it takes no address'); while (n && n < words.length && isWeb(words[n])) n++;
if (n && /^-/.test(words[0])) await wrong(`${optionIn(words[0])}, see --help`);
const urls = words.slice(0, n), rest = words.slice(n), question = rest.join(' ').trim(), odd = !plainly && rest.some(a => /\s/.test(a.trim())) && rest.find(a => /^--?[a-z][\w-]*$/i.test(a));
if (odd) await wrong(`${optionIn(odd)}, see --help`); if (rest.some(holdsLogin) || (batch || local) && words.some(holdsLogin)) await wrong('an address with a login in it stands among the words, and none is taken');
const views = ['text', 'markdown', 'outline', 'links', 'media', 'fields', 'find', 'field', 'meta', 'records', 'source', 'cleaned', 'changes', 'cards', 'form', 'thread', 'regions', 'section'].filter(v => has(v) || v in given), bare = json && (urls.length || local || batch) && !question && !views.length && !has('rest') && !('from' in given) && !('follow' in given) && !['rows', 'screenshot', 'full-page', 'pdf'].some(k => k in given);
if ((!urls.length && !local && !batch) || (!question && !views.length && !has('rest') && !['from', 'follow', 'keep', 'remove', 'rows', 'screenshot', 'full-page', 'pdf'].some(k => k in given) && !bare)) await wrong('usage: read <address> "<question>" [--more] [--fresh]   or   read <address> --text   (--help for the rest)');
if (has('text') && has('markdown')) await wrong('either --text or --markdown');
const only = views.filter(v => v !== 'text' && !(v === 'markdown' && 'section' in given)); if (only.length > 1 || (only.length && has('text') && !('section' in given))) await wrong(`one view at a time: --${views.join(' or --')}`);
const request = { question: question || undefined, view: 'section' in given && has('markdown') ? 'markdown' : 'section' in given && has('text') && question ? 'text' : views.at(-1) || (bare ? 'text' : undefined), rest: has('rest') || undefined, more: has('more') || undefined, fresh: has('fresh') || undefined };
for (const k of ['find', 'field', 'meta', 'keep', 'remove', 'rows', 'col', 'section', 'from', 'limit', 'max', 'follow', 'browser', 'wait', 'scroll', 'lang', 'timeout', 'cache', 'space']) if (k in given) request[k] = given[k];

let lay = null; if ('as' in given) {
  const p = await import('./src/preset.js'), k = given.as; if (!p.PRESETS.includes(k)) await wrong(`--as is one of ${p.PRESETS.join(', ')} (--help save)`); if (json || has('stream') || urls.length > 1 || batch || files.length > 1) await wrong('--as lays out what one page gave, so it does not go with --json, --stream or several pages'); if (k === 'quote' ? !question : !/^(?:cards|records)$/.test(request.view || ('rows' in given ? 'cards' : ''))) await wrong(k === 'quote' ? '--as quote goes with a question' : '--as csv goes with --records, --cards or --rows'); lay = r => p.lay(k, r);
}
const priv = { all: json || !!lay, ...(lay ? { as: given.as } : {}) }, shots = ['screenshot', 'full-page', 'pdf'].filter(k => k in given), file = shots[0] || ('out' in given ? 'out' : '');
if (shots.length > 1 || shots.length && 'out' in given) await wrong(`one file a call: --${[...shots, ...('out' in given ? ['out'] : [])].join(' or --')}`);
if (file) {
  if (has('stop')) await wrong(`--${file} does not go with --stop`); if (secret) await wrong(`--login keeps nothing of the page, so it does not go with --${file}`);
  if (shots.length) { if (local) await wrong(`--${file} opens an address in the browser, and with --file nothing is opened or run`); if (question) await wrong(`--${file} makes a picture of the page and answers nothing. ask in a call of its own`); if (urls.length > 1) await wrong(`--${file} is of one page, so it goes with one address`); const with_ = views[0] || ['rest', 'more'].find(has) || ['from', 'follow', 'limit', 'max', 'keep', 'remove', 'rows', 'cache'].find(k => k in given); if (with_) await wrong(`--${file} is of the page as the browser shows it, so it does not go with --${with_}`); if (given.browser === 'never') await wrong(`--${file} needs the browser, and --browser never rules it out`); priv.shot = { screenshot: 'view', 'full-page': 'full', pdf: 'pdf' }[file]; Object.assign(request, { view: 'text', browser: 'always', fresh: true }); }
  const { placeFor, put } = await import('./src/keep.js'), at = placeFor(given[file], { screenshot: 'png', 'full-page': 'png', pdf: 'pdf' }[file]); if (at.error) await wrong(`--${file} ${at.error}`); keep = { path: at.path, put, shot: shots.length > 0 };
}
if (local) {
  const clash = ['login', 'follow', 'browser', 'wait', 'scroll', 'lang', 'timeout', 'cache', 'space'].find(k => k in given) || ['fresh', 'stop'].find(has); if (clash) await wrong(`--${clash} is about reading from the web, and with --file nothing is fetched`); if (!given.file) await wrong('--file needs a path, or - for standard input');
  if (files.length > 1) { if (files.some(f => !f)) await wrong('--file needs a path, or - for standard input'); if (files.filter(f => f === '-').length > 1) await wrong('standard input can be read once'); }
  const { pageFrom } = await import('./src/file.js'); if (files.length > 1) files.open = pageFrom; else try { priv.file = await pageFrom(given.file); } catch (e) { await show(noFile(e.message)); }
}
if (secret) {
  const clash = urls.length > 1 ? 'several addresses' : [...['debug', 'fresh', 'stop'].filter(has), ...['section', 'from', 'follow', 'limit', 'wait', 'scroll', 'cache', 'space'].filter(k => k in given), ...(/^(?:auto|always)$/.test(given.browser) ? ['browser ' + given.browser] : [])].map(k => '--' + k)[0];
  if (clash) await wrong(`--login reads one address once and keeps nothing of it, so it does not go with ${clash}`);
  const { addressOf } = await import('./src/reader.js'); let url; try { url = addressOf(urls[0]).url; } catch (e) { await wrong(e.message); }
  const { loginFrom } = await import('./src/login.js'); try { priv.cookie = loginFrom(given.login, url); } catch (e) { await wrong(e.message); }
}
// addresses from a list, one a line. what is no web address is told in its place, and no path in it is opened
let list = null; if (batch) {
  const clash = isWeb(words[0] || '') ? 'an address beside it' : Object.keys(given).filter(k => ['login', 'follow', 'section', 'from', 'wait', 'scroll', 'screenshot', 'full-page', 'pdf'].includes(k)).map(k => '--' + k)[0]; if (clash) await wrong(`--list reads several addresses, so it does not go with ${clash}`); if (!given.list) await wrong('--list needs a file name, or - for standard input');
  const { linesFrom } = await import('./src/list.js'); try { list = await linesFrom(given.list); } catch (e) { await wrong(e.message); }
}
const inputs = list || (files.length > 1 ? files : urls), several = list || inputs.length > 1;
if (has('stream') && !several) await wrong('--stream prints several pages as each is ready: it goes with several addresses, --list or several --file'); if (has('stream') && file) await wrong(`--stream prints as it goes, and --${file} writes one file at the end`);
const began = performance.now(); let answer;
if (several) {
  const end = new AbortController(), { headed, LISTED } = await import('./src/reader.js'), live = has('stream');
  // whoever stops the call gets what is ready, and nothing more is asked
  let asked = 0; for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { if (asked++) process.exit(130); end.abort(); });
  answer = await readAll(files.length > 1 ? null : inputs, request, { ...priv, signal: end.signal, ...(list ? { loose: 'list', most: LISTED } : live ? { loose: true } : {}), ...(files.length > 1 ? { files } : {}), ...(live ? { each: (o, at) => { if (!say(json ? JSON.stringify({ type: 'page', ...at, ...o.data }) : headed(o, at) + '\n')) end.abort(); } } : {}) });
  if (live && answer.total) { const { pages, ...sum } = answer.data; say(json ? JSON.stringify({ type: 'end', ...sum, exits: pages.map(p => p.exit) }) : answer.total); process.exit(answer.exit); }
  if (end.signal.aborted) { say(json ? JSON.stringify(answer.data) : answer.text); process.exit(answer.exit); }
} else answer = await read({ ...request, url: urls[0] }, priv);
if (has('debug')) console.error(clean(JSON.stringify({ ms: Math.round(performance.now() - began), ...(answer.debug || {}) }, null, 1)));
if (lay) { const l = lay(answer); if (l) { answer.text = l.text; if (l.warn && !keep) console.error(l.warn); } }
await show(answer);
