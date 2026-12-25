// texts that are printed as they are. they go into the standalone program with the code, so that it can show them where no checkout is
import SKILL from '../SKILL.md' with { type: 'text' };
import NOTICE from '../NOTICE.md' with { type: 'text' };
import MIT from './vendor/tldts.LICENSE' with { type: 'text' };
import MPL from './vendor/MPL-2.0.txt' with { type: 'text' };
import SUFFIXES from './vendor/public_suffix_list.dat' with { type: 'text' };
import { termsIn } from './terms.js';

// pack.js writes in what lay there when it was built
const T = typeof PEEP_TERMS === 'undefined' ? termsIn(import.meta.dir + '/..') : PEEP_TERMS;
const LICENSES = [NOTICE, '# peep\n\n' + (T.peep || 'No license has been chosen yet. Until there is one, this program is not for passing on.'), '# tldts\n\n' + MIT, '# Public Suffix List\n\n' + MPL, `# Bun ${Bun.version}\n\n` + (T.bun || 'The text of its license file is not in this copy. The address above has the newest one.')].map(t => t.trim()).join('\n\n---\n\n');
export { SKILL, LICENSES, SUFFIXES };
