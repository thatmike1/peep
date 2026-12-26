// the reader for code that runs in Node 18 or newer. each call starts it once, on this machine, and hands over the call as JSON: in a checkout
// Bun with this folder's reader, and where this file lies alone the standalone program "peep" beside it. in the npm package, where it is imported as
// 'peep-reader', it is the Bun that npm fetched with it. no shell, no port, nothing is installed
//
//   import { read, readAll, stream, crawl, map, crawlPages, check, recall, cite, changes, history, forget, ReaderError } from '/path/to/node.mjs';
//   const r = await read('https://example.com', 'What is this domain for?');
//   for await (const page of stream([one, two], 'What does it cost?')) console.log(page.n, page.status);
//
// what comes back is what api.js gives: the object --json prints, with the printed form in `text`. a page that cannot be read has status
// no_page and a call that makes no sense has status usage; neither throws. a ReaderError says that there is no such object at all, by code:
//   NO_BUN     no Bun was found, or it could not be started. WEB_READER_BUN or the option bun names one
//   NO_PEEP    the standalone program could not be started. WEB_READER_PEEP or the option peep names it, and then no Bun is needed
//   CANCELLED  the signal was aborted     USAGE  the call cannot be handed over     FAILED  the reader ended without an answer
// the last argument holds what is about the call and not about the page: { signal, bun, peep, onPage }. readAll, crawl and map tell onPage of every page
// when it is finished, and wait for it before they go on. stream and crawlPages are the same as iterators. a crawl takes the options api.js names
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export class ReaderError extends Error { constructor(code, message, cause) { super(message, cause === undefined ? undefined : { cause }); this.name = 'ReaderError'; this.code = code; } }
// what a program said on its way out may quote the call
const quiet = s => String(s).replace(/\S*(?::\/|@)\S*/g, '…');
const HERE = fileURLToPath(new URL('.', import.meta.url)), BRIDGE = fileURLToPath(new URL('./src/bridge.js', import.meta.url)), PACKED = /[\\/]node_modules[\\/]peep-reader[\\/]$/.test(HERE);

// every page as it comes, and at the end the result
async function* call(message, { signal, bun, peep } = {}) {
  // what the call names goes first, then what the environment names, then what lies here. a peep in the PATH may be somebody else's, so none is looked for
  if (bun === undefined && peep === undefined) { bun = process.env.WEB_READER_BUN || undefined; if (!bun) peep = process.env.WEB_READER_PEEP || (existsSync(BRIDGE) ? undefined : HERE + 'peep'); } let flags = [];
  if (PACKED && peep === undefined) { const own = await import('./npm/runtime.mjs'); flags = own.SHUT; try { bun ??= own.runtime(); } catch (e) { throw new ReaderError('NO_BUN', e.message, e); } } if (peep === undefined) bun ??= 'bun';
  let line; try { line = JSON.stringify(message, (k, v) => { if (typeof v === 'function' || typeof v === 'symbol') throw new TypeError(`${k} is a ${typeof v}`); return v; }); } catch (e) { throw new ReaderError('USAGE', `the call cannot be handed over: ${e.message}`, e); }
  if (typeof (peep ?? bun) !== 'string' || !(peep ?? bun)) throw new ReaderError('USAGE', `${peep === undefined ? 'bun' : 'peep'} is the path of a program`); const gone = () => new ReaderError('CANCELLED', 'the call was cancelled', signal.reason); if (signal?.aborted) throw gone();
  // it runs in the reader's own folder, so that no settings file beside the caller is taken for one of Bun's
  const child = spawn(peep ?? bun, peep === undefined ? [...flags, BRIDGE] : ['bridge'], { cwd: HERE, shell: false, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] }), ready = []; let wake = () => {}, over = null, rest = '', said = '', off = false;
  const put = x => { ready.push(x); wake(); }, close = () => { if (over || off) return; off = true; child.stdin.end(); const t = setTimeout(() => child.kill('SIGKILL'), 2000); t.unref(); child.once('close', () => clearTimeout(t)); }, abort = () => { close(); put({ type: 'cancelled' }); };
  child.on('error', e => { over = over || new ReaderError(child.pid !== undefined ? 'FAILED' : peep === undefined ? 'NO_BUN' : 'NO_PEEP', child.pid !== undefined ? e.message : peep === undefined ? `Bun could not be started as ${bun} (${e.code || e.message}). Install it from bun.sh, or name it in WEB_READER_BUN` : `the program could not be started as ${peep} (${e.code || e.message}). WEB_READER_PEEP or { peep } names it`, e); wake(); });
  child.on('close', (code, by) => { over = over || new ReaderError('FAILED', `the reader ended without an answer (${by || `exit ${code}`})${said ? ': ' + quiet(said.trim()).slice(-500) : ''}`); wake(); }); child.stdin.on('error', () => {});
  child.stderr.setEncoding('utf8').on('data', s => { said = (said + s).slice(-2000); }); child.stdout.setEncoding('utf8').on('data', s => { rest += s; const L = rest.split('\n'); rest = L.pop(); for (const l of L) { let x; try { x = JSON.parse(l); } catch { x = { type: 'error', message: 'the reader answered with something that is no JSON' }; } put(x); } });
  signal?.addEventListener('abort', abort, { once: true }); child.stdin.write(line + '\n');
  try { for (;;) { while (ready.length) { if (signal?.aborted) throw gone(); const x = ready.shift(); if (x.type === 'page') { yield x.page; if (!off) child.stdin.write('taken\n'); } else if (x.type === 'end') return x.result; else if (x.type === 'error') throw new ReaderError('FAILED', quiet(x.message)); } if (signal?.aborted) throw gone(); if (over) throw over; await new Promise(ok => { wake = ok; if (ready.length || over) ok(); }); } } finally { signal?.removeEventListener('abort', abort); close(); }
}
const last = async (g, onPage) => { try { for (;;) { const x = await g.next(); if (x.done) return x.value; await onPage?.(x.value); } } finally { await g.return(); } };
const heard = (message, { onPage, ...how } = {}) => { if (onPage !== undefined && typeof onPage !== 'function') return Promise.reject(new ReaderError('USAGE', 'onPage is a function')); return last(call({ ...message, hear: !!onPage }, how), onPage); };
export const read = (page, given, how) => last(call({ what: 'read', page: page instanceof URL ? page.href : page, given }, how));
export const readAll = (pages, given, how) => heard({ what: 'readAll', pages, given }, how);
// one site, page after page, or only a list of its addresses
export const crawl = (page, given, how) => heard({ what: 'crawl', page: page instanceof URL ? page.href : page, given }, how);
export const map = (page, given, how) => heard({ what: 'map', page: page instanceof URL ? page.href : page, given }, how);
export const crawlPages = (page, given, how) => call({ what: 'crawlPages', page: page instanceof URL ? page.href : page, given }, how);
// pages as each is ready, with n, of and input. leaving the loop stops the rest. what next() gives when it is done has the counts
export const stream = (pages, given, how) => call({ what: 'stream', pages, given }, how);
export const check = how => last(call({ what: 'check' }, how));
// what a project holds (api.js). only changes asks a site, and not with { offline: true }
const kept = what => (first, given, how) => { const all = first && typeof first === 'object' && !(first instanceof URL); return last(call({ what, ...(all || first === undefined ? {} : { page: first instanceof URL ? first.href : first }), given: all ? first : given }, all ? given : how)); };
export const recall = kept('recall'), cite = kept('cite'), changes = kept('changes'), history = kept('history'), forget = kept('forget');
