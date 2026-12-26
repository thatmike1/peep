// what a read may ask for by itself, and what it leaves alone. a page may want many things while somebody only reads it, and one kind of
// request goes out for it: a GET to an address that does not say that it does something. a site can still act on such a request, because
// some do on any address, and nobody can tell that from here. so this is a promise about what is asked, and none about what a site makes of it
import { acts, mutates, plainly } from './acts.js';
import { keyed, secretIn, shown } from './tell.js';

const LETTER = /[^\s@/]+@[^\s@/]+\.[^\s@/]+/, NUMBER = /^\d+$/, MARK = /^(?=.*\d)[\da-f-]{8,}$/i, LONG = /^(?=.*\d)(?=.*[a-z])[\w-]{16,}$/i;
const segments = u => u.pathname.split('/').filter(Boolean).map(s => plainly(s).replace(/;.*$/, ''));
// what only says how a page is shown. anything else in a query may name the thing that something is done to
const HOW_SHOWN = /^(?:utm_\w+|gclid|fbclid|msclkid|mc_[ce]id|lang|language|locale|hl|v|ver|version|page|p|tab|view|format|theme|print|ref|source|q|query|search|sort|order_?by)$/i, VERB = /^(?:action|act|do|op|cmd|command|task|mode|method|_method|event|a|aktion)$/i;
const named = u => segments(u).some(s => NUMBER.test(s) || MARK.test(s) || LONG.test(s) || LETTER.test(s)) || [...u.searchParams].some(([k, v]) => v && !HOW_SHOWN.test(k) && !VERB.test(k));
// the address without what only says how it is shown, or what is looked for: words to search by may hold a name, a mail or any verb
const core = u => { const c = new URL(u.origin + u.pathname); for (const [k, v] of u.searchParams) if (!HOW_SHOWN.test(k)) c.searchParams.append(k, v); return c; };
const personal = c => keyed(c.href) || LETTER.test(plainly(c.pathname + c.search)) || segments(c).some(s => MARK.test(s) || LONG.test(s));
const PROVES = /(?:^|[/_.?&=-])(?:verify|verification|validate|activate|activation|approve|confirm|confirmation|accept|redeem|claim|unsubscribe|opt-?out|magic-?link)(?:[/_.?&=-]|$)/i;
// a GET that says in its own words that it stands for something else: "?_method=PUT", "?query=mutation{...}"
const disguised = u => [...u.searchParams].some(([k, v]) => /^_method$/i.test(k) && !/^(?:get|head)?$/i.test(v) || /^query$/i.test(k) && /^\s*mutation\b/i.test(v));

