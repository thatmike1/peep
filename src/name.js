// how this program is called here, so that a command it prints can be typed as it stands. in a checkout that is "bun read.js". in the
// standalone program it is the name it was started by, and that is another one where somebody else's peep was there first. in the npm package it is
// a name that leads here, or what starts it without one
import { accessSync, constants, readFileSync, realpathSync, statSync } from 'fs';
import { basename, delimiter, dirname, isAbsolute, join, resolve } from 'path';

export const VERSION = '0.3.0';
// written in by pack.js: { commit, day }. there is none in a checkout, and that is how the two are told apart
export const BUILT = typeof PEEP_BUILD === 'undefined' ? null : PEEP_BUILD;
// the npm package is known by its place: npm, pnpm and Bun put it into node_modules under its own name. ONE is said of both, where it is one command
export const PACKED = !BUILT && /[\\/]node_modules[\\/]peep-reader[\\/]src$/.test(import.meta.dir), ONE = !!BUILT || PACKED;

// the word the shell was given. the path of the program itself has every link in it resolved, and so another name
const typed = () => { try { return readFileSync('/proc/self/cmdline', 'utf8').split('\0')[0]; } catch { return process.argv0 || ''; } };
// a name that can be printed among words and typed again without quotes
export const NAMED = /^[a-z\d][a-z\d._-]{0,39}$/i;
const TYPED = ONE ? typed() : '';

// ---- where a name leads
const program = p => { try { if (!statSync(p).isFile()) return false; accessSync(p, constants.X_OK); return true; } catch { return false; } };
export const same = (a, b) => { try { const x = statSync(a), y = statSync(b); return x.dev === y.dev && x.ino === y.ino; } catch { return false; } };
// every program of that name, in the order a shell looks for it. a folder that is not written in full means another one in every place
export const onPath = name => [...new Set((process.env.PATH || '').split(delimiter).filter(isAbsolute).map(d => join(d, name)))].filter(program);
// for an entry that has to work tomorrow. some tools give every shell a folder of its own in the PATH, a link that goes away with it (fnm does). the
// folder is named as what it really is then, and the name in it stays, because an update changes what is behind that
export const lasting = p => { try { return join(realpathSync(dirname(p)), basename(p)); } catch { return p; } };
export const quoted = s => /^[\w@%+=:,./-]+$/.test(s) ? s : `'${s.replaceAll("'", "'\\''")}'`;

// ---- the npm package
// its commands are links to this file. npx keeps what it fetches in a folder of its own, which may be gone tomorrow, and writes down there where the
// package is from. an archive or an address, which has a : or a / in it, is told again as it is, so that nobody who has one is sent to a name that may not
// be ours yet. all else is this name on npm. npm notes a range for it, also when one version was asked for, and by a range or the name alone the next
// command could be another version. so it gets the version that runs here. without a note nobody knows where it is from, and then no name is told
const START = join(import.meta.dir, '../npm/start.mjs'), CACHE = PACKED && /^(.*[\\/]_npx[\\/][^\\/]+)[\\/]node_modules[\\/]/.exec(START)?.[1];
const from = () => { try { const is = JSON.parse(readFileSync(join(CACHE, 'package.json'), 'utf8')).dependencies['peep-reader']; return typeof is !== 'string' || !is ? '' : /^file:/.test(is) ? resolve(CACHE, is.slice(5)) : /[:/]/.test(is) ? is : THIS; } catch { return ''; } }, THIS = `peep-reader@${VERSION}`;
// before npx gets a package by its name, npm looks whether the folder where it is called has that version already. a checkout of peep counts as that, with no
// command in it, and then the shell takes whatever has the name in the PATH. that may be somebody else's program, and it gets the address and the
// question. so npm is told to look in / and not there
export const SPEC = CACHE ? from() : '', NPX = !SPEC ? null : SPEC === THIS ? ['-y', '--prefix', '/', SPEC] : ['-y', '--package', SPEC, 'peep-reader'];
// a name is told only if it leads here in every PATH that the next command may have. npm puts folders in front for what it starts, also its global one, and
// then a mark, a folder called node-gyp-bin. the shell that npm was called from has only what comes after that. a project's folder of commands may be
// gone too. and one that is not written in full is another one in every place, so nothing after it is certain
const MARK = /[\\/]node-gyp-bin$/, LOCAL = /[\\/]node_modules[\\/]\.bin$/, now = (process.env.PATH || '').split(delimiter);
const PATHS = [now, ...now.flatMap((d, i) => MARK.test(d) ? [now.slice(i + 1)] : [])].flatMap(p => [p, p.filter(d => !LOCAL.test(d))]);
const leads = n => PATHS.every(p => { const first = p.find(d => !isAbsolute(d) || program(join(d, n))); return !!first && isAbsolute(first) && same(join(first, n), START); });
// what npm/runtime.mjs shuts out for this process, for another one that it starts in the same folder
export const FLAGS = PACKED ? process.execArgv.filter(a => /^--(?:no-env-file$|no-install$|config=|tsconfig-override=)/.test(a)) : [];

