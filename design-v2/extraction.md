# Extraction coverage and page adapters

How peep turns a page or a file into text it can answer from, what it knows about particular kinds of pages, and where it stops. Written on 25 December 2026 for the second run.

## How a page is read

`fromHtml(html, { url })` in `src/page.js` walks the source once and makes blocks: headings, paragraphs, list items, rows, code. Before the walk it asks `adapt(html)` in `src/adapters/index.js` what is known of this page. The second argument turns the adapters on. Documents that peep converts itself pass none.

An adapter only says what parts of the source are: a menu, a comment and its author, a table made of boxes. It never writes text of its own, so whatever is printed is what the page says. A page that no adapter knows is read as it always was.

### Adding an adapter

Take a museum shop whose size chart is made of boxes, and whose line about other visitors is read as text:

```js
const museum = {
  name: 'museum shop',
  // a cheap look at the source. false for nearly every page, and never by address, so a saved page counts too
  might: html => html.includes('data-museum-shop'),
  read(page) {
    const chart = page.pick('.size-chart')[0], as = [];
    if (chart) {
      as.push([chart, 'table']);
      for (const row of page.inside(chart, '.line')) {
        as.push([row, 'tr']);
        page.inside(row, '.box').forEach((box, i) => as.push([box, box.a.class.includes('name') ? 'th' : 'td', i === 0]));
      }
    }
    return { as, zones: page.pick('.others-look-at').map(e => ({ from: e.start, to: e.inside, edge: true })) };
  },
};
```

1. Put it into the file of its kind in `src/adapters/` and into the list that file exports.
2. Return only what you are sure of. All that `read` may return stands at the top of `src/adapters/index.js`. An adapter that returns nothing changes nothing and is not named.
3. Test it in `test/v2-extraction-adapters.test.js` with a small made-up page, and test a page that only looks like it.
4. Read saved pages with the old and the new code and compare the words: whatever leaves the text must be a menu or a repeat.

The example above is run by the test "the example in the design note works".

### General rules, for every page

- Menus told by a role count as menus only outside the main part. A role inside an article once took side boxes out of Wikipedia.
- The caption of the figure a table stands in, or a line beside it that opens with its number ("Table 4. Weight of each engine"), belongs to the table.
- One cell over several columns is printed under each of them. `starts` on the row says which cells the page really has.
- Two links side by side are two words, except in scripts written without blanks.

## Discussions

`src/adapters/talk.js` knows Hacker News, Discourse, GitHub, Reddit old and new, Stack Exchange, XenForo, phpBB and Lobsters. Each comment keeps its author, date and votes, and the one it answers. `src/thread.js` finds comments on other pages by their markup.

`threadOf(html)` gives `{ talks, list, notes, gaps }`. An item has `text`, `quotes` and `parts`, the last with own and quoted words in their order. `gaps` says what the page itself says is missing, such as "106 remaining items".

**Forums set out with tables** (`src/adapters/board.js`): a post is a table row with a name in the first cell and at least two of four signs: a day at the head of the words, member facts ("Joined:", "Posts:"), a class or id for the words, a header "Author, Message". A page with one post needs three. A quotation, nested ones too, is marked as quoted and keeps its "Ann wrote:" line.

**Quotations outside comments** (`src/signed.js`): the author is the name the page puts beside the words. That is a dash, a `<cite>` or `<footer>`, "name, role" under them, "Ann said:" above them, or the one marked name in a testimonial. A card that closed before the quotation does not name it, and in general the text after a row of such cards belongs to none of them (`carded` in `src/page.js`). If a line could belong to the quotation above or the one below, `by` is `{ author: null, maybe: [names] }`. A signed quotation has `aside: 'signed'`, one inside a comment keeps `aside: 'quote'`.

**What somebody wrote later** (`laterWords(blocks, shown, question)` in `src/thread.js`): the same person's later posts that go on about what is shown, and a count of the others. Dates decide what is later if every post has one, else the order on the page. "Guest", "Anonymous" and the like are never taken for one person. The answer engine has to call it.

## The door for documents

```js
import { maybeDocument, documentOf } from './documents.js';
maybeDocument(contentType, address, { ocr })   // '' | 'pdf' | 'file': worth loading as a document?
await documentOf(bytes, { signal, most, ocr }) // null | { error, passing? } | { type, body, unread?, pictures?, scans?, bare?, told?, broken? }
```

`made(type)` in `src/office.js` is true for the kinds whose `body` is html made here: docx, epub, xlsx, pptx, odt, ods, odp.

`unread` names parts that hold something and were not read, so a miss is no proof of absence. `told` is a note to print as it is. `passing` says the trouble is on this machine and not in the file.

Raise `READING` in `src/documents.js` whenever a document gives other text than before. A copy read the old way is then fetched anew instead of being confirmed.

## PDF

`pdftotext -tsv` tells where each word stands. `src/sheet.js` makes rows, heads, headings and running lines of that and hands them to `fromPlain` with control characters as marks. If the two readings disagree about the number of pages, or more than 0.2% of the letters are missing, the plain text stands.

- Tables line by line where figures stand in columns, and block by block where cells are paragraphs. Parts under each other keep their own title and heads.
- Labels with what stands beside them ("Published:", "June 2022") are rows without a head.
- Headings by size, or by a bold face that only short lines of their own are set in.
- A table that a printer moved to the head or foot of a page stands under the title only.
- A hyphen at the end of a line stays if the rest of the text knows the word with it ("case-insensitive"), if both halves are words there, or in an address.

## Limits

- **Proven on real pages:** Hacker News, Discourse, a GitHub issue and repository, arXiv, ACL, PLOS, Javadoc, docs.rs, pkg.go.dev, MDN and eight PDFs.
- **Proven on made-up pages only:** table forums (phpBB 2, vBulletin 3, Simple Machines, Invision), Reddit, Stack Exchange, XenForo, phpBB 3, Lobsters, GitHub pull requests, LaTeXML, Shopify, WooCommerce, product data, YouTube and podcast pages. Their markup may have changed.
- **Not in the page, so not read:** comments behind "load more", release files GitHub loads later, prices that a script fetches, captions a video only names. The missing part is told where the page gives a sign of it.
- **PDF:** no names for columns whose heads are turned sideways, no reading of drawings and formulas, a table that goes on over the page is two tables, and no table where the checks are in doubt. A page with more than 2500 separate lines stays plain text, so that no file can keep the reader busy. The fullest real page seen has 615.
- **OCR:** only when asked for, only with languages already installed, 20 pages at most. It is a guess and says so.
- **Not taken:** Office files from before 2007, files with a password, macros, RTF, Keynote, Pages, Numbers.
