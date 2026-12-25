// what one project has read, in a file of its own on this machine: the passages of every page, the versions they stood in, and when each was
// seen. nothing in here asks anybody for anything. a project is written to only where a call named it, and no project can see another one:
// each has its own folder, its own file and its own place for saved copies
import { Database } from 'bun:sqlite';
import { chmodSync, closeSync, constants as C, existsSync, fstatSync, lstatSync, mkdirSync, openSync, readFileSync, readSync, readdirSync, rmSync, statSync } from 'fs';
import { homedir } from 'os';
import { isAbsolute, join } from 'path';
import { HOME } from '../words.js';
import { pageAt } from '../site.js';
import { meaning } from './meaning.js';

// it is no cache: what is gone from here cannot be fetched again. so it lies where data lies, unless everything was given a place of its own
const DATA = isAbsolute(process.env.XDG_DATA_HOME || '') ? process.env.XDG_DATA_HOME : join(homedir(), '.local/share');
export const ROOT = process.env.WEB_READER_HOME ? join(HOME, 'projects') : join(DATA, 'peep', 'projects');
export const NAME = /^[a-z\d][\w-]{0,39}$/i, SPACE = 'peep-project-';
// how much a project holds. what is over goes when something new is written: small changes first, then the pages nobody read for longest
export const BOUNDS = { versions: 20, pages: 2000, days: 180, bytes: 256e6, text: 5e6, links: 500 };
const SCHEMA = 1, WAIT = 10000, DAY = 864e5;
export class Trouble extends Error {}
const wrong = why => { throw new Trouble(why); };
// one address in one way of writing it, without a place on the page
export const plain = u => { try { return pageAt(new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(u) ? u : 'https://' + u).href); } catch { return pageAt(String(u)); } };
const letters = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => 'abcdefghjkmnpqrstvwxyz23456789'[b % 30]).join('');
const sumOf = x => new Bun.CryptoHasher('sha256').update(typeof x === 'string' ? x : JSON.stringify(x)).digest('hex').slice(0, 40);
export const sumOfPassage = p => sumOf([p.kind, p.path, p.head || '', p.text, p.extra?.comment?.author || '']);
export const folderOf = name => join(ROOT, name.toLowerCase());

// the folder and the file are the person's own and nobody else's. a link, or something of another user, is not taken up
function own(name, create) {
  const dir = folderOf(name), file = join(dir, 'history.db'), mine = typeof process.getuid === 'function' ? process.getuid() : null;
  if (create) { try { mkdirSync(dir, { mode: 0o700 }); } catch (e) { if (e.code !== 'EEXIST') throw e; } }
  let d; try { d = lstatSync(dir); } catch { return null; } if (!d.isDirectory() || mine !== null && d.uid !== mine) wrong(`the folder of project ${name} is not a folder of this user, and is left alone`); if (mine !== null && d.mode & 0o077) chmodSync(dir, 0o700);
  let fd; try { fd = openSync(file, C.O_RDWR | (C.O_NOFOLLOW || 0) | (create ? C.O_CREAT : 0), 0o600); } catch (e) { if (e.code === 'ENOENT') return null; wrong(`the history of project ${name} cannot be opened (${e.code})`); }
  try { const s = fstatSync(fd); if (!s.isFile() || s.nlink > 1 || mine !== null && s.uid !== mine) wrong(`the history of project ${name} is not a file of this user, and is left alone`); if (mine !== null && s.mode & 0o077) chmodSync(file, 0o600); return { dir, file }; } finally { closeSync(fd); }
}

