// what this installation can do, without asking anybody
import { existsSync } from 'fs';
import { hasModel } from './words.js';
import { chrome } from './get.js';
import { VIEWS, MOST, AT_ONCE, FORMAT } from './reader.js';
import { BOUNDS } from './crawl.js';
export function check() {
  const browser = !!chrome(), pdf = !!Bun.which('pdftotext'), scans = pdf && !!Bun.which('pdfimages'), words = hasModel();
  const data = { format: FORMAT, status: 'ok', exit: 0, bun: Bun.version, can: { questions: true, views: VIEWS, several: { most: MOST, at_once: AT_ONCE }, pdf, tells_scanned_pages: scans, request: { browser: browser ? ['never', 'auto', 'always'] : ['never', 'auto'], wait: browser, scroll: browser, lang: true, timeout: { most: 300 }, cache: ['no', 'only'], space: true }, save: { out: true, screenshot: browser, full_page: browser, pdf: browser }, site: { map: true, crawl: true, resume: true, runs_scripts: false, limits: BOUNDS }, formats: ['html', 'text', 'markdown', 'json', ...(pdf ? ['pdf'] : []), 'feed', 'captions', 'docx', 'epub'], script_built_pages: browser, word_table: words }, cannot: ['search the web', 'submit forms', 'get past a refusal, a login or a bot check', 'read scanned PDFs', 'read spreadsheets or presentations'] };
  return { exit: 0, status: 'ok', data, text: `questions, views and up to ${MOST} addresses at once: yes\nPDF: ${pdf ? 'yes' : 'no, pdftotext is not installed (package poppler or poppler-utils)'}${pdf ? `\nPDF pages that are only a picture: ${scans ? 'named, not read' : 'cannot be told from blank ones, pdfimages is not installed (same package)'}` : ''}\nfeeds, captions, Word documents, EPUB books: yes\npages built by a script: ${browser ? 'yes' : 'no, no Chrome or Chromium was found (WEB_READER_CHROME can name one)'}\n--browser always, --wait, --scroll: ${browser ? 'yes' : 'no, for the same reason'}\n--screenshot, --full-page, --pdf: ${browser ? 'yes, without the pictures of the page' : 'no, for the same reason'}\n--lang, --timeout, --cache, --space, --out: yes\n--map, --crawl, --resume: yes, one origin, without scripts\nword table: ${words ? 'yes' : 'no, and not needed (bun src/setup.js)'}\nBun ${Bun.version}` };
}
