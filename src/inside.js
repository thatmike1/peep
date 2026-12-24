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
