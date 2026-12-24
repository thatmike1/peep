// --why: what the answer was chosen from. which passage was taken and what it leaves open, which ones came close and what they do not
// say, and how many hidden ones hold words of the question. places and reasons only: no scores, and never the words of a hidden one
const cap = s => s.length > 60 ? s.slice(0, 57) + '…' : s, over = b => b.path.at(-1) || '';
export function whys(B, found, all) {
  return found.map(f => {
    const evs = f.ev && f.state !== 'none' ? [f.ev, ...(f.ev.also || [])] : [], used = new Set(evs.flatMap(e => [...e.lines.keys()])), open = e => [...(e.gaps || []).length ? [`does not mention ${e.gaps.join(', ')}`] : [], ...(e.doubts || [])], at = (e, why) => ({ at: e.at, id: B[e.at].id, under: cap(over(B[e.at])), why });
    const taken = evs.map(e => at(e, B[e.at].hidden ? [`hidden on the page (${B[e.at].hidden})`] : e === f.ev && (f.gaps?.length || f.doubts?.length) ? open(f) : open(e).length || f.state === 'full' ? open(e) : ['does not answer all of the question'])), hit = b => (f.part.match?.(b.text) || []).filter((x, k) => x >= .7 && !f.part.terms[k].soft).length, seen = new Set();
    const passed = (f.part.tried || []).filter(e => !used.has(e.at) && !B[e.at].hidden && B[e.at].kind !== 'h' && hit(B[e.at])).sort((a, b) => b.score - a.score).filter(e => !seen.has(e.at) && seen.add(e.at)).slice(0, 3).map(e => at(e, open(e).length ? open(e) : e.state === 'full' ? ['would do as well, and matches less closely'] : ['holds only some of the words']));
    if (!taken.length) for (const i of [...new Set(f.near || [])].slice(0, 3 - passed.length)) if (!passed.some(x => x.at === i) && !B[i].hidden) { const h = f.part.match?.(B[i].text) || [], gone = f.part.terms.filter((t, k) => !t.soft && !t.light && !t.byKind && !((h[k] || 0) >= .55)).map(t => t.word); passed.push(at({ at: i }, [gone.length ? `does not mention ${gone.join(', ')}` : 'holds only some of the words'])); }
    const count = {}; const shown = new Set([...used].map(i => B[i].id)); for (const b of all) if (b.hidden && !shown.has(b.id) && b.kind !== 'h' && hit(b)) count[b.hidden] = (count[b.hidden] || 0) + 1;
    return { part: f.part.text, state: f.state, taken, passed, hidden: Object.entries(count).map(([why, n]) => ({ n, why })) }; });
}
export const outsideSheets = html => (html.replace(/<!--[^]*?-->/g, ' ').match(/<link\b[^>]*>/gi) || []).filter(t => /\srel\s*=\s*["']?[^"'>]*\bstylesheet\b/i.test(t) && !/\smedia\s*=\s*["']?print\b/i.test(t)).length;
// id is null where a copy leaves none
export function told(L, id, sheets) {
  const out = []; for (const w of L) { if (L.length > 1) out.push(`[why: ${w.part}]`); const say = (word, x) => out.push(`[${word}${id(x.id) ? ' ' + id(x.id) : ''}${x.under ? ` under “${x.under}”` : ''}: ${x.why.length ? x.why.join('; ') : 'all that was asked for is in it'}]`);
    if (!w.taken.length) out.push('[taken: none]'); for (const x of w.taken) say('taken', x); for (const x of w.passed) say('passed over', x);
    for (const h of w.hidden) out.push(`[left out: ${h.n} hidden passage${h.n > 1 ? 's' : ''} with words of the question, ${h.why}]`); }
  if (sheets) out.push(`[not read: ${sheets} style sheet${sheets > 1 ? 's' : ''} outside the page, so what ${sheets > 1 ? 'they hide' : 'it hides'} is not known]`); return out.join('\n');
}
