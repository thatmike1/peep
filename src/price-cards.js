// repeated price cards in divs have no th or tr. require two neighbouring boxes under the same parent with the
// same sequence of labels and prices. keep offsets into the original blocks so searches still see only literal text.
export const RATE = /\p{Sc}\s*\d|\d[.,\s–-]*(?:\p{Sc}|Kč|CZK|USD|EUR|GBP)(?!\p{L})|(?<!\p{L})(?:free|zdarma)(?!\p{L})/iu;
export const RESTRICTS = /(?<!\p{L})(?:only|except|unless|must|need(?:s|ed)?|required?|requires|valid|eligible|subject to|proof of|on presentation|are expected to|not valid|prohibited|at least|under \d+|up to (?:age )?\d+|pouze|jen|nelze|nutn\p{L}*|povinn\p{L}*|musí\p{L}*|platn\p{L}*|neplatí|předložen\p{L}*|s dokladem|průkaz\p{L}*|(?:od|do) \d+ let)(?!\p{L})/iu;
const amount = /^(?:\p{Sc}\s*\d[\d.,\s]*|\d[\d.,\s]*\s*(?:\p{Sc}|Kč|CZK|USD|EUR|GBP)|free|zdarma)(?:\s*\/\s*\p{L}+)?[*†‡]?$/iu;
const label = b => b && b.text.length <= 90 && /\p{L}/u.test(b.text) && !RATE.test(b.text) && !/[.!?;]$/.test(b.text);

export function priceCards(B) {
  const last = new WeakMap(), paired = new Set();
  function close(h, parent) {
    const start = h.at, end = B.length;
    if (end - start < 3 || end - start > 20 || !/^(?:div|li|article|section)$/.test(h.tag) ||
        !amount.test(B[start + 2].text) || !label(B[start + 1]) || !label(B[start])) return;
    const fields = [];
    let j = start + 1;
    while (j + 1 < end && label(B[j]) && amount.test(B[j + 1].text) && fields.length < 6) {
      fields.push({ name: B[j].text, value: B[j + 1].text });
      j += 2;
    }
    const card = { start, end, stop: j, fields, title: B[start].text, tag: h.tag }, prev = last.get(parent);
    if (prev && prev.tag === h.tag && prev.end === start && prev.title !== card.title &&
        fields.length === prev.fields.length && fields.every((f, k) => prev.fields[k].name === f.name)) {
      paired.add(prev);
      paired.add(card);
    }
    last.set(parent, card);
  }
  function mark() {
    for (const { start, stop, end, fields, title } of paired) {
      const first = B[start], home = first.kind === 'h' ? start : first.home;
      const valid = b => b && !b.data && !b.hidden && !b.unseen && !b.edge && !b.by && !b.aside &&
        (b === first || b.kind === 'p' && b.home === home) && b.main === first.main;
      if (!B.slice(start, stop).every(valid) || first.offer) continue;
      const offer = { title, fields };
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
        const name = j < stop && (j - start) % 2 === 0 ? B[j - 1].text : '';
        B[j].label = name ? title + ' > ' + name : title;
      }
    }
  }
  return { close, mark };
}
