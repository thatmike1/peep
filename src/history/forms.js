// the forms of a czech word, for recall. czech bends its words at the end: hrad, hradem, o hradech. two words are taken for forms of one when the
// same is left of both without the ending. that is a guess and no dictionary, so it may put a passage first, and never says that a word is there
import { fold } from './since.js';

// what nouns and adjectives end in, without accents. each one that fits is tried: "systém" only looks as if it had one
const ENDINGS = new Set('a e i o u y ou am em im um ym mi ach ech ich ych ami emi imi ymi eho iho emu imu ovi'.split(' '));
// less than this is left of too many words
const SHORTEST = 3;
// WGS, S42 and isReady are names of things and have no other forms
const fixed = word => !/^\p{L}+$/u.test(word) || /^\p{Lu}{2,5}$/u.test(word) || /\p{Ll}\p{Lu}/u.test(word);

// what may be left of a word without its ending, in small letters
function roots(word) {
  const w = word.normalize('NFC').toLowerCase(), found = new Set([w]);
  for (let n = 1; n <= 3; n++) if (ENDINGS.has(fold(w.slice(-n)))) {
    const root = w.slice(0, -n); found.add(root);
    // řeka and v řece, Praha and v Praze
    if (/^[eěií]/.test(w.slice(-n))) found.add(root.replace(/c$/, 'k').replace(/z$/, 'h'));
  }
  // without an ending the last syllable may differ: Karlův and Karlova (also typed as Karluv), stůl and stolu, počet and počtu
  found.add(w.replace(/uv$/, 'ov').replace(/ů(\p{L})$/u, 'o$1')); found.add(w.replace(/(?<=[^aeiouyáéěíóúůý])e(?=[^aeiouyáéěíóúůý]$)/u, ''));
  return [...found].filter(r => r === w || r.length >= SHORTEST);
}
// two words are compared with their accents: "vína" is of wine and "viny" of guilt. ě, ď, ť and ň stand for the same sound as the plain letter (loď,
// lodi), and in a form without an ending a vowel may be longer or shorter (kráva and krav, kámen and kamene). č, ř, š and ž always count: večer, večeře.
// plain: whoever typed the search without any accent means all of them
const close = r => r.replace(/[ěďťň]/g, fold), loose = r => r.replace(/[^čřšž]/g, fold);
function shape(word, plain) {
  const w = word.normalize('NFC').toLowerCase(), R = roots(word), said = plain ? fold : close, like = plain ? fold : loose;
  return { said: new Set(R.map(said)), like: new Set(R.map(like)), whole: /[aeiouyáéěíóúůý]$/.test(w) ? '' : like(w) };
}
const same = (a, b) => [...a.said].some(r => b.said.has(r)) || b.like.has(a.whole) || a.like.has(b.whole);

// how a form of the word may begin, for a search that knows beginnings only and no accents. it finds more than the forms
export function beginnings(word) {
  const found = new Set(); if (!fixed(word)) for (const r of roots(word).map(fold)) if (r.length >= SHORTEST) for (const b of [r, r.replace(/k$/, 'c').replace(/h$/, 'z'), r.replace(/o(?=[^aeiouy]$)/, 'u'), r.replace(/(?<=[^aeiouy])(?=[^aeiouy]$)/, 'e')]) found.add(b);
  return [...found];
}

const LETTERS = /[ěščřžďťňů]/i, wordsOf = s => s.normalize('NFC').match(/[\p{L}\p{N}]+/gu) || [];
// a text is czech when at least every twelfth word has a letter that english, german and french do not have. one name in it is not enough
const czech = text => { if (!LETTERS.test(text)) return false; const W = wordsOf(text); return W.filter(w => LETTERS.test(w)).length * 12 >= W.length; };

// the words of a text that are forms of the given one, as they stand there
export function formsIn(text, word, plain = false) {
  const B = beginnings(word); if (!B.length || !LETTERS.test(word) && !czech(text)) return [];
  const own = shape(word, plain), begins = w => { const low = fold(w.toLowerCase()); return B.some(b => low.startsWith(b)); };
  return [...new Set(wordsOf(text))].filter(w => begins(w) && !fixed(w) && same(own, shape(w, plain)));
}
