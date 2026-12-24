// what a page keeps out of sight with the newer parts of CSS, and what it does not. each hidden line has a visible twin
import { expect, test } from 'bun:test';
import { fromHtml } from '../src/page.js';
const lines = (css, cls = 'x', extra = '') => fromHtml(`<!doctype html><title>T</title><style>${css}</style><main><h1>T</h1><p class="${cls}">The old boat costs 41 euros.</p><p>The new boat costs 12 euros.</p>${extra}</main>`).blocks, hidden = (css, cls) => !!lines(css, cls).find(b => /old boat/.test(b.text))?.hidden;
test('layers count in the order of their names, and what is in none counts more', () => {
  expect([hidden('@layer a,b;@layer b{.x{display:none}}@layer a{.x{display:block}}'), hidden('@layer a,b;@layer a{.x{display:none}}@layer b{.x{display:block}}'), hidden('.x{display:none}@layer a{.x{display:block}}'), hidden('@layer a{.x{display:none}}.x{display:block}')]).toEqual([true, false, true, false]);
  expect([hidden('@layer a,b;@layer a{.x{display:none!important}}@layer b{.x{display:block!important}}'), hidden('@layer a.b,a;@layer a{.x{display:none}}@layer a.b{.x{display:block}}')]).toEqual([true, true]);
});
test('a variable, its fallback, one that is inherited and one that needs itself', () => {
  expect([hidden(':root{--s:none}.x{display:var(--s)}'), hidden('.x{display:var(--gone,none)}'), hidden('.x{--s:none;--s:block;display:var(--s)}'), hidden('.x{--a:var(--b);--b:var(--a);display:var(--a)}'), hidden('main{--s:none}.x{display:var(--s,block)}')]).toEqual([true, true, false, false, true]);
});
test('a condition on what a browser can do, known and unknown', () => { expect([hidden('@supports (display:grid){.x{display:none}}'), hidden('@supports not (display:grid){.x{display:none}}'), hidden('@supports (font-tech(color-COLRv1)){.x{display:none}}')]).toEqual([true, false, true]); });
test('aria-hidden is still on the screen, display none is not', () => { const B = lines('.y{display:none}', 'x', '<p aria-hidden="true">Bay 7 is free.</p><p class="y">Bay 8 is free.</p>'); expect([!!B.find(b => /Bay 7/.test(b.text)).hidden, !!B.find(b => /Bay 8/.test(b.text)).hidden]).toEqual([false, true]); });
test('a note for browsers without scripts is left out, a price in it is not', () => { const B = lines('', 'x', '<noscript><p>Please enable JavaScript in your browser.</p><p>The boat to Tau costs 71 euros in this browser.</p></noscript>'); expect([B.some(b => /71 euros/.test(b.text)), B.some(b => /enable JavaScript/.test(b.text))]).toEqual([true, false]); });
