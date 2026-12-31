# From code

## What `--json` holds

One object for every question and view. This is the first example of the README, with the times left out:

```json
{
  "format": "web-reader/1", "status": "answered", "exit": 0,
  "source": { "final": "http://127.0.0.1:8321/fees.html", "title": "Fees and times | Lake camp", "type": "html", "http": 200, "from_copy": false, "copy": "3523r" },
  "question": "How much does a tent cost?", "notes": [],
  "parts": [{
    "question": "How much does a tent cost?", "state": "answered", "missing": [],
    "passages": [{
      "id": "3523r:4", "path": ["Fees and times", "Camping"], "address": "http://127.0.0.1:8321/fees.html#camping",
      "lines": [{ "id": "3523r:4", "from": "text", "role": "answer", "text": "A tent costs 9 euros per night. A camper van costs 21 euros per night." },
        { "id": "3523r:6", "from": "text", "role": "qualified", "text": "On holiday weekends every pitch costs 4 euros more per night." }]
    }]
  }]
}
```

| `status` | Exit |
| --- | --- |
| `answered`, or `ok` for a view | 0 |
| `partial`, `uncertain` | 3 |
| `not_found` | 1 |
| `no_page` | 2 |
| `usage` | 64 |
| `mixed`, for several pages that differ | 3 |

For `--find`, `matches[].text` is the literal excerpt. Only occurrences in the source text count. A match can also have a `label`, `panel` (the control naming this group), `caption`, `part_of` (row group), `page`, `comment` or `quote: true`. The comment is the enclosing post, so quoted words may be someone else's. A row with column headings can include `fields` in column order. Each field has a `name` (null if unnamed), a `value`, and `empty: true` for an empty cell. A shortened row has `partial_fields: true` and one-based `column` numbers. A field with a shortened name or value has `partial: true`. Repeated price boxes can also have named fields. An optional `context` array contains supporting lines, each with its own `id`, `role`, `text`, `section`, `path` and `address`. The match ID still opens the original block.

When the literal match is a note with one known source, `matches[].applies_to` can give that source's ID. The corresponding `context` entry has role `source`. Its `text` is the original line. A subset of the fields can identify the marked price, with `partial_fields` and one-based column numbers as above.

In `--thread`, a comment can have a `topic` taken from the headings outside the post. The visible date is in `date` and an exact time, where supplied, in `time`.

In a focused answer, the lines inside each passage can carry the same labels, page, comment and quotation marker. On a table row, `columns` lists the headings in cell order, with an empty string for an unnamed column. The text and ID still refer to that row. Resolve `applies_to` on a supporting line against line IDs across the answer, including its other parts.

**Go by the `state` of a part, not by the `role` of a line.** In a part that isn't answered no line has the role `answer`: `closest` marks the likeliest places to look, and proves nothing. `qualified` is a line that changes the answer, like a surcharge or a closure. `context` stands with it and isn't claimed to change it. `other` is a line about something with a longer or neighbouring name. `notes` and `missing` say what is wrong. `next_step` names the linked page, the thread or the crawl to try next, if there is one. `peep --help json` and `peep --help evidence` summarize the fields.

The format still has its old name, `web-reader/1`, so that programs that read it go on working.

## Bun

Install [the package that you made, or the one from npm once it's out there](../README.md#get-it), in your project and without `-g`. Then import from `'peep-reader'`. It then runs in your own Bun, and only 1.5.0 was tried. In a checkout there is nothing to install:

```js
import { read, readAll, stream, crawl, map, recall, cite } from './api.js';

const r = await read('https://www.iana.org/help/example-domains', 'Are example domains available for registration or transfer?');
if (r.status === 'answered') console.log(r.text);

await read('https://example.com', { view: 'outline' });
await read('https://example.com', { question: 'What is this domain for?', max: 500, timeout: 20 });
await read('https://example.com/fees', { question: 'What does a tent cost?', project: 'camp' });

for await (const p of stream(['https://a.example/x', 'https://b.example/y'], 'What does it cost?')) console.log(p.n, p.status);
```

**After a miss or a doubt**, look at `next_step`. This asks the linked page that peep names, once:

```js
const page = 'http://127.0.0.1:8321/tarn.html', question = 'What does exit status 41 mean?';
let r = await read(page, question);
if (r.status !== 'answered' && r.next_step?.do === 'follow') r = await read(page, { question, follow: r.next_step.links[0].link });
console.log(r.status, r.source.final);
```

With the pages of `bun examples/serve.js` it prints `answered http://127.0.0.1:8321/tarn-statuses.html`. The second answer is about another page, so cite `source.final`. [All that `next_step` can be](next-read.md#from-code-and-mcp).

With a project, the question "What changed since my last visit?" gives the object of `changes`: `view: 'changes'`, `changed`, `added`, `removed` and `changed_since_last_read`, with an empty `parts`. Asked about one thing ("Did the rent change since last time?"), it also has `about`: the `subject`, `changed` (`true`, `false`, or `null` when it can't be told), `fits` with the references of the changes that have its words, and `now` with the lines that have them and did not change.

The options are those of the command line without the dashes. The result is the object of `--json`, with the printed form in `text`. A page that can't be read gives `no_page` and a wrong call gives `usage`. **Neither throws.**

The last argument is about the call: `{ signal, onPage }`. An aborted signal stops it, and no further page is asked for. A page that was loading has already been asked for.

## Node

[node.mjs](../node.mjs) offers the same calls to Node. It starts a program for each call, opens no port and installs nothing. With the package in your project it is what `'peep-reader'` imports, and it starts the Bun that npm fetched with it, never another one from your `PATH`. The package needs Node 22 or newer. The file alone works from Node 18 on, and starts `peep` if that lies beside it, or Bun in a checkout.

```js
import { read, ReaderError } from 'peep-reader';   // './node.mjs' in a checkout

try {
  const r = await read('https://example.com', 'What is this domain for?', { signal: AbortSignal.timeout(20000) });
  console.log(r.status, r.text);
} catch (e) {
  if (e instanceof ReaderError) console.error(e.code);   // NO_BUN, NO_PEEP, CANCELLED, USAGE, FAILED
}
```

`WEB_READER_PEEP` or `{ peep }` names the program, `WEB_READER_BUN` or `{ bun }` names Bun. It was tried with Node 22, 24 and 26, not with 18 and 20.

Files on this machine, `--login`, `--list`, `--checkpoint`, `--resume` and the options that write a file belong to the command line alone.

## MCP

[MCP.md](../MCP.md) has the setup, the tools and the statuses.
