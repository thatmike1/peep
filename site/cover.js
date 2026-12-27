// lays the lines that peep printed over the text of the page, as Defuddle printed it: which parts show, which stay covered, and where the
// evidence stands. a picture of the record and no judge. what counts as found or missing comes from the record itself
(() => {
  // letters and digits only, with the way back to the place each one came from
  const bare = text => { let s = ''; const at = []; for (let i = 0; i < text.length; i++) for (const c of text[i].toLowerCase()) if (/[\p{L}\p{N}]/u.test(c)) { s += c; at.push(i); } return { s, at }; };
  // one line of Markdown as the words a reader sees
  const plain = s => s.replace(/\*\*|`/g, '').replace(/\\([\\`*_{}[\]()#+.!|<>~-])/g, '$1').replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').trim();

  function blocks(markdown) {
    const out = []; let code = false, table = 0;
    for (const line of markdown.split('\n')) {
      if (/^\s*(```|~~~)/.test(line)) { code = !code; continue; }
      if (code) { out.push({ kind: 'code', text: line }); continue; }
      const row = line.trim().startsWith('|'); if (!row) table = 0;
      if (!line.trim() || /^\s*\|?[\s:|-]*-{3}[\s:|-]*$/.test(line)) continue;
      const head = line.match(/^(#+)\s+(.*)/), item = line.match(/^\s*(?:[-*+]|\d+[.)])\s+(.*)/);
      if (head) out.push({ kind: 'head', text: plain(head[2]) });
      else if (row) { const cells = line.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(plain); out.push({ kind: 'row', first: !table++, cells, text: cells.join(' | ') }); }
      else if (item) out.push({ kind: 'item', text: plain(item[1]) });
      else out.push({ kind: 'text', text: plain(line.replace(/^\s*>\s?/, '')) });
    }
    let at = 0; for (const b of out) { b.from = at; at += b.text.length + 1; b.to = at - 1; }
    return out;
  }

  const place = (page, from, length) => [page.at[from], page.at[from + length - 1] + 1];
  // where a piece of evidence stands. its parts keep their order, and of all such places the one counts where they are closest together
  function stand(page, words, inside = () => false) {
    const parts = words.split('…').map(p => bare(p).s).filter(Boolean); let best = null;
    for (let i = page.s.indexOf(parts[0]); i >= 0; i = page.s.indexOf(parts[0], i + 1)) {
      const hits = [[i, parts[0].length]]; let end = i + parts[0].length;
      for (const p of parts.slice(1)) { const j = page.s.indexOf(p, end); if (j < 0) return best?.spots || []; hits.push([j, p.length]); end = j + p.length; }
      const spots = hits.map(h => place(page, ...h)), cost = end - i - (spots.every(s => inside(...s)) ? 1e6 : 0); if (!best || cost < best.cost) best = { cost, spots };
    }
    return best?.spots || [];
  }
  // the rule takes some evidence in more than one wording: the first one, and those in "or", which a record from before that doesn't have
  const wordings = e => [e.words, ...e.or ?? []];
  // a printed reply, cut where the evidence that is in it begins and ends
  function marked(text, expected, found) {
    const page = bare(text), spots = expected.filter(e => found.includes(e.id)).flatMap(e => wordings(e).map(w => stand(page, w)).find(s => s.length) ?? []).sort((x, y) => x[0] - y[0]), out = []; let at = 0;
    for (const [from, to] of spots) { if (from < at) continue; if (from > at) out.push({ text: text.slice(at, from) }); out.push({ text: text.slice(from, to), need: true }); at = to; }
    return at < text.length ? [...out, { text: text.slice(at) }] : out;
  }

  function cover(kase) {
    const list = blocks(kase.defuddle.stdout), all = list.map(b => b.text).join('\n'), page = bare(all), shown = [], needs = [], strange = [];
    // what peep printed, without its title line and its own remarks
    let last = 0; const [, ...lines] = kase.peep.stdout.split('\n');
    const lay = text => { const { s } = bare(text); if (!s) return true; let i = page.s.indexOf(s, last); if (i < 0) i = page.s.indexOf(s); if (i < 0) return false; last = i + s.length; shown.push(place(page, i, s.length)); return true; };
    if (kase.peep.claim === 'sure' || kase.peep.claim === 'unsure') for (const line of lines) {
      if (!line.trim() || line === '…' || /^\[.*\]$/.test(line)) continue;
      if (/^#+ /.test(line)) { const name = bare(line.split(' > ').pop()).s, b = list.find(b => b.kind === 'head' && b.from >= (page.at[last] || 0) && bare(b.text).s === name) || list.find(b => b.kind === 'head' && bare(b.text).s === name); if (b) { shown.push([b.from, b.to]); last = Math.max(0, page.at.findIndex(i => i >= b.to)); } continue; }
      // a table without a line of names has its first row said as names in one of the two, so a line that is not there whole is tried in parts
      if (!lay(line) && !line.split(/(?<=[.!?:]) /).map(lay).some(Boolean)) strange.push(line);
    }
    const inside = (a, b) => shown.some(([x, y]) => a >= x && b <= y);
    for (const e of kase.expected) {
      // what was found lies where a wording was printed. what is missing is shown in the first one
      const missing = kase.peep.evidence.missing.includes(e.id), all = (missing ? [e.words] : wordings(e)).map(w => stand(page, w, inside)), spots = all.find(s => s.length && s.every(x => inside(...x))) ?? all.find(s => s.length) ?? [];
      if (!spots.length) strange.push(e.words); for (const [from, to] of spots) needs.push({ id: e.id, from, to, missing });
    }
    // cut every block where something begins or ends
    const parts = list.map(b => {
      const cuts = new Set([b.from, b.to]); for (const [x, y] of [...shown, ...needs.map(n => [n.from, n.to])]) for (const c of [x, y]) if (c > b.from && c < b.to) cuts.add(c);
      const at = [...cuts].sort((x, y) => x - y), bits = [];
      for (let i = 0; i + 1 < at.length; i++) { const [from, to] = [at[i], at[i + 1]], need = needs.find(n => from >= n.from && to <= n.to); bits.push({ text: all.slice(from, to), from, shown: inside(from, to), need: need?.id, missing: !!need?.missing }); }
      // the full stop after the last word belongs to what was printed
      for (let i = 1; i < bits.length; i++) if (bits[i - 1].shown && !bits[i].shown && !/[\p{L}\p{N}]/u.test(bits[i].text)) bits[i].shown = true;
      return { ...b, bits, shown: bits.length > 0 && bits.every(x => x.shown) };
    });
    return { blocks: parts, strange, length: all.length };
  }
  globalThis.PEEP_COVER = { cover, marked };
})();
