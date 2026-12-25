// the container of an office document or a book: a zip file, read out of memory. a part is only looked up under its own name, nothing is
// written to disk, no path in it is followed, and a zip file inside it is one more part that nobody opens. what a part says it unpacks to
// is weighed before it is unpacked, and what it really comes to is weighed again while it does: a file can lie about the first
import { inflateRawSync } from 'zlib';

// for the whole file, for one part, and for how many parts there may be
export const ROOM = 40e6, PART = 25e6, NAMES = 5000;
export const no = why => { throw Object.assign(new Error(why), { own: true }); };
export const isZip = b => b.length > 30 && b[0] === 0x50 && b[1] === 0x4b && b[2] === 3 && b[3] === 4;
const BIG = 'is bigger once unpacked than this reader takes';

export function unpack(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), u16 = i => v.getUint16(i, true), u32 = i => v.getUint32(i, true);
  let e = b.length - 22; for (const end = Math.max(0, e - 65535); e >= end && u32(e) !== 0x06054b50; e--); if (e < 0 || u32(e) !== 0x06054b50) no('is a zip file that breaks off');
  const n = u16(e + 10), parts = new Map(); let i = u32(e + 16), left = ROOM; if (n === 0xffff || i === 0xffffffff || n > NAMES) no('is a zip file with too many parts to read');
  for (let k = 0; k < n; k++) {
    if (i + 46 > b.length || u32(i) !== 0x02014b50) no('is a damaged zip file');
    const name = new TextDecoder().decode(b.subarray(i + 46, i + 46 + u16(i + 28))); if (parts.has(name)) no('is a zip file that has two parts of one name');
    parts.set(name, { flags: u16(i + 8), how: u16(i + 10), crc: u32(i + 16), size: u32(i + 20), full: u32(i + 24), at: u32(i + 42) }); i += 46 + u16(i + 28) + u16(i + 30) + u16(i + 32);
  }
  function read(name) {
    const p = parts.get(name); if (!p) return null; if (p.flags & 1) no('is protected with a password'); if (p.at + 30 > b.length || u32(p.at) !== 0x04034b50) no('is a damaged zip file');
    const from = p.at + 30 + u16(p.at + 26) + u16(p.at + 28), raw = b.subarray(from, from + p.size), most = Math.min(left, PART); let out;
    if (raw.length < p.size) no('is a zip file that breaks off'); if (p.full > most) no(BIG);
    if (p.how === 0) out = raw;
    else if (p.how === 8) { try { out = inflateRawSync(raw, { maxOutputLength: Math.max(1, most) }); } catch (x) { no(/larger|too large|BUFFER/i.test(x.code + x.message) ? BIG : 'is a damaged zip file'); } }
    else no('is packed in a way this reader does not know');
    if (out.length > most) no(BIG); left -= out.length; if (Bun.hash.crc32(out) >>> 0 !== p.crc) no('is a damaged zip file');
    return new TextDecoder(out[0] === 0xff && out[1] === 0xfe ? 'utf-16le' : out[0] === 0xfe && out[1] === 0xff ? 'utf-16be' : 'utf-8').decode(out);
  }
  return { names: [...parts.keys()], has: x => parts.has(x), read };
}

// what the documents have in common: their xml by names without a prefix, and how a word goes into html
export const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'), tidy = s => s.replace(/\s+/g, ' ').trim();
export const local = n => n.replace(/^[^:]*:/, '');
const elements = e => e.k.filter(x => typeof x === 'object');
export const under = (e, ...path) => path.reduce((x, n) => x && elements(x).find(k => local(k.n) === n), e);
// every element of that name anywhere inside, in the order they stand
export const all = (e, n) => { const out = [], open = [e]; while (open.length) { const x = open.pop(), L = elements(x); for (let i = L.length - 1; i >= 0; i--) open.push(L[i]); if (x !== e && local(x.n) === n) out.push(x); } return out; };
export const attr = (e, n) => { for (const [k, v] of Object.entries(e?.a || {})) if (local(k) === n) return v; };
export const on = e => !!e && !/^(?:0|false|off|none)$/i.test(attr(e, 'val') ?? '1');
export const meta = (title, told) => `<title>${esc(title)}</title>${Object.entries(told).filter(([, v]) => v).map(([k, v]) => `<meta name="${k}" content="${esc(v)}">`).join('')}`;
// where a picture stands that nobody described. it is never shown or listed, only said to be there beside an answer
export const MUTE = '<img data-mute>';
// where a part leads from another one: "../media/a.png" beside "ppt/slides/slide1.xml". a path never leaves the file
export function beside(from, to) {
  const out = to.startsWith('/') ? [] : from.split('/').slice(0, -1); let path = to; try { path = decodeURIComponent(to); } catch {}
  for (const s of path.replace(/[#?].*$/, '').split('/')) if (s === '..') out.pop(); else if (s && s !== '.') out.push(s); return out.join('/');
}
// the links of an ooxml part, by their id: { type, to, web }
export function relations(xml, zip, part) {
  const at = part.lastIndexOf('/') + 1, root = zip.has(`${part.slice(0, at)}_rels/${part.slice(at)}.rels`) && xml(`${part.slice(0, at)}_rels/${part.slice(at)}.rels`), out = new Map(); if (!root) return out;
  for (const r of all(root, 'Relationship')) { const web = /external/i.test(r.a.TargetMode || ''), to = r.a.Target || ''; out.set(r.a.Id, { type: (r.a.Type || '').replace(/^.*\//, ''), web, to: web ? /^https?:\/\//i.test(to) ? to : '' : beside(part, to) }); }
  return out;
}
export const core = (xml, zip) => { const c = zip.has('docProps/core.xml') && xml('docProps/core.xml'), text = e => typeof e === 'string' ? e : e.k.map(text).join(''); return n => c ? tidy(all(c, n).map(text)[0] || '') : ''; };
