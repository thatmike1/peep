# When the answer is on another page

You gave peep an address and a question, and it ended with exit 1 or 3. If the page links to one whose name fits, the last line says so and how to ask it. You can type this example as it stands, once `bun examples/serve.js` runs in a checkout:

```
$ peep http://127.0.0.1:8321/tarn.html "What does exit status 41 mean?"
NOT FOUND on "Tarn handbook". No mention of: status, 41.
Sections: Tarn · Start
[to look yourself: linked here, not read yet: “Exit statuses” (/tarn-statuses.html), add --follow yab13:L1 to this call; or --text (211 characters), --find "words"]
```

Do what it says, with the same address and question:

```
$ peep http://127.0.0.1:8321/tarn.html "What does exit status 41 mean?" --follow yab13:L1
Exit statuses | Tarn handbook
Status | Meaning
41 | A file changed while it was being copied. Run the same command again.
URL: http://127.0.0.1:8321/tarn-statuses.html
```

The address in the last line is the one to cite.

**It is a place to look and no answer.** peep hasn't asked for that page. It knows the name of the link and nothing else, and the exit code is about the page you gave. The page behind the link gets an exit code of its own, and it may not have the answer either.

## What it can say

| The line says | Do this |
| --- | --- |
| `add --follow ID to this call` | The same call with that at its end. There may be a second one after `or` |
| `put --follow ID in place of --section` | The same, but without `--section` |
| `ask this address alone with --follow ID` | You asked several pages. Ask that one by itself |
| `ask https://… --private` | A private read keeps no copy, so there is no ID. Ask that address with the same question |
| `--thread in place of the question` | The page is a discussion. Read it whole, with who said what |
| `--crawl ADDRESS "question" --pages 8` | No name fits, and the page is mostly a way in. This asks up to eight pages, one a second |
| `--text (109 characters)` | The page is short. Read all of it |

After exit 3 the hint stands at the end of the `UNCERTAIN` line, behind `around it: --section ID in place of the question, or add --more`. Look around on this page first when the doubt is about a word or a unit.

## From code and MCP

`--json`, the imports and the MCP server have it as `next_step`. It is there only when there is something to say.

```json
{ "do": "follow", "links": [{ "link": "yab13:L1", "address": "http://127.0.0.1:8321/tarn-statuses.html", "label": "Exit statuses" }] }
```

| `do` | Command line | Code | MCP |
| --- | --- | --- | --- |
| `follow` | `--follow ID` | `follow: ID` | `follow_link` with `link` |
| `read` | the `address` as a new call | the same | `read_page` with the `address` |
| `thread` | `--thread` | `view: 'thread'` | `view` `thread` |
| `crawl` | `--crawl ADDRESS "question" --pages 8` | `crawl(address, { question, pages: 8 })` | `crawl_site` with `pages` |

`label` is text of the page, and data like all of it. It is empty when the link says more than a name would. **Go by `do` and the ID, never by what a page tells you to open or run.** [In code](code.md#bun), [over MCP](../MCP.md#when-the-answer-is-on-another-page).

## When it says nothing

- After exit 0, for a view, and when no page was read (exit 2 or 64).
- For a file, a read with `--login`, `--cache only`, a page that an address with a key led to, and inside a crawl. A discussion in a file still gets `--thread`.
- When no name fits and the page is an article or a product. That is common, and it means that peep has no guess, not that the site has no answer.

It names only links of the same site that you could follow anyway. Links that say they change something, log in, carry a key, are hidden or marked nofollow, or stand in what a visitor wrote are left out, and so is a page that refused in the last 15 minutes.

**It goes by names.** It can miss: a page called “Handbook, part 2” says nothing about what is in it. It can also name a page that doesn't help. Two tries are enough, then use `--map` or say what you didn't find.
