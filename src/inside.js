// what runs inside a page that the browser has open. all of it only looks and copies, and nothing here comes from the caller but a
// selector. it runs apart from the page's own scripts where that matters
// the text in sight, open shadow roots and frames of the same origin with it. with a selector: whether it matches anything in them
export const SHOWN = `(q=>{let out='',hit=false;const go=(root,deep)=>{if(deep>6)return;if(q){if(root.querySelector(q))hit=true;}else out+=root.body?root.body.innerText:[...root.children].map(c=>c.innerText||'').join('');for(const e of root.querySelectorAll('*')){if(e.shadowRoot)go(e.shadowRoot,deep+1);else if(e.tagName==='IFRAME'){let d=null;try{d=e.contentDocument}catch{}if(d&&d.body)go(d,deep+1);}}};go(document,0);return q?hit:out})`;
// one screen further down in whatever scrolls most on this page, and whether that was the end
export const SCROLL = `(()=>{const root=document.scrollingElement||document.documentElement,s=[root,...document.querySelectorAll('main,div,section,ul,ol')].filter(e=>e===root||(e.scrollHeight>e.clientHeight+40&&e.clientHeight>200&&/auto|scroll/.test(getComputedStyle(e).overflowY))).sort((a,b)=>(b.scrollHeight-b.clientHeight)-(a.scrollHeight-a.clientHeight))[0];const step=s===root?innerHeight:s.clientHeight;s.scrollBy({top:step*.9,behavior:'instant'});return{high:s.scrollHeight,end:s.scrollTop+step>=s.scrollHeight-4}})()`;
// most pages have neither shadow roots nor frames, and are taken as they are
export const plainly = most => `(()=>{let odd=!!document.querySelector('iframe,frame');for(const e of document.querySelectorAll('*'))if(e.shadowRoot||e.tagName.includes('-')&&!e.childNodes.length){odd=true;break}const h=document.documentElement.outerHTML;return JSON.stringify([location.href,odd,h.length>${most}?null:h])})()`;
// the page flattened the way it is seen. a shadow root stands in the place of its host's own children, and those go where its slots
// put them, once. what no slot takes is not on the screen and is left out. inside a shadow root the names of classes mean something
// else than outside, so they are dropped there, and what its own style hides is marked as hidden
export const INSIDE = `(()=>{const frames=[];let closed=0;const odd=new Set(),mark=n=>{for(let p=n;p&&!odd.has(p);p=p.parentNode||p.host)odd.add(p)};
const find=root=>{for(const e of root.querySelectorAll('*')){if(e.shadowRoot){mark(e);find(e.shadowRoot)}else if(/^I?FRAME$/.test(e.tagName))mark(e);else if(e.tagName.includes('-')&&!e.childNodes.length&&e.offsetHeight>60&&e.offsetWidth>120)closed++}};find(document);
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;'),VOID=/^(?:area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/;
const tag=(e,own)=>{const c=e.cloneNode(false);if(own){for(const a of ['class','id','style'])c.removeAttribute(a);if(getComputedStyle(e).display==='none')c.setAttribute('hidden','')}return /^<[^]*?>(?=<\\/[\\w-]+>$|$)/.exec(c.outerHTML)?.[0]||'<'+e.localName+'>'};
const many=(list,own)=>{let s='';for(const n of list)s+=one(n,own);return s};
const one=(n,own)=>{if(n.nodeType===3)return /^(?:SCRIPT|STYLE)$/.test(n.parentNode&&n.parentNode.tagName)?n.data:esc(n.data);if(n.nodeType!==1)return'';const t=n.localName;
if(own&&/^(?:style|script|link|template)$/.test(t))return'';if(!own&&!odd.has(n))return n.outerHTML;
if(t==='slot'&&own){const got=n.assignedNodes({flatten:true});return got.length?got.map(x=>one(x,x.getRootNode()instanceof ShadowRoot)).join(''):''}
if(/^i?frame$/.test(t)){const r=n.getBoundingClientRect(),seen=r.width>20&&r.height>20&&getComputedStyle(n).visibility!=='hidden';frames.push({n:n.readerFrame??-1,src:n.getAttribute('src')||'',seen});return seen?'<!--reader-frame-'+(frames.length-1)+'-->':''}
if(VOID.test(t))return tag(n,own);return tag(n,own)+(n.shadowRoot?many(n.shadowRoot.childNodes,true):many(n.childNodes,own))+'</'+t+'>'};
const d=document.documentElement,top=window===window.top,body=document.body;const html=top?tag(d,false)+many(d.childNodes,false)+'</html>':body?many(body.childNodes,false):'';
return JSON.stringify({html,frames,closed,title:esc(document.title||''),titled:!!(body&&body.querySelector('h1'))})})()`;

