// reads the question: its parts, the words that carry each part, and what kind of answer would settle it.
import { WORD, stem, NEG } from './lex.js';

const STOP = new Set(('a an the of to in on at by for from with and or not no is are was were be been being do does did done has have had will would can could should may might must it its this that these those there their theirs they them he him his she her we our us you your i my me as if than then so but about into over under between during when where which what who whom whose why how many much any some one all more less per get gets got give gives use used using means there cannot can\'t don\'t doesn\'t isn\'t won\'t am also just only ever still really please tell exactly mean ' +
  'CS je jsou byl byla bylo být bude budou a i o v ve na se si s z ze do za po pro při od k ke co kdo jak kde kdy proč kolik jaký jaká jaké který která které to ta ten tím').split(' '));
const CS = new Set([...STOP].slice([...STOP].indexOf('CS'))); STOP.delete('CS');
// words that frame a question more than they narrow it
const LIGHT = new Set('má mají měl mít leží nachází value měří need require include contain offer provide have make take want go see know let work happen happens possible different exact thing way kind type sort many much part name call list there say talk mention describe explain already hit tell requirement belong consist state long big old high fast far large each per every'.split(' ').map(stem));
// a page gives its normal figure without saying so
const USUAL = new Set('adult grown typical typically average usual usually normal normally general generally standard current currently actual actually regular ordinary single own'.split(' ').map(stem));
const SELF = new Set('page site website article document text here post'.split(' ').map(stem));
// a word that only says what sort of thing the name beside it is: "the -uuu flag", "the splice method"
const SORT = new Set('plan tier edition filter flag option method function parameter argument class command table crate package library module field property attribute event header endpoint app application extension tool program project plugin setting variable key element component hook'.split(' ').map(stem));
const MEASURE = new Set('number amount total count maximum minimum size limit max min default'.split(' ').map(stem));
export const isId = w => /^-|[_./]|\p{Ll}\p{Lu}|\p{L}\p{N}|\p{Lu}{2,}/u.test(w);

// attribute words and the kind of answer they ask for
const ATTR = [
  ['money', 'price|cost|fee|charge|pricing|rate|salary|cena|poplatek'], ['weight', 'weight|mass|hmotnost|váha'], ['bytes', 'storage|bandwidth|traffic|disk|memory|ram'],
  ['length', 'height|altitude|elevation|length|width|depth|distance|diameter|výška|délka|šířka'], ['duration', 'duration|lifespan|lifetime|timeout|retention|uptime'],
  ['percent', 'percentage|percent|share'], ['temperature', 'temperature|teplota'], ['version', 'version|verze'], ['license', 'license|licence|licensing'],
  ['date', 'date|year|deadline|birthday|datum'], ['colour', 'colour|color|colours|colors|barva'], ['phone', 'phone|telephone|telefon'], ['email', 'email|e-mail'],
  ['number', 'number|limit|quota|maximum|minimum|size|amount|count|score|total|age|port|capacity|population|speed|discount|počet|limit'],
];
const attrKind = w => { const l = w.toLowerCase().replace(/s$/, ''); for (const [k, words] of ATTR) if (words.split('|').includes(l) || words.split('|').includes(w.toLowerCase())) return k; return null; };
const QW = 'what|which|who|whom|whose|when|where|why|how|does|do|did|is|are|was|were|can|could|will|should|has|have|jak|jaký|jaká|jaké|kolik|kdy|kde|co|kdo|proč|který|která|které';

