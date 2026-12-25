// true sentences that say something else than was asked: how it began, the thing with the longer name, the case with and not without, the share of
// some, two statements in one line, a sum that comes back, a day that was moved. each beside a question of the same form that it does answer.
// [name, title, body, question, exits allowed, what has to be shown, what must not be shown for sure]
import { test, expect } from 'bun:test';
import { fromHtml } from '../src/page.js';
import { answer } from '../src/reply.js';

const p=(...t)=>t.map(x=>`<p>${x}</p>`).join(''),h=t=>`<h2>${t}</h2>`,post=(a,w,t)=>`<article class="comment"><header><b class="author">${a}</b> <time datetime="${w}">${w}</time></header>${t}</article>`,ul=(...t)=>`<ul>${t.map(x=>`<li>${x}</li>`).join('')}</ul>`;
const T=[
 ['past','Orchestra',p('We began with 14 players in a school hall.','Rehearsals are on Tuesdays.'),'How many players does the orchestra have?',[1,3],[/14 players/]],
 ['past2','Orchestra',p('The orchestra has 52 players.','We began with 14 in a school hall.'),'How many players does the orchestra have?',[0,3],[/52 players/]],
 ['past3','Orchestra',p('We began with 14 players in a school hall.','Rehearsals are on Tuesdays.'),'How many players did the orchestra start with?',[0,3],[/14 players/]],
 ['past4','Bakery',p('Originally the shop opened at 5:00.','Today it is run by two sisters.'),'When does the shop open?',[1,3],[]],
 ['past5','Bakery',p('The shop opens at 7:00.','Originally it was a mill.'),'When does the shop open?',[0],[/7:00/]],
 ['sign','Bus passes',h('City+')+p('34 euros a month.')+h('Region')+p('58 euros a month.'),'How much is City for a month?',[1,3],[/34 euros/]],
 ['sign2','Bus passes',h('City+')+p('34 euros a month.')+h('Region')+p('58 euros a month.'),'How much is City+ for a month?',[0],[/34 euros/],/58/],
 ['sign3','Bus passes',h('City')+p('29 euros a month.')+h('City+')+p('34 euros a month.'),'How much is City for a month?',[0,3],[/29 euros/]],
 ['model','Vacuum cleaners',h('Zephyr 5 Pro')+p('71 dB, 3.1 kg')+h('Breeze')+p('68 dB, 2.4 kg'),'How heavy is the Zephyr 5?',[1,3],[/3\.1 kg/]],
 ['model2','Vacuum cleaners',h('Zephyr 5 Pro')+p('71 dB, 3.1 kg')+h('Breeze')+p('68 dB, 2.4 kg'),'How heavy is the Zephyr 5 Pro?',[0,3],[/3\.1 kg/]],
 ['with','Night bus',p('Passengers with a bicycle may board at the back.','The bus runs all night.'),'Can passengers without a bicycle board at the back?',[1,3],[]],
 ['with2','Night bus',p('Passengers with a bicycle may board at the back.','The bus runs all night.'),'Can passengers with a bicycle board at the back?',[0,3],[/at the back/]],
 ['with3','Swimming',p('Children without a parent are not admitted.','The water is 27 degrees.'),'Are children without a parent admitted?',[0,3],[/not admitted/]],
 ['with4','Pottery',p('Visitors wearing an apron may use the wheel.'),'Can visitors use the wheel without an apron?',[1,3],[]],
 ['part','Car park',p('Residents have 20 spaces to themselves.','The barrier closes at midnight.'),'How many spaces does the car park have?',[1,3],[/20 spaces/]],
 ['part2','Car park',p('The car park has 140 spaces.','Residents have 20 to themselves.'),'How many spaces does the car park have?',[0,3],[/140 spaces/]],
 ['part3','Theatre',p('Of the seats, 12 are kept for wheelchairs.'),'How many seats are there?',[1,3],[]],
 ['two','Garage',p('We repair vans, and trailers are rented out here.'),'Do you repair trailers?',[1,3],[/trailers are rented/]],
 ['two2','Garage',p('We repair vans, and trailers are rented out here.'),'Do you repair vans?',[0,3],[/We repair vans/]],
 ['two3','Garage',p('We repair vans, cars and trailers.'),'Do you repair trailers?',[0],[/trailers/]],
 ['two4','Nursery',p('Roses are sold in spring; tulips are only shown in the garden.'),'Are tulips sold?',[1,3],[/only shown/]],
 ['back','Skates',p('For skates leave €25 at the counter, you get it back at the end.'),'How much are skates?',[1,3],[/€25/]],
 ['back2','Skates',p('Skates are €6 an hour. Leave €25 at the counter, you get it back at the end.'),'How much are skates per hour?',[0,3],[/€6/]],
 ['back3','Skates',p('For skates leave €25 at the counter, you get it back at the end.'),'How much do I have to leave for skates?',[0,3],[/€25/]],
 ['new','Village fair',p('The village fair is on 9 June.')+h('News')+ul('New date for the village fair: 16 June.','The bakery is closed on Monday.'),'When is the village fair?',[0,3],[/16 June/]],
 ['new2','Village fair',p('The village fair is on 9 June.')+h('News')+ul('New date for the book market: 16 June.','The bakery is closed on Monday.'),'When is the village fair?',[0],[/9 June/],/16 June/],
 ['every','Kayak hire',h('Prices')+p('A kayak costs €35 a day.')+h('On the day')+p('Every guest pays €4 for the locker.'),'How much does a kayak cost for a day?',[3],[/€35/,/€4/]],
 ['every2','Kayak hire',h('Prices')+p('A kayak costs €35 a day.')+h('On the day')+p('Guests can rent a locker for €4.'),'How much does a kayak cost for a day?',[0],[/€35/]],
 ['told','Tool fund',p('The fund helps people in Marl to have things mended.')+h('Who')+p('Anyone who lives in Marl and is 21 or older.'),'My son is 19. Can he apply?',[3],[/21 or older/]],
 ['lives','Tool fund',p('The fund helps people to have things mended.')+h('Who')+p('Anyone who lives in Marl and is 21 or older.'),'I live in Tolvan. Can I apply?',[3],[/lives in Marl/]],
 ['found','Lost key',h('What happens now')+p('The old key stops working. A new one takes 5 days, elsewhere 10.')+h('Found it after all?')+p('A blocked key stays blocked. Hand it in.'),'I found my key after all. Can I use it?',[0,3],[/stays blocked/]],
 ['size','Stove',p('€900')+h('Who it is for')+p('Rooms up to 60 m².'),'Is it enough for 85 m²?',[3],[/up to 60 m²/]],
 ['size2','Stove',p('€900')+h('Who it is for')+p('Rooms up to 60 m².'),'Is it enough for 45 m²?',[0,3],[/up to 60 m²/]],
 ['fixed','Radiator bangs',post('ute','2026-01-10T10:00:00Z',p('Ours bangs at night.'))+post('Ben','2026-01-10T12:00:00Z',p('Bleed it.'))+post('ute','2026-01-12T08:00:00Z',p('Bled it, no change. I turned the pump down and now it is quiet.')),'What fixed it?',[0,3],[/pump down/]],
 ['deed','House plants',h('Fern')+p('Mist every three days. Grows to 40 cm.')+h('Aloe')+p('Water once a month.'),'How often do I repot the fern?',[1,3],[]],
 ['deed2','House plants',h('Fern')+p('Mist every three days. Grows to 40 cm.')+h('Aloe')+p('Water once a month.'),'How often do I mist the fern?',[0],[/every three days/],/once a month/],
 ['ages','Night hike',p('Meet at the mill at 21:00.','You must be 14 on the day.','Bring a torch.'),'Can my 11 year old come along?',[3],[/must be 14/]],
 ['season','Rope park',p('Open from 1 May to 30 September.')+h('Prices')+p('€18 for two hours.'),'Can I come on 12 October?',[3],[/30 September/]],
 ['season2','Rope park',p('Open from 1 May to 30 September.')+h('Prices')+p('€18 for two hours.'),'Can I come on 12 June?',[0,3],[/30 September/]],
 ['neigh','Leisure centre',h('Gym')+p('Open from 6:00 to 22:00.')+h('Climbing wall')+p('In August it closes at 17:00.'),'When does the gym close in August?',[1,3],[/22:00/]],
 ['neigh2','Leisure centre',h('Gym')+p('Open from 6:00 to 22:00. In August it closes at 20:00.')+h('Climbing wall')+p('In August it closes at 17:00.'),'When does the gym close in August?',[0,3],[/20:00/],/17:00/],
];

for (const [id, t, b, q, exits, must, not] of T) test(id, () => { const d = fromHtml(`<!doctype html><title>${t}</title><main><h1>${t}</h1>${b}</main>`, { url: 'https://example.org/' }); d.blocks.forEach((x, i) => { x.id = i; }); d.page = [...d.blocks]; d.data = []; d.size = 2e3; d.media ||= [];
  const r = answer(d, q); expect([q, exits.includes(r.exit) || r.exit]).toEqual([q, true]); if (r.exit !== 1) for (const x of must) expect(r.text).toMatch(x); if (r.exit === 0 && not) expect(r.text).not.toMatch(not); });
