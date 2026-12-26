# The page of peep

A static page. Open `index.html` from a checkout, or serve the folder of the repository. It can't stand alone: all numbers, replies and commands in the examples come from [`../benchmark/results.js`](../benchmark/README.md), and the pages they were recorded on are opened from there. After `bun benchmark/run.js --record` the page shows the new record without an edit.

The sessions of the study come from `replays.js`. That file is made from [`../study/replays.json`](../study/replays.json) and `../study/counts.json`, because a page opened from a folder can't read a JSON file. It has what the page shows, says nothing twice, and leaves the digests out. When one of the two changes:

```sh
bun site/replays.mjs          # makes site/replays.js again
bun site/replays.mjs --check  # changes nothing, and compares every field with the study
```

| | |
| --- | --- |
| `index.html`, `style.css`, `site.js` | The page |
| `cover.js` | Lays what peep printed over the text of a page |
| `study.js` | The numbers of the study, the guess, and all 16 sessions to read |
| `replays.js`, `replays.mjs` | The sessions as data, and the script that makes and compares them |
| `wordmark.svg`, `wordmark-dark.svg`, `favicon.svg` | The mark, for light and dark ground, and the icon. Drawn for peep, no font in it |
| `check.mjs`, `check-study.mjs` | Check all of it |

```sh
bun site/check.mjs --files                # links, commands, anchors, the cover against the record, the sessions against the study
bun site/check.mjs --shots ../peep-shots  # the same, then every case in headless Chrome at seven sizes, with pictures,
                                          # and every command that the page shows for a checkout, run for real
bun site/check.mjs --only phone,run       # only some of it
```

Nothing has to be installed for any of them, and Node 22 or later does as well as Bun, except for the commands, which are run with Bun. The part `study` opens each of the 128 answers and compares what stands there with `study/replays.json`, letter for letter. The sizes need Chrome or Chromium. The network isn't used, only pages served from this folder to this computer.

The label before a reply says two things that must stay apart. The first is the estimate that the reader gave with its exit code. The second comes from the answer key in `benchmark/`, which no reader sees. Neither is part of what a command prints.

In the sessions, whatever an agent, a tool or a page wrote goes in as text: no link, no picture, no button to copy it, and no page is opened. `[words removed]` and `[lines skipped]` stand for the two marks of the study, `[removed by hand]` and `[...]`.
