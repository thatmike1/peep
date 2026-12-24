// one-time setup: downloads the word table (MIT, 512 MB) and packs it to 143 MB. run: bun src/setup.js
import { mkdirSync, existsSync } from 'fs';
import { homedir } from 'os';
const dir = homedir() + '/.cache/web-reader/model', from = 'https://huggingface.co/minishlab/potion-multilingual-128M/resolve/main/';
mkdirSync(dir, { recursive: true, mode: 0o700 });
const get = async f => { const p = `${dir}/${f}`; if (existsSync(p)) return Bun.file(p).arrayBuffer(); const r = await fetch(from + f); if (!r.ok) throw new Error(f + ': ' + r.status); return r.arrayBuffer(); };
const [tok, raw] = await Promise.all([get('tokenizer.json'), get('model.safetensors')]);
const vocab = JSON.parse(new TextDecoder().decode(tok)).model.vocab, V = vocab.length, D = 256, N = 1 << 20;
const head = Number(new DataView(raw).getBigUint64(0, true)), e = new Float32Array(raw.slice(8 + head));
const out = new ArrayBuffer(N * 12 + V * 4 + V * D);
const chk = new Uint32Array(out, 0, N), score = new Float32Array(out, N * 4, N), idx = new Uint32Array(out, N * 8, N), norms = new Float32Array(out, N * 12, V), q = new Int8Array(out, N * 12 + V * 4, V * D), enc = new TextEncoder();
vocab.forEach(([t, s], i) => {
  let h = 0x811c9dc5, c = 0x9747b28c, big = 0, sum = 0;
  for (const x of enc.encode(t)) { h = Math.imul(h ^ x, 0x01000193); c = Math.imul(c ^ x, 0x01000193); }
  c = c >>> 0 || 1; h = (h >>> 0) & (N - 1); while (chk[h]) h = (h + 1) & (N - 1);
  chk[h] = c; score[h] = s; idx[h] = i;
  for (let k = 0; k < D; k++) { const x = e[i * D + k]; sum += x * x; if (Math.abs(x) > big) big = Math.abs(x); }
  norms[i] = Math.sqrt(sum); for (let k = 0; k < D; k++) q[i * D + k] = Math.round(e[i * D + k] / (big || 1) * 127);
});
await Bun.write(dir + '/words.bin', out);
console.log('ready: ' + dir + '/words.bin, ' + (out.byteLength / 1e6 | 0) + ' MB');