const TABLES = `
CREATE TABLE meta(k TEXT PRIMARY KEY, v TEXT) WITHOUT ROWID;
CREATE TABLE page(id INTEGER PRIMARY KEY AUTOINCREMENT, url TEXT NOT NULL, how TEXT NOT NULL, title TEXT NOT NULL, made INTEGER NOT NULL, used INTEGER NOT NULL, tried INTEGER NOT NULL, failed INTEGER, trouble TEXT, count INTEGER NOT NULL DEFAULT 0, UNIQUE(url, how));
CREATE TABLE door(url TEXT NOT NULL, how TEXT NOT NULL, page INTEGER NOT NULL REFERENCES page ON DELETE CASCADE, first INTEGER NOT NULL, last INTEGER NOT NULL, PRIMARY KEY(url, how, page)) WITHOUT ROWID;
CREATE INDEX door_page ON door(page);
CREATE TABLE version(id INTEGER PRIMARY KEY AUTOINCREMENT, ref TEXT NOT NULL UNIQUE, page INTEGER NOT NULL REFERENCES page ON DELETE CASCADE, n INTEGER NOT NULL, sum TEXT NOT NULL, first INTEGER NOT NULL, last INTEGER NOT NULL, whole INTEGER NOT NULL, why TEXT NOT NULL, minor INTEGER NOT NULL, title TEXT NOT NULL, type TEXT, via TEXT NOT NULL, http INTEGER, language TEXT);
CREATE INDEX version_page ON version(page, last);
CREATE TABLE passage(id INTEGER PRIMARY KEY AUTOINCREMENT, page INTEGER NOT NULL REFERENCES page ON DELETE CASCADE, sum TEXT NOT NULL, kind TEXT NOT NULL, title TEXT NOT NULL, path TEXT NOT NULL, head TEXT NOT NULL, text TEXT NOT NULL, extra TEXT NOT NULL, UNIQUE(page, sum));
CREATE TABLE stands(version INTEGER NOT NULL REFERENCES version ON DELETE CASCADE, k INTEGER NOT NULL, passage INTEGER NOT NULL REFERENCES passage, PRIMARY KEY(version, k)) WITHOUT ROWID;
CREATE INDEX stands_passage ON stands(passage);
CREATE TABLE link(page INTEGER NOT NULL REFERENCES page ON DELETE CASCADE, k INTEGER, label TEXT NOT NULL, url TEXT NOT NULL);
CREATE INDEX link_page ON link(page); CREATE INDEX link_url ON link(url);
CREATE TABLE copy(copy TEXT NOT NULL, page INTEGER NOT NULL REFERENCES page ON DELETE CASCADE, version INTEGER NOT NULL REFERENCES version ON DELETE CASCADE, at TEXT NOT NULL, seen INTEGER NOT NULL, PRIMARY KEY(copy, page)) WITHOUT ROWID;
CREATE TABLE gone(ref TEXT PRIMARY KEY, at INTEGER NOT NULL) WITHOUT ROWID;
CREATE VIRTUAL TABLE words USING fts5(text, head, path, title, content='passage', content_rowid='id', tokenize='unicode61 remove_diacritics 2');
CREATE TRIGGER passage_in AFTER INSERT ON passage BEGIN INSERT INTO words(rowid, text, head, path, title) VALUES (new.id, new.text, new.head, new.path, new.title); END;
CREATE TRIGGER passage_out AFTER DELETE ON passage BEGIN INSERT INTO words(words, rowid, text, head, path, title) VALUES ('delete', old.id, old.text, old.head, old.path, old.title); END;`;

