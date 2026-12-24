// tells what a question asks from the words it is wrapped in. "hi, i'm planning a trip and was wondering how much an adult
// ticket costs these days, thanks" asks "how much an adult ticket costs". nothing here knows a page or a topic: only greetings,
// polite openings, and where verbs, adverbs and side clauses stand in an english or czech sentence.
import { WORD, IRREGULAR } from './lex.js';

const WH = "what(?:'s)?|which|who(?:'s)?|whom|whose|when(?:'s)?|where(?:'s)?|why|how|jak(?:ý|á|é|ou)?\\p{L}{0,3}|kter\\p{L}{1,4}|kolik\\p{L}?|kdy|kde|kam|odkud|co|kdo|proč|čím|komu";
const AUX = "is|are|was|were|do|does|did|can|could|may|must|should|will|would|has|have|am|je|jsou|lze|smí|smím|může|můžu|mohu|musí|musím|mám|má|dá se";
const POLITE = [
  /^(?:hi|hello|hey|ok(?:ay)?|so|well|right|please|sorry|excuse me|quick question|question|dobrý den|ahoj|prosím(?: vás)?|promiňte)(?:\s+there)?\s*[,.!:–-]?\s+/iu,
  /^(?:and|but|also|a|ale)\s+(?=(?:what|which|who|when|where|why|how|is|are|do|does|can|jak|kolik|kdy|kde)\b)/iu,
  /^(?:can|could|would|will) (?:you|someone|anybody|anyone)(?: please| kindly| possibly)?\s+(?:tell|show|let|help|explain|check|find|look up|confirm|say|remind|clarify|give)(?: to)?(?:\s+(?:me|us))?(?:\s+(?:know|out|understand|find out|figure out|check|see))?\s*(?:about\s+)?/iu,
  /^(?:just\s+|only\s+)?(?:wondering|curious|checking|asking)\s*[,:–-]?\s+(?:here\s+)?/iu,
  /^(?:please\s+)?(?:tell|show|let) (?:me|us)(?: know)?\s+/iu, /^(?:do|does|did) (?:you|anyone|anybody) (?:happen to )?know\s+(?:about\s+)?/iu,
  /^(?:any (?:idea|chance you know|clue)|is it (?:possible|clear) to (?:tell|say|know)|is there any (?:info|information|word) (?:on|about))\s+/iu,
  /^i(?:'m| am|'d| would|'ve| have| was| just| really| need| want| wonder)?(?:\s+(?:just|really|also|only|still|now|actually|been|a bit))*(?:\s+(?:wonder(?:ing)?|curious|trying|try|like|love|need(?:ing)?|want(?:ing)?|looking|hoping|interested|not sure|unsure|asking|confused))?(?:\s+(?:to|for|about|in|as))?(?:\s+(?:know|find out|find|figure out|understand|see|learn|check|work out|confirm|hear|be sure|determine|establish))?(?:\s+(?:about|out))?\s+(?=(?:what|which|who|whom|whose|when|where|why|how|if|whether)(?:'s)?\b)/iu,
  /^(?:chtěl[a]? bych (?:se )?(?:vědět|zeptat|zjistit)|zajímá mě|zajímalo by mě|potřebuj[iu] (?:vědět|zjistit)|(?:můžete|můžeš|mohl[ai]? byste)(?: mi)?(?: prosím)? (?:říct|říci|poradit|prozradit)|nevíte(?: prosím)?|víte|řekněte mi|řekni mi)\s*,?\s*/iu,
];
const TAIL = [/[\s,]+(?:please|thanks|thank you|thx|cheers|prosím|díky|děkuji|děkuju)(?:\s+(?:in advance|a lot|so much|předem))?\s*(?=[?.!]*$)/iu, /[\s,]+(?:according to|based on|judging by) (?:the|this|that|their|your|its) (?:\p{L}+\s+)?(?:page|site|website|docs?|documentation|article|text|guide|manual)\s*(?=[?.!]*$)/iu, /[\s,]+(?:on|in|from) (?:this|that) (?:page|site|website|article|document)\s*(?=[?.!]*$)/iu,
  /[\s,]+(?:or (?:something|so|anything|what|not)|by any chance|if (?:any|possible|at all|you know|there is one)|exactly|at all|anyway|though|roughly|approximately|these days|right now|at the moment|as of now|podle (?:té(?:to)? )?(?:stránky|webu|článku))\s*(?=[?.!]*$)/iu];
