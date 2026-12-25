// the reader as an import, for code that runs in Bun on this machine:
//
//   import { read, readAll, stream, crawl, map, crawlPages, check } from './api.js';
//   const r = await read('https://example.com', 'What is this domain for?');
//   if (r.status === 'answered') console.log(r.parts[0].passages[0].lines);
//
// the second argument is a question, or the same options the command line has: { view: 'outline' }, { find: 'words' },
// { meta: 'author' }, { view: 'records' }, { rows: '.card', col: ['name=h3', 'price=.price'] }, { view: 'thread' }, { question: '...', max: 500 },
// { question: '...', browser: 'never', lang: 'cs', timeout: 10 }, { question: '...', why: true }, { question: '...', ocr: true }, { question: '...', feed: true },
// { follow: 'k3f9z:L5', question: '...' }. what comes back is the object --json prints, with the printed form in `text`.
//
// the last argument is about the call: { signal, onPage }. a signal that is aborted ends it: no further page is asked for, and what is
// ready comes back: a list with status stopped, a crawl with ended: 'interrupted', and one page alone as no_page with an error that says it
// was stopped. in Node (node.mjs) an aborted call throws a ReaderError with the code CANCELLED instead. onPage(page) hears of every page of a list or a crawl
// when it is finished. it may return a promise, and no more pages are asked for until it is done. stream and crawlPages are the same as iterators:
//
//   for await (const page of stream([one, two], 'What does it cost?')) console.log(page.n, page.status);
//   for await (const page of crawlPages('https://example.com/docs/', { question: 'What does it cost?', pages: 10, include: ['/docs/'] })) ...
//
// crawl(address, question or options) walks one site as --crawl does, map(address, options) lists its addresses: one origin, robots.txt first,
// one request at a time, and an end at the first refusal. options: pages, depth, include, exclude, timeout, megabytes, pause, and for crawl
// question, view, find, max, limit, first, for map urls. nothing of it is kept, so it cannot be gone on with later as --resume does.
// a project keeps what was read, on this machine, and only when the call names it. what it holds is found without asking anybody:
//
//   await read('https://example.com/fees', { question: 'What does a tent cost?', project: 'camping' });
//   const { matches } = await recall('tent price', { project: 'camping' });      // the words, wherever they stand in what was read
//   const quote = await cite(matches[0].ref, { project: 'camping' });            // one passage, with its source, its time and whether it still holds
//   await changes('https://example.com/fees', { project: 'camping' });           // asks the site now. { offline: true } does not
//   await history({ project: 'camping' });   await forget('https://example.com/fees', { project: 'camping' });   await forget({ project: 'camping', all: true });
//
// { private: true } reads without any copy, and WEB_READER_PRIVATE=1 makes that so for every call.
// nothing here throws for a page that cannot be read: status says no_page, and usage for a call that makes no sense. an onPage that throws does.
import { usage, noFile } from './src/reader.js';
import { read as one, readAll as several, changes as compared, secluded } from './src/history/reads.js';
import { recall as found, cite as quoted, history as held } from './src/history/look.js';
import { listener, ending, flow } from './src/flow.js';
import { homeless } from './src/place.js';
import { HOME } from './src/words.js';

const what = given => typeof given === 'string' ? { question: given } : given && typeof given === 'object' && !Array.isArray(given) ? given : null, give = r => ({ ...r.data, text: r.text }), ODD = 'the second argument is a question or an object with options', HOW = { all: true, plainNames: true }, HIDDEN = 'this is a private session (WEB_READER_PRIVATE)';
export async function read(url, given, { signal } = {}) { const o = what(given); return give(o ? await one({ ...o, url }, { ...HOW, ...(signal ? { signal } : {}) }) : usage(ODD)); }
async function list(urls, given, { signal, onPage } = {}, loose = false) {
  const o = what(given); if (!o) return give(usage(ODD)); if (!onPage) return give(await several(urls, o, { ...HOW, ...(signal ? { signal } : {}) }));
  const { end, free } = ending(signal), take = listener(onPage, end); try { const r = await several(urls, o, { ...HOW, loose, signal: end.signal, pace: take.pace, each: (x, at) => take.hear({ ...at, ...x.data, text: x.text }) }); await take.done(); return { ...r.data, text: loose ? r.total || r.text : r.text }; } finally { free(); }
}
export const readAll = (urls, given, how) => list(urls, given, how);
export const stream = (urls, given, { signal } = {}) => flow(how => list(urls, given, how, true), signal);
const site = async (mode, url, given, { signal, onPage } = {}) => { if (secluded()) return give(usage(HIDDEN + ', and a crawl keeps copies of its pages')); { const no = homeless(HOME); if (no) return give(noFile(no)); } const o = given === undefined ? {} : mode === 'map' && typeof given === 'string' ? null : what(given); return give(o ? await (await import('./src/walks.js')).walkSite(mode, url, o, { signal, onPage }) : usage(ODD)); };
export const crawl = (url, given, how) => site('crawl', url, given, how);
export const map = (url, given, how) => site('map', url, given, how);
export const crawlPages = (url, given, { signal } = {}) => flow(how => site('crawl', url, given, how), signal);
export async function check() { return (await import('./src/program.js')).program((await import('./src/check.js')).check()).data; }
const own = (o, work) => give(secluded() ? usage(HIDDEN + ', and it sees no project') : !o || typeof o !== 'object' ? usage('the last argument is an object that names the project') : work(o));
export const recall = async (words, o) => own(o, o => found(words, { project: o.project, ...(o.limit !== undefined ? { limit: o.limit } : {}) }));
export const cite = async (id, o) => own(o, o => quoted(id, { project: o.project, more: o.more === true }));
export const history = async (url, o) => own(typeof url === 'object' && url ? url : o, o => held(typeof url === 'string' ? url : undefined, { project: o.project }));
export const changes = async (url, o, { signal } = {}) => secluded() || !o || typeof o !== 'object' ? own(o, () => null) : !o.offline && homeless(HOME) ? give(noFile(homeless(HOME))) : give(await compared(url, o, { ...HOW, ...(signal ? { signal } : {}) }));
// one address, or { project, all: true } for everything a project holds
export async function forget(url, o) { const all = typeof url === 'object' && url, given = all || o; if (secluded() || !given || typeof given !== 'object') return own(given, () => null); if (all ? all.all !== true : typeof url !== 'string' || !url.trim()) return give(usage('forget takes an address, or { project, all: true }')); const { forget: gone } = await import('./src/history/cli.js'); return give(await gone(all ? undefined : url, { project: given.project })); }
