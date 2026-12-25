// one of several by its order or its number: "the latest release", "the oldest branch", "when did 3.45 come out". a search finds words and
// knows no order, and a number that heads a section is only one word more. so what the page lists by version or by day is put in order here,
// and the one that was asked for is taken from it
import { wordsOf, termsOf, degree } from './seek.js';
import { months } from './agree.js';
import { line } from './view.js';

const THING = '(?:versions?|releases?|editions?|updates?|builds?|branch(?:es)?|revisions?|entry|entries|posts?|articles?|news|announcements?|issues?|episodes?|verz[eií]|vydání|příspěv\\p{L}*|článe?k\\p{L}*|version(?:en|es)?|ausgaben?|beitr[aä]g\\p{L}*|publications?|versión|versiones)';
// "last entry at 17:00" is an hour and no post: after last and first only what comes out by number or by issue
const ISSUED = THING.replace('entry|entries|', '').replace('branch(?:es)?|', 'branch(?:es)?|line|');
const LATE = new RegExp(`(?<!\\p{L})(?:latest|newest|most recent(?:ly)?|nejnovější\\p{L}*|neueste\\p{L}*|plus récente?s?|más recientes?|(?:last|current|poslední\\p{L}*|aktuální\\p{L}*|letzte\\p{L}*|aktuelle\\p{L}*|derni[eè]re?s?|actuelle?|última?|actual)(?=\\s(?:\\S+\\s){0,3}${ISSUED}(?!\\p{L})))(?!\\p{L})`, 'iu');
const EARLY = new RegExp(`(?<!\\p{L})(?:oldest|earliest|nejstarší\\p{L}*|älteste\\p{L}*|plus anciene?s?|más antigu[ao]s?|(?:very )?(?:first|první|erste\\p{L}*|premi[eè]re?|primera?)(?=\\s(?:\\S+\\s){0,2}${ISSUED}(?!\\p{L})))(?!\\p{L})`, 'iu');
const THINGS = new RegExp(`(?<!\\p{L})${THING}(?!\\p{L})`, 'giu'), GENERIC = /(?<!\p{L})(?:releas(?:ed|e date)|publish(?:ed)?|posted|updated|shipp?(?:ed)?|c[ao]mes? out|came|come|out|available|listed|dates?|day|when|which|what['’]?s?|new|changed|changes?|numbers?|is|was|the|of|in|on|page|stable|dne|kdy|jaká|datum)(?!\p{L})/giu;
const NUMBER = /(?<![\p{L}\p{N}.,$€£])(?:(?:v|version |release |branch )(\d+(?:\.\d+){0,3})|(\d+(?:\.\d+){1,3}))(?![\p{L}\p{N}%]|[.,]\d)/giu;
const EARLYISH = /(?<![\p{L}])(?:alpha|beta|rc|nightly|canary|preview|pre-?release|release candidate|unreleased|upcoming|planned|draft|snapshot|dev)(?!\p{Ll})/iu;
// which end of the order a question wants, and what is left of the question without that
export function wanted(q) {
  // how and why want something about it, and not the one itself
  if (/^\W*(?:and |so )?(?:how(?! (?:old|new|recent))|why|jak|proč|wie|warum|comment|pourquoi|cómo|por qué)(?!\p{L})/iu.test(q)) return null;
  const late = LATE.test(q), early = !late && EARLY.test(q), left = t => t.replace(THINGS, ' ').replace(GENERIC, ' '); if (late || early) return /(?<!\p{L})at (?:the )?(?:latest|earliest)(?!\p{L})/iu.test(q) ? null : { late, thing: new RegExp(THINGS.source, 'iu').exec(q)?.[0] || '', rest: left(q.replace(late ? LATE : EARLY, ' ')) };
  // one version by its number, and only one: two of them are a comparison
  const N = [...q.matchAll(NUMBER)]; return N.length === 1 ? { number: (N[0][1] || N[0][2]).split('.').map(Number), thing: 'version', rest: left(q.replace(N[0][0], ' ')) } : null;
}

const month = w => { const m = [...months(w[0].toUpperCase() + w.slice(1))]; return m.length === 1 ? m[0] : -1; }, utc = (y, m, d) => m >= 0 && m < 12 && d > 0 && d < 32 ? Date.UTC(y, m, d) : null;
// the first day a text names, and the text without it
export function dayIn(t) {
  for (const [re, f] of [[/(?<!\d)((?:19|20)\d\d)[-/.](\d{1,2})[-/.](\d{1,2})(?!\d)/, m => utc(+m[1], m[2] - 1, +m[3])], [/(?<!\d)(\d{1,2})(?:st|nd|rd|th|\.)?\s+(?:of\s+)?(\p{L}{3,})\.?,?\s+((?:19|20)\d\d)(?!\d)/u, m => utc(+m[3], month(m[2]), +m[1])], [/(?<!\p{L})(\p{L}{3,})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+((?:19|20)\d\d)(?!\d)/u, m => utc(+m[3], month(m[1]), +m[2])], [/(?<![\d.])(\d{1,2})\.\s?(\d{1,2})\.\s?((?:19|20)\d\d)(?!\d)/, m => utc(+m[3], m[2] - 1, +m[1])], [/(?<!\p{L})(\p{L}{3,})\.?,?\s+((?:19|20)\d\d)(?!\d)/u, m => utc(+m[2], month(m[1]), 1)]]) { const m = re.exec(t), at = m && f(m); if (at !== null && at !== undefined && !Number.isNaN(at)) return { at, rest: t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length) }; }
  return { at: null, rest: t };
}
// the version a text names. "1.2 Installing" names a chapter: without a v, the word or a third number the caller has to know better
const VERSION = /(?<![\p{L}\p{N}.])(?:(v|version |release |branch )\s?)?(\d{1,4}(?:\.\d+){0,3})(?![\p{L}\p{N}]|\.\d)(?=([-. ]?(?:alpha|beta|rc|dev|pre)\w*)?)/iu, sharp = (a, z) => { for (let i = 0; i < Math.max(a.length, z.length); i++) if ((a[i] || 0) !== (z[i] || 0)) return (a[i] || 0) - (z[i] || 0); return 0; };
function versionIn(t) { const m = VERSION.exec(t); return m && (m[1] || m[2].includes('.')) ? { v: m[2].split('.').map(Number), word: !!m[1], sure: !!m[1] || m[2].split('.').length > 2, rest: (t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length)).toLowerCase().match(/\p{L}{2,}/gu)?.filter(w => !/^(?:alpha|beta|rc|lts|eol|dev|preview|stable|current|latest|unsupported|final|ga)$/.test(w)).join(' ') || '' } : null; }

