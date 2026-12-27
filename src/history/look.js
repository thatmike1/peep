// what a project already holds, looked up and never fetched. nothing that is imported here can open a connection, so recall, cite, history and
// a comparison of kept versions work without a network. every quote says when its page was last seen with it and whether that still counts:
// what is old, gone from its page, or was read on half a page is never given out as what the page says now
import { using, projects, pageOf, pageState, passagesOf, shaped, standing, sumOfPassage, ledTo, versionsOf, waysOf, NAME, Trouble } from './store.js';
import { figures, meaning, nearest } from './meaning.js';
import { clean } from '../view.js';
import { pageAt } from '../site.js';
import { abroad, KINDS, sameFamily, stem, synonyms } from '../lex.js';
import { fold } from './since.js';
import { beginnings, formsIn } from './forms.js';

export const day = t => new Date(t).toISOString().slice(0, 16).replace('T', ' ') + ' UTC', iso = t => t ? new Date(t).toISOString() : null;
const ago = ms => { const s = Math.max(0, ms) / 1000; return s < 90 ? 'a moment' : s < 5400 ? Math.round(s / 60) + ' min' : s < 172800 ? Math.round(s / 3600) + ' h' : Math.round(s / 86400) + ' days'; };
const flat = s => clean(String(s ?? '')).replace(/\s+/g, ' ').trim(), many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
// page text stands behind a stroke of its own, so no page can write a line that looks like one of the reader's
const quote = s => clean(s).split('\n').map(l => '> ' + l).join('\n');
export const say = (status, exit, data, text) => ({ status, exit, data: { format: 'web-reader/1', status, exit, ...data }, text: text.trimEnd() });
export const usage = why => say('usage', 64, { error: why }, why);
const none = (project, why, more = {}) => say('not_found', 1, { project, offline: true, ...more, error: why }, 'NOT FOUND: ' + why);
// a history that is there and cannot be opened
export const closed = (project, why) => say('no_history', 2, { project, offline: true, error: why }, 'NO HISTORY: ' + why);
const guarded = (project, work) => { if (typeof project !== 'string' || !NAME.test(project)) return usage(project ? 'a project has a short name of letters, digits, - and _' : 'which project? Name it with project, on the command line --project NAME or WEB_READER_PROJECT'); try { return work() ?? none(project, `there is no project ${project} yet. The first page that is read with it makes it`); } catch (e) { if (!(e instanceof Trouble)) throw e; return closed(project, e.message); } };
const LIMIT = { matches: 5, most: 50, text: 600 };