const told = (name, e) => e instanceof Trouble ? e : new Trouble(/SQLITE_(?:BUSY|LOCKED)/.test(e?.code || '') ? `another call is writing to project ${name}, and it did not get done in ${WAIT / 1000} s` : /SQLITE_(?:NOTADB|CORRUPT)/.test(e?.code || '') ? `the history of project ${name} is damaged and cannot be read` : /SQLITE_FULL|ENOSPC/.test(e?.code || '') ? 'there is no room left on this machine' : `the history of project ${name} cannot be used (${String(e?.code || e?.name || 'unknown').slice(0, 40)})`);
// a file of a database must not be taken away while somebody has it open: the next one of that name could get a page of the old. so whoever uses
// a project holds this lock together with others, and whoever removes one holds it alone. it is an empty file, and the lock ends with its process
function held(alone, work) {
  if (!existsSync(ROOT)) return work(); const f = join(ROOT, '.lock'); closeSync(openSync(f, C.O_RDWR | C.O_CREAT | (C.O_NOFOLLOW || 0), 0o600)); const lock = new Database(f, { readwrite: true, create: false });
  try { lock.exec(`PRAGMA busy_timeout = ${WAIT}`); lock.exec(alone ? 'BEGIN EXCLUSIVE' : 'BEGIN'); if (!alone) lock.query('SELECT count(*) FROM sqlite_master').get(); return work(); } finally { lock.close(); }
}
// work(h) with the file of a project open. without create a project that is not there is null. every write is one transaction, and whoever
// writes second waits for the first
export function using(name, { create = false, write = create } = {}, work) {
  if (!NAME.test(name)) wrong('a project has a short name of letters, digits, - and _'); try { if (create) mkdirSync(ROOT, { recursive: true, mode: 0o700 }); return held(false, () => opened(name, create, write, work)); } catch (e) { throw told(name, e); }
}
function opened(name, create, write, work) {
  const at = own(name, create); if (!at) return null; const db = new Database(at.file, { readwrite: true, create: false });
  try {
    db.exec(`PRAGMA busy_timeout = ${WAIT}; PRAGMA foreign_keys = ON; PRAGMA secure_delete = ON; PRAGMA temp_store = MEMORY; PRAGMA trusted_schema = OFF`);
    const age = () => db.query('PRAGMA user_version').get().user_version; if (!age()) { if (!create) return null; if (!statSync(at.file).size) db.exec('PRAGMA auto_vacuum = INCREMENTAL');
      db.transaction(() => { if (age()) return; db.exec(TABLES); try { db.exec(`INSERT INTO words(words, rank) VALUES ('secure-delete', 1)`); } catch {} db.query('INSERT INTO meta VALUES (?, ?), (?, ?), (?, ?)').run('name', name, 'space', SPACE + letters(16), 'made', String(Date.now())); db.exec(`PRAGMA user_version = ${SCHEMA}`); }).immediate(); }
    if (age() !== SCHEMA) wrong(`the history of project ${name} was written by another version of peep, and is left as it is`);
    const h = { db, name, one: (q, ...a) => db.query(q).get(...a), all: (q, ...a) => db.query(q).all(...a), run: (q, ...a) => db.query(q).run(...a) }; return write ? db.transaction(() => work(h)).immediate() : db.transaction(() => work(h)).deferred();
  } finally { db.close(); }
}
export const spaceOf = (name, create = false) => using(name, { create }, h => h.one(`SELECT v FROM meta WHERE k = 'space'`).v);
export const projects = () => { let L = []; try { L = readdirSync(ROOT).filter(n => NAME.test(n) && existsSync(join(ROOT, n, 'history.db'))); } catch {} return L.sort(); };

// ---- what is kept
const pageBy = (h, url, how) => h.one('SELECT p.* FROM door d JOIN page p ON p.id = d.page WHERE d.url = ? AND d.how = ? ORDER BY d.last DESC, p.id DESC LIMIT 1', plain(url), how);
export { pageBy as pageOf };
export const waysOf = (h, url) => h.all('SELECT DISTINCT how FROM door WHERE url = ? ORDER BY how', plain(url)).map(x => x.how);
export const versionsOf = (h, page) => h.all('SELECT * FROM version WHERE page = ? ORDER BY last DESC, id DESC', page);
export const shaped = p => ({ ...p, path: p.path ? p.path.split('\n') : [], extra: JSON.parse(p.extra) });
export const passagesOf = (h, version) => h.all('SELECT p.*, s.k FROM stands s JOIN passage p ON p.id = s.passage WHERE s.version = ? ORDER BY s.k', version).map(shaped);
export const copyKnown = (h, copy, page) => { const c = h.one('SELECT * FROM copy WHERE copy = ? AND page = ?', copy, page); return c && { ...c, at: JSON.parse(c.at) }; };

