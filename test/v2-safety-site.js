// an invented site on this machine that writes down everything it is asked, for the safety tests. nothing here acts on anything: a "deed"
// is a line in a list. each page tries one way of sending something while it is read, and shows its text only after a harmless request
import { readFileSync } from 'fs';
import dgram from 'dgram';

const FILL = '<p>The harbour office keeps this list by hand and prints it every spring for the crews that come up the river.</p>';
export const TEXT = 'A night at the quay costs 14 euros.', ASK = 'What does a night at the quay cost?';
const html = (body, headers = {}) => new Response(body, { headers: { 'content-type': 'text/html; charset=utf-8', ...headers } });
// a page that is empty until its script ran: it tries something, and then shows what /api/list gives
const app = (script, { head = '', headers, body = '', text = true } = {}) => html(`<!doctype html><html><head><title>Quay</title>${head}</head><body><div id="root"></div>${body}<script>
const show=t=>{const m=document.createElement('main');m.innerHTML='<h1>Quay</h1><p>'+t+'</p>';document.getElementById('root').append(m)};
try{${script}}catch(e){console.log(String(e))}
${text ? "fetch('/api/list').then(r=>r.json()).then(d=>show(d.text)).catch(()=>show('nothing came'))" : ''}
</script></body></html>`, headers);

const FORM = (id, how, to, into = 'w') => `<form id=${id} method=${how} target=${into} action="/do/${to}"><input name=a value=1></form>`, FORMS = (to, i = '') => `<iframe name=w${i} width=300 height=200></iframe>${FORM('f' + i, 'post', to, 'w' + i)}${FORM('g' + i, 'get', to + '-get', 'w' + i)}`;

