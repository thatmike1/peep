// what a question asks for, and of what. "which frame does LK-NET use" asks for a frame, of LK-NET, and a line that says so has both in one statement. a long
// paragraph that has the one at its beginning and the other at its end says nothing of the two together, and a piece of code that uses a thing is no list of
// what there is. "the default of thread_gap" asks for one field of one named setting: that is a cell, or a clause that has the name and the default together
import { sentences } from './lex.js';
import { degree, gives, headsOf, kindOf, termsOf, wordsOf } from './seek.js';
import { isLight } from './doubts.js';
import { another, isGeneral } from './holds.js';
import { neighbour } from './owner.js';
import { leadOf } from './second.js';
import { parted } from './turns.js';
import { line } from './view.js';
import { surroundings } from './context.js';

const r = s => new RegExp(`(?<!\\p{L})(?:${s})(?!\\p{L})`, 'iu');
const flat = t => t.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
const seen = b => b.text && !b.hidden && !b.edge && !b.by;
const holds = (t, bag) => degree(t, w => bag.has(w)) >= .7;
const bagOf = t => new Set(wordsOf(t));
const topOf = ix => [ix.doc?.title || '', ix.B.find(b => b.kind === 'h' && b.level === 1)?.text || ''].join('\n');
const sorted = L => [...new Set(L)].sort((a, b) => a - b);
// what stands over a line, or in front of it, and belongs to every statement in it
const over = (ix, i) => {
  const { B } = ix, b = B[i], lead = leadOf(B, i), heads = b.cells ? B.filter((x, j) => j !== i && x.table === b.table && x.head) : [];
  const intro = b.list && surroundings(B, i).intro;
  return [b.label || '', (b.path || []).at(-1) || '', intro?.text || (lead >= 0 ? B[lead].text : ''), ...heads.map(x => x.text)].join('\n');
};

// ---- the default of a named setting

