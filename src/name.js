// how this program is called here, so that a command it prints can be typed as it stands. in a checkout that is "bun read.js". in the
// standalone program it is the name it was started by, and that is another one where somebody else's peep was there first
import { accessSync, constants, readFileSync, statSync } from 'fs';
import { basename, delimiter, isAbsolute, join, resolve } from 'path';

export const VERSION = '0.2.0';
// written in by pack.js: { commit, day }. there is none in a checkout, and that is how the two are told apart
export const BUILT = typeof PEEP_BUILD === 'undefined' ? null : PEEP_BUILD;

// the word the shell was given. the path of the program itself has every link in it resolved, and so another name
const typed = () => { try { return readFileSync('/proc/self/cmdline', 'utf8').split('\0')[0]; } catch { return process.argv0 || ''; } };
// a name that can be printed among words and typed again without quotes
export const NAMED = /^[a-z\d][a-z\d._-]{0,39}$/i;
const TYPED = BUILT ? typed() : '';
export const NAME = BUILT ? [basename(TYPED), basename(process.execPath)].find(n => NAMED.test(n)) || 'peep' : '';

export const READ = BUILT ? NAME : 'bun read.js', SEARCH = BUILT ? `${NAME} search` : 'bun search.js', MCP = BUILT ? `${NAME} mcp` : 'bun mcp.js';

// ---- where a name leads
const program = p => { try { if (!statSync(p).isFile()) return false; accessSync(p, constants.X_OK); return true; } catch { return false; } };
export const same = (a, b) => { try { const x = statSync(a), y = statSync(b); return x.dev === y.dev && x.ino === y.ino; } catch { return false; } };
// every program of that name, in the order a shell looks for it. a folder that is not written in full means another one in every place
export const onPath = (name, path = process.env.PATH || '') => [...new Set(path.split(delimiter).filter(isAbsolute).map(d => join(d, name)))].filter(program);
// the path to write into a setting: as it was called, because the program behind a link moves with every update
export const HERE = !BUILT ? '' : TYPED.includes('/') ? resolve(TYPED) : onPath(NAME).find(p => same(p, process.execPath)) || process.execPath;
// '' when typing the name starts this very program. otherwise what to type, and whose name it is
export function astray() {
  if (!BUILT) return ''; const first = onPath(NAME)[0]; if (first && same(first, process.execPath)) return '';
  return first ? `[${NAME} in your PATH is another program, ${first}. Write ${quoted(HERE)} for this one, or give it a name of its own: ${quoted(HERE)} install]` : `[${NAME} is not in your PATH. Write ${quoted(HERE)}, or put it there: ${quoted(HERE)} install]`;
}
export const quoted = s => /^[\w@%+=:,./-]+$/.test(s) ? s : `'${s.replaceAll("'", "'\\''")}'`;

// ---- texts that name a command, like the help
// {read}, {search} and {mcp} stand for the command. a line that begins with {+} is only for the standalone program, one with {-} only for a
// checkout. a longer or shorter name is made up for in the next gap of the line, so that what stands in columns stays there
export function told(text, { short = false } = {}) {
  const WORD = { read: short && !BUILT ? 'read' : READ, search: SEARCH, mcp: MCP }, plain = { read: 4, search: 13, mcp: 8 };
  return text.split('\n').filter(l => !l.startsWith(BUILT ? '{-}' : '{+}')).map(l => { let out = '', rest = l.replace(/^\{[+-]\}/, '');
    for (let m; (m = /\{(read|search|mcp)\}/.exec(rest));) { const word = WORD[m[1]], tail = rest.slice(m.index + m[0].length), more = word.length - plain[m[1]], gap = / {2,}/.exec(tail);
      out += rest.slice(0, m.index) + word; rest = !gap || !more ? tail : tail.slice(0, gap.index) + ' '.repeat(Math.max(2, gap[0].length - more)) + tail.slice(gap.index + gap[0].length); }
    return out + rest; }).join('\n');
}
// the guide for agents writes peep where it means the command: at the start of a line of code, or of words set as code
export const renamed = text => !BUILT || NAME === 'peep' ? text : text.replace(/(^|`|\| )peep(?= )/gm, `$1${NAME}`);
