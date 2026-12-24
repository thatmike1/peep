// "how many lifts does the station have" asks for all of them. two lifts that were repaired, 14 seats that are reserved, 20 g of the
// flour for dusting are some of them: the number is right and answers something else. where the page also says how many there are, that
// is the answer. nothing is ever added up here
import { sentences, stem, WORD, KINDS } from './lex.js';

const SMALL = 'one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|eighteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|a dozen|jeden|jedna|jedno|dva|dvě|tři|čtyři|pět|šest|sedm|osm|devět|deset', NUM = String.raw`(?<![\p{L}\d.,-])(?:\d[\d.,]*|(?:${SMALL})(?:-(?:one|two|three|four|five|six|seven|eight|nine))?)(?![\p{L}\d-])`;
const MEASURE = String.raw`(?:\s?(?:g|kg|mg|ml|cl|dl|l|oz|lbs?|grams?|kilos?|kilograms?|lit(?:re|er)s?|cups?|tbsp|tsp|tablespoons?|teaspoons?|pints?|tonnes?|tons?|m|metres?|meters?|gb|mb|tb|hodin\p{L}*|lžic\p{L}*)(?!\p{L}))?`;
// words that ask for no more than that it is there
const THERE = /^(?:have|has|had|be|there|need|needs|take|takes|contain|contains|include|includes|included|hold|holds|offer|offers|keep|keeps|use|uses|require|requires|required|own|owns|feature|features|run|runs|carry|carries|exist|exists|provide|provides|operate|operates|show|shows|shown|list|lists|listed|give|gives|given|mention|mentioned|total|altogether|overall|all|today|now|currently|current|number|count|in|má|mají|mít|je|jsou|celkem|potřebuj\p{L}*|obsahuj\p{L}*)$/iu;
const SUM = /(?<!\p{L})(?:in total|altogether|in all|all told|all together|overall|a total of|total(?: number)? of|celkem|dohromady)(?!\p{L})/iu;
// something was done to them, or they are meant for something
const HAPPENED = String.raw`\s+(?:(?:that|which|who)\s+)?(?:(?:were|was|have been|has been|had been|are being|is being|got|will be|to be|are to be|byly?|byla)\s+(?:\p{L}+ly\s+)?(?!(?:there|here|in|on|at|located|available|found|present|included)(?!\p{L}))\p{L}{3,}|(?:left|died|arrived|joined|broke|failed|retired|opened|closed|escaped|won|lost|fell|burned|burnt|sank|moved|went|came)(?!\p{L}))`;
const MEANT = /(?<!\p{L})(?:reserved?|reserving|set(?:ting)? aside|put aside|ke(?:ep|pt) (?:back|for|aside)|hold back|held back|save|saved|earmarked|allocated|assigned|designated|intended for|dedicated to|out of (?:service|order|use)|under repair|broken|closed off|on loan|rezervov\p{L}*|vyhrazen\p{L}*|odlož\p{L}*)(?!\p{L})/iu;
const MORE = String.raw`(?:extra|additional|further|more|another|spare|other|new|remaining|další\p{L}*|nov[éý]\p{L}*)\s+`, DID = String.raw`(?<!\p{L})(?!(?:seated|based|need|united|limited|need|required|included|listed)(?!\p{L}))(?:\p{L}{2,}ed|bought|got|sold|lost|built|lent|gave|took|sent|won|found|made|brought|koupil\p{L}*|prodal\p{L}*|opravil\p{L}*)\s+(?:(?:up|out|off|down|in|about|around|only|just|another)\s+)?`;
const REF = /\[\d+\]|(?<=\d)[*†‡]|\s*\(\d{4}\)/g;

const values = Object.fromEntries('one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen'.split('|').map((w, i) => [w, i + 1]));
const valueOf = s => { const m = new RegExp(NUM + MEASURE, 'iu').exec(s.replace(REF, '')); if (!m) return ''; const w = m[0].trim().toLowerCase(); return String(values[w] ?? w.replace(/(?<=\d),(?=\d{3})/g, '').replace(/\s/g, '')); };

