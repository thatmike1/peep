// cuts the text to return around the best blocks. every line is copied from the page, "…" marks a cut.
import { langOf, sentences } from './rank.js';
const LIMIT = 1100;
const row = b => (b.kind === 'li' ? '- ' : '') + (b.kind === 'pre' ? b.text.replace(/\n\s*\n+/g, '\n') : b.text.replace(/( \|)+$/, ''));
// long blocks are trimmed to the sentences around the hits
function trim(b, R, max) {
  const { terms } = R;
  if (b.text.length <= max) return row(b);
  const parts = b.kind === 'pre' ? b.text.split('\n').map(x => x + '\n') : sentences(b.text).map(x => x + ' ');
  const val = parts.map(p => { const l = p.toLowerCase(); return terms.reduce((a, t) => a + (t.id ? l.includes(t.key) : [...t.near].some(([s, c]) => c > .6 && l.includes(s))) * t.weight, 0) + (R.number && R.figure(p) ? R.total * .5 : 0); });
  let a = val.indexOf(Math.max(...val)), z = a, len = parts[a].length;
  for (;;) { const l = a > 0 && len + parts[a - 1].length <= max, r = z < parts.length - 1 && len + parts[z + 1].length <= max; if (!l && !r) break; if (r && (!l || val[z + 1] >= val[a - 1])) len += parts[++z].length; else len += parts[--a].length; }
  return (a > 0 ? '… ' : '') + parts.slice(a, z + 1).join('').trim().slice(0, max * 1.5) + (z < parts.length - 1 ? ' …' : '');
}
export function answer(doc, question, { rank, pickTable, parseQuestion }, more) {
  const Q0 = parseQuestion(question), tables = doc.data.filter(d => d.kind === 'data'), limit = more ? 3500 : LIMIT;
  const table = pickTable(tables, Q0, doc.title);
  if (table) {
    const { t, cols } = table, lines = t.rows.map(r => cols.map(c => r[c] ?? '').join(' | '));
    let n = lines.length, len = lines.reduce((a, l) => a + l.length + 1, 0); const cap = more ? 12000 : 3000;
    while (n > 3 && len > cap) len -= lines[--n].length + 1;
    return { found: true, text: `${doc.title} (${t.rows.length} rows of page data)\n${cols.join(' | ')}\n${lines.slice(0, n).join('\n')}${n < lines.length ? `\n[${lines.length - n} more rows: --more]` : ''}`, debug: { table: t.name } };
  }
  // text that only exists in the page's data counts as page text too
  if (doc.desc) doc.blocks.unshift({ kind: 'p', text: doc.desc, path: [], main: true });
  if (doc.size < 1500) for (const d of doc.data) { if (d.kind === 'json') doc.blocks.push({ kind: 'p', text: d.text, path: [] }); else for (const r of d.rows.slice(0, 200)) doc.blocks.push({ kind: 'p', text: Object.values(r).join(' | ').slice(0, 600), path: [d.name] }); }
  doc.lang = langOf(doc.blocks.filter(b => !b.edge).map(b => b.text).join(' ').slice(0, 20000));
  const R = rank(doc, question), B = doc.blocks, { terms } = R, top = R.order[0], best = B[top];
  const missing = terms.filter(t => t.w > .5 && !t.soft && (!t.near.size || t.name && Math.max(...t.near.values()) <= .75) && !(t.id && t.df)).map(t => t.word);
  const debug = { score: best?.score.toFixed(2), cover: best?.cover.toFixed(2), terms: terms.map(t => `${t.word}:${t.weight.toFixed(2)}:${t.df | 0}:${[...t.near].sort((a, b) => b[1] - a[1]).slice(0, 5).map(x => x[0]).join('/')}`).join('  '), top: R.order.slice(0, 6).map(i => `${B[i].score.toFixed(2)} c${B[i].cover.toFixed(2)} [${B[i].path.at(-1) || ''}] ${B[i].text.slice(0, 110)}`) };
  // a code name or a proper name the page never mentions means the answer is not here
  const idGone = terms.some(t => (t.strict || t.name && !R.foreign && t.weight > R.total * .12 && !Math.max(0, ...[...t.near.values()].filter(c => c > .75))) && !(t.id && t.df));
  if (!best || best.cover < .62 || best.score < .42 || idGone) {
    const heads = [...new Set(B.filter(b => b.kind === 'h' && !b.edge && b.level < 4).map(b => b.text))].slice(0, 6).join(' · ').slice(0, 220);
    return { found: false, debug, text: `NOT FOUND on "${(doc.title || '').slice(0, 90)}".${missing.length ? ' No mention of: ' + missing.join(', ') + '.' : ' No passage covers the whole question.'}${heads ? '\nSections: ' + heads : ''}` };
  }
  const sec = b => b.path.join('\n'), taken = new Set(), groups = []; let used = 0;
  const grow = (i, room) => { // take the block, then its neighbours from the same section while they fit
    let a = i, z = i; const s = sec(B[i]); const max = Math.min(room, more ? 1500 : 560); let len = Math.min(B[i].text.length, max);
    if (B[i].kind === 'h') { while (z + 1 < B.length && B[z + 1].kind !== 'h' && len + B[z + 1].text.length < room) len += B[++z].text.length; }
    const ok = j => B[j] && !taken.has(j) && B[j].kind !== 'h' && sec(B[j]) === s && B[j].edge === B[i].edge;
    let x = i, y = i, whole = B[i].text.length; // a short section comes back whole
    if (B[i].path.length > 1) { while (ok(y + 1)) whole += B[++y].text.length; while (ok(x - 1)) whole += B[--x].text.length; }
    if (whole <= Math.min(room, 800) && groups.length === 0) { a = x; z = y; len = whole; }
    const soft = more ? room : Math.min(room, 420);
    for (;;) { if (ok(z + 1) && len + B[z + 1].text.length <= soft) len += B[++z].text.length; else if (ok(a - 1) && len + B[a - 1].text.length <= soft) len += B[--a].text.length; else break; }
    for (let j = a; j <= z; j++) taken.add(j); used += len; groups.push([a, z, max]); };
  grow(top, limit);
  // a second or third passage only when it brings something the first lacks, or nearly ties with it
  const covered = terms.map((_, k) => Math.max(...[...taken].map(j => B[j].hit[k])));
  for (const i of R.order.slice(1, 40)) {
    if (groups.length >= (more ? 6 : 3) || used > limit * .75) break;
    if (taken.has(i)) continue; const b = B[i], adds = terms.some((t, k) => t.weight > R.total * .12 && b.hit[k] > covered[k] + .25);
    if (!(more || (adds && b.score > best.score * .6) || (sec(b) === sec(best) && b.kind !== 'h' && Math.abs(i - top) < 5 && groups.length < 2 && b.score > best.score * .85) || (R.compare && b.score > best.score * .8 && groups.length < 2))) continue;
    if ([...taken].some(j => B[j].text === b.text)) continue;
    grow(i, limit - used); terms.forEach((_, k) => covered[k] = Math.max(covered[k], ...[...taken].map(j => B[j].hit[k])));
  }
  groups.sort((x, y) => x[0] - y[0]);
  let text = doc.title.slice(0, 80), last = null;
  for (const [a, z, max] of groups) { const p = B[a].path.filter(h => !doc.title.startsWith(h)).slice(-2).join(' > '); if (p !== last && p) text += '\n# ' + p; else if (last !== null) text += '\n…'; last = p;
    for (let j = a; j <= z; j++) text += '\n' + trim(B[j], R, max); }
  // say which part of the question this text does not touch, so a near miss does not pass for an answer
  const gap = terms.filter((t, k) => t.weight > R.total * .1 && t.w > .5 && !t.soft && !R.foreign && covered[k] < .5 && ![...taken].some(j => B[j].path.some(p => R.touches(k, p))) && !R.touches(k, doc.title)).map(t => t.word);
  if (gap.length) text += `\n[not in this text: ${gap.join(', ')}]`;
  return { found: true, debug: { ...debug, gap }, text: text + (more ? '' : '\n[--more for the text around this]') };
}
