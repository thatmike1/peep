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

// the lines that went and those that came, in the order of the page, each as often as it did. rough: a stretch of the two is too long and
// too different to be lined up, so all of it is told as gone and as new, also lines that stand in both
export function compare(a, z) {
  const key = x => x.join('\n'), A = a.map(key), Z = z.map(key), as = (sign, [place, text]) => ({ sign, place, text }), out = []; let room = 9e6, rough = false;
  const span = (x0, x1, y0, y1, deep) => {
    while (x0 < x1 && y0 < y1 && A[x0] === Z[y0]) x0++, y0++; while (x1 > x0 && y1 > y0 && A[x1 - 1] === Z[y1 - 1]) x1--, y1--; const n = x1 - x0, m = y1 - y0, all = () => { for (let i = x0; i < x1; i++) out.push(as('-', a[i])); for (let j = y0; j < y1; j++) out.push(as('+', z[j])); };
    if (!n || !m) return all();
    if (n * m <= Math.min(room, 4e6)) { room -= n * m; const T = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1)); for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) T[i][j] = A[x0 + i] === Z[y0 + j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
      let i = 0, j = 0; while (i < n || j < m) { if (i < n && j < m && A[x0 + i] === Z[y0 + j]) { i++; j++; } else if (i < n && (j === m || T[i + 1][j] >= T[i][j + 1])) out.push(as('-', a[x0 + i++])); else out.push(as('+', z[y0 + j++])); } return; }
    // a long stretch is cut at the lines that stand in both of them once: the longest row of those that keep their order holds it together
    const once = (L, from, to) => { const c = new Map(); for (let i = from; i < to; i++) c.set(L[i], c.has(L[i]) ? -1 : i); return c; }, inA = once(A, x0, x1), inZ = once(Z, y0, y1), P = []; for (let i = x0; i < x1; i++) { const j = inA.get(A[i]) === i ? inZ.get(A[i]) ?? -1 : -1; if (j >= 0) P.push([i, j]); }
    const tails = [], before = Array(P.length).fill(-1); P.forEach(([, j], k) => { let lo = 0, hi = tails.length; while (lo < hi) { const mid = lo + hi >> 1; if (P[tails[mid]][1] < j) lo = mid + 1; else hi = mid; } before[k] = lo ? tails[lo - 1] : -1; tails[lo] = k; });
    const fixed = []; for (let k = tails.at(-1) ?? -1; k >= 0; k = before[k]) fixed.push(P[k]); fixed.reverse(); if (!fixed.length || deep > 50) { const both = new Set(A.slice(x0, x1)); if (Z.slice(y0, y1).some(l => both.has(l))) rough = true; return all(); }
    let x = x0, y = y0; for (const [i, j] of fixed) { span(x, i, y, j, deep + 1); x = i + 1; y = j + 1; } span(x, x1, y, y1, deep + 1);
  };
  span(0, A.length, 0, Z.length, 0); return { lines: out, rough };
}
