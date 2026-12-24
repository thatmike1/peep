// the reader as an import, for code that runs in Bun on this machine:
//
//   import { read, readAll, check } from './api.js';
//   const r = await read('https://example.com', 'What is this domain for?');
//   if (r.status === 'answered') console.log(r.parts[0].passages[0].lines);
//
// the second argument is a question, or the same options the command line has: { view: 'outline' }, { find: 'words' },
// { meta: 'author' }, { view: 'records' }, { rows: '.card', col: ['name=h3', 'price=.price'] }, { view: 'thread' }, { question: '...', max: 500 },
// { question: '...', browser: 'never', lang: 'cs', timeout: 10 }, { follow: 'k3f9z:L5', question: '...' }. what comes back is the object --json prints, with the printed form in `text`.
// nothing here throws for a page that cannot be read: status says no_page, and usage for a call that makes no sense.
import { read as one, readAll as several, usage } from './src/reader.js';

const what = given => typeof given === 'string' ? { question: given } : given && typeof given === 'object' && !Array.isArray(given) ? given : null, give = r => ({ ...r.data, text: r.text });
export async function read(url, given) { const o = what(given); return give(o ? await one({ ...o, url }, { all: true, plainNames: true }) : usage('the second argument is a question or an object with options')); }
export async function readAll(urls, given) { const o = what(given); return give(o ? await several(urls, o, { all: true, plainNames: true }) : usage('the second argument is a question or an object with options')); }
export async function check() { return (await import('./src/check.js')).check().data; }