// got: { requested, final, how, at, whole, why, title, type, via, http, language, copy, passages: [{ at, kind, path, head, text, extra }], links }.
// returns { page, version, is: 'page' | 'version' | 'same', at: the numbers its passages have in the copy that was read }
export function keep(h, got, { now = Date.now(), bounds = BOUNDS } = {}) {
  const url = plain(got.final), at = Math.min(got.at, now), P = got.passages.map(p => ({ ...p, sum: sumOfPassage(p) })), sum = sumOf(P.map(p => p.sum));
  let page = h.one('SELECT * FROM page WHERE url = ? AND how = ?', url, got.how), is = 'same';
  if (!page) { page = h.one('INSERT INTO page(url, how, title, made, used, tried) VALUES (?, ?, ?, ?, ?, ?) RETURNING *', url, got.how, got.title, now, now, at); is = 'page'; }
  h.run('UPDATE page SET used = max(used, ?), tried = max(tried, ?), failed = CASE WHEN failed > ? THEN failed END, trouble = CASE WHEN failed > ? THEN trouble END WHERE id = ?', now, at, at, at, page.id);
  for (const u of new Set([url, plain(got.requested)])) h.run('INSERT INTO door VALUES (?1, ?2, ?3, ?4, ?4) ON CONFLICT DO UPDATE SET first = min(first, ?4), last = max(last, ?4)', u, got.how, page.id, at);
  // the version it is: one with the same passages, when no other whole one was seen between it and now. a page that went back to old words is a
  // new version, a read that was slower than a later one finds its own place in time, and half a page is no sign that anything changed
  const V = h.all('SELECT * FROM version WHERE page = ? AND via = ?', page.id, got.via), crossed = (v, a, z) => V.some(w => w !== v && w.whole && w.first < z && w.last > a);
  let version = V.find(v => v.sum === sum && (at >= v.first && at <= v.last || (at > v.last ? !crossed(v, v.last, at) : !crossed(v, at, v.first))));
  if (version) version = h.one(`UPDATE version SET first = min(first, ?1), last = max(last, ?1), whole = max(whole, ?2), why = CASE WHEN whole OR ?2 THEN '' ELSE why END WHERE id = ?3 RETURNING *`, at, +got.whole, version.id);
  else {
    const before = got.whole && V.filter(v => v.whole && v.last <= at).sort((a, b) => b.last - a.last)[0], minor = !!before && meaning(passagesOf(h, before.id), P).nothing, n = h.one('UPDATE page SET count = count + 1 WHERE id = ? RETURNING count', page.id).count;
    version = h.one('INSERT INTO version(ref, page, n, sum, first, last, whole, why, minor, title, type, via, http, language) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING *', letters(10), page.id, n, sum, at, at, +got.whole, got.whole ? '' : got.why, +minor, got.title, got.type, got.via, got.http, got.language);
    P.forEach((p, k) => { h.run('INSERT INTO passage(page, sum, kind, title, path, head, text, extra) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING', page.id, p.sum, p.kind, got.title, p.path.join('\n'), p.head || '', p.text, JSON.stringify(p.extra || {})); h.run('INSERT INTO stands SELECT ?, ?, id FROM passage WHERE page = ? AND sum = ?', version.id, k, page.id, p.sum); });
    if (is !== 'page') is = 'version';
  }
  const top = h.one('SELECT id FROM version WHERE page = ? AND whole ORDER BY last DESC, id DESC LIMIT 1', page.id);
  if (top?.id === version.id) { h.run('UPDATE page SET title = ? WHERE id = ?', got.title, page.id); if (is !== 'same') { h.run('DELETE FROM link WHERE page = ?', page.id); for (const l of got.links.slice(0, bounds.links)) h.run('INSERT INTO link VALUES (?, ?, ?, ?)', page.id, l.k, l.label, plain(l.url)); } }
  const places = P.map(p => p.at); if (got.copy) { h.run('INSERT INTO copy VALUES (?, ?, ?, ?, ?) ON CONFLICT DO UPDATE SET version = excluded.version, at = excluded.at, seen = excluded.seen', got.copy, page.id, version.id, JSON.stringify(places), at); h.run('DELETE FROM copy WHERE page = ?1 AND copy NOT IN (SELECT copy FROM copy WHERE page = ?1 ORDER BY seen DESC LIMIT 5)', page.id); }
  return { page: h.one('SELECT * FROM page WHERE id = ?', page.id), version, is, at: places, dropped: tidy(h, page.id, now, bounds) };
}
// a copy that was looked at before, read again from the machine or found unchanged: only the times go on
export function seen(h, { requested, how, at, copy }, now = Date.now()) {
  const page = pageBy(h, requested, how), c = page && copyKnown(h, copy, page.id), v = c && h.one('SELECT * FROM version WHERE id = ?', c.version); if (!v || !v.whole) return null; at = Math.min(at, now);
  if (at > v.last && h.one('SELECT 1 FROM version WHERE page = ? AND id != ? AND via = ? AND whole AND last > ? AND first < ?', page.id, v.id, v.via, v.last, at)) return null;
  h.run('UPDATE page SET used = max(used, ?), tried = max(tried, ?), failed = CASE WHEN failed > ? THEN failed END, trouble = CASE WHEN failed > ? THEN trouble END WHERE id = ?', now, at, at, at, page.id); h.run('UPDATE version SET last = max(last, ?) WHERE id = ?', at, v.id); h.run('UPDATE door SET last = max(last, ?) WHERE page = ? AND url IN (?, ?) AND how = ?', at, page.id, page.url, plain(requested), how); h.run('UPDATE copy SET seen = max(seen, ?) WHERE copy = ? AND page = ?', at, copy, page.id);
  return { page, version: h.one('SELECT * FROM version WHERE id = ?', v.id), is: 'same', at: c.at, dropped: [] };
}
// the site did not give the page. of a page that was never read there is nothing to say
export function failed(h, { requested, how, at, why }) { const page = pageBy(h, requested, how); if (!page || at < (page.failed || 0)) return null; h.run('UPDATE page SET tried = max(tried, ?), failed = ?, trouble = ? WHERE id = ?', at, at, why.replace(/\s*\.\s*$/, '').slice(0, 300), page.id); return page; }

