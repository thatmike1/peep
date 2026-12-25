// github's own frame around what people wrote: menus, panels and buttons, the list of files that is set twice, and what is loaded later.
// who wrote which comment is in talk.js
import { zones, zone, twice } from './page.js';

export const github = { name: 'github', might: h => h.includes('github.githubassets.com') && /<meta name="(?:expected-hostname|hostname)" content="github\.com"/.test(h),
  read(p) { const gaps = [], skip = [], own = [];
    // each file name stands in a cell for small windows and in one for wide ones, and so does the heading over them
    for (const e of p.pick('td.react-directory-row-name-cell-small-screen, .OverviewTable th[colspan="2"]')) { const twin = e.row[e.i + 1]; if (twin) skip.push(...twice(p, e, twin)); }
    for (const t of p.pick('[aria-labelledby="folders-and-files"]')) for (const e of p.inside(t, 'th')) { const twin = e.row[e.i + 1]; if (e.a.colspan === '2' && twin) skip.push(...twice(p, e, twin)); }
    // the files of a release come in a second step, and so do some parts of a page that say "loading"
    const later = p.pick('include-fragment[src*="/releases/expanded_assets/"]'); if (later.length) gaps.push(`the files of ${later.length > 1 ? `${later.length} releases are` : 'this release are'} loaded in a second step and are not in the page`);
    const failed = p.pick('.js-diff-progressive-container include-fragment, include-fragment[src*="/diffs"]'); if (failed.length) gaps.push('part of the changed files is loaded in a second step and is not in the page');
    // a tag, a commit and an author beside the text of a release belong to that release
    for (const s of p.pick('section[aria-labelledby^="hd-"]')) { const h = p.first(s, 'h2'), t = p.text(h); if (t) own.push(zone(s, { label: t.slice(0, 140), wall: true })); }
    // what stands beside the files for a wide window stands over them for a narrow one
    const narrow = p.pick('[class*="NarrowOnly__"]')[0], wide = p.pick('[class*="borderGrid__"], .BorderGrid')[0]; if (narrow && wide) own.push(zone(narrow, { edge: true }));
    // parts of the page that only a script fills in: their headings stand there with nothing under them
    const bare = [...new Set(p.pick('[class*="sidebarSection__"]:has([class*="Skeleton"]), [class*="Box__"]:has(> [data-testid="loading"])').map(e => p.text(p.first(e, 'h2'))).filter(Boolean))]; if (bare.length) gaps.push(`${bare.map(t => `“${t}”`).join(', ')} ${bare.length > 1 ? 'are' : 'is'} filled in by a script later and empty here`);
    // open, closed or merged: a word beside the title that nothing calls the state
    const signs = p.pick('[data-testid="header-state"], .gh-header-meta .State'), state = signs.map(p.text).find(Boolean), what = /(?:Issue|Pull Request|Discussion) #\d+/.exec(p.text(p.pick('title')[0]))?.[0]; if (what) own.push(...zones(signs.slice(0, 1), { label: what }));
    const title = p.text(p.pick('[data-testid="issue-title"], .gh-header-title .js-issue-title')[0]), labels = [...new Set(p.pick('[data-testid="issue-labels"] a, .js-issue-labels a').map(p.text).filter(t => t && t.length < 60))].join(', ');
    const facts = state && title ? [{ name: 'issue', rows: [{ title, state, ...(labels ? { labels } : {}) }] }] : [];
    return { gaps, skip, rows: facts, zones: [...zones(p.pick(FRAME), { edge: true }), ...own, ...zones(p.pick('article.markdown-body'), { wall: true, apart: p.has('data-testid="directory-content"') })] }; } };
const FRAME = ['header[role="banner"], .js-header-wrapper, .js-skip-to-content, .footer, .file-navigation, .pagehead-actions, .js-stale-session-flash, .UnderlineNav, .flash, .paginate-container, .js-notification-shelf, .js-branch-select-menu, #repository-details-container',
  '[data-component="Tooltip"], [data-testid="repo-header-actions"], [data-component="PageHeader.ContextArea"], [data-component="PageHeader.Actions"], [data-component="PH_Actions"], [data-testid="issue-header"] [class*="ctions"], .gh-header-actions, [class*="actionsWrapper__"], [class*="LocalNavigation"], [class*="InternalVisuallyHidden"], [href^="/contact/report-content"], [data-testid="issue-viewer-metadata-container"] h2.sr-only, .discussion-timeline-actions, .js-comment-form-actions'].join(', ');
