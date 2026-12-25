// the texts that go with a copy for somebody else: the license of peep, the license file of the very Bun that goes into the program, and the texts
// of what that Bun links in. each is known by its sum, so that a changed or made-up text does not pass for it. nobody has put the third together
// yet, so it has no sum, and whatever lies in its place is not taken: a program for others needs that text, and its sum here
import { createHash } from 'crypto';
import { existsSync, readFileSync } from 'fs';

const BUN = Bun.version;
export const PLACES = { peep: 'LICENSE', bun: `licenses/bun-${BUN}.md`, parts: `licenses/bun-${BUN}-parts.md` };
// the Apache License 2.0 as apache.org has it, and LICENSE.md of the tag bun-v1.5.0 (LICENSES.md says how both were checked)
const SUMS = { peep: 'cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30', bun: { '1.5.0': '16f24303cf09bbea532339982d76693e126fc8baa86238279419fa86926eb1ff' }[BUN] };
const sum = t => createHash('sha256').update(t).digest('hex');
export const termsIn = root => Object.fromEntries(Object.entries(PLACES).map(([k, f]) => [k, existsSync(`${root}/${f}`) ? readFileSync(`${root}/${f}`, 'utf8') : null]));
export const lacking = t => [
  !t.peep ? `the license of peep (${PLACES.peep})` : sum(t.peep) !== SUMS.peep ? `the unchanged text of the Apache License 2.0 (${PLACES.peep} holds another one)` : '',
  !t.bun ? `the license file of Bun ${BUN} (${PLACES.bun})` : sum(t.bun) !== SUMS.bun ? `the license file of Bun ${BUN} as it was published (${PLACES.bun} is not known to be that)` : '',
  !t.parts || sum(t.parts) !== SUMS.parts ? `the license texts of what Bun ${BUN} links in, which its own file only lists, and what LGPL-2 asks for: a way to link the program again with a changed JavaScriptCore (${PLACES.parts})` : '',
].filter(Boolean);