// what the page has set itself to do in a while. text may come with it, and a page that is quiet now is not finished then. only what is
// set once counts: a clock or a picture show that sets itself again and again is no text to wait for. it is set up before the page's own
// scripts, and changes nothing about when they run
export const DUE = '__readerDue', TIMERS = `(()=>{const due=new Map(),ran=new WeakSet(),set=window.setTimeout,drop=window.clearTimeout;let deep=0;window.setTimeout=function(f,ms,...a){const d=+ms||0;if(typeof f!=='function'||d<100||d>20000||deep>1||ran.has(f))return set.call(window,f,ms,...a);const own=deep+1,id=set.call(window,function(...x){due.delete(id);ran.add(f);const was=deep;deep=own;try{return f.apply(this,x)}finally{deep=was}},ms,...a);due.set(id,performance.now()+d);return id};window.clearTimeout=function(id){due.delete(id);return drop.call(window,id)};Object.defineProperty(window,'${DUE}',{value:()=>due.size?Math.max(0,Math.round(Math.min(...due.values())-performance.now())):-1})})()`;
// a list that keeps only the rows in sight takes the others off the page while it is scrolled. so the rows are noted at every screen.
// this runs apart from the page's scripts, and keeps its notes there. a row that is gone counts as one of a list only where the list
// is made that way: its rows carry their number, or stand at a place of their own in a box much taller than they are
export const ROWS = `(()=>{const S=globalThis.readerRows??=new Map(),ROW='li,tr,[role=row],[role=listitem],[role=option],[aria-posinset],[data-index],article';
const way=e=>{let s='';for(let x=e;x&&x!==document.documentElement&&s.length<600;x=x.parentElement){if(x.id)return '#'+x.id+' '+s;const p=x.parentElement;s=x.localName+(p?[...p.children].indexOf(x):0)+' '+s}return s};
const placed=r=>/position:\\s*absolute|translate|(?:^|;)\\s*top:/i.test(r.getAttribute('style')||''),num=r=>{const a=r.getAttribute('aria-posinset')||r.getAttribute('aria-rowindex')||r.getAttribute('data-index');if(a&&/^\\d+$/.test(a))return +a;const t=/(?:^|;)\\s*top:\\s*(-?[\\d.]+)px|translate(?:Y|3d)?\\([^)]*?(-?[\\d.]+)px(?:,\\s*[\\d.]+(?:px)?)?\\)/i.exec(r.getAttribute('style')||'');return t?+(t[1]??t[2]):null};
const homes=new Set();let looked=0;for(const r of document.querySelectorAll(ROW))if(r.parentElement&&homes.size<200)homes.add(r.parentElement);for(const e of document.querySelectorAll('div,section,main'))if(++looked<6000&&e.children.length>2&&placed(e.children[1]))homes.add(e);
for(const h of homes){const k=way(h),rows=[...h.children].filter(r=>r.nodeType===1&&r.innerText&&r.innerText.trim());if(!rows.length||rows.length>3000)continue;const n=S.get(k)||{seen:new Map(),made:false,size:0,room:0};S.set(k,n);
const tall=rows.reduce((a,r)=>a+r.offsetHeight,0),box=Math.max(h.offsetHeight,h.scrollHeight,h.parentElement?h.parentElement.offsetHeight:0);n.now=new Set();
for(const r of rows){const at=num(r),t=r.innerText.trim(),key=t+'|'+(at??'');n.now.add(key);if(r.hasAttribute('aria-setsize'))n.size=Math.max(n.size,+r.getAttribute('aria-setsize')||0);if(!n.seen.has(key)&&n.seen.size<20000&&r.outerHTML.length<20000)n.seen.set(key,{at,html:r.outerHTML,n:n.seen.size})}
if(rows.some(r=>r.hasAttribute('aria-posinset')||r.hasAttribute('aria-rowindex')||r.hasAttribute('data-index'))||rows.length>1&&rows.every(placed)||box>tall*2.5&&box>innerHeight*1.5)n.made=true;n.sparse=n.made&&(n.size>rows.length||rows.every(placed)&&box>tall*2.5&&box>innerHeight*1.5);n.home=h;n.shown=rows.length}
return true})()`;
// at the end: the lists that lost rows on the way, each marked in the page, and all their rows in order. and those that show a part
export const LISTS = `(()=>{const S=globalThis.readerRows;if(!S)return'{}';const lists=[],part=[];let id=0,size=0,over=false;for(const n of S.values()){if(!n.made||!n.home.isConnected)continue;const gone=[...n.seen.keys()].filter(k=>!n.now.has(k)).length,all=[...n.seen.values()];if(gone){if(all.every(r=>r.at!==null))all.sort((a,b)=>a.at-b.at||a.n-b.n);size+=all.reduce((a,r)=>a+r.html.length,0);if(size>4e6){over=true;break}n.home.setAttribute('data-reader-rows',++id);lists.push({id,rows:all.map(r=>r.html)})}
const of=n.size;if(of?n.seen.size<of&&n.home.scrollHeight>0:n.sparse&&!gone)part.push({shown:n.seen.size,...(of?{of}:{})})}return JSON.stringify({lists,part:part.slice(0,3),over})})()`;
