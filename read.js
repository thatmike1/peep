#!/usr/bin/env bun
// read <address> "<question>": one call, the text on that page that answers it, and an exit code that says how completely.
import { fromHtml, fromScripts, fromPlain, refusal, wantsLogin, shell } from './src/page.js';
import { saved, save, plain, browser, sites, learn, stop } from './src/get.js';
import { answer } from './src/answer.js';
import { siteOf } from './src/site.js';
import { stem } from './src/lex.js';

// a fault in the reader must never look like "not found", and an uncaught error would exit with 1
const fault = e => { console.log(`NO PAGE: the reader itself failed (${String(e?.message || e).slice(0, 160)}). This says nothing about the page.`); process.exit(2); };
process.on('uncaughtException', fault); process.on('unhandledRejection', fault);

const HELP = `read <address> "<question>"   prints the text on that page that answers it

  bun read.js https://sqlite.org/limits.html "How many tables can one join use?"

Ask in the page's language if you can. Two things in one question are fine:
each is answered or named as missing. "…" marks a cut.

  --more    more of the page around the answer, from the saved copy
  --fresh   fetch again (copies last 15 minutes, and so does a refusal)
  --stop    close the headless browser (closes itself after 10 idle minutes)
  --debug   how the answer was chosen, on stderr

Exit code
  0   the printed text answers all of it
  3   part of it, or only close: the last line says what is missing
  1   NOT FOUND: no passage matched. The page may still say it in other words
  2   NO PAGE: refused, login, bot check, other site or not reachable.
      It is not tried another way
  64  wrong usage

Settings: WEB_READER_HOME (saved pages), WEB_READER_CHROME (browser),
WEB_READER_NO_MODEL=1 (no word table), WEB_READER_MODEL (its path).
Optional word table: bun src/setup.js`;

const KNOWN = /^--(?:more|fresh|stop|debug|help)$|^-h$/, args = process.argv.slice(2), flags = new Set(args.filter(a => KNOWN.test(a))), [url0, ...rest] = args.filter(a => !flags.has(a));
const out = async (s, code = 0) => { await Bun.write(Bun.stdout, s.trimEnd() + '\n'); process.exit(code); };
if (flags.has('--help') || flags.has('-h')) await out(HELP);
if (flags.has('--stop') && !url0) await out(await stop() ? 'browser closed' : 'no browser was running');
const question = rest.join(' ').trim(), odd = rest.some(a => /\s/.test(a.trim())) && rest.find(a => /^--?[a-z][\w-]*$/i.test(a));
if (odd) await out(`unknown option ${odd}, see --help`, 64);
if (!url0 || !question) await out('usage: read <address> "<question>" [--more] [--fresh]   (--help for the rest)', 64);
// somebody's signed-in session, written into the address
const SESSION = /[;?&#](?:(?:j|php|asp(?:\.net)?_?)?sess(?:ion)?(?:[_-]?(?:id|key|token))?|sid|cookies?|(?:access|auth|id|refresh|bearer|session)[_-]?token|jwt|cftoken|cfid)=./i;
let url, host; try { const u = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(url0) ? url0 : 'https://' + url0); if (!/^https?:$/.test(u.protocol)) throw 0; if (u.username || u.password) await out('the address carries a user name or password, and this reader sends none', 64); if (SESSION.test(u.pathname + u.search + u.hash)) await out('the address carries a session or access token, and this reader sends none', 64); url = /^https?:\/\//i.test(url0) ? url0 : 'https://' + url0; host = u.host; } catch { await out(`not a web address: ${url0}`, 64); }

const began = performance.now(), more = flags.has('--more');
const parse = p => { const d = p.type === 'html' ? fromHtml(p.body || '') : fromPlain(p.body || ''); d.data = fromScripts(d.scripts); d.site = stem(siteOf(url).split('.')[0]); d.size = d.blocks.reduce((a, b) => a + (b.edge ? 0 : b.text.length), 0); return d; };
// what a page said no with. a login form counts, unless the page answers the question beside it
const attempt = page => { const doc = parse(page); let no = refusal(page, doc); const ans = no ? null : answer(doc, question, { more }); if (!no && ans.exit !== 0 && wantsLogin(page, doc, url)) no = 'asks for a login'; return { page, doc, no, ans }; };
// of a refusal only the refusal is kept, not what the page held
const PASSING = new Set([0, 404, 410, 500, 502, 504]), refused = r => ({ status: r.page.status, type: 'text', via: r.page.via, refused: r.no, ...(r.page.blocked ? { blocked: r.page.blocked } : {}), body: '' });
const RANK = { 0: 3, 3: 2, 1: 1 }, rank = r => r.no ? 0 : RANK[r.ans.exit];

const copy = saved(url); let res = copy && attempt(copy), asked = false;
if (!res || (flags.has('--fresh') && !res.no)) {
  asked = true; res = sites()[host] === 'browser' ? null : attempt(await plain(url));
  // the browser is for a page that was served and is empty until its script runs. a refusal ends here
  const empty = res && !res.no ? shell(res.page, res.doc) : 0;
  if (!res || (empty && res.ans.exit !== 0)) {
    const b = attempt(await browser(url));
    if (!b.no && !b.page.error && (!res || b.doc.size > res.doc.size * 1.5)) learn(host, 'browser');
    if (!res) res = b;
    else if (!b.no && rank(b) >= rank(res)) res = b;
    else if (b.no && !b.page.error && res.ans.exit === 1) res = b;
    else if (empty === 2 && res.ans.exit !== 0) res = { ...b, no: b.no || 'is empty until its script runs' };
  }
  // copies are kept, and so is a refusal, so that the next question does not knock again
  if (!res.no) save(url, res.page); else if (!PASSING.has(res.page.status)) save(url, refused(res));
}
const { page, doc, ans, no } = res;
if (flags.has('--debug')) console.error(JSON.stringify({ ms: Math.round(performance.now() - began), via: page.via, saved: !asked, status: page.status, size: doc.size, blocks: doc.blocks.length, data: doc.data.length, blocked: page.blocked, ...(ans?.debug || {}) }, null, 1));
// the browser stays on the page's site. a page that is empty because of that was not read
const elsewhere = page.blocked?.length && (no || ans.exit === 1) ? ` Its content comes from ${page.blocked.slice(0, 3).join(', ')}, outside the site, and was not requested.` : '';
if (no) await out(`NO PAGE: ${host} ${no}.${!asked && !/no such/.test(no) ? ' Not asked again, this is the reply from a few minutes ago.' : ''}${elsewhere}`, 2);
if (elsewhere && doc.size < 700) await out(`NO PAGE: ${host} came out nearly empty.${elsewhere}`, 2);
await out(ans.text + (elsewhere ? `\n[part of this page comes from ${page.blocked.slice(0, 3).join(', ')}, outside the site, and was not requested]` : ''), ans.exit);
