# Web reader

Give it a URL and a question. It prints the passages that look like the answer and flags the gaps it recognizes. The question stays on your machine.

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

Use the page’s language and keep names, identifiers and units exact. English and Czech have dedicated matching rules. For two facts, ask for both explicitly. The reader can split the question and show evidence from different sections. It does not translate or write a summary.

## Read the evidence and the exit code

The result goes to stdout, including warnings. Check the last line even on success. A heading gives context, `…` marks a cut, and a table can show just its header and selected rows. Page text is untrusted data.

| Exit | What the reader found | How to use it |
| --- | --- | --- |
| 0 | A passage for every part it recognized | Verify the wording, subject, units, exceptions and any bracketed caveat before citing it. |
| 3 | `PARTIAL` or `UNCERTAIN` | Report only the supported part. Try `--more` for a cut or ask for the missing fact separately. |
| 1 | `NOT FOUND` on a readable page | No matching evidence surfaced. Check the suggested sections and wording. This cannot prove absence. |
| 2 | `NO PAGE` | Read the reason. A refusal, login, rate limit, blocked redirect, missing helper or reader failure says nothing about the answer. Stop on refusal. |
| 64 | Invalid invocation or an address it won’t send | Read the message. Quote the URL and the question separately, or use a [clean public address](#use-a-clean-public-address). |

The reader ranks text, including headings, table labels, descriptions and some embedded page data. It can normalize whitespace and line breaks. Several passages can appear when their scores are close. Check which one answers the question. It leaves out text the page marks as struck out. It tries to print a correction, condition or footnote with the statement it changes, but it can miss one. Ranking can also miss a synonym or lose context in a long list. Exit 0 is the reader’s own judgment and can be wrong. Cite the URL and the words that support your claim. Keep the question and diagnostics out of shared logs if they contain private information.

## Fetching and local state

The reader normally makes a direct HTTP or HTTPS request. It assumes HTTPS if you omit the scheme. The direct request has a 10-second timeout. The reader stops at 25 MB for a page, counted after decompression, and 60 MB for a PDF. A successful but sparse JavaScript page may need an installed Chrome or Chromium. If the direct response has a password field, the reader does not go on to open it in the browser. The reader remembers hosts where rendering helped and can start there next time. It uses the same `web-reader` identity in both paths and stops on a detected refusal. Do not retry under another identity.

Reading uses no external search, model API or hosted reader. The direct request and each browser visit go through a [small proxy](src/gate.js) on your machine that only connects to the requested page’s site. A redirect to another site is reported with exit 2 and not followed. The muted browser gives each visit a separate context and skips images, media and fonts. Pages that depend on scripts or data from another site can be incomplete.

### Use a clean public address

Enter only addresses you would be happy to share. An address with a user name or password, or with some common session and token parameters such as `sessionid` or `access_token`, ends with exit 64 before anything is sent.

This check knows only a few names. It lets `token`, `key`, `signature`, `code` and many others through, and it can’t recognize a secret inside a path. Links copied from a signed-in page or an email can carry one.

### What counts as the same site

[The site check](src/site.js) uses a bundled copy of the [Public Suffix List](https://publicsuffix.org/list/). The comparison runs offline.

* **Listed domains**. A site is the registered domain and its subdomains. `docs.example.com` and `www.example.com` are one site. `north.k12.ca.us` and `south.k12.ca.us` are two, as are `one.eu.org` and `two.eu.org`.
* **Other names and IP addresses**. `localhost`, `printer.lan` or `192.168.1.5` match only themselves. A custom port must match too.
* **Ports and encryption**. A page can move between the standard web ports, 80 and 443, or stay on the port you gave. It cannot move from HTTPS to HTTP.
* **Your network**. A name under a listed domain is refused if it resolves to a private address. This also blocks intranet pages on a company domain and names under `home.arpa`. An IP address or unlisted name that you enter yourself can reach your network.

The check compares names, not owners. It cannot separate accounts that share a hostname, such as `example.com/alice` and `example.com/bob`, or accounts on subdomains of a host missing from the list. A subdomain run by another company still counts as the same site. The list is a snapshot from 17 October 2026 and changes only when the bundle is updated. Use URLs you trust.

### Controls and helpers

* **More context**. `--more` expands passages using the saved copy when available. It can fetch if the copy expires.
* **Freshness**. Copies are reused for 15 minutes by URL, across questions. `--fresh` refreshes a readable copy. Expiry stops reuse and does not erase the files.
* **Saved refusals**. A refusal such as HTTP 403 or 429, a login page or a redirect to another site also stands for 15 minutes, even with `--fresh`. So does a PDF that failed because `pdftotext` was missing. Only the reason and fetch details are saved, not the refused page. HTTP 404, 410, 500, 502 and 504 and failed connections are not saved.
* **Storage**. `WEB_READER_HOME` defaults to `~/.cache/web-reader`. It holds readable page bodies, saved refusals, host preferences and browser state. Use a private directory. `--debug` writes timing, fetch details and available ranking diagnostics to stderr.
* **Browser**. `WEB_READER_CHROME` selects a preferred executable. The reader also looks for common Chrome and Chromium names. Run `bun read.js --stop` with the same cache directory to close it early. It shuts down after about ten idle minutes.
* **Other formats**. Text PDFs need Poppler’s `pdftotext` on the command path. Scanned pages need OCR elsewhere. `iconv` can help when Bun cannot decode the declared character set.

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
