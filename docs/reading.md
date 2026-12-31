# Read the page itself

Leave out the question and choose one view. `peep` stands for the installed command. In a checkout, `bun peep.js` does the same. Every view takes `--json`. The full list of options is in `peep --help topics`.

## Views

| Option | What it prints |
| --- | --- |
| `--text`, `--markdown` | The main part of the page. Markdown keeps headings, lists, tables, code and link addresses |
| `--rest` | What those two leave out: menus, forms, footers, hidden text |
| `--outline` | Headings with IDs and sizes |
| `--find "words"` | Every place with these words, with its ID and the labels that go with it |
| `--section ID` | What stands around an ID. A question may follow |
| `--links`, `--media` | Links, or pictures and films with their descriptions. Nothing is fetched |
| `--meta`, `--records` | Author, dates and structured data, or table rows as `column: value` |
| `--cards`, `--form`, `--thread` | Repeated boxes, form fields, comments with their authors |
| `--fields`, `--field PATH` | For JSON: all fields, or the values of one |
| `--source`, `--cleaned` | The markup as text. Nothing in it is run |
| `--regions` | What was kept, cut or hidden, with word counts |

A search can span two paragraphs of the same text. It stops at another list item, speaker or quotation. Where the page supplies them, a hit shows its enclosing headings, table caption and columns, group or list label, PDF page or the speaker and date. A `>` before a quotation marks words quoted in a comment. An indented `↳` gives a supporting line such as a footnote, with its own ID. A supporting line shared by several hits can appear just once. Two adjacent boxes with the same sequence of labels and prices can supply fields too. Searching a product name shows its prices. Searching one price keeps its own label. For a very wide row, `…` separates fields with omitted columns. In JSON, `text` remains the literal excerpt, and `partial_fields` marks a shortened row with one-based column numbers. A long cell can have its own excerpt marked `partial`. A closed filter in a column heading has its options in `--rest`. Use `--section ID` to check a match against its surroundings.

When the search hits a footnote or a labelled eligibility rule, `↳ for` can show the row or passage it belongs to. Peep leaves that pointer out if several entries share the note. With a marker on one of several prices it can show just that price and its row label.

When one header cell spans several values, the search can show the run in brackets under one name. In a simple table, explicit HTML `headers` links can identify a missing or reordered column. The values stay in source order. Ambiguous links leave the grid unchanged.

**An option that peep doesn't know, alone after the address, is a question.** A page may well be about `--dry-run`, so peep looks for it there, and says so beside the reply: on standard error, or in `notes` with `--json`. If you mean the text, `peep URL -- --dry-run` asks without that note. A close misspelling of a real option is turned down with exit 64.

Exit 0 means that the view is whole, not that you have seen the whole page. The last line of `--text` counts what was left out: text hidden on the page, and text outside the main part such as menus and footers. `--rest` prints both.

`--limit N` stops after N characters with exit 3, and the last line gives the `--from` that goes on. Views stop by themselves at 6,000 characters (`--find`), 12,000 (lists and data) or 20,000 (markup).

**Hidden text.** Text that a tag or the page's own `<style>` hides is left out of `--text` and printed by `--rest` with the reason. It can hold a price or a condition, such as the answer under a closed question, so look there when the last line counts hidden passages. An answer that rests on it ends with exit 3. Separate stylesheets aren't loaded, so what only they hide counts as ordinary text. `--why` says when there was one.

## Part of a page

```sh
peep URL --keep "#fees" "How much is a canoe?"
peep URL --keep main --remove ".ad, aside" --text
```

Both take CSS selectors, on HTML pages. When nothing matches `--keep`, nothing is read and you get exit 1. Headings above the part you keep are left out, so check what a price belongs to.

An address with a `#place` is answered from that place first. An answer from elsewhere on the page ends with exit 3 and says so.

## Links

```sh
peep URL --links
peep URL --follow k3f9z:L5 "What does it cost?"
```

`--follow` opens a link by its ID and stays within the site. A link marked `[other site]` is only read when you give its address yourself. Links that say they change something, like "Place order" or `/logout`, aren't opened, exit 64. That goes by known words, so look at a link before you follow it.

`--feed` reads the feed that a page names in its markup. If there are several, it lists them, and `--feed=2` or `--feed=news` picks one. `--api=wordpress` reads one WordPress post from the site's own data, with its exact dates.

## Rows, cards, forms, comments

```sh
peep URL --records
peep URL --cards
peep URL --rows ".card" --col "name=h3" --col "price=.price" --col "page=a@href"
peep URL --form
peep URL --thread
peep URL --cards --as csv --out cards.csv
```

These go by tags, not by meaning. Check the first rows against the page. An empty cell is `(empty)` and moves nothing. `--form` never prints what is typed in, hidden fields or where the form goes. Import CSV cells as text: the page wrote them, and one that begins with `=` would run as a formula.

When there is a heading above the discussion, `--thread` shows it again on a continuation. A timestamp supplied by the page can distinguish two replies on the same day.

Each page of `--records` starts with its heading path, caption and group where available. Rows keep their column names. A list introduced by a short label can keep that name too. The indented `↳` lines are supporting notes, printed once in a group. In JSON, `context` belongs to the individual record and each note has its own source ID. CSV keeps the original fields.

This is what the table in [examples/fees.html](../examples/fees.html) gives. It is an excerpt, without the first lines, which name the page, the full path of the file and the time:

```
$ peep --file examples/fees.html --records
# Boats
2twef:9  Boat: Canoe | One hour: 8 | One day: 30
2twef:10  Boat: Rowing boat | One hour: 10 | One day: 38
```

