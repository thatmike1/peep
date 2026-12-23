// builds the passage around a block that would answer one part of the question, then judges that passage:
// full (says it), partial (says some of it), or none. only the text that will be printed is judged.
import { sentences, NEG, WORD, stem, KINDS, rivals } from './lex.js';
import { isKind, tied, phrase, entry } from './rank.js';

const BACK = /^(?:it|its|this|that|these|those|they|them|their|he|she|we|such|otherwise|if (?:this|so|not|it|they)|in (?:this|that|such) case|then|here|for (?:this|that)|the (?:latter|former|same)|also|to (?:this|do this|do so)|toto|ta|ten|to|tyto|tím|tato|v tom)\b/i;
const INNER = /\b(?:it|them|they|this|these|those)\b/i;
const ON = /^(?:however|but|except|unless|only|although|though|yet|note|otherwise|this|these|it|instead|in (?:this|that) case|if not|exceptions?|warning|caution|important|ale|avšak|pouze|kromě|výjimk\p{L}*)\b/iu;
const LIMITS = /^(?:however|but|except|unless|only|note|exceptions?|warning|caution|important|this (?:does|only|is not|applies)|applies|does not|not )\b/i;
const TEASER = /\b(?:see (?:also|below|the)|later in this|as (?:described|explained|shown) (?:below|in)|(?:following|next) (?:section|chapter|example)s?|serve different purposes|learn (?:more|about)|read more|in this (?:guide|article|tutorial|section)|(?:this|the following|the next) (?:section|chapter|document|page|article|guide)s? (?:defines?|describes?|explains?|covers?|lists?|discuss\p{L}*|specif\p{L}*|shows?)|we(?:'|’)ll (?:see|look|cover)|you(?:'|’)ll see)\b/iu;

