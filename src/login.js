// a login the user hands over in a private file, for one host, a few paths and a short time. the file never leaves this module:
// what comes out is a function that gives the cookies for an address, or null for every address the file does not name. no
// message from here holds anything that was in the file.
import { openSync, fstatSync, readFileSync, closeSync, constants } from 'fs';

const LONGEST = 31 * 864e5, no = why => { throw new Error(why); };
export function loginFrom(file, url) {
  let fd, raw; try { fd = openSync(file, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK); } catch (e) { no(e.code === 'ENOENT' ? 'the login file is not there' : e.code === 'ELOOP' ? 'the login file is a link to another file, and has to be the file itself' : 'the login file cannot be opened'); }
  try { const s = fstatSync(fd); if (!s.isFile()) no('the login file is not a file'); if (process.getuid && s.uid !== process.getuid()) no('the login file belongs to somebody else'); if (s.mode & 0o077) no('the login file can be read by others: chmod 600 it'); if (s.size > 65536) no('the login file is too big for one'); raw = readFileSync(fd, 'utf8'); } finally { closeSync(fd); }
  let f; try { f = JSON.parse(raw); } catch { no('the login file is not valid JSON'); }
  if (!f || typeof f !== 'object' || Array.isArray(f) || Object.keys(f).some(k => !['origin', 'paths', 'expires', 'cookies'].includes(k))) no('the login file holds origin, paths, expires and cookies, and nothing else');
  let o; try { o = new URL(f.origin); } catch {} if (typeof f.origin !== 'string' || !o || o.protocol !== 'https:' || o.origin !== f.origin) no('origin in the login file has to be exactly one https host, like https://example.com');
  if (!Array.isArray(f.paths) || !f.paths.length || f.paths.length > 20 || f.paths.some(p => typeof p !== 'string' || !p.startsWith('/') || /[?#\\*]|%2f|%5c/i.test(p) || new URL(p, o).pathname !== p)) no('paths in the login file has to list where the login may be used, like /account/');
  const till = typeof f.expires === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(f.expires) ? Date.parse(f.expires) : NaN; if (!(till > 0)) no('expires in the login file has to be a time like 2027-01-31T12:00:00Z'); if (till <= Date.now()) no('the login file has expired'); if (till > Date.now() + LONGEST) no('expires in the login file is more than 31 days away');
  const C = f.cookies && typeof f.cookies === 'object' && !Array.isArray(f.cookies) ? Object.entries(f.cookies) : []; if (!C.length || C.length > 50 || C.some(([k, v]) => !/^[!#$%&'*+.^_`|~\w-]+$/.test(k) || typeof v !== 'string' || !/^[\x21\x23-\x2b\x2d-\x3a\x3c-\x5b\x5d-\x7e]*$/.test(v))) no('cookies in the login file has to be names with plain values');
  const line = C.map(([k, v]) => `${k}=${v}`).join('; '); if (line.length > 8192) no('the cookies in the login file are too long');
  const give = address => { const u = new URL(address), p = u.pathname; return u.origin === f.origin && Date.now() < till && !/%2f|%5c|%2e/i.test(p) && f.paths.some(x => p === x || p.startsWith(x.endsWith('/') ? x : x + '/')) ? line : null; };
  if (give(url) === null) no('the login file is not for this address: it names another host or other paths'); return give;
}
