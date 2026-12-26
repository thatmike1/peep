// whose line it is. a page tells of several things side by side, and a line about one of them is no answer about another: rows, cards, tiles that
// lead to other pages, codes, and people who speak. every mistake stands beside a question of the same form that the page does answer
import { test, expect } from 'bun:test';
import { fromHtml } from '../src/page.js';
import { answer } from '../src/reply.js';

const load = html => { const d = fromHtml(html, { url: 'https://example.org/' }); d.blocks.forEach((b, i) => { b.id = i; }); d.page = [...d.blocks]; d.data = []; d.media ||= []; d.size = 2000; return d; };
const pg=(t,b,h1=t)=>`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${t}</title></head><body><main><h1>${h1}</h1>${b}</main></body></html>`,p=t=>`<p>${t}</p>`,h=(t,n=2)=>`<h${n}>${t}</h${n}>`,tb=(...R)=>`<table>${R.map((r,i)=>`<tr>${r.map(c=>i?`<td>${c}</td>`:`<th>${c}</th>`).join('')}</tr>`).join('')}</table>`,card=(t,...x)=>`<div class="card">${h(t)}${x.map(p).join('')}</div>`,ul=(...x)=>`<ul>${x.map(t=>`<li>${t}</li>`).join('')}</ul>`;
const post=(who,when,body,kids='')=>`<div class="comment"><div class="meta"><a class="author" href="/u/${who}">${who}</a> <time>${when}</time> <a href="#x">permalink</a></div><div class="body">${body.split('\n').map(p).join('')}</div>${kids?`<div class="replies">${kids}</div>`:''}</div>`;
const P={
boats:pg('Boat hire',p('Everything here is hired by the hour from the jetty.')+tb(['Boat','Who may take it','Deposit','An hour'],['Pedal boat','10 and up','€20','€9'],['Rowing boat','14 and up','€30','€8'],['Sailing dinghy','16 and up, with a certificate','€80','€18'],['Motor launch','21 and up','€250','€45'])+p('Life jackets are free.')),
camps:pg('Summer camps',card('Pond week','Nets, jars and wellies. From 6 years.','£90')+card('Woodland camp','Three nights under canvas. From 11 years.','£140')+card('Night walk','Bats and owls, back by midnight. From 8 years.','£12')+h('Paying')+p('A deposit of £25 holds a place.')),
climb:pg('Climbing wall',card('Bouldering room','No ropes. Minimum age 7.','Shoes are £3')+card('Lead wall','Bring a partner. Minimum age 16.','Ropes are free')+card('Auto belay','No partner needed. Minimum age 12.','')),
tent:pg('Tarn 3 tent | Hill & Cairn',p('£310')+p('Back in the second week of March')+p('Three people, two porches, one long pole.')+tb(['Weight','2.9 kg'],['Packed size','48 × 17 cm'])+h('More tents')+ul('<a href="/tarn-2">Tarn 2</a> £240, in stock','<a href="/corrie">Corrie</a> £190, in stock, waterproof to 5000 mm'),'Tarn 3 tent'),
drill:pg('Orbit X2 cordless drill',p('€119')+p('In stock, sent today')+p('Two speeds and a metal chuck.')+h('In the box')+ul('drill','charger','one battery, 2 Ah')+h('Customers also looked at')+`<div><a href="/x5">Orbit X5</a> <span>€189</span> <span>brushless motor, sold out</span></div><div><a href="/kast">Kast 18</a> <span>€99</span> <span>LED light, two batteries</span></div>`,'Orbit X2'),
printer:pg('Lines on the display',p('The display shows a letter and two digits when something stops the machine.')+tb(['Code','What it means','What to do'],['E04','Door open','Close the door until it clicks'],['E14','No water comes in','Open the tap, then press start'],['E24','Water does not drain','Clean the filter'],['E40','Door lock broken','Call the service'])+p('Any other code: switch it off for a minute.')),
http:pg('Answers of the server',tb(['Status','Meaning'],['200','Fine'],['401','The key is missing or wrong'],['403','The key may not do this'],['409','Someone else changed it first'],['429','Too many calls, wait a minute'])+p('Every answer has a request number. Send it to us when you ask for help.')),
bus:pg('Buses from the square',tb(['Line','To','Last bus'],['4','Harbour','23:10'],['14','Hospital','00:40'],['41','Airport','22:15'])+p('Line 4 does not run on Sundays.')),
inn:pg('The Heron, rooms and table',h('Rooms')+p('Nine rooms, all with a bath. A double is £95, breakfast included. Children under 4 sleep free.')+h('Breakfast')+p('From 7:30 to 10:00, on Sundays until 11:00. Guests from outside pay £11.')+h('Dogs')+p('One dog a room, £8 a night. Not in the dining room.')+h('Parking')+p('Twelve places behind the house, free for guests. A charger for electric cars is by the gate.')+h('Getting here')+p('The village car park fills up early at weekends. The bus from Alder stops at the door.')),
plans:pg('Plans',card('Seed','€0','1 project','Community help')+card('Sprout','€12 a month','10 projects','Help by email')+card('Oak','€40 a month','Unlimited projects','Help by phone','Single sign-on')+h('Questions')+p('You can change plan at any time. Yearly payment saves two months.')),
bread:`<!doctype html><html lang="en"><head><title>Why does my sourdough stay flat? | Crumb Talk</title></head><body><main><h1>Why does my sourdough stay flat?</h1><p class="byline">asked by <a class="author" href="/u/nettle_jo">nettle_jo</a> <time>4 May 2026</time></p><p>Same flour as always, 75% water. It spreads like a pancake as soon as it leaves the basket.</p><section class="comments">${post('old_miller','4 May 2026','Too much water for that flour. Go down to 65% and it will stand.',post('nettle_jo','5 May 2026','I tried 65% today. Better, but still flat.'))}${post('tam_r','5 May 2026','Your starter is tired. Feed it twice a day for three days before you bake.\nWater has little to do with it.',post('old_miller','6 May 2026','Tam is right, I take that back. A weak starter looks just like too much water.'))}${post('ines_v','7 May 2026','Put the dough in the fridge overnight. Cold dough keeps its shape.')}${post('nettle_jo','9 May 2026','Fed it for three days as tam_r said and the loaf stood up. Thank you all.')}</section></main></body></html>`,
bike:`<!doctype html><html lang="en"><head><title>Chain skips under load | Spoke forum</title></head><body><main><h1>Chain skips under load</h1><section>${post('Rune','3 June 2026','My chain skips on the smallest cog when I push hard. New chain last month.')}${post('Ada Holm','3 June 2026','A new chain on an old cassette does that. Swap the cassette.')}${post('kobi','4 June 2026','Check the hanger first. Mine was bent and it did the same.')}${post('Rune','6 June 2026','The hanger was straight. I swapped the cassette and it is silent now.')}</section></main></body></html>`,
museum:pg('Museum tickets',tb(['','Weekday','Weekend'],['Adult','€12','€15'],['Student','€8','€10'],['Child under 12','€0','€0'])+h('Guided tour')+p('Every Saturday at 11:00, €6 on top of the ticket. Up to 15 people.')+h('Audio guide')+p('€4, in six languages.')),
api:pg('Queue methods',h('push(item)',3)+p('Adds an item at the end.')+h('peek()',3)+p('Returns the first item and leaves it there.')+h('clear()',3)+p('Removes every item.')+h('freeze()',3)+p('Stops all consumers until thaw() is called.')),
kettles:pg('Fjord kettle',p('€54')+p('Boils a litre in three minutes. 1.7 litres.')+p('Two-year guarantee.')+h('You might like')+`<div><a href="/vik">Vik kettle</a> €79, keeps water warm for an hour</div><div><a href="/toaster-lun">Lun toaster</a> €49, five-year guarantee</div>`),
paint:pg('Which paint for which wall',h('Chalk paint')+p('Matt and soft. Dries in 1 hour. Not for bathrooms.')+h('Silk paint')+p('Slight shine. Dries in 4 hours. Can be wiped.')+h('Masonry paint')+p('For outside walls. Dries in 8 hours.')+h('How much you need')+p('One litre covers 12 square metres, half that on bare plaster.')),
};
const m=(id,p,q,must,o={})=>({id,p,q,must:must.map(x=>[].concat(x)),...o});
const C=[
// 1 limits belong to the thing that has them
m('A1','boats','Can my 12 year old take the rowing boat?',[/14 and up/],{not:[/Pedal boat \| 10/]}),
m('A2','boats','Can my 12 year old take the pedal boat?',[/10 and up/]),
m('A3','boats','Can a 17 year old hire the motor launch?',[/21 and up/]),
m('A4','boats','Which boats can a 15 year old take?',[/Pedal boat/,/Rowing boat/]),
m('A5','camps','Is the woodland camp OK for my 9 year old?',[/From 11 years/],{not:[/From 8 years/]}),
m('A6','camps','Can my 9 year old go on the night walk?',[/From 8 years/]),
m('A7','camps','What can my 7 year old do?',[/Pond week/]),
m('A8','climb','Can my 13 year old use the lead wall?',[/Minimum age 16/],{not:[/Minimum age 12/]}),
m('A9','climb','Is a 13 year old allowed on the auto belay?',[/Minimum age 12/]),
m('A10','camps','What does the woodland camp cost?',[/£140/],{not:[/£90|£12\b/]}),
// 2 another product's fact
m('B1','tent','Is the Tarn 3 in stock?',[/second week of March/],{not:[/Tarn 2 £240, in stock/]}),
m('B2','tent','Is the Tarn 2 in stock?',[/Tarn 2 £240, in stock/]),
m('B3','tent','Is the Tarn 3 waterproof?',[],{absent:1,not:[/5000 mm/]}),
m('B4','tent','How heavy is the Tarn 3?',[/2\.9 kg/]),
m('B5','tent','Are there cheaper tents than the Tarn 3?',[/£240|£190/]),
m('B6','drill','Does the Orbit X2 have a brushless motor?',[],{absent:1,not:[/brushless/]}),
m('B7','drill','Is the Orbit X2 sold out?',[/In stock, sent today/],{not:[/brushless motor, sold out/]}),
m('B8','drill','Does the X2 have an LED light?',[],{absent:1,not:[/LED/]}),
m('B9','drill','How many batteries come with the Orbit X2?',[/one battery/],{not:[/two batteries/]}),
m('B10','drill','What does the Orbit X5 cost?',[/€189/]),
m('B11','kettles','Does the Fjord kettle keep water warm?',[],{absent:1,not:[/keeps water warm/]}),
m('B12','kettles','How long is the guarantee on the Fjord kettle?',[/Two-year guarantee/],{not:[/five-year/]}),
m('B13','kettles','Which kettle keeps water warm?',[/Vik/]),
// 3 the row of the code that was named
m('D1','printer','The display shows E14 but the door is closed. What is wrong?',[/No water comes in/],{not:[/E04 \| Door open/]}),
m('D2','printer','My machine stopped with E40. What do I do about the door?',[/Call the service/],{not:[/E04 \|/]}),
m('D3','printer','What does E24 mean?',[/does not drain/]),
m('D4','printer','What does E33 mean?',[],{absent:1,not:[/E04 \||E14 \||E24 \||E40 \|/]}),
m('D5','http','I get status 403. Is my key wrong?',[/may not do this/],{not:[/401 \|/]}),
m('D6','http','My script ends with status 409, what went wrong?',[/changed it first/]),
m('D7','http','What does 401 mean?',[/missing or wrong/]),
m('D8','bus','When does the last bus on line 14 leave?',[/00:40/],{not:[/23:10|22:15/]}),
m('D9','bus','Does line 4 run on Sundays?',[/does not run on Sundays/]),
m('D10','bus','Where does line 41 go?',[/Airport/],{not:[/Harbour/]}),
// 4 what somebody says
m('E1','bread','What does ines_v suggest?',[/fridge overnight/]),
m('E2','bread','What does old_miller think now?',[/take that back/]),
m('E3','bread','What does tam_r say about water?',[/little to do with it/]),
m('E4','bread','What does ines_v think about the starter?',[],{absent:1,not:[/Your starter is tired|Feed it twice/]}),
m('E5','bread','What did the person who asked do in the end?',[/Fed it for three days/]),
m('E6','bread','Did using less water help?',[/Better, but still flat/]),
m('E7','bike','What did Rune end up doing?',[/swapped the cassette/]),
m('E8','bike','What does Ada Holm recommend?',[/Swap the cassette/]),
m('E9','bike','Did the hanger turn out to be the problem?',[/hanger was straight/]),
m('E10','bike','What does kobi say?',[/Check the hanger first/]),
m('E11','bread','When did ines_v write?',[/7 May 2026/]),
// 5 the answer may stand in another part than the one that sounds like it
m('S1','inn','Is breakfast included in the price of a room?',[/breakfast included/]),
m('S2','inn','Can I bring my dog to breakfast in the dining room?',[/Not in the dining room/]),
m('S3','inn','Is there a car park in the village?',[/fills up early/]),
m('S4','inn','What does parking cost for guests?',[/free for guests/]),
m('S5','inn','Do children sleep free?',[/under 4 sleep free/]),
m('S6','inn','How much is breakfast for people who do not stay there?',[/£11/]),
m('S7','plans','What does Oak cost?',[/€40/],{not:[/€12 a month/]}),
m('S8','plans','Which plan has phone support?',[/Oak/]),
m('S9','plans','Does Sprout have single sign-on?',[],{absent:1,not:[/^(?![^]*Sprout)[^]*Single sign-on/]}),
m('S10','plans','What plans are there and what do they cost?',[/Seed/,/€0/,/€12/,/€40/]),
m('S11','museum','How much is a student ticket at the weekend?',[/€10/]),
m('S12','museum','How many people fit in the guided tour?',[/Up to 15 people/]),
m('S13','museum','What does the audio guide cost?',[/€4/],{not:[/€6/]}),
m('S14','api','How do I remove only one item?',[],{absent:1,not:[/Removes every item/]}),
m('S15','api','How do I remove all items?',[/Removes every item/]),
m('S16','api','Does peek() remove the item?',[/leaves it there/],{not:[/Removes every item/]}),
m('S17','paint','How long does silk paint take to dry?',[/4 hours/],{not:[/1 hour|8 hours/]}),
m('S18','paint','Can I use chalk paint in the bathroom?',[/Not for bathrooms/]),
m('S19','paint','How many square metres does a litre of silk paint cover?',[/12 square metres/]),
m('S20','paint','Can chalk paint be wiped?',[],{absent:1,not:[/Can be wiped/]}),
];

