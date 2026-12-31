// read ownership once, in source order. use the page's original positions, even when a search has skipped hundreds of rows.
const flat = s => s.replace(/\s+/g, ' ').trim();
const same = (a, b) => a && a.home === b.home && a.by === b.by && !a.hidden === !b.hidden && !a.edge === !b.edge &&
  !a.main === !b.main && a.page === b.page && a.box === b.box && !a.unseen === !b.unseen;
const labelLike = b => b.kind === 'p' && !b.list && !b.cells && !b.byline && !b.field && !b.link &&
  b.text.length <= 160 && /\p{L}/u.test(b.text) && !/[.?,;…]$/.test(b.text);
const explicit = s => /:$/.test(s) || /^(?:as of|effective|valid|platnost|platné? od|stav k)\s/iu.test(s);

// a short paragraph can introduce a series of lists or tables, each with a separate name. a lone sentence is not a caption.
function leadIns(B) {
  const starts = new Map(), repeated = new Map();
  for (const [i, b] of B.entries()) {
    const key = b.table ? 't' + (b.root || b.table) : b.lists?.length ? 'l' + b.lists[0] : '';
    if (!key || starts.has(key)) continue;
    const prev = B[i - 1], lead = same(prev, b) && labelLike(prev) ? prev : null;
    const group = key[0] + b.home;
    starts.set(key, { lead, group });
    if (lead) repeated.set(group, (repeated.get(group) || 0) + 1);
  }
  return (key, b) => {
    const { lead, group } = starts.get(key) || {};
    return lead && same(lead, b) && (explicit(lead.text) || repeated.get(group) > 1 && lead.text.split(/\s+/).length <= 14) ? lead : null;
  };
}

export function ownersOf(B) {
  const captions = new Map(), tables = new Map(), rows = new Map(), lead = leadIns(B);
  for (const [i, b] of B.entries()) {
    if (b.of) captions.set(b.of, b);
    if (!b.table || !b.cells) continue;
    let group = tables.get(b.table);
    if (!group || !same(group.first, b)) {
      group = { first: b, heads: [] };
      tables.set(b.table, group);
    }
    if (b.group) { group.part = b; continue; }
    if (b.head) {
      if (group.started) { group.heads = []; group.started = false; }
      group.heads.push(b);
      continue;
    }
    group.started = true;
    rows.set(i, { heads: group.heads, part: group.part });
  }
  return i => {
    const b = B[i], { heads, part } = rows.get(i) || {}, t = b.root || b.table;
    const cap = t && captions.get(t), caption = cap && same(cap, b) ? cap : t && lead('t' + t, b);
    const intro = b.lists?.length && lead('l' + b.lists[0], b);
    const label = [...new Set([intro?.text, b.label].filter(s => s && s !== b.text && !b.path?.includes(s)))].join(' > ');
    const columns = heads?.length ? b.cells.map((_, k) => [...new Set(heads.map(h => h.cells[k]).filter(Boolean))].join(' / ')) : [];
    return {
      ...(label ? { label } : {}),
      ...(caption ? { caption: caption.text } : {}),
      ...(part ? { part_of: part.cells[0] } : {}),
      ...(columns.some(Boolean) ? { columns } : {}),
      ...(b.by ? { comment: b.by } : {}),
      ...(b.aside === 'quote' ? { quote: true } : {}),
      ...(b.page ? { page: b.page } : {}),
    };
  };
}

const clip = (s, n) => s.length <= n ? s : s.slice(0, n - 2).trimEnd() + ' …';
const squeeze = s => flat(s.normalize('NFC')).toLowerCase();

// the excerpt remains literal in JSON. the terminal can pair a cell with its own heading when doing so keeps the whole match.
export function describeHit(b, h, owner, title, what) {
  const { columns, ...info } = owner, { caption, part_of: part, label, quote, page, comment } = info;
  const path = (b.path || []).filter((p, k, all) => {
    if (!k && title.startsWith(p) && /^\s*(?:[|–—:·•,(\/-]|$)/.test(title.slice(p.length))) return false;
    return !(caption && caption.includes(p) || p === all[k - 1] || comment && k <= all.lastIndexOf(comment.author));
  });
  const where = [...new Set([...path, caption, part, label && !caption?.includes(label) && !path.includes(label) && label].filter(Boolean))].map(flat);
  const by = comment && [comment.author || 'author unknown', comment.at || comment.date, comment.reply_to && 'to ' + comment.reply_to].filter(Boolean).join(', ');
  const prefix = [page && 'p. ' + page, where.length && '# ' + (where.length > 4 ? [where[0], '…', ...where.slice(-3)] : where).map(s => clip(s, 150)).join(' > '), by && (quote ? 'quoted in ' : '') + flat(by)].filter(Boolean).join(' | ');
  let text = h.text;
  if (columns && !h.through) {
    const fields = b.cells.map((value, k) => ({ name: columns[k] || null, value, ...(!value ? { empty: true } : {}) }));
    if (squeeze(b.text) === squeeze(text) && fields.length <= 32 && columns.join('').length < 400) {
      info.fields = fields;
      const paired = fields.map(f => (f.name ? f.name + ': ' : '') + (f.value || '(empty)')).join(' | ');
      if (squeeze(paired).includes(squeeze(what))) text = paired;
      else text = '[' + columns.join(' | ') + '] ' + text;
    }
  }
  return { info, text: (prefix ? prefix + ' | ' : '') + (quote ? '> ' : '') + text };
}
