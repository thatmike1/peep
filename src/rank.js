// finds the words of the question on the page and scores every block for one part of the question. local arithmetic only.
import { hasModel, vec, cos } from './words.js';
import { WORD, stem, synonyms, abroad, sameFamily, closed, KINDS } from './lex.js';

const CZ = /[ěřůčžš]|\b(?:jak|kde|kdo|kolik|jsou|který|která|podle|jako|nebo)\b/gi, EN = /\b(?:the|of|and|is|what|which|how|with|for|does)\b/gi;
export const langOf = t => { const c = (t.match(CZ) || []).length, e = (t.match(EN) || []).length; return c > e ? 'cs' : e ? 'en' : ''; };
// --delete is not --delete-before
export const hasId = (low, id) => { let i = low.indexOf(id); while (i >= 0) { const a = low[i - 1], z = low[i + id.length]; if (!(a && /[\p{L}\p{N}_-]/u.test(a) && /[\p{L}\p{N}]/u.test(id[0])) && !(a === '-' && id[0] === '-') && !(z && /[\p{L}\p{N}_]/u.test(z)) && !(id[0] === '-' && z === '-' && /[\p{L}\p{N}]/u.test(low[i + id.length + 1] || ''))) return true; i = low.indexOf(id, i + 1); } return false; };

// which words sit in which block, built once per page and shared by every part of the question
export function index(doc) {
  const B = doc.blocks, stems = new Map(), inner1 = new Set(), one = new Map(), cache = new Map();
  const wordSet = text => {
    let r = cache.get(text); if (r) return r; r = new Set();
    for (const w of text.match(WORD) || []) {
      let list = one.get(w);
      if (!list) {
        // DataCloneError and move_and_slide also count as the words they are made of
        const inner = /_|\p{Ll}\p{Lu}/u.test(w) ? w.split(/_|(?<=\p{Ll})(?=\p{Lu})/u).filter(x => x.length > 2) : [];
        list = [w, ...inner].map(x => { const s = stem(x); if (x !== w) inner1.add(s); if (!stems.has(s)) stems.set(s, { df: 0, sample: x }); return s; }); one.set(w, list);
      }
      for (const s of list) r.add(s);
    }
    cache.set(text, r); return r;
  };
  for (const b of B) { b.set = wordSet(b.text); b.low = b.text.toLowerCase(); for (const s of b.set) stems.get(s).df++; }
  // the heading a block sits under, and how far below it
  let head = -1; B.forEach((b, i) => { if (b.kind === 'h') head = i; b.under = head; });
  doc.lang = langOf(B.filter(b => !b.edge).slice(0, 400).map(b => b.text).join(' ').slice(0, 20000));
  return { B, stems, inner: inner1, wordSet, title: doc.title || '', lang: doc.lang, model: hasModel() };
}