// ---- what goes
const orphans = (h, page) => h.run('DELETE FROM passage WHERE page = ?1 AND id NOT IN (SELECT s.passage FROM stands s JOIN version v ON v.id = s.version WHERE v.page = ?1)', page);
// a reference to what the bounds took away is remembered as that, without a word of what it said
function dropVersion(h, v, now) { h.run('INSERT OR IGNORE INTO gone VALUES (?, ?)', v.ref, now); h.run('DELETE FROM version WHERE id = ?', v.id); }
function dropPage(h, page) { h.run('DELETE FROM version WHERE page = ?', page); h.run('DELETE FROM passage WHERE page = ?', page); h.run('DELETE FROM page WHERE id = ?', page); }
const doorsOf = (h, page) => h.all('SELECT DISTINCT url FROM door WHERE page = ?', page).map(x => x.url);
const sizeOf = h => { const n = k => Object.values(h.one('PRAGMA ' + k))[0]; return (n('page_count') - n('freelist_count')) * n('page_size'); };
function tidy(h, page, now, bounds) {
  const over = h.all('SELECT * FROM version WHERE page = ?1 ORDER BY (id = (SELECT id FROM version WHERE page = ?1 AND whole ORDER BY last DESC, id DESC LIMIT 1)) DESC, (id = (SELECT id FROM version WHERE page = ?1 ORDER BY last DESC, id DESC LIMIT 1)) DESC, minor, whole DESC, last DESC LIMIT -1 OFFSET ?2', page, bounds.versions); for (const v of over) dropVersion(h, v, now); if (over.length) orphans(h, page);
  const urls = [], out = p => { urls.push(...doorsOf(h, p.id)); for (const v of h.all('SELECT * FROM version WHERE page = ?', p.id)) dropVersion(h, v, now); dropPage(h, p.id); };
  for (const p of h.all('SELECT id FROM page WHERE used < ? AND id != ?', now - bounds.days * DAY, page)) out(p); for (const p of h.all('SELECT id FROM page WHERE id != ? ORDER BY used DESC, id DESC LIMIT -1 OFFSET ?', page, bounds.pages - 1)) out(p);
  while (sizeOf(h) > bounds.bytes) { const p = h.one('SELECT id FROM page WHERE id != ? ORDER BY used, id LIMIT 1', page); if (!p) break; out(p); }
  h.run('DELETE FROM gone WHERE ref NOT IN (SELECT ref FROM gone ORDER BY at DESC LIMIT 5000)'); return urls;
}
// a page and all that was kept of it, for good: the file is written anew, so that none of its words stays behind in it. returns the addresses
export function forgetPage(name, url) {
  const out = using(name, { write: true }, h => { const L = h.all('SELECT DISTINCT page FROM door WHERE url = ?', plain(url)).map(x => x.page), urls = [], refs = L.flatMap(p => versionsOf(h, p)); for (const p of L) { urls.push(...doorsOf(h, p)); dropPage(h, p); } return { pages: L.length, versions: refs.length, urls: [...new Set(urls)] }; });
  if (out?.pages) scrub(name); return out;
}
function scrub(name) { try { held(false, () => { const at = own(name, false); if (!at) return; const db = new Database(at.file, { readwrite: true, create: false }); try { db.exec(`PRAGMA busy_timeout = ${WAIT}; PRAGMA secure_delete = ON; PRAGMA temp_store = MEMORY`); db.exec(`INSERT INTO words(words) VALUES ('rebuild')`); db.exec('VACUUM'); } finally { db.close(); } }); } catch (e) { throw told(name, e); } }
// the copies of these addresses in the project's place, whatever they were asked for with. each copy begins with the address it came from
export function dropCopies(space, urls) {
  const d = `${HOME}/spaces/${space}/pages`, gone = new Set(urls.map(plain)); if (!space?.startsWith(SPACE) || !gone.size || !existsSync(d)) return;
  for (const f of readdirSync(d)) try { let head = {}, fd = openSync(`${d}/${f}`, 'r'); try { const b = Buffer.alloc(65536), n = readSync(fd, b), t = b.toString('utf8', 0, n), i = t.indexOf('\n'); head = JSON.parse(i < 0 ? readFileSync(`${d}/${f}`, 'utf8').split('\n', 1)[0] : t.slice(0, i)); } finally { closeSync(fd); } if (gone.has(plain(head.url || '')) || [...gone].some(u => f.split('-')[0] === Bun.hash(u).toString(36))) rmSync(`${d}/${f}`, { force: true }); } catch {}
}
// everything of a project, also when its file is damaged, and every place for copies that belongs to no project any more
export function forgetProject(name) {
  const dir = folderOf(name); let d = null; try { d = lstatSync(dir); } catch {} if (!d) return null; if (!d.isDirectory()) wrong(`the folder of project ${name} is not a folder of this user, and is left alone`);
  try { return held(true, () => { let pages = null; try { pages = opened(name, false, false, h => h.one('SELECT count(*) n FROM page').n); } catch {} rmSync(dir, { recursive: true, force: true });
    let sure = true; const mine = new Set(projects().map(n => { try { return opened(n, false, false, h => h.one(`SELECT v FROM meta WHERE k = 'space'`).v); } catch { sure = false; } })), all = `${HOME}/spaces`; if (sure && existsSync(all)) for (const s of readdirSync(all)) if (s.startsWith(SPACE) && !mine.has(s)) rmSync(`${all}/${s}`, { recursive: true, force: true }); return { pages: pages || 0 }; }); } catch (e) { throw told(name, e); }
}