function kindOf(q) {
  // "which header tells the client how long to wait" asks for a header, not for a duration
  const inner = /^\s*(?:(?:at|in|for|about|to|by|from|and|also)\s+)*(?:what|which|who|whose|where|why|does|do|is|are|can|will)\b/i.test(q), m = s => (!inner || !/^\\b\(?how|\bhow/.test(s)) && new RegExp(s, 'iu').test(q);
  const phone = /\bphone(?: number)?\b/i.test(q) && /number|call/i.test(q); if (phone) return { kind: 'phone', strict: true };
  if (/\be-?mail address\b/i.test(q)) return { kind: 'email', strict: true };
  if (m('\\b(how (much|heavy)\\b.*\\bweigh|kolik\\b.*\\bváž|how heavy)')) return { kind: 'weight', strict: true };
  if (m('\\bhow much\\b.*\\b(costs?|pay|charged?|price)\\b|\\bhow (?:much|expensive) (?:is|are|does it|would|will)\\b(?!.*\\b(?:included|allowed|used)\\b)|\\bkolik\\b.*(?:stoj|stát)')) return { kind: 'money', strict: true };
  if (/\bwhat time\b|\bv kolik\b/i.test(q)) return { kind: 'time', strict: true, attr: 'tim' };
  if (m('\\bkolik (?:to |tato |ten |ta )?měří(?!\\p{L})|\\bhow (tall|high|wide|deep|far)\\b|\\bjak (vysok|dlouh|širok|hlubok)')) return { kind: 'length', strict: true };
  if (m('\\bhow (?:many|much) (?:\\w+ )?(?:time|seconds|minutes|hours|days|weeks|months|years)\\b(?! .*\\btimes\\b)|\\bjak dlouho\\b')) return { kind: 'duration', strict: true };
  if (/\bhow long (?:can|may|should|must)\b.*\bbe\b/i.test(q)) return { kind: 'length', strict: true };
  if (m('\\bhow long\\b')) return m('\\bhow long (?:is|are) (?:the|a|an|its)?\\s*[\\w -]+\\??$') && !m('\\b(kept|stored|valid|open|retained|saved|held|cached|supported|available|trial|period|wait|delay|warranty|session|timeout|flight|trip|movie|film|video|song|course|process)\\b') ? { kind: 'either', of: ['length', 'duration', 'number'], strict: true } : { kind: 'duration', strict: true };
  if (m('\\bhow old\\b')) return { kind: 'either', of: ['duration', 'date'], strict: true };
  if (m('\\bhow often\\b|\\bjak často\\b')) return { kind: 'either', of: ['often', 'duration'], strict: true };
  if (m('\\bhow (many|much|big|large|small|fast)\\b|\\bkolik\\b|\\bjak (velk|rychl)')) return { kind: 'number', strict: true, most: /\b(?:can|may|allowed|maximum|limit|at most|max)\b|může|lze/i.test(q), prefer: /\bhow (?:big|large|small)\b|\bjak velk/i.test(q) ? ['bytes', 'length', 'weight'] : null, count: /\bhow (?:many|much)\b|\bkolik\b/i.test(q) };
  if (/^\s*(?:since |until |from )?(when|kdy)\b/i.test(q)) return { kind: 'date', strict: false };
  // the noun asked for: "what is the storage limit", "which rust version", "at what altitude"
  if (/\b(?:which|what) country\b|\bcountry of origin\b|v (?:které|jaké) zemi/iu.test(q)) return { kind: 'country', strict: true, attr: 'country' };
  const np = /\b(?:what|which|jaká|jaký|jaké|která|který|které)(?:'s)?\s+(?:(?:is|are|was|were|will|does|je|jsou|byla|byl)\s+)?(?:(?:the|a|an|its|their|your|my|be)\s+)*((?:[\p{L}\p{N}.+-]+\s*){1,5})/iu.exec(q);
  if (np) for (const w of np[1].match(WORD) || []) {
    if (/^(of|for|in|on|to|from|does|do|is|are|was|were|will|can|should|did|if|when|with|at|by|must)$/i.test(w)) break;
    if (!attrKind(w)) continue;
    // "storage limit" is a limit measured in storage, "maximum price" is still money; "discount" may be a figure or a word
    if (/\brate limit/i.test(np[1])) return { kind: 'number', strict: true, attr: 'limit' };
    const next = np[1].match(WORD), last = next.filter(x => attrKind(x)).at(-1), k = next.map(attrKind).find(x => x && x !== 'number') || 'number';
    if (k === 'length' && /length|délka/i.test(np[1])) return { kind: 'either', of: ['length', 'bytes', 'duration', 'number'], strict: true, attr: 'length' };
    return { kind: k, count: k === 'number' && /\b(?:number|amount|total) of\b/i.test(q), most: /\b(?:maximum|limit|max)\b/i.test(q), strict: !/^(rate|share|discount|date|year)$/i.test(w), attr: stem(last || w) };
  }
  return { kind: null };
}

function wordsOf(q, inherited = []) {
  const terms = [], seen = new Set(), first = q.trimStart();
  const quant = [...q.matchAll(/(?<![\w.])(\d[\d.,]*)\s?([kmgt]i?b|bytes?|ms|kg|lbs?|km|cm|mm|%|hz|w|v)\b/gi)].map(m => m[0]);
  // two words that make one verb
  const said = new Map(); q = q.replace(/\b(turn|switch|shut|opt)(\s+(?:\p{L}+\s+){0,2}?)(off|out)\b/giu, (m, a, mid) => (said.set('disable', a + ' off'), 'disable' + mid)).replace(/\b(turn|switch)(\s+(?:\p{L}+\s+){0,2}?)on\b/giu, (m, a, mid) => (said.set('enable', a + ' on'), 'enable' + mid)).replace(/\bget rid of\b/gi, 'remove').replace(/\bset(?:ting)? up\b/gi, 'install').replace(/\blook(?:ing)? up\b/gi, 'find').replace(/\bsign(?:ing)? up\b/gi, 'register').replace(/\blog(?:ging)? ?in\b/gi, 'login');
  // nargs="?": the name and the exact value it is given
  const lits = [...q.matchAll(/=\s*["'“‘`]?([^\s"'”’`?!.,;:]+|[?*+]|\.\.\.)["'”’`]?(?=[\s?.,;)]|$)/g), ...q.matchAll(/(?<=\s)["'“‘`]([^\p{L}\p{N}\s"'”’`]{1,4})["'”’`]/gu)].map(m => m[1]); q = q.replace(/=\s*["'“‘`]?(?:[^\s"'”’`?!.,;:]+|[?*+]|\.\.\.)["'”’`]?/g, ' ');
  for (const x of lits) if (!seen.has(x.toLowerCase())) { seen.add(x.toLowerCase()); terms.push({ word: x, key: x.toLowerCase(), lit: true, w: 1.1 }); }
  let rest = q; for (const x of quant) { rest = rest.replace(x, ' '); const k = x.toLowerCase().replace(/\s/g, ''); terms.push({ word: x, key: k, qty: true, name: true, w: 1 }); seen.add(k); }
  for (const raw of rest.split(/\s+/)) {
    const w = raw.replace(/^["'“‘(`]+|["'”’)`?!.,;:]+$/g, '').replace(/\(\)$/, '').replace(/['’]s$/, '');
    if (!w) continue;
    if (isId(w)) { const k = w.toLowerCase(); if (!seen.has(k)) { seen.add(k); terms.push({ word: w, key: k, id: true, strict: !/^\p{Lu}[\p{Lu}\p{N}]*s?$/u.test(w), w: 1 }); } continue; }
    for (const p of w.match(WORD) || []) {
      const l = p.toLowerCase(), k = stem(p), name = /^\p{Lu}/u.test(p) && !first.startsWith(raw), num = /^\d/.test(p); if ((STOP.has(l) && !(name && CS.has(l))) || (l.length < 2 && !/\d/.test(l)) || seen.has(k)) continue;
      seen.add(k);
      terms.push({ word: said.get(l) || p, key: k, w: SELF.has(k) ? .1 : USUAL.has(k) ? .2 : LIGHT.has(k) && !name ? .3 : 1, soft: SELF.has(k) || USUAL.has(k), usual: USUAL.has(k), light: LIGHT.has(k) && !name, name: name || num, num });
    }
  }
  terms.forEach((t, i) => { if (SORT.has(t.key) && ([terms[i - 1], terms[i + 1]].some(x => x && (x.id && x.strict || x.name && !x.num && !x.qty)) || (i > 0 && new RegExp(`\\bthe ${terms[i - 1].word.replace(/[^\p{L}\p{N}]/gu, '.')} ${t.word}\\b`, 'iu').test(q)))) { t.w = .2; t.soft = true; t.sort = true; } });
  // "my dog's photo": whose it is matters less than what it is
  const whose = /\b(?:my|your|our|můj|moje)\s+([\p{L}]+)['’]s\b/iu.exec(q)?.[1]; if (whose) for (const t of terms) if (t.key === stem(whose)) { t.w = .25; t.light = true; }
  // "group or family": either will do
  for (const x of q.matchAll(/([\p{L}-]+)\s+(?:or|nebo)\s+([\p{L}-]+)/giu)) { const [a, b] = [stem(x[1]), stem(x[2])].map(k => terms.find(t => t.key === k)); if (a && b) { a.or = b.key; b.or = a.key; } }
  for (const t of inherited) if (!seen.has(t.key)) terms.push({ ...t, w: t.w * .4, soft: true, topic: true });
  return terms;
}

function part(q, inherited) {
  const k = kindOf(q), terms = wordsOf(q, inherited), attrs = new Set();
  // the words right after "how many" or "what" are what gets counted or named
  const m = /\b(?:how many|how much|what|which|kolik|jaká|jaký|jaké|která|který|které)\s+(?:(?:is|are|was|were|will)\s+)?(?:(?:the|a|an|be|its)\s+)*((?:[\p{L}\p{N}_-]+\s*){1,4})/iu.exec(q);
  for (const w of (m?.[1] || '').match(WORD) || []) { if (/^(of|for|in|on|to|from|does|do|is|are|was|were|will|can|should|did|if|when|with|at|by|a|an|the)$/i.test(w)) break; attrs.add(stem(w)); }
  for (const t of terms) t.want = attrs.has(t.key) || t.key === k.attr;
  // "the maximum number of bitcoins" asks about bitcoins
  if (/\b(?:number|amount|total|count|maximum|minimum|size)\s+of\s+(?:the\s+)?([\p{L}-]+)/iu.test(q)) { const x = stem(RegExp.$1); for (const t of terms) if (t.key === x) t.want = true; }
  if (terms.some(t => t.want && !MEASURE.has(t.key))) for (const t of terms) if (MEASURE.has(t.key)) t.want = false;
  // the last word before the end or a preposition, after a helper verb, is the verb: "is it released under"
  const vb = /\b(?:is|are|was|were|be|been|does|do|did|can|could|will|would|should|has|have)\b.*?\b([\p{L}]+)(?=\s+(?:under|in|on|at|from|for|by|with|to|per|before|after|during|if|when)\b|[?.]?$)/iu.exec(q)?.[1];
  if (vb) for (const t of terms) if (t.word === vb && !t.want && !t.name && !t.id) t.verb = true;
  // the measure a "how ..." question is about counts as asked for even when it is only implied
  const idea = { weight: 'weight', length: /m(?:ě|e)ř/i.test(q) ? 'výška' : /\b(high|tall)\b/i.test(q) ? 'height' : 'length' }[k.kind];
  if (idea && !terms.some(t => t.key === stem(idea) || (k.kind === 'weight' && /^weigh/.test(t.key)))) terms.push({ word: idea, key: stem(idea), w: .45, soft: true, implied: true, want: !attrs.size });
  const verb = { weight: /^weigh|váž/, length: /^měř/, either: /^(often|old)$/, version: /^version|^verz/, money: /^(cost|pric|fee|charg|pay|pai|rat|stát|stoj|cen)/, duration: /^(long|last|tak|durat|kept|keep|retent)$/, license: /^licen[cs]/, colour: /^colou?r/, country: /^country/, date: /^(dat|when|year)/, percent: /^percent/ }[k.kind];
  if (verb) for (const t of terms) if (verb.test(t.key)) t.byKind = true;
  // "20 GB of storage" states the storage limit without the word limit
  if (/^(?:number|bytes|money|length|duration)$/.test(k.kind) && terms.some(t => !t.soft && !MEASURE.has(t.key))) for (const t of terms) if (/^(?:limit|siz|amount|numb|capacit|total|quota)$/.test(t.key)) t.byKind = true;
  const flow = (q.match(WORD) || []).map(stem), own = new Set(terms.filter(t => !t.topic && !t.implied).map(t => t.key)), pairs = []; for (let i = 0; i < flow.length - 1; i++) if (own.has(flow[i]) && own.has(flow[i + 1])) pairs.push([flow[i], flow[i + 1]]);
  return { text: q.trim(), terms, pairs, paid: k.kind === 'money' && /\b(?:paid|premium|not free)\b/i.test(q), ...k, neg: NEG.test(q), does: /^\s*(?:what|co)\b.*\b(?:do|does|mean|stand for|dělá|znamená)\b/iu.test(q) && !k.kind, named: /\bnames? of\b|\b(?:called|named)\b|^\s*(?:who|kdo)\b|jmenuje/i.test(q), how: /^\s*(?:how (?:do|can|to|should)\b|jak\b)/i.test(q) || /\bhow (?:do|can|should) (?:i|you|we)\b/i.test(q), yesno: /^\s*(?:does|do|is|are|can|could|will|has|have|did|was|were|je|jsou|lze|může)\b/i.test(q), lists: /^\s*(?:which|what|list|name|jaké|které)\s+(?:are\s+)?(?:all\s+)?(?:the\s+)?(?!(?:does|is|was|has|happens)\b)(?:[\p{L}\p{N}-]+\s+){0,2}?(?!(?:does|is|was|has|status)\b)[\p{L}\p{N}-]+(?:[^s]s|ies)\b(?!\s+(?:does|is|has|was))/iu.test(q), define: /^\s*(?:what|who|co|kdo)(?:'s| is| are| je| jsou)\b/i.test(q) && !k.kind };
}

// "between a and b", "a vs b": both sides have to be described, naming them is not enough
function sides(q) {
  const m = /\b(?:difference|differences|distinction|rozdíl)\b.*?\b(?:between|mezi)\s+(.+?)\s+(?:and|a)\s+(.+?)(?=\s+(?:with|when|for|in|on|if|under|regarding|during|at)\b|[?.]?$)/i.exec(q)
    || /(?:^|\b(?:compare|is|are|does|do|how does|how do|how is|how are|what is|between)\s+)([\w.\-() ]+?)\s+(?:vs\.?|versus|compared (?:to|with)|differ(?:ent)? from|(?:better|faster|slower|cheaper|larger|smaller|safer) than)\s+(.+?)(?=\s+(?:with|when|for|in|on|if|under|at)\b|[?.]?$)/i.exec(q)
    || /\bhow (?:do|are)\s+(.+?)\s+and\s+(.+?)\s+(?:differ|different|compare)\b/i.exec(q) || /\bcompare\s+(.+?)\s+(?:and|with|to)\s+(.+?)[?.]?$/i.exec(q);
  // "what is the density compared to water" asks for one thing, not for two descriptions
  if (!m || (/^\s*(?:what|which|how (?:much|many|big|long|high|fast))\b/i.test(q) && /compared (?:to|with)| than /i.test(m[0]))) return null;
  const clean = s => s.replace(/^(?:(?:how|what|does|do|is|are|the|a|an)\s+)+/i, '').replace(/[?.]+$/, '').trim(), a = clean(m[1]), b = clean(m[2]);
  return a && b && a.split(' ').length < 6 && b.split(' ').length < 7 ? { a, b, rest: q.replace(m[0], ' ').replace(/\b(?:differences?|distinction|between|compared?|differ|different|rozdíl)\b/gi, ' ') } : null;
}

const mainly = ts => ts.filter(t => (t.name || t.id) && !t.soft);
export function parseQuestion(question) {
  const q = question.replace(/\s+/g, ' ').trim(), parts = [];
  const pieces = q.split(new RegExp(`(?:\\s*[;?]\\s+(?:and\\s+)?|,?\\s+(?:and|plus|und|a)\\s+(?:also\\s+)?)(?=(?:at |in |for |from |to |under )?(?:${QW})\\b)`, 'iu')).filter(x => WORD.test(x) && (WORD.lastIndex = 0, true));
  let topic = [];
  for (const piece of pieces) {
    const s = sides(piece);
    if (s) {
      const extra = wordsOf('x ' + s.rest + ' ' + (/\s(?:of|in|on|for|from)\s+(?:the\s+)?(\p{Lu}[\p{L}\p{N}]*)\W*$/u.exec(s.b)?.[1] || '')).filter(t => !t.soft && !t.light && t.key !== 'x');
      s.b = s.b.replace(/\s(?:of|in|on|for|from)\s+(?:the\s+)?\p{Lu}[\p{L}\p{N}]*\W*$/u, '');
      // "new and make": a side that is one everyday word is meant as exactly that word
      const whole = x => { const l = wordsOf('x ' + x).filter(t => t.key !== 'x' && !t.light); return l.length || !/^[\p{L}\p{N}]+$/u.test(x) ? l : [{ word: x, key: x.toLowerCase(), id: true, strict: true, w: 1 }]; };
      const [a, b] = [whole(s.a), whole(s.b)], only = (x, y) => { const r = x.filter(t => !y.some(u => u.key === t.key)); return r.length ? r : x; };
      for (const [me, other, name] of [[a, b, s.a], [b, a, s.b]]) parts.push({ text: 'what ' + name + ' does', side: only(me, other).map(t => ({ ...t, word: t.word })), other: only(other, me), terms: [...me.map(t => ({ ...t, want: true })), ...extra.map(t => ({ ...t, w: .35, soft: true, about: t.name || t.id }))], kind: null, sideName: name });
      continue;
    }
    // "what are the price and storage limit of pro": two things to find, asked in one breath
    const co = /^((?:at |in |for )?(?:what|which|jaká|jaké)(?:\s+(?:is|are|was|were))?\s+(?:the\s+|its\s+)?)([\p{L}\p{N} .+-]+?)(?:,?\s+and\s+(?:the\s+|its\s+)?)([\p{L}\p{N} .+-]+?)(\s+(?:of|for|in|on|does|do|is|are|was|were|will|can|has|have|requirements?|needed|required)\b.*)?[?.]?$/iu.exec(piece);
    const heads = co && [co[2], co[3]], shared = co?.[4] || '';
    if (co && heads.every(h => h.split(' ').length <= 4) && (heads.some(h => h.split(' ').some(attrKind)) || /\b(?:are|were)\b/.test(co[1] + shared))) {
      const lead = co[1].trim() + ' ';
      for (const h of heads) parts.push(part(lead + h + shared, topic));
    } else {
      const both = /^(how (?:much|heavy|tall|long).*?)\b(weigh|cost)\s+and\s+(?:how (?:much|tall|long)\s+)?(weigh|cost)\b(.*)$/i.exec(piece);
      if (both) for (const v of [both[2], both[3]]) parts.push(part(both[1] + v + both[4], topic)); else parts.push(part(piece, topic));
    }
    const all = parts.flatMap(p => p.side || p.terms); topic = mainly(all); if (!topic.length) topic = all.filter(t => !t.soft && !t.light && !t.byKind).slice(0, 3);
  }
  // a part that is nothing but filler ("and why") leans on the words of the part before it
  parts.forEach((p, i) => { if (i && !p.terms.some(t => !t.soft)) p.terms = parts[i - 1].terms.map(t => ({ ...t, want: false })); });
  return parts.filter(p => p.terms.length).length ? parts.filter(p => p.terms.length) : [part(q, [])];
}
