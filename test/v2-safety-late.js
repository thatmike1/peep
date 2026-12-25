// the installed Chrome with a slow line to its pages. what the browser's own process says comes at once, what the process of a page says comes
// later, and in the order in which it was said. a busy machine does the same now and then, and this does it every time. the test names it as the
// browser (WEB_READER_CHROME), the real one is in REAL_CHROME and the delay in LATE
import { existsSync, readFileSync, writeFileSync } from 'fs';

const args = process.argv.slice(2), at = args.find(a => a.startsWith('--user-data-dir=')).slice(16), own = at + '/own', late = +process.env.LATE || 150;
const c = Bun.spawn([process.env.REAL_CHROME, ...args.map(a => a.startsWith('--user-data-dir=') ? '--user-data-dir=' + own : a)], { stdio: ['ignore', 'ignore', 'inherit'] }); for (const s of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(s, () => c.kill()); c.exited.then(code => process.exit(code || 0));
while (!existsSync(own + '/DevToolsActivePort') || !readFileSync(own + '/DevToolsActivePort', 'utf8').includes('\n')) await Bun.sleep(20); const [port, path] = readFileSync(own + '/DevToolsActivePort', 'utf8').split('\n');
// what a page's process answers and tells. the rest, a request that is held above all, comes from the browser's own
const PAGE = /^(?:Runtime|DOM)\.|^Page\.(?:frameRequestedNavigation|createIsolatedWorld|getLayoutMetrics|addScriptToEvaluateOnNewDocument)$/;
const s = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch(q, s) { return q.headers.get('upgrade') ? s.upgrade(q, { data: {} }) ? undefined : new Response('', { status: 400 }) : Response.json({ webSocketDebuggerUrl: `ws://127.0.0.1:${s.port}${path}` }); }, websocket: { maxPayloadLength: 256e6, backpressureLimit: 256e6,
  open(w) { const up = w.data.up = new WebSocket(`ws://127.0.0.1:${port}${path}`), what = w.data.what = new Map(); w.data.first = []; up.onopen = () => { for (const m of w.data.first) up.send(m); w.data.first = null; }; up.onclose = () => w.close();
    up.onmessage = ({ data }) => { const d = JSON.parse(data), m = d.method || what.get(d.id) || ''; what.delete(d.id); if (PAGE.test(m)) setTimeout(() => w.send(data), late); else w.send(data); }; },
  message(w, m) { const d = JSON.parse(m); w.data.what.set(d.id, d.method); if (w.data.first) w.data.first.push(m); else w.data.up.send(m); }, close(w) { w.data.up.close(); } } });
writeFileSync(at + '/DevToolsActivePort', s.port + '\n' + path);
