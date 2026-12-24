// a list of addresses that somebody wrote: one a line, blank lines and those that begin with # left out. nothing in it is opened here
import { readFileSync, statSync } from 'fs';
const MOST = 1e6;
export async function textFrom(path, flag = '--list') {
  if (path === '-') { if (process.stdin.isTTY) throw new Error(`${flag} - reads standard input, and nothing is piped in`); const got = []; let n = 0; for await (const c of Bun.stdin.stream()) { n += c.length; if (n > MOST) throw new Error(`the list is over ${MOST / 1e6} MB`); got.push(c); } return Buffer.concat(got).toString('utf8'); }
  let s; try { s = statSync(path); } catch { throw new Error(`there is no file ${path}`); } if (!s.isFile()) throw new Error(`${path} is not a file`); if (s.size > MOST) throw new Error(`${path} is over ${MOST / 1e6} MB, and a list of addresses is small`); return readFileSync(path, 'utf8');
}
export async function linesFrom(path) { const L = (await textFrom(path)).replace(/^\ufeff/, '').split(/\r\n?|\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#')); if (!L.length) throw new Error('the list holds no address'); return L; }
