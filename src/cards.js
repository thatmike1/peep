// what a page repeats in boxes, and what its forms ask for, as records. a value belongs to the field its own markup names, never to
// the place it has in the row, so one that is missing leaves a gap and moves nothing. what is hidden, typed in or sent along is not read
import { decode } from './page.js';
import { elements, matching, selector, leads } from './select.js';
import { sheetOf, concealed } from './css.js';
import { shown, SESSION } from './tell.js';

const NOTEXT = /^(?:script|style|noscript|template|svg|math|canvas|object|iframe|select|textarea|title|head|datalist)$/, LINE = /^(?:a|abbr|b|bdi|bdo|br|cite|code|data|del|dfn|em|font|i|img|ins|kbd|label|mark|output|picture|q|s|samp|small|source|span|strong|sub|sup|time|u|var|wbr)$/, EDGE = /^(?:nav|header|footer|table|dl|head|select|form)$/, clear = s => decode(s).replace(/\s+/g, ' ').trim();
const own = e => (e.a.class || '').split(/\s+/).filter(c => /^[\w-]{1,40}$/.test(c)), name = e => e.tag + (/^[\w-]{1,40}$/.test(e.a.id || '') && !SESSION.test('?' + e.a.id) ? '#' + e.a.id : '') + own(e).slice(0, 2).map(c => '.' + c).join('');
// the page as a tree, with what nobody sees marked
export function treeOf(html) {
  const sheet = sheetOf(html), all = sheet?.all || elements(html); for (const e of all) e.shut = e.up?.shut || concealed(e.tag, e.text.replace(/\/?>$/, ''), sheet, e.at).replace('until found', ''); return all;
}
// the words of an element that are seen, in the order they stand
export function words(html, e, gap = ' ', skip = null) {
  if (e.shut || NOTEXT.test(e.tag)) return ''; const raw = s => gap === ' ' ? s : s.replace(/\s+/g, ' '); let out = '', at = e.start; for (const k of e.kids) { out += raw(html.slice(at, k.at).replace(/<!--[^]*?-->|<\/[^>]*>/g, '')); at = k.end; if (skip?.(k)) { out += gap; continue; } const t = k.tag === 'q' && !k.shut ? `“${words(html, k, gap, skip).trim()}”` : words(html, k, gap, skip); out += LINE.test(k.tag) && k.tag !== 'br' ? t : gap + t + gap; } return out + raw(html.slice(at, e.inside).replace(/<!--[^]*?-->|<\/[^>]*>/g, ''));
}
const text = (html, e, but) => clear(words(html, e, ' ', but ? k => but.has(k) : null)), all_ = (e, but) => [e, ...e.kids.filter(k => !but?.has(k)).flatMap(k => all_(k, but))], live = e => !e.shut && !NOTEXT.test(e.tag), abs = (href, base) => { const h = (href || '').trim(); if (!h || /^(?:#|javascript:|data:|blob:|vbscript:)/i.test(h)) return ''; try { return shown(new URL(h, base).href); } catch { return ''; } };
// the smallest parts of a card that say something: a line of text with whatever is set in it, a picture with a name, a link
function leaves(html, card, base, but = null) {
  const out = [], put = (e, value, more = {}) => { if (value || more.url) out.push({ e, value, ...more }); }, go = e => { for (const k of e.kids) { if (!live(k) || but?.has(k)) continue; if (k.tag === 'img') { put(k, clear(k.a.alt || '')); continue; } const inner = all_(k, but).slice(1); if (/^(?:input|button|video|audio)$/.test(k.tag)) continue;
      if (inner.every(x => LINE.test(x.tag) || x.shut)) { const a = k.tag === 'a' ? k : inner.find(x => x.tag === 'a' && !x.shut && x.a.href), t = text(html, k, but), time = k.tag === 'time' ? k : inner.find(x => x.tag === 'time' && !x.shut), pic = !t && inner.find(x => x.tag === 'img' && !x.shut); put(pic || k, t || clear(pic?.a.alt || ''), { ...(a ? { url: abs(a.a.href, base) } : {}), ...(time?.a.datetime ? { date: clear(time.a.datetime) } : {}) }); } else go(k); } };
  go(card); if (!out.length) put(card, text(html, card, but)); if (card.tag === 'a') { const url = abs(card.a.href, base); if (url) out.push({ e: card, value: '', url, card: true }); } return out;
}
const PLAIN = { h1: 'title', h2: 'title', h3: 'title', h4: 'title', h5: 'title', h6: 'title', a: 'link', img: 'picture', time: 'date' };
// what the markup calls it: its itemprop, its class, or else what kind of element it is
const called = l => { if (l.card) return { key: 'link', from: name(l.e) }; const prop = /^[\w-]{1,40}$/.exec(l.e.a.itemprop || '')?.[0], c = own(l.e)[0]; return prop ? { key: prop, from: `${l.e.tag}[itemprop=${prop}]` } : c ? { key: c, from: `${l.e.tag}.${c}` } : { key: PLAIN[l.e.tag] || 'text', from: l.e.tag, bare: !PLAIN[l.e.tag] }; };
// rows of like boxes: the outermost ones that are cards, not the chapters of a text
function groups(html, all) {
  const out = [], done = new Set(), sets = new Map(); for (const e of all) { if (!live(e) || /^(?:html|body|main|tr|td|th|tbody|thead|option|p|h[1-6]|br|img|span|b|i|em|strong|dt|dd)$/.test(e.tag)) continue; const k = (own(e)[0] || '') || (e.tag === 'li' || e.tag === 'article' ? '*' : ''); if (!k) continue; let m = sets.get(e.up); if (!m) sets.set(e.up, m = new Map()); const id = e.tag + ' ' + k; if (m.has(id)) m.get(id).push(e); else m.set(id, [e]); }
  const under = e => { for (let u = e; u; u = u.up) if (done.has(u) || EDGE.test(u.tag)) return true; return false; };
  for (const e of all) { const m = sets.get(e); if (!m || under(e)) continue; for (const [id, L] of m) { if (L.length < 2 || L.some(x => done.has(x))) continue; const parts = L.map(x => leaves(html, x, 'https://x.invalid/')), full = parts.filter(p => p.length > 1); if (!full.length || full.length < L.length / 2 || parts.some(p => p.length > 16) || L.some(x => x.end - x.at > 20000) || parts.some(p => p.reduce((a, l) => a + l.value.length, 0) > 1500)) continue; const names = parts.map(p => new Set(p.map(l => called(l).from))); if (![...names[0]].some(n => names.filter(s => s.has(n)).length > L.length / 2)) continue; for (const x of L) done.add(x); out.push({ rows: L, key: id.split(' ')[1], by: id.replace(/ \*$/, '').replace(' ', '.') }); } }
  return out;
}
const pos = e => e.at;
// { groups: [{ by, columns, rows: [{ at, fields }] }], notes }
export function cardsOf(html, base, { rows = null, cols = null } = {}) {
  const all = treeOf(html), notes = [], own_ = rows ? matching(all, rows) : null, seen = own_?.filter(live), sets = rows ? [{ rows: seen, by: '' }] : groups(html, all).map(g => { const like = x => x.tag === g.rows[0].tag && (own(x)[0] || '*') === (g.key || '*'), top = new Set(g.rows), within = g.rows.flatMap(r => all_(r).slice(1)).filter(x => live(x) && like(x) && !top.has(x)); return { ...g, rows: [...g.rows, ...within].sort((a, b) => a.at - b.at) }; });
  // a box inside another one of its kind is a record of its own, seen or hidden, and lends nothing to the one around it
  const apart = rows ? new Set(own_) : new Set(sets.flatMap(g => { const like = x => x.tag === g.rows[0].tag && (own(x)[0] || '*') === (g.key || '*'); return g.rows.flatMap(r => all_(r)).filter(like); })), holder = (L, x) => { for (let u = x.up; u; u = u.up) { const i = L.indexOf(u); if (i >= 0) return i; } return -1; }; if (own_ && seen.length < own_.length) notes.push(`${own_.length - seen.length} more ${own_.length - seen.length === 1 ? 'is' : 'are'} hidden on the page and left out`);
  const made = sets.filter(g => g.rows.length).map(({ rows: L, by }) => { if (cols) return { by, columns: cols.map(c => c.name), rows: L.map(row => ({ at: pos(row), ...(holder(L, row) >= 0 ? { inside: holder(L, row) } : {}), fields: cols.map(c => { const inside = all_(row, apart).slice(1).filter(live), hits = c.steps ? inside.filter(x => c.steps.some(s => leads(x, s, s.length - 1, row))) : [row], got = hits.map(x => c.attr ? ATTRS[c.attr](x, base) : text(html, x, apart) || (x.tag === 'img' ? clear(x.a.alt || '') : '')).filter(Boolean); return { name: c.name, value: got[0] || '', from: c.from, ...(got.length > 1 ? { more: got.slice(1) } : {}) }; }) })) };
    const parts = L.map(x => leaves(html, x, base, apart).map(l => ({ ...l, ...called(l) }))), order = []; for (const p of parts) p.forEach((l, i) => { if (!order.includes(l.key)) { const before = p.slice(0, i).findLast(x => order.includes(x.key)); order.splice(before ? order.indexOf(before.key) + 1 : order.length, 0, l.key); } });
    return { by, columns: order, rows: L.map((x, i) => ({ at: pos(x), ...(holder(L, x) >= 0 ? { inside: holder(L, x) } : {}), fields: order.map(key => { const got = parts[i].filter(l => l.key === key), first = got[0], [url, ...others] = [...new Set(got.map(l => l.url).filter(Boolean))], date = got.find(l => l.date)?.date; return { name: key, value: got.map(l => l.value).filter(Boolean).join('\n'), from: first?.from || null, ...(url ? { url } : {}), ...(others.length ? { more_urls: others } : {}), ...(date ? { date } : {}) }; }) })), loose: parts.some(p => p.filter(l => l.bare).length > 1) }; });
  if (cols) for (const g of made) for (const c of cols) if (!g.rows.some(r => r.fields.find(f => f.name === c.name).value)) notes.push(`nothing in any row fits ${c.name}`); if (made.some(g => g.loose)) notes.push('lines without a name in the markup are together under "text", because nothing says which is which'); return { groups: made, notes };
}
// name=selector, name=selector@href, or name=@href for the row itself
const ATTRS = { href: (x, b) => abs(x.a.href, b), src: (x, b) => abs(x.a.src || x.a['data-src'], b), alt: x => clear(x.a.alt || ''), title: x => clear(x.a.title || ''), datetime: x => clear(x.a.datetime || '') };
export function columnOf(s) { const m = /^\s*([\p{L}\p{N}][\p{L}\p{N} _-]{0,39})=([^]*?)(?:@([a-z]+))?\s*$/u.exec(s); if (!m || m[3] && !Object.hasOwn(ATTRS, m[3]) || !m[2].trim() && !m[3]) return null; const steps = m[2].trim() ? selector(m[2].trim(), false, 1) : null; return m[2].trim() && !steps ? null : { name: m[1].trim(), steps, attr: m[3] || '', from: m[2].trim() + (m[3] ? '@' + m[3] : '') }; }

// what the visible forms ask for: the name a person reads, the kind, what can be chosen. nothing that was typed, chosen by nobody or
// is sent along unseen, and never where it goes
const KIND = /^(?:text|search|email|tel|url|number|range|date|time|month|week|datetime-local|checkbox|radio|file|color)$/;
export function askedOf(html) {
  const all = treeOf(html), out = [], notes = [], label = new Map(), byId = id => all.find(e => e.a.id === id); let secret = 0, nameless = 0; for (const e of all) if (e.tag === 'label' && live(e) && e.a.for) label.set(e.a.for, text(html, e)); const up = (e, f) => { for (let u = e.up; u; u = u.up) if (f(u)) return u; return null; }, legend = e => { const s = up(e, u => u.tag === 'fieldset'), l = s?.kids.find(k => k.tag === 'legend' && live(k)); return l ? text(html, l) : ''; };
  const owner = e => 'form' in e.a ? all.find(x => x.tag === 'form' && x.a.id === e.a.form) || null : up(e, u => u.tag === 'form'), nameOf = e => { const w = up(e, u => u.tag === 'label'), by = (e.a['aria-labelledby'] || '').split(/\s+/).filter(Boolean).map(id => { const x = byId(id); return x && live(x) ? text(html, x) : ''; }).filter(Boolean).join(' '); return by || clear(e.a['aria-label'] || '') || label.get(e.a.id) || (w && live(w) ? text(html, w) : '') || clear(e.a.placeholder || e.a.title || ''); }, sets = new Map();
  for (const e of all) { if (e.shut || !/^(?:input|select|textarea)$/.test(e.tag)) continue; const type = e.tag === 'input' ? (e.a.type || 'text').toLowerCase() : e.tag === 'select' ? 'choice' : 'long text'; if (type === 'password' || /(?:^|\s)(?:one-time-code|cc-csc|current-password|new-password)(?:\s|$)/.test(e.a.autocomplete || '')) { secret++; continue; } if (e.tag === 'input' && !KIND.test(type)) continue;
    const called = nameOf(e), form = owner(e), f = { at: pos(e), ...(form ? { form: form.at } : {}), name: called, type, ...(legend(e) ? { group: legend(e) } : {}), required: 'required' in e.a || e.a['aria-required'] === 'true' }; if ('disabled' in e.a) f.disabled = true; for (const k of ['min', 'max', 'step', 'maxlength']) if (/^[\d:.TWZ-]{1,25}$/.test(e.a[k] || '')) f[k] = e.a[k];
    if (type === 'radio') { const key = form?.at + '|' + (e.a.name || legend(e)), s = sets.get(key); if (s) { if (called) s.options.push(called); s.required ||= f.required; continue; } const set = { ...f, name: legend(e) || '', type: 'one of', options: called ? [called] : [] }; delete set.group; sets.set(key, set); out.push(set); if (!set.name) nameless++; continue; }
    if (type === 'choice') { f.options = all_(e).filter(o => o.tag === 'option' && !('disabled' in o.a) && !o.shut && !(o.up.tag === 'optgroup' && 'disabled' in o.up.a)).map(o => clear(o.a.label || '') || clear(html.slice(o.start, o.inside).replace(/<[^>]*>/g, ''))).filter(Boolean); if ('multiple' in e.a) f.several = true; } if (!called) nameless++; out.push(f); }
  if (secret) notes.push(`${secret} field${secret > 1 ? 's' : ''} for a password or a code left out`); if (nameless) notes.push(`${nameless} field${nameless > 1 ? 's have' : ' has'} no name a visitor could read`);
  // of several forms each field says which one it belongs to
  const forms = [...new Set(out.map(f => f.form ?? -1))]; for (const f of out) if (forms.length > 1) f.form = f.form === undefined ? null : all.filter(e => e.tag === 'form' && forms.includes(e.at)).findIndex(e => e.at === f.form) + 1; else delete f.form;
  return { fields: out, notes };
}

// what of the page was read and what was not, by its markup: where it begins, why, and how many words are in it, never which ones
export function regionsOf(html, chosen) {
  const all = treeOf(html), n = (e, but) => (words(html, { ...e, shut: '' }, ' ', but).match(/[\p{L}\p{N}]+/gu) || []).length, out = [], keep = chosen?.keep ? new Set(matching(all, chosen.keep)) : null, gone = chosen?.remove ? new Set(matching(all, chosen.remove)) : null, over = (e, s) => { for (let u = e; u; u = u.up) if (s.has(u)) return u; return null; };
  const count = (e, but) => { const open = x => { for (const k of x.kids) { k.was = k.shut; k.shut = ''; open(k); } }, back = x => { for (const k of x.kids) { k.shut = k.was; back(k); } }; if (!e.shut) return n(e, but); open(e); const r = n(e); back(e); return r; };
  for (const e of all) { if (/^(?:html|head|script|style|title|meta|link|base|noscript)$/.test(e.tag)) continue; const put = (state, why) => out.push({ at: e.at, element: name(e), inside: e.up && !/^(?:html|body)$/.test(e.up.tag) ? name(e.up) : null, state, why, words: count(e, state === 'kept' && gone ? x => gone.has(x) : null) }), up = e.up;
    if (gone?.has(e) && !(up && over(up, gone))) put('removed', '--remove'); else if (gone && over(e, gone)) continue; else if (keep?.has(e) && !(up && over(up, keep))) put('kept', '--keep'); if (e.shut && !up?.shut && (!keep || over(e, keep))) put('hidden', e.shut); }
  return out;
}
