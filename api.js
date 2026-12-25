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
// nothing here throws for a page that cannot be read: status says no_page, and usage for a call that makes no sense. an onPage that throws does.
import { read as one, readAll as several, usage } from './src/reader.js';
import { listener, ending, flow } from './src/flow.js';

const what = given => typeof given === 'string' ? { question: given } : given && typeof given === 'object' && !Array.isArray(given) ? given : null, give = r => ({ ...r.data, text: r.text }), ODD = 'the second argument is a question or an object with options', HOW = { all: true, plainNames: true };
export async function read(url, given, { signal } = {}) { const o = what(given); return give(o ? await one({ ...o, url }, { ...HOW, ...(signal ? { signal } : {}) }) : usage(ODD)); }
async function list(urls, given, { signal, onPage } = {}, loose = false) {
  const o = what(given); if (!o) return give(usage(ODD)); if (!onPage) return give(await several(urls, o, { ...HOW, ...(signal ? { signal } : {}) }));
  const { end, free } = ending(signal), take = listener(onPage, end); try { const r = await several(urls, o, { ...HOW, loose, signal: end.signal, pace: take.pace, each: (x, at) => take.hear({ ...at, ...x.data, text: x.text }) }); await take.done(); return { ...r.data, text: loose ? r.total || r.text : r.text }; } finally { free(); }
}
export const readAll = (urls, given, how) => list(urls, given, how);
export const stream = (urls, given, { signal } = {}) => flow(how => list(urls, given, how, true), signal);
const site = async (mode, url, given, { signal, onPage } = {}) => { const o = given === undefined ? {} : mode === 'map' && typeof given === 'string' ? null : what(given); return give(o ? await (await import('./src/walks.js')).walkSite(mode, url, o, { signal, onPage }) : usage(ODD)); };
export const crawl = (url, given, how) => site('crawl', url, given, how);
export const map = (url, given, how) => site('map', url, given, how);
export const crawlPages = (url, given, { signal } = {}) => flow(how => site('crawl', url, given, how), signal);
export async function check() { return (await import('./src/check.js')).check().data; }