export const NAME = BUILT ? [basename(TYPED), basename(process.execPath)].find(n => NAMED.test(n)) || 'peep' : PACKED ? [basename(TYPED), 'peep', 'peep-reader'].find(n => NAMED.test(n) && leads(n)) || '' : '';
// the path to write into a setting: as it was called, because the program behind a link moves with every update
export const HERE = PACKED ? TYPED.includes('/') && same(TYPED, START) ? lasting(resolve(TYPED)) : START : !BUILT ? '' : TYPED.includes('/') ? resolve(TYPED) : onPath(NAME).find(p => same(p, process.execPath)) || process.execPath;
// somebody else's program under this name would get the address, so then it is the whole path
const taken = () => { const first = onPath(NAME)[0]; return !!first && !same(first, process.execPath); };
export const READ = BUILT ? taken() ? quoted(HERE) : NAME : PACKED ? NAME || (NPX ? ['npx', ...NPX].map(quoted).join(' ') : quoted(HERE)) : 'bun read.js', SEARCH = ONE ? `${READ} search` : 'bun search.js', MCP = ONE ? `${READ} mcp` : 'bun mcp.js';
// '' when typing the name starts this very program. otherwise what to type, and whose name it is
export function astray() {
  if (!BUILT) return ''; const first = onPath(NAME)[0]; if (first && same(first, process.execPath)) return '';
  return first ? `[${NAME} in your PATH is another program, ${first}. Write ${quoted(HERE)} for this one, or give it a name of its own: ${quoted(HERE)} install]` : `[${NAME} is not in your PATH. Write ${quoted(HERE)}, or put it there: ${quoted(HERE)} install]`;
}

// ---- texts that name a command, like the help
// {read}, {search} and {mcp} stand for the command. a line that begins with {+} is only for one command, one with {-} only for a checkout. {n} is
// for the npm package and {o} for all but that, which has a text of its own where one follows after {npm}. a longer or shorter name is made up for in the
// next gap of the line, so that what stands in columns stays there
export function told(text, { short = false } = {}) {
  const WORD = { read: short && !ONE ? 'read' : READ, search: SEARCH, mcp: MCP }, plain = { read: 4, search: 13, mcp: 8 };
  return text.split('\n{npm}\n').at(PACKED ? -1 : 0).split('\n').filter(l => !l.startsWith(PACKED ? '{o}' : '{n}')).map(l => l.replace(/^\{[no]\}/, '')).filter(l => !l.startsWith(ONE ? '{-}' : '{+}')).map(l => { let out = '', rest = l.replace(/^\{[+-]\}/, '');
    for (let m; (m = /\{(read|search|mcp)\}/.exec(rest));) { const word = WORD[m[1]], tail = rest.slice(m.index + m[0].length), more = word.length - plain[m[1]], gap = / {2,}/.exec(tail);
      out += rest.slice(0, m.index) + word; rest = !gap || !more ? tail : tail.slice(0, gap.index) + ' '.repeat(Math.max(2, gap[0].length - more)) + tail.slice(gap.index + gap[0].length); }
    return out + rest; }).join('\n');
}
// the guide for agents writes peep where it means the command: at the start of a line of code, after its $, or of words set as code. in a checkout that is
// bun peep.js, because read.js has not all of the words in it
export const renamed = text => READ === 'peep' ? text : text.replace(/(^|`|\| |^\$ )peep(?= )/gm, (_, b) => b + (ONE ? READ : 'bun peep.js'));