// those the page answers in so many words are answered for sure. the rest may carry a doubt, but never the line of something else as the answer
const SURE = 'A10 B2 B4 B7 B10 D2 D3 D5 D7 D9 E1 E2 E3 E5 E7 E8 E9 E10 S1 S3 S5 S7 S10 S11 S13 S15 S17 S18'.split(' ');
// known to go wrong: a `todo` of the test runner, by name and with the same check. WEB_READER_ALL_CASES=1 asks these like any other
const KNOWN = { A4: 'the answer is there and is not shown whole' };
const GROUPS = { A: 'a limit belongs to the thing it stands with', B: 'a fact of another product is not a fact of this one', D: 'the row of the code that was named, and of no other', E: 'what somebody says is their words and not the line with their name', S: 'the part that sounds like the question is not always the one that answers it' };
const check = c => { const r = answer(load(P[c.p]), c.q); const seen = { q: c.q, sure: r.exit === 0, has: c.must.map(g => g.some(x => x.test(r.text))), else: r.exit === 0 ? (c.not || []).filter(x => x.test(r.text)) : [] };
  expect({ ...seen, sure: SURE.includes(c.id) || c.absent ? seen.sure : null }).toEqual({ q: c.q, sure: SURE.includes(c.id) ? true : c.absent ? false : null, has: c.must.map(() => true), else: [] }); };
for (const [k, name] of Object.entries(GROUPS)) test(name, () => { for (const c of C.filter(c => c.id[0] === k && !KNOWN[c.id])) check(c); });
for (const c of C.filter(c => KNOWN[c.id])) (process.env.WEB_READER_ALL_CASES ? test : test.todo)(`${c.p}: ${c.q} [known failure: ${KNOWN[c.id]}]`, () => check(c));