// ---- one passage with all that is known of it
const addressOf = (page, p) => page.url.replace(/#.*$/, '') === page.url && p.extra.anchor ? page.url + '#' + encodeURI(p.extra.anchor) : page.url;
function evidence(h, page, p, now, state = pageState(h, page, now)) {
  const s = standing(h, page, p.id, now, state), why = [];
  if (s.is === 'gone') why.push(`the whole read of ${day(state.whole.last)} no longer has it`); if (s.is === 'unsure') why.push(`it was only ever read on a part of the page${state.newest.why ? ` (${flat(state.newest.why)})` : ''}`);
  if (state.failed) why.push(`the last try, ${day(state.failed)}, failed: ${flat(state.trouble)}`); if (s.missing) why.push(`a later read, ${day(state.broken.last)}, did not get the whole page and does not have it`);
  if (s.stale && !why.length) why.push('the site was not asked since');
  return { state: s.is === 'unsure' ? 'incomplete' : s.is, stale: s.stale || s.is === 'unsure', first_seen: iso(s.first), last_seen: iso(s.last), last_asked: iso(Math.max(page.tried, page.failed || 0)), why, last: s.last };
}
const bearing = ({ last, ...rest }) => rest, mark = (e, now) => `${e.state === 'gone' ? 'GONE' : e.state === 'incomplete' ? 'INCOMPLETE' : e.stale ? 'STALE' : 'seen'}: ${e.state === 'seen' && !e.stale ? `on the page ${ago(now - e.last)} ago, ${day(e.last)}` : `last seen ${ago(now - e.last)} ago, ${day(e.last)}. ${e.why.map((w, i) => i ? w : w[0].toUpperCase() + w.slice(1)).join('; ')}`}`;
const facts = (page, p) => ({ url: addressOf(page, p), title: page.title, path: p.path, kind: p.kind, ...(p.head ? { columns: p.head } : {}), ...(p.extra.comment ? { written_by: p.extra.comment } : {}), ...(p.extra.page ? { page: p.extra.page } : {}) });
const place = (page, p) => `${flat(addressOf(page, p))} | ${[page.title, ...p.path.filter((x, i) => i || x !== page.title)].map(flat).filter(Boolean).join(' > ')}${p.extra.page ? `, page ${p.extra.page}` : ''}`;
const beside = p => [p.head ? `columns: ${flat(p.head)}` : '', p.extra.comment ? `written by ${flat(p.extra.comment.author) || 'somebody the page does not name'}${p.extra.comment.date ? `, ${flat(p.extra.comment.date)}` : ''}` : ''].filter(Boolean);

// ---- recall: the words, wherever they stand in what was read
const SMALL = new Set('a an and are as at be been but by can could did do does for from had has have how i if in is it its many me much my no not of on or our should so than that the their them then there these they this to was we were what when where which who whom whose why will with would you your jak jaký jaká jaké kolik který která které kde kdy kdo proč co se si na do od za ve ze pro při je jsou byl byla bylo být má mít nebo ale že'.split(' '));
const fts = w => { const s = stem(w); return s.length > 2 && w.toLowerCase().startsWith(s) ? `"${s}"*` : `"${w}"`; };
export function recall(words, { project, limit = LIMIT.matches, now = Date.now() } = {}) {
  if (typeof words !== 'string' || !/[\p{L}\p{N}]/u.test(words)) return usage('recall needs the words to look for'); if (words.length > 1000) return usage('recall takes up to 1000 characters');
  if (!/^\d+$/.test(String(limit)) || +limit < 1 || +limit > LIMIT.most) return usage(`the limit of recall is a number of passages, 1 to ${LIMIT.most}`); limit = +limit;
  return guarded(project, () => using(project, {}, h => {
    const tokens = s => s.normalize('NFC').match(/[\p{L}\p{N}]+/gu) || [], exact = [...words.matchAll(/["“”]([^"“”]+)["“”]/g)].map(m => tokens(m[1])).filter(t => t.length), all = [...new Set(tokens(words.replace(/["“”][^"“”]+["“”]/g, ' ')))], key = all.filter(w => !SMALL.has(w.toLowerCase())), W = key.length || exact.length ? key : all;
    const terms = [...exact.map(t => ({ said: t.join(' '), q: `"${t.join(' ')}"` })), ...W.map(w => ({ said: w, q: fts(w) }))], ask = q => h.all(`SELECT p.*, bm25(words, 10, 4, 3, 2) AS score FROM words JOIN passage p ON p.id = words.rowid WHERE words MATCH ? ORDER BY score LIMIT 300`, q).map(shaped);
    let found = ask(terms.map(t => t.q).join(' AND ')), part = false; const run = tokens(words);
    // the words side by side, as they were given, come before the same words far apart
    const joined = !exact.length && run.length > 1 ? new Set(ask(`"${run.join(' ')}"`).map(p => (found.some(f => f.id === p.id) || found.push(p), p.id))) : new Set(), pairs = run.slice(1).map((w, i) => `${run[i]} ${w}`.toLowerCase()), beside_ = p => { const t = ` ${tokens(p.text).join(' ').toLowerCase()} `; return pairs.filter(x => t.includes(` ${x} `)).length; };
    // no passage has all of the words. a czech one may stand there in another form, so these are looked for as well. such a passage comes before one
    // that has less of what was asked, and is told as a half match all the same: only the words as they were given count as found
    const whole = p => [p.title, ...p.path, p.head, p.text].join('\n'), plain = words === fold(words), bent = found.length || exact.length ? new Map() : bends(W, ask, p => w => formsIn(whole(p), w, plain)), formed = new Map();
    if (!found.length && !exact.length && (terms.length > 1 || bent.size)) {
      found = ask(terms.flatMap(t => [t.q, ...[...bent.get(t.said) || []].map(f => `"${f}"`)]).join(' OR ')); part = found.length > 0;
    }
    const nothing = () => none(project, `project ${project} holds no passage with ${terms.length > 1 ? 'these words' : `“${flat(terms[0].said)}”`}. It only holds what was read into it`, { query: words, matches: [] }); if (!found.length) return nothing();
    // which words a half match lacks, for each of them
    const has = part ? terms.map(t => new Set(h.all('SELECT rowid FROM words WHERE words MATCH ?', t.q).map(x => x.rowid))) : null, lacks = p => part ? terms.filter((_, i) => !has[i].has(p.id)).map(t => t.said) : [];
    if (bent.size) { for (const p of found) formed.set(p.id, new Map(lacks(p).map(w => [w, bent.has(w) ? formsIn(whole(p), w, plain) : []]).filter(([, F]) => F.length))); found = found.filter(p => lacks(p).length - formed.get(p.id).size < terms.length); if (!found.length) return nothing(); }
    // the same as beside_, for words that may stand there in another form
    const fits = (t, w) => t === fold(w.toLowerCase()) || t.startsWith(fold(stem(w))) || !!bent.get(w)?.has(t), together = p => { const T = tokens(p.text).map(t => fold(t.toLowerCase())); return run.slice(1).filter((w, i) => T.some((t, j) => j && fits(T[j - 1], run[i]) && fits(t, w))).length; };
    const P = new Map(), pageOf_ = id => { if (!P.has(id)) { const page = h.one('SELECT * FROM page WHERE id = ?', id); P.set(id, { page, state: pageState(h, page, now) }); } return P.get(id); }, RANK = { seen: 0, incomplete: 1, gone: 2 };
    const hits = found.map(p => { const { page, state } = pageOf_(p.page), e = evidence(h, page, p, now, state); const L = lacks(p), F = formed.get(p.id) || new Map(); return { p, page, state, e, lacks: L, forms: [...F.values()].flat(), order: [L.length - F.size, RANK[e.state], L.length, p.score * (p.kind === 'heading' || bent.size && LEADS_ON.test(p.text) ? .4 : 1) - (joined.has(p.id) ? 100 : 0) - (bent.size ? together(p) : beside_(p))] }; }).sort((a, b) => a.order.map((x, i) => x - b.order[i]).find(Boolean) || 0);
    // the same words on many pages, a footer for example, are one line
    const by = new Map(), rows = []; for (const x of hits) { const k = x.p.text.replace(/\s+/g, ' '); const was = by.get(k); if (was && was.e.state === x.e.state) { if (was.page.id !== x.page.id) was.also.add(x.page.url); continue; } x.also = new Set(); if (!was) by.set(k, x); rows.push(x); }
    const shown = rows.slice(0, limit), refOf = x => { const s = h.one('SELECT v.ref, v.n, s.k FROM stands s JOIN version v ON v.id = s.version WHERE s.passage = ? ORDER BY v.last DESC, s.k LIMIT 1', x.p.id); return { ref: `${s.ref}:${s.k}`, n: s.n }; };
    const matches = shown.map(x => { const { ref, n } = refOf(x), long = x.p.text.length > LIMIT.text; return { ref, text: long ? around(x.p.text, [...terms, ...x.forms.map(said => ({ said }))]) : x.p.text, ...(long ? { cut: true } : {}), ...facts(x.page, x.p), version: n, versions: x.page.count, ...(x.lacks.length ? { lacks: x.lacks } : {}), ...(x.also.size ? { also_on: [...x.also].slice(0, 5) } : {}), evidence: bearing(x.e), e: x.e, x }; });
    const stale = matches.filter(m => m.evidence.stale).length, sure = !stale && !part, more = rows.length - shown.length;
    const text = [`${many(matches.length, 'passage')}${more ? ` of ${hits.length === 300 ? 'over ' : ''}${rows.length}` : ''} kept in project ${project}. Nothing was fetched.`, ...matches.map(m => [quote(m.text), ...beside(m.x.p), place(m.x.page, m.x.p), `[${mark(m.e, now)}. cite ${m.ref}]`, ...(m.lacks ? [`[without the word${m.lacks.length > 1 ? 's' : ''} ${m.lacks.map(flat).join(', ')}]`] : []), ...(m.also_on ? [`[the same on ${m.x.also.size} more kept page${m.x.also.size > 1 ? 's' : ''}]`] : [])].join('\n'))].join('\n\n');
    const last = [part ? 'no passage has all of the words' : '', stale ? `check before use, ${stale === matches.length ? stale > 1 ? 'all of these are' : 'this is' : `${stale} of these ${stale > 1 ? 'are' : 'is'}`} old, gone from the page or not confirmed. changes ADDRESS asks the site` : ''].filter(Boolean);
    return say(sure ? 'ok' : 'uncertain', sure ? 0 : 3, { project, offline: true, query: words, matches: matches.map(({ e, x, ...m }) => m), stale, more }, text + (last.length ? `\n\n[UNCERTAIN: ${last.join('; ')}]` : ''));
  }));
}
// "Constants of the ellipsoid:" names what comes next and says nothing of it, like a heading
const LEADS_ON = /^[^.!?]{1,80}:\s*$/;
// for each of the words the other forms that stand in the project, in small letters and without accents, as its index has them. one that begins like
// the word itself was looked for already
function bends(words, ask, formsOf) {
  const nets = words.map(w => beginnings(w).map(b => `"${b}"*`).join(' OR ')), found = new Map(), all = nets.length > 1 && nets.every(Boolean) ? ask(nets.map(n => `(${n})`).join(' AND ')) : [];
  words.forEach((w, i) => { const same = fold(stem(w).length > 2 ? stem(w) : w.toLowerCase()), F = new Set((nets[i] ? [...all, ...ask(nets[i])] : []).flatMap(p => formsOf(p)(w)).map(f => fold(f.toLowerCase())).filter(f => !f.startsWith(same))); if (F.size) found.set(w, F); });
  return found;
}
// a long passage around the first of the words
function around(text, terms) { const low = text.toLowerCase(), at = Math.max(0, Math.min(...terms.map(t => low.indexOf(stem(t.said.split(' ')[0]).toLowerCase())).map(i => i < 0 ? Infinity : i))), from = at === Infinity || at < 200 ? 0 : text.lastIndexOf(' ', at - 150) + 1; let to = Math.min(text.length, from + LIMIT.text); if (to < text.length) to = Math.max(text.lastIndexOf(' ', to), from + 1); return (from ? '… ' : '') + text.slice(from, to) + (to < text.length ? ' …' : ''); }

