// gets a page: the saved copy, a plain request, or a visit with the installed Chrome for pages that are built by script.
// a refusal is final: nothing in this file asks again in another way. and nothing leaves the page's own site: a redirect or
// a script that points elsewhere is reported, not followed, so no other site learns which page is being read.
import { scansOf } from './pdf.js';
import { isZip, officeText } from './office.js';
import { mkdirSync, existsSync, readFileSync, writeFileSync, renameSync, statSync, rmSync, readdirSync, utimesSync } from 'fs';
import { HOME } from './words.js';
import { gate } from './gate.js';
import { siteOf, within, pageAt, bare } from './site.js';
import { acts, mutates } from './acts.js';
import { SESSION, keyed, shown } from './tell.js';
import { SHOWN, SCROLL, INSIDE, plainly, SOON, TIMERS, ROWS, LISTS, PANELS } from './inside.js';
export { siteOf };
// the one name this reader goes by, in plain requests and in the browser
const UA = 'Mozilla/5.0 (compatible; web-reader/0.1; local reading tool)', KEEP = 15 * 60e3, LANG = 'en,cs;q=0.8';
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

// how much is read: past this it is not a page. counted after decompression, while it comes in
const MOST = { page: 25e6, pdf: 60e6 }, big = n => ({ error: `is too big to read (over ${n / 1e6} MB)`, body: '' });
async function capped(stream, most) {
  const parts = []; let n = 0; if (!stream) return new Uint8Array();
  const r = stream.getReader(); for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > most) { r.cancel().catch(() => {}); return null; } parts.push(value); }
  return new Uint8Array(Buffer.concat(parts));
}
// older czech sites still send windows-1250
export function textOf(b, type) {
  const cs = /charset=["']?([\w-]+)/i.exec(type)?.[1] || /<meta[^>]+charset=["']?([\w-]+)/i.exec(new TextDecoder('latin1').decode(b.subarray(0, 2048)))?.[1] || 'utf-8';
  try { return new TextDecoder(cs).decode(b); } catch { if (!Bun.which('iconv')) return new TextDecoder('windows-1252').decode(b); const c = Bun.spawnSync(['iconv', '-c', '-f', cs, '-t', 'utf-8'], { stdin: b }); return c.success ? c.stdout.toString() : new TextDecoder().decode(b); }
}
// a page that was asked for by its address is one thing, and what it sends the reader on to is another: nobody asked for that
const deed = to => shown(`sends the reader on to ${to.origin}${to.pathname}, an address that may change something, and is not followed there. Give that address yourself if you mean it`);
const away = (to, from) => shown(siteOf(to) === siteOf(from) ? (to.protocol === 'http:' && from.startsWith('https:') ? `sends the reader on to an unencrypted address, ${to.origin}${to.pathname}, and is not followed there` : `sends the reader on to another port, ${to.origin}, and is not followed there`) : `sends the reader on to another site, ${to.origin}${to.pathname}, and is not followed there`);

// cookie(address): what to send to that address of what the user handed over for it, or null where it may not go
// step: one request of a walk through a site. a redirect is told and not followed, so that whoever walks can look where it leads first;
// step.most is what one page may weigh, step.left what may still come over the line, and step.signal ends it
// one address, asked for by two calls of the same program at once: the second waits for the first, and a no to that one is a no to both
const going = new Map(), DENIED = new Set([401, 402, 403, 429, 451, 503]), NAY = s => `${{ 401: 'asks for a login', 402: 'asks for payment', 429: 'asks to slow down', 503: 'is not available' }[s] || 'refused'} (${s})`;
export async function plain(url, o = {}) {
  const k = bare(url), quit = o.step?.signal || o.signal, off = quit && new Promise(ok => quit.aborted ? ok(null) : quit.addEventListener('abort', () => ok(null), { once: true }));
  for (let first; !o.cookie && !quit?.aborted && (first = going.get(k));) { const r = await (off ? Promise.race([first, off]) : first); if (r && DENIED.has(r.status)) return { ...r }; }
  const mine = once(url, o); if (o.cookie) return mine; const told = mine.catch(() => null); going.set(k, told); try { return await mine; } finally { if (going.get(k) === told) going.delete(k); }
}
async function once(url, { limit = 10e3, resolve, cookie, lang, step, signal } = {}) {
  // passing: the trouble is here or on the way, and the site has refused nothing
  const fail = (error, status = 0, passing) => ({ status, error, body: '', via: 'request', ...(passing ? { passing } : {}) }), late = AbortSignal.timeout(limit), halt = step?.signal || signal, till = halt ? AbortSignal.any([late, halt]) : late, headers = { 'user-agent': UA, accept: 'text/html,application/xhtml+xml,application/pdf;q=0.9,*/*;q=0.8', 'accept-language': lang || LANG };
  // these would let a request skip the gate
  delete process.env.NO_PROXY; delete process.env.no_proxy;
  const g = await gate(url, { resolve, ...(step?.left ? { bytes: step.left } : {}) }); let r, at = url, spot = '';
  try {
    for (let hop = 0; ; hop++) {
      // an address that is only led to is looked up before it is asked. a login may open what asked for one, and nothing else
      const no = hop ? barred(at) : null; if (no && !(cookie && /login/.test(no.refused))) return { ...fail(shown(`sends the reader on to ${new URL(at).origin}${new URL(at).pathname}, which ${no.refused} in the last 15 minutes, and that is not asked again`), no.status), held: at };
      const own = cookie ? cookie(at) : ''; if (own === null) return fail(`sends the reader on to ${new URL(at).origin}${new URL(at).pathname}, which the login file does not cover`, r?.status || 0);
      r = await fetch(at, { headers: own ? { ...headers, cookie: own } : headers, signal: till, redirect: 'manual', proxy: g.address });
      if (g.trouble) return fail(g.trouble);
      const to = r.status >= 300 && r.status < 400 && r.headers.get('location'); if (!to) break;
      r.body?.cancel().catch(() => {}); if (step) { let on = ''; try { on = new URL(to, at).href; } catch {} return { status: r.status, body: '', via: 'request', url: at, to: on }; } if (hop > 9) return fail('keeps redirecting', r.status);
      const next = new URL(to, at); const place = next.hash.slice(1); next.hash = next.username = next.password = '';
      if (!within(at, next)) return fail(away(next, at), r.status); if (mutates(next.href) && !mutates(url)) return fail(deed(next), r.status);
      at = next.href; if (place) spot = place;
    }
    const again = r.status === 429 || r.status === 503 ? askedToWait(r.headers.get('retry-after')) : 0, type = r.headers.get('content-type') || '', wall = r.headers.get('cf-mitigated') === 'challenge' || /challenge|captcha/.test(r.headers.get('x-amzn-waf-action') || ''), pdf = /pdf/.test(type) || (/\.pdf($|\?)/.test(url) && /octet/.test(type)), most = step?.most || (pdf ? MOST.pdf : MOST.page);
    // the server said no: that is the answer, whatever kind of file it came with
    if (r.status >= 400 && !/html|xml|text|json/.test(type)) { r.body?.cancel().catch(() => {}); return { status: r.status, type: 'text', body: '', via: 'request', url: at, ...(wall ? { wall } : {}), ...(again ? { again } : {}) }; }
    const zipped = !pdf && (/officedocument|ms-word\.document|epub/i.test(type) || /octet|zip/.test(type) && /\.(?:docx|docm|epub)(?:$|\?)/i.test(at)); if (!pdf && !zipped && type && !/html|xml|text|json|subrip/.test(type)) return fail('is not a readable page (' + type.split(';')[0] + ')', r.status);
    if (pdf && !Bun.which('pdftotext')) return fail('is a PDF and pdftotext is not installed (package poppler or poppler-utils)', r.status, true);
    const b = +r.headers.get('content-length') > most ? null : await capped(r.body, most); if (!b || g.full) return { ...fail('', r.status), ...big(most) };
    if (!pdf && isZip(b)) { const o = officeText(b); return o.error ? fail(o.error, r.status) : { status: r.status, ...o, via: 'request', url: at }; } if (zipped) return fail('is not the document its type says', r.status);
    if (!pdf) return { status: r.status, type: /html|xml/.test(type) ? 'html' : 'text', body: textOf(b, type), via: 'request', url: at, ...(spot ? { place: spot } : {}), ...(wall ? { wall } : {}), ...(again ? { again } : {}) };
    const p = Bun.spawn(['pdftotext', '-enc', 'UTF-8', '-', '-'], { stdin: b, stdout: 'pipe', stderr: 'ignore', signal: till, killSignal: 'SIGKILL' }), text = await capped(p.stdout, MOST.page);
    if (!text) { p.kill('SIGKILL'); return { ...fail('', r.status), ...big(MOST.page) }; } if (till.aborted) return fail('timed out', r.status, true);
    // a broken converter is not an empty document
    if (await p.exited && !text.length) return fail('is a PDF that pdftotext could not convert', r.status, true);
    const body = new TextDecoder().decode(text), scans = await scansOf(b, body, till); return { status: r.status, type: 'pdf', body, via: 'request', url: at, ...scans };
  } catch (e) { return fail(halt?.aborted ? 'was stopped' : g.trouble || (till.aborted || e.name === 'TimeoutError' ? 'timed out' : String(e.code || e.message)), r?.status || 0, true); } finally { if (step) step.bytes = g.spent; g.close(); }
}

// chrome puts the weights to a list of languages itself
// where the element whose inside begins at `from` ends
const closing = (h, tag, from) => { const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'gi'); re.lastIndex = from; let deep = 1; for (let m; (m = re.exec(h));) if (!(deep += m[1] ? -1 : /\/>$/.test(m[0]) ? 0 : 1)) return m.index; return h.length; };
// how much of a page one picture or one print holds
const TALL = 15000, PAGES = 100;
const tongues = l => l.split(',').map(x => x.split(';')[0].trim()).filter(Boolean).join(',');
const PLAIN = plainly(MOST.page);
const PORT = HOME + '/chrome/DevToolsActivePort', BEAT = HOME + '/chrome.used', PID = HOME + '/chrome.pid';
// the process that owns the browser, when it is really ours: a number alone may belong to somebody else by now
const keeperPid = () => { try { const pid = +readFileSync(PID, 'utf8'); if (!pid) return 0; const said = existsSync('/proc') ? readFileSync(`/proc/${pid}/cmdline`, 'utf8') : Bun.spawnSync(['ps', '-o', 'command=', '-p', String(pid)]).stdout.toString(); return said.includes('keeper.js') ? pid : 0; } catch { return 0; } };
const alive = pid => { try { process.kill(pid, 0); return true; } catch { return false; } };
async function put_down(pid) { try { process.kill(pid, 'SIGTERM'); } catch { return; } for (let n = 0; n < 60 && alive(pid); n++) await Bun.sleep(50); }
async function endpoint() {
  try { const [port, path] = readFileSync(PORT, 'utf8').split('\n'); const r = await fetch(`http://127.0.0.1:${port}/json/version`, { signal: AbortSignal.timeout(500) }); if (r.ok) return `ws://127.0.0.1:${port}${path}`; } catch {}
  return null;
}
const CHROMES = [process.env.WEB_READER_CHROME, 'google-chrome-stable', 'google-chrome', 'chromium', 'chromium-browser', 'chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
export const chrome = () => { for (const c of CHROMES) { const p = c && (c.includes('/') ? existsSync(c) && c : Bun.which(c)); if (p) return p; } return null; };
// why it did not come up, as far as it said so itself
function because() {
  let t = ''; try { t = readFileSync(HOME + '/chrome.why', 'utf8'); } catch {} if (!t) return '';
  if (/running as root without/i.test(t)) return ': it does not run as root, and its sandbox stays on here. run the reader as an ordinary user'; if (/no usable sandbox|sandbox.{0,80}(?:not permitted|failed|denied)|clone\(\)|unprivileged user namespace/i.test(t)) return ': this system gives it no sandbox (user namespaces are off, in a container for example), and it is not run without one';
  if (/socket path too long|ProcessSingleton|profile appears to be in use/i.test(t)) return ': its profile folder is in use, or the path of the folder for temporary files is too long (TMPDIR)'; const lib = /error while loading shared libraries: ([^:\s]+)/i.exec(t)?.[1]; if (lib) return `: ${lib} is missing on this system`;
  const last = t.trim().split('\n').filter(l => /ERROR|FATAL|cannot|failed/i.test(l)).at(-1)?.replace(/^\[[^\]]*\]\s*/, '').replace(/\/[^\s:]+/g, '…').slice(0, 140); return last ? ': ' + last : '';
}
let starting = null;
async function launch(most) {
  const by = Date.now() + most, bin = chrome(); let ep = null; if (!bin) return { error: 'no Chrome or Chromium was found (WEB_READER_CHROME can name one)' };
  // one that another call is just starting is waited for. one that runs and does not answer holds the profile, so it goes first
  const old = keeperPid(); if (old) { while (Date.now() < by - most / 2 && !ep && alive(old)) { await Bun.sleep(50); ep = await endpoint(); } if (ep) return { ep }; await put_down(old); }
  mkdirSync(HOME + '/chrome', { recursive: true, mode: 0o700 }); writeFileSync(BEAT, ''); rmSync(PORT, { force: true });
  const keeper = Bun.spawn([process.execPath, import.meta.dir + '/keeper.js'], { stdio: ['ignore', 'ignore', 'ignore'], detached: true, env: { ...process.env, WEB_READER_BIN: bin, WEB_READER_UA: UA, PULSE_SINK: 'agent_silence' } }); keeper.unref();
  while (Date.now() < by && !ep && keeper.exitCode === null) { await Bun.sleep(25); if (existsSync(PORT)) ep = await endpoint(); }
  if (ep) return { ep };
  // one that did not come up in time is not left behind
  await put_down(keeper.pid); return { error: Date.now() >= by ? 'Chrome did not start in time' : 'Chrome did not start' + because() };
}
// the page as the browser shows it. wait: a selector that has to be there, 'ready' for a page that is done loading, or a number of ms.
// scroll: how many screens to go down for what loads late. forced: the caller chose the browser, the page need not call for it
// show: also the pictures of the page itself, for a picture of it. none from another site, none whose address may do something, not more
// than so many, and a redirect is judged like a first request
// shot: 'view', 'full' or 'pdf', a picture or a print of the page as it stands at the end
export async function browser(url, { limit = 25e3, resolve, lang, wait, scroll, forced, shot, show, signal } = {}) {
  let end = Date.now() + limit; const left = most => Math.max(1, Math.min(most, end - Date.now())), needs = why => (forced ? 'could not be opened in the browser: ' : 'needs JavaScript and ') + why, none = why => ({ status: 0, error: needs(why), body: '', via: 'none' }); let ep = await endpoint();
  // two pages at once share one start
  if (!ep) { const s = await (starting ||= launch(left(8000)).finally(() => { starting = null; })); if (s.error) return none(s.error); ep = s.ep; }
  writeFileSync(BEAT, '');
  const g = await gate(url, { resolve }), blocked = new Set(), ws = new WebSocket(ep), pending = new Map(), said = new Map(); let id = 0, session, target, status = 200, open = 0, wall = false, gone = null, stay = null, bytes = 0, held = false, pictures = 0, fonts = 0, deeds = 0; const no = new Map(), back = new Map(), live = new Map(), given = new Set(); let hush = 0; const asked = new Set(), art = { seen: new Set(), loaded: 0, bytes: 0, outside: 0, deeds: 0, over: 0, broken: 0, refused: 0 }; let off = !!signal?.aborted;
  const calm = art && show ? resting(url) : null;
  // a no holds from the moment it comes in, for the rest of this very visit: the page's script that asks for the same address again, in
  // whatever way, gets the same number and the site is not asked. after "slow down", "not now" or a bot check that goes for the whole site.
  // what was on its way before the no came is no second try
  // the data and the scripts of the page's own site that did not come. a picture, a font, a beacon or what another site gives says nothing about its text
  const missed = new Map(), sent = new Map(), lacked = (type, q, status) => { if (/^(?:XHR|Fetch|Script)$/.test(type) && (q.method || 'GET') === 'GET' && /^https?:/.test(q.url) && within(url, new URL(q.url))) missed.set(bare(q.url), status); };
  const refusedBy = (u, status, H = {}) => { if (!DENIED.has(+status) || !/^https?:/.test(u)) return; const wall = Object.entries(H).some(([k, v]) => /^cf-mitigated$/i.test(k) && v === 'challenge' || /^x-amzn-waf-action$/i.test(k) && /challenge|captcha/.test(v)); live.set(bare(u), +status); if (+status === 429 || +status === 503) { const t = askedToWait(Object.entries(H).find(([k]) => /^retry-after$/i.test(k))?.[1]); if (t) back.set(bare(u), t); } if ((wide(+status) || wall) && within(url, new URL(u))) hush ||= +status; };
  const nay = u => { const s = live.get(bare(u)) || hush; return s ? { status: s, refused: NAY(s) } : barred(u); };
  // whoever stops the call wants no further request: what is under way ends, and the page is closed
  const quits = () => { off = true; end = Math.min(end, Date.now() + 700); if (session) say('Page.stopLoading'); if (target) say('Target.closeTarget', { targetId: target }, null, 1500); }; signal?.addEventListener('abort', quits, { once: true });
  // nothing waits past the end of the visit
  const say = (method, params = {}, to = session, most = 1e9) => new Promise(ok => { const n = ++id, t = setTimeout(() => { pending.delete(n); ok({ errorText: 'timed out' }); }, left(most) + 500); pending.set(n, v => { clearTimeout(t); ok(v); }); ws.send(JSON.stringify({ id: n, method, params, ...(to ? { sessionId: to } : {}) })); });
  try { await new Promise((ok, bad) => { ws.onopen = ok; ws.onerror = () => bad(new Error()); setTimeout(bad, left(3000)); }); } catch { g.close(); return none('Chrome did not answer'); }
  ws.onmessage = m => { const d = JSON.parse(m.data), p = d.params;
    if (d.id) { pending.get(d.id)?.(d.result || { errorText: d.error?.message || 'failed' }); pending.delete(d.id); return; }
    if (!session || d.sessionId !== session) return;
    if (off && d.method === 'Fetch.requestPaused') return void say('Fetch.failRequest', { requestId: p.requestId, errorReason: 'Aborted' });
    if (show && d.method === 'Fetch.requestPaused' && p.resourceType === 'Image') return void drawn(p);
    if (d.method === 'Fetch.requestPaused' && (p.responseStatusCode !== undefined || p.responseErrorReason)) { refusedBy(p.request.url, p.responseStatusCode, Object.fromEntries((p.responseHeaders || []).map(h => [h.name, h.value]))); return void (p.resourceType === 'Document' ? lettered(p) : say('Fetch.continueResponse', { requestId: p.requestId })); }
    if (d.method === 'Fetch.requestPaused') {
      const kind = p.resourceType, main = kind === 'Document' && p.frameId === target, to = (() => { try { return new URL(p.request.url); } catch { return null; } })();
      const own = !to || !/^https?:$/.test(to.protocol) || within(url, to), sends = kind === 'Document' && p.request.method !== 'GET';
      const does = own && to && /^(?:Document|XHR|Fetch)$/.test(kind) && mutates(to.href) && !mutates(url); if (does) { deeds++; if (main) gone ||= to; }
      if (!own) { blocked.add(to.hostname); if (main) gone ||= to; } else if (sends && main) held = true; if (kind === 'Image') pictures++;
      // a form that a script sends off on its own is sent nowhere. the page stays as it was, and no error page takes its place
      // a frame that said no a few minutes ago is not asked again either
      const shut = kind === 'Document' && !main && own && to ? nay(to.href) : null; if (shut) { said.set(p.frameId, shut.status); return void say('Fetch.failRequest', { requestId: p.requestId, errorReason: 'BlockedByClient' }); }
      // the same for the page itself, where a redirect leads to such an address, and for what a page asks for by itself. its script is told
      // the same number as before, so that it goes on as it did, and the site is not asked
      const self = main && to && bare(to.href) === bare(url), denied = own && to && /^https?:$/.test(to.protocol) ? self ? live.has(bare(to.href)) || hush ? nay(to.href) : null : nay(to.href) : null;
      // the page that said no and loads itself once more
      if (denied && self) return void say('Fetch.failRequest', { requestId: p.requestId, errorReason: 'Aborted' });
      if (denied && main) { gone ||= to; stay = denied; return void say('Fetch.failRequest', { requestId: p.requestId, errorReason: 'Aborted' }); } if (denied && !/^(?:Image|Media|Font|Document)$/.test(kind)) return given.add(p.networkId), lacked(kind, p.request, denied.status), void say('Fetch.fulfillRequest', { requestId: p.requestId, responseCode: denied.status, body: '' });
      if (kind === 'Font') fonts++;
      if (!own || sends || does || /^(?:Image|Media|Font)$/.test(kind)) say('Fetch.failRequest', { requestId: p.requestId, errorReason: main ? 'Aborted' : 'BlockedByClient' }); else say('Fetch.continueRequest', { requestId: p.requestId });
    }
    if (d.method === 'Network.requestWillBeSent' && !p.redirectResponse) { open++; if (/^(?:XHR|Fetch|Script|Document)$/.test(p.type)) asked.add(p.requestId); sent.set(p.requestId, { type: p.type, url: p.request.url, method: p.request.method }); }
    if (d.method === 'Network.loadingFailed' && !p.canceled && !p.blockedReason && sent.has(p.requestId)) { const s = sent.get(p.requestId); lacked(s.type, s, 0); }
    if (d.method === 'Network.responseReceived' && sent.has(p.requestId)) { const s = sent.get(p.requestId); if (p.response.status >= 400) lacked(s.type, s, p.response.status); else missed.delete(bare(s.url)); }
    if (d.method === 'Network.loadingFinished' || d.method === 'Network.loadingFailed') { open--; asked.delete(p.requestId); bytes += p.encodedDataLength || 0; }
    if (d.method === 'Network.responseReceived' && p.type !== 'Document' && !p.response.fromDiskCache && /^(?:401|402|403|429|451|503)$/.test(p.response.status) && /^https?:/.test(p.response.url) && !given.has(p.requestId) && !barred(p.response.url)) refusedBy(p.response.url, p.response.status, p.response.headers), no.set(p.response.url, p.response.status);
    if (d.method === 'Network.responseReceived' && p.type === 'Document') { refusedBy(p.response.url, p.response.status, p.response.headers); if (p.frameId !== target) { said.set(p.frameId, p.response.status); if (/^(?:401|402|403|429|451|503)$/.test(p.response.status)) no.set(p.response.url, p.response.status); } else { status = p.response.status; wall = Object.entries(p.response.headers || {}).some(([k, v]) => /^cf-mitigated$/i.test(k) && v === 'challenge'); } } };
  let tired = false;
  // the pictures of the page, when they were asked for: 40 of them and 15 MB. what is left out is counted by its reason
  function drawn(p) {
    const no_ = why => { art[why]++; say('Fetch.failRequest', { requestId: p.requestId, errorReason: 'BlockedByClient' }); }; const n = p.networkId || p.requestId;
    if (p.responseErrorReason) { art.broken++; return void say('Fetch.continueResponse', { requestId: p.requestId }); }
    if (p.responseStatusCode !== undefined) { const c = p.responseStatusCode, size = +(p.responseHeaders || []).find(h => /^content-length$/i.test(h.name))?.value || 0; if (c >= 300 && c < 400) return void say('Fetch.continueResponse', { requestId: p.requestId }); if (c >= 400) { if (/^(?:401|402|403|429|451|503)$/.test(c)) { art.refused++; no.set(p.request.url, c); refusedBy(p.request.url, c); if (c === 429 || c === 503) tired = true; } else art.broken++; return void say('Fetch.failRequest', { requestId: p.requestId, errorReason: 'BlockedByClient' }); } if (art.bytes + size > 15e6) return no_('over'); art.bytes += size || 2e5; art.loaded++; return void say('Fetch.continueResponse', { requestId: p.requestId }); }
    let to; try { to = new URL(p.request.url); } catch {} if (to && /^(?:data|blob):$/.test(to.protocol)) return void say('Fetch.continueRequest', { requestId: p.requestId }); const first = !art.seen.has(n);
    if (!to || !/^https?:$/.test(to.protocol) || !within(url, to)) return no_('outside'); if (p.request.method !== 'GET' || acts(to.href) || keyed(to.href)) return no_('deeds'); if (tired || calm?.wide || nay(to.href)) return no_('refused'); if (first && art.seen.size >= 40 || art.bytes > 15e6) return no_('over');
    art.seen.add(n); say('Fetch.continueRequest', { requestId: p.requestId });
  }
  // a page that names no character set is read as western european by the browser. where its bytes are proper utf-8, it is told so. one
  // that names another set keeps it
  async function lettered(p) {
    const H = p.responseHeaders || [], type = H.find(h => /^content-type$/i.test(h.name)), go = () => say('Fetch.continueResponse', { requestId: p.requestId });
    if (p.responseErrorReason || p.responseStatusCode >= 300 && p.responseStatusCode < 400 || type && (/charset\s*=/i.test(type.value) || !/html|text\/plain/i.test(type.value))) return go(); const r = await say('Fetch.getResponseBody', { requestId: p.requestId }, session, 5000); if (r.body === undefined) return go();
    const b = Buffer.from(r.body, r.base64Encoded ? 'base64' : 'utf8'), named = /<meta[^>]+charset\s*=/i.test(b.subarray(0, 4096).toString('latin1')) || b[0] === 0xef && b[1] === 0xbb || b[0] === 0xff || b[0] === 0xfe; if (named || !b.some(x => x > 127)) return go(); try { new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return go(); }
return say('Fetch.fulfillRequest', { requestId: p.requestId, responseCode: p.responseStatusCode, responseHeaders: [...H.filter(h => h !== type && !/^content-(?:encoding|length)$|^transfer-encoding$/i.test(h.name)), { name: 'content-type', value: (type?.value || 'text/html').replace(/;\s*$/, '') + '; charset=utf-8' }], body: b.toString('base64') });
  }
  // the boundary holds twice: each request is checked before it is sent, and every visit gets its own empty profile whose
  // only way out is the gate, which also stops workers, sockets and preconnects. chrome lets loopback pass a proxy unless told not to
  const { browserContextId } = await say('Target.createBrowserContext', { proxyServer: g.address, proxyBypassList: '<-loopback>', disposeOnDetach: true });
  if (browserContextId) await say('Browser.setDownloadBehavior', { behavior: 'deny', browserContextId }, null);
  target = (await say('Target.createTarget', { url: 'about:blank', browserContextId })).targetId;
  session = (await say('Target.attachToTarget', { targetId: target, flatten: true })).sessionId;
  const done = async page => { signal?.removeEventListener('abort', quits); for (const [u, s] of no) if (within(url, u)) save(bare(u), { status: s, type: 'text', via: 'browser', refused: NAY(s), ...(back.has(bare(u)) ? { again: back.get(bare(u)) } : {}), body: '' }); await say('Target.closeTarget', { targetId: target }, null, 1500); await say('Target.disposeBrowserContext', { browserContextId }, null, 1500); ws.close(); g.close(); writeFileSync(BEAT, ''); return page; };
  if (!browserContextId || !session) return done(none('Chrome did not answer'));
  await Promise.all([say('Page.enable'), say('DOM.enable'), say('Network.enable'), say('Network.setUserAgentOverride', { userAgent: UA, acceptLanguage: tongues(lang || LANG) }), ...(lang ? [say('Emulation.setLocaleOverride', { locale: lang.split(/[,;]/)[0].trim().replace('-', '_') })] : []), say('Network.setBypassServiceWorker', { bypass: true }), say('Fetch.enable', { patterns: [{ urlPattern: '*', requestStage: 'Request' }, { urlPattern: '*', requestStage: 'Response' }] }), say('Page.addScriptToEvaluateOnNewDocument', { source: TIMERS }), ...(shot ? [say('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false })] : [])]);
  const nav = await say('Page.navigate', { url }, session, limit > 25e3 ? limit : 12e3), quit = error => done({ status: off ? 0 : stay?.status || 0, error, body: '', via: 'browser', ...(off ? { passing: true } : {}), ...(stay && !off ? { held: bare(gone.href) } : {}) }), led = () => stay ? shown(`sends the reader on to ${gone.origin}${gone.pathname}, which ${stay.refused} in the last 15 minutes, and that is not asked again`) : within(url, gone) ? deed(gone) : away(gone, url);
  if (off) return quit('was stopped'); if (gone) return quit(led());
  if (nav.errorText) return quit(g.trouble || (/ERR_ABORTED/.test(nav.errorText) && forced ? 'is a file to download, not a page the browser shows. --browser auto reads it if it can' : nav.errorText.replace('net::', '')));
  const ask = async (expression, most = 2000, contextId) => { const r = await say('Runtime.evaluate', { expression, returnByValue: true, ...(contextId ? { contextId } : {}) }, session, most); return r.exceptionDetails ? undefined : r.result?.value; };
  // done when the visible text has stopped growing, or when nothing is loading any more and nothing changes
  const settle = async most => { let last = -1, still = 0; const by = Date.now() + left(most);
    while (Date.now() < by) {
      await Bun.sleep(70); const v = String(await ask(`document.readyState[0]+(document.body?(${SHOWN})().length:0)`) ?? ''), len = +v.slice(1);
      if (off || gone || g.full) return true;
      if (status >= 400 && v[0] !== 'l') return true; // a refusal is not waited out
      if (len === last && v[0] !== 'l') { still++; if ((len > 350 && still >= 3 && open <= 0) || (len > 350 && still >= 9) || (still >= 14 && open <= 0)) return true; } else still = 0;
      last = len; } return false; };
  let settled = await settle(9e3), unready = ''; const time = () => end - Date.now() > 700, secs = () => (Math.round((limit - Math.max(0, end - Date.now())) / 100) / 10) + ' s';
  const halt = () => off || gone || g.full || status >= 400;
  if (typeof wait === 'number' && !halt()) { const most = left(wait + 700) - 700; await Bun.sleep(Math.max(0, most)); if (most < wait - 50) unready = `the wait of ${wait / 1000} s was cut short after ${secs()}`; }
  else if (wait === 'ready' && !halt()) { let calm = 0; while (time() && calm < 8 && !halt()) { await Bun.sleep(70); calm = open <= 0 && await ask('document.readyState') === 'complete' ? calm + 1 : 0; } if (calm < 8 && !halt()) unready = `the page was still loading after ${secs()}`; }
  const soon = async () => { try { return JSON.parse(await ask(SOON) || '') || {}; } catch { return { due: -1, busy: 0 }; } };
  // what the page has set itself for the next moments is waited for, and only on a page that has set something. later than that is told
  const until = async most => { const by = Date.now() + most; let n = 0; for (let d; n < 40 && time() && !halt() && (d = (await soon()).due) >= 0 && Date.now() + d <= by; n++) { await Bun.sleep(d + 40); await settle(700); } return n; };
  if (!halt() && typeof wait !== 'number' && (wait === 'ready' || wait === undefined)) { const by = Date.now() + Math.min(15e3, left(15e3)); await until(wait === 'ready' ? by - Date.now() : 3000);
    // a clock shows at its first stroke that it is one
    { const b = await soon(); if (b.busy && b.first >= 0 && b.first <= 2000 && time()) { await Bun.sleep(b.first + 60); await settle(500); } }
    // one that repeats and has not put anything on the page yet is counting down to something
    if (wait === 'ready') while (Date.now() < by && time() && !halt() && (await soon()).busy) { await Bun.sleep(250); await settle(500); } }
  // scroll before the selector is looked for: it may only come into being further down
  let scrolled = 0, bottom = true; const down = async () => { const v = await ask(SCROLL, 2000); await Bun.sleep(120); for (let n = 0; n < 25 && open > 0 && time(); n++) await Bun.sleep(80); return v; };
  const world = halt() ? 0 : (await say('Page.createIsolatedWorld', { frameId: target, worldName: 'rows' }, session, 1500)).executionContextId, note = () => world ? ask(ROWS, 3000, world) : null; await note();
  if (scroll && !halt()) { bottom = false; let same = 0, high = -1; while (scrolled < scroll && time() && !halt()) { const v = await down(); if (!v) break; scrolled++; await note(); if (v.end && v.high === high) { if (++same > 1) { bottom = true; break; } } else same = 0; high = v.high; } if (!bottom && !halt()) { const v = await ask(SCROLL, 2000); bottom = !!v?.end && v.high === high; } }
  if (typeof wait === 'string' && wait !== 'ready' && !halt()) { const q = `(${SHOWN})(${JSON.stringify(wait)})`; let v; while ((v = await ask(q)) === false && time() && !halt()) await Bun.sleep(90); if (v === undefined) unready = `the browser does not take “${wait.slice(0, 80)}” as a selector`; else if (!v && !halt()) unready = `nothing that matches “${wait.slice(0, 80)}” came up within ${secs()}`; else if (v) settled = await settle(1500) || settled; }
  if (off) return quit('was stopped'); if (gone) return quit(led()); if (g.full) return done({ status, via: 'browser', ...big(90e6) });
  const rows = await (async () => { await note(); try { return JSON.parse(world && await ask(LISTS, 4000, world) || '{}'); } catch { return {}; } })(), still_ = halt() ? { due: -1, busy: 0 } : await soon(), later = Math.max(-1, still_.due ?? -1), waiting = asked.size, y = shot || scroll ? await ask('Math.round(scrollY)') : 0;
  // what a page loads only once it is scrolled to has not come, and one that came may still be no picture
  if (show && !halt()) { for (let k = 0; k < 40 && open > 0 && time(); k++) await Bun.sleep(80); art.late = await ask("[...document.images].filter(i => i.loading === 'lazy' && !i.complete).length") || 0; art.blank = await ask("[...document.images].filter(i => i.complete && !i.naturalWidth && i.currentSrc).length") || 0; }
  const taken = shot && !halt() ? await picture(shot) : null, got = await whole(target); if (!got) return quit('timed out'); if (got.html === null) return done({ status, via: 'browser', ...big(MOST.page) });
  if (/^chrome-error:/.test(got.at)) return quit('ended on an error page of the browser, and nothing of the page itself is left to read');
  if (rows.lists?.length) got.html = rows.lists.reduce((h, l) => { const m = new RegExp(`<([\\w-]+)\\b[^>]*\\sdata-reader-rows="${l.id}"[^>]*>`).exec(h); return m ? h.slice(0, m.index + m[0].length) + l.rows.join('') + h.slice(closing(h, m[1], m.index + m[0].length)) : h; }, got.html);
  return done({ status, type: 'html', body: got.html, via: 'browser', url: got.at, bytes, ...(back.has(bare(got.at)) && status >= 400 ? { again: back.get(bare(got.at)) } : {}), ...(held ? { held: true } : {}), ...(deeds ? { deeds } : {}), ...(later > 0 ? { later: Math.ceil(later / 100) / 10 } : {}), ...(still_.busy ? { busy: true } : {}), ...(waiting ? { waiting } : {}), ...(rows.lists?.length ? { rows_kept: rows.lists.reduce((a, l) => a + l.rows.length, 0) } : {}), ...(rows.part?.length || rows.over ? { sparse: rows.part?.[0] || {} } : {}), ...(taken ? { shot: taken, pictures, fonts, ...(show ? { art: { ...art, seen: art.seen.size } } : {}) } : {}), ...(wall ? { wall } : {}), ...(blocked.size ? { blocked: [...blocked].slice(0, 8) } : {}), ...(unready ? { unready } : {}), ...(missed.size ? { missed: [...missed].slice(0, 4).map(([u, status]) => ({ address: shown(u), status })) } : {}), ...(scroll ? { scrolled, ...(bottom ? {} : { beyond: true }) } : {}), ...(got.frames ? { frames: got.frames } : {}), ...(got.unread.length ? { unread_frames: got.unread.slice(0, 6) } : {}), ...(got.closed ? { closed: got.closed } : {}) });
  // a picture of what the window shows, of the page from top to bottom as far as one picture goes, or a print of it. pictures and films
  // of the page itself are not loaded, so their places are empty
  async function picture(kind) {
    // a part that scrolls by itself holds more than a picture or a print of the page shows. a higher window lets it out, where it can grow
    let inner = kind === 'view' ? null : await ask(PANELS); if (kind === 'full' && inner?.lost) { await say('Emulation.setDeviceMetricsOverride', { width: 1280, height: Math.min(TALL, 900 + inner.most), deviceScaleFactor: 1, mobile: false }); await settle(1200); inner = await ask(PANELS); }
    const panel = inner?.lost ? `${inner.count > 1 ? inner.count + ' parts of the page scroll by themselves, and what is further down in them is' : 'a part of the page scrolls by itself, and what is further down in it is'} not in the picture`.replace('picture', kind === 'pdf' ? 'print' : 'picture') : '';
    if (kind === 'pdf') { const r = await say('Page.printToPDF', { printBackground: true, preferCSSPageSize: true, transferMode: 'ReturnAsStream', pageRanges: '1-' + PAGES }, session, 20e3); if (!r.stream) return { error: r.errorText || 'nothing came back' }; const parts = []; let n = 0, over = false; for (;;) { const c = await say('IO.read', { handle: r.stream, size: 1 << 20 }, session, 5000); if (c.data === undefined) return { error: c.errorText || 'it broke off' }; const b = Buffer.from(c.data, c.base64Encoded ? 'base64' : 'latin1'); n += b.length; if (n > 60e6) { over = true; break; } parts.push(b); if (c.eof) break; } await say('IO.close', { handle: r.stream }, session, 500); if (over) return { error: 'it is over 60 MB' }; const data = Buffer.concat(parts), pages = (data.toString('latin1').match(/\/Type\s*\/Page(?![s\w])/g) || []).length; return { data, pages, ...(pages >= PAGES ? { cut: `only the first ${PAGES} pages` } : {}), ...(panel ? { panel } : {}) }; }
    const m = await say('Page.getLayoutMetrics', {}, session, 2000), box = m.cssContentSize || m.contentSize; if (!box) return { error: m.errorText || 'nothing came back' }; const view = m.cssLayoutViewport || m.layoutViewport, wide = Math.min(Math.ceil(kind === 'full' ? Math.max(box.width, view.clientWidth) : view.clientWidth), 4000), tall = Math.min(Math.ceil(kind === 'full' ? Math.max(box.height, view.clientHeight) : view.clientHeight), TALL);
    const r = await say('Page.captureScreenshot', { format: 'png', ...(kind === 'full' ? { captureBeyondViewport: true, clip: { x: 0, y: 0, width: wide, height: tall, scale: 1 } } : {}) }, session, 15e3); if (!r.data) return { error: r.errorText || 'nothing came back' };
    const data = Buffer.from(r.data, 'base64'), size = data.toString('latin1', 1, 4) === 'PNG' ? [data.readUInt32BE(16), data.readUInt32BE(20)] : [wide, tall];
    return { data, width: size[0], height: size[1], ...(panel ? { panel } : {}), ...(kind === 'view' ? { top: Math.round(y || 0) } : {}), of: Math.ceil(box.height), ...(kind === 'full' && (box.height > TALL || box.width > 4000) ? { cut: `the top ${tall} of ${Math.ceil(box.height)} pixels` + (box.width > 4000 ? ', and 4000 across' : '') } : {}) };
  }
  // the markup with everything a visitor sees in it: open shadow roots in place, and frames of the same site after the spot they stand at
  async function whole(top) {
    const first = await ask(PLAIN, 4000); if (!first) return null; const [at, odd, html] = JSON.parse(first); if (!odd || html === null) return { at, html, unread: [], closed: 0 };
    const tree = (await say('Page.getFrameTree', {}, session, 2000)).frameTree, unread = []; let frames = 0, closed = 0, size = 0;
    const grab = async (node, deep) => {
      const world = (await say('Page.createIsolatedWorld', { frameId: node.frame.id, worldName: 'reader' }, session, 1500)).executionContextId; if (!world) return null; const kids = node.childFrames || [];
      for (const [n, k] of kids.entries()) { const own = await say('DOM.getFrameOwner', { frameId: k.frame.id }, session, 1000), obj = own.backendNodeId && (await say('DOM.resolveNode', { backendNodeId: own.backendNodeId, executionContextId: world }, session, 1000)).object?.objectId; if (obj) await say('Runtime.callFunctionOn', { objectId: obj, functionDeclaration: 'function(n){this.readerFrame=n}', arguments: [{ value: n }] }, session, 1000); }
      const v = await ask(INSIDE, 4000, world); if (!v) return null; const r = JSON.parse(v); size += r.html.length; closed += r.closed; if (size > MOST.page) return null;
      const parts = []; for (const f of r.frames) { const k = kids[f.n], where = (() => { try { return new URL(f.src, node.frame.url); } catch { return null; } })(), code = k && said.get(k.frame.id); let inner = null;
        const own = !where || !/^https?:$/.test(where.protocol) || within(url, where); if (k && own && !(code >= 400) && !k.frame.unreachableUrl && frames < 20 && deep < 3 && time()) inner = await grab(k, deep + 1);
        if (inner === null) { if (f.seen) unread.push({ address: where && /^https?:$/.test(where.protocol) ? where.origin + where.pathname : '', why: !own ? 'outside the site' : code >= 400 ? 'answered ' + code : 'did not load' }); parts.push(''); } else { frames++; parts.push(`<section data-chapter="frame">${inner.titled ? '' : inner.title ? `<h1>${inner.title}</h1>` : ''}${inner.html}</section>`); } }
      return { ...r, html: r.html.replace(/<!--reader-frame-(\d+)-->/g, (_, n) => parts[n] ?? '') }; };
    const r = tree && await grab(tree, 0); if (!r) return { at, html, unread: [], closed: 0 }; return { at, html: r.html, frames, unread, closed };
  }
}
export const stop = async () => { const ep = await endpoint(), pid = keeperPid(); if (!ep && !pid) return false; if (ep) { const ws = new WebSocket(ep); await new Promise(ok => { ws.onopen = () => { ws.send('{"id":1,"method":"Browser.close"}'); }; ws.onclose = ok; ws.onerror = ok; setTimeout(ok, 1500); }); } if (pid) { for (let n = 0; n < 30 && alive(pid); n++) await Bun.sleep(50); if (alive(pid)) await put_down(pid); } return true; };
