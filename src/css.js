// what a page's own <style> hides. only what can be told from the source is told: the screen is not print, nothing is pointed at or
// focused, a box is ticked when its tag says so. a rule under a condition nobody can check here, like a width, never hides anything by
// itself, and what such a rule shows is said to show on some screens only. outside style sheets are not read
import { attrs } from './page.js';
import { elements, selector, leads, weight } from './select.js';

const NEVER = /^(?:keyframes|-[a-z]+-keyframes|font-face|page|property|counter-style|starting-style|scope|font-feature-values|namespace|charset|import|view-transition|position-try)$/i, WANTED = ['display', 'visibility', 'opacity'];
// "@supports (display: grid)": what every browser of these years knows holds, and its opposite does not. anything else depends
const KNOWN = /^\(\s*(?:display\s*:\s*(?:(?:inline-)?(?:grid|flex|block)|flow-root|contents|none)|position\s*:\s*sticky|(?:row-|column-)?gap\s*:[^()]+|opacity\s*:[^()]+|(?:object-fit|aspect-ratio|transform|transition|animation|filter|color|width|height)\s*:[^()]+|--[\w-]+\s*:[^()]*)\)$/i;
const backed = q => { const no = /^not\s*/i.exec(q.trim()), L = q.trim().slice(no?.[0].length || 0).split(no ? /$^/ : /\s+and\s+/i).map(x => KNOWN.test(x.trim())); return L.every(Boolean) ? !no : null; };
// true: this holds on a screen. false: it never does. null: it depends
export function onScreen(query) { const L = (query || '').split(',').map(q => q.trim().toLowerCase()).map(q => !q || /^(?:only\s+)?(?:all|screen)$/.test(q) || /^not\s+(?:print|speech|tty|handheld|projection|tv|embossed|braille|aural)$/.test(q) ? true : /^(?:only\s+)?(?:print|speech|tty|handheld|projection|tv|embossed|braille|aural)(?!\w)/.test(q) || /^not\s+(?:all|screen)$/.test(q) ? false : null); return L.includes(true) ? true : L.includes(null) ? null : false; }
// the rules in order, each with its selector, what it sets, whether it is under a condition and whether it is in a layer
function rulesIn(css, out, { maybe = false, layer = false, up = '', home = null } = {}, deep = 0) {
  let i = 0, head = '', own = ''; const n = css.length; if (deep > 12) return;
  for (; i < n; i++) { const c = css[i];
    if (c === '\\') { head += c + (css[++i] || ''); continue; } if (c === '"' || c === "'") { const s = i; while (++i < n && css[i] !== c) if (css[i] === '\\') i++; head += css.slice(s, i + 1); continue; } if (c === ';') { if (up) own += head + ';'; head = ''; continue; } if (c === '}') { head = ''; continue; } if (c !== '{') { head += c; continue; }
    let k = 1, j = i + 1; for (; j < n && k; j++) { const d = css[j]; if (d === '\\') j++; else if (d === '"' || d === "'") { while (++j < n && css[j] !== d) if (css[j] === '\\') j++; } else if (d === '{') k++; else if (d === '}') k--; } const body = css.slice(i + 1, k ? j : j - 1), name = head.trim(); head = ''; i = j - 1; if (out.length > 20000) return;
    if (name[0] === '@') { const [, kind, rest] = /^@([\w-]+)\s*([^]*)$/.exec(name) || []; if (!kind || NEVER.test(kind)) continue; const seen = /^media$/i.test(kind) ? onScreen(rest) : /^layer$/i.test(kind) ? true : /^supports$/i.test(kind) ? backed(rest) : null; if (seen === false) continue; rulesIn(body, out, { maybe: maybe || seen === null, layer: layer || /^layer$/i.test(kind), up, home }, deep + 1); continue; }
    if (!name) continue; const full = !up ? name : /&/.test(name) ? name.replace(/&/g, `:is(${up})`) : parts(name).map(s => `:is(${up}) ${s}`).join(','); rulesIn(body, out, { maybe, layer, up: full, home }, deep + 1); }
  own += head; if (!up || !own) return; const set = {}; for (const name of WANTED) { const v = [...own.matchAll(new RegExp('(?:^|;)\\s*' + name + '\\s*:\\s*([\\w.%-]+)(\\s*!\\s*important)?', 'gi'))].at(-1); if (v) set[name] = { v: v[1].toLowerCase(), hard: !!v[2] }; } if (MOVES.test(own)) set.moves = { v: 'yes' }; if (!Object.keys(set).length) return;
  for (const s of parts(up)) { const steps = selector(s, true)?.[0]; if (steps) out.push({ steps, set, maybe, layer, home, rank: weight(steps), n: out.length }); } }
