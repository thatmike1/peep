// one line to standard output, whole and at once, however slowly it is read. false: nobody listens any more
import { writeSync } from 'fs';
export function say(text) { const b = Buffer.from(text + '\n'); for (let at = 0, n = 0; at < b.length;) try { at += writeSync(1, b, at); n = 0; } catch (e) { if (e.code === 'EAGAIN' && n++ < 5000) Bun.sleepSync(2); else return false; } return true; }
