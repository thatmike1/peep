// the other end of node.mjs. one line of JSON comes in on standard input: what to do. out go lines of JSON: {type: page} for each page of
// a stream, then {type: end, result}. when standard input closes, the caller is gone or wants no more, and so nothing more is asked
import { read, readAll, check } from '../api.js';
import { readAll as several, usage } from './reader.js';
import { say } from './say.js';
import { plainError } from './tell.js';

const end = new AbortController(), tell = x => { if (!say(JSON.stringify(x))) process.exit(0); };
async function answer({ what, page, pages, given }) {
  if (what === 'check') return check(); if (what === 'read') return read(page, given); if (what === 'readAll') return readAll(pages, given);
  const o = typeof given === 'string' ? { question: given } : given && typeof given === 'object' && !Array.isArray(given) ? given : null, r = o ? await several(pages, o, { all: true, plainNames: true, loose: true, signal: end.signal, each: (x, at) => tell({ type: 'page', page: { ...at, ...x.data, text: x.text } }) }) : usage('the second argument is a question or an object with options'); return { ...r.data, text: r.total || r.text };
}
let line = '', begun = false; const decoder = new TextDecoder();
for await (const chunk of Bun.stdin.stream()) { if (begun) continue; line += decoder.decode(chunk, { stream: true }); const at = line.indexOf('\n'); if (at < 0) continue; begun = true;
  (async () => answer(JSON.parse(line.slice(0, at))))().then(result => { tell({ type: 'end', result }); process.exit(0); }, e => { tell({ type: 'error', message: plainError(e) }); process.exit(1); }); }
end.abort(); process.exit(130);
