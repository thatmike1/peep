// gets a page: the saved copy, a plain request, or a visit with the installed Chrome for pages that are built by script.
// a refusal is final: nothing in this file asks again in another way. and nothing leaves the page's own site: a redirect or
// a script that points elsewhere is reported, not followed, so no other site learns which page is being read.
import { mkdirSync, existsSync, readFileSync, writeFileSync, statSync, rmSync } from 'fs';
import { HOME } from './words.js';
// the one name this reader goes by, in plain requests and in the browser
const UA = 'Mozilla/5.0 (compatible; web-reader/0.1; local reading tool)', KEEP = 15 * 60e3;
mkdirSync(HOME + '/pages', { recursive: true });
const key = u => HOME + '/pages/' + Bun.hash(u).toString(36);
// hosts whose pages came back fine but empty until their script ran. an older sites.json also listed refusals, so it is not read.
const SITES = HOME + '/shells.json';
export const sites = () => { try { return JSON.parse(readFileSync(SITES, 'utf8')); } catch { return {}; } };
export const learn = (host, how) => { const s = sites(); if (s[host] !== how) { s[host] = how; writeFileSync(SITES, JSON.stringify(s)); } };
export function saved(url) { const f = key(url); if (!existsSync(f) || Date.now() - statSync(f).mtimeMs > KEEP) return null; const raw = readFileSync(f, 'utf8'), i = raw.indexOf('\n'); return { ...JSON.parse(raw.slice(0, i)), body: raw.slice(i + 1), saved: true }; }
export function save(url, p) { const { body, ...head } = p; writeFileSync(key(url), JSON.stringify(head) + '\n' + body); }

