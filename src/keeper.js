// owns the headless Chrome and closes it after ten minutes without a visit.
import { statSync, writeFileSync, readFileSync, rmSync } from 'fs';
import { HOME } from './words.js';
// its number is left where --stop finds it, and the browser never outlives it
const PID = HOME + '/chrome.pid'; writeFileSync(PID, String(process.pid));
const c = Bun.spawn([process.env.WEB_READER_BIN, '--headless=new', '--user-agent=' + process.env.WEB_READER_UA, '--force-webrtc-ip-handling-policy=disable_non_proxied_udp', '--mute-audio', '--remote-debugging-port=0', '--user-data-dir=' + HOME + '/chrome', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-sync', '--disable-background-networking', '--disable-component-update', '--disable-domain-reliability', '--disable-client-side-phishing-detection', '--disable-breakpad', '--no-pings', '--dns-prefetch-disable', '--disable-features=OptimizationHints,MediaRouter,Translate,AutofillServerCommunication,InterestFeedContentSuggestions', '--disk-cache-size=50000000', 'about:blank'], { stdio: ['ignore', 'ignore', 'ignore'] });
let hard; for (const s of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(s, () => { c.kill(); hard ||= setTimeout(() => c.kill('SIGKILL'), 1500); });
const t = setInterval(() => { let used = 0; try { used = statSync(HOME + '/chrome.used').mtimeMs; } catch {} if (Date.now() - used > 10 * 60e3) c.kill(); }, 15e3);
await c.exited; clearInterval(t); clearTimeout(hard); try { if (+readFileSync(PID, 'utf8') === process.pid) rmSync(PID); } catch {}
