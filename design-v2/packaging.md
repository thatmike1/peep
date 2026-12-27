# The npm package, and one program

There are two ways to have `peep` as a command. [The npm package `peep-reader`](#the-npm-package) is the short one. It needs Node, and npm fetches Bun with it. The other is one executable file that you build from the source. It needs no Bun, no Node, no account, no key and no download on the machine it runs on. The rest of this note is about that file: how it is made, put in place and taken away, what it can't do, and what was tried.

## The npm package

**`PACKAGE` below is the archive that you [made from the source](../README.md#get-it),** with its path, like `./peep-reader-0.3.0.tgz`. It's `peep-reader` only when [the project's site](https://peep.thatmike1.dev/) says that the package is out on npm. Until then that name isn't ours, whatever the package says about itself. [Compare the two](#pack-it-again) if you want to be sure.

| | |
| --- | --- |
| Install | `npm install -g PACKAGE`. Where npm's folder belongs to root, use a folder of your own: `npm install -g --prefix ~/.npm-global PACKAGE`, with `~/.npm-global/bin` in your `PATH` |
| Try it once without installing it | `npx -y --package PACKAGE peep-reader URL "question"` |
| Update | Install the newer package in the same way |
| Remove | `npm uninstall -g peep-reader`. Kept pages and projects stay, and `peep --check` says where they are |

**Don't run `npx` calls in parallel.** When several first calls started at once with the npm of Node 22, some ended with errors such as `ENOTEMPTY`, and npm can leave a broken copy in its cache. If peep's command is missing from it, the shell starts whatever is called `peep-reader` in your `PATH`, and that program gets your address and your question. A later `npx` call may find the same broken copy. For parallel calls, especially from agents, install peep once and call it by [its full path](../README.md#get-it). If the install reports an error, stop there.

**It runs on Linux on x86_64 with glibc, and on nothing else yet.** npm refuses other systems with `EBADPLATFORM`. It needs Node 22 or newer, and was tried with 22, 24 and 26. The package has 1 MB. Bun, which npm fetches beside it, has 81 MB to download and 159 MB on disk. `WEB_READER_BUN=/full/path/to/bun` names another Bun, and only 1.5.0 was tried.

**When there is another `peep`:**

- In the same folder, npm stops with `EEXIST` and changes nothing. For a single try, use `npx`. To install it beside the other one, give npm another `--prefix`.
- Earlier in the `PATH`, it stays the one you get as `peep`. This one then goes by `peep-reader`, and prints itself by that name.
- **Don't put another program in the place of npm's own link.** `npm uninstall` takes away what stands under the names `peep` and `peep-reader` in its folder, whoever put it there. Uninstall first.

**The command it prints for the next step doesn't depend on the folder you're in.** That is `peep` or `peep-reader` if the name leads here, and otherwise the full path. In a project that has the package, it's the full path of the command in that project. Called by `npx`, it's an `npx` call again, with the full path of your archive. For a package that `npx` got by its name, it's `--prefix /` and the name with the version that is running, as `peep-reader@VERSION`, whatever you asked for. So the next command is never a newer release. When npm's own note of where the package is from can't be read, it's the full path of the command in the folder of `npx`. Give `npx` the full path of your archive from the start: it keeps a folder for each way a path is written, and each has a Bun of 159 MB in it.

**Why `--prefix /`.** Before `npx` fetches a package, npm looks whether the folder where you call it has that version already. A checkout of peep counts as that, but there is no command in it. Then the shell takes whatever is called `peep-reader` in your `PATH`. If that is somebody else's program, it gets your address and your question, and peep never starts. With `--prefix /` npm looks in `/` instead and gets the package that you named. The folder's own `.npmrc` doesn't count then, nor does npm's global one. The one in your home folder does. None of this makes parallel calls safe.

- **The first call is yours, and peep can't correct it.** In a checkout of peep, or in a project that has the package, put `--prefix /` right behind `npx` if you name a version. An archive with its full path needs no such thing.
- Nothing here helps if somebody can change your `PATH` or the files of the package.

**How it works inside.** [The command](../npm/start.mjs) is a short Node program. It starts the Bun that npm put beside it, with the words as they were typed, and passes on signals and the exit code. It never takes a `bun` from the `PATH`. Bun reads `.env`, `bunfig.toml` and `tsconfig.json` of the folder it is called in, and the last two can put other code in the place of peep's. So it is started with those of the folder shut out. The reader itself is the source as it is here, not a build of it.

**When its caller gives up,** it asks for nothing more. A timeout often ends a program outright (`SIGKILL`, as Python's `subprocess.run` does), and then the Node part can't pass anything on. So [the reader asks Linux](../npm/tied.mjs) to be stopped together with it. What that leaves open:

- A request that is already on its way arrives.
- An ordinary stop signal, such as the `SIGTERM` of a supervisor, that reaches only the command and not the reader is passed on after 0.3 seconds. One more page can be asked for in that time. The wait is there because Ctrl-C reaches both, and a second signal would cost you the last lines.
- `npx` or `npm exec` is one more program in front, and npm tells the command that it was started by it. The command then looks for it 40 times a second, and ends when it has ended. So a page can still be asked for in that 40th of a second, or a little later on a busy machine.
- It may have been ended before the command could look for the first time. If you called peep itself by `npx`, the command then says so, ends with exit 2 and starts nothing. It does the same where `/proc` can't be read.
- With its option `-c`, `npx` runs a line of your own, and peep doesn't guess what such a line means. It ends with `npx` if it finds it, and goes on if it doesn't. So these go on: a call whose `npx` was ended before the command looked, one with more than two programs between, and one in a session of its own, as `setsid` makes it. A call that you send to the background there with `&` may go on or be ended with `npx`. The same holds for a program that `npx` started and that calls peep later. Install the package if a call has to outlive them.
- To find `npx` it reads the short name, the parent and the session of up to three programs above it, which Linux shows to everybody. It never reads their environment or the words they were called with.
- `npm run`, `pnpm dlx` and other programs that start packages aren't looked after.
- A client of the MCP server that is ended outright ends the calls it had open, within the same 40th of a second. A client that only closes the input still gets its answers.
- The shared browser stays for the next call, as always. It closes itself after 10 idle minutes.

**Check it.** This packs the package, installs it into folders of its own under `TMPDIR` with an empty home, uses it as a command, a server and an import, ends its callers outright in the middle of a crawl, removes it, and looks whether another `peep` is as it was. It needs a network and takes about a minute:

```sh
node test/npm-package.mjs
```

### Pack it again

The same commit gives the same archive, to the byte. That was tried with npm 10 and 11 on Node 22, 24 and 26. It takes the committed files with the usual rights: npm keeps it when only you may read a file, and then the archive is another one. This leaves the archive in the folder where you type it, and prints its `integrity`:

```sh
out=$PWD dir=$(mktemp -d)
(umask 022 && git archive HEAD | tar -x -C "$dir" && cd "$dir" && npm pack --json --pack-destination "$out")
```

`npm view peep-reader@VERSION dist.integrity` prints what npm has for a version. When it's the same as that of your own archive, the two are the same, whoever published it. For that, pack the exact revision that the version was made from, with its commit in the place of `HEAD`. The guides in the package go on changing here, and a later revision gives another archive under the same version.

Everything from here on is about the one file.

## The limits first

- **You build it yourself.** There is no download of it and no signature. [Why not yet](#before-anybody-else-gets-it).
- **Linux on x86_64 with glibc only.** Not macOS, not Windows, not ARM, not Alpine.
- **No new processor is needed.** It answered a question on an emulated one from 2008 without AVX, slowly.
- **164 MB**, because Bun is inside. An installed update keeps the version before, so that is twice as much.
- **Chrome, the PDF tools and OCR are not inside.** What works without them is in [the table below](#what-is-inside-and-what-is-not).

## Get it running

In a checkout of this repository, with [Bun](https://bun.sh/docs/installation) 1.5.0 and git:

```sh
bun pack.js --to ../peep-build && ../peep-build/peep install
```

`install` copies the program to `~/.local/share/peep/program`, starts the copy once to see that it runs there, and puts a link to it into `~/.local/bin`. Without `install` it works from wherever it lies.

| Call | What it does |
| --- | --- |
| `peep install --dry-run` | Says what it would do. In the example above that is `../peep-build/peep install --dry-run` |
| `peep install --to DIR --name NAME` | Another folder, another name |
| The same `install` from a newer program | Updates. It switches in one step, and running calls go on with the version they started with |
| `peep install --back` | The version before again. Once more undoes that |
| `peep uninstall` | Removes the links and the program. Leaves pages and projects, and prints where they are |
| `peep --version`, `peep --check` | Which build this is, and what this machine can read |
| `peep skill` | Prints [the guide for agents](../SKILL.md). `peep skill > FILE` saves it where you want it |
| `peep licenses` | Prints what is inside and under which terms |

All of them take `--json`, and none asks the network for anything.

**It never touches** a shell file, `PATH`, an agent's settings, an MCP setup or anything that needs root.

### When there is another peep

| What is there | What happens | Exit |
| --- | --- | --- |
| Nothing | `peep` | 0 |
| Another `peep` in the `PATH`, before or after the target folder, or a file, folder or link of that name in it | It stays as it is. This one becomes **`peep-reader`** | 3 |
| Both names are taken, or the one given with `--name` | Nothing is done | 64 |
| `~/.local/bin` is not in the `PATH` | Installed. The last line has the full path to call | 3 |

Exit 3 keeps `install && peep URL ...` from starting somebody else's program with your address.

The program prints the name it was started by. Under `peep-reader`, the help, the errors, the guide, the MCP entry and the line that goes on with a crawl all say `peep-reader`. An alias or a function of your shell can't be seen from inside. When somebody else's `peep` comes before it in the `PATH` later, it prints its whole path in the place of the name, and `--check` and `--help` say why.

## How to use it responsibly

Before each call:

1. **Is this address meant for reading, and did the user ask for this?** peep asks with GET and sends nothing else. A site can still act on a GET, and [nobody can tell that from outside](safety.md#the-limit-first). Leave alone what confirms, orders, cancels or unsubscribes.
2. **Is anything private in it?** The site sees the whole address. The question stays on this machine.
3. **Did the site refuse?** Then stop there.

After each call, read the lines and not only the exit code. When something depends on the answer, open what stands around it with `--find` and `--section`. The full guide is [SKILL.md](../SKILL.md).

**`--private` leaves one thing behind.** It keeps no copy and no words, but a refusal is noted for 15 minutes, or for as long as the site asked. After a 429, a 503 or a bot check the note names the site. [All three ways of keeping](history.md) side by side.

## Tried

Printed by the built program on 25 December 2026. The first four ran in a root folder that held only the loader, four glibc libraries and the program, with a small site on the same machine.

**A question.** Exit 0.

```
$ peep http://127.0.0.1:46600/fees "How much does a tent cost?"
Fees | Lake camp
# Camping
A tent costs 9 euros per night.
```

**Look around it.** Exit 0.

```
$ peep http://127.0.0.1:46600/fees --find "tent"
Fees | Lake camp
http://127.0.0.1:46600/fees
[copy 11wx0, fetched 2026-12-25 17:21 UTC]

11wx0:2  # Camping | A tent costs 12 euros per night.
11wx0:3  # Camping | A dog sleeps for free in every tent.
```

The fee had changed between the two calls. The citation from before still opens the old words, and says what became of them. Exit 3.

```
$ peep cite hzafxc8qsw:2 --project camp
> A tent costs 9 euros per night.

http://127.0.0.1:46600/fees#camp | Fees | Lake camp > Fees > Camping
read 2026-12-25 17:21 UTC, version 1 of 2, project camp, hzafxc8qsw:2
[GONE: last seen a moment ago, 2026-12-25 17:21 UTC. The whole read of 2026-12-25 17:21 UTC no longer has it]
[the nearest to it there now, cite cjq2wfrvmw:2]
> A tent costs 12 euros per night.
[from this machine, nothing was fetched]
```

**A page that needs what isn't there.** Exit 2, never "not found".

```
$ peep http://127.0.0.1:46600/late "When does the sauna open?"
NO PAGE: 127.0.0.1:46600 needs JavaScript and no Chrome or Chromium was found (WEB_READER_CHROME can name one).
```

**Beside another peep.** Exit 3.

```
$ ./peep install
installed 0.2.0-dddddf89ce7a
  /home/you/.local/bin/peep-reader
[/home/you/other/peep is another program called peep. It stays as it is and keeps the name.]
[call it as peep-reader]
```

**Nowhere to write**, as in a sandbox that shuts the home folder. Exit 2, and nothing was asked for.

```
$ peep http://127.0.0.1:46600/fees "How much does a tent cost?"
NO PAGE: copies and refusals are kept in /home/you/.cache/web-reader, and nothing can be written there. Nothing was asked for. Name a folder that can be written to: WEB_READER_HOME=/path/to/folder peep ...
```

## What is inside, and what is not

| | Where it comes from | Without it |
| --- | --- | --- |
| Reading, questions, links, JSON, feeds, Office files, EPUB | Inside | |
| Project history with SQLite | Inside | |
| MCP server | Inside, `peep mcp`. [How to connect it](../MCP.md) | |
| Search | Inside, `peep search`. Asks DuckDuckGo, and only when called | |
| Pages built by a script, screenshots | Chrome or Chromium of the machine | Exit 2, and it says that none was found |
| PDF | `pdftotext`, `pdfimages` (package poppler or poppler-utils) | Exit 2, and it names the tool |
| `--ocr` | `tesseract`, and `pdftoppm` for PDF pages | Says that it isn't installed |
| Odd character sets | `iconv` | Read as Western European |
| Import from code in Node | [node.mjs](../node.mjs) beside the program. It starts the program for each call, so it needs no Bun | |
| Import from code in Bun | Only a checkout, `api.js`, or the npm package | |

`peep --check` looks for all of these and tells them apart from the Bun inside.

Two names are still the old one, so that nothing kept before is lost: the settings begin with `WEB_READER_`, and copies lie in `~/.cache/web-reader`. A site also sees `web-reader/0.1`, and a rule for `web-reader` in its robots.txt still counts.

The old ways go on in a checkout: `bun read.js`, `bun search.js`, `bun mcp.js`, `api.js` and `node.mjs`. `bun peep.js` is the same as the program.

## The limits count characters, not tokens

No limit here is a number of tokens, and none can be turned into one safely. What a token is depends on the model.

| Limit | What it counts |
| --- | --- |
| `--max N` | At most N characters of page text in an answer, printed or with `--json`. **The only firm limit** |
| Nothing said | Aims at 3,400 characters in a printed answer. **It can go far over**: a list of 79 steps came whole, with 9,727 characters and exit 0 |
| `--limit N` | Characters of a view |

The title, headings, notes and the frame of `--json` come on top of all three. Characters are UTF-16 units, so an emoji counts as two. This is what `--max 500` and `--limit` gave on invented pages:

| Page | Page text | Printed, all of it | With `--json`, all of it |
| --- | ---: | ---: | ---: |
| English, `--max 500` | 441 | 552 characters, 554 bytes | 1,284 characters |
| Czech, `--max 500` | 410 | 531 characters, 599 bytes | 1,466 characters |
| English with emoji, `--max 500` | 481 | 594 characters, 756 bytes | 1,340 characters |
| A list, `--text --limit 1000` | | 1,241 characters | |

So a caller with a budget sets `--max`, leaves room for what comes on top, and measures what came.

## Build it

```sh
bun pack.js --to FOLDER
```

It takes the committed files of `HEAD`, never what lies about in the folder. `--commit REVISION` takes another one, and `--test` then runs [the tests of the finished program](https://github.com/thatmike1/peep/blob/main/test/v2-packaging-built.test.js). FOLDER gets `peep`, `node.mjs`, `NOTICES.txt`, `SHA256SUMS`, and `build.json` with the commit and the exact Bun.

**The same commit and the same Bun give the same bytes.** Two builds in different folders, with different homes and temporary folders, had the same digest. The path of whoever built it is not in the file. Another version of Bun gives other bytes, and the recipe says so.

## How it works inside

- **[peep.js](../peep.js)** hands the first word to the file that had a name of its own in a checkout. No address can be one of these words, because an address has a dot or a colon.
- **The browser's keeper** is the same program again. [browser.js](../src/browser.js) starts its own executable with the path of `keeper.js` as it is inside the program, and `peep.js` knows that path. `--stop` finds it by the number it leaves, as before, and the browser runs with its sandbox.
- **Settings beside the caller are none of the program's.** Programs made with Bun read `.env` and `bunfig.toml` of the folder they are called in, unless they are built not to. A project with `WEB_READER_CHROME=./something` in its `.env` could otherwise have chosen what is started.
- **[name.js](../src/name.js)** knows the name that was typed, from `/proc/self/cmdline`. A name with odd characters is never printed.
- **[install.js](../src/install.js)** knows its own links by where they lead, not by a list, so a file that somebody put in their place is left alone. One install runs at a time.

## Check it

```sh
bun pack.js --to /tmp/peep-check --test
bun test test/v2-packaging.test.js
```

The tests give the program new homes and an invented site on this machine. For what is looked up in a project, the kernel ends the program as soon as it asks for an internet socket. `recall`, `cite`, `history`, `changes --offline` and `forget` came through, and an ordinary read was ended.

The second needs no built program. The browser part needs Chrome, and the bare root needs `bwrap`. What is missing is skipped, and the last lines of the test count it.

## Before anybody else gets it

**Building one for yourself is fine. Don't pass the finished program on yet.** The build says at its end what is missing, and writes it into `build.json` under `lacks`.

What is there: the [license of peep](../LICENSE), Apache-2.0, and [the license file of exactly Bun 1.5.0](../licenses/bun-1.5.0.md). Both are the published texts, known by their digest, so a changed text or a placeholder doesn't pass for one of them. `peep licenses` and `NOTICES.txt` hold them.

What is open:

- **The license texts of what is linked into Bun.** Bun's file lists the parts and their terms, and doesn't hold the texts.
- **What LGPL-2 asks for.** JavaScriptCore and WebKit are linked into the program. Whoever hands it out has to make it possible to change them and link the program again. Bun's file describes how Bun itself is built with a changed WebKit. Whether pointing there is enough for a program made with `bun build --compile` hasn't been settled. This is a reading, not legal advice.

[Where the texts come from, and how the check is opened](../LICENSES.md#in-the-standalone-program).

Then three more things: a place to get it, a signature, and builds for other systems. A built program has 164 MB and belongs in no repository. Build what you hand out from a commit that the other person can see.

None of this touches the source, which holds no Bun.