// the thing that is counted, and every word of the page that stands for it
function thing(ix, part) {
  if (part.kind !== 'number' || !part.count || part.most) return null; const m = /(?<!\p{L})(?:how many|how much|(?:number|amount|quantity) of|kolik)\s+(?:(?:the|different|separate|individual)\s+)*((?:\p{L}[\p{L}'’-]*\s+){0,2}?\p{L}[\p{L}'’-]*)(?=\s+(?:does|do|did|is|are|was|were|can|will|has|have|in|on|at|of|goes?|there|should|must|we|I|you|je|jsou|má|mají|potřebuj\p{L}*|obsahuj\p{L}*)(?!\p{L})|\W*$)/iu.exec(part.text); if (!m) return null;
  const words = m[1].match(WORD) || [], last = part.terms.find(t => t.key === stem(words.at(-1))); if (!last || last.id) return null; const mine = words.slice(0, -1).map(w => part.terms.find(t => t.key === stem(w))).filter(t => t && !t.soft);
  const is = w => { const s = stem(w); return s === last.key || (last.near?.get(s) || 0) >= .8; };
  // the rest of the question may name the place the page is about, and nothing else
  const others = part.terms.filter(t => t !== last && !mine.includes(t) && !t.soft && !t.light && !t.byKind && !THERE.test(t.word)), k = t => part.terms.indexOf(t); return { last, mine, is, others, titled: t => part.inTitle?.[k(t)] >= .7, k };
}
const spots = (s, is) => [...s.matchAll(WORD)].filter(m => is(m[0]));
// is the number in this sentence one of some of them? returns the words that say so
function some(s, x) {
  for (const m of spots(s, x.is)) { const before = s.slice(0, m.index).replace(/^[^]*(?<!\p{L})(?:is|are|was|were|as|je|jsou)\s+(?=(?:\p{L}+\s+){0,2}$)/iu, ''), after = s.slice(m.index + m[0].length);
    if (new RegExp(`${NUM}${MEASURE}\\s+(?:of|from|out of|z|ze)\\s+(?:the|this|these|those|its|our|your|their|my|all)?\\s*(?:\\p{L}+\\s+){0,2}$`, 'iu').test(before) && !(/\sof\s+(?:\p{L}+\s+){0,2}$/iu.test(before) && !/\s(?:of|from|z|ze)\s+(?:the|this|these|those|its|our|your|their|my|all)\s+(?:\p{L}+\s+){0,2}$/iu.test(before) && !MEANT.test(s))) return 'a part';
    const direct = new RegExp(`(${NUM})\\s+(?:\\p{L}[\\p{L}-]*\\s+){0,2}$`, 'iu').exec(before); if (!direct) continue;
    const h = new RegExp('^' + HAPPENED, 'iu').exec(after); if (h && !SUM.test(s)) return `“${h[0].trim()}”`;
    if (new RegExp(`${NUM}\\s+${MORE}(?:\\p{L}+\\s+)?$`, 'iu').test(before)) return 'further ones'; const d = new RegExp(DID + NUM + `\\s+(?:\\p{L}[\\p{L}-]*\\s+){0,2}$`, 'iu').exec(before); if (d && !SUM.test(s)) return `“${d[0].trim().split(/\s+/)[0]}”`; }
  const r = MEANT.exec(s); if (r && !SUM.test(s) && spots(s, x.is).length) return `“${r[0]}”`; return '';
}
// a sentence or a row that says how many there are
const HAS = /(?<!\p{L})(?:there (?:are|is)|has|have|had|contains?|includes?|holds?|offers?|keeps?|uses?|needs?|requires?|owns?|features?|runs?|carr(?:y|ies)|seats?|provides?|operates?|consists? of|comprises?|houses?|counts?|boasts?|with|stands?|serves?|sleeps?|grows?|employs?|má|mají|je|jsou|obsahuje|nabízí|stojí)(?!\p{L})/iu;
const bareRow = (cells, x) => { if (cells?.length !== 2) return ''; const head = cells[0].replace(REF, '').replace(/\([^)]*\)/g, ' '), W = head.match(WORD) || []; return W.length && W.length < 6 && W.some(x.is) && W.every(w => x.is(w) || x.mine.some(t => t.key === stem(w)) || /^(?:number|no|nr|of|total|the|all|count|and|or|počet|celkem)$/i.test(w) || head.includes('/')) && new RegExp(`^\\W*(?:(?:about|approx\\S*|some|total|celkem)\\s+)?${NUM}${MEASURE}\\+?\\W*(?:\\([^)]*\\))?\\W*$`, 'iu').test(cells[1].replace(REF, '')) ? valueOf(cells[1]) : ''; };
function says(ix, b, x) {
  if (b.cells) return bareRow(b.cells, x); const m = /^\W*([^:–|]{3,60}?)\s*[:–]\s*([^:]{1,40})$/u.exec(b.text); if (m) { const v = bareRow([m[1], m[2]], x); if (v) return v; }
  if (b.kind === 'li') { const l = new RegExp(`^\\W*(${NUM}${MEASURE})\\s+(?:of\\s+)?((?:\\p{L}[\\p{L}-]*\\s*){1,3})(?:[,(][^]*)?$`, 'iu').exec(b.text); if (l && x.is((l[2].match(WORD) || []).at(-1) || '')) return valueOf(l[1]); }
  for (const s of sentences(b.text)) { if (/\?\s*$/.test(s) || some(s, x) || /(?<!\p{L})(?:originally|formerly|used to|once|at first|until|původně|dříve|planned|will|would|if|up to|at least|every|each|per)(?!\p{L})/iu.test(s)) continue; for (const m of spots(s, x.is)) { const near = new RegExp(`(${NUM}${MEASURE})\\s+(?:of\\s+)?(?:\\p{L}[\\p{L}-]*\\s+){0,2}$`, 'iu').exec(s.slice(0, m.index)) || new RegExp(`^\\s+(?:about\\s+|up to\\s+)?(${NUM}${MEASURE})`, 'iu').exec(s.slice(m.index + m[0].length)); if (near && (SUM.test(s) || HAS.test(s))) return valueOf(near[1]); } } return '';
}