## JSON

An address, a file or standard input can hold JSON, or one JSON value a line. [examples/plans.json](../examples/plans.json) holds four plans. This is an excerpt too, without the same first lines:

```
$ peep --file examples/plans.json --field "plans[].price"
plans[0].price: 7.50
plans[1].price: null
plans[2].price: ""
[left out in 1 of 4 places: plans[3].price]
```

Values print as they stand, so `7.50` stays `7.50`, and null, an empty text and a missing field stay apart. `--fields` lists the paths. With `--json`, a number that would be rounded has its digits in `raw`. For JSON inside an HTML page, use `--meta`.

## A file on this machine

```sh
peep --file page.html "What does it cost?"
curl -s https://example.com/data.json | peep --file - --fields
```

Nothing is fetched, no script is run and nothing is kept. Files can have up to 25 MB. Only the command line reads files, not the imports and not the MCP server. The printed view has the full path of the file in its second line, so take it out before you share it.

## Compare several pages

```sh
peep https://a.example/x https://b.example/y "What does it cost?"
peep --list pages.txt "What does it cost?" --stream
```

Up to 10 addresses in the call, up to 50 in a list, one a line. Each page is judged by itself, under a line with its own exit code. **peep doesn't compare the answers for you.** Read them side by side, and check that both speak of the same thing, period and currency.

| Exit of the whole call | Meaning |
| --- | --- |
| 0 | Every page answered |
| 1 | Every page was read, and none answered |
| 2 | No page could be read |
| 3 | Any mix. Look at the code of each page |

One page of a site is asked at a time, and four sites at once. When a site asks to slow down, its other pages in the call are left out. `--checkpoint FILE` lets a long list go on after an interruption without asking for a page twice.

## What changed

```sh
peep URL --changes                      # against the last time you asked this
peep changes URL --project camp         # against what a project has kept
```

Both ask the site now. The first `--changes` has nothing to compare yet and ends with exit 3. Menus, forms and hidden text aren't compared, and a page that came only in part is never taken for a change. The second one also tells counters and moved lines from news. [Examples](../design-v2/history.md#examples).

**`--changes` only knows its own snapshots.** A normal read leaves a copy too, but any other call may have made or replaced it, it may have been read with other options, and nobody asked to keep it for comparing. So `--changes` doesn't take it for your last visit. In a project every whole read counts, and `changes` compares with those.

### Since your last visit

In a project you can ask it in plain words, about the whole page or about one thing on it. It does what `changes` does, and asks the site once:

```sh
peep URL "What changed since my last visit?" --project camp
peep URL "Did the refund period change since last time?" --project camp
```

| When | You get |
| --- | --- |
| Something changed since the last whole read | The lines that went and came, exit 0 |
| Nothing did | A line that begins with `[no change`, exit 0. **What stands under it is an older change.** With `--json`, `changed_since_last_read` is `false` |
| The project never read this page | Nothing to compare with, exit 3. From now on there is |
| With `--cache only` | What the last read had found new, exit 3. The site isn't asked, so nobody knows what came after |
| Without a project, or with `--private` | Exit 1, and how to begin. No project is made for you |

With a project it takes one address, and `--max`, `--more`, `--fresh`, `--json`, `--timeout`, `--lang` and the browser options. Several addresses, or an option such as `--section`, `--follow`, `--keep`, `--feed`, `--why` or `--as`, end with exit 64, and no site is asked.

When you ask about one thing, everything that changed is still shown, in this order:

| What peep finds | You get |
| --- | --- |
| A change that has all your words | That change first, old line and new line, then the others. Exit 0 |
| No change with any of your words, and a line with them that stayed the same | That line under `[the same in both reads`, then the changes. Exit 0 |
| Anything less clear | `UNCERTAIN` with the reason, the closest lines and all changes. Exit 3 |

**peep compares words, not meaning.** It knows common synonyms, and that a price is an amount and a period is so many days. When the page says it in another way, look through the other changes. With `--json`, `about.changed` is `true`, `false`, or `null` when it can't be told.

It works in English and Czech, with words like "since last time", "since my last visit", "same as the last time I checked" or "od minula". These are questions about the page, and the page answers them: why, who or when something changed, a visit to somewhere else, a day ("since Monday"), two versions, or a second question in the same call. For a day use `changes URL --project camp --since 2026-12-24`.

Without the last time in it, a question gets what the page says. If that comes from the copy of the last 15 minutes, the line of the project says so.

## One site

When you know the site but not the page:

```sh
peep --map https://docs.example.com/
peep --crawl https://docs.example.com/auth/ "How long is a token valid?" --include "/auth/" --pages 10
```

`--map` lists addresses, from links and sitemaps. `--crawl` reads one page after another, a second apart, and prints each as it is done. It keeps to `robots.txt` and to one scheme, host and port, runs no script, and ends when the site refuses.

**Stay with it, and don't let it run unattended.** Links that say they change something are left out and counted, but an address such as `/x7?u=1` says nothing about itself, and a site can act on it.

Exit 0 with a question means that at least one page answers, not that all were read. If pages give different answers, you get exit 3 and a line that names both. Different advice in other words can still pass without one. Ctrl-C stops in order, and `--resume ID` goes on.

## Save it

```sh
peep URL "question" --out answer.txt
peep URL --markdown --out page.md
peep URL --screenshot top.png            # also --full-page and --pdf, with Chrome
```

These make one new file that only you can read, and never replace one. After exit 1 or 2 there is no file. Screenshots lack web fonts, and pictures too unless you add `--pictures`.
