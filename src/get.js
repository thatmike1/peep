// gets a page: the saved copy, a plain request, or a visit with the installed Chrome for pages that are built by script.
// a refusal is final: nothing in this file asks again in another way. and nothing leaves the page's own site: a redirect or
// a script that points elsewhere is reported, not followed, so no other site learns which page is being read. an address that says that it
// does something is not asked for either, and there is no option that changes that (safe.js). the visit itself is in browser.js
import { scansOf } from './pdf.js';
import { isZip, officeText } from './office.js';
import { mkdirSync, existsSync, readFileSync, writeFileSync, renameSync, statSync, rmSync, readdirSync, utimesSync } from 'fs';
import { HOME } from './words.js';
import { gate } from './gate.js';
import { siteOf, within, pageAt, bare } from './site.js';
import { SESSION } from './tell.js';
import { UA, LANG, MOST, big, DENIED, NAY, capped, headsOf, remember } from './wire.js';
import { declines, declined, misled, placeOf } from './safe.js';
export { siteOf };
export { browser, chrome, stop } from './browser.js';
const KEEP = 15 * 60e3;
mkdirSync(HOME + '/pages', { recursive: true, mode: 0o700 });
// a space keeps copies and what was learned of hosts apart from everything else. how: what was asked for beside the address, a
// language or a wait for example. a page read one way never answers for the other
const room = space => { const d = space ? `${HOME}/spaces/${space}` : HOME; if (space) mkdirSync(d + '/pages', { recursive: true, mode: 0o700 }); return d; };
const key = (u, { space, how } = {}) => `${room(space)}/pages/${Bun.hash(u).toString(36)}${how ? '-' + Bun.hash(how).toString(36) : ''}`;
// hosts whose pages came back fine but empty until their script ran. an older sites.json also listed refusals, so it is not read.
const SITES = space => room(space) + '/shells.json';
export const sites = ({ space } = {}) => { try { return JSON.parse(readFileSync(SITES(space), 'utf8')); } catch { return {}; } };
export const learn = (host, how, { space } = {}) => { const s = sites({ space }); if (s[host] !== how) { s[host] = how; writeFileSync(SITES(space), JSON.stringify(s), { mode: 0o600 }); } };
// a page that was reached through an address with a key in it, by a redirect of the site or by a script. it is read, and nothing of it is kept:
// the address stands in the head of a copy. what is only the number of a page ("page_token") is no key
export const led = p => { if (!p?.url && !p?.place) return false; let u; try { u = new URL(p.url); } catch {} return !!u && (!!(u.username || u.password) || SESSION.test(u.pathname + u.search + u.hash)) || !!p.place && SESSION.test('#' + p.place); };
// a passage id belongs to one copy: whoever names it gets that copy, however old it is (any)
const opened = (f, any) => { if (!existsSync(f)) return null; const at = statSync(f).mtimeMs; if (!any && Date.now() - at > KEEP) return null; const raw = readFileSync(f, 'utf8'), i = raw.indexOf('\n'); let c; try { c = { at: Math.round(at), ...JSON.parse(raw.slice(0, i)), body: raw.slice(i + 1), saved: true }; } catch { return null; } return led(c) ? purge(f, c) : c; };
// one that an older reader kept goes when it is met. a refusal in it stays, for as long as it had
const purge = (f, c) => { const no = c.refused ? { status: c.status, type: 'text', via: c.via, refused: c.refused, ...(c.again ? { again: c.again } : {}) } : c.barred ? { status: c.barred.status, type: 'text', via: c.via, refused: c.barred.why } : null; if (!no) { rmSync(f, { force: true }); return null; } const at = c.refused ? c.at : c.since || c.at; writeFileSync(f, JSON.stringify(no) + '\n', { mode: 0o600 }); utimesSync(f, at / 1000, at / 1000); return Date.now() - at > KEEP ? null : { at, ...no, body: '', saved: true }; };
// every copy of one address in a space, however it was asked for
const copies = (url, space) => { const names = [url, pageAt(url)].map(u => key(u, { space }).split('/').at(-1)), d = room(space) + '/pages/'; return readdirSync(d).filter(f => names.includes(f.split('-')[0])).map(f => d + f); };
// "#fees" is a place on the page the site sent, so one copy does for all its places. a script may show something else for each of them
const mine = (url, o, any) => opened(key(url, o), any) || (pageAt(url) !== url && (c => c?.via === 'browser' && !c.refused ? null : c)(opened(key(pageAt(url), o), any))) || null;
// a refusal is kept once for all spaces and all ways of asking, so that none of them is a way around it. only: nothing but that
export function saved(url, { any, space, how, is, only } = {}) {
  if (is) { for (const f of copies(url, space)) { const c = opened(f, true); if (c && !c.refused && is(c)) return c; } return null; }
  const at = [...new Set([url, bare(url)])].map(u => opened(key(u))), no = space || how || only || at.length > 1 ? at.find(c => c?.refused) || at.find(c => c?.barred) : null; if (no?.refused) { const own = only ? null : mine(url, { space, how }, any); return own?.barred ? own : no; } if (only) return no?.barred ? turned(no) : null;
  // a page that came once and was refused after that: what came is still read, and nothing is asked again
  const own = mine(url, { space, how }, any); return no?.barred ? own ? { ...own, barred: no.barred } : turned(no) : own;
}
// a site that said "slow down", "not now" or "are you a robot" said it to every call that would go on by itself, not about one page.
// a walk that met any refusal rests as well. both stand here for 15 minutes, by origin
const RESTS = HOME + '/walks/refused.json', every = () => { try { return Object.fromEntries(Object.entries(JSON.parse(readFileSync(RESTS, 'utf8'))).filter(([, v]) => Date.now() - v.at < KEEP || v.until > Date.now())); } catch { return {}; } };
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
export function rests(url, why, status, by = 'read', again = 0) { const o = new URL(url).origin, all = every(), was = all[o], w = wide(status, why); if (was && was.wide && !w) return; const till = Math.max(w ? again || 0 : 0, was?.until > Date.now() ? was.until : 0), hard = was?.wide && was.status !== 503 && status === 503 && Date.now() - was.at < KEEP; mkdirSync(HOME + '/walks', { recursive: true, mode: 0o700 }); const t = `${RESTS}.${process.pid}.tmp`; writeFileSync(t, JSON.stringify({ ...all, [o]: { at: Date.now(), why: hard ? was.why : why, status: hard ? was.status : status, by, wide: w, ...(till ? { until: till, ...(cutToDay(till, Date.now()) || was?.day && till === was.until ? { day: true } : {}) } : {}) } }), { mode: 0o600 }); renameSync(t, RESTS); }
// what this very address said no to a few minutes ago holds for whoever is led there as well: by a redirect, a page or a picture
export const barred = u => { let c; try { c = saved(bare(u), { only: true }); } catch {} return c?.refused && c.status >= 400 ? c : null; };
const turned = c => ({ at: c.since || c.at, status: c.barred.status, type: 'text', via: c.via, refused: c.barred.why, body: '', saved: true });
// where a page came and the browser, asking for it once more, was turned away, the page stays readable and the refusal is kept with it.
// it is kept under the plain address as well, where every space and every way of asking looks first
export function save(url, p, o = {}) {
  const aside = o.space || o.how, here = mine(url), good = here && !here.refused, bar = (why, status, via) => put(url, good ? { ...here, barred: { why, status }, since: Date.now() } : { status, type: 'text', via, refused: why, body: '' });
  { const no = p.refused || p.barred?.why, status = p.refused ? p.status : p.barred?.status; if (no && wide(status, no) && /^https?:/.test(url)) rests(url, no, status, 'read', p.again); }
  if (led(p)) { const { url: _, place: _2, ...rest } = p; if (p.refused) p = rest; else return p.barred ? save(url, { status: p.barred.status, type: 'text', via: 'browser', refused: p.barred.why, body: '' }) : undefined; }
  if (p.refused && url.includes('#')) save(bare(url), p, o); if (p.refused) return p.via === 'browser' && good ? bar(p.refused, p.status, p.via) : put(url, p);
  if (p.barred && aside) bar(p.barred.why, p.barred.status, 'browser'); if (p.barred) p = { ...p, since: Date.now() }; else if (!aside && here?.barred) p = { ...p, barred: here.barred, since: here.since }; put(url, p, o);
}
function put(url, p, o = {}) { const { body, saved: _, ...head } = p; const f = key(p.via === 'browser' || p.refused ? url : pageAt(url), p.refused ? {} : o), t = `${f}.${process.pid}.${Math.random().toString(36).slice(2, 8)}`; writeFileSync(t, JSON.stringify(head) + '\n' + body, { mode: 0o600 }); renameSync(t, f); }
// the copies of one address, or all of a space. a refusal that still holds stays, or this would be a way around it
export function clear(url, { space } = {}) {
  const d = room(space) + '/pages/', all = url ? copies(url, space) : readdirSync(d).map(f => d + f); let gone = 0, kept = 0;
  for (const f of all) { const c = opened(f); if (c?.refused) { kept++; continue; } if (c?.barred) { const { body, saved: _, at, ...h } = turned(c); writeFileSync(f, JSON.stringify(h) + '\n', { mode: 0o600 }); kept++; continue; } rmSync(f, { force: true }); gone++; } if (!url) rmSync(SITES(space), { force: true }); return { gone, kept };
}

