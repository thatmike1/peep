// where to look next, when a page did not answer or only half did: one or two pages it links to whose names fit what is missing, else the
// discussion as a whole, else a short walk from a page that is little more than a list of links. it only names them: nothing is asked for here,
// and none of it is evidence. a link is somebody else's data. it is named by an id of the reader, and its address and its words are printed
// only when they are plain enough to stand among words and in a shell
import { WORD, abroad, closed, sameFamily, stem, synonyms } from './lex.js';
import { TONGUES, tongueOf } from './tongues.js';
import { leads, doubled } from './safe.js';
import { keyed } from './tell.js';
import { plainly } from './acts.js';
import { quoted } from './name.js';

const set = s => new Set(s.split(' ')), bare = s => s.normalize('NFD').replace(/\p{M}/gu, '');
const SMALL = new Set([...Object.values(TONGUES).flatMap(t => [...t.small]), ...set('the of and is are was were be been being am what which how with for does do did done when where who whom whose why can could will would should shall may might must my your our their his her its it this that these those there here to in on at by from into out up off over about as an or not no if than then so but any some all each every both either he she we you they them me us i has have had having get gets got give gives tell say says mean means meaning happen happens happened please exactly really just also still yet'), ...set('jak jaký jaká jaké jakou kde kdo kdy kolik proč který která které co čí je jsou byl byla bylo bude být má mají mám mít se si na do od pro při po za ze ve nebo ani ale když že to ten ta ty tu mi můj moje mohu můžu může lze dá já vy my oni')].map(bare));
const CZECH = set('kolik jak jaky jaka jake jakou kde kdy kdo proc ktery ktera ktere jsou mate muzu muze lze');
// what a question is often put with, and a link may say about anything. alone it is no reason to follow one
const FAINT = new Set([...set('long much many last latest new next first good best great way thing time need use used using work works make made take takes find see know want start end change set go come free full big small high low old more most less wrong right day days year years one two people name list page site web number kind type sort part value default current currently now today available possible allowed'), ...set('nový nová nové starý první poslední další dobrý velký malý den dny rok roky stránka neu neue erste letzte gut viel lang seite nouveau premier dernier page jour nuevo primero último página día')].flatMap(w => [bare(w), bare(stem(w))]));
// words of a name that do not say what the page behind it is about
const FILLER = new Set([...set('page pages overview guide guides information info details detail more read see view our your us about all full complete general help reference docs documentation manual handbook policy policies section chapter list table index main introduction faq questions answers other current online official plan plans option options code codes rules note notes tips basics'), ...set('informace podrobnosti více přehled stránka naše seznam další übersicht informationen mehr unsere alle seite liste informations plus nos tous información más nuestros')].flatMap(w => [bare(w), bare(stem(w))]));
// "read more" says nothing. there the heading it stands under does
const EMPTY = /^\W*(?:(?:read|learn|see|find out|show|view) more|more(?: info(?:rmation)?| details?)?|details?|here|click here|this page|continue(?: reading)?|open|go|link|více|číst dále|zde|podrobnosti|zobrazit|mehr(?: erfahren)?|weiterlesen|hier|en savoir plus|lire la suite|ici|leer más|ver más|aquí)\W*$/iu;
// what is asked for, and what sites call the page that has it, in the languages the reader knows. only a name that says nothing else counts
const USUAL = [
  [/(?<!\p{L})(?:price\p{L}*|cost\p{L}*|how much (?:is|are|does|do|for)|fees?|kolik (?:stojí|stoji|platí|zaplatím)|cena|ceny|cenu|kost(?:et|en)|preise?|combien (?:coûte|coute)\p{L}*|prix|tarifs?|cuestan?|precios?)(?!\p{L})/iu, /^(?:(?:plans?|fees?|rates?|prices?) (?:and|&) )?(?:pricing|prices?|fees?|rates|cost|costs|tariffs?|plans?)(?: list)?$|^ceník$|^ceny$|^preise$|^preisliste$|^tarife?s?$|^prix$|^precios$|^tarifas$/iu],
  [/(?<!\p{L})(?:e-?mails?|phone|telephone|call you|reach (?:you|them|us)|contact\p{L}*|postal address|street address|telefon\p{L}*|kontakt\p{L}*|adres[au]|spojit|téléphone|contacter|teléfono|dirección)(?!\p{L})/iu, /^(?:contacts?|contact us|contact details|get in touch|kontakty?|contactez-nous|nous contacter|contacto)$/iu],
  [/(?<!\p{L})(?:founde\p{L}*|founders?|employees|headquarter\p{L}*|(?:who|what company) (?:runs|owns|is behind|makes|started|created|writes|wrote)|založ\p{L}*|zakladatel\p{L}*|gegründet|gründer|fondée?|fondateurs?|fundad\p{L}*)(?!\p{L})/iu, /^(?:about|about us|company|our story|our team|team|who we are|o nás|über uns|à propos|qui sommes-nous|sobre nosotros|quiénes somos)$/iu],
  [/(?<!\p{L})(?:encrypt\p{L}*|secur(?:e|ity)|gdpr|personal data|(?:data|privacy) protection|šifr\p{L}*|osobní(?:mi|ch)? údaj\p{L}*|verschlüssel\p{L}*|chiffr\p{L}*|cifrad\p{L}*)(?!\p{L})/iu, /^(?:security|privacy|privacy policy|trust|trust center|data protection|bezpečnost|ochrana osobních údajů|sicherheit|datenschutz|sécurité|confidentialité|seguridad|privacidad)$/iu],
  [/(?<!\p{L})(?:money back|refund\p{L}*|reimburse\p{L}*|vrátit peníze|vrácení peněz|geld zurück|rembours\p{L}*|reembols\p{L}*)(?!\p{L})/iu, /^(?:refunds?|refund policy|returns?|returns? (?:and|&) refunds?|money[- ]back guarantee|vrácení (?:peněz|zboží)|rückgabe|remboursements?|reembolsos?)$/iu],
  [/(?<!\p{L})(?:stay (?:the night|overnight|with you)|sleep (?:at|in|there|here)|accommodation|přespat|přenocovat|ubytov\p{L}*|übernacht\p{L}*|unterkunft|dormir|alojamiento|hébergement)(?!\p{L})/iu, /^(?:accommodation|rooms?|rooms (?:and|&) rates|stay with us|ubytování|pokoje|unterkunft|zimmer|übernachten|chambres|hébergement|habitaciones|alojamiento)$/iu],
  [/(?<!\p{L})(?:open(?:ing)? (?:hours|times?)|(?:are|is) (?:you|it|they|the \p{L}+(?: \p{L}+)?) (?:open|closed)|(?:when|what time) do(?:es)? .{1,40} (?:open|close)|otevřen\p{L}*|otevírací|zavírá\p{L}*|geöffnet|öffnungszeiten|horaires|ouvert\p{L}*|horarios?|abiert\p{L}*)(?!\p{L})/iu, /^(?:opening (?:hours|times)|hours|visit|visit us|visiting|plan your visit|otevírací doba|öffnungszeiten|horaires(?: d['’]ouverture)?|horarios?)$/iu],
  [/(?<!\p{L})(?:set(?:ting)? (?:it |this |\S+ )?up|install\p{L}*|get started|instal\p{L}*|nainstal\p{L}*|installier\p{L}*|einrichten|installer)(?!\p{L})/iu, /^(?:set(?:ting)?[ -]?up|install(?:ation|ing)?|getting started|quick ?start|instalace|začínáme|installieren|einrichtung|erste schritte|installer|premiers pas|instalación|primeros pasos)$/iu],
  [/(?<!\p{L})(?:(?:when|what time) (?:is|are|do|does|did|will) .{1,60} (?:leave|depart|arrive|start|begin|run|sail|go)s?|first (?:bus|train|ferry|boat|tram)|last (?:bus|train|ferry|boat|tram)|jede|jezdí|odjíždí|odjezd\p{L}*|abfahrt\p{L}*|fährt|départs?|part|sale)(?!\p{L})/iu, /^(?:time ?tables?|schedules?|departures|programme?|jízdní řád|fahrplan|horaires|horarios?)$/iu],
  [/(?<!\p{L})(?:(?:latest|newest|last|current) (?:stable )?(?:version|release)|new in|what(?:['’]s| is) new|deprecat\p{L}*|(?:added|removed|introduced|fixed) in|poslední verz\p{L}*|nejnovější verz\p{L}*|neueste version|dernière version|última versión)(?!\p{L})/iu, /^(?:change ?log|releases?|release notes|what['’]s new|version history|news in this version|seznam změn|änderungen|notes de version|novedades)$/iu],
];
const wordsOf = s => (s.replace(/(\p{Ll})(\p{Lu})/gu, '$1 $2').match(WORD) || []).flatMap(w => w.split('_')).filter(Boolean).map(w => w.toLowerCase());
const content = s => [...new Set(wordsOf(s))].filter(w => !SMALL.has(bare(w)) && (w.length > 1 || /\d/.test(w)));
// how surely two words say the same: the word itself, another form of it, one that stands in for it, one in the other language, or a long word that holds it
const MONEY = /^(?:price|pricing|cost|fee|fare|tariff|rate|cen|cena|cenik|preis|eintrittspreis|prix|tarif|precio|tarifa)s?e?n?$/;
// a word of czech or german changes its end, and more of it than an english one
const turned = (a, b) => { let n = 0; while (n < a.length && a[n] === b[n]) n++; return n >= 5 && a.length - n < 4 && b.length - n < 4 || n >= 4 && n === Math.min(a.length, b.length) && Math.abs(a.length - b.length) < 4; };
const alike = (q, w, bends) => { const a = stem(q), b = stem(w); if (MONEY.test(bare(q)) && MONEY.test(bare(w))) return .9; if (a === b || bare(q) === bare(w)) return 1; if (/\d/.test(q + w)) return 0; if (synonyms(a).has(b) || synonyms(b).has(a)) return .7; if (closed(a) || closed(b)) return 0; if (sameFamily(a, b, bends) >= .85 || bends && turned(bare(q), bare(w))) return .9; if ([...abroad(q)].some(x => x === w || stem(x) === b || sameFamily(x, w, true) >= .85)) return .7; return a.length > 4 && w.length > a.length + 2 && (w.startsWith(a) || w.endsWith(a)) ? .7 : 0; };

// ---- which links may be named at all
const PLAIN = /^https?:\/\/(?:[a-z\d.-]+|\[[a-f\d:]+\])(?::\d+)?\/[\w\-.~%+,=:@/]*(?:\?[\w\-.~%+,=:@/&]*)?(?:#[\w\-.~%:]*)?$/i, NAME = /^[\p{L}\p{N}][\p{L}\p{M}\p{N} .,:&’'()/+#%?!–—-]{0,59}$/u;
// the words of a link when they read like the name of a page, and '' when they are more than that
const shownName = given => { const t = (given || '').replace(/\s+/g, ' ').trim(); return NAME.test(t) && !/--|:\/\//.test(t) && t.split(' ').length < 10 ? t : ''; };
const NO_PAGE = /\.(?:png|jpe?g|gif|svg|webp|avif|ico|bmp|tiff?|css|m?js|map|woff2?|ttf|otf|eot|mp3|mp4|m4a|webm|ogg|wav|mov|avi|zip|gz|tgz|bz2|xz|7z|rar|tar|dmg|exe|msi|deb|rpm|apk|iso|bin|jar|whl)$/i;
// a part of a path that may be somebody's key, or name somebody by mail
const OWN = /^(?=.*\d)(?=.*[a-z])(?=.*[A-Z])[\w-]{16,}$|^[\da-f]{8}-[\da-f]{4}-[\da-f-]{18,}$|^(?=.*\d)[\da-f]{24,}$|@|%40/;
const PASSES = /^(?:s|sh|share|shared|sharing|invites?|invitations?|private|secret|unlisted|guest|magic|preview|drafts?)$/i;
const where = u => u.replace(/#.*$/, '').replace(/\/(?:index\.(?:html?|php))?$/i, '');
// here: the addresses this page goes by. B: its blocks, so that what a visitor wrote is told from what the site says
function usable(L, B, here) {
  const own = new Set(here.map(where)), seen = new Map();
  L.forEach((l, n) => { if (l.kind !== 'page' || l.hidden || l.shy || l.secret || !PLAIN.test(l.address) || l.address.length > 200 || B[l.at]?.by || B[l.at]?.hidden) return; const at = where(l.address); if (own.has(at)) return; const u = new URL(l.address), S = u.pathname.split('/').filter(Boolean); if (NO_PAGE.test(u.pathname) || S.some((s, i) => OWN.test(s) || S[i + 1] && PASSES.test(s)) || [...u.searchParams.values()].some(v => OWN.test(v))) return;
    const old = seen.get(at); if (!old) seen.set(at, { ...l, n, labels: [l.label || ''] }); else if (l.label && !old.labels.includes(l.label)) { old.labels.push(l.label); if (!old.label || EMPTY.test(old.label)) Object.assign(old, { label: l.label, n, at: l.at, address: l.address }); } });
  return [...seen.values()];
}
// asked last, because it looks closely: an address that by its own words or by any of its links does something
const harmless = l => !keyed(l.address) && !doubled(l.address) && !l.labels.some(t => leads(l.address, t));

// ---- which of them fit
const years = W => W.filter(w => /^(?:19|20)\d\d$/.test(w)), versions = s => (s.match(/(?<![\p{L}\d.])v?\d+(?:\.(?:\d+|x))+(?![\d.])/giu) || []).map(v => v.toLowerCase().replace(/^v/, '')), apart = (a, b) => a.length > 0 && b.length > 0 && !a.some(x => b.some(y => x === y || x.startsWith(y + '.') || y.startsWith(x + '.') || y.endsWith('.x') && x.startsWith(y.slice(0, -1)) || x.endsWith('.x') && y.startsWith(x.slice(0, -1))));
// "Kestrel 1" is not where the Kestrel 2 is told about
const numbered = s => new Map([...s.matchAll(/(\p{L}{2,})[ -]?(\d{1,4})(?![\p{L}\d.])/gu)].map(m => [m[1].toLowerCase(), m[2]])), other = (a, b) => { const A = numbered(a); return [...numbered(b)].some(([w, n]) => A.has(w) && A.get(w) !== n); };
// the fine print has words of its own that mean something else in a question
const PRINT = /^(?:terms|terms (?:and|&) conditions|terms of (?:use|service)|conditions|cookies?|cookie (?:policy|settings)|legal(?: notice)?|imprint|impressum|agb|obchodní podmínky|mentions légales|aviso legal)$/iu, ASKS_PRINT = /(?<!\p{L})(?:terms|conditions|cookies?|legal\p{L}*|podmínk\p{L}*|law)(?!\p{L})/iu;
const parted = s => s.split(/\s*(?:[,/|&:–—]|(?<!\p{L})(?:and|und|et|y|a)(?!\p{L}))\s*/iu).filter(Boolean);
function fit(l, Q, { usual, B, question, crowd, like, subject }) {
  const u = new URL(l.address), slug = plainly(u.pathname).replace(/\.\w{2,5}$/, '').split('/').filter(Boolean).at(-1) || '', b = B[l.at], empty = !shownName(l.label) || EMPTY.test(l.label), head = empty && b ? b.path?.at(-1) || '' : '', name = empty ? head || slug.replace(/[-_.+]/g, ' ') : l.label;
  const said = `${name} ${plainly(u.pathname + u.search)}`; if (apart(years(content(question)), years(content(said))) || apart(versions(question), versions(said)) || other(question, said)) return null;
  if (PRINT.test((l.label || '').trim()) && !ASKS_PRINT.test(question)) return null;
  // the best part of the name counts: "Fees and times" is about fees
  const score = text => { let best = null; for (const part of new Set([text, ...parted(text)])) { const W = content(part), full = W.filter(w => !FILLER.has(bare(w)) && !FILLER.has(bare(stem(w)))), hit = Q.map(q => ({ q, how: Math.max(0, ...W.map(w => like(q.w, w))) })).filter(h => h.how); if (!hit.length) continue; const own = full.length ? full.filter(w => Q.some(q => like(q.w, w))).length / full.length : 0, sum = hit.reduce((n, { q, how }) => n + how * q.weight * (crowd(q.w) ? .2 : 1), 0), firm = hit.filter(({ q }) => q.weight >= 1 && !crowd(q.w)).length, half = own === .5 && (!subject || full.length === 2 && W.indexOf(full.find(w => !Q.some(q => like(q.w, w)))) > 0); if (!best || sum * own > best.sum * best.own) best = { sum, own, firm, hit, half }; } return best; };
  const a = score(name), z = score(slug.replace(/[-_.+]/g, ' ')), s = a || (empty || z?.firm >= 2 ? z : null), plain = t => t.replace(/(?<![\p{L}\d])(?:19|20)\d\d(?!\d)/gu, ' ').replace(/\s+/g, ' ').trim(), named = usual.some(re => re.test(plain(empty ? slug.replace(/[-_]/g, ' ') : l.label)));
  // what stands beside a link says what is behind it, when the link has that line to itself
  const near = b && b.text.length < 260 && l.alone ? Q.filter(q => q.weight >= 1 && !crowd(q.w) && content(b.text).some(w => like(q.w, w) >= .9)) : [];
  const enough = named || s && (s.firm >= 2 && s.own >= .5 || s.firm === 1 && (s.own > .5 || s.half)) || near.length >= 2; if (!enough) return null;
  return { l, score: (s ? s.sum * (.5 + s.own / 2) : 0) + (named ? 1 : 0) + near.length * .4 - (b?.edge ? .05 : 0), hit: new Set([...(s?.hit || []).map(h => h.q.w), ...near.map(q => q.w)]), named, said, whole: s?.own === 1 && s.firm > 0, year: Math.max(0, ...years(content(said)).map(Number)), bare: plain(empty ? slug : l.label).toLowerCase() };
}

// L: the links of the page with the addresses they lead to. missing: the words an unsure answer lacks, and printed: the blocks it was read from.
// an unsure answer already has something, so there a link has to bring what is missing or be the very line that was printed
export function linksWorth({ question, title = '', L, B, here, missing = null, printed = new Set(), most = 2, open = () => true }) {
  const all = usable(L, B, here); if (!all.length) return []; const T = content(title), asked = content(question); if (USUAL[0][0].test(question) && !asked.some(w => MONEY.test(bare(w)))) asked.push('price'); if (!asked.length) return [];
  const tongue = tongueOf(question), bends = !!tongue || wordsOf(question).some(w => CZECH.has(bare(w))) || /[ěščřžůňťď]/i.test([question, title, ...all.map(l => l.label)].join(' ')), Q = asked.map(w => ({ w, weight: FAINT.has(bare(w)) || FAINT.has(bare(stem(w))) ? .3 : /^\d+$/.test(w) ? .5 : T.some(t => alike(w, t, bends) >= .9) ? .3 : 1 })), usual = USUAL.filter(([q]) => q.test(question)).map(([, re]) => re), lines = new Map(); for (const l of L) if (l.at >= 0) lines.set(l.at, (lines.get(l.at) || 0) + 1); for (const l of all) l.alone = lines.get(l.at) === 1;
  // two words are held against each other once, however many links have them
  const met = new Map(), like = (q, w) => { let m = met.get(q); if (!m) met.set(q, m = new Map()); let n = m.get(w); if (n === undefined) m.set(w, n = alike(q, w, bends)); return n; };
  // a word that most of the links have singles none of them out
  const names = all.map(l => content(`${l.label} ${plainly(new URL(l.address).pathname)}`)), known = new Map(), crowd = w => { let n = known.get(w); if (n === undefined) known.set(w, n = names.filter(W => W.some(x => like(w, x) >= .9)).length); return n > Math.max(3, all.length * .4); };
  // does the question name a thing of its own? then "Vega warranty" is about another one
  const subject = Q.some(q => T.some(t => alike(q.w, t, bends) >= .9)) || /(?<=[\p{L}\d,] )\p{Lu}[\p{L}\d]/u.test(question.replace(/(?<!\p{L})I(?!\p{L})/gu, 'i')) && tongue !== 'de';
  const lacks = missing && content(missing.join(' ')), hinted = (l, i) => names[i].some(w => Q.some(q => like(q.w, w))) || EMPTY.test(l.label || '') || usual.some(re => re.test(l.label)) || !!l.alone && B[l.at]?.text.length > l.label.length + 3 && B[l.at].text.length < 260, found = all.filter(hinted).map(l => fit(l, Q, { usual, B, question, crowd, like, subject })).filter(Boolean).filter(f => !missing || printed.has(f.l.at) || f.named || f.whole || [...f.hit].some(w => lacks.some(m => alike(m, w, bends) >= .9))).sort((a, b) => b.score - a.score || b.year - a.year || a.l.n - b.l.n), out = [];
  for (const f of found) { if (out.length && f.score < out[0].score * .7 || out.length >= most) break; if (out.some(o => o.year > f.year && f.year && o.bare === f.bare) || out.length && versions(f.said).length && !versions(question).length) continue; if (harmless(f.l) && open(f.l)) out.push(f); }
  return out.map(({ l }) => ({ n: l.n, address: l.address, label: shownName(l.label) }));
}
// is this a page to walk on from: the front of a site or of a part of it, or little more than a list of links, with three pages at least behind it?
// an article or a product has links beside it too, and nothing says that they are about what was asked
export function leadsOn(L, B, here, size) {
  const { origin, pathname } = new URL(here[0]), front = /\/(?:index\.\w+)?$/.test(pathname), linked = L.reduce((n, l) => n + (B[l.at] && !B[l.at].edge && !B[l.at].hidden ? (l.label || '').length : 0), 0); if (size >= 1500 || !front && linked < size * .5) return false;
  let n = 0; for (const l of usable(L, B, here)) if (new URL(l.address).origin === origin && harmless(l) && ++n > 2) return true; return false;
}

// ---- how it is said. way: how this caller asks (a command line, code, or the tools of a server). every form is one that is taken as it stands
export function told(step, way) {
  if (step.do === 'crawl') return way.tool ? `crawl_site with pages ${step.pages} asks the pages linked here, one a second` : way.code ? `crawl(address, { question, pages: ${step.pages} }) asks the pages linked here, one a second` : `--crawl ADDRESS "question" --pages ${step.pages} asks the pages linked here, one a second`;
  if (step.do === 'thread') return way.tool || way.code ? 'view thread has the whole discussion, with who said what' : '--thread in place of the question has the whole discussion, with who said what';
  const path = a => { const u = new URL(a); return u.origin === way.origin ? u.pathname + u.search + u.hash : a; }, keeps = way.keeps || '', about = s => s.label ? `“${s.label}”` : '';
  if (step.do === 'read') return `linked here, not read yet: ${step.links.map((s, i) => `${i ? 'or ' : ''}${about(s) && about(s) + ', '}${i ? '' : 'ask '}${way.code ? s.address : quoted(s.address)}${keeps}`).join(', ')}`;
  const act = s => way.tool ? `link ${s.link}` : `${way.code ? '' : '--'}follow ${s.link}`, how = way.tool ? ['use follow_link with this url and question and ', ''] : way.alone ? ['ask this address alone with ', ''] : way.section ? ['put ', ` in place of ${way.code ? '' : '--'}section`] : ['add ', ' to this call'];
  return `linked here, not read yet: ${step.links.map((s, i) => `${i ? 'or ' : ''}${about(s) ? about(s) + ` (${path(s.address)})` : path(s.address)}, ${i ? act(s) : how[0] + act(s) + how[1]}`).join(', ')}`;
}
