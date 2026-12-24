#!/usr/bin/env bun
// read <address> "<question>": one call, the text on that page that answers it, and an exit code that says how completely.
// this file only turns the words of a command line into a request and prints what comes back. the reading is in src/reader.js
import { read, readAll, usage, fault, noFile } from './src/reader.js';
import { stop } from './src/get.js';
import { clean } from './src/view.js';
import { HELP, TOPICS } from './src/help.js';

let json = false, secret = false, twice = false;
const out = async (s, code = 0) => { await Bun.write(Bun.stdout, s + '\n'); process.exit(code); };
const show = r => out(json ? JSON.stringify(r.data) : r.text, r.exit), wrong = why => show(usage(why));
// an uncaught error would exit with 1, and that means "not found"
const trouble = e => { const r = fault(secret ? 'something went wrong while reading with a login' : e); console.log(json ? JSON.stringify(r.data) : r.text); process.exit(2); };
process.on('uncaughtException', trouble); process.on('unhandledRejection', trouble);

const KNOWN = /^--(?:more|fresh|stop|debug|help)$|^-h$/, NEW = /^--(?:clear|changes|text|markdown|rest|outline|links|media|fields|json|check|records|source|cleaned|meta)$/, VALUE = /^--(find|field|keep|remove|section|from|limit|max|follow|login|file|browser|wait|scroll|lang|timeout|cache|space|meta(?==))(?:=([^]*))?$/;
const args = process.argv.slice(2), flags = new Set(), words = [], given = {}, plainWord = a => !/^--?[a-z]/i.test(a), isWeb = a => /^https?:\/\/\S+$/i.test(a);
for (let i = 0; i < args.length; i++) { const a = args[i], v = VALUE.exec(a);
  // "read <address> what does --json do": between the words of a question an option is one of its words
  const next = args[i + 1] ?? '', asked = words.slice(1).filter(w => !isWeb(w)).length, inside = asked > 0 && !given.find && args.slice(i + 1).some(plainWord) && (!v ? NEW.test(a) : v[2] === undefined && (/^(?:find|field|keep|remove|login|file|browser|wait|lang|cache|space)$/.test(v[1]) ? asked > 1 || (args.length > i + 2 && plainWord(args[i + 2])) : !/\d/.test(next)));
  // --meta stands alone, or before the path of one value
  if (a === '--meta' && !inside && (words.length || 'file' in given) && next && !/^-/.test(next) && !isWeb(next) && (!/\s/.test(next) || /[["]/.test(next))) { given.meta = next; i++; continue; }
  if (KNOWN.test(a) || (NEW.test(a) && !inside)) flags.add(a); else if (v && !inside) { if (v[1] === 'file' && 'file' in given) twice = true; given[v[1]] = v[2] ?? args[++i]; if (given[v[1]] === undefined) given[v[1]] = ''; } else words.push(a); }
json = flags.has('--json'); secret = 'login' in given;
const has = f => flags.has('--' + f);
if (has('help') || flags.has('-h')) await out(TOPICS[words[0]] || HELP);
if (has('check') && !words.length) await show((await import('./src/check.js')).check());
if (has('stop') && !words.length && !('file' in given)) await out(await stop() ? 'browser closed' : 'no browser was running');
if (has('clear')) {
  const { addressOf } = await import('./src/reader.js'), other = [...flags].find(f => !/^--(?:clear|json)$/.test(f)) || Object.keys(given).filter(k => k !== 'space').map(k => '--' + k)[0]; if (other || words.length > 1) await wrong(`--clear takes an address or none, and --space, and not ${other || 'a question'}`); if ('space' in given && !/^[a-z\d][\w-]{0,39}$/i.test(given.space)) await wrong('--space needs a short name of letters, digits, - and _');
  let url; if (words.length) try { url = addressOf(words[0]).url; } catch (e) { await wrong(e.message); }
  const { clear } = await import('./src/get.js'); (await import('./src/changes.js')).forget(url, given.space); const { gone, kept } = clear(url, given.space ? { space: given.space } : {}), what = `${gone} ${gone === 1 ? 'copy' : 'copies'} removed${given.space ? ` from the space ${given.space}` : ''}${kept ? `, ${kept} ${kept === 1 ? 'refusal' : 'refusals'} of the last 15 minutes kept` : ''}`; await show({ exit: 0, text: what, data: { status: 'ok', exit: 0, removed: gone, refusals_kept: kept, ...(given.space ? { space: given.space } : {}) } });
}
// the addresses come first, then the question. a second address has to be written out in full
const local = 'file' in given; let n = words.length && !local ? 1 : 0; if (local && words.some(isWeb)) await wrong('--file reads what is on this machine, so it takes no address'); while (n && n < words.length && isWeb(words[n])) n++;
const urls = words.slice(0, n), rest = words.slice(n), question = rest.join(' ').trim(), odd = rest.some(a => /\s/.test(a.trim())) && rest.find(a => /^--?[a-z][\w-]*$/i.test(a));
if (odd) await wrong(`unknown option ${odd}, see --help`);
const views = ['text', 'markdown', 'outline', 'links', 'media', 'fields', 'find', 'field', 'meta', 'records', 'source', 'cleaned', 'changes', 'section'].filter(v => has(v) || v in given), bare = json && (urls.length || local) && !question && !views.length && !has('rest') && !('from' in given) && !('follow' in given);
if ((!urls.length && !local) || (!question && !views.length && !has('rest') && !['from', 'follow', 'keep', 'remove'].some(k => k in given) && !bare)) await wrong('usage: read <address> "<question>" [--more] [--fresh]   or   read <address> --text   (--help for the rest)');
if (has('text') && has('markdown')) await wrong('either --text or --markdown');
const only = views.filter(v => v !== 'text' && !(v === 'markdown' && 'section' in given)); if (only.length > 1 || (only.length && has('text') && !('section' in given))) await wrong(`one view at a time: --${views.join(' or --')}`);
const request = { question: question || undefined, view: 'section' in given && has('markdown') ? 'markdown' : 'section' in given && has('text') && question ? 'text' : views.at(-1) || (bare ? 'text' : undefined), rest: has('rest') || undefined, more: has('more') || undefined, fresh: has('fresh') || undefined };
for (const k of ['find', 'field', 'meta', 'keep', 'remove', 'section', 'from', 'limit', 'max', 'follow', 'browser', 'wait', 'scroll', 'lang', 'timeout', 'cache', 'space']) if (k in given) request[k] = given[k];

const priv = { all: json };
if (local) {
  if (twice) await wrong('one --file at a time: each file takes a call of its own');
  const clash = ['login', 'follow', 'browser', 'wait', 'scroll', 'lang', 'timeout', 'cache', 'space'].find(k => k in given) || ['fresh', 'stop'].find(has); if (clash) await wrong(`--${clash} is about reading from the web, and with --file nothing is fetched`); if (!given.file) await wrong('--file needs a path, or - for standard input');
  const { pageFrom } = await import('./src/file.js'); try { priv.file = await pageFrom(given.file); } catch (e) { await show(noFile(e.message)); }
}
if (secret) {
  const clash = urls.length > 1 ? 'several addresses' : [...['debug', 'fresh', 'stop'].filter(has), ...['section', 'from', 'follow', 'limit', 'wait', 'scroll', 'cache', 'space'].filter(k => k in given), ...(/^(?:auto|always)$/.test(given.browser) ? ['browser ' + given.browser] : [])].map(k => '--' + k)[0];
  if (clash) await wrong(`--login reads one address once and keeps nothing of it, so it does not go with ${clash}`);
  const { addressOf } = await import('./src/reader.js'); let url; try { url = addressOf(urls[0]).url; } catch (e) { await wrong(e.message); }
  const { loginFrom } = await import('./src/login.js'); try { priv.cookie = loginFrom(given.login, url); } catch (e) { await wrong(e.message); }
}
const began = performance.now(), answer = urls.length > 1 ? await readAll(urls, request, priv) : await read({ ...request, url: urls[0] }, priv);
if (has('debug')) console.error(clean(JSON.stringify({ ms: Math.round(performance.now() - began), ...(answer.debug || {}) }, null, 1)));
await show(answer);