// older czech sites still send windows-1250
export function textOf(b, type) {
  const cs = /charset=["']?([\w-]+)/i.exec(type)?.[1] || /<meta[^>]+charset=["']?([\w-]+)/i.exec(new TextDecoder('latin1').decode(b.subarray(0, 2048)))?.[1] || 'utf-8';
  try { return new TextDecoder(cs).decode(b); } catch { if (!Bun.which('iconv')) return new TextDecoder('windows-1252').decode(b); const c = Bun.spawnSync(['iconv', '-c', '-f', cs, '-t', 'utf-8'], { stdin: b }); return c.success ? c.stdout.toString() : new TextDecoder().decode(b); }
}
// a page that was asked for by its address is one thing, and what it sends the reader on to is another: nobody asked for that
export const deed = to => `sends the reader on to ${placeOf(to.href)}, an address that may change something, and is not followed there`;
export const away = (to, from) => `sends the reader on to ${siteOf(to) !== siteOf(from) ? `another site, ${placeOf(to.href)}` : to.protocol === 'http:' && from.startsWith('https:') ? `an unencrypted address, ${placeOf(to.href)}` : `another port, ${to.origin}`}, and is not followed there`;

// cookie(address): what to send to that address of what the user handed over for it, or null where it may not go
// step: one request of a walk through a site. a redirect is told and not followed, so that whoever walks can look where it leads first;
// step.most is what one page may weigh, step.left what may still come over the line, and step.signal ends it
// one address, asked for by two calls of the same program at once: the second waits for the first, and a no to that one is a no to both
const going = new Map();
export async function plain(url, o = {}) {
  if (declines(url, { login: !!o.cookie })) return declined(url);
  const k = bare(url), quit = o.step?.signal || o.signal, off = quit && new Promise(ok => quit.aborted ? ok(null) : quit.addEventListener('abort', () => ok(null), { once: true }));
  for (let first; !o.cookie && !quit?.aborted && (first = going.get(k));) { const r = await (off ? Promise.race([first, off]) : first); if (r && DENIED.has(r.status)) return { ...r }; }
  const mine = once(url, o); if (o.cookie) return mine; const told = mine.catch(() => null); going.set(k, told); try { return await mine; } finally { if (going.get(k) === told) going.delete(k); }
}
async function once(url, { limit = 10e3, resolve, cookie, lang, step, signal } = {}) {
  // passing: the trouble is here or on the way, and the site has refused nothing
  const fail = (error, status = 0, passing) => ({ status, error, body: '', via: 'request', ...(passing ? { passing } : {}) }), late = AbortSignal.timeout(limit), halt = step?.signal || signal, till = halt ? AbortSignal.any([late, halt]) : late, headers = { 'user-agent': UA, accept: 'text/html,application/xhtml+xml,application/pdf;q=0.9,*/*;q=0.8', 'accept-language': lang || LANG };
  // these would let a request skip the gate
  delete process.env.NO_PROXY; delete process.env.no_proxy;
  const g = await gate(url, { resolve, ...(step?.left ? { bytes: step.left } : {}) }), hops = []; let r, at = url, spot = '';
  try {
    for (let hop = 0; ; hop++) {
      // an address that is only led to is looked up before it is asked. a login may open what asked for one, and nothing else
      const no = hop ? barred(at) : null; if (no && !(cookie && /login/.test(no.refused))) return { ...fail(`sends the reader on to ${placeOf(at)}, which ${no.refused} in the last 15 minutes, and that is not asked again`, no.status), held: at };
      const own = cookie ? cookie(at) : ''; if (own === null) return fail(`sends the reader on to ${placeOf(at)}, which the login file does not cover`, r?.status || 0);
      r = await fetch(at, { headers: own ? { ...headers, cookie: own } : headers, signal: till, redirect: 'manual', proxy: g.address });
      if (g.trouble) return fail(g.trouble);
      const to = r.status >= 300 && r.status < 400 && r.headers.get('location'); if (!to) break;
      r.body?.cancel().catch(() => {}); if (step) { let on = ''; try { on = new URL(to, at).href; } catch {} return { status: r.status, body: '', via: 'request', url: at, to: on }; } if (hop > 9) return fail('keeps redirecting', r.status);
      const next = new URL(to, at); const place = next.hash.slice(1); next.hash = next.username = next.password = '';
      if (!within(at, next)) return fail(away(next, at), r.status); if (misled(next.href, url, !!cookie)) return fail(deed(next), r.status);
      hops.push({ url: at, status: r.status, headers: headsOf(r), body: Buffer.alloc(0) }); at = next.href; if (place) spot = place;
    }
    const again = r.status === 429 || r.status === 503 ? askedToWait(r.headers.get('retry-after')) : 0, type = r.headers.get('content-type') || '', wall = r.headers.get('cf-mitigated') === 'challenge' || /challenge|captcha/.test(r.headers.get('x-amzn-waf-action') || ''), pdf = /pdf/.test(type) || (/\.pdf($|\?)/.test(url) && /octet/.test(type)), most = step?.most || (pdf ? MOST.pdf : MOST.page);
    // the server said no: that is the answer, whatever kind of file it came with
    if (r.status >= 400 && !/html|xml|text|json/.test(type)) { r.body?.cancel().catch(() => {}); return { status: r.status, type: 'text', body: '', via: 'request', url: at, ...(wall ? { wall } : {}), ...(again ? { again } : {}) }; }
    const zipped = !pdf && (/officedocument|ms-word\.document|epub/i.test(type) || /octet|zip/.test(type) && /\.(?:docx|docm|epub)(?:$|\?)/i.test(at)); if (!pdf && !zipped && type && !/html|xml|text|json|subrip/.test(type)) return fail('is not a readable page (' + type.split(';')[0] + ')', r.status);
    if (pdf && !Bun.which('pdftotext')) return fail('is a PDF and pdftotext is not installed (package poppler or poppler-utils)', r.status, true);
    const b = +r.headers.get('content-length') > most ? null : await capped(r.body, most); if (!b || g.full) return { ...fail('', r.status), ...big(most) };
    if (!pdf && isZip(b)) { const o = officeText(b); return o.error ? fail(o.error, r.status) : { status: r.status, ...o, via: 'request', url: at }; } if (zipped) return fail('is not the document its type says', r.status);
    if (!pdf) {
      const html = /html|xml/.test(type), page = { status: r.status, type: html ? 'html' : 'text', body: textOf(b, type), via: 'request', url: at, ...(spot ? { place: spot } : {}), ...(wall ? { wall } : {}), ...(again ? { again } : {}) };
      return html && !cookie && !step ? remember(page, { asked: bare(url), lang: lang || '', hops: [...hops, { url: at, status: r.status, headers: headsOf(r), body: Buffer.from(b.buffer, b.byteOffset, b.byteLength) }] }) : page;
    }
    const p = Bun.spawn(['pdftotext', '-enc', 'UTF-8', '-', '-'], { stdin: b, stdout: 'pipe', stderr: 'ignore', signal: till, killSignal: 'SIGKILL' }), text = await capped(p.stdout, MOST.page);
    if (!text) { p.kill('SIGKILL'); return { ...fail('', r.status), ...big(MOST.page) }; } if (till.aborted) return fail('timed out', r.status, true);
    // a broken converter is not an empty document
    if (await p.exited && !text.length) return fail('is a PDF that pdftotext could not convert', r.status, true);
    const body = new TextDecoder().decode(text), scans = await scansOf(b, body, till); return { status: r.status, type: 'pdf', body, via: 'request', url: at, ...scans };
  } catch (e) { return fail(halt?.aborted ? 'was stopped' : g.trouble || (till.aborted || e.name === 'TimeoutError' ? 'timed out' : String(e.code || e.message)), r?.status || 0, true); } finally { if (step) step.bytes = g.spent; g.close(); }
}