// "2.4 Lifts" in a table of contents counts chapters. and the heading a row stands under in its table
const numbered = (B, j) => { const b = B[j]; if (b.cells || !/^\W*\d/.test(b.text)) return false; if (/^\W*\d+(?:\.\d+)+\.?\s+\p{L}/u.test(b.text) && !/^\W*\d+\.\d+\s+\p{Ll}/u.test(b.text)) return true; if (b.list === undefined) return false;
  // "1 onion, 2 carrots" are amounts. the whole list counts up, and each number has its dot or a name with a capital after it
  let a = j, z = j; while (B[a - 1]?.list === b.list) a--; while (B[z + 1]?.list === b.list) z++; const N = B.slice(a, z + 1).filter(x => x.kind === 'li').map(x => +(/^\W*(\d+)(?:[.)]\s+|\s+(?=\p{Lu}))\p{L}/u.exec(x.text)?.[1] ?? NaN)); return N.length > 1 && N.every((n, k) => k ? n === N[k - 1] + 1 : n >= 1); };
const over = (B, j) => { for (let k = j; k >= 0 && B[k].table === B[j].table && B[j].table; k--) if (B[k].group) return B[k].text; return ''; };
// what is to be done with an answer to "how many": nothing (null), another place that says it, or a doubt
export function totals(ix, f) {
  const { part } = f, { B } = ix, x = thing(ix, part); if (!x) return null;
  const held = (t, b) => { const h = part.match([b.text, b.label || '', over(B, B.indexOf(b)), ...(b.path || [])].join('\n')); return h[x.k(t)] >= .7; }; if (!x.others.every(t => x.titled(t) || B.some(b => (b.kind === 'h' || b.group || b.kind === 'caption') && part.match(b.text)[x.k(t)] >= .7))) return null;
  const mine = f.ev && f.state !== 'none' ? [...f.ev.lines].filter(([j]) => !f.ev.side?.has(j) && B[j].kind !== 'h').flatMap(([j, l]) => B[j].cells ? [] : sentences(l)).filter(s => spots(s, x.is).length) : [], chapter = !!f.ev && f.state !== 'none' && numbered(B, f.ev.at), partly = chapter ? ['the number of a chapter'] : mine.map(s => some(s, x)), only = chapter || mine.length > 0 && partly.every(Boolean);
  if (f.state === 'full' && !only) return null;
  const L = B.map((b, j) => j).filter(j => { const b = B[j]; return b.kind !== 'h' && !b.hidden && !b.edge && !b.data && !b.by && !numbered(B, j) && (!b.head || b.cells?.length === 2) && b.text.length < 1500 && x.others.every(t => x.titled(t) || held(t, b)); }).map(j => ({ j, v: says(ix, B[j], x) })).filter(c => c.v);
  if (L.length) { const set = new Set(L.map(c => c.v)); return { at: set.size > 1 ? [...new Map(L.map(c => [c.v, c.j])).values()].slice(0, 3) : [L[0].j], doubt: set.size > 1 ? 'the page gives different numbers for them' : '' }; }
  return only ? { doubt: chapter ? 'its number is that of a chapter' : `it tells of some (${partly[0]}), and not how many there are in all` } : null;
}

