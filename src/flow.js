// pages handed to a caller one by one, never faster than the caller takes them, and a call that ends when the caller has had enough

// what onPage is told, one page after another. pace() is what a reading worker waits for before it asks for more: until every page so far
// was taken, or until the call is stopped. an onPage that throws stops the call, and the caller gets its error
export function listener(onPage, end) {
  let chain = Promise.resolve(), bad = null; const stop = new Promise(ok => end.signal.aborted ? ok() : end.signal.addEventListener('abort', ok, { once: true })), pace = () => Promise.race([chain, stop]);
  return { hear: page => { chain = chain.then(() => end.signal.aborted ? undefined : onPage(page)).catch(e => { bad ||= { e }; end.abort(); }); }, pace, done: async () => { await pace(); if (bad) throw bad.e; } };
}
// a signal of its own for a call, which also ends with the caller's
export function ending(signal) { const end = new AbortController(), off = () => end.abort(); if (signal?.aborted) end.abort(); else signal?.addEventListener('abort', off, { once: true }); return { end, free: () => signal?.removeEventListener('abort', off) }; }
// the same as an iterator. leaving the loop stops the call. what next() gives when it is done is the result
export async function* flow(run, signal) {
  const { end, free } = ending(signal), ready = []; let wake = () => {}, over = null, taken = null;
  const all = run({ signal: end.signal, onPage: page => new Promise(ok => { ready.push({ page, ok }); wake(); }) }).then(result => { over = { result }; }, error => { over = { error }; }).finally(() => wake());
  try { for (;;) { if (ready.length) { taken = ready.shift(); yield taken.page; taken.ok(); taken = null; continue; } if (over) break; await new Promise(ok => { wake = ok; if (ready.length || over) ok(); }); } if (over.error) throw over.error; return over.result; }
  finally { if (!over) { end.abort(); taken?.ok(); for (const x of ready) x.ok(); await all; } free(); }
}
