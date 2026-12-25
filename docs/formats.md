# What peep reads

Files of these kinds are read from an address, and with `--file` from this machine. They take a question and most views. `peep --check` says what your machine can do.

| Kind | What you get | What you don't get |
| --- | --- | --- |
| HTML | Text, headings, tables, lists, code, comments, forms, structured data, descriptions of pictures | What a picture shows. Text that a separate stylesheet hides isn't recognized as hidden |
| Page built by a script | The page as Chrome or Chromium shows it, with frames of the same site and open shadow roots | Text that needs a POST, a socket, a click or a login. Frames of other sites. [More](web.md#pages-that-are-built-by-a-script) |
| Text, Markdown, JSON, JSON lines | The text. [Single values](reading.md#json) from JSON | |
| RSS, Atom | Every entry as a section, with the fields the feed gives | The full article, if the feed has only a summary |
| WebVTT, SubRip | What is said, under its time, with a named speaker | The film. ASS and SSA |
| Word: docx, docm, odt | Headings, text, lists, tables, notes. Headers, footers and margin comments with `--rest` | Tracked deletions, list numbers, page numbers, charts |
| Sheets: xlsx, xlsm, ods | Each sheet as a section, rows as a table, cells as shown, with saved results. 200,000 cells at most | Formulas, charts |
| Slides: pptx, pptm, odp | Slides in order, the speaker's notes under "Notes" | Charts, animations |
| EPUB | Chapters in reading order | Encrypted chapters, pages that are a picture |
| PDF | Text by page, headings, tables where the columns are clear | Drawings, formulas, tables with loose columns. A table that goes on over the page is two |
| PNG, JPEG, scanned PDF | Words, only with `--ocr` | Handwriting and layout you can rely on |

**Not read at all:** doc, xls and ppt from before 2007, RTF, Keynote, Pages, Numbers, MHTML, PostScript, and files with a password. They end with exit 2 and the reason. CSV and other text comes as plain lines, not as a table, and other XML is printed as it is.

What is in a file and wasn't read is named: a view then ends with exit 3, and an answer has a [note](answers.md#exit-0-with-a-note). No macro is run, and nothing inside a file is opened.

## Helpers

Nothing is installed or downloaded for you. Without a helper the rest still works, and a page that needs one ends with exit 2 and names it.

| For | Program | Package |
| --- | --- | --- |
| Pages built by a script, `--wait`, `--scroll`, screenshots | Chrome or Chromium. `WEB_READER_CHROME` can name one | |
| PDF | `pdftotext`, and `pdfimages` to tell a scan from a blank page | `poppler` or `poppler-utils` |
| `--ocr` on pictures | `tesseract` and its language data | `tesseract` or `tesseract-ocr` |
| `--ocr` on scanned PDF pages | `pdftoppm` as well | `poppler` or `poppler-utils` |
| Rare character sets | `iconv` | Usually there |

## Scans and pictures

```sh
peep scan.example/notice.pdf "When does the office close?" --ocr
peep --file receipt.png --text --ocr
```

`--ocr` reads at most 20 pages, in up to three of the languages that Tesseract has on this machine, English first. Everything happens locally. **It is a guess at letters.** peep says how sure Tesseract was. Compare names and figures with the picture before you quote them.

Without `--ocr`, a PDF that is only pictures ends with exit 2. One with some scanned pages is read, and the missing pages are named.

## Sizes

| What | Limit |
| --- | --- |
| A page or a document | 25 MB, after decompression |
| A PDF from the web | 60 MB |
| A document unpacked | 25 MB for a part, 40 MB in all |
| A file on this machine | 25 MB |

Bigger ones end with exit 2. Pages of about 1 MB take a few seconds.

[How pages and PDFs are taken apart, and which sites have an adapter](../design-v2/extraction.md).
