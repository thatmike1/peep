// the requests of a page, made by the reader in the place of the browser: only ever a GET, only through the gate, and never past the limits.
// the browser asks here for everything it wants and gets back what came, so it needs no way out of its own
import { gate } from './gate.js';
import { doubled, sent, BLURRED } from './safe.js';

// the one name this reader goes by, in plain requests and for what a page asks for
export const UA = 'Mozilla/5.0 (compatible; web-reader/0.1; local reading tool)', LANG = 'en,cs;q=0.8';
// how much is read: past this it is not a page. counted after decompression, while it comes in
export const MOST = { page: 25e6, pdf: 60e6 }, big = n => ({ error: `is too big to read (over ${n / 1e6} MB)`, body: '' });
export const DENIED = new Set([401, 402, 403, 429, 451, 503]), NAY = s => `${{ 401: 'asks for a login', 402: 'asks for payment', 429: 'asks to slow down', 503: 'is not available' }[s] || 'refused'} (${s})`;
export async function capped(stream, most) {
  const parts = []; let n = 0; if (!stream) return new Uint8Array();
  const r = stream.getReader(); for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > most) { r.cancel().catch(() => {}); return null; } parts.push(value); }
  return new Uint8Array(Buffer.concat(parts));
}
// a line that leads the browser on is handed over the way its address goes out, and not at all where nobody knows that
const LEADS = /^(?:location|refresh|link)$/i;
export const headsOf = r => [...[...r.headers].filter(([k]) => k.toLowerCase() !== 'set-cookie').map(([name, value]) => ({ name, value: LEADS.test(name) ? sent(value) : value })).filter(h => h.value !== null), ...r.headers.getSetCookie().map(value => ({ name: 'set-cookie', value }))];
export const headOf = (list, name) => list.find(h => h.name.toLowerCase() === name)?.value ?? '';

// what the plain request got, byte for byte, kept under the page object it gave back and under nothing else. so the browser can go on from the
// very reply that this read came to, and no other read can get at it: not one of the same address, not a later one, and none with a login
const RAW = new WeakMap();
export const remember = (page, raw) => { RAW.set(page, raw); return page; };
export function replyOf(page, url, lang) { const raw = page && typeof page === 'object' ? RAW.get(page) : null; if (!raw) return []; RAW.delete(page); return raw.asked === url && raw.lang === (lang || '') ? [...raw.hops] : []; }

// what a page sets on a request of its own goes along, but not what belongs to the line, what says who asks, and what turns a GET into something else
const OWN = /^(?:host|connection|proxy-.*|keep-alive|te|trailer|transfer-encoding|upgrade|expect|content-.*|accept-encoding|accept-language|user-agent|sec-.*|if-.*|purpose|x-purpose|origin-trial)$/i;
export const OVERRIDE = /^x-(?:http-)?method(?:-override)?$/i;
const AT_ONCE = 8, SLOW = 15e3, QUIET = 400, STREAM = 4e3;
export async function wire(home, { resolve, lang, left, bytes } = {}) {
  const g = await gate(home, { resolve, ...(bytes ? { bytes } : {}) }), stop = new AbortController(), queue = []; let busy = 0;
  const turn = () => new Promise(ok => { if (busy < AT_ONCE) { busy++; ok(); } else queue.push(ok); }), free = () => { const next = queue.shift(); if (next) next(); else busy--; };
  // one request. a redirect is handed back as it came. part: what had come of a page when the time was up. live: a stream that has no end
  async function get(url, given = {}, { document } = {}) {
    // a path that begins with two slashes would go out with one, and what came back would stand in the page as the answer of an address nobody asked
    if (doubled(url)) return { error: 'was not asked for' };
    await turn(); let r = null; const parts = []; let n = 0, cut = false;
    try {
      const late = AbortSignal.timeout(Math.max(50, Math.min(SLOW, left(SLOW)))), till = AbortSignal.any([late, stop.signal]); if (stop.signal.aborted) return { error: 'was stopped' };
      const headers = { ...Object.fromEntries(Object.entries(given).filter(([k]) => !OWN.test(k) && !OVERRIDE.test(k))), 'user-agent': UA, 'accept-language': lang || LANG };
      r = await fetch(url, { headers, signal: till, redirect: 'manual', proxy: g.address }); if (g.trouble && r.status === 502) return { error: g.trouble }; const list = headsOf(r);
      if (r.status >= 300 && r.status < 400 && r.headers.get('location')) { r.body?.cancel().catch(() => {}); if (sent(r.headers.get('location')) === null) return { error: BLURRED }; return { status: r.status, headers: list, body: Buffer.alloc(0) }; }
      if (+r.headers.get('content-length') > MOST.page) { r.body?.cancel().catch(() => {}); return big(MOST.page); }
      const stream = /event-stream/i.test(r.headers.get('content-type') || ''), reader = r.body?.getReader(), began = Date.now(); let pending = null;
      while (reader) {
        pending ||= reader.read(); let got;
        try { got = stream ? await Promise.race([pending, new Promise(ok => setTimeout(() => ok(null), n ? QUIET : STREAM))]) : await pending; } catch (e) { if (!late.aborted || !(document || stream) || !n) throw e; cut = true; break; }
        // of what never ends, the first part is the page's text, and nobody waits for the rest
        if (!got || stream && Date.now() - began > STREAM) { pending.catch(() => {}); reader.cancel().catch(() => {}); if (got?.value) parts.push(got.value); break; }
        pending = null; if (got.done) break; n += got.value.length; if (n > MOST.page) { reader.cancel().catch(() => {}); return big(MOST.page); } parts.push(got.value);
      }
      if (g.full) return big(90e6); return { status: r.status, headers: list, body: Buffer.concat(parts), ...(stream ? { live: true } : {}), ...(cut ? { part: true } : {}) };
    } catch (e) { return { error: stop.signal.aborted ? 'was stopped' : g.full ? big(90e6).error : g.trouble || (e.name === 'TimeoutError' || /abort|timed? ?out/i.test(e.name + e.message) ? 'timed out' : String(e.code || e.message)) }; } finally { free(); }
  }
  return { get, gate: g, stop: () => stop.abort(), close() { stop.abort(); g.close(); } };
}
