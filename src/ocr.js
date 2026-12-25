// words read off a picture, on this machine and only when it is asked for. tesseract does it, if it is here already: nothing is installed,
// no language is downloaded, and it is given the picture itself and never an address or a path, because it can open both. what it reads is
// a guess at letters, so it comes with how sure it was and in which languages it can guess at all
const PAGES = 20, LONG = 3500, EACH = 45e3, PIXELS = 60e6, SURE = 55, TEXT = 4e6;
const env = () => ({ PATH: process.env.PATH || '', LANG: 'C.UTF-8', OMP_THREAD_LIMIT: '1', ...(process.env.TESSDATA_PREFIX ? { TESSDATA_PREFIX: process.env.TESSDATA_PREFIX } : {}), ...(process.env.HOME ? { HOME: process.env.HOME } : {}) });

// what is said of a pdf that holds pictures of its pages and no words. the site refused nothing, so a call that reads pictures goes on from it
export const SCAN = 'sent a PDF without any text in it, probably a scan';
export const reads = () => !!Bun.which('tesseract', { PATH: process.env.PATH }), draws = () => !!Bun.which('pdftoppm', { PATH: process.env.PATH });
async function run(cmd, input, signal, most) {
  const till = AbortSignal.any([AbortSignal.timeout(EACH), ...(signal ? [signal] : [])]);
  try { const p = Bun.spawn(cmd, { stdin: input, stdout: 'pipe', stderr: 'ignore', env: env(), signal: till, killSignal: 'SIGKILL' }), got = []; let n = 0; for await (const c of p.stdout) { n += c.length; if (n > most) { p.kill('SIGKILL'); return null; } got.push(c); } return await p.exited ? null : Buffer.concat(got); } catch { return null; }
}
const NAMES = { eng: 'English', ces: 'Czech', slk: 'Slovak', deu: 'German', fra: 'French', spa: 'Spanish', ita: 'Italian', pol: 'Polish', por: 'Portuguese', nld: 'Dutch', ukr: 'Ukrainian', rus: 'Russian', jpn: 'Japanese', chi_sim: 'Chinese', chi_tra: 'Chinese', kor: 'Korean' };
let known; export async function languages(signal) {
  if (known) return known; const out = await run(['tesseract', '--list-langs'], 'ignore', signal, 1e5), L = out ? out.toString().split('\n').slice(1).map(s => s.trim()).filter(s => /^[a-z]{3}(?:_[a-z]+)?$/i.test(s) && s !== 'osd' && s !== 'equ') : [];
  // each further language makes it slower and lets it mistake one for the other
  return known = L.sort((a, b) => (b === 'eng') - (a === 'eng')).slice(0, 3);
}
const said = L => L.map(l => NAMES[l] || l).join(', ').replace(/, ([^,]*)$/, ' and $1');

// one picture: its lines and paragraphs, and how sure the reading was, from 0 to 100
async function words(image, langs, signal) {
  const out = await run(['tesseract', 'stdin', 'stdout', '-l', langs.join('+'), '--psm', '3', 'tsv'], image, signal, TEXT); if (!out) return null; let text = '', last = '', sum = 0, n = 0;
  for (const l of out.toString().split('\n').slice(1)) { const c = l.split('\t'); if (c[0] !== '5' || !c[11]?.trim() || +c[10] < 0) continue; const par = c.slice(1, 4).join('.'), row = par + '.' + c[4], w = c.slice(11).join(' ').trim(); text += !last ? '' : last === row ? ' ' : last.startsWith(par + '.') ? '\n' : '\n\n'; text += w; last = row; sum += +c[10] * w.length; n += w.length; }
  return { text, sure: n ? Math.round(sum / n) : 0 };
}
// how large a picture says it is. one that does not say, or says too much, is not handed on
function sizeOf(b) {
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (b[0] === 0xff && b[1] === 0xd8) for (let i = 2; i + 9 < b.length;) { if (b[i] !== 0xff) { i++; continue; } const m = b[i + 1]; if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; if (m === 0xff || m === 1 || m >= 0xd0 && m <= 0xd8) { i += m === 0xff ? 1 : 2; continue; } i += 2 + b.readUInt16BE(i + 2); }
  return null;
}
export const isPicture = b => b.length > 24 && (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 || b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff);
const doubt = (what, langs, sure) => `${what} by OCR on this machine, which knows ${said(langs)} here and was ${sure}% sure on average. Letters and figures may be wrong, so check what matters against the picture`;
const NONE = 'OCR was asked for, and tesseract is not installed on this machine', BARE = 'OCR was asked for, and tesseract has no language data on this machine';

// the words in a picture that is a page by itself
export async function pictureText(bytes, { signal } = {}) {
  const b = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength), size = sizeOf(b); if (!reads()) return { error: 'is a picture, and tesseract, which could read words off it, is not installed on this machine', passing: true };
  if (!size || size[0] * size[1] > PIXELS || size[0] < 1 || size[1] < 1) return { error: size ? 'is a picture too large to read words off' : 'is a damaged picture' }; const langs = await languages(signal); if (!langs.length) return { error: 'is a picture, and ' + BARE.replace(/^.*?, and /, ''), passing: true };
  const r = await words(b, langs, signal); if (!r) return { error: signal?.aborted ? 'was stopped' : 'is a picture that tesseract could not read', passing: true }; if (!r.text || r.sure < SURE) return { error: 'is a picture in which OCR found no words it was sure of' }; return { text: r.text, told: [doubt('the words were read off a picture', langs, r.sure)] };
}
// the pages of a pdf that are pictures. sheets: the text of every page, and what is read goes in where nothing stood. returns which pages were
// read, and what is to be told of it
export async function readScans(pdf, sheets, pages, signal) {
  if (!pages.length) return { read: [], told: [] }; if (!reads() || !draws()) return { read: [], told: [reads() ? 'OCR was asked for, and pdftoppm, which draws the pages for it, is not installed on this machine' : NONE] };
  const langs = await languages(signal), read = [], dim = []; if (!langs.length) return { read, told: [BARE] }; let sure = 0;
  for (const n of pages.slice(0, PAGES)) {
    if (signal?.aborted) break; const page = await run(['pdftoppm', '-f', String(n), '-l', String(n), '-gray', '-scale-to', String(LONG), '-'], pdf, signal, LONG * LONG + 100), r = page && await words(page, langs, signal);
    if (!r || !r.text || r.sure < SURE) { dim.push(n); continue; } sheets[n - 1] = r.text; read.push(n); sure += r.sure;
  }
  const list = L => L.slice(0, 12).join(', ') + (L.length > 12 ? ' …' : ''), told = []; if (read.length) told.push(doubt(`page${read.length > 1 ? 's' : ''} ${list(read)} ${read.length > 1 ? 'were' : 'was'} read off a picture`, langs, Math.round(sure / read.length)));
  if (dim.length) told.push(`OCR could not read page${dim.length > 1 ? 's' : ''} ${list(dim)}`); if (pages.length > PAGES) told.push(`OCR reads ${PAGES} pages at most, and ${pages.length - PAGES} more are only pictures`); if (signal?.aborted) told.push('the time ran out before OCR was done'); return { read, told };
}