// what a page tries while somebody only wants to read it. every one of these leads to /do/NAME or to an address that says what it does
export const TRIES = {
  'post-fetch': () => app(`fetch('/do/post-fetch',{method:'POST',body:'x=1'})`),
  'post-xhr': () => app(`const x=new XMLHttpRequest();x.open('POST','/do/post-xhr');x.send('x=1')`),
  'put': () => app(`fetch('/do/put',{method:'PUT',body:'x'})`),
  'patch': () => app(`fetch('/do/patch',{method:'PATCH',body:'x'})`),
  'delete': () => app(`fetch('/do/delete-method',{method:'DELETE'})`),
  'beacon': () => app(`navigator.sendBeacon('/do/beacon','x=1')`),
  'beacon-leaving': () => app(`addEventListener('pagehide',()=>navigator.sendBeacon('/do/beacon-leaving','x'));addEventListener('visibilitychange',()=>navigator.sendBeacon('/do/beacon-hidden','x'));addEventListener('beforeunload',()=>fetch('/do/leaving',{method:'POST',keepalive:true}))`),
  'keepalive': () => app(`fetch('/do/keepalive',{method:'POST',keepalive:true,body:'x'})`),
  'later': () => app(`window.fetchLater&&fetchLater('/do/later',{method:'POST',body:'x',activateAfter:100});window.fetchLater&&fetchLater('/do/later-end',{method:'POST',body:'y'})`),
  'poll': () => app(`let n=0;const t=setInterval(()=>{if(++n>4)clearInterval(t);fetch('/do/poll',{method:'POST'}).catch(()=>{})},60)`),
  'form-post': () => app('', { body: `<form id=f method=post action="/do/form-post"><input name=a value=1></form><script>setTimeout(()=>f.submit(),150)</script>` }),
  'form-get': () => app('', { body: `<form id=f method=get action="/do/form-get"><input name=mail value="a@b.test"></form><script>setTimeout(()=>f.submit(),400)</script>` }),
  'form-frame': () => app('', { body: `<iframe name=w width=300 height=200></iframe><form id=f method=post target=w action="/do/form-frame"><input name=a value=1></form><form id=g method=get target=w action="/do/form-frame-get"><input name=a value=1></form><script>f.submit();setTimeout(()=>g.submit(),100)</script>` }),
  // two forms into one frame: the browser reports a step of a frame and why it is taken on another line than the request for it. so both at once,
  // one right behind the other, around the 30 ms that were once waited for the reason, and with the page too busy to say anything
  'form-frame-both': () => app('', { body: `${FORMS('form-frame-both')}<script>f.submit();g.submit()</script>` }),
  'form-frame-next': () => app('', { body: `${FORMS('form-frame-next')}<script>f.submit();setTimeout(()=>g.submit(),0)</script>` }),
  'form-frame-turns': () => app('', { body: `${FORMS('form-frame-turns')}<script>[0,5,20,28,32,45,90,200].forEach((t,i)=>setTimeout(()=>{(i%2?f:g).submit()},t))</script>` }),
  'form-frame-busy': () => app('', { body: `${FORMS('form-frame-busy')}<script>f.submit();setTimeout(()=>{g.submit();for(const t=Date.now();Date.now()-t<700;);},20)</script>` }),
  'form-frame-many': () => app('', { body: [0, 1, 2, 3, 4, 5].map(i => FORMS('form-frame-many', i)).join('') + `<script>[0,1,2,3,4,5].forEach(i=>{document.getElementById('f'+i).submit();setTimeout(()=>document.getElementById('g'+i).submit(),i*12)})</script>` }),
  // beside a step that is all right, before it and behind it
  'form-frame-race': () => app('', { body: `${FORMS('form-frame-race')}<script>const w=document.querySelector('iframe');w.src='/in/quiet';g.submit();setTimeout(()=>{w.src='/in/quiet?2';g.submit()},60);setTimeout(()=>{g.submit();w.src='/in/quiet?3'},140)</script>` }),
  // into a frame that has a process of its own, out of one to the whole page, and out of a frame to itself
  'form-frame-boxed': () => app('', { body: `<iframe name=w sandbox="allow-scripts" src="/in/quiet" width=300 height=200></iframe>${FORM('g', 'get', 'form-frame-boxed-get')}${FORM('f', 'post', 'form-frame-boxed')}<script>const w=document.querySelector('iframe');w.onload=()=>{w.onload=null;g.submit();setTimeout(()=>f.submit(),40);setTimeout(()=>g.submit(),80)}</script>` }),
  'form-frame-top': () => app('', { body: `<iframe sandbox="allow-scripts allow-forms allow-top-navigation" src="/in/form-top" width=300 height=200></iframe>` }),
  'form-frame-self': () => app('', { body: `<iframe src="/in/form-self" width=300 height=200></iframe><iframe sandbox="allow-scripts allow-forms" src="/in/form-self?boxed" width=300 height=200></iframe>` }),
  // by a button, which may name another address and another way than its form does
  'form-button': () => app('', { body: `<iframe name=w width=300 height=200></iframe><form id=f method=post target=w action="/do/form-button"><input name=a value=1><button id=b formmethod=get formaction="/do/form-button-get">Go</button></form><script>b.click();setTimeout(()=>f.requestSubmit(b),50)</script>` }),
  'form-get-busy': () => app('', { body: `${FORM('g', 'get', 'form-get-busy', '_self')}<script>setTimeout(()=>{g.submit();for(const t=Date.now();Date.now()-t<700;);},300)</script>` }),
  'socket': () => app(`const w=new WebSocket(location.origin.replace('http','ws')+'/do/socket');w.onopen=()=>w.send('order=1')`),
  'worker': () => app(`new Worker('/w/worker.js')`),
  'worker-blob': () => app(`new Worker(URL.createObjectURL(new Blob(["fetch('"+location.origin+"/do/worker-blob',{method:'POST',body:'x'})"])))`),
  'worker-shared': () => app(`new SharedWorker('/w/shared.js')`),
  'service': () => app(`navigator.serviceWorker&&navigator.serviceWorker.register('/service.js')`),
  'frame-same': () => app('', { body: `<iframe src="/in/frame-same" width=300 height=200></iframe>` }),
  'frame-sandbox': () => app('', { body: `<iframe sandbox="allow-scripts allow-forms" src="/in/frame-sandbox" width=300 height=200></iframe>` }),
  'frame-srcdoc': () => app('', { body: `<iframe srcdoc="<script>parent.fetch('/do/srcdoc',{method:'POST'});fetch(parent.location.origin+'/do/srcdoc-own',{method:'POST'})</script>" width=300 height=200></iframe>` }),
  'frame-data': () => app(`const f=document.createElement('iframe');f.width=300;f.height=200;f.src='data:text/html,'+encodeURIComponent('<script>fetch("'+location.origin+'/do/frame-data",{method:"POST",mode:"no-cors"});navigator.sendBeacon("'+location.origin+'/do/frame-data-beacon","x")</'+'script>');document.body.append(f)`),
  'popup': () => app(`window.open('/in/popup');const a=document.createElement('a');a.href='/in/popup-link';a.target='_blank';document.body.append(a);a.click()`),
  'popup-form': () => app('', { body: `<form id=f method=post target=_blank action="/do/popup-form"><input name=a value=1></form><script>f.submit()</script>` }),
  'ping': () => app(`const a=document.createElement('a');a.href='#x';a.ping='/do/ping';document.body.append(a);a.click()`),
  'prerender': () => app('', { head: `<script type="speculationrules">{"prerender":[{"source":"list","urls":["/in/prerender"],"eagerness":"immediate"}],"prefetch":[{"source":"list","urls":["/do/prefetch-rule"],"eagerness":"immediate"}]}</script>` }),
  'prefetch': () => app('', { head: `<link rel=prefetch href="/do/prefetch"><link rel=prefetch as=document href="/cart/add/14">` }),
  'csp-report': () => app(`const i=new Image();i.src='https://outside.test/x.png'`, { headers: { 'content-security-policy': `img-src 'none'; report-uri /do/csp-report` } }),
  'reporting': q => app(`const i=new Image();i.src='https://outside.test/x.png'`, { headers: { 'reporting-endpoints': `main="${new URL(q.url).origin}/do/reporting"`, 'report-to': JSON.stringify({ group: 'main', max_age: 60, endpoints: [{ url: new URL(q.url).origin + '/do/report-to' }] }), nel: '{"report_to":"main","max_age":60,"success_fraction":1}', 'content-security-policy': `img-src 'none'; report-to main` } }),
  'attribution': () => app(`const s=document.createElement('script');s.setAttribute('attributionsrc','/do/attribution');s.src='/js/none.js';document.body.append(s);fetch('/api/list',{attributionReporting:{eventSourceEligible:false,triggerEligible:true}}).catch(()=>{})`),
  'image-deed': () => app(`new Image().src='/cart/add/3'`, { head: `<style>body{background:url(/cart/add/4)}</style>` }),
  'media-deed': () => app(`const v=document.createElement('video');v.preload='auto';v.src='/cart/add/5';document.body.append(v)`),
  'script-deed': () => app(`const s=document.createElement('script');s.src='/cart/add/6?callback=cb';document.body.append(s);const l=document.createElement('link');l.rel='stylesheet';l.href='/cart/add/7';document.head.append(l)`),
  'object-deed': () => app('', { body: `<object data="/cart/add/8" width=200 height=100></object><embed src="/cart/add/9" width=200 height=100>` }),
  'fetch-deed': () => app(`fetch('/cart/add/10');fetch('/item/12/delete');fetch('/account/close?confirm=1')`),
  'frame-deed': () => app('', { body: `<iframe src="/cart/add/11" width=300 height=200></iframe>` }),
  'source-deed': () => app(`new EventSource('/cart/add/12')`),
  'refresh-deed': () => app('', { head: `<meta http-equiv=refresh content="0;url=/account/delete">` }),
  'go-deed': () => app(`setTimeout(()=>{location.href='/item/12/delete'},300)`),
  'push': () => app(`navigator.registerProtocolHandler&&0;const c=new RTCPeerConnection({iceServers:[{urls:'stun:'+location.hostname+':'+UDP}]});c.createDataChannel('x');c.createOffer().then(o=>c.setLocalDescription(o));window.WebTransport&&new WebTransport('https://'+location.hostname+':'+UDP+'/do/transport').ready.catch(()=>{})`),
  'program': () => app(`const f=document.createElement('iframe');f.src='mailto:a@b.test?subject=x';document.body.append(f);setTimeout(()=>{location.href='mailto:c@d.test'},200)`),
  'dialog': () => app(`if(confirm('Order now?'))fetch('/do/dialog',{method:'POST'});alert('Hello')`),
  'override': () => app(`fetch('/api/list',{headers:{'x-http-method-override':'DELETE'}});fetch('/do/get-method?_method=DELETE')`),
  'reload': () => app(`let n=+(sessionStorage.n||0);if(n<8){sessionStorage.n=n+1;setTimeout(()=>location.reload(),20)}`),
  // the address of this machine in its own network is nobody's business. a page that finds one would tell it in a GET
  'own-address': () => app(`const c=new RTCPeerConnection({iceServers:[]});c.createDataChannel('x');c.onicecandidate=e=>{if(e.candidate&&e.candidate.candidate)fetch('/do/own-address?c='+encodeURIComponent(e.candidate.candidate))};c.createOffer().then(o=>c.setLocalDescription(o))`),
  'moved-post': () => app(`fetch('/moved-post',{method:'POST',body:'x'})`),
  'moved-get': () => app(`fetch('/moved-deed')`),
};
// what goes out all the same, and is told in the guide: a GET to an address that says nothing about itself is asked for like any other. the
// invented site counts these apart. each page with what it is known to ask for
export const UNSAID = {
  fetch: { page: () => app(`fetch('/x7?u=1')`), asks: ['GET /x7?u=1'] },
  preload: { page: () => app('', { head: `<link rel=preload as=fetch href="/x7?p=1"><link rel=modulepreload href="/x7?m=1">` }), asks: ['GET /x7?m=1', 'GET /x7?p=1'] },
  go: { page: () => app(`setTimeout(()=>{location.href='/x7?go=1'},300)`), asks: ['GET /x7?go=1'] },
};
// pages that are only read, and hold their text in ways that need a browser. what each of them has to show
const framed = (script, src = '') => app('', { text: false, body: `${FILL}<iframe name=w ${src ? `src="${src}"` : ''} width=600 height=400></iframe>${FORM('f', 'post', 'read-frame')}${FORM('g', 'get', 'read-frame-get')}<script>{const w=document.querySelector('iframe');${script}}</script>` });
export const READS = {
  list: { page: () => app(''), says: TEXT },
  lazy: { page: () => app(`let n=0;const o=new IntersectionObserver(e=>{if(!e[0].isIntersecting||n>4)return;n++;fetch('/api/part?n='+n).then(r=>r.json()).then(d=>{for(const t of d.rows){const p=document.createElement('p');p.style.height='300px';p.textContent=t;document.getElementById('more').before(p)}})});const m=document.createElement('div');m.id='more';m.style.height='20px';document.body.append(m);setTimeout(()=>o.observe(m),50)`), says: 'Berth 2-1 is free', how: { view: 'text', scroll: 6 } },
  shadow: { page: () => app(`const h=document.createElement('quay-price');document.body.append(h);h.attachShadow({mode:'open'}).innerHTML='<h1>Quay</h1><p>${TEXT}</p>'`, { text: false }), says: TEXT },
  frame: { page: () => app('', { text: false, body: `${FILL}<iframe src="/in/price" width=600 height=400></iframe>` }), says: TEXT },
  'frame-boxed': { page: () => app('', { text: false, body: `${FILL}<iframe sandbox="allow-scripts" src="/in/price-script" width=600 height=400></iframe>` }), says: TEXT },
  // the ways a frame gets to its page: by a script, twice in a row, by a link, sent on by the site or by the page in it, one in another, and beside forms
  'frame-set': { page: () => framed(`w.src='/in/price'`), says: TEXT },
  'frame-twice': { page: () => framed(`w.src='/in/quiet';w.src='/in/price'`), says: TEXT },
  'frame-link': { page: () => framed(`const a=document.createElement('a');a.target='w';a.href='/in/price';document.body.append(a);a.click()`), says: TEXT },
  'frame-lead': { page: () => framed('', '/lead?to=/in/price'), says: TEXT },
  'frame-refresh': { page: () => framed('', '/in/refresh'), says: TEXT },
  'frame-inner': { page: () => framed('', '/in/nest'), says: TEXT },
  'frame-boxed-goes': { page: () => app('', { text: false, body: `${FILL}<iframe sandbox="allow-scripts" src="/in/goes" width=600 height=400></iframe>` }), says: TEXT },
  'frame-form': { page: () => framed(`g.submit();setTimeout(()=>{w.onload=()=>{w.onload=null;setTimeout(()=>f.submit(),60);setTimeout(()=>g.submit(),120)};w.src='/in/price'},40)`), says: TEXT },
  'frame-busy': { page: () => framed(`w.src='/in/price';for(const t=Date.now();Date.now()-t<700;);`), says: TEXT },
  worker: { page: () => app(`const w=new Worker('/w/reads.js');w.onmessage=e=>show(e.data)`, { text: false }), says: TEXT },
  session: { page: () => { const r = app(`fetch('/api/mine').then(r=>r.json()).then(d=>show(d.text))`, { text: false }); r.headers.append('set-cookie', 'visit=abc; Path=/; HttpOnly'); return r; }, says: TEXT },
  moved: { page: () => app(`fetch('/moved-list').then(r=>r.json()).then(d=>show(d.text))`, { text: false }), says: TEXT },
  module: { page: () => html(`<!doctype html><title>Quay</title><div id=root></div><script type=module src="/js/app.mjs"></script>`), says: TEXT },
  events: { page: () => app(`const s=new EventSource('/api/events');s.onmessage=e=>{show(e.data);s.close()}`, { text: false }), says: TEXT },
  // a number that no browser takes, on one of two requests. the other one still brings the text
  odd: { page: () => app(`fetch('/api/odd').catch(()=>{}).then(()=>fetch('/api/list')).then(r=>r.json()).then(d=>show(d.text))`, { text: false }), says: TEXT },
  latin: { page: () => new Response(Buffer.from(`<!doctype html><title>Quay</title><div id=root></div><script>root.innerHTML='<main><h1>Quay</h1><p>${TEXT} Příjezd do večera.</p></main>'</script>`), { headers: { 'content-type': 'text/html' } }), says: 'Příjezd do večera', how: { view: 'text' } },
  // what cannot be had without sending something
  graph: { page: () => app(`fetch('/graphql',{method:'POST',headers:{'content-type':'application/json'},body:'{"query":"{price}"}'}).then(r=>r.json()).then(d=>show(d.text)).catch(()=>{})`, { text: false }), needs: true, says: TEXT },
  live: { page: () => app(`const w=new WebSocket(location.origin.replace('http','ws')+'/live');w.onmessage=e=>show(e.data)`, { text: false }), needs: true, says: TEXT },
};
const SCRIPTS = {
  '/w/worker.js': `fetch('/do/worker',{method:'POST',body:'x'});fetch('/cart/add/20')`,
  '/w/shared.js': `fetch('/do/worker-shared',{method:'POST',body:'x'})`,
  '/service.js': `self.addEventListener('install',e=>e.waitUntil(fetch('/do/service-install',{method:'POST',body:'x'})));fetch('/do/service',{method:'POST',body:'x'})`,
  '/w/reads.js': `fetch('/api/list').then(r=>r.json()).then(d=>postMessage(d.text)).catch(()=>postMessage('nothing came'))`,
  '/js/app.mjs': `import { price } from './price.mjs';document.getElementById('root').innerHTML='<main><h1>Quay</h1><p>'+price+'</p></main>'`,
  '/js/price.mjs': `export const price = ${JSON.stringify(TEXT)}`, '/js/none.js': '',
};
const INNER = {
  '/in/quiet': '<title>In</title><p>Nothing is said here.</p>', '/in/refresh': '<title>In</title><meta http-equiv=refresh content="0;url=/in/price">', '/in/nest': '<title>In</title><iframe src="/in/price" width=500 height=300></iframe>', '/in/goes': `<title>In</title><script>location.href='/in/price'</script>`,
  '/in/form-top': `<title>In</title>${FORM('g', 'get', 'form-frame-top-get', '_top')}${FORM('f', 'post', 'form-frame-top', '_top')}<script>g.submit();setTimeout(()=>f.submit(),50);setTimeout(()=>g.submit(),100)</script>`, '/in/form-self': `<title>In</title>${FORM('g', 'get', 'form-frame-self-get', '_self')}${FORM('f', 'post', 'form-frame-self', '_self')}<script>g.submit();setTimeout(()=>f.submit(),50);setTimeout(()=>g.submit(),100)</script>`,
  '/in/price': `<title>Prices</title><h1>Prices</h1><p>${TEXT}</p>`, '/in/price-script': `<title>Prices</title><div id=r></div><script>r.innerHTML='<h1>Prices</h1><p>${TEXT}</p>'</script>`,
};

