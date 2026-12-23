// picks the passage that answers the question, or says none does. local arithmetic only.
import { hasModel, vec, cos } from './words.js';
const STOP = new Set(('a an the of to in on at by for from with and or not no is are was were be been being do does did done has have had will would can could should may might must it its this that these those there their they them he she his her we our you your i my me as if than then so but about into over under between during when where which what who whom whose why how many much long big large high old few per get gets got give gives use used using work works mean means there any some all each every first next most more less exactly happen happens happened page tell say says ' +
  'je jsou byl byla bylo být a i o v ve na se si s z ze do za po pro při od k ke co kdo jak kde kdy proč kolik jaký jaká jaké který která které').split(' '));
const WORD = /[\p{L}\p{N}]+(?:[_'’][\p{L}\p{N}]+)*/gu;
export const stem = w => { w = w.toLowerCase().replace(/['’]s?$/, ''); if (w.length < 4) return w;
  return w.replace(/(?:ies)$/, 'y').replace(/(?:sses)$/, 'ss').replace(/([^s])s$/, '$1').replace(/(?:ations?|ating|ated)$/, 'at').replace(/(..[^aeiou])(?:ing|ed|er|ers|e)$/, '$1').replace(/([bdgmnprt])\1$/, '$1'); };
const isId = w => /^-|[_./]|\p{Ll}\p{Lu}|\p{L}\p{N}|\p{Lu}{2,}/u.test(w);

export function parseQuestion(q) {
  const terms = [], seen = new Set(), ids = [];
  for (const raw of q.split(/\s+/)) {
    const w = raw.replace(/^["'“‘(]+|[?!.,;:"'”’)]+$/g, '');
    if (!w) continue;
    if (isId(w)) { const k = w.toLowerCase(); if (!seen.has(k)) { seen.add(k); ids.push(k); terms.push({ word: w, key: k, id: true, strict: !/^\p{Lu}+s?$/u.test(w), w: 1 }); } continue; }
    for (const p of w.match(WORD) || []) {
      const l = p.toLowerCase(); if (STOP.has(l) || l.length < 2) continue;
      const k = stem(p); if (seen.has(k)) continue; seen.add(k); terms.push({ word: p, key: k, w: 1, name: /^\p{Lu}/u.test(p) && !q.trimStart().startsWith(p) });
    }
  }
  const number = /\b(how (?:many|much|big|large|long|high|old|fast|far|tall|wide|small|often)|(?:what|which) (?:\w+ ){0,3}(?:score|price|altitude|size|number|year|percent\w*|rate|cost|discount|version|date|limit|amount|temperature|time|speed)|when|kolik|kdy)\b/i.test(q);
  const compare = /\b(difference|differ|versus|vs|compared?|rozdíl)\b/i.test(q);
  // "how big" asks for a size even when the page never says big
  const ask = /\bhow (big|large|high|tall|long|heavy|fast|old|often|much does .* weigh)/i.exec(q)?.[1].toLowerCase();
  const idea = { big: 'size', large: 'size', high: 'height', tall: 'height', long: 'length', heavy: 'weight', fast: 'speed', old: 'age', often: 'frequency' }[ask];
  if (idea && !seen.has(stem(idea))) terms.push({ word: idea, key: stem(idea), w: .45, soft: true });
  if (compare) for (const t of terms) if (/^(differenc|differ|versus|vs|compar|rozdíl)/.test(t.key)) t.w = .15;
  // the thing being counted or measured: the words right after "how many" or "what"
  const m = /\b(?:how many|how much|what|which|kolik)\s+((?:[\p{L}\p{N}-]+\s*){1,3})/iu.exec(q);
  const want = new Set((m?.[1].match(WORD) || []).map(stem)); for (const t of terms) t.stem = stem(t.word), t.want = want.has(t.key) || want.has(stem(t.word));
  const neg = NEG.test(q), lang = langOf(q);
  return { terms, number, compare, ids, neg, lang };
}

const NEG = /(?<![=.\w])(?:not|no|none|never|without|cannot|unsupported|no longer|\w+n['’]t|ne(?!w)|není|nelze|nesmí|bez)\b/i;
const NUM = /\d|\b(?:one|two|three|four|five|six|seven|eight|nine|ten|dozen|half|jeden|dva|tři|čtyři|pět|šest|sedm|osm|devět|deset)\b/i;

export function rank(doc, question) {
  const Q = parseQuestion(question), { terms } = Q, model = hasModel(), B = doc.blocks;
  // one pass over the page: which stems sit in which block
  const stems = new Map(); // stem -> { df, sample }
  const cache = new Map();
  const read = text => { let r = cache.get(text); if (r) return r; r = new Set();
    for (const w of text.match(WORD) || []) { let s = cache.get('\0' + w); if (s === undefined) { s = stem(w); cache.set('\0' + w, s); if (!stems.has(s)) stems.set(s, { df: 0, sample: w }); } r.add(s); }
    cache.set(text, r); return r; };
  for (const b of B) { b.set = read(b.text); b.low = b.text.toLowerCase(); for (const s of b.set) stems.get(s).df++; }
  const titleSet = read(doc.title || '');
  // per term: every word on the page that means the same thing, with how close it is
  for (const t of terms) {
    t.near = new Map(); let df = 0;
    if (t.id) { for (const b of B) if (hasId(b.low, t.key)) df++; t.imp = 1.6; } else {
      if (stems.has(t.key)) { t.near.set(t.key, 1); df = stems.get(t.key).df; }
      const tv = model && vec(t.word);
      t.imp = tv ? Math.min(1.25, .45 + tv.w / 20) : 1;
      if (tv) for (const [s, info] of stems) { if (s === t.key || s.length < 3 || /^\d/.test(s)) continue;
        if (s.length > 4 && t.key.length > 4 && (s.startsWith(t.key) || t.key.startsWith(s))) { t.near.set(s, .9); df = Math.max(df, info.df); continue; }
        const v = vec(info.sample); if (!v) continue; const c = cos(tv.v, v.v);
        if (c > .42) { t.near.set(s, Math.min(.92, .25 + c)); df = Math.max(df, info.df * .7); } }
    }
    t.df = df; t.idf = Math.log(1 + (B.length + 1) / (df + .5)) / Math.log(2 + 2 * B.length);
    t.weight = t.w * t.imp * (.35 + t.idf);
  }
  // on a page in another language a word without a match says little, so it weighs less
  const foreign = model && !!doc.lang && !!Q.lang && doc.lang !== Q.lang;
  if (foreign) for (const t of terms) if (!t.near.size && !t.id) t.weight *= .35;
  const total = terms.reduce((a, t) => a + t.weight, 0) || 1;
  const inSet = (t, set, low) => { if (t.id) return hasId(low, t.key) ? 1 : 0; let m = 0; if (set.has(t.key)) return 1; if (t.near.size < set.size) { for (const [s, c] of t.near) if (c > m && set.has(s)) m = c; } else for (const s of set) { const c = t.near.get(s); if (c > m) m = c; } return m; };
  const heads = new Map();
  const headOf = p => { const k = p.join('\n'); let h = heads.get(k); if (!h) { const low = k.toLowerCase(), set = read(k); h = terms.map(t => inSet(t, set, low)); heads.set(k, h); } return h; };
  const own = B.map(b => terms.map(t => inSet(t, b.set, b.low)));
  const inTitle = terms.map(t => inSet(t, titleSet, (doc.title || '').toLowerCase()));
  // a number standing right beside a word of the question is what "how many" and "what score" ask for
  const wanted = terms.filter(t => t.want), asked = wanted.length ? wanted : terms.filter(t => !t.id && t.weight > total * .1);
  const figure = text => { const w = text.match(/[\p{L}\p{N}.,]+/gu) || []; for (let i = 0; i < w.length; i++) if (/^\d/.test(w[i])) for (let j = Math.max(0, i - 2); j <= Math.min(w.length - 1, i + 2); j++) { if (j === i) continue; const s = stem(w[j].replace(/[.,]+$/, '')); if (s.length < 2) continue; if (asked.some(t => s === t.key || s === t.stem || t.near.get(s) >= .7)) return true; } return false; };
  // meaning of whole passages, only needed when the words themselves cannot match
  if (foreign) { const qv = mean(question.match(WORD) || []); for (const b of B) b.sem = b.text.length > 30 ? Math.max(0, ...sentences(b.text).map(x => { const v = mean(x.match(WORD) || []); return v ? cos(qv, v) : 0; })) : 0; }
  B.forEach((b, i) => {
    const h = headOf(b.path); let s = 0, cover = 0, got = 0;
    const near = [own[i - 1], own[i + 1], own[i - 2]].filter((x, j) => x && B[[i - 1, i + 1, i - 2][j]].path.at(-1) === b.path.at(-1));
    b.hit = terms.map((t, k) => {
      const o = own[i][k], c = Math.max(o, h[k] * .75, inTitle[k] * .5, ...near.map(x => x[k] * .55));
      s += t.weight * c; cover += t.weight * Math.max(o, h[k] * .95, inTitle[k] * .9, ...near.map(x => x[k] * .85)); got += o * t.weight; return o; });
    b.cover = cover / total;
    s /= total;
    if (foreign) { s = s * .55 + b.sem; b.cover = Math.max(b.cover, b.sem * 1.25); }
    // a sentence holding the words together beats a long block that only scatters them
    if (b.text.length > 220 && got) { let top = 0; for (const x of sentences(b.text)) { const set = read(x), low = x.toLowerCase(); let v = 0; terms.forEach((t, k) => v += t.weight * Math.max(inSet(t, set, low), h[k] * .75, inTitle[k] * .5, ...near.map(x => x[k] * .55))); if (v > top) top = v; } s = s * .45 + top / total * .55; }
    if (!got) s *= .45;
    if (Q.number) s *= NUM.test(b.text) ? (figure(b.text) ? 1.45 : 1.05) : .75;
    if (Q.neg) s *= NEG.test(b.text) ? 1.3 : .8;
    if (b.edge) s *= .6; if (b.link > .8) s *= .6;
    if (b.kind === 'h') s *= .7;
    if (b.text.length < 25) s *= .85;
    s /= 1 + .12 * Math.max(0, Math.log(b.text.length / 700));
    b.score = s;
  });
  return { ...Q, terms, total, foreign, figure, touches: (k, text) => inSet(terms[k], read(text), text.toLowerCase()) > .5, order: B.map((b, i) => i).filter(i => B[i].score > .05).sort((a, b) => B[b].score - B[a].score || a - b) };
}
export const sentences = t => t.split(/(?<=[.!?]["”“)]?)\s+(?=[\p{Lu}\p{N}"“„(])/u);
const mean = words => { const v = new Float32Array(256); let n = 0; for (const w of words) { const r = vec(w); if (!r) continue; n++; for (let k = 0; k < 256; k++) v[k] += r.v[k] * r.w; } if (!n) return null; const l = Math.sqrt(v.reduce((a, x) => a + x * x, 0)) || 1; return v.map(x => x / l); };
const CZ = /[ěřůčžš]|\b(?:jak|kde|kdo|kolik|jsou|který|která|podle|jako|nebo)\b/gi, EN = /\b(?:the|of|and|is|what|which|how|with|for|does)\b/gi;
export const langOf = t => { const c = (t.match(CZ) || []).length, e = (t.match(EN) || []).length; return c > e ? 'cs' : e ? 'en' : ''; };
const hasId = (low, id) => { let i = low.indexOf(id); while (i >= 0) { const a = low[i - 1], z = low[i + id.length]; if (!(a && /[\p{L}\p{N}_-]/u.test(a) && /[\p{L}\p{N}]/u.test(id[0])) && !(a === '-' && id[0] === '-') && !(z && /[\p{L}\p{N}_]/u.test(z))) return true; i = low.indexOf(id, i + 1); } return false; };

// a uniform list inside the page's own data answers "which ... are listed" better than its text does
export function pickTable(tables, Q, docTitle) {
  let best = null;
  for (const t of tables) {
    const cols = t.keys.filter(k => !/(^|[._])(id|slug|url|href|link|src|image|icon)s?$|_link$|Id$|Url$/i.test(k));
    if (!cols.length || t.rows.length < 3) continue;
    const words = new Set((cols.join(' ') + ' ' + t.name + ' ' + docTitle).replace(/([a-z])([A-Z])/g, '$1 $2').match(WORD)?.flatMap(w => w.split('_')).map(stem));
    const colWords = new Set(cols.join(' ').replace(/([a-z])([A-Z])/g, '$1 $2').match(/[\p{L}\p{N}]+/gu)?.map(stem));
    const hit = Q.terms.filter(x => words.has(x.key)), inCols = Q.terms.filter(x => colWords.has(x.key));
    const s = hit.length / Q.terms.length;
    if (inCols.length && s > (best?.s || .6)) {
      const len = k => t.rows.reduce((a, r) => a + (r[k]?.length || 0), 0), longest = cols.reduce((a, k) => len(k) > len(a) ? k : a);
      best = { s, t, cols: cols.filter(k => k === longest || k.replace(/([a-z])([A-Z])/g, '$1 $2').match(/[\p{L}\p{N}]+/gu).some(w => Q.terms.some(x => x.key === stem(w)))) };
    }
  }
  return best;
}
