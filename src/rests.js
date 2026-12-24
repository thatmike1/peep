// "does it run on top of that", and the page says that it is not based on it. what one thing rests on is told in many words that say much
// the same, so where the page tells it of the same two things in another way, that is the passage to look at. it is never the whole
// answer: a fork is not a plugin, and the page has not used the word of the question
import { sentences, stem, WORD } from './lex.js';

const REST = [['based on', 'based (?:up)?on|based off(?: of)?|basis (?:of|for)'], ['built on', 'built (?:up)?on(?: top of)?|built (?:with|from|around)|builds? on(?: top of)?'], ['run on top of', '(?:runs?|running|sits?|works?) on top of|on top of|layer (?:on|over)'], ['fork of', 'forks?(?:ed)? (?:of|from)'], ['derived from', 'deriv(?:ed|es|ative) (?:from|of)|descend(?:s|ed|ant)? (?:from|of)'], ['powered by', 'powered by|driven by|underpinned by'], ['wrapper around', 'wrapp?(?:er|s|ed) (?:around|for|over)|skin (?:over|for|of)|clone of|version of|flavou?r of|distribution of|extension of'], ['postaven na', 'postaven\\p{L}* na|založen\\p{L}* na|vycház\\p{L}* z|odvozen\\p{L}* (?:z|od)|běží na']];
const find = s => REST.flatMap(([name, re]) => { const m = new RegExp(`(?<!\\p{L})(?:${re})(?!\\p{L})`, 'iu').exec(s); return m ? [{ name, said: m[0], at: m.index, end: m.index + m[0].length }] : []; }).sort((a, b) => b.said.length - a.said.length)[0];
// { at: [blocks], words: [keys of the question's own way to say it], says }
export function rests(ix, part) {
  if (part.kind && part.strict || part.side) return null; const q = find(part.text); if (!q) return null; const object = (part.text.slice(q.end).match(WORD) || []).slice(0, 3).map(stem).filter(k => part.terms.some(t => t.key === k && !t.soft && !t.light)), whom = (part.text.slice(0, q.at).match(WORD) || []).map(stem).filter(k => part.terms.some(t => t.key === k && !t.soft && !t.light));
  const open = /^\W*(?:what|which|co|jak)/iu.test(part.text); if (!object.length && !open || object.length && !object.some(k => ix.B.some(b => ix.wordSet(b.text).has(k)))) return null;
  const at = [], said = new Set(); ix.B.forEach((b, i) => { if (b.hidden || b.data || b.edge || b.kind === 'h' || b.asks) return; for (const s of sentences(b.text)) { const m = find(s); if (!m || m.name === q.name) continue; const set = ix.wordSet(s), near = ix.wordSet([b.path.join('\n'), b.label || '', ix.title].join('\n')); if (!object.every(k => set.has(k)) || !whom.every(k => set.has(k) || near.has(k))) continue; at.push(i); said.add(m.said); break; } });
  return at.length ? { at: at.slice(0, 4), words: (q.said.match(WORD) || []).map(stem), says: `the page says “${[...said][0]}”, not “${q.said}”` } : null;
}
