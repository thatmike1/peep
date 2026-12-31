// builds the passage around a block that would answer one part of the question, then judges that passage:
// full (says it), partial (says some of it), or none. only the text that will be printed is judged.
import { coversRow } from './context.js';
import { sentences, together, NEG, WORD, stem, KINDS, rivals, closed, MOST, LEAST } from './lex.js';
import { isKind, tied, phrase, entry } from './rank.js';
import { claim, trait, vacant } from './claim.js';
import { line, bullet } from './view.js';
import { bareStretch, stretch, ENDS, countsHeads, doer, dayTold, holds, HOLD } from './frame.js';
import { joined, leans, MOCK, STALE } from './unit.js';
import { another } from './holds.js';

const BACK = /^(?:it|its|this|that|these|those|they|them|their|he|she|we|such|otherwise|if (?:this|so|not|it|they)|in (?:this|that|such) case|then|here|for (?:this|that)|the (?:latter|former|same|default|maximum|minimum|limit)|also|to (?:this|do this|do so)|toto|ta|ten|to|tyto|tím|tato|v tom)\b/i;
const INNER = /\b(?:it|them|they|this|these|those)\b/i;
const ON = /^(?:however|but|except|unless|only|although|though|yet|note|otherwise|this|these|it|instead|in (?:this|that) case|if not|exceptions?|warning|caution|important|ale|avšak|pouze|kromě|výjimk\p{L}*)\b/iu;
const LIMITS = /^(?:however|but|except|unless|only|note|exceptions?|warning|caution|important|this (?:does|only|is not|applies)|applies|does not|not )\b/i;
const TEASER = /\b(?:see (?:also|below|the)|later in this|as (?:described|explained|shown) (?:below|in)|(?:following|next) (?:section|chapter|example)s?|serve different purposes|learn (?:more|about)|read more|in this (?:guide|article|tutorial|section)|(?:this|the following|the next) (?:section|chapter|document|page|article|guide)s? (?:defines?|describes?|explains?|covers?|lists?|discuss\p{L}*|specif\p{L}*|shows?)|we(?:'|’)ll (?:see|look|cover)|you(?:'|’)ll see)\b/iu;

const SOURCES = /^(?:\d[\d.]*\s+)?(?:references?|notes|bibliography|external links|further reading|see also|citations?|sources|footnotes|reference|poznámky|literatura|externí odkazy|odkazy|související články|zdroje)\s*$/i;
const row = line;
const size = ev => [...ev.lines.values()].reduce((a, l) => a + l.length + 1, 0);

// the sentences of a long paragraph that carry the answer, with the ones they lean on. never cuts inside a sentence
// unless one sentence alone is longer than a screen, and then it says so.
function focus(ix, part, b, ctx, max) {
  if (b.text.length <= Math.min(max, 640)) return { text: row(b), cut: false };
  if (b.kind === 'pre' && !b.prose) return code(part, b, max);
  const S = sentences(b.text), hits = S.map(s => part.match(s)), { terms, total } = part;
  if (S.length === 1) return long(part, b.text, max);
  const val = S.map((s, j) => terms.reduce((a, t, k) => a + (t.soft && !t.implied ? 0 : t.weight) * Math.max(hits[j][k], ctx[k] * .6), 0) / total + (part.kind && isKind(part, s) ? (hits[j].some(x => x > .6) ? .5 : .25) : 0) + (part.neg && NEG.test(s) ? .1 : 0));
  let a = val.indexOf(Math.max(...val)), z = a, len = S[a].length; const fits = j => S[j] && len + S[j].length <= max;
  const lacks = () => terms.map((t, k) => k).filter(k => !terms[k].soft && ctx[k] < .55 && !S.slice(a, z + 1).some((_, j) => hits[a + j][k] > .55));
  for (let n = 0; n < 3 && a > 0; n++) { const need = lacks(); if ((BACK.test(S[a]) || (INNER.test(S[a]) && need.length) || need.some(k => hits[a - 1][k] > .55)) && fits(a - 1)) len += S[--a].length; else break; }
  for (let n = 0; n < 3 && z < S.length - 1; n++) { const need = lacks(); if ((ON.test(S[z + 1]) || leans(S[z + 1]) || need.some(k => hits[z + 1][k] > .55)) && fits(z + 1)) len += S[++z].length; else break; }
  // a definition is rarely over after one sentence
  for (const least = part.does || part.define ? 520 : 260; S[z + 1] && len + S[z + 1].length <= least;) len += S[++z].length;
  // a term still missing may sit a few sentences off: reach for it when the whole stretch fits
  for (const k of lacks()) { let best = -1; hits.forEach((h, j) => { if (h[k] > .55 && (best < 0 || Math.abs(j - a) < Math.abs(best - a))) best = j; }); if (best < 0) continue; const x = Math.min(a, best), y = Math.max(z, best), l = S.slice(x, y + 1).reduce((s, t) => s + t.length, 0); if (l <= max) { a = x; z = y; len = l; } }
  if (len > max * 1.6) return long(part, S.slice(a, z + 1).join(' '), max);
  return { text: bullet(b) + (a > 0 ? '… ' : '') + S.slice(a, z + 1).join(' ') + (z < S.length - 1 ? ' …' : ''), cut: false };
}
// one endless sentence: keep its opening, which sets the scope, and the stretch around the answer, on word borders
function long(part, text, max) {
  if (text.length <= 1500) return { text, cut: false };
  const words = [...text.matchAll(/\S+/g)], seen = words.map((w, j) => { const span = words.slice(Math.max(0, j - 8), j + 9).map(x => x[0]).join(' '); return part.match(span).reduce((a, h, k) => a + h * part.terms[k].weight, 0) + (part.kind && isKind(part, span) ? part.total * .5 : 0); });
  const at = seen.lastIndexOf(Math.max(...seen)); let a = at, z = at, len = words[at][0].length;
  // whole words only, a little more before the answer than after it, where the scope usually stands
  for (;;) { const up = a > 0 && words[at].index - words[a - 1].index < max * .7, dn = z < words.length - 1 && words[z + 1].index + words[z + 1][0].length - words[at].index < max * .5; if (up) a--; if (dn) z++; if (!up && !dn) break; }
  let lead = -1; while (words[lead + 1] && words[lead + 1].index + words[lead + 1][0].length <= 200) lead++;
  const end = w => w.index + w[0].length, open = a <= lead + 1 ? '' : lead >= 0 ? text.slice(0, end(words[lead])) + ' … ' : '… '; if (!open) a = 0;
  return { text: open + text.slice(words[a].index, end(words[z])) + (z < words.length - 1 ? ' …' : ''), cut: 'the sentence is longer than what is shown' };
}
function code(part, b, max) {
  // a question about one setting needs its lines, a "how do I" needs the whole snippet
  const room = part.how ? Math.max(max, 1300) : 700; if (b.text.length <= room) return { text: row(b), cut: false };
  const L = b.text.split('\n'), v = L.map(l => part.match(l).reduce((a, h, k) => a + h * part.terms[k].weight, 0));
  let a = v.indexOf(Math.max(...v)), z = a, len = L[a].length;
  for (;;) { const up = a > 0 && len + L[a - 1].length < room, dn = z < L.length - 1 && len + L[z + 1].length < room; if (!up && !dn) break; if (dn && (!up || z - a < 60)) len += L[++z].length + 1; else len += L[--a].length + 1; }
  return { text: (a ? '…\n' : '') + L.slice(a, z + 1).join('\n') + (z < L.length - 1 ? '\n…' : ''), cut: part.how ? 'the code is longer than what is shown' : '' };
}

