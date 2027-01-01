<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/thatmike1/peep/main/site/wordmark-dark.svg">
    <img src="https://raw.githubusercontent.com/thatmike1/peep/main/site/wordmark.svg" alt="peep" width="260">
  </picture>
</h1>

> [!IMPORTANT]
> **Peep is a work in progress.** We're still testing when it helps agents and when it gets in their way. [See the results so far](#how-well-it-works).

**A web reader for AI agents.**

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

**From npm (beta).** Install this exact version so your agent uses the same reader on every run.

```sh
npm install -g peep-reader@0.3.0-beta.1
```

**From source.** You can also build and install the package from a checkout.

```sh
git clone https://github.com/thatmike1/peep.git && cd peep &&
npm pack && npm install -g ./peep-reader-0.3.0-beta.1.tgz
```

Both methods install the command `peep`, with `peep-reader` as a second name for it. npm also fetches [Bun](https://bun.sh) 1.5.0, which peep runs in, as its makers published it: 81 MB to download, 159 MB on disk. The install runs no script. `npm uninstall -g peep-reader` takes it away.

**Check the name before you use it.** Another program can be called `peep` too, and your shell starts the first one it finds. If the install ended without an error, this always starts the right one:

```sh
at=$(npm prefix -g) && "$at/bin/peep-reader" --version
```

Write just `peep` only if `command -v peep` prints `bin/peep` in the folder that `npm prefix -g` names. Otherwise write the full path, in quotes, wherever the guides say `peep`. If you installed with `--prefix FOLDER`, the lookup is `npm prefix -g --prefix FOLDER`.

**If npm stops with `EEXIST`,** another program has one of the two names in npm's folder. Nothing was installed, so don't call what is there. For a single try from the source checkout, `npx` can run the archive you made with `npm pack`:

```sh
npx -y --package "$PWD/peep-reader-0.3.0-beta.1.tgz" peep-reader --file examples/fees.html "How much does a tent cost?"
```

Give `npx` the full path of the package, as here. Then the commands that peep suggests next don't depend on the folder you're in. The npm package that is called just `peep` is somebody else's.

**Don't run `npx` calls in parallel,** including the ones that peep suggests next. When several start at once, npm can leave a broken copy in its cache, and another program called `peep-reader` may get your question. For parallel calls, especially from agents, install peep once and call it by its full path. If the install reports an error, stop there.

You can also [run it from a clone](#the-first-five-minutes) without installing it, or [build one file that needs neither Node nor Bun](#4-build-it-as-one-file).

## How well it works

**If your agent can filter long output, start with a reader that prints whole pages.** peep fits when you have one address, one question and little room for the reply. Keep a whole-page reader as a fallback.

We score **reader replies** and **agent answers** separately. An agent can look again if the first reply misses a condition. [Glossary](https://github.com/thatmike1/peep/blob/main/GLOSSARY.md#whose-result-it-is)

We compared readers on 27 December 2026, with one call per question. Saved pages fully answer 187 of 261 questions. For how many of those did each reader return all the evidence the answer key requires?

| Automatic matches | peep `5b92260` | peep `86cc3d1` | Firecrawl Local | oc `raw` |
| --- | ---: | ---: | ---: | ---: |
| In the whole reply | 123 | 126 | 185 | 163 |
| In its first 6,000 bytes | 123 | 126 | 116 | 72 |

- **Check peep's answer on the page,** even with exit 0. The answer key disagreed with 20 of 67 such replies.
- **Agents mostly began with whole pages.** After using all three, they began 80 of 84 free-choice tasks with Firecrawl Local, 4 with peep and none with oc.
- **peep printed less but took more commands.** With one reader alone, 38 of 40 answers matched the key with peep, and 39 of 40 with Firecrawl Local. peep took 226 commands instead of 48, and the agent's largest context wasn't clearly smaller.
- **The study found no gain for `5b92260` over `86cc3d1`.** That doesn't show that the two perform equally.

These are automatic matches, not reviewed accuracy. We make peep and ran this ourselves. **We don't recommend changing any defaults because of these results.** Both versions of peep ran from source, before 0.3.0 was packaged. The study predates the changes to search labels described below. [The full report](https://github.com/thatmike1/peep/blob/main/study-3/README.md) has the limits, and calls the two new and released. You can run [23 open examples](https://github.com/thatmike1/peep/blob/main/benchmark/README.md) yourself.

### The earlier study

**Historical, from 26 December 2026 with peep 0.2.0.** It had other questions, and a blind review of the scoring. Don't mix its numbers with those above.

Of 331 questions that the page answers, everything needed was printed for 254 by peep, 321 by Firecrawl Local and 288 by oc `raw`. The median output was 425, 3,835 and 4,201 estimated tokens. Of 96 replies with exit 0, 15 were wrong. In its agent sessions, Claude Opus 5.6 got 31 of 32 tasks right with peep alone, and 32 of 32 with Firecrawl Local alone.

peep has changed since, and this is 0.3.0-beta.1. [The earlier study](https://github.com/thatmike1/peep/blob/main/study/README.md) has all the counts and limits, and you can [get the version that was measured](https://github.com/thatmike1/peep/blob/main/benchmark/README.md#the-version-that-was-measured). [The records of its 16 agent sessions](https://github.com/thatmike1/peep/blob/main/study/replays.md) are there to read, with every reader command and grade. Parts of the texts are left out, and the sessions can't be run again. That study also measured Crawl4AI, which is not a part of peep: [credit for Crawl4AI](https://github.com/thatmike1/peep/blob/main/study/README.md#credit-for-crawl4ai).

## The first five minutes

This is peep from its source. You need git and [Bun](https://bun.sh/docs/installation). Everything here was checked with Bun 1.5.0. There is nothing else to install, and none of these steps needs a network after the clone.

```sh
git clone https://github.com/thatmike1/peep.git && cd peep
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

`--find` prints every place that says "tent", each with its ID and heading. On other pages, matches can include column names, an author or a page number. Check the [examples and limits](https://github.com/thatmike1/peep/blob/main/KEEP-CONTEXT.md) before relying on a label. `--section` opens what stands around one, here with the line about dogs that the answer left out. This is an excerpt, without the first lines, which name the page, the full path of the file and the time:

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

The first half puts the reader and Bun into one file of about 164 MB, from what is committed here. The second half copies it to `~/.local/share/peep` and links it into `~/.local/bin`. It needs no root, and the finished program needs no Bun. The last line says how to call it, and that does what `bun peep.js` does here.

**If you already have another `peep`,** it stays as it is. This one goes in as `peep-reader`, prints itself by that name everywhere, and `install` ends with exit 3 to tell you. Exit 3 also means that `~/.local/bin` isn't in your `PATH`.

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

`peep` stands for the command that you [checked](#get-it), or for its full path.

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

**[A page that lays peep's replies over the pages they came from, and replays the 16 recorded agent sessions of the earlier study](https://peep.thatmike1.dev/).** The same page is in the source: open `site/index.html` from your checkout in a browser. It needs no server, only the folder `benchmark/` beside it.

**[The same questions, asked of peep and of a reader that prints whole pages](https://github.com/thatmike1/peep/blob/main/benchmark/README.md).** The pages are invented, the evidence was fixed before either reader ran, and the misses are in it. **Treat the 23 questions as development examples**: they could be seen while peep was tuned, so they are no independent test. The questions of [both studies](#how-well-it-works) are others, and you can't rerun those, or the agent sessions. Every reply of the 23 lies there as a plain file, `benchmark/outputs/CASE/peep.txt` and `defuddle.txt`. To see the cases, ask one again with its whole reply, or ask all of them and compare them with the record:

```sh
bun benchmark/run.js --list
bun benchmark/run.js --only peep ferry-bicycle
bun benchmark/run.js --only peep
```

The last command exits 1 when a reply differs from the recording. **Three replies changed since that recording.** The cave answer now includes the student card rule, the rope answer drops unrelated rows, and the cancellation passage has its parent heading again. Run `bun benchmark/run.js --check` to verify the recording itself.

## What it reads

| | |
| --- | --- |
| Without any helper | HTML, text, Markdown, JSON, RSS and Atom, WebVTT and SubRip, Word, Excel, PowerPoint, OpenDocument, EPUB |
| With Chrome or Chromium | Pages built by a script. Screenshots and PDF copies |
| With Poppler | PDF |
| With Tesseract | Words in pictures and scans, only with `--ocr`. It guesses |

`peep --check` says which helpers your machine has. [Formats and their gaps](docs/formats.md). Besides a question you can ask for [headings, links, tables, cards, forms, comments, dates or single JSON values](docs/reading.md), for several pages at once, or for one site page by page.

## What it won't do

- **It only reads.** It sends GET requests. No form, POST or socket gets out, even when a page's script runs in Chrome. A site can still act on a GET, so give it addresses that are meant for reading. When a page in Chrome leads to a mail address or another one that isn't of the web, peep blocks that step. This was tested with Chrome 155 on Linux, where two bars stand in the way. macOS has only one of them, untested. Your own cookies are sent only from a file you name with `--login`. A page that is open in Chrome can get cookies of its own, and they go back to its site until that page is closed. The next read starts without them. [How that works](design-v2/safety.md).
- **It doesn't get around blocks.** A refusal, a login or a bot check ends the read. It never changes its identity, uses a proxy or solves a CAPTCHA. For the next 15 minutes it leaves that address alone, and after a rate limit or a bot check the whole host. Only if the page wants a login can you try once more, with `--login` and your own cookies. [What that means for you](docs/web.md#when-a-site-says-no).
- **It doesn't follow a redirect to another host.** It ends with exit 2 and prints the exact address that the redirect leads to. If that has a query, a `#` part, a login or anything else that may be private, it names only the host and says what it left out. **Look up the exact address separately then**, for example in the `Location` header. **Either way, only request one you trust.** The version measured in [the earlier study](#the-earlier-study) shortened the address without saying so: it left out what follows a `?` and a slash at the end, and joined repeated slashes in the path. The one task that was lost with peep in that study went wrong here: the agent copied the printed address, and our strict setup refused it.
- **It doesn't search on its own.** `peep search` is a separate command and sends its words to DuckDuckGo. Reading never does.
- **There's no hosted service.** If your machine can't reach a page, peep can't either.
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

**About the history of this repository.** The early commits came from two runs of work in a private workspace, in their real order, and no activity was invented. They were extracted and edited for this repository, so their IDs are new and old versions aren't word for word what was committed then. Early private experiments and their results, local paths and claims that no longer hold were taken out. The study of 26 December 2026 is published on purpose, with [redacted records of its 16 agent sessions](https://github.com/thatmike1/peep/blob/main/study/replays.md), and it says what is still held back. Two test versions that switched safeguards off on purpose are withheld, and so is what the guides of that time said about them. Parts of the guides, comments in the source, and some test passages and headers were reworded, in older commits too.

**Old versions are there to be read, not to be run.** They lack protections that came later, and that goes for [their browser tests](#tests-and-license) too.

## Tests and license

```sh
bun test test/v2-packaging.test.js test/v2-packaging-docs.test.js
```

That checks the installer, the licenses, and the examples and links in these guides. For the full suite, including the search checks in `context-check/`, run `bun test --timeout 60000`.

**On a busy laptop, `test/formats.test.js` can fail only because time ran out.** Bun gives each test 5 seconds. Run that file alone with more:

```sh
bun test --timeout 60000 test/formats.test.js
```

A case that still fails then needs a look.

**Run the browser tests of the current version only.** They need Chrome. An earlier one could ask your desktop to open a mail program. The current one opens such a page only on Linux with `bwrap`, in a closed environment where stand-ins that do nothing take the place of the programs that open mail. On other systems, or where `bwrap` is missing or doesn't start, it skips that case. Where `bwrap` starts but can't set up that environment, the tests that need it fail and show its exit code and message. This keeps one known case away from your desktop. It is no sandbox for everything a test or a page can do.

**Many questions are known to go wrong**, most of them about short pages. A normal run sets them aside as `todo` and passes. This asks them like all the others:

```sh
WEB_READER_ALL_CASES=1 bun test v2-retrieval-short v2-retrieval-subject v2-retrieval-typed
```

**It fails on purpose, with exit 1.** Each `(fail)` line is a question that peep gets wrong today, with the reason in its name: an answer that it doesn't show, something else given as sure, or lines with a doubt where the page has nothing. The last lines have the count. That isn't a measure of accuracy. The pages are invented, and part of these questions was used to tune peep.

peep is under the [Apache License 2.0](LICENSE). It carries a copy of tldts (MIT) with the Public Suffix List (MPL 2.0). [What is inside and under which terms](LICENSES.md).
