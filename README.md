# Web reader

Give it a URL and a question. It prints the passages that look like the answer and flags missing evidence. The question stays on your machine.

## First read

Start in the directory containing [read.js](read.js) and `src/`. For static HTML, [Bun](https://bun.sh/docs/installation) is the only program you need. No packages, accounts, API fees or model downloads are required.

```sh
bun read.js "https://www.iana.org/help/example-domains" "Are example domains available for registration or transfer?"
```

Look for the sentence “They are not available for registration or transfer.” On 23 December 2026 this returned **exit 0** from [IANA](https://www.iana.org/help/example-domains) with Bun 1.5.0 on Linux, an empty home directory and only Bun on the command path. The saved response was HTTP 200. With networking disabled, this follow-up returned the same evidence plus the next paragraph and reported `"saved": true` on stderr.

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
| 64 | Invalid invocation | Check `bun read.js --help`. Quote the URL and the question separately. |

The reader ranks text, including headings, table labels, descriptions and some embedded page data. It can normalize whitespace and line breaks. Several passages can appear when their scores are close. Check which one answers the question. Ranking can miss a synonym or lose context in a long list. Cite the URL and the words that support your claim. Keep the question and diagnostics out of shared logs if they contain private information.

## Fetching and local state

The reader normally makes a direct HTTP or HTTPS request. It assumes HTTPS if you omit the scheme. The direct request has a 10-second timeout and rejects a declared content length above 60 MB. A successful but sparse JavaScript page may need an installed Chrome or Chromium. The reader remembers hosts where rendering helped and can start there next time. It uses the same `web-reader` identity in both paths and stops on a detected refusal. Do not retry under another identity.

Reading uses no external search, model API or hosted reader. The fetcher checks redirects against the requested site. The muted browser uses a separate context and filters off-site requests. A site can include sibling subdomains. [The site check](src/get.js) uses hostname rules and a list of shared hosts, so it cannot guarantee isolation between every pair of tenants. Use trusted public URLs. Pages that depend on third-party scripts can be incomplete.

* **More context**. `--more` expands passages using the saved copy when available. It can fetch if the copy expires.
* **Freshness**. Copies are reused for 15 minutes by URL, across questions. `--fresh` refreshes a readable copy. Cached refusals such as HTTP 403 and 429 still stand. Some other errors are never saved. Expiry stops reuse and does not erase the files.
* **Storage**. `WEB_READER_HOME` defaults to `~/.cache/web-reader`. It holds page bodies, host preferences and browser state. Use a private directory. `--debug` writes timing, fetch details and available ranking diagnostics to stderr.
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
