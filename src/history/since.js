// "what changed since my last visit?" asks about the reads of the one who asks, and no page can answer it. only a question that is this and
// nothing else is told apart here: one that names a thing ("the rent"), a version, somebody else's visit, or quotes such words, is about the
// page and stays with it. english and czech
const PAGE = `(?:this|the|that) (?:web ?)?(?:page|site|document|doc|article|post|thread)`, HERE = `(?: here| (?:on|in|at|to|with|about) ${PAGE})?`;
const SAW = `(?:visited|read|looked at|looked|checked|saw|seen|opened|came)`, WAS = `(?:was|were)`, IT = `(?: here| it| (?:at )?(?:it|this)| ${PAGE})?`;
const WHEN = `(?:(?:since|from) (?:my|our) (?:last|latest|previous|most recent) (?:visit|time|read|reading|look|check)(?: here| (?:to|of|at|on) ${PAGE})?|since (?:i|we)(?:'ve| have)? last ${SAW}${IT}|since (?:i|we) ${WAS} last here|since (?:i|we) ${WAS} here last|since (?:the )?last time (?:i|we) (?:${SAW}${IT}|${WAS} here))`;
const NEW = `(?:changed|new|different|updated)`, ANY = `(?:(?:anything|something)(?: else)?|it|${PAGE})`;
const WHAT = [
  `what(?:'s| is| are| has| have| was| were|'ve)?(?: all)?(?: been)? ${NEW}${HERE}`, `what (?:did|does) change${HERE}`, `what(?:'s| is| are| were)? the (?:changes?|differences?|updates?)${HERE}`, `(?:what|which)(?: things| parts)? (?:has |have )?(?:been )?changed${HERE}`,
  `(?:has|have|is|was) ${ANY}(?: been)? ${NEW}${HERE}`, `did ${ANY} change${HERE}`, `(?:is|was) there (?:anything|something) (?:new|different)${HERE}`, `(?:are|were|have) there (?:been )?(?:any )?(?:changes|differences|updates)${HERE}`,
  `(?:if|whether) (?:${ANY}|there (?:is|was) (?:anything|something))(?: has| is| was)?(?: been)? ${NEW}${HERE}`, `(?:all |any )?(?:of )?(?:the )?(?:changes|differences|updates)${HERE}`, `anything (?:new|changed|different)${HERE}`,
].join('|');
const LEAD = `(?:(?:so|ok|okay|and|hi|hey|hello|please),? )*(?:(?:(?:can|could|would|will) you (?:please )?)?(?:tell me|show me|show|list|give me|find out|check)(?: about)? |do you know |i(?:'d| would) like to (?:know|see) |i want to (?:know|see) )?`;
const TU = `(?: tu| tady| zde| na (?:této|téhle|tyhle|té) stránce)?`, OD = `od (?:(?:mé|mojí|naší) (?:poslední|minulé|předchozí) návštěvy|(?:mého|našeho) (?:posledního|minulého) (?:čtení|přečtení)|(?:té )?(?:doby|chvíle),? (?:co|kdy) (?:jsem|jsme) (?:tu |tady )?(?:byl[aiy]? )?naposledy(?: (?:tu|tady))?(?: byl[aiy]?)?)${TU}`;
const CO = `(?:co(?: všechno)? se${TU} změnilo${TU}|co(?: všechno)? je${TU} (?:nového|jiného|jinak)${TU}|co${TU} přibylo${TU}|změnilo se${TU}(?: něco| cokoli)?${TU}|je${TU} (?:něco|cokoli) nového${TU}|jaké${TU} jsou změny${TU})`, ZDVORILE = `(?:(?:prosím|ahoj|tak),? )*(?:(?:řekni|ukaž|napiš) mi,? )?`;
const ASKED = [`${LEAD}(?:${WHAT}) ${WHEN}`, `${LEAD}${WHEN},? (?:${WHAT})`, `${ZDVORILE}${CO} ${OD}`, `${ZDVORILE}${OD},? ${CO}`].map(s => new RegExp(`^(?:${s})(?:,? (?:please|prosím))?$`, 'u'));
export function sinceVisit(question) {
  if (typeof question !== 'string' || question.length > 200 || /["“”„«»`<>]/.test(question)) return false;
  const q = question.normalize('NFC').toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim().replace(/\s*[?!.…]+$/, ''); return ASKED.some(r => r.test(q));
}
