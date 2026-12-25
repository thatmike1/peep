// what a read may ask for by itself, and what it leaves alone. a page may want many things while somebody only reads it, and one kind of
// request goes out for it: a GET to an address that does not say that it does something. a site can still act on such a request, because
// some do on any address, and nobody can tell that from here. so this is a promise about what is asked, and none about what a site makes of it
import { acts, mutates, plainly } from './acts.js';
import { keyed, shown } from './tell.js';

const LETTER = /[^\s@/]+@[^\s@/]+\.[^\s@/]+/, NUMBER = /^\d+$/, MARK = /^(?=.*\d)[\da-f-]{8,}$/i, LONG = /^(?=.*\d)(?=.*[a-z])[\w-]{16,}$/i;
const segments = u => u.pathname.split('/').filter(Boolean).map(s => plainly(s).replace(/;.*$/, ''));
// what only says how a page is shown. anything else in a query may name the thing that something is done to
const HOW_SHOWN = /^(?:utm_\w+|gclid|fbclid|msclkid|mc_[ce]id|lang|language|locale|hl|v|ver|version|page|p|tab|view|format|theme|print|ref|source|q|query|search|sort|order_?by)$/i, VERB = /^(?:action|act|do|op|cmd|command|task|mode|method|_method|event|a|aktion)$/i;
const named = u => segments(u).some(s => NUMBER.test(s) || MARK.test(s) || LONG.test(s) || LETTER.test(s)) || [...u.searchParams].some(([k, v]) => v && !HOW_SHOWN.test(k) && !VERB.test(k));
const personal = u => keyed(u.href) || LETTER.test(plainly(u.pathname + u.search)) || segments(u).some(s => MARK.test(s) || LONG.test(s));
const PROVES = /(?:^|[/_.?&=-])(?:verify|verification|validate|activate|activation|approve|confirm|confirmation|accept|redeem|claim|unsubscribe|opt-?out|magic-?link)(?:[/_.?&=-]|$)/i;
// a GET that says in its own words that it stands for something else: "?_method=PUT", "?query=mutation{...}"
const disguised = u => [...u.searchParams].some(([k, v]) => /^_method$/i.test(k) && !/^(?:get|head)?$/i.test(v) || /^query$/i.test(k) && /^\s*mutation\b/i.test(v));

// an address the caller gave. the reader has no login of its own, so such an address can do something only with what is written in it: a
// deed, and what it is done to. "/commands/reset" and "/language/delete" are pages to read, "/item/12/delete" and "/unsubscribe?u=1" are not.
// with a login of the caller every deed can work, so there the wider rule holds
export function declines(url, { login } = {}) {
  let u; try { u = new URL(url); } catch { return false; } if (!/^https?:$/.test(u.protocol)) return false;
  return disguised(u) || (login ? acts(url) || mutates(url) : mutates(url) && named(u) || personal(u) && (acts(url) || PROVES.test(u.pathname + u.search)));
}
// an address that nobody gave: a redirect, a frame, what a script asks for. a file of the page, like "/css/reset.css", is named after what is in it
const FILE = /\.(?:css|m?js|cjs|map|json|wasm)$/i;
export function acting(url, kind = '') {
  let u; try { u = new URL(url); } catch { return false; } if (disguised(u)) return true;
  if (/^(?:Script|Stylesheet|Other)$/.test(kind) && FILE.test(u.pathname)) { u.pathname = u.pathname.replace(/[^/]*$/, 'file'); }
  return mutates(u.href);
}
// where a walk is led: to an address that acts, when the one that was asked for was none
export const misled = (to, from, login) => declines(to, { login }) || acting(to) && !acting(from) || !!login && acts(to);
export const DECLINED = url => `was not asked for ${placeOf(url)}: by its own words that address may change something, and this reader only reads`;
export const declined = url => ({ status: 0, error: DECLINED(url), body: '', via: 'none', passing: true, declined: 'action' });

// an address to print: where it is, without what was asked there, and without anything in its path that may be somebody's key or name
export function placeOf(url) {
  let u; try { u = new URL(url); } catch { return ''; } if (!/^(?:https?|wss?):$/.test(u.protocol)) return ''; const at = segments(u).map(s => LETTER.test(s) || MARK.test(s) && !/^(?:\d{1,11}|\d{4}-\d\d(?:-\d\d)?)$/.test(s) || LONG.test(s) || s.length > 60 ? '…' : s.replace(/[\s\p{C}]+/gu, ' ')).join('/');
  return shown(`${u.origin.replace(/^ws/, 'http')}/${at}`).slice(0, 200);
}
// requests that only count or report a visit: no text of the page comes back from them
const COUNTS = /(?:^|[/._-])(?:collect|analytics?|track(?:ing|er)?|telemetry|metrics?|beacon|pixel|rum|vitals|csp|csp-?reports?|heartbeat|impressions?|page-?views?|sentry|envelope|gtm|gtag|cdn-cgi|log|logger|logging|event|ping)(?:[/._-]|$)/i;
export function mayHoldText(url, kind, body = '') { if (!/^(?:XHR|Fetch|Document|Preflight|Socket)$/.test(kind)) return false; let u; try { u = new URL(url); } catch { return true; } return /"query"\s*:/.test(body) || !COUNTS.test(u.pathname); }

// what was held back during one visit. what may have held text comes first and is never left out: past the eighth line the rest of a kind is
// added up without an address
export function ledger(most = 8) {
  const all = new Map(); return {
    add(what, url, content = false) { const address = url ? placeOf(url) : '', k = `${what} ${address} ${content}`, e = all.get(k); if (e) e.count++; else all.set(k, { what, count: 1, address, content }); },
    has: what => [...all.values()].some(e => e.what === what),
    list() { const L = [...all.values()], text = L.filter(e => e.content), other = L.filter(e => !e.content); if (text.length <= most) return [...text, ...other.slice(0, most - text.length)]; const sums = new Map(); for (const e of text.slice(most)) { const s = sums.get(e.what); if (s) s.count += e.count; else sums.set(e.what, { ...e, address: '' }); } return [...text.slice(0, most), ...sums.values()]; } };
}
