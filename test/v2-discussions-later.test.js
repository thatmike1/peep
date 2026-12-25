// what a person wrote later, in the answer itself. needs the call of laterWords in src/reply.js
import { test, expect } from 'bun:test';
import { fromHtml } from '../src/page.js';
import { answer } from '../src/reply.js';

const own = (id, who, words, kids = '') => `<li class="comment" id="c${id}"><div class="meta"><a class="author" href="/user/${who}">${who}</a> <time>${id} May 2026, 10:00</time></div><p>${words}</p>${kids ? `<ul>${kids}</ul>` : ''}</li>`, page = body => `<!doctype html><html lang="en"><title>Tar or wax?</title><main><h1>Tar or wax?</h1>${body}</main></html>`;
const ask = (html, q, o) => { const doc = { data: [], ...fromHtml(html, { url: 'https://example.org/' }) }; doc.blocks.forEach((b, i) => { b.id ??= i; }); return answer(doc, q, o); };
const H = page(`<ul>${own(1, 'ona', 'Against. Tar ruins the pier.', own(2, 'bo', 'We could keep it off the pier.', own(3, 'ona', 'If it stays off the pier, I have no objection.')))}${own(4, 'dee', 'Lunch?', own(5, 'ona', 'The rolls cost 15% more.'))}</ul>`);
test('against, and an hour later no objection: both, each with its day', () => { const r = ask(H, 'Is ona against tar?'); expect(r.text).toContain('Against. Tar ruins the pier.'); expect(r.text).toMatch(/\[written by ona, 3 May 2026, 10:00, later, in reply to bo\]\nIf it stays off the pier, I have no objection\./); expect(r.text).not.toContain('15%'); expect(r.text).toContain('1 more by the same person'); expect(r.units[0].passages.at(-1).lines[0].role).toBe('qualified'); });
test('with no room for it, it is told and not printed', () => { const r = ask(H, 'Is ona against tar?', { max: 60 }); expect(r.text).not.toContain('no objection'); expect(r.text).toContain('2 more by the same person'); });
test('a quotation between two names tells both', () => { const r = ask(page('<p>Tam Rowe, sales</p><blockquote>Ida is the reason I joined.</blockquote><p>Noor Bakke, engineer</p><h2>Contact</h2><p>Write to the front desk on weekdays.</p>'), 'Who said Ida is the reason they joined?'); expect(r.exit).toBe(3); expect(r.text).toContain('[written by Tam Rowe or Noor Bakke, which the page does not settle]'); });
