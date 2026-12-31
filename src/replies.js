// a discussion as it hangs together: who wrote what, when, and under whom. an answer is never called the post it answers, words that
// are quoted are told apart from those of the one who quotes them, and what the markup does not say is said to be unknown. the words are
// those that the text of the page has, so code, tables and links in the middle of a sentence are read here as they are there
import { voices } from './thread.js';
import { treeOf, words } from './cards.js';
import { decode, fromHtml } from './page.js';

const MORE = /(?<!\p{L})(?:(?:load|show|view|see|read|expand)\s+(?:all\s+|the\s+)?(?:\d+\s+)?(?:more|other|previous|older|hidden|all)|\d+\s+(?:more|other|older|další\p{L}*)|(?:načíst|zobrazit)\s+(?:další|více|všech\p{L}*)|více)\s+(?:\d+\s+)?(?:repl(?:y|ies)|comments?|answers?|messages?|posts?|responses?|odpověd\p{L}*|komentář\p{L}*)|^\s*\d+\s+repl(?:y|ies)\s*$/iu;
// what a visitor may do with a comment, and how many did. a line of nothing else is not what somebody wrote
const DO = String.raw`(?:reply|report|share|permalink|edit|delete|flag|like|likes|upvote|downvote|vote|votes|quote|link|copy link|save|follow|more|parent|odpovědět|nahlásit|sdílet|to se mi líbí|#?\d+)`, DOES = new RegExp(String.raw`^\W*${DO}(?:[\s\W]+${DO})*\W*$`, 'iu');
const SAYS = /^(?:\s*[,·•|–—-])?\s*(?:(?:says|said|wrote|writes|píše|napsal[a]?)(?!\p{L})[^:\n]{0,40}(?::\d\d[^:\n]{0,8})?:)?\s*:?\s*/iu;
const lines = s => decode(s).split('\n').map(l => l.replace(/[^\S\n]+/g, ' ').trim()).filter(Boolean).join('\n');

