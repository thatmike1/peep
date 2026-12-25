// texts that are printed as they are. they go into the standalone program with the code, so that it can show them where no checkout is
import SKILL from '../SKILL.md' with { type: 'text' };
import OWN from '../LICENSES.md' with { type: 'text' };
import MIT from './vendor/tldts.LICENSE' with { type: 'text' };
import MPL from './vendor/MPL-2.0.txt' with { type: 'text' };
import SUFFIXES from './vendor/public_suffix_list.dat' with { type: 'text' };

const LICENSES = [OWN, '# tldts, in this program\n\n' + MIT, '# The Public Suffix List, compiled into tldts\n\nIts source as it was used: licenses --suffix-list prints it.\n\n' + MPL].map(t => t.trimEnd()).join('\n\n---\n\n');
export { SKILL, LICENSES, SUFFIXES };
