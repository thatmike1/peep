// what changes a price or comes on top of it, wherever the page says so, and a price by a time that it never names. every page is made up
import { describe, expect, test } from 'bun:test';
import { fromHtml } from '../src/page.js';
import { answer } from '../src/reply.js';

const page = (title, body, lang = 'en') => { const d = fromHtml(`<!doctype html><html lang="${lang}"><head><title>${title}</title></head><body><main><h1>${title}</h1>${body}</main></body></html>`, { url: 'https://example.org/x' }); d.blocks.forEach((b, i) => { b.id = i; }); d.page = [...d.blocks]; d.data = []; d.media ||= []; d.size = 2000; return d; };
const p = (...t) => t.map(x => `<p>${x}</p>`).join(''), h = (t, n = 2) => `<h${n}>${t}</h${n}>`;
const table = (head, ...rows) => `<table><tr>${head.map(x => `<th>${x}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</table>`;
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
describe('a price by a time that the page never names', () => {
  const ask = (body, q, lang) => answer(page('Rowing school', body, lang), q);
  test('is given with a warning, also where the price has no time at all', () => { for (const [body, q, has, lang] of [[p('The evening course costs 80 crowns.'), 'How much does the evening course cost per week?', '80 crowns'], [h('Fees') + p('The evening course costs 80 crowns.', walk(60)), 'How much does the evening course cost per week?', '80 crowns'], [p('Večerní kurz stojí 800 Kč.'), 'Kolik stojí večerní kurz za týden?', '800 Kč', 'cs']]) { const r = ask(body, q, lang); expect([r.exit, r.text.includes(has), /\[(?:UNCERTAIN|PARTIAL)[:\s]/.test(r.text)], r.text).toEqual([3, true, true]); } });
  test('is sure where it is there, in the line or over it, and where nobody asked for one', () => { for (const [body, q] of [[p('The evening course costs 80 crowns a week.'), 'How much does the evening course cost per week?'], [h('Weekly prices') + p('The evening course costs 80 crowns.'), 'How much does the evening course cost per week?'], [p('The evening course costs 80 crowns.'), 'How much does the evening course cost?']]) { const r = ask(body, q); expect([r.exit, r.text.includes('80 crowns')], r.text).toEqual([0, true]); } });
});
describe('what stands under a heading of its own', () => {
  test('is not put in doubt where the line says whose it is', () => {
    const r = answer(page('Name prices', h('Prices') + table(['Ending', 'First year'], ['.reed', '11 euros'], ['.moss', '78 euros']) + h('Renewals') + p('A .moss name renews at 95 euros a year.')), 'How much is a .moss name?'); expect(r.exit).toBe(0); for (const x of ['78 euros', '95 euros']) expect(r.text).toContain(x); expect(r.text).not.toContain('may be said of that alone');
    const s = answer(page('Plans', h('Harbour') + p('Harbour costs 29 euros a month.') + h('Small print') + p('All plans: the price is 5 euros higher in the first month.')), 'How much does Harbour cost?'); expect(s.exit).toBe(0); for (const x of ['29 euros', '5 euros higher']) expect(s.text).toContain(x); expect(s.text).not.toContain('may be said of that alone');
  });
});
