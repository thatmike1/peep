// how far a list of addresses came, in a file the person at the command line names. the same list with the same question goes on from there:
// what was read is told again from the file and not asked again, and neither is an address that said no. one that was being asked when the
// call ended may have reached the site, so it is named and left to the person. the file is private, holds one list, and is never replaced
import { openSync, writeSync, closeSync, fstatSync, readFileSync, writeFileSync, rmSync, constants as C } from 'fs';
import { createHash } from 'crypto';
import { placeFor } from './keep.js';
import { named } from './tell.js';

const KIND = 'web-reader-checkpoint', MOST = 64e6, dead = pid => { try { process.kill(pid, 0); return false; } catch (e) { return e.code !== 'EPERM'; } };
export const keyOf = (inputs, request) => createHash('sha256').update(JSON.stringify([inputs, Object.entries(request).filter(([, v]) => v !== undefined).sort(([a], [b]) => a < b ? -1 : 1)])).digest('hex');
export function checkpoint(given, key, of) {
  const bad = error => ({ error: `--checkpoint ${error}` }), spot = placeFor(given); let path = spot.path, fd, text = '', fresh = true;
  if (spot.error) { if (!/is there already$/.test(spot.error)) return bad(spot.error); path = given; fresh = false; } const name = named(path, 'the file'), lock = path + '.lock';
  try { fd = openSync(path, fresh ? C.O_RDWR | C.O_CREAT | C.O_EXCL | C.O_NOFOLLOW | C.O_APPEND : C.O_RDWR | C.O_NOFOLLOW | C.O_APPEND | C.O_NONBLOCK, 0o600); } catch (e) { return bad(`cannot use ${name} (${e.code})`); }
  const quit = why => { try { closeSync(fd); } catch {} return bad(why); }, s = fstatSync(fd); if (!s.isFile()) return quit(`needs a file, and ${name} is none`); if (process.platform !== 'win32' && typeof process.getuid === 'function') { // it holds pages and a question. one that others can read or write is not taken up, and nothing of it is changed
    if (s.uid !== process.getuid()) return quit(`does not take up ${name}: it belongs to another user. It is left as it is, and nothing was asked for`); if (s.mode & 0o077) return quit(`does not take up ${name}: other users can read or change it (mode ${(s.mode & 0o777).toString(8)}). It is left as it is, and nothing was asked for. If you trust what is in it: chmod 600, and call again`); }
  if (s.size > MOST) return quit(`takes a file of at most ${MOST / 1e6} MB`);
  if (!fresh) { text = readFileSync(fd, 'utf8'); let h = null; try { h = JSON.parse(text.split('\n')[0]); } catch {} if (h?.kind !== KIND || h.v !== 1) return quit(`does not replace anything, and ${name} is there already and is no checkpoint`); if (h.key !== key) return quit(`goes on with the same addresses and the same question only, and ${name} was made with others. It is left as it is`); }
  for (let n = 0; ; n++) try { writeFileSync(lock, String(process.pid), { flag: 'wx', mode: 0o600 }); break; } catch (e) { let pid = 0; try { pid = +readFileSync(lock, 'utf8'); } catch {} if (e.code !== 'EEXIST' || n || !Number.isInteger(pid) || pid < 1 || !dead(pid)) return quit(e.code === 'EEXIST' ? `is in use: another call works on ${name}` : `cannot write beside ${name} (${e.code})`); rmSync(lock, { force: true }); }
  const put = x => { const b = Buffer.from(JSON.stringify(x) + '\n'); for (let at = 0; at < b.length;) at += writeSync(fd, b, at); }, done = new Map(), open = new Set();
  if (fresh) put({ kind: KIND, v: 1, key, of }); else { if (!text.endsWith('\n')) writeSync(fd, '\n'); for (const l of text.split('\n').slice(1)) { let x; try { x = JSON.parse(l); } catch { continue; } if (!Number.isInteger(x?.n) || x.n < 0 || x.n >= of) continue; if (x.result && Number.isInteger(x.result.exit) && typeof x.result.text === 'string' && x.result.data) { done.set(x.n, x.result); open.delete(x.n); } else if (x.asking && !done.has(x.n)) open.add(x.n); } }
  const before = done.size, unsure = new Set(open);
  return { before, unsure: unsure.size, done: i => done.get(i), lost: i => unsure.has(i), begin: i => put({ n: i, asking: true }), finish: (i, { exit, status, data, text }) => put({ n: i, result: { exit, status, data, text } }), close: () => { try { closeSync(fd); } catch {} rmSync(lock, { force: true }); } };
}
