// what is different between two readings of one page, and whether it means anything. a line that only stands somewhere else is no news, and
// neither is a counter that went on or "3 minutes ago" that became five. a number that is neither of these is always news, a price above all
import { compare } from '../changes.js';

// numbers that go on by themselves: how often a thing was looked at or liked, and how long ago something was. a word that may just as well be
// for sale or be promised ("points", "members", "days left") is not among them, and a count has to stand alone: "1,204 views" between two
// strokes is a counter, "40 downloads per day" and "up to 40 downloads" are a promise
const COUNTED = 'views?|viewers?|visits?|visitors?|likes?|upvotes?|downvotes?|comments?|replies|followers?|subscribers?|downloads?|stars?|forks?|watchers?|shares?|reposts?|retweets?|plays|online(?: now)?|zobrazení|zhlédnutí|návštěv\\p{L}*|komentář\\p{L}*|odpověd\\p{L}*|sledujících|stažení';
const TIME = '(?:seconds?|secs?|minutes?|mins?|hours?|hrs?|days?|weeks?|months?|years?)', CZECH = '(?:sekund\\p{L}*|minut\\p{L}*|hodin\\p{L}*|dny|dnem|dní|týdn\\p{L}*|měsíc\\p{L}*|rok\\p{L}*|lety)';
const N = '\\d[\\d\\s.,]{0,15}(?:[kKmM]\\b)?', OPENS = '(?<=^\\s*|[|·•,;(–—\\n]\\s*)', ENDS = '(?=\\s*(?:$|[|·•,;)–—.\\n]))';
const COUNTERS = [
  new RegExp(`${OPENS}${N}\\s*\\+?\\s*(?=(?:${COUNTED})(?:\\s+(?:online|now|today|so far|in total|dnes|teď|celkem))?${ENDS})`, 'giu'),
  new RegExp(`(?<=(?:^|[|·•,;(–—\\n])\\s*(?:${COUNTED})(?:\\s+(?:online|now|today|so far|in total|dnes|teď|celkem))?\\s*[:|]\\s*)${N}${ENDS}`, 'giu'),
  // "1382 people read this today", and how long it took to make the page
  new RegExp(`(?<=(?:^|[|·•,;(–—\\n.])\\s*)${N}\\s*(?=(?:people|users|readers|visitors|guests|others|lidí|uživatelů|čtenářů)\\s+(?:(?:have|are|has|is)\\s+)?(?:read|viewed|visited|watched|seen|viewing|reading|watching|online|here|čte|četlo|si prohlíží)(?:\\s+(?:this|it|here|the|page|post|article|now|right|today|so|far|already|tuto|stránku|dnes|právě|teď))*${ENDS})`, 'giu'),
  new RegExp(`(?<=(?:^|[|·•,;(–—\\n.])\\s*(?:(?:this |the )?page (?:was )?(?:made|generated|rendered|served|loaded|created|built|processed)|generated|rendered)\\s+in\\s*)${N}(?=\\s*(?:ms|milliseconds?|s|secs?|seconds?)${ENDS})`, 'giu'),
], CLOCKS = [
  new RegExp(`(?:(?:about|over|almost)\\s+)?(?:an?|${N})\\s*${TIME}\\s+ago(?!\\p{L})|(?<!\\p{L})(?:just now|yesterday|moments ago)(?!\\p{L})`, 'giu'),
  new RegExp(`(?<!\\p{L})před\\s+(?:${N}\\s*)?${CZECH}(?!\\p{L})|(?<!\\p{L})(?:právě teď|včera)(?!\\p{L})`, 'giu'),
];
// a row of a table may be a price list, so what it counts is told
const still = p => [...(p.kind === 'row' ? [] : COUNTERS), ...CLOCKS].reduce((t, r) => t.replace(r, '# '), p.text).replace(/\s+/g, ' ').trim();
const words = s => s.toLowerCase().match(/[\p{L}\p{N}]+(?:[.,:]\d+)*/gu) || [], blank = s => s.replace(/\d+(?:[.,:\s]\d+)*/g, '#');
// how much two lines have in common, from 0 to 1. two that differ in their numbers alone are the same line with other numbers
export function alike(a, b) {
  if (a === b) return 1; const A = words(a), B = words(b); if (!A.length || !B.length) return 0;
  const left = new Map(); for (const w of A) left.set(w, (left.get(w) || 0) + 1); let both = 0; for (const w of B) if (left.get(w) > 0) { left.set(w, left.get(w) - 1); both++; }
  const dice = 2 * both / (A.length + B.length); return blank(a) === blank(b) && /\p{L}/u.test(a) ? .7 + .3 * dice : dice;
}
// the line of a page that now says most nearly what this one said, or null
export function nearest(line, list) { let best = null, top = .5; for (const x of list) { const v = alike(line.text, x.text) + (String(x.path) === String(line.path) ? .1 : 0); if (x.kind === line.kind && v > top) { top = v; best = x; } } return best; }

