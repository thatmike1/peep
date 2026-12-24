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
| The reader turned down a local address | `usage` | 5 | 1 |
| The reader didn’t start, because its path was wrong | none | 14 | 1 |
| The file or the server name is wrong | none | 1 | 1 |

* **`answered`** can still be wrong or incomplete, so [check the passage](README.md#read-the-evidence-and-the-exit-code).
* **`usage`** means the reader didn’t accept the call. Here that was a local address, and it was turned down before anything was requested.
* **`no_page`** can come after a request, for example when the site answers with a 403. Read `error`, and stop if the site refused. Don’t try another link to the same page, because a redirect can ask for it again.
* **No `status`** means you don’t have the reader’s result. With a wrong path, a missing setup file or a wrong server name, nothing was requested in our tests. If the client stopped waiting, the page may already have been requested. The client’s error can tell these apart. Without an error, you can’t know whether the page was requested. After a time limit, MCPorter says the reader “appears offline”, even though it had started.

**Don’t trust a line only because its `role` is `answer`.** When `status` is `uncertain` or `partial`, that is just the closest line. The price of a family ticket can stand there for another ticket. Check the `state` of the part and the heading in `path`.

MCPorter can print other lines before the JSON of an error.

**MCPorter’s JSON is only the data part of the reply.** For a question about one page, that leaves out the printed text with its warning line, and the mark for a failed call. The state and the reasons are still there. `read_pages` and the views `text`, `markdown`, `source` and `cleaned` have the printed text in the data as well, under `text`. The Inspector prints the whole reply.

## Cancelling a call

An MCP client can cancel a call that is still running. **This server then drops the reply, but it doesn’t stop the reading.** In our test, a client cancelled `read_pages` while the first of four pages of one site was loading. No reply came, and the site was still asked for the other three.

So give `read_pages` only addresses you want read, and don’t repeat a cancelled call right away. No reply doesn’t mean that nothing was requested.

This isn’t the same as Ctrl-C. On the reader’s own command line, Ctrl-C stops [a list of pages](README.md#read-several-pages) and keeps what came. We didn’t test Ctrl-C in the two clients above.

## What we tried

On 24 December 2026 we ran the setup file and the list and question commands above on Linux, with Bun 1.5.0, Node 24.24.0 and an empty home folder. The page was an invented one on the same machine, read with a separate copy of the file that allows this. The default file refused it and requested nothing. We also tried a wrong path, a missing file, a wrong server name, a page that answered with a 403 and one that took too long.

* **Not tried**. These commands on a public page, macOS, Windows, desktop apps, agents that choose the tools themselves, and sessions with many calls.
* **Installing**. We installed these two versions from npm with their dependencies as of 20 December 2026. The install commands above can bring newer dependencies.
* **One call at a time**. Each command starts the reader and ends it again. Don’t count on a later command finding the page an earlier one saved.

Their own guides are [Inspector’s command line](https://github.com/modelcontextprotocol/inspector/blob/main/clients/cli/README.md) and [server files](https://github.com/modelcontextprotocol/inspector/blob/main/docs/mcp-server-configuration.md), and [MCPorter’s configuration](https://github.com/steipete/mcporter/blob/main/docs/config.md) and [commands](https://github.com/steipete/mcporter/blob/main/docs/cli-reference.md). They can describe newer versions. Their licenses are in [the dependency list](LICENSES.md#supplied-separately).
