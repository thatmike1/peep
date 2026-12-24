// a no that a page meets while it runs in the browser holds for the rest of that run: the same address is not asked for a second time, by no
// method, frame or worker, and a site that says "too many" is left alone. it is counted at the server. a form that sends itself off as soon
// as the page stands goes nowhere and takes nothing down. without a browser on this machine there is nothing here to look at
import { afterAll, beforeAll, expect, setDefaultTimeout, test } from 'bun:test';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'fs';
import { tmpdir } from 'os';
setDefaultTimeout(90e3);
const ROOT = import.meta.dir + '/..', CHROME = ['google-chrome-stable', 'google-chrome', 'chromium', 'chromium-browser'].some(c => Bun.which(c)), log = []; let dir, s, A;
const html = (b, status = 200) => new Response('<!doctype html><meta charset=utf-8><link rel=icon href="data:,">' + b, { status, headers: { 'content-type': 'text/html' } }), P = '<h1>Mill</h1><p>The mill opens daily at 09:45 and grinds until the wheel stops in the evening.</p>', S = x => html(P + `<script>const say=t=>document.body.insertAdjacentHTML('beforeend','<p class=done>'+t+'</p>');${x}</script>`);
const FORM = more => html(P + `<form method=post action=/send ${more}><input name=a value=1></form>${more ? '<iframe name=f></iframe>' : ''}<script>document.forms[0].submit();setTimeout(()=>document.body.insertAdjacentHTML('beforeend','<p>done stayed</p>'),50)</script>`);
const PAGES = {
  retry: [() => S(`(async()=>{let r=await fetch('/x403');await r.text();const a=r.status;r=await fetch('/x403');say('done '+a+' '+r.status)})()`), ['GET /x403'], 'done 403 403'],
  methods: [() => S(`(async()=>{await(await fetch('/m403')).text();const o=[];for(const m of ['HEAD','POST','GET'])o.push((await fetch('/m403#'+m,{method:m})).status);say('done '+o.join())})()`), ['GET /m403'], 'done 403,403,403'],
  slow: [() => S(`(async()=>{await(await fetch('/s429')).text();await fetch('/other').catch(()=>0);say('done after')})()`), ['GET /s429'], 'done after'],
  led: [() => S(`(async()=>{await(await fetch('/b403')).text();await fetch('/to').catch(()=>0);say('done led')})()`), ['GET /b403', 'GET /to'], 'done led'],
  // two that go out together: the second one is on its way before the first no has come back, and both are counted here for what they are
  both: [() => S(`(async()=>{const r=await Promise.all(['a','b'].map(x=>fetch('/c403',{cache:'no-store',headers:{x}})));const z=await fetch('/c403');say('done '+r.map(x=>x.status)+' '+z.status)})()`), ['GET /c403', 'GET /c403'], 'done 403,403 403'],
  // the second step never comes: its words stand in the script and nowhere on the page
  halts: [() => S(`(async()=>{await(await fetch('/h403')).text();await new Promise(()=>{});say('done never')})()`), ['GET /h403'], null],
  frame: [() => S(`const add=()=>new Promise(k=>{const f=document.createElement('iframe');f.src='/f403';f.onload=f.onerror=k;document.body.append(f);setTimeout(k,900)});(async()=>{await add();await add();say('done frames')})()`), ['GET /f403'], 'done frames'],
  worker: [() => S(`const w=new Worker('/w.js');w.onmessage=e=>say('done '+e.data)`), ['GET /w.js', 'GET /w403'], 'done 403 403'],
  fine: [() => S(`(async()=>{const o=[];for(const u of ['/ok','/ok','/n404','/n404']){const r=await fetch(u,{cache:'no-store'});await r.text();o.push(r.status)}say('done '+o.join())})()`), ['GET /ok', 'GET /ok', 'GET /n404', 'GET /n404'], 'done 200,200,404,404'],
  form: [() => FORM(''), [], 'done stayed'], framed: [() => FORM('target=f'), [], 'done stayed'] };
// what a page really shows as its last step: an element of the page with these words, and never the words of its script
const last = body => [...(body || '').replace(/<script\b[^]*?<\/script>/gi, '').matchAll(/<p(?: class="?done"?)?>(done [^<]*)<\/p>/g)].map(m => m[1]);
const OTHER = { '/to': () => new Response('', { status: 302, headers: { location: '/b403' } }), '/w.js': () => new Response(`(async()=>{const a=await fetch('/w403');await a.text();const b=await fetch('/w403');postMessage(a.status+' '+b.status)})()`, { headers: { 'content-type': 'text/javascript' } }), '/n404': () => new Response('no', { status: 404 }), '/ok': () => new Response('fine'), '/other': () => new Response('fine') };
beforeAll(() => { dir = mkdtempSync(tmpdir() + '/web-reader-rd-'); s = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch(q) { const at = new URL(q.url).pathname, no = /(403|429)/.exec(at); log.push(q.method + ' ' + at); return no ? at[1] === 'f' ? html('no', 403) : new Response('no', { status: +no[1] }) : PAGES[at.slice(1)]?.[0]() || OTHER[at]?.() || new Response('?', { status: 404 }); } }); A = `http://127.0.0.1:${s.port}/`; });
afterAll(() => { s.stop(true); rmSync(dir, { recursive: true, force: true }); });
// each page is opened in a program of its own, which ends its browser
const open = async name => { const from = log.length, home = `${dir}/${name}`, src = `import { browser, stop } from ${JSON.stringify(ROOT + '/src/get.js')}; import { mkdirSync } from 'fs'; mkdirSync(process.env.WEB_READER_HOME + '/pages', { recursive: true, mode: 0o700 }); const p = await browser(process.argv[1], { forced: true, limit: 15e3, wait: ${/^(?:form|framed|halts)$/.test(name) ? 300 : "'.done'"} }); console.log(JSON.stringify({ status: p.status, error: p.error, body: p.body })); await stop(); process.exit(0);`;
  const c = Bun.spawn([process.execPath, '-e', src, A + name], { env: { ...process.env, WEB_READER_HOME: home, WEB_READER_NO_MODEL: '1' }, stdout: 'pipe', stderr: 'pipe' }), out = await new Response(c.stdout).text(), err = await new Response(c.stderr).text(); await c.exited; const f = home + '/chrome.pid', pid = existsSync(f) ? +readFileSync(f, 'utf8') : 0; for (let n = 0; pid && n < 100 && existsSync('/proc/' + pid); n++) await Bun.sleep(50); return { ...JSON.parse(out || JSON.stringify({ error: err })), asked: log.slice(from + 1), left: !!pid && existsSync('/proc/' + pid) }; };
for (const [name, [, asked, said]] of Object.entries(PAGES)) test.skipIf(!CHROME)(`a page that runs: ${name}`, async () => { const p = await open(name); expect([p.error, p.asked, /09:45/.test(p.body), last(p.body), p.left]).toEqual([undefined, asked, true, said ? [said] : [], false]); if (!said) expect(p.body).toContain('done never'); });
