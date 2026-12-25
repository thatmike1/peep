# Use the reader from an MCP client

Here are two command-line clients you can use with [the reader’s MCP server](README.md#connect-an-mcp-client). One setup file works for both. Both are optional, and the reader needs neither.

## Set it up

You need [Bun](https://bun.sh/docs/installation) for the reader, and Node with npm for the client. Work in a new folder, so that nothing ends up in the reader or in another project:

```sh
mkdir web-reader-mcp
cd web-reader-mcp
```

Save this there as `web-reader.json`, with the real path to the reader. The path can have spaces in it.

```json
{
  "mcpServers": {
    "web-reader": {
      "command": "bun",
      "args": ["/full/path/to/web-reader/mcp.js"]
    }
  },
  "imports": []
}
```

This setup reads public pages only. It refuses an address on your own machine or network before it requests anything. If a client can’t find `bun`, give its full path.

## MCP Inspector 2.20.0

It needs Node 22.23.4 or newer within version 22, 24.22.1 or newer within version 24, or else 26.12.1 or newer. Install it into its own folder:

```sh
npm install --prefix ./inspector --ignore-scripts --save-exact @modelcontextprotocol/inspector@2.20.0
```

List the tools, then ask a question:

```sh
export MCP_INSPECTOR_SECRET_STORE=memory
./inspector/node_modules/.bin/mcp-inspector --cli --config web-reader.json --server web-reader --method tools/list --format json
./inspector/node_modules/.bin/mcp-inspector --cli --config web-reader.json --server web-reader --method tools/call --tool-name read_page --tool-arg "url=https://www.iana.org/help/example-domains" --tool-arg "question=Are example domains available for registration or transfer?" --format json
```

* **Keep `--cli`**. Without it, the Inspector starts its web app.
* **Keep the `export` line**. Without it, the Inspector tries to open your system’s keychain, even though the reader has no secrets to store.
* **Your own settings**. The Inspector doesn’t pass `WEB_READER_HOME` from your shell on to the reader. If you use it, add it to the file under `"env"`.

## MCPorter 0.18.0

It needs Node 24 or newer. Install it into its own folder:

```sh
npm install --prefix ./mcporter --ignore-scripts --save-exact mcporter@0.18.0
```

List the tools, then ask a question:

```sh
./mcporter/node_modules/.bin/mcporter --config web-reader.json list web-reader --json
./mcporter/node_modules/.bin/mcporter --config web-reader.json call web-reader.read_page "url=https://www.iana.org/help/example-domains" "question=Are example domains available for registration or transfer?" --output json
```

* **Keep `"imports": []` in the file**. Without it, MCPorter also looks up servers from other programs, such as Claude Code and Cursor, and can start them.
* **Keep `--output json`**. It has the status and the quoted lines. `--output text` prints a warning line where there is one, but has no status field.

## Check the status

The exit code belongs to the client. Both clients end with 0 when the reader found nothing or isn’t sure, so check `status` instead. In the Inspector it is under `result.structuredContent`, and in MCPorter’s JSON it is at the top.

| What happened | `status` | Inspector exit | MCPorter exit |
| --- | --- | --- | --- |
| The reader found an answer | `answered` | 0 | 0 |
| It found nothing that answers | `not_found` | 0 | 0 |
| It found a close passage | `uncertain` | 0 | 0 |
| The page couldn’t be read, or the site refused | `no_page` | 5 | 1 |
| The reader turned down an address, such as a local one | `usage` | 5 | 1 |
| The reader didn’t start, because its path was wrong | none | 14 | 1 |
| The file or the server name is wrong | none | 1 | 1 |

* **`answered`** can still be wrong or incomplete, so [check it against the page](README.md#check-an-answer-against-the-page). `read_page` with `"view": "text"` gives the rest.
* **`usage`** means the reader didn’t accept the call. Here that was a local address, and it was turned down before anything was requested. The same goes for an address with a parameter such as `api_key` or `invite`, and for some links in `follow_link` that seem to change something, such as “Accept invitation” or “Mark all messages as read”. It goes by common words and the shape of a short order, so “Place order” and “Leave group” were opened on a test site. Look at a link before an agent follows it, and check a list of links for private values before you share it. An address with a `door_code` that you give yourself is still sent, and the value stands in the structured reply.
* **`no_page`** can come after a request, for example when the site answers with a 403. Read `error`, and stop if the site refused. The reader doesn’t ask for that address again for 15 minutes, or longer if the site asked for it. It would still ask for another page there, so don’t try one.
* **No `status`** means you don’t have the reader’s result. With a wrong path, a missing setup file or a wrong server name, nothing was requested in our tests. If the client stopped waiting, the page may already have been requested. The client’s error can tell these apart. Without an error, you can’t know whether the page was requested. After a time limit, MCPorter says the reader “appears offline”, even though it had started.

**A read can do something on the site.** `read_page`, `read_pages` and `follow_link` can open Chrome by themselves, and the page’s scripts can then send data. Add `"browser": "never"` to run none. `crawl_site` never runs one. The address itself can still act, for example sign someone up, so [open only plain pages](README.md#scripts-and-requests). The server marks all its tools as read-only. **Don’t take that as a promise that nothing changes on the site.** A client may skip asking you because of it, so set yours to ask before each call if that matters.

**Don’t trust a line only because its `role` is `answer`.** When `status` is `uncertain` or `partial`, that is just the closest line, and it can be wrong. It can be about something else, such as drinks in a reading room when you asked about eating. Check the `state` of the part and the heading in `path`. A line from another section has a `path` of its own.

**If the page couldn’t load its own data**, `status` is `partial` and `notes` has the reason, such as “(/prices answered 403)”. The part itself is `not_found`. A second call for the `text` view doesn’t bring that data.

**After a 429 or a bot check**, other pages of that host end with `no_page` and “was not asked” for 15 minutes, or longer if the site asked for it, and [the site gets no request](README.md#when-a-site-asks-for-a-pause). `error` then has the time. The same goes for a 503 that names one. Don’t let a client retry in a loop.

MCPorter can print other lines before the JSON of an error.

**MCPorter’s JSON is only the data part of the reply.** For a question about one page, that leaves out the printed text with its warning line, and the mark for a failed call. The state and the reasons are still there. `read_pages` and the views `text`, `markdown`, `source` and `cleaned` have the printed text in the data as well, under `text`. The Inspector prints the whole reply.

## Cancelling a call

A call can end early in different ways, and only some of them stop the reading. We tried each while the first of several pages of one site was loading:

| What happened | Reply | Pages still waiting |
| --- | --- | --- |
| The client sent `notifications/cancelled` | None | Not asked for |
| The server process was ended | None | Not asked for |
| The client stopped waiting and sent nothing | Still sent | **Asked for** |
| The client closed the server’s input | Still sent | **Asked for**, then the server ended |

The page that was loading had already been asked for in all four. With addresses on several sites, up to four pages can be loading at once, one from each site. So no reply doesn’t mean that nothing was requested. After a cancel the server goes on with other calls.

We sent these messages with a test client of our own. With the two clients above we stopped `read_pages` from outside, while the first of three pages was loading. Ctrl-C also ended the reader, and so did MCPorter’s own `--timeout`, so the other two weren’t asked for. **When only the client’s own process was ended, the reader went on and asked for all three**, and there was nobody left to get the result. A program that kills the client after a time limit can do that. On the reader’s own command line, Ctrl-C stops [a list of pages](README.md#read-several-pages) and keeps what came.

## Read one site

`crawl_site` reads one site page after page, by [the same rules as the command line](README.md#look-through-one-site). **Stay with it, and don’t let an agent run it unattended.** It can ask for an address that does something. Use `read_pages` if you know the addresses.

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

If your client sends a `progressToken` with `read_pages` or `crawl_site`, the server reports after each page how many are done, such as “2 of 4 pages done”. For `crawl_site` the total isn’t known. No address is named. **The pages themselves come together in one result at the end**, and that is on purpose. A progress message is a status line for a person. A client can drop it or write it to a log, so it is no place for text from a page. A program that needs each page as soon as it is ready can use [`--stream`](README.md#read-several-pages) or [`stream` and `crawlPages`](README.md#import-it-in-bun).

## What we tried

On 25 December 2026 we ran the setup file and the list and question commands above on Linux, with Bun 1.5.0, Node 24.24.0 and an empty home folder. The page was an invented one on the same machine, read with a separate copy of the file that allows this. The default file refused it and requested nothing. We also tried a wrong path, a missing file, a wrong server name, a page that answered with a 403 and one that took too long.

* **Also with both clients**. `crawl_site` on two invented pages, with the arguments above and only the address, question and path changed. And `read_pages`, ended early as described under [Cancelling a call](#cancelling-a-call).
* **With our own test client only**. Progress, `why`, `feed` and the messages in the table of ways to end a call.
* **Not tried**. These commands on a public page, macOS, Windows, desktop apps, agents that choose the tools themselves, and sessions with many calls.
* **Installing**. We installed these two versions from npm with their dependencies as of 20 December 2026. The install commands above can bring newer dependencies.
* **One call at a time**. Each command starts the reader and ends it again. Don’t count on a later command finding the page an earlier one saved.

Their own guides are [Inspector’s command line](https://github.com/modelcontextprotocol/inspector/blob/main/clients/cli/README.md) and [server files](https://github.com/modelcontextprotocol/inspector/blob/main/docs/mcp-server-configuration.md), and [MCPorter’s configuration](https://github.com/steipete/mcporter/blob/main/docs/config.md) and [commands](https://github.com/steipete/mcporter/blob/main/docs/cli-reference.md). They can describe newer versions. Their licenses are in [the dependency list](LICENSES.md#supplied-separately).
