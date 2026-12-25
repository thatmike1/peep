#!/usr/bin/env bun
// peep as one program: what stands in files of their own in a checkout is a word after its name here. the words of a project (recall, cite,
// changes, history, forget) belong to read.js. an address is never one of these words, because it has a dot or a colon in it
import { accessSync, constants, existsSync } from 'fs';
import { homedir } from 'os';
import { dirname } from 'path';
import { BUILT, NAME, READ, astray, told } from './src/name.js';
import { HELP, TOPICS } from './src/help.js';

// --json may stand before the word. "read" says what happens without a word, for whoever writes it out
const args = process.argv.slice(2), nth = args[0] === '--json' ? 1 : 0, word = args[nth], put = async (s, code = 0) => { await Bun.write(Bun.stdout, s + '\n'); process.exit(code); };
// the file behind it sees its own words only
const as = async file => { process.argv.splice(2 + nth, 1); await file(); };
// the browser is started by this very program, under the name its launcher has in a checkout (browser.js)
const KEEPER = import.meta.dir + '/keeper.js';
// without a place to write nothing can be read. it is said here, before anything is loaded that makes one
function homeless() {
  const home = process.env.WEB_READER_HOME || homedir() + '/.cache/web-reader'; let at = home;
  while (!existsSync(at) && dirname(at) !== at) at = dirname(at); try { accessSync(at, constants.W_OK | constants.X_OK); return ''; } catch {}
  return `NO PAGE: ${NAME || 'peep'} keeps copies and refusals in ${home}, and nothing can be written there. Nothing was asked for. Name a folder that can be written to:\n  WEB_READER_HOME=/path/to/folder ${READ} ...`;
}

if (BUILT && word === KEEPER && process.env.WEB_READER_BIN) await as(() => import('./src/keeper.js'));
else if (/^(?:--version|-V|version)$/.test(word) && args.every((a, i) => i === nth || a === '--json')) { const { version } = await import('./src/program.js'), r = version(); await put(args.includes('--json') ? JSON.stringify(r.data) : r.text); }
else if (/^(?:install|uninstall|skill|licenses)$/.test(word)) await as(async () => (await import('./src/install.js')).run(word));
// the help loads nothing else, so that it is there also where the reader cannot work
else if (!args.length || /^(?:--help|-h|help)$/.test(args[0]) && args.length < 3) { const no = astray(), topic = args[1]; if (no) console.error(no); await put(topic && Object.hasOwn(TOPICS, topic) ? told(TOPICS[topic], { short: true }) : told(HELP), args.length ? 0 : 64); }
else {
  const no = homeless(); if (no) { console[word === 'mcp' ? 'error' : 'log'](args.includes('--json') ? JSON.stringify({ status: 'no_page', exit: 2, error: no.replace(/^NO PAGE: /, '') }) : no); process.exit(2); }
  if (word === 'search') await as(() => import('./search.js')); else if (word === 'mcp') await as(() => import('./mcp.js')); else if (word === 'bridge') await as(() => import('./src/bridge.js')); else if (word === 'read' && args.length > nth + 1) await as(() => import('./read.js')); else await import('./read.js');
}
