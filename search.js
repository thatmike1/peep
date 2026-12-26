#!/usr/bin/env bun
// finding addresses. this is a command of its own: read.js never calls it and never tells anybody what is being looked for
import './src/ready.js';
import { web, within, service, forgetSearches, USUAL, TOP } from './src/search.js';
import { usage, fault } from './src/reader.js';
import { textFrom } from './src/list.js';
import { optionIn } from './src/tell.js';
import { BUILT, SEARCH, astray, told } from './src/name.js';

const to = service(), HELP = `{search} "<words>"   asks ${to.host} for addresses
The words go to ${to.name} as you type them, and to nobody else.

  {search} --in SOURCE "words"      looks in a source you name instead

  --max N     how many to print, ${USUAL} if left out. For the web up to ${TOP}
  --fresh     ask again. The same words are otherwise answered from a copy for
              15 minutes, which only you can read. --clear removes the copies
  --private   use no copy and keep none. WEB_READER_PRIVATE=1 does so each time.
              The words go out as without it. A no and the time are noted
  --json      as data: title, url, snippet, who was asked and with what
{+}  -- --w      words that begin with a dash
{-}  -- -- --w   words that begin with a dash, or: word -- --w. A first -- never
{-}              gets here, Bun takes it: -- --clear alone clears the copies

SOURCE is matched on this machine, and the words stay here:
  a file, or - for standard input: addresses one a line, markdown, html
  https://...  a feed, a sitemap or a page of links: one request to that address
  https://site.org/find?q={words}  puts the words in, so that they go there
  @node-releases @go-blog @python-stdlib @pypi-updates @pypi-new  public lists

One call is one request: no account, key, cookie or script. No result is opened,
{read} ADDRESS "question" does that. A refusal or a bot check is told,
and that service rests for 15 minutes. No other is asked.
Exit 0 results, 1 none, 2 no answer, 3 more fit than were printed, 64 usage`;
const args = process.argv.slice(2), words = [], o = {}; let json = false, source = null, bad = '', help = !args.length, clear = false, literal = false;
for (let i = 0; i < args.length; i++) { const a = args[i]; if (literal) { words.push(a); continue; } if (a === '--') { literal = true; continue; } if (/^(?:--help|-h)$/.test(a)) help = true; else if (a === '--json') json = true; else if (a === '--fresh') o.fresh = true; else if (a === '--private') o.private = true; else if (a === '--clear') clear = true;
  else { const v = /^--(max|in)(?:=([^]*))?$/.exec(a); if (v) { const x = v[2] ?? args[++i]; if (!x || v[2] === undefined && /^--?[a-z]/i.test(x)) { bad ||= `--${v[1]} needs a value`; continue; } if (v[1] === 'in') { if (source !== null) bad ||= 'one --in at a time'; source = x; } else if (!/^\d+$/.test(x)) bad ||= '--max needs a number'; else o.max = +x; } else if (/^--?[a-z][\w-]*(?:=\S*)?$/i.test(a)) bad ||= `${optionIn(a)}. Words that begin with a dash go after the other words, or after --${BUILT ? '' : ' twice'}: ${SEARCH} --${BUILT ? '' : ' --'} ${/^--?[a-z][a-z-]{0,24}$/i.test(a) ? a : '--word'}`; else words.push(a); } }
const end = new AbortController(); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { if (end.signal.aborted) process.exit(130); end.abort(); });
const show = async r => { await Bun.write(Bun.stdout, (json ? JSON.stringify(r.data) : r.text) + '\n'); process.exit(r.exit); };
if (help) { const no = astray(); if (no) console.error(no); await Bun.write(Bun.stdout, told(HELP, { short: true }) + '\n'); process.exit(args.length ? 0 : 64); }
if (bad) await show(usage(bad)); if (clear) { if (words.length || source !== null || o.private) await show(usage('--clear goes alone')); const n = forgetSearches(); await show({ exit: 0, data: { status: 'ok', exit: 0, removed: n }, text: `${n} ${n === 1 ? 'copy' : 'copies'} removed` }); }
try { await show(source !== null ? await within(source, words.join(' '), { ...o, signal: end.signal }, { open: p => textFrom(p, '--in') }) : await web(words.join(' '), { ...o, signal: end.signal })); } catch (e) { await show(fault(e)); }
