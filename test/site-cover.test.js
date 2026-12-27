// evidence that the rule takes in more than one wording is lit where it was printed. the page and the replies are made up
import { expect, test } from 'bun:test';
import '../site/cover.js';

const { cover, marked } = globalThis.PEEP_COVER, CALL = 'fill(jar, *, spoons=4)', ROW = 'spoons | 4 | How many go in';
const page = `## fill\n\n\`\`\`\n${CALL}\n\`\`\`\n\n| Name | Default | Meaning |\n| --- | --- | --- |\n| spoons | 4 | How many go in |\n\nThe jar stays open.\n`;
const item = more => ({ id: 'default', what: 'The default', words: 'fill(jar, *, spoons=4', ...more }), OR = { or: ['spoons … 4 … How many go in'] };
const kase = (lines, found, more = OR) => ({ expected: [item(more)], defuddle: { stdout: page }, peep: { claim: 'sure', stdout: ['A title', ...lines, ''].join('\n'), evidence: { missing: found ? [] : ['default'] } } });
const need = c => cover(c).blocks.flatMap(b => b.bits).filter(b => b.need), lit = c => need(c).filter(b => b.shown).map(b => b.text).join(' '), dark = c => need(c).filter(b => !b.shown).map(b => b.text).join(' ');
const mark = (text, more = OR) => marked(text, [item(more)], ['default']).filter(x => x.need).map(x => x.text);

test('the other wording is the evidence when it is the one that was printed', () => { const c = kase(['# fill', ROW], true); expect([lit(c), dark(c)]).toEqual(['spoons 4 How many go in', '']); expect(mark(ROW)).toEqual(['spoons', '4', 'How many go in']); });
test('the first wording is the evidence when it was printed, alone or with the other', () => { for (const lines of [[CALL], [CALL, ROW]]) { const c = kase(lines, true); expect([lit(c), dark(c)]).toEqual(['fill(jar, *, spoons=4', '']); } expect(mark(`${ROW}\n${CALL}`)).toEqual(['fill(jar, *, spoons=4']); });
test('what is missing stays dark in its first wording, whatever else was printed', () => { for (const lines of [['The jar stays open.'], [ROW]]) { const c = kase(lines, false); expect([lit(c), dark(c)]).toEqual(['', 'fill(jar, *, spoons=4']); } });
test('a record without other wordings is shown as before', () => { expect(lit(kase([CALL], true, {}))).toBe('fill(jar, *, spoons=4'); expect(dark(kase([ROW], true, {}))).toBe('fill(jar, *, spoons=4'); expect(mark(ROW, {})).toEqual([]); });
