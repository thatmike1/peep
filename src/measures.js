// what a page says of a thing in its own words and units: "how loud is it" stands there as "Sound pressure: 54 dB(A)", "can I still get
// balcony seats" as "The balcony is sold out", "does it contain nuts" as "80 g ground almonds". a unit or a stock phrase is as good a sign as
// a word that was asked for. all of it is weak: where the careful reader has an answer of its own, that one stands
import { sentences } from './lex.js';
import { wordsOf } from './seek.js';
import { line } from './view.js';
import { surroundings } from './context.js';
import { footnotes } from './qualifiers.js';

const w = (s, f = 'iu') => new RegExp(`(?<![\\p{L}\\p{N}])(?:${s})(?![\\p{L}\\p{N}])`, f), num = u => new RegExp(`\\d[\\d.,]*\\s?-?(?:${u})(?![\\p{L}\\p{N}])`, 'iu');
// asked: how people ask for it. said: how pages name it. unit: what it is counted in. only: that unit is used for nothing else
const KINDS = [
  { name: 'noise', asked: w('noise(?: levels?| output)?|noisy|noisiest|loud(?:er|est|ness)?|quiet(?:er|est)?|silent|sound (?:levels?|pressure|power)|decibels?|hluk|hlučn\\p{L}*|tich\\p{L}*|laut(?:stärke)?|leise|geräusch\\p{L}*|bruit|bruyant|niveau sonore|ruido\\p{L}*|silencios\\p{L}*'), said: w('noise|noisy|quiet\\p{L}*|silent\\p{L}*|loud\\p{L}*|sound (?:levels?|pressure|power)|hluk|hlučn\\p{L}*|tich\\p{L}*|lautstärke|leise|geräusch\\p{L}*|bruit|niveau sonore|ruido\\p{L}*|silencios\\p{L}*'), unit: num('dB\\p{L}*(?:\\(\\p{L}\\))?'), only: true, plain: true },
  { name: 'tank size', asked: w('(?:(?:water|fuel) )?(?:tank|reservoir)(?: (?:size|capacity|volume))?|nádrž\\p{L}*|zásobník\\p{L}*|wassertank|tankinhalt|réservoir|depósito'), said: w('tank|reservoir|(?:water )?container|bucket|nádrž\\p{L}*|zásobník\\p{L}*|\\p{L}*tank|behälter|réservoir|depósito'), unit: /\d[\d.,]*\s?-?(?:ml|l|lit(?:re|er)s?|litr\p{L}*|gal(?:lons?)?)(?![\p{L}\p{N}])(?!\s*(?:\/|per |an? |za |pro |par )\s*(?:d|h|day|hour|den|hod|tag|jour))/iu, not: w('no|none|without|drains?|hose') },
  { name: 'weight', asked: w('weigh(?:s|t)?|heav(?:y|ier|iest)|lightest|mass|váha|váží|hmotnost|gewicht|wiegt|schwer|poids|pèse|peso|pesa'), said: w('weigh\\p{L}*|heavy|mass|váha|váží|hmotnost\\p{L}*|\\p{L}*gewicht|wiegt|poids|pèse|peso|pesa'), unit: num('kg|g|grams?|kilos?|lbs?|pounds?|oz|ounces?|t|tonnes?') },
  { name: 'power', asked: w('(?:electric(?:al|ity)? |rated )?(?:power|electricity)(?: (?:use|usage|consumption|draw|rating|input))?|wattage|watts?|příkon|spotřeba|leistung(?:saufnahme)?|stromverbrauch|puissance|consommation|potencia|consumo'), said: w('power|draws?|wattage|consum\\p{L}+|(?:rated )?input|příkon|spotřeba|leistung\\p{L}*|\\p{L}*verbrauch|puissance|potencia|consumo'), unit: num('k?W'), only: true },
  { name: 'battery life', asked: w('battery(?: life| capacity| runtime)?|run ?time|výdrž|baterie|akku\\p{L}*|autonomie|batería'), said: w('battery|run ?time|per charge|(?:on|between) (?:a|one|full)? ?charges?|výdrž|bateri\\p{L}*|akku\\p{L}*|autonomie|batería'), unit: num('h|hrs?|hours?|days?|weeks?|mAh|Wh|hod\\p{L}*|dn[íů]|stunden|tage|heures|horas') },
  { name: 'brightness', asked: w('bright(?:ness|er|est)?|luminous flux|light output|lumens?|svítivost|světelný tok|nejjasnější|helligkeit|hellste\\p{L}*|lichtstrom|luminosité|flux lumineux|brillo'), said: w('bright\\p{L}*|luminous flux|light output|lumens?|světelný tok|svítivost|helligkeit|lichtstrom|flux lumineux|luminosité|brillo'), unit: num('lm|lumens?|lux|nits?|cd(?:\\/m²)?'), only: true },
  { name: 'colour rendering', asked: w('colou?r (?:rendering|accuracy|fidelity)(?: index)?|CRI|podání barev|farbwiedergabe|rendu des couleurs'), said: w('colou?r (?:rendering|accuracy|fidelity)(?: index)?|CRI|podání barev|farbwiedergabe\\p{L}*|rendu des couleurs'), unit: /(?<!\p{L})(?:CRI|Ra)\W{0,3}\d{2}(?!\d)/u, only: true },
  { name: 'warranty', asked: w('warrant(?:y|ies)|guarantees?|záruk\\p{L}*|garantie|gewährleistung|garantía'), said: w('warrant\\p{L}*|guarante\\p{L}*|záru\\p{L}*|garanti\\p{L}*|gewährleistung|garantía'), unit: num('years?|yrs?|months?|days?|let|roky?|měsíc\\p{L}*|jahre?|monate?|ans?|mois|años?|meses') }];
