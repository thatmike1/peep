// without a place to write nothing can be read, and a crash would end with 1, which says that something was not found
import { accessSync, constants, lstatSync, statSync, writeSync } from 'fs';
import { homedir } from 'os';
import { dirname } from 'path';
import { READ } from './name.js';

// the folder a call would write to, from the outside: nothing is made and nothing is written here. '' when all is well
const HOME = () => process.env.WEB_READER_HOME || homedir() + '/.cache/web-reader';
export function homeless(home = HOME()) {
  const open = at => { try { accessSync(at, constants.W_OK | constants.X_OK); return statSync(at).isDirectory(); } catch { return false; } };
  // what is not there yet can be made where the first folder above it can be written to. a link that leads nowhere is there, and is no folder
  const there = at => { try { lstatSync(at); return true; } catch (e) { return e.code !== 'ENOENT'; } }; let at = home; while (!there(at) && dirname(at) !== at) at = dirname(at);
  return open(at) && (at !== home || ['/pages', '/walks'].every(d => !there(home + d) || open(home + d))) ? '' : barren(home);
}
export const barren = home => `copies and refusals are kept in ${home}, and nothing can be written there. Nothing was asked for. Name a folder that can be written to in WEB_READER_HOME`;
// for a program, before it loads anything that makes a folder
export function settled({ json = process.argv.includes('--json'), to = 1 } = {}) { let no = homeless(); if (!no) return; if (to === 1) no = no.replace(/ in WEB_READER_HOME$/, `: WEB_READER_HOME=/path/to/folder ${READ} ...`); writeSync(to, (json && to === 1 ? JSON.stringify({ status: 'no_page', exit: 2, error: no }) : 'NO PAGE: ' + no) + '\n'); process.exit(2); }
