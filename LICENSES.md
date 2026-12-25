# What the reader uses

Checked 24 December 2026. This is a dependency inventory. It grants no license for the reader itself. I found no project license at the repository root or in this directory.

## What comes with a read

[read.js](read.js), [search.js](search.js), [api.js](api.js) and [mcp.js](mcp.js) need Bun and the supplied `src/` directory. [node.mjs](node.mjs) needs Node and Bun. No npm install is needed, and the MCP server uses no SDK. Bun supplies `fs`, `os`, `path`, `net`, `url`, `crypto`, `dns/promises` and `zlib`, which unpacks Word and EPUB files. The [feed and caption](src/formats.js) and [document](src/office.js) readers use no other library. Neither do [selectors](src/select.js), [the page’s own stylesheet](src/css.js), [cards and forms](src/cards.js), [comments](src/replies.js), [the feeds a page names](src/feeds.js), [CSV](src/preset.js), [a list that goes on](src/checkpoint.js), [a crawl from code](src/walks.js) or [WordPress posts](src/posts.js). The [fetcher](src/get.js) uses a [local proxy](src/gate.js) for HTTP requests and browser visits. [Site matching](src/site.js) uses the bundled suffix rules offline, including private domains.

[Search](src/search.js) uses no library either. Without `--in`, it asks DuckDuckGo’s HTML results page, an external service with its own [terms](https://duckduckgo.com/terms) and [acceptable use policy](https://duckduckgo.com/acceptable-use). They are linked for reference. This inventory makes no claim about rights to use that page from a program. The short names after `--in` ask [nodejs.org](https://nodejs.org/en/feed/releases.xml), [go.dev](https://go.dev/blog/feed.atom), [docs.python.org](https://docs.python.org/3/library/index.html) or pypi.org ([updates](https://pypi.org/rss/updates.xml), [new packages](https://pypi.org/rss/packages.xml)) for one public list. The lists aren’t supplied here, and this inventory makes no claim about rights to their text. I didn’t look up the terms of these sites. The same goes for a WordPress post read with `--api=wordpress`. Its text belongs to whoever wrote it.

### In the standalone program

[pack.js](pack.js) puts the reader and Bun 1.5.0 into one executable, so there **Bun is supplied and not separate**. `peep licenses` prints [NOTICE.md](NOTICE.md) with the texts it needs, and `peep licenses --suffix-list` prints the source of the suffix list. The build writes the same into `NOTICES.txt` beside the program.

Two texts aren't here yet: a license for peep itself, and the license file of exactly that Bun. I only had the runtime, not its license file. The build takes them up from `LICENSE` and `licenses/bun-1.5.0.md`, and says what is missing until they are there. **Don't give the program to anybody else before that**, and check first what Bun's file asks for the parts under LGPL-2.

### Bundled code and data

**[tldts 7.4.19](https://registry.npmjs.org/tldts/7.4.19)** includes [tldts-core](https://raw.githubusercontent.com/remusao/tldts/4ecabd1690a72c8e30dbaeb24502f7355908830b/packages/tldts-core/package.json). Copyright © 2017 Thomas Parisot, 2018 Rémi Berson. Keep the [MIT copyright and permission notice](src/vendor/tldts.LICENSE) with [the bundle](src/vendor/tldts.js). The notice matches the [upstream license](https://raw.githubusercontent.com/remusao/tldts/4ecabd1690a72c8e30dbaeb24502f7355908830b/LICENSE) byte for byte.

The [npm archive](https://registry.npmjs.org/tldts/-/tldts-7.4.19.tgz) passed the registry’s SHA-512 integrity check. Compared with `dist/index.esm.min.js`, the local file adds a notice and omits the final source-map comment. The executable bytes match.

The [upstream build](https://raw.githubusercontent.com/remusao/tldts/4ecabd1690a72c8e30dbaeb24502f7355908830b/packages/tldts-utils/src/update.ts) compiles the **[Public Suffix List](https://publicsuffix.org/list/)** into the bundle. The list is under MPL 2.0. The reader uses only the compiled copy. These two files come with it so the source and its terms are available offline:

| File | Upstream | Local copy |
| --- | --- | --- |
| [public_suffix_list.dat](src/vendor/public_suffix_list.dat) | [Revision `52b71b3c`, 17 October 2026](https://raw.githubusercontent.com/publicsuffix/list/52b71b3c4576ff77450cc7ebcfc7f34a916af3f9/public_suffix_list.dat) | Unmodified, with its original header. SHA-256 `3d92f70d719426d7e82dc4aee181058d0ad570d2559f0ea3ece8e731a25e5f33`. |
| [MPL-2.0.txt](src/vendor/MPL-2.0.txt) | [`LICENSE` at the same revision](https://raw.githubusercontent.com/publicsuffix/list/52b71b3c4576ff77450cc7ebcfc7f34a916af3f9/LICENSE), SHA-256 `66a3107d5ad6a058aab753eaac2047ccb2ed0e39465dd0fe5844da3e300d5172` | One trailing space removed from line 38, otherwise identical. SHA-256 `3f3d9e0024b1921b067d6f7f88deb4a60cbe7a78e76c64e3f1d7fc3b779b9d04`. |

All 10,857 decoded entries in the bundle, including alternate encodings, matched this list revision. A separate offline check resolved a sample name for each of the list’s 10,398 rules through the bundle and found no mismatch.

This arrangement treats the compiled list as executable form under MPL §§3.1–3.4. That is a reading of the license, not legal advice. Keep both files and the tldts notice with any copy of the reader. When tldts is updated, replace the list with the revision compiled into the new bundle and update this section. See [Mozilla’s guidance, Q8–Q10](https://www.mozilla.org/en-US/MPL/2.0/FAQ/).

### Supplied separately

| Component | When it runs | License evidence |
| --- | --- | --- |
| [Bun](https://github.com/oven-sh/bun/blob/main/LICENSE.md) | Required. Checked with 1.5.0. | Bun itself is MIT. Its license file identifies additional terms for linked components, including LGPL-2 for JavaScriptCore and WebKit. |
| [Google Chrome](https://www.google.com/chrome/terms/) or [Chromium](https://chromium.googlesource.com/chromium/src/+/main/LICENSE) | Optional headless rendering via [the browser launcher](src/keeper.js). | Chrome binaries have Google’s terms. Chromium’s source license is BSD 3-Clause, with separate third-party components. |
| [Node.js](https://github.com/nodejs/node/blob/main/LICENSE) | Optional, only for [node.mjs](node.mjs), which uses `child_process` and `url` from Node itself. Checked with 22.23, 24.24 and 26.8. | MIT, with bundled component notices. |
| [jq](https://jqlang.org/) | Optional, only in one README example that passes search results on. | The installed Arch package 1.8.2 says MIT. |
| Poppler’s `pdftotext` and `pdfimages` | Optional external processes for text PDFs. `pdfimages` only lists pictures, to tell [scanned pages](src/pdf.js) from blank ones. | The [Arch package](https://archlinux.org/packages/extra/x86_64/poppler/) lists multiple licenses. Installed Poppler 26.08.0 includes GPL v2 and v3 texts and Xpdf notices. I did not establish a single SPDX expression for the built executable. |
| GNU `iconv` | Optional encoding fallback in [the fetcher](src/get.js). | The [glibc utility source](https://raw.githubusercontent.com/bminor/glibc/master/iconv/iconv_prog.c) says GPL-2.0-or-later. Other systems may supply a different implementation. |
| [MCP Inspector 2.20.0](https://registry.npmjs.org/@modelcontextprotocol/inspector/2.20.0) | Optional, only if you install it yourself for [the client setup](MCP.md). The reader doesn’t include, need or start it. | Its [license file](https://github.com/modelcontextprotocol/inspector/blob/main/LICENSE) describes a move from MIT to Apache-2.0, with each part under one of them, and CC-BY-4.0 for documentation. The 120 packages installed with it name MIT, Apache-2.0, ISC, BSD-3-Clause, BlueOak-1.0.0, MPL-2.0 for lightningcss, or a choice of MIT or CC0-1.0 for type-fest 5.10.0. |
| [MCPorter 0.18.0](https://registry.npmjs.org/mcporter/0.18.0) | Optional, likewise only if you install it yourself. | [MIT](https://github.com/steipete/mcporter/blob/main/LICENSE). The 43 packages installed with it name MIT, Apache-2.0 or ISC. |
| [minishlab/potion-multilingual-128M](https://huggingface.co/minishlab/potion-multilingual-128M) | Only [setup](src/setup.js) downloads the weights and tokenizer. [Local ranking](src/words.js) can use the derived table. | The publisher labels the model MIT. The [file list](https://huggingface.co/minishlab/potion-multilingual-128M/tree/main) has no separate license file at its root. Setup follows the mutable `main` revision. Check the exact revision and notices before redistributing any of those files. |

## Development and comparison only

[Local reader tests](test/reader.test.js) use Bun’s built-in test runner. The [browser checks](test/boundary.test.js) can also use Chrome. The practice workflow and comparison harness call separate programs. Practice uses Poppler and both word-table settings. It can use [mise](https://raw.githubusercontent.com/jdx/mise/main/LICENSE) (MIT) to locate Bun, or accept a direct path.

* [Python](https://docs.python.org/3/license.html) and its standard library use the PSF license with additional notices. [Node.js](https://github.com/nodejs/node/blob/main/LICENSE) uses MIT with bundled component notices. [curl](https://curl.se/docs/copyright.html) has the curl license.
* Linux helpers include [unshare](https://raw.githubusercontent.com/util-linux/util-linux/master/sys-utils/unshare.c) and [pgrep](https://gitlab.com/procps-ng/procps/-/raw/master/src/pgrep.c) under GPL-2.0-or-later, [iproute2](https://archlinux.org/packages/core/x86_64/iproute2/) under GPL-2.0-or-later, [GNU coreutils](https://archlinux.org/packages/core/x86_64/coreutils/) for `nice` under GPL-3.0-or-later, and [bubblewrap](https://archlinux.org/packages/extra/x86_64/bubblewrap/) and [glibc getent](https://raw.githubusercontent.com/bminor/glibc/master/nss/getent.c) under LGPL-2.1-or-later.
* The comparison uses [oc 0.5.8](https://registry.npmjs.org/@only-cli/oc/0.5.8) and [Defuddle 0.19.13](https://registry.npmjs.org/defuddle/0.19.13), both MIT, plus [Firecrawl Local 0.1.1](https://docs.rs/crate/firecrawl-local/0.1.1/source/Cargo.toml), declared `AGPL-3.0` in its manifest. These are top-level package declarations. This inventory does not audit their transitive dependencies.
* The adapters can contact Parallel MCP, Exa MCP and Jina Reader as hosted services. Their service terms and the rights to source pages are separate from software licenses. This inventory makes no claim to redistribution rights for captured pages or service output.

### Crawl4AI comparison credit

Crawl4AI 0.9.6 declares Apache-2.0 in package metadata. Its [shipped license](https://raw.githubusercontent.com/unclecode/crawl4ai/v0.9.6/LICENSE) appends an attribution requirement covering publications and public uses. Keep the credit visible in any public comparison that uses it. The following credit applies to the comparison environment only.

This product includes software developed by UncleCode (https://x.com/unclecode) as part of the Crawl4AI project (https://github.com/unclecode/crawl4ai).
