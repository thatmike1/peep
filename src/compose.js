// turns the statements that were found into something to read: whole passages with what they lean on, as few as cover the question, and a
// word on how far they can be trusted. that word was learned as well: from known questions, and from the same pages with the answer taken out
import { indexOf, candidates, degree, wordsOf, gives, FEATURES } from './seek.js';
import { WEIGHTS, VERDICT, THERE, VERDICT_LOCAL, THERE_LOCAL } from './learned.js';
import { sentences, together, KINDS } from './lex.js';
import { line } from './view.js';
import { belongings } from './unit.js';

const BACK = /^(?:it|its|this|that|these|those|they|them|their|he|she|his|her|such|otherwise|if (?:this|so|not|it|they)|in (?:this|that|such) case|then|also|to (?:this|do this|do so)|the (?:latter|former|same)|toto|ta|ten|to|tyto|tím|tato|dies|diese[rs]?|das|cela|ceci|esto|eso)(?!\p{L})/iu;
const ON = /^(?:\W*)(?:however|but|except|unless|only|although|though|yet|note|otherwise|instead|if not|exceptions?|warning|caution|important|this (?:does|only|is not|applies)|does not|ale|avšak|pouze|kromě|výjimk\p{L}*|jedoch|aber|außer|nur|cependant|mais|sauf|sin embargo|pero|excepto|salvo)(?!\p{L})/iu;
const some = (text, n, max) => { const S = sentences(text); let out = S[0]; for (let k = 1; k < S.length && k < n && out.length + S[k].length < max; k++) out += ' ' + S[k]; return out.length < text.trimEnd().length ? out + ' …' : out; };

