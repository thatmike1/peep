// the other end of node.mjs, and in the standalone program the word "bridge". one line of JSON comes in on standard input: what to do. out go
// lines of JSON: {type: page} for each page of a stream or a crawl, then {type: end, result}. after each page it waits for a line that says
// the caller took it. when standard input closes, the caller is gone or wants no more, and so nothing more is asked
import { read, readAll, crawl, map, stream, crawlPages, check, recall, cite, changes, history, forget } from '../api.js';
import { say } from './say.js';
import { plainError } from './tell.js';

const end = new AbortController(), signal = end.signal, tell = x => { if (!say(JSON.stringify(x))) process.exit(0); }; const waiting = [];
const told = page => new Promise(ok => { waiting.push(ok); tell({ type: 'page', page }); });
async function answer({ what, page, pages, given, hear }) {
  if (what === 'changes') return changes(page, given, { signal }); const own = { recall, cite, history, forget }[what]; if (own) return own(page ?? given, given);
  const how = hear ? { signal, onPage: told } : { signal }; if (what === 'check') return check(); if (what === 'read') return read(page, given, how); if (what === 'readAll') return readAll(pages, given, how);
  if (what === 'crawl') return crawl(page, given, how); if (what === 'map') return map(page, given, how);
  const it = what === 'crawlPages' ? crawlPages(page, given, { signal }) : stream(pages, given, { signal }); for (;;) { const x = await it.next(); if (x.done) return x.value; await told(x.value); }
}
const begin = line => (async () => answer(JSON.parse(line)))().then(result => { tell({ type: 'end', result }); process.exit(0); }, e => { tell({ type: 'error', message: plainError(e) }); process.exit(1); });
let line = '', begun = false; const decoder = new TextDecoder();
for await (const chunk of Bun.stdin.stream()) { line += decoder.decode(chunk, { stream: true }); const L = line.split('\n'); line = L.pop(); for (const l of L) if (!begun) { begun = true; begin(l); } else if (l === 'taken') waiting.shift()?.(); }
end.abort(); process.exit(130);
