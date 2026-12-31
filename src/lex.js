// plain word knowledge the reader has without the word table: endings, irregular forms, everyday
// synonyms, units and the shape a price, a weight or a licence has on a page. nothing here knows a site.
// C# and C++ are names of their own
export const WORD = /[\p{L}\p{N}]+(?:[_'’][\p{L}\p{N}]+)*(?:(?<=(?<![\p{L}\p{N}])\p{L})(?:#(?![\p{L}\p{N}])|\+\+))?/gu;

// no prototype: "constructor" is a word of many pages, and not the function every object brings along
export const IRREGULAR = Object.assign(Object.create(null), Object.fromEntries(`sv svatý|died die|dies die|dying die|gone go|kept keep|thrown throw|threw throw|sent send|built build|made make|written write|wrote write|held hold|paid pay|sold sell|bought buy|lost lose|left leave|given give|gave give|taken take|took take|shown show|run run|ran run|found find|told tell|said say|got get|gotten get|broken break|broke break|came come|became become|went go|caught catch|sang sing|sung sing|rode ride|ridden ride|rang ring|hung hang|swept sweep|bent bend|shot shoot|woke wake|chosen choose|chose choose|driven drive|drove drive|eaten eat|ate eat|fallen fall|fell fall|frozen freeze|froze freeze|grown grow|grew grow|hidden hide|hid hide|known know|knew know|spoken speak|spoke speak|stolen steal|worn wear|won win|began begin|begun begin|bound bind|dealt deal|drawn draw|drew draw|fed feed|felt feel|fought fight|flown fly|flew fly|forgotten forget|laid lay|led lead|lent lend|meant mean|met meet|read read|risen rise|rose rise|sought seek|slept sleep|spent spend|stood stand|stuck stick|swam swim|swum swim|taught teach|thought think|understood understand|children child|people person|men man|women woman|feet foot|teeth tooth|mice mouse|indices index|matrices matrix|vertices vertex|criteria criterion|analyses analysis|bigger big|biggest big|larger large|largest large|higher high|highest high|longer long|longest long|heavier heavy|heaviest heavy|faster fast|fastest fast|ledna leden|lednu leden|února únor|únoru únor|března březen|březnu březen|dubna duben|dubnu duben|května květen|květnu květen|června červen|červnu červen|července červenec|červenci červenec|srpna srpen|srpnu srpen|října říjen|říjnu říjen|listopadu listopad|prosince prosinec|prosinci prosinec|úterka úterý|středu středa|středy středa|čtvrtka čtvrtek|pátku pátek|sobotu sobota|soboty sobota|neděli neděle`.split('|').map(p => p.split(' '))));

export const stem = raw => {
  let w = raw.toLowerCase().replace(/['’]s?$/, ''); w = IRREGULAR[w] || w;
  if (w.length < 4) return w;
  // the "com" in an address is not the verb
  if (/^com(?:e|es|ing)$/.test(w)) return 'come';
  return w.replace(/(?:ies|ied)$/, 'y').replace(/(?:sses)$/, 'ss').replace(/([^s])s$/, '$1').replace(/(?:ations?|ating|ated)$/, 'at').replace(/(..[^aeiou])(?:ing|ed|er|ers|e)$/, '$1').replace(/(..)([bdgmnprt])\2$/, '$1$2').replace(/^(\p{L}{2,}[^aeiou])er$/u, '$1');
};

// groups of words that stand in for one another in everyday questions. a match counts a little less than the word itself.
const GROUPS = `price cost fee charge pricing rate pay paid
free gratis complimentary
reserve reservation booking
weigh weight heavy mass
height tall high elevation altitude
length long
width wide
depth deep
size big large dimension
speed fast quick rate velocity
age old
limit maximum max cap quota allowance
minimum min least lowest
error exception fault
fail failure failed unsuccessful
throw raise throwable
return yield give output result
remove delete erase drop discard clear purge wipe
add insert append create
create make generate build
change modify edit alter update
start begin launch
stop end terminate quit exit
begin start commence
allow permit let enable
forbid prohibit disallow deny ban
disable deactivate off
require need must mandatory requirement prerequisite
support supported compatible handle work
unsupported incompatible
license licence licensed
student students education educational university
discount reduction off sale
refund reimburse reimbursement money-back
mile mileage kilometre kilometer distance
invest investor invested investment funding funded backer venture
cancel cancellation terminate
buy purchase order
ship shipping delivery deliver postage arrive
keep retain store hold retention
photo picture image photograph
film movie video
dog canine
child kid
doctor physician
car vehicle automobile
company business firm
employee staff worker
author writer creator
publish pubdate
update lastbuilddate
founder founded established
born birth birthday
died death
crash failure outage
hang freeze unresponsive
folder directory
argument parameter
option flag switch
function method
variable value
setting configuration config preference
install installation setup
run execute invoke
command instruction
before prior preceding
after following afterwards
every each
begin first initial
replace substitute swap
copy clone duplicate
serialize serializable serialization clone cloneable
merge combine join
search find lookup
show display print
hide conceal hidden
fix repair resolve
break broken damage
safe secure security
login signin sign-in log-in
password passphrase
connect connection
download fetch
upload send
storage disk space
memory ram
traffic bandwidth transfer
cache caches caching
timing benchmark measurement
petrol gasoline gas fuel
annual yearly year annually
monthly month
daily day
weekly week
expire expiration expiry
valid validity
moved redirect relocated
bike bicycle pushbike
permanent permanently
empty blank
thinking think thought
large big huge
small little tiny
difference differ distinction
advantage benefit pro
drawback disadvantage downside con
open launch
close shut
reach contact
warranty guarantee
eligible qualify entitled subject
europe eu european
usa us america american
uk britain british
truncate truncated empty
store stored save saved
kill terminate
quota limit restriction
lifespan longevity lifetime life
population inhabitant resident
founder creator
located location based
headquarters office based
bug defect issue
vulnerability weakness
rename renamed
encrypt encryption encrypted
backup copy
sync synchronize synchronise
account profile
trial evaluation
subscription plan
upgrade update
wait delay sleep
retry attempt
timeout expire
thread process
winner win victory
spell spelling
prevent avoid stop block
origin come derive etymology
lower less smaller
výstavba stavba budovat postavit stavět budování
začít začala začal začalo začíná zahájit zahájena
zlevnit klesnout zlevnil zlevnila klesla klesl
zdražit stoupnout zdražil zdražila stoupla stoupl
higher greater larger
cause reason
climb ascent ascend
solve solution resolve
similar alike
eat food diet feed
enter reach arrive
extra additional addition surcharge
reachable accessible
konat uskutečnit uskuteční proběhnout proběhne konal konala koná
phone telephone telefon telefonní tel mobil
accept pay
payload load
symptom sign
otevřeno otevřen otevřena otevřeny otevřít otevírací otevírá
zavřeno zavřen zavřena zavřeny zavřít zavírací zavírá
treat treatment therapy cure
öffnet öffnen geöffnet offen öffnungszeiten
schließt schließen geschlossen
kostet kosten preis preise eintrittspreis
beginnt beginn startet anfang
endet ende
ouvre ouvrent ouvert ouverte ouverts ouvertes ouverture
ferme ferment fermé fermée fermés fermées fermeture
coûte coûtent prix tarif tarifs
abre abren abierto abierta abiertos abiertas apertura
cierra cierran cerrado cerrada cerrados cierre
cuesta cuestan precio precios tarifa`.split('\n').map(l => l.split(' '));
const SYN = new Map();
for (const g of GROUPS) { const s = [...new Set(g.map(stem))]; for (const a of s) { if (!SYN.has(a)) SYN.set(a, new Set()); for (const b of s) if (a !== b) SYN.get(a).add(b); } }
export const synonyms = key => SYN.get(key) || new Set();

// the everyday words an english question about a czech page (or the other way round) leans on
const PAIRS = `café kavárna|cafe kavárna|restaurant restaurace|breakfast snídaně|toilet toaleta|shop obchod|pool bazén|price cena|cost cena|cost stát|weight hmotnost|weight váha|height výška|altitude výška|high vysoký|high výška|length délka|width šířka|size velikost|age věk|maximum maximální|maximum nejvyšší|minimum minimální|petrol benzin|petrol benzín|diesel nafta|electricity elektřina|gas plyn|water voda|snow sníh|snow sněžení|rain déšť|rain srážky|weather počasí|temperature teplota|monday pondělí|tuesday úterý|wednesday středa|thursday čtvrtek|friday pátek|saturday sobota|sunday neděle|january leden|february únor|march březen|april duben|may květen|june červen|july červenec|august srpen|september září|october říjen|november listopad|december prosinec|day den|week týden|month měsíc|year rok|hour hodina|minute minuta|today dnes|tomorrow zítra|christmas vánoce|christmas vánoční|eve den|government vláda|minister ministr|president prezident|police policie|court soud|law zákon|tax daň|school škola|student student|city město|region kraj|mountain hora|river řeka|road silnice|train vlak|match zápas|win vyhrát|win zvítězit|team tým|player hráč|open otevřít|opening otevírací|closed zavřeno|free zdarma|order objednávka|delivery doručení|shipping doprava|return vrácení|refund vrácení|warranty záruka|license licence|author autor|company společnost|company firma|people lidé|person osoba|number číslo|number počet|photo fotka|photo fotografie|dog pes|cat kočka|child dítě|crown koruna|percent procento|limit limit|traffic provoz|error chyba|delete smazat|delete odstranit|start začátek|start začít|end konec|first první|last poslední|new nový|old starý|big velký|small malý|founded založen|born narozen|died zemřít|inhabitants obyvatel|population obyvatel|elevation výška|prague praha|prague pražský|prague praze|pilsen plzeň|vienna vídeň|germany německo|german německý|austria rakousko|austrian rakouský|poland polsko|polish polský|slovakia slovensko|slovak slovenský|czech český|czech česko|czechia česko|bohemia čechy|moravia morava|moravian moravský|europe evropa|european evropský|england anglie|english anglický|france francie|french francouzský|russia rusko|ukraine ukrajina|hours hodiny|hours doba|castle hrad|castle zámek|grounds areál|area areál|area plocha|area rozloha|church kostel|cathedral katedrála|tower věž|bridge most|square náměstí|street ulice|station stanice|station nádraží|stop zastávka|airport letiště|museum muzeum|exhibition výstava|gallery galerie|library knihovna|theatre divadlo|theater divadlo|garden zahrada|park park|zoo zoo|animal zvíře|hall sál|building budova|floor patro|entrance vstup|entrance vchod|entry vstup|exit výstup|admission vstupné|ticket vstupenka|ticket jízdenka|ticket lístek|fare jízdné|visitor návštěvník|tour prohlídka|guide průvodce|season sezóna|season sezona|summer léto|summer letní|winter zima|winter zimní|spring jaro|spring jarní|autumn podzim|autumn podzimní|holiday svátek|holiday dovolená|weekend víkend|senior senior|adult dospělý|family rodina|family rodinné|disabled postižený|parking parkování|parking parkoviště|car auto|car automobil|bus autobus|tram tramvaj|flight let|ticket office pokladna|hospital nemocnice|doctor lékař|pharmacy lékárna|insurance pojištění|bank banka|account účet|payment platba|cash hotovost|card karta|invoice faktura|salary plat|salary mzda|wage mzda|rent nájem|flat byt|apartment byt|house dům|job práce|employee zaměstnanec|employer zaměstnavatel|contract smlouva|application žádost|application přihláška|form formulář|passport pas|identity totožnost|identity občanský|office úřad|mayor starosta|mayor primátor|election volby|vote hlas|party strana|war válka|army armáda|king král|queen královna|emperor císař|century století|history historie|history dějiny|language jazyk|book kniha|writer spisovatel|film film|song píseň|music hudba|director ředitel|director režisér|winner vítěz|result výsledek|score skóre|goal gól|season ročník|record rekord|forest les|lake jezero|dam přehrada|sea moře|island ostrov|village vesnice|village obec|town město|capital hlavní|district okres|border hranice|population obyvatelstvo|fire požár|accident nehoda|injured zraněný|speed rychlost|depth hloubka|average průměr|average průměrný|highest nejvyšší|largest největší|oldest nejstarší|banknote bankovka|coin mince|size rozměr|dimension rozměr|dimensions rozměry|tolerance tolerance|shower přeháňka|shower přeháňky|litre litr`.split('|').map(p => p.split(' '));
const ABROAD = new Map();
for (const [en, cs] of PAIRS) for (const [a, b] of [[stem(en), cs], [cs, stem(en)]]) { if (!ABROAD.has(a)) ABROAD.set(a, new Set()); ABROAD.get(a).add(b); }
export const abroad = w => new Set([...(ABROAD.get(stem(w)) || []), ...(ABROAD.get(w.toLowerCase()) || [])]);

// two forms of one word: weigh and weight, clone and cloneable. returns how sure that is.
const ENDING = /^(?:e|t|y|r|or|er|al|ly|able|ible|ability|ation|ion|ment|ness|ity|ive|ance|ence|ant|ent|ic|ical|ful|less|ing|ize|izable|ization|iz|ist|ism|ship|ward|ur|at|ate|eabl|abl|ibl|ien|ien[ct]|us|ous|iv|enc|anc)$/;
export function sameFamily(a, b, slavic) {
  if (a === b) return 1;
  const [s, l] = a.length < b.length ? [a, b] : [b, a];
  // issue and issued, agree and agreed. publish and publication, demolish and demolition
  if (l === s + 'd' && /[ueioy]e$/.test(s)) return 1;
  for (const [x, y] of [[a, b], [b, a]]) if (/\p{L}{3}ish$/u.test(x) && y.startsWith(x.slice(0, -2)) && /^(?:cat|tion)$/.test(y.slice(x.length - 2))) return .9;
  // decide and decision, extend and extension, permit and permission
  for (const [x, y] of [[a, b], [b, a]]) { const m = /^(\p{L}{3,}?)s{1,2}ion$/u.exec(y); if (m && x.startsWith(m[1]) && /^(?:de?|te?)$/.test(x.slice(m[1].length))) return .9; }
  // pes, psa, psem: too short to share a beginning, so what is left without the case ending has to be the same
  if (slavic && s.length > 2 && l.length < 6 && s.length < 5) { const A = shortRoots(s), Z = shortRoots(l); if (A.some(x => Z.includes(x))) return .85; }
  if (s.length < 4) return 0;
  if (l.startsWith(s) && (ENDING.test(l.slice(s.length)) || (slavic && l.length - s.length < 4))) return .9;
  // zámek, zámecký. město, městský
  if (slavic) { const adj = [a, b].find(x => /(?:eck|sk)\p{L}{0,3}$/u.test(x)), other = adj === a ? b : a; if (adj && !/(?:eck|sk)\p{L}{0,3}$/u.test(other)) { const r = adj.replace(/(?:eck|sk)\p{L}{0,3}$/u, ''); if (r.length > 2 && r === other.replace(/(?:ek|ku|kem|ky|o|a|u|em|ě)$/u, '')) return .85; } }
  let n = 0; while (n < s.length && s[n] === l[n]) n++;
  if (n >= 5 && ENDING.test(l.slice(n)) && ENDING.test(s.slice(n))) return .85;
  // brno, brna, brně
  if (slavic && l.length < 6 && l.length - s.length < 2 && s.length > 3 && s.slice(0, 3) === l.slice(0, 3) && /^[aeiouyěáéíóúůý]{0,2}$/.test(s.slice(3)) && /^[aeiouyěáéíóúůý]{0,2}$/.test(l.slice(3))) return .85;
  // oheň and ohně, konec and konce: the e of the last syllable comes and goes
  if (slavic) { const drop = w => /[^aeiouyěáéíóúůý]e[^aeiouyěáéíóúůý]$/.test(w) && w.length > 3 ? bare(w.slice(0, -2) + w.at(-1)) : ''; for (const [x, y] of [[a, b], [b, a]]) { const d = drop(x); if (d && bare(y).startsWith(d) && y.length - d.length < 4) return .85; } }
  if (slavic) { const x = bare(s), y = bare(l); let m = 0; while (m < x.length && x[m] === y[m]) m++; if (m >= 4 && x.length - m < 3 && y.length - m < 3) return .85; }
  return 0;
}
const shortRoots = w => { const x = bare(w); return [x, x.replace(/(?:ovi|ech|ami|em|um|[aeiouy])$/, ''), x.replace(/^([^aeiouy]+)e([^aeiouy])$/, '$1$2')].filter(r => r.length > 1); };
const bare = s => s.normalize('NFD').replace(/\p{M}/gu, '');

// "Tue | 9:00", "Sat-Sun", "5 Jan": a day or a month cut short, where it stands as one. the sun and somebody who sat are not days
const DAYS = { mon: 'monday', tue: 'tuesday', tues: 'tuesday', wed: 'wednesday', thu: 'thursday', thur: 'thursday', thurs: 'thursday', fri: 'friday', sat: 'saturday', sun: 'sunday' }, MONTHS = { jan: 'january', feb: 'february', mar: 'march', apr: 'april', jun: 'june', jul: 'july', aug: 'august', sep: 'september', sept: 'september', oct: 'october', nov: 'november', dec: 'december' };
const CUT_DAY = /(?<![\p{L}\p{N}]|\bthe )(Mon|Tues?|Wed|Thu(?:rs?)?|Fri|Sat|Sun)(?=\.?\s*(?:[|:–—/&-]|\d|to\s+(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)|(?:and|or)\s+(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)|$))/gmu, CUT_MONTH = /(?<=\d\.?\s)(Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)(?![\p{L}\p{N}])|(?<![\p{L}\p{N}])(Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)(?=\.?\s*(?:\d|[|–—/-]|$))/gmu;
// "Monday to Friday" has a Wednesday in it, and "April to October" or "between April and October" a July
const WEEK = 'monday tuesday wednesday thursday friday saturday sunday'.split(' '), YEAR = 'january february march april may june july august september october november december'.split(' '), TYDEN = 'pondělí úterý středa čtvrtek pátek sobota neděle'.split(' '), ROK = 'leden únor březen duben květen červen červenec srpen září říjen listopad prosinec'.split(' ');
// a word is one place in a list or none, so what was found once is kept. a page has the same few words before a dash again and again
const place = (list, w) => list.findIndex(x => x === w || (w.length > 2 && x.length > 3 && x.startsWith(w) && list !== TYDEN && list !== ROK) || (list === TYDEN && w.length === 2 && x.normalize('NFD').startsWith(w.normalize('NFD'))) || ((list === ROK || list === TYDEN) && w.length > 3 && stem(x) === stem(w)) || (list === ROK && w.length > 3 && x.slice(0, 4) === w.slice(0, 4) && !/^červ/.test(w)));
const PLACED = new Map([WEEK, YEAR, TYDEN, ROK].map(l => [l, new Map()])), at = (list, w) => { const M = PLACED.get(list); let n = M.get(w); if (n === undefined) { if (M.size > 4000) M.clear(); M.set(w, n = place(list, w)); } return n; };
const SPAN = /(?<![\p{L}\p{N}])(\p{L}{2,9})\.?s?\s?(?:[-–—]|to|through|thru|until|till|až|do)\s?(\p{L}{2,9})(?![\p{L}\p{N}])/giu;
const PAIR = /(?<![\p{L}\p{N}])(?:between|mezi)\s+(?:\d{1,2}\.?\s+)?(\p{L}{3,9})(?:\s+\d{1,2})?\s+(?:and|a)\s+(?:\d{1,2}\.?\s+)?(\p{L}{3,9})(?![\p{L}\p{N}])/giu;
const between = t => { let more = ''; for (const m of [...t.matchAll(SPAN), ...t.matchAll(PAIR)]) for (const list of [WEEK, YEAR, TYDEN, ROK]) { const short = list === TYDEN && m[1].length === 2; if (short && !/^\p{Lu}/u.test(m[1])) continue; const a = at(list, m[1].toLowerCase()); if (a < 0) continue; const z = at(list, m[2].toLowerCase()); if (z < 0 || a === z) continue; for (let k = a; ; k = (k + 1) % list.length) { more += ' ' + list[k]; if (k === z) break; } break; }
  // "daily except Mondays" names all the other days
  if (/(?<!\p{L})(?:daily|every ?day|all days|any day|(?:seven|7) days(?: a week)?|denně|každý den)(?:\s+\p{L}+){0,3}?,?\s+(?:except|but|excluding|apart from|other than|save|kromě|mimo|vyjma)(?!\p{L})/iu.test(t)) more += ' ' + (/\p{L}*[ěščřžýáíé]/iu.test(t) && /denně|každý|kromě|mimo|vyjma/i.test(t) ? TYDEN : WEEK).join(' ');
  if (/\bweekdays?\b/i.test(t) && !/\bweekends?\b/i.test(t)) more += ' ' + WEEK.slice(0, 5).join(' '); if (/\bweekends?\b/i.test(t)) more += ' saturday sunday'; return more; };
const short = t => /(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun|Jan|Feb|Mar|Apr|Ju[nl]|Aug|Sep|Oct|Nov|Dec)(?!\p{Ll}{4})/u.test(t) ? t.replace(CUT_DAY, m => m + ' ' + DAYS[m.toLowerCase()]).replace(CUT_MONTH, m => m + ' ' + MONTHS[m.toLowerCase()]) : t;
// Wi-Fi is also looked for as wifi, a check-in as a checkin
const joined = t => { const m = t.includes('-') && t.match(/(?<![\p{L}\p{N}-])\p{L}{1,6}-\p{L}{2,8}(?![\p{L}\p{N}-])/gu); return m ? ' ' + m.map(w => w.replace('-', '')).join(' ') : ''; };
// l'entrée, d'un: the word after the apostrophe is a word
const elided = t => /['’]/.test(t) ? [...t.matchAll(/(?<![\p{L}\p{N}])(?:l|d|qu|j|n|s|m|c|t)['’](\p{L}{3,})/giu)].map(m => ' ' + m[1]).join('') : '';
export const spelled = t => short(t) + between(t) + joined(t) + elided(t);

// words that belong to a closed set never stand in for one another: thursday is not wednesday
const CLOSED = new Set(('monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december ' +
  'red orange yellow green blue purple pink brown black white grey gray north south east west first second third fourth fifth minimum maximum left right male female before after morning evening leden únor březen duben květen červen červenec srpen září říjen listopad prosinec pondělí úterý středa čtvrtek pátek sobota neděle').split(' ').map(stem));
export const closed = key => CLOSED.has(key) || /^\d/.test(key);

export const NEG = /(?<![=.\w])(?:not|no|none|nobody|nothing|never|neither|nor|without|cannot|unsupported|unable|unavailable|except|excluding|lacks?|\w+n['’]t|ne(?!w)|není|nejsou|nelze|nesmí|nemá|nikdy|bez|kromě|vyjma|výjimk(?:a|y|ou))(?!\p{L})/iu;

// sentence ends, minus the dots that only shorten a word or number an item
const SHORT = /(?:^|[\s(])(?:e\.g|i\.e|etc|vs|approx|ca|cca|max|min|no|nr|vol|fig|sec|ch|p|pp|dr|mr|mrs|ms|st|jr|sr|inc|ltd|co|corp|est|dept|al|cf|resp|např|tzv|tj|atd|apod|č|str|ing|mgr|mil|tis|ul|př|sv|\p{L}|\d{1,2})\.$/iu;
export function sentences(text) {
  const out = []; let from = 0;
  for (const m of text.matchAll(/[.!?。]["”“')\]]*\s+(?=["“„'(\[]?[\p{Lu}\p{N}])/gu)) {
    const end = m.index + m[0].length, piece = text.slice(from, end).trimEnd();
    if (SHORT.test(piece) && !(/\d\.$/.test(piece) && /^\p{Lu}/u.test(text.slice(end)) && piece.length > 40)) continue;
    out.push(piece); from = end;
  }
  if (from < text.length) out.push(text.slice(from));
  return out;
}

// "in metres", "in dollars": the ways a page writes a figure in that unit
// no amount is longer than this, and a dump of ten thousand figures is not read from each of them to its end
const NUM = String.raw`\d[\d.,  \u202f–-]{0,40}\s?`, UNITS = [['met(?:er|re)s?|metrech', 'm|met(?:er|re)s?|metr\\p{L}*'], ['centimet(?:er|re)s?|cm', 'cm|centimet(?:er|re)s?'], ['kilomet(?:er|re)s?|km|kilometrech', 'km|kilomet\\p{L}*'], ['millimet(?:er|re)s?|mm', 'mm|millimet(?:er|re)s?'], ['feet|foot|ft', 'ft|feet|foot|′|(?:\\p{L}+ )feet'], ['inch(?:es)?', 'in|inch(?:es)?|″|"'], ['miles', 'mi|miles?'], ['kilograms?|kilos?|kg', 'kg|kgs|kilos?|kilograms?'], ['pounds|lbs?', 'lbs?|pounds?'], ['grams?', 'g|grams?'], ['seconds', 's|secs?|seconds?'], ['milliseconds|ms', 'ms|milliseconds?'], ['minutes', 'min|mins|minutes?'], ['hours', 'h|hrs?|hours?'], ['megabytes|mb', 'mi?b|megabytes?'], ['gigabytes|gb', 'gi?b|gigabytes?'], ['celsius', '°\\s?c|celsius|degrees c'], ['fahrenheit', '°\\s?f|fahrenheit'], ['kelvin', 'k|kelvin'], ['percent', '%|percent'], ['korunách', 'kč|korun\\p{L}*|czk']].map(([w, u]) => [new RegExp(`^(?:${w})$`, 'i'), new RegExp(`${NUM}(?:${u})(?![\\p{L}])`, 'iu')]);
UNITS.push([/^(?:us )?dollars$/i, /\$\s?\d|\d\s?(?:usd|dollars)/i], [/^euros?$/i, /€\s?\d|\d\s?(?:€|eur)/i], [/^pounds sterling$/i, /£\s?\d/]);
export const unitOf = w => UNITS.find(([re]) => re.test(w))?.[1];
// a bound said without the word maximum or minimum
export const MOST = /(?<!\p{L})(?:up to|at most|no more than|(?:not|cannot|never|can['’]t|\p{L}+n['’]t|no) (?:\p{L}+ ){0,4}(?:more|larger|longer|higher|greater) than|limits? (?:is|of|to)|as (?:much|many|long|high|large) as|must not exceed|cannot exceed|limited to|maximum|max|až|nejvýš\p{L}*|nejvyšší\p{L}*|maximáln\p{L}*)(?!\p{L})/iu, LEAST = /(?<!\p{L})(?:at least|no (?:less|fewer) than|or (?:more|newer|later|higher|above|older)|minimum|min|alespoň|nejméně|nejniž\p{L}*|minimáln\p{L}*)(?!\p{L})/iu;
// what an explanation leans on
// "the job took too long, so another worker got it": the comma is what tells it from "so many"
export const CAUSE = /, (?:and )?so (?:the|an?|it|they|we|you|he|she|its|this|these|there|your|our|no|any|every|each|only|nothing|nobody)\b|\b(?:because|due to|reasons?|so that|as a result|causes?|caused|owing to|thanks to|therefore|thus|hence|since(?! (?:\d|january|february|march|april|may|june|july|august|september|october|november|december|then|version|the (?:start|beginning)))|in order to|otherwise|results? in|resulted (?:in|from)|leads? to|led to|means (?:that|it|you)|in (?:response|reaction) to|motivated|to (?:avoid|prevent|ensure|protect|improve|reduce|comply|save|keep|make|allow|enable|help))\b|(?<!\p{L})(?:protože|kvůli|důvod\p{L}*|aby|neboť|jelikož|proto|díky|příčin\p{L}*)(?!\p{L})/iu;

const COUNTRY = /\b(?:afghanistan|albania|algeria|andorra|angola|argentina|armenia|australia|austria|azerbaijan|bahamas|bahrain|bangladesh|barbados|belarus|belgium|belize|benin|bhutan|bolivia|bosnia|botswana|brazil|brunei|bulgaria|burundi|cambodia|cameroon|canada|chad|chile|china|colombia|congo|croatia|cuba|cyprus|czechia|denmark|djibouti|ecuador|egypt|eritrea|estonia|ethiopia|fiji|finland|france|gabon|gambia|georgia|germany|ghana|greece|greenland|guatemala|guinea|guyana|haiti|honduras|hungary|iceland|india|indonesia|iran|iraq|ireland|israel|italy|jamaica|japan|jordan|kazakhstan|kenya|kosovo|kuwait|kyrgyzstan|laos|latvia|lebanon|lesotho|liberia|libya|lithuania|luxembourg|madagascar|malawi|malaysia|maldives|mali|malta|mauritania|mauritius|mexico|moldova|monaco|mongolia|montenegro|morocco|mozambique|myanmar|namibia|nepal|netherlands|nicaragua|niger|nigeria|korea|macedonia|norway|oman|pakistan|palestine|panama|paraguay|peru|philippines|poland|portugal|qatar|romania|russia|rwanda|samoa|senegal|serbia|singapore|slovakia|slovenia|somalia|spain|sudan|suriname|sweden|switzerland|syria|taiwan|tajikistan|tanzania|thailand|togo|tunisia|turkey|turkmenistan|uganda|ukraine|uruguay|uzbekistan|venezuela|vietnam|yemen|zambia|zimbabwe|england|scotland|wales|czech republic|new zealand|south africa|sri lanka|saudi arabia|costa rica|united (?:states|kingdom|arab emirates)|česk[éoá]\p{L}*|slovensk\p{L}+|německ\p{L}+|polsk\p{L}+|rakousk\p{L}+)(?!\p{L})/iu;
const N = String.raw`\d[\d., \u00a0\u202f']{0,40}`, SMALL = 'one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million|billion|dozen|half|twice|jeden|jedna|jedno|dva|dvě|tři|čtyři|pět|šest|sedm|osm|devět|deset|jedenáct|dvanáct|třináct|čtrnáct|patnáct|dvacet|třicet|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|zwölf|zwanzig|deux|trois|quatre|cinq|huit|neuf|onze|douze|quinze|vingt|dos|tres|cuatro|cinco|siete|ocho|nueve|diez|doce|quince|veinte';
// "v 8 hod." can be a time of day. a rate per three hours names a duration.
const HOURS = /(?:(?:\p{Sc}(?:\s*\d[\d.,]*)?|(?<!\p{L})(?:Kč|CZK|EUR))\s*\/\s*|(?<!\p{L})(?:na|po dobu|trvá)\s+)\d+(?:[,.]\d+)?\s*hod\.(?!\p{L})/iu;
const unit = u => new RegExp(`(?:${N}|(?<!\\p{L})(?:${SMALL}|an?|(?:a )?few|several|per|each)[ -])\\s*-?(?:${u})(?![\\p{L}])`, 'iu');
const OPEN_ENDED = /\b(?:unlimited|unmetered|no (?:fixed |hard |upper |set )?limit|indefinitely|forever|permanently|never|neomezen\p{L}*)\b/iu;
// what each kind of answer looks like. the reader refuses to call a price question answered by a text without a price.
// "lines 3(a) and 3(b)", "see pub. 12", "by december 31": they say where to look and when, and count nothing
// "if so: (a) multiply it by 5 (b) take off 3": what is counted off inside a sentence, each a statement of its own
export const counted = s => s.split(/\s+(?=\([a-z]\)\s+\p{Lu})/u).filter(Boolean);
const REFERENCE = /(?<![\p{L}\d-])\p{Lu}[\p{L}]*-\d+[a-z]?(?![\d\p{L}-])|(?<!\p{L})(?:more|less) than half(?!\p{L})|(?<!\p{L})(?:lines?|steps?|pub\.?|publications?|schedules?|forms?|pages?|worksheets?|kroky?|řádk\p{L}*|příloh\p{L}*)\s+\(?\d+[a-z]?(?:\([a-z\d]\))*(?!\d|[.,]\d|\s?%)(?:\s*(?:,|and|or|to|through|[–-])\s*(?:\d+[a-z]?)?(?:\([a-z\d]\))+|\s*(?:and|or|to|through|[–-])\s*\d+[a-z]?(?![\d%]|\s\p{L}))*|(?<![\p{L}\d.,])\d{1,2}(?:\([a-z]\))+|(?<!\p{L})(?:january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{1,2}(?!\d|\p{L})/giu;
// "no €1 a month rate" tells of a price that nobody pays
const REFUSED = /(?<!\p{L})no\s[$€£¥₹]\s?\d[\d.,]*/giu;
export const KINDS = {
  money: t => /[$€£¥₹]\s?\d|(?<![\d.])\d[\d’' ]{0,40}\.[–—-](?![\d\p{L}])|\d\s?[$€£¥₹]|\d[\d., \u00a0]{0,40}\s?(?:USD|EUR|GBP|CZK|Kč|CHF|PLN|SEK|NOK|DKK|HUF|RON|JPY|CNY|INR|AUD|CAD|NZD|BRL|MXN|KRW|TRY|ZAR|zł|kr|dollars?|euros?|pounds?|crowns?|korun\p{L}*|cents?|francs?|franken|rappen|fr\.|yen|yuan|rupees?|kron(?:a|or|er)|forints?|zlot\p{L}+|pence|bucks)(?!\p{L})|(?<!\p{L})(?:ships?|shipped|shipping|deliver\p{L}*|enters?|go(?:es)?|gets? in|travels?|rides?|stays?|parks?|admitted|visits?|swims?)\s+(?:for\s+)?free(?!\p{L})(?!\s+(?:of|from)\s)|(?<!\p{L})(?:kostenlos\p{L}{0,2}|kostenfrei|eintritt (?:ist )?frei|freie[nmr] eintritt|gratuit(?:e|s|es)?|entrée libre|entrada libre)(?!\p{L})|\b(?:nobody|no one) pays\b|\b(?:gratis|zdarma|no (?:extra |additional )?(?:cost|charge|fee))\b|(?<!\p{L})(?:pays?|costs?|charged?|for|neplat\p{L}*)\s+(?:nothing|nic)(?!\p{L})|\b(?:is|are|for|it['’]s|completely|totally|always|entirely)\s+free\b|\bfree (?:of charge|plan|tier|trial|shipping|delivery|forever|to use|to download)\b|(?:^|[|:–-]\s*)free\s*(?:$|[|.,!])/iu.test(t.replace(REFUSED, ' ')),
  currency: t => /[$€£¥₹]\s?\d|\d\s?[$€£¥₹]|\d[\d., \u00a0]{0,40}\s?(?:USD|EUR|GBP|CZK|Kč|CHF|PLN|SEK|NOK|DKK|HUF|RON|JPY|CNY|INR|AUD|CAD|NZD|BRL|MXN|KRW|TRY|ZAR|zł|kr|dollars?|euros?|pounds?|crowns?|korun\p{L}*|cents?|francs?|yen|yuan|rupees?|kron(?:a|or|er)|forints?|zlot\p{L}+|pence)(?!\p{L})/iu.test(t),
  weight: t => unit('kg|kgs|g|mg|lb|lbs|oz|ounces?|pounds?|grams?|kilograms?|kilos?|tons?|tonnes?|t|stone').test(t),
  length: t => unit('m|cm|mm|km|nm|µm|ft|feet|foot|in(?=[\\s).,;]*(?:[(x×]|$))|inch|inches|yd|yards?|mi|miles?|met(?:er|re)s?|metr\\p{L}*|centimet\\p{L}*|kilomet\\p{L}*|px|pixels?|em|rem|″|′').test(t) || /\d[\d., ]{0,40}[\s-]?(?:characters?|chars?|letters?|words?|pages?|lines?)\b/i.test(t),
  duration: t => HOURS.test(t) || (t = t.replace(/(?<!\d)(?:1\d|20)\d0s\b/g, ' '), unit('(?:working |business |calendar |full |consecutive |whole )?(?:ms|milliseconds?|µs|s|sec|secs|seconds?(?!\\s+\\p{L}*(?:valu|argu|param|time|one|part|step|call|form|half|and\\b))|min|mins|minutes?|h|hrs?|hours?|days?|weeks?|fortnights?|months?|quarters?|years?|yrs?|decades?|sekund\\p{L}*|minut\\p{L}*|hodin\\p{L}*|d(?:en|ny|ní|nů)|týd\\p{L}*|měsíc\\p{L}*|rok\\p{L}*|let|minuten|stunden?|tagen?|wochen?|monaten?|jahren?|jours?|heures?|semaines?|mois|ans|minutos?|horas?|días?|semanas?|meses|años?)').test(t) || OPEN_ENDED.test(t) || /(?:^\W*|\b(?:number of|time in|in|count of) )(?:milliseconds|seconds|minutes|hours|days|weeks|months|years)\b[^\d]{0,160}?(?:default\p{L}*(?: to| is| of)?|is|=|:)\W{0,4}\d/iu.test(t) || /\b(?:overnight|immediately|instantly|daily)\b/i.test(t)),
  bytes: t => unit('b|bytes?|bits?|[kmgtp]i?b|kbit|mbit|gbit|octets?|(?:kilo|mega|giga|tera|peta)bytes?').test(t) || OPEN_ENDED.test(t),
  percent: t => /\d\s?(?:%|percent|per cent|procent)|\bhalf\b/i.test(t),
  temperature: t => /\d\s?(?:°|º)|(?<![\p{Sc}\d.,])\d[\d.,]{0,40}\s?K(?![\p{L}\p{N}])|\d\s?(?:degrees?|celsius|fahrenheit|stup\p{L}+)/iu.test(t),
  version: t => /(?:^|[^\w.])v?\d+(?:\.\d+)+|\b(?:version|edition|v|es|python|node|java|php|ruby|rust|go|c\+\+|android|ios|windows|macos)[ .]?\d+/i.test(t),
  age: t => /(?<!\p{L})(?:must|have to|has to|should|need to) be (?:at least |over |under |older than )?\d{1,2}(?![\d%]|[.,:]\d|\s*(?:cm|mm|m|kg|km|minutes?|hours?|metres?|meters?|feet|ft)(?!\p{L}))/iu.test(t) || new RegExp(`(?:${N}|(?<!\\p{L})(?:${SMALL})[ -])\\s*-?(?:\\p{L}+ )?(?:years?|yrs?|months?|weeks?|days?)[ -](?:old|of age)`, 'iu').test(t) || new RegExp(`(?<![\\p{L}\\d.,])(?:\\d{1,2}|${SMALL})\\s+(?:or|and|let a)\\s+(?:older|over|above|younger|under|více|starší)(?!\\p{L})`, 'iu').test(t) || new RegExp(`(?<!\\p{L})age of (?:${SMALL})(?!\\p{L})`, 'iu').test(t) || /\bage[ds]?\b[^.]{0,20}\d|\b(?:born|founded|established|formed|built|created|since|dates?|narozen\p{L}*)\b[^.]*\d|\d+ (?:let|rok\p{L}*)(?!\p{L})|\b(?:is|was|turned|turns)\s+(?:\p{L}+\s+){0,3}\d[\d.,]{0,40}\s+(?:\p{L}+ )?(?:years|months)\b/iu.test(t),
  // "from April to October", with the capital that tells May from may
  date: t => /(?<!\p{L})(?:[Ff]rom|[Ii]n|[Uu]ntil|[Tt]ill|[Ss]ince|[Bb]y|[Bb]etween|to|and|through|[Dd]uring)\s+(?:early |late |mid-)?(?:January|February|March|April|May|June|July|August|September|October|November|December)(?!\p{L})/u.test(t) || /\b(?:1[5-9]|20)\d\d\b|\b\d{1,2}\/\s?\d{1,2}\/|(?<![\d.])(?<!(?:versions?|verz\p{L}|release|since|v)\.?\s?)(?:[12]?\d|3[01])\.\s?(?:0?[1-9]|1[0-2])\.(?!\d{1,2}(?!\d))|\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*\.? \d|\d{1,2}(?:st|nd|rd|th|\.)? (?:of )?(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|led|únor|břez|dub|květ|červ|srp|zář|říj|list|pros)|\b(?:mon|tues|wednes|thurs|fri|satur|sun)days?\b|\b(?:today|tomorrow|yesterday|dnes|zítra|včera)\b|(?<![\d.])(?:[01]?\d|2[0-4])[:.][0-5]\d(?!\d|\.\d)|(?<!\p{L})(?:pondělí|úter|střed|čtvrt|pát|sobot|neděl)|\d\s?(?:am|pm)\b|(?<!\p{L})(?:midnight|noon|půlnoc\p{L}*|poledn\p{L}*)(?!\p{L})/iu.test(t),
  license: t => /\b(?:MIT|Apache|[AL]?GPL|BSD|MPL|ISC|Unlicense|CC0|CC[ -]BY|EUPL|EPL|zlib|WTFPL|OFL|SIL|Artistic|Boost|proprietary|public domain|creative commons|(?:open|closed)[ -]source)\b|\b\w+ (?:public )?licen[cs]e\b/i.test(t),
  number: t => /(?<![\p{L}_])\d/u.test(t.replace(REFERENCE, ' ').replace(/\[\d+\]|\S*\/\S*\/\S*|\b(?:table|figure|fig\.?|section|chapter|page|step|appendix|tab\.?|obr\.?|line)\s+\d[\d.]*|\b(?:more than|no|any|the|each|every) one\b|\bone (?:of|or more|another|way)\b|\b(?:19\d\d|20(?!00)[0-3]\d)\b(?!\s*(?:%|\p{L}))/giu, '')) || new RegExp(`(?<!\\p{L})(?:${SMALL}|zero|none|a few|several|unlimited|unmetered)(?!\\p{L})`, 'iu').test(t) || OPEN_ENDED.test(t),
  time: t => /\b\d{1,2}[:.]\d\d\b|\b\d{1,2}\s?(?:am|pm|a\.m|p\.m|h(?:od)?|uhr|heures?)\b|(?<!\p{L})las \d{1,2}\b|\b(?:mittags?|mitternacht|midi|minuit|mediodía|medianoche)\b|o['’]clock|\bat (?:half past |quarter (?:past|to) )?(?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b(?! \p{L}+s\b| (?:percent|per cent|hundred|thousand|million))|\b(?:noon|midnight|poledne|půlnoc\p{L}*)\b|(?<!\p{L})(?:at|by|before|after|until|till|from|do|od|po|před) (?:dusk|dawn|sunset|sunrise|nightfall|daybreak|setmění|soumraku|svítání|úsvitu)(?!\p{L})/iu.test(t),
  often: t => /\b(?:every|each|per|once|twice|times|daily|weekly|monthly|yearly|annually|hourly|always|never|rarely|continuously|každ\p{L}+|denně)\b/iu.test(t),
  reason: t => CAUSE.test(t),
  // a spot, not a container: "at reception", "in the hall", "room 12", not "in an envelope"
  place: t => /(?<!\p{L})(?:at|near|behind|outside|inside|opposite|beside|next to|via|by the|in front of|upstairs|downstairs)\s+(?!least|most|once|all|any time|noon|midnight|\d)\p{L}+|(?<!\p{L})(?:in|on|to|into|from|onto)\s+(?!(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)days?(?!\p{L})|(?:January|February|March|April|May|June|July|August|September|October|November|December)(?!\p{L}))(?:the|our|your|its|their|\p{Lu}\p{L}+)(?!\p{L})|(?<!\p{L})(?:here|online|address|street|floor|building|room)(?!\p{L})|https?:|(?<!\p{L})(?:v|ve|na|u|do|před|za|vedle)\s+\p{L}+/iu.test(t),
  // a way of doing it
  manner: t => /(?<!\p{L})(?:by|via|using|with|through)\s+\p{L}+|(?<!\p{L})(?:in|into|as|on)\s+(?:an?|the \p{L}+ (?:box|slot|envelope|form))\s+\p{L}+|(?<!\p{L})(?:online|click|press|select|choose|open|run|fill|drop|put|place|send|call|write|scan|pomocí|přes|kliknut\p{L}*|vyplň\p{L}*)(?!\p{L})|\$ |^\s*\d+\./imu.test(t),
  country: t => COUNTRY.test(t),
  colour: t => /\b(?:red|orange|yellow|green|blue|purple|violet|pink|brown|black|white|gr[ea]y|gold(?:en)?|silver|cream|beige|tan|sable|fawn|chocolate|crimson|scarlet)\b/i.test(t),
  phone: t => /(?:\+\d{1,3}[ -]?)?(?:\(?\d{2,4}\)?[ -]?){2,4}\d{2,4}/.test(t),
  email: t => /\S+@\S+\.\w+/.test(t),
};

// the running header and footer of a printed page is not part of its text
export function unprinted(text) {
  const lines = text.split('\n'), seen = new Map(), key = l => l.replace(/\d+/g, '#').replace(/\s+/g, ' ').trim();
  for (const l of lines) { const k = key(l); if (k.length > 8) seen.set(k, (seen.get(k) || 0) + 1); }
  return lines.filter(l => !(seen.get(key(l)) > 5 && (/\[Page \d+\]\s*$/.test(l) || /\S {4,}\S.* {4,}\S/.test(l)))).join('\n');
}

// words that rule one another out: a yearly price does not answer a monthly one, an average is not a maximum
const RIVALS = ['maximum max highest most maximální nejvyšší|minimum min lowest least minimální nejnižší|average mean median průměrný', 'monthly|yearly annual annually|weekly|daily|hourly', 'free|paid premium', 'before|after', 'first|last', 'incoming inbound ingress|outgoing outbound egress', 'read|write', 'input|output', 'upload|download', 'male|female', 'adult|puppy kitten child baby', 'import|export', 'enable|disable', 'install|uninstall', 'encrypt|decrypt', 'indoor|outdoor', 'net|gross', 'domestic|international'].map(g => g.split('|').map(x => new Set(x.split(' ').map(stem))));
export function rivals(key) { for (const g of RIVALS) { const i = g.findIndex(s => s.has(key)); if (i >= 0) return new Set(g.flatMap((s, j) => j === i ? [] : [...s])); } return null; }

// whether two blocks stand in one place of the page: under the same headings, and both in the text or both beside it. a table that was
// moved to where it belongs, and the page number in front of it, are neighbours by order alone
export const together = (a, b) => !!a.edge === !!b.edge && a.enclosure === b.enclosure &&
  (a.path === b.path || (a.path || []).join('\n') === (b.path || []).join('\n'));
// a cost that is not told in money: "in FLOPs", "in GPU hours", "the memory cost". what it is told in then
const COST = /(?<!\p{L})(?:costs?|price)(?!\p{L})/iu, IN_UNIT = /(?<!\p{L})in\s+(?:terms of\s+)?(?:(?:gpu|cpu|tpu|core|compute|computing|machine|human|man|person)[- ]?)?(?:([tgmk]?flops?|operations|steps|cycles|tokens?|parameters|params|compute|computation|requests|queries|gpus?|lives|calories|energy|joules?|[km]?wh|kilowatt[- ]hours?|watts?|carbon|co2|emissions)|(hours?|minutes?|seconds?|milliseconds?|ms|days?|weeks?|months?|years?|time)|(bytes?|memory|ram|[kmgt]i?b|storage|disk space))(?!\p{L})/iu, OF_WORK = /(?<!\p{L})(?:(comput\p{L}+|algorithmic|asymptotic|carbon|environmental)|(time|runtime|latency)|(memory|space))[- ]costs?(?!\p{L})/iu;
// "what does an hour of GPU time cost" asks for a price: there the cost is what the thing does, and no noun of its own
export const costIn = q => { if (!COST.test(q)) return ''; const m = IN_UNIT.exec(q) || !/(?<!\p{L})(?:do|does|did|would|will|can|might)\s(?:.*\s)?cost(?!\p{L})/iu.test(q) && OF_WORK.exec(q); return !m ? '' : m[1] ? 'number' : m[2] ? 'duration' : 'bytes'; };
