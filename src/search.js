// finding addresses, apart from reading them. nothing in the reader imports this file. two ways, and the caller names one of them:
//   the web: the words go to one named service, and to no other place
//   a source: a list, a page of links, a feed or a sitemap the caller names. the words are matched here and leave this machine only
//   where the caller wrote {words} into the address
// one call makes one request. nothing that is found is opened, and a service that refuses, asks for a proof or answers with something
// else is not asked again for 15 minutes. a private search asks like any other and hides nothing from whoever is asked. it takes no copy that is
// here and leaves none. what stays is that a service said no and when the last search was, without a word of the search or of what it found
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'fs';
import { HOME } from './words.js';
import { plain, saved, save, resting, rests, wide, barred, groundless, unsure } from './get.js';
import { addressOf, usage, past, FORMAT, tidyAll, doubtful, frank } from './reader.js';
import { fromHtml, refusal, decode } from './page.js';
import { linksOf, clean } from './view.js';
import { formOf } from './formats.js';
import { sitemapOf } from './robots.js';
import { local, siteOf } from './site.js';
import { stem, WORD } from './lex.js';
import { shown, named, secretIn } from './tell.js';
import { misled, whither, doubled, unfit, DOUBLED, UNSENT } from './safe.js';
import { READ } from './name.js';
import { secluded } from './history/reads.js';

export const WEB = { name: 'DuckDuckGo', host: 'html.duckduckgo.com', at: 'https://html.duckduckgo.com/html/' }, USUAL = 8, TOP = 30;
const ROOM = HOME + '/searches', KEEP = 15 * 60e3, SECRET = /(?<![\w-])(?:sk|pk|ghp|gho|xox[bp]|AKIA|eyJ)[-_A-Za-z\d]{16,}|(?:password|passwd|secret|token|api[_-]?key)\s*[=:]\s*\S+|:\/\/[^\s/]+:[^\s/]+@/i;
// a test may put a service of its own on this very machine in the place of the real one, and nothing else ever does
export function service(env = process.env) { const t = env.WEB_READER_SEARCH_TEST; if (!t) return WEB; let u; try { u = new URL(t); } catch { return WEB; } return /^(?:127\.0\.0\.1|localhost|\[::1\])$/.test(u.hostname) ? { name: 'a test service on this machine', host: u.host, at: u.href, test: true } : WEB; }

