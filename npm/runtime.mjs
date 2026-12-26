// the Bun that npm fetched with this package, and how it is started here. one in the PATH may be another version, or somebody else's, and none is looked for
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url)), need = createRequire(import.meta.url);
// a Bun that runs a source file takes .env, bunfig.toml and tsconfig.json from the folder it is called in, and either of the last two can put other
// code in place of this. so it gets empty ones of ours, and it never fetches a package
export const SHUT = ['--no-env-file', '--no-install', `--config=${join(HERE, 'bunfig.toml')}`, `--tsconfig-override=${join(HERE, 'tsconfig.json')}`];
export function runtime() {
  const [[name, version]] = Object.entries(need('../package.json').dependencies); let at; try { at = need.resolve(name + '/package.json'); } catch {}
  // further up there may be one that belongs to the project this is a part of
  const found = at && need(at).version; if (found !== version) throw new Error(`Bun ${version} belongs to peep-reader and is not here${found ? `, only ${found}` : ''} (${name}). Install peep-reader again. WEB_READER_BUN can name another Bun`);
  return join(dirname(at), 'bin/bun');
}
