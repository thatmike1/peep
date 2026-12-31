// conditions travel as separate evidence, with positions in the original page. they are never literal matches themselves.
import { spotOf } from './page.js';
import { surroundings } from './context.js';
import { line } from './view.js';

const MARK = /(?:(?<=[\p{L}\p{N}).,%€$£”"’'])|^)(\*{1,12}|[†‡§¹²³⁴⁵⁶⁷⁸⁹]+)(?=$|[\s|.,;:)])/gu;
// a digit or a letter set small behind a figure or a word: "€15 1", "Forever2", "£45 (a)". it is taken for a mark only where a line begins
// with the same one. "3 m2" is a measure
const LITTLE = /(?<=(?:\p{Sc}\s?\d[\d.,]*|\d\s?\p{Sc})) \^?(\d{1,2})(?=$|[\s|.,;:)])|(?<=\p{L}{2}|[%”")])\^?(\d{1,2})(?=$|[\s|.,;:)])|(?<=\S)\s?(\(\p{Ll}\)|\[(?:\d{1,2}|\p{Ll})\])(?=$|[\s|.,;:)])/gu, POWER = /(?<!\p{L})(?:mm|cm|dm|km|m|ft|in|yd|mi|μm|nm)$/iu;
const littles = t => { const out = new Set(); for (const m of t.matchAll(LITTLE)) { const k = m[1] || m[2] || m[3]; if (m[2] && /^[23]$/.test(k) && POWER.test(t.slice(0, m.index))) continue; out.add(k); } return out; };
const noted = (b, k) => b.kind !== 'h' && b.kind !== 'tr' && b.kind !== 'pre' && b.text.length < 700 && (/^\d/.test(k) ? new RegExp(`^(?:${k}[.)]?|\\[${k}\\]|\\(${k}\\))\\s+[\\p{Lu}“"(]`, 'u').test(b.text) : b.text.startsWith(k + ' '));
const CITES = /^\W*↑|\b(?:doi|isbn|retrieved|archived from|et al|pp?\.\s?\d|vol\.|dostupné|cit\. \d)\b/i;
const printed = (b, x) => x && !x.data && x.by === b.by && !x.hidden === !b.hidden && !x.unseen === !b.unseen &&
  (b.aside === 'quote' ? x.box === b.box && x.aside === 'quote' : x.aside !== 'quote');
const noteHeading = /^(?:(?:foot)?notes?|poznámky?|vysvětlivky)\s*[:.]?$/iu;

// a real link identifies its target even across headings. a bare mark is local and can start over at the next table.
export function footnotes(B, i) {
  const b = B[i];
  if (!b || b.kind === 'h' || b.kind === 'pre' || b.data) return [];
  const { end, heads = [] } = surroundings(B, i), out = new Set(), marks = new Set(), numbers = new Set();
  for (const source of [b, ...heads]) {
    if (source.notes?.length) {
      for (const name of source.notes.slice(0, 12)) {
        const j = spotOf(B, name), x = B[j];
        if (j !== i && printed(b, x) && x.kind !== 'h' && !CITES.test(x.text) && x.text.length < 900) out.add(j);
      }
      continue;
    }
    for (const m of source.text.matchAll(MARK)) if (m.index > 0) marks.add(m[1]);
    for (const n of littles(source.text)) numbers.add(n);
  }
  if (b.label && !b.notes?.length) for (const n of littles(b.label)) numbers.add(n);
  for (let j = end + 1; (marks.size || numbers.size) && j < B.length && j <= end + 60; j++) {
    const x = B[j];
    if (x.table || x.page !== b.page || x.by !== b.by || x.kind === 'h' && !noteHeading.test(x.text)) break;
    if (!printed(b, x) || x.kind === 'h' || x.kind === 'pre' || x.text.length >= 900 || CITES.test(x.text)) continue;
    const mark = /^[*†‡§¹²³⁴⁵⁶⁷⁸⁹]+/u.exec(x.text)?.[0];
    if (mark && x.text.length > mark.length && marks.delete(mark)) out.add(j);
    for (const n of numbers) if (noted(x, n)) { numbers.delete(n); out.add(j); }
  }
  return [...out];
}

export function qualifiers(B, i) {
  return footnotes(B, i).map(at => ({ at, role: 'footnote' }));
}

// a specialised answer can bypass the regular passage builder, or choose a different subset of its lines
export function includeQualifiers(B, lines, primary, bound, first) {
  let left = 900;
  for (const i of primary.slice(0, 3)) {
    if (!lines.has(i)) continue;
    for (const { at, role } of qualifiers(B, i)) {
      if (lines.has(at) || B[at].text.length > left) continue;
      if (first?.has(B[i].id) && B[at].id !== undefined && !first.has(B[at].id)) first.set(B[at].id, first.get(B[i].id));
      lines.set(at, line(B[at]));
      bound.set(at, role);
      left -= B[at].text.length + 1;
    }
  }
}
