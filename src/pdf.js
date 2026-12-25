// the text of a pdf, page by page, with poppler's pdftotext. the file goes in through a pipe and its text comes out of one: nothing is
// written down, no link in it is followed and no script in it is run
import { readScans } from './ocr.js';

const has = name => !!Bun.which(name, { PATH: process.env.PATH });
async function run(cmd, bytes, signal, most) {
  const p = Bun.spawn(cmd, { stdin: bytes, stdout: 'pipe', stderr: 'ignore', signal, killSignal: 'SIGKILL' }), got = []; let n = 0;
  for await (const c of p.stdout) { n += c.length; if (n > most) { p.kill('SIGKILL'); return { over: true }; } got.push(c); } const code = await p.exited; return { code, out: Buffer.concat(got) };
}
// the pages that hold a picture and not one word of text: scans. pdftotext passes over them without a sound, so whoever reads the rest has to
// be told. a page with nothing on it at all is just a blank page. pdfimages comes in the same package. without it nobody can tell the one from
// the other, and that is said as well: { scans } are pictures for sure, { bare } may be
const wordless = sheets => sheets.map((t, i) => /\p{L}/u.test(t) ? 0 : i + 1).filter(Boolean), sheetsOf = text => { const pages = text.split('\f'); if (pages.length > 1 && !pages.at(-1).trim()) pages.pop(); return pages; };
async function pictured(bytes, bare, signal) {
  if (!has('pdfimages')) return { bare }; try { const r = await run(['pdfimages', '-list', '-'], bytes, signal, 2e7); if (r.over || r.code) return { bare }; const big = new Set([...r.out.toString('latin1').matchAll(/^\s*(\d+)\s+\d+\s+(?:image|stencil)\s+(\d+)\s+(\d+)/gm)].filter(m => m[2] * m[3] > 4e4).map(m => +m[1])); const scans = bare.filter(n => big.has(n)); return scans.length ? { scans } : {}; } catch { return { bare }; }
}
export async function scansOf(bytes, text, signal) { const sheets = sheetsOf(text), bare = wordless(sheets); return !bare.length || bare.length === sheets.length ? {} : pictured(bytes, bare, signal); }

// { body, scans?, bare?, told? }, or { error, passing? }. passing: the trouble is on this machine and says nothing about the file
export async function pdfText(bytes, { signal, most = 25e6, ocr = false } = {}) {
  if (!has('pdftotext')) return { error: 'is a PDF and pdftotext is not installed (package poppler or poppler-utils)', passing: true };
  const r = await run(['pdftotext', '-enc', 'UTF-8', '-', '-'], bytes, signal, most); if (r.over) return { error: `is too big to read (over ${most / 1e6} MB of text)` }; if (signal?.aborted) return { error: 'timed out', passing: true };
  if (r.code && !r.out.length) return { error: 'is a PDF that pdftotext could not convert', passing: true };
  const body = new TextDecoder().decode(r.out), sheets = sheetsOf(body), bare = wordless(sheets), all = bare.length === sheets.length; if (!bare.length) return { body };
  if (!ocr) return all ? { body } : { body, ...await pictured(bytes, bare, signal) };
  const found = await pictured(bytes, bare, signal), pages = found.scans || found.bare || [], got = await readScans(bytes, sheets, pages, signal), left = pages.filter(n => !got.read.includes(n));
  return { body: sheets.join('\f'), ...(left.length && !(all && !got.read.length) ? found.scans ? { scans: left } : { bare: left } : {}), ...(got.told.length ? { told: got.told } : {}) };
}