export function gather(ix, part, i, room) {
  const { B } = ix, b = B[i]; if (!b || b.kind === 'summary') return null;
  if (b.kind === 'h') return headline(ix, part, i, room);
  const ev = { at: i, lines: new Map(), side: new Set(), cut: '', path: b.path };
  const same = j => B[j] && B[j].under === b.under && together(B[j], b) && B[j].kind !== 'h' && !!B[j].hidden === !!b.hidden && B[j].by === b.by, akin = j => same(j) && B[j].label === b.label && B[j].kind !== 'dt' && !B[j].asks && B[j].table === b.table;
  const put = (j, text = row(B[j]), side = true) => { if (!ev.lines.has(j)) { ev.lines.set(j, text); if (side) ev.side.add(j); } };
  // rows laid out as a list: the line over them names the columns, "Version Status Released End of support"
  const captions = (j, i) => { if (/[.!?:]\W*$/.test(B[j].text)) return false; const h = part.match(B[j].text), own = part.match(B[i].text); return part.terms.some((t, k) => !t.soft && h[k] >= .7 && own[k] < .55); };
  // a term or an accordion question stands for the text after it
  if (b.kind === 'dt' || b.asks) { let j = i + 1; while (B[j]?.kind === 'dt' && b.kind === 'dt') j++; if (same(j) && B[j].label?.includes(b.text)) { const e = gather(ix, part, j, room); return e; } if (b.kind === 'dt') return null; }
  const near = part.match(b.path.at(-1) || ''), up = part.match(b.path.slice(0, -1).join('\n')), label = part.match(b.label || '');
  // a row does not repeat what the whole page is about
  const said = part.match(b.text), title = b.cells || b.text.length < 110 || /^(?:phone|email)$/.test(part.kind) ? part.inTitle.map((x, k) => { const t = part.terms[k]; return !t.name && !t.id && !t.want && !t.verb && !t.opt && !t.byKind && !t.unit && said[k] < .55 && !KINDS.bytes('1 ' + t.word) && t.df > 9 && t.df > B.length * .03 ? Math.max(x, b.cells ? .8 : .75) : x; }) : part.inTitle;
  const ctx = part.terms.map((_, k) => Math.max(near[k] * .9, up[k] * .75, label[k] * .95, title[k] * .75));

  // "the last field": the whole run of them, in order
  if (part.nth && b.kind !== 'tr' && b.under >= 0) { let left = 1200; for (let j = b.under + 1; B[j] && B[j].kind !== 'h'; j++) { left -= B[j].text.length; if (left < 0) { ev.cut = 'more lines'; break; } put(j, row(B[j]), j !== i); } if (ev.lines.has(i)) return judge(ix, part, ev, { near, up, label, title }); ev.lines.clear(); ev.side.clear(); ev.cut = ''; }
  if (b.kind === 'tr') {
    let a = i, z = i; while (B[a - 1]?.table === b.table) a--; while (B[z + 1]?.table === b.table) z++;
    let h = a; while (h < z && B[h].head) h++;
    // no marked header: a first row of short labels above rows with figures reads as one
    if (h === a && z - a > 1 && i > a && B[a].cells.length > 1 && B[a].cells.length === b.cells.length && B[a].cells.slice(1).every(c => c && c.length < 40 && !/^\W*\d/.test(c)) && (b.cells.length > 2 || /\d/.test(b.cells[1]))) h = a + 1;
    for (let j = a; j < h; j++) put(j);
    ev.heads = Array.from({ length: h - a }, (_, x) => B[a + x]);
    // a timetable: every row begins with a time, and a question that names none of them is about them all
    const TIME = /^\W*(?:[01]?\d|2[0-3])[:.][0-5]\d(?!\d)/, times = h > a && z > h && TIME.test(b.cells[0]) && !TIME.test((part.text.match(/(?<![\d:.])\d{1,2}[:.]\d\d(?![\d:.])/) || [''])[0]) && /^\W*(?:when|what times?|at what times?|which|how often|kdy|v kolik)(?!\p{L})/iu.test(part.text) && B.slice(h, z + 1).every(x => x.group || TIME.test(x.cells?.[0] || '')) && !part.terms.some((t, k) => !t.soft && !t.light && !t.want && said[k] >= .7);
    if ((part.lists || times) && z - i < 400) { let left = Math.max(room, 1800), n = 0; for (let j = h; j <= z; j++) { left -= B[j].text.length + 1; if (left < 0) { n = z - j + 1; break; } put(j, row(B[j]), j !== i); } if (n) ev.cut = n + ' more rows'; }
    for (let j = i - 1; j >= h; j--) if (B[j].group && coversRow(B[j], b)) { put(j); break; }
    if (!ev.lines.has(i)) put(i, row(b), false);
    if (B[a - 1]?.kind === 'caption') a--;
    if (a > 0 && B[a - 1].kind === 'p' && B[a - 1].text.length < 200 && /:$/.test(B[a - 1].text) && same(a - 1)) put(a - 1);
  } else {
    const f = focus(ix, part, b, ctx, Math.min(room, 760)); if (f.cut) ev.cut = f.cut;
    put(i, f.text, false);
    if (b.list) {
      for (let j = b.parent ?? -1; j >= 0 && B[j]; j = B[j].parent ?? -1) put(j);
      const mate = x => x?.lists?.[0] === b.lists[0]; let a = i, z = i; while (mate(B[a - 1])) a--; while (mate(B[z + 1])) z++;
      const intro = same(a - 1) && B[a - 1].kind !== 'pre' && (/:$/.test(B[a - 1].text) || B[a - 1].kind === 'p' && B[a - 1].text.length < 240 && (a === i || captions(a - 1, i))) ? a - 1 : -1;
      if (intro >= 0) put(intro, B[intro].text.length > 500 ? '… ' + sentences(B[intro].text).at(-1) : row(B[intro]));
      // the asked list is the one this item stands in, with all that hangs under its items
      if (part.lists || (part.neg && intro >= 0 && NEG.test(B[intro].text))) { const own = x => x?.lists?.includes(b.list); let c = i, y = i; while (own(B[c - 1])) c--; while (own(B[y + 1])) y++; follow(c, y); }
    }
    if (b.kind === 'pre' && !b.prose) { if (same(i - 1) && B[i - 1].kind !== 'pre') put(i - 1, B[i - 1].text.length > 420 ? '… ' + sentences(B[i - 1].text).slice(-2).join(' ') : row(B[i - 1])); }
    if ((/:$/.test(b.text) || (b.text.length > 25 && !/[.!?…)"”\d]$/.test(b.text) && (B[i + 1]?.kind === 'pre' || B[i + 1]?.list) && !b.list)) && same(i + 1)) { const n = B[i + 1]; let z = i + 1; if (n.list) while (B[z + 1]?.lists?.[0] === n.lists[0]) z++; else if (n.table) while (B[z + 1]?.table === n.table) z++; else if (n.kind === 'pre') while (same(z + 1) && B[z + 1].kind === 'pre' && z - i < 2) z++; follow(i + 1, z); }
  }
  // a list or table belongs together: either all of it, or say how much is missing
  function follow(a, z) { let left = Math.max(room - size(ev), 1500); for (let j = a; j <= z; j++) { if (ev.lines.has(j)) continue; const t = B[j].kind === 'pre' && !B[j].prose ? code(part, B[j], 1300) : { text: row(B[j]) }; left -= t.text.length + 1; if (left < 0) { ev.cut = `${z - j + 1} more ${B[j].table ? 'rows' : 'lines'}`; break; } put(j, t.text); if (t.cut) ev.cut = t.cut; } }
  // code that calls something set up in an earlier block of the same section is no use without it
  for (const j of [...ev.lines.keys()]) if (B[j].kind === 'pre' && !B[j].prose) {
    const uses = new Set(B[j].text.match(/[A-Za-z_$][\w$]*/g)), own = names(B[j].text);
    for (let p = j - 1; p >= 0 && B[p].under === B[j].under; p--) if (B[p].kind === 'pre' && !B[p].prose && !ev.lines.has(p) && [...names(B[p].text)].some(n => uses.has(n) && !own.has(n))) { if (B[p].text.length < 900) put(p); else ev.cut ||= 'the code uses names set up in an earlier block'; }
  }
  if (b.label) for (let j = i - 1; j >= Math.max(0, i - 40); j--) if (!ev.lines.has(j) && (B[j].kind === 'dt' || B[j].kind === 'summary' || B[j].asks) && b.label.includes(B[j].text.slice(0, 200))) { put(j); if (B[j - 1]?.kind !== 'dt' && !b.label.includes(' > ')) break; } else if (B[j].kind === 'h') break;
  // an entry opens with what the thing is: a remark further down does not stand without it
  if (b.label && b.kind !== 'tr') { const j = [...ev.lines.keys()].filter(j => j < i).sort((x, y) => y - x).find(j => B[j].kind === 'dt'); if (j !== undefined && j + 1 < i && B[j + 1].label === b.label && !ev.lines.has(j + 1)) { const S = sentences(B[j + 1].text); let t = S[0]; for (let k = 1; k < S.length && t.length + S[k].length < 420; k++) t += ' ' + S[k]; if (t.length < 700) put(j + 1, B[j + 1].text.length <= t.length + 2 ? row(B[j + 1]) : t + ' …'); } }
  // a small table of facts about one thing ("Syntax", "Default") is explained in the paragraph below it
  if (b.kind === 'tr' && !ev.heads?.length && !part.kind) { let a = i, z = i; while (B[a - 1]?.table === b.table) a--; while (B[z + 1]?.table === b.table) z++; if (z - a < 6) { for (let j = a; j <= z; j++) put(j); for (let j = z + 1, n = 0; n < 3 && B[j]?.kind === 'p' && B[j].under === b.under && B[j].text.length > 40 && size(ev) + B[j].text.length < room; j++, n++) put(j); } }
  // two neighbours are read together only where one leans on the other or both are pieces of one card
  const linked = (a, z) => { for (let j = a; j < z; j++) if (!joined(B, j, j + 1)) return false; return true; };
  // what is still open may stand right next to it: the plan above its price, the sentence after the list
  const body = () => [...ev.lines.keys()].map(j => ev.lines.get(j)).join('\n');
  if (b.kind !== 'tr') for (let n = 0; n < 3; n++) {
    const have = part.match(body()), open = part.terms.map((_, k) => k).filter(k => !part.terms[k].soft && !part.terms[k].light && have[k] < .55 && ctx[k] < .55), kind = !isKind(part, body());
    if (!open.length && !kind) break;
    let best = null; for (const j of [i - 1, i + 1, i - 2, i + 2, i - 3, i + 3]) { if (!akin(j) || ev.lines.has(j) || B[j].text.length > 520 || !linked(Math.min(i, j), Math.max(i, j))) continue; const gain = open.filter(k => (part.own[j][k] || 0) > .55).length + (kind && isKind(part, B[j].text) ? 1 : 0) - Math.abs(j - i) * .1; if (gain > .3 && (!best || gain > best.gain)) best = { gain, j }; }
    if (!best) break;
    const lo = Math.min(best.j, i), hi = Math.max(best.j, i); let add = 0; for (let j = lo; j <= hi; j++) if (!ev.lines.has(j)) add += B[j].text.length;
    if (add + size(ev) > Math.max(room, 900)) break; for (let j = lo; j <= hi; j++) put(j);
  }
  // a line that leads up to code or a list is nothing without it
  for (const j of [...ev.lines.keys()]) { const t = B[j], n = B[j + 1]; if (t.kind !== 'pre' && t.kind !== 'tr' && t.kind !== 'dt' && !t.asks && same(j + 1) && !ev.lines.has(j + 1) && t.text.length > 25 && !/[.!?…)"”\d]$/.test(t.text) && (n.kind === 'pre' && !n.prose)) { let z = j + 1; const c = code(part, n, 1300); if (size(ev) + c.text.length < room + 900) { put(z, c.text); if (c.cut) ev.cut ||= c.cut; } } }
  const last = Math.max(...ev.lines.keys()); if (same(last + 1) && LIMITS.test(B[last + 1].text) && B[last + 1].text.length < 320 && b.kind !== 'tr') put(last + 1);
  return judge(ix, part, ev, { near, up, label, title });
}
// "which challenge types are there": the sections "HTTP challenge", "DNS challenge", "TLS-ALPN challenge" are the list
export function sections(ix, part) {
  if (!part.lists || part.nth || part.kind) return null; const { B } = ix, asked = part.terms.map((t, k) => k).filter(k => part.terms[k].want && !part.terms[k].name), groups = new Map(); if (!asked.length) return null;
  B.forEach((b, i) => { if ((b.kind !== 'h' && b.kind !== 'dt') || b.edge || b.text.length > 70) return; const last = (b.text.match(WORD) || []), h = part.match(last.at(-1) || ''); if (last.length < 2 || last.length > 6 || /[_.]\p{L}|\p{Ll}\p{Lu}/u.test(b.text) || !asked.some(k => h[k] >= .85)) return; const key = b.kind + '|' + (b.level || 0) + '|' + b.path.join('|'); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(i); });
  let top = null; for (const g of groups.values()) { const names = new Set(g.map(i => B[i].text)); if (names.size < 2 || names.size > 14) continue; const here = part.match([...g.map(i => B[i].text), ...B[g[0]].path, ix.title].join('\n')), open = part.terms.filter((t, k) => !t.soft && !t.light && !t.opt && !(t.verb && /^(?:support|exist|availabl|list|offer|us|us|includ|provid)$/.test(t.key)) && here[k] < .55 && !asked.includes(k)); if (open.length) continue; if (!top || names.size > top.lines.size) top = { at: g[0], lines: new Map(g.map(i => [i, B[i].text])), side: new Set(), cut: '', path: B[g[0]].path, state: 'full', gaps: [], usual: [], covered: 1, anchor: 1, score: names.size > 2 ? 3.1 : 2.75 }; }
  return top;
}
// the figure stands in the heading itself ("$9.99 / month"): the heading and the lines right under it
function headline(ix, part, i, room) {
  const { B } = ix, b = B[i], ev = { at: i, lines: new Map([[i, b.text]]), side: new Set(), cut: '', path: b.path }; let n = 0;
  for (let j = i + 1; B[j] && B[j].kind !== 'h' && n < 350 && j < i + 14; j++) { if (B[j].text.length > 300) break; n += B[j].text.length; ev.lines.set(j, row(B[j])); ev.side.add(j); }
  return judge(ix, part, ev, { near: part.match(b.path.at(-1) || ''), up: part.match(b.path.slice(0, -1).join('\n')), label: part.match(''), title: part.inTitle });
}
const names = t => new Set([...t.matchAll(/(?:^|\n|\b(?:const|let|var|def|class|function|import|as)\s+)[ \t]*([A-Za-z_$][\w$]{2,})(?=\s*(?:=[^=]|\(|:|$|\n))/g)].map(m => m[1]));

// how close the figure stands to the words it is asked about: 1 beside them, towards 0 the further off
function beside(part, text, apart = []) {
  const w = text.slice(0, 1600).match(/[^\s|]+/g) || [], ks = part.terms.map((t, k) => k).filter(k => (!part.terms[k].soft || part.terms[k].implied) && !apart.includes(k)), at = ks.map(() => []); let best = 0;
  w.forEach((x, i) => { const h = part.match(x); ks.forEach((k, n) => { if (h[k] >= .7) at[n].push(i); }); });
  const sum = ks.reduce((a, k) => a + part.terms[k].weight, 0) || 1;
  for (let i = 0; i < w.length; i++) { const span = w.slice(i, i + 2).join(' '); if (!isKind(part, w[i]) && !(isKind(part, span) && !isKind(part, w[i + 1] || ''))) continue;
    let v = 0; ks.forEach((k, n) => { let d = 99; for (const j of at[n]) d = Math.min(d, Math.abs(j - i)); if (d < 99) v += part.terms[k].weight / (1 + d / 7); });
    // "over 1300 m" is a bound, "1324 m" is the figure
    if (/^(?:over|above|under|below|than|nearly|almost|exceed\p{L}*|přes\p{L}*|nad|pod|skoro|téměř|up|least)$/iu.test(w[i - 1] || '') && !part.cap && !/^(?:maximum|minimum|limit)/.test(part.terms.map(t => t.key).join(' '))) v *= .55; best = Math.max(best, v / sum); }
  return best;
}
// a heading or term that says just what was asked for, and little else, names the answer under it
const VAGUE = new Set(['valu', 'overview', 'general', 'detail', 'optional', 'optionat', 'note']);
function naming(part, text, title) {
  if (!text) return 0; text = text.replace(/^\s*\d+(?:\.\d+)*\.?\s+(?=\D)/, ''); const hit = part.match(text), hard = part.terms.map((t, k) => k).filter(k => !part.terms[k].soft && title[k] < .8); if (!hard.length) return 0;
  const words = [...new Set((text.match(WORD) || []).map(stem))].filter(s => s.length > 1 && !VAGUE.has(s) && !/^(the|and|for|with|of|to|in|on)$/.test(s)), ours = words.filter(s => part.match(s).some(h => h >= .7)).length;
  if (part.terms.some((t, k) => (t.num || t.qty || (t.id && t.strict)) && !t.soft && hit[k] === 1)) return .9;
  const share = words.length ? ours / words.length : 0, got = hard.reduce((a, k) => a + (hit[k] >= .7 ? part.terms[k].weight : 0), 0) / hard.reduce((a, k) => a + part.terms[k].weight, 0);
  return share * got;
}
// "Dinah was the cat": a name next to the thing whose name is asked for
const PLAIN = /^(?:The|A|An|It|I|He|She|They|We|You|And|But|This|That|In|On|At|If|When|What|Who|How|So|No|Yes|Then|There|Oh|Well|Of|For|Its|My|His|Her)$/;
const properNear = (part, text) => { const w = text.match(/[\p{L}\p{N}'’]+|[.!?]/gu) || []; for (let i = 0; i < w.length; i++) { if (!/^\p{Lu}\p{Ll}+/u.test(w[i]) || PLAIN.test(w[i].replace(/['’].*/, '')) || part.match(w[i + 1] || '').some((h, k) => h >= .8 && !part.terms[k].name) || part.match(w[i]).some(h => h > .5)) continue; for (let j = Math.max(0, i - 3); j <= Math.min(w.length - 1, i + 3); j++) if (j !== i && part.match(w[j]).some((h, k) => h >= .8 && !part.terms[k].soft && !part.terms[k].name)) return true; } return false; };

// is the figure said about this name: in the same sentence, or in one that goes on from it without a subject of its own
const BARE = /^(?:The|A|An|In|On|At|If|When|For|With|Each|Every|All|Any|Both|You|We|There|To|By|From|Up|Per|No|Only|Its?|This|These|Those|They|He|She|His|Her|Their)$/;
function belongs(ix, part, k, text) {
  const S = text.split('\n').flatMap(l => sentences(l)), has = S.map(s => part.match(s)[k] >= .7), first = has.indexOf(true); if (first < 0) return true;
  return S.some((s, i) => { if (!isKind(part, s)) return false; if (has[i]) return true; if (i < first) return false;
    const w = s.replace(/^[-…\s]+/, '').match(WORD) || [], own = w.find(x => !BARE.test(x)) || ''; if (BACK.test(s) || !/^\p{Lu}/u.test(own) || part.match(own).some(h => h >= .7)) return true;
    return ix.stems.has(stem(own)) && ix.B.some(b => new RegExp(`(?<![\\p{L}])${own.toLowerCase()}(?![\\p{L}])`, 'u').test(b.text)) || /s$/.test(own); });
}
// "Refresh tokens are credentials used to ...": the sentence is about the thing itself
// "how long is the ferry ride", and it "lasts 2 hours": the line need not say long. "took 7 years to build" and "lasts 20 years" tell another thing of it
const LASTING = /(?<!\p{L})(?:lasts?|takes?|runs?(?:\s+for)?|goes\s+on\s+for)\s+(?:\p{L}+\s+){0,2}?(\d[^.;]*)/iu, UNLIKE = /^\S+\s+(?:(?:to|or|and|-|–)\s+\S+\s+)?(?:months?|years?|\S+\s+to\s+\p{L})/iu;
const lasting = (part, text) => part.of?.includes('duration') && /(?<!\p{L})how long (?:is|are)(?!\p{L})/iu.test(part.text) && sentences(text).some((s, k, S) => { const m = LASTING.exec(s); return !!m && !UNLIKE.test(m[1]) && KINDS.duration(m[1].slice(0, 30)) && !another(S, k, w => part.match(w).some(v => v >= .7)); });
const defines = (part, text) => { const m = /^\W*(?:(?:the|an?)\s+)?([^.,;:]{2,60}?)\s+(?:is|are|means|refers? to|stands for|je|jsou)\b/iu.exec(text); return !!m && (m[1].match(WORD) || []).every(w => part.match(w).some(h => h >= .7)); };

// "pinched by the Hatter"
const AGENT = /(\p{L}+(?:ed|en|wn|ne|lt|pt|nt|de|t|n))\s+(?:\p{L}+ )?by\s+(?:the |an? )?\p{Lu}\p{L}+/u;
// somebody: two capitalised words together, a title or a role with a name, or a pronoun of a person
const NAMED = /\p{Lu}[\p{L}.'’-]*\s+(?:(?:de|van|von|der|la)\s+)?\p{Lu}\p{Ll}+|\b(?:by|the|said|sir|mr|mrs|dr)\s+\p{Lu}\p{Ll}+|(?<!\p{L})(?:he|she|they|we|I|members?|team|people|anyone|everyone|users?|students?|citizens?|customers?|developers?|patients?|editors?|authors?)(?!\p{L})/u;
// who did it, going by how the sentence is built: "V-ed by X", "X V-ed it", "its V-er X". "designed for X" and "was designed in 1950"
// name no designer
const BE = /^(?:is|are|was|were|be|been|being|je|byl\p{L}?|jsou)$/iu;
function maker(part, s, act) {
  const w = s.match(/[\p{L}\p{N}'’.-]+|[,;:|]/gu) || [], hit = w.map(x => part.match(x)), T = part.terms, verb = T.map((t, k) => k).filter(k => T[k].verb || T[k].role === 'verb' || k === 0 && !T[k].name), ours = i => hit[i].some((h, k) => h >= .7 && !verb.includes(k)), name = i => /^\p{Lu}/u.test(w[i]) && !ours(i) && !BARE.test(w[i]);
  return w.some((x, i) => { if (!verb.some(k => hit[i][k] >= .7)) return false;
    const by = w.slice(i + 1, i + 7).findIndex(y => /^(?:by|od)$/i.test(y)); if (by >= 0) { const who = w.slice(i + by + 2, i + by + 5).join(' '); if (who && !/^(?:default|hand|using|means|way|\p{L}+ing)(?!\p{L})/iu.test(who)) return true; }
    if (/(?:er|or|ers|ors|author|architect|autor\p{L}*|tel|telka)$/iu.test(x)) return !act && w.some((_, j) => j !== i && name(j));
    let p = i - 1; while (p >= 0 && /ly$|^(?:also|first|then|later|has|had|have)$/i.test(w[p])) p--;
    // for somebody's deed: a name, then the verb itself and not the noun made of it
    // "memberships run until": more than one of a thing, with the plain verb
    if (p === 0 && /[^s]s$/.test(w[0]) && T.some(t => t.key === x.toLowerCase() || t.word.toLowerCase() === x.toLowerCase() + 's')) return false;
    if (act && !(p >= 0 && name(p) && /^\p{Lu}\p{Ll}/u.test(w[p]) && !/(?:[ts]ion|ment|ing|[ae]nce|al)$/i.test(x))) return false;
    if (p < 0 || BE.test(w[p]) || !/(?:ed|t|de|w|n|g|k|d|la|l|li)$/iu.test(x)) return false;
    return /^(?:he|she|they|we|I|who)$/i.test(w[p]) || !ours(p) && /\p{L}/u.test(w[p]) && !/^(?:and|or|to|the|a|an|of|in|for|not)$/i.test(w[p]); });
}
// a bare figure, also with a power of ten: "2.3 · 10^19"
const FIGURE_ONLY = /^\W*\d[\d.,–-]*(?:\s?[·×x*]\s?10\s?\^?\s?[-−]?\d+|e[-+]?\d+)?\W*$/iu;
const NUMERAL = /^(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve|half|dvou|tří|čtyř)-/iu;
const FIGURE = /^(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|dozens?|hundreds?|jed\p{L}+|dv[aě]|tři|čtyři|pět|šest|sedm|osm|devět|deset)$/iu;
// may it be done or not
const STATUS = /(?<!\p{L})(?:allow\p{L}*|permit\p{L}*|can|cannot|may|must|forbid\p{L}*|forbidden|prohibit\p{L}*|bann?(?:ed|s)?|no|not|never|only|welcome|accept\p{L}*|valid|free to|able to|possible|required?|smí|smějí|nesmí|nesmějí|může|mohou|nemůže|lze|nelze|povolen\p{L}*|dovolen\p{L}*|zakázán\p{L}*|zákaz|možn\p{L}*|\p{L}+n['’]t)(?!\p{L})/iu;
const DUTY = /(?<!\p{L})(?:need\p{L}*|must|requir\p{L}*|ha(?:ve|s) to|essential|necessary|compulsory|mandatory|obligatory|optional|voluntary|recommended|advis\p{L}+|only|if|should|free|nutn\p{L}*|povinn\p{L}*|musí\p{L}*|třeba|nemusí\p{L}*|vyžad\p{L}*|doporuč\p{L}*)(?!\p{L})/iu;
const WHY = /\b(?:why|reasons?|rationale|motivation|background|proč|důvod\p{L}*)\b/iu;
// "1600 columns": a written figure right before the thing that is counted
const counted = (part, text) => [...text.matchAll(/(?<![\p{L}\d.,])(\d[\d,. ]*)\s+(\p{L}+)/gu)].some(m => isKind(part, m[1]) && part.match(m[2]).some((h, k) => h >= .8 && part.terms[k].want));
// "at most one identity column" counts identity columns, not columns
const narrower = (part, text) => { let own = 0, other = 0; for (const m of text.matchAll(/(?<![\p{L}\d.,])(?=([\d][\d,. ]*|\p{L}+)\s+(\p{Ll}+)(?:\s+(\p{Ll}+))?)/gu)) { if (!isKind(part, m[1])) continue; const h = w => !!w && part.match(w).some((x, k) => x >= .8 && part.terms[k].want), known = w => part.match(w).some(x => x >= .7); if (h(m[2])) own++; else if (h(m[3]) && !known(m[2])) other++; } return other > 0 && !own; };
// things that happen to something: that it was bought in 2019 does not say when it was founded
const EVENTS = ['found establish start incorporat creat launch open set', 'publish releas launch issu introduc', 'born', 'die death', 'acquir buy purchas sold', 'updat modify revis edit chang', 'clos end stop discontinu retir remov', 'announc'].map(g => new Set(g.split(' ')));
const otherEvent = (key, set) => { const mine = EVENTS.filter(g => g.has(key)); return mine.length > 0 && !mine.some(g => [...g].some(x => set.has(x))) && EVENTS.some(g => !mine.includes(g) && [...g].some(x => set.has(x))); };
// "the default is null": says it in so many words
const states = (part, text) => part.terms.some((t, k) => t.want && !t.soft && sentences(text).some(s => { const w = s.match(/[\p{L}\p{N}'’_-]+|[:=]/gu) || []; return w.some((x, i) => (/^(?:is|are|je|jsou)$/.test(x) || (i < 5 && /^[=:]$/.test(x))) && [1, 2].some(d => part.match(w[i - d] || '')[k] >= .7) && part.match(s).filter((h, j) => h >= .55 && !part.terms[j].soft).length >= part.terms.filter(t => !t.soft).length * .6); }));
// a line under somebody's name, on a page where the headings beside it are names as well: "Idris Falk", and below it what he does
const PERSON = /^(?:(?:Dr|Prof|Mgr|Ing|Mr|Mrs|Ms)\.?\s+)*\p{Lu}[\p{L}'’-]+(?:\s+(?:\p{Lu}[\p{L}'’.-]*|de|van|von|der|la|da|di|bin|al))*\s+\p{Lu}[\p{L}'’-]+(?:,?\s+(?:\p{Lu}{2,4}|PhD|Jr\.?))?$/u;
export function personal(ix, b, part) { const h = ix.B[b.under]; if (!h || !PERSON.test(h.text) || part.terms.some(t => !t.soft && h.text.toLowerCase().includes(t.key))) return false; const L = ix.B.filter(x => x.kind === 'h' && x.level === h.level && !x.edge && (x.path || []).join('\n') === (h.path || []).join('\n')); return L.length > 1 && L.filter(x => PERSON.test(x.text)).length >= L.length * .7; }
export function judge(ix, part, ev, { near, up, label, title }) {
  const { B } = ix, b = B[ev.at], { terms, total } = part, main = ev.lines.get(ev.at), rest = [...ev.side].map(j => ev.lines.get(j)).join('\n'), headed0 = (b.path.at(-1) || '').replace(/^\s*§?\s*\d+(?:\.\d+)*\.?\s+/, ''), over = b.kind !== 'h' && /\d/.test(headed0) && part.kind && part.kind !== 'number' && isKind(part, headed0) ? headed0 : '';
  const m = part.match(main), agent = part.who && AGENT.test(main) && sentences(main).some(s => { const g = AGENT.exec(s); return g && terms.some((t, k) => t.verb && !t.soft && part.match(g[1])[k] >= .7); });
  if (part.who && !agent && /(?:^|[.,;:(|–—]\s*|\b(?:written|authored|created|made|built|designed|developed|composed|invented|founded|started|maintained|led)\s+)[Bb]y (?:the )?\p{Lu}\p{L}+/mu.test(main)) terms.forEach((t, k) => { if (t.verb && /^(?:writ|author|creat|mak|build|design|develop|compos|invent|found)$/.test(t.key)) m[k] = Math.max(m[k], .85); });
  const r = part.match(rest), status = !part.may || STATUS.test(main) || STATUS.test(b.path.at(-1) || '') || STATUS.test(rest); if (part.may && status) terms.forEach((t, k) => { if (t.status) m[k] = Math.max(m[k], .9); });
  // what the form of the statement settles by itself. a heading or a line that names the thing in question, and a stretch of time
  // with it, tells when that opens and closes. "sleeps 40" counts people. "caps are compulsory" says it of whatever one does with a cap
  const byForm = new Set();
  if (/^(?:time|date|either)$/.test(part.kind || '') || part.yes) terms.forEach((t, k) => { if (m[k] < .9 && dayTold(t.word, main)) m[k] = .9, byForm.add(k); });
  const things0 = terms.map((t, k) => k).filter(k => !terms[k].soft && !terms[k].byKind && !terms[k].light && !terms[k].verb && terms[k].role !== 'verb' && !ENDS.test(terms[k].key) && !ENDS.test(terms[k].word)), named = things0.length > 0 && things0.every(k => Math.max(m[k], near[k], label[k], title[k]) >= .7) && things0.some(k => Math.max(m[k], near[k], label[k]) >= .7), settled0 = ok => terms.forEach((t, k) => { if (!t.name && !t.id && !t.num && m[k] < .85 && ok(t)) m[k] = .85, byForm.add(k); });
  if (named && /^(?:time|date|either)$/.test(part.kind || '') && stretch(main) && bareStretch(sentences(main), w => part.match(w).some((x, k) => x >= .7 && !terms[k].soft))) settled0(t => ENDS.test(t.key) || ENDS.test(t.word));
  const room0 = holds(part.text), roomy = !!room0 && !!b.cells && ((ev.heads || []).some(h => h.cells.some((c, x) => x > 0 && room0(c || '') && /\d/.test(b.cells[x] || ''))) || b.cells.length === 2 && room0(b.cells[0]) && /\d/.test(b.cells[1])); if (roomy) settled0(t => HOLD.test(t.key));
  if (part.count) settled0(t => countsHeads(t.key, main));
  if (named && part.duty && sentences(main).some(x => /(?<!\p{L})(?:compulsory|mandatory|obligatory|required|must be (?:worn|carried|brought|used|shown|kept on)|povinn\p{L}*|nutn\p{L}*)(?!\p{L})/iu.test(x) && (things0.every(k => title[k] >= .7) || part.match(x).some((h, k) => h >= .7 && things0.includes(k) && title[k] < .7)))) settled0(t => /^(?:wear|bring|hav|us|carr|tak|show|own|nosit|mít|použív)/.test(t.key));
  // "vedoucí: jana malá" says who leads
  if (part.who) settled0(t => !t.want && doer(t.word, main));
  const has = trait(part, main); if (has === 'says') m[part.trait.at] = Math.max(m[part.trait.at], .9);
  const all = (over ? over + '\n' : '') + main + '\n' + rest;
  // "group or family": finding one is finding both
  terms.forEach((t, k) => { const o = t.or ? terms.findIndex(x => x.key === t.or) : -1; if (o >= 0) for (const a of [m, r, label, near]) a[k] = a[o] = Math.max(a[k], a[o]); });
  // text that only asks is not an answer
  // a story that quotes a question still tells something
  const told0 = main.replace(/[“"„][^”"“]*(?:[”"“]|$)/gu, ' ').length > 60 ? main.replace(/\?(?=[”"“])/gu, '.') : main, asks = (told0.match(/(?<=[\p{L}\p{N})])\?(?=["”’)]?(?:\s|$|\|))/gu) || []).length; if (asks && asks > (main.match(/[.!?|](?:\s|$|\p{Lu})/gu) || []).length * .5) return Object.assign(ev, { state: 'none', score: 0, gaps: [], covered: 0, anchor: 0, usual: [] });
  const measured = text => { if (!text) return false; if (roomy && room0(text)) return true; const h = part.match(text); return terms.some((t, k) => (t.want || t.byKind || t.implied) && h[k] >= .7); };
  // a date in a piece of sample code dates nothing
  // and the year beside a copyright sign is that of the page
  const marked = part.kind === 'date' && /©|\(c\)|\bcopyright\b/i.test(main) && !/copyright/i.test(part.text);
  let kindOk = !marked && isKind(part, part.kind === 'date' && part.strict ? [...ev.lines].filter(([j]) => B[j].kind !== 'pre' || B[j].prose).map(([, l]) => l).join('\n') + '\n' + over : all), tie = 0; const things = terms.map((t, k) => k).filter(k => !terms[k].soft && !terms[k].byKind && !terms[k].name && !terms[k].light && !terms[k].opt);
  // a sum of money tells how long nothing is
  const sum = part.of?.includes('duration') && part.of.includes('length') && KINDS.currency(main) && !KINDS.duration(main) && !KINDS.length(main); if (sum) kindOk = false;
  if (part.kind) {
    if (b.cells) {
      // the unit may stand in the column head: "Price ($)" over a bare 10
      const heads = ev.heads || []; if (!kindOk) kindOk = headUnit(part, b, heads);
      // "Age" over a bare 45
      if (!kindOk) kindOk = b.cells.some((c, x) => FIGURE_ONLY.test(c) && (heads.some(h => measured(h.cells[x]) || part.kind === 'money' && priced(h.cells[x])) || (x === 1 && b.cells.length === 2 && (measured(b.cells[0]) || part.kind === 'money' && priced(b.cells[0])))));
      tie = kindOk ? 1 : 0;
    } else for (const s of (L => L.some(s => isKind(part, s)) ? L : [main])(all.split('\n').flatMap(l => sentences(l)))) if (isKind(part, s)) { const h = part.match(s); tie = Math.max(tie, (terms.some((t, k) => t.byKind && h[k] >= .7) || part.kind === 'version' && things.length > 0 && things.every(k => title[k] >= .8) && terms.some((t, k) => (t.name || t.id) && title[k] < .7 && h[k] >= .8) || (things.length ? things.some(k => h[k] >= .7) : h.some((x, k) => x >= .7 && !terms[k].soft))) ? (part.count && !tied(part, s) ? 0 : 1) : terms.some((t, k) => (things.length ? things.includes(k) : !t.soft) && (label[k] >= .7 || near[k] >= .7 || r[k] >= .7 || m[k] >= .7)) && !(part.count && !tied(part, s)) ? .7 : 0); }
    // "when can I delete it": once something else has happened
    if (part.when && !kindOk && /(?<!\p{L})(?:once|after|until|before|as soon as|when|whenever|if|any ?time|immediately|jakmile|až|poté|když|(?:true|false|null)\s+(?:only\s+|exactly\s+)?(?:within|during|for|on|with|while|in|at|unless))(?!\p{L})/iu.test(main)) kindOk = true, tie = 1;
    if (part.kind === 'reason') { tie = kindOk ? 1 : 0; if (!kindOk && WHY.test((b.label || '') + ' ' + (b.path.at(-1) || ''))) kindOk = true, tie = 1; }
    // "and how long is it" has no word of its own to tie the figure to
    if (part.refers && kindOk && !tie && !b.cells && lasting(part, main)) tie = .7;
    if (part.strict && kindOk && !tie) kindOk = false;
  }
  if (has === 'says' && part.kind) kindOk = true, tie = 1;
  const long = !b.cells && kindOk && lasting(part, main), byKind = t => t.byKind || long && t.key === 'long', cov = terms.map((t, k) => { const c = t.wide ? Math.max(.75, m[k], r[k] * .95, label[k] * .95, near[k] * .9) : Math.max(m[k], r[k] * .95, label[k] * .95, near[k] * .9, up[k] * .75, title[k] * .75); return byKind(t) && part.kind && kindOk && !b.data && !(b.kind === 'pre' && !b.prose && part.kind === 'number') ? Math.max(c, .9) : c; });
  terms.forEach((t, k) => { if (t.or) { const o = terms.findIndex(x => x.key === t.or); if (o >= 0) cov[k] = Math.max(cov[k], cov[o]); } });
  const hard = terms.map((t, k) => k).filter(k => !terms[k].soft);
  const mine = terms.filter(t => t.member), under = t => [b.label || '', ...b.path.slice(-3)].some(x => new RegExp(`(?:^|[\\s.:])${t.member}(?:<[^(]*>)?\\(`, 'i').test(x));
  const local = k => Math.max(m[k], r[k], label[k], near[k]) >= .55 || (terms[k].member && under(terms[k])) || (byKind(terms[k]) && kindOk && !!part.kind);
  // not every word of a question is a condition. where on the page it stands, that the page "gives" it, how it is measured and
  // which sort of thing it is ("which command") may go unsaid, the last only when the rest of the question is there
  // how it was put, not what it is about: a verb or an adverb the page never uses. a figure that fits all the rest still
  // answers, and the reader is told which words are not on the page
  // "was painted in 2001" says what was done, and "when was it repaired" is another matter
  const done = [...main.matchAll(/(?<!\p{L})(?:was|were|been|got)\s+(?:\p{L}+ly\s+)?(\p{L}{2,}(?:ed|en|wn|ght|lt|pt|ut|id|orn|ung))(?!\p{L})/giu)].map(x => x[1]).some(w => !/^(?:used|called|named|set|held|given|located|situated|required|allowed|needed|included|priced|valued|done|been|open|seen)$/i.test(w) && !part.match(w).some(x => x >= .55));
  const unsaid = k => !(done && terms[k].role === 'verb') && cov[k] < .7 && !terms[k].said && !terms[k].status && !terms[k].want && !terms[k].id && (terms[k].role === 'adverb' || terms[k].role === 'scene' || (terms[k].role === 'verb' && part.strict && kindOk && tie >= .7 && !EVENTS.some(g => g.has(terms[k].key))));
  const firm = hard.filter(k => !terms[k].opt && title[k] < .8), rest3 = firm.filter(k => cov[k] >= .7).length, settled = k => unsaid(k) || cov[k] < .55 && !!terms[k].opt && !(terms[k].opt === 'measure' && !part.kind && !/\d/.test(main)) && (terms[k].opt !== 'sort' || rest3 === firm.length && (rest3 >= 2 || (rest3 > 0 && hard.filter(j => !terms[j].opt && m[j] >= .7).length >= 3)));
  // when all that is left is what the whole page is about, the smaller words are the question
  const kept = hard.filter(k => !settled(k)), needed = kept.some(k => title[k] < .8 && !terms[k].light && !terms[k].wide) || !hard.some(k => settled(k)) ? kept : hard, whole = needed.reduce((a, k) => a + terms[k].weight, 0) || 1;
  // the page is about it: a passage that says the name once more is no better for it
  const given = k => (terms[k].name || terms[k].id) && !terms[k].num && (title[k] >= .8 || terms[k].wide);
  const covered = needed.reduce((a, k) => a + terms[k].weight * (given(k) ? 1 : Math.min(1, cov[k] * 1.1)), 0) / Math.min(total, whole);
  const fresh = needed.filter(k => title[k] < .8 && !terms[k].wide), fw = fresh.reduce((a, k) => a + terms[k].weight, 0);
  const anchor = fresh.length ? fresh.reduce((a, k) => a + (local(k) ? terms[k].weight : 0), 0) / fw : hard.some(local) || !hard.length ? 1 : 0;
  let missing = needed.filter(k => cov[k] < .55 && !terms[k].light && terms[k].weight > total * .08);
  // "which licence is it released under": the verb adds nothing once the licence itself is there
  if ((part.strict && kindOk && tie >= .7 && part.kind !== 'reason') || part.lists) missing = missing.filter(k => { if (!terms[k].verb || terms[k].weight >= total * .5 || (!b.cells && otherEvent(terms[k].key, ix.wordSet(main)))) return true; cov[k] = Math.max(cov[k], .85); return false; });
  // in the entry of --quiet itself, "valid for pop and push" is what accepts it
  if (part.entries?.size && b.label && b.label.split(/ > |, /).some(x => part.entries.has(entry(x)))) missing = missing.filter(k => { if (!/^(?:accept|support|allow|tak|us|work|hav|exist|appl|understand|know)/.test(terms[k].key) || terms[k].name) return true; cov[k] = .85; return false; });
  const wants = needed.filter(k => terms[k].want && !terms[k].light), wantOk = !wants.length || wants.some(k => local(k) || up[k] >= .55);
  // the "not" has to be said about the thing asked for, not about something else in the same paragraph
  const about = needed.filter(k => title[k] < .8 && !terms[k].topic), denies = t => { if (!t) return false; const un = hard.some(k => terms[k].key.length > 3 && new RegExp('(?<!\\p{L})(?:un|non-?|in|dis|not )' + terms[k].key.replace(/[^\p{L}\p{N}]/gu, ''), 'iu').test(t)); if (un) return true; if (!NEG.test(t)) return false; const h = part.match(t); return !about.length || about.some(k => h[k] >= .55 && !(terms[k].name && about.length > 1)); };
  const intro = [...ev.side].filter(j => B[j].kind !== 'h' && (/:$/.test(B[j].text) || B[j].head || B[j].kind === 'dt' || B[j].asks)).some(j => denies(B[j].text));
  const says = !part.neg || (part.unset && /\b(?:defaults?|omit\p{L}*|otherwise|unspecified|unset)\b/iu.test(main)) || intro || sentences(main).some(denies) || denies(b.label) || denies(b.path.at(-1)) || (b.text.length < 200 && [...ev.side].some(j => !B[j].cells && sentences(ev.lines.get(j)).some(denies)));
  // a word that is only loosely related can point at a passage but not vouch for it
  const weak = hard.filter(k => cov[k] >= .55 && cov[k] < .7 && (part.foreign || up[k] < .85) && !terms[k].light && terms[k].weight > total * .08), shaky = weak.reduce((a, k) => a + terms[k].weight, 0) > total * .3 || (!part.foreign && weak.some(k => terms[k].want));
  // the page speaks of the yearly price, the question of the monthly one
  const words = new Set([...ix.wordSet(main), ...ix.wordSet(b.label || ''), ...ix.wordSet(b.path.at(-1) || '')]), clash = b.cells ? [] : terms.map((t, k) => k).filter(k => { const r = Math.max(m[k], label[k], near[k]) < .7 && rivals(terms[k].key); return r && [...words].some(s => r.has(s)); });
  const gaps = missing.map(k => terms[k].word), doubts = [];
  const empty = v => vacant(v, !part.yes);
  function inCell() {
    const heads = ev.heads || [], over = b.cells.map((_, x) => heads.map(h => h.cells[x] || '').join(' ').trim()), hits = over.map(t => part.match(t)), rowHit = b.cells.map(c => part.match(c)), asked = terms.map((t, k) => k).filter(k => (!terms[k].soft || terms[k].implied) && !terms[k].wide);
    // another row goes by the very name that was asked for, this one only by something like it
    const names = asked.filter(k => !terms[k].byKind && !terms[k].verb && !terms[k].want && !hits.some(h => h[k] >= .7)), near = [b.label || '', b.path.at(-1) || '', ...B.filter(x => x.group && coversRow(x, b) && ev.lines.has(B.indexOf(x))).map(x => x.text)].map(t => part.match(t));
    const mine = names.some(k => rowHit[0][k] >= .95), other = mine ? undefined : names.find(k => Math.max(...rowHit.map(h => h[k]), ...near.map(h => h[k])) < .85 && B.some(x => x.table === b.table && x !== b && !x.head && x.cells?.[0] && part.match(x.cells[0])[k] >= .95)); if (other !== undefined) return `“${terms[other].word}” is another row of this table`;
    const cols = (ks, from = 0) => over.map((_, x) => x).filter(x => x >= from && over[x] && ks.some(k => hits[x][k] >= .7)), fact = asked.filter(k => terms[k].want || terms[k].byKind || terms[k].verb || terms[k].role === 'verb');
    let at = cols(fact, 1); if (!at.length) at = cols(asked.filter(k => !rowHit[0]?.[k] || rowHit[0][k] < .7), 1);
    // "high season", beside a column for the low one: the head that has more of the question
    { const n = x => terms.reduce((a, t, k) => a + (!t.soft && !(rowHit[0]?.[k] >= .7) && hits[x][k] >= .7 ? hits[x][k] : 0), 0) + .2 * new Set((over[x].toLowerCase().match(/\p{L}{3,}|\d+/gu) || []).filter(w => new RegExp(`(?<![\\p{L}\\d])${w}(?![\\p{L}\\d])`, 'iu').test(part.text))).size, top = Math.max(0, ...at.map(n)); if (at.length > 1 && !part.each) at = at.filter(x => n(x) > top - .1); }
    // "Closes |": a table of facts about one thing, with nothing beside the label
    if (!at.length) return b.cells.length > 1 && asked.some(k => rowHit[0][k] >= .7) && b.cells.slice(1).every(empty) ? `“${b.cells[0]}” is left empty` : '';
    if (at.every(x => empty(b.cells[x]))) return `“${over[at[0]]}” is left empty in this row`;
    // "an adult and a child": each of the columns that are asked for has to say something
    const bare = asked.filter(k => !terms[k].byKind && !terms[k].light && !(rowHit[0]?.[k] >= .7)).map(k => cols([k], 1).filter(x => !asked.some(j => j !== k && hits[x][j] > hits[x][k]))).find(c => c.length && c.every(x => empty(b.cells[x]))); if (bare) return `“${over[bare[0]]}” is left empty in this row`;
    if (!part.kind || !part.strict || part.kind === 'reason' || part.kind === 'either') return '';
    const fits = x => { const v = b.cells[x], u = /[([]([^)\]]+)[)\]]|([$€£%])/.exec(over[x]), unit = u?.[1] || u?.[2] || ''; return !empty(v) && (isKind(part, v) || isKind(part, v + ' ' + unit) || isKind(part, unit + v) || FIGURE_ONLY.test(v) || isKind(part, over[x] + ' ' + v)); };
    return at.some(fits) || !b.cells.some((_, x) => !at.includes(x) && fits(x)) ? '' : `“${over[at[0]]}” does not give it in this row`;
  }
  // the figure has to stand with what it is about: in its sentence, or in the name, heading or line that sentence goes on from
  let loose = part.kind && part.strict && kindOk && !b.cells && part.kind !== 'reason' ? stray() : [];
  function stray() {
    const L = [...ev.lines.keys()].sort((x, y) => x - y).flatMap(j => B[j].kind === 'pre' ? [ev.lines.get(j)] : sentences(ev.lines.get(j))), hits = L.map(l => part.match(l)), ks = needed.filter(k => !terms[k].byKind && !terms[k].light && !terms[k].opt && !terms[k].verb && title[k] < .7 && label[k] < .7 && near[k] < .7 && up[k] < .7);
    let best = null; const lead = [...ev.side].filter(j => j < ev.at && (b.list && B[j].kind === 'p' || B[j].text.length < 60 && !/[.!?]$/.test(B[j].text))).map(j => B[j].text), intro = lead.map(x => part.match(x)), some = part.count && L.some(l => isKind(part, l) && tied(part, l)); L.forEach((l, i) => { if (!isKind(part, l) || (some && !tied(part, l))) return; const open = ks.filter(k => hits[i][k] < .55 && !intro.some(h => h[k] >= .55) && !(BACK.test(l.replace(/^[-…\s]+/, '')) && (hits[i - 1]?.[k] || 0) >= .55) && !(l.length < 60 && Math.max(hits[i - 1]?.[k] || 0, hits[i + 1]?.[k] || 0) >= .55)); if (part.cap && !hits[i].some((h, k) => terms[k].bound && h >= .7) && !MOST.test(l) && !MOST.test((b.label || '') + ' ' + (b.path.at(-1) || '')) && !lead.some(x => MOST.test(x))) open.push(-1); if (part.least && !hits[i].some((h, k) => terms[k].bound && h >= .7) && !LEAST.test(l) && !LEAST.test((b.label || '') + ' ' + (b.path.at(-1) || '')) && !lead.some(x => LEAST.test(x))) open.push(-2); if (!best || open.length < best.length) best = open; });
    return best || [];
  }
  // the oldest quill that will do is the one named in "quill 2.0 or later"
  if (part.attr === 'old' && part.of?.includes('version') && KINDS.version(main) && !KINDS.age(main) && /(?<!\p{L})(?:or (?:later|newer|above|higher|up)|at least|minimum|required?s?|needs?)(?!\p{L})|\d\+/iu.test(main)) loose = loose.filter(k => k >= 0);
  for (const k of loose) gaps.push(k === -2 ? 'a minimum' : k < 0 ? 'a maximum' : terms[k].word);
  // "Saturn allows 75 MB. Jupiter has a new logo.": the figure belongs to somebody else
  const alien = part.kind && part.strict && kindOk && !b.cells && part.kind !== 'reason' ? hard.filter(k => (terms[k].name || terms[k].strict) && !terms[k].num && !terms[k].topic && cov[k] >= .7 && title[k] < .7 && label[k] < .7 && near[k] < .7 && up[k] < .7 && !belongs(ix, part, k, [...ev.lines.keys()].sort((x, y) => x - y).map(j => ev.lines.get(j)).join('\n'))) : []; for (const k of clash) if (!missing.includes(k)) gaps.push(terms[k].word); if (shaky) gaps.push(...weak.map(k => terms[k].word)); if (!says) gaps.push('“not”');
  if (part.kind && !kindOk) gaps.push(kindName(part) || 'the figure');
  const headed = b.cells && ev.heads?.length ? part.match(ev.heads.map(h => h.text).join(' | ')) : terms.map(() => 0);
  const heading = b.path.at(-1) || '', exact = Math.max(naming(part, (b.label || '').split(' > ').at(-1), title), naming(part, b.label || '', title), naming(part, heading, title) * (ev.at - b.under < 3 ? 1.15 : .5), b.cells ? naming(part, b.cells.find(Boolean) || '', title.map((x, k) => x >= .7 || near[k] >= .7 || headed[k] >= .7 ? 1 : x)) : 0);
  // the row is named in the question and so is the column: that one cell is the answer
  let cell = 0; if (b.cells && ev.heads?.length) { const hh = headed; let left = terms.map((t, k) => k).filter(k => !terms[k].soft && hh[k] < .7 && title[k] < .7); const name = b.cells.find(Boolean) || '', nh = part.match(name), nw = (name.match(WORD) || []).map(stem).filter(s => s.length > 1 && !/^(?:the|and|for|with|of|to|in|on|an)$/.test(s));
    left = left.filter(k => !terms[k].opt && !terms[k].byKind);
    if (hard.some(k => hh[k] >= .7) && left.some(k => nh[k] >= .7) && left.every(k => nh[k] >= .7 || m[k] >= .7)) cell = nw.filter(s => part.match(s).some(h => h >= .7)).length / (nw.length || 1); }
  let state = 'none';
  if (!missing.length && !clash.length && !shaky && wantOk && says && covered >= .66 && anchor >= .55 && (kindOk || !part.strict)) state = 'full';
  else if (wantOk && covered >= (part.strict ? .6 : .66) && anchor >= .5 && (kindOk || !part.strict || (!missing.length && covered > .85)) && hard.some(k => m[k] > .55)) state = 'partial';
  // a figure the page gives under exactly this name, with the question adding something the page doesn't say
  else if (part.strict && kindOk && tie === 1 && covered >= .42 && hard.some(k => (terms[k].want || terms[k].byKind) && !terms[k].name && !terms[k].id && title[k] < .8 && Math.max(m[k], label[k]) >= .8)) state = 'partial';
  // naming only what the whole page is about is no beginning of an answer
  if (state === 'partial' && needed.some(k => terms[k].wide) && !needed.some(k => !terms[k].wide && !terms[k].byKind && cov[k] >= .55)) state = 'none';
  // a passage that never names the person, product or function asked about is about another one
  if (state === 'partial' && missing.some(k => !terms[k].scene && (terms[k].name || terms[k].strict || terms[k].num))) state = 'none';
  if (state === 'full' && loose.length && loose.reduce((a, k) => a + (k < 0 ? total : terms[k].weight), 0) > total * .2) state = 'partial';
  // a page with an entry for connect() says what it has to say about connect there
  const other = mine.some(under) ? [] : terms.filter(t => t.member && !t.soft && !under(t) && !new RegExp(`(?<![\\p{L}\\p{N}_])${t.member}(?![\\p{L}\\p{N}_])`, 'iu').test(main)); if (state === 'full' && other.length) state = 'partial', gaps.push(...other.map(t => t.word));
  // "who founded it" wants somebody
  if (state === 'full' && part.who && !agent && !b.cells && !personal(ix, b, part) && !sentences(main).some(s => maker(part, s, true)) && !NAMED.test(main.replace(new RegExp(terms.filter(t => t.name || t.id).map(t => t.word.replace(/[^\p{L}\p{N}]/gu, '.')).join('|') || '$^', 'giu'), ' '))) state = 'partial', gaps.push('who');
  // "who made it" wants the maker, in the sentence that speaks of the making
  if (state === 'full' && part.maker && !b.cells && !sentences(main).some(s => maker(part, s))) state = 'partial', gaps.push('who');
  // "which options does git stash list take" is not told by the entry on show
  if (state === 'full' && b.label && b.kind !== 'dt') { const first = s => (s.split(' > ').at(-1).trim().split(/[\s([<,:]/)[0] || '').toLowerCase(), mine0 = first(b.label), named = new Set(B.filter(x => x.kind === 'dt').map(x => first(x.text))), own = terms.findIndex(t => t.word.toLowerCase() === mine0);
    const meant = own < 0 && named.size > 2 && named.has(mine0) ? terms.find((t, k) => !t.soft && named.has(t.word.toLowerCase()) && title[k] < .7 && !b.label.toLowerCase().includes(t.word.toLowerCase()) && !b.low.includes(t.word.toLowerCase())) : null; if (meant) state = 'partial', doubts.push(`it is about “${mine0}”, not “${meant.word}”`); }
  // "a two-storey lift climbs one of the legs": neither of the two counts lifts. a number with nothing of its own to count may still do
  if (state === 'full' && part.count && part.kind === 'number' && !b.cells && !part.most) { const all = [...ev.lines].filter(([j]) => B[j].kind !== 'h').map(([, l]) => l).join('\n'), rest_ = all.replace(/(?<!\p{L})(?:one|two|three|four|five|jeden|jedna|jedno|dva|dvě|tři) (?:of|z|ze) (?=(?:the|its|his|her|their|our|these|those|them|many|several|\p{Lu}|\p{L}+ch)(?!\p{L}))/giu, (m, at, s) => { const noun = /(?<!\p{L})how many\s+(?:of\s+)?(?:the\s+)?([\p{L}-]{3,})/iu.exec(part.text)?.[1], next = (s.slice(at + m.length).match(/^(?:the|its|his|her|their|our|these|those)?\s*([\p{L}-]+)(?:\s+([\p{L}-]+))?/iu) || []).slice(1); return noun && next.some(w => w && stem(w) === stem(noun)) ? m : ' '; }).replace(/(?<![\p{L}\d])(?:\d+|\p{L}+)-(\p{L}{3,})/giu, (m, w) => NUMERAL.test(m) && !terms.some(t => (t.near?.get(stem(w)) || 0) >= .75 || t.key === stem(w)) ? ' ' : m); if (rest_ !== all && !isKind(part, rest_)) state = 'partial', gaps.push('a number that counts them'); }
  // "how many regions": a figure somewhere in a row that also speaks of a region counts none
  if (state === 'full' && part.count && b.cells && !part.most && !roomy) { const noun = /\b(?:how many|number of)\s+(?:[\p{Ll}-]+\s+){0,3}?([\p{L}-]{3,})\s+(?:does|do|did|is|are|were|was|can|will|has|have|in|on|of|per|there)\b/iu.exec(part.text)?.[1], k = noun && !/^(?:times?|kolikrát)$/i.test(noun) ? terms.findIndex(t => t.key === stem(noun)) : -1;
    if (k >= 0) { const has = s => part.match(s || '')[k] >= .7, bare = c => !/[\p{Sc}%]/u.test(c) && /^\W*(?:(?:about|over|up to|approx\S*|~|≈)\s*)?\d[\d.,\s]*\+?\W*$/i.test(c) || FIGURE.test(c.trim()), heads0 = (ev.heads || []).map(h => h.cells || []), counts = c0 => { const c = c0.replace(/(?<!\p{L})(?:in|for|per|to|from|within|v|na|pro)\s+(?:one|a single|each|1|jedn\p{L}+)\s+[\p{L}-]+/giu, ' '); return [...c.matchAll(/(?<![\p{L}\p{N}.,])(?:\d[\d.,]*|\p{L}+)\s+((?:[\p{L}-]+\s+){0,2}[\p{L}-]+)/gu)].some(m => /^\d/.test(m[0]) && has(m[1])) || (FIGURE.test(c.trim().split(/\s/)[0]) && has(c)); };
      if (!b.cells.some(counts) && !b.cells.some((c, x) => bare(c) && (heads0.some(h => has(h[x])) || (x > 0 && has(b.cells[0]) && b.cells[0].split(/\s+/).length < 5)))) state = 'partial', gaps.push('a count of ' + noun); } }
  // in a table the fact is one cell: the row that is asked about, under the column that is asked about
  if (b.cells) { const c = inCell(); if (c && state === 'full') state = 'partial'; if (c) doubts.push(c); }
  // a schedule marked as a sample is no schedule. what happened once is told in an archive as well as anywhere, as is a version asked for by its number
  const dated = (part.past && (part.kind === 'date' || part.year || part.who)) || terms.some((t, k) => (t.id || t.num) && /\d/.test(t.word) && Math.max(cov[k], up[k]) >= .8);
  // a short caption names its table, "previous prices". a whole sentence compares it with something older
  const stamp = [B.find(x => b.table && x.of === (b.root || b.table))?.text, ...b.path.slice(-3).filter(p => /(?<!\p{L})(?:sample|specimen|placeholder|draft)(?!\p{L})/iu.test(p) || (STALE.test(p) && !dated))].find((x, k) => x && MOCK.test(k === 0 && x.length > 90 ? x.replace(new RegExp(STALE.source, 'giu'), ' ') : x));
  // the wording of a message, not a fact: Example: "Your parcel arrives on 5 June."
  const model = /^\W*((?:example|sample|template|specimen|příklad|vzor)\b[^:.]{0,30}):\s*["“„'‘«]/iu.exec(main)?.[1]; if (model && state === 'full' && !part.how && !/\b(?:example|sample|template|message|say|příklad|vzor)/i.test(part.text)) state = 'partial', doubts.push('it is the text of an example');
  if (stamp && state === 'full' && !part.how && !sentences(part.text).some(q => MOCK.test(q))) state = 'partial', doubts.push(`it stands under “${stamp.slice(0, 120)}”`);
  // code shows how, it does not say whether
  if (state === 'full' && part.yes && b.kind === 'pre' && !b.prose && !part.how) state = 'partial', gaps.push('it in words, only in code');
  // "per night": a price that does not say for how long is not yet that price
  terms.forEach((t, k) => { if (state === 'full' && t.per && Math.max(cov[k], title[k]) < .55) state = 'partial', gaps.push(t.word); });
  // "how fast does it print" wants a speed, not some other figure of the thing
  if (state === 'full' && /(?<!\p{L})(?:how fast|jak rychl[eý]\p{L}*)(?!\p{L})/iu.test(part.text) && !/\d[^.]{0,30}?(?:\/|(?<!\p{L})(?:per|an?|each|za|every)\s)\s*(?:s|sec|second|min|minute|h|hour|day|month|m|ms|sekund|hodin)|(?:mph|km\/h|kph|[kmg]bps|fps|rpm|knots?|ms)(?!\p{L})|(?<!\p{L})(?:in|within|takes?|under|less than|za|do)\s+(?:\p{L}+\s+){0,2}\d/iu.test(all)) state = 'partial', gaps.push('a speed');
  // "how big is the island" is not told by how many live there, unless it is a group of people that is measured
  if (state === 'full' && /(?<!\p{L})how (?:big|large|small)(?!\p{L})/iu.test(part.text) && !/(?<!\p{L})(?:population|teams?|staff|class|group|company|family|community|army|crew|audience|crowd|market|budget|fee|fine|discount|order|party|list|set|number|share)(?!\p{L})/iu.test(part.text) && /\d[\d.,\s]*(?:\p{L}+\s+)?(?:residents?|inhabitants?|people|persons?|visitors?|members?|years?|days?|hours?|minutes?)(?!\p{L})/iu.test(all) && !part.prefer?.some(k => KINDS[k](all)) && !/\d\s?(?:x|×)\s?\d|\d\s?(?:l|ml|litres?|liters?|gallons?|m[²³]|acres?|hectares?|ha|sq\b|square|cubic|inch\p{L}*|pages?|seats?|rooms?|pixels?|px)(?!\p{L})/iu.test(all)) state = 'partial', gaps.push('a size');
  // "what does it cost", about the thing the whole page is about: a service that comes with it for nothing is not its price
  if (state === 'full' && part.kind === 'money' && !needed.some(k => !terms[k].byKind && !terms[k].light) && !KINDS.currency(all) && !(b.cells && headUnit(part, b, ev.heads || [])) && !/(?<!\p{L})(?:is|are|it['’]s|je|jsou)\s+(?:\p{L}+\s+)?(?:free|gratis|zdarma)(?!\p{L})|^\W*(?:free|gratis|zdarma)(?!\p{L})/iu.test(main)) state = 'partial', gaps.push('a price');
  // a single room is not told by the price of a double
  if (state === 'full' && terms.some((t, k) => t.key === 'singl' && cov[k] < .55) && /(?<!\p{L})(?:double|twin|triple|shared|dorm\p{L}*|return|round[- ]trip|family|group|dvoulůžk\p{L}*|zpáteční)(?!\p{L})/iu.test(all)) state = 'partial', gaps.push('single');
  // "and how are they written": the passage has to be about them
  if (state === 'full' && part.refers) { const about = terms.map((t, k) => k).filter(k => terms[k].topic && !terms[k].wide && !terms[k].light && title[k] < .8); if (about.length && !about.some(k => cov[k] >= .7)) state = 'partial', gaps.push(...about.slice(0, 2).map(k => terms[k].word)); }
  // a date, a figure: without one the answer is not there, only its surroundings
  if (state === 'full' && part.kind && !kindOk && part.kind !== 'reason' && !(!part.strict && part.kind !== 'date' && /\d/.test(main))) state = 'partial', gaps.includes(kindName(part)) || gaps.push(kindName(part) || 'the figure');
  // "when is it used" wants an occasion, not a mention
  if (state === 'full' && part.when && !kindOk) state = 'partial', gaps.push('when');
  // "do i need to" is not answered by a line that only has the thing in it
  if (state === 'full' && part.duty && !DUTY.test(main) && !DUTY.test(b.label || '') && !DUTY.test(b.path.at(-1) || '') && !NEG.test(main)) state = 'partial', gaps.push('whether it is needed');
  if (state === 'full' && part.may === 'person' && !status) state = 'partial', gaps.push('whether it is allowed');
  // the last word: one statement has to bring it all together
  if (state === 'full') {
    const heads = b.cells && ev.heads?.length ? part.match(ev.heads.map(h => h.text).join(' | ')) : [], ctx = terms.map((t, k) => Math.max(label[k], near[k], up[k], title[k], heads[k] || 0, t.wide ? .75 : 0, over ? part.match(over)[k] : 0));
    const asked = needed.filter(k => !terms[k].light && terms[k].weight > total * .08 && Math.max(m[k], r[k], ctx[k]) >= .55 && !(terms[k].or && terms.some((x, j) => x.key === terms[k].or && Math.max(m[j], ctx[j]) >= .7)));
    const c = claim(ix, part, ev, { lasts: long ? s => lasting(part, s) : null, asked: asked.filter(k => !byForm.has(k) && !(has === 'says' && k === part.trait.at) && !(terms[k].byKind && kindOk) && !(terms[k].status && status)), ctx, holds: part.kind && kindOk && !over ? s => isKind(part, s) || trait(part, s) === 'says' || (part.when && /(?<!\p{L})(?:once|after|until|before|as soon as|when|whenever|if|any ?time|immediately|jakmile|až|poté|když)(?!\p{L})/iu.test(s)) || (part.kind === 'reason' && WHY.test((b.label || '') + ' ' + (b.path.at(-1) || ''))) || !!b.cells : null });
    if (c.missing.length || c.why) state = 'partial', gaps.push(...c.missing.map(k => terms[k].word), ...(c.why ? [c.why === 'figure' ? kindName(part) || 'the figure' : c.why] : []));
  }
  if (alien.length) state = 'none';
  // a line that ends in a colon announces an answer and does not give it
  const lastLine = ev.lines.get(Math.max(...ev.lines.keys())); if (state === 'full' && /:$/.test(lastLine) && !b.cells && !part.nth && size(ev) < 400) state = 'partial', gaps.push('what follows');
  // so does a menu
  if (b.link > .8 && main.length > 300 && !b.cells) state = 'none';
  // a list of sources mentions everything and says nothing
  const cited = b.path.some(p => SOURCES.test(p)) || /^↑/.test(main); if (cited && state === 'partial') state = 'none';
  // a price is no beginning of an answer when none of the things asked about are here
  // (a row of facts, "Weight | 7 lb", is about whatever the page is about)
  if (state === 'partial' && part.kind && part.strict && !(b.cells?.length === 2 && terms.some((t, k) => t.byKind && part.match(b.cells[0])[k] >= .7))) { const things = needed.filter(k => /^(?:noun|name|clause)$/.test(terms[k].role) && !terms[k].byKind && !terms[k].light && !terms[k].verb && !terms[k].wide); if (things.length && things.every(k => Math.max(cov[k], title[k]) < .55)) state = 'none'; }
  // most of what it is about is here, only not all: worth showing, with what is missing
  if (state === 'none' && !clash.length && says && !alien.length && (kindOk || !part.strict) && !b.data && !cited) { const core = needed.filter(k => /^(?:noun|name)$/.test(terms[k].role) && title[k] < .8 && !terms[k].light && !terms[k].byKind && !terms[k].wide), w = core.reduce((a, k) => a + terms[k].weight, 0), have = core.reduce((a, k) => a + (Math.max(m[k], label[k], near[k]) >= .8 ? terms[k].weight : 0), 0); if (w && have >= w * .6 && !missing.some(k => !terms[k].scene && (terms[k].name || terms[k].strict || terms[k].num)) && core.some(k => m[k] >= .8) && (b.cells || main.length > 30)) state = 'partial';
    // counted in words, not in how rare they are: a word the page never uses must not outweigh all those it does use. at least two of
    // them have to stand here, one of them a thing and not only something that is done
    const carry = needed.filter(k => !terms[k].light && !terms[k].byKind && !terms[k].wide && title[k] < .8), here = carry.filter(k => Math.max(m[k], label[k], near[k]) >= .8), sum = ks => ks.reduce((a, k) => a + terms[k].w, 0);
    if (state === 'none' && here.length > 1 && here.some(k => /^(?:noun|name|clause)$/.test(terms[k].role)) && here.some(k => m[k] >= .8) && sum(here) >= sum(carry) * .5 && !missing.some(k => !terms[k].scene && (terms[k].name || terms[k].strict || terms[k].num || closed(terms[k].key))) && (b.cells || main.length > 30)) state = 'partial'; }
  // "the gate is ochre": it may well be the colour, but nothing says so
  if (state === 'none' && has === 'maybe' && !alien.length && !cited && !b.data && missing.every(k => k === part.trait.at)) state = 'partial', gaps.splice(0, gaps.length, part.trait.attr);
  const told = sentences(main).some(s => { if (TEASER.test(s)) return false; const h = part.match(s); return needed.reduce((a, k) => a + (h[k] >= .7 ? terms[k].weight : 0), 0) >= whole * .6; });
  if (!told && TEASER.test(main) && main.length < 260 && !isKind(part, main) && state === 'full' && !part.how) state = 'partial', gaps.push('the explanation itself');
  if (state === 'full' && ev.cut) state = 'partial';
  // stray strings from a page's scripts may answer, they never count as a near miss
  // a section headed with exactly the name that is asked about is the closest place there is, even when it says it in other words
  if (state === 'none' && !alien.length && !cited && !b.data && !b.edge && main.length < 400 && b.kind !== 'h' && terms.some((t, k) => (t.id || t.name || t.strict) && !t.wide && title[k] < .8 && t.word.toLowerCase() === heading.trim().toLowerCase()) && missing.every(k => !(terms[k].id || terms[k].name || terms[k].num) || up[k] >= .7 || cov[k] >= .7)) state = 'partial';
  if (state === 'partial' && b.data) state = 'none';
  const S = sentences(main), tight = Math.max(...S.map(s => { if (S.length > 1 && TEASER.test(s)) return 0; const h = part.match(s); return hard.reduce((a, k) => a + (given(k) ? 1 : h[k]) * terms[k].weight, 0); })) / total;
  const wordy = (b.kind === 'pre' && !b.prose || (!b.cells || main.length > 500) && noise(main)) && !part.how, heavy = size(ev);
  let score = { full: 1, partial: .4, none: 0 }[state] + covered * .5 + anchor * .15 + tight * .4 + (part.kind && kindOk ? .2 + tie * .15 + (tied(part, all) ? .12 : 0) : 0) + terms.reduce((a, t, k) => a + (t.implied && Math.max(m[k], label[k], near[k]) > .7 ? .25 : 0), 0)
    - (b.edge ? .25 : 0) - (b.hidden ? .03 : 0) - (b.data ? .15 : 0) - (wordy ? b.kind === 'pre' ? .2 : 1.3 : 0) - (b.link > .8 ? (main.length < 120 ? .15 : .6) : 0) - (TEASER.test(main) ? .1 : 0) + (part.table && b.cells ? .45 : 0) + (part.must && /\b(?:must|required?|requires|have to|has to|needs? to|mandatory|musí|nutné|nutno)\b/iu.test(main) ? .3 : 0) - heavy / 6000
    + (part.neg && NEG.test(main) ? .1 : 0) + (part.how && [...ev.lines.keys()].some(j => B[j].kind === 'pre') ? .12 : 0) + (part.define && (defines(part, main) || (/\bthe\b.*\b(?:of|when|if|for|in)\b/i.test(part.text) && states(part, main))) ? .4 : 0) + (part.cap && kindOk && !loose.length ? .3 : 0) + (agent ? .4 : 0) + (part.count && kindOk && !b.cells && counted(part, main) ? .7 : 0) - (part.count && kindOk && !b.cells && narrower(part, main) ? .8 : 0) + (main.length < 20 && ev.side.size === 0 ? -.2 : 0);
  const lead = ['h', 'dt', 'summary'].includes(B[ev.at - 1]?.kind) || B[ev.at - 1]?.asks, inMain = hard.reduce((a, k) => a + terms[k].weight * Math.max(given(k) ? 1 : 0, m[k], label[k] * (/\(.*\)/.test(b.label || '') && !terms[k].member ? .6 : 1), near[k] * .9), 0) / total, free = part.kind === 'money' && !/\d/.test(all) && !terms.some(t => t.key === 'fre');
  // a command is something to type
  if (part.code) score += [...ev.lines.keys()].some(j => B[j].kind === 'pre' && !B[j].prose) ? .5 : 0;
  score += (lead ? .05 + exact * (part.does ? .5 : .15) : 0) + (part.lists && /(?:[^,;]{2,60}[,;]){2,}[^,;]{2,60}/.test(main) && /\b(?:one of|either|following|includ\p{L}*|supports?|supported|such as|are|for|by|with)\b|:/iu.test(main) ? /\bone of\b|\beither\b|following|:\s*["“‘'`]?[\p{L}\d.-]+["”’'`]?(?:\s\([^)]*\))?,|\b(?:for|by|with|are|is)\s+(?:[\p{L}\d._-]+,\s+){2,}/iu.test(main) ? .55 : .25 : 0) + inMain * .2 + phrase(part, main) * .25 + terms.reduce((a, t, k) => a + (t.sort && Math.max(near[k], up[k]) >= .7 ? .15 : 0), 0) - (free ? .2 : 0) - (/^(?:figure|fig\.|table|obr\.|tab\.)\s*\d/i.test(main) ? .5 : 0)
    + terms.reduce((a, t, k) => a + (t.topic && cov[k] >= .7 ? .3 : 0), 0) / (terms.filter(t => t.topic).length || 1)
    + (main.replace(/^[-…\s]+/, '').split(/\s+/).slice(0, 2).some(w => { const h = part.match(w); return terms.some((t, k) => (t.lit || (t.id && t.strict)) && h[k] === 1); }) ? (part.does ? .5 : .3) : 0);
  // what a page says about max_connections stands under max_connections, not under the setting next to it
  if (mine.length) score += mine.some(under) ? .6 : b.label || /\(/.test(b.path.slice(-3).join(' ')) ? -.4 : 0;
  if (part.entries?.size) { const at = [b.label || '', ...b.path.slice(-2)].flatMap(x => x.split(/ > |, /)).map(entry); if (at.some(x => part.entries.has(x))) score += .4; else if (b.label) score -= .4; }
  score -= clash.length * .3 + (cited ? .5 : 0);
  score += cell * .7 + exact * .45 + (part.kind && kindOk ? beside(part, main, b.cells ? hard.filter(k => title[k] >= .8 || (ev.heads || []).some(h => part.match(h.text)[k] >= .7)) : []) * .8 + (part.prefer?.some(k => KINDS[k](main)) ? .3 : 0) : 0) + (part.named && properNear(part, main) ? .35 : 0);
  return Object.assign(ev, { state, score, gaps, doubts, cell: cell > .9, covered, anchor, usual: terms.filter((t, k) => (!t.told || t.lead) && !(t.role === 'adverb' && t.w <= .3 && !t.usual) && ((cov[k] < .55 && (t.usual || t.lead)) || unsaid(k))).map(t => t.word) });
}
// the contents of a data file rather than sentences
const noise = t => { const w = t.split(/\s+/); return w.length > 12 && w.filter(x => /[\^={}<>\\]|\w_\w/.test(x)).length > w.length * .2; };
// a column or a field that is called a price holds prices, also bare ones: "Price", "monthlyFee", "price_per_seat"
// a bare 10 under "price ($)"
export const headUnit = (part, b, heads) => b.cells.some((c, x) => /\d/.test(c) && heads.some(h => { const u = /[([]([^)\]]+)[)\]]|([$€£%])/.exec(h.cells[x] || ''); const v = u?.[1] || u?.[2]; return v && (isKind(part, c + ' ' + v) || isKind(part, v + c)); }));
export const priced = head => /(?:^|[\s.(\]])(?:price|cost|fee|fare|rent|charge|cena|poplatek)s?(?:\s*[(/].*|\s+(?:per|a|an|each|for|in|za|od|from)\s.*)?\W*$/iu.test((head || '').replace(/(\p{Ll})(?=\p{Lu}\p{Ll})/gu, '$1 ').replace(/(?<=\p{L})_(?=\p{L})/gu, ' '));
export const KIND_NAME = { place: 'the place', manner: 'the way to do it', age: 'an age', money: 'a price', weight: 'a weight', length: 'a measure', duration: 'a duration', bytes: 'an amount', percent: 'a percentage', reason: 'the reason', temperature: 'a temperature', version: 'a version', date: 'a date', license: 'a licence', number: 'a figure', time: 'a time', often: 'how often', colour: 'a colour', phone: 'a phone number', email: 'an address' };
// "when is it open" takes a time or a day, and says so
export const kindName = p => p.kind === 'either' ? [...new Set(p.of.map(k => KIND_NAME[k] || 'a figure'))].join(' or ') : KIND_NAME[p.kind];

// one side of a comparison: text that says what this side does, not a sentence that only names both
const CONTRAST = /\b(?:whereas|while|unlike|instead|rather than|but|however|in contrast|on the other hand|compared (?:to|with)|not to be confused|as opposed to|differs? from|different from|than|zatímco|kdežto|ale)\b/i;
const TELLS = /\b(?:is|are|was|allows?|lets?|returns?|reads?|writes?|stops?|moves?|does|will|can|cannot|only|without|intended|useful|used|designed|means|makes?|gives?|takes?|has|have|includes?|costs?|automatic\p{L}*|\p{L}{3,}s)\b/iu;
export function describe(ix, part, i, room) {
  const { B } = ix, b = B[i]; if (!b || b.kind === 'h' || b.kind === 'dt' || b.kind === 'summary' || (b.kind === 'pre' && !b.prose)) return null;
  const has = (ts, h) => ts.reduce((a, t) => { const k = part.terms.findIndex(x => x.key === t.key); return a + (h[k] > .6 ? 1 : 0); }, 0) / ts.length >= .99;
  const other = text => part.other.every(t => ix.has(t, text)), me = text => has(part.side, part.match(text));
  const near = me(b.path.at(-1) || '') && !other(b.path.at(-1) || ''), label = me(b.label || '') && !other(b.label || ''), rowOf = b.cells && me(b.cells[0] || b.cells[1] || '');
  const versus = me(b.path.at(-1) || '') && other(b.path.at(-1) || '') || /\b(?:vs\.?|versus|differences?|compar\w+)\b/i.test(b.path.at(-1) || '');
  // "SetAsync():" and the list under it is one description
  if (/:$/.test(b.text) && B[i + 1]?.list && me(b.text) && !other(b.text)) {
    const lines = new Map([[i, b.text.length > 400 ? '… ' + sentences(b.text).at(-1) : b.text]]); let j = i + 1, cut = ''; for (let n = 0; B[j]?.list === B[i + 1].list; j++) { n += B[j].text.length; if (n > Math.max(room, 1200)) { cut = 'more lines'; break; } lines.set(j, row(B[j])); }
    return { at: i, lines, side: new Set(), cut, path: b.path, gaps: [], usual: [], state: cut ? 'partial' : 'full', score: .95 + (versus ? .25 : 0) - (b.edge ? .3 : 0) };
  }
  const S = sentences(b.text); let best = null;
  S.forEach((s, j) => {
    const mine = me(s), both = mine && other(s), gap = both ? between(s, part) : '', words = (s.match(WORD) || []).length;
    if (!(mine || near || label || rowOf) || (words < 6 && !rowOf) || !TELLS.test(s) && !rowOf) return;
    const lead = s.match(WORD).slice(0, 6).join(' '), contrast = both && CONTRAST.test(gap) && gap.split(/\s+/).length > 4;
    let q = near || label ? .75 : 0; if (rowOf) q = .8;
    if (mine) q = Math.max(q, me(lead) && !other(lead) ? .85 : .5) + (near || label ? .1 : 0);
    if (both) q += contrast ? .25 : -.55; if (TEASER.test(s)) q -= .35; if (/:$/.test(s)) q -= .15;
    if (/\b(?:intended|useful|used (?:to|for|when)|designed|best|instead|automatic\p{L}*|only|without|don['’]t|must|should|because|if|when)\b/iu.test(s)) q += .12;
    if (versus) q += .25; if (b.label && ['dt', 'summary'].includes(B[i - 1]?.kind) && j === 0) q += .3; const from = near ? i - b.under : 9; if (from <= 3) q += .08;
    const h = part.match(s); part.terms.forEach((t, k) => { if (t.soft && h[k] > .6) q += .12; });
    if (!best || q > best.q) best = { q, j, contrast };
  });
  if (!best) return null;
  let a = best.j, z = best.j; while (b.text.length > 640 && a > 0 && BACK.test(S[a])) a--; while (b.text.length > 640 && z < S.length - 1 && ON.test(S[z + 1]) && z - a < 3) z++;
  const text = b.text.length <= 640 ? bullet(b) + b.text : (a ? '… ' : '') + S.slice(a, z + 1).join(' ') + (z < S.length - 1 ? ' …' : '');
  const ev = { at: i, lines: new Map([[i, text]]), side: new Set(), cut: '', path: b.path, contrast: best.contrast, gaps: [], state: best.q >= .72 ? 'full' : 'partial', score: best.q - (b.edge ? .3 : 0) - text.length / 5000, usual: [] };
  if (b.kind === 'dd' || label) for (let j = i - 1; j >= Math.max(0, i - 12); j--) if (B[j].text === b.label) { ev.lines.set(j, B[j].text); break; }
  return ev;
}
const between = (s, part) => { const low = s.toLowerCase(), at = ts => Math.max(...ts.map(t => low.indexOf(t.key))), a = at(part.side), b = at(part.other); return a < 0 || b < 0 ? s : s.slice(Math.min(a, b), Math.max(a, b) + 1) + (/\b(?:while|whereas|but)\b/i.test(s.slice(Math.max(a, b))) ? '' : ''); };
export const content = text => new Set((text.match(WORD) || []).filter(w => w.length > 3).map(stem));