const SMALL = w('what|which|whats|how|is|are|was|were|does|do|did|has|have|the|an?|its|it|this|that|these|those|they|each|every|one|ones|of|for|in|on|and|or|at|to|much|many|big|large|high|long|size|sizes|level|levels|value|values|rating|capacity|volume|use|usage|get|make|makes|run|running|operation|full|product|products|model|models|device|unit|machine|item|there|any|my|me|tell|give|list|show|compare|jak[áéýou]*|je|jsou|kolik|má|wie|ist|sind|hat|der|die|das|quel(?:le)?s?|est|le|la|les|el|cuál|es|s', 'giu');
const shown_ = b => b.text && !b.hidden && !b.edge && !b.data && b.kind !== 'button' && b.kind !== 'option' && b.kind !== 'nav' && b.aside !== 'quote';
const MOST = /(?<!\p{L})(?:(?:quiet|loud|noisi|heavi|light|big|small|larg|long|short|strong|weak|bright)est|nejtišší|nejlehčí|leiseste\p{L}*|leichteste\p{L}*)(?!\p{L})/iu;
// a value and the name it stands under
const put = (B, lines, i, t) => { if (B[i].kind === 'dd') for (let j = i - 1; j >= 0 && B[j].dl === B[i].dl; j--) if (B[j].kind === 'dt') { lines.set(j, line(B[j])); break; } lines.set(i, t ?? line(B[i])); };
const about = b => `${b.kind === 'dd' ? b.label || '' : ''} ${b.text}`, cut = (b, re) => { if (b.cells || b.kind === 'dd' || b.kind === 'pre' || b.text.length < 260) return undefined; const S = sentences(b.text), k = S.map((s, n) => re(s) ? n : -1).filter(n => n >= 0); return k.length ? (k[0] ? '… ' : '') + k.map((n, m) => (m && n > k[m - 1] + 1 ? '… ' : '') + S[n]).join(' ') + (k.at(-1) < S.length - 1 ? ' …' : '') : undefined; };
const named = ix => new Set(wordsOf(`${ix.B.find(b => b.kind === 'h' && b.level === 1 && !b.edge)?.text || ''}`));
// "what is the noise", "how loud is each", "which is the quietest" and nothing else in the question
// "under 100 euros" picks among several things. the price of this one is then part of the answer
const BUDGET = /(?<!\p{L})(?:(?:for |at )?(?:under|below|up to|less than|within|no more than|at most|over|above|more than|do|pod|unter|bis|moins de|menos de))\s+(?:\p{Sc}\s?\d[\d.,]*|\d[\d.,]*\s?(?:\p{Sc}|euros?|dollars?|pounds?|Kč|CZK|EUR|USD|GBP))(?!\p{L})/iu;
// "how bright is it" is not answered by "a light drill for shelves": a sure answer gives the figure, or says "silent", "no limit"
export function unmeasured(ix, q, given) {
  const m = /(?<!\p{L})how (bright|heavy|loud|noisy|quiet|powerful)(?!\p{L})/iu.exec(q), kind = m && KINDS.find(k => k.asked.test(m[1])); if (!kind || !given.length) return ''; return given.some(i => { const t = ix.B[i].text; return kind.unit.test(t) || kind.not?.test(t); }) ? '' : `it gives no ${kind.name}`;
}
export function measured(ix, q) {
  const budget = BUDGET.test(q); if (budget) q = q.replace(BUDGET, ' ');
  const kind = KINDS.find(k => k.asked.test(q)); if (!kind || q.length > 90) return null; const { B } = ix, own = new Set([...named(ix), ...ix.title]), most = MOST.test(q);
  const rest = wordsOf(q.replace(new RegExp(kind.asked.source, 'giu'), ' ').replace(new RegExp(MOST.source, 'giu'), ' ').replace(SMALL, ' ')).filter(x => !own.has(x)); if (rest.length) return null;
  const said = s => kind.said.test(s), unit = s => kind.unit.test(s), L = B.map((b, i) => i).filter(i => shown_(B[i]) && B[i].kind !== 'h' && B[i].kind !== 'dt' && B[i].kind !== 'pre' && !B[i].head && B[i].text.length < 1500);
  const both = L.filter(i => { const b = B[i]; return b.kind === 'dd' || b.cells ? said(about(b)) && unit(b.text) : sentences(b.text).some(s => said(s) && unit(s)); }), byUnit = L.filter(i => unit(B[i].text)), word = L.filter(i => { const b = B[i]; return b.kind === 'dd' && said(b.label || '') || sentences(b.text).some(s => said(s) && (kind.plain || kind.not?.test(s))); });
  const told = both.length > 0 || kind.only && byUnit.length > 0, at = both.length ? both : told ? byUnit : word.length ? ix.S.length < 150 && word.length < 3 ? word : [] : byUnit, named_ = at !== byUnit || kind.only; if (!at.length || at.length > (named_ ? 6 : 1)) return null;
  const lines = new Map(); if (budget) { const i = B.findIndex(b => shown_(b) && b.kind !== 'h' && b.text.length < 60 && PRICED.test(b.text)); if (i >= 0) lines.set(i, line(B[i])); } for (const i of at) put(B, lines, i, cut(B[i], s => said(s) || unit(s)));
  return { at, lines, weak: !(both.length && kind.only), sure: named_ && !most && !(at === word && kind.plain), doubt: at === word && kind.plain && !most ? 'it gives no figure' : most ? 'this page tells of its own and not of others, so which one it is has to be compared' : `the page does not call it ${kind.name}` };
}

