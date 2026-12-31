// who says it. in a discussion the same sentence means something else under another name, so every passage of a comment, an answer or
// a post keeps its author, its date and the one it replies to. that is taken from the markup around it, never guessed from the text
import { elements } from './select.js';
import { decode } from './page.js';
import { talkOf, exact } from './adapters/talk.js';
import { signedOf } from './signed.js';

const HOLDS = /^(?:comment|reply|answer|post|message|response)$/i, TYPED = /schema\.org\/(?:Comment|Answer|Question|DiscussionForumPosting|SocialMediaPosting)\s*$/i, SPLIT = s => (s || '').split(/\s+/).filter(Boolean);
export const NAMES = tag => SPLIT(/\sclass\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(tag)?.slice(1).find(Boolean)).some(c => WHO.test(c) || WHEN.test(c) || DUTY.test(c));
const WHO = /^(?:author|username|user-?name|user|byline|poster|commenter|nick|nickname|display-?name|fn|(?:comment|post|message|reply|answer)[-_]+(?:author|user|username))$/i, WHEN = /^(?:date|time|timestamp|posted|published|age|(?:comment|post|message|reply|answer)[-_]+(?:date|time))$/i;
// "posted by ann on 3 may 2026": the name is the one word or the few after "by", and the day is no part of it
const BY = /^(?:(?:posted|written|published|submitted|asked|answered|started|sent)\s+)?(?:by|od|von)\s+(\S.*?)(?:\s*(?:,|\||·|•|–|—|\s(?:on|at|dne|am)(?=\s))\s*((?=.*\d)\S.{3,40}))?$/iu;
// what somebody does, right behind the name
const DUTY = /^(?:role|job(?:[-_]?title)?|position|company|occupation|organi[sz]ation|affiliation)$/i;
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

