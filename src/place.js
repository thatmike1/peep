// without a place to write nothing can be read, and a crash would end with 1, which says that something was not found
import { accessSync, constants, existsSync, writeSync } from 'fs';
import { homedir } from 'os';
import { dirname } from 'path';
import { READ } from './name.js';

export function homeless() {
  const home = process.env.WEB_READER_HOME || homedir() + '/.cache/web-reader'; let at = home;
  while (!existsSync(at) && dirname(at) !== at) at = dirname(at); try { accessSync(at, constants.W_OK | constants.X_OK); return ''; } catch {}
  return `copies and refusals are kept in ${home}, and nothing can be written there. Nothing was asked for. Name a folder that can be written to: WEB_READER_HOME=/path/to/folder ${READ} ...`;
}
// for a program, before it loads anything that makes a folder
export function settled({ json = process.argv.includes('--json'), to = 1 } = {}) { const no = homeless(); if (!no) return; writeSync(to, (json && to === 1 ? JSON.stringify({ status: 'no_page', exit: 2, error: no }) : 'NO PAGE: ' + no) + '\n'); process.exit(2); }
