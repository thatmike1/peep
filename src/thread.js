// who says it. in a discussion the same sentence means something else under another name, so every passage of a comment, an answer or
// a post keeps its author, its date and the one it replies to. that is taken from the markup around it, never guessed from the text
import { elements } from './select.js';
import { decode } from './page.js';
import { talkOf } from './adapters/talk.js';

const HOLDS = /^(?:comment|reply|answer|post|message|response)$/i, TYPED = /schema\.org\/(?:Comment|Answer|Question|DiscussionForumPosting|SocialMediaPosting)\s*$/i, SPLIT = s => (s || '').split(/\s+/).filter(Boolean);
export const NAMES = tag => SPLIT(/\sclass\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(tag)?.slice(1).find(Boolean)).some(c => WHO.test(c) || WHEN.test(c));
const WHO = /^(?:author|username|user-?name|user|byline|poster|commenter|nick|nickname|display-?name|fn|(?:comment|post|message|reply|answer)[-_]+(?:author|user|username))$/i, WHEN = /^(?:date|time|timestamp|posted|published|age|(?:comment|post|message|reply|answer)[-_]+(?:date|time))$/i;
const plain = h => decode(h.replace(/<!--[^]*?(?:-->|$)/g, ' ').replace(/<(?:script|style)\b[^]*?(?:<\/(?:script|style)\s*>|$)/gi, ' ').replace(/<[^<>]*>/g, ' ')).replace(/\s+/g, ' ').trim();

