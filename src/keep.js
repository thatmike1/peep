// a new file on this machine with what was read, and only where the person at the command line said so. it never replaces anything:
// the folder has to be there, and the name must not be, not even as a link that leads nowhere
import { lstatSync, statSync, realpathSync, openSync, writeSync, closeSync, fsyncSync, linkSync, unlinkSync } from 'fs';
import { named } from './tell.js';
import { basename, dirname, join, resolve } from 'path';

// is this a place for it? told before anything is fetched. returns { path } or { error }
export function placeFor(given, ending) {
  if (!given?.trim() || given === '-' || given.includes('\0') || /[/\\]$/.test(given) || /^\.\.?$/.test(basename(given))) return { error: 'needs the name of a new file' };
  const full = resolve(given), name = basename(full); if (ending && !new RegExp(`\\.${ending}$`, 'i').test(name)) return { error: `writes a .${ending} file, and ${named(name, 'the name')} does not end like one` }; if (Buffer.byteLength(name) > 240) return { error: 'has too long a file name' };
  let dir; try { dir = realpathSync(dirname(full)); if (!statSync(dir).isDirectory()) throw 0; } catch { return { error: `has no folder ${named(dirname(full), 'there')} to write in, and none is made` }; }
  const path = join(dir, name); try { lstatSync(path); return { error: `does not replace anything, and ${named(path, 'the file')} is there already` }; } catch (e) { if (e.code !== 'ENOENT') return { error: `cannot look at ${named(path, 'the file')} (${e.code})` }; } return { path };
}
// whole or not at all: it is written beside its place under a name of its own and then linked there, which fails when somebody was faster
export function put(path, data) {
  const bytes = typeof data === 'string' ? Buffer.from(data) : data, tmp = join(dirname(path), `.reader-${process.pid}-${Math.random().toString(36).slice(2, 10)}`); let fd, made = false;
  const all = f => { for (let at = 0; at < bytes.length;) at += writeSync(f, bytes, at); };
  try { fd = openSync(tmp, 'wx', 0o600); made = true; all(fd); try { fsyncSync(fd); } catch {} closeSync(fd); fd = undefined;
    try { linkSync(tmp, path); } catch (e) { if (e.code === 'EEXIST') return { error: `${named(path, 'the file')} came into being meanwhile, and it is left as it is` }; if (!/^(?:EPERM|ENOTSUP|EOPNOTSUPP|ENOSYS|EMLINK|EXDEV)$/.test(e.code)) throw e; const f = openSync(path, 'wx', 0o600); try { all(f); } catch (x) { closeSync(f); unlinkSync(path); throw x; } closeSync(f); }
    return { bytes: bytes.length };
  } catch (e) { return { error: e.code === 'EEXIST' ? `${named(path, 'the file')} came into being meanwhile, and it is left as it is` : `${named(path, 'the file')} could not be written (${e.code || e.message})` }; } finally { if (fd !== undefined) try { closeSync(fd); } catch {} if (made) try { unlinkSync(tmp); } catch {} }
}