// an address the caller gave. the reader has no login of its own, so such an address can do something only with what is written in it: a
// deed, and what it is done to. "/commands/reset" and "/language/delete" are pages to read, "/item/12/delete" and "/unsubscribe?u=1" are not.
// with a login of the caller every deed can work, so there the wider rule holds
export function declines(url, { login } = {}) {
  let u; try { u = new URL(url); } catch { return false; } if (!/^https?:$/.test(u.protocol)) return false;
  return disguised(u) || (login ? acts(url) || mutates(url) : mutates(url) && named(u) || personal(core(u)) && (acts(url) || PROVES.test(core(u).pathname + core(u).search)));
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
// a link that is followed on the strength of what stands on it. acts() knows the usual deeds. these are orders it does not know, and they are
// short: "Place order", "Book now", "Leave this group", "Unsubscribe immediately", "Reset password". where every page explains something, what
// stands on a link is a title, and that is the same rule there as here
const MY = '(?:(?:a|an|my|your|the|this|our|new)\\s+){0,2}', SAID = new RegExp(`^(?:(?:please|yes,?|ok,?)\\s+)?(?:place\\s+${MY}order|leave\\s+${MY}(?:group|team|channel|chat|room|club|course|organi[sz]ation|workspace|wait(?:ing )?list|list|event)|(?:unsubscribe|opt[ -]?out|sign me up|count me in)(?:\\s+\\S+){0,5}|reset\\s+${MY}(?:password|passphrase|pin|account|api key|key|token|settings|progress)|(?:enrol|enroll|register|subscribe|sign up)\\s+(?:me|us)(?:\\s+\\S+){0,4}|(?:regenerate|rotate|revoke)\\s+${MY}(?:\\S+\\s+)?(?:key|token|secret|code|link))$`, 'i');
const AT_ONCE = /^(?:buy|book|order|reserve|rent|hire|enrol|enroll|register|subscribe|join|apply|donate|pay|claim|redeem|renew|upgrade|confirm|send|submit|activate|cancel|delete|remove|unsubscribe|vote|sign up)(?:\s+\S+){0,4}\s+(?:now|today|immediately|instantly|right away|at once)$/i;
export function leads(url, label = '') { if (acts(url, label) || declines(url)) return true; const s = label.normalize('NFKC').replace(/^[^\p{L}]+|[^\p{L}\p{N}]+$/gu, '').replace(/\s+/g, ' '); return (SAID.test(s) || AT_ONCE.test(s)) && acts(url, 'Delete my account'); }
export const DECLINED = url => `was not asked for ${whither(url).text}: by its own words that address may change something, and this reader only reads`;
export const declined = url => ({ status: 0, error: DECLINED(url), body: '', via: 'none', passing: true, declined: 'action' });
// two slashes or more at the start of a path. the fetch of Bun 1.5.0 makes one of them, also inside https where nobody could put it right, and with
// one it may be another page. so such an address is not asked for at all. slashes further on and at the end go out as they are
export const doubled = url => { try { return new URL(url).pathname.startsWith('//'); } catch { return false; } };
export const DOUBLED = 'its path begins with more than one slash, and this reader would ask for it with one, which may be another page';
// quote marks that came along from a line somebody copied. no host has one in its name, and they are not taken off here: whoever gave them knows what was meant
const misquoted = url => { try { return /['"`]/.test(new URL(url).hostname); } catch { return false; } };
export const unfit = url => misquoted(url) || doubled(url);
export const UNSENT = url => misquoted(url) ? 'was not asked: a quote mark stands before the address. Give the address without the quotes around it' : `was not asked for ${whither(url).text}: ${DOUBLED}`, unsent = url => ({ status: 0, error: UNSENT(url), body: '', via: 'none', passing: true });

// what a part of a path says once nothing in it is encoded any more, however often it was. null: it still is after that. bytes that are no utf-8 are
// read one by one, so that nothing hides behind a broken one
function openly(s) { for (let n = 0; n < 6; n++) { const was = s; s = plainly(s); if (s === was) s = s.replace(/%[\da-f]{2}/gi, h => String.fromCharCode(parseInt(h.slice(1), 16))); if (s === was) return s; } return null; }
// may be somebody's key or name, or holds what nobody can see
const hides = part => { const s = openly(part); return s === null || /[;\p{C}\u2028\u2029]/u.test(s) || s.split(/[\\/]/).map(x => x.trim()).some(x => LETTER.test(x) || MARK.test(x) && !/^(?:\d{1,11}|\d{4}-\d\d(?:-\d\d)?)$/.test(x) || LONG.test(x) || x.length > 60); };
// the path as it stands in the address: a slash counts, also a second one beside it and one at the end, and what is encoded stays so. '…' marks
// what is left out of it
const pathOf = u => u.pathname.split('/').map(s => { const [own, ...more] = s.split(';'); return hides(own) ? '…' : more.length ? own + ';…' : own; }).join('/');
// an address to print as a name for what was asked: where it is, without what was asked there. it may lack something, so nobody is told to type it
export function placeOf(url) {
  let u; try { u = new URL(url); } catch { return ''; } if (!/^(?:https?|wss?):$/.test(u.protocol)) return '';
  const s = shown(u.origin.replace(/^ws/, 'http') + pathOf(u)); return s.length > 200 ? s.slice(0, 199) + '…' : s;
}
// an address as it can be typed, in a shell too, with its end in sight where words go on behind it. '' where no quotes do for it
const typed = s => /^[\w@%+=:,./~-]*[\w@%+=/-]$/.test(s) ? s : !s.includes("'") ? `'${s}'` : /[$!]/.test(s) ? '' : `"${s}"`;
// the same words for a client that takes an address as it is and runs no shell. an address that typed() has put in quotes stands there without them,
// and on the next line alone where its end would not be seen. quotes that typed() would not have set are not its own and stay
export const unshelled = text => text.split('\n').flatMap(line => { const own = []; const said = line.replace(/'(https?:\/\/[^\s']+)'|"(https?:\/\/[^\s"]+)"/g, (all, a, b) => { const at = a || b; let u; try { u = new URL(at).href; } catch {} if (u !== at || typed(at) !== all) return all; if (/[\w@%+=/-]$/.test(at)) return at; own.push(at); return 'the address on the next line'; }); return [said, ...own]; }).join('\n');
// where a site sends the reader is written in bytes, and fetch hands over one character for each. what is UTF-8 is written the way it goes out, byte by
// byte. what is not may be meant in any other way of writing letters, and then it is null: nobody knows the address
export function sent(value) {
  if (!/[^\x00-\x7f]/.test(value)) return value; if (/[^\x00-\xff]/.test(value)) return null; try { new TextDecoder('utf-8', { fatal: true }).decode(Buffer.from(value, 'latin1')); } catch { return null; }
  return value.replace(/[\x80-\xff]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
}
export const BLURRED = 'sends the reader on to an address with letters that are not written in UTF-8. Which address is meant is not certain, so it is not followed and not shown';
// where the reader is led and does not go. whoever reads this may type the address, and another one may name another page. so it is the whole one,
// to the last character, or none at all: then only its host is named, and what is left out. whole says which, and web that it is one of the web
export function whither(url) {
  let u; try { u = new URL(url); } catch {} if (!u || !/^https?:$/.test(u.protocol)) return { text: 'an address that is not on the web', whole: false, web: false };
  const at = u.href, lacks = [[u.username || u.password, 'login'], [u.pathname.includes(';'), 'parameters in the path'], [u.pathname.split(/[/;]/).some(hides), 'part of the path'], [u.search, 'query'], [u.hash, 'fragment']].filter(x => x[0]).map(x => x[1]), text = typed(at);
  if (!lacks.length && (at.length > 200 || !text || shown(at) !== at || secretIn(at))) lacks.push('part of the path');
  return lacks.length ? { text: `${u.host.length > 100 ? u.host.slice(0, 99) + '…' : u.host} (not the whole address, left out: ${lacks.join(', ')})`, whole: false, web: true } : { text, whole: true, web: true };
}
// requests that only count or report a visit: no text of the page comes back from them
const COUNTS = /(?:^|[/._-])(?:collect|analytics?|track(?:ing|er)?|telemetry|metrics?|beacon|pixel|rum|vitals|csp|csp-?reports?|heartbeat|impressions?|page-?views?|sentry|envelope|gtm|gtag|cdn-cgi|log|logger|logging|event|ping)(?:[/._-]|$)/i;
export function mayHoldText(url, kind, body = '') { if (!/^(?:XHR|Fetch|Document|Preflight|Socket)$/.test(kind)) return false; let u; try { u = new URL(url); } catch { return true; } return /"query"\s*:/.test(body) || !COUNTS.test(u.pathname); }

// what was held back during one visit. what may have held text comes first and is never left out: where there is no room for
// all of it, the rest of each kind is added up without an address
export function ledger(most = 8) {
  const all = new Map(); return {
    add(what, url, content = false) { const address = url ? placeOf(url) : '', k = `${what} ${address} ${content}`, e = all.get(k); if (e) e.count++; else all.set(k, { what, count: 1, address, content }); },
    has: what => [...all.values()].some(e => e.what === what),
    list() {
      const L = [...all.values()], text = L.filter(e => e.content), other = L.filter(e => !e.content); if (text.length <= most) return [...text, ...other.slice(0, most - text.length)];
      const kinds = new Set(text.map(e => e.what)), whole = Math.max(0, most - kinds.size), sums = new Map(); for (const e of text.slice(whole)) { const s = sums.get(e.what); if (s) { s.count += e.count; s.address = ''; } else sums.set(e.what, { ...e }); } return [...text.slice(0, whole), ...sums.values()];
    } };
}