// ---- how far it can be trusted
// a page that has stood unchanged for long is asked about less often than one that changed a moment ago: a tenth of the time it was seen the
// same, between a quarter of an hour, as long as a saved copy lasts, and a day
export const lastsFor = v => Math.min(Math.max((v.last - v.first) * .1, 15 * 60e3), DAY);
export function pageState(h, page, now = Date.now()) {
  const V = versionsOf(h, page.id), whole = V.find(v => v.whole) || null, newest = V[0] || null, broken = newest && !newest.whole && whole ? newest : null, failed = page.failed && page.failed > (newest?.last || 0) ? page.failed : 0, base = whole || newest;
  return { versions: V, whole, newest, broken, failed, trouble: failed ? page.trouble : '', old: !!base && now - base.last > lastsFor(base) };
}
// a passage: does the last whole read of its page still have it? 'seen', 'gone', or 'unsure' when it was only ever read on a part of a page
export function standing(h, page, passage, now = Date.now(), state = pageState(h, page, now)) {
  const mine = new Set(h.all('SELECT version FROM stands WHERE passage = ?', passage).map(x => x.version)), V = state.versions.filter(v => mine.has(v.id)), last = Math.max(...V.map(v => v.last)), first = Math.min(...V.map(v => v.first)), { whole, broken } = state;
  const is = whole && whole.last > last && !mine.has(whole.id) ? 'gone' : whole && mine.has(whole.id) || V.some(v => v.whole) ? 'seen' : 'unsure', missing = is !== 'gone' && broken && broken.last > last;
  return { is, first, last, missing, stale: is === 'gone' || !!state.failed || !!missing || now - last > lastsFor(whole && mine.has(whole.id) ? whole : V[0]) };
}
// where an address led before it led to this page
export const ledTo = (h, url, how, page) => h.one('SELECT p.url, d.last FROM door d JOIN page p ON p.id = d.page WHERE d.url = ? AND d.how = ? AND p.id != ? ORDER BY d.last DESC LIMIT 1', plain(url), how, page);
