// what changes an answer. a page gives a price, an hour or a limit in one place, and three lines further down it says "on holiday weekends every
// pitch costs 4 more". the two are one answer, and nothing in the second line leans on the first: it has no "it" and no "however". what ties them
// is that both speak of the same kind of value, and that whoever the second one speaks of takes in the thing the first one is about. so each
// sentence is read for three things: what it changes, for whom, and when. it goes with an answer only where its "for whom" covers the thing that
// was asked about, by the build of this page: the thing itself, everybody and everything, or "every" of a sort that is no other thing here. a
// line about another thing stays where it is, however alike it looks. nothing is added up, both are shown as they stand.
// what a line does to a value (`how`): it is so much more or less (by), it is another one at a time of its own (instead), it comes on top for everybody
// (due), something is not in it (without), it is shut for a while (shut), it is told by the clock of one place (clock). whom it covers (`reach`): the same
// thing, all of the page, every one of a sort that is named here or in the head of the table (here, kind), the very thing it is added to (added)
import { sentences, stem, sameFamily, WORD, NEG } from './lex.js';
import { kindOf, gives, termsOf, wordsOf, degree } from './seek.js';
import { days, months } from './agree.js';
import { subjectOf, isBound, isGeneral, strangers, VERB } from './holds.js';

const r = s => new RegExp(`(?<!\\p{L})(?:${s})(?!\\p{L})`, 'iu'), words = s => typeof s === 'string' && s.match(WORD) || [];
// it says how much more or less, of a value that stands elsewhere. the figure hangs on that word: "4 euros more", "a supplement of 4", and not
// "more than 4" or "version 4 and later"
const BY = String.raw`more|extra|additional(?:ly)?|longer|shorter|later|earlier|surcharges?|supplements?|on top|higher|dearer|less|off|discount\p{L}*|cheaper|lower|reduced|reductions?|navíc|příplat\p{L}*|dražší|levněj\p{L}*|sle[vw]\p{L}*|déle|delší|kratší|později|dříve|mehr|weniger|länger|kürzer|zuschlag|aufpreis|teurer|rabatt|günstiger|supplément\p{L}*|de plus|de moins|en plus|réduction|suplemento|recargo|descuento|más|menos`, FIG = String.raw`(?:\p{Sc}\s?)?(?<![\p{L}\d.])\d[\d.,]*(?:\s?(?:%|\p{Sc})|p(?!\p{L}))?`, THAN = String.raw`(?!\s+(?:than|than\p{L}*|než|als|que|de\s+\d))`;
const HANGS = new RegExp(`${FIG}(?:\\s+(?!and|or|to)\\p{L}+){0,2}\\s+(?:${BY})(?!\\p{L})${THAN}|(?<!\\p{L})(?:${BY}|add(?:s|ed)?|plus|(?:up|rises?|raised|increase[sd]?|reduced|lowered|cut|extended) by|o)(?!\\p{L})${THAN}(?:\\s+(?!(?:and|or|than|als|než|que|bis|up|to)(?!\\p{L}))\\p{L}+){0,2}:?\\s+${FIG}`, 'iu'), PART = /(?<!\p{L})(?:half(?:[ -]price)?|halved|doubled?|twice (?:as|the)|zdarma|poloviční|zum halben preis|demi-tarif|a mitad de precio)(?!\p{L})/iu;
// a deadline or a bound is not "later" or "more"
const FIRM = /(?<!\p{L})(?:au plus (?:tard|tôt)|at (?:the )?(?:latest|earliest|most|least)|(?:no|not) (?:later|earlier|more|less|longer) than|nejpozději|nejdříve|spätestens|frühestens|a más tardar)(?!\p{L})/giu;
const HANGS_ON = r(BY + '|add|plus|only|just|charge|closed|shut|free');
// or it gives another one, for a time of its own
const TIMED = r(String.raw`(?:public |bank |school )?holidays?|holiday weekends?|weekends?|weekdays?|winters?|summers?|spring|autumn|(?:high|low|peak|off|main|quiet) ?-?season|season|evenings?|nights?|mornings?|easter|christmas|new year['’]?s?|víkend\p{L}*|svát\p{L}*|zim\p{L}{1,2}|lét[aoě]|sezón\p{L}*|feiertag\p{L}*|wochenend\p{L}*|winter|sommer|ferien|saison|jours fériés|week-end|hiver|été|festivos|fin de semana|invierno|verano`), SHUT = r(String.raw`closed|shut|closes?|no (?:entry|admission)|zavřen\p{L}*|geschlossen|fermé\p{L}*|cerrad\p{L}*`);
// shut for a while, whatever the hours say. "we" is the place itself
const STOPS = r(String.raw`closed|shut|suspended|not (?:open|run|running|operate|operating)|out of (?:service|order)|no (?:service|entry|admission)|zavřen\p{L}*|mimo provoz|geschlossen|gesperrt|außer betrieb|fermée?s?|cerrad[oa]s?`), WHILE = r(String.raw`until|till|further notice|at the moment|currently|temporarily|for now|this (?:week|month|season|year)|because of|due to|for (?:repairs?|renovations?|maintenance|works)|dokud|do odvolání|dočasně|bis|vorübergehend|derzeit|zurzeit|wegen|jusqu\p{L}*|actuellement|temporairement|hasta|temporalmente|actualmente`), SELF = /^\W*(?:we|our|the (?:site|venue|building|premises)|wir|nous|máme|jsme|estamos)(?!\p{L})/iu, OPEN = r(String.raw`open(?:s|ed|ing)?|closed?|shut|otevřen\p{L}*|otevír\p{L}*|geöffnet|offen|ouvert\p{L}*|abiert\p{L}*`);
const DAILY = r(String.raw`daily|every ?day|all (?:week|year)|(?:seven|7) days|always|all year round|denně|každý den|celoročně|täglich|jeden tag|ganzjährig|tous les jours|toute l['’]année|todos los días|todo el año`);
// what the figure is without, and by which clock the times are told
const SANS = r(String.raw`exclud(?:es?|ing)|excl\.?|(?:do|does|is|are|don['’]t|doesn['’]t|isn['’]t|aren['’]t) not includ(?:ed?|ing)|(?:don|doesn|isn|aren)['’]t includ(?:ed?|ing)|not included?|exclusive of|(?:is|are) extra|(?:není|nejsou) v ceně|n['’]est pas compris\p{L}*|no (?:está|están) incluid\p{L}*|before tax(?:es)?|plus vat|bez dph|nezahrnuj\p{L}*|neobsahuj\p{L}*|zzgl\.?|zuzüglich|nicht (?:enthalten|inbegriffen|inklusive)|non compris\p{L}*|hors taxes?|no incluy\p{L}*|sin iva`), CLOCKS = /(?<!\p{L})(?:times?|hours|we|časy|zeiten|uhrzeiten|heures|horas|horarios)(?!\p{L})[^.;]{0,40}?(?:(?<!\p{L})(?:UTC|GMT|CET|CEST|EST|EDT|PST|PDT|BST|time zone|timezone|local time|časové pásmo|místní čas\p{L}*|ortszeit|zeitzone|heure locale|hora local)(?!\p{L})|(?<!\p{L})(?-i:\p{Lu}\p{Ll}+) time(?!\p{L}))/iu;
// anybody and anything, with what sets them apart behind it: "anything taller than 2 metres pays double"
const WHOEVER = /^\W*(?:anything|anyone|anybody|everything|everyone|everybody|whoever|those|cokoli\p{L}*|kdokoli\p{L}*|kdo|wer|alles|jeder|celui|ceux|quien|todo lo)\s+(?!(?:is|are|costs?|pays?)(?!\p{L}))\p{L}+/iu;
// "breakfast is not included" names what is left out, and not what it is left out of: that is the price beside it
const LEFT = /(?<!\p{L})(?:(?:is|are|isn['’]t|aren['’]t)(?: not)? (?:included|extra)|nicht (?:enthalten|inbegriffen|inklusive)|n['’]est pas compris\p{L}*|no (?:está|están) incluid\p{L}*|není v ceně|nejsou v ceně)(?!\p{L})/iu;
// a part of the page for whatever holds for all of it
const LOOSE = /^\W*(?:(?:good|nice|worth) to know|(?:please )?note[sd]?|(?:house |general |our )*(?:rules|terms|conditions|information|info|notes)(?: (?:and|&) \p{L}+)?|important(?: \p{L}+)?|general|details|remarks?|extras?|surcharges?|supplements?|discounts?|exceptions?|news|notices?|before you (?:go|come|book|start)|(?:the )?(?:small|fine) print|drobn\p{L}* písm\p{L}*|kleingedrucktes|more|other|faq|questions|dobré vědět|pravidla|poznámk\p{L}*|důležité|podmínky|aktuality|příplatky|slevy|hinweise?|wichtig|gut zu wissen|regeln|aktuelles|zuschläge|à savoir|remarques?|conditions|bon à savoir|suppléments?|notas?|condiciones|información|importante|suplementos)\W*$/iu;
// every one of a sort
const EACH = String.raw`every|each|all|any|both|každ\p{L}*|všech\p{L}*|jede[rnms]?|alle[rn]?|chaque|tou(?:s|tes?)|cada|tod[oa]s`, QUANT = new RegExp(`(?<!\\p{L})(?:${EACH})\\s+(?:the |our |other |of |les |los |las )*(?:\\p{L}+\\s+)??$`, 'iu'), OVERALL = new RegExp(`(?<!\\p{L})(?:${EACH})\\s+(?:the |our |listed |les |los |las )*(?:prices?|fees?|rates?|charges?|costs?|amounts?|bookings?|orders?|reservations?|stays?|visits?|tickets?|loans?|hires?|rentals?|hours|times|opening times|limits?|cen\\p{L}*|objednáv\\p{L}*|preise?|buchung\\p{L}*|prix|réservations?|precios|reservas?)(?!\\p{L})|^\\W*(?:(?:our|the|these|listed) )?(?:prices|fees|rates|charges|hours|opening times|loans|limits)(?!\\p{L})|(?<!\\p{L})(?:everything|everywhere|(?:the )?whole (?:site|place|house|camp|building|page)|všechno|alles|tout|todo)(?!\\p{L})`, 'iu');
// a section with values of its own speaks of those, unless it says "all prices" or "the whole site"
const TOTAL = new RegExp(`(?<!\\p{L})(?:${EACH})\\s+(?:the |our |listed |les |los |las )*(?:prices?|fees?|rates?|charges?|costs?|fares?|tariffs?|hours|times|limits?|cen\\p{L}*|poplat\\p{L}*|preise?|gebühren|prix|tarifs|precios|tarifas)(?!\\p{L})|(?<!\\p{L})(?:everything|everywhere|(?:the )?(?:whole|entire) \\p{L}+|všechno|alles|tout|todo)(?!\\p{L})`, 'iu');
// what one may take or leave is no part of the price, and what is asked for or told of somebody is no rule
const MAYBE = r(String.raw`kann|können|peu\p{L}*|pued\p{L}*|optional|if you (?:like|want|wish)|on request|wish\p{L}*|want|choose|can|could|may|might|would|lost|fines?|deposits?|refund\p{L}*|save|was|were|used to|no longer|for example|e\.g|volitel\p{L}*|možn\p{L}*|lze|auf wunsch|optionnel\p{L}*|opcional\p{L}*`), POINTS = /^\W*(?:it|this|that|these|those|they|toto|tato|ten|dies\p{L}*|es|cela|ils|esto)(?!\p{L})/iu;
// the place as a whole: what is said of it holds for everything in it
const WHOLE = r(String.raw`(?:whole|entire|celý|celá|celé|ganze\p{L}*|tout l\p{L}*|todo el|toda la)\s+\p{L}+|everything|everywhere|všechno|vše|alles|tout|todo|all (?:buildings|areas|facilities|departments|parts)`), subjectText = s => { const w = words(s), last = subjectOf(s).at(-1); return last ? s.slice(0, s.indexOf(last) + last.length) : s.slice(0, w.length ? s.indexOf(w[Math.min(8, w.length - 1)]) : 0); };
// a charge that comes with every one of them, whoever asks for it: "a cleaning fee of 30 euros is charged for every stay"
const DUE = r(String.raw`(?:is|are) (?:due|charged|payable|added|levied|collected)|appl(?:y|ies) to|comes on top|účtuje se|připočítává se|wird (?:berechnet|erhoben|fällig)|est (?:due?|facturée?|perçue?)|se (?:cobra|añade)`), ALL = r(EACH);
// what nobody can leave out: "a compulsory insurance fee", "all guests also pay 3 for the lake"
const FORCED = r(String.raw`compulsory|mandatory|obligatory|povinn\p{L}*|obligatoire\p{L}*|obligatori\p{L}*`), PAYS = r(String.raw`(?:also|must|have to|has to) pays?|(?:také|navíc|musí) (?:platí|zaplatí|platit|zaplatit)|(?:zahlen|zahlt) (?:auch|außerdem|zusätzlich)|pa(?:ie|ient|yent) (?:aussi|en plus)`), forced = s => FORCED.test(s) || PAYS.test(s) && ALL.test(s);
const TO_ALL = new RegExp(`(?<!\\p{L})(?:for|to|on|with|per|za|na|ke?|für|auf|pour|sur|à|por|para)\\s+(?:${EACH})\\s+((?:\\p{L}+\\s+)?\\p{L}+)`, 'iu');
const ADDED_TO = /(?<!\p{L})(?:in addition to|on top of|added to|zusätzlich zu[mr]?|en plus d[eu]s?|además del?|navíc k)\s+((?:\p{L}+\s+){0,5}?\p{L}+)(?=\s*(?:[.,;:)]|$)|\s+(?:for|if|when|on|in|at|per)(?!\p{L}))/iu;
const ONCE = /(?<!\p{L})(?:in|since|until|before|from|v roce|im jahr|en) (?:1\d|20)\d\d(?!\d)|(?<!\p{L})than (?:today|now|last year|before)(?!\p{L})/iu;
const GONE = r(String.raw`was|were|used to|no longer|formerly|previously`);
const SMALL_ = /^(?:one|two|three|four|five|six|seven|eight|nine|ten|per|a|the|and|or|to|of|for|jeden|jedna|dvě|dva|tři|ein|eine|zwei|drei|une?|deux|trois|dos|tres|\d+)$/i;
const LONG = 900, readable = b => b.text && b.kind !== 'h' && b.kind !== 'pre' && b.kind !== 'caption' && !b.cells && !b.hidden && !b.edge && !b.data && !b.beside && !b.by && !b.hand && !b.option && b.aside !== 'quote', plain = b => readable(b) && b.text.length < LONG;
// "every message can have 100 more" gives the bound itself, and leaves nothing to choose
const MAY_HAVE = /(?<!\p{L})(?:can|may)\s+(?:have|hold|be|send|use|keep|last|take|store|carry)(?!\p{L})/giu;
// what was measured or seen is no rule
const SEEN = r(String.raw`shows?|showed|shown|seen|saw|median|average|on average|measured|improved?|improvements?|reduction in|benchmarks?|průměr\p{L}*|durchschnitt\p{L}*|moyenne|promedio`);
// "cancelled" is cancel, "travelling" is travel
const bagOf = s => { const out = new Set(wordsOf(s)); for (const w of [...out]) if (/([lpgtnmr])\1$/.test(w)) out.add(w.slice(0, -1)); return out; };
const stems = s => words(s).filter(w => w.length > 2 && !isGeneral(w)).map(stem), about = s => subjectOf(s).filter(w => !isGeneral(w)).map(stem);

const worth = (kind, s) => kind === 'money' ? gives('currency', s) : gives(kind, s);
const GETS = /(?<!\p{L})(?:gets?|buys?|receives?|enjoys?|have|has|rents?|hires?|dostan\p{L}*|bekomm\p{L}*|reçoi\p{L}*|reciben?)\s+((?:\p{L}+\s+){0,3}?\p{L}+)\s+(?:at|for|from|with|in|on|by|za|für|pour|por|\d|\p{Sc})/iu, BEHIND = /(?<!\p{L})(?:after|before|during|until|since|from|to|for|of|in|on|at|with|without|over|under|by|near|po|před|do|od|na|v|ve|s|bez|nach|vor|für|mit|ohne|après|avant|pour|avec|para|con|sin)(?!\p{L})/iu;
// the nouns a sentence begins with, up to its first preposition or verb: "rides after midnight cost" is about rides
function nounsOf(s) { const L = subjectOf(s); if (!L.length) return []; const at = s.indexOf(L[0]), rest = s.slice(at), cut = BEHIND.exec(rest)?.index ?? rest.length; return words(rest.slice(0, cut)).filter(w => L.includes(w) && !isGeneral(w)); }
// where the verb is not known or a time stands in front, the thing is looked for in what comes before the figure: "drivers earn 3 more", "on premiere
// nights every seat costs". null: the line points back, and at what is not seen from here
export const ANY_OF = new RegExp(`(?<!\\p{L})(?:${EACH})\\s+(?:(?:the|our|other|of|les|los|las)\\s+)*(\\p{L}{3,})(?:\\s+(\\p{L}{3,}))?`, 'iu');
const WHEN = w => TIMED.test(w) || days(w).size > 0 || months(w).size > 0;
function thingsOf(s) {
  const every = ANY_OF.exec(s)?.slice(1).filter((w, k) => w && !(k && VERB.test(w)) && !WHEN(w) && !isGeneral(w)) || []; if (every.length) return every; const t = s.replace(/^\W*(?:on|in|at|during|over|after|before|with|from|o|v|ve|na|po|při|am|an|im|in|bei|mit|nach|le|en|pendant|avec|los|con|durante)\s+(?:(?:the|a|an|den|der|dem|les|la|el)\s+)?\p{L}+/iu, ' '), cut = t.search(/[\d\p{Sc}]/u), front = cut < 0 ? t : t.slice(0, cut);
  if (/(?<!\p{L})(?:it|they|this|these|that)(?!\p{L})/iu.test(front)) return null; return words(front).filter(w => w.length > 2 && !isGeneral(w) && !WHEN(w) && !VERB.test(w) && !SUM.test(w) && !HANGS_ON.test(w));
}
// "41 euros a night" is a price by the night, and none for the evening
const PER = /(?<=\d\D{0,12})(?:\s(?:a|an|per|each|every|the|pro|par|por|za|la)|\s?\/)\s*(?:night|evening|morning|season|weekend|summer|winter|nacht|abend|nuit|soir|noche|noc)(?!\p{L})/giu;
// a value that held once, or no more, is none of today's
export const passed = s => ONCE.test(s) || GONE.test(s);
// is a sentence such a change, for the kind of value that was asked for
function changes(kind, s) {
  if (/\?\W*$/.test(s) || s.length > 260 || ONCE.test(s)) return ''; s = s.replace(PER, ' '); const by = HANGS.test(s.replace(FIRM, ' '));
  if (kind === 'money') { if (SANS.test(s) && s.length < 160) return 'without'; if (ADDED_TO.test(s) && gives('currency', s)) return 'by'; if ((DUE.test(s) && ALL.test(s) || forced(s) && !MAYBE.test(s)) && gives('currency', s) && !/(?<!\p{L})(?:lost|late|damag\p{L}*|broken|if|unless|fines?)(?!\p{L})/iu.test(s)) return 'due'; if (MAYBE.test(s)) return ''; if (by && (gives('currency', s) || /\d\s?(?:%|(?:p|ct|cents?|pence|haléř\p{L}*|rappen|centimes?|céntimos?)(?!\p{L}))/iu.test(s)) || PART.test(s) && (ALL.test(s) || WHOEVER.test(s) || nounsOf(s).length)) return 'by'; return TIMED.test(s) || days(s).size || months(s).size ? gives('currency', s) || /(?<!\p{L})free(?!\p{L})/iu.test(s) ? 'instead' : '' : ''; }
  if (kind === 'time' && STOPS.test(s) && WHILE.test(s)) return 'shut'; if (kind === 'time' && CLOCKS.test(s) && s.length < 160) return 'clock';
  if (kind === 'time') return (TIMED.test(s) || days(s).size || months(s).size) && (gives('time', s) || SHUT.test(s) || by && gives('duration', s)) ? 'instead' : '';
  if (kind === 'duration' || kind === 'number' || kind === 'length' || kind === 'weight' || kind === 'bytes') return !MAYBE.test(s.replace(MAY_HAVE, ' ')) && !SEEN.test(s) && by && gives(kind, s) ? 'by' : '';
  return '';
}
// has the question a word of its own in front of that noun: "the marlow ferry", and not "a ferry"
const PLAIN_ = /^(?:the|does|did|are|and|for|with|your|our|per|one|this|that|how|what|when|which|cost|costs|much|many|long|rent|hire|book|buy|on|in|at|of|to|a|an|is|my)$/i;
const frontOf = (q, noun) => { const W = words(q), at = W.findIndex(w => stem(w) === stem(noun)), out = []; for (let i = at - 1; i >= 0 && out.length < 3 && !PLAIN_.test(W[i]); i--) out.push(W[i]); return out; }, fronted = (q, noun) => frontOf(q, noun).some(w => w.length > 2 && !isGeneral(w));
// "the senior pass" is not "the standard entrance pass": both have words in front of the same noun, and share none
const apart = (q, phrase) => { const W = words(phrase); while (W.length > 1 && SUM.test(W.at(-1))) W.pop(); const front = frontOf(q, W.at(-1) || ''), its = W.slice(0, -1).filter(w => !PLAIN_.test(w)).map(stem); return front.length > 0 && its.length > 0 && !front.some(w => its.includes(stem(w))); };
// "every booking" is every one of its own place. where a line stands under the heading of another thing, or says itself that it is for another
// place, however wide it begins, it is not said of what was asked. a heading that names a matter ("payment"), a time or what the line is about
// ("dogs", "with a dog") is no other thing, and "the whole site" says that it goes beyond its heading
const MATTER = /^(?:pay\p{L}*|book\p{L}*|reserv\p{L}*|order\p{L}*|cancel\p{L}*|polic\p{L}*|terms?|rules?|conditions?|tax\p{L}*|fees?|charges?|costs?|prices?|rates?|surcharges?|supplements?|discounts?|deliver\p{L}*|shipping|season\p{L}*|holidays?|opening|hours|times|arriv\p{L}*|check|contact|getting|good|know|notes?|info\p{L}*|general|important|extras?|practical|details|plat\p{L}*|cen\p{L}*|poplat\p{L}*|objedn\p{L}*|podmín\p{L}*|zahl\p{L}*|buch\p{L}*|preis\p{L}*|paiement\p{L}*|tarif\p{L}*|réserv\p{L}*|pag\p{L}*|precio\p{L}*|reserva\p{L}*)$/iu;
const COUNTER = /^(?:door|gate|desk|counter|office|box|reception|checkout|till|bus|driver|spot|same|price|end|day|date|time|moment|first|second|last|next|night|event|case|house|site|place|person|people|group|head|bill|invoice|total|top|list|table|above|below|following)$/iu;
const WITHIN = /(?<!\p{L})(only|just|solely|exclusively|pouze|jen|nur|seulement|uniquement|solo|sólo|solamente)?\s*(in|at|aboard|on|inside|within|of|for|to|from|with|v|ve|na|pro|im|am|auf|für|dans|au|à|pour|en|para)\s+(the |our |its |der |die |das |dem |den |la |le |les |el |los |las )?((?:(?!(?:and|or|but|is|are|was|when|if|on|in|at|for|from|to|with|per|by|until|after|before|that|which|who|as|only|costs?|pays?|rises?|und|oder|et|ou|y|a|nebo)(?!\p{L}))[\p{L}'’-]+\s*){1,4})(only)?/giu;
// a heading that names no matter and no thing that the page has a value of ("odds and ends", "from ida") leaves open whether the line is said of that alone. with
// `open` such a heading is told there, and is no reason to keep the line back
const isThing = (ix, kind, h, j) => ix.B.some((x, k) => k !== j && x.text && x.kind !== 'h' && !x.edge && !x.hidden && (x.path || []).includes(h) && sentences(x.text).some(s => gives(kind, s) && !changes(kind, s))) || (H => ix.B.some((x, k) => k !== j && !x.edge && !x.hidden && (x.cells || x.kind === 'li' && /^[^.]{2,40}:\s/.test(x.text)) && stems(x.cells ? x.cells[0] || '' : x.text.split(':')[0]).some(w => H.includes(w))))(stems(h).filter(w => !isGeneral(w)));
// what the lines `given` are about, the headings that line j has and they do not, and those of them that name something nobody asked about
function around(ix, q, given, j, s) {
  const { B } = ix, b = B[j], T = termsOf(ix, q).filter(t => !t.kind), hits = i => { const bag = bagOf([B[i].text, B[i].label || '', ...(B[i].path || []).slice(1)].join('\n')); return T.filter(t => degree(t, x => bag.has(x)) >= .7).length; }, G = given.filter(i => B[i] && i !== j && B[i].kind !== 'h'), most = Math.max(0, ...G.map(hits)), A = G.filter(i => hits(i) === most), known = bagOf([q, ix.doc?.title || '', ...A.flatMap(i => [B[i].cells ? B[i].cells[0] || '' : sentences(B[i].text)[0] || '', B[i].label || '', ...(B[i].path || [])])].join('\n')), knows = w => wordsOf(w).some(x => known.has(x)) || known.has(stem(w)), wide = WHOLE.test(s), heavy = t => words(t).filter(w => w.length > 2 && !isGeneral(w) && !WHEN(w) && !/^\d/.test(w)), own = bagOf(s);
  const heads = (b.path || []).filter((h, k) => k > 0 || !B.some(x => x.kind === 'h' && x.level === 1 && x.text === h)).filter(h => !A.some(i => (B[i].path || []).includes(h)));
  return { B, b, A, knows, wide, heavy, own, heads, strange: heads.filter(h => { const W = heavy(h); return W.length && !LOOSE.test(h) && !W.some(w => MATTER.test(w)) && !W.some(w => knows(w) || wordsOf(w).some(x => own.has(x) || [...own].some(y => sameFamily(x, y, false) >= .75))); }) };
}
// another value of the same thing, under the heading of something that nobody asked about: that heading, or ''
export const elsewhere = (ix, q, given, j, s) => around(ix, q, given, j, s).strange[0] || '';
export function confined(ix, q, given, j, s, open = null) {
  if (!ALL.test(s) && !OVERALL.test(s)) return '';
  const { B, A, knows, wide, heavy, strange } = around(ix, q, given, j, s);
  if (!wide) for (const h of strange) { if (open && !isThing(ix, kindOf(q), h, j)) open.under = h; else return h; }
  // what stands behind "every booking" and narrows it. "every shed on the north side" is some of the sheds that were asked about, and stays
  const all = new RegExp(`(?<!\\p{L})(?:${EACH})(?!\\p{L})`, 'iu').exec(s); if (!all) return ''; const its = heavy(words(s.slice(all.index + all[0].length)).slice(0, 2).join(' '))[0], asks = bagOf([q, ...A.map(i => B[i].cells ? B[i].cells[0] || '' : B[i].text.split(':')[0].slice(0, 60))].join('\n')), self = !!its && (wordsOf(its).some(x => asks.has(x)) || asks.has(stem(its))); const named = new Set(); B.forEach((x, k) => { if (x.edge || x.hidden || k === j) return; for (const w of x.kind === 'h' ? heavy(x.text) : x.cells ? heavy(x.cells[0] || '') : x.kind === 'li' && /^[^.]{2,40}:\s/.test(x.text) ? heavy(x.text.split(':')[0]) : []) named.add(stem(w)); });
  for (const m of s.slice(all.index).matchAll(WITHIN)) { const W = heavy(m[4]).filter(w => !COUNTER.test(w)), off = W.filter(w => !knows(w)); if (!off.length) continue; const spot = /^(?:in|at|aboard|on|inside|within|of|v|ve|na|im|am|auf|dans|au|à|en)$/i.test(m[2]); if (off.some(w => named.has(stem(w))) || !self && m[3] && (m[1] || m[5] || spot)) return m[4].trim(); }
  return '';
}
const QUANTS = r(EACH);
// by what a value is counted: "per hour", "a night"
const BY_THE = /(?<=\d[^\d.]{0,24})(?:(?<!\p{L})(?:per|an?|each|every|za|pro|par|por)\s+|\/\s?)(\p{L}{3,})/giu;
const hitting = (ix, q) => { const T = termsOf(ix, q).filter(t => !t.kind && t.n); return { T, hit: s => { const bag = bagOf(s); return T.filter(t => degree(t, x => bag.has(x)) >= .7).length; }, asked: new Set(T.flatMap(t => [...t.forms].filter(([, f]) => f >= .9).map(([x]) => x))) }; };
function statements(ix, kind, A, hit, but = () => false) {
  const { B } = ix, all = A.flatMap(i => { const b = B[i], side = [b.label || '', b.cells && ix.table.has(b.table) ? B[ix.table.get(b.table)].text : ''].join('\n'); return (b.cells ? [b.text] : sentences(b.text)).filter(s => !but(s)).map(s => ({ i, s, h: hit(s + '\n' + side), v: worth(kind, s) || !!b.cells || worth(kind, b.path?.at(-1) || ''), sub: b.cells ? stems(b.cells[0] || '') : [...about(s), ...stems(b.label || '')] })); }), fit = all.some(x => x.v) ? all.filter(x => x.v) : all, top = Math.max(...fit.map(x => x.h)); return fit.filter(x => x.h === top);
}
// which value does a line change, where the page gives more than one of a kind. what ties it to a value are the words the two share. if all that ties it to the
// answer ties it to another value too, and something more does, it is said of that one: '' (the climbing wall, the hours that a battery lasts). it is said of
// the answer where that is proved, 'its': it names the thing, more ties it to that than to any other, it is said of every one, or there is no other value it could mean. what is left may be 'either'.
// a day or an hour ties nothing, it may be the time that the line is about, unless the value is counted by it
const tie = t => new Set([...words(t).filter(w => w.length > 2 && (!isGeneral(w) || isBound(w)) && !WHEN(w) && !HANGS_ON.test(w) && !gives('duration', '2 ' + w)).map(stem), ...[...t.matchAll(BY_THE)].map(m => `per ${stem(m[1])}`)]);
function ownerOf(ix, kind, own, asked) {
  const { B } = ix, over = i => [B[i].label || '', ...(B[i].path || []).slice(1)].join('\n'), its = tie(own.map(x => x.s + '\n' + over(x.i)).join('\n')); let rest;
  return (j, s) => {
    rest ||= B.flatMap((b, i) => b.edge || b.hidden || !b.text || b.kind === 'h' || b.head ? [] : (b.cells ? [b.text] : sentences(b.text)).filter(t => !own.some(x => x.i === i && x.s === t) && worth(kind, t) && !changes(kind, t)).map(t => ({ under: b.under, W: tie(t + '\n' + over(i)) })));
    const every = QUANTS.test(s) || OVERALL.test(s) || WHOLE.test(s), S = [...tie(s)].filter(w => !every || !w.startsWith('per ') && !gives(kind, '1 ' + w)), mine = S.filter(w => its.has(w)), here = own.some(x => B[x.i].under === B[j].under); let more = mine.length > 0;
    for (const R of rest) { const theirs = S.filter(w => R.W.has(w)); if (theirs.length >= mine.length || theirs.some(w => !mine.includes(w))) more = false; if (!mine.every(w => theirs.includes(w))) continue; if (theirs.length > mine.length || !every && !here && R.under === B[j].under) return ''; }
    return every || more || mine.some(w => asked.has(w)) || !rest.some(R => !here || R.under === B[j].under) ? 'its' : 'either';
  };
}
// a sure reply to a question with a condition, "for members", that has the condition only in a line about another value, or in one that
// may be about either: { cond, whose }, or null
export function astray(ix, q, given) {
  const { B } = ix; for (const { rest, cond } of parted(q)) {
    const kind = kindOf(rest); if (!['money', 'time', 'duration', 'number', 'length', 'weight', 'bytes'].includes(kind)) continue; const G = given.filter(i => B[i]?.text && B[i].kind !== 'h' && !B[i].head), change = s => /^(?:by|instead)$/.test(changes(kind, s)), C = G.flatMap(i => B[i].cells ? [] : sentences(B[i].text).filter(s => change(s) && meets(ix, cond, s)).map(s => ({ i, s }))); if (!C.length) continue;
    const { hit, asked } = hitting(ix, rest), own = statements(ix, kind, G, hit, change).filter(x => x.v && x.h); if (!own.length) continue;
    // "for the singing lesson" is the thing itself and no condition, where a value stands with it or under it
    if (G.some(i => (B[i].cells ? [B[i].text] : sentences(B[i].text)).some(s => !change(s) && worth(kind, s) && meets(ix, cond, [s, B[i].label || '', ...(B[i].path || []).slice(1)].join('\n'))))) continue; const of = ownerOf(ix, kind, own, asked); const whose = C.map(x => of(x.i, x.s)); if (whose.every(x => !x)) return { cond, whose: '' }; if (whose.every(x => x !== 'its')) return { cond, whose: 'either' }; }
  return null;
}
// the lines that change what lines `given` say in answer to q. each: { i, s, how }
// sentence n of a paragraph with … for what is left out, set into what was printed of it before
function spliced(S, n, was = '') {
  const s = S[n].trim(), a = n ? '… ' : '', z = n < S.length - 1 ? ' …' : ''; if (!was) return a + s + z;
  const first = S.findIndex(x => was.includes(x.trim())); return first > n ? `${a}${s} … ${was.replace(/^…\s*/, '')}` : `${was.replace(/\s*…$/, '')} … ${s}${z}`;
}
// `seen`: what was printed of a paragraph that was cut, by its place. what everybody has to pay may stand in the part that was left out
export function turns(ix, q, given, { kind = kindOf(q), seen = new Map() } = {}) {
  if (ASKS_MORE.test(q)) return []; const { B } = ix; if (kind === 'date' && given.some(i => B[i] && gives('time', B[i].text))) kind = 'time'; if (POLAR.test(q) && OPEN.test(q)) kind = 'time'; if (!['money', 'time', 'duration', 'number', 'length', 'weight', 'bytes'].includes(kind)) return []; const A = given.filter(i => B[i]?.text && B[i].kind !== 'h' && !B[i].head && !B[i].by); if (!A.length) return []; const has = new Set(given), { T, hit, asked } = hitting(ix, q);
  // the very statements that answer, and what they are about: the sentence with most of the question, or the name of the row
  const own = statements(ix, kind, A, hit); if (!own.length || kind === 'money' && !own.some(x => x.v)) return []; if (kind === 'time' && POLAR.test(q) && !own.some(x => x.v || DAILY.test(x.s) || days(x.s).size || months(x.s).size)) return [];
  const valued = new Set(B.flatMap((b, i) => has.has(i) || !plain(b) ? [] : sentences(b.text).filter(s => gives(kind, s) && !changes(kind, s)).map(s => stem(nounsOf(s).at(-1) || '')))), mine = new Set([...own.flatMap(x => x.sub), ...own.flatMap(x => (B[x.i].path || []).slice(1).flatMap(stems)).filter(w => !valued.has(w))]);
  // the other things of this page: what has a heading, a row or a statement of its own with such a value. a word of the title is about the
  // whole page only where it is not the name of one thing on it: "all pools" is not said of the gym of the pool
  // the head over the names of the rows says what they all are: under "vehicle" stands the car, and "every vehicle" takes it in
  const kinds = new Set(own.flatMap(x => { const h = B[x.i].cells && ix.table.get(B[x.i].table); return h !== undefined && h !== false && h !== x.i ? stems(B[h].cells?.[0] || '') : []; })); for (const w of kinds) mine.add(w);
  const others = new Set(), other = L => L.forEach(w => { if (!mine.has(w) && !asked.has(w)) others.add(w); }), priced = new Set(); B.forEach(b => { if (b.edge || b.hidden) return; if (b.kind === 'h') { if (b.level !== 1) other(stems(b.text)); return; } if (b.cells) { other(stems(b.cells[0] || '')); if (gives(kind, b.text) || /\d/.test(b.text)) priced.add(b.under); return; } if (b.kind === 'dt') other(stems(b.text)); if (!plain(b)) return; for (const s of sentences(b.text)) if (gives(kind, s) && !changes(kind, s)) { other(about(s)); priced.add(b.under); } });
  for (const w of [ix.doc?.title || '', ...own.map(x => B[x.i].path?.[0] || '')].flatMap(stems)) if (!others.has(w)) mine.add(w); const known = w => mine.has(stem(w)) || asked.has(stem(w)) || wordsOf(w).some(x => asked.has(x));
  // "lístek" and "lístky" are one thing. a word that is only alike keeps a line out, and never brings one in
  const alike = (a, b) => { let n = 0; while (n < a.length && a[n] === b[n]) n++; return n > 3 && n >= Math.max(a.length, b.length) * .6; }, isOther = w => others.has(stem(w)) || [...others].some(o => alike(o, stem(w)));
  // a word that stands in the statement of another thing, and in none of these: "anyone alone in a cabin" is about the cabins
  const near_ = bagOf([q, ...own.map(x => x.s), ...own.flatMap(x => (B[x.i].path || []).slice(1))].join('\n')), theirs = new Set(B.flatMap((b, i) => has.has(i) || !plain(b) ? [] : sentences(b.text).filter(s => gives(kind, s) && !changes(kind, s)).flatMap(s => words(s).filter(w => w.length > 3 && !isGeneral(w) && !VERB.test(w) && !WHEN(w) && !SUM.test(w) && !gives(kind, '1 ' + w)).map(stem))).filter(w => !near_.has(w)));
  const D = days(q), M = months(q), out = [], belongs = ownerOf(ix, kind, own, asked);
  // of a long paragraph only what everybody has to pay is read, and that sentence of it is what is shown
  B.forEach((b, j) => { const was = seen.get(j); if (has.has(j) && was === undefined || !readable(b)) return; const S = sentences(b.text), long = was !== undefined || !plain(b); for (const [n, s] of S.entries()) { const how = changes(kind, s); if (!how || long && how !== 'due' || was?.includes(s.trim()) || own.some(x => x.s === s) || POINTS.test(s) && !WHOEVER.test(s)) continue;
    const d = days(s), m = months(s); if (D.size && d.size && ![...D].some(x => d.has(x)) || M.size && m.size && ![...M].some(x => m.has(x))) continue;
    // for whom: nobody by name, the thing itself, or every one of a sort
    // "rides after midnight" are rides: what stands behind the noun is the condition, and it is shown. "members get books for 15 % less" is told of the books
    // "a compulsory insurance fee" names the fee, and who pays it stands in front
    const to = how === 'due' && TO_ALL.exec(s)?.[1], fee = how === 'due' && !to && forced(s) ? s.slice(s.search(FORCED.test(s) ? FORCED : PAYS)) : '', own_ = nounsOf(s), told = to ? words(to).filter(w => w.length > 2 && !isGeneral(w)) : subjectOf(s).filter(w => !isGeneral(w)), self = how === 'shut' && SELF.test(s) || how === 'clock' || how === 'by' && WHOEVER.test(s), blind = !to && !self && !told.some(w => !WHEN(w)) && !WHOLE.test(s) && !OVERALL.test(s), heads_ = self ? [] : blind ? thingsOf(s) : told; // a list entry ("adult: 64, updated in august", "an unofficial pass with 25 % discounts") is no rule about what stands above it
    if (!heads_ || blind && !fee && (/^\W*(?:an?|eine?|une?|una)\s/iu.test(s) || how === 'instead' && !heads_.length && !WHEN(s.slice(0, Math.max(0, s.search(/\d/)))))) continue; const same = to || blind || !own_.length ? heads_.some(known) : known(own_.at(-1)), far = (self || same ? [] : to || blind ? heads_ : fee ? told.filter(w => !known(w)) : [...new Set(strangers(s, known))]).filter(w => !fee.includes(w)); const got = GETS.exec(s)?.[1]; if (got && !ALL.test(got) && words(got).some(w => w.length > 2 && !isGeneral(w) && !known(w))) continue;
    // "the tern ferry leaves at 9:40 on sundays" is another ferry than the marlow one: a name in front of the same noun, or another word where the question has
    // one of its own. "large tents cost 4 more" is told of some of the tents and stays
    const front = same && !to && !blind ? own_.slice(0, -1).filter(w => !known(w) && !TIMED.test(w)) : []; if (front.length && (how === 'instead' || front.some(w => /^\p{Lu}/u.test(w) && !s.trimStart().startsWith(w)) || fronted(q, own_.at(-1)))) continue;
    const onto = ADDED_TO.exec(s)?.[1], base_ = onto && words(onto).filter(w => w.length > 2 && !isGeneral(w)); if (onto && apart(q, onto) || self && how === 'by' && words(s).some(w => theirs.has(stem(w)))) continue; let reach = base_?.length && base_.every(known) && (!own.some(x => x.sub.some(w => asked.has(w))) || base_.some(w => { const bag = new Set(wordsOf(w)); return T.some(t => degree(t, x => bag.has(x)) >= .7) || own.some(x => x.sub.includes(stem(w))); })) ? 'added' : ''; if (reach) ; else if (kinds.size && (ANY_OF.exec(s)?.slice(1) || []).some(w => w && kinds.has(stem(w)))) reach = 'kind'; else if (!far.length) reach = same ? 'same' : 'all'; else if (WHOLE.test(subjectText(s))) reach = 'all'; else if (how !== 'instead' || TIMED.test(s) || d.size || m.size) { const at = s.toLowerCase().indexOf(far[0].toLowerCase()); if (QUANT.test(s.slice(0, at)) && !far.some(isOther)) reach = 'here'; } const named = how === 'without' && subjectOf(s).some(w => known(w) || wordsOf(w).some(x => asked.has(x))); if (how === 'without' && !reach && (named || LEFT.test(s) && own.some(x => B[x.i].under === b.under))) reach = 'all'; if (!reach) continue;
    const near = own.some(x => { const a = B[x.i]; return a.under === b.under || (b.path || []).length < (a.path || []).length && (b.path || []).every((p, k) => p === a.path[k]); }); if (onto && !near && reach !== 'added') continue; if (!near && reach !== 'kind' && !(reach === 'added' && own.some(x => (B[x.i].path || []).length > 1 && (B[x.i].path || []).slice(0, -1).every((p, k) => p === b.path?.[k])))) { const head = B[b.under]?.text || '', loose = LOOSE.test(head) || how === 'by' && stems(head).length > 0 && stems(head).every(w => mine.has(w) || asked.has(w)); if (how === 'without' && reach !== 'same' && !OVERALL.test(s) && !TOTAL.test(s) && !named) continue; if (how === 'shut' && reach === 'all' && !SELF.test(s)) continue; if (loose || how === 'shut' && !priced.has(b.under)) ; else if (reach === 'here' || reach === 'all' && !(priced.has(b.under) ? TOTAL : OVERALL).test(s) || priced.has(b.under) && stems(head).some(w => others.has(w)) && !TOTAL.test(s)) continue; }
    const open = {}; if (how !== 'clock' && how !== 'shut' && reach !== 'added' && confined(ix, q, own.map(x => x.i), j, s, open)) continue;
    const of = (how === 'by' || how === 'instead') && reach !== 'added' && reach !== 'kind' ? belongs(j, s) : 'its'; if (!of) continue;
    out.push({ i: j, s, ...(long ? { was, cut: spliced(S, n, was) } : {}), how, reach, near, its: of === 'its' && !open.under, ...(open.under ? { under: open.under } : {}) }); break; } });
  return out.sort((a, b) => b.near - a.near || a.i - b.i);
}
// the condition at the end or the beginning of a question, "on a holiday weekend", and the question without it
const PHRASE = /(?<!\p{L})(?:on|in|during|at|over|for|with|when|if|after|before|from|o|v|ve|na|při|během|pro|s|am|im|an|bei|während|mit|für|pendant|en|le|avec|pour|durante|los|con|para)(?!\p{L})/giu;
export function parted(q) {
  const t = q.trim().replace(/[?\s]+$/, ''), out = []; const lead = /^\W*((?:on|in|during|at|over|for|with|when|if|after|before|o|v|ve|na|při|am|an|im|pendant|en|durante|los)\s[^,]{3,60}),\s*(.{8,})$/iu.exec(t); if (lead) out.push({ rest: lead[2] + '?', cond: lead[1] });
  for (const m of t.matchAll(PHRASE)) if (m.index > 8 && t.length - m.index > 5 && words(t.slice(m.index)).length < 8) out.push({ rest: t.slice(0, m.index).trim().replace(/,$/, '') + '?', cond: t.slice(m.index) }); return out.slice(0, 4);
}
// is it a time, and so no other thing: "on christmas eve", and not "for a dog" or "for bittern"
export const timely = cond => TIMED.test(cond) || days(cond).size > 0 || months(cond).size > 0 || /(?<!\p{L})(?:eve|day|week|month|year|noon|midday|midnight|štědrý|heiligabend)(?!\p{L})/iu.test(cond);
// does a line say that very condition, in every word that carries it
export function meets(ix, cond, s) { const T = termsOf(ix, cond).filter(t => !t.kind && !/^(?:the|a|an|on|in|at|for|with|when|if|is|it|my|i|we|you|does|do|per|of|to)$/i.test(t.word)), bag = bagOf(s); return T.length > 0 && T.every(t => degree(t, x => bag.has(x)) >= .9) && (/\d/.test(cond) ? (cond.match(/\d+/g) || []).every(n => new RegExp(`(?<!\\d)${n}(?!\\d)`).test(s)) : true) && !(NEG.test(cond) && !NEG.test(s)); }

// a bare figure in a table is a price where the page says so elsewhere: "canoe | 8 | 30" under "fees", and at the top "all prices are in euros".
// the row has to be the only one, with every word of the question in it, in the head of its table or in the headings over it. what is due for
// it on top, or handed back later, stands beside it and takes nothing away
const SUMS = String.raw`prices?|costs?|rates?|fees?|charges?|fares?|tariffs?|amounts?|cen[ay]|ceník|poplatk\p{L}*|sazb\p{L}*|preise?|gebühren|prix|tarifs?|precios?|tarifas?`, SUM = r(SUMS), COINS = String.raw`(?:USD|EUR|GBP|CZK|Kč|CHF|PLN|SEK|NOK|DKK|HUF|RON|JPY|AUD|CAD|NZD|dollars?|euros?|pounds?|crowns?|kron\p{L}*|korun\p{L}*|euro|eur[ea]ch|francs?|yen|rupees?|\p{Sc})`, IN_COINS = new RegExp(`^\\W*(?:(?:all|every|the|these|our|any|listed|shown|všechny|uvedené|naše|alle|die|unsere|tous|toutes|les|nos|todos|los|nuestros)\\s+)*(?:${SUMS})(?:\\s+(?:here|below|above|listed|shown|quoted|and (?:${SUMS})))*\\s*(?:(?:are|is|jsou|je|sind|sont|están|son)\\s+)?(?:(?:given|shown|quoted|stated|listed|uveden\\p{L}*|angegeben|indiqués?|expresados?)\\s+)?(?:(?:per|za|pro|par|por)\\s+\\p{L}+(?:\\s+and\\s+\\p{L}+)?,?\\s+)?(?:in|v|en)\\s+(?:\\p{L}+\\s+)?(${COINS})(?!\\p{L})`, 'iu'), UNPRICED = new RegExp(`^(?:“[^”]*”: )?(?:it does not (?:mention|give) (?:(?:a price|${SUMS})(?:, |$))+|the line about it does not give a price|it is about “money that is given back”, and the question does not ask for that)$`, 'iu');
// over such a figure stands a time, a person or a word for a price. "seats" or "length" over it says that it is something else
const SPAN = r(String.raw`hours?|half|days?|nights?|weeks?|months?|years?|minutes?|full|whole|single|return|first|next|each|further|hodin\p{L}*|den|dny|dní|noc\p{L}*|týden|týdn\p{L}*|měsíc\p{L}*|rok|stunden?|tage?|nächte?|nacht|wochen?|monate?|jahre?|heures?|jours?|nuits?|semaines?|mois|horas?|días?|noches?|semanas?|mes(?:es)?`), columned = (c, q) => SUM.test(c) || words(c).every(w => SPAN.test(w) || SMALL_.test(w) || isGeneral(w) || WHEN(w) || wordsOf(q).some(x => wordsOf(w).includes(x)));
export function counted(ix, q, u, at) {
  if (kindOf(q) !== 'money' || !u.why.length || !u.why.every(w => UNPRICED.test(w)) || u.missing?.some(w => w !== 'a price' && !SUM.test(w))) return null; const { B } = ix, L = u.passages.flatMap(p => p.lines).filter(l => at.has(l.id)).map(l => at.get(l.id)), rows = L.filter(i => B[i].cells && !B[i].head && B[i].cells.slice(1).some(c => /^\W*\d[\d.,\s]*\W*$/.test(c))); if (rows.length !== 1) return null; const [i] = rows, b = B[i], h = ix.table.get(b.table); if (h === undefined || /\p{Sc}/u.test(b.text) || !B[h].cells?.slice(1).every((c, k) => !/^\W*\d/.test(b.cells[k + 1] || '') || columned(c, q))) return null;
  const bag = new Set(wordsOf([b.text, B[h].text, ...(b.path || [])].join('\n'))), T = termsOf(ix, q).filter(t => !t.kind && !SUM.test(t.word)); if (!T.length || !T.every(t => degree(t, x => bag.has(x)) >= .7) || !stems(b.cells[0]).some(w => T.some(t => (t.forms.get(w) || 0) >= .7)) || !SUM.test([ix.doc?.title || '', ...(b.path || []), B[h].text].join('\n'))) return null;
  const j = coin(ix, i); return j === undefined ? null : { row: i, head: h, coin: j };
}
// the line that says in what the bare figures of a row are: one coin for the whole page, said over this table or of all prices
export function coin(ix, i) {
  const { B } = ix, b = B[i], said = []; B.forEach((x, j) => { if (!plain(x)) return; for (const s of sentences(x.text)) { const m = IN_COINS.exec(s); if (m) said.push({ j, coin: m[1].toLowerCase(), over: (x.path || []).every((p, k) => p === b.path?.[k]) || OVERALL.test(s) }); } }); return said.length && new Set(said.map(x => x.coin)).size === 1 ? said.find(x => x.over)?.j : undefined;
}
// the same for an answer that is sure already
export function coined(ix, q, given) {
  if (kindOf(q) !== 'money') return []; const { B } = ix, rows = given.filter(i => B[i].cells && !B[i].head && B[i].cells.slice(1).some(c => /^\W*\d[\d.,\s]*\W*$/.test(c))); if (!rows.length || given.some(i => gives('currency', B[i].text)) || IN_COINS.test(given.map(i => B[i].text).join('\n')) || new RegExp(`(?<!\\p{L})${COINS}(?!\\p{L})`, 'iu').test([...given, ...rows.map(i => ix.table.get(B[i].table)).filter(h => h !== undefined)].map(i => B[i].text).join('\n'))) return []; const j = coin(ix, rows[0]); return j === undefined ? [] : [{ i: j }];
}
// "2 less on Friday evenings" is no price: an answer made of such lines alone lacks what they change. asked how much more it is, they are all of it
const ASKS_MORE = r(String.raw`more|extra|less|cheaper|dearer|surcharge|supplement|discount\p{L}*|off|save|longer|shorter|additional|difference|navíc|příplat\p{L}*|sle[vw]\p{L}*|o kolik|dražší|levněj\p{L}*|delší|mehr|weniger|zuschlag|aufpreis|rabatt|länger|supplément|réduction|remise|de plus|de moins|más|menos|descuento|recargo|change[sd]?|differ\p{L}*`);
export function unbased(ix, q, given) {
  const { B } = ix, kind = kindOf(q); if (!['money', 'duration', 'number'].includes(kind) || ASKS_MORE.test(q)) return []; const L = given.filter(i => B[i]?.text && B[i].kind !== 'h' && !B[i].head), only = i => { const S = B[i].cells ? [B[i].text] : sentences(B[i].text), V = S.filter(s => gives(kind, s)); return !B[i].cells && V.length > 0 && V.every(s => changes(kind, s) === 'by' && HANGS.test(s)); }; return L.length && L.every(only) ? L : [];
}
// "how many per minute", and no line there counts by the minute, or by anything
const RATE = /(?<!\p{L})(?:per|each|every|za|pro|par|por)\s+(second|minute|hour|day|week|month|year|sekundu|minutu|hodinu|den|týden|měsíc|rok|sekunde|minute|stunde|tag|woche|monat|jahr|seconde|heure|jour|semaine|mois|an|segundo|minuto|hora|día|semana|mes|año)(?!\p{L})/iu;
const BY_TIME = /(?:(?<!\p{L})(?:per|each|every|an?|the|za|na|pro|par|por|la|le|der|die)\s+|\/\s*)(?:s(?:ec(?:ond)?)?|min(?:ute)?|h(?:r|our)?|d(?:ay)?|night|w(?:ee)?k|mo(?:nth)?|y(?:ea)?r|hodin\p{L}*|den|noc|týden|měsíc|rok|stunde|tag|nacht|woche|monat|jahr|heure|jour|nuit|semaine|mois|an|hora|día|noche|semana|mes|año)(?!\p{L})|(?<!\p{L})(?:hourly|daily|nightly|weekly|monthly|yearly|annual\p{L}*)(?!\p{L})/iu;
export function unrated(ix, q, given) {
  const m = RATE.exec(q); if (!m || !/^\W*(?:how (?:many|much|often|fast)|what|kolik|wie ?viele?|combien|cuánt\p{L}*)/iu.test(q)) return ''; const { B } = ix, text = given.flatMap(i => [B[i].text, B[i].label || '', ...(B[i].path || []), ...(B[i].cells && ix.table.has(B[i].table) ? [B[ix.table.get(B[i].table)].text] : [])]).join('\n'), W = new Set(wordsOf(text)), own = wordsOf(m[1]);
  // a course that has one price, by whatever: that the page does not say the word is told beside it. a price by the hour is none by the week
  if (kindOf(q) === 'money' && !BY_TIME.test(text)) return '';
  const short = { s: 's|sec|qps|rps', m: /^mi/i.test(m[1]) ? 'min|rpm' : 'mo|months?|monthly|měsíčně|monatlich', h: 'h|hr|hourly|hodinově|kmh|mph', d: 'd|daily|nightly|denně|täglich', w: 'wk|weekly|týdně', y: 'yr|yearly|annual\\p{L}*|ročně|jährlich' }[m[1][0].toLowerCase()] || '';
  return own.some(w => W.has(w)) || short && new RegExp(`(?<!\\p{L})(?:${short})(?!\\p{L})`, 'iu').test(text) || termsOf(ix, m[1]).some(t => degree(t, x => W.has(x)) >= .7) ? '' : `it gives nothing per ${m[1].toLowerCase()}`;
}
// the list of sources, and not one word of the question in what is given of it: whatever put it first, it is no sure answer. elsewhere that proves
// nothing, the parts of a handbook answer "what topics does it cover" without a word of it
export function unrelated(ix, q, given) {
  const { B } = ix, T = termsOf(ix, q).filter(t => !t.kind); if (T.length < 2 || !given.some(i => ix.byBlock[i]?.some(n => ix.S[n].ref))) return ''; const bag = new Set(wordsOf(given.flatMap(i => [B[i].text, B[i].label || '', ...(B[i].path || []).slice(1), ...(B[i].cells && ix.table.has(B[i].table) ? [B[ix.table.get(B[i].table)].text] : [])]).join('\n')));
  return T.some(t => degree(t, x => bag.has(x)) >= .5) ? '' : 'it has none of the words of the question';
}
// an exception to a yes: "you can cancel until 14 days before arrival", and two lines on "bookings for new year cannot be cancelled". it stands in
// the same section, says no or only, and has the very word of the question that the answer has too. what is said of another thing is no exception
const POLAR = /^\W*(?:(?:and|so|but) )?(?:is|are|can|could|may|do|does|am|will|je|jsou|můžu|mohu|může|lze|smí\p{L}*|ist|sind|kann|können|darf|est-ce|peut-on|puis-je|puedo|puede|se puede|hay)(?!\p{L})/iu, WEAK = r(String.raw`allow\p{L}*|permit\p{L}*|possible|welcome|accept\p{L}*|bring|take|get|have|use|free|charge|need\p{L}*|there|any\p{L}*|povolen\p{L}*|možn\p{L}*|erlaubt|möglich|autorisé\p{L}*|possible|permitid\p{L}*`), ONLY = r(String.raw`only|except|unless|excluded|excluding|forbidden|prohibited|banned|closed|pouze|jen|kromě|zakázán\p{L}*|nur|außer|verboten|seulement|sauf|interdit\p{L}*|sólo|solo|excepto|prohibid\p{L}*`), BARS = { test: t => NEG.test(t) || ONLY.test(t) };
const PERMIT = r(String.raw`allow\p{L}*|permit\p{L}*|welcome|accept\p{L}*|bring|brought|possible|povolen\p{L}*|možn\p{L}*|vítán\p{L}*|erlaubt|möglich|willkommen|autorisé\p{L}*|accepté\p{L}*|permitid\p{L}*|admitid\p{L}*`), DOES = /^\W*(?:(?:and|so|but) )?(?:can|could|may|do|does|will)\s+(?:i|we|you|one|(?:(?:the|an?|my|our)\s+)?(?!(?:the|an?|my|our)\s)\p{L}+)\s+(?:be\s+)?(?!(?:the|an?|be)\s)(\p{L}{3,})/iu;
// "is it open on monday", and a line says that it is shut until may: both stand there, and that is no sure yes
export const shutNow = (q, more) => POLAR.test(q) && more.some(x => x.how === 'shut');
const FINE = r(String.raw`(?:is|are) (?:perfectly |also )?(?:fine|ok|okay)`), STAY = r(String.raw`(?:stay|keep|kept|leave|left|remain)\s+(?:\p{L}+\s+){0,2}?(?:out|off|outside|away|home|at home)`);
export function barred(ix, q, given) {
  if (!POLAR.test(q)) return []; const { B } = ix, has = new Set(given), A = given.filter(i => plain(B[i])); if (!A.length || A.length > 2) return []; const shut = A.every(i => BARS.test(B[i].text)); if (!shut && A.some(i => BARS.test(B[i].text))) return []; const T = termsOf(ix, q).filter(t => !t.kind && t.n), said = (t, s) => { const bag = bagOf(s); return degree(t, x => bag.has(x)) >= .7; };
  const deed = DOES.exec(q)?.[1], act = deed && !WEAK.test(deed) ? T.find(t => t.word.toLowerCase() === deed.toLowerCase()) : null, thing = T.find(t => !WEAK.test(t.word) && t !== act), leave = PERMIT.test(q); if (!act && !(leave && thing) || !A.some(i => said(act || thing, B[i].text))) return [];
  // it may as well stand in another section, under whatever heading, where it names the very thing. and where the no is what was found ("not in the tea room"), the yes belongs to it
  const out = []; B.forEach((b, j) => { if (has.has(j) || !plain(b) || b.edge || b.text.length > 300) return; const near = A.some(i => B[i].under === b.under); for (const s of sentences(b.text)) if (!/\?\W*$/.test(s) && !POINTS.test(s) && (near && !shut ? BARS.test(s) && (act ? said(act, s) : said(thing, s) && PERMIT.test(s)) : thing && s.length < 160 && said(thing, s) && (!act || said(act, s) || PERMIT.test(s) || FINE.test(s)) && (shut ? (PERMIT.test(s) || FINE.test(s)) && !BARS.test(s) : BARS.test(s) || STAY.test(s)))) { out.push({ i: j, s, how: 'not' }); break; } }); return out.length < 3 ? out : [];
}
