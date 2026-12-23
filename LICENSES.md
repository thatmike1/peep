# What the reader uses

Checked 23 December 2026. This is a dependency inventory. It grants no license for the reader itself. I found no project license at the repository root or in this directory.

## What comes with a read

[read.js](read.js) and its local modules use Bun APIs and built-in `fs` and `os` modules. The CLI imports no npm dependency. The source files include no runtime, browser binary, document converter, word table or comparison tool.

| Separately supplied component | When it runs | License evidence |
| --- | --- | --- |
| [Bun](https://github.com/oven-sh/bun/blob/main/LICENSE.md) | Required. Checked with 1.5.0. | Bun itself is MIT. Its license file identifies additional terms for linked components, including LGPL-2 for JavaScriptCore and WebKit. |
| [Google Chrome](https://www.google.com/chrome/terms/) or [Chromium](https://chromium.googlesource.com/chromium/src/+/main/LICENSE) | Optional headless rendering via [the browser launcher](src/keeper.js). | Chrome binaries have Google’s terms. Chromium’s source license is BSD 3-Clause, with separate third-party components. |
| Poppler’s `pdftotext` | Optional external process for text PDFs. | The [Arch package](https://archlinux.org/packages/extra/x86_64/poppler/) lists multiple licenses. Installed Poppler 26.08.0 includes GPL v2 and v3 texts and Xpdf notices. I did not establish a single SPDX expression for the built executable. |
| GNU `iconv` | Optional encoding fallback in [the fetcher](src/get.js). | The [glibc utility source](https://raw.githubusercontent.com/bminor/glibc/master/iconv/iconv_prog.c) says GPL-2.0-or-later. Other systems may supply a different implementation. |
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