const isAsk = s => new RegExp(`(?:^|[\\s,(])(?:${WH})(?![\\p{L}])|^\\s*(?:${AUX})(?![\\p{L}])|\\?\\s*$`, 'iu').test(s);

// the request itself, and what was said around it
export function request(question) {
  let q = question.replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim(); const side = [];
  const strip = s => { for (let go = true, n = 0; go && n < 6; n++) { go = false; for (const re of POLITE) { const t = s.replace(re, ''); if (t !== s && /\p{L}/u.test(t)) { s = t; go = true; } } } for (let go = true, n = 0; go && n < 5; n++) { go = false; for (const re of TAIL) { const t = s.replace(re, ''); if (t !== s && /\p{L}{2}.*\p{L}{2}/u.test(t)) { s = t; go = true; } } } return s; };
  // whole sentences that ask nothing: "I am planning a trip in March."
  const S = q.split(/(?<=[.!?])\s+(?=["'“(]?\p{Lu})/u), form = s => /^(?:please\s+)?(?:give|include|state|provide|name|list|answer|specify|quote|uveď\p{L}*|napiš\p{L}*)\b/iu.test(s);
  if (S.length > 1 && S.some(isAsk)) { const keep = []; for (const s of S) if (isAsk(s) || form(s)) keep.push(s); else side.push(s); q = keep.join(' '); }
  q = q.split(/(?<=\?)\s+/).map(strip).join(' ');
  // "I have a small dog, how much ...": what comes before the question sets the scene. "for the pro plan, what ..." names the thing
  const m = new RegExp(`^((?:i|we|my|our|there|it|this|the|a|an|as|since|because|given|assuming|suppose|say|let's|jsem|mám|chci|chceme|jedeme)(?=[\\s'])[^?]{6,}?),?\\s+(?:and|but|so|a|ale|tak)?\\s*((?:(?:at|in|for|from|to|by|until|on) )?(?:${WH}|(?:can|could|would|will) (?:you|someone|anyone)|do you know|is it|is there|are there|whether|jestli|zda)\\s.*)$`, 'iu').exec(q);
  if (m && /[,;:–-]\s*$|,\s+(?:and|but|so|a|ale|tak)?\s*$/.test(q.slice(0, q.length - m[2].length)) && !new RegExp(`(?:^|\\s)(?:${WH})\\s`, 'iu').test(m[1])) { side.push(m[1]); q = strip(m[2]); }
  // the rest of a polite opening: "wondering if ...", "how come"
  q = q.replace(/^how come\s+/i, 'why ').replace(/^(?:if|whether|jestli|zda)\s+(?=.*\S\s*\??$)/iu, (x) => /,\s/.test(q) ? x : 'is it so that ').replace(/^is there (?:a|any|some) (?:chance|way|possibility|option)(?: that)? (i|we|you|they|one) (?:can|could|might|may)\s+/iu, 'can $1 ').replace(/^is there (?:a|any|some) (?:way|possibility|option|chance) (?:to|of|for \p{L}+ to)\s+/iu, 'how to ').replace(/^what's\s/i, 'what is ').replace(/^what (?:is|was) the (?:whole |main |actual )?(?:purpose|point|role|aim) (?:of|behind) (?:having |using )?(.+?)\s*\??$/iu, 'what does $1 do?').replace(/^(who|where|when|how)'s\s/i, '$1 is ');
  q = q.replace(/\bwho (?:was|were|is) the first (?:person|people|one|man|woman|human|scientist)?\s*to\s+/iu, 'who first ').replace(/,?\s+and\s+(?:(?:in\s+)?(?:what|which) year|when)\s+(?:was|is|did)\s+(?:that|this|it)(?:\s+happen)?\s*\?*$/iu, ' and when?').replace(/(?<!how many )\b(?:two|2) times\b(?! (?:as|the|more|a|per))/giu, 'twice');
  return { ask: q.trim() || question.trim(), side: side.join(' ') };
}

// everyday verbs. position alone cannot tell "to return" from "to school"
const VERBS = new Set(('accept access add allow answer appear apply arrive ask avoid become begin book borrow break bring build buy call cancel carry catch change charge check choose clean clear click close collect combine come compare complete configure connect consider contact contain continue control convert copy cost count cover create cut deal decide delete deliver depend describe design disable discover download drive drop eat enable end enter exit expect expire explain fail fall feed feel fill find finish fit fix follow forget get give go grow handle happen hear help hit hold hope ignore include increase insert install invite join jump keep kill know last launch lay lead learn leave let lift limit list listen live load lock log look lose make manage mean measure meet mention miss misplace mount move need notice obtain offer open order organize own pack park pass pay perform pick place plan play post prepare press prevent print process produce protect provide publish pull purchase push put quit raise reach read receive recommend reduce refund refuse register release remain remember remove rename renew rent repair replace reply report request require reset restart restore return ride run save say search see select sell send serve set share show sign sit skip sleep slow smoke solve sort speak spend stand start stay stop store submit suggest supply support swim switch take talk tell throw touch track train transfer translate travel treat trigger try turn type uninstall unlock update upgrade upload use visit wait walk want warn wash watch wear weigh win work write').split(' '));
export const lemma = w => { const l = w.toLowerCase(); if (VERBS.has(l)) return l; if (IRREGULAR[l] && VERBS.has(IRREGULAR[l])) return IRREGULAR[l]; for (const [re, to] of [[/ies$/, 'y'], [/es$/, ''], [/s$/, ''], [/ied$/, 'y'], [/ed$/, ''], [/ed$/, 'e'], [/(.)\1ed$/, '$1'], [/ing$/, ''], [/ing$/, 'e'], [/(.)\1ing$/, '$1']]) if (re.test(l) && VERBS.has(l.replace(re, to))) return l.replace(re, to); return ''; };
export const isVerb = w => !!lemma(w);
const PRONOUN = /^(?:i|you|we|they|he|she|it|one|someone|somebody|people|who)$/i, MODAL = /^(?:to|can|could|will|would|should|must|may|might|do|does|did|don't|doesn't|didn't|can't|cannot|won't|shouldn't|not|never|let|please|gonna)$/i, DET = /^(?:the|a|an|my|your|our|their|its|his|her|this|that|these|those|any|some|no|each|every|which|what|how|many|much|more|most|of)$/i, PREP = /^(?:before|after|without|by|when|while|for|from|about|than|of|instead|on|in)$/i;
const ADVERB = /^(?:\p{L}{3,}ly|still|already|also|again|even|ever|just|once|twice|instead|together|otherwise|else|soon|yet|quite|rather|pretty|straight|away|ahead|back|up|out|off|down|along|around|nowadays|currently|today|now|then|personally|jinak|vlastně|zrovna|ještě|už|také|hned)$/iu;
// "if my upload is 300 MB, what ...": the circumstances told before the question
export const clause = q => new RegExp(`^\\s*(?:and\\s+|but\\s+)?(?:if|once|when|whenever|after|before|since|while|because|as|in case|unless|until|suppose|say|given|pokud|když|až|jestli(?:že)?|protože|než)\\s([^?]{4,}?),\\s+(?:then\\s+|so\\s+|tak\\s+)?(?:(?:at|in|for|from|to|by|until|on|do|od|v|na)\\s+)?(?:${WH}|${AUX})\\s`, 'iu').exec(q)?.[1] || '';
// for every word of the request: a verb or an adverb says how it was put, a noun or a name what it is about
export function roles(q) {
  const W = q.match(/[\p{L}\p{N}_'./-]+|[,;?]/gu) || [], out = new Map();
  // "if i arrive late, how do i get in": the clause before the question sets the scene. its verbs are only how it was put, its
  // nouns still count, though less than those of the question
  const lead = clause(q), set = lead ? q.indexOf(lead) + lead.length : 0; let pos = 0;
  W.forEach((w, i) => {
    pos = q.indexOf(w, pos) + w.length; const early = pos <= set;
    const low = w.toLowerCase(), prev = W[i - 1] || '', prev2 = W[i - 2] || '', next = W[i + 1] || ''; if (!/\p{L}/u.test(w)) return; let role = 'noun';
    if (ADVERB.test(w) && !DET.test(prev)) role = 'adverb';
    else if (i === 1 && /^(?:who|what|when|where|why|how|which)$/i.test(prev) && isVerb(w)) role = 'verb';
    else if (/^\p{Lu}/u.test(w) && i) role = 'name';
    else if (PRONOUN.test(prev) && !/^(?:which|what)$/i.test(prev2)) role = isVerb(w) || /(?:s|ed|en|e|t|d)$/.test(low) || i === W.length - 1 || DET.test(next) ? 'verb' : 'noun';
    // "můžu do parku přijít"
    else if (/\p{L}{2}(?:[aeiyíáýěou]t|ct|ci)$/u.test(low) && W.slice(0, i).some(x => /^(?:lze|smím|smí|smíme|můžu|mohu|můžeme|můžou|mohou|může|musím|musí|musíme|chci|chceme|máme|mám|má|budu|bude|budeme|budete|budou|musím|muset|jde|dá|bych|bychom)$/i.test(x))) role = 'verb';
    // "když si půjčím loď"
    else if (/\p{L}{3}(?:ím|íme|íte|ám|áme|áte|uji|uju|ujeme|ujete)$/u.test(low) && W.slice(0, i).some(x => /^(?:když|pokud|až|jestli|že|si|se)$/i.test(x))) role = 'verb';
    // "how much does parking cost"
    else if (/ing$/.test(low) && /^(?:do|does|did|can|could|will|would|should|must|may)$/i.test(prev)) role = 'noun';
    else if (MODAL.test(prev) && (isVerb(w) || (!/^to$/i.test(prev) && !/^(?:do|does|did|can|could|will|would|should|must|may|might)$/i.test(prev)))) role = 'verb';
    // "how much is parking"
    else if (/ing$/.test(low) && /^(?:is|are|was|were)$/i.test(prev) && /^(?:what|where|when|much|many|long|often|which|who|how|why|expensive|big|far)$/i.test(prev2)) role = 'noun';
    else if (/^(?:am|is|are|was|were|be|been|being|get|gets|got|\p{L}+'(?:s|re|m))$/iu.test(prev) && (/(?:ed|ing)$/.test(low) || isVerb(w))) role = 'verb';
    else if (isVerb(w) && !DET.test(prev)) { // "does curl follow", "redirects followed", "giving up", "in one go"
      const tail = !next || /^[,;?]$/.test(next) || DET.test(next) || PREP.test(next) || /^(?:to|with|at|under|into|over|as|if|until|per|up|off|out|down|on)$/i.test(next), helped = W.slice(0, i).some(x => /^(?:do|does|did|can|could|will|would|should|must|may|might|is|are|was|were|has|have|gets?)$/i.test(x));
      // "on the free plan" ends in a noun, "does the tool follow" in a verb: it depends on what the phrase hangs on
      let d = i - 1; while (d > 0 && i - d < 6 && !DET.test(W[d]) && !PREP.test(W[d]) && !MODAL.test(W[d]) && !/^(?:is|are|was|were|has|have|to|with|at|under|into|and|or|,)$/i.test(W[d])) d--;
      const hangs = DET.test(W[d]) ? W[d - 1] || '' : W[d], noun = /^(?:of|in|on|for|from|to|with|at|under|into|by|about|than|per|and|or|without)$/i.test(hangs);
      if ((helped && tail && i > 1 && !noun) || (/ing$/.test(low) && (PREP.test(prev) || ADVERB.test(next) || (/^(?:in|on|to)$/i.test(next) && !/^(?:is|are|was|were|be)$/i.test(prev)))) || (/^(?:up|off|out|down|back|away)$/i.test(next))) role = 'verb'; }
    // "in advance", "for good": how, not what
    if (role === 'noun' && /^(?:in|for|at|by|on|as)$/i.test(prev) && /^(?:advance|good|total|general|practice|short|full|once|all|last|least|most|present|hand|chance|accident|mistake|usual|person|person's|particular|principle|detail|theory|addition|case|purpose|sudden|average|begin|first)$/i.test(w) && !/^(?:of)$/i.test(next)) role = 'adverb';
    if (early) role = role === 'name' ? role : role === 'noun' ? 'clause' : 'scene';
    const k = low; if (!out.has(k) || out.get(k) !== 'noun') out.set(k, out.has(k) && role === 'noun' ? 'noun' : role);
  });
  // "will the tool chase before it stops": a question turned round has a verb after its subject, known to us or not
  W.forEach((w, i) => {
    if (!/^(?:do|does|did|will|would|can|could|should|must|may|might)$/i.test(w)) return; let z = i + 1, n = 0;
    for (; z < W.length && !/^[,;?]$/.test(W[z]) && !PREP.test(W[z]) && !(n > 1 && DET.test(W[z])); z++) { if (out.get(W[z].toLowerCase()) === 'verb' || (n && isVerb(W[z]))) return; if (/^(?:have|has|be|do|get)$/i.test(W[z])) return; if (!DET.test(W[z]) && !ADVERB.test(W[z])) n++; }
    while (z > i && (ADVERB.test(W[z - 1]) || DET.test(W[z - 1]))) z--;
    if (n > 1 && !/^\p{Lu}/u.test(W[z - 1])) out.set(W[z - 1].toLowerCase(), 'verb');
  });
  return out;
}
