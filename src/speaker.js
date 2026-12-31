// who said what, and what became of it. in a discussion the line with a name and a date is furniture: it says who speaks and nothing of what
// was said. asked for somebody's words, those words are the answer, all of them on the matter and the latest among them. asked whether a
// piece of advice helped, the answer is with the one who had the trouble
import { termsOf, degree, wordsOf, gives, kindOf, namesKind } from './seek.js';
import { authorsIn, sameConversation } from './thread.js';
import { line } from './view.js';

const w = (s, f = 'iu') => new RegExp(`(?<![\\p{L}\\p{N}])(?:${s})(?![\\p{L}\\p{N}])`, f), esc = t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const SPEECH = 'say|says|said|saying|think|thinks|thought|suggest\\p{L}*|recommend\\p{L}*|advis\\p{L}*|advice|propos\\p{L}*|argu(?:e|es|ed|ment|ments)|claim(?:s|ed)?|believ\\p{L}*|mention\\p{L}*|write|writes|wrote|repl(?:y|ies|ied)|respon[ds]\\p{L}*|answer(?:s|ed)?|opinions?|views?|take|position|stance|feel|feels|prefer\\p{L}*|like|likes|want|wants|warn\\p{L}*|explain\\p{L}*|report(?:s|ed)?|describ\\p{L}*|complain\\p{L}*|agree\\p{L}*|disagree\\p{L}*|reasons?|říká|řekl\\p{L}*|myslí|doporuč\\p{L}*|radí|navrh\\p{L}*|píše|napsal\\p{L}*|názor\\p{L}*|sagt\\p{L}*|meint\\p{L}*|empfiehlt|schlägt|denkt|schreibt|schrieb|meinung|dit|pense|recommande|suggère|conseille|écrit|avis|dice|piensa|recomienda|sugiere|opina';
const DEEDS = 'do|does|did|done|doing|end(?:ed)? up|use|used|using|try|tried|choos\\p{L}*|chose|chosen|decid\\p{L}*|go|went|with|settle\\p{L}*|find|found|make|made|udělal\\p{L}*|použil\\p{L}*|nakonec|rozhodl\\p{L}*|gemacht|benutzt|fait|utilisé|hizo|usó';
const LOOSE = 'now|today|currently|finally|eventually|lately|in the end|at last|after all|end|really|actually|exactly|about|on|regarding|thread|threads|discussion|posts?|comments?|topic|question|person|people|user|member|one|someone|somebody|problem|issue|matter|it|this|that|them|he|she|they|best|good|teď|nyní|vláknu|věci|jetzt|maintenant|ahora';
const ASKER = w('(?:person|one|user|member|guy|man|woman|author|somebody|someone|whoever|people) who (?:asked|posted|started|opened|raised|had) (?:it|this|the (?:question|thread|topic|discussion|issue|problem)|first)?|(?:person|one|user|member|guy|man|woman|author|whoever) who (?:asked|posted|started)|original (?:poster|author|asker)|thread (?:starter|author)|(?:the )?asker|questioner|tazatel\\p{L}*|autor(?:ka)? (?:dotazu|vlákna)|fragesteller\\p{L}*|auteur de la question|quien preguntó'), OP = /(?<!\p{L})(?:the )?OP(?:['’]s)?(?!\p{L})/u;
const WORDS = b => b.by?.author && b.text && !b.hidden && b.kind !== 'h' && b.kind !== 'button' && b.kind !== 'option' && b.aside !== 'quote';
const memo = new WeakMap();
// the lines of a post that only say who wrote it and when, or offer to answer: a name with a few words behind it, a bare date, and what stands
// in the same words under every post
export function furniture(B) {
  if (memo.has(B)) return memo.get(B); const out = new Set(), who = new Set(B.map(b => b.by?.author).filter(Boolean)); if (who.size > 1) {
    const posts = new Map(); B.forEach(b => { if (WORDS(b) && b.text.length < 40) { const k = b.text.trim().toLowerCase(); if (!posts.has(k)) posts.set(k, new Set()); posts.get(k).add(b.by); } }); const all = new Set(B.filter(b => b.by?.author).map(b => b.by)).size;
    B.forEach((b, i) => { if (!WORDS(b)) return; const t = b.text.trim(), a = b.by.author, rest = t.startsWith(a) ? t.slice(a.length) : null;
      if (b.byline || rest !== null && t.length < a.length + 60 && !/[.!?…]\s*$|[,:]\s*\p{Ll}.*\s.*\s/u.test(rest.trim()) && !/\p{L}{2,}(?:\s+\p{L}{2,}){4,}/u.test(rest) || b.by.date && t === b.by.date.trim() || (posts.get(t.toLowerCase())?.size || 0) >= Math.max(3, all * .5) && t.split(/\s+/).length < 4) out.add(i); }); }
  memo.set(B, out); return out;
}
const postsOf = B => { const F = furniture(B), P = new Map(); B.forEach((b, i) => { if (!WORDS(b) || b.edge || F.has(i)) return; let p = P.get(b.by); if (!p) P.set(b.by, p = { by: b.by, who: b.by.author, at: [], n: P.size }); p.at.push(i); }); for (const p of P.values()) p.text = p.at.map(i => B[i].text).join('\n'); for (const b of B) if (b.aside === 'quote' && P.has(b.by)) P.get(b.by).on = `${P.get(b.by).on || ''}\n${b.text}`; return [...P.values()]; };
// who opened it: named so above the first text, or the first to speak
export function opener(B) {
  const who = [...new Set(B.map(b => b.by?.author).filter(Boolean))]; if (who.length < 2) return ''; const first = B.findIndex(b => b.by?.author);
  for (let i = 0; i < Math.max(first, 0) + 4 && i < B.length; i++) for (const a of who) if (B[i].aside !== 'quote' && (!B[i].by?.author || B[i].by.author === a) && new RegExp(`(?:asked|posted|opened|started|submitted|written|von|vložil\\p{L}*|založil\\p{L}*) (?:by )?${esc(a)}(?![\\p{L}\\p{N}_])|^${esc(a)} (?:asked|opened|started)`, 'iu').test(B[i].text)) return a; return B[first].by.author;
}
const line_ = (B, L) => new Map(L.map(i => [i, line(B[i])]));
const LIMIT = 2600;

const REVISED = /(?<!\p{L})(?:corrections?|to clarify|clarification|i (?:meant|should(?: have|['’]ve) (?:said|added|written|included)|was wrong|left out)|what i meant|oprava|upřesňuji|měl[a]? jsem (?:dodat|napsat)|myslel[a]? jsem)(?!\p{L})/iu;
// a question can ask for the time of a statement and its wording. splitting it before resolving the speaker
// lets replies about the same topic crowd out the dated post itself. use only an unambiguous run of words.
export function datedSpeech(B, q) {
  const correction = /^(?:when|kdy)\b/iu.test(q) && w('clarif\\p{L}*|correct(?:ed|ion)?|retract\\p{L}*|upřesn\\p{L}*|opravil\\p{L}*').test(q);
  if (!correction && !(/^(?:who|kdo)\b/iu.test(q) && w('when|kdy').test(q) && w(SPEECH + '|označ\\p{L}*').test(q))) return null;
  const named = correction ? authorsIn(B, q) : [];
  if (correction && (named.length !== 1 || /^(?:guest|anonymous|deleted|host|visitor|uživatel)$/i.test(named[0]))) return null;
  const words = wordsOf(q), phrases = new Set();
  for (let k = 0; k + 2 < words.length; k++) {
    const part = words.slice(k, k + 3);
    if (part.filter(w => w.length >= 3).length >= 2 && !part.includes('who') && !part.includes('kdo')) phrases.add(part.join(' '));
  }
  if (!phrases.size) return null;
  const candidates = new Map(), revisions = new Map(), omit = furniture(B);
  for (const [i, b] of B.entries()) {
    const by = b.by;
    if (!WORDS(b) || omit.has(i) || b.byline || !by.date && !by.at || correction && by.author !== named[0]) continue;
    const t = wordsOf(b.text);
    for (let j = 0; j + 2 < t.length; j++) if (phrases.has(t[j] + ' ' + t[j + 1] + ' ' + t[j + 2])) {
      candidates.set(by, i);
      break;
    }
    if (correction && REVISED.test(b.text)) revisions.set(by, i);
  }
  if (candidates.size !== 1 || correction && revisions.size !== 1) return null;
  const [by, original] = candidates.entries().next().value, at = [original];
  if (correction) {
    const [later, i] = revisions.entries().next().value;
    if (later === by || !sameConversation(by, later)) return null;
    const time = x => Date.parse((x.at || x.date).replace(/^(\d\d?)\.\s*(\d\d?)\.\s*(\d{4}),?/, '$3/$2/$1'));
    const date = time(later) - time(by);
    if (Number.isFinite(date) ? date <= 0 : i < original) return null;
    at.push(i);
  }
  const lines = line_(B, at);
  for (const i of at) if (B[i + 1]?.by === B[i].by && WORDS(B[i + 1]) && !omit.has(i + 1) && B[i + 1].text.length <= 420) lines.set(i + 1, line(B[i + 1]));
  return { at, lines, sure: false, near: true, doubt: correction ? 'check that the later wording refers to this statement' : 'the wording appears in this dated post' };
}

// a post may be the only first-hand mention of a project and a particular
// detail, even though several replies repeat the two together in quotations.
const POSTER = w('who|whose|author|name|kdo|autor(?:ka)?|jméno'), POSTED = w('date|when|time|datum|čas|kdy');
const META = w([SPEECH, LOOSE, 'příspěv\\p{L}*|přezdívk\\p{L}*|uživatel\\p{L}*'].join('|'));
export function attributedPost(ix, q) {
  if (!POSTER.test(q) || !POSTED.test(q)) return null;
  const code = q.match(/(?<![\p{L}\d_-])\p{Lu}[\p{Lu}\d]{2,11}(?![\p{L}\d_-])/gu);
  if (code?.length !== 1) return null;
  const { B } = ix, speaker = authorsIn(B, q), match = w(esc(code[0]), 'u');
  if (speaker.length > 1) return null;
  const detail = termsOf(ix, q).filter(t => t.n && t.word !== code[0] && t.word.length >= 4 &&
    !POSTER.test(t.word) && !POSTED.test(t.word) && !META.test(t.word));
  if (!detail.length) return null;
  const omit = furniture(B), at = [];
  for (const [i, b] of B.entries()) {
    if (!WORDS(b) || b.byline || omit.has(i) || b.unseen || b.data || !match.test(b.text) ||
      speaker.length && b.by.author !== speaker[0]) continue;
    const bag = ix.bag(i);
    if (!detail.some(t => [...t.forms].some(([word, weight]) => bag.has(word) &&
      (weight >= .9 || weight >= .75 && word.length > 6 && t.key.startsWith(word.slice(0, 6)))))) continue;
    if (at.length || !b.by.date && !b.by.at || b.text.length > 900) return null;
    at.push(i);
  }
  return at.length ? { at, lines: line_(B, at), sure: false, near: true, doubt: 'check the wording in the dated post' } : null;
}

export function saidBy(ix, q) {
  const { B } = ix; if (/^\W*(?:when|at what time|how (?:many|often|long)|where|who|kdy|kolik|kde|kdo|wann|wer|wo|quand|qui|cuándo|quién)(?!\p{L})/iu.test(q)) return null; let named = authorsIn(B, q), rest = q; const asker = ASKER.test(q) || OP.test(q);
  if (!named.length && asker) { const a = opener(B); if (a) named = [a]; rest = rest.replace(ASKER, ' ').replace(OP, ' '); } if (named.length !== 1) return null; const who = named[0]; // "what does this company offer" is no question about somebody called Company
  if (!asker && /^\p{Lu}\p{Ll}+$/u.test(who) && !new RegExp(`(?<![\\p{L}\\p{N}_])${esc(who)}(?![\\p{L}\\p{N}_])`, 'u').test(q) && (new RegExp(`(?<!\\p{L})(?:this|the|that|a|an|your|our|their|my|der|die|das|le|la|el|un|une|ta|ten|to)\\s+${esc(who)}(?![\\p{L}\\p{N}_])`, 'iu').test(q) || new Set(B.map(b => b.by?.author).filter(Boolean)).size < 2)) return null; for (const part of [who, ...(who.match(/[\p{L}\p{N}]+/gu) || [])]) rest = rest.replace(new RegExp(`(?<![\\p{L}\\p{N}_])${esc(part)}(?:['’]s)?(?![\\p{L}\\p{N}_])`, 'giu'), ' ');
  if (!w(SPEECH).test(rest) && !w(DEEDS).test(rest)) return null; const posts = postsOf(B), mine = posts.filter(p => p.who === who); if (!mine.length) return null;
  // what it is to be about: the words that are left, without those that the whole discussion is about
  const topic = termsOf(ix, rest.replace(w(SPEECH, 'giu'), ' ').replace(w(DEEDS, 'giu'), ' ').replace(w(LOOSE, 'giu'), ' ')).filter(t => t.word.length > 2 || /\d/.test(t.word)), own = topic.filter(t => ![...t.forms].some(([x, f]) => f >= .75 && ix.title.has(x))), kind = kindOf(q), has = (p, t) => { if (kind && namesKind(kind, t.key) && gives(kind, p.text)) return true; const bag = new Set(wordsOf(p.text + (p.on || ''))); return degree(t, x => bag.has(x)) >= .7; };
  // what they quote says what they answer, and is not among their words. "220 °C" is about the temperature, though it does not say so
  const on = own.length ? mine.filter(p => own.some(t => has(p, t))) : mine, found = own.filter(t => on.some(p => has(p, t))), none = own.length > 0 && !on.length;
  // a later word of the same person may take the earlier one back, so whatever came after is shown with it
  let take = none ? mine : mine.filter(p => on.includes(p) || p.n > on[0].n), left = 0; const size = p => p.text.length; while (take.length > 1 && take.reduce((n, p) => n + size(p), 0) > LIMIT) { const k = take.findIndex(p => !on.includes(p) && p !== take.at(-1)); take.splice(k < 0 ? 0 : k, 1); left++; }
  const at = take.flatMap(p => p.at), open = own.filter(t => !found.includes(t)).map(t => t.word), sure = !none && !left && found.length >= own.length / 2; return { at, lines: line_(B, at), sure, doubt: none ? `${who} writes nothing of “${open.join(' ')}” here, these are all of their words` : left ? `${left} more by ${who}, --thread prints all` : open.length ? `it does not mention ${open.join(' or ')}` : '', note: sure && take.length > 1 ? `${take.length} posts by ${who}, the newest ${newest(take) ? 'last' : 'may stand first'}` : '' };
}
const newest = L => { const T = L.map(p => Date.parse(p.by.at || p.by.date || '')); return T.some(Number.isNaN) || T[0] <= T.at(-1); };
// "did cleaning the filter help": the advice says nothing of that. the one who asked tells how it went, or somebody who tried it
const HELPED = w('(?:solve|fix|help|work|cure|resolve|do the trick|make (?:a|any) difference|change anything|pomohl\\p{L}*|vyřešil\\p{L}*|fungoval\\p{L}*|geholfen|gelöst|aidé|résolu|funcionó|ayudó)(?: (?:it|this|that|the (?:problem|issue|trouble)|to|(?:v|s) tím))?|turn(?:ed)? out(?: to be)?(?: the)?(?: (?:real|actual))?(?: (?:problem|cause|reason|culprit|issue))?|(?:the )?(?:real |actual )?(?:cause|culprit|problem|reason)'), RAN = w('was|were|did|tried|swapped|replaced|changed|cleaned|checked|now|since|after|still|no longer|better|worse|gone|stopped|fixed|solved|works?|worked|helped|nothing|byl[aoiy]?|zkusil\\p{L}*|pořád|už|pomohl\\p{L}*');
// "what fixed it": the one who asked tells it, later and in their own words
const WHAT_DID = /^\W*what (?:finally |actually |really |in the end )?(?:fixed|solved|cured|helped|worked|did (?:it|the trick)|was the (?:fix|solution|cure))(?!\p{L})/iu;
function fixedBy(ix, q) {
  const { B } = ix, posts = postsOf(B); if (!WHAT_DID.test(q) || new Set(posts.map(p => p.who)).size < 2) return null; const op = opener(B), first = posts.find(p => p.who !== op); if (!first) return null; const told = posts.filter(p => p.who === op && p.n > first.n && RAN.test(p.text)).slice(-2); if (!told.length || told.reduce((n, p) => n + p.text.length, 0) > LIMIT) return null; const at = told.flatMap(p => p.at); return { at, lines: line_(B, at), weak: true, sure: false, doubt: `these are the later words of ${op}, who asked` };
}
export function outcome(ix, q) {
  if (WHAT_DID.test(q)) return fixedBy(ix, q);
  if (!/^\W*(?:did|has|have|was|were|pomohl\p{L}*|vyřešil\p{L}*|hat|war|est-ce que|a-t-)(?!\p{L})/iu.test(q) || !HELPED.test(q)) return null; const { B } = ix, posts = postsOf(B); if (new Set(posts.map(p => p.who)).size < 2) return null; const op = opener(B);
  const T = termsOf(ix, q.replace(new RegExp(HELPED.source, 'giu'), ' ').replace(w(LOOSE, 'giu'), ' ').replace(w('did|has|have|was|were|using|doing|less|more', 'giu'), ' ')).filter(t => t.n && !t.kind), has = p => { const bag = new Set(wordsOf(p.text)); return T.some(t => degree(t, x => bag.has(x)) >= .7); }; if (!T.length) return null; const on = posts.filter(has); if (!on.length) return null;
  const first = on[0].n, told = posts.filter(p => p.who === op && p.n > first && RAN.test(p.text) && (on.includes(p) || p.by.reply_to && on.some(o => o.who === p.by.reply_to && o.n < p.n))), tried = told.length ? told : on.filter(p => p.n > first && RAN.test(p.text)); if (!tried.length) return null;
  const advice = on.filter(p => p.who !== op && p.n < tried[0].n).slice(0, 2), L = [...new Set([...advice, ...tried])].sort((a, b) => a.n - b.n); let n = 0; const at = L.filter(p => (n += p.text.length) < LIMIT).flatMap(p => p.at), sure = told.some(p => on.includes(p)); return { at, lines: line_(B, at), sure, doubt: 'whether it did is not said in so many words' };
}
