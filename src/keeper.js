// owns the headless Chrome and closes it after ten minutes without a visit.
import { statSync, writeFileSync, readFileSync, rmSync, mkdtempSync } from 'fs';
import { tmpdir } from 'os';
import { HOME } from './words.js';
// its number is left where --stop finds it, and the browser never outlives it
const PID = HOME + '/chrome.pid'; writeFileSync(PID, String(process.pid), { mode: 0o600 });
// chrome puts a socket into the folder for temporary files, and a socket's path has little room. where that folder's own path is long, it
// gets a short one that belongs to nobody else and goes when it ends. one that was left behind goes with the next start
const NOTE = HOME + '/chrome.tmp', WHY = HOME + '/chrome.why', sweep = () => { try { const d = readFileSync(NOTE, 'utf8'); if (/^\/tmp\/wr-\w{6}$/.test(d)) rmSync(d, { recursive: true, force: true }); rmSync(NOTE, { force: true }); } catch {} };
sweep(); let short = ''; if (tmpdir().length > 40) try { short = mkdtempSync('/tmp/wr-'); writeFileSync(NOTE, short, { mode: 0o600 }); } catch {} rmSync(WHY, { force: true });
const c = Bun.spawn([process.env.WEB_READER_BIN, '--headless=new', '--user-agent=' + process.env.WEB_READER_UA, '--force-webrtc-ip-handling-policy=disable_non_proxied_udp', '--mute-audio', '--remote-debugging-port=0', '--user-data-dir=' + HOME + '/chrome', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-sync', '--disable-background-networking', '--disable-component-update', '--disable-domain-reliability', '--disable-client-side-phishing-detection', '--disable-breakpad', '--no-pings', '--dns-prefetch-disable', '--disable-features=OptimizationHints,MediaRouter,Translate,AutofillServerCommunication,InterestFeedContentSuggestions', '--disk-cache-size=50000000', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'], ...(short ? { env: { ...process.env, TMPDIR: short } } : {}) });
// its last words, for the case that it does not come up
let said = ''; const heard = (async () => { const d = new TextDecoder(); for await (const x of c.stderr) said = (said + d.decode(x, { stream: true })).slice(-4000); })().catch(() => {});
let hard; for (const s of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(s, () => { c.kill(); hard ||= setTimeout(() => c.kill('SIGKILL'), 1500); });
const t = setInterval(() => { let used = 0; try { used = statSync(HOME + '/chrome.used').mtimeMs; } catch {} if (Date.now() - used > 10 * 60e3) c.kill(); }, 15e3);
await c.exited; await Promise.race([heard, Bun.sleep(300)]); sweep(); if (c.exitCode) try { writeFileSync(WHY, said, { mode: 0o600 }); } catch {} clearInterval(t); clearTimeout(hard); try { if (+readFileSync(PID, 'utf8') === process.pid) rmSync(PID); } catch {}
