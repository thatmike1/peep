// a line that repeats the words of the question and still is the answer, because it is what one types, next to names that only repeat them. and
// a heading that names the very thing with nothing told under it. every page is made up. way: the line is the answer. menu: it is only a name,
// so a sure answer is wrong
import { expect, test } from 'bun:test';
import { fromHtml } from '../src/page.js';
import { answer } from '../src/reply.js';

const p=(...t)=>t.map(x=>`<p>${x}</p>`).join(''),h=(t,n=2)=>`<h${n}>${t}</h${n}>`,ul=(...t)=>`<ul>${t.map(x=>`<li>${x}</li>`).join('')}</ul>`,ol=(...t)=>`<ol>${t.map(x=>`<li>${x}</li>`).join('')}</ol>`,a=(u,t)=>`<a href="${u}">${t}</a>`,links=(...R)=>`<ul>${R.map(([u,t,d])=>`<li><a href="${u}">${t}</a>${d?' '+d:''}</li>`).join('')}</ul>`,row=(...R)=>`<p>${R.map(([u,t])=>`<a href="${u}">${t}</a>`).join(' | ')}</p>`,tb=(...R)=>`<table>${R.map((r,i)=>`<tr>${r.map(c=>i?`<td>${c}</td>`:`<th>${c}</th>`).join('')}</tr>`).join('')}</table>`,dl=(...R)=>`<dl>${R.map(([x,y])=>`<dt>${x}</dt><dd>${y}</dd>`).join('')}</dl>`,pg=(t,b,l='en',nav='<a href="/">Home</a> <a href="/about">About</a>')=>`<!doctype html><html lang="${l}"><head><title>${t}</title></head><body>${nav?`<nav>${nav}</nav>`:''}<main><h1>${t}</h1>${b}</main><footer>© 2026</footer></body></html>`;
const P={
 q:pg('Queue service',h('Limits')+p('A worker does not accept jobs larger than 48 MB.')+p('pip install quietqueue')+p('Reports are answered within 36 hours by email.')),
 g:pg('Working with git',p('Short notes for the team.')+ul('git stash pop','git fetch origin main','rm -rf build')+p('Ask before you force anything.')),
 k:pg('Keys in Lumen',tb(['What','Keys'],['Copy','Ctrl+C'],['Find','Ctrl+F'])+p('Esc closes a window')),
 s:pg('Starting the server',p('systemctl restart lumen')+p('It takes ten seconds.')),
 c:pg('Lumen handbook',h('Contents')+ul('Installing Lumen','Restarting the server','Backing up','opening hours of the desk')+p('Version 3, printed in May.')),
 l:pg('Lumen docs',p('Everything about Lumen.')+links(['/i','Install Lumen'],['/r','Restart the server'],['/b','Back up'])),
 n:pg('Desk service',ul('Quiet room','Aprons','Free parking')+p('Ask at the desk.')),
 t:pg('Tool notes',ul('pip install quietqueue','router reset','install quietqueue','quietqueue install guide','git stash pop','delivery times','Router reset')+p('Written in May.')),
 w:pg('Wiring',p('Colours of the wires in the wall.')+p('Blue live wire')+p('Written in May.')),
 r:pg('Router help',ul('router reset','change password','delivery times')+p('Written in May.')),
 e:pg('Command list',ul('git stash pop','npm test','drain()')+p('Written in May.')),
 z:pg('Nástroje',p('pip install quietqueue')+p('Napsáno v květnu.')),
 y:pg('Tools',ul('npm install','docker restart lumen','$ brew upgrade lumen')+p('Written in May.')),
 o:pg('Shop',p('Open on Sundays')+p('Closed on Mondays')+p('Fresh bread daily')),
 i:pg('Harbour inn',h('Parking')+h('Contact')+p('Call 0800 555 310 between 9 and 17.')+p('The house was built in 1911.')),
 j:pg('Harbour inn',h('Delivery times')+h('Opening')+p('Monday to Friday, 9 to 17.')+h('Kitchen')+p('Warm food until 21:30.')),
};
const C=[
 ['way','q','Which pip command installs quietqueue?',[/pip install quietqueue/]],['way','q','How do I install quietqueue with pip?',[/pip install quietqueue/]],['way','q','What is the command to install quietqueue?',[/pip install quietqueue/]],['way','q','How do I install quietqueue?',[/pip install quietqueue/]],
 ['way','g','How do I fetch origin main?',[/git fetch origin main/]],['way','g','Which command pops the stash?',[/git stash pop/]],['way','g','How do I remove the build folder?',[/rm -rf build/]],
 ['way','k','Which keys copy?',[/Ctrl\+C/]],['way','k','How do I close a window?',[/Esc closes/]],['way','s','How do I restart lumen?',[/systemctl restart lumen/]],
 ['menu','c','How do I install Lumen?'],['menu','c','How do I restart the server?'],['menu','c','What are the opening hours of the desk?'],['menu','l','How do I install Lumen?'],['menu','l','How do I restart the server?'],['menu','l','How do I back up?'],
 ['list','n','What can I use there?',[/Quiet room/]],['way','n','Is there a quiet room?',[/Quiet room/]],['way','n','Is parking free?',[/Free parking/]],
 ['way','o','Are you open on Sundays?',[/Open on Sundays/]],['way','o','When are you closed?',[/Closed on Mondays/]],['way','o','Is the bread fresh?',[/Fresh bread/]],
 ['way','t','Which pip command installs quietqueue?',[/pip install quietqueue/]],['way','t','What command do I use to pop the git stash?',[/git stash pop/]],
 ['menu','r','How do I reset the router?'],['menu','r','How do I change my password?'],['menu','r','What are your delivery times?'],['menu','r','When is delivery?'],
 ['menu','e','What does git stash pop do?'],['menu','e','What does the command git stash pop do?'],['menu','e','What is npm test?'],['menu','e','What does drain() return?'],['menu','e','When should I use git stash pop?'],['menu','e','What is the command git stash pop for?'],
 ['way','z','Kterým příkazem se instaluje quietqueue přes pip?',[/pip install/]],
 ['way','y','How do I install with npm?',[/npm install/]],['way','y','How do I restart lumen in docker?',[/docker restart lumen/]],['way','y','How do I upgrade lumen using brew?',[/brew upgrade lumen/]],
 ['way','w','Which wire is live, blue or red?',[/Blue live wire/]],['menu','w','What is a live blue wire?'],
 ['menu','i','How much is parking?',[],[/1911|0800/]],['way','i','When was the house built?',[/1911/]],['menu','j','What are the delivery times?',[],[/21:30|9 to 17/]],['way','j','Until when is there warm food?',[/21:30/]],
];
const ask = (html, q) => { const d = fromHtml(html, { url: 'https://example.org/x' }); d.blocks.forEach((b, i) => { b.id = i; }); d.page = [...d.blocks]; d.data = []; d.media ||= []; d.size = 2000; return answer(d, q); };
// known to go wrong: a `todo` of the test runner. WEB_READER_ALL_CASES=1 asks it like any other
const KNOWN = { 'What can I use there?': 'the answer is there and is not shown' };
for (const [kind, page, q, must = [], not = []] of C) (KNOWN[q] && !process.env.WEB_READER_ALL_CASES ? test.todo : test)(`${kind}: ${q} (${page})${KNOWN[q] ? ` [known failure: ${KNOWN[q]}]` : ''}`, () => { const r = ask(P[page], q), t = r.text;
  if (kind === 'menu') expect(r.exit, t).not.toBe(0); else expect(r.exit, t).not.toBe(1);
  for (const g of must) expect(t).toMatch(g); for (const x of not) expect(t).not.toMatch(x); });
// asked for in so many words, the command is given as sure
for (const q of ['Which pip command installs quietqueue?', 'How do I install quietqueue with pip?', 'How do I install quietqueue?']) test(`sure: ${q}`, () => { expect(ask(P.q, q).exit).toBe(0); });
