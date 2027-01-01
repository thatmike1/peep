// puts the standalone program where a shell finds it, and takes it away again. all of it is this person's own: no root, no download, no shell
// file, no setting of any agent. what somebody else put there is never replaced, and never got in front of without a word
//
//   DATA/peep/program/0.2.0-3f9c.../peep     the program, one folder for each version
//   DATA/peep/program/now                    a link to the one in use. an update turns it round in one step
//   DATA/peep/program/installed.json         the versions now and before, and the links that were made
//   BIN/peep                                 a link to now/peep
import { accessSync, chmodSync, closeSync, constants, copyFileSync, existsSync, fsyncSync, lstatSync, mkdirSync, openSync, readFileSync, readdirSync, readlinkSync, realpathSync, renameSync, rmdirSync, rmSync, statfsSync, statSync, symlinkSync, unlinkSync, writeFileSync, writeSync } from 'fs';
import { homedir } from 'os';
import { basename, delimiter, dirname, isAbsolute, join, resolve } from 'path';
import { BUILT, NAMED, PACKED, onPath, quoted, renamed, same, VERSION } from './name.js';
import { optionIn } from './tell.js';

const dataHome = () => isAbsolute(process.env.XDG_DATA_HOME || '') ? process.env.XDG_DATA_HOME : join(homedir(), '.local/share');
const SECOND = 'peep-reader', FOLDER = /^\d+\.\d+\.\d+(?:-beta\.\d+)?-[\da-f]{12}$/;
class No extends Error { constructor(exit, message, more = {}) { super(message); this.exit = exit; this.more = more; } }
const lies = p => { try { return lstatSync(p); } catch { return null; } }, folder = d => { try { return statSync(d).isDirectory(); } catch { return false; } };
export async function digest(path) { const h = new Bun.CryptoHasher('sha256'); for await (const c of Bun.file(path).stream()) h.update(c); return h.digest('hex'); }

const placed = () => { const root = join(dataHome(), 'peep/program'); return { root, now: join(root, 'now'), book: join(root, 'installed.json') }; };
// a link that leads into the folder of this program is one of its own, whatever it is called. nothing else is
const own = (p, at) => { if (!lies(p)?.isSymbolicLink()) return false; try { const to = resolve(dirname(p), readlinkSync(p)); return to === join(at.now, 'peep') || to.startsWith(at.root + '/'); } catch { return false; } };
function opened(at) { try { const s = JSON.parse(readFileSync(at.book, 'utf8')); return s && s.format === 1 && s.now ? { before: null, links: [], ...s } : null; } catch { return null; } }
function whole(path, text) { const t = `${path}.${process.pid}`; writeFileSync(t, text, { mode: 0o600 }); renameSync(t, path); }
function turn(link, to) { const t = `${link}.${process.pid}`; rmSync(t, { force: true }); symlinkSync(to, t); renameSync(t, link); }
// one at a time. the lock of one that ended in the middle belongs to nobody
function held(at, work) {
  mkdirSync(at.root, { recursive: true, mode: 0o700 }); const mine = typeof process.getuid === 'function' ? process.getuid() : null, d = lstatSync(at.root); if (!d.isDirectory() || mine !== null && d.uid !== mine) throw new No(64, `${at.root} is not a folder of this user, and is left alone`);
  const lock = join(at.root, '.busy'); for (let n = 0; ; n++) try { const f = openSync(lock, 'wx', 0o600); writeSync(f, String(process.pid)); closeSync(f); break; } catch (e) { if (e.code !== 'EEXIST') throw e; let pid = 0; try { pid = +readFileSync(lock, 'utf8'); } catch {} if (n < 3 && pid && !existsSync(`/proc/${pid}`)) { rmSync(lock, { force: true }); continue; } throw new No(2, `another install is at work (process ${pid || 'unknown'}). If there is none, remove ${lock}`); }
  return (async () => { try { return await work(); } finally { rmSync(lock, { force: true }); } })();
}
// programs that are running from one folder: it is not taken from under them
const running = dir => { try { return readdirSync('/proc').filter(p => /^\d+$/.test(p) && +p !== process.pid).some(p => { try { return readlinkSync(`/proc/${p}/exe`).startsWith(dir + '/'); } catch { return false; } }); } catch { return false; } };

