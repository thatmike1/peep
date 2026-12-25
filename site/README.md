# The page of peep

A static page. Open `index.html` from a checkout, or serve the folder of the repository. It can't stand alone: all numbers, replies and commands in the examples come from [`../benchmark/results.js`](../benchmark/README.md), and the pages they were recorded on are opened from there. After `bun benchmark/run.js --record` the page shows the new record without an edit.

| | |
| --- | --- |
| `index.html`, `style.css`, `site.js` | The page |
| `cover.js` | Lays what peep printed over the text of a page |
| `wordmark.svg`, `wordmark-dark.svg`, `favicon.svg` | The mark, for light and dark ground, and the icon. Drawn for peep, no font in it |
| `check.mjs` | Checks all of it |

```sh
bun site/check.mjs --files                # links, commands, anchors, the cover against the record
bun site/check.mjs --shots ../peep-shots  # the same, then every case in headless Chrome at five sizes, with pictures
```

Nothing has to be installed for either, and Node 22 or later does as well as Bun. The second needs Chrome or Chromium. Neither uses the network.
