// "did the rent change since last time?" asks about the reads of the one who asks, and no page can answer it. a question is taken so when three
// things hold: it names an earlier read of the asker ("since my last visit", "than last time", "od minula"), every part of it asks for a change,
// and nothing says that it is about somebody else, about words in quotes, or about two versions. what is left of its words is the subject. all
// other questions belong to the page. english and czech
const w = s => `(?<![\\p{L}\\p{N}])(?:${s})(?![\\p{L}\\p{N}])`, is = (s, flags = 'iu') => new RegExp(w(s), flags);
const LEAF = `(?:web ?)?(?:page|site|website|document|doc|docs|documentation|article|post|thread|url|link|address)`, PAGE = `(?:this|the|that) (?:whole |same )?${LEAF}`;
// ---- the earlier read
const THAN = `(?:since|from|than|as|like|unlike|versus|vs|compare[sd]? (?:to|with)|in comparison (?:to|with))(?: (?:on|at|in|during))?`, NEWEST = `(?:very )?(?:last|latest|previous|prior|most recent)`, HAVE = `(?:i|we)(?:'ve| have|'d| had)?`;
const LOOK = `(?:visited|read|looked at|looked|checked|viewed|opened|saw|seen|came)`, AT = `(?: (?:it|this|${PAGE}))?`;
const EARLIER = [
  `${THAN} (?:my|our) ${NEWEST} (?:visit|time|check|read|reading|look|session)`, `${THAN} (?:the )?last time (?:that |when )?${HAVE} (?:${LOOK}|was|were)`, `${THAN} (?:when )?${HAVE} last (?:${LOOK}|was|were)`,
  `${THAN} (?:when )?${HAVE} (?:(?:was|were)(?: here)?|${LOOK}${AT}) (?:last time|last|the last time)`, `since ${HAVE} (?:read|visited|checked|looked at|opened) (?:it|${PAGE})`, `${THAN} (?:the )?(?:last|previous) (?:time|visit|check|read|look)`,
].join('|');
const OD = `(?:od|oproti|proti|než|jako(?: při)?|ve srovnání s)`, KDYSI = `(?:poslední\\p{L}*|minul(?:é|ého|ou|ém)|předchozí\\p{L}*)`;
const DRIV = [
  `${OD} (?:(?:mé|mojí|moji|mého|mojeho|mou|naší|našeho|naši) )?${KDYSI} (?:návštěv\\p{L}+|čtení|přečtení|kontrol\\p{L}+)`, `${OD} (?:minula|minule|minulu|posledně|naposled(?:y|ka)?|poslední)`,
  `(?:od|než) (?:té )?(?:doby|chvíle|okamžiku)?,? ?(?:co|kdy|když) (?=(?:\\p{L}+ ){0,6}naposledy)(?=(?:\\p{L}+ ){0,6}(?:jsem|jsme))(?:(?:jsem|jsme|to|tu|tady|zde|sem|se|si|naposledy|na|tohle|tuhle|tuto|stránk\\p{L}+|by[lt]\\p{L}*|čet\\p{L}*|čt\\p{L}*|díval\\p{L}*|koukal\\p{L}*|kontroloval\\p{L}*|navštívil\\p{L}*|otevřel\\p{L}*|viděl\\p{L}*)(?: |$|(?=[,;:.!?]))){2,9}`,
].join('|');
const WHEN = new RegExp(w(`${EARLIER}|${DRIV}`), 'giu');
// "was the turnout higher than last time?" compares two elections and not two reads. without "my" or "I" only "since" is plain enough, or a word
// that what was seen before is meant: "still", or the page itself
const PLAIN = /^(?:since|od)(?!\p{L})|(?<!\p{L})(?:my|our|i|we|mé|mojí|moji|mého|mojeho|mou|naší|našeho|naši|jsem|jsme)(?!\p{L})/iu, SEEN = new RegExp(w(`still|pořád|stále|${PAGE}|(?:tato|tahle|této|téhle|tuto|tuhle) strán\\p{L}+`), 'iu');
// ---- what may follow it. a visit "to the dentist", "of the president" or "on Monday" is another one than the last read
const HERE = new RegExp(`^(?: (?:(?:to|of|at|on|in) )?${PAGE}| (?:na )?(?:této|téhle|tyhle|té|tuto|tuhle) strán\\p{L}+| na webu| (?:here|it|them|this|that|these|those|tu|tady|zde|sem)(?! ${LEAF}))+(?![\\p{L}\\p{N}])`, 'iu');
const PART = `(?:section|part|paragraph|clause|chapter|table|list|row|column|terms|conditions|policy|rules|settings|notes|faq|plans|prices|pricing|sekc\\p{L}+|část\\p{L}+|tabulc\\p{L}+|seznam\\p{L}*|odstavc\\p{L}+|kapitol\\p{L}+|ceník\\p{L}*|podmínk\\p{L}+|pravidl\\p{L}+)`;
const ABOUT = new RegExp(`^ (?:(?:about|regarding|concerning|when it comes to|with regard to|as to|ohledně|o|u) (?=\\p{L}|\\p{N})|(?:in|on|under|within|v|ve|na) (?=(?:[\\p{L}\\p{N}'-]+ ){0,5}${PART}(?:$|[ ,;:.!?])))`, 'iu');
const NEXT = `(?:what|which|how|who|why|when|where|has|have|had|is|are|was|were|did|does|do|can|could|will|if|whether|tell|show|list|any|co|jak|jaká|jaké|jaký|kolik|kdo|kdy|kde|proč|je|jsou|změnil\\p{L}*|zda|jestli)`;
const REST = new RegExp(`^(?: (?:please|thanks|thank you|at all|so far|again|now|yet|then|prosím|díky|vůbec|teď))*(?:$|\\s*[,;:.!?–—]|\\s+-\\s|\\s+(?:and |or |but |a |ale )?${NEXT}(?![\\p{L}\\p{N}]))`, 'iu');
// the thing that was read is a subject too: "since I last read the refund policy", "since I last checked the prices"
const THING = /^ (?:the|your|their|its|these|those) [\p{L}\p{N}'-]+(?: [\p{L}\p{N}'-]+){0,4}$/iu, READ = /(?:read|looked at|checked|viewed)$/iu;
// ---- the change
const CHANGE = `chang(?:e|es|ed|ing)|unchanged|updat(?:e|es|ed|ing)|differ(?:s|ed|ent|ently|ence|ences)?|new|newer|newly|news|add(?:ed|itions?)|remov(?:ed|als?)|drop(?:s|ped)?|delet(?:ed|ions?)|gone|risen|rises?|rose|rais(?:e|es|ed)|fall(?:s|en)?|fell|increas(?:e|es|ed)|decreas(?:e|es|ed)|reduc(?:ed|tions?)|lowered|lower|higher|cut|cheaper|dearer|longer|shorter|bigger|smaller|larger|stricter|more|less|fewer|earlier|later|still|same|moved|replaced|edit(?:s|ed)|revis(?:ed|ions?)|modif(?:ied|ications?)|alter(?:ed|ations?)|amend(?:ed|ments?)|extended|shortened|grown|grew|shrunk|anymore|(?:dis)?appeared|vanished|introduced|up|down|went`
  + `|změn\\p{L}*|nezměn\\p{L}*|nov(?:é|ý|á|ého|ou|ých|ě|í|ým|ém|inky|inek)|jin(?:é|ý|á|ak|ého|ou|ých)|přiby\\p{L}*|uby\\p{L}*|zmize\\p{L}*|zvýš\\p{L}*|zved\\p{L}*|sníž\\p{L}*|kles\\p{L}*|stoup\\p{L}*|vzrost\\p{L}*|zdraž\\p{L}*|zlevn\\p{L}*|prodlouž\\p{L}*|zkrát\\p{L}*|zpřísn\\p{L}*|stejn\\p{L}*|pořád|stále|aktualiz\\p{L}*|uprav\\p{L}*|rozdíl\\p{L}*|liší|dražší|levnější|delší|kratší|vyšší|nižší|více?|méně|míň|přidal\\p{L}*|smazal\\p{L}*|odstran\\p{L}*|přesunul\\p{L}*`;