const strip = s => decode(s.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
const kept = f => { try { const s = statSync(f); return Date.now() - s.mtimeMs < KEEP ? { at: s.mtimeMs, ...JSON.parse(readFileSync(f, 'utf8')) } : null; } catch { return null; } };
function keep(f, x) { mkdirSync(ROOM, { recursive: true, mode: 0o700 }); for (const n of readdirSync(ROOM)) try { if (Date.now() - statSync(`${ROOM}/${n}`).mtimeMs > KEEP) rmSync(`${ROOM}/${n}`, { force: true }); } catch {} const t = `${f}.${process.pid}.tmp`; writeFileSync(t, JSON.stringify(x), { mode: 0o600 }); renameSync(t, f); }
export const forgetSearches = () => { if (!existsSync(ROOM)) return 0; const L = readdirSync(ROOM); for (const n of L) rmSync(`${ROOM}/${n}`, { force: true }); return L.length; };

// ---- the page of the service. null: this is not the page it answers with
export function resultsIn(html) {
  const none = /class=["'][^"']*\bno-results\b/i.test(html), heads = [...html.matchAll(/<a\b(?=[^<>]*\bclass=["'][^"'<>]*\bresult__a\b)[^<>]*>([^]{0,3000}?)<\/a>/gi)]; if (/(?:class|id)=["'][^"']*(?:anomaly-modal|challenge-form)/i.test(html) || !heads.length && /bots use DuckDuckGo|complete the following challenge|captcha/i.test(html)) return { gate: true }; if (!heads.length) return none ? { list: [] } : null;
  const list = []; heads.forEach((m, i) => { const block = html.slice(m.index, heads[i + 1]?.index ?? m.index + 6000), before = html.slice(Math.max(0, html.lastIndexOf('<div', m.index - 1) - 600), m.index), href = decode(/\bhref\s*=\s*["']([^"']*)["']/i.exec(m[0])?.[1] || ''); let u; try { u = new URL(href, WEB.at); } catch { return; }
    // an advertisement is no result. the address behind the service's own counter is written in it, so nobody has to ask the counter
    if (/result--ad\b|badge--ad\b/i.test(before.slice(before.lastIndexOf('result ') < 0 ? 0 : before.lastIndexOf('class="result'))) || /(?:^|\.)duckduckgo\.com$/.test(u.hostname) && !/^\/l\/?$/.test(u.pathname)) return; if (/(?:^|\.)duckduckgo\.com$/.test(u.hostname)) try { u = new URL(u.searchParams.get('uddg') || ''); } catch { return; }
    if (!/^https?:$/.test(u.protocol) || u.username || u.password) return; const said = /<(a|div|td)\b(?=[^>]*\bclass=["'][^"']*\bresult__snippet\b)[^>]*>([^]*?)<\/\1>/i.exec(block); list.push({ title: strip(m[1]).slice(0, 300), url: u.href, snippet: said ? strip(said[2]).slice(0, 600) : '' }); });
  return { list: once(list) };
}

const done = (status, exit, data, text) => ({ exit, status, data: tidyAll({ format: FORMAT, status, exit, ...data }), text: clean(text) });
const print = (list, from = 0) => list.map((r, i) => `${from + i + 1}. ${r.title || r.url}\n   ${r.url}${r.snippet ? '\n   ' + r.snippet : ''}`).join('\n');

export async function web(query, { max = USUAL, fresh = false, private: own = false, signal } = {}, { get = plain, to = service() } = {}) {
  const hidden = secretIn(String(query || '')); query = String(query || '').replace(/\s+/g, ' ').trim(); if (!query) return usage('what to search for? the words go to ' + to.host); if (query.length > 400) return usage('the words are over 400 characters long'); if (SECRET.test(query) || hidden) return usage('the words look like they hold a password, a key or a token, and they would go to ' + to.host + '. nothing was sent');
  if (!Number.isInteger(max) || max < 1 || max > TOP) return usage(`--max needs a number from 1 to ${TOP}`);
  const url = to.at + (to.at.includes('?') ? '&' : '?') + 'q=' + encodeURIComponent(query), f = `${ROOM}/${Bun.hash(url).toString(36)}.json`, provider = { name: to.name, host: to.host, asked: url }, stop = (why, more = {}) => done('no_answer', 2, { provider, query, error: why, results: [], ...more }, `NO ANSWER: ${why}`);
  const alone = own || secluded(); let got = fresh || alone ? null : kept(f), copy = !!got;
  if (!got) {
    const held = resting(to.at); if (held) return stop(`${to.name} was not asked: it ${past(held.why)} in the last 15 minutes, and that holds for every search`, { requested: false });
    // a no of this service has to be written down, so without a place for it nothing is asked. the first time this also makes the folder
    const shut = groundless(); if (shut) return stop(`${to.name} ${shut}`, { requested: false });
    // a second search in a row waits a moment
    const last = `${HOME}/search.last`, since = (() => { try { return Date.now() - statSync(last).mtimeMs; } catch { return Infinity; } })(); if (since < 2000 && !to.test) await Bun.sleep(2000 - since); writeFileSync(last, '', { mode: 0o600 });
    const step = { most: 3e6, signal }, p = await get(url, { limit: 10e3, step }), no = (why, noted = why) => { rests(to.at, alone ? noted : why, 429, 'search'); return stop(`${to.name} ${why}. It is not asked again for 15 minutes, and no other service is asked instead`, { requested: true, http: p.status || null }); };
    if (signal?.aborted) return stop('the search was stopped', { requested: true }); if (p.to !== undefined) return no(`sent the search on to ${(() => { try { return new URL(p.to).host; } catch { return 'nowhere'; } })()}, and nothing was asked there`, 'sent the search on to another place'); if (p.error) return stop(`${to.name} could not be asked (${p.error})`, { requested: true, http: p.status || null });
    if (p.wall || p.status === 202) return no('asks for a proof that a person is searching'); if (p.status !== 200) return no(`answered ${p.status}`);
    const r = resultsIn(p.body || ''); if (r?.gate) return no('asks for a proof that a person is searching'); if (!r) return no('answered with a page that holds no results this reader knows'); got = { at: Date.now(), list: r.list }; if (!alone) try { keep(f, { list: r.list }); } catch { /* what came is told all the same */ }
  }
  const list = got.list.slice(0, max), rest = got.list.length - list.length, age = Math.round((Date.now() - got.at) / 1000), head = `[${to.name}, ${to.host}, asked for: ${query}${copy ? `; from ${age} s ago, not asked again` : ''}]`;
  if (!got.list.length) return done('not_found', 1, { provider, query, from_copy: copy, age_seconds: age, came: 0, results: [] }, `${head}\nNOTHING FOUND: ${to.name} says it has no results for these words`);
  return done('ok', 0, { provider, query, from_copy: copy, age_seconds: age, came: got.list.length, results: list.map((r, i) => ({ n: i + 1, ...r })) }, `${head}\n${print(list)}\n[${list.length} of the ${got.list.length} that came${rest ? `. --max ${Math.min(TOP, got.list.length)} shows all of them, ${alone ? `and asks ${to.name} again, because nothing is kept of a private search` : 'without another request'}` : ''}. None was opened: ${READ} ADDRESS "question" does that]`);
}

// ---- a source the caller names
const STOP = new Set('the and for are was were what which who how when where why does did can may will with from this that these those there have has you your its into about per not any all jak kde kdy proč nebo pro'.split(' ')), wordsOf = s => [...new Set((s.toLowerCase().match(WORD) || []).filter(w => w.length > 1 && !STOP.has(w)).map(stem))];
// how well an entry fits: words in its title, then in its address, then beside it. a word that most entries have says little
function rank(list, query) {
  const W = wordsOf(query); if (!W.length) return list.map(x => ({ ...x, hits: 0 })); const met = Object.create(null), H = list.map(x => { const t = new Set(wordsOf(x.title)), low = (x.title + ' ' + (() => { try { return decodeURIComponent(x.url); } catch { return x.url; } })()).toLowerCase(), s = new Set(wordsOf(x.snippet || '')), h = W.map(w => t.has(w) ? 3 : w.length > 2 && low.includes(w) ? 2 : s.has(w) ? 1 : 0); h.forEach((n, i) => { if (n) (met[W[i]] ||= new Set()).add(page(x.url)); }); return h; }), N = new Set(list.map(x => page(x.url))).size;
  return list.map((x, i) => ({ ...x, hits: H[i].filter(Boolean).length, score: H[i].reduce((a, n, k) => a + (n ? n * Math.log(1 + N / met[W[k]].size) + 1 : 0), 0), i })).filter(x => x.hits).sort((a, b) => b.hits - a.hits || b.score - a.score || a.i - b.i).map(({ score, i, ...x }) => ({ ...x, of: W.length }));
}
// every entry is looked at for itself first, its title, its address and what stands beside it. then the same address is told once, by
// the entry that fits best, and a place on a page not once more where the page itself fits as well. two places of a page are two
const whole = list => list.flatMap(x => { let u; try { u = new URL(x.url); } catch { return []; } return !/^https?:$/.test(u.protocol) || u.username || u.password ? [] : [{ ...x, url: shown(u.href) }]; }), same = u => u.replace(/#$/, '').replace(/\/(?=#|$)/, ''), page = u => same(u).replace(/#.*$/, '');
function once(list) {
  const at = new Map(), pages = new Map(); for (const x of list) if (!x.url.replace(/#$/, '').includes('#')) pages.set(page(x.url), Math.max(pages.get(page(x.url)) ?? -1, x.hits || 0));
  for (const x of list) { const k = same(x.url); if (k !== page(x.url) && (pages.get(page(x.url)) ?? -1) >= (x.hits || 0)) continue; const was = at.get(k); if (!was) at.set(k, { ...x }); else { was.title ||= x.title; was.snippet ||= x.snippet; } } return [...at.values()]; }
// what a text lists: a feed, a sitemap, a page of links, markdown, or lines of addresses
export function entriesOf(text, base) {
  const map = /^\s*(?:<\?xml|<(?:urlset|sitemapindex)|https?:\/\/\S+\s*$)/im.test(text.slice(0, 600)) ? sitemapOf(text) : null; if (map) return { kind: map.index ? 'a list of sitemaps' : /^\s*</.test(text) ? 'a sitemap' : 'a list', list: map.list.map(url => ({ title: '', url, snippet: '' })), cut: map.cut };
  const form = formOf(text), page = form ? { html: form.html, kind: 'a feed' } : /<(?:a|html|body|ul|table)\b/i.test(text) ? { html: text, kind: 'a page of links' } : null; if (!page) return { kind: 'a list', list: linesOf(text, base) };
  const doc = fromHtml(page.html); doc.page = doc.blocks; const links = linksOf(doc, base).filter(l => l.kind !== 'none' && l.kind !== 'here' && !l.hidden), B = doc.blocks;
  // an item of a feed is its heading, the first address under it and what else it says. the heading of the feed itself, over all of them, is none
  if (form) { const list = [], of = new Map(); for (const l of links) { let h = l.at; while (h >= 0 && !(B[h].kind === 'h' && B[h].level < 3)) h--; if (h >= 0 && B[h].level === 2) of.set(h, [...(of.get(h) || []), l]); }
    // the link of the item itself goes before one to its replies, its editor or a picture in it, wherever the feed writes it
    for (const [h, L] of of) { const l = L.find(x => B[x.at].label === 'link') || L.find(x => !B[x.at].label) || L[0]; let z = h + 1; while (z < B.length && !(B[z].kind === 'h' && B[z].level < 3)) z++; list.push({ title: B[h].text, url: l.address, snippet: B.slice(h + 1, z).filter(b => !/^d[td]$/.test(b.kind)).map(b => b.text).join(' ').slice(0, 400) }); } return { kind: page.kind, list, cut: !!form.cut, none: !form.count }; }
  const near = l => { const b = B[l.at], z = B[l.at + 1], own = b && b.text.length < 500 && b.text !== l.label ? b.text : ''; return own || (z && z.kind !== 'h' && (z.kind === 'dd' || b?.kind === 'h') && z.text.length < 900 ? z.text.slice(0, 400) : ''); };
  return { kind: page.kind, list: links.map(l => ({ title: l.label === l.address || l.label === l.href ? '' : l.label || '', url: l.address, snippet: near(l) })) };
}
// lines of text: [title](address), <address> or an address alone, and beside it what the same line says
function linesOf(text, base) {
  const list = []; for (const line of text.split(/\r\n?|\n/)) { const L = [...line.matchAll(/(?<!!)\[([^\][]*)\]\(<?((?:[^\s()<>]|\([^\s()<>]*\))+)>?(?:\s+["'][^"']*["'])?\)|(?<!\]\()<?(https?:\/\/[^\s<>"'`|]+)>?/gi)]; if (!L.length) continue;
    const beside = L.reduce((s, m) => s.replace(m[0], L.length > 1 ? m[1] || '' : ''), line).replace(/^[\s>#*+|-]+|[\s|]+$/g, '').replace(/^(?:\d{1,4}[.)]|\[[^\][]*\]:)(?:\s+|$)/, '').replace(/^[:,;–—-]\s*/, '').replace(/\s+/g, ' ').trim().slice(0, 400);
    for (const m of L) { let u; try { u = new URL(m[2] ?? m[3].replace(/[.,;:!?]+$/, '').replace(/^([^()]*)\)$/, '$1'), base); } catch { continue; } if (/^https?:$/.test(u.protocol)) list.push({ title: (m[1] || '').trim(), url: u.href, snippet: beside }); } }
  return list;
}
// short names for a few public lists, so that nobody has to look their addresses up. the two of pypi hold its latest entries only. each stands for one address and nothing else: when it
// refuses or lacks what is looked for, no other one is asked. a file whose name begins with @ is ./@name
export const SHORTCUTS = Object.freeze({ '@node-releases': 'https://nodejs.org/en/feed/releases.xml', '@go-blog': 'https://go.dev/blog/feed.atom', '@python-stdlib': 'https://docs.python.org/3/library/index.html', '@pypi-updates': 'https://pypi.org/rss/updates.xml', '@pypi-new': 'https://pypi.org/rss/packages.xml' });
export async function within(source, query, { max = USUAL, fresh = false, private: own = false, signal } = {}, { get = plain, open } = {}) {
  const hidden = secretIn(String(query || '')); query = String(query || '').replace(/\s+/g, ' ').trim(); const short = /^@/.test(source) ? source.toLowerCase() : ''; if (short && !Object.hasOwn(SHORTCUTS, short)) return usage(`there is no shortcut of that name. There are ${Object.keys(SHORTCUTS).join(', ')}. A file whose name begins with @ is ./@name`); if (short) source = SHORTCUTS[short]; const told = short || (/^https?:\/\//i.test(source) ? shown(source) : named(source, null)); if (!Number.isInteger(max) || max < 1 || max > 500) return usage('--max needs a number from 1 to 500 for a source of your own'); if (hidden) return usage(`the words hold an address with ${hidden} in it, and none is taken`);
  const alone = own || secluded(); let text, base, where, asked = null, copy = false; const stop = why => done('no_answer', 2, { source: { given: told, ...(asked ? { asked, host: new URL(asked).host } : {}) }, query, error: why, results: [] }, `NO ANSWER: ${why}`);
  if (/^https?:\/\//i.test(source)) {
    const sent = /\{words\}/.test(source); if (sent && !query) return usage('the address has {words} in it, and there are none'); if (/^https?:\/\/[^/?#]*\{/i.test(source)) return usage('{words} goes into the path or the query of an address, not into the name of its host'); if (sent && SECRET.test(query)) return usage('the words look like they hold a password, a key or a token, and they would go out with the address. nothing was sent');
    const url = source.replace(/\{words\}/g, () => encodeURIComponent(query)); try { addressOf(url); } catch (e) { return usage(e.message); } asked = new URL(url).href; if (unfit(asked)) return stop(`${new URL(asked).host} ${UNSENT(asked)}`); const no = saved(asked, { only: true }), held = resting(asked), c = fresh || alone || no ? null : saved(asked);
    if (no?.refused) return stop(`${new URL(asked).host} ${frank(no).refused}. Not asked again, this is the reply from a few minutes ago`); if (held?.wide) return stop(`${new URL(asked).host} was not asked: it ${past(held.why)} in the last 15 minutes`); let p = c && !c.refused && !c.barred ? c : null;
    // an older copy may come from the wrong page. where its request was sent on to an address that went out with one slash too few, it stays, and nobody is asked again. where it ended elsewhere and nobody knows by which way, or the browser did, the page is asked for anew
    if (p?.via === 'request' && doubled(p.url || '')) return stop(`${new URL(asked).host} ${unsure(new URL(p.url))}`); if (doubtful(asked, p)) p = null; copy = !!p;
    if (!p) { const site = siteOf(asked); let at = asked; for (let hop = 0; ; hop++) { p = await get(at, { limit: 10e3, step: { most: 10e6, signal } }); if (p.to === undefined) break; let to; try { to = new URL(p.to); } catch {} if (!to || to.origin !== new URL(asked).origin || hop > 3) { const on = to && whither(to.href); return stop(`${new URL(asked).host} sends the call on to ${on ? on.text : 'nowhere'}, and it is not followed there${on && doubled(to.href) ? `. This reader cannot ask for it either: ${DOUBLED}` : on?.whole ? '. Give that address yourself' : on?.web ? '. Look up the whole address before you give it' : ''}`); } if (misled(to.href, asked)) return stop(`${new URL(asked).host} sends the call on to ${whither(to.href).text}, an address that may change something, and it is not followed there`); at = to.href; const held = barred(at); if (held) return stop(`${new URL(asked).host} sends the call on to ${whither(to.href).text}, which ${frank(held).refused} in the last 15 minutes, and that is not asked again`); }
      if (signal?.aborted) return stop('the call was stopped'); const doc = { size: (p.body || '').length, blocks: [{ text: 'x' }] }, bad = p.error ? `could not be read (${p.error})` : p.status >= 400 || p.wall ? refusal(p, doc) : ''; if (bad) { if (!p.error && ![404, 410, 500, 502, 504].includes(p.status)) for (const u of new Set([asked, at])) save(u, { status: p.status, type: 'text', via: 'request', refused: bad, body: '' }); return stop(`${new URL(asked).host} ${bad}`); } if (!sent && !alone) save(asked, { ...p, own: true }); }
    text = p.body || ''; base = p.url || asked; where = `${asked}${sent ? `; the words went to ${new URL(asked).host}` : '; the words stayed here'}${copy ? '; from a copy of the last 15 minutes' : ''}`;
  } else { if (/\{words\}/.test(source)) return usage('{words} goes into a web address'); try { text = await open(source); } catch (e) { return stop(e.message); } base = 'http://list.invalid/'; where = `${source === '-' ? 'standard input' : told || 'the source'}; nothing was asked`; }
  const got = entriesOf(text, base), each = whole(got.list), all = once(each).filter(x => !x.url.startsWith('http://list.invalid/')); if (!all.length) return stop(`${source === '-' ? 'standard input' : told || 'the source'} ${got.none ? 'is a feed without any entry' : 'lists no web address'}`);
  const fit = query && !/\{words\}/.test(source) ? once(rank(each, query)) : query ? (r => [...r, ...all.filter(x => !r.some(y => y.url === x.url))])(once(rank(each, query))) : all, list = fit.slice(0, max), head = `[${got.kind}: ${where}]`, src = { given: told, kind: got.kind, ...(asked ? { asked, host: new URL(asked).host, words_sent: /\{words\}/.test(source) } : { words_sent: false }), entries: got.list.length, different: all.length, from_copy: copy, ...(got.cut ? { cut: true } : {}) };
  if (!fit.length) return done(got.cut ? 'partial' : 'not_found', got.cut ? 3 : 1, { source: src, query, results: [] }, `${head}\nNOTHING FOUND: none of its ${all.length} addresses has any of these words in its title, address or text beside it${got.cut ? '. It breaks off before its end' : ''}`);
  const more = fit.length > list.length || got.cut; return done(more ? 'partial' : 'ok', more ? 3 : 0, { source: src, query, fitting: fit.length, results: list.map((r, i) => ({ n: i + 1, ...r })) }, `${head}\n${print(list)}\n[${list.length} of ${fit.length} that fit, of ${all.length} addresses${got.list.length > all.length ? `, ${got.list.length - all.length} given twice` : ''}${fit.length > list.length ? `. --max ${Math.min(500, fit.length)} shows more` : ''}${got.cut ? '. The list breaks off before its end' : ''}. None was opened]`);
}
