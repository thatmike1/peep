// owns the headless Chrome and closes it after ten minutes without a visit.
import { statSync } from 'fs';
import { HOME } from './words.js';
const c = Bun.spawn(['google-chrome', '--headless=new', '--mute-audio', '--remote-debugging-port=0', '--user-data-dir=' + HOME + '/chrome', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-sync', '--disable-background-networking', '--disk-cache-size=50000000', 'about:blank'], { stdio: ['ignore', 'ignore', 'ignore'] });
const t = setInterval(() => { let used = 0; try { used = statSync(HOME + '/chrome.used').mtimeMs; } catch {} if (Date.now() - used > 10 * 60e3) c.kill(); }, 15e3);
await c.exited; clearInterval(t);
