// repeated price cards in divs have no th or tr. require two neighbouring boxes under the same parent with the
// same sequence of labels and prices. keep offsets into the original blocks so searches still see only literal text.
import { elements } from './select.js';
export const RATE = /\p{Sc}\s*\d|\d[.,\s–-]*(?:\p{Sc}|Kč|CZK|USD|EUR|GBP)(?!\p{L})|(?<!\p{L})(?:free|zdarma)(?!\p{L})/iu;
export const RESTRICTS = /(?<!\p{L})(?:only|except|unless|must|need(?:s|ed)?|required?|requires|valid|eligible|subject to|proof of|on presentation|are expected to|not valid|prohibited|at least|under \d+|up to (?:age )?\d+|pouze|jen|nelze|nutn\p{L}*|povinn\p{L}*|musí\p{L}*|platn\p{L}*|neplatí|předložen\p{L}*|s dokladem|průkaz\p{L}*|(?:od|do) \d+ let)(?!\p{L})/iu;
const amount = /^(?:\p{Sc}\s*\d[\d.,\s]*|\d[\d.,\s]*\s*(?:\p{Sc}|Kč|CZK|USD|EUR|GBP)|free|zdarma)(?:\s*\/\s*\p{L}+)?[*†‡]?$/iu;
const label = b => b && b.text.length <= 90 && /\p{L}/u.test(b.text) && !RATE.test(b.text) && !/[.!?;]$/.test(b.text);

// put a filter name back only where a visible control names this panel. data keys are less definite than ARIA,
// so require multiple panels with distinct labels and reject collisions. never print the attribute values.
function panels(B, cards, html, all, flatText) {
  if (!cards.size || !/\s(?:aria-controls|data-id)\s*=/i.test(html)) return;
  const tight = s => s.replace(/\s/g, ''), visible = new Map();
  for (const b of B) if (!b.hidden && !b.unseen && !b.by && b.text.length < 120) visible.set(b.pos, tight(b.text));
  const byId = new Map(), keys = new Map(), parents = new Map(), at = new Map();
  function set(map, k, text) {
    if (k) map.set(k, map.has(k) && map.get(k) !== text ? null : text);
  }
  for (const e of all || elements(html)) {
    at.set(e.at, e);
    if (!/^(?:a|button)$/.test(e.tag) || e.inside - e.start > 2000) continue;
    const text = flatText(html.slice(e.start, e.inside)), a = e.a;
    // a block is flushed at the end of the button or at the next block boundary
    const next = e.end + (/^\s*/.exec(html.slice(e.end, e.end + 80))[0].length);
    const named = text && text.length <= 100 && [e.inside, e.end, next].some(p => visible.get(p) === tight(text));
    if (named) set(byId, a['aria-controls'], text);
    const id = a['data-id'];
    if (!id || !/^[\w-]{2,40}$/.test(id)) continue;
    if (named) set(keys, id, text);
    for (const [k, v] of Object.entries(a)) {
      if (!k.startsWith('data-') || k === 'data-id' || !/^[\w-]{2,40}$/.test(v) || v === id) continue;
      const key = v + '-' + id;
      set(parents, key, v);
      if (named) set(keys, key, text);
    }
  }
  const names = new Set();
  for (const card of cards) {
    for (let e = at.get(card.from)?.up; e; e = e.up) {
      if (byId.get(e.a.id)) { card.scope = byId.get(e.a.id); break; }
      const key = e.a['data-id'], outer = keys.get(parents.get(key));
      const name = [...new Set([outer, keys.get(key)].filter(Boolean))].join(' > ');
      if (name) { card.choice = name; names.add(name); break; }
    }
  }
  if (names.size > 1) for (const card of cards) card.scope ||= card.choice;
}

export function priceCards(B) {
  const last = new WeakMap(), paired = new Set();
  function close(h, parent) {
    const start = h.at, end = B.length;
    if (end - start < 3 || end - start > 20 || !/^(?:div|li|article|section)$/.test(h.tag) ||
        !label(B[start + 1]) || !label(B[start])) return;
    // a duration can be followed by a second dimension, e.g. "3 zones", before the prices begin.
    const firstField = amount.test(B[start + 2].text) ? 1 : 2;
    if (firstField === 2 && (end - start < 4 || !/^\d+[\s–-]+\p{L}/u.test(B[start + 1].text) ||
        !label(B[start + 2]) || !amount.test(B[start + 3].text))) return;
    const detail = firstField === 2 ? B[start + 1].text : '';
    const fields = [];
    let j = start + firstField;
    while (j + 1 < end && label(B[j]) && amount.test(B[j + 1].text) && fields.length < 6) {
      fields.push({ name: B[j].text, value: B[j + 1].text });
      j += 2;
    }
    const card = { start, end, stop: j, fields, firstField, detail, title: B[start].text, tag: h.tag, from: h.from }, prev = last.get(parent);
    if (prev && prev.tag === h.tag && prev.end === start && prev.firstField === firstField &&
        (prev.title !== card.title || prev.detail !== detail) &&
        fields.length === prev.fields.length && fields.every((f, k) => prev.fields[k].name === f.name)) {
      paired.add(prev);
      paired.add(card);
    }
    last.set(parent, card);
  }
  function mark(html, all, flatText) {
    panels(B, paired, html, all, flatText);
    for (const { start, stop, end, fields, firstField, detail, title, scope } of paired) {
      const first = B[start], home = first.kind === 'h' ? start : first.home;
      const valid = b => b && !b.data && !b.hidden && !b.unseen && !b.edge && !b.by && !b.aside &&
        (b === first || b.kind === 'p' && b.home === home) && b.main === first.main;
      if (!B.slice(start, stop).every(valid) || first.offer) continue;
      const offer = { title, fields, firstField, ...(detail ? { detail } : {}), ...(scope ? { scope } : {}) };
      // only a short restriction in this box. never reach into another price or the checkout links.
      for (let j = stop; j < Math.min(end, stop + 3); j++) {
        const b = B[j];
        if (!valid(b) || b.link || b.text.length > 240 || RATE.test(b.text)) break;
        if (RESTRICTS.test(b.text) || /^(?:includes?|excludes?|platí|zahrnuje)\s/iu.test(b.text)) {
          offer.condition = j - start;
          if (j === stop + 1 && label(B[stop])) offer.on = B[stop].text;
          break;
        }
      }
      for (let j = start; j <= (offer.condition ? start + offer.condition : stop - 1); j++) {
        B[j].offer = offer;
        B[j].offsetInOffer = j - start;
        if (j === start || B[j].label) continue;
        const name = j < stop && (j - start - firstField) % 2 === 1 ? B[j - 1].text : '';
        B[j].label = [title, j >= start + firstField && detail, name].filter(Boolean).join(' > ');
      }
    }
  }
  return { close, mark };
}
