// what this installation can do, without asking anybody
import { existsSync } from 'fs';
import { hasModel } from './words.js';
import { chrome } from './get.js';
import { VIEWS, MOST, AT_ONCE, FORMAT } from './reader.js';
export function check() {
  const browser = !!chrome(), pdf = !!Bun.which('pdftotext'), words = hasModel();
  const data = { format: FORMAT, status: 'ok', exit: 0, bun: Bun.version, can: { questions: true, views: VIEWS, several: { most: MOST, at_once: AT_ONCE }, pdf, script_built_pages: browser, word_table: words }, cannot: ['search the web', 'submit forms', 'get past a refusal, a login or a bot check', 'read scanned PDFs'] };
  return { exit: 0, status: 'ok', data, text: `questions, views and up to ${MOST} addresses at once: yes\nPDF: ${pdf ? 'yes' : 'no, pdftotext is not installed (package poppler or poppler-utils)'}\npages built by a script: ${browser ? 'yes' : 'no, no Chrome or Chromium was found (WEB_READER_CHROME can name one)'}\nword table: ${words ? 'yes' : 'no, and not needed (bun src/setup.js)'}\nBun ${Bun.version}` };
}
