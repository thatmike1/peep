// two dated snapshots of a page's main text, kept only for whoever asks for --changes, and the lines in which they differ. a page
// that says the same as last time leaves both as they are, so the last real change stays in reach
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'fs';
import { HOME } from './words.js';

const room = space => `${HOME}${space ? '/spaces/' + space : ''}/snapshots`, name = url => Bun.hash(url).toString(36);
export function snapshot(url, now, { space, how } = {}) {
  const f = `${room(space)}/${name(url)}${how ? '-' + Bun.hash(how).toString(36) : ''}`; let list = []; try { list = JSON.parse(readFileSync(f, 'utf8')); } catch {}
  const same = !!now && !!list.length && JSON.stringify(list.at(-1).lines) === JSON.stringify(now.lines);
  if (now && !same) { list = [...list.slice(-1), now]; mkdirSync(room(space), { recursive: true, mode: 0o700 }); const t = `${f}.${process.pid}.tmp`; writeFileSync(t, JSON.stringify(list), { mode: 0o600 }); renameSync(t, f); }
  return { old: list.length > 1 ? list[0] : null, last: list.at(-1) || null, same };
}
export function forget(url, space) { const d = room(space); if (!existsSync(d)) return; for (const f of readdirSync(d)) if (!url || f === name(url) || f.startsWith(name(url) + '-')) rmSync(`${d}/${f}`, { force: true }); }

// the lines that went and those that came, in the order of the page
export function compare(a, z) {
  const key = x => x.join('\n'), A = a.map(key), Z = z.map(key), as = (sign, [place, text]) => ({ sign, place, text }); let from = 0, x = A.length, y = Z.length; while (from < x && from < y && A[from] === Z[from]) from++; while (x > from && y > from && A[x - 1] === Z[y - 1]) x--, y--;
  const out = [], n = x - from, m = y - from;
  // two long pages with nothing in common are not worth a table of every pair
  if (n * m > 9e6) { const was = new Set(A), is = new Set(Z); return [...a.slice(from, x).filter(l => !is.has(key(l))).map(l => as('-', l)), ...z.slice(from, y).filter(l => !was.has(key(l))).map(l => as('+', l))]; }
  const T = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1)); for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) T[i][j] = A[from + i] === Z[from + j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
  let i = 0, j = 0; while (i < n || j < m) { if (i < n && j < m && A[from + i] === Z[from + j]) { i++; j++; } else if (i < n && (j === m || T[i + 1][j] >= T[i][j + 1])) out.push(as('-', a[from + i++])); else out.push(as('+', z[from + j++])); } return out;
}
