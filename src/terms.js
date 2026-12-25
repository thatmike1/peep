// the two texts that a copy for somebody else needs and that not every checkout has: the license of peep, and the license file of the Bun that goes
// into the program. they are taken up as soon as they lie here, and what is missing is said
import { existsSync, readFileSync } from 'fs';

export const PLACES = { peep: 'LICENSE', bun: `licenses/bun-${Bun.version}.md` };
export const termsIn = root => Object.fromEntries(Object.entries(PLACES).map(([k, f]) => [k, existsSync(`${root}/${f}`) ? readFileSync(`${root}/${f}`, 'utf8').trim() : null]));
export const lacking = t => [t.peep ? '' : `a license of its own (${PLACES.peep}). Without one nobody else may pass it on`, t.bun ? '' : `the license file of Bun ${Bun.version} (${PLACES.bun}), with what it asks for the parts under LGPL-2`].filter(Boolean);
