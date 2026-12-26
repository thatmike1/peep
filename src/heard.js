// whether anybody can still read what is written to standard output. a pipe or a socket says so at once when its other end is closed, without a byte
// being written to it. a file or a terminal is always read, and where the system can't be asked the answer is yes
import { dlopen } from 'bun:ffi';
let poll; const one = new Int32Array([1, 0]), POLLERR = 8, POLLHUP = 16;
try { poll = dlopen(process.platform === 'darwin' ? 'libSystem.B.dylib' : 'libc.so.6', { poll: { args: ['ptr', 'u64', 'i32'], returns: 'i32' } }).symbols.poll; } catch {}
// struct pollfd: the number of the file, then what is asked for and what came back, two bytes each
export const heard = () => !poll || poll(one, 1, 0) < 1 || !(one[1] >> 16 & (POLLERR | POLLHUP));