// older czech sites still send windows-1250
async function textOf(r, type) {
  const b = new Uint8Array(await r.arrayBuffer()), cs = /charset=["']?([\w-]+)/i.exec(type)?.[1] || /<meta[^>]+charset=["']?([\w-]+)/i.exec(new TextDecoder('latin1').decode(b.subarray(0, 2048)))?.[1] || 'utf-8';
  try { return new TextDecoder(cs).decode(b); } catch { if (!Bun.which('iconv')) return new TextDecoder('windows-1252').decode(b); const c = Bun.spawnSync(['iconv', '-c', '-f', cs, '-t', 'utf-8'], { stdin: b }); return c.success ? c.stdout.toString() : new TextDecoder().decode(b); }
}

// the part of a host name one owner holds: docs.example.co.uk and static.example.co.uk are both example.co.uk.
// a short list stands in for the public suffix list; hosts where strangers rent a name count name by name.
const RENTED = /(?:^|\.)(?:github\.io|gitlab\.io|vercel\.app|netlify\.app|pages\.dev|workers\.dev|herokuapp\.com|web\.app|firebaseapp\.com|blogspot\.\w+|azurewebsites\.net|azureedge\.net|windows\.net|cloudfront\.net|amazonaws\.com|appspot\.com|run\.app|googleusercontent\.com|fly\.dev|onrender\.com|surge\.sh|myshopify\.com|wordpress\.com|tumblr\.com|wixsite\.com|weebly\.com|substack\.com|readthedocs\.io|notion\.site|webflow\.io|ngrok(?:-free)?\.\w+|trycloudflare\.com|deno\.dev|replit\.app|glitch\.me|neocities\.org)$/;
export function siteOf(address) {
  const u = new URL(address), host = u.hostname.toLowerCase().replace(/\.$/, '');
  if (/^[\d.]+$|:|^localhost$/.test(host) || !host.includes('.')) return u.host;
  if (RENTED.test(host)) return host;
  const l = host.split('.'), n = l.at(-1).length === 2 && /^(?:co|com|org|net|gov|gob|gouv|ac|edu|or|ne|go|mil|nhs|police|sch|asn|id|gen|govt|ltd|plc|me)$/.test(l.at(-2)) ? 3 : 2;
  return l.slice(-n).join('.');
}
const away = to => `sends the reader on to another site, ${to.origin}${to.pathname}, and is not followed there`;

export async function plain(url) {
  const till = AbortSignal.timeout(10e3), headers = { 'user-agent': UA, accept: 'text/html,application/xhtml+xml,application/pdf;q=0.9,*/*;q=0.8', 'accept-language': 'en,cs;q=0.8' }; let r, at = url;
  try {
    for (let hop = 0; ; hop++) {
      r = await fetch(at, { headers, signal: till, redirect: 'manual' });
      const to = r.status >= 300 && r.status < 400 && r.headers.get('location'); if (!to) break;
      const next = new URL(to, at); if (hop > 9) return { status: r.status, error: 'keeps redirecting', body: '' };
      if (!/^https?:$/.test(next.protocol) || siteOf(next) !== siteOf(at)) return { status: r.status, error: away(next), body: '', via: 'request' };
      next.hash = ''; at = next.href;
    }
  } catch (e) { return { status: 0, error: e.name === 'TimeoutError' ? 'timed out' : String(e.code || e.message), body: '' }; }
  const type = r.headers.get('content-type') || '', wall = r.headers.get('cf-mitigated') === 'challenge' || /challenge|captcha/.test(r.headers.get('x-amzn-waf-action') || '');
  if (+r.headers.get('content-length') > 60e6) return { status: r.status, error: 'is too big to read (over 60 MB)', body: '' };
  if (/pdf/.test(type) || /\.pdf($|\?)/.test(url) && /octet/.test(type)) {
    if (!Bun.which('pdftotext')) return { status: r.status, error: 'is a PDF and pdftotext is not installed (package poppler or poppler-utils)', body: '' };
    const p = Bun.spawn(['pdftotext', '-enc', 'UTF-8', '-', '-'], { stdin: r.body, stdout: 'pipe', stderr: 'ignore' });
    return { status: r.status, type: 'pdf', body: await new Response(p.stdout).text(), via: 'request', url: at };
  }
  if (type && !/html|xml|text|json/.test(type)) return { status: r.status, error: 'is not a readable page (' + type.split(';')[0] + ')', body: '' };
  return { status: r.status, type: /html|xml/.test(type) ? 'html' : 'text', body: await textOf(r, type), via: 'request', url: at, ...(wall ? { wall } : {}) };
}

const PORT = HOME + '/chrome/DevToolsActivePort', BEAT = HOME + '/chrome.used';
async function endpoint() {
  try { const [port, path] = readFileSync(PORT, 'utf8').split('\n'); const r = await fetch(`http://127.0.0.1:${port}/json/version`, { signal: AbortSignal.timeout(500) }); if (r.ok) return `ws://127.0.0.1:${port}${path}`; } catch {}
  return null;
}
const CHROMES = [process.env.WEB_READER_CHROME, 'google-chrome-stable', 'google-chrome', 'chromium', 'chromium-browser', 'chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
const chrome = () => { for (const c of CHROMES) { const p = c && (c.includes('/') ? existsSync(c) && c : Bun.which(c)); if (p) return p; } return null; };
export async function browser(url) {
  let ep = await endpoint();
  if (!ep) {
    const bin = chrome(); if (!bin) return { status: 0, error: 'needs JavaScript and no Chrome or Chromium was found (WEB_READER_CHROME can name one)', body: '', via: 'none' };
    mkdirSync(HOME + '/chrome', { recursive: true }); writeFileSync(BEAT, ''); rmSync(PORT, { force: true });
    const keeper = Bun.spawn([process.execPath, import.meta.dir + '/keeper.js'], { stdio: ['ignore', 'ignore', 'ignore'], detached: true, env: { ...process.env, WEB_READER_BIN: bin, WEB_READER_UA: UA, PULSE_SINK: 'agent_silence' } }); keeper.unref();
    for (let i = 0; i < 320 && !ep && keeper.exitCode === null; i++) { await Bun.sleep(25); if (existsSync(PORT)) ep = await endpoint(); }
    if (!ep) return { status: 0, error: 'needs JavaScript and Chrome did not start', body: '', via: 'none' };
  }
  writeFileSync(BEAT, '');
  const home = siteOf(url), blocked = new Set(), ws = new WebSocket(ep), wait = new Map(); let id = 0, session, target, status = 200, open = 0, wall = false, gone = null;
  const say = (method, params = {}, to = session) => new Promise(ok => { const n = ++id; wait.set(n, ok); ws.send(JSON.stringify({ id: n, method, params, ...(to ? { sessionId: to } : {}) })); });
  try { await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Error()); setTimeout(no, 3000); }); } catch { return { status: 0, error: 'needs JavaScript and Chrome did not answer', body: '', via: 'none' }; }
  ws.onmessage = m => { const d = JSON.parse(m.data), p = d.params;
    if (d.id) { wait.get(d.id)?.(d.result || {}); wait.delete(d.id); return; }
    if (!session || d.sessionId !== session) return;
    if (d.method === 'Fetch.requestPaused') {
      const kind = p.resourceType, main = kind === 'Document' && p.frameId === target, to = (() => { try { return new URL(p.request.url); } catch { return null; } })();
      const own = !to || !/^https?:$/.test(to.protocol) || siteOf(to) === home;
      if (!own) { blocked.add(to.hostname); if (main) gone ||= to; }
      if (!own || /^(?:Image|Media|Font)$/.test(kind)) say('Fetch.failRequest', { requestId: p.requestId, errorReason: 'BlockedByClient' }); else say('Fetch.continueRequest', { requestId: p.requestId });
    }
    if (d.method === 'Network.requestWillBeSent' && !p.redirectResponse) open++;
    if (d.method === 'Network.loadingFinished' || d.method === 'Network.loadingFailed') open--;
    if (d.method === 'Network.responseReceived' && p.type === 'Document' && p.frameId === target) { status = p.response.status; wall = Object.entries(p.response.headers || {}).some(([k, v]) => /^cf-mitigated$/i.test(k) && v === 'challenge'); } };
  // the boundary holds twice. every visit gets its own empty profile whose traffic runs into a dead proxy unless it is for this
  // site, which also stops workers, sockets and preconnects; and each request is checked before it is sent
  const only = home.includes(':') || !home.includes('.') || /^[\d.]+$/.test(home) ? new URL(url).hostname : `${home},*.${home}`; // chrome lets loopback pass a proxy unless told not to
  const { browserContextId } = await say('Target.createBrowserContext', { proxyServer: 'http://127.0.0.1:9', proxyBypassList: '<-loopback>,' + only, disposeOnDetach: true });
  target = (await say('Target.createTarget', { url: 'about:blank', browserContextId })).targetId;
  session = (await say('Target.attachToTarget', { targetId: target, flatten: true })).sessionId;
  const done = async page => { await say('Target.closeTarget', { targetId: target }, null); await say('Target.disposeBrowserContext', { browserContextId }, null); ws.close(); writeFileSync(BEAT, ''); return page; };
  await Promise.all([say('Page.enable'), say('Network.enable'), say('Network.setUserAgentOverride', { userAgent: UA, acceptLanguage: 'en,cs;q=0.8' }), say('Network.setBypassServiceWorker', { bypass: true }), say('Fetch.enable', { patterns: [{ urlPattern: '*', requestStage: 'Request' }] })]);
  const nav = await Promise.race([say('Page.navigate', { url }), Bun.sleep(12e3).then(() => ({ errorText: 'timed out' }))]);
  if (gone) return done({ status: 0, error: away(gone), body: '', via: 'browser' });
  if (nav.errorText) return done({ status: 0, error: nav.errorText.replace('net::', ''), body: '', via: 'browser' });
  // done when the visible text has stopped growing, or when nothing is loading any more and nothing changes
  let last = -1, still = 0; const end = Date.now() + 9e3;
  while (Date.now() < end) {
    await Bun.sleep(70);
    const r = await Promise.race([say('Runtime.evaluate', { expression: 'document.readyState[0]+(document.body?document.body.innerText.length:0)', returnByValue: true }), Bun.sleep(2000).then(() => ({}))]);
    const v = String(r.result?.value ?? ''), len = +v.slice(1);
    if (gone) break;
    if (status >= 400 && v[0] !== 'l') break; // a refusal is not waited out
    if (len === last && v[0] !== 'l') { still++; if ((len > 350 && still >= 3 && open <= 0) || (len > 350 && still >= 9) || (still >= 14 && open <= 0)) break; } else still = 0;
    last = len;
  }
  if (gone) return done({ status: 0, error: away(gone), body: '', via: 'browser' });
  const got = await Promise.race([say('Runtime.evaluate', { expression: 'JSON.stringify([location.href,document.documentElement.outerHTML])', returnByValue: true }), Bun.sleep(3000).then(() => ({}))]);
  const [at, body] = JSON.parse(got.result?.value || '["",""]');
  return done({ status, type: 'html', body, via: 'browser', url: at, ...(wall ? { wall } : {}), ...(blocked.size ? { blocked: [...blocked].slice(0, 8) } : {}) });
}
export const stop = async () => { const ep = await endpoint(); if (!ep) return false; const ws = new WebSocket(ep); await new Promise(ok => { ws.onopen = () => { ws.send('{"id":1,"method":"Browser.close"}'); }; ws.onclose = ok; ws.onerror = ok; setTimeout(ok, 1500); }); return true; };
