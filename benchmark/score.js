// is the expected evidence in this text? the same function reads both replies and the page itself, and it does not know whose text it is given

// marks of HTML and Markdown go, the words stay. a table row is one line in every form
const TAGS = 'a|abbr|article|aside|b|blockquote|body|br|button|caption|code|dd|div|dl|dt|em|fieldset|figcaption|figure|footer|form|h[1-6]|header|hr|html|i|input|label|legend|li|main|meta|nav|ol|option|p|pre|section|select|small|span|strong|table|tbody|td|tfoot|th|thead|time|tr|ul';
const ENTITY = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
export const plain = text => text.replace(/\r/g, '').replace(/<!--[\s\S]*?-->|<!doctype[^>]*>|<head>[\s\S]*?<\/head>/gi, '')
  .replace(/<tr\b[\s\S]*?<\/tr>/gi, row => '\n' + row.replace(/\n/g, ' ').replace(/<\/t[hd]>/gi, ' | ') + '\n')
  .replace(new RegExp(`</?(?:${TAGS})(?:\\s[^<>]*)?/?>`, 'gi'), '')
  .replace(/&(amp|lt|gt|quot|apos|nbsp);/g, (_, name) => ENTITY[name]).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/!?\[([^\]\n]*)\]\([^)\n]*\)/g, '$1').replace(/\\([^a-z\d\s])/gi, '$1').replace(/[*`]/g, '')
  .replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[ \t\u00a0]+/g, ' ').toLowerCase();

const quoted = s => plain(s).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+');
// one piece may run over line ends. several pieces have to stand on one line, in this order
const places = (text, words) => [...text.matchAll(new RegExp(words.map(quoted).join('[^\\n]*?'), 'g'))].map(m => m.index);
// whose words, or which section: the last of all these names before the place has to be the right one
const under = (text, at, { name, not }) => { const last = s => text.lastIndexOf(plain(s).trim(), at - 1), own = last(name); return at > 0 && own >= 0 && not.every(n => last(n) < own); };

export const holds = (text, item) => [item.words, ...item.or || []].some(words => places(text, words).some(at => !item.under || under(text, at, item.under)));

export function score(reply, one) {
  if (one.absent) return { status: 'absent', found: [], missing: [] };
  const text = plain(reply), found = one.expected.filter(e => holds(text, e)).map(e => e.id), missing = one.expected.map(e => e.id).filter(id => !found.includes(id));
  return { status: !missing.length ? 'full' : found.length ? 'part' : 'none', found, missing };
}

// what peep's exit code says about its own reply. a reader that is given no question claims nothing
export const CLAIMS = { 0: 'sure', 3: 'unsure', 1: 'not found', 2: 'no page', 64: 'usage' };
