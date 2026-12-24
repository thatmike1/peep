// what a page says without the words of the question in it. from 08:00 to 12:00 it is owen, so at 09:30 it is owen too. only the
// people on this list may come in, so who is not on it may not. both follow from what stands there, and nothing else does: a list
// that does not call itself the only one shuts nobody out
import { sentences, WORD } from './lex.js';
import { daysOf } from './frame.js';

const T = String.raw`(?:\d{1,2}[:.]\d\d(?:\s?[ap]\.?m\.?)?|\d{1,2}\s?[ap]\.?m\.?|noon|midnight|poledne|půlnoc\p{L}*)`, SPAN = new RegExp(`(?<![\\d.:])(${T})\\s*(?:[-–—]|to|till|until|and|do|až|a)\\s*(${T})(?![\\d:])`, 'giu'), POINT = new RegExp(`(?<!\\p{L})(?:at|v|ve)\\s+(${T})(?![\\d:])`, 'iu');
const clock = s => { if (/^(?:noon|poledne)/i.test(s)) return 720; if (/^(?:midnight|půlnoc)/i.test(s)) return 0; const m = /(\d{1,2})(?:[:.](\d\d))?\s?([ap])?/i.exec(s); let h = +m[1] % 24; if (m[3]) h = h % 12 + (/p/i.test(m[3]) ? 12 : 0); return h * 60 + +(m[2] || 0); };
const span = m => { const a = clock(m[1]), z = clock(m[2]); return [a, z <= a ? z + 1440 : z]; }, inside = ([a, z], [b, y]) => a >= b && z <= y || a + 1440 >= b && z + 1440 <= y, meets = ([a, z], [b, y]) => a < y && z > b;
const SHUT = /(?<!\p{L})(?:only|solely|exclusively|nobody (?:but|except|other than)|no one (?:but|except|other than)|none (?:but|except)|no other|limited to|restricted to|pouze|jen|výhradně|nikdo (?:kromě|jiný než))(?!\p{L})/iu, THOSE = /(?<!\p{L})(?:following|below|these|those|listed|named|následující\p{L}*|t(?:ito|yto)|uveden\p{L}*)(?!\p{L})/iu, YESNO = /^\W*(?:can|may|could|is|are|does|do|did|will|was|were|has|have|must|should|může|smí|je|má)\s+(?:the\s+|a\s+|an\s+)?/iu;
const need = (part, but) => part.terms.map((t, k) => k).filter(k => { const t = part.terms[k]; return !t.soft && !t.light && !but(t); });
export function covered(ix, part) {
  const { B } = ix, q = part.text, seen = i => !B[i].hidden && !B[i].data && B[i].kind !== 'h' && !(B[i].kind === 'pre' && !B[i].prose), over = i => [B[i].label || '', ...B[i].path].join('\n');
  // hours: the asked time lies in a span the page gives for the same thing on the same days
  const asked = [...q.matchAll(SPAN)][0], point = !asked && POINT.exec(q), at = asked ? span(asked) : point ? [clock(point[1]), clock(point[1])] : null;
  if (at) {
    const said = asked ? asked[0] : point[0], K = need(part, t => /^\d/.test(t.word) && said.includes(t.word) || /^(?:am|pm|noon|midnight|betw|from|time|hour)/i.test(t.key) || daysOf(t.word)), days = daysOf(q), hits = [];
    if (K.length) B.forEach((b, i) => { if (!seen(i) || b.head) return; const near = b.cells ? b.text + '\n' + B.filter(x => x.table === b.table && x.head).map(x => x.text).join('\n') : b.text; for (const s of b.cells ? [near] : sentences(b.text)) { const spans = [...s.matchAll(SPAN)].map(span); if (!spans.some(x => meets(at, x) || inside(at, x))) continue; const m = part.match([s, over(i), ix.title].join('\n')), own = part.match(s), d = daysOf(s) || daysOf(over(i)); if (!K.every(k => m[k] >= .55) || !K.some(k => own[k] >= .55) || days && d && ![...days].every(x => d.has(x))) continue; hits.push({ i, whole: spans.some(x => inside(at, x)), unsaid: !!days && !d }); } });
    const all = hits.filter(h => h.whole), best = all.length ? all : hits; if (best.length && best.length < 4) return { at: best[0].i, show: [...new Set(best.map(h => h.i))], ...(!all.length ? { doubt: `no one span of hours on the page covers “${said.trim()}”` } : best.length > 1 ? { doubt: 'more than one line gives hours for that time' } : best[0].unsaid ? { doubt: 'it does not say on which days' } : {}) };
  }
  // the only ones: who is asked about has to be the one word the page lacks
  if (!YESNO.test(q)) return null; const from = YESNO.exec(q)[0].length, name = part.gone.map(t => t.word);
  const who = /^(?:\p{Lu}[\p{L}\p{N}.'’-]*)(?:\s+\p{Lu}[\p{L}\p{N}.'’-]*)*/u.exec(q.slice(from))?.[0] || name.join(' '); if (!who || !q.startsWith(who, from) || name.some(w => !who.includes(w))) return null; const K = need(part, t => who.includes(t.word)); if (!K.length) return null;
  for (let i = 0; i < B.length; i++) { if (!seen(i) || B[i].cells || B[i].text.length > 400) continue; const s = sentences(B[i].text).find(s => SHUT.test(s) && THOSE.test(s)); if (!s) continue; const m = part.match([s, over(i), ix.title].join('\n')), own = part.match(s); if (!K.every(k => m[k] >= .55) || !K.some(k => own[k] >= .55)) continue;
    const run = []; for (let j = i + 1; B[j] && B[j].under === B[i].under && (B[j].list || B[j].cells) && (!run.length || (B[j].list || B[j].table) === (B[i + 1].list || B[i + 1].table)); j++) run.push(j); if (!run.length || run.length > 200) continue;
    const list = run.map(j => B[j].text).join('\n').toLowerCase(), like = (who.match(WORD) || []).some(w => w.length > 1 && new RegExp(`(?<!\\p{L})${w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '\\$&')}(?!\\p{L})`, 'u').test(list)), named = /^\p{Lu}/u.test(who);
    return { at: i, show: [i, ...run], all: [i, ...run], ...(like ? { doubt: `the list has a name like “${who}”` } : named ? { says: `“${who}” is not on this list, which the page calls the only one` } : { doubt: `“${who}” is not on this list by that word, and the page calls it the only one` }) }; }
  return null;
}
