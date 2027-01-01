// --more: the same answer with what stands around it. the question is judged once, as without --more, and what was printed then stands here again
// with its state and its doubts. a search that is made anew with more room picks other passages and may judge them otherwise, and then the one who
// asked to read on would be told that there is nothing. here lines are only added, and where there is nothing to add, that is said
import { bullet, guard, line, section } from './view.js';
import { together } from './lex.js';

// near: how much is read on around the lines that were given, in their own sections. what a search with more room prints comes on top of that, whole
export const ROOM = { near: 3400 }, LONG = 6000, READ_ON = 14000, MAIN = '--text has the main part of the page', SPENT = 'nothing more stands in those sections';
const text = b => b && b.text && b.kind !== 'h' && b.kind !== 'button' && b.kind !== 'option' && !b.data;

// the page as it was read, hidden parts too, and before it what the reply may hold without a place on the page: what the page says of itself
function pageOf(doc) {
  const loose = doc.blocks.filter(b => b.id === undefined), P = doc.page?.every((b, i) => b.id === i) ? doc.page : null; if (!P) return { B: doc.blocks, off: 0, at: new Map(doc.blocks.map((b, i) => [b.id, i]).filter(([id]) => id !== undefined)) };
  return { B: [...loose, ...P], off: loose.length, at: { get: id => id >= 0 && id < P.length ? id + loose.length : undefined } };
}
// the blocks of a reply by their place in B, each with the words that were printed of it, the lines that answer first
function given(r, { B, at }) {
  const own = new Map(), lost = [], L = r.units.flatMap(u => u.passages.flatMap(p => p.lines)); for (const l of [...L.filter(l => l.role === 'answer' || l.role === 'other'), ...L]) {
    const i = l.picture >= 0 ? undefined : l.id !== undefined ? at.get(l.id) : B.findIndex(b => b.id === undefined && b.text === l.text); if (i === undefined || i < 0) { lost.push(l); continue; }
    const t = l.cut ? bullet(B[i]) + l.text : line(B[i]); if (!own.has(i) || own.get(i).length < t.length) own.set(i, t); } return { own, lost };
}
// two cuts of one text as one: every piece that either of them shows, in the order of the text
function joined(all, x, y) {
  const spans = []; for (const p of [x, y].flatMap(t => t.split(/\s*…\s*/)).filter(Boolean)) { const i = all.indexOf(p); if (i < 0) return x.includes(y) ? x : y.includes(x) ? y : `${x} … ${y}`; spans.push([i, i + p.length]); }
  const out = []; for (const [a, z] of spans.sort((p, q) => p[0] - q[0])) { const o = out.at(-1); if (o && !all.slice(o[1], a).trim()) o[1] = Math.max(o[1], z); else out.push([a, z]); }
  return `${out[0]?.[0] ? '… ' : ''}${out.map(([a, z]) => all.slice(a, z)).join(' … ')}${out.at(-1)?.[1] < all.length ? ' …' : ''}`;
}
// print(doc, B, lines): lines of the page under their headings, as every reply has them. wider: the reply of a search with more room, if there was one.
// beyond says what was not printed, without a count: open holds the sections with lines in the reply whose text is not all there, by a block of each, those of the
// first reply first, and what is missing of each. veiled: hidden text of theirs is missing. missed: under max not all that the wider search found did fit
export function further(doc, r, { print, wider = null, max = 0 }) {
  if (!r.units?.some(u => u.passages.length) || r.exit === 1) return r; const page = pageOf(doc), { B, off, at } = page, { own, lost } = given(r, page); if (!own.size) return r;
  const home = i => B[i].kind === 'h' ? i : B[i].home === undefined ? B[i].under ?? -1 : B[i].home >= 0 ? B[i].home + off : -1, beside = (j, i) => text(B[j]) && home(j) === home(i) && together(B[j], B[i]) && !!B[j].hidden === !!B[i].hidden;
  const linesOf = u => u.passages.flatMap(p => p.lines), placed = l => l.picture >= 0 ? undefined : l.id !== undefined ? at.get(l.id) : B.findIndex(b => b.id === undefined && b.text === l.text), partOf = new Map(); r.units.forEach((u, k) => { for (const l of linesOf(u)) { const i = placed(l); if (i >= 0 && !partOf.has(i)) partOf.set(i, k); } });
  // two parts of a question may show two cuts of one line
  const cuts = i => [...new Set(r.units.flatMap(linesOf).filter(l => l.cut && placed(l) === i).map(l => l.text))];
  // add: the words of each new or longer line, the part of the question it goes to, and its role
  const add = new Map(), full = i => add.has(i) ? !add.get(i).cut : own.has(i) && own.get(i).length >= line(B[i]).length; let left = max ? max - [...own.values()].reduce((n, t) => n + t.length, 0) : Infinity, missed = false;
  const take = (i, k, words, role) => { if (full(i)) return true; const b = B[i], mark = own.has(i) ? '' : (b.hidden ? '[hidden] ' : '') + bullet(b), had = add.get(i)?.t ?? own.get(i) ?? '', whole = mark + line(b).slice(bullet(b).length), bare = t => t.startsWith(mark) ? t.slice(mark.length) : t.startsWith(bullet(b)) ? t.slice(bullet(b).length) : t, body = words === undefined ? whole.slice(mark.length) : had ? [...cuts(i), words].reduce((x, y) => joined(b.text, x, y), bare(had)) : words;
    const lead = had && own.has(i) ? had.startsWith(bullet(b)) ? bullet(b) : '' : mark, t = lead + body, cost = t.length - had.length; if (t === had) return true; if (cost >= left) return false; left -= cost + (had ? 0 : 1); add.set(i, { t, body, cut: body.length < whole.length - mark.length, k: add.get(i)?.k ?? partOf.get(i) ?? k, role: add.get(i)?.role ?? role ?? 'context' }); return true; };
  // everything that the wider search prints, as it prints it, a cut line too. the parts of the question are the same ones there
  const extra = [], serves = new Map(), sectionPart = i => { for (const [j, k] of partOf) if (home(j) === home(i)) return k; return Math.max(0, r.units.findIndex(u => u.state !== 'none')); }, same = wider?.units?.length === r.units.length;
  if (wider?.units && wider.exit !== 1) {
    // a weak match still heads its own passage. spend the remaining space on
    // those hits before the nearby paragraphs, even when they came first.
    const W = wider.units.flatMap((u, k) => u.passages.flatMap(p => p.lines.map(l => ({ l, p, k: same ? k : undefined }))));
    const rank = ({ l, p }) => l.role === 'answer' || l.role === 'other' ? 0 :
      l.role === 'context' && l.id != null && l.id === p.id ? 1 : 2;
    for (const { l, p, k } of W.sort((a, b) => rank(a) - rank(b))) { const i = placed(l);
      if (i === undefined || i < 0) { if (r.units.some(u => linesOf(u).some(x => x.picture === l.picture && x.text === l.text)) || extra.some(x => x.l.text === l.text)) continue; if (l.text.length >= left) missed = true; else { left -= l.text.length; extra.push({ l, p, k: k ?? 0 }); } } else if (!take(i, k ?? sectionPart(i), l.cut ? l.text : undefined, /^(?:answer|other)$/.test(l.role) ? 'context' : l.role)) missed = true; else if (same) serves.set(i, (serves.get(i) || new Set()).add(k)); } }
  // then what was cut is made whole, and both ways from every line, one at a time, until its section ends
  left = Math.min(left, ROOM.near); const seeds = [...own.keys()].filter(i => text(B[i])); for (const i of seeds) take(i, partOf.get(i) ?? 0);
  for (let on = seeds.flatMap(i => [{ i, k: partOf.get(i) ?? 0, d: 1 }, { i, k: partOf.get(i) ?? 0, d: -1 }]); on.length;) on = on.filter(w => { const j = w.i + w.d; if (!B[j] || own.has(j) || !beside(j, w.i) || !take(j, w.k)) return false; w.i = j; return true; });
  // and into what stands under those headings, which --section prints too, in the order of the page, for as long as there is room
  const P = off || doc.page ? B.slice(off) : B, rootOf = i => home(i) >= off ? home(i) : i, inside = i => section(P, i - off).map(j => j + off).filter(j => B[j].text && B[j].kind !== 'h' && !B[j].data && (B[i].hidden || !B[j].hidden)), roots = L => [...new Set(L.filter(i => i >= off).map(rootOf))];
  // a line that was set under another heading than the one it stands under does not lead there
  const placedRight = i => rootOf(i) === i || B[i].path?.at(-1) === B[rootOf(i)].text;
  read: for (const h of roots([...own.keys()].filter(placedRight))) for (const i of inside(h)) if (text(B[i]) && !B[i].hidden && !take(i, sectionPart(i))) break read;
  const open = [], told = new Set(); let veiled = false; for (const h of roots([...own.keys(), ...add.keys()])) { if (told.has(h)) continue; const L = inside(h), rest = L.filter(i => !full(i)); veiled ||= !B[h].hidden && section(P, h - off).some(j => B[j + off].hidden && B[j + off].text && B[j + off].kind !== 'h' && !B[j + off].data && !full(j + off)); if (!rest.length) continue; open.push({ at: h - off, rest: rest.map(i => i - off) }); for (const i of [h, ...L]) { told.add(i); told.add(rootOf(i)); } }
  const beyond = { added: add.size + extra.length, open, veiled, missed };
  // the reader's own lines at the end are told from a line of the page that stands in brackets too by printing the page's lines once more
  const whole = lost.length ? undefined : [own, new Map([...own].map(([i, t]) => [i, t.slice(bullet(B[i]).length)]))].map(m => print(doc, B, m)).find(t => r.text === t || r.text.startsWith(t + '\n')), at_ = whole === undefined ? r.text.length - (/(?:\n\[[^\n]*\])+$/.exec(r.text)?.[0].length || 0) : whole.length;
  const body = r.text.slice(0, at_), note = r.text.slice(at_).replace(/, --more(?: prints more)?(?=[;,.\]]| \()/g, ', --text prints all'); const veils = [...own].filter(([i]) => B[i].hidden); if (!beyond.added && !serves.size && !veils.length) return { ...r, text: body + note, beyond };
  // the lines go where they belong on the page. a reply that was laid out in a way of its own keeps it, and they stand below
  const words = new Map([...add].map(([i, x]) => [i, x.t])), below = new Map(words);
  // where one hidden line is marked, all are
  for (const [i, t] of veils) if (!(words.get(i) ?? t).startsWith('[hidden] ')) words.set(i, '[hidden] ' + (words.get(i) ?? t)); let grown = body; if (whole === undefined) for (const [i, t] of words) { if (!own.has(i)) continue; const m = bullet(B[i]), bare = t.startsWith('[hidden] ') ? t.slice(9) : t, mark = t.slice(0, t.length - bare.length), as = (was, head) => [head + was, mark + head + (bare.startsWith(m) ? bare.slice(m.length) : bare)].map(guard), forms = [own.get(i).startsWith(m) ? own.get(i).slice(m.length) : own.get(i), ...cuts(i)].flatMap(was => [as(was, m), as(was, '')]), f = forms.find(([was]) => was && `${grown}\n`.includes(`\n${was}\n`)); if (f) { grown = `${grown}\n`.replace(`\n${f[0]}\n`, () => `\n${f[1]}\n`).slice(0, -1); below.delete(i); } }
  const out = (whole === undefined ? grown + (below.size ? print({ named: true }, B, below) : '') : print(doc, B, new Map([...own, ...words]))) + extra.map(({ l, p }) => `${(l.place || p.place)?.length ? `\n# ${(l.place || p.place).join(' > ')}` : ''}\n${guard(l.text)}`).join('');
  const units = r.units.map(u => ({ ...u, passages: u.passages.map(p => ({ ...p, lines: p.lines.map(l => { const x = add.get(placed(l)); return x && l.cut ? { ...l, text: x.body, cut: x.cut } : l; }) })) }));
  const put = (k, i, l, p0) => { const P = units[k].passages, p = i === undefined ? null : P.find(p => p.id !== undefined && !(p.picture >= 0) && home(at.get(p.id)) === home(i)); if (p) p.lines.push(l); else P.push({ ...p0, lines: [l] }); };
  // a line that serves two parts of the question stands under both, as the wider search has it
  for (const i of new Set([...add.keys(), ...serves.keys()])) { const x = add.get(i), b = B[i], held = units.map(u => linesOf(u).some(l => placed(l) === i)); for (const k of serves.get(i) || [x.k]) if (!held[k] && !(own.has(i) && !serves.has(i))) put(k, i, { block: i - off, id: b.id, ...(b.hidden ? { hidden: b.hidden } : b.collapsed ? { collapsed: true } : {}), ...(b.unseen ? { unseen: b.unseen } : {}), ...(b.aside === 'quote' && b.by ? { quoted: true } : {}), from: b.hidden ? 'hidden part' : b.data ? 'page data' : b.id === undefined ? 'description' : 'text', role: x?.role ?? 'context', text: x?.body ?? own.get(i).slice(own.get(i).startsWith(bullet(b)) ? bullet(b).length : 0), cut: x ? x.cut : !full(i) }, { at: i - off, id: b.id, place: b.path }); }
  for (const { l, p, k } of extra) put(k, undefined, { ...l, role: /^(?:answer|other)$/.test(l.role) ? 'context' : l.role }, { ...p });
  for (const u of units) for (const p of u.passages) p.lines.sort((x, y) => (x.id ?? -1) - (y.id ?? -1)); return { ...r, text: out + note, units, beyond };
}