// every word on the page that can stand for the term, with how close it is
export function weigh(ix, part, lang) {
  const { B, stems, model } = ix, foreign = !!ix.lang && !!lang && ix.lang !== lang, slavic = ix.lang === 'cs';
  for (const t of part.terms) {
    // SSO on the question, Single Sign-On on the page
    if (t.id && !t.strict && t.word.length > 2 && !B.some(b => hasId(b.low, t.key))) { const re = new RegExp('\\b' + [...t.word].map(c => c + '[\\p{L}]*').join('[ -](?:of |and |the )?') + '\\b', 'u'); const hit = B.map(b => re.exec(b.text)?.[0]).find(Boolean); if (hit) t.alias = hit.toLowerCase(); }
    t.near = new Map(); let df = 0; const add = (s, c) => { if (c > (t.near.get(s) || 0)) t.near.set(s, c); df = Math.max(df, stems.get(s).df * c); };
    if (t.id || t.qty || t.lit) { for (const b of B) if (find(t, b.set, b.low)) df++; }
    if (!t.qty && !t.lit && (!t.id || !t.strict)) {
      const syn = synonyms(t.key), fam = foreign ? [...abroad(t.word)].map(stem) : [], tv = model && !t.num && !t.id && !(t.name && !foreign) && vec(t.word);
      t.imp = tv ? Math.min(1.25, .45 + tv.w / 20) : 1;
      for (const [s, info] of stems) {
        if (s === t.key) { add(s, 1); continue; }
        if (t.num || s.length < 3) continue;
        if (syn.has(s) && !(t.name && !foreign && t.id !== true)) { add(s, .8); continue; }
        if (!(closed(t.key) && !foreign)) { const f = sameFamily(t.key, s, slavic); if (f) { add(s, f); continue; } }
        // identifiers shorten words: abbrev, param, max
        if (ix.inner.has(s) && s.length > 3 && t.key.length > s.length + 1 && t.key.startsWith(s) && !stems.has(t.key.slice(s.length)) && !stems.has(t.key.slice(s.length + 1))) { add(s, .8); continue; }
        if (fam.some(x => x === s || sameFamily(x, s, true))) { add(s, .88); continue; }
        if (!tv || /^\d/.test(s) || (closed(t.key) && (!foreign || closed(s)))) continue;
        const v = vec(info.sample); if (!v) continue; const c = cos(tv.v, v.v);
        if (c > (t.name ? .55 : .42)) add(s, foreign ? Math.min(.92, .28 + c) : c >= .66 && !t.key.startsWith(s) && !s.startsWith(t.key) ? .8 : Math.min(.69, .5 + (c - .42) * .8));
      }
    }
    t.df = df; t.idf = Math.log(1 + (B.length + 1) / (df + .5)) / Math.log(2 + 2 * B.length);
    t.weight = t.w * (t.id ? 1.5 : t.qty ? 1.4 : t.imp || 1) * (.35 + t.idf);
  }
  part.foreign = foreign;
  part.total = part.terms.reduce((a, t) => a + (t.soft ? 0 : t.weight), 0) || part.terms.reduce((a, t) => a + t.weight, 0) || 1;
  // names, code and figures that are nowhere on the page: whatever the page says, it is not about them
  part.gone = part.terms.filter(t => !t.soft && !t.byKind && (t.strict || t.qty || t.lit || t.num || t.name || t.id) && !t.df && !(foreign && t.name && !model));
  return part;
}
export function find(t, set, low) {
  if (t.qty) { const flat = low.replace(/(\d)[\s\u00a0\u202f]+(?=[\p{L}%])/gu, '$1'); let i = flat.indexOf(t.key); while (i >= 0) { if (!/[\d.,]/.test(flat[i - 1] || ' ') && !/[\p{L}\p{N}]/u.test(flat[i + t.key.length] || ' ')) return 1; i = flat.indexOf(t.key, i + 1); } return 0; }
  if (t.lit) return ['\'', '"', '‘', '“', '`'].some((q, i) => low.includes(q + t.key + ['\'', '"', '’', '”', '`'][i])) || low.split(/[\s|]+/).includes(t.key) ? 1 : 0;
  if (t.id && (hasId(low, t.key) || (t.alias && low.includes(t.alias)))) return 1;
  if (t.id && t.strict) return 0;
  if (set.has(t.key)) return 1;
  let m = 0; if (t.near.size < set.size) { for (const [s, c] of t.near) if (c > m && set.has(s)) m = c; } else for (const s of set) { const c = t.near.get(s); if (c > m) m = c; }
  return m;
}
export const matcher = (ix, part) => text => { const set = ix.wordSet(text), low = text.toLowerCase(); return part.terms.map(t => find(t, set, low)); };
export const isKind = (part, text) => !part.kind || (part.paid && !KINDS.currency(text) ? false : part.kind === 'either' ? part.of.some(k => KINDS[k](text)) : KINDS[part.kind](text));
// "what does the volume filter do": is the thing beside the name, and are the words in the same order
export function phrase(part, text) { if (!part.pairs.length) return 0; const w = (text.match(WORD) || []).map(stem); let n = 0; for (const [a, b] of part.pairs) for (let i = 0; i < w.length - 1; i++) if (w[i] === a && (w[i + 1] === b || w[i + 2] === b)) { n++; break; } return n / part.pairs.length; }