// a forum may put the profile in a separate column. require a single post in the same row, a linked name
// in an author heading and a posted date immediately before the body. a quote cannot supply any of these.
function profilesBeside(html, all, boxes) {
  const rows = new Map(), put = (e, b) => rows.set(e, rows.has(e) ? null : b);
  for (const b of boxes.values()) {
    let up = b.e.up;
    for (let k = 0; up && k < 6; k++, up = up.up) put(up, b);
  }
  const found = new Map();
  for (const col of all) {
    const b = rows.get(col.up);
    if (!b || b.who || col.end > b.e.at || b.e.at - col.end > 4000 || !SPLIT(col.a.class).some(c => WHO.test(c))) continue;
    const heading = col.kids.find(x => /^h[1-6]$/.test(x.tag)), profile = heading?.kids.find(x => x.tag === 'a' && x.a.href);
    if (!profile || heading.kids.length !== 1 || /<(?:blockquote|q|aside)\b|\s(?:hidden\b|aria-hidden\s*=\s*["']?true)|display\s*:\s*none/i.test(html.slice(col.at, b.e.at))) continue;
    const name = plain(html.slice(profile.start, profile.inside)), header = plain(html.slice(col.end, b.e.at));
    const when = /(?<!\p{L})(?:kdy|posted|sent|on|at)\s*:?\s*(\d{1,4}[-./]\s*\d{1,2}[-./]\s*\d{1,4}(?:,?\s+\d\d?:\d\d(?::\d\d)?)?)\s*[»›]?$/iu.exec(header);
    if (!when || !name || name.length > 60 || NOONE.test(name)) continue;
    found.set(b, found.has(b) ? null : { name, date: when[1] });
  }
  for (const [b, profile] of found) if (profile) { b.who = profile.name; b.when ||= profile.date; }
}

export function voices(html) {
  const known = talkOf(html); if (known?.voices) return known.voices;
  if (!/\b(?:comment|reply|answer|post|message|response)\b/i.test(html) || !/author|user|byline|poster|commenter|nickname|display-?name|\bfn\b|class\s*=\s*["']?(?:[^"'>]*\s)?(?:comment|reply)(?=[\s"'>])/i.test(html)) return [];
  const all = elements(html), boxes = new Map(); for (const e of all) if (/^(?:li|div|article|section|tr|ul|ol)$/.test(e.tag) && /class|itemtype/i.test(e.text) && (SPLIT(e.a.class).some(c => HOLDS.test(c)) || TYPED.test(e.a.itemtype || ''))) boxes.set(e, { e, typed: TYPED.test(e.a.itemtype || ''), who: '', when: '', ids: new Set(e.a.id ? [e.a.id] : []) });
  if (!boxes.size || boxes.size > 5000) return []; const home = e => { for (let u = e.up; u; u = u.up) if (boxes.has(u)) return boxes.get(u); return null; }, quoted = e => { for (let u = e.up; u && !boxes.has(u); u = u.up) if (u.tag === 'blockquote' || u.tag === 'q') return true; return false; };
  for (const [n, e] of all.entries()) { if (!/class|itemprop|rel=|datetime|<time|\bid=|href/i.test(e.text)) continue; const b = home(e); if (!b) continue; const c = SPLIT(e.a.class), p = SPLIT(e.a.itemprop);
    if (e.a.id) b.ids.add(e.a.id); if (e.tag === 'a' && /^#./.test(e.a.href || '') && /in reply to|v odpovědi|reagujte? na|odpověď na/i.test(html.slice(Math.max(0, e.at - 60), e.inside))) b.to ||= e.a.href.slice(1);
    if (!b.who && !quoted(e) && (p.includes('author') || p.includes('creator') || SPLIT(e.a.rel).includes('author') || c.some(x => WHO.test(x)))) { let own = e; for (let j = n + 1; j < all.length && all[j].at < e.end; j++) { const x = all[j]; if (SPLIT(x.a.itemprop).includes('name') || SPLIT(x.a.class).some(y => /^(?:fn|username|user-?name|name)$/i.test(y))) { own = x; break; } } const t = (own.a.content || plain(html.slice(own.start, own.inside))).replace(/\s*(?:says|said|wrote|napsal[a]?|píše)?\s*:?$/iu, ''); const by = BY.exec(t); if (by && by[1].length <= 40) { b.who = by[1]; if (by[2]) b.when ||= by[2]; } else if (t && t.length <= 60) b.who = t; }
    if (!b.when && !quoted(e) && (e.tag === 'time' || c.some(x => WHEN.test(x)) || p.some(x => /^date(?:Created|Published)$/.test(x)))) { const stamp = exact(e.a.datetime || e.a.content || ''), t = plain(html.slice(e.start, e.inside)) || e.a.datetime || e.a.content || '';
      if (t && t.length <= 60 && (/\d/.test(t) || stamp)) b.when = t;
      if (stamp && b.when && stamp !== b.when) b.at = stamp; } }
  // boxes whose classes name nobody still tell in other ways that are no guess: an attribute for it, a link to somebody's profile that
  // stands by itself before the words, a picture marked as an avatar, "ann lee wrote:". a short line beside a date is not one of them: it may be a title
  for (const b of boxes.values()) if (!b.who && SPLIT(b.e.a.class).some(c => HOLDS.test(c))) { const w = signature(html, all, b, home, quoted); if (w) b.who = w; }
  if ([...boxes.values()].some(b => !b.who)) profilesBeside(html, all, boxes);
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
  const when = b => ({ ...(b.when ? { date: b.when } : {}), ...(b.at ? { at: b.at } : {}) });
  return [...alone.map(b => ({ from: b.e.at, to: b.e.inside, chain: [], by: { author: null, ...when(b) } })), ...nameless.map(({ b, p }) => ({ from: b.e.at, to: b.e.inside, chain: [], by: { author: null, ...when(b), reply_to: p.who }, up: p.e.at })), ...L.map(b => { const chain = []; for (let x = b; x && !chain.includes(x) && chain.length < 40; x = x.up) chain.unshift(x); return { from: b.e.at, to: b.e.inside, chain: chain.map(x => x.who), typed: b.typed, lost: b.lost, turn: !!b.turn, ...(b.up && !b.turn ? { up: b.up.e.at } : {}), by: { author: b.who, ...when(b), ...(b.up ? { reply_to: b.up.who } : {}) } }; })];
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
// a quotation whose author the page names beside it is that person's own words, and not something that a writer here only quotes
const VOTES = /(?<![\d.,])(-?\d[\d.,]*k?)\s*(?:points?|votes?|upvotes?|likes?|bodů)(?!\p{L})/iu;
const QUOTED = /^(?:quote|quoted|quotemain|quotetop|quoteheader|quotebody|quotecontent|quotetitle|quote[-_]?(?:text|container|block|header)|gmail_quote|bbc?_?quote|bbcode[-_]?quote|cited?-?text)$/i, QUOTING = /class\s*=\s*["']?[^"'>]*quote/i;
const sign = (b, s) => { if (!s) return; b.by = s.by; delete b.hand; delete b.handle; if (s.shut) { b.path = b.path.slice(0, -s.shut); b.home = s.home; } if (s.by.author) b.path = [...b.path, s.by.author]; if (b.aside === 'quote') b.aside = 'signed'; };
// the blocks of a page, each under the one who wrote it
// said: the voices, when the caller has them already. then each block also tells whether it was a paragraph (para)
export function spoken(blocks, html, said = null) {
  likely(blocks, html);
  const L = (said || voices(html)).sort((a, b) => a.from - b.from), signed = signedOf(blocks, html), open = [], heads = []; let k = 0;
  const nodes = new Map(L.map(v => [v.from, { up: null }])); for (const v of L) { const n = nodes.get(v.from); if (v.up !== undefined && nodes.get(v.up) !== n) n.up = nodes.get(v.up) || null; tree.set(v.by, n); }
  // a quotation inside a comment has a tag of its own in some of them, and in others only a box that is called one
  const boxes = L.length && QUOTING.test(html) ? elements(html).filter(e => /^(?:div|dl|dd|p|aside|section|fieldset|span)$/.test(e.tag) && SPLIT(e.a.class).some(c => QUOTED.test(c))) : [], cited = at => boxes.some(e => e.at < at && at <= e.inside);
  for (const b of blocks) { const at = b.pos; const para = at !== undefined && /^<\/(?:p|li|pre|td|dd)\b/i.test(html.slice(at, at + 6)); if (said) b.para = para; if (at === undefined || !L.length) { sign(b, signed.get(b)); continue; } while (k < L.length && L[k].from < at) open.push(L[k++]); while (open.length && open.at(-1).to < at) open.pop(); const v = open.findLast(x => x.from < at && at <= x.to); if (!v) { sign(b, signed.get(b)); continue; }
    // a heading inside the comment stays below the name
    const path = b.path || []; let own = 0; while (own < path.length && heads.some(h => h.at > v.from && h.text === path.at(-1 - own))) own++; if (b.kind === 'h') heads.push({ at, text: b.text }); if (heads.length > 50) heads.shift();
    // a name we insert in the outline is separate from the subject above it.
    if (v.chain.length) b.speakers = v.chain;
    const top = path.length - own; b.by = v.by; delete b.hand; delete b.handle; // a paragraph such as "42" is an answer, and no line about who wrote it
    if (!b.aside && (cited(at) || b.kind !== 'pre' && !b.cells && /^>+\s*[\p{L}\p{N}"“'(]/u.test(b.text))) b.aside = 'quote'; const names = [v.by.author, v.by.name, v.by.date].filter(Boolean); if (!(para && /^[^\p{L}]*\d[^\p{L}]*$/u.test(b.text) && !names.some(x => b.text.includes(x))) && !/\p{L}{3,}/u.test(names.reduce((t, x) => x ? t.replace(x, ' ') : t, b.text).replace(/(?<!\p{L})(?:says|said|wrote|posted|by|on|at|reply|replied|report|share|permalink|points?|votes?|score|upvotes?|likes?|edited|napsal\p{L}?|odpovědět|bodů)(?!\p{L})/giu, ' '))) { b.byline = true; const n = !v.known && !v.by.votes && VOTES.exec(b.text); if (n) v.by.votes = n[1]; } b.path = [...path.slice(0, top), ...v.chain, ...path.slice(top)]; if (!v.known && b.edge && b.text.length < 160 && [v.by.author, v.by.date].some(x => x && b.text.includes(x))) { b.edge = false; b.main = true; } }
}
// what a person wrote after the words that answer a question belongs with them: "against", and an hour later "if that stays free, i have no
// objection". shown: the numbers of the blocks that are given as the answer. back come those of the same person's later ones that go on
// about it (at), and how many more there are that do not seem to (more). a name that many share is nobody's: two guests are two people
const TURNS = /(?<!\p{L})(?:chang\p{L}+ my (?:mind|view|opinion)|on (?:second|further) thoughts?|on reflection|(?:take|took) (?:it|that|this) back|i (?:was|stand|am) (?:wrong|mistaken|corrected)|no (?:more |further )?objections?|fair (?:enough|point)|(?:you are|you['’]re|(?:he|she|they)(?:['’]re| is| are)|\p{L}+ is) right|(?:both|also) be right|i (?:now |do |can )?agree|agreed|convinced|never mind|corrections?|update|edit(?:ed)?(?=\s*:)|actually|in that case|(?:fine|ok|okay|happy) (?:with|by)|withdraw\p{L}*|retract\p{L}*|scratch that|not any ?more|no longer|since then|turn(?:s|ed) out|after all|i would now|unless|(?:as long as|provided|if) .{2,80}?,? i(?:['’]m|['’]d|['’]ll| )|změnil[a]? (?:jsem )?(?:názor|jsem názor)|beru (?:to )?zpět|m(?:áš|áte) pravdu|souhlasím|nemám námit\p{L}+|nakonec|oprava|pokud)(?!\p{L})/iu;
const NOBODY = /^\W*(?:guest|anonym\p{L}*(?: coward)?|unknown|deleted(?: user)?|removed|n\/a|visitor|reader|customer|user|member|host|nepřihlášený|anon|gast|invité)\W*\d*$/iu, SMALL = /^(?:what|does|did|which|that|this|with|have|from|they|them|their|there|about|against|think|thinks|says?|said|want|wants|would|could|should|will|when|where|then|than|your|yours|into|only|just|like|more|most|some|such|very|also|been|were|being|because|agree|disagree|opinion|view|post|posts|comment|comments|write|wrote|person)$/;
const keys = t => new Set((t.toLowerCase().match(/\p{L}{4,}/gu) || []).filter(w => !SMALL.test(w)).map(w => w.replace(/(?:ing|ies|ed|es|s)$/, '').slice(0, 7))), tree = new WeakMap(), sort = s => { const t = Date.parse((s || '').replace(/(\d)(?:st|nd|rd|th)\b/g, '$1').replace(/\bat\b/g, ' ')); return Number.isNaN(t) ? null : t; };
export function authorsIn(B, q) {
  const all = [...new Set(B.map(b => b.by?.author).filter(Boolean))], esc = a => a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), whole = a => new RegExp(`(?<![\\p{L}\\p{N}_])${esc(a)}(?![\\p{L}\\p{N}_])`, 'iu').test(q), parts = a => a.match(/[\p{L}\p{N}'’-]+/gu) || [], uses = new Map(); for (const a of all) for (const w of new Set(parts(a))) uses.set(w, (uses.get(w) || 0) + 1);
  return all.filter(a => whole(a) || parts(a).length > 1 && parts(a).some(w => w.length > 2 && /^\p{Lu}/u.test(w) && uses.get(w) === 1 && new RegExp(`(?<![\\p{L}\\p{N}])${esc(w)}(?![\\p{L}\\p{N}])`, 'u').test(q)));
}
// flat comments have no reply links. in a tree, a clarification must belong to the same conversation.
export function sameConversation(a, b) {
  const first = tree.get(a), second = tree.get(b);
  if (!first?.up && !second?.up) return true;
  const root = node => { for (let i = 0; node?.up && i < 60; i++) node = node.up; return node; };
  return root(first) === root(second);
}
export function laterWords(B, shown, q, { most = 900 } = {}) {
  const none = { at: [], more: 0, who: [] }, seen = new Set(shown); if (/^\W*(?:when|at what time|how many (?:times|posts|comments|replies)|kdy)(?!\p{L})|(?<!\p{L})(?:first|earliest|oldest|original(?:ly)?|initially|at first|první|původně)(?!\p{L})/iu.test(q)) return none;
  const named = authorsIn(B, q), said = i => { const b = B[i]; return b.by?.author && tree.has(b.by) && !b.byline && !b.hidden && b.kind !== 'h' && b.aside !== 'quote'; }, posts = new Map(); B.forEach((b, i) => { if (said(i)) posts.set(b.by, [...(posts.get(b.by) || []), i]); });
  const about = keys(q), out = { at: [], more: 0, who: [] }; let left = most;
  for (const a of new Set([...seen].filter(said).map(i => B[i].by.author))) { if (NOBODY.test(a) || named.length && !named.includes(a)) continue; const mine = [...posts].filter(([by]) => by.author === a).map(([by, L]) => ({ by, L, on: L.some(i => seen.has(i)), day: sort(by.at || by.date) })); if (mine.length < 2) continue;
    // where every post has its day, the days say what is later, also on a page with the newest on top. else it is their order
    const dated = mine.every(p => p.day !== null) && new Set(mine.map(p => p.day)).size === mine.length; if (dated) mine.sort((x, y) => x.day - y.day); const first = mine.findIndex(p => p.on), own = keys(mine.filter(p => p.on).flatMap(p => p.L.map(i => B[i].text)).join(' ')), root = by => { let x = tree.get(by), n = 0; while (x?.up && n++ < 60) x = x.up; return x; }, under = (by, top) => { let x = tree.get(by), n = 0; while (x && n++ < 60) { if (x === top) return true; x = x.up; } return false; };
    const tops = mine.filter(p => p.on).map(p => tree.get(p.by)), later = mine.slice(first + 1).filter(p => !p.on).map(p => { const text = p.L.map(i => B[i].text).join(' '), k = keys(text), hangs = tops.some(t => under(p.by, t)), same = hangs || tops.some(t => t.up && root(p.by) === root(mine[first].by)), turns = TURNS.test(text), shares = [...k].filter(w => about.has(w) || own.has(w)).length, flat = !tree.get(p.by).up && tops.every(t => !t.up); return { ...p, turns, fits: hangs || turns && (same || shares > 0 || flat) || shares > (named.length ? 0 : 1) && (named.length > 0 || turns) }; });
    const good = later.filter(p => p.fits && (named.length || p.turns)); let n = 0; for (const p of [...good].sort((x, y) => y.turns - x.turns || later.indexOf(y) - later.indexOf(x))) { const size = p.L.reduce((s, i) => s + B[i].text.length, 0); if (n < 3 && size <= left) { out.at.push(...p.L); left -= size; n++; p.took = true; } }
    if (n) out.who.push(a); if (named.length) out.more += later.filter(p => !p.took).length; }
  out.at.sort((x, y) => x - y); return out;
}
// the one of those who write here whom the question names. of two, the first: "what did ann reply to bo" asks for ann's words
export function authorIn(B, q) {
  let best = null; const seen = new Set(); for (const b of B) { const a = b.by?.author; if (!a || seen.has(a)) continue; seen.add(a); const at = new RegExp(`(?<![\\p{L}\\p{N}])${a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu').exec(q); if (at && (!best || at.index < best.at || at.index === best.at && a.length > best.a.length)) best = { a, at: at.index }; }
  return best?.a || null;
}
