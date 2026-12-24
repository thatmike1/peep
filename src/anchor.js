// the third look, from the side of the page. a statement stands under a heading, in an entry, beside a label, and these say what it
// is about even where its own words are not those of the question. so when no passage answers, every short statement is held
// against what the question is about: the thing has to be there, by name, in the statement or in what it stands under. a verb or
// an adjective that the page never uses is told as missing, and the answer stays uncertain. a thing, a name or a number that the
// page never mentions ends the search: then there is nothing here to be near to
import { isKind, matcher } from './rank.js';
import { sentences, WORD, stem, closed } from './lex.js';
import { field } from './fields.js';
import { asksWhere, placed } from './relate.js';

const SMALL = /^(?:the|an?|and|or|of|in|on|at|to|for|from|by|with|is|are|was|were|be|been|it|its|this|that|we|you|they|our|your|their|as|not|no|yes|will|can|may|has|have|had|do|does|if|when|one|se|je|na|v|a|i|o|z|do|od)$/i, NAMES = /(?<!^)(?<![.!?:]\s)(?<!\p{L})\p{Lu}\p{Ll}+/u;
export function anchored(ix, part) {
  const { B } = ix, { terms } = part, none = null; if (part.side || part.gone.length || !terms.length) return none; const match = part.match || matcher(ix, part), title = match(ix.title);
  // "how much is standard": the usual one may be the name of one
  const plain = terms.map((t, k) => k).filter(k => !terms[k].soft && !terms[k].byKind && !terms[k].status), own = plain.length ? plain : terms.map((t, k) => k).filter(k => terms[k].usual && terms[k].said), there = own.filter(k => terms[k].said || terms[k].df), lost = own.filter(k => !there.includes(k));
  // what a word is in this question: only a thing has to be on the page
  const act = t => t.verb || t.role === 'verb' || t.role === 'adverb' || t.role === 'adjective' || t.light || /^(?:last|first|next|latest|earliest|final|early|late)$/i.test(t.word) || closed(t.key) || new RegExp(`^\\W*(?:how|jak)\\s+${t.word.replace(/[^\p{L}\p{N}]/gu, '.')}(?!\\p{L})`, 'iu').test(part.text), stems = [...ix.stems.keys()], much = /(?<!\p{L})how (?:much|many)\s+(\p{L}+)/iu.exec(part.text)?.[1];
  const kin = k => { const key = terms[k].key, f = new Set(field(key)); return stems.filter(s => s.length > 2 && (f.has(s) || tail(terms[k].word.toLowerCase(), ix.stems.get(s).sample.toLowerCase()) || tail(ix.stems.get(s).sample.toLowerCase().replace(/s$/, ''), terms[k].word.toLowerCase()))); }, tail = (w, s) => s.length > 3 && w.length > s.length + 2 && w.endsWith(s), near = new Map(lost.filter(k => !act(terms[k])).map(k => [k, much && stem(much) === terms[k].key && part.kind ? null : kin(k)]));
  for (const l of near.values()) if (l && !l.length) return none;
  // "how warm is it" wants a measure, and a passage without that word tells none
  if (!part.kind && lost.some(k => new RegExp(`^\\W*(?:how|jak)\\s+${terms[k].word.replace(/[^\p{L}\p{N}]/gu, '.')}(?!\\p{L})`, 'iu').test(part.text))) return none;
  const by = [...near.values()].filter(Boolean), firm = there.filter(k => !terms[k].light), rest = firm.length || by.length || part.kind ? firm : there.filter(k => terms[k].role === 'noun'), about = rest.filter(k => title[k] < .7); if (!about.length && !by.length && !(part.strict && part.kind && rest.length)) return none;
  const where = asksWhere(part.text), who = part.who, typed = s => part.kind ? isKind(part, s) : who ? NAMES.test(s) : where ? placed(s) : true, strict = part.strict && part.kind || who || where, seen = [];
  // where a section of the page has the very name, what stands in the section beside it is told of something else
  const homes = new Map(about.map(k => [k, B.filter(b => b.kind === 'h' && b.level > 1 && match(b.text)[k] >= .9 && (b.text.match(WORD) || []).length < 3).map(b => b.text)]));
  // the columns that go by the name of what was asked for
  const columns = new Map(); if (strict && about.length) for (const h of B) if (h.head && h.cells) h.cells.forEach((c, x) => { if (about.every(k => match(c)[k] >= .7)) columns.set(h.table, [...(columns.get(h.table) || []), x]); });
  B.forEach((b, i) => {
    if (b.kind === 'h' || b.kind === 'summary' || b.kind === 'dt' || b.kind === 'caption' || b.head || b.hidden || b.data || b.beside || b.field || b.asks || b.edge && !b.option || b.link > .5 || b.kind === 'pre' && !b.prose || part.rows?.get(i)?.is === 'other' || b.text.length > 1200) return;
    const label = b.label || '', head = b.path.at(-1) || '', over = match(label), top = match(head), row = b.text, column = columns.get(b.table)?.find(x => typed(b.cells?.[x] || '')) ?? -1, text = match(column >= 0 ? row + '\n' + B.filter(h => h.head && h.table === b.table).map(h => h.cells[column]).join('\n') : row), hit = k => Math.max(text[k], over[k], top[k]), inside = l => l.some(s => ix.wordSet([b.text, label, head === ix.title ? '' : head].join('\n')).has(s));
    if ([...homes.values()].some(L => L.length && head && head !== ix.title && !L.some(h => b.path.includes(h)))) return;
    if (!about.every(k => hit(k) >= .7) || !by.every(inside) || strict && !typed(b.text)) return;
    // what the statement is about: how much of the one sentence, or of the name it goes by, is what was asked for
    const part_ = (s, m) => { const W = (s.match(WORD) || []).filter(w => w.length > 1 && !SMALL.test(w)); return W.length ? W.filter(w => { const h = m(w); return about.some(k => h[k] >= .7) || by.some(l => l.includes(stem(w))); }).length / W.length : 0; };
    const S = b.cells ? [b.text] : sentences(b.text);
    // the figure or the name has to be told of the thing itself: in its own sentence, right after it, or under its name
    if (strict && column < 0 && !S.some((s, j) => typed(s) && about.every(k => over[k] >= .7 || top[k] >= .7 || match(s)[k] >= .7 || j && match(S[j - 1])[k] >= .7))) return;
    const said = Math.max(0, ...S.map(s => part_(s, match))), named = Math.max(label ? part_(label, match) : 0, head && head !== ix.title ? part_(head, match) : 0);
    const v = column >= 0 ? 1.2 : Math.max(said, named) + (strict ? .3 : 0); if (v < .32 || by.length && Math.max(said, named) < .32) return; seen.push({ i, v, column });
  });
  if (!seen.length) return none; seen.sort((a, b) => b.v - a.v || a.i - b.i); const top = seen[0], even = seen.filter(x => x.v > top.v - .1), same = x => { const a = B[x.i], b = B[top.i]; return a.table ? a.table === b.table : a.list ? a.list === b.list : a.under === b.under && a.label === b.label; };
  // every row has a figure in that column, and the question does not say which row
  if (top.column >= 0 && even.length > 3 && even.every(x => B[x.i].table === B[top.i].table)) return { at: even.slice(0, 3).map(x => x.i), gaps: [], doubt: `it stands in ${even.length} rows, and the question does not say which one` };
  const all = even.every(same); if (even.length > (all ? 6 : 3)) return none;
  // one row of figures, each under its own name: the name that was asked for settles which one
  const sure = even.length === 1 && top.column >= 0 && !lost.length && B.filter(b => b.table === B[top.i].table && !b.head).length === 1;
  return { sure, at: even.map(x => x.i), gaps: own.filter(k => match([...even.map(x => B[x.i].text), ...even.map(x => B[x.i].label || ''), ...B[top.i].path].join('\n'))[k] < .55).map(k => terms[k].word) };
}
