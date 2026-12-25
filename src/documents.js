// every kind of file that is not a page: pdf, office documents, books and, when it is asked for, pictures with words in them. whoever has
// the bytes, from the web or from this machine, asks here, so that both read the same file alike. nothing here reaches the network
import { isZip, officeText } from './office.js';
import { pdfText } from './pdf.js';
import { isPicture, pictureText, reads } from './ocr.js';

const FILES = /officedocument|ms-word\.document|ms-excel\.(?:sheet|template)\.macro|ms-powerpoint\.(?:presentation|slideshow|template)\.macro|oasis\.opendocument\.(?:text|spreadsheet|presentation)|epub/i, NAMED = /\.(?:doc[xm]|xls[xm]|pp[ts][xm]|od[tsp]|epub)$/i, VAGUE = /^\s*$|octet|zip|x-download|force-download|unknown/i;
// may what a server is about to send be a document? told from the type it names and the end of the address, before anything is loaded. a pdf
// may be larger than the rest. '' for everything else. with ocr a picture counts as one
export function maybeDocument(type, address, { ocr = false } = {}) {
  let path = address; try { path = decodeURIComponent(new URL(address).pathname); } catch {}
  if (/\bpdf\b/i.test(type) || /\.pdf$/i.test(path) && VAGUE.test(type)) return 'pdf'; if (FILES.test(type) || NAMED.test(path) && VAGUE.test(type)) return 'file'; return ocr && /^\s*image\/(?:png|jpe?g)\b/i.test(type) ? 'file' : '';
}
// a pdf may have a little rubbish before its first line. a page that writes about pdf files is no pdf
const isPdf = b => { const at = Buffer.from(b.buffer, b.byteOffset, Math.min(1024, b.byteLength)).indexOf('%PDF-'); return at === 0 || at > 0 && !b.subarray(0, at).some(c => c > 32 && c < 127); };
const OLD = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];

// raised whenever a document gives more text than it did, or other text. a copy read the old way is then not taken for the text of today
export const READING = 2;
// null: these bytes are no document. { error, passing? }: they are one, and this is why it cannot be read. passing says that the trouble is
// here and not in the file. otherwise what the reader needs to go on: { type, body } and, where there is something to say, unread (parts of it
// that hold something and are not read), pictures (how many nobody described), scans and bare (pages without text), told and broken
export async function documentOf(bytes, { signal, most = 25e6, ocr = false } = {}) {
  if (!bytes?.length) return null; if (isPdf(bytes)) { const r = await pdfText(bytes, { signal, most, ocr }); return r.error ? r : { type: 'pdf', ...r }; }
  if (isZip(bytes)) return officeText(bytes); if (OLD.every((c, i) => bytes[i] === c)) return { error: 'is an Office file from before 2007 or one locked with a password, and this reader takes neither' };
  if (!isPicture(bytes)) return null; if (!ocr) return { error: `is a picture${reads() ? '. --ocr reads the words in it, on this machine' : ', and this reader reads words only'}` };
  const r = await pictureText(bytes, { signal }); return r.error ? r : { type: 'text', body: r.text, told: r.told };
}
