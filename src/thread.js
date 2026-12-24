// who says it. in a discussion the same sentence means something else under another name, so every passage of a comment, an answer or
// a post keeps its author, its date and the one it replies to. that is taken from the markup around it, never guessed from the text
import { elements } from './select.js';
import { decode } from './page.js';

const HOLDS = /^(?:comment|reply|answer|post|message|response)$/i, TYPED = /schema\.org\/(?:Comment|Answer|Question|DiscussionForumPosting|SocialMediaPosting)\s*$/i, SPLIT = s => (s || '').split(/\s+/).filter(Boolean);
const WHO = /^(?:author|username|user-?name|user|byline|poster|commenter|nickname|display-?name|fn|(?:comment|post|message|reply|answer)[-_]+(?:author|user|username))$/i, WHEN = /^(?:date|time|timestamp|posted|published|age|(?:comment|post|message|reply|answer)[-_]+(?:date|time))$/i;
const plain = h => decode(h.replace(/<!--[^]*?(?:-->|$)/g, ' ').replace(/<(?:script|style)\b[^]*?(?:<\/(?:script|style)\s*>|$)/gi, ' ').replace(/<[^<>]*>/g, ' ')).replace(/\s+/g, ' ').trim();

export function voices(html) {
  if (!/\b(?:comment|reply|answer|post|message|response)\b/i.test(html) || !/author|user|byline|poster|commenter|nickname|display-?name|\bfn\b/i.test(html)) return [];
  const all = elements(html), boxes = new Map(); for (const e of all) if (/^(?:li|div|article|section|tr|ul|ol)$/.test(e.tag) && /class|itemtype/i.test(e.text) && (SPLIT(e.a.class).some(c => HOLDS.test(c)) || TYPED.test(e.a.itemtype || ''))) boxes.set(e, { e, typed: TYPED.test(e.a.itemtype || ''), who: '', when: '', ids: new Set(e.a.id ? [e.a.id] : []) });
  if (!boxes.size || boxes.size > 5000) return []; const home = e => { for (let u = e.up; u; u = u.up) if (boxes.has(u)) return boxes.get(u); return null; }, quoted = e => { for (let u = e.up; u && !boxes.has(u); u = u.up) if (u.tag === 'blockquote' || u.tag === 'q') return true; return false; };
  for (const [n, e] of all.entries()) { if (!/class|itemprop|rel=|datetime|<time|\bid=|href/i.test(e.text)) continue; const b = home(e); if (!b) continue; const c = SPLIT(e.a.class), p = SPLIT(e.a.itemprop);
    if (e.a.id) b.ids.add(e.a.id); if (e.tag === 'a' && /^#./.test(e.a.href || '') && /in reply to|v odpovědi|reagujte? na|odpověď na/i.test(html.slice(Math.max(0, e.at - 60), e.inside))) b.to ||= e.a.href.slice(1);
    if (!b.who && !quoted(e) && (p.includes('author') || p.includes('creator') || SPLIT(e.a.rel).includes('author') || c.some(x => WHO.test(x)))) { let own = e; for (let j = n + 1; j < all.length && all[j].at < e.end; j++) { const x = all[j]; if (SPLIT(x.a.itemprop).includes('name') || SPLIT(x.a.class).some(y => /^(?:fn|username|user-?name|name)$/i.test(y))) { own = x; break; } } const t = (own.a.content || plain(html.slice(own.start, own.inside))).replace(/\s*(?:says|said|wrote|napsal[a]?|píše)?\s*:?$/iu, ''); if (t && t.length <= 60) b.who = t; }
    if (!b.when && !quoted(e) && (e.tag === 'time' || c.some(x => WHEN.test(x)) || p.some(x => /^date(?:Created|Published)$/.test(x)))) { const t = plain(html.slice(e.start, e.inside)) || e.a.datetime || e.a.content || ''; if (t && t.length <= 60 && /\d/.test(t)) b.when = t; } }
  const L = [...boxes.values()].filter(b => b.who); if (L.length < 2 && !L.some(b => b.typed)) return []; const byId = new Map(L.flatMap(b => [...b.ids].map(x => [x, b])));
  for (const b of L) { let u = home(b.e); while (u && !u.who) u = home(u.e); const to = b.to && byId.get(b.to); b.up = to && to !== b ? to : u; }
  return L.map(b => { const chain = []; for (let x = b; x && !chain.includes(x) && chain.length < 40; x = x.up) chain.unshift(x); return { from: b.e.at, to: b.e.inside, chain: chain.map(x => x.who), by: { author: b.who, ...(b.when ? { date: b.when } : {}), ...(b.up ? { reply_to: b.up.who } : {}) } }; });
}
// the blocks of a page, each under the one who wrote it
export function spoken(blocks, html) {
  const L = voices(html).sort((a, b) => a.from - b.from), open = [], heads = []; let k = 0;
  for (const b of blocks) { const at = b.pos; delete b.pos; if (at === undefined || !L.length) continue; while (k < L.length && L[k].from < at) open.push(L[k++]); while (open.length && open.at(-1).to < at) open.pop(); const v = open.findLast(x => x.from < at && at <= x.to); if (!v) continue;
    // a heading inside the comment stays below the name
    const path = b.path || []; let own = 0; while (own < path.length && heads.some(h => h.at > v.from && h.text === path.at(-1 - own))) own++; if (b.kind === 'h') heads.push({ at, text: b.text }); if (heads.length > 50) heads.shift();
    const top = path.length - own; b.by = v.by; b.path = [...path.slice(0, top), ...v.chain, ...path.slice(top)]; if (b.edge && b.text.length < 160 && [v.by.author, v.by.date].some(x => x && b.text.includes(x))) { b.edge = false; b.main = true; } }
}
