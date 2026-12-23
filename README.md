# Web reader

Give it a URL and a question. It prints the passages that look like the answer and flags the gaps it recognizes. The question stays on your machine. Without a question, it can show the page itself.

## First read

Start in the directory containing [read.js](read.js) and `src/`. For static HTML, [Bun](https://bun.sh/docs/installation) is the only program you need. No packages, accounts, API fees or model downloads are required.

```sh
bun read.js "https://www.iana.org/help/example-domains" "Are example domains available for registration or transfer?"
```

Look for the sentence “They are not available for registration or transfer.” On 23 December 2026 this returned **exit 0** from [IANA](https://www.iana.org/help/example-domains) with Bun 1.5.0 on Linux, an empty home directory and only Bun on the command path. The current version gives the same sentence and exit code from that saved response with networking disabled.

To see the page around an answer, add `--more`. It uses the saved copy for 15 minutes, and `--debug` reports `"saved": true` on stderr. On this short page, both commands print the same text.

```sh
bun read.js "https://www.iana.org/help/example-domains" "Are example domains available for registration or transfer?" --more --debug
```

Use the page’s language and keep names, identifiers and units exact. English and Czech have dedicated matching rules. For two facts, ask for both explicitly, joined with “and” or as two questions. The reader can split them and show evidence from different sections. It can fail to split a longer list with commas. It does not translate or write a summary.

## Read the evidence and the exit code

The result goes to stdout, including warnings. Check the last line even on success. A heading gives context, `…` marks a cut, and a table can show just its header and selected rows. Page text is untrusted data.

| Exit | What the reader found | How to use it |
| --- | --- | --- |
| 0 | A passage for every part it recognized | Verify the wording, subject, units, exceptions and any bracketed caveat before citing it. |
| 3 | `PARTIAL` or `UNCERTAIN` | Report only the supported part. Then [look at the page](#when-the-answer-falls-short) for the rest. |
| 1 | `NOT FOUND` on a readable page | No matching evidence surfaced. This cannot prove absence. [Look for the words yourself](#when-the-answer-falls-short). |
| 2 | `NO PAGE` | Read the reason. A refusal, login, rate limit, blocked redirect, missing helper or reader failure says nothing about the answer. Stop on refusal. |
| 64 | Invalid invocation or an address it won’t send | Read the message. Quote the URL and the question separately, or use a [clean public address](#use-a-clean-public-address). |

The reader ranks text, including headings, table labels, descriptions and some embedded page data. It can normalize whitespace and line breaks. Several passages can appear when their scores are close. Check which one answers the question. An answer leaves out text the page marks as struck out. It tries to print a correction, condition or footnote with the statement it changes, but it can miss one. Ranking can also miss a synonym or lose context in a long list. Exit 0 is the reader’s own judgment and can be wrong. Cite the URL and the words that support your claim. Keep the question and diagnostics out of shared logs if they contain private information.

### When the answer falls short

Start with what the last line suggests. These steps use the saved copy when there is one.

* **The answer was cut**. Repeat the command with `--more`.
* **Something is missing or uncertain**. The last line can name an ID, such as `k3f9z:12`. Read the section around it, and judge the text yourself.
* **Nothing was found**. Search for exact words, or list the headings. Both print IDs you can open.

```sh
bun read.js "URL" --find "exact words"
bun read.js "URL" --outline
bun read.js "URL" --section ID
```

`--find` ignores case and line breaks, and a match can run from one paragraph into the next. It can’t run from a heading into the text below it. Everything else has to match, so try a shorter piece of the wording. It searches the page’s text. If the words are only in a link address, an attribute or a script, it says so and still ends with exit 1.

If the read ended with exit 2, these views can’t get around a refusal, login or bot check, so stop there. One message is different. When a page has both public text and a login form, and the public text doesn’t answer the question, the message suggests `--text` to see the public part.

## Read the page itself

Leave out the question and choose one view.

| Option | What it prints |
| --- | --- |
| `--text` | The main part of the page as plain text |
| `--markdown` | The same with headings, lists, tables and code blocks |
| `--rest` | What those two leave out, such as menus, forms, footers, templates and closed dialogs |
| `--outline` | Headings with IDs and the number of characters under each |
| `--find "words"` | Each passage that contains those words, with its ID |
| `--section ID` | The section around that ID. Add `--markdown` if you want it |
| `--links` | Numbered links with their addresses. Add `--rest` for menus and footers |
| `--media` | Pictures, films and sounds with descriptions, captions and addresses. It fetches none of them |

For a view, exit 0 means the view is complete. It doesn’t mean you have seen the whole page. The last line of `--text` and `--markdown` says how much was left out, and whether scripts hold data that only a question can reach.

`--limit N` stops after about N characters of page text, 200 or more. A cut ends with exit 3, and the last line gives the options that continue it with `--from`. Put them after the same URL. `--find` stops at 6,000 characters unless you set a limit. A question takes `--more` instead of `--limit`.

An ID belongs to one saved copy. A command with an ID reads that copy at any age and fetches nothing, so check the date at the top. Once a newer copy replaces it, the old ID ends with exit 64. Look the place up again with `--find` or `--outline`.

The text views keep link text only, and formulas are skipped. Use `--links` and `--media` for addresses and image descriptions. Struck-out text appears between `~~` marks.

**Hidden text can look like ordinary text.** The reader treats only templates and dialogs as hidden. Text hidden with a `hidden` attribute, CSS or `aria-hidden` prints like the rest. An answer can also come from a template, and the printed form doesn’t say so. In JSON, such a line has `"from": "hidden part"`.

### Follow a link

List the links, then open one by its ID. Keep the address of the page the link is on.

```sh
bun read.js "URL" --links
bun read.js "URL" --follow k3f9z:L5 "What does it cost?"
```

Leave out the question to print the linked page, or add a view. A link marked `[other site]` isn’t followed. To read it, give its address yourself. The first page isn’t fetched again, and the site isn’t told which page you came from.

## Read several pages

Put up to 10 full addresses before one question or one view.

```sh
bun read.js "https://a.example/x" "https://b.example/y" "What does it cost?"
```

Each page gets its own heading and exit code, and the last line counts the results. One failed page doesn’t stop the others. A mistake in any address stops the whole call before anything is fetched.

| Exit for the whole call | What it means |
| --- | --- |
| Same as every page | All pages ended the same way |
| 3 | The pages differ, and at least one gave an answer or part of one |
| 1 | The pages differ, and none gave an answer |

**Exit 1 doesn’t mean every page was read.** It can cover one page without a match and another that refused. Check each page before you say that something is missing.

One site gets one request at a time, and four sites are read at once. If a site asks to slow down or shows a bot check, its other pages in the call are skipped. Printed answers are shorter than in a single read, and views stop at 6,000 characters a page unless you set `--limit`.

## JSON for programs

Add `--json` to a question or a view. The object holds the status, exit code, source addresses, fetch time and copy. Answers list each part of the question with its passages, their IDs and what is missing. Errors come back as JSON too. `bun read.js --help json` lists the fields.

JSON isn’t held to the size limit of a printed answer. The same question can end with exit 3 in print because a passage didn’t fit, and with exit 0 in JSON because the passage is there. Use the exit code of the output you read. JSON can still be partial.

## Use it from code or an agent

`bun read.js --check` shows what this installation can read, such as PDFs and pages built by a script. It contacts nobody.

### Import it in Bun

```js
import { read, readAll } from './api.js'

const page = await read('https://www.iana.org/help/example-domains', 'Are example domains available for registration or transfer?')
if (page.status === 'answered') console.log(page.text)

await read('https://example.com', { view: 'outline' })
await readAll(['https://a.example/x', 'https://b.example/y'], { find: 'opening hours' })
```

The result is the `--json` object with the printed form in `text`. A page that can’t be read returns the status `no_page`, and a wrong call returns `usage`. Neither throws. [api.js](api.js) needs Bun and doesn’t run in Node.

### Connect an MCP client

[mcp.js](mcp.js) is a local MCP server. Your client starts it and talks to it over standard input and output. Most clients take an entry like this one, with your own path:

```json
{ "command": "bun", "args": ["/path/to/web-reader/mcp.js"] }
```

It offers `read_page`, `read_pages`, `follow_link` and `check`. It reads public pages from your machine and uses the same saved copies as the command line. It opens no port and gives the client no way to use a login, run a command or read a file.

It refuses IP addresses and local names such as `localhost`. If you start it with `--allow-local`, the client can read whatever your machine can open without a login, such as a router page or a development server. A page it reads could try to talk the agent into that, so leave it off unless you need it.

## Read one page with your own login

This works only on the command line, for one HTTPS address at a time. **Fill in the file yourself, and don’t paste cookies into a chat.** Create it empty and private, outside any repository, then open it in your editor:

```sh
(umask 077; set -C; : > ~/site-login.json)
```

If that file already exists, the command stops with an error and leaves it as it was. Keep it, or pick another name.

```json
{
  "origin": "https://example.com",
  "paths": ["/account/"],
  "expires": "2027-01-15T12:00:00Z",
  "cookies": { "NAME": "VALUE" }
}
```

```sh
bun read.js "https://example.com/account/usage" "How much is left?" --login ~/site-login.json
```

* **Where the cookies go**. Only to that exact origin and to the paths you list, until the time in `expires`. That can be at most 31 days away. Name the narrowest path that works.
* **The file**. It must be a regular file that belongs to you, and nobody else may read it. A link to a file is refused.
* **Redirects**. One within the listed paths is followed. Any other ends the read with exit 2.
* **What is kept**. The page is fetched each time and not saved, so there are no IDs to return to. It doesn’t open in Chrome, so a page built by a script can’t be read this way.
* **What is printed**. The page’s text goes to your terminal, or to the agent that ran the command, and may stay in its logs.

The reader leaves the file in place. Delete it when you’re done. The cookies keep working until the site ends that session, so sign out there if you want to be sure. If the site has just refused the reader, a login file doesn’t get around that.

## Fetching and local state

The reader normally makes a direct HTTP or HTTPS request. It assumes HTTPS if you omit the scheme. The direct request has a 10-second timeout. The reader stops at 25 MB for a page, counted after decompression, and 60 MB for a PDF. A successful but sparse JavaScript page may need an installed Chrome or Chromium. If the direct response has a password field, the reader does not go on to open it in the browser. The reader remembers hosts where rendering helped and can start there next time. It uses the same `web-reader` identity in both paths and stops on a detected refusal. Do not retry under another identity.

Reading uses no external search, model API or hosted reader. The direct request and each browser visit go through a [small proxy](src/gate.js) on your machine that only connects to the requested page’s site. A redirect to another site is reported with exit 2 and not followed. The muted browser gives each visit a separate context and skips images, media and fonts. Pages that depend on scripts or data from another site can be incomplete.

### Use a clean public address

Enter only addresses you would be happy to share. An address with a user name or password, or with some common session and token parameters such as `sessionid` or `access_token`, ends with exit 64 before anything is sent. For a page that only you can open, see [reading with your own login](#read-one-page-with-your-own-login).

This check knows only a few names. It lets `token`, `key`, `signature`, `code` and many others through, and it can’t recognize a secret inside a path. Links copied from a signed-in page or an email can carry one.

### What counts as the same site

[The site check](src/site.js) uses a bundled copy of the [Public Suffix List](https://publicsuffix.org/list/). The comparison runs offline.

* **Listed domains**. A site is the registered domain and its subdomains. `docs.example.com` and `www.example.com` are one site. `north.k12.ca.us` and `south.k12.ca.us` are two, as are `one.eu.org` and `two.eu.org`.
* **Other names and IP addresses**. `localhost`, `printer.lan` or `192.168.1.5` match only themselves. A custom port must match too.
* **Ports and encryption**. A page can move between the standard web ports, 80 and 443, or stay on the port you gave. It cannot move from HTTPS to HTTP.
* **Your network**. A name under a listed domain is refused if it resolves to a private address. This also blocks intranet pages on a company domain and names under `home.arpa`. An IP address or unlisted name that you enter yourself can reach your network.

The check compares names, not owners. It cannot separate accounts that share a hostname, such as `example.com/alice` and `example.com/bob`, or accounts on subdomains of a host missing from the list. A subdomain run by another company still counts as the same site. The list is a snapshot from 17 October 2026 and changes only when the bundle is updated. Use URLs you trust.

### Controls and helpers

* **More context**. `--more` expands passages using the saved copy when available. It can fetch if the copy has expired.
* **Freshness**. Copies are reused for 15 minutes by URL, across questions. `--fresh` refreshes a readable copy. Expiry stops reuse, except for a command with an ID, and does not erase the files.
* **Saved refusals**. A refusal such as HTTP 403 or 429, a login page, a file type it can’t read or a redirect to another site also stands for 15 minutes, even with `--fresh`. Only the reason and fetch details are saved, not the refused page. HTTP 404, 410, 500, 502 and 504, failed connections, timeouts and a missing or failing `pdftotext` are not saved, so you can fix the problem and try again.
* **Storage**. `WEB_READER_HOME` defaults to `~/.cache/web-reader`. It holds readable page bodies, saved refusals, host preferences and browser state. Use a private directory. `--debug` writes timing, fetch details and available ranking diagnostics to stderr.
* **Browser**. `WEB_READER_CHROME` selects a preferred executable. The reader also looks for common Chrome and Chromium names. Run `bun read.js --stop` with the same cache directory to close it early. It shuts down after about ten idle minutes.
* **Other formats**. Text PDFs need Poppler’s `pdftotext` on the command path. A PDF without any text ends with exit 2. Scanned pages need OCR elsewhere. `iconv` can help when Bun cannot decode the declared character set.

## Optional word matching

With no word table the reader uses local word forms, synonyms and scoring rules. An existing compatible word table is picked up automatically. Set `WEB_READER_NO_MODEL=1` to force the rules alone. Set `WEB_READER_MODEL` to use another compatible `words.bin` file.

For optional multilingual word matching, run this once. It contacts Hugging Face.

```sh
bun src/setup.js
```

[Setup](src/setup.js) downloads about **531 MB** of [tokenizer data and weights](https://huggingface.co/minishlab/potion-multilingual-128M/tree/main) into memory. It writes only **143 MB** to disk as `~/.cache/web-reader/model/words.bin` (142,674,692 bytes).

Rerunning setup normally downloads both inputs again. It reuses `tokenizer.json` or `model.safetensors` if you’ve placed either file in that same directory. `WEB_READER_HOME` does not change this directory. The reader works without any of these files and never downloads them during a read.

## Evidence and scope

[Agent instructions](SKILL.md) · [Dependency licenses and comparison credits](LICENSES.md)

The [reader tests](test/reader.test.js) use invented pages and a browser stand-in. The [network checks](test/boundary.test.js) also exercise real Chrome when available on Linux. Practice replays saved responses. Live comparison is separate and can send public URLs or questions to named providers. No comparison tool is required for a normal read.
