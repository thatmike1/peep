<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/thatmike1/peep/main/site/wordmark-dark.svg">
    <img src="https://raw.githubusercontent.com/thatmike1/peep/main/site/wordmark.svg" alt="peep" width="260">
  </picture>
</h1>

**The web reader for AI agents.**

```sh
peep https://www.iana.org/help/example-domains "Are example domains available for registration or transfer?"
```

One address, one question. **Your agent gets the few lines that fit, word for word and under their headings, instead of the whole page.**

The exit code is peep's own estimate of that fit, not a promise. It can miss a condition that stands elsewhere on the page, and it can print a line that only comes close. When it doesn't find enough, it may suggest a linked page to ask next.

When you read a page, your machine fetches it, and your question about it stays there. Only `peep search`, a command of its own, sends the words you search for to DuckDuckGo. [What leaves and what stays](docs/privacy.md). peep needs no account, no API key and no LLM, and it calls no remote model. Small learned weights that come with it rank the passages on your machine. A [local reranker](LICENSES.md#an-experiment-that-is-off) runs only if you set one up yourself.

It is a command first. The same reader is also [an MCP server](MCP.md), [a skill for agents](SKILL.md) and [an import for Bun and Node](docs/code.md).

peep would not be here without [oc](https://github.com/only-cli/oc) by only-cli. [How it came about](#where-it-comes-from).

> **Early, and only for Linux on x86_64 so far.** Other systems haven't been tried. [Get it](#get-it), also when you already have another `peep`.

## Get it

You need Linux with an x86_64 processor and glibc, and Node 22 or newer.

**From this source.** You make the npm package yourself and install that:

```sh
git clone https://github.com/thatmike1/peep.git && cd peep
npm pack && npm install -g ./peep-reader-0.2.1.tgz
```

That is the command `peep`, with `peep-reader` as a second name for it. npm also fetches [Bun](https://bun.sh) 1.5.0, which peep runs in, as its makers published it: 81 MB to download, 159 MB on disk. The install runs no script. `npm uninstall -g peep-reader` takes it away.

**From npm, once it's out there.** [The project's site](https://peep.thatmike1.dev/) says when it is, and which version. **If the site doesn't say so, don't install `peep-reader` from npm.** It isn't ours then, even if it names this repository, because everybody can write that into a package. When it does say so:

```sh
npm install -g peep-reader
```

**If you already have another `peep`,** npm stops with `EEXIST` and leaves yours alone. Beside it, or without any new command in your `PATH`, this works. The first is the package that you made, the second the one from npm, with the same look at the site before:

```sh
npx -y --package ./peep-reader-0.2.1.tgz peep-reader --file examples/fees.html "How much does a tent cost?"
npx -y peep-reader https://www.iana.org/help/example-domains "Are example domains available for registration or transfer?"
```

peep then prints itself as the same `npx` call, so what it tells you to type next works too. Each such call starts about half a second later. By the second way npm also asks its registry for the newest version each time. Your address and your question don't go there. The npm package that is called just `peep` is somebody else's.

You can also [run it from a clone](#the-first-five-minutes) without installing it, or [build one file that needs neither Node nor Bun](#4-build-it-as-one-file).

## How well it works

Not well enough to use it without a fallback. We asked peep 0.2.0 about saved public pages, with questions that had been held back from its builders. Here it is beside two of the other readers, after a blind review of the scoring:

| Of 331 questions that the page answers | peep | Firecrawl Local | oc `raw` |
| --- | ---: | ---: | ---: |
| Everything needed was in what it printed | 254 | 321 | 288 |
| Median output, in estimated tokens | 425 | 3,835 | 4,201 |

- **Exit 0 isn't proof.** Of 96 replies with exit 0, 15 were wrong.
- **One call often isn't enough.** It settled 96 of 418 questions, counting those where "not found" was right. Most other replies came with a warning, and many of those held the whole answer.
- **With follow-ups, one agent did well with either.** Claude Opus 5.6 got 31 of 32 tasks right with peep alone, and 32 of 32 with Firecrawl Local alone. That is a small set of easy tasks, so it doesn't rank the two.
- **A shorter reply isn't the same saving for your agent.** In those sessions its largest context was only 6% smaller with peep, and it needed about three times as many commands.

**Use peep** when you have the address and one question, and a short reply matters. **Give your agent a reader that prints whole pages as well**, for when peep warns, finds nothing, or missing something would cost more than reading more.

We made peep and ran this ourselves. [The study](https://github.com/thatmike1/peep/blob/main/study/README.md) has all the counts, the misses and the limits. peep has changed since, and this is 0.2.1. [Get the version that was measured](https://github.com/thatmike1/peep/blob/main/benchmark/README.md#the-version-that-was-measured). [The records of its 16 agent sessions](https://github.com/thatmike1/peep/blob/main/study/replays.md) are there to read, with every reader command and grade. Parts of the texts are left out, and the sessions can't be run again. The study also measured Crawl4AI, which is not a part of peep: [credit for Crawl4AI](https://github.com/thatmike1/peep/blob/main/study/README.md#credit-for-crawl4ai).

## The first five minutes

This is peep from its source. You need git and [Bun](https://bun.sh/docs/installation). Everything here was checked with Bun 1.5.0. There is nothing else to install, and none of these steps needs a network after the clone.

```sh
git clone https://github.com/thatmike1/peep.git
cd peep
```

### 1. Ask a page

```sh
bun peep.js --file examples/fees.html "How much does a tent cost?"
```

The [page](examples/fees.html) is invented. This is all it prints, with exit 0:

```
Fees and times | Lake camp
# Camping
A tent costs 9 euros per night. A camper van costs 21 euros per night.
…
On holiday weekends every pitch costs 4 euros more per night.
```

### 2. Look around the answer

**The extra 4 euros change the answer, so they come with it.** The `…` stands for lines that were left out. To read them, find the place, then open its section:

```sh
bun peep.js --file examples/fees.html --find "tent"
bun peep.js --file examples/fees.html --section 2twef:4
```

`--find` prints every place that says "tent", each with its ID. `--section` opens what stands around one, here with the line about dogs that the answer left out. This is an excerpt, without the first lines, which name the page, the full path of the file and the time:

```
Camping

A tent costs 9 euros per night. A camper van costs 21 euros per night.

Dogs sleep for free in every tent.

On holiday weekends every pitch costs 4 euros more per night.
```

### 3. Go on when the answer isn't there

Serve the example pages to your own machine, and leave that running:

```sh
bun examples/serve.js
```

In a second terminal, ask a page that doesn't have the answer. It ends with exit 1:

```
$ bun peep.js http://127.0.0.1:8321/tarn.html "What does exit status 41 mean?"
NOT FOUND on "Tarn handbook". No mention of: status, 41.
Sections: Tarn · Start
[to look yourself: linked here, not read yet: “Exit statuses” (/tarn-statuses.html), add --follow yab13:L1 to this call; or --text (211 characters), --find "words"]
```

The last line says what to do. The same call with that at its end opens the linked page, and this time it is exit 0:

```
$ bun peep.js http://127.0.0.1:8321/tarn.html "What does exit status 41 mean?" --follow yab13:L1
Exit statuses | Tarn handbook
Status | Meaning
41 | A file changed while it was being copied. Run the same command again.
URL: http://127.0.0.1:8321/tarn-statuses.html
```

**The hint is a place to look, not an answer.** peep knows the name of that link and hasn't read the page. [When it gives one, and when it doesn't](docs/next-read.md).

### 4. Build it as one file

[npm](#get-it) gives you the command with less work. This is the way without npm:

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
| 3 | Only part of it, or only close | The last line says why. Open what stands around it, or report the gap |
| 1 | Not found | Ask the linked page if one is named, or try the page's own words |
| 2 | No page: refused, login, bot check, unreachable | Give the reason and stop |
| 64 | The call was wrong, or the address carries a secret | Read the message |

This is what a doubt looks like. The page has the price and an extra charge, and not a word about Christmas. Exit 3:

```
$ bun peep.js --file examples/fees.html "How much does a tent cost at Christmas?"
Fees and times | Lake camp
# Camping
A tent costs 9 euros per night. A camper van costs 21 euros per night.
…
On holiday weekends every pitch costs 4 euros more per night.
[UNCERTAIN: the page says nothing of “Christmas”; around it: --section 2twef:4 in place of the question, or add --more]
```

**Exit 0 can be wrong.** It is the reader's own judgment. It adds a surcharge, a closure or an exception where the wording ties it to the answer. What it misses most easily is such a line under another heading, in words of its own. [Such misses, and how to catch them](docs/answers.md#known-misses).

**Not sure?** In this order:

1. `--more`, or `--section ID` with the ID from the last line, to see what stands around it. A long section is named with its length.
2. `--find "exact words"` for every place that says it.
3. `--follow ID` if the last line names a linked page.
4. `--text` for the whole main part, which is the quickest on a short page.
5. `--browser always` if the page fills itself in late.
6. Say what is missing. That is an answer too.

## Give it to an agent

| Way | How |
| --- | --- |
| Command line | It only has to know the command. `peep --help` fits on one screen, `peep --help topics` lists the rest |
| Skill | `peep skill` prints [the guide for agents](SKILL.md), under 8 KB. Save it where your agent looks for skills |
| MCP | `peep mcp --help` prints the entry for your client, with the full paths on your machine. In a clone, `bun mcp.js --help` does. [More](MCP.md) |
| Code | `import { read } from 'peep-reader'` in Node or Bun. In a clone, `./node.mjs` or `./api.js`. [More](docs/code.md) |

To quote something later, let peep keep it in a project. `recall` finds the words again and `cite` opens one passage with its source and date, both without asking the site:

```sh
peep URL "question" --project camp
peep recall "sauna open" --project camp
peep cite ID --project camp
peep changes URL --project camp      # asks the site now, and shows what is new
```

## See for yourself how it does

**[A page that lays peep's replies over the pages they came from, and replays the 16 recorded agent sessions of the study](https://peep.thatmike1.dev/).** The same page is in the source: open `site/index.html` from your checkout in a browser. It needs no server, only the folder `benchmark/` beside it.

**[The same questions, asked of peep and of a reader that prints whole pages](https://github.com/thatmike1/peep/blob/main/benchmark/README.md).** The pages are invented, the evidence was fixed before either reader ran, and the misses are in it. **Treat the 23 questions as development examples**: they could be seen while peep was tuned, so they are no independent test. The held-back questions are the ones in [the study](#how-well-it-works), and you can't rerun those, or its agent sessions. Every reply of the 23 lies there as a plain file, `benchmark/outputs/CASE/peep.txt` and `defuddle.txt`. To see the cases, ask one again with its whole reply, or ask all of them and compare them with the record:

```sh
bun benchmark/run.js --list
bun benchmark/run.js --only peep ferry-bicycle
bun benchmark/run.js --only peep
```

It shows how the two differ, and says nothing about the web as a whole.

## What it reads

| | |
| --- | --- |
| Without any helper | HTML, text, Markdown, JSON, RSS and Atom, WebVTT and SubRip, Word, Excel, PowerPoint, OpenDocument, EPUB |
| With Chrome or Chromium | Pages built by a script. Screenshots and PDF copies |
| With Poppler | PDF |
| With Tesseract | Words in pictures and scans, only with `--ocr`. It guesses |

`peep --check` says which helpers your machine has. [Formats and their gaps](docs/formats.md). Besides a question you can ask for [headings, links, tables, cards, forms, comments, dates or single JSON values](docs/reading.md), for several pages at once, or for one site page by page.

## What it won't do

- **It asks with GET only.** It sends no form, POST or socket, also when a page's script runs in Chrome. A site can still act on a GET, so give it addresses that are meant for reading. When a page in Chrome leads to a mail address or another one that isn't of the web, peep blocks that step. This was tested with Chrome 155 on Linux, where two bars stand in the way. macOS has only one of them, untested. Cookies of yours go along only from a file you name with `--login`. A page that is open in Chrome can get cookies of its own, and they go back to its site until that page is closed. The next read starts without them. [How that works](design-v2/safety.md).
- **It stops at a no.** A refusal, a login or a bot check ends the read. There is no second identity, no proxy and no CAPTCHA solving. The address isn't asked again for 15 minutes, and after a rate limit or a bot check the whole host is left alone. Only where a page wants a login can you ask once more, with `--login` and cookies of your own. [What that means for you](docs/web.md#when-a-site-says-no).
- **It stops at another host.** A redirect to one isn't followed. peep ends with exit 2 and prints the exact address it leads to. With a query, a `#` part, a login or anything else that may be private, it names only the host and says what it left out. **Look up the exact address separately then**, for example in the `Location` header. **Either way, only request one you trust.** The version measured in the study shortened the address without saying so: it left out what follows a `?` and a slash at the end, and joined repeated slashes in the path. The one task that was lost with peep in the study went wrong here: the agent copied the printed address, and our strict setup refused it.
- **It doesn't search by itself.** `peep search` is a command of its own and sends its words to DuckDuckGo. Reading never does.
- **It has no hosted part.** When your machine can't reach a page, peep can't either.
- **It doesn't think.** It finds passages. It doesn't add up, compare prices or draw conclusions.

What stays on your machine: a copy of the page, reused for 15 minutes, and a project only if you name one. `--private` keeps neither. A refusal is noted in all cases. [What leaves and what stays](docs/privacy.md).

## Guides

| Guide | What it is for |
| --- | --- |
| [Trust an answer](docs/answers.md) | Exit codes, known misses, doubts, how much is printed |
| [When the answer is on another page](docs/next-read.md) | The hint after a miss, from the command line, code and MCP |
| [Read the page itself](docs/reading.md) | Views, links, rows, JSON, several pages, one site, saving |
| [Formats](docs/formats.md) | What is read of each kind of file, OCR, what isn't read |
| [Get the page](docs/web.md) | Browser, waiting, refusals, addresses, logins, search |
| [What leaves and what stays](docs/privacy.md) | Copies, projects, `--private`, refusals |
| [From code](docs/code.md) | `--json`, Bun, Node |
| [MCP](MCP.md), [skill](SKILL.md) | For clients and agents |
| [npm package and program](design-v2/packaging.md) | Install, build, update, remove |

How it works inside: [safe reads](design-v2/safety.md), [extraction and page adapters](design-v2/extraction.md), [project history](design-v2/history.md).

## Where it comes from

I found [oc](https://github.com/only-cli/oc) by only-cli on Reddit and used it for months. While I was preparing an experiment, DuckDuckGo answered with a CAPTCHA, and that led to a first comparison of readers. It recommended keeping oc. peep grew out of wanting the same economy on harder pages.

peep is a separate program. If oc does what you need, use oc.

**About the history of this repository.** These are real commits from two runs of work in a private workspace, in their real order, and no activity was invented. They were extracted and edited for this repository, so their IDs are new and old versions aren't word for word what was committed then. Early private experiments and their results, local paths and claims that no longer hold were taken out. The later study is published on purpose, with [redacted records of its 16 agent sessions](https://github.com/thatmike1/peep/blob/main/study/replays.md), and it says what is still held back. Two test versions that switched safeguards off on purpose are withheld, and so is what the guides of that time said about them. Parts of the guides, comments in the source, and some test passages and headers were reworded, in older commits too.

**Old versions are there to be read, not to be run.** They lack protections that came later, and that goes for [their browser tests](#tests-and-license) too.

## Tests and license

```sh
bun test test/v2-packaging.test.js test/v2-packaging-docs.test.js
```

That checks the installer, the licenses, and the examples and links in these guides. The folder `test/` has the rest.

**On a busy laptop, `test/formats.test.js` can fail only because time ran out.** Bun gives each test 5 seconds. Run that file alone with more:

```sh
bun test --timeout 60000 test/formats.test.js
```

A case that still fails then needs a look.

**Run the browser tests of the current version only.** They need Chrome. An earlier one could ask your desktop to open a mail program. The current one opens such a page only on Linux with `bwrap`, in a closed environment where stand-ins that do nothing take the place of the programs that open mail. Elsewhere it skips that case. This keeps one known case away from your desktop. It is no sandbox for everything a test or a page can do.

**Many questions are known to go wrong**, most of them about short pages. A normal run sets them aside as `todo` and passes. This asks them like all the others:

```sh
WEB_READER_ALL_CASES=1 bun test v2-retrieval-short v2-retrieval-subject v2-retrieval-typed
```

**It fails on purpose, with exit 1.** Each `(fail)` line is a question that peep gets wrong today, with the reason in its name: an answer that it doesn't show, something else given as sure, or lines with a doubt where the page has nothing. The last lines have the count. That isn't a measure of accuracy. The pages are invented, and part of these questions was used to tune peep.

peep is under the [Apache License 2.0](LICENSE). It carries a copy of tldts (MIT) with the Public Suffix List (MPL 2.0). [What is inside and under which terms](LICENSES.md).
