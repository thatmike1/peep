// reads the question: its parts, the words that carry each part, and what kind of answer would settle it.
import { plainly, loosen } from './frame.js';
import { request, roles, clause, isVerb } from './core.js';
import { TONGUES, tongueOf, elided, kindIn } from './tongues.js';
import { WORD, stem, NEG, IRREGULAR, closed, unitOf, MOST, LEAST, costIn } from './lex.js';

const STOP = new Set(('a an the mine yours ours theirs hers of to in on at by for from with and or not no is are was were be been being do does did done has have had will would can could should may might must it its this that these those there their theirs they them he him his she her we our us you your i my me as if than then so but about into until till since whether within across among both either over under between during when where which what who whom whose why how many much any some one all more less per get gets got give gives given besides too use used using means there cannot can\'t don\'t doesn\'t isn\'t won\'t am also just only itself himself herself themselves ever still really please tell exactly mean nobody nothing something anything everything someone anyone everyone somebody anybody everybody somewhere anywhere able would\'ve i\'ve i\'m i\'ll i\'d we\'ve we\'re we\'ll we\'d you\'ve you\'re you\'ll you\'d they\'ve they\'re they\'ll they\'d it\'s it\'ll that\'s there\'s he\'s she\'s what\'s who\'s let\'s haven\'t hasn\'t hadn\'t wasn\'t weren\'t wouldn\'t couldn\'t shouldn\'t didn\'t aren\'t ain\'t cos gonna wanna gotta because while whilst though although however therefore maybe perhaps ' +
  'CS je jsou byl byla bylo být bude budou a i o v ve na se si s z ze do za po pro při od k ke co kdo jak kde kdy proč kolik kolika ji jí jej ho mu jim jich něm ní se si už dostal dostala dostalo dostaly jaký jaká jaké jakou jakém jakého jakých jakým který která které kterou kterém kterého kterých kterým to ta ten tím něj němu nim nimi nyní teď já ty my vy on ona ono oni mě mi mně tě ti tobě nás nám námi vás vám vámi jemu jeho její jejich svůj svou své svého můj moje mou mého tvůj náš naše naši našeho váš vaše vaši když pokud jestli zda že aby kdyby kdybych kdybychom kdybyste protože proto tak také taky tady tam tu zde sem potom pak nakonec vůbec třeba asi nějak nějaký nějaká nějaké něco někdo někde někdy budeme budete budu budou muset musíme musíte můžu mohu můžeme můžete mohou můžou mohl mohla mohli mohlo mohly nemohl nemohla nemohli chci chceme chcete chtěl chtěla chtěli bych bychom byste jsme jste jsi jde jdou jeden jedna jedno jednu jednoho celkem vlastně zrovna už ještě jen jenom prosím dá dát').split(' '));
const CS = new Set([...STOP].slice([...STOP].indexOf('CS'))); STOP.delete('CS');
// words that frame a question more than they narrow it
const LIGHT = new Set('má mají měl mít leží nachází patří value měří need require include contain offer provide have make take want go see know let work happen happens possible different exact thing way kind type sort many much part name call list there say talk mention describe explain already hit tell requirement belong consist state long big old high fast far large each per every inside after before upon up along without extra once suggest recommend advise handle base supposed problem vysoký vysokou vysoká vysoké'.split(' ').map(stem));
// a page gives its normal figure without saying so
const USUAL = new Set('adult grown typical typically average usual usually normal normally general generally standard entire whole overall current currently actual actually regular ordinary single own'.split(' ').map(stem));
const SELF = new Set('page site website article document text here post'.split(' ').map(stem));
// words that say where on the page the answer stands, "in the infobox", "does the table give": they help to find it, and a page
// need not call its own table a table
const PLACE = 'infobox|sidebar|tables?|charts?|lists?|checklists?|panels?|box|boxes|page|article|section|chapter|document|documentation|docs|guide|manual|site|website|form|example|sample|text|introduction|summary|overview|quick facts|faqs?|tabulk\\p{L}*|infobox\\p{L}*|strán\\p{L}*|článe?k\\p{L}*|seznam\\p{L}*';
// what the page does with the answer, not what the answer is
const REPORT = 'give|given|gives|list|listed|lists|show|shown|shows|state|stated|states|mention|mentioned|mentions|specify|specified|specifies|name|named|identify|identifies|indicate|indicated|indicates|display|displayed|provide|provided|say|says|report|reported|describe|described|document|documented|recommend|recommended|uvádí|uvedeno|uveden[aáéoý]?|udává|píše|zobrazuje';
const YIELD = 'return|returns|give|output|yield|produce|print|evaluate|result';
// "ineligible" says "not eligible", and a page may say either
const UN = /^(?:un|in|im|ir|il|non-?)(?=(?:eligible|available|supported|able|compatible|valid|possible|accessible|refundable|permitted|allowed|authori[sz]ed|limited|necessary|safe|stable|reachable|usable)$)/i;
const flagLike = w => /^--?\p{L}/u.test(w);
// a word that only says what sort of thing the name beside it is: "the -uuu flag", "the splice method"
const SORT = new Set('plan tier edition filter flag option method function parameter argument class command table crate package library module field property attribute event header endpoint app application extension tool program project plugin setting variable key element component hook'.split(' ').map(stem));
const MEASURE = new Set('number amount total count maximum minimum size limit max min default'.split(' ').map(stem));
export const isId = w => /^-|[_./]|\p{Ll}\p{Lu}|\p{L}\p{N}|\p{Lu}{2,}/u.test(w);

// attribute words and the kind of answer they ask for
const ATTR = [
  ['money', 'price|cost|fee|charge|pricing|rate|salary|fare|toll|rent|tuition|surcharge|postage|deposit|cena|poplatek|jízdné|vstupné|nájemné|kauce'], ['weight', 'weight|mass|hmotnost|váha'], ['bytes', 'storage|bandwidth|traffic|disk|memory|ram'],
  ['length', 'dimensions|rozměry|height|altitude|elevation|length|width|depth|distance|diameter|výška|délka|šířka'], ['duration', 'duration|lifespan|lifetime|timeout|retention|period|interval|timeframe|timespan'],
  ['percent', 'percentage|percent|share'], ['temperature', 'temperature|teplota'], ['version', 'version|verze'], ['license', 'license|licence|licensing'],
  ['date', 'date|year|month|deadline|birthday|datum|rok|roce|měsíc'], ['colour', 'colour|color|colours|colors|barva'], ['phone', 'phone|telephone|telefon'], ['email', 'email|e-mail'],
  ['number', 'multiplier|factor|coefficient|number|limit|quota|maximum|minimum|size|amount|count|score|total|age|port|capacity|population|speed|discount|počet|limit'],
];
const attrKind = w => { const l = w.toLowerCase().replace(/s$/, ''); for (const [k, words] of ATTR) if (words.split('|').includes(l) || words.split('|').includes(w.toLowerCase())) return k; return null; };
const QW = 'what|which|who|whom|whose|when|where|why|how|does|do|did|is|are|was|were|can|could|will|should|has|have|jak|jak(?:ý|á|é|ou)\\p{L}*|kter(?:ý|á|é|ou)\\p{L}*|kolik|kdy|kde|co|kdo|proč|jak(?:ý|á|é|ou)\\p{L}*|kter(?:ý|á|é|ou)\\p{L}*';