const STOCK = w('(?:in|out of|low) stock|stock|sold ?-?out|availab(?:le|ility)|unavailable|(?:any|some|still) (?:\\p{L}+ ){0,3}left|still (?:get|buy|order|book|reserve|have|on sale|sold)|skladem|k dispozici|vyprodán\\p{L}*|dostupn\\p{L}*|lieferbar|auf lager|verfügbar|ausverkauft|disponibles?|en stock|épuisée?s?|agotad[oa]s?');
const STATE = w('sold ?-?out|(?:in|out of|low in) stock|(?:currently |temporarily |no longer |not )?(?:un)?available|back ?-?ordered|on back ?-?order|only (?:\\p{L}+|\\d+) left|\\d+ (?:\\p{L}+ )?(?:left|remaining|in stock)|(?:few|none|no \\p{L}+|places|seats|tickets) left|wait(?:ing)? ?list|fully booked|booked (?:out|up)|discontinued|ships (?:in|within)|vyprodán\\p{L}*|skladem|není skladem|momentálně nedostupn\\p{L}*|ausverkauft|(?:nicht )?(?:lieferbar|vorrätig|auf lager|verfügbar)|en stock|en rupture(?: de stock)?|épuisée?s?|complet|agotad[oa]s?|en stock|sin existencias');
// "available" is said of source code and of features as well. of a thing nobody named only these are said, or it stands beside a price
const SHELF = w('sold ?-?out|(?:in|out of|low in) stock|back ?-?ordered|on back ?-?order|only (?:\\p{L}+|\\d+) left|\\d+ (?:left|remaining|in stock)|(?:few|none|places|seats|tickets) left|fully booked|booked (?:out|up)|discontinued|vyprodán\\p{L}*|(?:není )?skladem|ausverkauft|(?:nicht )?(?:lieferbar|vorrätig|auf lager)|en stock|en rupture(?: de stock)?|épuisée?s?|agotad[oa]s?|sin existencias'), PRICED = /\p{Sc}\s?\d|\d\s?(?:\p{Sc}|Kč|CZK|USD|EUR|GBP|CHF|zł)(?!\p{L})/u;
const ONES = w('seats?|tickets?|places?|spots?|ones?|rooms?|items?|copies|units?|products?|sizes?|colou?rs?|versions?|get|buy|order|book|reserve|still|can|could|now|today|yet|left|you|we|i|if|sale|here|online|currently|moment|right', 'giu');
// "is the blue one in stock", "can I still get balcony seats". what is asked about has to stand in the same sentence, row or place
export function stillThere(ix, q) {
  if (!STOCK.test(q) || q.length > 110 || !/^\W*(?:is|are|do|does|can|could|any|have|has|je|jsou|máte|mají|lze|ist|sind|gibt|kann|est-ce|y a|avez|hay|está|están|\p{L}+ (?:still )?(?:available|in stock|sold out))(?!\p{L})/iu.test(q) || /(?<!\p{L})(?:how|when|where|why|since|version|which|who)(?!\p{L})/iu.test(q)) return null;
  const { B } = ix, own = named(ix), T = [...new Set(wordsOf(q.replace(new RegExp(STOCK.source, 'giu'), ' ').replace(ONES, ' ').replace(SMALL, ' ')))].filter(x => !own.has(x)), hits = [], shop = B.some(b => shown_(b) && PRICED.test(b.text)), says = s => SHELF.test(s) || (T.length || shop && s.length < 40) && STATE.test(s);
  B.forEach((b, i) => { if (!shown_(b) || b.kind === 'h' || b.kind === 'dt' || b.head || b.kind === 'pre' || b.text.length > 1500) return; const S = b.cells || b.kind === 'dd' ? [about(b)] : sentences(b.text); for (const s of S) { if (!says(s)) continue; const W = new Set([...wordsOf(s), ...(b.cells ? [] : wordsOf(b.path.slice(-1).join(' ')))]); hits.push({ i, n: T.filter(t => W.has(t)).length }); break; } });
  if (!hits.length) return null; const top = Math.max(...hits.map(h => h.n)); if (T.length && !top) return null; const at = hits.filter(h => h.n === top).map(h => h.i); if (at.length > 3) return null;
  const lines = new Map(); for (const i of at) put(B, lines, i, cut(B[i], says)); const all = top === T.length; return { at, lines, weak: true, sure: all && at.length === 1, doubt: all ? 'it is said of several' : 'it may be said of something else' };
}

