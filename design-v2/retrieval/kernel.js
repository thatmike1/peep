// makes the text of the kernel in src/rerank.js out of kernel.c. clang is enough, no linker: the object it writes is a module without exports,
// and the one that is missing is put in here. clang --target=wasm32 -O3 -msimd128 -ffreestanding -nostdlib -fno-builtin -c kernel.c -o k.o
// bun kernel.js k.o
import { readFileSync } from 'node:fs';
const f = readFileSync(process.argv[2]), out = [f.subarray(0, 8)]; let i = 8; const number = () => { let r = 0, s = 0, b; do { b = f[i++]; r |= (b & 127) << s; s += 7; } while (b & 128); return r; };
while (i < f.length) { const at = i, id = f[i++], z = number() + i; if (id === 10) out.push(Buffer.from([7, 10, 1, 6, ...Buffer.from('linear'), 0, 0])); if ([1, 2, 3, 10].includes(id)) out.push(f.subarray(at, z)); i = z; }
console.log(Buffer.concat(out).toString('base64'));
