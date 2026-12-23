// gets a page the cheapest way that works: saved copy, plain request, then a normal headless Chrome visit.
import { mkdirSync, existsSync, readFileSync, writeFileSync, statSync, rmSync } from 'fs';
import { HOME } from './words.js';
const UA = 'Mozilla/5.0 (compatible; web-reader/0.1; local reading tool)', KEEP = 15 * 60e3;
mkdirSync(HOME + '/pages', { recursive: true });
const key = u => HOME + '/pages/' + Bun.hash(u).toString(36);
const SITES = HOME + '/sites.json';
export const sites = () => { try { return JSON.parse(readFileSync(SITES, 'utf8')); } catch { return {}; } };
export const learn = (host, how) => { const s = sites(); if (s[host] !== how) { s[host] = how; writeFileSync(SITES, JSON.stringify(s)); } };
export function saved(url) { const f = key(url); if (!existsSync(f) || Date.now() - statSync(f).mtimeMs > KEEP) return null; const raw = readFileSync(f, 'utf8'), i = raw.indexOf('\n'); return { ...JSON.parse(raw.slice(0, i)), body: raw.slice(i + 1), saved: true }; }
export function save(url, p) { const { body, ...head } = p; writeFileSync(key(url), JSON.stringify(head) + '\n' + body); }

// older czech sites still send windows-1250
async function textOf(r, type) {
  const b = new Uint8Array(await r.arrayBuffer()), cs = /charset=["']?([\w-]+)/i.exec(type)?.[1] || /<meta[^>]+charset=["']?([\w-]+)/i.exec(new TextDecoder('latin1').decode(b.subarray(0, 2048)))?.[1] || 'utf-8';
  try { return new TextDecoder(cs).decode(b); } catch { const c = Bun.spawnSync(['iconv', '-c', '-f', cs, '-t', 'utf-8'], { stdin: b }); return c.success ? c.stdout.toString() : new TextDecoder().decode(b); }
}

export async function plain(url) {
  let r; try { r = await fetch(url, { headers: { 'user-agent': UA, accept: 'text/html,application/xhtml+xml,application/pdf;q=0.9,*/*;q=0.8', 'accept-language': 'en,cs;q=0.8' }, signal: AbortSignal.timeout(10e3) }); }
  catch (e) { return { status: 0, error: e.name === 'TimeoutError' ? 'timed out' : String(e.code || e.message), body: '' }; }
  const type = r.headers.get('content-type') || '';
  if (/pdf/.test(type) || /\.pdf($|\?)/.test(url) && /octet/.test(type)) {
    const p = Bun.spawn(['pdftotext', '-enc', 'UTF-8', '-', '-'], { stdin: r.body, stdout: 'pipe', stderr: 'ignore' });
    return { status: r.status, type: 'pdf', body: await new Response(p.stdout).text(), via: 'request' };
  }
  if (type && !/html|xml|text|json/.test(type)) return { status: r.status, error: 'not a readable page (' + type.split(';')[0] + ')', body: '' };
  return { status: r.status, type: /html|xml/.test(type) ? 'html' : 'text', body: await textOf(r, type), via: 'request', url: r.url };
}

const PORT = HOME + '/chrome/DevToolsActivePort', BEAT = HOME + '/chrome.used';
async function endpoint() {
  try { const [port, path] = readFileSync(PORT, 'utf8').split('\n'); const r = await fetch(`http://127.0.0.1:${port}/json/version`, { signal: AbortSignal.timeout(500) }); if (r.ok) return `ws://127.0.0.1:${port}${path}`; } catch {}
  return null;
}
export async function browser(url) {
  writeFileSync(BEAT, '');
  let ep = await endpoint();
  if (!ep) {
    rmSync(PORT, { force: true });
    Bun.spawn([process.execPath, import.meta.dir + '/keeper.js'], { stdio: ['ignore', 'ignore', 'ignore'], detached: true, env: { ...process.env, PULSE_SINK: 'agent_silence' } }).unref();
    for (let i = 0; i < 200 && !ep; i++) { await Bun.sleep(25); if (existsSync(PORT)) ep = await endpoint(); }
    if (!ep) return { status: 0, error: 'Chrome did not start', body: '' };
  }
  const ws = new WebSocket(ep), wait = new Map(); let id = 0, session, status = 200;
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Error('Chrome connection failed')); });
  ws.onmessage = m => { const d = JSON.parse(m.data);
    if (d.id) { wait.get(d.id)?.(d.result || {}); wait.delete(d.id); }
    if (d.method === 'Network.responseReceived' && d.params.type === 'Document' && d.params.frameId === target) status = d.params.response.status; };
  const send = (method, params = {}) => new Promise(ok => { const n = ++id; wait.set(n, ok); ws.send(JSON.stringify({ id: n, method, params, ...(session ? { sessionId: session } : {}) })); });
  const { targetId: target } = await send('Target.createTarget', { url: 'about:blank' });
  session = (await send('Target.attachToTarget', { targetId: target, flatten: true })).sessionId;
  await Promise.all([send('Page.enable'), send('Network.enable'), send('Network.setBlockedURLs', { urls: ['*.png', '*.jpg', '*.jpeg', '*.webp', '*.gif', '*.woff2', '*.woff', '*.mp4', '*.webm'] })]);
  const nav = await send('Page.navigate', { url });
  // done when the visible text has stopped growing
  let last = -1, still = 0, body = '', end = Date.now() + 9e3;
  while (!nav.errorText && Date.now() < end) {
    await Bun.sleep(70);
    const r = await send('Runtime.evaluate', { expression: 'document.readyState[0]+(document.body?document.body.innerText.length:0)', returnByValue: true });
    const v = String(r.result?.value ?? ''), len = +v.slice(1);
    if (len > (status >= 400 ? 20 : 350) && len === last && v[0] !== 'l') { if (++still >= (status >= 400 ? 20 : 3)) break; } else still = 0;
    last = len;
  }
  if (nav.errorText) { ws.send(JSON.stringify({ id: ++id, method: 'Target.closeTarget', params: { targetId: target } })); return { status: 0, error: nav.errorText.replace('net::', ''), body: '', via: 'browser' }; }
  body = (await send('Runtime.evaluate', { expression: 'document.documentElement.outerHTML', returnByValue: true })).result?.value || '';
  session = undefined; await send('Target.closeTarget', { targetId: target }); ws.close(); writeFileSync(BEAT, '');
  return { status, type: 'html', body, via: 'browser' };
}
export const stop = async () => { const ep = await endpoint(); if (!ep) return false; const ws = new WebSocket(ep); await new Promise(ok => { ws.onopen = () => { ws.send('{"id":1,"method":"Browser.close"}'); }; ws.onclose = ok; ws.onerror = ok; setTimeout(ok, 1500); }); return true; };