// what belongs to a kind of food. a cake with almonds has nuts in it, whether the page says so or not
const FOOD = [
  ['nuts', 'nuts?|ořech\\p{L}*|nüsse|noix|nueces', 'almonds?|hazelnuts?|walnuts?|cashews?|pecans?|pistachios?|macadamias?|peanuts?|brazil nuts?|marzipan|praline|nuts?|mandl\\p{L}*|ořech\\p{L}*|mandeln?|\\p{L}*nüsse|amandes?|noisettes?|almendras?'],
  ['gluten', 'gluten|wheat|coeliacs?|celiacs?|lepek|lepku|weizen', 'gluten|wheat|barley|rye|spelt|semolina|couscous|bulgur|seitan|oats?|(?:plain |bread |white |self-raising |all-purpose )?flour|malt|coeliacs?|celiacs?|lepek|lepku|pšeni\\p{L}*|weizen\\p{L}*|dinkel\\p{L}*|blé'],
  ['dairy', 'dairy|milk|lactose|mléko|laktóz\\p{L}*|milch|laktose|lait', 'milk|butter|cream|cheese|yogh?urt|whey|casein|ghee|lactose|dairy|mléko|másl\\p{L}*|smetan\\p{L}*|sýr\\p{L}*|milch|sahne|käse|lait|beurre|crème|fromage'],
  ['eggs', 'eggs?|vejce|vajíčk\\p{L}*|eier|œufs?|huevos?', 'eggs?|mayonnaise|meringue|vejce|vajíčk\\p{L}*|eier|œufs?|huevos?'],
  ['animal products', 'vegan|veganské|vegane?', 'vegan|milk|butter|cream|cheese|yogh?urt|honey|eggs?|meat|beef|pork|chicken|fish|gelatine?|lard|másl\\p{L}*|vejce|med'],
  ['meat', 'vegetarians?|meat|vegetariánsk\\p{L}*|vegetarisch', 'vegetarians?|meat|beef|pork|chicken|turkey|lamb|bacon|ham|fish|anchov\\p{L}+|prawns?|gelatine?|lard|stock'],
  ['alcohol', 'alcohol|alkohol', 'alcohol\\p{L}*|wine|beer|rum|brandy|whisk(?:e)?y|vodka|liqueur|alkohol']].map(([name, a, m]) => ({ name, asked: w(a), in: w(m), claim: new RegExp(`(?<!\\p{L})(?:${a})(?!\\p{L})`, 'iu') }));
