# Keep the owner with the fact

On ten pages I set aside, **17 of 40 replies** included the fact, its owner and the required conditions, up from 13. All four gains were searches with newly named columns. Focused answers broke even. Excluding replies with a misleading heading anywhere, the gain was **11 to 12 of 40**. I would wait for independent results before merging.

I compared the reader at `86a74de` on `keep-context` with `1433767`. In a [saved NHL table](https://www.nhl.com/standings/2025-04-17/league), a search for Tampa Bay used to require counting columns. Here are excerpts from the same row.

```text
Before   Tampa Bay Lightning x | … | 29-8-4 | 18-19-4 | …
After    Team: Tampa Bay Lightning x | … | Home: 29-8-4 | Away: 18-19-4 | …
```

## What changed

Search and answers follow heading paths, list introductions, captions, row groups and column names. A discussion can carry author, time and quote markers. The PDF reader uses word positions. Footnotes, proof rules and exceptions can follow the entry they qualify, with source IDs in JSON. A blank price under one label can stay uncertain instead of taking a price from a different list. See [reading](docs/reading.md), [answers](docs/answers.md) and [JSON](docs/code.md).

```sh
bun --no-install peep.js --file benchmark/pages/havrani-komora.html --find student
bun --no-install peep.js --file benchmark/pages/havrani-komora.html 'Kolik stojí vstupné na dlouhý okruh pro studenty?'
```

The original cave search already named both tours and found the proof rule. The focused answer gave the long tour and 430 Kč. Now it also gives the minimum age of 15, advance booking and the need for a valid student card. The benchmark forum answer with names and dates stayed byte-for-byte identical.

## Results

One search or question counts once. Complete means the text contains the required evidence. Wrong counts replies with at least one incompatible heading I could verify. A reply can earn both marks. Sizes include both output streams, paths and warnings.

| Pages and view | Complete | Wrong | Total bytes | Median bytes |
|---|---:|---:|---:|---:|
| Reserved, 20 searches | 4 → 8 | 4 → 4 | 11,064 → 12,209 | 467 → 528.5 |
| Reserved, 20 questions | 9 → 9 | 5 → 5 | 27,102 → 27,147 | 1,193 → 1,193 |
| Reserved, all 40 | 13 → 17 | 9 → 9 | 38,166 → 39,356 | 640 → 689 |
| Development, 40 searches | 7 → 40 | 0 → 0 | 24,313 → 36,776 | 453.5 → 644.5 |
| Development, 40 questions | 24 → 40 | 4 → 0 | 52,681 → 24,344 | 1,170.5 → 515.5 |
| Development, all 80 | 31 → 80 | 4 → 0 | 76,994 → 61,120 | 580.5 → 597 |
| Same pages, 40 reworded questions | 22 → 40 | 4 → 0 | 49,613 → 34,071 | 1,246 → 705.5 |

Both readers found the fact in 38 of 40 reserved replies. The number that also had the owner rose from 17 to 22. No previously complete reply lost that mark. Output grew 3.1%, with 1,145 of the 1,190 extra bytes in searches.

The development pages saw repeated tuning. Replies with the fact rose from 70 to 80, and with its owner from 35 to 80. Total size fell 21%, though search alone grew 51%.

The [text check](context-check/score.js) requires all fact fragments on one line. It ignores case, spacing and most punctuation. It looks for the owner in that hit or the title, plus the heading and two preceding lines for a question. Conditions can appear anywhere in the reply.

A stricter follow-up checks one JSON hit or passage, allowing separate notes via `applies_to`. It scored 12 → 16 of 40 reserved, 29 → 80 of 80 development and 19 → 40 of 40 reworded. Reserved JSON grew from 134,442 to 144,764 bytes. Of the 16 complete replies, 13 had the fact on a match, answer or closest line.

## Where it still fails

I checked conflicts against the saved pages. The wrong counts are lower bounds. I included supporting lines with misleading headings and excluded repeated prices with their own valid labels.

- Both versions put Yellowstone’s rule for visitors on foot under the snowmobile fee (`park-1` question). Two carrier links inherited a cookie notice (`shipping-1` question, `shipping-2` search).
- Two PostgreSQL replies carried a boxed note’s heading into the prose after the box (`numeric-1` search, `numeric-2` question).
- All four IANA replies put HTTP codes under “Available Formats”, the label for a CSV download. I counted that stale heading even when the column name was correct. Excluding these borderline cases leaves five in each version.
- On development pages the original reader twice put exchange rates under a navigation heading and twice put a PDF rental deposit under school groups. Both errors disappeared.

Missing labels also matter. The Czech forum can lose authors and dates. The Royal Mail PDF can lose the parcel type on a continuation row. Toronto’s points gained a column label but still lack the date. A museum’s one-use, 30-day rule and its price can appear in separate replies.

Peep reported certainty on five of 20 reserved questions and ten of 40 development questions. The rest were partial or uncertain. The text check missed one confident forum reply in both versions because the date was in ISO form and the key used a month name. It accepted “up to” elsewhere in a postal answer as a condition. I kept the original marks.

## Reproduce the comparison

I saved 27 rendered pages and three PDFs on 31 December 2026, 13 in Czech and 17 in English. I checked the facts in the browser, including a 611-row table, a W3C example, discussions and script-built pages. The replay tests the captured state. It cannot tell whether a future live visit reaches it.

I split by layout and committed the [20 development](context-check/dev.json) and [ten reserved](context-check/hold.json) keys before changing the reader, in `3d15534`. I ran the original reader on both sets first and saved the reserved replies without displaying them. The [attempt log](context-check/attempts.md) covers 123 development runs and the final three rejected alternatives.

After curation I looked at reserved results **once**, in a paired final review of text and JSON, including checking the flagged headings against the DOM. The only later edit to a reader file reworded a comment. Bun produced identical JavaScript.

The keys include URLs, timestamps, questions, facts, owners, conditions and SHA-256 digests. The dated copies occupy 13 MB. They and the raw replies stay local under `context-check/.local/`. The `verification/` subdirectory holds test summaries. A fresh download can differ. The runner uses local files, default budgets, no model and a fresh run name. I used Bun 1.5.0. The saved runs are `original` and `final`.

```sh
bun --no-install context-check/run.js dev replay
bun --no-install context-check/run.js reword replay
bun --no-install context-check/run.js hold replay
bun --no-install context-check/run.js hold replay --json
bun --no-install context-check/references.js hold replay
```

For another version, put its directory after the run name. For example, to recreate the original reader in this checkout, use an empty directory.

```sh
mkdir -p context-check/.local/base
git archive 1433767 | tar -x -C context-check/.local/base
bun --no-install context-check/run.js dev earlier context-check/.local/base
```

Use `--section` with a cited block ID or read the full copy with `--text` and `--rest`. Across 160 final JSON replies all 1,689 ID references resolved in those full views, counting repeats and 80 links between notes and facts. Five lines from page data or descriptions had no ID. All 30 full copies retained every distinct normalized word that Peep originally printed. This check allows repeated words to change in frequency or order.

## Repository checks

These work without the dated copies.

```sh
PULSE_SINK=agent_silence WEB_READER_NO_MODEL=1 bun test --max-concurrency=1 --timeout 60000 ./test/context*.test.js ./test/v2-extraction-pdf.test.js ./context-check/score.test.js
bun --no-install benchmark/run.js --check
bun --no-install context-check/benchmark.js
```

The focused command passed 225 checks. Across the 154 repository test files, **3,404 passed**. That includes 3,323 in the main batches, 67 browser checks and 14 standalone checks run separately. I excluded four npm checks. With `WEB_READER_ALL_CASES=1` both versions passed the same 614 retrieval cases and failed the same 130 known misses. The simulated stuck-browser test left six idle helpers. I stopped each by PID.

The published benchmark has 12 → 13 full replies, 5 → 4 partial, three misses and three correctly absent. Total bytes fell from 18,778 to 18,739. No scored evidence was lost and no exit changed. The archive passes `--check`.

The exact replay `bun --no-install benchmark/run.js --only peep` exits 1 because three replies intentionally differ. The cave gained the rule (+191 bytes), the rope kept the 24-hour wet-test condition and dropped unrelated rows (−253), and the cancellation passage regained its parent heading (+23). The original record and marks are untouched.
