// texts that are printed as they are. they go into the standalone program with the code, so that it can show them where no checkout is
import SKILL from '../SKILL.md' with { type: 'text' };
import NOTICE from '../NOTICE.md' with { type: 'text' };
import MIT from './vendor/tldts.LICENSE' with { type: 'text' };
import MPL from './vendor/MPL-2.0.txt' with { type: 'text' };
import SUFFIXES from './vendor/public_suffix_list.dat' with { type: 'text' };
import { PLACES, termsIn } from './terms.js';

// pack.js writes in what lay there when it was built
const T = typeof PEEP_TERMS === 'undefined' ? termsIn(import.meta.dir + '/..') : PEEP_TERMS, gone = f => `The text is not in this copy, and it belongs into ${f}.`;
const PARTS = [['', NOTICE], ['peep', T.peep || gone(PLACES.peep) + ' peep is under the Apache License 2.0: https://www.apache.org/licenses/LICENSE-2.0'], ['tldts', MIT], ['Public Suffix List', MPL], [`Bun ${Bun.version}`, T.bun || gone(PLACES.bun)]];
// what a program for others needs besides is told by lacking() in terms.js. every line as it stands, only empty ones around a text go
const LICENSES = PARTS.map(([name, text]) => (name ? `# ${name}\n\n` : '') + text.replace(/^(?:[ \t]*\n)+|\s+$/g, '')).join('\n\n---\n\n');
export { SKILL, LICENSES, SUFFIXES };