// a and z: the passages of two readings, each { path, kind, text }. every passage that is told of is one of theirs, so whoever holds a
// reference to it finds it here. changed: a line that says something else now. ticked: only its counters or clocks went on. moved: how many
// lines stand elsewhere and say the same. rough: a long stretch could not be lined up
export function meaning(a, z) {
  const row = p => [p.kind === 'heading' ? '#' : p.path.join(' > '), p.text], A = a.map(row), Z = z.map(row), { lines, rough } = compare(A, Z);
  // compare tells of lines, and the passages are wanted: the lines that go and come keep the order of the page
  const pick = (list, rows, sign) => { let at = 0; return lines.filter(l => l.sign === sign).map(l => { while (rows[at][0] !== l.place || rows[at][1] !== l.text) at++; return list[at++]; }); };
  let gone, come; if (rough) { const count = L => { const m = new Map(); for (const r of L) { const k = r.join('\n'); m.set(k, (m.get(k) || 0) + 1); } return m; }, only = (list, rows, other) => { const m = count(other); return list.filter((_, i) => { const k = rows[i].join('\n'), n = m.get(k) || 0; if (n) m.set(k, n - 1); return !n; }); }; gone = only(a, A, Z); come = only(z, Z, A); } else { gone = pick(a, A, '-'); come = pick(z, Z, '+'); }
  // the same words in another place
  const spot = new Map(); for (const p of come) spot.set(p.text, [...(spot.get(p.text) || []), p]); const moved = new Set(); let shifts = 0;
  gone = gone.filter(p => { const same = spot.get(p.text)?.shift(); if (!same) return true; moved.add(same); shifts++; return false; }); come = come.filter(p => !moved.has(p));
  // which of the new lines is an old one that was changed. with very many of them only those that differ in nothing but numbers are looked for
  const pairs = []; if (gone.length * come.length <= 60000) gone.forEach((g, i) => come.forEach((c, j) => { if (g.kind !== c.kind) return; const v = alike(g.text, c.text); if (v >= .5) pairs.push([v + (String(g.path) === String(c.path) ? .1 : 0) - Math.abs(i / gone.length - j / come.length) * .01, i, j]); }));
  else { const by = new Map(); come.forEach((c, j) => { const k = c.path.join('\n') + '\n' + blank(c.text); by.set(k, [...(by.get(k) || []), j]); }); gone.forEach((g, i) => { const j = by.get(g.path.join('\n') + '\n' + blank(g.text))?.shift(); if (j !== undefined) pairs.push([1, i, j]); }); }
  const usedG = new Set(), usedC = new Set(), changed = [], ticked = []; for (const [, i, j] of pairs.sort((x, y) => y[0] - x[0])) { if (usedG.has(i) || usedC.has(j)) continue; usedG.add(i); usedC.add(j); (still(gone[i]) === still(come[j]) ? ticked : changed).push({ from: gone[i], to: come[j], j }); }
  const order = L => L.sort((x, y) => x.j - y.j).map(({ from, to }) => ({ from, to }));
  const removed = gone.filter((_, i) => !usedG.has(i)), added = come.filter((_, j) => !usedC.has(j));
  return { changed: order(changed), added, removed, ticked: order(ticked), moved: shifts, rough, nothing: !changed.length && !added.length && !removed.length };
}
// "9 → 12": the numbers in which a changed line differs, when it differs in nothing else
export function figures(from, to) {
  if (blank(from) !== blank(to)) return []; const all = s => s.match(/\d+(?:[.,:\s]\d+)*/g) || [], F = all(from), T = all(to); return F.length === T.length ? F.map((f, i) => [f.trim(), T[i].trim()]).filter(([f, t]) => f !== t) : [];
}