// ---- cite: one passage, word for word, by its reference
const REF = /^([a-z\d]{10}):(\d{1,6})$/, COPY = /^([a-z\d]{1,6}):(\d{1,6})$/;
export function cite(id, { project, more = false, now = Date.now() } = {}) {
  const ref = REF.exec(String(id ?? '').trim()), copy = ref ? null : COPY.exec(String(id ?? '').trim()); if (!ref && !copy) return usage('cite needs a reference like h7k2mq9x4t:17, as recall and a read with a project print them');
  return guarded(project, () => using(project, {}, h => {
    let version = null, k = -1;
    if (ref) { version = h.one('SELECT * FROM version WHERE ref = ?', ref[1]); k = +ref[2]; if (!version) { const gone = h.one('SELECT at FROM gone WHERE ref = ?', ref[1]); return none(project, gone ? `the version ${ref[1]} was in project ${project} and was dropped on ${day(gone.at)}, because a project keeps only so much. Nothing of its text is left` : `project ${project} has no ${ref[0]}. A reference belongs to the project it was made in, and goes with the page when that is forgotten`, { ref: ref[0], ...(gone ? { dropped: iso(gone.at) } : {}) }); } }
    else { const C = h.all('SELECT * FROM copy WHERE copy = ?', copy[1]); if (C.length !== 1) return none(project, C.length ? `${copy[0]} stands for more than one page. Use a reference of ten letters, as recall prints them` : `project ${project} knows no copy ${copy[1]}`); version = h.one('SELECT * FROM version WHERE id = ?', C[0].version); k = JSON.parse(C[0].at).indexOf(+copy[2]); if (k < 0) return none(project, `${copy[0]} is not in the main part of the page, and only that is kept`); }
    const all = passagesOf(h, version.id), p = all[k], page = h.one('SELECT * FROM page WHERE id = ?', version.page); if (!p) return none(project, `there is no ${version.ref}:${k}: that version ends at ${version.ref}:${all.length - 1}`);
    if (sumOfPassage(p) !== p.sum) throw new Trouble(`the passage ${version.ref}:${k} is not what was written down, so the history of project ${project} is damaged`);
    const state = pageState(h, page, now), e = evidence(h, page, p, now, state), next = e.state === 'gone' ? nearest(p, passagesOf(h, state.whole.id)) : null, instead = next ? { ref: `${state.whole.ref}:${next.k}`, text: next.text } : null, sure = !e.stale;
    const near = more ? all.filter(x => String(x.path) === String(p.path) || x.kind === 'heading' && x.text === p.path.at(-1)) : [], from = near.findIndex(x => x.k === k), context = near.slice(Math.max(0, from - 6), from + 7).map(x => ({ ref: `${version.ref}:${x.k}`, kind: x.kind, text: x.text })), read = `read ${day(version.first)}${version.last - version.first > 60e3 ? ` and the same on ${day(version.last)}` : ''}`;
    const data = { project, offline: true, ref: `${version.ref}:${k}`, quote: p.text, ...facts(page, p), title: version.title, version: { n: version.n, of: page.count, ref: version.ref, read: iso(version.first), same_until: iso(version.last), whole: !!version.whole, ...(version.why ? { why: version.why } : {}) }, type: version.type, evidence: bearing(e), ...(instead ? { now_there: instead } : {}), ...(more ? { context } : {}) };
    const text = [more && context.length > 1 ? context.map(x => quote(x.text)).join('\n>\n') + `\n\nthe passage itself:\n${quote(p.text)}` : quote(p.text), '', ...beside(p), place({ ...page, title: version.title }, p), `${read}, version ${version.n} of ${page.count}, project ${project}, ${version.ref}:${k}`, `[${mark(e, now)}]`, ...(instead ? [`[the nearest to it there now, cite ${instead.ref}]\n${quote(instead.text)}`] : []), '[from this machine, nothing was fetched]'].join('\n');
    return say(sure ? 'ok' : 'uncertain', sure ? 0 : 3, data, text);
  }));
}