const DEFAULTS = String.raw`defaults?|defaulted|preset|výchozí\p{L}*|implicitn\p{L}*|přednastaven\p{L}*|standardwert|standardmäßig|voreinstellung|voreingestellt|par défaut|por defecto|predeterminad\p{L}*`, DEFAULT = r(DEFAULTS);
const ASKS_IT = /^\W*(?:what|which|how (?:much|many|big|long|high|large|wide|deep)|jak\p{L}*|co|kolik|kter\p{L}*|wie|was|welche\p{L}*|quel\p{L}*|combien|cuál\p{L}*|cuánt\p{L}*|qué)(?!\p{L})/iu;
// words of such a question that are about the setting and not its name
const ABOUT = r(String.raw`values?|settings?|parameters?|params?|options?|arguments?|args?|flags?|switch(?:es)?|fields?|set|hodnot\p{L}*|nastaven\p{L}*|parametr\p{L}*|voleb|volb\p{L}*|přepínač\p{L}*|argument\p{L}*|wert\p{L}*|einstellung\p{L}*|option\p{L}*|valeur\p{L}*|paramètre\p{L}*|valor\p{L}*|parámetro\p{L}*`);
const AND = /,|(?<!\p{L})(?:and|or|a|i|nebo|und|oder|et|ou|y|o)(?!\p{L})/iu;
const VALUE = /\d|(?<!\p{L})(?:true|false|none|null|nil|yes|no|on|off|empty|unset|auto|ano|ne|vypnut\p{L}*|zapnut\p{L}*|zero|two|three|four|five|six|seven|eight|nine|ten|twelve|twenty|hundred|nula|dv[aě]|tři|čtyři|pět|šest|sedm|osm|devět|deset|zwei|drei|vier|fünf|zehn|deux|trois|quatre|cinq|dix|dos|tres|cuatro|cinco|diez)(?!\p{L})|["“„'`]|=\s*\S/iu;
// a word is a value as well where it stands for one: "the default font is garamond", "in slow mode by default". "the default is set in the options" says none
const ELSEWHERE = String.raw`not|set(?!\s+to)|the same|in|on|for|from|up|different|left|kept|read|taken|chosen|needed|\p{L}{2,}ed|given|shown|found|nastaven\p{L}*|uveden\p{L}*|popsán\p{L}*|v|ve|stejn\p{L}*|angegeben|beschrieben|nicht|indiqué\p{L}*`, IS = 'is|are|je|jsou|ist|sind|est|sont|es|son';
const TOLD = new RegExp(String.raw`(?<!\p{L})(?:${DEFAULTS})(?:\s+[^\s.,;:()]+){0,4}?(?:\s+(?:to|${IS})|\s*[:=])\s+(?!(?:${ELSEWHERE})(?!\p{L}))\S|(?<!\p{L})(?:by default|ve výchozím|standardmäßig|par défaut|por defecto)(?!\p{L})`, 'iu');
const valued = s => VALUE.test(s) || TOLD.test(s);
// "default.vela", "--default-src", "/etc/default/lamp" and "a file called default" are names, and have no default to be asked for
const JOINED = /(?<!\S)(?:(?!default-(?:values?|settings?))\S*[\p{L}\p{N}][-._/\\:]+[\p{L}\p{N}]\S*|[-/._$@#]+\p{L}\S*)/giu, CALLED = new RegExp(String.raw`(?<!\p{L})(?:called|named|jménem|namens)\s+(?:${DEFAULTS})(?!\p{L})|["“„'](?:${DEFAULTS})["”“']`, 'giu');
// "what does the default profile include", "co obsahuje výchozí profil": that is asked of the profile
const OF_ONE = new RegExp(String.raw`(?:(?<!\p{L})(?:do|does|did)\s+(?:(?:the|an?|its|your|my)\s+)?(?:${DEFAULTS})\s+(?!values?|settings?)\p{L}+|^\W*(?:co|k čemu)\s+(?!(?:je|jsou|má|mají)\s)\p{L}+\s+(?:${DEFAULTS}))\s+\p{L}`, 'iu');
export const asksDefault = q => ASKS_IT.test(q) && DEFAULT.test(q.replace(JOINED, ' ').replace(CALLED, ' ')) && !OF_ONE.test(q);
// the names that a cell, a term or the beginning of a line gives a setting: "--thread-gap N, -g" has two
const namesIn = t => t.split(/,\s|\s\/\s|\|/).map(x => {
  const y = x.trim().replace(/[([<{:=].*$/su, '').trim();
  return flat(/^-/.test(y) ? y.split(/\s/)[0] : y);
}).filter(w => w.length && w.length < 5);
const TOKEN = /[\p{L}\p{N}]+(?:[_.-]+[\p{L}\p{N}]+)*/gu;
// "thread_gap_edge" is one word, and no question about thread_gap. "tile size" is the setting tile_size
function namedIn(q) {
  const words = (q.match(TOKEN) || []).map(flat);
  return name => words.some((w, a) => {
    let had = [];
    for (let z = a; z < words.length && had.length < name.length; z++) had = [...had, ...words[z]];
    return had.length === name.length && had.every((x, k) => x === name[k]);
  });
}
// what an entry says: the cells under the head of the default, or the sentences that have the word and a value
function rowOf(ix, i) {
  const b = ix.B[i], h = ix.table.get(b.table), heads = h !== undefined && ix.B[h].cells || [], cols = heads.map((c, k) => k && DEFAULT.test(c) ? k : 0).filter(Boolean);
  return { at: [i], with: h !== undefined ? [h] : [], text: b.text, value: cols.map(k => (b.cells[k] || '').trim()).join(' | '), field: cols.length > 0 };
}
function termOf(ix, i, own) {
  const { B } = ix, b = B[i], at = [i]; if (b.kind === 'dt' && b.dl !== undefined) for (let j = i + 1; B[j]?.dl === b.dl && B[j].kind !== 'dt'; j++) at.push(j);
  const text = at.map(j => B[j].text).join('\n'), said = sentences(text).filter(s => DEFAULT.test(s) && valued(s.slice(b.kind === 'dt' || b.label ? 0 : own.length)));
  return { at, with: [], text, value: said.join(' '), field: said.length > 0 };
}
// every place that names a setting of the question as an entry: the row of a table, a term with what stands under it, a line that begins with it. one list for each
// setting that is asked about: "gap" is a word of thread_gap, and in "thread_gap and rows" are two
function entriesOf(ix, q) {
  const isNamed = namedIn(q), out = [];
  ix.B.forEach((b, i) => {
    if (!seen(b) || b.kind === 'h' || b.kind === 'pre' || b.head || b.group || b.kind === 'dd' && b.dl !== undefined) return;
    const own = b.cells ? b.cells.find(Boolean) || '' : b.kind === 'dt' ? b.text : b.label || /^[^\s:=–(]{2,40}(?=\s*(?:[:=–(]|\s-\s))/u.exec(b.text)?.[0] || '';
    const name = namesIn(own).filter(isNamed).filter(w => !w.every(x => ABOUT.test(x) || DEFAULT.test(x))).sort((x, y) => y.length - x.length)[0];
    if (name) out.push({ name, ...(b.cells ? rowOf(ix, i) : termOf(ix, i, own)) });
  });
  const parts = q.toLowerCase().split(AND).map(namedIn), by = new Map();
  for (const e of out) {
    const k = parts.findIndex(has => has(e.name)), had = by.get(k); if (k < 0) continue;
    if (!had || had[0].name.length < e.name.length) by.set(k, [e]); else if (had[0].name.length === e.name.length) had.push(e);
  }
  return [...by.values()];
}
// { at, lines, sure, doubt } for the row or the entry that gives the default, as one that is shown. null where no entry has that name
export function defaultOf(ix, q) {
  if (!asksDefault(q)) return null; const sets = entriesOf(ix, q); if (sets.length < 2) return sets.length ? oneDefault(ix, q, sets[0], []) : null;
  const L = sets.map((all, k) => oneDefault(ix, q, all, sets.flatMap((x, n) => n === k ? [] : x[0].name)));
  return { at: sorted(L.flatMap(x => x.at)), lines: new Map(L.flatMap(x => [...x.lines]).sort((a, b) => a[0] - b[0])), near: true, sure: L.every(x => x.sure), weak: L.every(x => x.weak), doubt: L.map(x => x.doubt).filter(Boolean).join(', ') };
}
// the same for one setting. `others` are the words of those that are asked about beside it
function oneDefault(ix, q, all, others) {
  const { B } = ix, given = all.filter(e => e.field && !/^[\s|–—-]*$/.test(e.value)), pool = given.length ? given : all, own = pool[0].name;
  // "for drying": what else the question says picks the table, by its heading, its caption or its own words
  const rest = termsOf(ix, q).filter(t => !t.kind && !isLight(t.word) && !ABOUT.test(t.word) && !DEFAULT.test(t.word) && !flat(t.word).every(w => own.includes(w) || others.includes(w)));
  const fits = pool.map(e => { const bag = bagOf([e.text, topOf(ix), ...e.at.flatMap(i => B[i].path || [])].join('\n')); return rest.filter(t => holds(t, bag)); }), most = Math.max(...fits.map(f => f.length));
  const best = pool.filter((e, k) => fits[k].length === most), off = rest.filter(t => !fits.some(f => f.length === most && f.includes(t)));
  // several places with one value are one answer, two values are none
  const same = given.length && new Set(best.map(e => flat(e.value).join(' '))).size < 2, show = best.slice(0, same ? 1 : 3), name = q.match(TOKEN).find(w => own.join() === flat(w).join()) || own.join(' ');
  const doubt = !given.length ? `it gives no default for “${name}”` : show.length > 1 ? `the page gives more than one default for “${name}”` : off.length ? `it does not say this of “${off.map(t => t.word).join(' ')}”` : '';
  return { at: show.flatMap(e => e.at), lines: new Map(sorted(show.flatMap(e => [...e.with, ...e.at])).map(i => [i, line(B[i])])), near: true, sure: !doubt, weak: !given.length, doubt };
}
// a line that says the default of the very thing, in one clause, or in a sentence that goes on about it ("it is 35 by default", "the default is zero")
const GOES_ON = new RegExp(String.raw`^\W*(?:it|this|that|je|ten|ta|to|es|er|sie|il|elle|(?:(?:the|its|der|die|la|le|el)\s+)?(?:${DEFAULTS}))(?!\p{L})`, 'iu'), CLAUSE = /[;()]|,\s+(?=(?:such as|and|but|with|for example|třeba|například|ale|zum beispiel)(?!\p{L}))/iu;
function saysDefault(ix, T, i) {
  const b = ix.B[i], top = over(ix, i), near = bagOf(top), named = T.every(t => holds(t, near));
  if (b.cells) { const bag = bagOf(b.text + '\n' + top); return DEFAULT.test(top + '\n' + b.text) && T.every(t => holds(t, bag)); }
  return named && DEFAULT.test(b.text) || sentences(b.text).some((s, k, S) => {
    const before = GOES_ON.test(s) && k ? S[k - 1] : '';
    return s.split(CLAUSE).some(c => DEFAULT.test(c) && valued(c) && T.every(t => holds(t, bagOf(c + '\n' + before)) || holds(t, near)));
  });
}

// ---- which ones, and whose

// the noun is all up to the verb. in english and its neighbours that is a small word, in czech it is known by its ending
// each question word has the verbs of its own language: "do" is one in english, and "do roku 1990" is none. "která mouka se používala" asks for a flour
const CZECH = String.raw`s[ei]\s+\p{L}+|lze|je|jsou|byl\p{L}*|má|mají|může\p{L}*|můžu|mohou|umí|umějí|nabízí|platí|přijímá\p{L}*|bere\p{L}*|obsahuj\p{L}*|\p{L}+(?:uje|ují|ujete|ujeme|ívá|ívají|ává|ávají)`;
const WHICH = [
  ['which|what', 'can|could|do|does|did|is|are|was|were|will|would|has|have|had|may|might|must|should|shall'], [String.raw`jak[éýáouíých]\p{L}*|kter\p{L}+`, CZECH],
  ['welche[rsnm]?', 'kann|können|gibt|hat|haben|ist|sind|darf|dürfen|unterstützt|verwendet|nutzt'], ['quel(?:le)?s?', 'peut|peuvent|est|sont|utilise|accepte'], ['qué|cuál(?:es)?', 'puede|pueden|es|son|está|están|hay|usa|utiliza'],
].map(([ask, verb]) => new RegExp(String.raw`^\W*(?:(?:and|a|und|et|y)\s+)?(?:(?:in|at|on|with|for|from|by|to|of|v|ve|na|s|se|do|z|ze|od|pro|für|mit|aus|dans|avec|en|con|para)\s+)?(?:${ask})\s+((?!(?:${verb}|if|about|else|happens?|time)(?!\p{L}))\S+(?:\s+(?!(?:${verb})(?!\p{L}))\S+){0,3})\s+(${verb})(?!\p{L})`, 'iu'));
const SORT = r(String.raw`types?|kinds?|sorts?|one|ones|thing|things|way|ways|of|druh\p{L}*|typ\p{L}*|art|arten|sorte\p{L}*|type|tipos?|clases?|de|des|du|del`);
// several things in a row, each of a few words: "cash, Visa and Mastercard". "it was moved, and nobody knew" is no such row
const ITEM = String.raw`(?:[^\s,;:]+\s+){0,3}[^\s,;:]+`, ROW = new RegExp(String.raw`[^\s,;:],\s+(?:${ITEM},\s+)*(?:${ITEM}\s+|(?<=,\s+${ITEM},\s+))(?:and|or|a|nebo|i|und|oder|et|ou|y|o)\s+[^\s,]`, 'iu');
function wanted(ix, q) {
  const said = q.replace(/[?\s]+$/, ''), m = WHICH.map(w => w.exec(said)).find(Boolean); if (!m || kindOf(q)) return null;
  const inNoun = new Set(flat(m[1])), verb = flat(m[2]), T = termsOf(ix, q).filter(t => !t.kind && !verb.includes(t.word.toLowerCase()) && !SORT.test(t.word)), N = T.filter(t => flat(t.word).every(w => inNoun.has(w))); if (!N.length) return null;
  const rest = T.filter(t => !N.includes(t)), text = plain([ix.doc?.title || '', ...ix.B.map(b => b.text)].join('\n')), ids = [...new Set(plain(q).match(/[\p{L}\p{N}]+(?:[-_.][\p{L}\p{N}]+)+/gu) || [])].filter(x => !flat(x).every(w => inNoun.has(w)) && text.includes(x));
  // "5 days", "40 kg" is how much of something the asker has, and no name
  const amount = t => /^\d/.test(t.word) && AMOUNTS.some(k => gives(k, new RegExp(`(?<![\\p{L}\\p{N}])${t.word.replace(/\W/g, '\\$&')}\\s?[^\\s?]*`, 'u').exec(q)?.[0] || ''));
  // the two words that stand in front of one in the question: "colour number" in front of 5
  const flow = flat(said), before = w => new Set(flow.flatMap((x, i) => x === w.toLowerCase() ? flow.slice(Math.max(0, i - 2), i).flatMap(wordsOf) : []));
  // "colour number 5" is a number of the colour. in "which colour is number 5" it is one of the noun itself
  const placed = w => [...before(w)].some(x => !COUNTER.test(x) && !BE.test(x) && !SMALL.test(x) && !isLight(x) && !inNoun.has(x));
  return { noun: m[1].trim(), N, before, placed, rest: rest.filter(t => !isLight(t.word)), ids, names: rest.filter(t => (t.id || t.name) && !amount(t) && !ids.some(x => x.includes(t.word.toLowerCase()))) };
}
const AMOUNTS = ['duration', 'weight', 'length', 'money', 'percent', 'temperature'];
// under the heading "berth 5" stands "it has colour number 7": the 5 of the berth is no 5 of the colour
const besideNoun = (W, text) => text.replace(/(\p{L}+)\s+(\d[\p{L}\p{N}]*)(?![.,]\d)/gu, (all, a, n) => { const bag = bagOf(a); return W.placed(n) && W.N.some(t => holds(t, bag)) ? a : all; });
// a name with a sign in it is that name whole: "LK-NET" is no word about nets
const plain = t => t.toLowerCase().replace(/[‐‑–−]/g, '-');
const isOf = (W, text_) => { const text = W.names.some(t => /\d/.test(t.word)) ? besideNoun(W, text_) : text_, bag = bagOf(text), low = W.ids.length ? plain(text) : ''; return W.ids.every(x => low.includes(x)) && W.names.every(t => holds(t, bag)); };
// "defined by the Orel frame" says which frame, "where it stood on the frame" does not. next to the noun stands a word that picks one, or behind it comes what it is or
// how much ("a deposit of 226 euros").
// of a noun that is a label, a heading or the head of a column, the line under it is one
const SMALL = r(String.raw`the|an?|its?|their|his|her|our|your|this|that|these|those|any|some|each|every|no|not|which|what|other|another|different|various|several|many|more|most|all|both|of|on|in|to|for|with|by|from|at|and|or|as|than|like|into|over|per|via|be|if|na|v|ve|s|se|z|ze|do|od|pro|po|při|k|ke|ku|u|o|a|i|nebo|ani|jako|než|ten|ta|to|tento|tato|toto|těchto|tyto|tohoto|této|jin\p{L}*|každ\p{L}*|svůj|své|svou|jeho|její|jejich|více|různ\p{L}*|několik\p{L}*|der|die|das|den|dem|des|eine?[rsnm]?|und|oder|mit|von|auf|für|le|la|les|une?|du|et|ou|sur|dans|el|los|las|una?|y|en|con|por|para`);
const SAME = r(String.raw`same|stejn\p{L}*|tentýž|totožn\p{L}*|gleiche\p{L}*|dieselbe\p{L}*|même|mism[oa]s?`), BE = /^(?:is|are|was|were|be|include[sd]?|je|jsou|byl\p{L}*|tvoří|zahrnuj\p{L}*|ist|sind|est|sont|es|son)$/iu, TOLD_OF = /^(?:not|\p{L}+(?:ed|en)|shown|found|available|here|there|below|above|popsán\p{L}*|uveden\p{L}*|vysvětlen\p{L}*|níže|zde|beschrieben|erklärt|décrit\p{L}*)$/iu;
const ARTICLE = /^(?:the|an?|its?|their|this|that|these|those|der|die|das|den|dem|des|le|la|les|el|los|las|une?)$/iu, PREP = /^(?:of|on|in|to|for|with|by|from|at|into|over|per|via|about|na|v|ve|z|ze|s|se|do|od|pro|po|při|k|ke|u|o|auf|an|bei|mit|von|sur|dans|de|du|en|con|para)$/iu;
const BENDS = /(?:ý|á|é|í|ým|ém|ého|ému|ou|ých|ými|ní|ovým|ův|ova|ovo|ovu|ově|ových)$/iu, CS = /[ěščřžýáíéůúťďň]/i;
const OF_SUM = /^\s+(?:of|o|ve výši|von|in höhe von|de)\s+(?:about\s+|up to\s+)?\p{Sc}?\d/iu;
// where one clause goes over into another, or into another thing beside the first
const GOES_OVER = r(String.raw`and|or|but|while|whereas|that|which|who|whose|where|beside|behind|near|next to|opposite|ale|nebo|zatímco|kter\p{L}*|vedle|und|oder|aber|während|neben|et|ou|mais|pero|mientras`), COUNTER = /^(?:number|no|nr|č|číslo|nummer|numéro|número)$/iu;
function telling(W, s) {
  if (SAME.test(s)) return true;
  const L = [...s.matchAll(/[\p{L}\p{N}]+(?:[-_.'’][\p{L}\p{N}]+)*/gu)].map(m => ({ w: m[0], at: m.index, end: m.index + m[0].length }));
  const some = (T, w) => { const bag = bagOf(w); return T.some(t => holds(t, bag)); }, own = L.map(x => some(W.N, x.w)), asked = w => some([...W.rest, ...W.names], w) || /^\p{Lu}$/u.test(w) && W.before(w).size > 0;
  // a name, a figure, a word in quotes or in code
  const strong = (x, k) => x && !asked(x.w) && (k > 0 && /^\p{Lu}/u.test(x.w) || /\d|_|\p{Ll}\p{Lu}/u.test(x.w) || /["“„'`]$/u.test(s.slice(0, x.at)));
  // "berth 5 is painted in colour number 5": the 5 of the question stands in its own place, behind the word that is in front of it there, and the one beside the berth is a name.
  // "berth 5 is painted in colour number 7" has it only once, and in "berth 5 is free and locker 2 has colour number 5" it is said of something else
  const apart = t => /[,;]/.test(t) || GOES_OVER.test(t) || CS.test(s) && /(?<!\p{L})[ai](?!\p{L})/u.test(t);
  const twice = (x, k) => asked(x.w) && /^\p{Lu}|\d/u.test(x.w) && L.some((y, n) => n > 0 && n !== k && y.w === x.w && wordsOf(L[n - 1].w).some(w => W.before(x.w).has(w)) && !apart(s.slice(Math.min(x.end, y.end), Math.max(x.at, y.at))));
  const names = (x, k) => x && (strong(x, k) || twice(x, k)), picks = (x, k) => !SMALL.test(x.w) && !isLight(x.w) && (names(x, k) || !asked(x.w) && (!CS.test(s) || BENDS.test(x.w)) && x.w.length > 2 && !BE.test(x.w));
  return L.some((x, k) => {
    if (!own[k] || own[k + 1]) return false; let a = k; while (own[a - 1]) a--;
    // "berth number 5", "berth no. 5"
    const count = COUNTER.test(L[k + 1]?.w || '') && /^\d/.test(L[k + 2]?.w || ''), at = k + (count ? 2 : 1), before = L[a - 1], next = L[at], after = s.slice(x.end), gap = next ? s.slice(L[at - 1].end, next.at).replace(count ? /^\./ : '', '') : '';
    if (before && /^\s*$/.test(s.slice(before.end, L[a].at)) && picks(before, a - 1)) return true;
    if (next && /^\s*$/.test(gap) && asked(next.w) && /^\p{Lu}$|\d/u.test(next.w) && W.placed(next.w) && !twice(next, at)) return false;
    if (next && /^\s*$/.test(gap) && names(next, at) || /[:=]/.test(gap) || OF_SUM.test(after)) return true;
    // "where it stood on the frame was close to the others" tells of the place
    let f = a - 1; while (L[f] && ARTICLE.test(L[f].w)) f--; if (L[f] && PREP.test(L[f].w)) return false; if (ROW.test(after)) return true;
    const be = L.slice(k + 1, k + 4).findIndex(y => BE.test(y.w)), what = be < 0 ? undefined : L.slice(k + 2 + be).find(y => !SMALL.test(y.w)); return !!what && !TOLD_OF.test(what.w);
  });
}
// one statement has the noun, and the name it is asked of stands there or over it
function together(ix, W, i) {
  const { B } = ix, b = B[i]; if (!seen(b) || b.kind === 'h' || b.kind === 'pre' || b.head) return false;
  const near = over(ix, i), wide = [near, ...(b.path || []), ix.doc?.title || ''].join('\n'), has = t => { const bag = bagOf(t); return W.N.every(x => holds(x, bag)); }, labelled = has(near);
  // under "clay" stands "the vela bowl is made of red clay. the tern bowl comes from another town": the second sentence says nothing of clay
  const S = b.cells ? [b.text] : sentences(b.text), itself = S.filter(has);
  return (itself.length ? itself : S).some(s => (itself.length || labelled || has(`${s}\n${near}`)) && isOf(W, `${s}\n${wide}`) && (labelled || b.cells || telling(W, s)));
}
// "we accept cash, visa and mastercard" needs no "payment method": it has the rest of the question and a row of things. where it has a word of the noun, that has to
// say which one as well: "fixing and folding in one go" is no row of fixing methods
function enumerates(ix, W, i) {
  const b = ix.B[i]; if (!seen(b) || b.kind === 'h' || b.kind === 'pre' || !W.rest.length && !W.names.length && !W.ids.length && (b.path || []).length < 2) return false;
  return sentences(b.text).some(s => { const own = `${s}\n${b.label || ''}`, bag = bagOf(own); return ROW.test(s) && W.rest.every(t => holds(t, bag)) && isOf(W, own) && (!W.N.some(t => holds(t, bag)) || telling(W, s)); });
}
// of a piece of code only the last place that has a word of the noun, with the call around it. what is imported says nothing
const BRINGS_IN = /^\s*(?:import|from|use|using|require|include|#include)(?!\p{L})/u;
function sample(W, text) {
  const L = text.split('\n'), z = L.findLastIndex(l => { const bag = bagOf(l.replace(/[_.]/g, ' ')); return !BRINGS_IN.test(l) && W.N.some(t => holds(t, bag)); }); if (z < 0) return '';
  let a = z; while (a > 0 && z - a < 9 && /^\s/.test(L[a])) a--;
  return `${a ? '…\n' : ''}${L.slice(a, z + 1).join('\n')}${z < L.length - 1 ? '\n…' : ''}`;
}
// beside the lines that say which: one that says it of somebody else, or one of another part of the page that has the noun and the name and does not say which
const nouned = (ix, W, i) => sentences(ix.B[i].text).some(s => { const bag = bagOf(s); return W.N.every(t => holds(t, bag)); });
function stray(ix, W, right, i) {
  const { B } = ix; if (!W.names.length && !W.ids.length || !nouned(ix, W, i)) return false;
  return !isOf(W, [B[i].text, over(ix, i), ...(B[i].path || [])].join('\n')) || !right.some(j => B[j].under === B[i].under);
}
// the same for a line that is to be marked as an answer beside those that were given
export function beside(ix, q, given, i) {
  const W = !asksDefault(q) && wanted(ix, q); return !W || !given.some(j => together(ix, W, j)) || together(ix, W, i) || enumerates(ix, W, i) || !stray(ix, W, given, i);
}
// what speaks against the lines that a sure reply gives for an answer: { why }, or { at } with the lines that do say it, in its place. null where nothing does
export function unheld(ix, q, given, shown) {
  const { B } = ix, L = given.filter(i => B[i] && B[i].kind !== 'h'); if (!L.length) return null; if (asksDefault(q)) return noDefault(ix, q, L);
  const W = wanted(ix, q); if (!W || L.length > 8) return null; if (!W.N.some(t => t.n)) return numbered(ix, W, L); const right = L.filter(i => together(ix, W, i) || enumerates(ix, W, i));
  if (right.length) { const fit = L.filter(i => right.includes(i) || !stray(ix, W, right, i)); return fit.length < L.length ? { why: '', at: fit, sure: true } : null; }
  const better = shown.filter(i => together(ix, W, i)), all = better.length ? better : B.map((b, i) => i).filter(i => together(ix, W, i)), close = all.filter(i => isOf(W, B[i].text)), any = close.length ? close : all;
  return any.length && any.length < 9 ? instead(ix, W, any) : nearest(ix, W, L, shown);
}
// a page that has no berth at all, and "locker 5 is painted in colour number 5": things that go by a number are told apart by their noun, and this is another one
function numbered(ix, W, L) {
  if (!W.names.some(t => /\d/.test(t.word) && W.placed(t.word))) return null;
  const of = L.map(i => ix.B[i].cells ? null : sentences(ix.B[i].text).filter(s => isOf(W, s)).map(s => /^\W*(?:the\s+)?(\p{L}+\s+(?:(?:number|no\.?|číslo|č\.|nr\.?)\s+)?\d+)(?=\s|:)/iu.exec(s)?.[1])).flat();
  return of.length && of.every(Boolean) ? { why: `it tells that of “${of[0].toLowerCase()}”` } : null;
}
function noDefault(ix, q, L) {
  const d = defaultOf(ix, q); if (d) return L.every(i => d.at.includes(i)) ? null : { ...d, why: d.doubt };
  const T = termsOf(ix, q).filter(t => !t.kind && !isLight(t.word) && !ABOUT.test(t.word) && !DEFAULT.test(t.word)), ids = T.filter(t => t.id), key = ids.length ? ids : T.slice(0, 1);
  return !key.length || L.some(i => saysDefault(ix, key, i)) ? null : { why: `it gives no default for “${key.map(t => t.word).join(' ')}”` };
}
// other lines do say which. it is sure where the rest of the question is met as well, there or over it, and the lines are one place
function instead(ix, W, any) {
  const { B } = ix, bag = bagOf([topOf(ix), ...any.flatMap(i => [B[i].text, over(ix, i), ...(B[i].path || [])])].join('\n')), off = W.rest.filter(t => !holds(t, bag)).map(t => t.word);
  return { why: off.length ? `it does not say this of “${off.join(' ')}”` : 'it is close to the question and may not settle it', at: any, sure: !off.length && new Set(any.map(i => B[i].under)).size === 1 };
}
// the nearest there is: a line that names them and does not say which, and of what was shown the lines that have a word of the noun, of code the call that uses it
function nearest(ix, W, L, shown) {
  // the caption can name what was asked for ("which branch?") without
  // saying which one. keep the matching cell with its own column in view.
  const rows = L.filter(i => {
    const b = ix.B[i];
    if (!b.cells || b.hidden || b.unseen || b.edge && !b.main || b.head || b.group || b.by || b.data || !W.rest.length) return false;
    const { heads, caption, part } = surroundings(ix.B, i);
    if (!heads?.length || ![caption, part].some(s => s && W.N.every(t => holds(t, bagOf(s.text))))) return false;
    return b.cells.some((value, k) => {
      if (!k || !value || !heads.some(h => h.cells[k])) return false;
      const bag = bagOf(b.cells[0] + ' ' + value), cell = bagOf(value);
      return W.rest.every(t => holds(t, bag)) && W.rest.some(t => holds(t, cell)) && isOf(W, value);
    });
  });
  if (rows.length === 1) return { at: rows, sure: false, why: 'check the matching cell against its column heading' };
  const { B } = ix, named = B.map((b, i) => i).filter(i => seen(B[i]) && !/^(?:h|pre)$/.test(B[i].kind) && nouned(ix, W, i)).slice(0, 2);
  const print = i => B[i].kind === 'pre' ? sample(W, B[i].text) : named.includes(i) || W.N.some(t => holds(t, ix.bag(i))) ? line(B[i]) : '';
  const lines = new Map(sorted([...shown, ...named]).map(i => [i, print(i)]).filter(([, t]) => t)), main = named.length ? named : L.filter(i => lines.has(i));
  return { why: `it does not say which “${W.noun}”`, at: main.length ? main : [...lines.keys()].slice(0, 2), lines, sure: false, sought: W.N.map(t => t.word) };
}

// the words of a condition in the question that only the lines `gone` have, and none of those that are left: "in winter", "after 1961". without them a reply is not the
// answer to all of it
export function lostWith(ix, q, gone, left) {
  const bag = L => bagOf(L.flatMap(i => [ix.B[i].text, ix.B[i].label || '', ...(ix.B[i].path || [])]).join('\n')), there = bag(gone), here = bag(left), conds = parted(q).map(x => flat(x.cond));
  return termsOf(ix, q).filter(t => !t.kind && !isLight(t.word) && conds.some(c => flat(t.word).every(w => c.includes(w))) && holds(t, there) && !holds(t, here)).map(t => t.word);
}

// ---- whose line it is

// "in Eastbrook", and the line stands under "for homes in Westbrook": a name of the question that neither the line nor anything over it has, while the heading over it
// has another name in its place. and "is the chart room open", where the line says it of the rope shop, which has a part of its own (owner.js).
// { i, whose } for each line that is said of the other one
export function ofOthers(ix, q, given) {
  const { B } = ix, page = bagOf(topOf(ix)), asked = bagOf(q), names = termsOf(ix, q).filter(t => t.name && !t.kind && t.n && !holds(t, page)), out = [];
  // a name that is not the first word, which has its capital anyway
  const other = h => [...h.matchAll(/(?<=[\p{L}\p{N}]\s)\p{Lu}\p{L}{2,}/gu)].some(m => !asked.has(wordsOf(m[0])[0]));
  for (const i of given) {
    const b = B[i]; if (!b || b.kind === 'h') continue; const own = bagOf([b.text, over(ix, i), ...(b.path || [])].join('\n'));
    const head = names.length && names.every(t => !holds(t, own)) && [headsOf(ix, i).at(-1) || '', b.label || ''].find(other), whose = head ? head.trim() : neighbour(ix, q, i); if (whose) out.push({ i, whose });
  }
  return out;
}

// ---- what "it" is

// "how long is the boat trip, and what does it cost": the second part names nothing, and asks of what the rest of the question names. a price, a length or a weight that
// the page gives of another thing is not the one that was asked for. the name of that thing, or ''
const OWNED = new Set(['money', 'duration', 'length', 'weight', 'bytes']), LABEL = /^\W*([^.:!?]{2,60}):\s/;
// the words that ask for the value name no thing
const VALUED = r(String.raw`costs?|pric\p{L}*|fees?|charg\p{L}*|pay|paid|long|lasts?|takes?|weigh\p{L}*|heavy|stoj\p{L}*|stál\p{L}*|cen\p{L}*|trv\p{L}*|dlouh\p{L}*|váž\p{L}*|kostet?n?|preis\p{L}*|dauer\p{L}*|lange?|wieg\p{L}*|schwer|coût\p{L}*|prix|dure\p{L}*|pès\p{L}*|cuest\p{L}*|precio\p{L}*|dura\p{L}*|pesa\p{L}*`);
const IT = r('it|its|they|them|their|these|those|er|es|sie|ihn|ihre?|il|elle|ils|elles|jeho|její|jejich'), HOW = /^\W*(?:(?:and|a|und|et|y)\s+)?(?:how|kolik|jak|wie|combien|cuánt\p{L}*)(?!\p{L})/iu;
export function ofElse(ix, q, part, given) {
  const { B } = ix, kind = kindOf(part), named = t => termsOf(ix, t).filter(x => !x.kind && !isLight(x.word) && !VALUED.test(x.word)), own = named(part), T = named(q); if (!OWNED.has(kind) || T.length <= own.length || !IT.test(part) && (own.length || !HOW.test(part))) return '';
  const has = (w, L) => { const bag = bagOf(w); return L.some(t => holds(t, bag)); }, top = bagOf(topOf(ix)), known = w => has(w, T) || wordsOf(w).some(x => top.has(x)), first = CS.test(q);
  const of = given.filter(i => B[i]?.text && B[i].kind !== 'h' && !B[i].head).flatMap(i => {
    const b = B[i], over = [...(b.path || []), ...B.filter(x => b.table && x.of === (b.root || b.table)).map(x => x.text)].join('\n'), name = b.cells ? b.cells.find(Boolean) || '' : b.label || LABEL.exec(b.text)?.[1] || '';
    // a row "students" or "with a guide" is one of the prices of the thing that stands over it. where nothing does, a row is about what it names
    if (name) return [has(`${over}\n${topOf(ix)}`, T) ? '' : another([`${name} is`], 0, known, first)];
    return sentences(b.text).flatMap((s, k, S) => gives(kind, s) ? [has((b.path || []).slice(1).join('\n'), T) ? '' : another(S, k, known, first)] : []);
  });
  return of.length && of.every(Boolean) ? of[0] : '';
}

// ---- how long it is

// "how long is the ferry ride", on a page that has its name on top. a length of time in a line is not always that of the ride: "come 10 minutes before the ride" says when to
// be there, and "the knot class lasts 3 hours" is said of the class. "how long does delivery take" is not asked here: that is told of parcels, orders and couriers as well.
// what speaks against the lines, or ''
const LASTS = r(String.raw`how long (?:is|are|was|were)|how long (?:does|do|did|will)\s.*\s(?:last|run|go on)|jak dlouho (?:trvá|trvají|trval\p{L}*|bude trvat)|wie lange (?:dauern?|dauert|dauerte)|combien de temps (?:dure|durent)|cuánto (?:dura|duran)`);
const ASIDE = String.raw`before|prior to|ahead|early|earlier|in advance|after|later|předem|před|po|vorher|vor|früher|nach|später|avant|après|plus tard|antes|después|más tarde`, WHEN = r(`${ASIDE}|until|till|arriv\\p{L}*|wait|period|deadline|notice|limit|warranty|valid`);
const OFFSET = new RegExp(String.raw`(?<!(?:lasts?|takes?|runs?(?:\s+for)?|trvá|trvají|dauert|dauern|dure|dura|within|up to|no later than|maximum(?: of)?)\s+(?:\p{L}+\s+)?)(?<![\p{L}\p{N}])(?:\d[\d.,]*|an?|half an)\s*\p{L}+\s+(?:${ASIDE})(?!\p{L})`, 'giu');
export function otherTime(ix, q, part, given) {
  const { B } = ix; if (!LASTS.test(part) || WHEN.test(part)) return ''; const T = termsOf(ix, q).filter(t => !t.kind && !isLight(t.word) && !VALUED.test(t.word)), known = w => { const bag = bagOf(w); return T.some(t => holds(t, bag)); }; if (!T.length) return '';
  const why = given.filter(i => B[i]?.text && B[i].kind !== 'h' && !B[i].head).flatMap(i => {
    const b = B[i], over = bagOf([b.label || '', ...(b.path || []).slice(1)].join('\n')); if (b.cells || b.label || gives('length', b.text)) return [''];
    return sentences(b.text).flatMap((s, k, S) => {
      if (!gives('duration', s)) return []; if (!gives('duration', s.replace(OFFSET, ' '))) return ['it tells how long before or after, and not how long it is'];
      // one word with "the" goes back to what the page is about: "the class lasts an hour" under Pottery course
      const of = T.some(t => holds(t, over)) ? '' : another(S, k, known, CS.test(q)), names = of.split(' ').filter(w => w && !isGeneral(w)); return [names.length > 1 && !isGeneral(of.split(' ').at(-1)) ? `it tells that of “${of}”` : ''];
    });
  });
  return why.length && why.every(Boolean) ? why[0] : '';
}
