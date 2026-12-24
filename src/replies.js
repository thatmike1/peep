// a discussion as it hangs together: who wrote what, when, and under whom. an answer is never called the post it answers, words that
// are quoted are told apart from those of the one who quotes them, and what the markup does not say is said to be unknown
import { voices, NAMES } from './thread.js';
import { treeOf, words } from './cards.js';
import { decode } from './page.js';

const MORE = /(?<!\p{L})(?:(?:load|show|view|see|read|expand)\s+(?:all\s+|the\s+)?(?:\d+\s+)?(?:more|other|previous|older|hidden|all)|\d+\s+(?:more|other|older|další\p{L}*)|(?:načíst|zobrazit)\s+(?:další|více|všech\p{L}*)|více)\s+(?:\d+\s+)?(?:repl(?:y|ies)|comments?|answers?|messages?|posts?|responses?|odpověd\p{L}*|komentář\p{L}*)|^\s*\d+\s+repl(?:y|ies)\s*$/iu, DOES = /^\W*(?:reply|report|share|permalink|edit|flag|like|upvote|downvote|vote|quote|link|save|follow|odpovědět|nahlásit|sdílet|\d+|#\d*)\W*$/iu;
const lines = s => decode(s).split('\n').map(l => l.replace(/[^\S\n]+/g, ' ').trim()).filter(Boolean).join('\n');
export function threadOf(html) {
  const all = treeOf(html), at = new Map(all.map(e => [e.at, e])), said = voices(html).sort((a, b) => a.from - b.from), notes = [], boxes = new Set(said.map(v => at.get(v.from)).filter(Boolean)), L = []; let shut = 0;
  for (const v of said) { const e = at.get(v.from); if (!e) continue; if (e.shut) { shut++; continue; } const quotes = [], skip = x => { if (boxes.has(x)) return true; if (x.tag === 'blockquote') { const q = lines(words(html, x, '\n')); if (q) quotes.push(q); return true; } if (/^(?:a|button|span|li|div)$/.test(x.tag) && !x.kids.length && DOES.test(decode(html.slice(x.start, x.inside)))) return true; return (NAMES(x.text) || x.tag === 'time' || /\b(?:author|datePublished|dateCreated)\b/.test(x.a.itemprop || '')) && x.inside - x.start < 600 && lines(words(html, x)).length <= 90; };
    const text = lines(words(html, e, '\n', skip)).split('\n').filter(l => !DOES.test(l) && !MORE.test(l) && l !== v.by.author && !(v.by.author && l.startsWith(v.by.author) && l.length < 100 && /^\s+(?:says|said|wrote|writes|píše|napsal[a]?)(?!\p{L})[^:]*(?::\d\d[^:]*)?:$/iu.test(l.slice(v.by.author.length)))).join('\n'); L.push({ at: v.from, by: v.by, up: v.up, typed: v.typed, lost: v.lost, turn: v.turn, text, quotes }); }
  const n = new Map(L.map((x, i) => [x.at, i + 1])); for (const x of L) { x.n = n.get(x.at); x.to = x.up !== undefined && n.has(x.up) ? n.get(x.up) : null; }
  const deep = x => { let d = 0; for (let u = x; u?.to && d < 40; u = L[u.to - 1]) d++; return d; }; for (const x of L) { x.depth = deep(x); x.kind = x.to || x.by.reply_to || x.lost ? 'reply' : x.typed ? 'post' : 'comment'; }
  // two talks on one page are two: each one says which it belongs to
  const root = x => { let u = x, d = 0; while (u.to && d++ < 40) u = L[u.to - 1]; const e = at.get(u.at); return u.typed && L.some(y => y.to === u.n) ? e : e.up; }, talks = []; for (const x of L) { const r = root(x); if (!talks.includes(r)) talks.push(r); x.talk = talks.indexOf(r) + 1; }
  const lost = L.filter(x => x.lost).length, turns = L.filter(x => x.turn).length, bare = L.filter(x => !x.by.author).length, later = all.filter(e => !e.shut && /^(?:a|button|summary|span|div)$/.test(e.tag) && !e.kids.some(k => /^(?:a|button|div|p|ul)$/.test(k.tag)) && e.inside - e.start < 200 && MORE.test(decode(html.slice(e.start, e.inside).replace(/<[^>]*>/g, ' ')).trim())).length;
  if (later) notes.push('PARTIAL: the page offers more replies that are not in it, so some are missing'); if (lost) notes.push(`PARTIAL: ${lost} ${lost > 1 ? 'replies answer' : 'reply answers'} something that is not on this page`); if (turns) notes.push(`PARTIAL: ${turns} of them answer each other in a circle, so their order is not known`); if (shut) notes.push(`${shut} more ${shut > 1 ? 'are' : 'is'} hidden on the page and left out`); if (bare) notes.push(`${bare} ${bare > 1 ? 'have' : 'has'} no name in the markup`);
  return { talks: talks.length, list: L, notes };
}