// the lines that go with a statement. a row brings its header, an item the line that opens the list, a definition its term, an exception the
// rule before it and a rule its exception. nothing is cut inside a sentence, a row or a line of code
export function passage(ix, r, T, room = 900) {
  const { B } = ix, i = r.i, b = B[i], out = new Map(), put = (j, t) => { if (B[j]?.text && !out.has(j)) out.set(j, t ?? line(B[j])); }, size = () => { let n = 0; for (const t of out.values()) n += t.length; return n; }, kin = j => B[j] && B[j].up === b.up && together(B[j], b) && B[j].kind !== 'h' && B[j].kind !== 'button' && B[j].text;
  if (b.kind === 'h') { for (let j = i + 1; j < B.length && B[j].kind !== 'h' && size() < room * .7; j++) if (B[j].up === i && B[j].kind !== 'button') put(j, B[j].text.length > room * .8 && B[j].kind !== 'pre' && !B[j].cells ? some(B[j].text, 4, room * .8) : undefined); return out; }
  if (b.table !== undefined) {
    const h = ix.table.get(b.table), rows = []; for (let j = i; B[j]?.table === b.table; j--) rows.unshift(j); for (let j = i + 1; B[j]?.table === b.table; j++) rows.push(j);
    const c = B.findIndex(x => x.of !== undefined && x.of === (b.root || b.table)); if (c >= 0 && B[c].text.length < 320) put(c); if (h !== undefined) put(h); if (rows.length < 9 && rows.reduce((a, j) => a + B[j].text.length, 0) < 420) rows.forEach(j => put(j)); else { put(i); const z = rows.indexOf(i); if (b.cells?.length === 1 && rows[z + 1] !== undefined) put(rows[z + 1]); } return out;
  }
  if (b.list !== undefined) {
    let a = i; const items = []; while (B[a - 1]?.list === b.list && B[a - 1].up === b.up) a--; for (let j = a; B[j]?.list === b.list && B[j].up === b.up; j++) items.push(j);
    if (kin(a - 1) && B[a - 1].text.length < 400 && (/[:：]\s*$/.test(B[a - 1].text) || B[a - 1].kind === 'p' && B[a - 1].text.length < 220)) put(a - 1);
    if (items.reduce((x, j) => x + B[j].text.length, 0) < 500) items.forEach(j => put(j)); else { put(i, b.text.length > 750 ? stretch(r, T) : undefined); for (let j = i + 1; B[j]?.parent === i && size() < room; j++) put(j); } return out;
  }
  if (b.label !== undefined && b.dl !== undefined) {
    let d = i; while (d > 0 && B[d - 1].dl === b.dl && B[d].kind !== 'dt') d--; while (d > 0 && B[d].kind === 'dt' && B[d - 1].kind === 'dt' && B[d - 1].dl === b.dl) d--; if (B[d].kind === 'dt') for (let j = d; B[j]?.kind === 'dt'; j++) put(j);
    if (b.kind === 'dt') { for (let j = i + 1; B[j]?.dl === b.dl && size() < 600; j++) { if (B[j].kind === 'dt') { if (size() > b.text.length + 4) break; put(j); continue; } put(j, B[j].text.length > room && B[j].kind !== 'pre' ? some(B[j].text, 4, room) : undefined); } return out; }
  }
  if (b.kind === 'pre' && !b.prose) { if (kin(i - 1) && B[i - 1].text.length < 400) put(i - 1); put(i, b.text.length <= 1000 ? undefined : lines(b.text, T)); return out; }
  put(i, b.text.length > 750 ? stretch(r, T) : undefined);
  if (BACK.test(b.text) && kin(i - 1) && B[i - 1].text.length < 500) put(i - 1);
  if (/[:：]\s*$/.test(b.text)) for (let j = i + 1; kin(j) && size() < room; j++) { if (B[j].kind === 'p' && j > i + 1) break; put(j, B[j].text.length > 700 ? B[j].kind === 'pre' ? lines(B[j].text, T) : some(B[j].text, 4, 700) : undefined); }
  else if (kin(i + 1) && ON.test(B[i + 1].text) && B[i + 1].text.length < 500) put(i + 1);
  return out;
}
const heat = (text, T) => { const w = new Set(wordsOf(text)); return T.reduce((a, t) => a + t.idf * degree(t, x => w.has(x)), 0); };
// a long paragraph: the statement, the one it points back to, and what limits it
function stretch(r, T) { const S = sentences(r.b.text); let a = Math.min(r.s.k, S.length - 1), z = a + 1; while (a && BACK.test(S[a]) && r.s.k - a < 2) a--; while (z < S.length && z - a < 5 && (ON.test(S[z]) || S.slice(a, z).join(' ').length < 240)) z++; return (a ? '… ' : '') + S.slice(a, z).join(' ') + (z < S.length ? ' …' : ''); }
function lines(text, T) { const L = text.split('\n'), hot = L.map(l => heat(l, T)), m = hot.indexOf(Math.max(...hot)); let a = m, z = m + 1, n = L[m].length; for (;;) { const up = a > 0 && m - a < 6 && n + L[a - 1].length < 900, down = z < L.length && n + L[z].length < 900; if (!up && !down) break; if (up) n += L[--a].length + 1; if (down) n += L[z++].length + 1; } return (a ? '…\n' : '') + L.slice(a, z).join('\n') + (z < L.length ? '\n…' : ''); }

