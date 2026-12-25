// the five words of a command line that are about a project and not about a page: recall, cite, changes, history and forget. only changes may
// ask a site, and only without --offline. an address that is really called that is written with its https://
import { cite, history, names, recall, say, usage } from './look.js';
import { optionIn } from '../tell.js';

export const COMMANDS = ['recall', 'cite', 'changes', 'history', 'forget'];
const VALUE = /^--(project|limit|since|lang|browser|wait|scroll|timeout)(?:=([^]*))?$/, FLAG = /^--(json|offline|all|more|debug|ocr|projects|private|help)$|^-h$/;
const TAKES = { recall: ['project', 'json', 'offline', 'limit'], cite: ['project', 'json', 'offline', 'more'], changes: ['project', 'json', 'offline', 'limit', 'since', 'lang', 'browser', 'wait', 'scroll', 'timeout', 'ocr', 'debug'], history: ['project', 'json', 'offline', 'projects'], forget: ['project', 'json', 'all'] };
// the first word that is no option and no value of one
export function commandIn(args) { for (let i = 0; i < args.length; i++) { const v = VALUE.exec(args[i]); if (v) { if (v[2] === undefined) i++; continue; } if (FLAG.test(args[i])) continue; return COMMANDS.includes(args[i]) ? args[i] : null; } return null; }

export async function run(args, { project: standing, secluded } = {}) {
  const what = commandIn(args), given = {}, words = []; let named = false;
  for (let i = 0; i < args.length; i++) { const a = args[i], v = VALUE.exec(a), f = FLAG.exec(a); if (a === '--') { words.push(...args.slice(i + 1)); break; } if (v) { given[v[1]] = v[2] ?? args[++i]; if (given[v[1]] === undefined || given[v[1]] === '' || v[2] === undefined && /^--[a-z]/.test(given[v[1]])) return { given, out: usage(`--${v[1]} needs a value`) }; } else if (f) given[f[1] || 'help'] = true; else if (!named && a === what) named = true; else if (/^--?[a-z]/i.test(a)) return { given, out: usage(`${optionIn(a)}, see --help history`) }; else words.push(a); }
  if (given.help) return { given, help: true }; if (given.private) return { given, out: usage('a private read sees no project, so --private does not go with ' + what) }; const odd = Object.keys(given).find(k => !TAKES[what].includes(k)); if (odd) return { given, out: usage(`--${odd} does not go with ${what} (--help history)`) };
  if (what === 'history' && given.projects) return { given, out: secluded ? usage('this is a private session (WEB_READER_PRIVATE), and it sees no project') : names() };
  if (secluded) return { given, out: usage('this is a private session (WEB_READER_PRIVATE), and it sees no project') };
  const { json, debug, project = standing, ...o } = given, said = words.join(' ').trim(); if (project === undefined) return { given, out: usage(`which project? peep ${what} ... --project NAME, or WEB_READER_PROJECT=NAME for a whole session`) };
  if (what !== 'recall' && words.length > 1) return { given, out: usage(what === 'changes' || what === 'cite' ? `${what} takes one ${what === 'cite' ? 'reference' : 'address'}` : `${what} takes one address or none`) };
  if (what === 'recall') return { given, out: recall(said, { project, ...(o.limit ? { limit: o.limit } : {}) }) }; if (what === 'cite') return { given, out: cite(said, { project, more: !!o.more }) };
  const { addressOf } = await import('../reader.js'); let url; if (said) try { url = addressOf(said).url; } catch (e) { return { given, out: usage(e.message) }; }
  if (what === 'history') return { given, out: history(url, { project }) }; if (what === 'forget') return { given, out: o.all && !url || url && !o.all ? await forget(url, { project }) : usage('forget takes the address of a page, or --all for the whole project') };
  if (!url) return { given, out: usage('changes needs an address') }; const { changes } = await import('./reads.js'); return { given, out: await changes(url, { project, ...o }) };
}
// gone for good, from the history and from the project's place for copies. nothing is asked of anybody
export async function forget(url, { project } = {}) {
  const { NAME, SPACE, Trouble, dropCopies, forgetPage, forgetProject, spaceOf } = await import('./store.js'); if (typeof project !== 'string' || !NAME.test(project)) return usage('which project? Name it with project, on the command line --project NAME');
  const { existsSync, rmSync } = await import('fs'), { HOME } = await import('../words.js'), away = space => { if (space?.startsWith(SPACE) && existsSync(`${HOME}/spaces/${space}`)) rmSync(`${HOME}/spaces/${space}`, { recursive: true, force: true }); }, nothing = why => say('not_found', 1, { project, removed: 0, error: why }, 'NOT FOUND: ' + why);
  try {
    if (url === undefined) { const had = forgetProject(project); if (!had) return nothing(`there is no project ${project}`); away(had.space); return say('ok', 0, { project, removed: had.pages, project_removed: true }, `project ${project} is removed, with ${had.pages} page${had.pages === 1 ? '' : 's'} and the copies of them`); }
    const space = spaceOf(project), had = space && forgetPage(project, url); if (!had) return nothing(`there is no project ${project}`); dropCopies(space, had.urls);
    return had.pages ? say('ok', 0, { project, removed: had.pages, versions: had.versions, addresses: had.urls }, `removed from project ${project}: ${had.urls.join(', ')} with ${had.versions} version${had.versions === 1 ? '' : 's'} and the copies of it`) : nothing(`project ${project} does not hold that address`);
  } catch (e) { if (!(e instanceof Trouble)) throw e; return say('no_history', 2, { project, error: e.message }, 'NO HISTORY: ' + e.message); }
}
