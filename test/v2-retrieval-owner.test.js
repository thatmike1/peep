// a value that is given for sure is one of the very thing that was asked about, and what else the page says of that thing comes with it, wherever it stands. every page is made up
import { describe, expect, test } from 'bun:test';
import { fromHtml } from '../src/page.js';
import { answer } from '../src/reply.js';
import { foreign, notTheirs } from '../src/owner.js';
import { sameThing } from '../src/second.js';
import { headsOf, indexOf } from '../src/seek.js';

const page = (title, body) => { const d = fromHtml(`<!doctype html><html lang="en"><head><title>${title}</title></head><body><main><h1>${title}</h1>${body}</main></body></html>`, { url: 'https://example.org/x' }); d.blocks.forEach((b, i) => { b.id = i; }); d.page = [...d.blocks]; d.data = []; d.media ||= []; d.size = 2000; return d; };
const p = (...t) => t.map(x => `<p>${x}</p>`).join(''), h = t => `<h2>${t}</h2>`, list = (...t) => `<ul>${t.map(x => `<li>${x}</li>`).join('')}</ul>`, at = (d, t) => d.blocks.findIndex(b => b.text.startsWith(t)), last = r => r.text.split('\n').at(-1);

describe('whose value it is', () => {
  const JOBS = page('Copper bell repairs', h('Jobs') + list('Clock clean: 45 minutes, 18 euros', 'Clock mend: 27 euros', 'Bell tuning: 95 minutes, 52 euros'));
  test('a neighbour in the same list has no say', () => {
    const ix = indexOf(JOBS), clean = at(JOBS, 'Clock clean'), mend = at(JOBS, 'Clock mend'); expect(notTheirs(ix, 'How many minutes does a clock mend take?', [clean])).toBe('it could not be matched to “clock mend”'); expect(notTheirs(ix, 'How much is a clock mend?', [mend])).toBe('');
    expect(foreign(ix, 'How much is a clock mend?', clean)).toBe(true); expect(foreign(ix, 'How much is a clock mend?', mend)).toBe(false); expect(foreign(ix, 'How much is a repair?', clean)).toBe(false);
  });
  test('a page whose name is no heading has its things from the first heading on', () => {
    const bare = body => { const d = page('Boat yard', body); d.blocks = d.blocks.filter(b => b.kind !== 'h' || b.level > 1).map(b => ({ ...b, path: (b.path || []).slice(1) })); d.blocks.forEach((b, i) => { b.id = i; }); d.page = [...d.blocks]; return d; };
    const d = bare(h('Heron') + p('€31 / week') + list('12 berths') + h('Osprey') + p('€54 / week') + list('40 berths', '8 lamps') + h('Can I sublet my berth?') + p('Yes, for up to five weeks in a summer.')), ix = indexOf(d);
    expect(ix.B.some(b => b.kind === 'h' && b.level === 1)).toBe(false); expect(headsOf(ix, at(d, '€54'))).toEqual(['Osprey']);
    for (const [q, has, not] of [['How much does the Osprey cost?', '€54', '€31'], ['How many berths does the Heron have?', '12 berths', '40 berths'], ['How long can I sublet my berth?', 'five weeks', '€']]) { const r = answer(d, q, {}); expect([q, r.exit, r.text.includes(has), r.text.includes(not)], r.text).toEqual([q, 0, true, false]); }
  });
  test('each of two things asked at once has to be said of it', () => {
    const both = answer(JOBS, 'How long does the bell tuning take, and how much does it cost?', {}), one = answer(JOBS, 'How much is the clock mend, and how long does it take?', {}); expect(both.text).toContain('95 minutes, 52 euros'); expect(one.exit).toBe(3); expect(one.text).toContain('27 euros');
  });
  test('the subject of the whole page is no thing among others', () => {
    const d = page('Orla', h('Size') + p('Orla is 14 kilometres wide.') + h('Bodden') + p('Bodden is 3 kilometres wide.')), ix = indexOf(d); expect(notTheirs(ix, 'How wide is Orla?', [at(d, 'Bodden is')])).toBe('');
  });
});

describe('what else is said of it', () => {
  const RIDES = [h('Pony ride') + p('We start at the gate.', 'It costs 12 euros.'), h('Cart ride') + p('We start at the barn.', 'It costs 21 euros.')].join('');
  test('comes with a value that holds only at times', () => {
    const r = answer(page('Larch farm', RIDES + h('Loose ends') + p('The hens are fed at noon.', 'On Sundays the pony ride costs 16 euros.')), 'How much does the pony ride cost?', {}); expect([r.text.includes('12 euros'), r.text.includes('16 euros'), r.text.includes('21 euros')]).toEqual([true, true, false]);
  });
  test('is found under any heading, and not where it is said of the neighbour', () => {
    const d = page('Larch farm', h('Prices') + list('Pony ride: 12 euros', 'Cart ride: 21 euros') + h('From Mara') + p('In May the cart ride costs 25 euros.', 'In May the pony ride costs 15 euros.')), ix = indexOf(d); expect(sameThing(ix, 'How much is the pony ride?', [at(d, 'Pony ride')]).map(x => x.i)).toEqual([at(d, 'In May the pony')]);
  });
  test('a rise for everything under a heading that says nothing is shown, and that it may be meant for that part alone', () => {
    const r = answer(page('Larch farm', h('Prices') + list('Pony ride: 12 euros', 'Cart ride: 21 euros') + h('From Mara') + p('All prices go up by 3 euros in July.')), 'How much is the pony ride?', {}); expect([r.text.includes('12 euros'), r.text.includes('go up by 3 euros')]).toEqual([true, true]); expect(last(r)).toContain('what stands under “From Mara” may be said of that alone');
  });
  test('a no for one place belongs to the yes, and the other way round', () => {
    const d = page('Quince park', h('Visiting') + p('Dogs are welcome.', 'Scooters are not allowed.') + h('Odds and ends') + p('The pond is deep.', 'Dogs are not allowed in the rose garden.')); for (const q of ['Can I bring dogs?', 'Are dogs allowed?']) { const r = answer(d, q, {}); expect([q, r.text.includes('Dogs are welcome.'), r.text.includes('not allowed in the rose garden')]).toEqual([q, true, true]); }
  });
});