// a passage as the local model gets it: its heading, its label, the header of its table, and the statement with its neighbours where it is long
export const spoken = (ix, r) => { const b = ix.B[r.i], h = b.path.at(-1) || '', head = b.table !== undefined && ix.table.has(b.table) && ix.table.get(b.table) !== r.i ? ix.B[ix.table.get(b.table)].text + ' ' : '', t = b.text.length < 420 ? b.text : [ix.S[r.s.n - 1], r.s, ix.S[r.s.n + 1]].filter(s => s?.i === r.i).map(s => s.text).join(' ').slice(0, 700); return `${h}. ${b.label && b.label !== b.text ? b.label + ': ' : ''}${head}${t}`; };
// with a local model (rerank.js) the first eight are read once more by it, and its word is added to theirs
function reread(ix, q, list, local, pull = PULL) {
  const near = list.slice(0, 8), S = near.length ? local.score(q, near.map(r => spoken(ix, r))) : [], known = S.filter(Number.isFinite); if (!known.length) return; const top = Math.max(...known), low = Math.min(...known); let Z = 0;
  list.forEach((r, k) => { r.ce = k < 8 ? Number.isFinite(S[k]) ? S[k] : low : undefined; const s = r.ce ?? low; r.score += pull * s; r.p *= Math.exp(pull * (s - top)); Z += r.p; }); for (const r of list) r.p /= Z || 1; list.sort((a, b) => b.score - a.score);
}
export function rank(ix, q, o = {}) {
  const got = candidates(ix, q, o), w = o.weights || WEIGHTS, best = new Map(), mass = new Map(); let m = -Infinity, Z = 0;
  for (const r of got.out) { let a = 0; for (const k of FEATURES) a += (w[k] || 0) * r.f[k]; r.score = a; r.b = ix.B[r.i]; if (a > m) m = a; const b = best.get(r.i); if (!b || b.score < a) best.set(r.i, r); }
  for (const r of got.out) { const e = Math.exp(r.score - m); Z += e; mass.set(r.i, (mass.get(r.i) || 0) + e); } const list = [...best.values()].sort((a, b) => b.score - a.score); for (const r of list) r.p = mass.get(r.i) / Z; if (o.local) reread(ix, q, list, o.local, o.pull); return { ...got, list };
}

