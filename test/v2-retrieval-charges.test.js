// what changes a price or comes on top of it, wherever the page says so. every page is made up
import { describe, expect, test } from 'bun:test';
import { fromHtml } from '../src/page.js';
import { answer } from '../src/reply.js';

const page = (title, body, lang = 'en') => { const d = fromHtml(`<!doctype html><html lang="${lang}"><head><title>${title}</title></head><body><main><h1>${title}</h1>${body}</main></body></html>`, { url: 'https://example.org/x' }); d.blocks.forEach((b, i) => { b.id = i; }); d.page = [...d.blocks]; d.data = []; d.media ||= []; d.size = 2000; return d; };
const p = (...t) => t.map(x => `<p>${x}</p>`).join(''), h = (t, n = 2) => `<h${n}>${t}</h${n}>`;
const roles = (r, role) => (r.units || []).flatMap(u => u.passages.flatMap(g => g.lines)).filter(l => l.role === role).map(l => l.text);
const walk = n => Array.from({ length: n }, (_, i) => `Path ${i + 1} runs past the boat house and along the pond to the old oak.`).join(' ');

describe('what everybody has to pay on top, at the end of a long paragraph', () => {
  const PRICES = p('A cabin costs 90 euros a night.', 'A tent pitch costs 20 euros a night.'), CABIN = 'How much does a cabin cost?', TENT = 'How much does a tent pitch cost?';
  const ask = (body, q) => answer(page('Lake camp', h('Prices') + body), q);
  test('comes with a price that is sure, as the one sentence that it is, marked as a cut', () => {
    for (const fee of ['Every guest also pays a compulsory 3 euro lake fee.', 'There is a mandatory lake fee of 3 euros per person.', 'All guests also pay 3 euros for the lake.', 'A compulsory lake fee of 3 euros is added.']) for (const put of [t => p(t), t => h('Good to know') + p(t)]) for (const [q, has] of [[CABIN, '90 euros'], [TENT, '20 euros']]) {
      const r = ask(PRICES + put(`${walk(40)} ${fee}`), q); expect([r.exit, r.text.includes(has), r.text.includes('… ' + fee), r.text.includes('Path 9 ')], `${fee}\n${r.text}`).toEqual([0, true, true, false]); expect(roles(r, 'qualified')).toEqual(['… ' + fee]);
    }
  });
  test('also where the price stands in that very paragraph', () => { for (const n of [4, 40]) { const r = ask(p(`${walk(n)} A cabin costs 90 euros a night. ${walk(n)} Every guest also pays a compulsory 3 euro lake fee. ${walk(n)}`), CABIN); expect(r.exit).toBe(0); expect(r.text).toContain('A cabin costs 90 euros a night.'); expect(r.text).toContain('… Every guest also pays a compulsory 3 euro lake fee. …'); expect(r.text.length).toBeLessThan(500); } });
  test('and not what others pay, what is handed back, what nobody has to take, or a fine', () => {
    for (const [line, q] of [['A compulsory cleaning fee of 35 euros is added for each cabin.', TENT], ['Each cabin also pays a compulsory cleaning fee of 35 euros.', TENT], ['Boat drivers pay a compulsory 12 euro licence fee.', CABIN], ['The compulsory deposit of 50 euros is given back.', CABIN], ['A mandatory fine of 50 euros is charged for smoking.', CABIN], ['Insurance is not compulsory and costs 5 euros.', CABIN]]) { const r = ask(PRICES + p(`${walk(40)} ${line}`), q); expect([r.exit, r.text.includes(line)], line).toEqual([0, false]); }
    expect(ask(PRICES + p(`${walk(40)} Each cabin also pays a compulsory cleaning fee of 35 euros.`), CABIN).text).toContain('cleaning fee of 35 euros');
  });
});