// ---- there and back. a page that says when the train arrives has not said when it leaves
const WAYS = ['leave leaves left leaving depart departs departed departing departure departures outbound outward odjezd odjíždí odjezdy odlet odlety|arrive arrives arrived arriving arrival arrivals inbound příjezd přijíždí příjezdy přílet přílety', 'load loads loading loaded|unload unloads unloading unloaded', 'send sends sending sent transmit transmits transmitting|receive receives receiving received', 'enter enters entering entry entrance|exit exits exiting', 'open opens opening opened otevírá otevření|close closes closing closed shut shuts zavírá zavření', 'up upward upwards uphill ascent nahoru|down downward downwards downhill descent dolů', 'import imports importing imported|export exports exporting exported', 'borrow borrows borrowing borrowed|lend lends lending lent', 'buy buys buying bought purchase|sell sells selling sold', 'check-in checkin|check-out checkout', 'start starts starting begin begins beginning začíná začátek|end ends ending finish finishes končí konec', 'deposit depositing|withdraw withdrawal withdrawing', 'drop-off|pick-up pickup', 'inside indoors|outside outdoors'].map(g => g.split('|').map(s => new Set(s.split(' '))));
const joinedUp = s => s.toLowerCase().replace(/(?<!\p{L})(check|drop|pick)(?:ed|ing)?[ -](in|out|off|up)(?!\p{L})/giu, '$1-$2').replace(/(?<!\p{L})(check|drop|pick)(?:ed|ing|s)?\s+((?:\p{L}+\s+){1,3})(in|out|off|up)(?!\p{L})/giu, '$1-$3 $2'), tokens = s => joinedUp(s).match(/\p{L}+(?:-\p{L}+)*/gu) || [];
export function ways(ix, f) {
  const { part } = f, { B } = ix, asked = tokens(part.text); if (!f.part.kind && !/(?<!\p{L})(?:which|what|where|when|kde|kdy|kter\p{L}*)(?!\p{L})/iu.test(part.text)) return null;
  for (const g of WAYS) for (const side of [0, 1]) { const want = g[side], other = g[1 - side]; if (!asked.some(w => want.has(w)) || asked.some(w => other.has(w))) continue; if (f.state === 'none' || !f.ev) return null;
    const lines = [...f.ev.lines].filter(([j]) => B[j].kind !== 'h'), text = lines.map(([, l]) => l).join('\n') + '\n' + (B[f.ev.at].label || '') + '\n' + (f.ev.path.at(-1) || ''), W = tokens(text); if (W.some(w => want.has(w)) || !W.some(w => other.has(w))) return null;
    // the other way is told here, and the one that was asked about perhaps elsewhere
    const kin = t => want.has(t.word.toLowerCase()) || /^(?:in|out|off|up|down|go|goes|check|pick|drop)$/i.test(t.word), rest = part.terms.map((t, k) => ({ t, k })).filter(({ t }) => !t.soft && !t.light && !t.byKind && !kin(t)), kind = s => !part.kind || (part.of || [part.kind]).some(k => KINDS[k]?.(s) ?? true);
    const L = B.map((b, j) => j).filter(j => { const b = B[j]; return b.kind !== 'h' && !b.hidden && !b.edge && !b.data && b.text.length < 800 && sentences(b.text).some(s => { const w = tokens(s); return w.some(x => want.has(x)) && !w.some(x => other.has(x)) && !/\?\s*$/.test(s) && kind(s); }); }).map(j => { const h = part.match([B[j].text, ...B[j].path, ix.title].join('\n')); return { j, open: rest.filter(({ k }) => h[k] < .7) }; }).sort((a, b) => a.open.length - b.open.length || a.j - b.j), word = asked.find(w => want.has(w)), said = W.find(w => other.has(w));
    if (L.length && L[0].open.length < Math.max(1, rest.length)) return { at: [L[0].j], doubt: L[0].open.length ? `it does not mention ${L[0].open.map(o => o.t.word).join(', ')}` : '' };
    return { doubt: `it tells of “${said}”, and the question is about “${word}”` }; }
  return null;
}
