// what an adapter gets to work with: the elements of a page, found by selector, and their words
import { elements, selector, matching } from '../select.js';
import { decode } from '../page.js';

export const plain = h => decode(h.replace(/<!--[^]*?(?:-->|$)/g, '').replace(/<(script|style|svg|template)\b[^]*?(?:<\/\1\s*>|$)/gi, ' ').replace(/<\/?(?:a|b|bdi|em|i|span|strong|font|small|code|sup|sub|wbr)\b[^>]*>/gi, '').replace(/<[^<>]*>/g, ' ')).replace(/[\s\u00ad\u200b]+/g, ' ').trim();
const MOST = 250000, kept = new Map();
// a selector that this reader cannot read is a mistake of the adapter, not of the page
const read = s => { let L = kept.get(s); if (!L) { L = selector(s); if (!L) throw new Error(`no such selector: ${s}`); kept.set(s, L); } return L; };
// what has to stand in a tag for its last step to fit at all, so that most tags are never taken apart
const needs = steps => { const s = steps.at(-1); return { tag: s.tag, words: s.tests.filter(([k, op, v]) => k && typeof v === 'string' && /^(?:=|~=|\^=|\$=|\*=)$/.test(op) && /^[\w-]+$/.test(v)).map(t => t[2]) }; };

export function pageOf(html) {
  let all; const found = new Map(), all_ = () => { if (!all) { all = elements(html); if (all.length > MOST) all = []; } return all; };
  const page = { html, plain, get all() { return all_(); }, has: s => html.includes(s),
    pick(sel) { let L = found.get(sel); if (!L) { const R = read(sel), N = R.map(needs), some = all_().filter(e => N.some(n => (!n.tag || n.tag === e.tag) && n.words.every(w => e.text.includes(w)))); L = some.length ? matching(some, R) : []; found.set(sel, L); } return L; },
    // the ones inside another, in the order of the page
    inside(e, sel) { const L = page.pick(sel); let a = 0, z = L.length; while (a < z) { const m = a + z >> 1; if (L[m].at <= e.at) a = m + 1; else z = m; } const out = []; for (; a < L.length && L[a].at < e.inside; a++) out.push(L[a]); return out; },
    first: (e, sel) => page.inside(e, sel)[0], text: e => e ? plain(html.slice(e.start, e.inside)) : '',
    // the nearest one around it
    around(e, set) { for (let u = e.up; u; u = u.up) if (set.has(u)) return u; return null; } };
  return page;
}

// a part of the page and what it is. `from` lies behind its opening tag and `to` before its closing one
export const zone = (e, what) => ({ from: e.start, to: e.inside, ...what });
export const zones = (L, what) => L.map(e => zone(e, what));
// the same words set twice, once for small windows: only what the other one says too is left out
export const twice = (page, e, twin) => { const a = page.text(e), b = page.text(twin); return a === '' || b.includes(a) ? [{ at: e.at, end: e.end }] : []; };
