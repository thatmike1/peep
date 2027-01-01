// a line that only leads somewhere: the name of another page, an entry of a table of contents, a heading with nothing under it, or a sentence
// that says where a thing is told. "Authentication" repeats what was asked in "how do I authenticate", and says nothing of it. "Dark rye", asked
// which breads there are, is told by its name alone. the difference is not in the link but in whether the line says anything that the question
// did not, and whether the question could be settled by a name
import { termsOf, wordsOf, degree, kindOf, gives } from './seek.js';
import { stem, sameFamily } from './lex.js';

const w = s => new RegExp(`(?<!\\p{L})(?:${s})(?!\\p{L})`, 'iu');
const HOLDS = new Set('a an the our your my its their this that these those all more about of to in on at by for from with and or how what when where which who why if you we i us is are be do does it as per via no not o a i v z s k u na do za po od pro při jak co kdy kde kdo naše náš vaše der die das ein eine und oder für von zu im am unser unsere wie was wann wo le la les un une des du et ou pour notre nos votre comment el los las una y para nuestro nuestra cómo qué'.split(' ').flatMap(x => [x, stem(x)]));
// asked whether there is such a thing, its name in a list says so. asked where a text is, the name of the text says so too
const EXISTS = /^\W*(?:(?:is|are|was|were) there(?!\p{L})|do (?:you|they)(?!\p{L})|have (?:you|they)(?!\p{L})|(?:is|are) .+ (?:available|possible|offered|included|on offer)\W*$|gibt es|(?:haben|habt|bieten|verkaufen|vermieten) (?:sie|ihr)|máte|je t(?:am|u)|jsou t(?:am|u)|y a-t-il|avez-vous|est-ce qu['’]il y a|hay|tienen?(?!\p{L}))|^\W*\p{L}+(?:ujete|áte|íte)(?!\p{L})/iu;
const TEXT = 'pages?|docs?|documentation|reference|manuals?|guides?|handbooks?|lists?|tables?|articles?|chapters?|sections?|forms?|downloads?|links?|menus?|maps?|sources?|repositor\\p{L}+|changelog|explained|described|documented|listed|written|read|learn|stránk\\p{L}*|dokumentac\\p{L}*|příručk\\p{L}*|návod\\p{L}*|seznam\\p{L}*|formulář\\p{L}*|popsán\\p{L}*|seiten?|anleitung|handbuch|liste|formular|beschrieben|erklärt|guide|manuel|liste|formulaire|expliqué\\p{L}*|página|manual|lista|formulario|explicad\\p{L}*';
const WHERE = /^\W*(?:and |so )?(?:where|(?:on |in )?(?:which|what) (?:pages?|chapters?|sections?|guides?|documents?)|kde|kam|wo|où|dónde)(?!\p{L})/iu, ASKS_TEXT = w(TEXT), CAN = /^\W*(?:can|could|may|am i allowed|is it possible|můž\p{L}*|lze|dá se|smí|kann|können|darf|peut-on|puis-je|puedo|se puede)(?!\p{L})/iu;
const POLAR = /^\W*(?:is|are|was|were|do|does|did|can|could|may|must|should|will|would|has|have|am|je|jsou|byl\p{L}*|má|mají|máte|mus\p{L}*|můž\p{L}*|lze|dá se|smí|ist|sind|hat|haben|kann|können|darf|muss|müssen|gibt|est-ce|peut-on|puis-je|dois-je|faut-il|es|está|tiene\p{L}*|hay|pued\p{L}*|debo)(?!\p{L})/iu;
// how, why, when and what then are never settled by a name. "what is", "which" and "who" may be
const TELLS = /^\W*(?:and |so |but )?(?:how(?! (?:is|was) .{0,30} (?:called|named))|why|when|what (?:if|happens?|happened|(?:do|does|did|can|should|must|would|will) (?:i|we|you|one|it|they|he|she|the|this|that|a|an)\b.*|time|to do)|jak(?!\p{L})|proč|kdy(?!\p{L})|co (?:když|mám|dělat|se stane)|wie(?! (?:heiß\p{L}*))|warum|wieso|wann|was (?:passiert|tun|mache|soll|muss|wenn)|comment|pourquoi|quand|que (?:faire|se passe)|cómo|por qué|cuándo|qué (?:pasa|hago|debo))(?!\p{L})/iu;

const seen = b => b.text && !b.hidden && !b.data && b.stated === undefined;
// a few words that make no statement: all of it a link, or no sentence at all
const STATES = /[.!;:]\s*$|(?<!\p{L})(?:is|are|was|were|has|have|must|can|may|will|need|needs|costs?(?= [\p{L}\p{Sc}\d])|opens?|closes?|jsou|má|mají|stojí|ist|sind|hat|haben|kostet|est|sont|coûte|es|son|está|cuesta)(?!\p{L})|\d/iu;
// "if you are ill", "what to wear", "can I take my car?": an entry that waits for its text
const ENTRY = /^\W*(?:(?:if|when|how|what|why|where|who|which|wenn|falls|wie|was|warum|wo|pokud|když|jak|co|proč|kde|kdy|si|comment|quand|que|où|cómo|qué|cuando|dónde)(?!\p{L})[^.,;:!]*|[^.;:!]*\?\s*)$/iu;
const label = b => seen(b) && !b.cells && b.kind !== 'pre' && b.kind !== 'dd' && b.text.length < 90 && b.text.split(/\s+/).length < 10 && (b.link > .9 && !/[.!;]\s*$/.test(b.text) || b.text.split(/\s+/).length < 7 && (!STATES.test(b.text) || ENTRY.test(b.text)) || b.kind === 'li' && ENTRY.test(b.text));
// the entries of the page's own list of names, in its text and not in its menus
export const named = ix => ix.B.map((b, i) => i).filter(i => ix.B[i].kind === 'li' && !ix.B[i].edge && label(ix.B[i]));
// words that only say that there is a text about it: "Size guide", "Returns policy"
const NAMES_TEXT = new Set('contents content toc topics index navigation links obsah inhalt sommaire índice contenido guide guides page pages overview info information detail details help faq faqs article section chapter policy policies center centre menu more instructions tips basics introduction informace přehled návod stránka übersicht infos informationen hinweise seite anleitung aperçu informations conseils información resumen ayuda'.split(' ').flatMap(x => [x, stem(x)]));
// the words of a line that the question does not have, in any form that is known
function news(ix, q, text) {
  const T = termsOf(ix, q), asked = new Set(wordsOf(q)); return [...new Set(wordsOf(text))].filter(x => !HOLDS.has(x) && !NAMES_TEXT.has(x) && !asked.has(x) && !T.some(t => (t.forms.get(x) || 0) >= .55 || sameFamily(t.key, x) >= .5));
}
// a line without a word that the question lacks can still be the answer by its order: "pip install quietqueue" for "which pip command installs
// quietqueue". what is typed starts with the tool, and what was asked to be done comes after it, where a title says that first ("install
// quietqueue") or last ("quietqueue install"). asked what the line itself does, it is an echo
const COMMAND = '(?:commands?|příkaz\\p{L}*|befehl\\p{L}*|commandes?|comandos?)', TO = '(?:(?:to|that|which|do|does|can|will|would|should|must|i|we|you|use|used|is|for|run|type|enter|k|na|pro|kterým|se|zum|um|zu|pour|de|para)\\s+)*';
const BY_COMMAND = new RegExp(`^\\W*(?:(?:and|so)\\s+)?(?:with |using )?(?:what|which|show me|give me|jak\\p{L}*|kter\\p{L}*|welche\\p{L}*|was|quel\\p{L}*|qué|cuál)(?:\\s+(?:is|are|je|ist|est|es))?(?:\\s+(?:the|der|la|el))?\\s+(?:[\\p{L}\\p{N}._-]+\\s+){0,2}?${COMMAND}\\s+${TO}([\\p{L}-]+)`, 'iu'), HOW_DO = /^\W*(?:(?:and|so)\s+)?how\s+(?:do|does|can|could|should|would|to)\s+(?:(?:i|we|you|one|somebody|someone)\s+)?([\p{L}-]+)/iu, THROUGH = /(?<!\p{L})(?:with|using|via|through|from|in|by)\s+([\p{L}\p{N}._-]+)/giu;
const SMALL = /^\s*(?:[$>#%]\s+)?([a-z][\w.-]*(?:\s+[\w@/.:=~+-]+)+)\s*$/;
function typed(q, text) {
  const line = SMALL.exec(text)?.[1].split(/\s+/), by = BY_COMMAND.exec(q), verb = (by || HOW_DO.exec(q))?.[1].toLowerCase(); if (!line || !verb || line.some(x => HOLDS.has(x.toLowerCase()) || NAMES_TEXT.has(x.toLowerCase()))) return false;
  const at = line.findIndex(x => stem(x.toLowerCase()) === stem(verb)); return at > 0 && (!!by || at < line.length - 1 || [...q.matchAll(THROUGH)].some(m => m[1].toLowerCase() === line[0].toLowerCase()));
}
// "which wire is live, red or blue?": the line that has one of the two and not the other settles it
const EITHER = /([\p{L}\p{N}-]+)\s+(?:or|nebo|oder|ou|o)\s+(?:(?:the|a|an|der|die|das|le|la|el)\s+)?([\p{L}\p{N}-]+)/iu, picks = (q, own) => { const m = EITHER.exec(q); return !!m && m.slice(1).filter(x => own.has(x.toLowerCase()) || own.has(stem(x.toLowerCase()))).length === 1; };
// "see the administrator guide", "is described in chapter 7": where it is told, and not what
const DOC = `(?:${TEXT}|faq|appendi\\p{L}+|annex|figure|leaflets?|brochures?|wiki|specification|rfc|page \\d+|p\\. ?\\d+|below|above|here|kapitol\\p{L}*|příloh\\p{L}*|níže|zde|kapitel|anhang|unten|hier|chapitre|annexe|ci-dessous|ici|capítulo|anexo|abajo|aquí)`;
const REFERS = [
  new RegExp(`(?<!\\p{L})(?:see|refer to|consult|read|(?:read|learn|find out) more|more (?:about|on|information|details)|(?:for )?(?:more |further )?(?:details|information)|viz|podrobnosti|víc[e]?|siehe|mehr|näheres|einzelheiten|voir|consultez|en savoir plus|plus d['’]informations|détails|véase|ver|consulte|más información|detalles)(?!\\p{L})[^.!?]*?(?<!\\p{L})${DOC}(?!\\p{L})`, 'iu'),
  new RegExp(`(?<!\\p{L})(?:describ(?:ed|es)|explain(?:ed|s)|covered|covers|document(?:ed|s)|listed|detailed|discuss(?:ed|es)|outlined|set out|laid out|shown|found|popsán\\p{L}*|popisuje|vysvětlen\\p{L}*|uveden\\p{L}*|beschrieben|erklärt|erläutert|aufgeführt|décrit\\p{L}*|expliqué\\p{L}*|descrit\\p{L}*|explicad\\p{L}*)(?: \\p{L}+)? (?:in|on|at|under|by|v|ve|na|im?|auf|unter|dans|sur|en)(?!\\p{L})[^.!?]*?(?<!\\p{L})${DOC}(?!\\p{L})|(?<!\\p{L})(?:described|explained|documented|popsáno|beschrieben|erklärt|décrit|descrito) (?:here|below|above|zde|níže|hier|unten|ici|aquí)(?!\\p{L})`, 'iu')];
// the sentences of a line that say where to look. before "see" there is at most what for, "to import contacts, see Importing data": "press
// ctrl and p. for labels, see chapter 7" tells something first. where a link stands behind the "see", its name is that of a text
const FOR = /^\W*(?:(?:for|to|if|when|about|on|as|pro|chcete|für|um|wenn|pour|si|para)(?!\p{L})[^.;!?]*?[,:]?\s*)?(?:(?:please|also|then|prosím|bitte|también)\s+)*$/iu, SEE = /(?<!\p{L})(?:see|refer to|consult|read|learn more|viz|siehe|voir|consultez|véase|ver|consulte)(?!\p{L})/iu;
const pieces = t => t.split(/(?<=[.!?])\s+(?=[\p{Lu}„“"(])/u).filter(Boolean);
const linksAt = (ix, i) => { const id = ix.B[i].id; return id === undefined ? [] : (ix.doc.links || []).filter(l => (ix.doc.page?.[l.at]?.id ?? l.at) === id).map(l => (l.label || '').replace(/\s+/g, ' ').trim()).filter(Boolean); };
const refers = (ix, i, s) => { if (s.length > 260) return false; if (REFERS[1].test(s)) return true; const m = REFERS[0].exec(s) || SEE.exec(s); if (!m || !FOR.test(s.slice(0, m.index))) return false; return REFERS[0].test(s) || linksAt(ix, i).some(l => s.indexOf(l) > m.index); };
// a line of links with nothing but signs between them is a menu, however many there are
const row = (ix, i) => { const b = ix.B[i]; if (!seen(b) || b.cells || !(b.link > .8) || /[.!;]\s*$/.test(b.text)) return []; const L = linksAt(ix, i); return L.length > 1 && !/\p{L}/u.test(L.reduce((t, l) => t.replace(l, ' '), b.text.replace(/\s+/g, ' '))) ? L : []; };
export const pointer = (ix, q, i) => {
  const b = ix.B[i]; if (!seen(b) || b.cells || b.kind === 'pre') return ''; if (label(b) || row(ix, i).length) return 'label'; const S = pieces(b.text), R = S.filter(s => refers(ix, i, s)); if (!R.length) return ''; if (R.length === S.length) return 'reference';
  // a word of the question that only stands in the sentence that leads away: that is what is told elsewhere
  const rest = new Set(wordsOf([...S.filter(s => !R.includes(s)), ...b.path, b.label || ''].join('\n'))), there = new Set(wordsOf(R.join('\n'))); return termsOf(ix, q).some(t => !t.kind && t.n && t.word.length > 2 && degree(t, x => there.has(x)) >= .75 && degree(t, x => rest.has(x)) < .5) ? 'reference' : '';
};

const shares = (ix, q, text) => { const W = new Set(wordsOf(text)); return termsOf(ix, q).filter(t => degree(t, x => W.has(x)) >= .55).length; };
// why an answer made of these lines says only where to look: { why, at: the lines that lead away }, or null where one of them tells something
export function pointing(ix, q, given) {
  const { B } = ix, L = given.filter(i => B[i].kind !== 'h'), H = given.filter(i => B[i].kind === 'h'); if (!L.length && !H.length) return null;
  const kind = kindOf(q), where = WHERE.test(q) && ASKS_TEXT.test(q), at = [];
  for (const i of L.length ? L : H) {
    const b = B[i], names = row(ix, i), best = names.length ? names.reduce((a, t) => shares(ix, q, t) > shares(ix, q, a) ? t : a) : b.text, how = b.kind === 'h' ? (B[i + 1] && B[i + 1].kind !== 'h' && !B[i + 1].edge ? '' : 'label') : pointer(ix, q, i); if (!how || where) return null;
    if (how === 'reference') { at.push(i); continue; }
    // "students free" gives a value in a price list, even without digits
    if (b.list && !(b.link > .8) && /\s(?:free|zdarma)\s*$/iu.test(b.text) && (kind === 'money' || /^how much\b/i.test(q)) &&
        B.some(x => x.list === b.list && seen(x) && /\d/.test(x.text) && gives('money', x.text))) return null;
    if (kind && gives(kind, b.text) || !(b.link > .8) && typed(q, b.text)) return null; const T = termsOf(ix, q).filter(t => !t.kind), own = new Set(wordsOf(best)), over = new Set(wordsOf([...b.path.slice(-1), b.label || ''].join('\n'))), has = (t, bag) => degree(t, x => bag.has(x)) >= .55;
    if (!(b.link > .8) && !TELLS.test(q) && picks(q, own)) return null;
    if (EXISTS.test(q) && T.length && T.every(t => has(t, own) || has(t, over))) return null; if (CAN.test(q) && T.some(t => has(t, over) && !has(t, own)) && T.every(t => has(t, own) || has(t, over))) return null;
    // a name that tells something new settles which one it is, and no more than that. what is no link and says something may be the answer
    // "Chief executive" under the heading "Amara Nwosu" is told by the two together
    if (b.link <= .8 && !TELLS.test(q) && b.path.length > 1 && (!kind || gives(kind, b.path.at(-1))) && news(ix, q, b.path.at(-1)).length) return null;
    const fresh = news(ix, q, best); if (fresh.length && !(b.link > .8 && TELLS.test(q)) && !POLAR.test(q)) return null; if (fresh.length && b.link <= .8) return null; if (!(b.link > .8) && POLAR.test(q)) return null; if (/\S@\S|\+?\d[\d ()-]{6,}/.test(b.text)) return null; at.push(i);
  }
  const i = at[0], names = row(ix, i), t = (names.length ? names.reduce((a, x) => shares(ix, q, x) > shares(ix, q, a) ? x : a) : B[i].text).replace(/\s+/g, ' ').trim(), name = t.length > 60 ? t.slice(0, 57).trimEnd() + ' …' : t;
  return { at, why: pointer(ix, q, i) === 'reference' ? 'it only says where that is told' : B[i].link > .8 ? `“${name}” is only the name of a link here` : `“${name}” only repeats what was asked, and nothing is told under it` };
}

// "what commands are there": the part of that name with all its entries, and not the first of them. told by the name of the part it is the
// answer, where the name is only of the same sphere ("shows" under "Programmes") it is offered as one
const LISTS = /^\W*(?:and |so )?(?:what|which|list|name|show me|tell me)(?: all)?(?: of)?(?: the| your| their| its| our)? ((?:[\p{L}\p{N}-]+ ){0,2}[\p{L}\p{N}-]+s)(?=\W*$| (?:are|do|does|did|have|has|had|can|could|may|will|is)(?!\p{L}))(.*)$/iu, NO_LIST = /^(?:happens|does|is|was|times?|hours|days|kinds|sorts|types)$/i, LIGHT = /^(?:have|offer\p{L}*|sell\p{L}*|make|made|do|bake|accept\p{L}*|take|support\p{L}*|provide\p{L}*|exist|available|use|used|choose|get|got|there|released?|run|runs|include\p{L}*|serve\p{L}*|contain\p{L}*|cover\p{L}*|know\p{L}*|write|wrote|written|publish\p{L}*|give|you|they|it|we|i|all|are|can|does|the|your|their)$/iu;
export function listing(ix, q, spheres) {
  const m = LISTS.exec(q.trim()); if (!m || NO_LIST.test(m[1].split(' ').at(-1))) return null; const { B } = ix, words = m[1].split(' '), name = words.length > 1 && /^(?:methods|options|ways|choices|possibilities|items|things|models|varieties|alternatives|details)$/i.test(words.at(-1)) ? words.at(-2) : words.at(-1), T = termsOf(ix, q), t = T.find(t => t.word.toLowerCase() === name.toLowerCase()); if (!t) return null; const rest = T.filter(x => x !== t && !words.includes(x.word) && !x.kind && !LIGHT.test(x.word)), all = spheres(name), L = [];
  B.forEach((b, i) => { if (b.kind !== 'h' || b.level < 2 || b.edge || !seen(b)) return; const items = []; let j = i + 1; for (; j < B.length && B[j].kind !== 'h'; j++) if (!B[j].edge && seen(B[j])) items.push(j); const at = items.filter(j => B[j].kind === 'li' || B[j].kind === 'dt' || B[j].cells && !B[j].head); if (at.length < 2) return; const W = new Set(wordsOf(b.text)), own = degree(t, x => W.has(x)), here = spheres(b.text); L.push({ i, items, at, own, near: own >= .55 || [...all.keys()].some(k => here.has(k)), rest: rest.every(x => degree(x, y => W.has(y)) >= .55) }); });
  const top = L.filter(x => x.near).sort((a, b) => b.own - a.own); if (!top.length || top.length > 1 && top[1].own >= top[0].own) return null; const x = top[0], size = x.items.reduce((n, j) => n + B[j].text.length, 0); if (size > 1500) return null; return { at: x.at, head: x.i, items: x.items, sure: x.own >= .7 && x.rest, name: B[x.i].text };
}
