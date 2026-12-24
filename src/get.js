// gets a page: the saved copy, a plain request, or a visit with the installed Chrome for pages that are built by script.
// a refusal is final: nothing in this file asks again in another way. and nothing leaves the page's own site: a redirect or
// a script that points elsewhere is reported, not followed, so no other site learns which page is being read.
import { scansOf } from './pdf.js';
import { isZip, officeText } from './office.js';
import { mkdirSync, existsSync, readFileSync, writeFileSync, renameSync, statSync, rmSync, readdirSync } from 'fs';
import { HOME } from './words.js';
import { gate } from './gate.js';
import { siteOf, within } from './site.js';
import { SHOWN, SCROLL, INSIDE, plainly } from './inside.js';
export { siteOf };
// the one name this reader goes by, in plain requests and in the browser
const UA = 'Mozilla/5.0 (compatible; web-reader/0.1; local reading tool)', KEEP = 15 * 60e3, LANG = 'en,cs;q=0.8';
mkdirSync(HOME + '/pages', { recursive: true });
// a space keeps copies and what was learned of hosts apart from everything else. how: what was asked for beside the address, a
// language or a wait for example. a page read one way never answers for the other
const room = space => { const d = space ? `${HOME}/spaces/${space}` : HOME; if (space) mkdirSync(d + '/pages', { recursive: true, mode: 0o700 }); return d; };
const key = (u, { space, how } = {}) => `${room(space)}/pages/${Bun.hash(u).toString(36)}${how ? '-' + Bun.hash(how).toString(36) : ''}`;
// hosts whose pages came back fine but empty until their script ran. an older sites.json also listed refusals, so it is not read.
const SITES = space => room(space) + '/shells.json';
export const sites = ({ space } = {}) => { try { return JSON.parse(readFileSync(SITES(space), 'utf8')); } catch { return {}; } };
export const learn = (host, how, { space } = {}) => { const s = sites({ space }); if (s[host] !== how) { s[host] = how; writeFileSync(SITES(space), JSON.stringify(s)); } };
// a passage id belongs to one copy: whoever names it gets that copy, however old it is (any)
const opened = (f, any) => { if (!existsSync(f)) return null; const at = statSync(f).mtimeMs; if (!any && Date.now() - at > KEEP) return null; const raw = readFileSync(f, 'utf8'), i = raw.indexOf('\n'); try { return { at: Math.round(at), ...JSON.parse(raw.slice(0, i)), body: raw.slice(i + 1), saved: true }; } catch { return null; } };
// every copy of one address in a space, however it was asked for
const copies = (url, space) => { const own = key(url, { space }), base = own.split('/').at(-1), d = own.slice(0, -base.length); return readdirSync(d).filter(f => f === base || f.startsWith(base + '-')).map(f => d + f); };
// a refusal is kept once for all spaces and all ways of asking, so that none of them is a way around it. only: nothing but that
export function saved(url, { any, space, how, is, only } = {}) {
  if (is) { for (const f of copies(url, space)) { const c = opened(f, true); if (c && !c.refused && is(c)) return c; } return null; }
  const no = space || how || only ? opened(key(url)) : null; if (no?.refused) return no; return only ? null : opened(key(url, { space, how }), any);
}
export function save(url, p, o = {}) { const { body, ...head } = p; const f = key(url, p.refused ? {} : o), t = `${f}.${process.pid}.${Math.random().toString(36).slice(2, 8)}`; writeFileSync(t, JSON.stringify(head) + '\n' + body, { mode: 0o600 }); renameSync(t, f); }
// the copies of one address, or all of a space. a refusal that still holds stays, or this would be a way around it
export function clear(url, { space } = {}) {
  const d = room(space) + '/pages/', all = url ? copies(url, space) : readdirSync(d).map(f => d + f); let gone = 0, kept = 0;
  for (const f of all) { const c = opened(f); if (c?.refused) { kept++; continue; } rmSync(f, { force: true }); gone++; } if (!url) rmSync(SITES(space), { force: true }); return { gone, kept };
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
const away = (to, from) => siteOf(to) === siteOf(from) ? (to.protocol === 'http:' && from.startsWith('https:') ? `sends the reader on to an unencrypted address, ${to.origin}${to.pathname}, and is not followed there` : `sends the reader on to another port, ${to.origin}, and is not followed there`) : `sends the reader on to another site, ${to.origin}${to.pathname}, and is not followed there`;

// cookie(address): what to send to that address of what the user handed over for it, or null where it may not go
export async function plain(url, { limit = 10e3, resolve, cookie, lang } = {}) {
  // passing: the trouble is here or on the way, and the site has refused nothing
  const fail = (error, status = 0, passing) => ({ status, error, body: '', via: 'request', ...(passing ? { passing } : {}) }), till = AbortSignal.timeout(limit), headers = { 'user-agent': UA, accept: 'text/html,application/xhtml+xml,application/pdf;q=0.9,*/*;q=0.8', 'accept-language': lang || LANG };
  // these would let a request skip the gate
  delete process.env.NO_PROXY; delete process.env.no_proxy;
  const g = await gate(url, { resolve }); let r, at = url, spot = '';
  try {
    for (let hop = 0; ; hop++) {
      const own = cookie ? cookie(at) : ''; if (own === null) return fail(`sends the reader on to ${new URL(at).origin}${new URL(at).pathname}, which the login file does not cover`, r?.status || 0);
      r = await fetch(at, { headers: own ? { ...headers, cookie: own } : headers, signal: till, redirect: 'manual', proxy: g.address });
      if (g.trouble) return fail(g.trouble);
      const to = r.status >= 300 && r.status < 400 && r.headers.get('location'); if (!to) break;
      r.body?.cancel().catch(() => {}); if (hop > 9) return fail('keeps redirecting', r.status);
      const next = new URL(to, at); const place = next.hash.slice(1); next.hash = next.username = next.password = '';
      if (!within(at, next)) return fail(away(next, at), r.status);
      at = next.href; if (place) spot = place;
    }
    const type = r.headers.get('content-type') || '', wall = r.headers.get('cf-mitigated') === 'challenge' || /challenge|captcha/.test(r.headers.get('x-amzn-waf-action') || ''), pdf = /pdf/.test(type) || (/\.pdf($|\?)/.test(url) && /octet/.test(type)), most = pdf ? MOST.pdf : MOST.page;
    // the server said no: that is the answer, whatever kind of file it came with
    if (r.status >= 400 && !/html|xml|text|json/.test(type)) { r.body?.cancel().catch(() => {}); return { status: r.status, type: 'text', body: '', via: 'request', url: at }; }
    const zipped = !pdf && (/officedocument|ms-word\.document|epub/i.test(type) || /octet|zip/.test(type) && /\.(?:docx|docm|epub)(?:$|\?)/i.test(at)); if (!pdf && !zipped && type && !/html|xml|text|json|subrip/.test(type)) return fail('is not a readable page (' + type.split(';')[0] + ')', r.status);
    if (pdf && !Bun.which('pdftotext')) return fail('is a PDF and pdftotext is not installed (package poppler or poppler-utils)', r.status, true);
    const b = +r.headers.get('content-length') > most ? null : await capped(r.body, most); if (!b || g.full) return { ...fail('', r.status), ...big(most) };
    if (!pdf && isZip(b)) { const o = officeText(b); return o.error ? fail(o.error, r.status) : { status: r.status, ...o, via: 'request', url: at }; } if (zipped) return fail('is not the document its type says', r.status);
    if (!pdf) return { status: r.status, type: /html|xml/.test(type) ? 'html' : 'text', body: textOf(b, type), via: 'request', url: at, ...(spot ? { place: spot } : {}), ...(wall ? { wall } : {}) };
    const p = Bun.spawn(['pdftotext', '-enc', 'UTF-8', '-', '-'], { stdin: b, stdout: 'pipe', stderr: 'ignore', signal: till, killSignal: 'SIGKILL' }), text = await capped(p.stdout, MOST.page);
    if (!text) { p.kill('SIGKILL'); return { ...fail('', r.status), ...big(MOST.page) }; } if (till.aborted) return fail('timed out', r.status, true);
    // a broken converter is not an empty document
    if (await p.exited && !text.length) return fail('is a PDF that pdftotext could not convert', r.status, true);
    const body = new TextDecoder().decode(text), scans = await scansOf(b, body, till); return { status: r.status, type: 'pdf', body, via: 'request', url: at, ...scans };
  } catch (e) { return fail(g.trouble || (till.aborted || e.name === 'TimeoutError' ? 'timed out' : String(e.code || e.message)), r?.status || 0, true); } finally { g.close(); }
}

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
let starting = null;
async function launch(most) {
  const by = Date.now() + most, bin = chrome(); let ep = null; if (!bin) return { error: 'no Chrome or Chromium was found (WEB_READER_CHROME can name one)' };
  // one that another call is just starting is waited for. one that runs and does not answer holds the profile, so it goes first
  const old = keeperPid(); if (old) { while (Date.now() < by - most / 2 && !ep && alive(old)) { await Bun.sleep(50); ep = await endpoint(); } if (ep) return { ep }; await put_down(old); }
  mkdirSync(HOME + '/chrome', { recursive: true }); writeFileSync(BEAT, ''); rmSync(PORT, { force: true });
  const keeper = Bun.spawn([process.execPath, import.meta.dir + '/keeper.js'], { stdio: ['ignore', 'ignore', 'ignore'], detached: true, env: { ...process.env, WEB_READER_BIN: bin, WEB_READER_UA: UA, PULSE_SINK: 'agent_silence' } }); keeper.unref();
  while (Date.now() < by && !ep && keeper.exitCode === null) { await Bun.sleep(25); if (existsSync(PORT)) ep = await endpoint(); }
  if (ep) return { ep };
  // one that did not come up in time is not left behind
  await put_down(keeper.pid); return { error: Date.now() >= by ? 'Chrome did not start in time' : 'Chrome did not start' };
}
// the page as the browser shows it. wait: a selector that has to be there, 'ready' for a page that is done loading, or a number of ms.
// scroll: how many screens to go down for what loads late. forced: the caller chose the browser, the page need not call for it
export async function browser(url, { limit = 25e3, resolve, lang, wait, scroll, forced } = {}) {
  const end = Date.now() + limit, left = most => Math.max(1, Math.min(most, end - Date.now())), needs = why => (forced ? 'could not be opened in the browser: ' : 'needs JavaScript and ') + why, none = why => ({ status: 0, error: needs(why), body: '', via: 'none' }); let ep = await endpoint();
  // two pages at once share one start
  if (!ep) { const s = await (starting ||= launch(left(8000)).finally(() => { starting = null; })); if (s.error) return none(s.error); ep = s.ep; }
  writeFileSync(BEAT, '');
  const g = await gate(url, { resolve }), blocked = new Set(), ws = new WebSocket(ep), pending = new Map(), said = new Map(); let id = 0, session, target, status = 200, open = 0, wall = false, gone = null, bytes = 0;
  // nothing waits past the end of the visit
  const say = (method, params = {}, to = session, most = 1e9) => new Promise(ok => { const n = ++id, t = setTimeout(() => { pending.delete(n); ok({ errorText: 'timed out' }); }, left(most) + 500); pending.set(n, v => { clearTimeout(t); ok(v); }); ws.send(JSON.stringify({ id: n, method, params, ...(to ? { sessionId: to } : {}) })); });
  try { await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Error()); setTimeout(no, left(3000)); }); } catch { g.close(); return none('Chrome did not answer'); }
  ws.onmessage = m => { const d = JSON.parse(m.data), p = d.params;
    if (d.id) { pending.get(d.id)?.(d.result || { errorText: d.error?.message || 'failed' }); pending.delete(d.id); return; }
    if (!session || d.sessionId !== session) return;
    if (d.method === 'Fetch.requestPaused') {
      const kind = p.resourceType, main = kind === 'Document' && p.frameId === target, to = (() => { try { return new URL(p.request.url); } catch { return null; } })();
      const own = !to || !/^https?:$/.test(to.protocol) || within(url, to), sends = kind === 'Document' && p.request.method !== 'GET';
      if (!own) { blocked.add(to.hostname); if (main) gone ||= to; }
      // a form that a script sends off on its own is sent nowhere
      if (!own || sends || /^(?:Image|Media|Font)$/.test(kind)) say('Fetch.failRequest', { requestId: p.requestId, errorReason: 'BlockedByClient' }); else say('Fetch.continueRequest', { requestId: p.requestId });
    }
    if (d.method === 'Network.requestWillBeSent' && !p.redirectResponse) open++;
    if (d.method === 'Network.loadingFinished' || d.method === 'Network.loadingFailed') { open--; bytes += p.encodedDataLength || 0; }
    if (d.method === 'Network.responseReceived' && p.type === 'Document') { if (p.frameId !== target) said.set(p.frameId, p.response.status); else { status = p.response.status; wall = Object.entries(p.response.headers || {}).some(([k, v]) => /^cf-mitigated$/i.test(k) && v === 'challenge'); } } };
  // the boundary holds twice: each request is checked before it is sent, and every visit gets its own empty profile whose
  // only way out is the gate, which also stops workers, sockets and preconnects. chrome lets loopback pass a proxy unless told not to
  const { browserContextId } = await say('Target.createBrowserContext', { proxyServer: g.address, proxyBypassList: '<-loopback>', disposeOnDetach: true });
  if (browserContextId) await say('Browser.setDownloadBehavior', { behavior: 'deny', browserContextId }, null);
  target = (await say('Target.createTarget', { url: 'about:blank', browserContextId })).targetId;
  session = (await say('Target.attachToTarget', { targetId: target, flatten: true })).sessionId;
  const done = async page => { await say('Target.closeTarget', { targetId: target }, null, 1500); await say('Target.disposeBrowserContext', { browserContextId }, null, 1500); ws.close(); g.close(); writeFileSync(BEAT, ''); return page; };
  if (!browserContextId || !session) return done(none('Chrome did not answer'));
  await Promise.all([say('Page.enable'), say('DOM.enable'), say('Network.enable'), say('Network.setUserAgentOverride', { userAgent: UA, acceptLanguage: lang || LANG }), ...(lang ? [say('Emulation.setLocaleOverride', { locale: lang.split(/[,;]/)[0].trim().replace('-', '_') })] : []), say('Network.setBypassServiceWorker', { bypass: true }), say('Fetch.enable', { patterns: [{ urlPattern: '*', requestStage: 'Request' }] })]);
  const nav = await say('Page.navigate', { url }, session, limit > 25e3 ? limit : 12e3), quit = error => done({ status: 0, error, body: '', via: 'browser' });
  if (gone) return quit(away(gone, url));
  if (nav.errorText) return quit(g.trouble || (/ERR_ABORTED/.test(nav.errorText) && forced ? 'is a file to download, not a page the browser shows. --browser auto reads it if it can' : nav.errorText.replace('net::', '')));
  const ask = async (expression, most = 2000, contextId) => { const r = await say('Runtime.evaluate', { expression, returnByValue: true, ...(contextId ? { contextId } : {}) }, session, most); return r.exceptionDetails ? undefined : r.result?.value; };
  // done when the visible text has stopped growing, or when nothing is loading any more and nothing changes
  const settle = async most => { let last = -1, still = 0; const by = Date.now() + left(most);
    while (Date.now() < by) {
      await Bun.sleep(70); const v = String(await ask(`document.readyState[0]+(document.body?(${SHOWN})().length:0)`) ?? ''), len = +v.slice(1);
      if (gone || g.full) return true;
      if (status >= 400 && v[0] !== 'l') return true; // a refusal is not waited out
      if (len === last && v[0] !== 'l') { still++; if ((len > 350 && still >= 3 && open <= 0) || (len > 350 && still >= 9) || (still >= 14 && open <= 0)) return true; } else still = 0;
      last = len; } return false; };
  let settled = await settle(9e3), unready = ''; const time = () => end - Date.now() > 700, secs = () => (Math.round((limit - Math.max(0, end - Date.now())) / 100) / 10) + ' s';
  const halt = () => gone || g.full || status >= 400;
  if (typeof wait === 'number' && !halt()) { const most = left(wait + 700) - 700; await Bun.sleep(Math.max(0, most)); if (most < wait - 50) unready = `the wait of ${wait / 1000} s was cut short after ${secs()}`; }
  else if (wait === 'ready' && !halt()) { let calm = 0; while (time() && calm < 8 && !halt()) { await Bun.sleep(70); calm = open <= 0 && await ask('document.readyState') === 'complete' ? calm + 1 : 0; } if (calm < 8 && !halt()) unready = `the page was still loading after ${secs()}`; }
  // scroll before the selector is looked for: it may only come into being further down
  let scrolled = 0, bottom = true; const down = async () => { const v = await ask(SCROLL, 2000); await Bun.sleep(120); for (let n = 0; n < 25 && open > 0 && time(); n++) await Bun.sleep(80); return v; };
  if (scroll && !halt()) { bottom = false; let same = 0, high = -1; while (scrolled < scroll && time() && !halt()) { const v = await down(); if (!v) break; scrolled++; if (v.end && v.high === high) { if (++same > 1) { bottom = true; break; } } else same = 0; high = v.high; } if (!bottom && !halt()) { const v = await ask(SCROLL, 2000); bottom = !!v?.end && v.high === high; } }
  if (typeof wait === 'string' && wait !== 'ready' && !halt()) { const q = `(${SHOWN})(${JSON.stringify(wait)})`; let v; while ((v = await ask(q)) === false && time() && !halt()) await Bun.sleep(90); if (v === undefined) unready = `the browser does not take “${wait.slice(0, 80)}” as a selector`; else if (!v && !halt()) unready = `nothing that matches “${wait.slice(0, 80)}” came up within ${secs()}`; else if (v) settled = await settle(1500) || settled; }
  if (gone) return quit(away(gone, url)); if (g.full) return done({ status, via: 'browser', ...big(90e6) });
  const got = await whole(target); if (!got) return quit('timed out'); if (got.html === null) return done({ status, via: 'browser', ...big(MOST.page) });
  return done({ status, type: 'html', body: got.html, via: 'browser', url: got.at, bytes, ...(wall ? { wall } : {}), ...(blocked.size ? { blocked: [...blocked].slice(0, 8) } : {}), ...(unready ? { unready } : {}), ...(scroll ? { scrolled, ...(bottom ? {} : { beyond: true }) } : {}), ...(got.frames ? { frames: got.frames } : {}), ...(got.unread.length ? { unread_frames: got.unread.slice(0, 6) } : {}), ...(got.closed ? { closed: got.closed } : {}) });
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