// ---- history: the pages of a project, or the versions of one page and what it is linked with
const stateWord = s => s.failed ? 'the last try failed' : s.broken ? 'the last read was not whole' : !s.whole ? 'never read whole' : s.old ? 'stale' : 'fresh';
const versionRow = v => ({ n: v.n, ref: v.ref, first_seen: iso(v.first), last_seen: iso(v.last), whole: !!v.whole, ...(v.why ? { why: v.why } : {}), ...(v.minor ? { minor: true } : {}) });
export function history(url, { project, now = Date.now(), limit = 50 } = {}) {
  return guarded(project, () => using(project, {}, h => {
    if (url === undefined || url === null || url === '') {
      const L = h.all('SELECT * FROM page ORDER BY used DESC, id DESC'), n = h.one('SELECT count(*) n FROM passage').n, rows = L.slice(0, limit).map(p => ({ p, s: pageState(h, p, now) })); if (!L.length) return none(project, `project ${project} holds no page`);
      return say('ok', 0, { project, offline: true, pages: rows.map(({ p, s }) => ({ url: p.url, title: p.title, ...(p.how ? { read_with: p.how } : {}), versions: s.versions.length, last_seen: iso((s.whole || s.newest).last), state: stateWord(s), stale: s.old || !!s.failed || !!s.broken || !s.whole })), more: L.length - rows.length, passages: n }, `project ${project}: ${many(L.length, 'page')}, ${many(n, 'passage')}. Nothing was fetched.\n\n` + rows.map(({ p, s }) => `${flat(p.url)}${p.how ? ` (${flat(p.how)})` : ''} | ${flat(p.title)}\n  ${many(s.versions.length, 'version')}, last whole read ${s.whole ? day(s.whole.last) : 'never'}, ${stateWord(s)}`).join('\n') + (L.length > rows.length ? `\n[${L.length - rows.length} more]` : ''));
    }
    const W = waysOf(h, String(url)), all = W.map(how => pageOf(h, String(url), how)); if (!all.length) return none(project, `project ${project} does not hold that address`, { url: String(url) });
    const parts = all.map(page => { const s = pageState(h, page, now), to = h.all('SELECT DISTINCT p.url, p.title FROM link l JOIN door d ON d.url = l.url JOIN page p ON p.id = d.page WHERE l.page = ? AND p.id != ? LIMIT 50', page.id, page.id), from = h.all('SELECT DISTINCT p.url, p.title FROM door d JOIN link l ON l.url = d.url JOIN page p ON p.id = l.page WHERE d.page = ? AND p.id != ? LIMIT 50', page.id, page.id), out = h.one('SELECT count(DISTINCT url) n FROM link WHERE page = ?', page.id).n, doors = h.all('SELECT url FROM door WHERE page = ? AND url != ?', page.id, page.url).map(x => x.url);
      return { page, s, to, from, out, doors }; });
    const text = parts.map(({ page, s, to, from, out, doors }) => [`${flat(page.url)}${page.how ? ` (${flat(page.how)})` : ''} | ${flat(page.title)}`, ...(doors.length ? [`also reached from ${doors.map(flat).join(', ')}`] : []), ...s.versions.map(v => `version ${v.n}  ${v.ref}  ${day(v.first)}${v.last - v.first > 60e3 ? ` to ${day(v.last)}` : ''}${v.whole ? '' : `, only a part: ${flat(v.why)}`}${v.minor ? ', only counters or the order changed' : ''}`), s.failed ? `[the last try, ${day(s.failed)}, failed: ${flat(s.trouble)}]` : `[${stateWord(s)}]`, `links to ${many(out, 'address').replace('addresss', 'addresses')}, ${to.length} of them kept${to.length ? ': ' + to.map(l => flat(l.url)).join(', ') : ''}`, `linked from ${many(from.length, 'kept page')}${from.length ? ': ' + from.map(l => flat(l.url)).join(', ') : ''}`].join('\n')).join('\n\n');
    return say('ok', 0, { project, offline: true, pages: parts.map(({ page, s, to, from, out, doors }) => ({ url: page.url, title: page.title, ...(page.how ? { read_with: page.how } : {}), reached_from: doors, state: stateWord(s), stale: s.old || !!s.failed || !!s.broken || !s.whole, ...(s.failed ? { failed: { at: iso(s.failed), why: s.trouble } } : {}), versions: s.versions.map(versionRow), links: { all: out, kept: to }, linked_from: from })) }, text + '\n\nNothing was fetched.');
  }));
}
export const names = () => { const L = projects(); return say('ok', 0, { offline: true, projects: L }, L.length ? L.join('\n') : 'there is no project on this machine'); };