function parts(s) { const out = ['']; let deep = 0, q = ''; for (const c of s) { if (q) { if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if (/[([]/.test(c)) deep++; else if (/[)\]]/.test(c)) deep--; if (c === ',' && !deep && !q) out.push(''); else out[out.length - 1] += c; } return out.map(x => x.trim()).filter(Boolean); }
// what fades in is there for whoever looks at it. what has no colour at all, and nothing that would change it, is not
const MOVES = /(?:^|;)\s*(?:-webkit-)?(?:transition|animation)(?:-name|-property|-duration)?\s*:\s*(?!none)/i, clear = v => /^(?:0+(?:\.0*)?|\.0+)%?$/.test(v || '');
const shuts = r => r.set.display?.v === 'none' || clear(r.set.opacity?.v) || /^(?:hidden|collapse)$/.test(r.set.visibility?.v || '');
export function sheetOf(html) {
  if (!/<style\b/i.test(html) || !/display\s*:\s*none|visibility\s*:\s*(?:hidden|collapse)|opacity\s*:\s*[0.]/i.test(html)) return null;
  const all = elements(html), root = e => { for (let u = e.up; u; u = u.up) if (u.tag === 'template') return u; return null; }, rules = [];
  let room = 2e6; for (const e of all) { if (e.tag !== 'style' || e.a.type && !/^text\/css$/i.test(e.a.type)) continue; const seen = onScreen(e.a.media); if (seen === false) continue; const css = html.slice(e.start, e.inside); if ((room -= css.length) < 0) break; rulesIn(css.replace(/\/\*[^]*?(?:\*\/|$)/g, ' ').replace(/<!--|-->/g, ' '), rules, { maybe: seen === null, home: root(e) }); }
  if (!rules.some(shuts)) return null;
  // a rule is looked up by what its last step names, so that most of them are never tried on an element
  const by = L => { const m = new Map(); for (const r of L) { const s = r.steps.at(-1), t = s.tests, key = (t.find(x => x[0] === 'id' && x[1] === '=') ? '#' + t.find(x => x[0] === 'id')[2] : t.find(x => x[0] === 'class' && x[1] === '~=') ? '.' + t.find(x => x[0] === 'class')[2] : s.tag || '*'); if (m.has(key)) m.get(key).push(r); else m.set(key, [r]); } return m; }, close = by(rules.filter(shuts)), every = by(rules);
  const of = (map, e) => { const out = []; for (const k of ['*', e.tag, ...(e.a.id ? ['#' + e.a.id] : []), ...new Set((e.a.class || '').split(/\s+/).filter(Boolean).map(c => '.' + c))]) for (const r of map.get(k) || []) if (r.home === root(e) && leads(e, r.steps, r.steps.length - 1)) out.push(r); return out; };
  const spot = new Map(all.map(e => [e.at, e])), won = new Map();
  // what the rules come to for the element whose tag begins here
  const set = e => { if (won.has(e)) return won.get(e); const L = of(every, e), out = {};
    for (const name of WANTED) { const own = L.filter(r => r.set[name]), best = own.filter(r => !r.maybe).sort((a, b) => a.set[name].hard - b.set[name].hard || (a.set[name].hard ? b.layer - a.layer : a.layer - b.layer) * -1 || a.rank - b.rank || a.n - b.n).at(-1); if (best) out[name] = { ...best.set[name], ...(own.some(r => r.maybe && !shuts(r)) ? { some: true } : {}) }; } if (L.some(r => r.set.moves)) out.moves = true; won.set(e, out); return out; };
  return { all, at(pos) { const e = spot.get(pos); return e && of(close, e).length ? set(e) : null; }, set: pos => spot.has(pos) ? set(spot.get(pos)) : null };
}
// why nobody sees an element until something is done about it. a closed <details> is not hidden: it shows what to click. html and
// body are left out, because pages blank themselves for the moment until their styles arrive
export function concealed(tag, text, sheet, at) {
  if (tag === 'template') return /\sshadowrootmode\b/i.test(text) ? '' : 'template'; const own = sheet?.at(at); if (tag !== 'dialog' && !own && !/hidden|display|popover|opacity/i.test(text) || tag === 'html' || tag === 'body') return '';
  const a = attrs(text); if (tag === 'dialog') return 'open' in a ? '' : 'closed dialog'; if ('hidden' in a) return /^until-found$/i.test(a.hidden) ? 'until found' : 'hidden attribute'; if ('popover' in a) return 'closed popover';
  const last = name => { const m = [...(a.style || '').matchAll(new RegExp('(?:^|;)\\s*' + name + '\\s*:\\s*([\\w.%-]+)(\\s*!\\s*important)?', 'gi'))].at(-1); return m && { v: m[1].toLowerCase(), hard: !!m[2] }; }, said = name => { const mine = last(name), rule = own?.[name]; return mine && (mine.hard || !rule?.hard) ? mine : rule || {}; }, d = said('display'), v = said('visibility'), o = said('opacity');
  return d.v === 'none' ? d.some ? 'shown on some screens only' : 'display:none' : /^(?:hidden|collapse)$/.test(v.v || '') ? v.some ? 'shown on some screens only' : 'visibility:hidden' : clear(o.v) && !o.some && !own?.moves && !sheet?.set(at)?.moves && !MOVES.test(a.style || '') ? 'opacity:0' : '';
}