// { talks, list, notes, gaps }. gaps: what the page as a whole lacks, which the reader tells for every view of it. list: n, by (author, date, and what else the page says of the writer), to (the number of the one it answers) or lost
// (it answers one that is not here), depth, kind, talk, text, quotes, and parts: the writer's words and the quoted ones, in their order
export function threadOf(html) {
  const all = treeOf(html), at = new Map(all.map(e => [e.at, e])), said = voices(html).sort((a, b) => a.from - b.from); if (!said.length) return { talks: 0, list: [], notes: [] };
  const boxes = new Set(said.map(v => at.get(v.from)).filter(Boolean)), known = said.some(v => v.known), doc = fromHtml(html, { url: '', said }), notes = [], L = [], own = new Map(said.map(v => [v.by, []])); let shut = 0; for (const b of doc.blocks) if (b.by && !b.hidden) own.get(b.by)?.push(b);
  // a line such as "42" is what somebody wrote where it is a paragraph of the text, and a count of votes where it is not
  const written = b => (b.link || 0) < .5 && b.para;
  // step out of author headings and subheadings inside a reply. only an
  // enclosing page heading can name the discussion that several posts share.
  const topicOf = b => {
    let h = doc.blocks[b?.home];
    for (let n = 0; h?.by && n < 40; n++) h = doc.blocks[h.home];
    if (!h || h.by || h.hidden || h.kind !== 'h' || h.edge && !h.main) return;
    const subject = [...h.path, h.text].filter(s => s !== doc.title).join(' > ');
    if (subject && subject.length <= 240) return subject;
  };
  const inner = e => { for (let u = e.up; u; u = u.up) { if (boxes.has(u)) return u; if (u.tag === 'blockquote') return null; } return null; }, marked = new Map(); for (const e of all) if (e.tag === 'q' && !e.shut) { const u = inner(e), q = u && lines(words(html, e)); if (q) marked.set(u, [...(marked.get(u) || []), q]); }
  for (const v of said) {
    const e = at.get(v.from); if (!e) continue; if (e.shut) { shut++; continue; } const mine = own.get(v.by), plain = mine.some(b => !b.edge && !b.byline), parts = []; let box = null, named = false;
    const add = (text, quote, id) => { const p = parts.at(-1); if (p && !!p.quote === quote && (!quote || box === id)) p.text += '\n' + text; else parts.push({ text, ...(quote ? { quote } : {}) }); box = quote ? id : null; };
    // where all of it stands in a part of the page that is no text, a footer or a form, it is still what was said. a menu inside a comment is not
    for (const b of mine) {
      if (b.byline) { named = true; continue; } if (b.edge && (plain || v.known)) continue; if (b.aside === 'quote') { add(b.text.replace(/^>[ \t]?/gm, ''), true, b.box); continue; } if (b.kind === 'pre' || b.cells) { add(b.text, false); continue; }
      let text = b.text; const who = v.by.author; if (who && !named && !parts.length && text.startsWith(who) && !/^[\p{L}\p{N}'’]/u.test(text.slice(who.length))) { text = text.slice(who.length); if (v.by.date) text = text.replace(v.by.date, ' '); text = text.replace(SAYS, ''); } named = true;
      text = text.split('\n').filter(l => l.trim() && !MORE.test(l) && (!DOES.test(l) || written(b))).join('\n').trim(); if (text) add(text, false);
    }
    const quotes = [...parts.filter(p => p.quote).map(p => p.text), ...(marked.get(e) || [])]; L.push({ at: v.from, by: v.by, topic: topicOf(mine[0]), up: v.up, typed: v.typed, lost: v.lost, turn: v.turn, text: parts.filter(p => !p.quote).map(p => p.text).join('\n'), quotes, parts });
  }
  const n = new Map(L.map((x, i) => [x.at, i + 1])); for (const x of L) { x.n = n.get(x.at); x.to = x.up !== undefined && n.has(x.up) ? n.get(x.up) : null; }
  const deep = x => { let d = 0; for (let u = x; u?.to && d < 40; u = L[u.to - 1]) d++; return d; }; for (const x of L) { x.depth = deep(x); x.kind = x.to || x.by.reply_to || x.lost ? 'reply' : x.typed ? 'post' : 'comment'; }
  // two talks on one page are two: each one says which it belongs to. a page made for one talk holds one
  const root = x => { let u = x, d = 0; while (u.to && d++ < 40) u = L[u.to - 1]; const e = at.get(u.at); return known ? null : u.typed && L.some(y => y.to === u.n) ? e : e.up; }, talks = []; for (const x of L) { const r = root(x); if (!talks.includes(r)) talks.push(r); x.talk = talks.indexOf(r) + 1; }
  const lost = L.filter(x => x.lost).length, turns = L.filter(x => x.turn).length, bare = L.filter(x => !x.by.author).length, later = !known && all.some(e => !e.shut && /^(?:a|button|summary|span|div)$/.test(e.tag) && !e.kids.some(k => /^(?:a|button|div|p|ul)$/.test(k.tag)) && e.inside - e.start < 200 && MORE.test(decode(html.slice(e.start, e.inside).replace(/<[^>]*>/g, ' ')).trim()));
  if (later) notes.push('PARTIAL: the page offers more replies that are not in it, so some are missing');
  if (lost) notes.push(`PARTIAL: ${lost} ${lost > 1 ? 'replies answer' : 'reply answers'} something that is not on this page`); if (turns) notes.push(`PARTIAL: ${turns} of them answer each other in a circle, so their order is not known`); if (shut) notes.push(`${shut} more ${shut > 1 ? 'are' : 'is'} hidden on the page and left out`); if (bare) notes.push(`${bare} ${bare > 1 ? 'have' : 'has'} no name in the markup`);
  return { talks: talks.length, list: L, notes, ...(doc.gaps?.length || doc.cut ? { gaps: [...(doc.gaps || []), ...(doc.cut ? [`the page breaks off ${doc.cut}`] : [])] } : {}) };
}
