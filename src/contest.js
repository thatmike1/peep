// a second look at a page whose passages all fell short, from the other side. the first look asks of each passage whether its words
// answer the question. this one takes every complete statement of the page, a sentence, an item or a row with all that names it,
// and lets them compete: how much of what the question is about do they carry, counted by how rare that is on this page, and is
// there an answer of the asked kind in them. a clear winner may well answer in words of its own. that is worth showing, with what
// is missing, and never a full answer. when many do equally well the question has no hold on the page.
import { isKind, matcher, tied, rival } from './rank.js';
import { sentences, sameFamily, KINDS, WORD, stem } from './lex.js';
import { field } from './fields.js';
import { placed, asksWhere } from './relate.js';

const THING = /^(?:noun|name|clause)$/, NAMEISH = /(?<=[\p{L}\p{N},:;)–-]\s+)(?!(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)days?\b|(?:January|February|March|April|May|June|July|August|September|October|November|December)\b)\p{Lu}\p{Ll}+/u, SAYS = /\p{L}{2,}\s+\S+/u;
// an hour may be written "by 11", and "until when" takes an hour as well as a day. too loose to answer with, enough to look at
const HOUR = /(?<!\p{L})(?:by|at|until|till|before|after|from|od|do|v)\s+\d{1,2}(?![\d%]|[.,:]\d|\s?(?:[\p{Sc}]|kg|km|cm|mm|m|g|days?|weeks?|months?|minutes?|hours?|years?|items?|people|persons?)(?!\p{L}))/iu;
const near_ = (part, s) => { const of = part.kind === 'either' ? part.of : [part.kind]; return of.some(k => k === 'time' || k === 'date') && !part.year && (HOUR.test(s) || KINDS.time(s)); };
export function contest(ix, part) {
  const where = asksWhere(part.text), group = /^\W*(?:who|kdo)\s+(?:gets?|can|may|has|have|must|needs?|pays?|is (?:allowed|entitled|eligible|exempt)|může|smí|musí|platí|nemusí|neplatí)(?!\p{L})/iu.test(part.text), typed = part.kind || part.who || where;
  const { B } = ix, { terms } = part, match = matcher(ix, part), title = match(ix.title), out = { winners: [], near: [] }; if (part.gone.length || part.side) return out;
  // what the whole page is about tells no passage from another
  let own = terms.map((t, k) => k).filter(k => !terms[k].soft && !terms[k].light && !terms[k].byKind && title[k] < .7); if (!own.length && part.strict) own = terms.map((t, k) => k).filter(k => terms[k].byKind && !terms[k].light && terms[k].said && title[k] < .7);
  const known = own.filter(k => terms[k].said), lost = own.filter(k => !terms[k].said); if (!own.length && !(part.strict && part.kind)) return out;
  // a word the page never uses, by the other words of the matter it belongs to
  const slavic = ix.lang === 'cs', stems = [...ix.stems.keys()].filter(s => s.length > 1), mates = key => { const f = [...field(key)]; return stems.filter(s => key.length > 3 && s.length > key.length + 2 && s.startsWith(key) || f.some(w => w === s || sameFamily(w, s, slavic) >= .85)); };
  const kin = new Map(lost.filter(k => !terms[k].name && !terms[k].id && !terms[k].num).map(k => [k, mates(terms[k].key).filter(s => !terms.some(t => t.key === s))]).filter(([, l]) => l.length)), akin = (s, k) => { const set = ix.wordSet(s); return kin.has(k) && kin.get(k).some(w => set.has(w)) ? .6 : 0; };
  const rare = terms.map(t => t.w * t.idf), all = known.reduce((a, k) => a + rare[k], 0) + lost.reduce((a, k) => a + terms[k].w * .5, 0), seen = [];
  B.forEach((b, i) => {
    if (b.kind === 'h' || b.head || b.edge || b.hidden || b.data || b.beside || part.rows?.get(i)?.is === 'other' || b.link > .5 || b.kind === 'dt' || b.kind === 'summary' || b.kind === 'caption' || (b.kind === 'pre' && !b.prose) || b.text.length > 2500) return;
    const head = [b.path.at(-1) || '', b.label || ''].join('\n'), over = match(head), up = match(b.path.slice(0, -1).join('\n')), top_ = b.cells ? B.filter(x => x.table === b.table && x.head).map(x => x.text).join('\n') : '', heads = b.cells ? match(top_) : over, L = b.cells ? [b.text] : sentences(b.text), hits = L.map(s => match(s)); let top = null;
    L.forEach((s, j) => { if (!SAYS.test(s) || /[?:]\W*$/.test(s)) return;
      const has = terms.map((_, k) => Math.max(hits[j][k], over[k] * .9, b.cells ? heads[k] * .9 : 0, up[k] * .6, (hits[j - 1]?.[k] || 0) * .8, (hits[j + 1]?.[k] || 0) * .5)), near = lost.reduce((a, k) => a + terms[k].w * .5 * (akin(s, k) || akin(b.cells ? head + '\n' + top_ : head, k) * .8), 0), subject = (known.reduce((a, k) => a + rare[k] * (has[k] >= .5 ? has[k] : 0), 0) + near) / (all || 1);
      const kind = !part.kind ? !(part.who || where || group) || part.who && (group || NAMEISH.test(s)) || group || where && placed(s) : near_(part, s) || isKind(part, s) && (!part.count || b.cells || tied(part, s) || lost.some(k => akin(s, k))), v = subject + (part.kind && kind ? .25 : 0) + (known.some(k => over[k] >= .8) ? .02 : 0); if (!top || v > top.v) top = { i, v, subject, kind, has, near, kinds: lost.filter(k => akin(s, k)).length }; });
    if (top) seen.push(top);
  });
  seen.sort((a, b) => b.v - a.v || a.i - b.i); out.near = seen.filter(x => x.subject > .1 || (part.strict && x.kind && part.kind !== 'number')).slice(0, 12).map(x => x.i);
  const fit = seen.filter(x => x.kind || !(part.strict || part.who || where)), best = fit[0]; if (!best) return out;
  // "is there a sauna": the thing itself has to be there, and what else the question names does not stand in for it
  const wanted = /(?<!\p{L})(?:(?:is|are) there|do (?:you|they) (?:have|offer|sell|take|serve)|máte|je tu|nabízíte|prodáváte)\s+(?:an?\s+|any\s+|also\s+|i\s+)*((?:[\p{L}-]+\s*){1,3})/iu.exec(part.text)?.[1].match(WORD)?.map(stem) || []; const asked = own.filter(k => wanted.includes(terms[k].key)); if (asked.length && asked.every(k => lost.includes(k) && !kin.has(k))) return out;
  // the only place on the page with an answer of that kind, on a page that keeps speaking of everything else in the question
  if (part.strict && part.kind !== 'number' && fit.length < 4 && fit.every(x => B[x.i].under === B[best.i].under) && lost.every(k => kin.has(k)) && known.every(k => best.has[k] >= .55 || B.filter(b => !b.edge && !b.hidden && match(b.text)[k] >= .7).length > 1) && !own.some(k => terms[k].name || terms[k].num) && (known.length || !own.length)) return { ...out, winners: fit.map(x => x.i), gaps: own.filter(k => best.has[k] < .55).map(k => terms[k].word) };
  // the one telephone number of the page, for "what number do i call at night"
  if (/^(?:phone|email)$/.test(part.kind || '') && fit.length === 1 && !own.some(k => (terms[k].name || terms[k].num || terms[k].id) && best.has[k] < .7)) return { ...out, winners: [best.i], gaps: own.filter(k => best.has[k] < .55).map(k => terms[k].word) };
  // it has to be about a thing that was asked for, not only about something one can do with many things
  const broad = Math.max(3, seen.length * .2), guess = rival(part, B[best.i].text), headed = match(B[best.i].path.at(-1) || ''), things = known.filter(k => best.has[k] >= .8 && (terms[k].df <= broad || part.strict && best.kind && headed[k] >= .8) && (guess || THING.test(terms[k].role) || !own.some(j => THING.test(terms[j].role)))), names = own.some(k => (terms[k].name || terms[k].strict || terms[k].num) && !terms[k].scene && best.has[k] < .7);
  if (!(things.length || best.near && (typed || group || best.kinds > 1 || known.some(k => best.has[k] >= .8))) || names || best.subject < ((part.kind || group) && best.kind || guess ? .25 : .35)) return out;
  // "commercial support" is a kind of support: a statement about commercial systems, that gives nothing of what was asked, is not about it
  const flow = (part.text.match(WORD) || []).map(stem), heads = k => { const j = flow.indexOf(terms[k].key), n = j < 0 ? -1 : own.find(x => terms[x].key === flow[j + 1]) ?? -1; return n >= 0 && lost.includes(n) && !kin.has(n) && THING.test(terms[n].role) && !terms[n].verb; };
  if (things.length && !best.near && !(part.kind && best.kind) && things.every(heads)) return out;
  const even = fit.filter(x => x.v > best.v - .08), one = even.every(x => x.i === best.i || (B[x.i].table ? B[x.i].table === B[best.i].table : B[x.i].under === B[best.i].under)); if (even.length > (one ? 4 : 2)) return out;
  return { ...out, winners: even.map(x => x.i), gaps: own.filter(k => best.has[k] < .55).map(k => terms[k].word) };
}
