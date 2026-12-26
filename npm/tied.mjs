// loaded into Bun before the reader when start.mjs started it. whoever ends start.mjs outright (SIGKILL, as the timeout of a caller often does) leaves it no
// moment to pass that on, and this would go on asking a site for nobody. so the kernel is asked to stop this process when that one is gone. Bun has
// --no-orphans for it, but that ends the browser too with every call, and the browser is there for the next one and for others
import { dlopen } from 'bun:ffi';
import { readFileSync } from 'node:fs';

const by = +process.env.PEEP_STARTED_BY, SET_PDEATHSIG = 1, SIGTERM = 15; delete process.env.PEEP_STARTED_BY; let tied = false;
try { tied = dlopen('libc.so.6', { prctl: { args: ['i32', 'u64', 'u64', 'u64', 'u64'], returns: 'i32' } }).symbols.prctl(SET_PDEATHSIG, SIGTERM, 0, 0, 0) === 0 && process.ppid === by; } catch {}
// it may have gone before that was asked, or a program of somebody's own stands between the two (WEB_READER_BUN). then this looks for itself
if (!tied) { const look = () => { let is = ''; try { is = readFileSync(`/proc/${by}/stat`, 'latin1'); } catch {} if (!is || /^[ZX]/.test(is.slice(is.lastIndexOf(')') + 2))) process.kill(process.pid, 'SIGTERM'); }; look(); setInterval(look, 25).unref(); }