// ---- the subject of a question about changes
// some words name a kind of thing that a page writes without them: a price stands there as an amount, a period as so many days
const KIND = [[/^(?:pric|cost|fee|rent|charg|rat|tarif|cen|nájem|nájm|stoj\p{L}*|poplat\p{L}*)$/u, 'currency'], [/^(?:hour|time|hodin\p{L}*)$/u, 'time'], [/^time$/u, 'duration'], [/^(?:period|duration|deadlin|notic|term|lhůt\p{L}*|dob\p{L}*)$/u, 'duration'], [/^(?:date|deadlin|day|datum|termín\p{L}*)$/u, 'date'], [/^(?:phone|telefon\p{L}*)$/u, 'phone'], [/^e-?mail\p{L}*$/u, 'email']];
const NAME_ = /[\p{L}\p{N}]+(?:[_'’.-][\p{L}\p{N}]+)*/gu, tokensOf = s => { const T = new Set(); for (const m of s.toLowerCase().matchAll(NAME_)) { T.add(m[0]); for (const x of m[0].split(/[_'’.-]/)) if (x) T.add(x); } return T; };
// "v cenách" and "ceny", "pravidlech" and "pravidla": what is left of a czech noun without the ending of its case
const root = w => w.replace(/(?:ách|ech|ích|ám|ům|ami|emi|ou|ach|ich|um|am|[aáeéěiíoóuúůyý])$/u, '');
// a way to grade a line by the words of a question. the word itself in the line counts most, then the word in its headings or columns, then one
// that means the same or a thing of that kind. a word of the title is said of every line and tells none apart
function grader({ words, czech = false, plain = false }, title) {
  const bare = plain ? fold : s => s, tokens = s => tokensOf(bare(s)), stems = T => new Set([...T].map(stem)), given = tokens(title);
  const W = words.map(w => { const l = w.toLowerCase(), k = stem(l), near = [...synonyms(k), ...abroad(w)]; const kin = new Map(), family = t => { let v = kin.get(t); if (v === undefined) kin.set(t, v = sameFamily(k, t, czech) >= .85); return v; }; return { l, k, family, near: near.filter(x => !x.includes('-')).map(stem), phrases: near.filter(x => x.includes('-')).map(x => ` ${x.replaceAll('-', ' ')} `), kinds: KIND.filter(([re]) => [k, l, root(l)].some(x => new RegExp(bare(re.source), 'u').test(x))).map(([, kind]) => KINDS[kind]) }; });
  const own = (x, T, S) => T.has(x.l) || S.has(x.k) || (czech || x.k.length > 5) && [...S].some(x.family) || czech && root(x.l).length > 2 && [...T].some(t => root(t) === root(x.l)), like = (x, text, S) => x.near.some(n => S.has(n)) || x.phrases.some(p => ` ${text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ')} `.includes(p));
  return (...P) => { const text = P.map(p => p.text).join('\n'), around = P.map(p => [...p.path, p.head || ''].join('\n')).join('\n'), T = tokens(text), S = stems(T), A = tokens(around), Z = stems(A), G = stems(given);
    const marks = W.map(x => own(x, T, S) ? 2 : own(x, A, Z) ? 1.5 : own(x, given, G) ? .1 : like(x, text, S) || x.kinds.some(k => k(text)) ? 1 : like(x, around, Z) ? .8 : 0);
    // "Kayak" is meant before "Kayak and canoe course": the name of a row or a section that holds nothing else
    const over = tokens(P.at(-1).path.at(-1) || ''), overs = stems(over), under = W.every(x => own(x, over, overs)), label = P.at(-1).kind === 'row' ? P.at(-1).text.split('|')[0] : P.at(-1).path.at(-1) || '', L = [...tokens(label)].filter(t => !SMALL.has(t)), exact = L.length > 0 && L.every(t => W.some(x => x.l === t || x.k === stem(t))); return { full: marks.every(m => m > 0), any: marks.some(m => m > .1) || marks.every(m => m > 0), here: marks.some(m => m === 2 || m === 1), said: marks.every(m => m > 0 && m !== 1.5 && m !== .8), under, exact, score: marks.reduce((a, b) => a + b, 0) + (exact ? .5 : 0) }; };
}
// what the page says of it now, best first. a line that has one of the words is more than one that stands under a heading with all of them, and that is more than any other
function sayings(grade, P) { const L = P.filter(p => p.kind !== 'heading').map(p => ({ p, g: grade(p) })).filter(x => x.g.any), all = L.filter(x => x.g.full && x.g.here), full = all.length ? all : L.filter(x => x.g.under), pool = full.length ? full : L; return pool.sort((a, b) => b.g.score - a.g.score || a.p.k - b.p.k).map(x => ({ ...x, full: full.length > 0 })); }

