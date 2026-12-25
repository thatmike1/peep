# peep

**The web reader for AI agents.**

```sh
peep https://www.iana.org/help/example-domains "Are example domains available for registration or transfer?"
```

One address, one question. peep prints the passages of that page that answer it, word for word, and an exit code that says how far to trust them. The page is fetched from your machine, and your question about it never leaves it.

It needs no account, no API key and no LLM, and it calls no remote model. Small learned weights inside peep rank the passages on your machine, with no model to download. A [local reranker](LICENSES.md#an-experiment-that-is-off) runs only if you set one up yourself.

It is a command first. The same reader is also [an MCP server](MCP.md), [a skill for agents](SKILL.md) and [an import for Bun and Node](docs/code.md).

> **Early and source only.** There is no package and no download of a finished program. You build it from this repository, on Linux with an x86_64 processor. Other systems haven't been tried.

## Try it

You need git and [Bun](https://bun.sh/docs/installation). Everything here was checked with Bun 1.5.0. There is nothing else to install.

```sh
git clone https://github.com/thatmike1/peep.git
cd peep
bun peep.js --file examples/fees.html "How much does a tent cost?"
```

That asks an [invented page](examples/fees.html) in this repository, so it needs no network and prints exactly this, with exit 0:

```
Fees and times | Lake camp
# Camping
A tent costs 9 euros per night. A camper van costs 21 euros per night.
```

**That is right, and it isn't all.** Look at the section around it before you rely on it:

```sh
bun peep.js --file examples/fees.html --find "tent"
bun peep.js --file examples/fees.html --section 2twef:4
```

The first prints every place that says "tent", each with its ID. The second opens the whole section, and there is a surcharge that the answer left out:

```
Camping

A tent costs 9 euros per night. A camper van costs 21 euros per night.

Dogs sleep for free in every tent.

On holiday weekends every pitch costs 4 euros more per night.
```

## Install it as one command

```sh
bun pack.js --to ../peep-build && ../peep-build/peep install
```

The first half puts the reader and Bun into one file of about 164 MB, from what is committed here. The second half copies it to `~/.local/share/peep` and links it into `~/.local/bin`. It needs no root, and the finished program needs no Bun. From then on, `peep` does what `bun peep.js` does here.

**If you already have another `peep`,** it stays as it is. This one goes in as `peep-reader`, prints itself by that name everywhere, and `install` ends with exit 3 to tell you. Exit 3 also means that `~/.local/bin` isn't in your `PATH`. The last line then says how to call it.

`peep install --dry-run` shows the plan, `peep install --back` returns to the version before, and `peep uninstall` takes it away. It never edits a shell file or an agent's settings. [All about the program](design-v2/packaging.md).

## Read the exit code, then the lines

| Exit | It means | What to do |
| --- | --- | --- |
| 0 | Words and kind of answer fit | Check the heading, the exact name and the year, then quote it |
| 3 | Only part of it, or only close | The last line names the gap. Close it, or report it |
| 1 | Not found | Try the page's own words. It doesn't prove that the page lacks it |
| 2 | No page: refused, login, bot check, unreachable | Give the reason and stop |
| 64 | The call was wrong, or the address carries a secret | Read the message |

This is what a doubt looks like. The row is right, but the page says only once, further up, that all prices are in euros. Exit 3:

```
$ bun peep.js --file examples/fees.html "How much does a canoe cost for a day?"
Fees and times | Lake camp
# Boats
Boat | One hour | One day
Canoe | 8 | 30
[UNCERTAIN: closest passage, it does not mention cost, a price; around it: --section 2twef:9]
```

**Exit 0 can be wrong.** It is the reader's own judgment. It can miss a notice elsewhere on the page or take a neighbour for the thing you asked about. [Ten such misses, and how to catch them](docs/answers.md).

**Not sure?** In this order:

1. `--section ID` with the ID from the last line, to see what stands around it.
2. `--find "exact words"` for every place that says it.
3. `--text` for the whole main part.
4. `--browser always` if the page fills itself in late.
5. Say what is missing. That is an answer too.

## Give it to an agent

| Way | How |
| --- | --- |
| Command line | It only has to know the command. `peep --help` fits on one screen, `peep --help topics` lists the rest |
| Skill | `peep skill` prints [the guide for agents](SKILL.md), under 7 KB. Save it where your agent looks for skills |
| MCP | `peep mcp --help` prints the entry for your client, with the path on your machine. [More](MCP.md) |
| Code | `import { read } from './api.js'` in Bun, `./node.mjs` in Node. [More](docs/code.md) |

To quote something later, let peep keep it in a project. `recall` finds the words again and `cite` opens one passage with its source and date, both without asking the site:

```sh
peep URL "question" --project camp
peep recall "sauna open" --project camp
peep cite ID --project camp
peep changes URL --project camp      # asks the site now, and shows what is new
```

## What it reads

| | |
| --- | --- |
| Without any helper | HTML, text, Markdown, JSON, RSS and Atom, WebVTT and SubRip, Word, Excel, PowerPoint, OpenDocument, EPUB |
| With Chrome or Chromium | Pages built by a script. Screenshots and PDF copies |
| With Poppler | PDF |
| With Tesseract | Words in pictures and scans, only with `--ocr`. It guesses |

`peep --check` says which helpers your machine has. [Formats and their gaps](docs/formats.md). Besides a question you can ask for [headings, links, tables, cards, forms, comments, dates or single JSON values](docs/reading.md), for several pages at once, or for one site page by page.

## What it won't do

- **It only reads.** It asks with GET and sends no form, POST or socket, also when a page's script runs in Chrome. Cookies of yours go along only from a file you name with `--login`. A page that is open in Chrome can get cookies of its own, and they go back to its site until that page is closed. The next read starts without them. A site can still act on a GET, so give it addresses that are meant for reading. [How that works](design-v2/safety.md).
- **It stops at a no.** A refusal, a login or a bot check ends the read. There is no second identity, no proxy and no CAPTCHA solving. The address isn't asked again for 15 minutes, and after a rate limit or a bot check the whole host is left alone. Only where a page wants a login can you ask once more, with `--login` and cookies of your own. [What that means for you](docs/web.md#when-a-site-says-no).
- **It doesn't search by itself.** `peep search` is a command of its own and sends its words to DuckDuckGo. Reading never does.
- **It has no hosted part.** When your machine can't reach a page, peep can't either.
- **It doesn't think.** It finds passages. It doesn't add up, compare prices or draw conclusions.

What stays on your machine: a copy of the page, reused for 15 minutes, and a project only if you name one. `--private` keeps neither. A refusal is noted in all cases. [What leaves and what stays](docs/privacy.md).

## Guides

| Guide | What it is for |
| --- | --- |
| [Trust an answer](docs/answers.md) | Exit codes, known misses, doubts, how much is printed |
| [Read the page itself](docs/reading.md) | Views, links, rows, JSON, several pages, one site, saving |
| [Formats](docs/formats.md) | What is read of each kind of file, OCR, what isn't read |
| [Get the page](docs/web.md) | Browser, waiting, refusals, addresses, logins, search |
| [What leaves and what stays](docs/privacy.md) | Copies, projects, `--private`, refusals |
| [From code](docs/code.md) | `--json`, Bun, Node |
| [MCP](MCP.md), [skill](SKILL.md) | For clients and agents |
| [The program](design-v2/packaging.md) | Build, install, update, remove |

How it works inside: [safe reads](design-v2/safety.md), [extraction and page adapters](design-v2/extraction.md), [project history](design-v2/history.md).

## Where it comes from

I found [oc](https://github.com/only-cli/oc) by only-cli on Reddit and used it for months. While I was preparing some research, DuckDuckGo answered with a CAPTCHA, and that led to a comparison of readers. It recommended keeping oc. peep grew out of wanting the same economy on harder pages.

peep is a separate program. If oc does what you need, use oc.

## Tests and license

```sh
bun test test/v2-packaging.test.js test/v2-packaging-docs.test.js
```

That checks the installer, the licenses, and the examples and links in these guides. The folder `test/` has the rest. The browser tests need Chrome.

peep is under the [Apache License 2.0](LICENSE). It carries a copy of tldts (MIT) with the Public Suffix List (MPL 2.0). [What is inside and under which terms](LICENSES.md).