// "how many" asks for a number that counts the thing: "2 size charts", "8 parallel attention layers", "heads: 8",
// and with "can" or "maximum" also "columns ... (up to 32". "in three different ways" counts ways, not heads
export function tied(part, text) {
  const w = text.match(/[\p{L}\p{N}.,'’]+|[:=|()]/gu) || [], asked = part.terms.some(t => t.want) ? part.terms.filter(t => t.want) : part.terms.filter(t => !t.soft && !t.light), is = x => { const s = stem((x || '').replace(/[.,]+$/, '')); return asked.some(t => (t.near.get(s) || 0) >= .75); };
  for (let i = 0; i < w.length; i++) if (KINDS.number(w[i]) && KINDS.number(w.slice(Math.max(0, i - 2), i + 3).join(' '))) {
    for (let j = i + 1; j <= i + 4 && w[j] && !/^[:=|()]$/.test(w[j]); j++) if (is(w[j])) return true;
    const noun = (w[i + 1] || '').length > 3 && /\p{Ll}s$/u.test(w[i + 1]) || /\p{Ll}{3,}s$/u.test(w[i + 2] || '') && /^\p{Ll}+$/u.test(w[i + 1] || '');
    if (!noun && [i - 1, i - 2, i - 3].some(j => is(w[j]))) return true;
    if (part.most && /^(?:to|most|than|maximum|max|limit|of|is|maximálně|nejvýše)$/i.test(w[i - 1] || '') && w.slice(Math.max(0, i - 12), i).some(is)) return true;
  }
  return false;
}

// the name an entry goes by: "max_connections (integer)", "--delete", "fs.mkdir(path)"
export const entry = text => text.toLowerCase().replace(/^[^\p{L}\p{N}-]+/u, '').split(/[\s,=:([]/)[0];
// a first, cheap pass over all blocks. the judge in evidence.js only looks at the best of these.
export function shortlist(ix, part, size = 28) {
  const { B } = ix, { terms } = part, match = matcher(ix, part), memo = new Map(), m = text => { let r = memo.get(text); if (!r) memo.set(text, r = match(text)); return r; };
  const title = m(ix.title), own = B.map(b => terms.map(t => find(t, b.set, b.low))), none = terms.map(() => 0);
  part.own = own; part.inTitle = title; part.match = m;
  // things the question names that have an entry of their own on this page
  part.entries = new Set(terms.filter(t => t.id && t.strict && !t.soft && B.some(b => (b.kind === 'dt' || b.kind === 'h') && !b.edge && entry(b.text) === t.key)).map(t => t.key));
  const scored = [];
  B.forEach((b, i) => {
    if (b.head || (b.kind === 'h' && !(part.kind && /\d/.test(b.text) && isKind(part, b.text)))) return;
    const inside = part.kind && b.path.length && /\d/.test(b.path.at(-1)) && isKind(part, b.path.at(-1));
    const near = b.path.length ? m(b.path.at(-1)) : none, up = b.path.length > 1 ? m(b.path.slice(0, -1).join('\n')) : none, label = b.label ? m(b.label) : none;
    const same = j => B[j] && B[j].under === b.under, short = b.text.length < 60, a = same(i - 1) ? own[i - 1] : none, a2 = same(i - 2) ? own[i - 2] : none, z = same(i + 1) ? own[i + 1] : none;
    let s = 0, local = 0;
    terms.forEach((t, k) => { const here = Math.max(own[i][k], label[k] * .95), c = Math.max(here, near[k] * .9, up[k] * .75, title[k] * .75, a[k] * (short ? .85 : .7), a2[k] * (short ? .75 : .5), z[k] * .6); s += t.weight * c; local += t.weight * Math.max(here, near[k] * .7); });
    if (!local) return;
    s = (s * .65 + local * .35) / part.total;
    // the first line under a heading or term that names the thing says what it is
    const over = B[i - 1]; if (over && (over.kind === 'h' || over.kind === 'dt' || over.asks) && terms.some((t, k) => !t.soft && Math.max(near[k], label[k]) >= .8)) s *= 1.15;
    if (terms.some(t => t.id && t.strict) && b.kind !== 'tr') { const w = entry(b.text); if (terms.some(t => t.id && t.strict && t.key === w)) s *= 1.3; }
    if (part.kind) s *= isKind(part, b.text) || inside ? 1.3 : part.strict ? .7 : .9;
    if (b.edge) s *= .7; if (b.link > .8) s *= b.text.length < 200 ? .7 : .4; if (b.kind === 'pre' && !b.prose && !part.how) s *= .85;
    s /= 1 + .06 * Math.max(0, Math.log(b.text.length / 900));
    b.quick = s; scored.push([s, i]);
  });
  return scored.sort((x, y) => y[0] - x[0] || x[1] - y[1]).slice(0, size).map(x => x[1]);
}
