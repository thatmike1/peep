// what a page asked for by itself and was not given, because this reader sends nothing and changes nothing. told in a few words, with the
// address down to its path: what stands after a "?" may be a key, and is never repeated. a '…' in it marks what was left out there
const WHAT = {
  send: n => n > 1 ? `${n} requests of this page would have sent something, and were not made` : 'a request of this page would have sent something, and was not made',
  form: () => 'this page sends a form off by itself to go on, and that was not done', socket: n => n > 1 ? `${n} live connections of this page were not opened` : 'a live connection of this page was not opened',
  action: () => 'this page asked by itself for an address that may change something, and that was not done', many: () => 'this page asked for more than is loaded for one page, and the rest was left out',
  other: n => n > 1 ? `${n} requests of this page were not made` : 'a request of this page was not made' };
const plain = a => { try { const u = new URL(a); return /^(?:https?|wss?):$/.test(u.protocol) ? (u.origin === 'null' ? `${u.protocol}//${u.host}` : u.origin) + u.pathname.replaceAll('%E2%80%A6', '…') : ''; } catch { return ''; } };
export const withheldOf = page => (Array.isArray(page?.withheld) ? page.withheld : []).slice(0, 8).map(w => ({ what: Object.hasOwn(WHAT, w?.what) ? w.what : 'other', count: Number.isInteger(w?.count) && w.count > 0 ? w.count : 1, address: plain(w?.address), content: w?.content === true }));
// only what would have brought text is worth a word. the rest is in the data
export function toldOf(list) { const L = list.filter(w => w.content), by = new Map(); for (const w of L) { const x = by.get(w.what) || { n: 0, at: '' }; x.n += w.count; x.at ||= w.address; by.set(w.what, x); } return [...by].slice(0, 2).map(([k, { n, at }]) => WHAT[k](n) + (at ? ` (${at.replace(/^\w+:\/\//, '').slice(0, 80)})` : '')).join(', and '); }
// questions that one more line on the page could turn around: the newest, all of them, the best, which one, unless
export const hinges = q => /(?<!\p{L})(?:all|every|each|list|which|how many|latest|newest|current(?:ly)?|now|today|recent(?:ly)?|last|compared?|comparison|differen\p{L}+|versus|vs|better|best|worst|cheap\p{L}*|most|least|only|except\p{L}*|unless|others?|still|any ?more|available|left|kolik|všechn\p{L}*|které|nejnovější|poslední|rozdíl|alle|welche[rs]?|neueste\p{L}*|tou(?:s|tes)|quel(?:le)?s|dernière?s?|todos|todas|cuáles|últim\p{L}+)(?!\p{L})/iu.test(q);
