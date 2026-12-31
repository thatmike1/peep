// match whole words, ignoring case, spacing and punctuation. retain currencies. a warning repeating the query is not evidence.
const words = s => ' ' + (s.normalize('NFKC').toLowerCase().replace(/(\d{4}-\d\d-\d\d)t(?=\d)/g, '$1 ').match(/[\p{L}\p{N}]+|[£$%]/gu) || []).join(' ') + ' ';
const has = (text, w) => text.includes(words(w)), all = (text, list) => list.every(w => has(text, w));
const hit = /^[a-z\d]+:\d+\s+/i, skip = /^(?:file:\/\/|\[(?!written by |quoted by |quoted from |page \d)|NOT FOUND|NO PAGE|URL: )/i;
export function grade(text, key, view) {
  const lines = text.trim().split('\n'), title = skip.test(lines[0]) ? '' : lines[0];
  const body = lines.filter(l => !skip.test(l)), contexts = [];
  let heading = '', before = [];
  for (const line of body) {
    if (view === 'find' && !hit.test(line)) continue;
    const value = line.replace(hit, '');
    if (/^(?:#|…|\[written by)/.test(value)) before = [];
    if (/^#/.test(value)) heading = value;
    if (all(words(value), key.fact)) {
      // a hit stands alone. an answer also has a section and immediate lead-in (column labels or byline).
      contexts.push(words([title, ...(view === 'find' ? [] : [heading, ...before.slice(-2)]), value].join(' ')));
    }
    before.push(value);
  }
  const fact = contexts.length > 0, owned = contexts.some(t => all(t, key.owner));
  const complete = owned && all(words(body.join(' ')), key.conditions);
  // a price can legitimately occur in more than one place. review potential collisions with the page before counting a wrong owner.
  const review = contexts.some(t => !all(t, key.owner) && key.rivals.some(w => has(t, w)));
  return { fact, owned, complete, review };
}

export function summary(rows) {
  return ['find', 'question', 'both'].map(v => {
    const list = rows.filter(r => v === 'both' || r.view === v), count = k => list.filter(r => r[k]).length;
    const bytes = list.map(r => r.bytes).sort((a, b) => a - b);
    return [v, list.length, 'fact', count('fact'), 'owned', count('owned'), 'complete', count('complete'),
      ...('primary' in (list[0] || {}) ? ['primary', count('primary')] : []), 'review', count('review'),
      'bytes', bytes.reduce((a, b) => a + b, 0), 'median', (bytes[Math.floor((bytes.length - 1) / 2)] + bytes[Math.floor(bytes.length / 2)]) / 2].join(' ');
  }).join('\n');
}

// a separate, stricter check. one hit or passage must contain the fact and its scope.
// only a direct source id can link a condition from a different passage or part.
const flatten = x => !x ? '' : typeof x === 'object' ? Object.values(x).map(flatten).join(' ') : String(x);
const evidenceText = x => flatten([x.path, x.caption, x.panel, x.part_of, x.label, x.detail, x.columns, x.fields, x.text,
  x.comment, x.by, x.author, x.date, x.at]);

export function gradeEvidence(reply, key, view) {
  const title = reply.source?.title || '', matches = view === 'find';
  const passages = matches ? reply.matches || [] : (reply.parts || []).flatMap(p => p.passages || []);
  const notes = new Map();
  if (!matches) for (const p of passages) for (const l of p.lines) for (const target of l.applies_to || []) {
    if (!notes.has(target)) notes.set(target, []);
    notes.get(target).push(l);
  }
  let fact = false, owned = false, complete = false, primary = false, review = false;
  for (const p of passages) {
    const lines = matches ? [p] : p.lines;
    const values = lines.filter(l => all(words(evidenceText(l)), key.fact));
    if (!values.length) continue;
    fact = true;
    const linked = matches ? p.context || [] : values.flatMap(l => notes.get(l.id) || []);
    const context = words([title, evidenceText(p), ...lines.map(evidenceText), ...linked.map(evidenceText)].join(' '));
    if (!all(context, key.owner)) {
      review ||= key.rivals.some(w => has(context, w));
      continue;
    }
    owned = true;
    if (!all(context, key.conditions)) continue;
    complete = true;
    primary ||= matches || values.some(l => l.role === 'answer' || l.role === 'closest');
  }
  return { fact, owned, complete, primary, review };
}
