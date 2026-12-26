// what this program is and where it keeps things, beside what it can read (check.js). told to whoever asks for --check or --version
import { existsSync } from 'fs';
import { BUILT, HERE, NAME, PACKED, READ, VERSION, astray, onPath, same } from './name.js';
import { HOME } from './words.js';
import { ROOT } from './history/store.js';
import { homeless } from './place.js';

const system = `${process.platform} ${process.arch}`;
export const itself = () => ({ name: BUILT ? NAME : 'peep', version: VERSION, ...(BUILT ? { commit: BUILT.commit, built: BUILT.day } : PACKED ? { package: 'peep-reader' } : {}), system, runtime: { bun: Bun.version, inside: !!BUILT } });
export const version = () => { const d = itself(); return { exit: 0, status: 'ok', data: { status: 'ok', exit: 0, ...d }, text: `peep ${d.version} (${BUILT ? `${d.commit}, ${d.built}` : PACKED ? 'from npm' : 'from a checkout'}, ${system})` }; };
// the runtime inside the program is not one that anybody has to install, and the one a checkout runs in is
export function program(r) {
  const d = itself(), at = BUILT || PACKED ? HERE : import.meta.dir.replace(/\/src$/, '/read.js'), first = BUILT ? onPath(NAME)[0] : undefined, called = BUILT ? !!first && same(first, process.execPath) : null, no = astray(), shut = !!homeless(HOME);
  const data = { ...r.data, program: { ...d, path: at, call: BUILT ? called ? NAME : HERE : READ, ...(BUILT ? { in_path: called, ...(first && !called ? { other: first } : {}) } : PACKED ? { in_path: !!NAME } : {}), keeps: { copies: HOME, projects: ROOT, any_project: existsSync(ROOT), ...(shut ? { writable: false } : {}) } } };
  const text = `peep ${d.version}${BUILT ? `, ${d.commit} of ${d.built}` : PACKED ? ', from npm' : ', from a checkout'}, ${system}, ${at}\n${BUILT ? `Bun ${Bun.version} is inside, nothing has to be installed for it` : PACKED ? `runs in Bun ${Bun.version}. Call it as ${READ}` : `runs in the Bun of this machine, ${Bun.version}`}${no ? '\n' + no : BUILT ? `\ncalled as ${NAME}: yes, that is this program` : ''}\ncopies of pages: ${HOME}${shut ? ', and nothing can be written there, so no page is read. WEB_READER_HOME names another folder' : ''}\nprojects: ${ROOT}${existsSync(ROOT) ? '' : ', none yet'}\n${r.text}`;
  return { ...r, data, text };
}