// oat milk is no milk, and butter beans have no butter in them
const PLANT = w('(?:coconut|almond|oat|soya?|rice|cashew|hemp|peanut|nut|cocoa|cacao|shea|vegan|plant(?:-based)?|dairy-free) (?:milk|cream|butter|yogh?urt|cheese)|butter ?(?:beans?|nut(?: squash)?)|cream of tartar|butternut(?: squash)?|egg ?plants?|flour (?:tortilla|sack)s?', 'giu'), has = (f, t) => f.in.test(f.name === 'nuts' ? t : t.replace(PLANT, ' '));
const PANTRY = /(?<!\p{L})(?:ingredients?|allergens?|allergy|allergies|contains?|what['’]s in it|made (?:with|from|of)|composition|složení|ingredience|suroviny|alergen\p{L}*|zutaten|allergene|ingrédients|allergènes|ingredientes|alérgenos)(?!\p{L})/iu;
const LARDER = /(?<!\p{L})(?:ingredients?|allergens?|allergy|allergies|složení|ingredience|suroviny|alergen\p{L}*|zutaten|allergene|ingrédients|allergènes|ingredientes|alérgenos)(?!\p{L})/iu;
const LIST_UNITS = ['g|gram(?:s|ů|ech)?', 'kg|kilogram(?:s|ů|ech)?', 'oz|ounces?', 'lbs?|pounds?',
  'mm|millimet(?:er|re)s?', 'cm|centimet(?:er|re)s?', 'm|met(?:er|re)s?|metrů',
  'ml|millilit(?:er|re)s?', 'l|lit(?:er|re)s?', 'cups?', 'tbsp|tablespoons?', 'tsp|teaspoons?']
  .map(s => ({ asked: w(s), said: num(s) }));
const CONDITION = /,\s*(?:\p{L}+\s+){0,3}(?:\p{L}+ed|cut|torn|ground)\b/iu;
const PREPARATION = w('preparation|state|condition'), AMOUNT = w('weight|quantity|amount|hmotnost|množství');
const SUBSTITUTE = w('substitut\\p{L}*|alternativ\\p{L}*|instead|nahradit|náhrad\\p{L}*');
// a list can be in a sidebar even when it supplies the measurements used in the main text. match the item and
// the label that names this particular list. a number in a link, a menu or an instruction is insufficient.
export function listedMeasure(ix, q) {
  const indirect = !/^\s*(?:how (?:many|much)|kolik)\s/iu.test(q);
  if (indirect && !AMOUNT.test(q)) return null;
  const requested = indirect && LIST_UNITS.filter(u => u.asked.test(q));
  if (indirect && requested.length !== 1) return null;
  const state = indirect && PREPARATION.test(q), alternative = indirect && SUBSTITUTE.test(q);
  const { B } = ix, terms = s => s.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
  const labelWords = ' ' + terms(q).join(' ') + ' ', asked = new Set(terms(q.replace(SMALL, ' ')));
  const units = /^(?:gram(?:s|ů)?|met(?:er|re)s?|kilo\p{L}*|pounds?|ounces?|lit(?:er|re)s?|cups?|pieces?|tablespoons?|teaspoons?|kusů|metrů)$/iu;
  let best = 0, at = [];
  for (const [i, b] of B.entries()) {
    if (b.kind !== 'li' || b.by || b.hidden || b.unseen || b.edge && !b.main || b.link > .35 || b.aside || b.n !== undefined ||
        b.text.length > 200 || !/^\s*(?:\d|[¼½¾⅓⅔])/.test(b.text)) continue;
    const { intro } = surroundings(B, i);
    if (!intro || b.depth || !labelWords.includes(' ' + terms(intro.text).join(' ') + ' ')) continue;
    const common = new Set(terms(b.text).filter(t => t.length >= 3 && asked.has(t) && !units.test(t) && !/^(?:per|with|for|into|from|add|some|you|put|use|need|listed|there)$/.test(t) && !terms(intro.text).includes(t)));
    if (!common.size || common.size < best) continue;
    if (indirect) {
      // a shorthand request needs both names, the unit, and any requested
      // preparation or substitution on this line or its own marked note.
      if (!requested[0].said.test(b.text)) continue;
      if (state && !CONDITION.test(b.text)) continue;
      if (alternative && ![i, ...footnotes(B, i)].some(j => SUBSTITUTE.test(B[j].text))) continue;
      const known = new Set(terms(intro.text + ' ' + b.text));
      const missing = [...asked].some(t => !known.has(t) && !requested[0].asked.test(t) &&
        !AMOUNT.test(t) && !(state && (PREPARATION.test(t) || t === 'should' || t === 'be')) &&
        !(alternative && (SUBSTITUTE.test(t) || t === 'type')));
      if (missing) continue;
    }
    if (common.size > best) { best = common.size; at = []; }
    at.push(i);
  }
  if (at.length !== 1) return null;
  return { at, lines: new Map([[at[0], line(B[at[0]])]]), sure: false, near: true, doubt: 'check the quantity against the list and its notes' };
}

// "and what alternatives are allowed?" refers to the same entry. only use its own note when
// it also names the requested detail. new subjects still need an independent search.
export function detailOfMeasure(ix, item, q) {
  const { B } = ix, [i] = item.at;
  const asked = wordsOf(q.replace(SMALL, ' ').replace(/\b(?:allow(?:ed)?|can|should|could|permitted|would|must|be|they|there|possible)\b/gi, ' '));
  if (!asked.length || asked.length > 4) return null;
  const matches = [i, ...footnotes(B, i)].filter(j => {
    const terms = new Set(wordsOf(B[j].text));
    if (asked.every(t => terms.has(t))) return true;
    // a preparation instruction often follows a comma, e.g. "almonds, roughly chopped"
    return j === i && asked.length === 1 && asked[0] === 'prepar' && CONDITION.test(B[i].text);
  });
  if (matches.length !== 1) return null;
  const [j] = matches;
  return { at: [j], lines: new Map([[j, line(B[j])]]), near: true, doubt: 'check the detail in the marked entry' };
}

export function eaten(ix, q) {
  if (q.length > 110 || !/^\W*(?:is|are|does|do|can|has|any|will|je|jsou|obsahuje|má|ist|enthält|est|contient|es|contiene)(?!\p{L})/iu.test(q)) return null; const f = FOOD.find(f => f.asked.test(q)); if (!f) return null; const { B } = ix; if (!B.some(b => shown_(b) && b.kind !== 'pre' && (LARDER.test(b.kind === 'h' || b.kind === 'dt' || b.text.length < 200 ? b.text : '') || PANTRY.test(b.text) && FOOD.some(x => has(x, b.text))))) return null;
  const own = named(ix), rest = wordsOf(q.replace(new RegExp(f.asked.source, 'giu'), ' ').replace(SMALL, ' ').replace(w('contains?|include[sd]?|free|safe|suitable|ok(?:ay)?|for|eat|people|someone|with|an?|allerg\\p{L}*|intoleran\\p{L}*|can|i|if|am|person|traces?|made|obsahuje|enthält|contient|contiene', 'giu'), ' ')).filter(x => !own.has(x)); if (rest.length) return null;
  const L = B.map((b, i) => i).filter(i => shown_(B[i]) && B[i].kind !== 'h' && B[i].kind !== 'dt' && B[i].kind !== 'pre' && has(f, B[i].text) && (PANTRY.test([...B[i].path, B[i].label || ''].join('\n')) || PANTRY.test(B[i].text) || f.claim.test(B[i].text))); if (!L.length || L.length > 8) return null;
  // the page's own word on it, or a thing that is of that kind beyond doubt
  const claims = L.filter(i => f.claim.test(B[i].text)), certain = f.name === 'nuts' || f.name === 'eggs' || f.name === 'dairy' || f.name === 'alcohol', lines = new Map(); for (const i of L) put(B, lines, i, cut(B[i], s => has(f, s)));
  return { at: claims.length ? [...claims, ...L.filter(i => !claims.includes(i))] : L, lines, weak: true, sure: claims.length > 0 && !(/free|vegan|vegetar|safe|suitable/i.test(q) && L.length > claims.length + 3) || certain && !/free|safe|suitable/i.test(q), doubt: `the page does not say it in so many words, these are the ${f.name === 'gluten' ? 'grains' : f.name} it names` };
}

// "is the port required": the page says so with a word of its own, optional, mandatory, may be left out. a passage that tells what the port does
// and has no such word leaves that open, and where it stands a line further down in the same part, that line belongs to the answer
const MUST_IT = /^\W*(?:is|are|was|do (?:i|we|you)|does (?:it|one)|must|musí|je|jsou|ist|sind)(?!\p{L}).*(?<!\p{L})(?:required|mandatory|optional|compulsory|obligatory|necessary|needed|povinn\p{L}*|voliteln\p{L}*|nutn\p{L}*|erforderlich|optional|pflicht|notwendig)\W*$/iu;
const MUST_SAY = /(?<!\p{L})(?:optional(?:ly)?|(?:is|are|be|not|if|only|when|field|argument|parameter|:|\()\s*(?:strictly |always |also |only )?(?:required|mandatory|compulsory|obligatory|necessary|needed)|required|mandatory|compulsory|obligatory|need not|(?:do|does)(?:n['’]t| not) (?:need|have) to|(?:can|may) be (?:omitted|left out|skipped)|without (?:it|one)|povinn\p{L}*|nepovinn\p{L}*|voliteln\p{L}*|erforderlich|freiwillig|pflicht\p{L}*)(?!\p{L})/iu;
const SUBJECT = /(?<!\p{L})(?:required|mandatory|optional|compulsory|obligatory|necessary|needed|need|pass|give|provide|set|specify|fields?|parameters?|arguments?|options?|settings?|claims?|headers?|attributes?|propert(?:y|ies)|keys?|or|must|povinn\p{L}*|voliteln\p{L}*|nutn\p{L}*|erforderlich|notwendig)(?!\p{L})/giu;
// a field with a part, a row or a line of its own: what that says of it, and not what the next field says of itself
export function required(ix, q) {
  if (!MUST_IT.test(q)) return null; const { B } = ix, own = named(ix), T = [...new Set(wordsOf(q.replace(SUBJECT, ' ').replace(SMALL, ' ')))].filter(x => !own.has(x)); if (!T.length || T.length > 3) return null; const all = t => { const W = wordsOf(t); return T.every(x => W.includes(x)); }, L = [];
  B.forEach((b, i) => { if (!shown_(b) || b.kind === 'h' || b.kind === 'dt' || b.head || b.kind === 'pre' || b.text.length > 1500) return; const name = b.cells ? b.cells[0] : b.kind === 'dd' ? b.label || '' : b.path.at(-1) || '', mine = all(name) && wordsOf(name).length < T.length + 3; const head = b.cells && mine ? B[ix.table.get(b.table)]?.cells || [] : []; if (b.cells ? mine && b.cells.some((c, k) => k > 0 && (MUST_SAY.test(c) || c && MUST_SAY.test(head[k] || ''))) : mine ? MUST_SAY.test(b.text) : sentences(b.text).some(s => all(s) && MUST_SAY.test(s))) L.push(i); });
  if (L.length !== 1) return null; const lines = new Map(); if (B[L[0]].table !== undefined && ix.table.has(B[L[0]].table)) { const h = ix.table.get(B[L[0]].table); lines.set(h, line(B[h])); } put(B, lines, L[0]); return { at: L, lines, sure: true };
}
// { open } where nothing says it, { more: [block] } where a line beside does
export function mustSay(ix, q, shown) {
  if (!MUST_IT.test(q) || !shown.length) return null; const { B } = ix; if (shown.some(i => MUST_SAY.test(B[i].text) || MUST_SAY.test(B[i].label || ''))) return null;
  const T = wordsOf(q.replace(/(?<!\p{L})(?:required|mandatory|optional|compulsory|obligatory|necessary|needed)(?!\p{L})/giu, ' ').replace(SMALL, ' ')), own = new Set(shown.map(i => B[i].under)); if (own.size > 2) return { open: true };
  const near = B.map((b, i) => i).filter(i => shown_(B[i]) && own.has(B[i].under) && B[i].kind !== 'h' && MUST_SAY.test(B[i].text) && shown.some(j => Math.abs(j - i) < 4)), here = near.filter(i => { const W = wordsOf([B[i].text, ...B[i].path.slice(-1)].join(' ')); return T.some(t => W.includes(t)); }); const next = here.find(i => i > Math.max(...shown)); return here.length === 1 ? { more: here } : next !== undefined ? { more: [next] } : { open: true };
}

// a confident answer to "is the name required" has the word for it where the name is: in its line, over it, or right after it
export function notOf(ix, q, shown) {
  if (!MUST_IT.test(q) || !shown.length) return ''; const { B } = ix, own = named(ix), T = [...new Set(wordsOf(q.replace(SUBJECT, ' ').replace(SMALL, ' ')))].filter(x => !own.has(x)); if (!T.length) return ''; const holds = i => { const W = new Set(wordsOf([B[i].text, B[i].label || '', ...B[i].path.slice(-1)].join('\n'))); return T.some(t => W.has(t)); };
  return shown.some(i => (MUST_SAY.test(B[i].text) || B[i].cells && MUST_SAY.test(B[ix.table.get(B[i].table)]?.text || '')) && (holds(i) || shown.some(j => j < i && i - j < 4 && holds(j)))) ? '' : `it does not say that of “${T.join(' ')}”`;
}
