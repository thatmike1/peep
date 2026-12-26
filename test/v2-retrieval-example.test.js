// "how do i use it" is answered by what it does, and best with one piece of code that does it. the example comes with the line beside it that names the thing, and no
// other example does. the page is made up
import { describe, expect, test } from 'bun:test';
import { fromHtml } from '../src/page.js';
import { answer } from '../src/reply.js';

const page = (title, body) => { const d = fromHtml(`<!doctype html><html lang="en"><head><title>${title}</title></head><body><main><h1>${title}</h1>${body}</main></body></html>`, { url: 'https://example.org/x' }); d.blocks.forEach((b, i) => { b.id = i; }); d.page = [...d.blocks]; d.data = []; d.media ||= []; d.size = 2000; return d; };
const p = (...t) => t.map(x => `<p>${x}</p>`).join(''), h = (t, n = 2) => `<h${n}>${t}</h${n}>`, code = t => `<pre>${t.replace(/</g, '&lt;')}</pre>`, FILL = Array.from({ length: 45 }, (_, i) => p(`Shelf ${i + 1} holds bowls that dried for ${i + 2} days.`)).join('');
const TOLD = 'Threshold rules (over, under) give either 0 or 1, so other rules can take them.', HOT = 'shelf1 > 900 ? 1 : 0', SAYS = 'For every shelf that is over 900 the threshold rule gives 1, and 0 for the others.', FADE = 'fade(shelf1, 20)';
const BODY = more => h('Rules of the timer') + p('The timer opens from the Fire menu.', TOLD) + more + h('Shelves') + FILL, SAMPLES = h('Samples', 3) + code(FADE) + p('The fade rule cools a shelf slowly.') + code(HOT) + p(SAYS), Q = 'How do I use threshold rules in the timer?';

describe('an example', () => {
  test('comes with a sure answer to how a thing is used, with the line that explains it, and both are part of that answer', () => {
    const r = answer(page('Kiln handbook', BODY(SAMPLES)), Q), L = r.units[0].passages.flatMap(x => x.lines); expect(r.exit).toBe(0); for (const x of [TOLD, HOT, SAYS]) expect(r.text).toContain(x); expect(r.text).not.toContain(FADE); expect(r.text.indexOf(HOT)).toBeLessThan(r.text.indexOf(SAYS)); expect(L.filter(l => l.text === HOT || l.text === SAYS).map(l => l.role)).toEqual(['answer', 'answer']); expect(L.find(l => l.text === TOLD)?.role).toBe('answer');
  });
  test('is not brought where the one on the page is for something else', () => { const r = answer(page('Kiln handbook', BODY(h('Samples', 3) + code(FADE) + p('The fade rule cools a shelf slowly.'))), Q); expect(r.text).toContain(TOLD); expect(r.text).not.toContain(FADE); });
  test('is not brought to a question that asks for something else', () => { const r = answer(page('Kiln handbook', BODY(SAMPLES)), 'Which menu opens the timer?'); expect(r.exit).toBe(0); expect(r.text).toContain('Fire menu'); expect(r.text).not.toContain(HOT); });
});
