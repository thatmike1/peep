#!/usr/bin/env bun
// read <address> "<question>": one call, the passage that answers it, or one line saying it isn't there.
import { fromHtml, fromScripts, fromPlain } from './src/page.js';
import { rank, pickTable, parseQuestion } from './src/rank.js';
import { saved, save, plain, browser, sites, learn, stop } from './src/get.js';
import { answer } from './src/answer.js';
const args = process.argv.slice(2), flags = new Set(args.filter(a => /^--(more|fresh|stop|debug)$/.test(a))), [url0, ...rest] = args.filter(a => !flags.has(a));
const out = (s, code = 0) => { process.stdout.write(s.trimEnd() + '\n'); process.exit(code); };
if (flags.has('--stop')) out(await stop() ? 'browser closed' : 'no browser was running');
const question = rest.join(' ');
if (!url0 || !question) out('usage: read <address> "<question>" [--more] [--fresh]   (--stop closes the browser)', 64);
const url = /^https?:\/\//.test(url0) ? url0 : 'https://' + url0, host = new URL(url).host, T = performance.now();
const WALL = /verify (?:that )?you(?:'| a)re (?:a )?human|are you a robot|prove your humanity|checking your browser|captcha|you(?:'ve| have) been blocked|access denied|enable javascript and cookies|just a moment/i;
const parse = p => { const d = p.type === 'html' ? fromHtml(p.body) : fromPlain(p.body); d.data = fromScripts(d.scripts); d.size = d.blocks.reduce((a, b) => a + (b.edge ? 0 : b.text.length), 0); return d; };
const refused = (p, d) => p.error || p.status >= 400 || (d.size < 1500 && WALL.test(d.title + ' ' + d.blocks.map(b => b.text).join(' ')));
const attempt = p => { const doc = parse(p); return { p, doc, no: refused(p, doc), ans: refused(p, doc) ? null : answer(doc, question, { rank, pickTable, parseQuestion }, flags.has('--more')) }; };

let page = flags.has('--fresh') ? null : saved(url), res;
if (page) res = attempt(page);
else {
  const how = sites()[host];
  if (how !== 'browser') { page = await plain(url); res = attempt(page); }
  // a real browser only when the plain copy was refused, or is an empty shell without the answer
  const shell = res && !res.no && !res.ans.found && page.type === 'html' && res.doc.size < 2500 && res.doc.scripts.length + (page.body.match(/<script/g) || []).length > 1;
  if (!res || (res.no && !page.error && page.status !== 404) || shell) {
    const b = await browser(url), r2 = attempt(b);
    if (!r2.no || !res || res.no || res.doc.size < 300) { if (!r2.no) learn(host, 'browser'); res = r2; page = b; }
  }
  if (!res.no) save(url, page);
}
if (flags.has('--debug')) console.error({ ms: performance.now() - T | 0, via: page.via, saved: !!page.saved, status: page.status, size: res.doc.size, blocks: res.doc.blocks.length, data: res.doc.data.length, ...(res.ans?.debug || {}) });
if (res.no) out(`NO PAGE: ${host} ${page.error || (page.status >= 400 ? 'answered ' + page.status : 'shows a bot check')}${page.via === 'browser' ? ', also in a browser' : ''}.`, 2);
out(res.ans.text, res.ans.found ? 0 : 1);
