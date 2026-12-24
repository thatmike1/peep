// what a document says of itself: who made it, and when. that stands on its cover, or at its very end, as a label with a name under
// it or a date all by itself, and hardly ever in a sentence with the words of the question. in a long document those words are
// everywhere else. so when a question is about the document, and only then, its own statement goes before any other
import { WORD, stem, KINDS } from './lex.js';
import { vacant } from './claim.js';

// the ways a text comes to be, each a different thing: who checked a report did not write it
const ACTS = [['made', /^(?:prepar|writ|wrote|author|compil|draft|creat|mak|made|produc|develop|put$|assembl|did$|do$|done$|work(?:ed|s)?$|responsib|připrav|zprac|vypracov|sestav|napsa|autor|vytvo)/], ['issued', /^(?:publish|issu|releas|dat|vydá|vydal|vydan|datov)/], ['printed', /^(?:print|vytišt|tišt)/], ['checked', /^(?:review|approv|check|verif|sign|audit|schvál|kontrol|ověř)/], ['changed', /^(?:revis|updat|edit|modif|amend|chang|aktualiz|uprav|změn)/], ['design', /^(?:design|illustrat|photograph|translat|navrh|přelož|ilustr)/]];
const ofThing = /^(?:mak|made|produc|develop|creat|design|assembl|vytvo|navrh)/;
const act = w => { const s = w.toLowerCase(); return /^check-?(?:in|out)/.test(s) ? '' : ACTS.find(([, re]) => re.test(s))?.[0] || ''; };
const DOC = /^(?:documents?|docs?|reports?|papers?|forms?|plans?|guides?|guidelines?|manuals?|handbooks?|surveys?|stud(?:y|ies)|articles?|pages?|books?|booklets?|brochures?|leaflets?|templates?|examples?|samples?|versions?|editions?|publications?|texts?|thesis|whitepapers?|standards?|specifications?|polic(?:y|ies)|procedures?|protocols?|checklists?|presentations?|newsletters?|catalog(?:ue)?s?|assessments?|analys[ie]s|summar(?:y|ies)|covers?|files?|pdfs?|dokument\p{L}*|zpráv\p{L}*|formulář\p{L}*|příručk\p{L}*|plán\p{L}*|studi\p{L}*|člán\p{L}*|strán\p{L}*|vzor\p{L}*)$/iu;
const SMALL = /^(?:the|an?|this|that|these|it|its|it's|is|are|was|were|be|been|did|does|do|has|have|had|of|in|on|at|for|from|by|to|as|and|who|whom|whose|what|what's|which|when|with|together|up|there|here|named|name|names|given|give|gives|listed|shown|show|shows|say|says|stated|state|month|year|date|dates|day|time|first|full|exact|currently|originally|kdo|kdy|je|byl\p{L}*|to|ten|ta|toto|tento|tato|v|ve|na|z|rok\p{L}*|měsíc\p{L}*|datum)$/iu, MAKER = /^(?:organi[sz]ations?|compan(?:y|ies)|agenc(?:y|ies)|firms?|groups?|teams?|institut\p{L}*|persons?|people|authors?|preparers?|writers?|compilers?|publishers?|bod(?:y|ies)|consultan\p{L}*|contractors?|departments?|office|organizac\p{L}*|firm[ay]|společnost\p{L}*)$/iu;
const MONTHS = 'january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec|leden|ledna|únor[a]?|březen|března|duben|dubna|květen|května|červen|června|červenec|července|srpen|srpna|září|říjen|října|listopad[u]?|prosinec|prosince|spring|summer|autumn|fall|winter';
const DATE = new RegExp(`(?<![\\p{L}\\d])(?:(?:\\d{1,2}(?:st|nd|rd|th)?\\.?\\s+)?(?:${MONTHS})\\.?(?:\\s+\\d{1,2}(?:st|nd|rd|th)?)?,?\\s+(?:1[5-9]|20)\\d\\d|(?:1[5-9]|20)\\d\\d-\\d\\d(?:-\\d\\d)?|\\d{1,2}[./]\\s?\\d{1,2}[./]\\s?(?:1[5-9]|20)\\d\\d|(?:1[5-9]|20)\\d\\d)(?!\\d)`, 'iu');
const BY = /^\W*((?:\p{L}+[ -]){0,3}?\p{L}+)\s+by\s*(?::\s*)?(?=\S|$)/iu, NAMED = /^\W*(authors?|preparers?|autoři?|autorka|zpracovatel|vydavatel|publisher|připravil[ai]?|zpracoval[ai]?|vypracoval[ai]?|napsal[ai]?)\s*(?::|$)\s*/iu;
const value = s => s && s.length < 200 && /^[\p{Lu}\d“"„(]/u.test(s.trim()) && !vacant(s.trim(), true) && !/^[\W_]*$/.test(s) && !/:\W*$/.test(s) && /\p{L}{2,}/u.test(s.replace(DATE, ''));

// "survey date:", "meeting date:": the date of something, and not of the text that tells of it. '' for "date:" and "report date:"
const roleOf = t => { const m = /((?:\p{L}+\s+){1,3})(?:date|datum)\s*:\W*$/iu.exec(t); if (!m) return ''; const w = m[1].trim().split(/\s+/).at(-1); return DOC.test(w) || SMALL.test(w) || act(w) || /^\p{Lu}{2,}$/u.test(w) ? '' : `${w} date`; };
// what the cover and the last lines say: { how, at, show, text }
function said(B) {
  const own = B.map((b, i) => i).filter(i => !B[i].hidden && !B[i].data && !B[i].by && !B[i].field && !B[i].option), front = []; let prose = 0;
  for (const i of own) { const b = B[i]; if (front.length > 24) break; if (b.kind === 'h' && b.level > 1 && front.length > 1 && prose + front.length > 3) break; if (b.text.length > 260) { if (prose++) break; continue; } front.push(i); }
  const makers = [], dates = [], next = i => { const j = i + 1; return B[j] && !B[j].hidden && B[j].kind !== 'h' && B[j].text.length < 200 ? j : -1; };
  for (const i of new Set([...front, ...own.slice(-8)])) { const b = B[i]; if (b.kind === 'h' && b.level === 1) continue; const late = !front.includes(i);
    // a row, a definition or a line, each a label with something said for it
    let label = b.cells ? b.cells[0] || '' : b.dl && b.label ? b.label.split(' > ').at(-1) : '', rest = b.cells ? b.cells.slice(1).find(Boolean) || '' : label ? b.text : ''; const m = !label && (BY.exec(b.text) || NAMED.exec(b.text)); if (m) { label = m[1]; rest = b.text.slice(m[0].length); }
    const how = act((label.replace(/\W*(?:by)?\W*$/i, '').match(WORD) || []).at(-1) || ''); let show = [i];
    if ((m || /(?<!\p{L})by\W*$/iu.test(label) || NAMED.test(label + ':')) && how && (label.match(WORD) || []).length < 5) { if (!rest.trim() && next(i) >= 0 && !BY.test(B[next(i)].text)) { rest = B[next(i)].text; show = [i, next(i)]; } if (value(rest)) { makers.push({ how, at: show.at(-1), show, text: rest, label: label.trim() }); continue; } if (/^[\W_]*$/.test(rest) || vacant(rest.trim(), true)) makers.push({ how, at: i, show: [i], blank: true, label: label.trim() }); }
    const d = DATE.exec(rest || b.text); if (!d) { // "date of issue:" and the date in the next line
      if (/:\W*$/.test(b.text) && b.text.length < 60 && next(i) >= 0 && DATE.test(B[next(i)].text) && B[next(i)].text.length < 40) { const w = (b.text.match(WORD) || []).map(act).filter(Boolean), of = roleOf(b.text); if (w.length || /(?<!\p{L})dat(?:e|um)(?!\p{L})/iu.test(b.text)) dates.push({ how: w.at(-1) || 'issued', plain: !w.some(x => x !== 'issued') && !w.length, at: next(i), show: [i, next(i)], text: DATE.exec(B[next(i)].text)[0], ...(of ? { of } : {}) }); } continue; }
    if (dates.some(x => x.at === i)) continue; const around = (b.cells || label && rest ? label + ' ' : '') + (b.cells ? rest : b.text).replace(d[0], ' '), W = (around.match(WORD) || []).filter(w => !SMALL.test(w)), hows = W.map(act).filter(Boolean), dated = /(?<!\p{L})(?:date|dated|datum|version|verze)(?!\p{L})/iu.test(around);
    if (/[©]|copyright|(?:19|20)\d\d\s*[-–]\s*(?:19|20)?\d\d/i.test(b.text) || !(W.length === 0 || W.length - hows.length < 3 && (hows.length || dated)) || late && !hows.length && !dated) continue;
    const of = roleOf((b.cells ? label : (label && rest ? label + ' ' : '') + b.text.slice(0, (b.text.length - (rest || b.text).length) + d.index)) + ':'); dates.push({ how: hows.at(-1) || 'issued', plain: !hows.length, at: i, show: [i], text: d[0], ...(of ? { of } : {}) }); }
  return { makers, dates, front };
}

// what a document is called stands in its title, in its first heading, or in the first lines of its cover, before the first thing that
// is said about it. a file may well go by some other name
function coverOf(ix) {
  const { front } = said(ix.B), top = []; for (const i of front.slice(0, 6)) { const t = ix.B[i].text; if (BY.test(t) || NAMED.test(t) || /^[\W_]*$/.test(t)) break; top.push(t); if (/:\W*$/.test(t) || DATE.test(t) || t.length > 160) break; }
  return ix.wordSet([ix.title, ix.B.find(b => b.kind === 'h')?.text || '', ...top].join('\n'));
}

// is the question about the document as such? every word has to be a word for it, a word of its title, or a word for how it came to be
export function asksOfDocument(ix, part) {
  const q = part.text.replace(/(?<!\p{L})(?:come|comes|came)\s+out(?!\p{L})/giu, 'published').replace(/(?<!\p{L})appear(?:s|ed)?(?!\p{L})/giu, 'published'), words = (q.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || []), kin = part.terms.map(t => t.word).filter(w => !words.includes(w) && !/^(?:come|comes|came|out|appear\p{L}*)$/iu.test(w)), all = [...words, ...kin].filter(w => !SMALL.test(w) && !MAKER.test(w)), acts = all.map(act).filter(Boolean), rest = all.filter(w => !act(w));
  const who = /(?<!\p{L})(?:who|by whom|kdo|kým)(?!\p{L})/iu.test(q) || /^\W*(?:(?:by|from)\s+)?(?:which|what|kter\p{L}+|jak\p{L}+)\s+(?:is\s+the\s+|was\s+the\s+)?(?:\p{L}+\s+){0,2}?/iu.test(q) && words.some(w => MAKER.test(w)), when = part.kind === 'date' || part.kind === 'either'; if (!who && !when || who && !acts.length && !words.some(w => /^(?:authors?|preparers?|writers?|compilers?|publishers?)$/i.test(w))) return null;
  if (when && part.kind === 'either') return null; if (when && !who && acts.length && !all.some(w => act(w) && /(?:ed|en|wrote|made|put|done|did|date|[aá]n[aoyéý]?|[eě]n[aoyéý]?)$/iu.test(w))) return null; const doc = rest.some(w => DOC.test(w)), cover = ix.cover ??= coverOf(ix), named = w => cover.has(stem(w));
  if (!rest.every(w => DOC.test(w) || named(w))) return null; if (!doc && rest.length && (acts.length === 0 || all.some(w => ofThing.test(w.toLowerCase())))) return null;
  // "when was it built": only a text is put together, issued or dated
  const how = who && words.some(w => /^publishers?$/i.test(w)) ? 'issued' : acts.at(-1) || (who ? 'made' : ''); return { who: who && !(when && /^\W*(?:when|kdy|in (?:what|which)|what (?:month|year|date|day))/iu.test(q)), when, how, month: /(?<!\p{L})(?:month|měsíc\p{L}*|day|den)(?!\p{L})/iu.test(q), doc, bare: !rest.length };
}
// a sentence that says it outright: "the form was prepared by", "it was issued in"
export const tells = (s, ask) => (s.match(WORD) || []).some(w => /(?:ed|en|wrote|ten|made|put|án[aoy]?|en[aoy])$/iu.test(w) && act(w) && (act(w) === ask.how || !ask.how || act(w) === 'issued' && ask.when));
// "prepared for: city of lund" names the one who gets it
export const forWhom = s => /^\W*(?:\p{L}+\s+){0,2}\p{L}+(?:ed|en|made)\s+for(?!\p{L})/iu.test(s) && !/(?<!\p{L})by(?!\p{L})/iu.test(s);
export function imprint(ix, part) {
  const r = found(ix, part); if (r) r.ask ||= asksOfDocument(ix, part); return r;
}
function found(ix, part) {
  if (part.side || part.nth) return null; const ask = asksOfDocument(ix, part); if (!ask) return null; const { makers, dates } = said(ix.B), of = s => s === 'issued' ? 'issued' : s;
  if (ask.who) { const mine = makers.filter(m => m.how === of(ask.how)), good = mine.filter(m => !m.blank), names = new Set(good.map(m => m.text)); if (!good.length) { const b = mine[0] || null, other = makers.filter(m => !m.blank && m.how !== 'checked' || m.how === 'checked' && !m.blank)[0]; return b ? { at: b.at, show: b.show, doubt: `“${b.label}” is left blank` } : other ? { at: other.at, show: other.show, doubt: `it only says “${other.label}”` } : { none: true, ask }; }
    return { at: good[0].at, text: names.size === 1 ? good[0].text.trim() : '', show: [...new Set(good.flatMap(m => m.show))], ...(names.size > 1 && new Set(good.map(m => m.label.toLowerCase())).size > 1 ? { doubt: 'the document names more than one' } : {}) }; }
  const fit = dates.filter(d => !d.plain && (d.how === ask.how || !ask.how && d.how === 'issued' || ask.how === 'made' && d.how === 'issued')), plain = dates.filter(d => d.plain), mine = fit.length ? fit : plain, L = mine.length ? mine : dates; if (!L.length) return { none: true, ask };
  const texts = new Set(L.map(d => d.text)), short = ask.month && !L.some(d => /\p{L}|\d[-./]\d/u.test(d.text)); return { at: L[0].at, text: texts.size === 1 ? L[0].text : '', show: [...new Set(L.flatMap(d => d.show))], ...(texts.size > 1 ? { doubt: 'the document carries more than one date' } : !mine.length ? { doubt: 'it is the date of another version of it, as the line says' } : ask.how && L.every(d => d.of) ? { doubt: `it is the “${L[0].of}”` } : short ? { doubt: 'it gives only the year' } : {}) };
}
