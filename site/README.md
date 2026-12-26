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
| `wordmark.svg`, `wordmark-dark.svg`, `favicon.svg` | The mark, for light and dark ground, and the icon with its two eyes. Drawn as curves, no font in it |
| `check.mjs`, `check-study.mjs`, `check-motion.mjs` | Check all of it |

```sh
bun site/check.mjs --files                # links, commands, anchors, the cover against the record, the sessions against the study
bun site/check.mjs --shots ../peep-shots  # the same, then every case in headless Chrome at seven sizes, with pictures,
                                          # and every command that the page shows for a checkout, run for real
bun site/check.mjs --only phone,run       # only some of it
```

Nothing has to be installed for any of them, and Node 22 or later does as well as Bun, except for the commands, which are run with Bun. The part `study` opens each of the 128 answers and compares what stands there with `study/replays.json`, letter for letter. The sizes need Chrome or Chromium. The network isn't used, only pages served from this folder to this computer.

The wordmark is one path and two circles, in one colour. The page has the same path inline, so a change in `wordmark.svg` belongs in `wordmark-dark.svg` and `index.html` too, and `--files` compares them. The circles are the pupils. They touch the line on purpose, up and to the right, and `site.js` moves both by the same amount and never out of their eyes. The slab over a page is the same idea: it is open where peep printed something.

The label before a reply says two things that must stay apart. The first is the estimate that the reader gave with its exit code. The second comes from the answer key in `benchmark/`, which no reader sees. Neither is part of what a command prints.

What moves says one thing: peep looks, and the slab opens where the answer is. The eyes find the evidence once after the page has come. For another question they blink while the slab closes, and open on the new reply, then on what it left out. The evidence is marked along the line, the cover comes off from below, and one eye winks for a copied command. Nothing else moves by itself, the words of a reply are there with the click, and another click turns everything round from where it is. With reduced motion all of it is there at once and the eyes rest. The parts `motion` (mouse) and `touch` watch this frame by frame.

In the sessions, whatever an agent, a tool or a page wrote goes in as text: no link, no picture, no button to copy it, and no page is opened. `[words removed]` and `[lines skipped]` stand for the two marks of the study, `[removed by hand]` and `[...]`.
