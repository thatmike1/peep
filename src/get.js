// gets a page: the saved copy, a plain request, or a visit with the installed Chrome for pages that are built by script.
// a refusal is final: nothing in this file asks again in another way. and nothing leaves the page's own site: a redirect or
// a script that points elsewhere is reported, not followed, so no other site learns which page is being read. an address that says that it
// does something is not asked for either, and there is no option that changes that (safe.js). the visit itself is in browser.js
import { documentOf, maybeDocument, READING } from './documents.js';
import { mkdirSync, existsSync, readFileSync, writeFileSync, renameSync, statSync, rmSync, readdirSync, utimesSync } from 'fs';
import { HOME } from './words.js';
import { barren, homeless } from './place.js';
import { gate } from './gate.js';
import { siteOf, within, pageAt, bare } from './site.js';
import { SESSION } from './tell.js';
import { SCAN } from './ocr.js';
import { UA, LANG, MOST, big, DENIED, NAY, capped, headsOf, remember } from './wire.js';
import { declines, declined, misled, whither, doubled, unfit, unsent, sent, BLURRED, DOUBLED } from './safe.js';
export { siteOf };
export { browser, chrome, stop } from './browser.js';
const KEEP = 15 * 60e3;
// before a site is asked there has to be a place where its no can be written down, or the next call would ask it again. loading this file makes
// nothing. the place is made with the first request, and it is tried and not only looked at: a full disk looks fine from the outside
const rooted = () => mkdirSync(HOME + '/pages', { recursive: true, mode: 0o700 }), odd = () => Math.random().toString(36).slice(2, 8);
export function groundless() {
  if (homeless(HOME)) return 'was not asked: ' + barren(HOME); const f = `${HOME}/pages/.${process.pid}.${odd()}`;
  try { rooted(); writeFileSync(f, '0', { mode: 0o600 }); rmSync(f); return ''; } catch { try { rmSync(f, { force: true }); } catch {} return 'was not asked: ' + barren(HOME); }
}
// a no that could not be written down after all holds at least for as long as this program runs
const LOST = new Map();
// a space keeps copies and what was learned of hosts apart from everything else. how: what was asked for beside the address, a
// language or a wait for example. a page read one way never answers for the other
const room = space => { const d = space ? `${HOME}/spaces/${space}` : HOME; if (space) try { mkdirSync(d + '/pages', { recursive: true, mode: 0o700 }); } catch (e) { if (!homeless(HOME)) throw e; } return d; };
const key = (u, { space, how } = {}) => `${room(space)}/pages/${Bun.hash(u).toString(36)}${how ? '-' + Bun.hash(how).toString(36) : ''}`;
// hosts whose pages came back fine but empty until their script ran. an older sites.json also listed refusals, so it is not read.
const SITES = space => room(space) + '/shells.json';
export const sites = ({ space } = {}) => { try { return JSON.parse(readFileSync(SITES(space), 'utf8')); } catch { return {}; } };
export const learn = (host, how, { space } = {}) => { const s = sites({ space }); if (s[host] !== how) { s[host] = how; try { writeFileSync(SITES(space), JSON.stringify(s), { mode: 0o600 }); } catch {} } };
// a page that was reached through an address with a key in it, by a redirect of the site or by a script. it is read, and nothing of it is kept:
// the address stands in the head of a copy. what is only the number of a page ("page_token") is no key
export const led = p => { if (!p?.url && !p?.place) return false; let u; try { u = new URL(p.url); } catch {} return !!u && (!!(u.username || u.password) || SESSION.test(u.pathname + u.search + u.hash)) || !!p.place && SESSION.test('#' + p.place); };
// an older version noted where a site leads without its last slash and joined repeated ones, so what it wrote down may be another address. the refusal
// holds as long as it did, and only that address is left out. what asks for a login or shows a bot check still says so, since others go by that. it is
// read at the very end of the sentence, where no address stands: that version wrote addresses decoded, and a path may hold the same words. who wrote it
// stands beside it (own): in a refusal for that, and in one that is kept with a page for that one, since the page may be older or newer. every copy
// comes by here, whoever asks for it and in whatever way
export const LED = 'sends the reader on to ', UNSAID = `${LED}another address, and is not followed there. That address was noted earlier and may be shortened, so it is left out`;
const WHY = '(asks for a login|shows a bot check)', ENDS = new RegExp(`(?:, which|left out\\. It) ${WHY}(?: \\(\\d+\\)|\\. It gave no page)?(?: in the last 15 minutes, and that is not asked again)+$`), TOLD = new RegExp(`^${UNSAID}\\. It ${WHY}$`), reason = why => (ENDS.exec(why) || TOLD.exec(why))?.[1];
export const unsaid = why => { const about = reason(why); return about ? `${UNSAID}. It ${about}` : UNSAID; };
// a refusal that is about a login by what it says. an address with that word in it says nothing
export const asksLogin = why => why.startsWith(LED) ? reason(why) === 'asks for a login' : /^(?:still )?asks for a login/.test(why);
export const frank = c => { if (c?.refused?.startsWith(LED) && !c.own) c = { ...c, refused: unsaid(c.refused) }; return c?.barred?.why?.startsWith(LED) && !c.barred.own ? { ...c, barred: { ...c.barred, why: unsaid(c.barred.why) } } : c; };
// where a site leads to an address that is not asked again. what that one said may be such a refusal itself, and then its own sentence ends before this one
export const heldBack = (to, no) => `${LED}${whither(to).text}, which ${no.refused.startsWith(UNSAID) ? `sends the reader on to another address. That one was noted earlier and may be shortened, so it is left out${no.refused.slice(UNSAID.length)}. It gave no page` : no.refused} in the last 15 minutes, and that is not asked again`;
// the refusal that came after a page, alone
export const afterwards = c => ({ at: c.since || c.at, status: c.barred.status, type: 'text', via: c.via, refused: c.barred.why, ...(c.barred.own ? { own: true } : {}), body: '', saved: true });
// a passage id belongs to one copy: whoever names it gets that copy, however old it is (any)
const opened = (f, any) => { const l = LOST.get(f); if (l) { if (Date.now() - l.at <= KEEP) return frank({ ...l.no, at: l.at, body: '', saved: true }); LOST.delete(f); } if (!existsSync(f)) return null; const at = statSync(f).mtimeMs; if (!any && Date.now() - at > KEEP) return null; const raw = readFileSync(f, 'utf8'), i = raw.indexOf('\n'); let c; try { c = frank({ at: Math.round(at), ...JSON.parse(raw.slice(0, i)), body: raw.slice(i + 1), saved: true }); } catch { return null; } return led(c) ? purge(f, c) : c; };
// one that an older reader kept goes when it is met. a refusal in it stays, for as long as it had
const purge = (f, c) => { const no = c.refused ? { status: c.status, type: 'text', via: c.via, refused: c.refused, ...(c.own ? { own: true } : {}), ...(c.again ? { again: c.again } : {}) } : c.barred ? { status: c.barred.status, type: 'text', via: c.via, refused: c.barred.why, ...(c.barred.own ? { own: true } : {}) } : null; if (!no) { rmSync(f, { force: true }); return null; } const at = c.refused ? c.at : c.since || c.at; writeFileSync(f, JSON.stringify(no) + '\n', { mode: 0o600 }); utimesSync(f, at / 1000, at / 1000); return Date.now() - at > KEEP ? null : { at, ...no, body: '', saved: true }; };
const listed = d => existsSync(d) ? readdirSync(d) : [];
// every copy of one address in a space, however it was asked for
const copies = (url, space) => { const names = [url, pageAt(url)].map(u => key(u, { space }).split('/').at(-1)), d = room(space) + '/pages/'; return listed(d).filter(f => names.includes(f.split('-')[0])).map(f => d + f); };
// "#fees" is a place on the page the site sent, so one copy does for all its places. a script may show something else for each of them
const mine = (url, o, any) => opened(key(url, o), any) || (pageAt(url) !== url && (c => c?.via === 'browser' && !c.refused ? null : c)(opened(key(pageAt(url), o), any))) || null;
// a refusal is kept once for all spaces and all ways of asking, so that none of them is a way around it. only: nothing but that. a scan is no
// refusal: whoever asks for the words on its pictures gets them
export function saved(url, { any, space, how, is, only } = {}) {
  if (is) { for (const f of copies(url, space)) { const c = opened(f, true); if (c && !c.refused && is(c)) return c; } return null; }
  const open = c => !!c?.refused?.startsWith(SCAN) && (only || /(?:^|\n)ocr=/.test(how || '')), at = [...new Set([url, bare(url)])].map(u => opened(key(u))).map(c => open(c) ? null : c), no = space || how || only || at.length > 1 ? at.find(c => c?.refused) || at.find(c => c?.barred) : null; if (no?.refused) { const own = only ? null : mine(url, { space, how }, any); return own?.barred ? own : no; } if (only) return no?.barred ? afterwards(no) : null;
  // a page that came once and was refused after that: what came is still read, and nothing is asked again
  const own = mine(url, { space, how }, any); return no?.barred ? own ? { ...own, barred: no.barred } : afterwards(no) : own;
}
// a site that said "slow down", "not now" or "are you a robot" said it to every call that would go on by itself, not about one page.
// a walk that met any refusal rests as well. both stand here for 15 minutes, by origin
const RESTS = HOME + '/walks/refused.json', UNKEPT = {}, every = () => { let all = {}; try { all = JSON.parse(readFileSync(RESTS, 'utf8')); } catch {} return Object.fromEntries(Object.entries({ ...all, ...UNKEPT }).filter(([, v]) => Date.now() - v.at < KEEP || v.until > Date.now())); };
export const wide = (status, why = '') => status === 429 || status === 503 || /bot check/.test(why);
// "Retry-After": seconds, or a date. what is no such thing, is past or is nothing says nothing. nobody is made to wait for longer than a day
const LONGEST = 86400e3;
export function askedToWait(value, now = Date.now()) {
  const v = String(value ?? '').trim(), n = /^\d{1,12}$/.test(v) ? +v * 1000 : /^(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*,?\s.*\d{2}:\d{2}:\d{2}(?:\s+GMT|\s+\d{4})$/i.test(v) ? Date.parse(/GMT$/i.test(v) ? v : v + ' GMT') - now : 0;
  return n > 0 ? now + Math.min(n, LONGEST) : 0;
}
// how long it holds, in the words of a message
export const when = t => `${new Date(Math.ceil(t / 60e3) * 60e3).toISOString().slice(0, 16).replace('T', ' ')} UTC`;
// a longer wait than a day was cut to one, and that is said: the site may have asked for more
export const cutToDay = (t, from) => t - from > LONGEST - 60e3;
export const until = h => h.until > h.at + KEEP && (h.day || cutToDay(h.until, h.at)) ? `and asked for a wait of a day or longer. This reader waits one day at most, until ${when(h.until)}` : h.until > h.at + KEEP || h.status === 503 && h.until > Date.now() ? `and asked for nothing more before ${when(h.until)}` : 'in the last 15 minutes';
// what holds for one single new call as well: "slow down" and "are you a robot". a server that is down for a moment stops only the calls that
// go on by themselves, and every call where it said for how long
export const paused = url => { const h = every()[new URL(url).origin]; return h?.wide && (h.status === 429 || /bot check/.test(h.why) || h.until > Date.now()) ? h : null; };
export const resting = url => every()[new URL(url).origin] || null;
export function rests(url, why, status, by = 'read', again = 0) { const o = new URL(url).origin, all = every(), was = all[o], w = wide(status, why); if (was && was.wide && !w) return; const till = Math.max(w ? again || 0 : 0, was?.until > Date.now() ? was.until : 0), hard = was?.wide && was.status !== 503 && status === 503 && Date.now() - was.at < KEEP; const now = { at: Date.now(), why: hard ? was.why : why, status: hard ? was.status : status, by, wide: w, ...(till ? { until: till, ...(cutToDay(till, Date.now()) || was?.day && till === was.until ? { day: true } : {}) } : {}) };
  const t = `${RESTS}.${process.pid}.tmp`; try { mkdirSync(HOME + '/walks', { recursive: true, mode: 0o700 }); writeFileSync(t, JSON.stringify({ ...all, [o]: now }), { mode: 0o600 }); renameSync(t, RESTS); delete UNKEPT[o]; } catch { UNKEPT[o] = now; } }
// what this very address said no to a few minutes ago holds for whoever is led there as well: by a redirect, a page or a picture
export const barred = u => { let c; try { c = saved(bare(u), { only: true }); } catch {} return c?.refused && c.status >= 400 ? c : null; };
// where a page came and the browser, asking for it once more, was turned away, the page stays readable and the refusal is kept with it.
// it is kept under the plain address as well, where every space and every way of asking looks first
export function save(url, p, o = {}) {
  const aside = o.space || o.how, here = mine(url), good = here && !here.refused, bar = (why, status, via, own) => put(url, good ? { ...here, barred: { why, status, ...(own ? { own } : {}) }, since: Date.now() } : { status, type: 'text', via, refused: why, ...(own ? { own } : {}), body: '' });
  { const no = p.refused || p.barred?.why, status = p.refused ? p.status : p.barred?.status; if (no && wide(status, no) && /^https?:/.test(url)) rests(url, no, status, 'read', p.again); }
  if (led(p)) { const { url: _, place: _2, ...rest } = p; if (p.refused) p = rest; else return p.barred ? save(url, { status: p.barred.status, type: 'text', via: 'browser', refused: p.barred.why, ...(p.barred.own ? { own: true } : {}), body: '' }) : undefined; }
  if (p.refused && url.includes('#')) save(bare(url), p, o); if (p.refused) return p.via === 'browser' && good ? bar(p.refused, p.status, p.via, p.own) : put(url, p);
  if (p.barred && aside) bar(p.barred.why, p.barred.status, 'browser', p.barred.own); if (p.barred) p = { ...p, since: Date.now() }; else if (!aside && here?.barred) p = { ...p, barred: here.barred, since: here.since }; put(url, p, o);
}
function put(url, p, o = {}) { const { body, saved: _, ...head } = p, no = p.refused ? head : p.barred ? { status: p.barred.status, type: 'text', via: p.via, refused: p.barred.why, ...(p.barred.own ? { own: true } : {}) } : null; const f = key(p.via === 'browser' || p.refused ? url : pageAt(url), p.refused ? {} : o), t = `${f}.${process.pid}.${odd()}`;
  try { rooted(); writeFileSync(t, JSON.stringify(head) + '\n' + body, { mode: 0o600 }); renameSync(t, f); LOST.delete(f); } catch (e) { try { rmSync(t, { force: true }); } catch {} if (!no) throw e; LOST.set(f, { at: Date.now(), no }); } }
// the copies of one address, or all of a space. a refusal that still holds stays, or this would be a way around it
export function clear(url, { space } = {}) {
  const d = room(space) + '/pages/', all = url ? copies(url, space) : listed(d).map(f => d + f); let gone = 0, kept = 0;
  for (const f of all) { const c = opened(f); if (c?.refused) { kept++; continue; } if (c?.barred) { const { body, saved: _, at, ...h } = afterwards(c); writeFileSync(f, JSON.stringify(h) + '\n', { mode: 0o600 }); kept++; continue; } rmSync(f, { force: true }); gone++; } if (!url) rmSync(SITES(space), { force: true }); return { gone, kept };
}

// older czech sites still send windows-1250
export function textOf(b, type) {
  const cs = /charset=["']?([\w-]+)/i.exec(type)?.[1] || /<meta[^>]+charset=["']?([\w-]+)/i.exec(new TextDecoder('latin1').decode(b.subarray(0, 2048)))?.[1] || 'utf-8';
  try { return new TextDecoder(cs).decode(b); } catch { if (!Bun.which('iconv')) return new TextDecoder('windows-1252').decode(b); const c = Bun.spawnSync(['iconv', '-c', '-f', cs, '-t', 'utf-8'], { stdin: b }); return c.success ? c.stdout.toString() : new TextDecoder().decode(b); }
}
// a page that was asked for by its address is one thing, and what it sends the reader on to is another: nobody asked for that
export const deed = to => `sends the reader on to ${whither(to.href).text}, an address that may change something, and is not followed there`;
export const away = (to, from) => { const { text, web } = whither(to.href); return `sends the reader on to ${web ? `${siteOf(to) !== siteOf(from) ? 'another site' : to.protocol === 'http:' && from.startsWith('https:') ? 'an unencrypted address' : 'another port'}, ` : ''}${text}, and is not followed there${web && doubled(to.href) ? `. This reader cannot ask for it either: ${DOUBLED}` : ''}`; };
export const unsure = to => `sends the reader on to ${whither(to.href).text}, and is not followed there: ${DOUBLED}`;

// cookie(address): what to send to that address of what the user handed over for it, or null where it may not go
// step: one request of a walk through a site. a redirect is told and not followed, so that whoever walks can look where it leads first;
// step.most is what one page may weigh, step.left what may still come over the line, and step.signal ends it
// one address, asked for by two calls of the same program at once: the second waits for the first, and a no to that one is a no to both
const going = new Map();
export async function plain(url, o = {}) {
  if (declines(url, { login: !!o.cookie })) return declined(url); if (unfit(url)) return unsent(url); { const no = groundless(); if (no) return { status: 0, error: no, body: '', via: 'none', passing: true }; }
  const k = bare(url), quit = o.step?.signal || o.signal, off = quit && new Promise(ok => quit.aborted ? ok(null) : quit.addEventListener('abort', () => ok(null), { once: true }));
  for (let first; !o.cookie && !quit?.aborted && (first = going.get(k));) { const r = await (off ? Promise.race([first, off]) : first); if (r && DENIED.has(r.status)) return { ...r }; }
  const mine = once(url, o); if (o.cookie) return mine; const told = mine.catch(() => null); going.set(k, told); try { return await mine; } finally { if (going.get(k) === told) going.delete(k); }
}
// a copy that is asked about again. what tells the site which version is meant goes back only to the address it came from, with a request that
// is the same in all else: another language, or words read off the pictures, is another text. a login, a walk and a page that says it is never
// the same twice leave no such mark. it is kept in the copy and never printed
const variantOf = (headers, ocr) => Bun.hash(JSON.stringify([headers, !!ocr, READING])).toString(36), TAG = /^(?:W\/)?"[\x21\x23-\x7e]{1,200}"$/, DAY = /^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d\d [A-Z][a-z]{2} \d{4} \d\d:\d\d:\d\d GMT$/;
const guarded = h => h.get('cf-mitigated') === 'challenge' || /challenge|captcha/.test(h.get('x-amzn-waf-action') || '');
// "last modified" in the second it was sent may be modified once more in the same second
// a page that nobody may store says so. it leaves no mark, and the history of a project does not take it up
const nostore = h => /(?:^|[\s,])no-store(?:[\s,]|$)/i.test(h.get('cache-control') || '');
function markOf(h, variant) { if (nostore(h)) return { nostore: true }; const etag = h.get('etag') || '', modified = h.get('last-modified') || '', sent = Date.parse(h.get('date') || ''); if (/\*/.test(h.get('vary') || '')) return {}; const o = { ...(TAG.test(etag) ? { etag } : {}), ...(DAY.test(modified) && !(sent - Date.parse(modified) < 1000) ? { modified } : {}) }; return Object.keys(o).length ? { ...o, variant } : {}; }
const asksOf = (kept, at, variant) => kept?.via === 'request' && kept.status === 200 && kept.body && !kept.refused && !kept.unrendered && kept.variant === variant && bare(kept.url || '') === bare(at) ? { ...(TAG.test(kept.etag || '') ? { 'if-none-match': kept.etag } : {}), ...(DAY.test(kept.modified || '') ? { 'if-modified-since': kept.modified } : {}) } : {};
// "not modified" may name the version it speaks of. a server that packs its pages adds the way of packing to the name
const core = tag => tag.replace(/^W\//, '').replace(/^"|"$/g, '').replace(/[-;:]+(?:gzip|br|zstd|deflate|df)$/i, ''), speaksOf = (kept, h) => { const tag = h.get('etag'), day = h.get('last-modified'); return tag && kept.etag ? core(tag) === core(kept.etag) : !(day && kept.modified && day !== kept.modified); };
// ocr: words may be read off pages and pictures. that takes its time, and where the caller set none it gets three minutes of its own
// kept: a copy of this page from an earlier read. where the site says that it still holds, it comes back as it was, with the time of that
// (confirmed). the history of a page hands one in, and nothing else does
async function once(url, { limit: given, resolve, cookie, lang, step, signal, kept, ocr = false } = {}) {
  // passing: the trouble is here or on the way, and the site has refused nothing
  const fail = (error, status = 0, passing) => ({ status, error, body: '', via: 'request', ...(passing ? { passing } : {}) }), late = AbortSignal.timeout(given ?? 10e3), halt = step?.signal || signal, till = halt ? AbortSignal.any([late, halt]) : late, headers = { 'user-agent': UA, accept: 'text/html,application/xhtml+xml,application/pdf;q=0.9,*/*;q=0.8', 'accept-language': lang || LANG }, variant = variantOf(headers, ocr);
  // these would let a request skip the gate
  delete process.env.NO_PROXY; delete process.env.no_proxy;
  const g = await gate(url, { resolve, ...(step?.left ? { bytes: step.left } : {}) }), hops = []; let r, at = url, led = url, spot = '', anew = false;
  try {
    for (let hop = 0; ; hop++) {
      // an address that is only led to is looked up before it is asked. a login may open what asked for one, and nothing else
      const no = hop ? barred(at) : null; if (no && !(cookie && asksLogin(no.refused))) return { ...fail(heldBack(led, no), no.status), held: at };
      const own = cookie ? cookie(at) : ''; if (own === null) return fail(`sends the reader on to ${whither(led).text}, which the login file does not cover`, r?.status || 0);
      const asks = cookie || step || anew ? {} : asksOf(kept, at, variant);
      r = await fetch(at, { headers: own ? { ...headers, cookie: own } : { ...headers, ...asks }, signal: till, redirect: 'manual', proxy: g.address });
      if (g.trouble) return fail(g.trouble);
      if (r.status === 304) { r.body?.cancel().catch(() => {}); if (guarded(r.headers)) return { status: 304, type: 'html', body: '', via: 'request', url: at, wall: true }; if (!Object.keys(asks).length) return fail('sends “not modified” in place of the page', 304, true);
        if (!nostore(r.headers) && speaksOf(kept, r.headers)) { const { at: _, saved: _1, barred: _2, since: _3, place: _4, ...same } = kept; return { ...same, url: at, ...(spot ? { place: spot } : {}), confirmed: Date.now() }; }
        // it speaks of a version that is not here. as the standard has it, the page is asked for once more, without the question
        anew = true; hop--; continue; }
      const said_ = r.status >= 300 && r.status < 400 && r.headers.get('location'); if (!said_) break; const to = sent(said_);
      r.body?.cancel().catch(() => {}); if (to === null) return fail(BLURRED, r.status); if (step) { let on = ''; try { on = new URL(to, at).href; } catch {} return { status: r.status, body: '', via: 'request', url: at, to: on }; } if (hop > 9) return fail('keeps redirecting', r.status);
      // what is not sent of it is still a part of where it leads, and is told as left out
      const next = new URL(to, at), said = new URL(next); const place = next.hash.slice(1); next.hash = next.username = next.password = '';
      if (!within(at, next)) return fail(away(said, at), r.status); if (misled(next.href, url, !!cookie)) return fail(deed(said), r.status); if (doubled(next.href)) return fail(unsure(said), r.status);
      hops.push({ url: at, status: r.status, headers: headsOf(r), body: Buffer.alloc(0) }); at = next.href; led = said.href; if (place) spot = place;
    }
    const again = r.status === 429 || r.status === 503 ? askedToWait(r.headers.get('retry-after')) : 0, type = r.headers.get('content-type') || '', wall = guarded(r.headers), mark = r.status !== 200 || wall || cookie ? {} : step ? nostore(r.headers) ? { nostore: true } : {} : markOf(r.headers, variant), kind = maybeDocument(type, at, { ocr }) || maybeDocument(type, url, { ocr }), most = step?.most || (kind === 'pdf' ? MOST.pdf : MOST.page);
    // the server said no: that is the answer, whatever kind of file it came with
    if (r.status >= 400 && !/html|xml|text|json/.test(type)) { r.body?.cancel().catch(() => {}); return { status: r.status, type: 'text', body: '', via: 'request', url: at, ...(wall ? { wall } : {}), ...(again ? { again } : {}) }; }
    if (!kind && type && !/html|xml|text|json|subrip/.test(type)) { r.body?.cancel().catch(() => {}); return fail(/^\s*image\/(?:png|jpe?g)\b/i.test(type) ? `is a picture (${type.split(';')[0].trim()}). --ocr reads the words in it, on this machine` : `is not a readable page (${type.split(';')[0]})`, r.status); }
    const b = +r.headers.get('content-length') > most ? null : await capped(r.body, most); if (!b || g.full) return { ...fail('', r.status), ...big(most) };
    // a file that is no page. what it is shows in its bytes, whatever its type says, and a broken converter is not an empty document
    const work = ocr && given === undefined ? AbortSignal.any([AbortSignal.timeout(180e3), ...(halt ? [halt] : [])]) : till, doc = await documentOf(b, { signal: work, most: MOST.page, ocr }); if (halt?.aborted) return fail('was stopped', 0, true);
    if (doc) return doc.error ? fail(doc.error, r.status, doc.passing) : { status: r.status, ...doc, via: 'request', url: at, ...(mark.nostore || !(doc.unread || doc.scans || doc.told) ? mark : {}) }; if (kind) return fail('is not the document its type says', r.status, kind === 'pdf');
    const html = /html|xml/.test(type), page = { status: r.status, type: html ? 'html' : 'text', body: textOf(b, type), via: 'request', url: at, ...(spot ? { place: spot } : {}), ...(wall ? { wall } : {}), ...(again ? { again } : {}), ...mark };
    return html && !cookie && !step ? remember(page, { asked: bare(url), lang: lang || '', hops: [...hops, { url: at, status: r.status, headers: headsOf(r), body: Buffer.from(b.buffer, b.byteOffset, b.byteLength) }] }) : page;
  } catch (e) { return fail(halt?.aborted ? 'was stopped' : g.trouble || (till.aborted || e.name === 'TimeoutError' ? 'timed out' : String(e.code || e.message)), r?.status || 0, true); } finally { if (step) step.bytes = g.spent; g.close(); }
}
