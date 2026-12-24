// gets a page: the saved copy, a plain request, or a visit with the installed Chrome for pages that are built by script.
// a refusal is final: nothing in this file asks again in another way. and nothing leaves the page's own site: a redirect or
// a script that points elsewhere is reported, not followed, so no other site learns which page is being read.
import { scansOf } from './pdf.js';
import { isZip, officeText } from './office.js';
import { mkdirSync, existsSync, readFileSync, writeFileSync, renameSync, statSync, rmSync } from 'fs';
import { HOME } from './words.js';
import { gate } from './gate.js';
import { siteOf, within } from './site.js';
export { siteOf };
// the one name this reader goes by, in plain requests and in the browser
const UA = 'Mozilla/5.0 (compatible; web-reader/0.1; local reading tool)', KEEP = 15 * 60e3;
mkdirSync(HOME + '/pages', { recursive: true });
const key = u => HOME + '/pages/' + Bun.hash(u).toString(36);
// hosts whose pages came back fine but empty until their script ran. an older sites.json also listed refusals, so it is not read.
const SITES = HOME + '/shells.json';
export const sites = () => { try { return JSON.parse(readFileSync(SITES, 'utf8')); } catch { return {}; } };
export const learn = (host, how) => { const s = sites(); if (s[host] !== how) { s[host] = how; writeFileSync(SITES, JSON.stringify(s)); } };
// a passage id belongs to one copy: whoever names it gets that copy, however old it is (any)
export function saved(url, { any } = {}) { const f = key(url); if (!existsSync(f)) return null; const at = statSync(f).mtimeMs; if (!any && Date.now() - at > KEEP) return null; const raw = readFileSync(f, 'utf8'), i = raw.indexOf('\n'); try { return { at: Math.round(at), ...JSON.parse(raw.slice(0, i)), body: raw.slice(i + 1), saved: true }; } catch { return null; } }
export function save(url, p) { const { body, ...head } = p; const f = key(url), t = `${f}.${process.pid}.${Math.random().toString(36).slice(2, 8)}`; writeFileSync(t, JSON.stringify(head) + '\n' + body); renameSync(t, f); }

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
export async function plain(url, { limit = 10e3, resolve, cookie } = {}) {
  // passing: the trouble is here or on the way, and the site has refused nothing
  const fail = (error, status = 0, passing) => ({ status, error, body: '', via: 'request', ...(passing ? { passing } : {}) }), till = AbortSignal.timeout(limit), headers = { 'user-agent': UA, accept: 'text/html,application/xhtml+xml,application/pdf;q=0.9,*/*;q=0.8', 'accept-language': 'en,cs;q=0.8' };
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

const PORT = HOME + '/chrome/DevToolsActivePort', BEAT = HOME + '/chrome.used';
async function endpoint() {
  try { const [port, path] = readFileSync(PORT, 'utf8').split('\n'); const r = await fetch(`http://127.0.0.1:${port}/json/version`, { signal: AbortSignal.timeout(500) }); if (r.ok) return `ws://127.0.0.1:${port}${path}`; } catch {}
  return null;
}
const CHROMES = [process.env.WEB_READER_CHROME, 'google-chrome-stable', 'google-chrome', 'chromium', 'chromium-browser', 'chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
export const chrome = () => { for (const c of CHROMES) { const p = c && (c.includes('/') ? existsSync(c) && c : Bun.which(c)); if (p) return p; } return null; };
let starting = null;
async function launch(most) {
  const by = Date.now() + most, bin = chrome(); let ep = null; if (!bin) return { error: 'needs JavaScript and no Chrome or Chromium was found (WEB_READER_CHROME can name one)' };
  mkdirSync(HOME + '/chrome', { recursive: true }); writeFileSync(BEAT, ''); rmSync(PORT, { force: true });
  const keeper = Bun.spawn([process.execPath, import.meta.dir + '/keeper.js'], { stdio: ['ignore', 'ignore', 'ignore'], detached: true, env: { ...process.env, WEB_READER_BIN: bin, WEB_READER_UA: UA, PULSE_SINK: 'agent_silence' } }); keeper.unref();
  while (Date.now() < by && !ep && keeper.exitCode === null) { await Bun.sleep(25); if (existsSync(PORT)) ep = await endpoint(); }
  return ep ? { ep } : { error: 'needs JavaScript and Chrome did not start' };
}
export async function browser(url, { limit = 25e3, resolve } = {}) {
  const end = Date.now() + limit, left = most => Math.max(1, Math.min(most, end - Date.now())); let ep = await endpoint();
  // two pages at once share one start
  if (!ep) { const s = await (starting ||= launch(left(8000)).finally(() => { starting = null; })); if (s.error) return { status: 0, error: s.error, body: '', via: 'none' }; ep = s.ep; }
  writeFileSync(BEAT, '');
  const g = await gate(url, { resolve }), blocked = new Set(), ws = new WebSocket(ep), wait = new Map(); let id = 0, session, target, status = 200, open = 0, wall = false, gone = null;
  // nothing waits past the end of the visit
  const say = (method, params = {}, to = session, most = 1e9) => new Promise(ok => { const n = ++id, t = setTimeout(() => { wait.delete(n); ok({ errorText: 'timed out' }); }, left(most) + 500); wait.set(n, v => { clearTimeout(t); ok(v); }); ws.send(JSON.stringify({ id: n, method, params, ...(to ? { sessionId: to } : {}) })); });
  try { await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Error()); setTimeout(no, left(3000)); }); } catch { g.close(); return { status: 0, error: 'needs JavaScript and Chrome did not answer', body: '', via: 'none' }; }
  ws.onmessage = m => { const d = JSON.parse(m.data), p = d.params;
    if (d.id) { wait.get(d.id)?.(d.result || {}); wait.delete(d.id); return; }
    if (!session || d.sessionId !== session) return;
    if (d.method === 'Fetch.requestPaused') {
      const kind = p.resourceType, main = kind === 'Document' && p.frameId === target, to = (() => { try { return new URL(p.request.url); } catch { return null; } })();
      const own = !to || !/^https?:$/.test(to.protocol) || within(url, to);
      if (!own) { blocked.add(to.hostname); if (main) gone ||= to; }
      if (!own || /^(?:Image|Media|Font)$/.test(kind)) say('Fetch.failRequest', { requestId: p.requestId, errorReason: 'BlockedByClient' }); else say('Fetch.continueRequest', { requestId: p.requestId });
    }
    if (d.method === 'Network.requestWillBeSent' && !p.redirectResponse) open++;
    if (d.method === 'Network.loadingFinished' || d.method === 'Network.loadingFailed') open--;
    if (d.method === 'Network.responseReceived' && p.type === 'Document' && p.frameId === target) { status = p.response.status; wall = Object.entries(p.response.headers || {}).some(([k, v]) => /^cf-mitigated$/i.test(k) && v === 'challenge'); } };
  // the boundary holds twice: each request is checked before it is sent, and every visit gets its own empty profile whose
  // only way out is the gate, which also stops workers, sockets and preconnects. chrome lets loopback pass a proxy unless told not to
  const { browserContextId } = await say('Target.createBrowserContext', { proxyServer: g.address, proxyBypassList: '<-loopback>', disposeOnDetach: true });
  target = (await say('Target.createTarget', { url: 'about:blank', browserContextId })).targetId;
  session = (await say('Target.attachToTarget', { targetId: target, flatten: true })).sessionId;
  const done = async page => { await say('Target.closeTarget', { targetId: target }, null); await say('Target.disposeBrowserContext', { browserContextId }, null); ws.close(); g.close(); writeFileSync(BEAT, ''); return page; };
  if (!browserContextId || !session) return done({ status: 0, error: 'needs JavaScript and Chrome did not answer', body: '', via: 'none' });
  await Promise.all([say('Page.enable'), say('Network.enable'), say('Network.setUserAgentOverride', { userAgent: UA, acceptLanguage: 'en,cs;q=0.8' }), say('Network.setBypassServiceWorker', { bypass: true }), say('Fetch.enable', { patterns: [{ urlPattern: '*', requestStage: 'Request' }] })]);
  const nav = await say('Page.navigate', { url }, session, 12e3), quit = error => done({ status: 0, error, body: '', via: 'browser' });
  if (gone) return quit(away(gone, url));
  if (nav.errorText) return quit(g.trouble || nav.errorText.replace('net::', ''));
  // done when the visible text has stopped growing, or when nothing is loading any more and nothing changes
  let last = -1, still = 0; const by = Date.now() + left(9e3);
  while (Date.now() < by) {
    await Bun.sleep(70);
    const r = await say('Runtime.evaluate', { expression: 'document.readyState[0]+(document.body?document.body.innerText.length:0)', returnByValue: true }, session, 2000);
    const v = String(r.result?.value ?? ''), len = +v.slice(1);
    if (gone || g.full) break;
    if (status >= 400 && v[0] !== 'l') break; // a refusal is not waited out
    if (len === last && v[0] !== 'l') { still++; if ((len > 350 && still >= 3 && open <= 0) || (len > 350 && still >= 9) || (still >= 14 && open <= 0)) break; } else still = 0;
    last = len;
  }
  if (gone) return quit(away(gone, url)); if (g.full) return done({ status, via: 'browser', ...big(90e6) });
  const got = await say('Runtime.evaluate', { expression: `(h=>JSON.stringify([location.href,h.length>${MOST.page}?null:h]))(document.documentElement.outerHTML)`, returnByValue: true }, session, 4000);
  if (!got.result?.value) return quit('timed out'); const [at, body] = JSON.parse(got.result.value); if (body === null) return done({ status, via: 'browser', ...big(MOST.page) });
  return done({ status, type: 'html', body, via: 'browser', url: at, ...(wall ? { wall } : {}), ...(blocked.size ? { blocked: [...blocked].slice(0, 8) } : {}) });
}
export const stop = async () => { const ep = await endpoint(); if (!ep) return false; const ws = new WebSocket(ep); await new Promise(ok => { ws.onopen = () => { ws.send('{"id":1,"method":"Browser.close"}'); }; ws.onclose = ok; ws.onerror = ok; setTimeout(ok, 1500); }); return true; };