const SOURCES = /^(?:\d[\d.]*\s+)?(?:references?|notes|bibliography|external links|further reading|see also|citations?|sources|footnotes|reference|poznámky|literatura|externí odkazy|odkazy|související články|zdroje)\s*$/i;
const row = b => (b.kind === 'li' ? '- ' : '') + (b.kind === 'pre' ? (b.prose ? b.text.replace(/^[ \t]+/gm, '') : b.text).replace(/\n\s*\n+/g, '\n') : b.text);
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
  for (let n = 0; n < 3 && z < S.length - 1; n++) { const need = lacks(); if ((ON.test(S[z + 1]) || need.some(k => hits[z + 1][k] > .55)) && fits(z + 1)) len += S[++z].length; else break; }
  // a definition is rarely over after one sentence
  for (const least = part.does || part.define ? 520 : 260; S[z + 1] && len + S[z + 1].length <= least;) len += S[++z].length;
  // a term still missing may sit a few sentences off: reach for it when the whole stretch fits
  for (const k of lacks()) { let best = -1; hits.forEach((h, j) => { if (h[k] > .55 && (best < 0 || Math.abs(j - a) < Math.abs(best - a))) best = j; }); if (best < 0) continue; const x = Math.min(a, best), y = Math.max(z, best), l = S.slice(x, y + 1).reduce((s, t) => s + t.length, 0); if (l <= max) { a = x; z = y; len = l; } }
  if (len > max * 1.6) return long(part, S.slice(a, z + 1).join(' '), max);
  return { text: (b.kind === 'li' ? '- ' : '') + (a > 0 ? '… ' : '') + S.slice(a, z + 1).join(' ') + (z < S.length - 1 ? ' …' : ''), cut: false };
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
  const same = j => B[j] && B[j].under === b.under && B[j].kind !== 'h' && !!B[j].hidden === !!b.hidden, akin = j => same(j) && B[j].label === b.label && B[j].kind !== 'dt' && !B[j].asks && B[j].table === b.table;
  const put = (j, text = row(B[j]), side = true) => { if (!ev.lines.has(j)) { ev.lines.set(j, text); if (side) ev.side.add(j); } };
  // a term or an accordion question stands for the text after it
  if (b.kind === 'dt' || b.asks) { let j = i + 1; while (B[j]?.kind === 'dt' && b.kind === 'dt') j++; if (same(j) && B[j].label?.includes(b.text)) { const e = gather(ix, part, j, room); return e; } if (b.kind === 'dt') return null; }
  const near = part.match(b.path.at(-1) || ''), up = part.match(b.path.slice(0, -1).join('\n')), label = part.match(b.label || ''), title = part.inTitle;
  const ctx = part.terms.map((_, k) => Math.max(near[k] * .9, up[k] * .75, label[k] * .95, title[k] * .75));

  if (b.kind === 'tr') {
    let a = i, z = i; while (B[a - 1]?.table === b.table) a--; while (B[z + 1]?.table === b.table) z++;
    let h = a; while (h < z && B[h].head) h++;
    // no marked header: a first row of short labels above rows with figures reads as one
    if (h === a && z - a > 1 && i > a && B[a].cells.length > 1 && B[a].cells.length === b.cells.length && B[a].cells.slice(1).every(c => c && c.length < 40 && !/^\W*\d/.test(c)) && (b.cells.length > 2 || /\d/.test(b.cells[1]))) h = a + 1;
    for (let j = a; j < h; j++) put(j);
    ev.heads = Array.from({ length: h - a }, (_, x) => B[a + x]);
    if (part.lists && z - i < 400) { let left = Math.max(room, 1800), n = 0; for (let j = h; j <= z; j++) { left -= B[j].text.length + 1; if (left < 0) { n = z - j + 1; break; } put(j, row(B[j]), j !== i); } if (n) ev.cut = n + ' more rows'; }
    for (let j = i - 1; j >= h; j--) if (B[j].group) { put(j); break; }
    if (!ev.lines.has(i)) put(i, row(b), false);
    if (a > 0 && B[a - 1].kind === 'p' && B[a - 1].text.length < 200 && /:$/.test(B[a - 1].text) && same(a - 1)) put(a - 1);
  } else {
    const f = focus(ix, part, b, ctx, Math.min(room, 760)); if (f.cut) ev.cut = f.cut;
    put(i, f.text, false);
    if (b.list) {
      let a = i, z = i; while (B[a - 1]?.list === b.list) a--; while (B[z + 1]?.list === b.list) z++;
      const intro = same(a - 1) && B[a - 1].kind !== 'pre' && (/:$/.test(B[a - 1].text) || B[a - 1].kind === 'p' && B[a - 1].text.length < 240 && a === i) ? a - 1 : -1;
      if (intro >= 0) put(intro, B[intro].text.length > 500 ? '… ' + sentences(B[intro].text).at(-1) : row(B[intro]));
      if (part.lists || (part.neg && intro >= 0 && NEG.test(B[intro].text))) follow(a, z);
    }
    if (b.kind === 'pre' && !b.prose) { if (same(i - 1) && B[i - 1].kind !== 'pre') put(i - 1, B[i - 1].text.length > 420 ? '… ' + sentences(B[i - 1].text).slice(-2).join(' ') : row(B[i - 1])); }
    if ((/:$/.test(b.text) || (b.text.length > 25 && !/[.!?…)"”\d]$/.test(b.text) && (B[i + 1]?.kind === 'pre' || B[i + 1]?.list) && !b.list)) && same(i + 1)) { const n = B[i + 1]; let z = i + 1; if (n.list) while (B[z + 1]?.list === n.list) z++; else if (n.table) while (B[z + 1]?.table === n.table) z++; else if (n.kind === 'pre') while (same(z + 1) && B[z + 1].kind === 'pre' && z - i < 2) z++; follow(i + 1, z); }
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
  if (b.kind === 'tr' && !ev.heads?.length && !part.kind) { let a = i, z = i; while (B[a - 1]?.table === b.table) a--; while (B[z + 1]?.table === b.table) z++; if (z - a < 6) { for (let j = a; j <= z; j++) put(j); for (let j = z + 1, n = 0; n < 2 && B[j]?.kind === 'p' && B[j].under === b.under && B[j].text.length > 40 && size(ev) + B[j].text.length < room; j++, n++) put(j); } }
  // what is still open may stand right next to it: the plan above its price, the sentence after the list
  const body = () => [...ev.lines.keys()].map(j => ev.lines.get(j)).join('\n');
  if (b.kind !== 'tr') for (let n = 0; n < 3; n++) {
    const have = part.match(body()), open = part.terms.map((_, k) => k).filter(k => !part.terms[k].soft && !part.terms[k].light && have[k] < .55 && ctx[k] < .55), kind = !isKind(part, body());
    if (!open.length && !kind) break;
    let best = null; for (const j of [i - 1, i + 1, i - 2, i + 2, i - 3, i + 3]) { if (!akin(j) || ev.lines.has(j) || B[j].text.length > 520) continue; const gain = open.filter(k => (part.own[j][k] || 0) > .55).length + (kind && isKind(part, B[j].text) ? 1 : 0) - Math.abs(j - i) * .1; if (gain > .3 && (!best || gain > best.gain)) best = { gain, j }; }
    if (!best) break;
    const lo = Math.min(best.j, i), hi = Math.max(best.j, i); let add = 0; for (let j = lo; j <= hi; j++) if (!ev.lines.has(j)) add += B[j].text.length;
    if (add + size(ev) > Math.max(room, 900)) break; for (let j = lo; j <= hi; j++) put(j);
  }
  // a line that leads up to code or a list is nothing without it
  for (const j of [...ev.lines.keys()]) { const t = B[j], n = B[j + 1]; if (t.kind !== 'pre' && t.kind !== 'tr' && t.kind !== 'dt' && !t.asks && same(j + 1) && !ev.lines.has(j + 1) && t.text.length > 25 && !/[.!?…)"”\d]$/.test(t.text) && (n.kind === 'pre' && !n.prose)) { let z = j + 1; const c = code(part, n, 1300); if (size(ev) + c.text.length < room + 900) { put(z, c.text); if (c.cut) ev.cut ||= c.cut; } } }
  const last = Math.max(...ev.lines.keys()); if (same(last + 1) && LIMITS.test(B[last + 1].text) && B[last + 1].text.length < 320 && b.kind !== 'tr') put(last + 1);
  return judge(ix, part, ev, { near, up, label, title });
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
    if (/^(?:over|above|under|below|than|nearly|almost|exceed\p{L}*|přes\p{L}*|nad|pod|skoro|téměř|up|least)$/iu.test(w[i - 1] || '') && !/^(?:maximum|minimum|limit)/.test(part.terms.map(t => t.key).join(' '))) v *= .55; best = Math.max(best, v / sum); }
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

// "Refresh tokens are credentials used to ...": the sentence is about the thing itself
const defines = (part, text) => { const m = /^\W*(?:(?:the|an?)\s+)?([^.,;:]{2,60}?)\s+(?:is|are|means|refers? to|stands for|je|jsou)\b/iu.exec(text); return !!m && (m[1].match(WORD) || []).every(w => part.match(w).some(h => h >= .7)); };

export function judge(ix, part, ev, { near, up, label, title }) {
  const { B } = ix, b = B[ev.at], { terms, total } = part, main = ev.lines.get(ev.at), rest = [...ev.side].map(j => ev.lines.get(j)).join('\n'), over = b.kind !== 'h' && /\d/.test(b.path.at(-1) || '') && part.kind && part.kind !== 'number' && isKind(part, b.path.at(-1)) ? b.path.at(-1) : '';
  const m = part.match(main), r = part.match(rest), all = (over ? over + '\n' : '') + main + '\n' + rest;
  // "group or family": finding one is finding both
  terms.forEach((t, k) => { const o = t.or ? terms.findIndex(x => x.key === t.or) : -1; if (o >= 0) for (const a of [m, r, label, near]) a[k] = a[o] = Math.max(a[k], a[o]); });
  // text that only asks is not an answer
  const asks = (main.match(/\?/g) || []).length; if (asks && asks > (main.match(/[.!?|](?:\s|$|\p{Lu})/gu) || []).length * .5) return Object.assign(ev, { state: 'none', score: 0, gaps: [], covered: 0, anchor: 0, usual: [] });
  let kindOk = isKind(part, all), tie = 0; const things = terms.map((t, k) => k).filter(k => !terms[k].soft && !terms[k].byKind && !terms[k].name && !terms[k].light);
  if (part.kind) {
    if (b.cells) {
      // the unit may stand in the column head: "Price ($)" over a bare 10
      const heads = ev.heads || []; if (!kindOk) kindOk = b.cells.some((c, x) => /\d/.test(c) && heads.some(h => { const u = /[([]([^)\]]+)[)\]]|([$€£%])/.exec(h.cells[x] || ''); const v = u?.[1] || u?.[2]; return v && (isKind(part, c + ' ' + v) || isKind(part, v + c)); }));
      tie = kindOk ? 1 : 0;
    } else for (const s of all.split('\n').flatMap(l => sentences(l))) if (isKind(part, s)) { const h = part.match(s); tie = Math.max(tie, (terms.some((t, k) => t.byKind && h[k] >= .7) || (things.length ? things.some(k => h[k] >= .7) : h.some((x, k) => x >= .7 && !terms[k].soft))) ? (part.count && !tied(part, s) ? 0 : 1) : terms.some((t, k) => (things.length ? things.includes(k) : !t.soft) && (label[k] >= .7 || near[k] >= .7 || r[k] >= .7 || m[k] >= .7)) && !(part.count && !tied(part, s)) ? .7 : 0); }
    if (part.strict && kindOk && !tie) kindOk = false;
  }
  const cov = terms.map((t, k) => { const c = Math.max(m[k], r[k] * .95, label[k] * .95, near[k] * .9, up[k] * .75, title[k] * .75); return t.byKind && part.kind && kindOk && !b.data ? Math.max(c, .9) : c; });
  terms.forEach((t, k) => { if (t.or) { const o = terms.findIndex(x => x.key === t.or); if (o >= 0) cov[k] = Math.max(cov[k], cov[o]); } });
  const hard = terms.map((t, k) => k).filter(k => !terms[k].soft);
  const local = k => Math.max(m[k], r[k], label[k], near[k]) >= .55 || (terms[k].byKind && kindOk && !!part.kind);
  const covered = hard.reduce((a, k) => a + terms[k].weight * Math.min(1, cov[k] * 1.1), 0) / total;
  const fresh = hard.filter(k => title[k] < .8), fw = fresh.reduce((a, k) => a + terms[k].weight, 0);
  const anchor = fresh.length ? fresh.reduce((a, k) => a + (local(k) ? terms[k].weight : 0), 0) / fw : hard.some(local) || !hard.length ? 1 : 0;
  let missing = hard.filter(k => cov[k] < .55 && !terms[k].light && terms[k].weight > total * .08);
  // "which licence is it released under": the verb adds nothing once the licence itself is there
  if ((part.strict && kindOk && tie >= .7) || part.lists) missing = missing.filter(k => { if (!terms[k].verb || terms[k].weight >= total * .5) return true; cov[k] = Math.max(cov[k], .85); return false; });
  const wants = hard.filter(k => terms[k].want && !terms[k].light), wantOk = !wants.length || wants.some(k => local(k) || up[k] >= .55);
  const says = !part.neg || NEG.test(all) || NEG.test(b.label || '') || NEG.test(b.path.at(-1) || '') || hard.some(k => terms[k].key.length > 3 && new RegExp('\\b(?:un|non-?|in|dis|not )' + terms[k].key.replace(/[^\p{L}\p{N}]/gu, ''), 'iu').test(all));
  // a word that is only loosely related can point at a passage but not vouch for it
  const weak = hard.filter(k => cov[k] >= .55 && cov[k] < .7 && !terms[k].light && terms[k].weight > total * .08), shaky = weak.reduce((a, k) => a + terms[k].weight, 0) > total * .3 || (!part.foreign && weak.some(k => terms[k].want));
  // the page speaks of the yearly price, the question of the monthly one
  const words = new Set([...ix.wordSet(main), ...ix.wordSet(b.label || ''), ...ix.wordSet(b.path.at(-1) || '')]), clash = b.cells ? [] : terms.map((t, k) => k).filter(k => { const r = Math.max(m[k], label[k], near[k]) < .7 && rivals(terms[k].key); return r && [...words].some(s => r.has(s)); });
  const gaps = missing.map(k => terms[k].word); for (const k of clash) if (!missing.includes(k)) gaps.push(terms[k].word); if (shaky) gaps.push(...weak.map(k => terms[k].word)); if (!says) gaps.push('“not”');
  if (part.kind && !kindOk) gaps.push(KIND_NAME[part.kind] || 'the figure');
  const heading = b.path.at(-1) || '', exact = Math.max(naming(part, (b.label || '').split(' > ').at(-1), title), naming(part, b.label || '', title), naming(part, heading, title) * (ev.at - b.under < 3 ? 1.15 : .5), b.cells ? naming(part, b.cells.find(Boolean) || '', title) : 0);
  // the row is named in the question and so is the column: that one cell is the answer
  let cell = 0; if (b.cells && ev.heads?.length) { const hh = part.match(ev.heads.map(h => h.text).join(' | ')), left = terms.map((t, k) => k).filter(k => !terms[k].soft && hh[k] < .7 && title[k] < .8), name = b.cells.find(Boolean) || '', nh = part.match(name), nw = (name.match(WORD) || []).map(stem).filter(s => s.length > 1);
    if (hard.some(k => hh[k] >= .7) && left.length && left.every(k => nh[k] >= .7)) cell = nw.filter(s => part.match(s).some(h => h >= .7)).length / (nw.length || 1); }
  let state = 'none';
  if (!missing.length && !clash.length && !shaky && wantOk && says && covered >= .66 && anchor >= .55 && (kindOk || !part.strict)) state = 'full';
  else if (wantOk && covered >= (part.strict ? .6 : .66) && anchor >= .5 && (kindOk || !part.strict || (!missing.length && covered > .85)) && hard.some(k => m[k] > .55)) state = 'partial';
  // a figure the page gives under exactly this name, with the question adding something the page doesn't say
  else if (part.strict && kindOk && tie === 1 && covered >= .42 && hard.some(k => (terms[k].want || terms[k].byKind) && Math.max(m[k], label[k]) >= .8)) state = 'partial';
  // a passage that never names the person, product or function asked about is about another one
  if (state === 'partial' && missing.some(k => terms[k].name || terms[k].strict || terms[k].num)) state = 'none';
  // so does a menu
  if (b.link > .8 && main.length > 300 && !b.cells) state = 'none';
  // a list of sources mentions everything and says nothing
  const cited = b.path.some(p => SOURCES.test(p)) || /^↑/.test(main); if (cited && state === 'partial') state = 'none';
  if (TEASER.test(main) && main.length < 260 && !isKind(part, main) && state === 'full' && !part.how) state = 'partial', gaps.push('the explanation itself');
  if (state === 'full' && ev.cut) state = 'partial';
  // stray strings from a page's scripts may answer, they never count as a near miss
  if (state === 'partial' && b.data) state = 'none';
  const S = sentences(main), tight = Math.max(...S.map(s => { if (S.length > 1 && TEASER.test(s)) return 0; const h = part.match(s); return hard.reduce((a, k) => a + h[k] * terms[k].weight, 0); })) / total;
  const wordy = b.kind === 'pre' && !b.prose && !part.how, heavy = size(ev);
  let score = { full: 1, partial: .4, none: 0 }[state] + covered * .5 + anchor * .15 + tight * .4 + (part.kind && kindOk ? .2 + tie * .15 + (tied(part, all) ? .12 : 0) : 0) + terms.reduce((a, t, k) => a + (t.implied && Math.max(m[k], label[k], near[k]) > .7 ? .25 : 0), 0)
    - (b.edge ? .25 : 0) - (b.hidden ? .03 : 0) - (b.data ? .15 : 0) - (wordy ? .2 : 0) - (b.link > .8 ? (main.length < 120 ? .15 : .6) : 0) - (TEASER.test(main) ? .1 : 0) - heavy / 6000
    + (part.neg && NEG.test(main) ? .1 : 0) + (part.how && [...ev.lines.keys()].some(j => B[j].kind === 'pre') ? .12 : 0) + (part.define && defines(part, main) ? .4 : 0) + (main.length < 20 && ev.side.size === 0 ? -.2 : 0);
  const lead = ['h', 'dt', 'summary'].includes(B[ev.at - 1]?.kind) || B[ev.at - 1]?.asks, inMain = hard.reduce((a, k) => a + terms[k].weight * Math.max(m[k], label[k], near[k] * .9), 0) / total, free = part.kind === 'money' && !/\d/.test(all) && !terms.some(t => t.key === 'fre');
  score += (lead ? .05 + exact * (part.does ? .5 : .15) : 0) + (part.lists && /(?:[^,;]{2,60}[,;]){2,}[^,;]{2,60}/.test(main) && /\b(?:one of|either|following|includ\p{L}*|supports?|supported|such as|are)\b|:/iu.test(main) ? .25 : 0) + inMain * .2 + phrase(part, main) * .25 + terms.reduce((a, t, k) => a + (t.sort && Math.max(near[k], up[k]) >= .7 ? .15 : 0), 0) - (free ? .2 : 0) - (/^(?:figure|fig\.|table|obr\.|tab\.)\s*\d/i.test(main) ? .5 : 0)
    + terms.reduce((a, t, k) => a + (t.topic && cov[k] >= .7 ? .3 : 0), 0) / (terms.filter(t => t.topic).length || 1)
    + (main.replace(/^[-…\s]+/, '').split(/\s+/).slice(0, 2).some(w => { const h = part.match(w); return terms.some((t, k) => (t.lit || (t.id && t.strict)) && h[k] === 1); }) ? (part.does ? .5 : .3) : 0);
  // what a page says about max_connections stands under max_connections, not under the setting next to it
  if (part.entries?.size) { const at = [b.label || '', ...b.path.slice(-2)].flatMap(x => x.split(/ > |, /)).map(entry); if (at.some(x => part.entries.has(x))) score += .4; else if (b.label) score -= .4; }
  score -= clash.length * .3 + (cited ? .5 : 0);
  score += cell * .7 + exact * .45 + (part.kind && kindOk ? beside(part, main, b.cells ? hard.filter(k => title[k] >= .8 || (ev.heads || []).some(h => part.match(h.text)[k] >= .7)) : []) * .8 + (part.prefer?.some(k => KINDS[k](main)) ? .3 : 0) : 0) + (part.named && properNear(part, main) ? .35 : 0);
  return Object.assign(ev, { state, score, gaps, cell: cell > .9, covered, anchor, usual: terms.filter((t, k) => t.usual && cov[k] < .55).map(t => t.word) });
}
const KIND_NAME = { money: 'a price', weight: 'a weight', length: 'a measure', duration: 'a duration', bytes: 'an amount', percent: 'a percentage', temperature: 'a temperature', version: 'a version', date: 'a date', license: 'a licence', number: 'a figure', either: 'a figure', colour: 'a colour', phone: 'a phone number', email: 'an address' };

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
    if (versus) q += .25; const from = near ? i - b.under : 9; if (from <= 3) q += .08;
    const h = part.match(s); part.terms.forEach((t, k) => { if (t.soft && h[k] > .6) q += .12; });
    if (!best || q > best.q) best = { q, j, contrast };
  });
  if (!best) return null;
  let a = best.j, z = best.j; while (b.text.length > 640 && a > 0 && BACK.test(S[a])) a--; while (b.text.length > 640 && z < S.length - 1 && ON.test(S[z + 1]) && z - a < 3) z++;
  const text = b.text.length <= 640 ? (b.kind === 'li' ? '- ' : '') + b.text : (a ? '… ' : '') + S.slice(a, z + 1).join(' ') + (z < S.length - 1 ? ' …' : '');
  const ev = { at: i, lines: new Map([[i, text]]), side: new Set(), cut: '', path: b.path, contrast: best.contrast, gaps: [], state: best.q >= .72 ? 'full' : 'partial', score: best.q - (b.edge ? .3 : 0) - text.length / 5000, usual: [] };
  if (b.kind === 'dd' || label) for (let j = i - 1; j >= Math.max(0, i - 12); j--) if (B[j].text === b.label) { ev.lines.set(j, B[j].text); break; }
  return ev;
}
const between = (s, part) => { const low = s.toLowerCase(), at = ts => Math.max(...ts.map(t => low.indexOf(t.key))), a = at(part.side), b = at(part.other); return a < 0 || b < 0 ? s : s.slice(Math.min(a, b), Math.max(a, b) + 1) + (/\b(?:while|whereas|but)\b/i.test(s.slice(Math.max(a, b))) ? '' : ''); };
export const content = text => new Set((text.match(WORD) || []).filter(w => w.length > 3).map(stem));