let tongue = '';
const SAY_YES = { de: /^\W*(?:ist|sind|hat|haben|kann|können|darf|dürfen|muss|müssen|gibt|gilt|wird|werden)(?!\p{L})/iu, fr: /^\W*(?:est-ce|y a-t-il|peut-on|faut-il|puis-je|dois-je|avez-vous)(?!\p{L})|^(?!\W*(?:quand|où|qui|qu|combien|comment|pourquoi|à|jusqu|depuis))[^?]*\p{L}-(?:t-)?(?:il|elle|ils|elles|on|vous)(?!\p{L})/iu, es: /^\W*(?:es|son|está|están|hay|se puede|puedo|tengo|tiene|debo|abre|cierra)(?!\p{L})/iu };
const DAY_ASKED = /(?<!\p{L})(?:welche[nmrs]?\s+(?:wochen)?tag|quels?\s+jours?|qu[eé]\s+d[ií]as?)/iu;
function kindOf(q) {
  if (tongue) return kindIn(tongue, q);
  if (/^\s*(?:where|kde|kam)\b.*\u2060\W*$/iu.test(q)) return { kind: 'place', strict: true }; if (/^\s*(?:how|jak)\b.*\u2060\W*$/iu.test(q)) return { kind: 'manner', strict: true };
  if (/^\s*(?:and |a )?(?:why|proč)\b|\b(?:what is the |what was the |for what )reasons?\b/iu.test(q)) return { kind: 'reason', strict: true };
  // "which header tells the client how long to wait" asks for a header, not for a duration
  const inner = /^\s*(?:(?:at|in|for|about|to|by|from|and|also)\s+)*(?:what|which|who|whose|where|why|does|do|is|are|can|will)\b/i.test(q), m = s => (!inner || !/^\\b\(?how|\bhow/.test(s)) && new RegExp(s, 'iu').test(q);
  // "do i need a phone number" does not ask for one
  const yes = /^\s*(?:do|does|did|is|are|was|were|can|could|must|should|will|has|have|je|jsou|lze|musím|můžu)\s/iu.test(q); if (yes) return { kind: null };
  // "the cost in FLOPs" is no price
  const work = costIn(q); if (work) return { kind: work, strict: true, attr: 'cost' };
  const phone = (/\bphone(?: number)?\b/i.test(q) && /number|call/i.test(q)) || /^\s*(?:what|which) number (?:do|does|should|can|must) \p{L}+ (?:call|ring|dial|phone)(?!\p{L})|telefonní číslo|jaký je telefon|na jak(?:ém|é) (?:telefonu|čísl[eo])/iu.test(q); if (phone) return { kind: 'phone', strict: true };
  // "the refund deadline", "the return window"
  { const m_ = /^\W*(?:what|which|when)(?:['’]s| is| are)?\s+(?:the |your |their )?(?:\p{L}+\s+){1,2}?(deadline|cut-?off|time limit|window|period)(?=\W*$|\s+(?:for|to|on|of|after|when|if)(?!\p{L}))/iu.exec(q); if (m_ && /(?<!\p{L})(?:refund|return|cancel\p{L}*|reimburs\p{L}*|complaint|appeal|withdrawal|exchange)(?!\p{L})/iu.test(m_[0])) return { kind: 'either', of: ['date', 'duration', 'time'], strict: true, attr: stem(m_[1].split(/\s/).at(-1)) }; }
  // "the cutoff for a refund" is told as a day, an hour or a stretch of time
  { const m_ = /(?<!\p{L})(cut-?offs?|time limits?|time windows?)(?=\W*$|\s+(?:for|to|on|of|after|when|if|is)(?!\p{L}))/iu.exec(q); if (m_) return { kind: 'either', of: ['date', 'duration', 'time'], strict: true, attr: stem(m_[1].split(/\s/).at(-1)) }; }
  if (/\be-?mail address\b/i.test(q)) return { kind: 'email', strict: true };
  if (m('\\b(how (much|heavy)\\b.*\\bweigh|kolik\\b.*\\bváž|how heavy)')) return { kind: 'weight', strict: true };
  if (m('\\bhow much\\b.*\\b(costs?|pay|charged?|price)\\b|\\bhow (?:much|expensive) (?:is|are|does it|would|will)\\b(?!.*\\b(?:included|allowed|used)\\b)|\\bkolik\\b.*(?:stoj|stát|stál|(?<!\\p{L})(?:za)?plat(?:í|ím|íme|it)(?!\\p{L}))')) return { kind: 'money', strict: true };
  if (/\bhow much\b.*\b(?:sell|sold|go|went|fetch|auctioned)\b(?:\s+(?:at auction|for))?\W*$/i.test(q)) return { kind: 'money', strict: true };
  if (/^\s*(?:on |by |until |since )?(?:what|which) (?:week ?)?days?\b(?! (?:hours|rate|ticket|pass|trips?|price))/i.test(q) && !/\bopen\b/i.test(q)) return { kind: 'date', strict: true, attr: 'day' };
  if (/\b(?:opening|business|office|visiting|working|service|check-in|trading) (?:hours|times?)\b|\bwhat hours\b|\bod kolika\b|\bdo kolika\b|otevírací dob|^\s*(?:when|what days?)\b.*\bopen\b|(?<!\p{L})kdy\b.*otev(?:ř|ír)/iu.test(q)) return { kind: 'either', of: ['time', 'date'], strict: true, attr: 'hour' };
  if (/(?<!\p{L})(?:order|basket|cart|purchase) (?:value|amount|total|sum)(?!\p{L})/iu.test(q) && /^\s*(?:\p{L}+\s+)?(?:what|which)(?!\p{L})/iu.test(q)) return { kind: 'money', strict: true };
  if (/\bwhat time\b|\bv kolik\b/i.test(q)) return { kind: 'time', strict: true, attr: 'tim' };
  if (/\bhow much (?:extra|more) (?:is|does|do|would|will|did)\b(?!.*\b(?:memory|space|time|storage|weight|data|traffic)\b)/i.test(q)) return { kind: 'money', strict: true };
  // "jak vysokou zálohu": how much, not how tall
  if (/(?<!\p{L})jak vysok(?:ou|ý|á|é|ého)\s+(?!(?:je|jsou|byl\p{L}?|bude)(?!\p{L}))\p{L}{4,}/iu.test(q)) return { kind: 'number', strict: true };
  // a deposit is as high as the sum it comes to
  if (/(?<!\p{L})(?:how high|jak vysok\p{L}*)\s+(?:is|are|was|were|je|jsou|byl\p{L}?|bude)\s+(?:(?:the|a|an|your|vratná|vratný)\s+)*(?:\p{L}+\s+)?(?:deposits?|fees?|fines?|rents?|tax(?:es)?|prices?|costs?|fares?|charges?|penalt(?:y|ies)|salar(?:y|ies)|wages?|kauce|záloha|poplat\p{L}*|pokut\p{L}*|cen[ay]|nájem\p{L}*|daň|mzda|plat|vstupné|jízdné)(?!\p{L})/iu.test(q)) return { kind: 'money', strict: true };
  if (/\bhow (?:far|long) (?:ahead|in advance|beforehand)\b/i.test(q)) return { kind: 'duration', strict: true };
  if (m('\\bkolik (?:to |tato |ten |ta )?měří(?!\\p{L})|\\bhow (tall|high|wide|deep|far)\\b|\\bjak (vysok|dlouh(?!o)|širok|hlubok)')) return { kind: 'length', strict: true };
  if (m('\\bhow (?:many|much) (?:\\w+ )?(?:time|seconds|minutes|hours|days|weeks|months|years)\\b(?! .*\\btimes\\b)|\\bjak dlouho\\b')) return { kind: 'duration', strict: true };
  if (/\bhow long (?:can|may|should|must)\b(?! (?:i|you|we|they|he|she|someone|a person|people)\b).*\bbe\b/i.test(q)) return { kind: 'length', strict: true };
  // how long something is still supported, sold or valid is told by its last day as often as by a number of years
  if (/\bhow long\b.*(?<!\p{L})(?:supported|maintained|updated|valid|available|on sale|in force|on show|open for|last(?:s|ing)? for|run(?:s|ning)? for|patched|receive\p{L}* .*(?:updates|fixes))(?!\p{L})/iu.test(q)) return { kind: 'either', of: ['duration', 'date'], strict: true };
  if (m('\\bhow long\\b')) return m('\\bhow long (?:is|are) (?:the|a|an|its)?\\s*[\\w -]+\\??$') && !m('\\b(kept|stored|valid|open|retained|saved|held|cached|supported|available|trial|period|wait|delay|warranty|session|timeout|flight|trip|movie|film|video|song|course|process)\\b') ? { kind: 'either', of: ['length', 'duration', 'number'], strict: true } : { kind: 'duration', strict: true };
  if (/^\s*(?:and |so )?(?:what|which)(?:'s| is| are| was| would be)? (?:\S+ ){0,4}?(?:price|cost|fee|fare|rent|subscription)s? (?:per|for (?:a|one|each|every)|a|an|each|every) (?:hour|day|night|week|month|year|seat|user|person|unit)\b/i.test(q)) return { kind: 'money', strict: true };
  // "how old may Fern be": things that carry a version are as old as that
  if (/^\W*[Hh]ow (?:old|new|recent|early|late) (?:can|may|must|should|does|do|has|have)\s+(?:(?:my|the|our)\s+)?(?!I\s)\p{Lu}.*\sbe(?:\s+(?:at\s+(?:most|least)|to|for|in|with)(?!\p{L}).*)?\W*$/u.test(q)) return { kind: 'either', of: ['age', 'version'], strict: true, attr: 'old' };
  if (/^\W*how (?:hot|warm|cold)(?!\p{L})/iu.test(q)) return { kind: 'temperature', strict: true };
  if (m('\\bhow old\\b')) return { kind: 'age', strict: true };
  if (m('\\bhow (?:early|late)\\b(?! (?:is|was) (?:the|a|an)\\b)')) return { kind: 'either', of: ['time', 'duration', 'date'], strict: true, attr: 'early' };
  if (m('\\bhow (?:quickly|soon|promptly)\\b|\\b(?:outside|within|in) (?:what|which) (?:time )?window\\b|\\bjak (?:rychle|brzy)\\b')) return { kind: 'duration', strict: true };
  if (m('\\bhow (?:often|frequently|regularly)\\b|\\bjak často\\b')) return { kind: 'either', of: ['often', 'duration'], strict: true };
  if (m('\\bhow many times (?:a|per|each|every|in a)\\b|\\bkolikrát (?:za|denně|týdně|ročně|měsíčně)')) return { kind: 'often', strict: true };
  if (m('\\bhow (many|much|big|large|small|fast)\\b|\\bkolik\\b|\\bjak (velk|rychl)')) return { kind: 'number', strict: true, most: /\b(?:can|may|allowed|maximum|limit|at most|max)\b|může|lze/i.test(q), prefer: /\bhow (?:big|large|small)\b|\bjak velk/i.test(q) ? ['bytes', 'length', 'weight'] : null, count: /\bhow many\b|\bhow much\b(?!\s+(?:does|do|did|can|could|will|would|may|must|should)\b)|\bkolik\b/i.test(q) };
  // "when is x() true" asks for what has to hold, not for a day
  if (/^\s*(?:when|kdy)\b.*(?<!\p{L})(?:true|false|null|nil|undefined|pravda|nepravda|an? (?:error|exception)|\p{Lu}\p{L}+(?:Error|Exception))\W*$/iu.test(q)) return { kind: null };
  if (/^\s*(?:since |until |from |by )?(when|kdy)\b/i.test(q)) return { kind: 'date', strict: /^\s*(?:when\s+(?:was|were|did|had|\p{L}+ed|wrote|made|built|won)(?!\p{L})|kdy\s+(?:byl|vznik|zem|se\s+(?:stal|narod)))/iu.test(q) };
  if (/\b(?:what|which|how much)\b.*\buptime\b/i.test(q)) return { kind: 'either', of: ['percent', 'duration'], strict: true };
  // the noun asked for: "what is the storage limit", "which rust version", "at what altitude"
  if (/\b(?:which|what) nationality\b|\bwhat (?:is|was) \S+ nationality\b/i.test(q)) return { kind: 'country', strict: true, attr: 'nationality' };
  if (/\b(?:which|what) country\b|\bcountry of origin\b|v (?:jak(?:ý|á|é|ou)\p{L}*|kter(?:ý|á|é|ou)\p{L}*) zemi/iu.test(q)) return { kind: 'country', strict: true, attr: 'country' };
  // "what do I pay for a boat" is a price
  if (/^\s*what\s+(?:do|does|did|will|would|must|should)\s+(?:(?:\S+\s+){1,4}?(?:pay|cost)\b(?!\s+(?:with|by|in)\b)|(?:\S+\s+){5,10}?(?:cost|pay)(?:\s+(?:me|us|you|them|him|her))?\W*$)/i.test(q)) return { kind: 'money', strict: true };
  const np = /\b(?:what|which|jak(?:ý|á|é|ou)\p{L}*|kter(?:ý|á|é|ou)\p{L}*)(?:'s)?\s+(?:(?:is|are|was|were|will|does|je|jsou|byla|byl)\s+)?(?:(?:the|a|an|its|their|your|my|be)\s+)*((?:[\p{L}\p{N}.+-]+(?:['’]s?)?\s*){1,5})/iu.exec(q);
  if (np) for (const w of np[1].match(WORD) || []) {
    if (/^(the|a|an|its|that|of|for|in|on|to|from|does|do|is|are|was|were|will|can|should|did|if|when|with|at|by|must)$/i.test(w)) break;
    if (!attrKind(w)) continue; const after = (np[1].split(w)[1] || '').match(WORD)?.[0] || '';
    // "phone support", "email alerts": the word says by what way, and no number is asked for
    if (/^(?:phone|telephone|email|e-mail)$/i.test(w) && after && !/^(?:numbers?|address(?:es)?|contacts?|for|of|is|are|do|does|can|should|to|in|on|at|and|or|i|you|we)$/i.test(after)) continue;
    // "storage limit" is a limit measured in storage, "maximum price" is still money; "discount" may be a figure or a word
    if (/^(?:discount|slev[aouy])s?$/i.test(w) && !/\b(?:code|coupon|period|card)\b/i.test(np[1])) return { kind: 'either', of: ['percent', 'money'], strict: false, attr: 'discount' };
    if (/\brate limit/i.test(np[1])) return { kind: 'number', strict: true, attr: 'limit' };
    const cut = np[1].split(/\s(?:of|for|in|on|to|from|does|do|is|are|was|were|will|can|should|did|if|when|with|at|by|must|and|or)\s/i)[0], next = cut.match(WORD) || [w], last = next.filter(x => attrKind(x)).at(-1) || w, k = (/^(?:limit|quota|maximum|minimum|size|amount|allowance|cap|total)s?$/i.test(last) ? next.map(attrKind).find(x => x && x !== 'number') : attrKind(last)) || 'number';
    if (k === 'length' && /length|délka|depth|hloubka/i.test(np[1])) return { kind: 'either', of: ['length', 'bytes', 'duration', 'number'], strict: true, attr: 'length' };
    return { kind: k, count: k === 'number' && /\b(?:number|amount|total) of\b/i.test(q), most: /\b(?:maximum|limit|max)\b/i.test(q), strict: !/^(rate|share|discount)$/i.test(w), attr: stem(last || w) };
  }
  return { kind: null };
}

function wordsOf(q, inherited = []) {
  const form = /\?\s+(?:please\s+)?(?:give|include|state|provide|name|say|tell|answer|specify|quote|uveď\p{L}*|napiš\p{L}*)\s[^?]*$/iu.exec(q)?.[0] || '';
  // "light max", "light standard", written with capitals: the words of a name mean the name, and neither a limit nor the usual one
  const named = new Set(/(?<!^\W*)(?<!\p{L})\p{Ll}{4,}/u.test(q) ? [...q.matchAll(/(?<=\p{L}[^\p{L}.?!]*)(?<!\p{L})\p{Lu}[\p{L}\p{N}]*(?:\s+\p{Lu}[\p{L}\p{N}]*)+/gu)].flatMap(m => m[0].split(/\s+/)) : []);
  if (tongue) q = elided(q); const terms = [], seen = new Set(), first = q.trimStart(), asks = /^\s*(?:\p{L}+\s+)?(?:what|which|who|whom|when|where|how|jak(?:ý|á|é|ou)\p{L}*|kter(?:ý|á|é|ou)\p{L}*|co|kdo|kdy|kde|kolik)(?!\p{L})/iu.test(q), loose = new Map(), mark = (text, why) => { for (const w of text.match(WORD) || []) loose.set(stem(w), why); }; let deny = false;
  for (const m of q.matchAll(new RegExp(`\\b(?:in|on|from|per|by|inside|under|v|ve|podle)\\s+(?:the|this|its|an?)?\\s*(?:\\p{L}+\\s+){0,3}?(${PLACE})(?=\\s*(?:[?.,]|$|for\\b|of\\b))`, 'giu'))) mark(m[1], 'place');
  for (const m of q.matchAll(new RegExp(`\\b(${PLACE})\\s+(?:${REPORT}|${YIELD})(?!\\p{L})`, 'giu'))) mark(m[1], 'place');
  for (const m of q.matchAll(new RegExp(`(?:${REPORT})\\s+(${PLACE})(?!\\p{L})`, 'giu'))) mark(m[1], 'place');
  if (asks) { for (const m of q.matchAll(/\bthe\s+(?:[\p{L}\p{N}]+\s+)?(example|sample)\s+(?=\p{L})/giu)) mark(m[1], 'place');
    for (const m of q.matchAll(new RegExp(`\\b(?:does|do|did|is|are|was|were|uvádí)\\b[^?]*?\\s(${REPORT})(?=\\s*(?:[?.]|$|(?:for|in|on|as|to|by|at|per|after|before|with|that|you|infobox|článek|stránka)(?!\\p{L})))|(?<!\\p{L})(uvádí|udává)(?!\\p{L})`, 'giu'))) mark(m[1] || m[2], 'verb');
    for (const m of q.matchAll(/\b(identify|identifies|represents?|denotes?|indicates?|corresponds?|stands? for)\b/gi)) mark(m[1], 'verb');
    for (const m of q.matchAll(new RegExp(`\\b(?:does|do)\\s+[^?]*?\\s(${YIELD})(?=\\s+(?:for|when|if|on|with)\\b)`, 'gi'))) mark(m[1], 'verb');
    for (const m of q.matchAll(/\bhow (?!many|much|long|old|do|does|did|can|could|should|to|is|are|was|were|will)(\p{L}+)/giu)) mark(m[1], 'measure');
    if (/\bhow many times\b|\bkolikrát\b/i.test(q)) mark('times', 'measure');
    // verbs that carry little: what it "gained", where it is "placed", which rfc "defines" it
    for (const m of q.matchAll(/(?<!\p{L})(gain|gained|become|becomes|receive|received|placed|put|located|situated|happens?|occurs?|happened|applies|apply|defines?|defined|covers?|covered|true)(?!\p{L})/giu)) if (!/\bwhat does\b/i.test(q) || !/^(?:defin|cover|appl)/i.test(m[1])) mark(m[1], 'verb');
    if (/\bhow much\b.*\bcosts?\b|\bprice\b/i.test(q)) for (const m of q.matchAll(/\bto (bring|take|carry|get|buy|purchase|order|book|obtain)\b/gi)) mark(m[1], 'verb');
    for (const m of q.matchAll(/\p{L}est\s+(point|place|spot|part|level)\b/giu)) mark(m[1], 'place'); for (const m of q.matchAll(/(?<!\p{L})(range|span|rozpětí|rozmezí|rozsah)(?=\s)/giu)) mark(m[1], 'sort');
    for (const m of q.matchAll(/\b(?:what|which) ((?:\p{L}+ )?window)\b/giu)) mark('window', 'measure'); }
  // "how high did it reach": the thing was named before, and the verb only holds the question together
  if (inherited.length) for (const m of q.matchAll(/\b(?:does|did|do|can|will|would|could)\s+(?:it|they|he|she)\s+(\p{L}+)\s*\?*$/giu)) mark(m[1], 'verb');
  // "the header that reverse_proxy adds"
  for (const m of q.matchAll(/\b(?:that|which)\s+(?:the\s+)?[\p{L}\p{N}_.-]+\s+(\p{L}+s)\s*\?*$/giu)) if (asks) mark(m[1], 'verb');
  q = q.replace(/\bat (?:the )?(?:most|maximum|max|least|minimum|min)\b/gi, ' ').replace(/\b(?:relative|in relation|compared|in comparison) (?:to|with)\b/gi, ' ');
  // "the final field", "the third step": the page shows its items in order and does not number them for us
  const nth = /\b(first|last|final|second|third|fourth|fifth|poslední|první)\s+((?:\p{L}+\s+)?(?:fields?|items?|steps?|entr(?:y|ies)|rows?|columns?|options?|lines?|elements?|values?|sections?|labels?|pol(?:e|ožka)|kroky?|řádek))\b/iu.exec(q); if (nth && asks) { mark(nth[1], 'place'); mark(nth[2].split(/\s+/).at(-1), 'place'); }
  const quant = [...q.matchAll(/(?<![\w.])(\d[\d.,]*)\s?([kmgt]i?b|bytes?|ms|kg|lbs?|km|cm|mm|%|hz|w|v)\b/gi)].map(m => m[0]);
  // two words that make one verb
  const said = new Map(); q = q.replace(/\b(turn|switch|shut|opt)(\s+(?:\S+\s+){0,2}?)(off|out)\b/giu, (m, a, mid) => (said.set('disable', a + ' off'), 'disable' + mid)).replace(/\b(turn|switch)(\s+(?:\S+\s+){0,2}?)on\b/giu, (m, a, mid) => (said.set('enable', a + ' on'), 'enable' + mid)).replace(/\bget rid of\b/gi, 'remove').replace(/\bset(?:ting)? up\b/gi, 'install').replace(/\blook(?:ing)? up\b/gi, 'find').replace(/\bsign(?:ing)? up\b/gi, 'register').replace(/\blog(?:ging)? ?in\b/gi, 'login');
  // nargs="?": the name and the exact value it is given
  const lits = [...q.matchAll(/=\s*["'“‘`]?([^\s"'”’`?!.,;:]+|[?*+]|\.\.\.)["'”’`]?(?=[\s?.,;)]|$)/g), ...q.matchAll(/(?<=\s)["'“‘`]([^\p{L}\p{N}\s"'”’`]{1,4}|[\p{L}\p{N}]{1,3}[^\p{L}\p{N}\s"'”’`]{1,2}|\p{L})["'”’`]/gu)].map(m => m[1]); q = q.replace(/=\s*["'“‘`]?(?:[^\s"'”’`?!.,;:]+|[?*+]|\.\.\.)["'”’`]?/g, ' ');
  for (const x of lits) if (!seen.has(x.toLowerCase())) { seen.add(x.toLowerCase()); terms.push({ word: x, key: x.toLowerCase(), lit: true, w: 1.1 }); }
  let rest = q; for (const x of quant) { rest = rest.replace(x, ' '); const k = x.toLowerCase().replace(/\s/g, ''); terms.push({ word: x, key: k, qty: true, name: true, w: 1 }); seen.add(k); }
  for (const raw of rest.split(/\s+/)) {
    const w = raw.replace(/^["'“‘(`]+|["'”’)`?!.,;:]+$/g, '').replace(/\(\)?$/, '').replace(/['’]s$/, '');
    if (!w) continue;
    if (/^\p{L}$/u.test(w) && new RegExp(`\\b${w}\\s+(?:flag|option|mode|modifier|switch|suffix)\\b|\\b(?:flag|option|mode|modifier|switch|suffix)\\s+['"“‘\`]?${w}(?![\\p{L}\\p{N}])`, 'u').test(rest)) { if (!seen.has(w)) { seen.add(w); terms.push({ word: w, key: w, id: true, strict: true, cased: true, w: 1 }); } continue; }
    // "zone B", "vitamin A"
    if (/^\p{Lu}$/u.test(w) && new RegExp(`(?<!\\p{L})(?:\\p{Ll}{3,}|(?<!^\\W*)\\p{Lu}\\p{Ll}{2,})\\s+${w}(?=\\W*$|\\s+(?:\\p{Ll}|\\p{Lu}\\p{Ll}))`, 'u').test(rest) && !(/^[AI]$/.test(w) && new RegExp(`${w}\\s+\\p{Ll}`, 'u').test(rest))) { if (!seen.has(w)) { seen.add(w); terms.push({ word: w, key: w, id: true, strict: true, cased: true, w: 1 }); } continue; }
    if (isId(w)) { const k = w.toLowerCase(); if (!seen.has(k)) { seen.add(k); terms.push({ word: w, key: k, id: true, strict: !/^\p{Lu}[\p{Lu}\p{N}]*s?$/u.test(w), ...(flagLike(w) ? { cased: true } : {}), w: 1 }); } continue; }
    for (let p of w.match(WORD) || []) {
      if (UN.test(p) && asks) { p = p.replace(UN, ''); deny = true; }
      const l = p.toLowerCase(), k = stem(p), name = /^\p{Lu}/u.test(p) && !first.startsWith(raw) && tongue !== 'de', num = /^\d/.test(p), tier = name && named.has(p); if (tongue && (TONGUES[tongue].small.has(l) || DAY_ASKED.test(q) && /^(?:wochen)?(?:tag|jour|d[ií]a)(?:en?|s)?$/i.test(l) || /^(?:hoch|teuer)$/i.test(l) && kindIn(tongue, q).kind === 'money')) continue; if ((STOP.has(l) && !(name && CS.has(l))) || (l.length < 2 && !/\d/.test(l)) || seen.has(k)) continue;
      // "how much does an adult weigh" asks for the usual figure, "does she need an adult" for a person
      const usual = !tier && USUAL.has(k) && !/^owners?$/i.test(w) && (k !== 'adult' || /\bhow (?:much|big|large|tall|high|heavy|long|old)\b|\b(?:weight|height|size|length)\b/i.test(q));
      seen.add(k);
      terms.push({ word: said.get(l) || p, key: k, w: SELF.has(k) ? .1 : usual ? .2 : LIGHT.has(k) && !name ? .3 : 1, soft: SELF.has(k) || usual, usual, light: LIGHT.has(k) && !name, name: name || num, num, ...(tier ? { tier } : {}) });
      const why = loose.get(k); if (why && !name) { const t = terms.at(-1); t.opt = why; if (why === 'place') { t.w = .15; t.soft = true; } }
    }
  }
  // "When was it? Give the month and year.": how the answer should look
  if (form) for (const p of form.match(WORD) || []) { const k = stem(p), t = terms.find(t => t.key === k); if (t && !(q.slice(0, q.indexOf(form)).match(WORD) || []).some(x => stem(x) === k)) { t.soft = true; t.opt = 'place'; t.w = .15; } }
  terms.forEach((t, i) => { if (SORT.has(t.key) && !(/^\W*(?:can|could|may|is|are|does|do|will)\s/iu.test(q) && new RegExp(`(?<!\\p{L})(?:an?|any|some)\\s+(?:\\p{L}+\\s+)?${t.word.replace(/[^\p{L}\p{N}]/gu, '.')}(?!\\p{L})`, 'iu').test(q)) && ([terms[i - 1], terms[i + 1]].some(x => x && (x.id && x.strict || x.name && !x.num && !x.qty)) || (i > 0 && new RegExp(`\\bthe ${terms[i - 1].word.replace(/[^\p{L}\p{N}]/gu, '.')} ${t.word}\\b`, 'iu').test(q)))) { t.w = .2; t.soft = true; t.sort = true; } });
  // "my dog's photo": whose it is matters less than what it is
  const whose = /\b(?:my|your|our|můj|moje)\s+([\p{L}]+)['’]s\b/iu.exec(q)?.[1]; if (whose) for (const t of terms) if (t.key === stem(whose)) { t.w = .25; t.light = true; }
  // "group or family": either will do
  // but "which is larger, a or b" is about both
  if (!/^\s*(?:which|who|what)\b[^?]*,/i.test(q)) for (const x of q.matchAll(/([\p{L}-]+)\s+(?:or|nebo)\s+([\p{L}-]+)/giu)) { const [a, b] = [stem(x[1]), stem(x[2])].map(k => terms.find(t => t.key === k)); if (a && b) { a.or = b.key; b.or = a.key; } }
  // "in metres": the unit may be written m
  for (const m of q.matchAll(/(?<!\p{L})(?:[Ii]n|v|ve)\s+(\p{L}+)/gu)) { const u = unitOf(m[1]), t = u && terms.find(t => t.key === stem(m[1])); if (t) { t.unit = u; t.w = .6; } }
  for (const t of terms) if (/^(?:maximum|max|highest|high|most|largest|limit|upper|maximální|nejvyšší)$/i.test(t.word) && !t.id && !t.tier) t.bound = MOST; else if (/^(?:minimum|min|lowest|least|minimální)$/i.test(t.word) && !t.tier) t.bound = LEAST;
    else if (/^(?:greater|more|larger|above|exceeds?)$/i.test(t.word)) t.unit ||= />|≥|\b(?:more|over|above|exceed)/i; else if (/^(?:less|fewer|below|smaller)$/i.test(t.word)) t.unit ||= /<|≤|\b(?:less|under|below|fewer)/i; else if (/^(?:equals?|equal)$/i.test(t.word)) t.unit ||= /=/;
  // some things show what they are by their form: a file by its ending, an option by its dashes, a share by its sign
  // "the message is too big": that is all it is about
  { const too = /(?<!\p{L})too\s+(\p{Ll}{3,})\W*$/iu.exec(q)?.[1]; if (too && !/^(?:much|many)$/.test(too)) for (const t of terms) if (t.word.toLowerCase() === too.toLowerCase()) { t.soft = t.light = false; t.w = Math.max(t.w, .9); } }
  for (const t of terms) if (/^URIs?$/.test(t.word)) { t.id = t.strict = t.name = false; t.key = 'uri'; }
  for (const t of terms) if (/^URLs?$/.test(t.word)) { t.id = t.strict = t.name = false; t.key = 'url'; }
  for (const t of terms) if (!t.id && !t.name) { const form = /^(?:file|filename|soubor)$/.test(t.key) ? /(?<![\w@./])[\w-]+\.(?!\d)[a-z]\w{0,4}(?![\w/])/ : /^(?:option|flag|switch|přepínač)$/.test(t.key) ? /(?<![\w-])--?[a-z][\w-]*/i : /^(?:share|percentag|proportion|podíl)$/.test(t.key) ? /\d\s?%|\bper ?cent\b/i : /^(?:urls?|path|rout|endpoint|address|call|request|cest)e?$/.test(t.key) ? /(?<![\w.\/])\/[a-z][\w{}:.\/-]*|https?:\/\/\S/i : /^(?:method|verb|metod)$/.test(t.key) ? /(?<![\p{L}\d])(?:get|post|put|patch|delete|head|options)\s*(?:\|\s*)?\/|(?<=\w)\(\)/iu : null; if (form && new RegExp(`\\b(?:which|what|kter\\p{L}+|jak\\p{L}+)\\s+(?:\\p{L}+\\s+(?:and\\s+)?)?${t.word}`, 'iu').test(q)) t.unit ||= form; }
  // "how many people work there": here the small word is the whole point
  const does = /\bhow (?:many|much)\s+(?:\p{L}+\s+){1,2}?(\p{L}+)\s+(?:at|in|for|on|with|as|under|per)\b/iu.exec(q)?.[1]; for (const t of terms) if (does && t.key === stem(does) && t.light && !t.opt) { t.light = false; t.w = .9; }
  terms.deny = deny; terms.nth = !!(nth && asks);
  // "when in march, and when in september"
  const swap = terms.some(t => closed(t.key));
  for (const t of inherited) if (!seen.has(t.key) && !(swap && closed(t.key))) terms.push({ ...t, w: t.w * .4, soft: true, topic: true });
  return terms;
}

// "allowed", "forbidden" and "no dogs" all answer whether something may be done
const MAY = /^\s*(?:(?:can|may|could|am|is|are|do|does|would) .*(?<!\p{L})(?:allowed|permitted|ok(?:ay)?|possible|forbidden|prohibited|banned|welcome|legal|accepted)(?!\p{L})|(?:can|may|could) (?:i|you|we|one|they|\p{L}+s|my|our|a|an|the|people|children|\p{L}+)\s|(?:smí|smím|může|můžu|mohu|můžeme|smíme|lze|dá se|je (?:dovoleno|povoleno|možné|zakázáno))(?!\p{L}))/iu, CARRY = /^(?:bring|tak|hav|us|carry|ent|get|go|com|keep|put|leav|visit|do|mak|vzít|mít|použít|(?:při|ve?|ode?|vy|pro)?(?:jít|jet|nést|vést|vézt|stoupit))$/, MODALS = /^(?:smí|smím|smíme|může|můžu|můžeme|mohu|lze|dovoleno|povoleno|možné|se|si)$/i;
const NEUTRAL = Object.fromEntries(Object.entries({ duration: 'last|tak|run|go|stay|keep|continu|be|hold', number: 'hav|hold|fit|seat|contain|includ|com|tak|run|carr|support', money: 'cost|charg|pay|go|com|sell|run', bytes: 'hav|hold|fit|contain|allow|be|tak', length: 'be|hav|measur|reach|go|stand', weight: 'be|hav|weigh', place: 'keep|stor|sav|put|find|locat|liv|sit|stand|stay|be|go|writ|hav|meet|happen', time: 'be|go|run|happen|start', date: 'be|happen' }).map(([k, v]) => [k, new RegExp('^(?:' + v + ')e?$')]));
function part(q, inherited) {
  const k = kindOf(q); q = q.replace(/\u2060/g, ''); const terms = wordsOf(q, inherited), attrs = new Set(), role = roles(q);
  const told = clause(q); if (told) for (const t of terms) if ((t.id || t.num || t.qty || t.name) && told.includes(t.word) && !q.slice(q.indexOf(told) + told.length).includes(t.word)) { t.scene = true; t.w *= .6; }
  // "per night", "for the day": how it is counted, not what is counted
  for (const m of q.matchAll(/(?<!\p{L})(?:per|each|every|an?|for the|za|na)\s+(night|day|week|month|year|hour|minute|person|noc|den|týden|měsíc|rok|hodinu|osobu)(?!\p{L})/giu)) { const t = terms.find(t => t.key === stem(m[1])); if (t) { t.light = t.per = true; t.w = Math.min(t.w, .3); } }
  for (const t of terms) { t.role = role.get(t.word.toLowerCase()) || 'noun'; if (t.role === 'clause' && !t.id && !t.num) t.w *= .5; if (t.role === 'adverb' && /^(?:in|for|at|by|on|as)$/i.test(new RegExp(`(\\p{L}+)\\s+${t.word.replace(/[^\p{L}\p{N}]/gu, '.')}(?![\\p{L}])`, 'iu').exec(q)?.[1] || '')) t.w = Math.min(t.w, .3); }
  const may = MAY.test(q) && !k.kind && (/^\s*(?:can|may|could)\s+(?:i|you|we|one|they|my|our|people|children|visitors|guests|members|students)(?!\p{L})|allowed|permitted|^\s*sm[íi]/iu.test(q) ? 'person' : 'thing'); if (may) { for (const t of terms) if (/^(?:allow|permit|forbid|forbidden|prohibit|bann?|legal|accept|welcom|zakázáno|ok|okay)$/.test(t.key)) { t.status = true; t.id = t.strict = t.name = false; } else if (CARRY.test(t.key) && !t.name) { t.opt = 'verb'; t.w *= .3; } }
  for (let i = terms.length - 1; i >= 0; i--) if (may && MODALS.test(terms[i].word)) terms.splice(i, 1);
  // the words right after "how many" or "what" are what gets counted or named
  const m = /\b(?:how many|how much|what|which|kolik|jak(?:ý|á|é|ou)\p{L}*|kter(?:ý|á|é|ou)\p{L}*)\s+(?:(?:is|are|was|were|will)\s+)?(?:(?:the|a|an|be|its)\s+)*((?:[\p{L}\p{N}_-]+\s*){1,4})/iu.exec(q);
  for (const w of (m?.[1] || '').match(WORD) || []) { if (/^(of|for|in|on|to|from|does|do|is|are|was|were|will|can|should|did|if|when|with|at|by|a|an|the)$/i.test(w)) break; attrs.add(stem(w)); }
  for (const t of terms) t.want = attrs.has(t.key) || t.key === k.attr; loosen(q, terms);
  // "the maximum number of bitcoins" asks about bitcoins
  if (/\b(?:number|amount|total|count|maximum|minimum|size)\s+of\s+(?:the\s+)?([\p{L}-]+)/iu.test(q)) { const x = stem(RegExp.$1); for (const t of terms) if (t.key === x) t.want = true; }
  // "which pip command installs it", "what fees does part 2 list": the noun names the sort of answer. a page that gives
  // the answer need not use it, as long as the rest of the question is there. "what warranty does it have" is about the warranty
  const np = /^\s*(?:(?:at|in|on|for|by|from|with|to|under)\s+)?(?:what|which|jak(?:ý|á|é|ou)\p{L}*|kter(?:ý|á|é|ou)\p{L}*)\s+(?!(?:is|are|was|were|will|does|do|did|je|jsou|byl\p{L}*)\s)((?:[\p{L}\p{N}_./-]+\s+){1,5}?)(?=(?:is|are|was|were|will|does|do|did|can|could|should|must|may|has|have|to|in|on|for|of|je|jsou|má|mají|(?:not\s+)?\p{L}{3,}[^s\s]s(?!\s+(?:is|are|was|were|does|do|did|can|could|should|must|may|has|have|will|identify|denote|represent|mean|indicate|apply|of|for|in|to|not|work|exist|allow|support|need|require|\p{L}+s\s)))\s|(?:identify|denote|represent|mean|indicate|apply|exist|find|allow|support|need|require|work)\s)/iu.exec(q);
  if (np && !/\b(?:has|have|offers?|includes?|comes?|carr(?:y|ies)|má|mají)\b/iu.test(q)) for (const h of np[1].split(/\s+(?:and|or)\s+/)) { const x = stem((h.match(WORD) || []).at(-1) || ''); for (const t of terms) if (t.key === x && !t.name && !t.id && !t.opt && !t.soft && !attrKind(t.word)) t.opt = 'sort'; }
  if (terms.some(t => t.want && !MEASURE.has(t.key))) for (const t of terms) if (MEASURE.has(t.key)) t.want = false;
  // the last word before the end or a preposition, after a helper verb, is the verb: "is it released under"
  const vb = /\b(?:is|are|was|were|be|been|does|do|did|can|could|will|would|should|has|have)\b.*?\b([\p{L}]+)(?=\s+(?:under|in|on|at|from|for|by|with|to|per|before|after|during|if|when)\b|[?.]?$)/iu.exec(q)?.[1];
  // "does rmtree have onexc": the verb came earlier. "how many pages trigger a checkpoint": it stands right after the noun
  const early = vb && new RegExp(`\\b(?:have|has|need|use|get|support|accept|require|contain|offer|take|want|include|mean|cost)\\b.*${vb.replace(/[^\p{L}\p{N}]/gu, '')}`, 'iu').test(q.replace(/^.*?\b(?:does|do|did|is|are|can)\b/i, ''));
  const acts = /\bhow many\s+\p{L}+\s+(\p{L}+)\s+(?:a|an|the|its|this|that)\b/iu.exec(q)?.[1]; if (acts) for (const t of terms) if (t.word === acts && !t.name && !t.id) t.verb = true;
  // the last word is a verb only where a verb can stand: "is it licensed", "does an adult weigh", but not "faster than ripgrep"
  const words = q.replace(/[?.!]+$/, '').split(/\s+/), at = words.findIndex(w => w.replace(/[^\p{L}]/gu, '') === vb), before = (words[at - 1] || '').toLowerCase(), be = /\b(?:is|are|was|were|be|been|has|have)\b/i.test(words.slice(0, at).join(' ')) && !/\b(?:does|do|did|can|could|will|would|should)\b/i.test(words.slice(0, at).join(' '));
  const acting = vb && !/^(?:a|an|the|of|than|to|for|in|on|at|and|or|with|by|from|its|your|my|per|as|this|that|these|those|versus|vs)$/.test(before) && (!be || /(?:ed|en|wn|ne|ing|pt|nt|lt|ld|de|st|ut|nd)$/.test(vb) || IRREGULAR[vb.toLowerCase()]);
  const doer = /^\s*(?:who|kdo)\s+(\p{L}+)/iu.exec(q)?.[1]; if (doer) for (const t of terms) if (t.word === doer && !t.name && !t.id) t.verb = true;
  if (acting && !early) for (const t of terms) if (t.word === vb && !t.want && !t.name && !t.id) t.verb = true;
  // the measure a "how ..." question is about counts as asked for even when it is only implied
  const idea = { weight: 'weight', length: /m(?:ě|e)ř/i.test(q) ? 'výška' : /\b(high|tall)\b/i.test(q) ? 'height' : /\bdeep\b/i.test(q) ? 'depth' : /\bwide\b/i.test(q) ? 'width' : 'length', age: 'age' }[k.kind];
  if (idea && !terms.some(t => t.key === stem(idea) || (k.kind === 'weight' && /^weigh/.test(t.key)))) terms.push({ word: idea, key: stem(idea), w: .45, soft: true, implied: true, want: !attrs.size });
  // the word that asks how much of it is answered by the figure
  if (k.of?.includes('version')) for (const t of terms) if (/^(?:old|new|recent|early|earli|late|lat)$/.test(t.key)) t.byKind = true;
  if (k.kind) for (const t of terms) if (t.opt === 'measure' || (k.kind === 'duration' && /^(?:period|interval|timefram|timespan|window)$/.test(t.key)) || (k.kind === 'reason' && t.key === 'reason')) t.byKind = true;
  const verb = { weight: /^weigh|váž/, length: /^měř/, either: /^(often|hour|tim|dob|early|earli|late|lat)$/, time: /^(?:hodin\p{L}*|hour|tim)$/u, age: /^(old|ag|let)$/, version: /^version|^verz/, money: /^(?:costl?y?|kost(?:en|et)|preis?e?|teuer|(?:be)?zahl(?:en|t)|coûte?|prix|tarif|cuest\p{L}*|val[eé]?|precio|pagar|pric|fee|charg|pay|payment|rat|zaplat\p{L}*|plat(?:[íb]\p{L}*|it|n\p{L}*)?|stát|stál[aoy]?|stoj\p{L}*|cen(?:[ayu]|ou|ov\p{L}*|ík\p{L}*)?)$/u, duration: /^(long|last|tak|durat|kept|keep|retent)$|^dlouh|^trv/, license: /^licen[cs]/, colour: /^colou?r/, country: /^country/, date: /^(due|dat|when|day|month|year|roc|rok|měsíc)/, percent: /^percent/, phone: /^(phon|numb|telefon|čísl)/, temperature: /^temperatur|^teplot/ }[k.kind];
  // "version 4.2" may stand on the page as 4.2
  for (const t of terms) if (/^(?:version|release|verze?)$/i.test(t.word) && new RegExp(t.word + '\\s+v?\\d+\\.\\d', 'i').test(q)) t.soft = true;
  // a painting is not what is paid, a plate no payment and a timber yard no time
  if (verb) for (const t of terms) if (verb.test(t.key) && !/^(?:plates?|rats?|rations?|valley|vales?|costumes?|timbers?)$/i.test(t.word)) t.byKind = true;
  // verbs that only join a thing to its measure or its place: what a statement does with one it may do with another, "holds 40" or
  // "seats 40", "keeps them in" or "are written to". what an event does, builds or ends is not among them
  const joins = NEUTRAL[/^(?:where|kde)(?!\p{L})/iu.test(q.trim()) ? 'place' : k.kind]; if (joins) for (const t of terms) if ((t.verb || t.role === 'verb') && !t.want && !t.byKind && !t.id && !t.name && joins.test(t.key) && terms.some(x => x !== t && !x.soft && !x.light && !x.verb && x.role !== 'verb')) { t.light = true; t.w = Math.min(t.w, .3); }
  // the verb of going somewhere, of holding an opinion, and "the fix" for a trouble that is described beside it are how a question is put. a page
  // answers "can my dog come into the cafe" with "dogs are not allowed in the cafe"
  const other = t => terms.some(x => x !== t && !x.soft && !x.light); for (const [re, key] of [[/(?<!\p{L})(?:can|could|may|am|is|are)\s.*(?<!\p{L})(?:come|go|get|enter|step)\s+(?:in|into|inside|on|onto|aboard|to)(?!\p{L})/iu, /^(?:come|go|get|enter|step)$/], [/(?<!\p{L})what (?:do|does|did)\s.*(?<!\p{L})(?:think|say|feel|believe|reckon)s?\s+(?:about|of|on)(?!\p{L})/iu, /^(?:think|say|feel|believ|believe|reckon)$/], [/(?<!\p{L})(?:what (?:is|are)|what['’]s|is there|any) (?:the |an? )?(?:fix(?:es)?|solutions?|workarounds?|remed(?:y|ies)|cure)(?!\p{L})/iu, /^(?:fix|solution|solut|workaround|remedy|cur|cure)$/], [/(?<!\p{L})(?:since|from|in|as of|starting (?:with|in)) (?:which|what) (?:version|release)(?!\p{L})/iu, /^(?:availabl|available|possibl|possible|exist|support|introduc|includ|work|there)$/], [/(?<!\p{L})why\s+(?:do|does|did|is|are|would|might|could)\s+(?:it|this|that|these|they)(?:\s+(?:always|sometimes|keep|suddenly))?\s+(?:happen|occur)/iu, /^(?:happen|occur)$/]]) if (re.test(q)) for (const t of terms) if (key.test(t.key) && !t.name && !t.id && (other(t) || t.key === 'happen' || t.key === 'occur')) { t.light = t.told = true; t.lead = false; t.w = Math.min(t.w, .3); }
  // "does it run on Linux": a page that says "there is no Linux build" need not say run
  if (/^\s*(?:do|does|did|will|can|could|is|are|funguje|běží|jede|läuft)(?!\p{L})/iu.test(q) && /(?<!\p{L})(?:run|work|function|operate|compatible|funguje|běží|jede|läuft)\s+(?:on|with|under|na|pod|s|auf|unter)(?!\p{L})/iu.test(q)) for (const t of terms) if (/^(?:run|work|function|operat|compat|compatibl|funguj\p{L}*|běž\p{L}*)$/u.test(t.key) && !t.name && !t.id && terms.some(x => x !== t && (x.name || x.id) && !x.soft)) { t.light = true; t.w = Math.min(t.w, .3); }
  // "wheelchair users", "card holders": the people are told by what they use
  for (const t of terms) if (/^(?:users?|holders?|owners?|people|persons?|visitors?|guests?|customers?)$/i.test(t.word) && !t.want && !/how many/i.test(q) && terms[terms.indexOf(t) - 1] && !terms[terms.indexOf(t) - 1].verb && new RegExp(terms[terms.indexOf(t) - 1].word.replace(/[^\p{L}\p{N}]/gu, '.') + '\\s+' + t.word, 'iu').test(q)) { t.light = true; t.w = Math.min(t.w, .3); }
  // "20 GB of storage" states the storage limit without the word limit
  if (/^(?:number|bytes|money|length|duration)$/.test(k.kind) && terms.some(t => !t.soft && !MEASURE.has(t.key))) for (const t of terms) if (/^(?:limit|siz|amount|numb|capacit|total|quota|multiplier|factor|coefficient)$/.test(t.key)) t.byKind = true;
  const flow = (q.match(WORD) || []).map(stem), own = new Set(terms.filter(t => !t.topic && !t.implied).map(t => t.key)), pairs = []; for (let i = 0; i < flow.length - 1; i++) if (own.has(flow[i]) && own.has(flow[i + 1])) pairs.push([flow[i], flow[i + 1]]);
  // "what colour is the gate", "what is the shape of the window": one property of one thing
  const pt = /^\s*(?:what|which|jak(?:ý|á|é|ou)|jaké)\s+(?!(?:is|are|was|were|je|jsou|does|do|did|the)\s)(\p{Ll}+)\s+(?:is|are|was|were|je|jsou|má|mají|does|do|did|the|this|that|an?|its|their)\s+\p{L}/iu.exec(q)?.[1] || /^\s*what(?:(?:'s| is| are| was| were)\s+the|\s+the)\s+(\p{Ll}+)\s+of\s+\p{L}/iu.exec(q)?.[1] || /^\s*what(?:'s| is| are| was| were)\s+.{2,60}?['’]s?\s+(\p{Ll}+)\W*$/iu.exec(q)?.[1], attr = pt ? terms.findIndex(t => t.key === stem(pt)) : -1, trait = pt && attr >= 0 && (!k.kind || k.kind === 'colour') ? { attr: pt, at: attr, of: terms.map((t, i) => i).filter(i => i !== attr && !terms[i].light) } : null;
  return { text: q.trim(), trait: trait?.of.length ? trait : null, past: /(?<!\p{L})(?:was|were|did|had|used to|former\p{L}*|previous\p{L}*|original\p{L}*|old|no longer|dříve|původn\p{L}*|by[lt]\p{L}?)(?!\p{L})/iu.test(q), year: /\b(?:what|which) year\b|(?<!\p{L})(?:kter|jak)(?:ém|ý|ého)\s+ro(?:ce|k|ku)(?!\p{L})/iu.test(q), duty: /^\s*(?:do|does|must|should|is it|are we|am i)\b.*\b(?:need|have|has|required?|necessary|must)\b(?=.*\bto\b)|(?<!\p{L})(?:musím|musíme|musí se|je (?:nutné|třeba|potřeba))(?!\p{L})/iu.test(q), yes: /^\s*(?:is|are|was|were|do|does|did|has|have|je|jsou|má|mají)(?!\p{L})/iu.test(q), may, terms, pairs, paid: k.kind === 'money' && /\b(?:paid|premium|not free)\b/i.test(q), ...k, neg: NEG.test((told ? q.replace(told, ' ') : q).replace(/(?<!\p{L})without(?!\p{L})/giu, ' ')) || !!terms.deny, nth: terms.nth, cap: /\b(?:at (?:the )?(?:most|max(?:imum)?)|max(?:imum)?|upper limit|most)\b|nejvýše|maximál/iu.test(q) && !/\bmost (?:common|popular|recent|used|important|\p{L}+ly)\b/iu.test(q), nums: (n => n.length ? new RegExp(`(?<![\\d.,])(?:${n.map(x => x.replace(/\./g, '\\.')).join('|')})(?![\\d]|[.,]\\d)`, 'g') : null)([...new Set(terms.filter(t => /^\d+(?:[.,]\d+)?$/.test(t.word)).map(t => t.word))]), code: /\b(?:command|snippet|one-liner|příkaz\p{L}*)\b/iu.test(q) && !/\bcommand line\b/i.test(q), must: /\b(?:must|required?|need(?:ed|s)?|have to|has to|mandatory|musí|nutné)\b/iu.test(q), when: /^\s*(?:and\s+)?(?:when|kdy|wann|quand|cuándo|cuando)(?!\p{L})(?!\s+(?:was|were|did|had|by[lt]\p{L}?|\p{L}+ed|wrote|made|built|won)(?!\p{L}))/iu.test(q), unset: /\b(?:do not|don['’]t|doesn['’]t|without|never) (?:pass|set|specify|give|provide|configure|supply|define|passing|setting|specifying|giving|providing)\b/i.test(q) || /\b(?:no|not|without|isn['’]t|aren['’]t)\b.*\b(?:given|specified|set|provided|passed|supplied|defined|configured)\b/i.test(q), least: /\bat (?:the )?(?:least|minimum|min)\b|\bminimum\b|nejméně|minimáln/iu.test(q), who: /^\s*(?:who|kdo)(?!\p{L})/iu.test(q), maker: /^\s*(?:who|kdo)\s+(?:first\s+|originally\s+|actually\s+)?(?!(?:can|may|must|should|is|are|will|would|could|needs?|has|have|gets?|\p{L}+s)\s)(\p{L}+(?:ed|il|al)|wrote|made|built|drew|won|led|ran|began|took|gave|sold|came|\p{L}+ught)(?!\p{L})/iu.test(q), table: /\b(?:infobox\p{L}*|table|tabul\p{L}+|quick facts)\b/iu.test(q) && terms.some(t => t.opt === 'place'), does: /^\s*(?:what|co)\b.*\b(?:do|does|mean|stand for|dělá|znamená)\b/iu.test(q) && !k.kind, named: /\bnames? of\b|\b(?:called|named)\b|^\s*(?:who|kdo)\b|jmenuje/i.test(q), how: /^\s*(?:how (?:do|can|to|should)\b|jak\b)/i.test(q) || /\bhow (?:do|can|should) (?:i|you|we)\b/i.test(q), yesno: /^\s*(?:does|do|is|are|can|could|may|will|has|have|did|was|were|je|jsou|lze|může)\b/i.test(q) || !!tongue && SAY_YES[tongue].test(q), lists: !!terms.nth || !/^\s*(?:which|what)\s+\p{L}*[^s\s]\s+(?:means|stands|says|shows|covers|includes|costs|applies|gives|needs|allows|supports|refers|contains|uses|gets|takes|runs|works|offers|requires|starts|opens|closes)(?!\p{L})/iu.test(q) && /^\s*(?:which|what|list|name|jak(?:ý|á|é|ou)\p{L}*|kter(?:ý|á|é|ou)\p{L}*)\s+(?:are\s+)?(?:all\s+)?(?:the\s+)?(?!(?:does|is|was|has|happens|causes|makes|means|determines|triggers|affects|controls|helps)\b)(?:[\p{L}\p{N}-]+\s+){0,2}?(?!(?:does|is|was|has|status)\b)[\p{L}\p{N}-]+(?:[^su]s|ies)\b(?!\s+(?:is|has|was|the|an?|its|this|that)\b)/iu.test(q) && !terms.some(t => t.opt === 'verb' && new RegExp(`^\\s*(?:which|what)\\s+(?:[\\p{L}\\p{N}-]+\\s+){1,2}${t.word.replace(/[^\p{L}\p{N}]/gu, '.')}(?!\\p{L})`, 'iu').test(q)), define: /^\s*(?:what|who|co|kdo)(?:'s| is| are| je| jsou)\b/i.test(q) && !k.kind };
}

// "between a and b", "a vs b": both sides have to be described, naming them is not enough
function sides(q) {
  const m = /\b(?:difference|differences|distinction|rozdíl)\b.*?\b(?:between|mezi)\s+(.+?)\s+(?:and|a)\s+(.+?)(?=\s+(?:with|when|for|in|on|if|under|regarding|during|at)\b|[?.]?$)/i.exec(q)
    || /(?:^|\b(?:compare|is|are|does|do|how does|how do|how is|how are|what is|between)\s+)([\w.\-() ]+?)\s+(?:vs\.?|versus|compared (?:to|with)|differ(?:ent)? from|(?:better|faster|slower|cheaper|larger|smaller|safer) than)\s+(.+?)(?=\s+(?:with|when|for|in|on|if|under|at)\b|[?.]?$)/i.exec(q)
    || /\bhow (?:do|are)\s+(.+?)\s+and\s+(.+?)\s+(?:differ|different|compare)\b/i.exec(q) || /\bcompare\s+(.+?)\s+(?:and|with|to)\s+(.+?)[?.]?$/i.exec(q);
  // "what is the density compared to water" asks for one thing, not for two descriptions
  if (!m || (/^\s*(?:what|which|how (?:much|many|big|long|high|fast))\b/i.test(q) && /compared (?:to|with)| than /i.test(m[0]))) return null;
  const clean = s => s.replace(/^(?:(?:how|what|does|do|is|are|the|a|an)\s+)+/i, '').replace(/[?.]+$/, '').trim(), a = clean(m[1]), b = clean(m[2]);
  return a && b && a.split(' ').length < 6 && b.split(' ').length < 7 ? { a, b, dim: /\b(?:differences?|distinction|rozdíl)\s+(.*?)\s*\b(?:between|mezi)\b/i.exec(m[0])?.[1] || '', rest: q.replace(m[0], ' ').replace(/\b(?:differences?|distinction|between|compared?|differ|different|rozdíl)\b/gi, ' ') } : null;
}

// "the bronze and silver subscriptions", "online versus on paper": things that may each stand somewhere else on the page.
// returns the question once for every one of them
const EDGE = /^(?:the|a|an|its|their|your|my|this|that|these|those|which|what|who|when|where|how|much|many|is|are|was|were|be|do|does|did|can|could|will|would|should|must|may|has|have|had|to|in|on|at|for|from|by|of|into|as|if|than|between|both|each|about|after|before|during|while|per|since|until|give|gives|given|list|lists|show|shows|identify|identifies|cost|costs|using|use|uses|with|jak(?:ý|á|é|ou)\p{L}*|kter(?:ý|á|é|ou)\p{L}*|kolik|kdy|kde|co|kdo|je|jsou|má|mají|stojí|ve?|na|pro|od|do|ze?|při|podle)$/iu, INSIDE = /^(?:with|under|over|without|of)$/i;
const CZECH = /[ěřůčžš]|^(?:jak|kter|kolik|kd[ye]|co|proč)/iu;
function each(q) {
  const m = (CZECH.test(q) ? /\s(?:a|a také|i|nebo)\s+/iu : /\s(?:and|versus|vs\.?|as well as)\s+(?:(?:the|an?|using|its)\s+)*/iu).exec(q); if (!m || /^\s*(?:how (?:do|to|can|should) |jak )/i.test(q)) return null;
  // "pro and pro max": what is written like a name inside the question is one, also where the word is a small one elsewhere
  const edge = (w, first) => EDGE.test(w) && (first || !/^\p{Lu}\p{Ll}/u.test(w));
  const l = q.slice(0, m.index).split(' '), r = q.slice(m.index + m[0].length).replace(/[?.]+$/, '').split(' '), left = [], right = []; let act = [];
  while (l.length) { const w = l.at(-1); if (/[,;:]$/.test(w) || (edge(w, l.length === 1) && !(INSIDE.test(w) && left.length && l.length > 1 && !edge(l.at(-2), l.length === 2) && !/^of$/i.test(w)))) break; left.unshift(l.pop()); }
  while (r.length) { const w = r[0]; if (edge(w) && !(INSIDE.test(w) && right.length && r[1] && !/^of$/i.test(w))) break; // "what do the quill pro and the quill weigh": the act is told of both
    if (right.length && /^\p{Ll}/u.test(w) && isVerb(w) && /^\W*(?:(?:what|which|how|when|where|why)(?:\s+\p{L}+){0,3}\s+)?(?:do|does|did|can|could|must|may|will|should)\s/iu.test(q)) { act = [w]; break; } right.push(r.shift().replace(/[,;:]$/, '')); }
  if (!left.length || !right.length || left.length > 6 || right.length > 6) return null;
  // "when does it open and close": one thing, two verbs
  if (right.length === 1 && left.length > 1 && isVerb(left.at(-1)) && isVerb(right[0])) { const lead = [...l, ...left.slice(0, -1)]; return { phrase: (left.at(-1) + m[0] + right[0]).toLowerCase().trim(), texts: [left.at(-1), right[0]].map(v => ({ text: [...lead, v, ...r].join(' '), tail: [] })) }; }
  const items = [left]; while (/,$/.test(l.at(-1) || '')) { const x = [l.pop().replace(/,$/, '')]; while (l.length && x.length < left.length && !EDGE.test(l.at(-1)) && !/,$/.test(l.at(-1))) x.unshift(l.pop()); items.unshift(x); if (items.length > 4) return null; }
  // the words after the last one belong to all of them
  // "Cedar and Cedar Plus" are two names, and "Plus" belongs to the second one alone
  const tail = right.length > left.length && left.length === 1 && right[0].toLowerCase() !== left[0].toLowerCase() ? right.slice(1) : [];
  const say = x => [...l, ...x, ...r].join(' ');
  const names = [...items, right.slice(0, right.length - tail.length || 1)].map(x => x.join(' ').toLowerCase().replace(/["“”„«»]/g, '').replace(/^(?:the|an?)\s+/, ''));
  const within = a => names.filter(b => b !== a && (' ' + b + ' ').includes(' ' + a + ' '));
  return { nested: names.some(a => within(a).length), names: names.map(a => ({ name: a, longer: within(a) })), phrase: (left.join(' ') + m[0] + right.slice(0, right.length - tail.length || 1).join(' ')).toLowerCase().trim(), texts: [...items.map(x => ({ text: say([...x, ...tail]), tail: [...tail, ...act] })), { text: say(right), tail: [...tail, ...act] }] };
}

const FLUFF = /^(?:main|key|major|big|biggest|real|practical|essential|basic|core|fundamental|important|exact|hlavní|zásadní)$/i;
const mainly = ts => ts.filter(t => (t.name || t.id) && !t.soft);
// "how much is it, when does it open, and where is it": the comma in a row of questions parts them as the "and" at its end does. a row begins with a question, so
// "when it rains, when does it open" is none
const ASKING = String.raw`(?:(?:at|in|for|from|to|until|by|since) )?(?:(?:what|who|when|where|why|which|whose|how) (?:is|are|was|were|do|does|did|can|could|may|must|should|will|would|has|have|had)|how (?:much|many|long|old|far|often|big|large|tall|high|wide|deep|heavy|late|early|soon|fast))(?!\p{L})`, ROW = new RegExp(`^\\W*${ASKING}.*(?:,?\\s+and|[;?])\\s+(?:also\\s+)?${ASKING}`, 'iu'), COMMA = new RegExp(`,\\s+(?=${ASKING})`, 'giu');
export const inRow = q => ROW.test(q) ? q.replace(COMMA, ' and ') : q;
export function parseQuestion(question) {
  tongue = tongueOf(question); question = inRow(plainly(question));
  // "looking at the prerequisites, how old ...": where to look is said first, as a sentence of its own. a figure or a name in it is a condition
  const lead = /^\s*((?:looking|going|judging|reading|checking|according|based|referring|turning)\s+(?:(?:at|by|from|to|on|through|over|up|in)\s+)*(?:the|its|their|this|that|these|those)\s+[^,.?\d]{2,60}),\s+(?=\p{L})/iu.exec(question), told_ = lead && !/\s\p{Lu}/u.test(lead[1]) ? (question = question.slice(lead[0].length), lead[1].replace(/^\S+(?:\s+(?:at|by|from|to|on|through|over|up|in))*\s+/i, '')) : '';
  // who gets their money back has a refund
  question = question.replace(/(?<!\p{L})(?:(?:my|your|the|our|their|his|her|all)\s+)*money back(?!\p{L})/giu, 'a refund');
  // "according to the infobox": it says where to look, and is nothing the box itself would say
  const box = /,?\s*(?<!\p{L})(?:(?:according to|as (?:given|listed|shown|stated) in|(?:given|listed|shown|stated)? ?(?:in|by|from)|per|podle|v|ve) (?:the |its |this )?)(?:info ?box(?:es)?|fact ?box|side ?bar|quick facts|summary (?:box|table)|infobox\p{L}*)(?!\p{L}),?/iu, boxed = box.test(question); if (boxed) question = question.replace(box, ' ').replace(/\s+([?.])/g, '$1').trim();
  question = question.replace(/(?<!\p{L})a second time(?!\p{L})/giu, 'twice');
  const { ask, side } = request(question), parts = []; let q = ask;
  // "where and how do I return it" is two questions, and so is "who made it, and when?"
  q = q.replace(new RegExp(`^\\s*(${QW})\\s*(?:,|and|or|&|a|nebo)\\s+(?:and\\s+)?(${QW})\\s+(.*?)[?.]*$`, 'iu'), (m, a, b, rest) => /^(?:is|are|do|does|did|can|could|will|would|should|has|have)$/i.test(b) || /^(?:is|are|do|does|did|can|could|will|would|should|has|have)$/i.test(a) ? m : `${a} ${rest}\u2060? ${b} ${rest}\u2060?`);
  q = q.replace(new RegExp(`^\\s*(${QW})\\s+(.*?),?\\s+(?:and|a)\\s+(when|where|why|how|kdy|kde|proč|jak)[?.]*$`, 'iu'), (m, a, rest, b) => `${a} ${rest}? ${b} ${rest}?`);
  q = q.replace(/(?<=\p{Ll}.*\s)(Plus|Und)(?=\s)/gu, '$1\u2063');
  const pieces = q.split(new RegExp(`(?:\\s*[;?]\\s+(?:and\\s+)?|,?\\s+(?:and|plus|und|a${tongue ? '|' + TONGUES[tongue].and : ''})\\s+(?:also\\s+)?)(?=(?:(?:down |up |out )?(?:at|in|for|from|to|under|by|until|since|with|on|after|before|v|ve|na|o|od|do|za) )?(?:${QW}${/[ěřůčžšáíéý]|(?<!\p{L})(?:kdy|kde|jak|kolik)(?!\p{L})/iu.test(q) ? '|mohou|může|můžou|můžu|můžeme|smí|smějí|smíme|smím|lze|musím|musíme|musí|jsou|je' : ''}${tongue ? '|' + TONGUES[tongue].asks : ''})(?!\\p{L}))`, 'iu')).map(x => x.replace(/\u2063/g, '')).filter(x => WORD.test(x) && (WORD.lastIndex = 0, true));
  let topic = [];
  for (const piece of pieces) {
    // "and how must they be written": they are what the part before asked for
    if (parts.length && /(?<!\p{L})(?:they|them|their|these|those)(?!\p{L})/iu.test(piece)) { const last = parts.at(-1).terms.filter(t => !t.soft && !t.verb && !t.byKind && !t.opt && !t.num); topic = [...last.filter(t => t.want || !topic.includes(t)), ...topic.filter(t => !last.includes(t))].slice(0, 5); }
    const s = sides(piece);
    if (s) {
      const dims = wordsOf('x ' + s.dim).filter(t => !t.soft && !t.light && t.key !== 'x' && !FLUFF.test(t.word)).map(t => ({ ...t, w: .5, soft: true, dim: true, kind: attrKind(t.word) }));
      const extra = wordsOf('x ' + s.rest + ' ' + (/\s(?:of|in|on|for|from)\s+(?:the\s+)?(\p{Lu}[\p{L}\p{N}]*)\W*$/u.exec(s.b)?.[1] || '')).filter(t => !t.soft && !t.light && t.key !== 'x');
      s.b = s.b.replace(/\s(?:of|in|on|for|from)\s+(?:the\s+)?\p{Lu}[\p{L}\p{N}]*\W*$/u, '');
      // "new and make": a side that is one everyday word is meant as exactly that word
      const whole = x => { const l = wordsOf('x ' + x).filter(t => t.key !== 'x' && !t.light); return l.length || !/^[\p{L}\p{N}]+$/u.test(x) ? l : [{ word: x, key: x.toLowerCase(), id: true, strict: true, w: 1 }]; };
      const [a, b] = [whole(s.a), whole(s.b)], only = (x, y) => { const r = x.filter(t => !y.some(u => u.key === t.key)); return r.length ? r : x; };
      for (const [me, other, name] of [[a, b, s.a], [b, a, s.b]]) parts.push({ text: 'what ' + name + ' does', side: only(me, other).map(t => ({ ...t, word: t.word })), other: only(other, me), terms: [...me.map(t => ({ ...t, want: true })), ...extra.map(t => ({ ...t, w: .35, soft: true, about: t.name || t.id })), ...dims], kind: null, sideName: name });
      continue;
    }
    const refers = parts.length > 0 && /(?<!\p{L})(?:they|them|their|these|those|it|its)(?!\p{L})/iu.test(piece), from = parts.length;
    // "what are the price and storage limit of pro": two things to find, asked in one breath
    const co = /^((?:at |in |for )?(?:what|which|jak(?:ý|á|é|ou)\p{L}*|kter(?:ý|á|é|ou)\p{L}*)(?:\s+(?:is|are|was|were))?\s+(?:the\s+|its\s+)?)([\p{L}\p{N} .+-]+?)(?:,?\s+and\s+(?:the\s+|its\s+)?)([\p{L}\p{N} .+-]+?)(\s+(?:of|for|in|on|does|do|is|are|was|were|will|can|has|have|requirements?|needed|required)\b.*)?[?.]?$/iu.exec(piece);
    const heads = co && [co[2], co[3]], shared = co?.[4] || '';
    if (co && heads.some(h => attrKind(h.split(' ').at(-1))) && !(attrKind(heads[1].split(' ').at(-1)) && !attrKind(heads[0].split(' ').at(-1)) && /^\p{Lu}|\s\p{Lu}/u.test(heads[0])) && heads.every(h => h.split(' ').length <= 4) && (heads.some(h => h.split(' ').some(attrKind)) || /\b(?:are|were)\b/.test(co[1] + shared))) {
      const lead = co[1].trim() + ' ';
      for (const h of heads) parts.push(part(lead + h + shared, topic));
    } else {
      const both = /^(how (?:much|heavy|tall|long).*?)\b(weigh|cost)\s+and\s+(?:how (?:much|tall|long)\s+)?(weigh|cost)\b(.*)$/i.exec(piece);
      if (both) for (const v of [both[2], both[3]]) parts.push(part(both[1] + v + both[4], topic)); else {
        // "how old may quill and reed be at most": what is said of both comes after them, and goes with each
        const most = /^(\W*how old (?:can|may|must|should)\s.*\sbe)(\s+at (?:the )?most)(?!\p{L})(.*)$/iu.exec(piece), p = part(piece, topic), e = each(most ? most[1] : piece); if (most && e) e.texts = e.texts.map(x => ({ ...x, text: x.text + most[2] + most[3] })); parts.push(p);
        if (e) { p.phrase = e.phrase; p.nested = e.nested; p.each = e.texts.map((x, i) => { const o = part(x.text, topic); if (e.nested && e.names?.[i]?.longer.length) o.name = e.names[i]; for (const w of x.tail) { const t = o.terms.find(t => t.key === stem(w)); if (t && !t.soft && !t.byKind) t.opt = 'tail'; } if (p.kind && !o.kind) Object.assign(o, { kind: p.kind, of: p.of, strict: p.strict }); return o; }); }
      }
    }
    if (refers) for (const p of parts.slice(from)) p.refers = true;
    const all = parts.flatMap(p => p.side || p.terms); const rest = all.filter(t => !t.soft && !t.light && !t.byKind && !t.opt); topic = mainly(all); topic = [...topic, ...rest.filter(t => !topic.includes(t) && !t.verb && !t.want)].slice(0, 4); if (!topic.length) topic = rest.slice(0, 3);
  }
  // what was said before the question: only names, months, days and codes can bear on the answer
  if (side) for (const t of wordsOf(side)) if ((t.name && !t.num && !new RegExp(`(?:^|[.!?]\\s+)${t.word}`, 'u').test(side)) || t.id || closed(t.key) && !t.num) for (const p of parts) for (const x of [p, ...(p.each || [])]) if (x.terms.length && !x.terms.some(y => y.key === t.key)) x.terms.push({ ...t, w: t.w * .6, role: 'scene' });
  // and what was told may help to find the place, as long as nothing depends on it
  if (side) { const told = wordsOf('x ' + side).filter(t => t.key !== 'x' && !t.light && !t.soft && !t.num && !t.name && !t.id).slice(0, 8); for (const p of parts) for (const x of [p, ...(p.each || [])]) for (const t of told) if (x.terms.length && !x.terms.some(y => y.key === t.key)) x.terms.push({ ...t, w: t.w * .2, soft: true, told: true, role: 'scene' }); }
  if (told_) for (const t of wordsOf('x ' + told_).filter(t => t.key !== 'x' && !t.light && !t.soft)) for (const p of parts) for (const x of [p, ...(p.each || [])]) if (x.terms.length && !x.terms.some(y => y.key === t.key)) x.terms.push({ ...t, w: t.w * .2, soft: true, told: true, lead: true, role: 'scene' });
  // "my tent arrived broken, what am i supposed to do": then what was told is the question
  for (const p of parts) if (!p.terms.some(t => !t.soft && !t.light)) for (const t of p.terms) if (t.told) { t.told = t.soft = false; t.w *= 5; t.role = 'noun'; }
  // a part that is nothing but filler ("and why") leans on the words of the part before it
  parts.forEach((p, i) => { if (i && !p.terms.some(t => !t.soft)) p.terms = parts[i - 1].terms.map(t => ({ ...t, want: false })); });
  if (boxed) for (const p of parts) for (const x of [p, ...(p.each || [])]) x.boxed = true;
  return parts.filter(p => p.terms.length).length ? parts.filter(p => p.terms.length) : [part(q, [])];
}
