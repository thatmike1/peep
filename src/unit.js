// the evidence unit: a statement together with everything the page says that changes what it means. it is built from the page
// alone, without looking at the question, so every way of printing an answer can share it. a unit knows its statement, where it
// stands, and what belongs to it: a line that announces it, a correction, a condition, an exception, a footnote.
import { sentences, WORD } from './lex.js';

// a sentence that cannot be read without the one before it
export const LEANS = /^\W*(?:it|its|this|that|these|those|they|them|their|he|she|we|such|otherwise|if (?:this|so|not|it|they|you do)|in (?:this|that|such|these) cases?|then|here|for (?:this|that)|(?:default|maximum|minimum)(?:s|ed)?(?= (?:is|are|to|value)\b|:)|the (?:latter|former|same|above|reasons?|causes?|aim|purpose|result|default|maximum|minimum|limit|value|price|cost|fee|exceptions?|rest|others?|remaining|total)(?! (?:limit|size|of the|for the|weight|price|\p{L}+ (?:limit|size)))|also|to (?:this|do (?:this|so|that))|doing (?:so|this|that)|both|neither|either way|however|but|except|excluding|unless|only|although|though|yet|instead|provided|as long as|subject to|not (?:valid|applicable|available|included|for|on|in|during)|excludes?|applies|does not|toto|tato|tento|tyto|tím|tím to|to|ten|ta|v tom|však|ale|avšak|pouze|jen|kromě|s výjimkou|neplatí|jinak|pokud)(?![\p{L}])/iu;
// it narrows, conditions, forbids or takes back
const TURNS = /(?<!\p{L})(?:not|no|never|cannot|only|except|exception|excluding|excludes?|excluded|unless|until|must|required?|requires|have to|has to|need(?:s|ed)?|provided|as long as|subject to|limited|limit|does not apply|don['’]t|doesn['’]t|isn['’]t|aren['’]t|can['’]t|won['’]t|valid|void|if|when|during|before|after|within|at least|at most|instead|however|otherwise|removed|replaced|changed|ended|expired|cancelled|closed|charged?|fee|extra|longer|ne\p{L}+|není|pouze|jen|kromě|výjimk\p{L}*|musí|nutné|pokud|do|od)(?!\p{L})/iu;
// "correction:", "this is no longer true"
export const TAKES_BACK = /^\W*(?:corrections?|errat(?:um|a)|update|updated|edit(?:ed)?|retraction|oprava|aktualizace)\b\s*(?:\([^)]*\)|\d[\d./-]*)?\s*[:–—-]|(?<!\p{L})(?:(?:is|are|was|were|be) (?:no longer|not|un)\s?(?:true|valid|correct|accurate|current|the case|up to date)|no longer (?:true|valid|applies|apply|correct|holds|the case)|(?:is|are|was|were) (?:false|wrong|incorrect|outdated|obsolete|a (?:myth|misconception|mistake)|untrue)|(?:již|už) neplatí|není pravda|je nepravd\p{L}*)(?!\p{L})/iu;
// it says something about the text that follows
const AHEAD = /(?<!\p{L})(?:following|next|below|as follows|here(?:'s| is| are)|následující\p{L}*|níže)(?!\p{L})/iu;
const DENIES = /(?<!\p{L})(?:false|untrue|incorrect|wrong|not true|myths?|misconceptions?|outdated|obsolete|no longer|not valid|rumou?rs?|never|must not|do not|don['’]t|not allowed|prohibited|forbidden|nepravd\p{L}*|neplatí|mýt\p{L}*|zakázáno)(?!\p{L})/iu;
// a heading for what does not fit the rule above it
const APART = /^\W*(?:the )?(?:important |some |other |known )?(?:exceptions?|exclusions?|restrictions?|limitations?|conditions?|caveats?|requirements|corrections?|errat(?:a|um)|important(?: notes?)?|please note|notes?|warnings?|fine print|small print|terms(?: and conditions)?|výjimk[ay]|omezení|podmínky|upozornění|opravy?|pozor)(?:\s+(?:to|and|&|a)\s+[\p{L} ]{3,30})?\W*$/iu;
// "this permission does not apply during ...", a few lines further down
const POINTS = /^\W*(?:this|these|those|such|the (?:above|same)|tat[oy]|tento|tyto|toto)\s+\p{L}{3,}/iu;
const MARK = /(?:(?<=[\p{L}\p{N}).,%€$£”"’'])|^)(\*{1,4}|[†‡§¹²³⁴⁵⁶⁷⁸⁹]+)(?=$|[\s|.,;:)])/gu;
const CITES = /^\W*↑|\b(?:doi|isbn|retrieved|archived from|et al|pp?\.\s?\d|vol\.|dostupné|cit\. \d)\b/i;

const fragment = b => b.kind !== 'pre' && b.text.length < 90 && !/[.!?…:]["”’')\]]*$/.test(b.text);
const plain = b => b && b.kind !== 'h' && b.kind !== 'tr' && b.kind !== 'pre';
// may what stands in block j be read together with block i, the one before it?
export function joined(B, i, j) {
  const a = B[i], b = B[j]; if (!a || !b || a.under !== b.under && b.under !== a.at || b.kind === 'h') return false;
  if (a.table && a.table === b.table) return false;
  if (/:\W*$/.test(a.text) || a.kind === 'dt' || a.kind === 'summary' || a.asks) return true;
  if (b.kind === 'pre' && !b.prose || a.kind === 'pre' && !a.prose) return true;
  if (LEANS.test(b.text)) return true;
  // pieces of one card: a name, a price, a few words. items of one list stand each for themselves
  if (a.list && a.list === b.list) return false;
  return fragment(a) || fragment(b);
}

// everything that has to be read with block i. each entry: { at, how }
export function belongings(B, i) {
  const b = B[i], found = new Map(), add = (at, how) => { if (at !== i && !found.has(at)) found.set(at, how); };
  if (!b || b.kind === 'h') return []; const same = j => B[j] && B[j].under === b.under && B[j].kind !== 'h', len = () => [...found.keys()].reduce((n, j) => n + B[j].text.length, 0);
  // where the run of blocks this one is part of begins and ends: a list or a table is announced and qualified as a whole
  let a = i, z = i; const group = b.table ? 'table' : b.list ? 'list' : ''; if (group) { while (same(a - 1) && B[a - 1][group] === b[group]) a--; while (same(z + 1) && B[z + 1][group] === b[group]) z++; }
  // before it: "the following claim is false."
  const p = B[a - 1]; if (same(a - 1) && plain(p) && (/:\W*$/.test(p.text) || (AHEAD.test(p.text) && DENIES.test(p.text)))) { const s = sentences(p.text).at(-1); if (/:\W*$/.test(p.text) || AHEAD.test(s)) add(a - 1, DENIES.test(s) ? 'denied' : 'announced'); }
  // right after it, as far as one leans on the other
  let last = z; for (let j = z + 1; same(j) && plain(B[j]) && !B[j].asks && j <= z + 4; j++) {
    const first = sentences(B[j].text)[0] || '', back = TAKES_BACK.test(B[j].text);
    if (j === last + 1 && (back || (LEANS.test(first) && TURNS.test(B[j].text)) || (/^\W*(?:notes?|important|warning|caution|exceptions?|pozn\p{L}*|upozornění|výjimk\p{L}*)\b\W/iu.test(first) && TURNS.test(B[j].text)))) { add(j, back ? 'corrected' : 'qualified'); last = j; continue; }
    // a few lines further on: it has to point back and turn the meaning
    if (POINTS.test(first) && TURNS.test(first) && first.length < 300) add(j, back ? 'corrected' : 'qualified');
  }
  // the next section, when it is only about what does not fit this one
  const h = b.under >= 0 ? B[b.under] : null; let n = z + 1; while (B[n] && B[n].kind !== 'h' && B[n].under === b.under) n++;
  const next = B[n]; if (next?.kind === 'h' && APART.test(next.text) && (!h || next.level >= h.level || !APART.test(h.text)) && n - z < 14) { add(n, 'heading'); for (let j = n + 1, left = 1200; B[j] && B[j].under === n; j++) { if (left < 0) break; if (B[j].kind === 'pre' && !B[j].prose) continue; left -= B[j].text.length; add(j, 'qualified'); } }
  // "free*": the note under the same mark, or the one the mark links to
  const own = [b.text, ...(b.table ? B.filter(x => x.table === b.table && x.head).map(x => x.text) : [])].join('\n');
  for (const m of own.matchAll(MARK)) { const mark = m[1]; for (let j = z + 1; j < B.length && j < z + 400; j++) if (B[j].kind !== 'h' && B[j].text.startsWith(mark) && !/^[*†‡§¹²³⁴-⁹]/u.test(B[j].text.slice(mark.length)) && B[j].text.length < 900) { add(j, 'footnote'); break; } }
  for (const id of b.notes || []) { const j = B.findIndex(x => x.ids?.includes(id)); if (j >= 0 && !CITES.test(B[j].text) && B[j].text.length < 900) add(j, 'footnote'); }
  // what belongs to it may itself be taken back
  for (const j of [...found.keys()]) if (found.get(j) === 'qualified' && same(j + 1) && plain(B[j + 1]) && TAKES_BACK.test(B[j + 1].text)) add(j + 1, 'corrected');
  return [...found].map(([at, how]) => ({ at, how })).sort((x, y) => x.at - y.at);
}
// the first word that a sentence is about, past articles and small words
const SMALL = /^(?:the|a|an|this|that|these|those|its?|their|your|our|my|his|her|in|on|at|for|with|by|from|of|to|as|and|or|but|if|when|while|once|after|before|during|since|until|each|every|all|any|both|some|most|many|no|not|only|there|you|we|they|i|he|she|it|please|v|ve|na|za|pro|po|při|od|do|z|ze|s|se|k|o|u|a|i|je|jsou)$/iu;
export const subject = s => (s.replace(/^[-•*\s]+/, '').match(WORD) || []).find(w => !SMALL.test(w)) || '';