// in czech the change often comes after it: "co se od minula změnilo", "je tam od minula něco nového o psech". nothing can be hung on "od minula",
// so whatever follows belongs to the question. after "od poslední návštěvy" only a word of the change does
const MINULA = /(?:minula|posledně|posledne|naposled(?:y|ka)?|minule|naposledy(?: \p{L}+)*)$/iu, ON = new RegExp(`^ (?:(?:to|tu|tady|zde|tam|se|na (?:té|této|téhle) stránce) )*(?:něco |cokoli |nějak\\p{L}* |ne)?(?:${CHANGE})(?![\\p{L}\\p{N}])`, 'iu');
const CHANGED = is(CHANGE), COMPARED = /^(?:unlike|versus|vs|compare[sd]?|in comparison|oproti|proti|ve srovnání)/iu;
// ---- what is about something else. who, why and when are not told by two readings, and advice is not either
const ELSE = is(`mean(?:s|ing)?|(?:would|should) you|translat\\p{L}*|phrase|znamen\\p{L}*|says?|said|claim(?:s|ed)?|writes?|wrote|thinks?|mention(?:s|ed)?|according|reports?|reported|should|(?:must|can|may|do|am|shall|could) i|how to|mám|máme|můžu|mohu|podle`), ASIDE = /^(?:who|whom|whose|why|when|where|how (?:do|can|could|should|to|would)|kdo|komu|čí|proč|kdy|kde|kam|jak (?:si|mám|můžu|na|se(?! (?:\p{L}+l[aoiy]?|liší)(?![\p{L}\p{N}]))))(?![\p{L}\p{N}])/iu;
const SPAN = /(?<![\p{L}\p{N}])(?:from|between|od|mezi|z) (?:version |verz(?:e|í|i|emi) |v\.? ?)?\d[\w.]* (?:to|and|until|do|a|na) (?:version |verz(?:e|í|i|emi) |v\.? ?)?\d/iu;
// "what did the vet change?" asks what somebody did. "what did the fee change to?" does not
const DOER = new RegExp(`^(?:what|which(?: [\\p{L}-]+){1,3}) (?:did|does|has|have|had) (?!(?:been|they|it|you|this|that|(?:the|this|that) ${LEAF})(?![\\p{L}\\p{N}]))[^,;]+? (?:${CHANGE})$`, 'iu');
const LEAD = /^(?:(?:and |so |but )?(?:what|how) about |a co (?!(?:se|je|jsou|by|byl\p{L}*|nov\p{L}*|jin\p{L}*)(?![\p{L}\p{N}])))?(?:(?:so|ok|okay|and|but|or|hi|hey|hello|please|then|well|a|i|tak|ahoj|prosím),? )*(?:(?:(?:can|could|would|will) you (?:please )?)?(?:(?:tell|show|give|let) (?:me|us)(?: know)?|show|list|find out|check|compare)(?: about)? |do you know |(?:i(?:'d| would) like|i want|i need) to (?:know|see) |(?:řekni|ukaž|napiš|zjisti)(?: mi)?,? )*/iu;
// ---- the subject: what is left when the small words, the change and the page itself are taken away
const SMALL = new Set(('a an the this that these those of in on at to for by with from about into per my our your their its his her it they them he she you i we me us and or but nor is are was were be been being has have had do does did done will would can could shall may might if whether there here any some all every each no not what which how much many else ever yet so far now then just only also really actually exactly currently since last very than as like tell show list give know see please let anything something everything thing things part parts line lines section text content contents information detail details page pages site website document doc article post thread url link address go goes going long high low expensive cheap whole one ones amount number numbers '
  + 'se si je jsou byl byla bylo byly být bude co jak jaký jaká jaké který která které kteří kolik v ve na od do z ze za o u k ke s pro při po tu tam tady zde ta ten to ty tento tato toto té tom tomu mi mě já jsem jsme už ještě něco cokoli všechno nějak nějaké nějaká nějaký prosím řekni ukaž že zda jestli a i nebo ale oproti proti než jako stránka stránce stránky stránku web webu stránkách ohledně sekce sekci části počet počtu').split(' '));
// a question of its own begins with one of these, and only a new one, never the middle of a sentence, is cut off
const ASKS = new RegExp(`^${NEXT}(?![\\p{L}\\p{N}])`, 'iu'), CUT = new RegExp(`\u0002|[;?!]|\\.(?= )|,? (?:and|but|or|then|a|ale|nebo) (?=${NEXT}(?![\\p{L}\\p{N}]))|, (?=${NEXT}(?![\\p{L}\\p{N}]))`, 'iu'), NOTHING = new RegExp(`^(?:${CHANGE}|please|thanks|prosím|díky)$`, 'iu');
// many write czech without its accents. then every rule is read without them as well, but only when such a question names an earlier read in czech
export const fold = s => s.normalize('NFD').replace(/\p{M}/gu, '');
const RULES = { WHEN, PLAIN, SEEN, HERE, ABOUT, REST, ON, CHANGED, ELSE, ASIDE, SPAN, DOER, LEAD, ASKS, CUT, NOTHING, SMALL }, CZECH = new RegExp(w(DRIV), 'iu'), NAKED = new RegExp(w(fold(DRIV)), 'iu'), BARE = { ...Object.fromEntries(Object.entries(RULES).filter(([, r]) => r instanceof RegExp).map(([k, r]) => [k, new RegExp(fold(r.source), r.flags)])), SMALL: new Set([...SMALL].map(fold)) };
const WORDS = /[\p{L}\p{N}]+(?:[_'’.-][\p{L}\p{N}]+)*/gu, wordsIn = s => (s.match(WORDS) || []).map(x => x.replace(/['’]s$/u, ''));

// null when the question belongs to the page. otherwise { subject, words }, and both are empty when it asks about the page as a whole. czech says
// how its words change their endings, and plain that they were written without accents
export function sinceVisit(question) {
  if (typeof question !== 'string' || question.length > 300) return null; const q = question.normalize('NFC').replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
  const plain = /^[\x00-\x7f]*$/.test(q) && NAKED.test(q), { WHEN, PLAIN, SEEN, HERE, ABOUT, REST, ON, CHANGED, ELSE, ASIDE, SPAN, DOER, LEAD, ASKS, CUT, NOTHING, SMALL } = plain ? BARE : RULES;
  // what stands in quotes is a name and says nothing of the question. it only counts as a subject
  const names = [], bare = q.replace(/"([^"]*)"|“([^”]*)”|„([^“”]*)[“”]|«([^»]*)»|»([^«]*)«|`([^`]*)`|(?<![\p{L}\p{N}])'([^']*)'(?![\p{L}\p{N}])/gu, (m, ...g) => { names.push(g.slice(0, 7).find(x => x !== undefined) || ''); return `\u0001${names.length - 1}\u0001`; });
  if (/["“”„«»`]/.test(bare)) return null; const found = [...bare.matchAll(WHEN)]; if (found.length !== 1) return null; const m = found[0]; if (!PLAIN.test(m[0]) && !SEEN.test(bare)) return null;
  let after = bare.slice(m.index + m[0].length), more = '', joint = '\u0002'; const cs = (plain ? NAKED : CZECH).test(q); after = after.replace(HERE, ''); const thing = READ.test(m[0]) && THING.exec(after.replace(/[?!.…\s]+$/, '')); if (thing) { more = thing[0]; after = ''; } else { const about = ABOUT.exec(after); if (about) { more = after.slice(about[0].length); after = ''; } else if (cs && ON.test(after)) joint = ''; else if (!REST.test(after)) { if (!cs || !MINULA.test(m[0]) || plain && /minule$/i.test(m[0])) return null; joint = ''; } }
  // each part that is a question of its own has to ask for a change. one about the page beside it leaves the whole to the page
  const parts = `${joint ? bare.slice(0, m.index) : bare.slice(0, m.index).trimEnd()}${joint}${after}`.split(CUT).map(s => s.replace(/^[\s,:.–—-]+|[\s,:.…–—-]+$/g, '').replace(LEAD, '')).filter(s => /[\p{L}\p{N}\u0001]/u.test(s));
  const asks = parts.filter(s => ASKS.test(s)), free = parts.filter(s => !asks.includes(s)), compared = COMPARED.test(m[0]);
  if (parts.some(s => ELSE.test(s) || ASIDE.test(s) || SPAN.test(s) || DOER.test(s)) || ELSE.test(more) || SPAN.test(more)) return null; if (asks.some(s => !CHANGED.test(s) && !compared) || !parts.some(s => CHANGED.test(s)) && !(compared && asks.length)) return null;
  const said = [...asks, ...free, more].join(' ').replace(/\u0001(\d+)\u0001/g, (_, i) => ` ${names[i]} `).replace(/(?<=\p{L})['’]s(?!\p{L})/gu, ''), words = [...new Set(wordsIn(said).filter(x => !SMALL.has(x.toLowerCase()) && !NOTHING.test(x)))].slice(0, 12);
  return { subject: words.join(' '), words, ...(plain || CZECH.test(q) ? { czech: true } : {}), ...(plain ? { plain } : {}) };
}
