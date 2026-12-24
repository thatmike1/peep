// the reader with the word table and without it, each in a process of its own. whether the table is there is settled once per
// process, by whichever question comes first, so two ways of reading cannot share one: the order of the files would decide.
// a process says which way it really reads, and `sure` holds that against the way that was asked for.
import { afterAll } from 'bun:test';
import { existsSync, mkdtempSync, rmSync } from 'fs';
import { homedir, tmpdir } from 'os';

const TABLE = process.env.WEB_READER_MODEL || homedir() + '/.cache/web-reader/model/words.bin';
// the table is optional. where it is installed, reading with it is tested as well
export const installed = existsSync(TABLE), OFF = { WEB_READER_NO_MODEL: '1' }, ON = { WEB_READER_NO_MODEL: '' };
export const MODES = [{ name: 'words only', table: false, env: OFF }, ...(installed ? [{ name: 'word table', table: true, env: ON }] : [])];

if (import.meta.main) {
  const { hasModel } = await import('../src/words.js'), { read } = await import('../src/reader.js'), { fromHtml, fromPlain } = await import('../src/page.js'), { answer } = await import('../src/answer.js');
  const DO = {
    table: () => hasModel(), read,
    plain: (text, question, size) => DO.answer(text, question, size, t => fromPlain(t, true)),
    answer: (html, question, size, make = fromHtml) => { const d = make(html); d.blocks.forEach((b, i) => { b.id = i; }); d.page = [...d.blocks]; d.data = []; d.size = size; const { exit, text, units, near } = answer(d, question); return { exit, text, units, near }; },
  };
  process.on('message', async ({ id, what, args }) => { try { process.send({ id, value: await DO[what](...args) }); } catch (e) { process.send({ id, error: String(e?.stack || e) }); } });
  // a run that is stopped early never gets to its last test, so the process also cleans up after itself
  process.on('disconnect', () => { const home = process.env.WEB_READER_HOME || ''; if (home.startsWith(tmpdir() + '/web-reader-ap-')) rmSync(home, { recursive: true, force: true }); process.exit(0); });
}

// one such process for the file that asks, started with its first question and ended with its last test
export function apart(mode) {
  let child, home, n = 0; const open = new Map(), drop = why => { for (const { no } of open.values()) no(Error(why)); open.clear(); };
  const start = () => { home = mkdtempSync(tmpdir() + '/web-reader-ap-'); child = Bun.spawn([process.execPath, import.meta.path], { env: { ...process.env, WEB_READER_HOME: home, WEB_READER_CHROME: '/nowhere', ...mode.env }, stdio: ['ignore', 'ignore', 'inherit'], ipc(m) { const w = open.get(m.id); open.delete(m.id); m.error ? w?.no(Error(m.error)) : w?.ok(m.value); }, onExit: (_, code) => drop(`the reader's process ended (${code})`) }); };
  const call = (what, ...args) => new Promise((ok, no) => { if (!child) start(); open.set(++n, { ok, no }); child.send({ id: n, what, args }); });
  let sure; const ask = async (...a) => { const is = await (sure ||= call('table')); if (is !== mode.table) throw Error(`asked to read ${mode.table ? 'with' : 'without'} the word table, and it reads ${is ? 'with' : 'without'} it`); return call(...a); };
  afterAll(async () => { if (!child) return; child.kill(); await child.exited; rmSync(home, { recursive: true, force: true }); });
  return { table: () => call('table'), read: (request, priv) => ask('read', request, priv), answer: (html, question, size = 9e3) => ask('answer', html, question, size), plain: (text, question, size = 9e3) => ask('plain', text, question, size) };
}
