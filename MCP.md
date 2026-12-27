# Use peep from an MCP client

peep is its own MCP server. It talks over standard input and output and opens no port. A client starts it by an entry in its settings. peep prints that entry with the paths of your machine, and sets up nothing itself.

## With the installed command

Once npm has [installed it](README.md#get-it) without an error, this prints the entry. It has the full path, because `peep` alone can start another program:

```sh
at=$(npm prefix -g) && "$at/bin/peep-reader" mcp --help
```

After a failed install, don't use it: what is there can be somebody else's.

The entry names two full paths, the one of Node and the one of the command:

```json
{ "mcpServers": { "peep": { "command": "/usr/bin/node", "args": ["/home/you/.npm-global/bin/peep-reader", "mcp"] } } }
```

**Permanent setup.** This entry needs no `PATH`, and an update of peep keeps it. Some tools give each shell a folder of its own in the `PATH` that goes away with it, as fnm does. peep names the folder behind it. When you change to another Node, or remove the one that is named, print the entry again.

**Don't write an entry for `npx` yourself.** When `npx` runs peep, `mcp --help` prints one, but it isn't permanent: npm may clear the files it runs from, and the client has to find `npx` in its own `PATH`. By its name, `npx` would get `peep-reader` from npm, and [the project's site](https://peep.thatmike1.dev/) says when that is out there. **If the site doesn't say so, don't put that name into an entry.** It isn't ours then, whatever the package says about itself. [More](README.md#get-it).

## From a checkout

```sh
bun mcp.js --help
```

The entry names two full paths, the one of Bun and the one of `mcp.js`:

```json
{ "mcpServers": { "peep": { "command": "/home/you/.bun/bin/bun", "args": ["/home/you/peep/mcp.js"] } } }
```

**Copy it as it is printed.** A client, above all a desktop app, often starts programs with another `PATH` than your shell has. With only `bun` as the command it can then fail with `spawn bun ENOENT`. If the checkout moves, or an update puts Bun into another folder, print the entry again.

## With the built program

It needs no Bun or Node. [How it is built](design-v2/packaging.md). `install` always puts it here, whatever the command is called:

```sh
~/.local/share/peep/program/now/peep mcp --help
```

```json
{ "mcpServers": { "peep": { "command": "/home/you/.local/share/peep/program/now/peep", "args": ["mcp"] } } }
```

An update keeps this path. If you set `XDG_DATA_HOME`, `peep/program` is in that folder.

## Clients with a command for it

| Client | With the installed command | From a checkout | With the program |
| --- | --- | --- | --- |
| Claude Code | `claude mcp add peep -- /usr/bin/node /home/you/.npm-global/bin/peep-reader mcp` | `claude mcp add peep -- /home/you/.bun/bin/bun /home/you/peep/mcp.js` | `claude mcp add peep -- /home/you/.local/share/peep/program/now/peep mcp` |
| Codex | `codex mcp add peep -- /usr/bin/node /home/you/.npm-global/bin/peep-reader mcp` | `codex mcp add peep -- /home/you/.bun/bin/bun /home/you/peep/mcp.js` | `codex mcp add peep -- /home/you/.local/share/peep/program/now/peep mcp` |

Put the paths that are printed for you after the `--`.

In a shell, a path with a space in it needs quotes. **An agent should ask before it runs one of these**, because it changes the person's settings.

## Options

They go to the end of `args`, after `mcp` or the path of `mcp.js`. A tool call can't change any of them.

| Option | What it does |
| --- | --- |
| none | Reads public pages. Keeps copies for 15 minutes of use, like the command line |
| `--project NAME` | Also keeps what is read in that project, and adds the tools `recall`, `cite`, `changes` and `history` |
| `--private` | Keeps no copy of any page. `crawl_site` is refused then, because a crawl keeps copies. A read has no IDs, so `follow_link` and `section` have nothing to go by. [What it leaves all the same](docs/privacy.md#what-stays) |
| `--allow-local` | Also reads addresses on this machine and its network. Without it they are refused before anything is requested, on purpose: a page could talk an agent into asking for them. Whether to add it is up to the person who owns the machine, and no agent should do it by itself |

With all of them, a refusal is noted for 15 minutes without any page text, so that the site isn't asked again. After a 429, a 503 or a bot check the note names the site.

## The tools

`read_page` with a `url` and a `question` is the one to start with. When its `status` isn't `answered`, look first if there is a [`next_step`](#when-the-answer-is-on-another-page). To see what stands around an answer, use the same tool with the same `url`:

```json
{ "url": "https://docs.example.com/fees", "find": "tent" }
{ "url": "https://docs.example.com/fees", "view": "outline" }
{ "url": "https://docs.example.com/fees", "view": "section", "section": "k3f9z:4" }
```

| Tool | What it does |
| --- | --- |
| `read_page` | One page: a question, or a `view`, `find`, `section`, `field`, `meta` or `rows`. Also takes `browser`, `wait`, `scroll`, `lang`, `timeout`, `max`, `why`, `feed`, `ocr`, `fresh` and `private` |
| `read_pages` | The same question or view for up to 10 addresses, each with a status of its own |
| `follow_link` | A link of a page that was read before, by its ID, within the same site |
| `crawl_site` | [One site, page after page](#read-one-site), or with `map` a list of its addresses |
| `check` | What this machine can read |
| `recall`, `cite`, `changes`, `history` | Only with `--project`. They find, quote and compare [what the project has kept](docs/privacy.md#projects). Only `changes` asks a site |

**"What changed since my last visit?"** in `read_page` does what `changes` does, when the server has a project. The reply then has `view: "changes"` and an empty `parts`. Without a project it is `not_found`, and `notes` says how to get one. [How it is taken](docs/reading.md#since-your-last-visit).

No tool searches the web, takes a login, reads a file, writes one or runs a command.

## When the answer is on another page

After `not_found`, `partial` or `uncertain`, a reply can have a `next_step`. Here `read_page` found nothing, and the page links to one with a fitting name:

```json
{ "do": "follow", "links": [{ "link": "yab13:L1", "address": "http://127.0.0.1:8321/tarn-statuses.html", "label": "Exit statuses" }] }
```

Then call `follow_link` with the same `url` and `question`, and that `link`:

```json
{ "url": "http://127.0.0.1:8321/tarn.html", "question": "What does exit status 41 mean?", "link": "yab13:L1" }
```

These are the [example pages](docs/next-read.md) on your own machine, so to try it, start the server with `--allow-local`.

| `do` | Call this |
| --- | --- |
| `follow` | `follow_link` with the `link` |
| `read` | `read_page` with the `address` as `url` and the same `question`. This comes from a private read, which has no IDs |
| `thread` | `read_page` with `view: "thread"` |
| `crawl` | `crawl_site` with the same question and the `pages` it names, with the user around |

**It is a guess by the name of a link.** The linked page wasn't read, it gets a `status` of its own, and it may not have the answer. Two tries are enough. No `next_step` means that peep has no guess, not that the site has no answer. [More](docs/next-read.md).

## What a read can do

**peep asks with GET.** No form, POST or socket gets out, also when a page's script runs in Chrome. No tool can send cookies of yours. A page that is open in Chrome can get cookies of its own, and they go back to its site until that page is closed. [How that works, and what was measured](design-v2/safety.md).

**A site can still act on a GET**, and nobody can tell that from outside. So only `check`, `recall`, `cite` and `history` are marked as read-only. The tools that open addresses, `read_page`, `read_pages`, `follow_link`, `crawl_site` and `changes`, are not, and a client may ask you before each call. That is on purpose. An address that says it acts, such as `/item/12/delete`, isn't asked for, and no argument changes that. Others pass, so look at a link before an agent follows it.

## Check the status

Every result has a `status` in `structuredContent`, and the printed text with the reader’s notes in `content`.

| `status` | What happened | What to do |
| --- | --- | --- |
| `answered` | Words and kind of answer fit | Check the heading and the exact name, then quote it with its address |
| `partial`, `uncertain` | Part of it, or only close | Read the lines and `notes`, then look with `section`, `find` or `next_step`. Report the gap |
| `not_found` | Nothing answers | Take the `next_step` if there is one, or try the page’s own words with `find`. Say you found no match, not that the page lacks it |
| `no_page`, with `isError` | Refused, login, bot check or unreachable | Give the reason and stop |
| `usage`, with `isError` | The call was wrong, or the address was turned down | Read `error` |
| none | The server didn’t answer | It didn’t start, or the client stopped waiting |

* **`answered`** can still be wrong or incomplete, so [check it against the page](docs/answers.md#known-misses).
* **`usage`** for an address means that it was turned down before anything was requested: a local one, one with a parameter such as `api_key` or `invite`, or a link in `follow_link` that may change something. This goes by known names, so a secret under another name is sent.
* **`no_page`** also stands for an address that says it changes something, such as `/item/12/delete`. That one isn’t requested. Otherwise it can come after a request, for example when the site answers with a 403. Read `error`, and stop if the site refused. The reader doesn’t ask for that address again for 15 minutes, or longer if the site asked for it. It would still ask for another page there, so don’t try one.
* **No `status`** means you don’t have the reader’s result. The page may already have been requested if the client only stopped waiting.

**Don’t trust a line because its `role` is `closest`.** When `status` is `uncertain` or `partial`, that is just a place to look, and it can be wrong. It can be about something else, such as drinks in a reading room when you asked about eating. Check the `state` of the part and the heading in `path`. A line from another section has a `path` of its own.

**If the page couldn’t load its own data**, `status` is `partial` and `notes` has the reason, such as “(/prices answered 403)”. The part itself is `not_found`. A second call for the `text` view doesn’t bring that data.

**After a 429 or a bot check**, other pages of that host end with `no_page` and “was not asked” for 15 minutes, or longer if the site asked for it, and [the site gets no request](docs/web.md#when-a-site-says-no). `error` then has the time. The same goes for a 503 that names one. Don’t let a client retry in a loop.

## Cancelling a call

A call can end early in different ways, and only some of them stop the reading. Each was tried while the first of several pages of one site was loading:

| What happened | Reply | Pages still waiting |
| --- | --- | --- |
| The client sent `notifications/cancelled` | None | Not asked for |
| The server process was ended | None | Not asked for |
| The client itself was ended, also outright (`SIGKILL`) | Nobody is left to get one | Not asked for |
| The client stopped waiting and sent nothing | Still sent | **Asked for** |
| The client closed the server’s input | Still sent | **Asked for**, then the server ended |

The page that was loading had already been asked for in all of them. With addresses on several sites, up to four pages can be loading at once, one from each site. So no reply doesn’t mean that nothing was requested. After a cancel the server goes on with other calls.

These messages came from a test client. With MCP Inspector and MCPorter, Ctrl-C while the first of three pages was loading also ended the reader. **When only the client’s own process is ended,** as by a program with a time limit, the reader sees within a 40th of a second that nobody can get its replies. It drops the open calls and ends. [What a command from npm does](design-v2/packaging.md#the-npm-package) when it is ended itself has limits of its own. On the reader’s own command line, Ctrl-C stops [a list of pages](docs/reading.md#compare-several-pages) and keeps what came.

## Read one site

`crawl_site` reads one site page after page, by [the same rules as the command line](docs/reading.md#one-site). **Stay with it, and don’t let an agent run it unattended.** It can ask for an address that does something. Use `read_pages` if you know the addresses.

```json
{ "url": "https://docs.example.com/auth/", "question": "How long is a token valid?", "include": ["/auth/"], "pages": 10, "first": true }
```

| Argument | What it sets | Usual | Most |
| --- | --- | --- | --- |
| `question`, `view` or `find` | What to do with each page. `view` is `text`, `markdown`, `outline`, `links`, `records` or `meta` | | |
| `map` | Only lists addresses | | |
| `pages` | Pages to read | 10 | 50 |
| `depth` | Links away from your address | 2, with `map` 1 | 5 |
| `include`, `exclude` | Paths to keep to or leave out, as lists | | 20 paths each |
| `first` | Stops at the first full answer | | |
| `max`, `limit` | Characters for each page, with a question or a view | | 10,000 |
| `urls` | Addresses with `map` | 200 | 500 |
| `timeout` | Seconds for the whole call | 60 | 300 |

* **It can’t go on later**. There is no ID, and nothing is kept for another call. Ask again with a smaller `include`.
* **One a second**. Ten pages take about ten seconds, so your client has to wait that long.
* **A long reply** stops at 60,000 characters of page text. The other pages are named with their status, and `status` is `partial`.
* **Another crawl**. If one of the same site is running on this machine, for example in a terminal, you get `no_page` and that reason, but nothing else about it.

## Follow the progress

If your client sends a `progressToken` with `read_pages` or `crawl_site`, the server reports after each page how many are done, such as “2 of 4 pages done”. For `crawl_site` the total isn’t known. No address is named. **The pages themselves come together in one result at the end**, and that is on purpose. A progress message is a status line for a person. A client can drop it or write it to a log, so it is no place for text from a page. A program that needs each page as soon as it is ready can use [`--stream`](docs/reading.md#compare-several-pages) or [`stream` and `crawlPages`](docs/code.md#bun).

## What was tried

All on 25 December 2026, the checkout with full paths on 26 December, on Linux, with invented pages on the same machine and no other network.

| Client | With | Result |
| --- | --- | --- |
| A test client | The standalone program, in a folder tree without Bun and Node | Start, list of tools, questions, refusals, `recall` and `cite` over the protocol. It is part of [the packaging tests](https://github.com/thatmike1/peep/blob/main/test/v2-packaging-built.test.js) |
| A test client that finds no program in its `PATH` | A checkout in a folder with spaces and quotes in its name, by the entry it prints | Start, list of tools, and the refusal of an address on the same machine. It is part of [the packaging tests](https://github.com/thatmike1/peep/blob/main/test/v2-packaging.test.js) |
| Claude Code 2.1.355, new and empty profile | The standalone program | `claude mcp add` and `claude mcp list`, which starts the server and reported it connected. No model was asked, so whether one picks the tools well is not shown here |
| Codex 0.179.0, new and empty profile | The standalone program | `codex mcp add` wrote the entry. Codex doesn’t start a server for that, so nothing more is shown |
| [MCP Inspector 2.20.0](https://github.com/modelcontextprotocol/inspector) and [MCPorter 0.18.0](https://github.com/steipete/mcporter) | An earlier version in a checkout, with Bun | Tools, questions, links, several pages and broken setups. Not repeated with the standalone program |

* **Keep `--cli` for the Inspector**, or it starts its web app, and set `MCP_INSPECTOR_SECRET_STORE=memory`, or it tries to open your keychain. It doesn’t pass `WEB_READER_HOME` on from your shell, so that goes under `"env"` in its file.
* **Keep `"imports": []` in the file for MCPorter**, or it also looks up servers of other programs and can start them. Its JSON is only the data part of a reply, so ask for `--output json` and read `status`.
* **Not tried**: public pages through a client, macOS, Windows, desktop apps, and sessions with many calls.

Their licenses are in [the dependency list](LICENSES.md#programs-that-peep-starts-or-needs).