// everything of that name which is not this program: in the folder it is meant for, whatever it is, and in the PATH, where a shell would start it
const others = (name, bin, at, from) => [...new Set([...(lies(join(bin, name)) ? [join(bin, name)] : []), ...onPath(name)])].filter(p => !own(p, at) && !same(p, from));
const answer = (exit, text, data = {}) => ({ exit, text, data: { status: exit === 0 ? 'ok' : exit === 3 ? 'partial' : exit === 1 ? 'not_found' : exit === 64 ? 'usage' : 'failed', exit, ...data } });

export async function install({ from = process.execPath, name, to, dry = false, version = VERSION } = {}) {
  const at = placed(), was = opened(at), std = join(homedir(), '.local/bin');
  if (name !== undefined && !NAMED.test(name)) throw new No(64, '--name takes a word of letters, digits, - and _'); if (to !== undefined && !folder(to)) throw new No(64, `--to names a folder that is there, and ${to} is none`);
  const bin = to === undefined ? std : realpathSync(to), live = (was?.links || []).filter(l => own(l.path, at)), again = name === undefined && to === undefined && live.length > 0;
  const sum = await digest(from), id = `${version}-${sum.slice(0, 12)}`, dir = join(at.root, id), said = [];
  // which name it gets. an update keeps the ones it has
  let call = name || 'peep', taken = [];
  if (!again && same(join(bin, call), from) && !own(join(bin, call), at)) throw new No(64, `${join(bin, call)} is this very program, put there by hand. It works as it is. For install to look after it, move it somewhere else and run install from there`);
  if (!again) { taken = others(call, bin, at, from); if (taken.length && name === undefined) { const first = taken; call = SECOND; const more = others(call, bin, at, from); if (more.length) throw new No(64, `${first[0]} and ${more[0]} are there already, and neither is this program. Nothing was changed. Choose a name: install --name NAME`, { taken: [...first, ...more] }); } else if (taken.length) throw new No(64, `${taken[0]} is there already, and it is not this program. Nothing was changed. Choose another name`, { taken }); }
  const links = again ? live.map(l => l.path) : [join(bin, call)], newest = was?.now?.sha256 === sum && existsSync(join(dir, 'peep')), added = links.filter(l => !own(l, at));
  const other = taken.length ? `${taken[0]} is another program called peep. It stays as it is and keeps the name.` : '';
  if (dry) return answer(0, [`would ${newest && !added.length ? 'change nothing: this version is installed' : was && !newest ? `update ${was.now.id} to ${id}` : `install ${id}`}`, ...links.map(l => `  ${l}`), `  ${dir}/`, other && `[${other} This one would be called ${call}]`].filter(Boolean).join('\n'), { dry_run: true, version, sha256: sum, name: basename(links[0]), links, program: dir, ...(taken.length ? { taken } : {}) });
  if (!again && folder(bin)) try { accessSync(bin, constants.W_OK | constants.X_OK); } catch { throw new No(2, `nothing can be written in ${bin}. Nothing was changed. Name another folder: install --to DIR`); }
  return held(at, async () => {
    if (!newest) await settle(from, dir, sum, version, at);
    const made = bin === std && !folder(bin) && !again; if (!again) mkdirSync(bin, { recursive: true });
    // what is to be taken away one day is written down before it is made
    const state = { format: 1, now: { id, version, sha256: sum, ...(BUILT ? { commit: BUILT.commit } : {}) }, before: newest ? was.before : was?.now?.id !== id && was?.now && existsSync(join(at.root, was.now.id, 'peep')) ? was.now : was?.before || null, links: [...live, ...links.filter(l => !live.some(x => x.path === l)).map(path => ({ path, ...(made ? { made: true } : {}) }))] };
    whole(at.book, JSON.stringify(state, null, 1) + '\n'); turn(at.now, id);
    for (const l of added) try { symlinkSync(join(at.now, 'peep'), l); } catch (e) { if (e.code !== 'EEXIST') throw e; if (!own(l, at)) { state.links = state.links.filter(x => x.path !== l); whole(at.book, JSON.stringify(state, null, 1) + '\n'); throw new No(64, `${l} came into being meanwhile. It is left as it is, and no link was made`); } }
    const kept = [state.now.id, state.before?.id]; for (const d of readdirSync(at.root)) if (FOLDER.test(d) && !kept.includes(d) && !running(join(at.root, d))) rmSync(join(at.root, d), { recursive: true, force: true });
    const path = links[0], word = basename(path), first = onPath(word)[0], found = !!first && same(first, path);
    said.push(newest && !added.length ? `${id} is installed already, nothing was changed` : was && !newest ? `updated ${was.now.id} to ${id}. ${quoted(word)} install --back goes back` : `installed ${id}`, ...links.map(l => `  ${l}`));
    if (other) said.push(`[${other}]`); if (!found) said.push(first ? `[${word} in your PATH is ${first}]` : `[${dirname(path)} is not in your PATH. For this shell: export PATH=${quoted(dirname(path))}:"$PATH"]`);
    said.push(found ? `[call it as ${word}]` : `[call it as ${quoted(path)}]`);
    return answer(found && !taken.length ? 0 : 3, said.join('\n'), { version, sha256: sum, name: word, call: found ? word : path, in_path: found, links, program: dir, changed: !newest || added.length > 0, before: state.before?.id || null, ...(taken.length ? { taken } : {}) });
  });
}
// the program goes into a folder of its own, is compared with what it was copied from, and has to run there before anything points at it
async function settle(from, dir, sum, version, at) {
  const size = statSync(from).size, room = (() => { try { const f = statfsSync(at.root); return f.bavail * f.bsize; } catch { return Infinity; } })(); if (room < size + 50e6) throw new No(2, `there is not enough room in ${at.root}: it takes ${Math.ceil(size / 1e6)} MB. Nothing was changed`);
  const fresh = join(at.root, `.new-${process.pid}`), file = join(fresh, 'peep'); rmSync(fresh, { recursive: true, force: true }); mkdirSync(fresh, { mode: 0o700 });
  try {
    copyFileSync(from, file); chmodSync(file, 0o755); const f = openSync(file, 'r'); try { fsyncSync(f); } finally { closeSync(f); } if (await digest(file) !== sum) throw new No(2, 'the copy is not what it was copied from. Nothing was changed');
    let ran = null; try { const c = Bun.spawnSync([file, '--version', '--json'], { stdout: 'pipe', stderr: 'pipe', timeout: 30e3 }); ran = c.exitCode === 0 ? JSON.parse(c.stdout.toString()) : null; } catch {} if (ran?.version !== version) throw new No(2, `the copy does not run in ${at.root}, perhaps because no program may run from there. Nothing was changed`);
    rmSync(dir, { recursive: true, force: true }); renameSync(fresh, dir);
  } finally { rmSync(fresh, { recursive: true, force: true }); }
}
export async function back() {
  const at = placed(), was = opened(at); if (!was) throw new No(1, 'it is not installed, so there is nothing to go back to'); if (!was.before || !existsSync(join(at.root, was.before.id, 'peep'))) throw new No(1, `there is no version before ${was.now.id}`);
  return held(at, async () => { whole(at.book, JSON.stringify({ ...was, now: was.before, before: was.now }, null, 1) + '\n'); turn(at.now, was.before.id); return answer(0, `went back from ${was.now.id} to ${was.before.id}. The same again undoes it`, { now: was.before.id, before: was.now.id }); });
}
export async function uninstall({ dry = false, close = async () => false } = {}) {
  const at = placed(), was = opened(at); if (!was) throw new No(1, lies(at.root) ? `${at.root} has no list of what was installed, so nothing is taken away` : 'it is not installed');
  const mine = was.links.filter(l => own(l.path, at)), left = was.links.filter(l => !own(l.path, at) && lies(l.path)).map(l => l.path), stay = keeps();
  const tail = [...left.map(l => `[${l} was changed by somebody since, and is left as it is]`), ...stay.map(s => `[left in place, ${s.what}: ${s.path}]`)];
  if (dry) return answer(0, ['would remove', ...mine.map(l => `  ${l.path}`), `  ${at.root}/`, ...tail].join('\n'), { dry_run: true, remove: [...mine.map(l => l.path), at.root], left, keeps: stay });
  return held(at, async () => {
    const closed = await close(); for (const l of mine) { unlinkSync(l.path); if (l.made) try { rmdirSync(dirname(l.path)); } catch {} }
    // only what install made. a file that somebody else put there stays, and so does its folder
    for (const f of readdirSync(at.root)) if (FOLDER.test(f) || /^\.new-\d+$/.test(f) || f === 'now' || f === 'installed.json') rmSync(join(at.root, f), { recursive: true, force: true });
    rmSync(join(at.root, '.busy'), { force: true }); for (const d of [at.root, dirname(at.root)]) try { rmdirSync(d); } catch {}
    return answer(0, ['removed', ...mine.map(l => `  ${l.path}`), `  ${at.root}/`, closed ? '[its browser was closed]' : '', ...tail].filter(Boolean).join('\n'), { removed: [...mine.map(l => l.path), at.root], browser_closed: closed, left, keeps: stay });
  });
}
// what was read is the person's, not the program's. it is only said where it lies
const keeps = () => [{ what: 'copies of pages', path: process.env.WEB_READER_HOME || join(homedir(), '.cache/web-reader') }, { what: 'projects', path: process.env.WEB_READER_HOME ? join(process.env.WEB_READER_HOME, 'projects') : join(dataHome(), 'peep/projects') }].filter(s => existsSync(s.path));

