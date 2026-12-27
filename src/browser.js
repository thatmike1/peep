// a visit with the installed Chrome, for pages that are built by script. the browser itself has no way out: its proxy is a wall that refuses
// everything (gate.js), and every request of the page is paused here first. what the reader would ask for by itself it asks for, with a GET of
// its own (wire.js), and hands the reply in. what sends something, what says that it acts, and what comes past the pausing stays here. so
// a way of sending that nobody thought of ends at the wall, and is no hole
import { existsSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'fs';
import { HOME } from './words.js';
import { hold } from './hold.js';
import { wall } from './gate.js';
import { within, bare } from './site.js';
import { acts } from './acts.js';
import { keyed } from './tell.js';
import { SHOWN, SCROLL, INSIDE, plainly, SOON, SOON_THERE, together, TIMERS, ROWS, LISTS, PANELS } from './inside.js';
import { FLAGS } from './name.js';
import { UA, LANG, MOST, big, DENIED, NAY, OVERRIDE, wire, headOf, replyOf } from './wire.js';
import { declines, declined, misled, acting, mayHoldText, ledger, placeOf, doubled, unfit, unsent } from './safe.js';
import { save, barred, resting, wide, askedToWait, deed, away, unsure, groundless, heldBack } from './get.js';

// no proxy but a dead one and no names for anything Chrome wants for itself: a visit gets its own wall. the switch for calls was renamed, and an
// unknown one is passed over without a word, so both stand here. hiding a local address behind a made-up name would announce that name in the
// network. with these switches a call finds no address at all, so there is none to hide
const SWITCHES = ['--headless=new', '--webrtc-ip-handling-policy=disable_non_proxied_udp', '--force-webrtc-ip-handling-policy=disable_non_proxied_udp', '--disable-quic', '--proxy-server=http://127.0.0.1:1', '--proxy-bypass-list=<-loopback>', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1', '--password-store=basic', '--use-mock-keychain', '--mute-audio', '--remote-debugging-port=0', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-sync', '--disable-background-networking', '--disable-component-update', '--disable-domain-reliability', '--disable-client-side-phishing-detection', '--disable-breakpad', '--no-pings', '--dns-prefetch-disable', '--disable-features=OptimizationHints,MediaRouter,Translate,AutofillServerCommunication,InterestFeedContentSuggestions,WebRtcHideLocalIpsWithMdns', '--disk-cache-size=50000000'];

// chrome puts the weights to a list of languages itself
// where the element whose inside begins at `from` ends
const closing = (h, tag, from) => { const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'gi'); re.lastIndex = from; let deep = 1; for (let m; (m = re.exec(h));) if (!(deep += m[1] ? -1 : /\/>$/.test(m[0]) ? 0 : 1)) return m.index; return h.length; };
// how much of a page one picture or one print holds
const TALL = 15000, PAGES = 100;
const tongues = l => l.split(',').map(x => x.split(';')[0].trim()).filter(Boolean).join(',');
const PLAIN = plainly(MOST.page), CLOSED = 'the browser on this machine was closed before all of this page was read', ENDED = 'was not read, the browser was closed meanwhile';
// what a browser was started with stands beside it. one that an older reader left running, with other switches or in the user's own folders, is
// not used
const KIND = HOME + '/chrome.kind', kind = () => Bun.hash([...SWITCHES, 'folders of its own', 'no way to other programs'].join('\n')).toString(36), ours = () => { try { return readFileSync(KIND, 'utf8') === kind(); } catch { return false; } };
const PORT = HOME + '/chrome/DevToolsActivePort', BEAT = HOME + '/chrome.used', PID = HOME + '/chrome.pid', SHUT = HOME + '/chrome.shut';
// the process that owns the browser, when it is really ours: a number alone may belong to somebody else by now, also to the keeper of another
// home. so it has to name this very profile. one that an older reader started names none
const PROFILE = '--user-data-dir=' + HOME + '/chrome';
const keeperPid = () => { try { const pid = +readFileSync(PID, 'utf8'); if (!pid) return 0; const said = (existsSync('/proc') ? readFileSync(`/proc/${pid}/cmdline`, 'utf8').replaceAll('\0', ' ') : Bun.spawnSync(['ps', '-ww', '-o', 'command=', '-p', String(pid)]).stdout.toString()).trim() + ' '; return /[/\\]keeper\.js /.test(said) && (said.includes(` ${PROFILE} `) || !said.includes(' --user-data-dir=')) ? pid : 0; } catch { return 0; } };
const alive = pid => { try { process.kill(pid, 0); return true; } catch { return false; } };
async function put_down(pid) { try { process.kill(pid, 'SIGTERM'); } catch { return; } for (let n = 0; n < 60 && alive(pid); n++) await Bun.sleep(50); }
// where our browser listens. the note of one that ended without cleaning up may name a port that somebody else's program has by now, so what
// answers there has to know the long name that stands in the note
async function endpoint(most = 500) {
  // the keeper has looked whether this very browser is cut off from the programs of the system. until it says so, there is none for anybody
  if (!ours() || !existsSync(SHUT)) return null;
  try { const [port, path] = readFileSync(PORT, 'utf8').split('\n'); const r = await fetch(`http://127.0.0.1:${port}/json/version`, { signal: AbortSignal.timeout(Math.max(1, most)) }); if (path && r.ok && (await r.json()).webSocketDebuggerUrl?.endsWith(path)) return `ws://127.0.0.1:${port}${path}`; } catch {}
  return null;
}
const CHROMES = [process.env.WEB_READER_CHROME, 'google-chrome-stable', 'google-chrome', 'chromium', 'chromium-browser', 'chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
export const chrome = () => { for (const c of CHROMES) { const p = c && (c.includes('/') ? existsSync(c) && c : Bun.which(c)); if (p) return p; } return null; };
// why it did not come up, as far as it said so itself
const OPEN = 'it could not be kept from opening other programs';
function because() {
  let t = ''; try { t = readFileSync(HOME + '/chrome.why', 'utf8'); } catch {} if (!t) return ''; if (t.startsWith(OPEN)) return `: ${OPEN}`;
  if (/running as root without/i.test(t)) return ': it does not run as root, and its sandbox stays on here. run the reader as an ordinary user'; if (/no usable sandbox|sandbox.{0,80}(?:not permitted|failed|denied)|clone\(\)|unprivileged user namespace/i.test(t)) return ': this system gives it no sandbox (user namespaces are off, in a container for example), and it is not run without one';
  if (/socket path too long|ProcessSingleton|profile appears to be in use/i.test(t)) return ': its profile folder is in use, or the path of the folder for temporary files is too long (TMPDIR)'; const lib = /error while loading shared libraries: ([^:\s]+)/i.exec(t)?.[1]; if (lib) return `: ${lib} is missing on this system`;
  const last = t.trim().split('\n').filter(l => /ERROR|FATAL|cannot|failed/i.test(l)).at(-1)?.replace(/^\[[^\]]*\]\s*/, '').replace(/\/[^\s:]+/g, '…').slice(0, 140); return last ? ': ' + last : '';
}
let starting = null;
const SLOW = 'Chrome did not start in time';
async function launch(most) {
  const by = Date.now() + most, bin = chrome(); let ep = null, free; if (!bin) return { error: 'no Chrome or Chromium was found (WEB_READER_CHROME can name one)' }; mkdirSync(HOME + '/chrome', { recursive: true, mode: 0o700 });
  // several programs may want it at the same moment, and two browsers cannot share a profile. one of them starts it, the others wait for that one.
  // whoever gets the turn after a start that failed tries it once itself
  while (!(free = hold(HOME + '/chrome.lock'))) { if (Date.now() >= by) return { error: SLOW }; await Bun.sleep(50); if ((ep = await endpoint())) return { ep }; }
  try {
    // it is our turn, so nobody else is starting one. one that is there and says nothing may be busy with what others read in it, or still be
    // coming up for somebody who has gone. it gets most of the time, because ending it would end their reads. after that it holds the profile for nothing
    const old = keeperPid(); while (!(ep = await endpoint(old ? Math.min(2000, by - Date.now()) : 500)) && old && ours() && alive(old) && Date.now() < by - most / 3) await Bun.sleep(50);
    if (ep) return { ep }; if (old) await put_down(old); if (Date.now() >= by) return { error: SLOW };
    writeFileSync(BEAT, ''); rmSync(PORT, { force: true }); writeFileSync(KIND, kind(), { mode: 0o600 });
    const keeper = Bun.spawn([process.execPath, ...FLAGS, import.meta.dir + '/keeper.js', ...SWITCHES, PROFILE], { stdio: ['ignore', 'ignore', 'ignore'], detached: true, env: { ...process.env, WEB_READER_BIN: bin, WEB_READER_UA: UA, PULSE_SINK: 'agent_silence' } }); keeper.unref();
    while (Date.now() < by && !ep && keeper.exitCode === null) { await Bun.sleep(25); if (existsSync(PORT)) ep = await endpoint(); }
    if (ep) return { ep };
    // one that did not come up in time is not left behind
    await put_down(keeper.pid); return { error: Date.now() >= by ? SLOW : 'Chrome did not start' + because() };
  } finally { free(); }
}
// what a header of the reply would make the browser do on its own, and what no longer holds once the body is unpacked
const STRIPPED = /^(?:content-encoding|content-length|transfer-encoding|connection|keep-alive|alt-svc|cross-origin-opener-policy|report-to|reporting-endpoints|nel|speculation-rules|attribution-reporting-.*|observe-browsing-topics|refresh-policy|clear-site-data)$/i;
// a page may lead to an address that is none of the web, and Chrome hands that to a program of the system: the first one after its start without a
// question. so every document comes with a rule of Chrome's own, which leaves it all it had but two things: it opens no other window, and nothing
// in it leads out of the browser, whatever the address is. frames in it are bound by it too. with such a rule Chrome shows no page that asks for a
// window group of its own (cross-origin-opener-policy, dropped above), and setting document.domain is an error, where it is passed over otherwise.
// the page itself is not bound by it. there every step is announced before it is taken, and one that leads out of the web is called off, in a world
// of scripts of its own that the page cannot get at
const BOUND = { name: 'content-security-policy', value: 'sandbox ' + ['downloads', 'forms', 'modals', 'orientation-lock', 'pointer-lock', 'presentation', 'same-origin', 'scripts', 'storage-access-by-user-activation'].map(x => 'allow-' + x).join(' ') };
const DOMAIN = "(()=>{const d=Object.getOwnPropertyDescriptor(Document.prototype,'domain');if(d)Object.defineProperty(Document.prototype,'domain',{...d,set(){}})})()";
const STAYS = "navigation.addEventListener('navigate',e=>{let p='';try{p=new URL(e.destination.url).protocol}catch{}if(!/^(?:https?|about|blob|data):$/.test(p))e.preventDefault()},true)";
// why a frame may go somewhere without anything being sent. a reason that is not among these is none
const STEPS = new Set(['initialFrameNavigation', 'scriptInitiated', 'anchorClick', 'metaTagRefresh', 'httpHeaderRefresh', 'reload']);
const web = (where, from) => { try { return /^https?:$/.test(new URL(where || '', from).protocol); } catch { return false; } };
// so many requests for one visit, and for one address of it. a page that asks for the same thing over and over is not kept busy
const ALL = 400, SAME = 12;
// a page that names no character set is read as western european by the browser. where its bytes are proper utf-8, it is told so. one
// that names another set keeps it
function lettered(headers, b) {
  const type = headers.find(h => /^content-type$/i.test(h.name)); if (type && (/charset\s*=/i.test(type.value) || !/html|text\/plain/i.test(type.value))) return headers;
  const named = /<meta[^>]+charset\s*=/i.test(b.subarray(0, 4096).toString('latin1')) || b[0] === 0xef && b[1] === 0xbb || b[0] === 0xff || b[0] === 0xfe; if (named || !b.some(x => x > 127)) return headers;
  try { new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return headers; } return [...headers.filter(h => h !== type), { name: 'content-type', value: (type?.value || 'text/html').replace(/;\s*$/, '') + '; charset=utf-8' }];
}
// the page as the browser shows it. wait: a selector that has to be there, 'ready' for a page that is done loading, or a number of ms.
// scroll: how many screens to go down for what loads late. forced: the caller chose the browser, the page need not call for it
// show: also the pictures of the page itself, for a picture of it. none from another site, none whose address may do something, not more
// than so many, and a redirect is judged like a first request
// shot: 'view', 'full' or 'pdf', a picture or a print of the page as it stands at the end
// first: the page object that plain() gave in this same read. the browser then goes on from that reply, and the address is asked for once
export async function browser(url, { limit = 25e3, resolve, lang, wait, scroll, forced, shot, show, signal, first } = {}) {
  const replay = replyOf(first, bare(url), lang); if (declines(url)) return declined(url); if (unfit(url)) return unsent(url);
  let end = Date.now() + limit; const left = most => Math.max(1, Math.min(most, end - Date.now())), needs = why => (forced ? 'could not be opened in the browser: ' : 'needs JavaScript and ') + why, none = why => ({ status: 0, error: needs(why), body: '', via: 'none' }); { const no = groundless(); if (no) return { ...none(''), error: no, passing: true }; } let ep = await endpoint();
  // two pages at once share one start
  if (!ep) { const s = await (starting ||= launch(left(8000)).finally(() => { starting = null; })); if (s.error) return none(s.error); ep = s.ep; }
  writeFileSync(BEAT, '');
  const closed = await wall(), net = await wire(url, { resolve, lang, left }), g = net.gate, ws = new WebSocket(ep), pending = new Map(); let id = 0, session, target, off = !!signal?.aborted, over = false;
  // blocked: other sites the page wanted something from. kept: what was held back of its own site. said: how a frame was answered
  const blocked = new Set(), kept = ledger(), said = new Map(), times = new Map(), streams = new Set(), kin = new Map(), moves = new Map(), passed = new Set(), quietly = new Set();
  let shut = false, status = 200, blockade = false, gone = null, stay = null, held = false, pictures = 0, fonts = 0, deeds = 0, count = 0, trouble = '', partly = false, begun = false;
  // open: requests that are not answered yet. asked: those of them that may bring text
  let open = 0, asked = 0; const no = new Map(), back = new Map(), live = new Map(); let hush = 0;
  const art = { seen: new Set(), loaded: 0, bytes: 0, outside: 0, deeds: 0, over: 0, broken: 0, refused: 0 }, calm = show ? resting(url) : null; let tired = false;
  // a no holds from the moment it comes in, for the rest of this very visit: the page's script that asks for the same address again, in
  // whatever way, gets the same number and the site is not asked. after "slow down", "not now" or a bot check that goes for the whole site.
  // what was on its way before the no came is no second try
  // the data and the scripts of the page's own site that did not come. a picture, a font, a beacon or what another site gives says nothing about its text
  // Chrome has no kind for the script of a worker. it is noted where this reader itself does not ask for the address
  const missed = new Map(), lacked = (kind, u, status) => { if (/^(?:XHR|Fetch|Script)$/.test(kind) || kind === 'Other' && doubled(u)) missed.set(bare(u), status); };
  // what a picture or a print of the page lacks: a style sheet of the site, or a document in the place of an <object>. the text is the same without
  // them. a sheet that the site does not have is missing for everybody, and the page looks like that
  const bald = new Map(), looks = (kind, u, why) => { if (shot && (kind === 'Stylesheet' || kind === 'Document')) bald.set(bare(u), { kind, why: doubled(u) ? 'was not asked for, since its path begins with more than one slash' : why }); };
  const refusedBy = (u, status, H = []) => { if (!DENIED.has(+status)) return; const wall = headOf(H, 'cf-mitigated') === 'challenge' || /challenge|captcha/.test(headOf(H, 'x-amzn-waf-action')); live.set(bare(u), +status); if (+status === 429 || +status === 503) { const t = askedToWait(headOf(H, 'retry-after')); if (t) back.set(bare(u), t); } if ((wide(+status) || wall) && within(url, new URL(u))) hush ||= +status; };
  const nay = u => { const s = live.get(bare(u)) || hush; return s ? { status: s, refused: NAY(s) } : barred(u); };
  // whoever stops the call wants no further request: what is under way ends, and the page is closed
  const quits = () => { off = true; end = Math.min(end, Date.now() + 700); net.stop(); if (session) say('Page.stopLoading'); if (target) say('Target.closeTarget', { targetId: target }, null, 1500); }; signal?.addEventListener('abort', quits, { once: true });
  // nothing waits past the end of the visit
  const say = (method, params = {}, to = session, most = 1e9) => shut ? Promise.resolve({ errorText: 'failed' }) : new Promise(ok => { const n = ++id, t = setTimeout(() => { pending.delete(n); ok({ errorText: 'timed out' }); }, left(most) + 500); pending.set(n, v => { clearTimeout(t); ok(v); }); try { ws.send(JSON.stringify({ id: n, method, params, ...(to ? { sessionId: to } : {}) })); } catch { ok({ errorText: 'failed' }); } });
  try { await new Promise((ok, bad) => { ws.onopen = ok; ws.onerror = () => bad(new Error()); setTimeout(bad, left(3000)); }); } catch { net.close(); closed.close(); return none('Chrome did not answer'); }
  // the browser may be ended while it is in use: by --stop, by somebody else, by a fault of its own. nothing is waited for then
  ws.onclose = () => { shut = true; net.stop(); for (const f of pending.values()) f({ errorText: 'failed' }); pending.clear(); };
  ws.onmessage = m => { const d = JSON.parse(m.data), p = d.params;
    if (d.id) { pending.get(d.id)?.(d.result || { errorText: d.error?.message || 'failed' }); pending.delete(d.id); return; }
    if (!session || d.sessionId !== session && !kin.has(d.sessionId)) return;
    if (d.method === 'Fetch.requestPaused') return void wanted(p, d.sessionId);
    if (d.method === 'Target.attachedToTarget') return void joined(p);
    if (d.method === 'Target.detachedFromTarget') return void kin.delete(p.sessionId);
    if (d.method === 'Page.frameRequestedNavigation') return void moves.set(p.frameId, [...(moves.get(p.frameId) || []), { url: bare(p.url), why: /form/i.test(p.reason) ? 'form' : STEPS.has(p.reason) ? '' : 'other' }]);
    // another window is none of this page. nothing in it is let go, and what it wants ends at the wall
    if (d.method === 'Page.windowOpen') return void quietly.add(bare(p.url));
    // a question box holds the page still until somebody answers. nobody is here, and that is a no
    if (d.method === 'Page.javascriptDialogOpening') return void say('Page.handleJavaScriptDialog', { accept: false }, d.sessionId);
    // a socket is a line both ways, and what a page says over it cannot be looked at first
    if (d.method === 'Network.webSocketCreated' || d.method === 'Network.webTransportCreated') { let to; try { to = new URL(p.url.replace(/^http/, 'ws')); } catch { return; } if (within(url, to)) kept.add('socket', p.url, true); else blocked.add(to.hostname); }
  };
  // frames that Chrome keeps in a process of their own, such as sandboxed ones. the page cannot look into them, so they are asked one by one
  const apart = () => [...kin].filter(([, k]) => k.type === 'iframe');
  // a frame in a process of its own is looked after like the page. a worker of the page may run, since what it asks for is paused with the page.
  // everything else that comes to life beside the page, like a worker that would outlive it, is never let go
  async function joined(p) { const { type, targetId, url: at } = p.targetInfo; kin.set(p.sessionId, { type, id: targetId }); if (type === 'iframe') return attend(p.sessionId, true); if (type === 'worker') return void (say('Network.enable', {}, p.sessionId), say('Runtime.runIfWaitingForDebugger', {}, p.sessionId)); if (type === 'service_worker') quietly.add(bare(at)); }
  const attend = async (s, held) => { const pauses = say('Fetch.enable', { patterns: [{ urlPattern: '*' }] }, s); await Promise.all([pauses, say('Page.enable', {}, s), say('DOM.enable', {}, s), say('Network.enable', {}, s), say('Network.setUserAgentOverride', { userAgent: UA, acceptLanguage: tongues(lang || LANG) }, s), ...(lang ? [say('Emulation.setLocaleOverride', { locale: lang.split(/[,;]/)[0].trim().replace('-', '_') }, s)] : []), say('Network.setBypassServiceWorker', { bypass: true }, s), say('Page.setPrerenderingAllowed', { isAllowed: false }, s), say('Page.addScriptToEvaluateOnNewDocument', { source: TIMERS + '\n;' + DOMAIN }, s), say('Page.addScriptToEvaluateOnNewDocument', { source: STAYS, worldName: 'stays' }, s), say('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: true, flatten: true }, s), ...(held ? [say('Runtime.runIfWaitingForDebugger', {}, s)] : [])]); return !(await pauses).errorText; };

  // where a frame goes, and why: '' for a link, a script or the frame's own address, 'form' for a form that is sent off, 'other' when nobody says.
  // the reason comes on another line than the request and may come after it, so nothing is made of its absence. it takes a word that this frame
  // goes to this address and that no form sends it there, one for each step and none used twice. the process that sends a frame on tells the reason
  // first and answers a question later, on one line and in that order: once every process has answered, all that they had said is here. only the
  // process of a frame that is on its way itself is asked nothing, since Chrome hands it no question until then. its word is waited for. a form that
  // was once sent to an address keeps it shut for that frame, and a step that nobody announced is not taken
  async function meant(p) {
    if (p.redirectedRequestId) return passed.has(p.redirectedRequestId) ? '' : 'other'; const to = bare(p.request.url), own = p.frameId === target ? session : apart().find(([, k]) => k.id === p.frameId)?.[0], told = () => (moves.get(p.frameId) || []).filter(m => m.url === to);
    const said = await Promise.all([session, ...apart().map(([s]) => s)].filter(s => s !== own).map(s => say('Runtime.evaluate', { expression: '0', returnByValue: true }, s, 4000))); for (const t = Date.now(); own && !told().length && !off && !over && !shut && Date.now() - t < 4000;) await Bun.sleep(10);
    const L = told(); if (L.some(m => m.why === 'form')) return 'form'; if (!L.length || L[0].why || said.some(r => r.errorText)) return 'other'; moves.set(p.frameId, moves.get(p.frameId).filter(m => m !== L[0])); return '';
  }
  // one thing the page wants. it is judged, asked for by the reader and handed in, or it stays here
  async function wanted(p, s) {
    const { request: q, resourceType: kind, requestId } = p, main = kind === 'Document' && p.frameId === target, fail = (errorReason = main ? 'Aborted' : 'BlockedByClient') => say('Fetch.failRequest', { requestId, errorReason }, s), give = (responseCode, responseHeaders = [], body = '') => say('Fetch.fulfillRequest', { requestId, responseCode, responseHeaders, body }, s);
    if (off || over) return fail('Aborted'); let to = null; try { to = new URL(q.url); } catch {} const lead = () => q.urlFragment ? new URL(q.urlFragment, to) : to;
    // what is in the page already needs no request
    if (to && /^(?:data|blob|about):$/.test(to.protocol)) return say('Fetch.continueRequest', { requestId }, s);
    if (kind === 'Image' && show) return drawn(p, to, fail, give);
    if (!to || !within(url, to)) { if (to) blocked.add(to.hostname); if (main && to) gone ||= lead(); return fail(); }
    // what the site said no to is not asked for again, by the page itself, a frame of it or a script. its script is told the same number as before
    const self = main && bare(to.href) === bare(url), waits = replay.length && main && bare(replay[0].url) === bare(to.href), denied = waits ? null : self ? live.has(bare(to.href)) || hush ? nay(to.href) : null : nay(to.href);
    if (denied && main) { if (!self) { gone ||= lead(); stay = denied; } return fail('Aborted'); }
    if (denied && kind === 'Document') { said.set(p.frameId, denied.status); return fail(); }
    // the browser asks first whether a script may ask at all. a GET it may: its reply still has to say whether the script gets to see it
    const wants = q.method === 'OPTIONS' && Object.entries(q.headers).find(([k]) => /^access-control-request-method$/i.test(k))?.[1];
    if (wants === 'GET') { const h = n => Object.entries(q.headers).find(([k]) => k.toLowerCase() === n)?.[1]; return give(204, [['access-control-allow-origin', h('origin') || '*'], ['access-control-allow-credentials', 'true'], ['access-control-allow-methods', 'GET'], ['access-control-allow-headers', h('access-control-request-headers') || '']].map(([name, value]) => ({ name, value }))); }
    if (denied && !/^(?:Image|Media|Font)$/.test(kind)) { if (q.method === 'GET') { lacked(kind, to.href, denied.status); if (kind === 'Stylesheet') looks(kind, to.href, 'answered ' + denied.status); } return give(denied.status); }
    // nothing is sent. a form is one, whatever way it goes, and the page stays as it was
    // the first step of the page is the reader's own. where a step is not taken, the frame keeps what it shows
    if (kind === 'Document' && q.method !== 'GET') { if (main) held = true; kept.add('form', to.href, true); return fail('Aborted'); }
    if (kind === 'Document' && !(main && !begun)) { const why = await meant(p); if (off || over) return fail('Aborted'); if (why) { if (main && why === 'form') held = true; kept.add(why, to.href, true); return fail('Aborted'); } } if (kind === 'Document') passed.add(requestId);
    if (q.method !== 'GET' || Object.keys(q.headers).some(k => OVERRIDE.test(k))) { kept.add('send', to.href, q.method !== 'HEAD' && mayHoldText(to.href, kind, q.postData)); return fail(); }
    // what a page fetches ahead for a later page is no part of this one
    if (Object.entries(q.headers).some(([k, v]) => /^(?:sec-)?purpose$/i.test(k) && /prefetch|prerender/i.test(v))) return fail();
    if (kind === 'Image') pictures++; if (kind === 'Font') fonts++; if (/^(?:Image|Media|Font|Prefetch|Ping|Manifest|CSPViolationReport)$/.test(kind) || kind === 'Other' && /\.(?:ico|png|svg|webmanifest)$/i.test(to.pathname)) return fail();
    if (main ? misled(to.href, url) : acting(to.href, kind)) { deeds++; if (main) gone ||= lead(); kept.add('action', to.href, mayHoldText(to.href, kind)); return fail(); }
    // a page or a frame is not taken from an address that would go out as another one. what a page loads for itself is, as before
    if (kind === 'Document' && doubled(to.href)) { if (main) gone ||= lead(); else looks(kind, to.href); return fail(main ? 'Aborted' : 'Failed'); }
    // a stream that was read to where it paused is over. a page that would begin it anew is told so in the way that ends it
    if (streams.has(to.href)) return give(204);
    const n = (times.get(to.href) || 0) + 1; times.set(to.href, n); if (++count > ALL || n > (kind === 'Document' ? 3 : SAME)) { kept.add('many', to.href, mayHoldText(to.href, kind)); return fail(); }
    const text = /^(?:XHR|Fetch|Script|Document)$/.test(kind); open++; if (text) asked++;
    try {
      const r = waits ? replay.shift() : await net.get(to.href, q.headers, { document: kind === 'Document' }); if (off || over) return await fail('Aborted');
      if (r.error) { lacked(kind, to.href, 0); if (kind === 'Stylesheet') looks(kind, to.href, r.error); if (main) trouble ||= r.error; return await fail(main ? 'Aborted' : /timed out/.test(r.error) ? 'TimedOut' : 'Failed'); }
      let H = r.headers.filter(h => !STRIPPED.test(h.name)); const code = r.status, turned = code >= 300 && code < 400; refusedBy(to.href, code, r.headers); if (r.live) streams.add(to.href); if (kind === 'Document' && !turned) H = [...lettered(H, r.body), BOUND];
      // a site may send the browser on to such an address as well, before there is any document
      if (turned && !web(headOf(r.headers, 'location'), to)) { if (main) trouble ||= 'leads to another program and to no page'; return await fail(main ? 'Aborted' : 'Failed'); }
      if (main && !turned) { begun = true; status = code; partly = !!r.part; blockade = headOf(r.headers, 'cf-mitigated') === 'challenge'; } else if (kind === 'Document' && !turned) said.set(p.frameId, code);
      if (DENIED.has(code) && !main) no.set(to.href, code); if (code >= 400) lacked(kind, to.href, code); else missed.delete(bare(to.href)); if (kind === 'Stylesheet') { if (DENIED.has(code) || code >= 500) looks(kind, to.href, 'answered ' + code); else bald.delete(bare(to.href)); }
      // a number or a header that Chrome does not take: the reply once more with what matters of it, or the request would hang
      const body = r.body.toString('base64'); let done = await give(code, H, body); if (done.errorText) done = await give(code > 599 ? 403 : code, H.filter(h => /^(?:content-type|location|set-cookie|content-security-policy|access-control-allow-origin)$/i.test(h.name) && /^[\t\x20-\x7e]*$/.test(h.value)), body);
      if (done.errorText) { if (main) trouble ||= done.errorText; await fail(); }
    } finally { open--; if (text) asked--; }
  }
  // the pictures of the page, when they were asked for: 40 of them and 15 MB. what is left out is counted by its reason
  async function drawn(p, to, fail, give) {
    const not = why => { art[why]++; return fail(); }, n = p.networkId || p.requestId, first = !art.seen.has(n); if (!to || !/^https?:$/.test(to.protocol) || !within(url, to)) return not('outside');
    if (p.request.method !== 'GET' || acts(to.href) || keyed(to.href)) return not('deeds'); if (tired || calm?.wide || nay(to.href)) return not('refused'); if (first && art.seen.size >= 40 || art.bytes > 15e6) return not('over'); art.seen.add(n); open++;
    try { const r = await net.get(to.href, p.request.headers); if (off || over) return await fail('Aborted'); if (r.error) { art.broken++; return await fail(); } const c = r.status; if (c >= 300 && c < 400) return await give(c, r.headers);
      if (c >= 400) { if (!DENIED.has(c)) { art.broken++; return await fail(); } art.refused++; no.set(to.href, c); refusedBy(to.href, c, r.headers); if (c === 429 || c === 503) tired = true; return await fail(); }
      if (art.bytes + r.body.length > 15e6) return await not('over'); art.bytes += r.body.length; art.loaded++; await give(c, r.headers.filter(h => !STRIPPED.test(h.name)), r.body.toString('base64')); } finally { open--; }
  }
  // every visit gets its own empty profile, and its only way out is the wall. chrome lets loopback pass a proxy unless told not to
  const { browserContextId } = await say('Target.createBrowserContext', { proxyServer: closed.address, proxyBypassList: '<-loopback>', disposeOnDetach: true });
  if (browserContextId) await say('Browser.setDownloadBehavior', { behavior: 'deny', browserContextId }, null);
  target = (await say('Target.createTarget', { url: 'about:blank', browserContextId })).targetId;
  session = (await say('Target.attachToTarget', { targetId: target, flatten: true })).sessionId;
  const done = async page => { signal?.removeEventListener('abort', quits); over = true; net.stop(); for (const [u, s] of no) if (within(url, u)) save(bare(u), { status: s, type: 'text', via: 'browser', refused: NAY(s), ...(back.has(bare(u)) ? { again: back.get(bare(u)) } : {}), body: '' }); await say('Target.closeTarget', { targetId: target }, null, 1500); await say('Target.disposeBrowserContext', { browserContextId }, null, 1500); ws.close(); net.close(); closed.close(); writeFileSync(BEAT, ''); return page; };
  if (!browserContextId || !session) return done(none('Chrome did not answer'));
  if (!await attend(session)) return done(none('this Chrome cannot pause what a page asks for, so nothing is opened in it'));
  if (shot) await say('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  // a visit that breaks off gives no page. a no that the site had said by then is kept all the same
  const nav = await say('Page.navigate', { url }, session, limit > 25e3 ? limit : 12e3), quit = error => { if (begun && DENIED.has(status)) no.set(url, status); return done({ status: off ? 0 : stay?.status || 0, error: shut && !off && !gone ? 'could not be read to its end: the browser on this machine was closed meanwhile' : error, body: '', via: 'browser', ...(off || shut && !gone ? { passing: true } : {}), ...(stay && !off ? { held: bare(gone.href) } : {}) }); }, led = () => stay ? heldBack(gone.href, stay) : !within(url, gone) ? away(gone, url) : misled(bare(gone.href), url) ? deed(gone) : unsure(gone);
  if (off) return quit('was stopped'); if (gone) return quit(led());
  // which wait it was that ran out is said, since each has another cause: the site, the browser, or the page in it
  if (nav.errorText === 'timed out' && !trouble && !g.trouble) return quit('timed out: the page did not come up in the browser in time'); if (trouble === 'timed out') trouble += ': the site did not answer what the browser asked for';
  if (nav.errorText) return quit(trouble || g.trouble || (/ERR_ABORTED/.test(nav.errorText) && forced ? 'is a file to download, not a page the browser shows. --browser auto reads it if it can' : nav.errorText.replace('net::', '')));
  let mute = ''; const ask = async (expression, most = 2000, contextId, s = session) => { const r = await say('Runtime.evaluate', { expression, returnByValue: true, ...(contextId ? { contextId } : {}) }, s, most); mute = r.errorText || (r.exceptionDetails ? 'a script failed in it' : ''); return r.exceptionDetails ? undefined : r.result?.value; };
  const LENGTH = `document.readyState[0]+(document.body?(${SHOWN})().length:0)`;
  // done when the visible text has stopped growing, or when nothing is loading any more and nothing changes
  // deaf: the frames that did not answer the last time. they are not asked what they have set, and whether they answer at the end is told
  let deaf = new Set(); const settle = async most => { let last = -1, still = 0; const by = Date.now() + left(most);
    while (Date.now() < by) {
      await Bun.sleep(70); const v = String(await ask(LENGTH) ?? ''), aside = apart().map(([s]) => s), more = await Promise.all(aside.map(s => ask(LENGTH, 500, undefined, s))), len = +v.slice(1) + more.reduce((a, x) => a + (+String(x ?? '').slice(1) || 0), 0); deaf = new Set(aside.filter((s, i) => more[i] === undefined));
      if (off || shut || gone || g.full) return true;
      if (status >= 400 && v[0] !== 'l') return true; // a refusal is not waited out
      if (len === last && v[0] !== 'l') { still++; if ((len > 350 && still >= 3 && open <= 0) || (len > 350 && still >= 9) || (still >= 14 && open <= 0)) return true; } else still = 0;
      last = len; } return false; };
  let settled = await settle(9e3), unready = ''; const time = () => end - Date.now() > 700, secs = () => (Math.round((limit - Math.max(0, end - Date.now())) / 100) / 10) + ' s';
  const halt = () => off || shut || gone || g.full || status >= 400;
  if (typeof wait === 'number' && !halt()) { const most = left(wait + 700) - 700; await Bun.sleep(Math.max(0, most)); if (most < wait - 50) unready = `the wait of ${wait / 1000} s was cut short after ${secs()}`; }
  else if (wait === 'ready' && !halt()) { let calm = 0; while (time() && calm < 8 && !halt()) { await Bun.sleep(70); calm = open <= 0 && await ask('document.readyState') === 'complete' ? calm + 1 : 0; } if (calm < 8 && !halt()) unready = `the page was still loading after ${secs()}`; }
  // a page can't look into a frame of another origin, such as a sandboxed one, so each of those is asked for itself, all at once and inside the same
  // limits: by its session, or by its document where it shares the process with another frame
  const promised = async (frameId, s) => { const own = (await say('DOM.getFrameOwner', { frameId }, s, 500)).backendNodeId, doc = own && (await say('DOM.describeNode', { backendNodeId: own, pierce: true }, s, 500)).node?.contentDocument?.backendNodeId, obj = doc && (await say('DOM.resolveNode', { backendNodeId: doc }, s, 500)).object?.objectId; return obj && (await say('Runtime.callFunctionOn', { objectId: obj, functionDeclaration: `function(){return ${SOON_THERE}}`, returnByValue: true }, s, 500)).result?.value; };
  const under = t => (t?.childFrames || []).flatMap(k => [k.frame.id, ...under(k)]), soon = async () => together((await Promise.all([session, ...apart().map(([s]) => s).filter(s => !deaf.has(s))].map(async s => { const r = s === session ? await ask(SOON) : await ask(SOON_THERE, 500, undefined, s); return [r, ...(/"apart":[1-9]/.test(r) ? await Promise.all(under((await say('Page.getFrameTree', {}, s, 500)).frameTree).slice(0, 20).map(id => promised(id, s))) : [])]; }))).flat());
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
  const rows = await (async () => { await note(); try { return JSON.parse(world && await ask(LISTS, 4000, world) || '{}'); } catch { return {}; } })(), late = halt() ? [] : [await ask(SOON)], waiting = asked, y = shot || scroll ? await ask('Math.round(scrollY)') : 0;
  // what a page loads only once it is scrolled to has not come, and one that came may still be no picture
  if (show && !halt()) { for (let k = 0; k < 40 && open > 0 && time(); k++) await Bun.sleep(80); art.late = await ask("[...document.images].filter(i => i.loading === 'lazy' && !i.complete).length") || 0; art.blank = await ask("[...document.images].filter(i => i.complete && !i.naturalWidth && i.currentSrc).length") || 0; }
  const taken = shot && !halt() ? await picture(shot) : null, got = await whole(target); if (!got) return quit(mute === 'timed out' ? 'timed out: the page stood open in the browser and did not hand over its text' : `is open in the browser and could not be read there (${mute || 'nothing came back'})`); if (got.html === null) return done({ status, via: 'browser', ...big(MOST.page) });
  const still_ = together(late), later = still_.due, cut = got.cut || (got.unread.some(f => f.why === ENDED) ? CLOSED : '');
  if (taken?.data && bald.size) {
    const own = [...bald.values()].some(b => b.kind === 'Document') ? new Set(JSON.parse(await ask("JSON.stringify([...document.querySelectorAll('object,embed')].map(e => e.data || e.src || ''))") || '[]').map(bare)) : new Set(), told = kind => { const L = [...bald].filter(([u, b]) => b.kind === kind && (kind !== 'Document' || own.has(u))); return [L.length, L.slice(0, 3).map(([u, b]) => `${placeOf(u).replace(/^https?:\/\/[^/]*/, '')} ${b.why}`).join(', ')]; }, [sheets, which] = told('Stylesheet'), [parts, what] = told('Document');
    taken.panel = [taken.panel, sheets ? `${sheets > 1 ? sheets + ' style sheets' : 'a style sheet'} of this page did not come (${which}), so it may look different here and show what the page hides` : '', parts ? `${parts > 1 ? parts + ' documents' : 'a document'} inside this page did not come (${what})` : ''].filter(Boolean).join('. ');
  }
  if (/^chrome-error:/.test(got.at)) return quit('ended on an error page of the browser, and nothing of the page itself is left to read');
  if (rows.lists?.length) got.html = rows.lists.reduce((h, l) => { const m = new RegExp(`<([\\w-]+)\\b[^>]*\\sdata-reader-rows="${l.id}"[^>]*>`).exec(h); return m ? h.slice(0, m.index + m[0].length) + l.rows.join('') + h.slice(closing(h, m[1], m.index + m[0].length)) : h; }, got.html);
  // what ran into the wall. a script that would go on in the background of the site holds no text of this page, and Chrome's own calls are none of the page's
  for (const e of closed.seen) { let to; try { to = new URL(e.method === 'CONNECT' ? 'https://' + e.target : e.target); } catch { continue; } if (!within(url, to) || quietly.has(bare(to.href))) continue; if (e.method === 'CONNECT') { if (!kept.has('socket')) kept.add('other', to.origin); } else if (e.method === 'GET') kept.add('other', to.href, true); else kept.add('send', to.href); }
  if (partly) unready ||= `the page was still loading after ${secs()}`; const withheld = kept.list();
  return done({ status, type: 'html', body: got.html, via: 'browser', url: got.at, bytes: g.spent, ...(withheld.length ? { withheld } : {}), ...(back.has(bare(got.at)) && status >= 400 ? { again: back.get(bare(got.at)) } : {}), ...(held ? { held: true } : {}), ...(deeds ? { deeds } : {}), ...(later >= 0 ? { later: Math.max(1, Math.ceil(later / 100)) / 10 } : {}), ...(still_.busy ? { busy: true } : {}), ...(still_.blind ? { unwatched: true } : {}), ...(waiting ? { waiting } : {}), ...(rows.lists?.length ? { rows_kept: rows.lists.reduce((a, l) => a + l.rows.length, 0) } : {}), ...(rows.part?.length || rows.over ? { sparse: rows.part?.[0] || {} } : {}), ...(taken ? { shot: taken, pictures, fonts, ...(show ? { art: { ...art, seen: art.seen.size } } : {}) } : {}), ...(blockade ? { wall: true } : {}), ...(blocked.size ? { blocked: [...blocked].slice(0, 8) } : {}), ...(unready ? { unready } : {}), ...(cut ? { cut } : {}), ...(missed.size ? { missed: [...missed].slice(0, 4).map(([u, status]) => ({ address: placeOf(u), status })) } : {}), ...(scroll ? { scrolled, ...(bottom ? {} : { beyond: true }) } : {}), ...(got.frames ? { frames: got.frames } : {}), ...(got.unread.length ? { unread_frames: got.unread.slice(0, 6) } : {}), ...(got.closed ? { closed: got.closed } : {}) });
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
  // everything before was for this, so the page gets what is left of the visit to hand its text over.
  // the markup with everything a visitor sees in it: open shadow roots in place, and frames of the same site after the spot they stand at
  async function whole(top) {
    const first = await ask(PLAIN, Math.max(4000, end - Date.now())); if (!first) return null; const [at, odd, html] = JSON.parse(first); if (!odd || html === null) return { at, html, unread: [], closed: 0 };
    const tree = (await say('Page.getFrameTree', {}, session, 2000)).frameTree, own = "function(n){if(this.ownerDocument!==document)return false;this.readerFrame=n;return true}", unread = []; let frames = 0, closed = 0, size = 0;
    const grab = async (node, deep, s = session, sight = true) => {
      const world = (await say('Page.createIsolatedWorld', { frameId: node.frame.id, worldName: 'reader' }, s, 1500)).executionContextId; if (!world) return null; const kids = [];
      // the frames that stand in this very document, those of this process and those apart
      for (const k of [...(node.childFrames || []).map(k => ({ ...k, s })), ...apart().map(([to, k]) => ({ apart: true, s: to, frame: { id: k.id } }))]) { const at = await say('DOM.getFrameOwner', { frameId: k.frame.id }, s, 1000), obj = at.backendNodeId && (await say('DOM.resolveNode', { backendNodeId: at.backendNodeId, executionContextId: world }, s, 1000)).object?.objectId; if (obj && (await say('Runtime.callFunctionOn', { objectId: obj, functionDeclaration: own, arguments: [{ value: kids.length }], returnByValue: true }, s, 1000)).result?.value) { if (k.apart) Object.assign(k, (await say('Page.getFrameTree', {}, k.s, 1000)).frameTree); kids.push(k); } }
      const v = await ask(INSIDE, 4000, world, s); if (!v) return null; const r = JSON.parse(v); size += r.html.length; closed += r.closed; if (size > MOST.page) return null;
      const parts = []; for (const f of r.frames) { const k = kids[f.n], where = (() => { try { return new URL(f.src, node.frame.url); } catch { return null; } })(), code = k && said.get(k.frame.id); let inner = null;
        const place = where && /^https?:$/.test(where.protocol) ? where.origin + where.pathname : '', room = frames < 20 && deep < 3, seen = sight && f.seen, mine = !where || !/^https?:$/.test(where.protocol) || within(url, where); if (k && mine && !(code >= 400) && !k.frame.unreachableUrl && room && time()) {
          // what it has still set itself is asked first, so nothing that comes between the two goes untold
          const [set, got] = await Promise.all([!seen ? '' : k.apart ? ask(SOON, 1500, undefined, k.s) : promised(k.frame.id, s), grab(k, deep + 1, k.s, seen)]); inner = got; if (inner && seen) { if (set) late.push(set); else if (k.apart) unread.push({ address: place, why: 'stopped answering while it was read' }); } }
        if (inner === null) { if (f.seen) unread.push({ address: place, why: !mine ? 'outside the site' : where && doubled(where.href) ? 'was not asked for, since its path begins with more than one slash' : code >= 400 ? 'answered ' + code : shut ? ENDED : !k || k.frame.unreachableUrl ? 'did not load' : !room ? 'was not read, since 20 frames and 3 levels of them are the most' : 'did not hand over its text' }); parts.push(''); } else { frames++; parts.push(`<section data-chapter="frame">${inner.titled ? '' : inner.title ? `<h1>${inner.title}</h1>` : ''}${inner.html}</section>`); } }
      return { ...r, html: r.html.replace(/<!--reader-frame-(\d+)-->/g, (_, n) => parts[n] ?? '') }; };
    const r = tree && await grab(tree, 0);
    // the markup of the page alone lacks them, and that is no page without them
    if (!r) return { at, html, unread: [], closed: 0, cut: shut ? CLOSED : 'what stands in frames and in parts of their own in this page was not handed over' }; return { at, html: r.html, frames, unread, closed };
  }
}
export const stop = async () => { const ep = await endpoint(), pid = keeperPid(); rmSync(KIND, { force: true }); if (!ep && !pid) return false; if (ep) { const ws = new WebSocket(ep); await new Promise(ok => { ws.onopen = () => { ws.send('{"id":1,"method":"Browser.close"}'); }; ws.onclose = ok; ws.onerror = ok; setTimeout(ok, 1500); }); } if (pid) { for (let n = 0; n < 30 && alive(pid); n++) await Bun.sleep(50); if (alive(pid)) await put_down(pid); } return true; };