// ---- two kept versions against each other
// since: a day, a time, or the number of a version. left out, it is the newest one that says something else
const when = s => { const t = String(s).trim(); if (/^\d{1,6}$/.test(t)) return { n: +t }; const m = /^(\d{4}-\d\d-\d\d)(?:[T ](\d\d:\d\d)(?::\d\d(?:\.\d+)?)?(?:Z| ?UTC)?)?$/.exec(t), at = m ? Date.parse(`${m[1]}T${m[2] || '23:59'}:00Z`) : NaN; return Number.isNaN(at) ? null : { at }; };
export function sinceOf(s) { return s === undefined ? {} : when(s); }
export function difference(h, page, { since = {}, now = Date.now(), limit = 12000, most = 0, further = '', head = '', asked = false, before = 0, subject = null } = {}) {
  const s = pageState(h, page, now), cur = s.whole || s.newest, V = s.versions.filter(v => v.id !== cur.id && v.last <= cur.last && (v.whole || !s.whole)), P = passagesOf(h, cur.id), ref = (v, p) => `${v.ref}:${p.k}`, top = `${flat(cur.title).replace(/^(?=\[)/, '\\')}\n${flat(page.url)}`.trim(), old = !asked && (s.old || s.failed || s.broken), about = { project: h.name, offline: !asked, url: page.url, title: cur.title, ...(page.how ? { read_with: page.how } : {}) };
  const tail = [s.failed && !asked ? `the last try, ${day(s.failed)}, failed: ${flat(s.trouble)}` : '', s.broken && !asked ? `a later read, ${day(s.broken.last)}, did not get the whole page and is not compared` : '', old && !s.failed && !s.broken ? `the last read was ${ago(now - cur.last)} ago, and the page may have changed since` : '', s.whole ? '' : 'no read of this page was whole, so what is gone here may only be missing'].filter(Boolean), done = (bad, more, text) => { const exit = bad || tail.length ? 3 : 0; return say(exit ? bad === 'first' ? 'partial' : 'uncertain' : 'ok', exit, { ...about, view: 'changes', to: versionRow(cur), ...more, notes: [...(more.notes || []), ...tail] }, `${top}\n${head}${text}${tail.map(t => `\n[UNCERTAIN: ${t}]`).join('')}`); };
  // a subject: its lines as they stand now go with every answer that has no change to show. a counter is no news, unless it is what was asked about
  const grade = subject?.words.length ? grader(subject, cur.title) : null, compare = v => { const m = meaning(passagesOf(h, v.id), P), up = grade ? m.ticked.filter(t => (g => g.said && g.here)(grade(t.from, t.to))) : []; return up.length ? { ...m, changed: [...m.changed, ...up], ticked: m.ticked.filter(t => !up.includes(t)), nothing: false } : m; };
  const empty = { changed: [], added: [], removed: [] }, was = asked && before && cur.first > before ? V.find(v => v.last === before) : null, calm = asked && before && (cur.first <= before || !!was && compare(was).nothing); if (asked) about.changed_since_last_read = before ? !calm : null;
  const called = grade && `“${flat(subject.subject)}”`, all_ = subject?.words.length > 1 ? `all of the words ${called}` : `the word ${called}`, says = grade ? sayings(grade, P) : [], room = most || limit;
  const cutLine = p => p.text.length > LIMIT.text ? p.text.slice(0, LIMIT.text).replace(/\s+\S*$/, '') + ' …' : p.text, stands = (list, n, used = 0) => { let text = '', last = null, shown = []; for (const { p } of list.slice(0, n)) { const w = flat(p.path.join(' > ')), add = (w !== last ? `\n# ${w || flat(cur.title)}\n` : '') + `= ${body(cutLine(p))}  (${ref(cur, p)})\n`; if (used + text.length + add.length > room) break; text += add; last = w; shown.push({ ref: ref(cur, p), path: p.path, text: cutLine(p) }); } return { text, shown }; };
  const quietly = (bad, more, text) => { if (!grade) return done(bad, more, text); const now = stands(says, 3), none = !says.length, doubt = none ? `the page has none of the words ${called} now, so it may not be about it` : ''; return done(bad || doubt, { ...more, about: { subject: subject.subject, changed: bad || !says[0]?.full || !asked || tail.length ? null : false, fits: [], now: now.shown }, notes: [...(more.notes || []), ...(doubt ? [doubt] : [])] }, `${text}${now.text ? `\n[${says[0].full ? `about ${called}, on the page ${asked ? 'now' : 'at the last read'}` : `no line of the page has ${all_}. The closest ${asked ? 'now' : 'at the last read'}`}:]\n${now.text.trimEnd()}` : ''}${doubt ? `\n[UNCERTAIN: ${doubt}]` : ''}`); };
  if (!V.length && cur.last > cur.first) return quietly('', { from: null, ...empty, no_change_since: iso(cur.first) }, `[no change: the last whole read, ${day(cur.last)}, found the same words as the first, ${day(cur.first)}. One version is kept]`);
  if (!V.length) return quietly('first', { from: null, ...empty }, `[PARTIAL: one version of this page is kept, read ${day(cur.first)}. There is nothing older to compare it with]`);
  // two ways of reading a page, with its script and without, differ by themselves. the same way comes first
  const same = V.filter(v => v.via === cur.via), pool = same.length ? same : V; let base = null, m = null, over = '';
  if (since.n !== undefined) { base = V.find(v => v.n === since.n); if (!base) return usage(cur.n === since.n ? `version ${since.n} is the newest whole one` : `there is no version ${since.n} of this page to compare with. It has ${V.map(v => v.n).sort((a, b) => a - b).join(', ')}`); }
  else if (since.at !== undefined) { const stood = pool.filter(v => v.first <= since.at); base = stood[0] || pool.at(-1); if (cur.first <= since.at) return quietly('', { from: null, ...empty, no_change_since: iso(since.at) }, `[no change since ${day(since.at)}: version ${cur.n} was read ${day(cur.first)} and is the newest]`); if (!stood.length) over = `nothing older than ${day(base.first)} is kept`; }
  if (base) m = compare(base); else { for (const v of pool) { base = v; m = compare(v); if (!m.nothing) break; } }
  const span = `from version ${base.n}, read ${day(base.last)}, to version ${cur.n}, read ${day(cur.first)}`, small = [m.ticked.length ? `${m.ticked.length} counter${m.ticked.length > 1 ? 's or clocks' : ' or clock'} went on${most ? '' : ` (${m.ticked.slice(0, 3).map(t => `“${flat(t.to.text).slice(0, 60)}”`).join(', ')})`}` : '', m.moved ? `${many(m.moved, 'line')} only moved` : ''].filter(Boolean).join('; '), rough = m.rough ? 'a long stretch of the two is too different to be lined up, so lines may stand here as gone and as new' : '', other = base.via !== cur.via ? 'the two were read in different ways, one with the script of the page and one without, and may differ by that alone' : '';
  if (calm && !m.nothing) head += `[no change since the last read, ${day(before)}. The last change before that:]\n`;
  const item = (v, p) => ({ ref: ref(v, p), path: p.path, text: p.text }), list = { changed: m.changed.map(c => ({ path: c.to.path, from: item(base, c.from), to: item(cur, c.to), ...(f => f.length ? { numbers: f } : {})(figures(c.from.text, c.to.text)) })), added: m.added.map(p => item(cur, p)), removed: m.removed.map(p => item(base, p)) };
  const more = { from: versionRow(base), ...list, small: { counters: m.ticked.map(t => ({ from: t.from.text, to: t.to.text })), moved: m.moved } }, notes = [rough, other, over].filter(Boolean);
  if (m.nothing) return quietly(notes.length, { ...more, notes }, `[nothing of meaning changed ${span}${small ? `; ${small}` : ''}]${notes.map(n => `\n[PARTIAL: ${n}]`).join('')}`);
  // nothing new since the last read. of a subject only the older change that fits is worth telling, and the command has the others
  if (grade && calm) { const L = [...list.changed.map((x, i) => [x, m.changed[i].from, m.changed[i].to]), ...list.added.map((x, i) => [x, m.added[i]]), ...list.removed.map((x, i) => [x, m.removed[i]])], fit = L.filter(([, ...p]) => grade(...p).full).map(([x]) => x), old_ = `\n[an older change is kept, ${span}${fit.length ? `, and ${fit.length} of its lines fit${fit.length > 1 ? '' : 's'}` : ''}: changes ADDRESS shows it]`, r = quietly(notes.length, { ...more, notes }, `[no change since the last read, ${day(before)}]`); return { ...r, text: r.text + old_ }; }
  // in the order of the page as it is now, what is gone after it
  const lines = [...m.changed.map((c, i) => ({ of: 'changed', it: list.changed[i], k: c.to.k, path: c.to.path, text: `- ${body(c.from.text)}  (${ref(base, c.from)})\n+ ${body(c.to.text)}  (${ref(cur, c.to)})${(f => f.length ? `\n  numbers: ${f.map(([a, b]) => `${a} → ${b}`).join(', ')}` : '')(figures(c.from.text, c.to.text))}` })), ...m.added.map((p, i) => ({ of: 'added', it: list.added[i], k: p.k, path: p.path, text: `+ ${body(p.text)}  (${ref(cur, p)})` }))].sort((a, b) => a.k - b.k).concat(m.removed.map((p, i) => ({ of: 'removed', it: list.removed[i], path: p.path, text: `- ${body(p.text)}  (${ref(base, p)})` })));
  // with a subject: the changes that have all of its words come first, and the lines that have them and did not change are told as well
  const P_ = new Map([...m.changed.map((c, i) => [list.changed[i], [c.from, c.to]]), ...m.added.map((p, i) => [list.added[i], [p]]), ...m.removed.map((p, i) => [list.removed[i], [p]])]); if (grade) for (const l of lines) l.g = grade(...P_.get(l.it));
  const fit = grade ? lines.filter(l => l.g.full).sort((x, y) => y.g.score - x.g.score) : [], rest = lines.filter(l => !fit.includes(l)), fresh = new Set([...m.changed.map(c => c.to), ...m.added].map(p => p.k)), alike_ = says.filter(x => !fresh.has(x.p.k)), rival = alike_.length > 0 && alike_[0].full, touched = lines.some(l => l.g?.any);
  let text = '', shown = 0; const put = L => { let last = null, n = 0; for (const l of L) { const w = flat(l.path.join(' > ')), add = (w !== last ? `\n# ${w || flat(cur.title)}\n` : '') + l.text + '\n'; if ((shown || most) && text.length + add.length > room) break; text += add; last = w; shown++; n++; } return n; };
  const said = []; let told = null, doubt = '', same_ = { text: '', shown: [] }, whole = false; if (!grade) { put(lines); said.push(text); } else {
    const first = put(fit), top_ = text; if (fit.length) said.push(top_); if (rival || !fit.length) same_ = stands(alike_, fit.length ? 2 : 3, text.length); if (same_.text) said.push(`\n[the same in both reads${rival ? '' : ', the closest lines'}:]\n${same_.text}`);
    text = top_ + same_.text; const at = text.length, others = first < fit.length ? 0 : put(rest); if (others) said.push(`\n[the ${fit.length ? 'other ' : ''}changes:]\n${text.slice(at)}`); whole = first === fit.length && fit.length > 0;
    // no change has the words and a line that has them is the same. that is a no, unless a change stands so near that it may tell of the same thing
    // in words of its own. a row of a table is told apart from the other rows by its first cell, but not from a new name of its columns
    const by = rival ? alike_[0] : null, beside = by ? lines.filter(l => l.g.any || String(l.path) === String(by.p.path)) : [], near = beside.length > 0, named = by && by.p.kind === 'row' && by.g.exact && beside.every(l => (p => p.kind === 'row' && p.text.replace(/\s+/g, ' ').trim() !== by.p.head)(P_.get(l.it).at(-1)));
    // a line that did not change and has the words at least as plainly may be the one that is meant
    const clear = fit.length > 0 && !(rival && (alike_[0].g.score > fit[0].g.score || alike_[0].g.score === fit[0].g.score && grader(subject, '')(...P_.get(fit[0].it)).score % 1 !== 0));
    doubt = fit.length ? clear ? '' : 'a line that did not change has these words at least as plainly, so see which of them is meant' : named ? '' : touched ? `no change has all of these words, but one may be about ${called} in its own way. Look through them` : near ? `no change has ${subject.words.length > 1 ? 'any of the words' : 'the word'} ${called}, but one stands beside the line that has, and may be about it in its own way` : rival ? '' : `no line of the page has ${all_}, so look through the changes`;
    told = { subject: subject.subject, changed: !asked || doubt || tail.length ? null : fit.length > 0, fits: fit.map(l => (l.it.to || l.it).ref), now: same_.shown }; for (const l of fit) l.it.fits = true;
    said.unshift(`[about ${called}: ${fit.length ? `${fit.length} of these changes ${fit.length > 1 ? 'fit and stand' : 'fits and stands'} first` : touched ? 'none of these changes has all of the words' : `none of these changes has ${subject.words.length > 1 ? 'any of the words' : 'the word'}`}]\n`);
  }
  const left = lines.length - shown; if (left) notes.push(`${left} more, ${further || `--limit ${limit * 4} shows more characters`}`);
  // whoever set a size for the words of the page gets no more of them as data either
  if (most) { const there = new Set([...fit, ...rest].slice(0, shown).map(l => l.it)); for (const k of ['changed', 'added', 'removed']) more[k] = list[k].filter(x => there.has(x)); more.small = { counters: [], moved: m.moved }; }
  // when all that fits is there, what was left out is no gap in the answer
  const bad = notes.length - (left && whole ? 1 : 0) || doubt; if (doubt) notes.push(doubt);
  return done(bad, { ...more, ...(told ? { about: told } : {}), notes }, `[${m.changed.length} changed, ${m.added.length} new, ${m.removed.length} gone ${span}]\n${said.join('')}${small ? `\n[not listed: ${small}]` : ''}${notes.map(n => n === doubt ? `\n[UNCERTAIN: ${n}]` : whole && / more, /.test(n) && /^\d/.test(n) ? `\n[${n}]` : `\n[PARTIAL: ${n}]`).join('')}`);
}
// an address that led somewhere else before is not the same page with other words
export function moved(h, url, how, page, r) { const was = ledTo(h, url, how, page.id); return was ? { ...r, data: { ...r.data, led_before: { url: was.url, until: iso(was.last) } }, text: `${r.text}\n[this address led to ${was.url} until ${day(was.last)}, and to ${page.url} after that. Each is kept under its own address]` } : r; }
const body = s => clean(s).replace(/\n/g, '\n  ');
export function kept(url, { project, since, limit, most, further, subject, how = '', now = Date.now() } = {}) {
  const at = sinceOf(since); if (!at) return usage('since takes a day like 2026-12-24, a time like 2026-12-24T10:00, or the number of a version'); if (limit !== undefined && (!/^\d+$/.test(String(limit)) || +limit < 200)) return usage('the limit of changes is a number of characters, 200 or more');
  return guarded(project, () => using(project, {}, h => { const page = pageOf(h, String(url), how); if (!page) { const W = waysOf(h, String(url)); return none(project, W.length ? `project ${project} holds that address only as read with ${W.map(w => w || 'no such option').join(', or with ')}` : `project ${project} does not hold that address`, { url: String(url) }); } return moved(h, String(url), how, page, difference(h, page, { since: at, now, most, further, subject, ...(limit ? { limit: +limit } : {}), head: '[compared as kept, the site was not asked]\n' })); }));
}