// a second, unlearned opinion: words weighed by how rare they are and how close they stand. what it puts first is either among what was chosen or not
function agree(got, used) { const best = new Map(); for (const r of got.out) { const v = r.f.own + .5 * r.f.head + .4 * r.f.label + .3 * r.f.tight + .4 * r.f.kindHit - .5 * r.f.nav - .5 * r.f.ref; if (!(best.get(r.i) >= v)) best.set(r.i, v); } const top = [...best].sort((a, b) => b[1] - a[1]).slice(0, 3), mine = new Set(used.flatMap(r => [r.i, ...(r.lines?.keys() || [])])); return top.reduce((a, [i], k) => a + (mine.has(i) ? [.5, .3, .2][k] : 0), 0); }
// what the careful reader (answer.js) makes of the same question: its exit code, the ids of the blocks it takes for the answer, and all lines it
// shows. it is slow to find and quick to doubt, so its word counts as one sign among others, and what it shows is shown as well
function opinion(f, second, B, shown) { const [exit, ids] = second || [9, []], here = ids.length && [...shown.keys()].some(j => ids.includes(B[j].id)); f.oldSame = exit === 0 && here ? 1 : 0; f.oldElse = exit === 0 && !here ? 1 : 0; f.oldNear = exit === 3 && here ? 1 : 0; f.oldFar = exit === 3 && !here ? 1 : 0; f.oldNone = exit === 1 ? 1 : 0; f.oldDoubt = exit === 3 && second[3]?.length ? 1 : 0; }
function joined(ix, second, shown) { if (!second?.[2] || second[0] !== 0 && second[0] !== 3) return new Map(); ix.byId ||= new Map(ix.B.map((b, j) => [b.id, j])); const said = new Map(); let left = 1500; for (const [id, t, role] of second[2]) { const j = ix.byId.get(id); if (j === undefined || !ix.B[j].text) continue; if (role || second[1].includes(id)) said.set(j, role || 'answer'); if (shown.has(j) || t.length > left) continue; left -= t.length; shown.set(j, t === ix.B[j].text ? line(ix.B[j]) : t); } return said; }
export const SIGNS = ['one', 'top', 'mass', 'margin', 'cover', 'exact', 'single', 'same', 'gap', 'lost', 'lostName', 'kind', 'kindOk', 'kindGone', 'polar', 'open', 'size', 'terms', 'head', 'label', 'dense', 'few', 'named', 'weak', 'pair', 'gone', 'goneName', 'best2', 'used', 'bytes', 'agree', 'echo', 'flat', 'kindNear', 'runner', 'oldSame', 'oldElse', 'oldNear', 'oldFar', 'oldNone', 'typed', 'typeGone', 'oldDoubt'], LOCAL = [...SIGNS, 'ceTop', 'ceMax', 'ceGap', 'ceMean'], PULL = .4;
// one question, or one part of it: what the page says to it
export function gather(ix, q, { room = 1500, most = 6, least = 1, enough = .8, ranked, second, ...o } = {}) {
  const got = ranked || rank(ix, q, o), { B } = ix, { T, kind, total, list } = got, K = T.length, lines_ = new Map(), used = []; let sum = 0, size = 0; const near = new Float32Array(K), bags = [], bagOf = (L, r) => new Set(wordsOf([...B[r.i].path, B[r.i].label || '', ...L.values()].join('\n')));
  const sees = (bag, L) => { const text = kind && T.some(t => t.kind) ? [...L.values()].join('\n') : ''; return T.map(t => Math.max(degree(t, x => bag.has(x)), degree(t, x => ix.title.has(x)) * .9, text && t.kind && KINDS[kind](text) ? .9 : 0)); }, gain = v => v.reduce((a, x, k) => a + T[k].idf * Math.max(0, x - near[k]), 0) / total; let told = !kind;
  for (const r of list.slice(0, 40)) {
    if (used.length >= most || used.length >= least && r.p < .012 || used.length && r.p < list[0].p * FAR) break; if (lines_.has(r.i)) { sum += r.p; continue; }
    const L = passage(ix, r, T), v = sees(bagOf(L, r), L), more = gain(v), has = kind && KINDS[kind]([...L.values()].join('\n'));
    // another passage has to earn its place: close behind the best one, or with something of the question that is still open
    if (used.length >= least && (sum >= enough || r.p < list[0].p * .3) && !(more > .12 && r.p > .02) && !(!told && has && r.p > .02)) continue;
    let n = 0; for (const [j, t] of L) if (!lines_.has(j)) n += t.length; if (used.length && size + n > room) continue; for (const [j, t] of L) if (!lines_.has(j) || lines_.get(j).length < t.length) lines_.set(j, t); size += n; sum += r.p; used.push(r); r.lines = L; bags.push(v); if (has) told = true; for (let k = 0; k < K; k++) if (v[k] > near[k]) near[k] = v[k];
  }
  // what the page says to limit, correct or explain the statements themselves, wherever it stands
  const bound = new Map(), attached = [];
  let spare = 700;
  for (const r of used.slice(0, 3)) {
    if (r !== used[0] && !(r.p > .2)) continue;
    for (const { at, how } of belongings(B, r.i)) {
      if (at === r.i) continue;
      if (!lines_.has(at)) {
        const must = /^(?:corrected|denied|footnote|unit)$/.test(how);
        if (B[at].kind === 'h' || how === 'nested' || how === 'perhaps' || B[at].text.length > spare + (must ? 600 : 0)) continue;
        spare -= B[at].text.length;
        lines_.set(at, line(B[at]));
      }
      bound.set(at, how);
      if (used.length > 1) attached.push([at, r.i]);
    }
  }
  const f = {}; opinion(f, second, B, lines_); const heard = joined(ix, second, lines_); const first = used[0], here = bags[0] || near, rare = K ? Math.max(...T.map(t => t.idf)) : 1, lost = T.filter((t, k) => near[k] < .5), text = [...lines_.values()].join('\n'), low = q.trim().toLowerCase(), part = v => T.reduce((a, t, k) => a + t.idf * v[k], 0) / total;
  const typed = got.thing && used.some(r => r.f[got.thing]); const read = list.filter(r => r.ce !== undefined).map(r => r.ce).sort((a, b) => b - a); if (read.length) Object.assign(f, { ceTop: (first?.ce ?? read.at(-1)) / 10, ceMax: read[0] / 10, ceGap: (read[0] - (read[1] ?? read[0])) / 10, ceMean: read.slice(0, 3).reduce((a, b) => a + b, 0) / 30 });
  Object.assign(f, { one: 1, typed: typed ? 1 : 0, typeGone: got.thing && !typed ? 1 : 0, top: (first?.score ?? 0) / 5, mass: sum, margin: Math.min(3, (first?.score ?? 0) - (list[1]?.score ?? 0)) / 3, cover: part(near), exact: part(near.map(x => x >= .75 ? 1 : 0)), single: part(here), same: first ? first.f.own : 0, gap: lost.length ? Math.max(...lost.map(t => t.idf)) / rare : 0, lost: K ? lost.length / K : 1, lostName: lost.some(t => t.id || t.name) ? 1 : 0, kind: kind ? 1 : 0, kindOk: kind && first && KINDS[kind](first.s.text) ? 1 : 0, kindGone: kind && !gives(kind, text) ? 1 : 0, polar: /^\W*(?:is|are|was|were|do|does|did|can|could|may|must|should|will|would|has|have|je|jsou|má|mohu|můžu|lze|ist|sind|kann|darf|est-ce|peut-on|faut-il|es|hay)(?!\p{L})/iu.test(low) ? 1 : 0, open: /^\W*(?:why|how do|how can|how should|proč|jak|warum|wie kann|pourquoi|comment|por qué|cómo)(?!\p{L})/iu.test(low) ? 1 : 0, size: Math.log10(1 + ix.N) / 3, terms: Math.min(1, K / 6), head: first?.f.head || 0, label: first?.f.label || 0, dense: Math.min(1, first?.f.dense || 0), few: K < 2 ? 1 : 0, named: first?.f.named || 0, weak: K ? near.reduce((a, x) => a + (x > 0 && x < .75), 0) / K : 0, pair: first?.f.pair || 0, gone: T.reduce((a, t) => a + (t.exact ? 0 : t.n ? .4 : 1) * t.idf, 0) / total, goneName: T.some(t => !t.n && (t.id || t.name)) ? 1 : 0, best2: list.slice(0, 5).reduce((a, r) => Math.max(a, r.cov), 0), used: used.length / 6, bytes: Math.min(1, text.length / 3000), agree: first ? agree(got, used) : 0, echo: Math.max(0, ...used.map(r => r.f.echo || 0)), flat: list.length ? -list.slice(0, 20).reduce((a, r) => a + (r.p > 0 ? r.p * Math.log(r.p) : 0), 0) / 3 : 1, kindNear: Math.max(0, ...used.map(r => r.f.kindNear || 0)), runner: list.find(r => !used.includes(r) && !lines_.has(r.i))?.p || 0 });
  return { ...got, q, lines: lines_, bound, attached, heard, used, f, near, lost, text };
}
// the same question with little, some and much shown. more is only shown when it makes the answer clearly likelier to be among it
// what is this much less likely than the first passage is no evidence, however much is asked for
const FAR = .004;
export const SIZES = [{ room: 700, most: 1 }, { room: 1500, most: 3, least: 3 }, { room: 2500, most: 5, least: 5 }, { room: 3800, most: 9, least: 9 }], WORTH = .02, SAME = .5;
export function settle(ix, q, { weights = WEIGHTS, local = null, verdict = local ? VERDICT_LOCAL : VERDICT, there = local ? THERE_LOCAL : THERE, sizes = SIZES, second, skip, kind } = {}) {
  const ranked = rank(ix, q, { weights, local, ...(skip !== undefined ? { skip } : {}), ...(kind !== undefined ? { kind } : {}) }); let best = null, last = null;
  for (const o of sizes) { const g = gather(ix, q, { ...o, ranked, second }); if (last && g.used.length === last.used.length) continue; g.p = believe(g.f, verdict); g.worth = g.p - WORTH * g.text.length / 1000; if (!best || g.worth > best.worth) best = g; if (!last && g.used.length === 1 && g.f.oldSame && g.p >= SAME) { g.same = true; best = g; last = g; break; } last = g; }
  // whether the page says anything to it at all is judged with the most in sight, whatever is shown in the end
  // a local model tells a near miss from an answer well and a far answer from none badly, so it is not believed alone that there is none
  best.here = local ? Math.max(believe(last.f, there), believe(last.f, THERE)) : believe(last.f, there); best.wide = last; return best;
}
// how likely the passages hold the answer, and with THERE how likely the page has one at all
export const believe = (f, w = VERDICT) => { let a = 0; for (const k in w) a += w[k] * (f[k] || 0); return 1 / (1 + Math.exp(-a)); };
