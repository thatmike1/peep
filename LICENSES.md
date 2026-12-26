# Licenses

**peep is under the [Apache License 2.0](LICENSE).** That covers its code, tests, guides and examples. It doesn't cover the parts below, which keep their own terms, and nobody's web pages.

Checked on 25 December 2026. This is an inventory, not legal advice.

| You get | It holds | Read |
| --- | --- | --- |
| The source | peep, tldts and the Public Suffix List | [LICENSE](LICENSE), [NOTICE.md](NOTICE.md), [the texts in src/vendor](src/vendor) |
| The npm package `peep-reader` | The same, and no Bun. npm fetches that as a package of its own, from its makers | `peep licenses`, or the same files in the package |
| A program you build | The same, and Bun 1.5.0 | `peep licenses`, or `NOTICES.txt` beside the program |

`LICENSE` is the [text of apache.org](https://www.apache.org/licenses/LICENSE-2.0.txt) byte for byte, SHA-256 `cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30`. A test holds it to that.

## In the source

Reading needs Bun and the folder `src/`. A checkout installs no npm package, and the MCP server uses no SDK. The readers for feeds, captions, Office files, EPUB, comments and selectors, and the ranking, are peep's own code.

**[src/learned.js](src/learned.js) holds 219 numbers in five tables, and no text of a page or a question.** They say how much each sign of a passage counts. A training program of peep fitted them locally. By its own count it was given 582 questions with known answers on 103 saved web pages. It also took 103 headings of saved pages that are questions themselves, with the text under the heading as the answer. The headings went into `WEIGHTS` only, and not every question went into every table. The saved pages belong to whoever wrote them. Only the numbers are supplied here, without the pages, the questions, the answers or the training program.

Two of the tables, `VERDICT_LOCAL` and `THERE_LOCAL`, were fitted with scores of the optional [MiniLM model](#an-experiment-that-is-off) among their signs. peep reads them only when that model is switched on. The other three were fitted without its scores. The model itself isn't supplied. This describes the file as it is now, and says nothing about older revisions.

**[src/nearest.js](src/nearest.js) holds eleven more fitted numbers, and no text of a page or a question.** They are used only on short pages, before peep says "not found". Ten say how much each sign of a line counts, and one is the starting value. They were fitted locally with a small program of peep, by logistic regression.

- **Pages and questions:** 713 questions on 123 short pages. All of them were made up for this project by the AI agent that wrote this part of peep. In one set, two pages and seven questions follow a made-up test site that another AI agent had written for peep, partly word for word. None was taken from a website or a published dataset.
- **Labels:** the same agent wrote down for each question which words the right line has to contain. A line with them counted as right, every other line as wrong. For a question without an answer all lines counted as wrong.
- **Questions put to the wrong page:** 1,114 more examples were made by asking a page the questions of other pages. All lines counted as wrong there. These pairs were not checked one by one.
- **The counts in the source comment** (54 of 78 missed lines found, 5 wrong, 668 of 708 left alone) come from checking the fit with a tenth of the pages held out in turn. They don't say how well peep does now. On new pages it does clearly worse.

**[src/spheres.js](src/spheres.js) is a word list:** 214 lines with about 4,500 words and word stems in English, Czech, German, French and Spanish, one line for each everyday topic. The same AI agent wrote it for this project, without copying from or loading a dictionary, a thesaurus, word vectors or a dataset. It wrote part of the list after it had seen some of the made-up pages. The pages, the questions and the fitting program are not needed to run peep. Many of the pages and questions stand in the tests.

### tldts and the Public Suffix List

**[tldts 7.4.19](https://registry.npmjs.org/tldts/7.4.19)** includes [tldts-core](https://raw.githubusercontent.com/remusao/tldts/4ecabd1690a72c8e30dbaeb24502f7355908830b/packages/tldts-core/package.json). Copyright © 2017 Thomas Parisot, 2018 Rémi Berson. Keep the [MIT copyright and permission notice](src/vendor/tldts.LICENSE) with [the bundle](src/vendor/tldts.js). The notice matches the [upstream license](https://raw.githubusercontent.com/remusao/tldts/4ecabd1690a72c8e30dbaeb24502f7355908830b/LICENSE) byte for byte.

The [npm archive](https://registry.npmjs.org/tldts/-/tldts-7.4.19.tgz) passed the registry’s SHA-512 integrity check. Compared with `dist/index.esm.min.js`, the local file adds a notice and omits the final source-map comment. The executable bytes match.

The [upstream build](https://raw.githubusercontent.com/remusao/tldts/4ecabd1690a72c8e30dbaeb24502f7355908830b/packages/tldts-utils/src/update.ts) compiles the **[Public Suffix List](https://publicsuffix.org/list/)** into the bundle. The list is under MPL 2.0. peep uses only the compiled copy. These two files come with it so the source and its terms are available offline:

| File | Upstream | Local copy |
| --- | --- | --- |
| [public_suffix_list.dat](src/vendor/public_suffix_list.dat) | [Revision `52b71b3c`, 17 October 2026](https://raw.githubusercontent.com/publicsuffix/list/52b71b3c4576ff77450cc7ebcfc7f34a916af3f9/public_suffix_list.dat) | Unmodified, with its original header. SHA-256 `3d92f70d719426d7e82dc4aee181058d0ad570d2559f0ea3ece8e731a25e5f33`. |
| [MPL-2.0.txt](src/vendor/MPL-2.0.txt) | [`LICENSE` at the same revision](https://raw.githubusercontent.com/publicsuffix/list/52b71b3c4576ff77450cc7ebcfc7f34a916af3f9/LICENSE), SHA-256 `66a3107d5ad6a058aab753eaac2047ccb2ed0e39465dd0fe5844da3e300d5172` | One trailing space removed from line 38, otherwise identical. SHA-256 `3f3d9e0024b1921b067d6f7f88deb4a60cbe7a78e76c64e3f1d7fc3b779b9d04`. |

All 10,857 decoded entries in the bundle, including alternate encodings, matched this list revision. A separate offline check resolved a sample name for each of the list’s 10,398 rules through the bundle and found no mismatch.

This arrangement treats the compiled list as executable form under MPL §§3.1–3.4. That is a reading of the license, not legal advice. Keep both files and the tldts notice with any copy of peep. When tldts is updated, replace the list with the revision compiled into the new bundle and update this section. See [Mozilla’s guidance, Q8–Q10](https://www.mozilla.org/en-US/MPL/2.0/FAQ/).

## In the npm package

`peep-reader` holds the files of this source that reading needs, unchanged, with the license texts above. **Bun isn't in it.** It is named as a dependency, [`@oven/bun-linux-x64`](https://www.npmjs.com/package/@oven/bun-linux-x64) 1.5.0, and npm gets it from the registry, where its makers published it under MIT. So nobody gets a Bun from peep. The `bin/bun` in that package is byte for byte the runtime [below](#in-the-standalone-program), with the same SHA-256. Neither package runs a script when it is installed.

## In the standalone program

[pack.js](https://github.com/thatmike1/peep/blob/main/pack.js) puts the reader and Bun into one executable, so there **Bun is supplied and not separate**. `peep licenses` prints [NOTICE.md](NOTICE.md) with the texts, and `peep licenses --suffix-list` prints the source of the suffix list.

[licenses/bun-1.5.0.md](licenses/bun-1.5.0.md) is the license file of exactly that Bun:

| | |
| --- | --- |
| From | [`LICENSE.md` at the tag bun-v1.5.0](https://raw.githubusercontent.com/oven-sh/bun/bun-v1.5.0/LICENSE.md), commit `9749a871ac9f4fec0bc51eea60116890314e5e37`, unchanged. SHA-256 `16f24303cf09bbea532339982d76693e126fc8baa86238279419fa86926eb1ff` |
| The runtime it belongs to | The Bun used here names the revision `9749a871a`. Its SHA-256 `323303f7f3d43ff465f76d452a6a3a4a95c1493f76a4441b3f819f9a4e197f63` is that of the file in `bun-linux-x64.zip` of [the release](https://github.com/oven-sh/bun/releases/tag/bun-v1.5.0), and the archive matches the release's own list of sums |

**The program is not ready to be given to others.** Building one for yourself is fine. For handing it out, two things are open:

1. Bun's file *lists* what is linked into Bun and under which terms. It doesn't hold those license texts, and several of them ask that a copy comes with the program.
2. JavaScriptCore and WebKit are under LGPL-2 and linked in. Bun's file quotes what follows from that: whoever hands out the program has to let people change that library and link the program again.

`pack.js` says so at the end of every build and writes it into `build.json` under `lacks`. That stays until somebody has settled both, written the result to `licenses/bun-1.5.0-parts.md` and entered its sum in [src/terms.js](src/terms.js). The source isn't affected, because it holds no Bun.

## Programs that peep starts or needs

None of these is supplied here.

| Component | When it runs | License evidence |
| --- | --- | --- |
| [Bun](https://github.com/oven-sh/bun/blob/main/LICENSE.md) | Required. Checked with 1.5.0. | Bun itself is MIT. Its license file identifies additional terms for linked components, including LGPL-2 for JavaScriptCore and WebKit. |
| [Google Chrome](https://www.google.com/chrome/terms/) or [Chromium](https://chromium.googlesource.com/chromium/src/+/main/LICENSE) | Optional headless rendering via [the browser launcher](src/keeper.js). | Chrome binaries have Google’s terms. Chromium’s source license is BSD 3-Clause, with separate third-party components. |
| [Node.js](https://github.com/nodejs/node/blob/main/LICENSE) | Optional, only for [node.mjs](node.mjs), which uses `child_process` and `url` from Node itself. Checked with 22.23, 24.24 and 26.8. | MIT, with bundled component notices. |
| [jq](https://jqlang.org/) | Optional, only in one example of `--help search`. | The installed Arch package 1.8.2 says MIT. |
| [Tesseract](https://github.com/tesseract-ocr/tesseract) and its language data | Optional, only with `--ocr`. | Apache-2.0 for [the program](https://github.com/tesseract-ocr/tesseract/blob/main/LICENSE) and [the data](https://github.com/tesseract-ocr/tessdata_fast/blob/main/LICENSE). |
| Poppler’s `pdftotext`, `pdfimages` and `pdftoppm` | Optional, for PDFs. `pdfimages` only lists pictures, to tell [scanned pages](src/pdf.js) from blank ones, and `pdftoppm` draws a page for `--ocr`. | The [Arch package](https://archlinux.org/packages/extra/x86_64/poppler/) lists multiple licenses. Installed Poppler 26.08.0 includes GPL v2 and v3 texts and Xpdf notices. I did not establish a single SPDX expression for the built executable. |
| GNU `iconv` | Optional encoding fallback in [the fetcher](src/get.js). | The [glibc utility source](https://raw.githubusercontent.com/bminor/glibc/master/iconv/iconv_prog.c) says GPL-2.0-or-later. Other systems may supply a different implementation. |
| [MCP Inspector 2.20.0](https://registry.npmjs.org/@modelcontextprotocol/inspector/2.20.0) | Optional, only if you install it yourself for [the client setup](MCP.md). peep doesn’t include, need or start it. | Its [license file](https://github.com/modelcontextprotocol/inspector/blob/main/LICENSE) describes a move from MIT to Apache-2.0, with each part under one of them, and CC-BY-4.0 for documentation. The 120 packages installed with it name MIT, Apache-2.0, ISC, BSD-3-Clause, BlueOak-1.0.0, MPL-2.0 for lightningcss, or a choice of MIT or CC0-1.0 for type-fest 5.10.0. |
| [MCPorter 0.18.0](https://registry.npmjs.org/mcporter/0.18.0) | Optional, likewise only if you install it yourself. | [MIT](https://github.com/steipete/mcporter/blob/main/LICENSE). The 43 packages installed with it name MIT, Apache-2.0 or ISC. |

## An experiment that is off

`WEB_READER_RERANKER` can name a folder with the model [cross-encoder/ms-marco-MiniLM-L6-v2](https://huggingface.co/cross-encoder/ms-marco-MiniLM-L6-v2) (Apache-2.0). peep doesn't supply, fetch or recommend it. It was trained on MS MARCO, whose terms speak of non-commercial research. Read them before you use or pass on the model.

[src/setup.js](https://github.com/thatmike1/peep/blob/main/src/setup.js) is left from an earlier version. It fetches a word table that answers no longer use, so don't run it.

## Services and pages

Without `--in`, `peep search` asks DuckDuckGo’s HTML results page, an external service with its own [terms](https://duckduckgo.com/terms) and [acceptable use policy](https://duckduckgo.com/acceptable-use). The short names after `--in` ask nodejs.org, go.dev, docs.python.org or pypi.org for one public list. Nothing of theirs is supplied here, and this inventory makes no claim about rights to use those pages from a program. **What peep prints belongs to whoever wrote the page.**

## For tests

The tests use Bun's own runner. Some use what the system has: Chrome, git, `bwrap`, `unshare`, `openssl`, the Poppler and Tesseract tools. None of them is supplied.

## Crawl4AI

Crawl4AI 0.9.6 declares Apache-2.0 in package metadata. Its [shipped license](https://raw.githubusercontent.com/unclecode/crawl4ai/v0.9.6/LICENSE) appends an attribution requirement covering publications and public uses. peep neither holds nor uses it. It was one of the tools peep was compared with during development, so the credit stands here, and it has to stand visibly beside any public comparison that uses it:

This product includes software developed by UncleCode (https://x.com/unclecode) as part of the Crawl4AI project (https://github.com/unclecode/crawl4ai).
