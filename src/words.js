// word vectors from potion-multilingual-128M (MIT), stored as int8 and mapped from disk, so there is no load step.
import { homedir } from 'os';
import { existsSync, statSync } from 'fs';
export const HOME = process.env.WEB_READER_HOME || homedir() + '/.cache/web-reader';
// WEB_READER_MODEL points at a word table elsewhere, WEB_READER_NO_MODEL=1 reads without one. it is never downloaded from here.
const FILE = process.env.WEB_READER_MODEL || homedir() + '/.cache/web-reader/model/words.bin', N = 1 << 20, V = 500353, D = 256;
let chk, score, idx, norms, vecs, ready, off = false;
// runs f as if no word table were installed, whether or not one is. the learned search finds more without the table than with it, and nobody
// should get a worse answer for having installed one
export const without = f => { const had = off; off = true; try { return f(); } finally { off = had; } };
export const hasModel = () => { if (off) return false; if (ready !== undefined) return ready; if (/^(?:1|true|yes)$/i.test(process.env.WEB_READER_NO_MODEL || '') || !existsSync(FILE) || statSync(FILE).size !== N * 12 + V * 4 + V * D) return ready = false;
  const b = Bun.mmap(FILE, { shared: true }).buffer;
  chk = new Uint32Array(b, 0, N); score = new Float32Array(b, N * 4, N); idx = new Uint32Array(b, N * 8, N); norms = new Float32Array(b, N * 12, V); vecs = new Int8Array(b, N * 12 + V * 4, V * D);
  return ready = true; };
const enc = new TextEncoder();
function look(bytes, from, to) {
  let h = 0x811c9dc5, c = 0x9747b28c;
  for (let i = from; i < to; i++) { h = Math.imul(h ^ bytes[i], 0x01000193); c = Math.imul(c ^ bytes[i], 0x01000193); }
  c = c >>> 0 || 1; h = (h >>> 0) & (N - 1);
  for (; chk[h]; h = (h + 1) & (N - 1)) if (chk[h] === c) return h;
  return -1;
}
const memo = new Map();
// { v: unit vector, w: how much meaning the word carries (the vector's own length) }
export function vec(word) {
  let r = memo.get(word); if (r !== undefined) return r;
  let b = enc.encode('▁' + word), slots = [];
  let whole = look(b, 0, b.length);
  // names and weekdays are often only known with a capital, everything else in lower case
  for (const alt of [word.toLowerCase(), word[0].toUpperCase() + word.slice(1).toLowerCase()]) if (whole < 0 && alt !== word) { const a = enc.encode('▁' + alt); whole = look(a, 0, a.length); if (whole >= 0) b = a; }
  if (whole >= 0) slots = [whole];
  else {
    const n = b.length, best = new Float64Array(n + 1).fill(-1e9), back = new Int32Array(n + 1), slot = new Int32Array(n + 1); best[0] = 0;
    for (let i = 0; i < n; i++) { if (best[i] < -1e8 || (b[i] & 0xc0) === 0x80) continue;
      for (let j = i + 1; j <= Math.min(n, i + 24); j++) { if (j < n && (b[j] & 0xc0) === 0x80) continue; const s = look(b, i, j); if (s >= 0 && best[i] + score[s] > best[j]) { best[j] = best[i] + score[s]; back[j] = i; slot[j] = s; } } }
    if (best[n] < -1e8) { memo.set(word, null); return null; }
    for (let j = n; j > 0; j = back[j]) slots.push(slot[j]);
  }
  const v = new Float32Array(D); let w = 0;
  for (const s of slots) { const id = idx[s], o = id * D; let m = 0; for (let k = 0; k < D; k++) { const x = vecs[o + k]; m += x * x; } m = norms[id] / Math.sqrt(m || 1); for (let k = 0; k < D; k++) v[k] += vecs[o + k] * m; }
  for (let k = 0; k < D; k++) w += v[k] * v[k]; w = Math.sqrt(w); if (w) for (let k = 0; k < D; k++) v[k] /= w;
  r = { v, w: w / slots.length }; memo.set(word, r); return r;
}
export const cos = (a, b) => { let s = 0; for (let k = 0; k < D; k++) s += a[k] * b[k]; return s; };