const most = (n, of) => of > 2 && n >= of * .7;
// what the page lists: headings side by side, the rows of a table, the items of a list. each member has its day, its version or both
const kept = new WeakMap();
export function series(ix) {
  if (kept.has(ix)) return kept.get(ix); const { B } = ix, out = [], groups = new Map(), put = (key, i) => { let g = groups.get(key); if (!g) groups.set(key, g = []); g.push(i); };
  B.forEach((b, i) => { if (b.hidden || b.data || !b.text || b.edge && b.table === undefined || ix.byBlock[i]?.some(n => ix.S[n].ref)) return; if (b.kind === 'h') put('h' + b.level + '\n' + b.path.join('\n'), i); else if (b.table !== undefined && b.cells && !b.head && !b.group) put('t' + b.table, i); else if (b.list !== undefined && b.text.length < 400) put('l' + b.list + '\n' + b.path.join('\n'), i); });
  for (const [key, all] of groups) {
    if (all.length < 3) continue; const kind = key[0], B0 = B[all[0]];
    if (kind === 't') {
      const head = B[ix.table.get(B0.table)]?.cells || [], wide = Math.max(...all.map(i => B[i].cells.length)), cols = [];
      for (let c = 0; c < wide; c++) { const cells = all.map(i => (B[i].cells[c] || '').trim()), name = head[c] || '', at = cells.map(t => t.length < 60 ? dayIn(t).at : null), v = cells.map((t, k) => at[k] !== null || t.length > 40 ? null : versionIn(t) || (/^v?\d{1,3}$/.test(t) && new RegExp(THING, 'iu').test(name) ? { v: [+t.replace(/\D/g, '')], sure: true, rest: '' } : null)), full = cells.filter(Boolean).length; if (most(at.filter(x => x !== null).length, full) && full >= all.length * .5) cols.push({ name, at }); else if (most(v.filter(Boolean).length, all.length) && (c === 0 || v.some(x => x?.sure)) && (new RegExp(THING, 'iu').test(name) || v.filter(x => x?.sure).length >= all.length * .5)) cols.push({ name, v: v.map(x => x?.v) }); }
      if (cols.length) out.push({ kind, all, cols, about: [head.join(' '), ...B0.path, ...B.filter((b, i) => b.kind === 'caption' && (b.of === B0.table || i === ix.table.get(B0.table) - 1)).map(b => b.text)].join('\n') }); continue;
    }
    const says = i => { const b = B[i]; if (kind === 'l') return b.text.slice(0, 80); return b.text; }, D = all.map(i => dayIn(says(i))), V = all.map((i, k) => versionIn(D[k].rest)); let at = D.map(d => d.at);
    // a list of posts: the day stands on a short line of its own below the title
    if (kind === 'h' && at.every(x => x === null) && !most(V.filter(Boolean).length, all.length)) at = all.map((i, k) => { for (let j = i + 1; j < Math.min(i + 4, B.length) && B[j].kind !== 'h'; j++) if (B[j].text.length < 60 || /^\W*(?:released?|published|posted|updated|out since|vydáno|veröffentlicht)(?!\p{L})/iu.test(B[j].text)) { const d = dayIn(B[j].text.slice(0, 80)).at; if (d !== null) return d; } return null; });
    const same = new Map(); for (const v of V) if (v) same.set(v.rest, (same.get(v.rest) || 0) + 1); const known = V.filter(Boolean).length, plain = Math.max(0, ...same.values()) >= known * .6, versions = most(known, all.length) && (plain || V.filter(v => v?.word).length >= known * .7 || at.filter((x, k) => x !== null && V[k]).length >= known * .7), cols = [];
    if (most(at.filter(x => x !== null).length, all.length)) cols.push({ name: '', at }); if (versions) cols.push({ name: '', v: V.map(v => v?.v) }); if (cols.length) out.push({ kind, all, cols, about: B0.path.join('\n') });
  }
  kept.set(ix, out); return out;
}
const MADE = /^(?:version|release|build|branch|revision|edition|verz|vydání|ausgab|versi)/iu, END = /(?<!\p{L})(?:end|ends|until|eol|expir\p{L}*|support|due|konec|bis|fin)(?!\p{L})/iu, BEGIN = /(?<!\p{L})(?:releas\p{L}*|publish\p{L}*|dates?|initial|first|vydán\p{L}*|datum|erschien\p{L}*|sortie)(?!\p{L})/iu;
// the member a question means: { at, lines, note } or, where the page has such a list and it cannot be told, { open }
export function ordered(ix, q) {
  const w = wanted(q); if (!w) return null; const L = series(ix); if (!L.length) return null; const { B } = ix, h1 = B.find(b => b.kind === 'h' && b.level === 1 && !b.edge)?.text || '', known = new Set([...ix.title, ...wordsOf(h1)]), T = termsOf(ix, w.rest).filter(t => !known.has(t.key)), early = EARLYISH.test(q);
  // "should I take the latest version" names nothing that could be looked up in the list
  if (!T.length && /^\W*(?:do|does|did|can|could|should|must|may|will|would|have|has|who|whose|where|kdo|kde|wer|wo|qui|où|quién|dónde)(?!\p{L})/iu.test(q)) return null;
  const inside = i => { const out = []; if (B[i].kind === 'h') for (let j = i + 1; j < B.length && !(B[j].kind === 'h' && B[j].level <= B[i].level); j++) if (!B[j].edge && !B[j].hidden) out.push(j); return out; }, has = text => { const bag = new Set(wordsOf(text)); return t => degree(t, x => bag.has(x)) >= .7; };
  const found = L.map(s => {
    const about = has(s.about), need = T.filter(t => !about(t)), rows = s.all.map(i => ({ i, k: s.all.indexOf(i), hit: has(B[i].text) })); const ver = s.cols.find(c => c.v); if (w.number) { const l = ver ? rows.filter(r => ver.v[r.k] && !sharp(ver.v[r.k], w.number) && need.every(r.hit)) : []; return { s, pick: l.length < 4 ? l : [], soft: false, lost: [], met: 1, need }; }
    let soft = false, list = rows.filter(r => need.every(r.hit)), met = T.length - need.length + (list.length ? need.length : 0);
    if (!list.length && s.kind === 'h') { list = rows.filter(r => { const deep = has([B[r.i].text, ...inside(r.i).map(j => B[j].text)].join('\n')); return need.every(deep); }); soft = list.length > 0; }
    const lost = list.length ? [] : need.filter(t => !rows.some(r => r.hit(t))).map(t => t.word); if (!early) { const done = list.filter(r => !EARLYISH.test(s.kind === 'h' ? B[r.i].text : line(B[r.i]).slice(0, 200))); if (done.length) list = done; }
    // several columns of days: the one the question names, else the day it came out. the end of support is no order of releases
    const days = s.cols.filter(c => c.at), asks = has(q.replace(THINGS, ' ')), named = days.filter(c => c.name && wordsOf(c.name).length && termsOf(ix, c.name).some(asks) && !END.test(c.name)), day = named[0] || days.find(c => BEGIN.test(c.name) && !END.test(c.name)) || (days.length === 1 && !END.test(days[0].name) ? days[0] : null), dir = w.late ? 1 : -1;
    const top = f => { const l = list.filter(r => f(r) !== null && f(r) !== undefined); return l.length && l.length >= list.length * .7 ? l.reduce((a, r) => { const d = Array.isArray(f(r)) ? sharp(f(r), f(a)) : f(r) - f(a); return d * dir > 0 ? r : a; }) : null; }, byDay = day && top(r => day.at[r.k]), byVersion = ver && top(r => ver.v[r.k]);
    const pick = byDay && byVersion && day.at[byDay.k] === day.at[byVersion.k] ? [byVersion] : [...new Set([byDay, byVersion].filter(Boolean))]; return { s, pick, soft, lost, met, day, need };
  }).filter(f => {
    // a version is looked for where versions are listed, and a post where posts are. a list of news is no list of releases
    const said = () => has([f.s.about, h1, ix.doc.title || ''].join('\n')), names = () => termsOf(ix, w.thing).some(said()); return !w.thing ? f.met > 0 : MADE.test(w.thing) ? f.s.cols.some(c => c.v) || names() : f.s.kind === 'h' && f.s.cols.some(c => c.at) || f.met > 0 || names(); });
  if (!found.length) return null; const good = found.filter(f => f.pick.length).sort((a, b) => a.soft - b.soft || b.met - a.met || (b.s.kind !== 'l') - (a.s.kind !== 'l') || b.s.all.length - a.s.all.length)[0]; if (!good) return w.number ? null : { open: [...new Set(found.sort((a, b) => a.lost.length - b.lost.length)[0].lost)] };
  const lines = new Map(), asksAll = /(?<!\p{L})(?:new|chang\p{L}*|fix\p{L}*|add\p{L}*|contain|includ\p{L}*|bring\p{L}*|features?|notes|nov\p{L}*|změn\p{L}*|neu\p{L}*)(?!\p{L})/iu.test(q), when = /(?<!\p{L})(?:when|what (?:day|date|year)|kdy|wann|quand|cuándo)(?!\p{L})/iu.test(q);
  // asked by its number: only what the list itself can say, the day, what is new in it, or words of the member and its columns
  if (w.number && !(when ? !T.length && good.pick.every(r => dayIn(line(B[r.i])).at !== null) : asksAll && !T.length || T.length && good.s.kind === 't')) return null;
  for (const { i } of good.pick) { const b = B[i]; lines.set(i, line(b)); if (b.table !== undefined && ix.table.has(b.table)) { const h = ix.table.get(b.table); lines.set(h, line(B[h])); } let left = asksAll ? 1500 : 260; for (const j of inside(i)) { if (B[j].kind === 'h') continue; if (good.need.length && good.soft ? !good.need.some(has(B[j].text)) : false) continue; if (left <= 0) break; const t = line(B[j]); if (t.length > left + 200) { if (left < 200) break; continue; } lines.set(j, t); left -= t.length; } }
  const two = good.pick.length > 1 && !w.number ? `by day it is “${B[good.pick[0].i].text.slice(0, 60)}”, by number “${B[good.pick[1].i].text.slice(0, 60)}”` : ''; return { at: good.pick.map(r => r.i), lines, soft: good.soft, whole: asksAll || good.soft, note: two, of: good.s.all.length };
}
