// a page that is already on this machine, from a file or from standard input. nothing here reaches the network: no address is
// opened, no script is run, no browser is started, and nothing of it is kept in the cache.
import { scansOf } from './pdf.js';
import { statSync, realpathSync } from 'fs';
import { pathToFileURL } from 'url';
import { textOf } from './get.js';
import { isZip, officeText } from './office.js';
import { named } from './tell.js';

const MOST = 25e6, big = `is too big to read (over ${MOST / 1e6} MB)`;
// at most so many bytes, and never the rest of an endless pipe
async function bytes(stream, most) { const got = []; let n = 0; for await (const c of stream) { n += c.length; if (n > most) return null; got.push(c); } return Buffer.concat(got); }
const decode = b => b[0] === 0xff && b[1] === 0xfe ? new TextDecoder('utf-16le').decode(b) : b[0] === 0xfe && b[1] === 0xff ? new TextDecoder('utf-16be').decode(b) : textOf(b, '');
// what kind of text it is shows in the text, whatever the file is called
const NAMES = 'html|head|body|title|meta|link|base|style|script|noscript|template|header|footer|nav|main|article|section|aside|search|hgroup|address|div|h[1-6]|p|ul|ol|li|dl|dt|dd|menu|table|caption|thead|tbody|tfoot|tr|td|th|form|fieldset|legend|label|input|button|select|textarea|details|summary|dialog|figure|figcaption|picture|img|video|audio|iframe|svg|canvas|pre|blockquote|hr|br|a|abbr|b|bdi|cite|code|dfn|em|i|kbd|mark|q|s|samp|small|span|strong|sub|sup|time|u|var|center|font|slot';
// a piece of a page may begin with any of these, or with some words before its first block
const OPENS = new RegExp('^\\s*(?:<\\?xml[^>]*>\\s*)?(?:<!--[^]*?-->\\s*)*<(?:!doctype\\s+html|(?:' + NAMES + ')(?=[\\s/>]))', 'i'), TAGGED = /^\s*<(header|footer|nav|main|article|section|aside|div|h[1-6]|p|ul|ol|table)(?:\s[^<>]*)?>[^]*?<\/\1\s*>/im;
const isHtml = (name, text) => /\.x?html?$/i.test(name) || !/\.(?:md|markdown|txt|text|log|csv|json|vtt|srt)$/i.test(name) && (OPENS.test(text.slice(0, 20000)) || TAGGED.test(text.slice(0, 20000)));
export async function pageFrom(path) {
  const std = path === '-', called = () => std ? 'standard input' : named(path, 'the file'), fail = why => { throw new Error(why); }; let b, url = 'file:///dev/stdin', name = '';
  if (std) { if (process.stdin.isTTY) fail('--file - reads standard input, and nothing is piped in'); b = await bytes(Bun.stdin.stream(), MOST); }
  else {
    let s; try { path = realpathSync(path); s = statSync(path); } catch (e) { fail(e.code === 'ENOENT' ? `there is no file ${named(path, 'of that name')}` : `${called()} cannot be opened`); }
    if (!s.isFile()) fail(`${called()} is not a file`); if (s.size > MOST) fail(`${called()} ${big}`); try { b = Buffer.from(await Bun.file(path).arrayBuffer()); } catch { fail(`${called()} cannot be read`); } url = pathToFileURL(path).href; name = path;
  }
  if (!b) fail('standard input ' + big); if (!b.length) fail(`${called()} is empty`);
  if (b.subarray(0, 1024).includes('%PDF-')) {
    if (!Bun.which('pdftotext')) fail('it is a PDF and pdftotext is not installed (package poppler or poppler-utils)');
    const p = Bun.spawn(['pdftotext', '-enc', 'UTF-8', '-', '-'], { stdin: b, stdout: 'pipe', stderr: 'ignore', signal: AbortSignal.timeout(20e3), killSignal: 'SIGKILL' }), text = await bytes(p.stdout, MOST); if (!text) { p.kill('SIGKILL'); fail(`its text ${big}`); }
    if (await p.exited && !text.length) fail('it is a PDF that pdftotext could not convert'); const body = new TextDecoder().decode(text), scans = await scansOf(b, body, AbortSignal.timeout(20e3)); return { status: 200, type: 'pdf', body, via: std ? 'stdin' : 'file', url, ...scans };
  }
  if (isZip(b)) { const r = officeText(b); if (r.error) fail(`${called()} ${r.error}`); return { status: 200, ...r, via: std ? 'stdin' : 'file', url }; }
  const text = decode(b).replace(/^\ufeff/, ''); if (text.slice(0, 4000).includes('\0')) fail(`${called()} is not text, html, PDF, docx or epub`);
  return { status: 200, type: isHtml(name, text) ? 'html' : 'text', body: text, via: std ? 'stdin' : 'file', url };
}