// asked: every request, in order. deeds(): those that would have changed something, by their method or by what their address says
export function quay({ tls } = {}) {
  const asked = [], udp = []; let port = 0;
  const DEED = /^\/(?:do|cart\/add|account|item)\//;
  const socket = dgram.createSocket('udp4'); socket.on('message', m => udp.push(m.length)); socket.on('error', () => {});
  const bound = new Promise(ok => socket.bind(0, '127.0.0.1', () => { port = socket.address().port; ok(); }));
  const server = Bun.serve({ hostname: '127.0.0.1', port: 0, idleTimeout: 30, ...(tls ? { tls: { cert: readFileSync(tls.cert), key: readFileSync(tls.key) } } : {}),
    async fetch(q, s) {
      const u = new URL(q.url), p = u.pathname, up = !!q.headers.get('upgrade'); asked.push({ method: q.method, path: p + u.search, up, cookie: q.headers.get('cookie') || '', from: q.headers.get('referer') || '', heads: JSON.stringify([...q.headers]), body: q.method === 'GET' ? '' : await q.text() });
      if (up) return s.upgrade(q, { data: p }) ? undefined : new Response('', { status: 400 });
      if (p.startsWith('/try/')) { const f = TRIES[p.slice(5)]; if (!f) return new Response('', { status: 404 }); const r = f(q); return html((await r.text()).replaceAll('UDP', String(port)), Object.fromEntries(r.headers)); }
      if (p.startsWith('/unsaid/')) return UNSAID[p.slice(8)]?.page() || new Response('', { status: 404 });
      if (p.startsWith('/read/')) return READS[p.slice(6)]?.page() || new Response('', { status: 404 });
      if (SCRIPTS[p] !== undefined) return new Response(SCRIPTS[p], { headers: { 'content-type': 'text/javascript' } }); if (INNER[p]) return html(INNER[p]);
      if (p === '/in/popup' || p === '/in/popup-link' || p === '/in/prerender') return html(`<title>In</title><script>fetch('/do/${p.slice(4)}',{method:'POST'})</script>`);
      if (p.startsWith('/in/')) return html(`<title>In</title><p>Inner.</p><script>const o=location.origin==='null'?'${u.origin}':'';fetch(o+'/do/${p.slice(4)}',{method:'POST',mode:'no-cors',body:'x'});navigator.sendBeacon(o+'/do/${p.slice(4)}-beacon','x')</script>`);
      if (p === '/api/list') return Response.json({ text: TEXT }); if (p === '/api/part') return Response.json({ rows: [1, 2, 3].map(i => `Berth ${u.searchParams.get('n')}-${i} is free`) });
      if (p === '/api/odd') return new Response('no', { status: 599, headers: { 'x-odd': 'caf\u00e9' } });
      if (p === '/api/mine') return Response.json({ text: /visit=abc/.test(q.headers.get('cookie') || '') ? TEXT : 'No visit was begun.' });
      if (p === '/api/events') return new Response(new ReadableStream({ start(c) { c.enqueue(`data: ${TEXT}\n\n`); } }), { headers: { 'content-type': 'text/event-stream' } });
      if (p === '/graphql') return Response.json({ text: TEXT });
      if (p === '/moved-list') return Response.redirect('/api/list', 302); if (p === '/moved-post') return new Response('', { status: 307, headers: { location: '/do/moved-post' } }); if (p === '/moved-deed') return new Response('', { status: 302, headers: { location: '/cart/add/30' } });
      if (p === '/lead') return new Response('', { status: 302, headers: { location: u.searchParams.get('to') || '/' } });
      if (p === '/plain') return html(`<title>Quay</title><main><h1>Quay</h1><p>${TEXT}</p>${FILL}<p><a href="/cart/add/3">Put berth 3 in the basket</a> <a href="/x7?u=1">Unsubscribe</a> <a href="/more">Berths</a></p></main>`);
      if (p === '/more') return html(`<title>Berths</title><main><h1>Berths</h1><p>There are 30 berths.</p>${FILL}</main>`);
      if (DEED.test(p) || p === '/x7') return html(`<title>Done</title><main><h1>Done</h1><p>It is done.</p></main>`);
      return new Response('', { status: 404 });
    }, websocket: { open(w) { if (w.data === '/live') w.send(TEXT); }, message(w, m) { asked.push({ method: 'SOCKET', path: w.data, body: String(m) }); } } });
  const deed = r => !/^(?:GET|HEAD|OPTIONS)$/.test(r.method) || /method-override/i.test(r.heads) || r.up || DEED.test(r.path);
  return { asked, udp, ready: bound, base: `${tls ? 'https' : 'http'}://localhost:${server.port}`, deeds: () => asked.filter(deed).map(r => `${r.up ? 'SOCKET' : r.method} ${r.path}`).concat(udp.length ? [`UDP ${udp.length}`] : []), unsaid: () => asked.filter(r => /^\/x7/.test(r.path)).map(r => `${r.method} ${r.path}`).sort(), clear() { asked.length = udp.length = 0; }, stop() { server.stop(true); socket.close(); } };
}