// ---- the words of the command line
const HELP = { install: ['--name', '--to', '--dry-run', '--back', '--json'], uninstall: ['--dry-run', '--json'], skill: ['--json'], licenses: ['--suffix-list', '--json'] };
export async function run(what) {
  const args = process.argv.slice(2), o = {}, json = args.includes('--json'), put = async r => { await Bun.write(Bun.stdout, (json ? JSON.stringify(r.data) : r.text) + '\n'); process.exit(r.exit); };
  try {
    if (args.some(a => /^(?:--help|-h)$/.test(a))) { const { TOPICS } = await import('./help.js'), { told } = await import('./name.js'); return await put(answer(0, told(TOPICS.install), { help: told(TOPICS.install) })); }
    for (let i = 0; i < args.length; i++) { const [k, v] = args[i].split(/=([^]*)/); if (!HELP[what].includes(k)) throw new No(64, `${/^-/.test(k) ? optionIn(args[i]) : `${what} takes no words`}. It has ${HELP[what].join(', ')}`); if (/^--(?:name|to)$/.test(k)) { o[k.slice(2)] = v ?? args[++i]; if (!o[k.slice(2)] || v === undefined && o[k.slice(2)].startsWith('--')) throw new No(64, `${k} needs a value`); } else if (v !== undefined) throw new No(64, `${k} takes no value`); else o[k.slice(2)] = true; }
    if (what === 'skill' || what === 'licenses') { const T = await import('./texts.js'), text = what === 'skill' ? renamed(T.SKILL) : o['suffix-list'] ? T.SUFFIXES : T.LICENSES; return await put(answer(0, text.trimEnd(), { text })); }
    if (PACKED) throw new No(64, 'npm put this in place, and npm updates it and takes it away: npm uninstall -g peep-reader, or without -g in a project');
    if (!BUILT) throw new No(64, 'this is a checkout and not the standalone program. bun pack.js --to FOLDER makes one, and FOLDER/peep install puts it in place');
    if (what === 'uninstall') return await put(await uninstall({ dry: o['dry-run'], close: async () => { if (!existsSync(join(process.env.WEB_READER_HOME || join(homedir(), '.cache/web-reader'), 'chrome.pid'))) return false; const { stop } = await import('./browser.js'); return stop(); } }));
    if (o.back) { if (o.name || o.to || o['dry-run']) throw new No(64, '--back goes alone'); return await put(await back()); }
    await put(await install({ name: o.name, to: o.to, dry: o['dry-run'] }));
  } catch (e) { const no = e instanceof No; await put(answer(no ? e.exit : 2, `${no && e.exit === 1 ? 'NOTHING DONE' : no && e.exit === 64 ? 'NOT DONE' : 'FAILED'}: ${no ? e.message : `${e.code || e.name}: ${e.path || e.message}`}`, { error: no ? e.message : `${e.code || e.name}: ${e.path || e.message}`, ...(no ? e.more : {}) })); }
}