const OWNED = /(?:^|\/)(?:u|users?|profiles?|members?|people|authors?)\/[^/?#]+\/?$|(?:^|\/)@[^/?#]+\/?$|[?&](?:user|username|author)=[^&#]+$/i, WROTE = /^([^:]{2,40}?)\s+(?:says|said|wrote|writes|píše|napsal[a]?)(?:\s+(?:on|at)?\s*[^:]{0,40}?\d[^:]{0,20}(?::\d\d[^:]{0,6})?|\s+(?:\d+|an?|one)\s+\p{L}+\s+ago)?\s*:$/iu, NOONE = /^(?:avatar|user|profile|photo|picture|image|icon|default|guest avatar|author|he|she|they|it|who|someone|somebody|everyone|everybody|nobody|he also|she also|as .*|the .*)$/i;
function signature(html, all, b, home, quoted) {
  const own = x => x && !/^\d+$/.test(x) && x.length <= 60 && !NOONE.test(x) ? x : '', said = Object.entries(b.e.a).find(([k]) => /^data-(?:comment-|post-)?(?:author|user-?name|author-?name|display-?name)$/i.test(k))?.[1]; if (own((said || '').trim())) return said.trim();
  const mine = all.filter(e => e.at > b.e.at && e.at < b.e.inside && home(e) === b && !quoted(e)), before = e => plain(html.slice(b.e.start, e.at)).replace(/[\d\W]+/g, '');
  const pic = mine.find(e => e.tag === 'img' && SPLIT(e.a.class).some(c => /^(?:[\w-]*[-_])?(?:avatar|gravatar|userpic)(?:[-_][\w-]*)?$/i.test(c)) && e.a.alt && before(e) === ''); if (pic) { const t = own(decode(pic.a.alt).replace(/(?:['’]s)?\s+(?:avatar|profile (?:picture|photo|image)|photo|picture|gravatar)$/i, '').replace(/^(?:avatar|profile (?:picture|photo)|photo|picture)\s+(?:of|for)\s+/i, '').trim()); if (t) return t; }
  // alone in its line, but for a date and the like
  const link = mine.find(e => e.tag === 'a' && OWNED.test((e.a.href || '').replace(/[?#]$/, '')) && plain(html.slice(e.start, e.inside))); if (link && before(link) === '') { const t = plain(html.slice(link.start, link.inside)); let u = link.up; while (u && u !== b.e && /^(?:a|b|strong|span|em|i|small)$/.test(u.tag)) u = u.up; const rest = u && u !== b.e ? plain(html.slice(u.start, u.inside)).replace(t, ' ') : ''; if (!/^@/.test(t) && !(rest.match(/\p{L}{3,}/gu) || []).filter(w => !/^(?:ago|seconds?|minutes?|hours?|days?|weeks?|months?|years?|yesterday|today|jan\p{L}*|feb\p{L}*|mar(?:ch)?|apr\p{L}*|may|june?|july?|aug\p{L}*|sep\p{L}*|oct\p{L}*|nov\p{L}*|dec\p{L}*|says|said|wrote)$/iu.test(w)).length) return own(t); }
  const first = mine.find(e => /^(?:p|div|header|span|h[2-6])$/.test(e.tag) && !mine.some(x => x.up === e && /^(?:p|div|header|ul)$/.test(x.tag)) && plain(html.slice(e.start, e.inside))); if (first && before(first) === '') { const m = WROTE.exec(plain(html.slice(first.start, first.inside))); if (m) return own(m[1].trim()); }
  return '';
}

export function voices(html) {
  const known = talkOf(html); if (known?.voices) return known.voices;
  if (!/\b(?:comment|reply|answer|post|message|response)\b/i.test(html) || !/author|user|byline|poster|commenter|nickname|display-?name|\bfn\b|class\s*=\s*["']?(?:[^"'>]*\s)?(?:comment|reply)(?=[\s"'>])/i.test(html)) return [];
  const all = elements(html), boxes = new Map(); for (const e of all) if (/^(?:li|div|article|section|tr|ul|ol)$/.test(e.tag) && /class|itemtype/i.test(e.text) && (SPLIT(e.a.class).some(c => HOLDS.test(c)) || TYPED.test(e.a.itemtype || ''))) boxes.set(e, { e, typed: TYPED.test(e.a.itemtype || ''), who: '', when: '', ids: new Set(e.a.id ? [e.a.id] : []) });
  if (!boxes.size || boxes.size > 5000) return []; const home = e => { for (let u = e.up; u; u = u.up) if (boxes.has(u)) return boxes.get(u); return null; }, quoted = e => { for (let u = e.up; u && !boxes.has(u); u = u.up) if (u.tag === 'blockquote' || u.tag === 'q') return true; return false; };
  for (const [n, e] of all.entries()) { if (!/class|itemprop|rel=|datetime|<time|\bid=|href/i.test(e.text)) continue; const b = home(e); if (!b) continue; const c = SPLIT(e.a.class), p = SPLIT(e.a.itemprop);
    if (e.a.id) b.ids.add(e.a.id); if (e.tag === 'a' && /^#./.test(e.a.href || '') && /in reply to|v odpovědi|reagujte? na|odpověď na/i.test(html.slice(Math.max(0, e.at - 60), e.inside))) b.to ||= e.a.href.slice(1);
    if (!b.who && !quoted(e) && (p.includes('author') || p.includes('creator') || SPLIT(e.a.rel).includes('author') || c.some(x => WHO.test(x)))) { let own = e; for (let j = n + 1; j < all.length && all[j].at < e.end; j++) { const x = all[j]; if (SPLIT(x.a.itemprop).includes('name') || SPLIT(x.a.class).some(y => /^(?:fn|username|user-?name|name)$/i.test(y))) { own = x; break; } } const t = (own.a.content || plain(html.slice(own.start, own.inside))).replace(/\s*(?:says|said|wrote|napsal[a]?|píše)?\s*:?$/iu, ''); if (t && t.length <= 60) b.who = t; }
    if (!b.when && !quoted(e) && (e.tag === 'time' || c.some(x => WHEN.test(x)) || p.some(x => /^date(?:Created|Published)$/.test(x)))) { const t = plain(html.slice(e.start, e.inside)) || e.a.datetime || e.a.content || ''; if (t && t.length <= 60 && /\d/.test(t)) b.when = t; } }
  // boxes whose classes name nobody still tell in other ways that are no guess: an attribute for it, a link to somebody's profile that
  // stands by itself before the words, a picture marked as an avatar, "ann lee wrote:". a short line beside a date is not one of them: it may be a title
  for (const b of boxes.values()) if (!b.who && SPLIT(b.e.a.class).some(c => HOLDS.test(c))) { const w = signature(html, all, b, home, quoted); if (w) b.who = w; }
  const kin = b => SPLIT(b.e.a.class).filter(c => HOLDS.test(c)).join(' ').toLowerCase(), beside = (x, b) => x !== b && x.e.up === b.e.up && x.e.tag === b.e.tag && kin(x) === kin(b);
  // one name alone may be that of the page's own author. in a comment, or in a row of boxes of the same sort, it is that of who wrote there.
  // and a row of comments is one of several people even when nobody signed any
  const REMARK = b => SPLIT(b.e.a.class).some(c => /^(?:comment|reply)$/i.test(c)), every = [...boxes.values()], L = every.filter(b => b.who); if (L.length < 2 && !L.some(b => b.typed || REMARK(b) || every.some(x => beside(x, b))) && !(L.length === 0 && every.some(b => REMARK(b) && every.some(x => beside(x, b))))) return []; const byId = new Map(L.flatMap(b => [...b.ids].map(x => [x, b])));
  for (const b of L) { let u = home(b.e); while (u && !u.who) u = home(u.e); const to = b.to && byId.get(b.to); b.up = to && to !== b ? to : u; b.lost = !!b.to && !to; }
  // two that answer each other: which one was first is not said
  for (const b of L) { let x = b.up; for (let k = 0; x && k < 60; k++) { if (x === b) { b.turn = true; break; } x = x.up; } }
  // a box inside a comment that names nobody is somebody else's all the same, unless it only holds the words of the comment around it
  const bare = (b, p) => { let out = '', at = p.e.start; for (const x of [...boxes.values()].filter(x => x !== p && x.e.at >= p.e.start && x.e.end <= p.e.end)) { if (x.e.at < at) continue; out += html.slice(at, x.e.at) + ' '; at = x.e.end; } out = plain(out + html.slice(at, p.e.inside)); for (const w of [p.who, p.when, b.when]) if (w) out = out.replace(w, ' '); return (out.match(/\p{L}{3,}/gu) || []).length < 3; };
  const nameless = [...boxes.values()].filter(b => !b.who).flatMap(b => { let p = home(b.e); while (p && !p.who) p = home(p.e); if (!p) return []; const first = ![...boxes.values()].some(x => x !== b && !x.who && x.e.at < b.e.at && home(x.e) === home(b.e)); return first && bare(b, p) ? [] : [{ b, p }]; });
  // one of a row of comments, the same sort of box in the same place, and nobody signed it. it is not the words of the one before it
  const alone = [...boxes.values()].filter(b => !b.who && !nameless.some(x => x.b === b) && !home(b.e) && (L.length ? L.some(x => beside(x, b)) : REMARK(b) && every.some(x => beside(x, b))) && !L.some(x => x.e.at >= b.e.start && x.e.end <= b.e.end));
  return [...alone.map(b => ({ from: b.e.at, to: b.e.inside, chain: [], by: { author: null, ...(b.when ? { date: b.when } : {}) } })), ...nameless.map(({ b, p }) => ({ from: b.e.at, to: b.e.inside, chain: [], by: { author: null, ...(b.when ? { date: b.when } : {}), reply_to: p.who }, up: p.e.at })), ...L.map(b => { const chain = []; for (let x = b; x && !chain.includes(x) && chain.length < 40; x = x.up) chain.unshift(x); return { from: b.e.at, to: b.e.inside, chain: chain.map(x => x.who), typed: b.typed, lost: b.lost, turn: !!b.turn, ...(b.up && !b.turn ? { up: b.up.e.at } : {}), by: { author: b.who, ...(b.when ? { date: b.when } : {}), ...(b.up ? { reply_to: b.up.who } : {}) } }; })];
}
// a name in bold, and under it what may be that person's words, box after box in a section called comments. nothing in the markup says so,
// so it is kept apart from what is known: a hand is only ever a likely one, and told as such
const TALK = /^\W*(?:\d+\s+)?(?:(?:user|reader|guest|customer|visitor)\s+)?(?:comments?|reviews?|replies|responses|discussion|guest ?book|testimonials|feedback|komentáře|recenze|diskuze|ohlasy)(?:\s*\(\d+\)|\s+\d+)?\W*$/iu, NAME = /^\W*(\p{Lu}[\p{L}'’.-]*(?:\s+\p{Lu}[\p{L}'’.-]*){0,3})(?:\s+(?:says|said|wrote|writes|píše|napsal\p{L}?))?\s*:?\s*$/u;
// "jana 3 May", "petr, 2 days ago": the name and when it was written, in a line of their own
const WHENCE = /(?:,|\s[–—|·•-]|\s)?\s*(?:on\s+)?(?:\d{1,2}(?:\.\s?|\s+|\/)(?:\d{1,2}(?:[./]\s?\d{2,4})?|\p{L}{3,9}\.?(?:,?\s+\d{4})?)|\p{Lu}\p{L}{2,8}\.?\s+\d{1,2}(?:,?\s+\d{4})?|\d{4}-\d\d-\d\d|(?:\d+|an?)\s+(?:minutes?|hours?|days?|weeks?|months?|years?)\s+ago|yesterday|today)(?:[ ,]+(?:at\s+)?\d{1,2}[:.]\d\d)?\W*$/iu, whose = t => { if (t.length > 60) return null; const d = WHENCE.exec(t), n = NAME.exec(d ? t.slice(0, d.index) : t)?.[1]; return n ? { name: n, sure: !!d || /(?:says|said|wrote|writes|píše|napsal\p{L}?|:)\s*:?\s*$/iu.test(t) } : null; };
function likely(blocks, html) {
  const talk = blocks.filter(b => b.pos !== undefined && b.kind !== 'h' && !b.by && !b.cells && (b.path || []).some(h => TALK.test(h))); if (talk.length < 2 || talk.length > 3000 || !talk.some(b => whose(b.text))) return;
  const all = elements(html).filter(e => /^(?:div|li|article|section|blockquote)$/.test(e.tag)), box = b => all.filter(e => e.at < b.pos && b.pos <= e.inside).at(-1), rows = new Map(); for (const b of talk) { const e = box(b); if (e) rows.set(e, [...(rows.get(e) || []), b]); }
  const signed = [...rows].map(([e, L]) => ({ e, L, name: L.length > 1 && whose(L[0].text)?.name || null })), home = signed.find(r => r.name)?.e, same = home ? signed.filter(r => r.e.up === home.up && r.e.tag === home.tag) : [];
  // no box for each: a line with a name and a date, and what follows it as far as the next such line
  if (same.length < 2) { const runs = []; let at = '', broken = false; for (const b of talk) { const path = (b.path || []).join('\n'), w = whose(b.text); if (path !== at) { at = path; broken = false; } if (w?.sure) runs.push({ path, name: w.name, L: [b] }); else if (runs.at(-1)?.path === path && !broken) runs.at(-1).L.push(b); }
    const flat = runs.filter(r => r.L.length > 1); if (flat.length < 2) return; same.length = 0; same.push(...flat); }
  for (const { L, name } of same) { const hand = { name }; L.forEach((b, i) => { b.hand = hand; if (!i && name) b.handle = true; }); }
}
export const handIn = (B, q) => B.find(b => b.handle && new RegExp(`(?<![\\p{L}\\p{N}])${b.hand.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu').test(q))?.hand || null;
// the blocks of a page, each under the one who wrote it
// said: the voices, when the caller has them already. then each block also tells whether it was a paragraph (para)
export function spoken(blocks, html, said = null) {
  likely(blocks, html);
  const L = (said || voices(html)).sort((a, b) => a.from - b.from), open = [], heads = []; let k = 0;
  for (const b of blocks) { const at = b.pos; delete b.pos; const para = at !== undefined && /^<\/(?:p|li|pre|td|dd)\b/i.test(html.slice(at, at + 6)); if (said) b.para = para; if (at === undefined || !L.length) continue; while (k < L.length && L[k].from < at) open.push(L[k++]); while (open.length && open.at(-1).to < at) open.pop(); const v = open.findLast(x => x.from < at && at <= x.to); if (!v) continue;
    // a heading inside the comment stays below the name
    const path = b.path || []; let own = 0; while (own < path.length && heads.some(h => h.at > v.from && h.text === path.at(-1 - own))) own++; if (b.kind === 'h') heads.push({ at, text: b.text }); if (heads.length > 50) heads.shift();
    const top = path.length - own; b.by = v.by; delete b.hand; delete b.handle; // a paragraph such as "42" is an answer, and no line about who wrote it
    const names = [v.by.author, v.by.name, v.by.date].filter(Boolean); if (!(para && /^[^\p{L}]*\d[^\p{L}]*$/u.test(b.text) && !names.some(x => b.text.includes(x))) && !/\p{L}{3,}/u.test(names.reduce((t, x) => x ? t.replace(x, ' ') : t, b.text).replace(/(?<!\p{L})(?:says|said|wrote|by|on|at|reply|replied|report|share|permalink|napsal\p{L}?|odpovědět)(?!\p{L})/giu, ' '))) b.byline = true; b.path = [...path.slice(0, top), ...v.chain, ...path.slice(top)]; if (!v.known && b.edge && b.text.length < 160 && [v.by.author, v.by.date].some(x => x && b.text.includes(x))) { b.edge = false; b.main = true; } }
}
// the one of those who write here whom the question names. of two, the first: "what did ann reply to bo" asks for ann's words
export function authorIn(B, q) {
  let best = null; const seen = new Set(); for (const b of B) { const a = b.by?.author; if (!a || seen.has(a)) continue; seen.add(a); const at = new RegExp(`(?<![\\p{L}\\p{N}])${a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu').exec(q); if (at && (!best || at.index < best.at || at.index === best.at && a.length > best.a.length)) best = { a, at: at.index }; }
  return best?.a || null;
}
