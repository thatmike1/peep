# The page of peep

A static page. Open `index.html` from a checkout, or serve the folder of the repository. It can't stand alone: all numbers, replies and commands in the examples come from [`../benchmark/results.js`](../benchmark/README.md), and the pages they were recorded on are opened from there. After `bun benchmark/run.js --record` the examples show the new record without an edit.

**The first screen says what peep is, how to get it, and shows one page it was asked about.** It has fewer than 150 words of ours, and `check.mjs` counts them. It stands in `index.html` as it is, so it needs no script and waits for none. After the name it says what a reader can cite and what stays on their machine, and its last line leads to a miss and to the comparison. Its example is the case `pack-variant` of the record: lit is what peep printed, and every other line of the page is a bar as long as its words, until the cover is lifted. After a new record `--files` says whether that still holds.

**Everything else is in five parts below it, closed until somebody wants them:** installs, exit codes, examples, studies, credit. Each is a `<details>` with its address on what lies inside, so a browser opens it for `#study` by itself, and `site.js` does it for the address of a case or an answer. They are filled as soon as the page has loaded, not when they are opened. Only the framed page of an example is asked for when its part opens, and its text lies there before that.

**It has to work without JavaScript too.** The first screen and all five parts are there, and so are two cases in full: the one of the first screen, and a miss. They stand in `index.html` (`#both-complete`, `#a-miss`) and are hidden while the list of all cases works. `--files` holds them against the record as well. The miss is a Czech page, so its question stands there in English too, and `site.js` takes the English one from there. When peep gets that one right in a new record, another case that ended with exit 0 and lacks something has to take its place: in `index.html`, once in `site.js` and once in `check.mjs`.

**The part `#study` has two studies, and they stay apart.** The new comparison comes first. It stands in `index.html` as it is, needs no script, and has few numbers: the rest is in [its report](../study-3/README.md). That calls the two versions of peep new and released. Here each version is identified by the Git revision used in the study. `--files` compares every number and both versions with `../study-3/totals.json`. Below it, from `#earlier` on, is the study with peep 0.2.0. It is historical and says so before its first number. When a newer comparison comes, it takes the first place.

The sessions of the earlier study come from `replays.js`. That file is made from [`../study/replays.json`](../study/replays.json) and `../study/counts.json`, because a page opened from a folder can't read a JSON file. It has what the page shows, says nothing twice, and leaves the digests out. When one of the two changes:

```sh
bun site/replays.mjs          # makes site/replays.js again
bun site/replays.mjs --check  # changes nothing, and compares every field with the study
```

| | |
| --- | --- |
| `index.html`, `style.css`, `site.js` | The page. The first half of `site.js` is for the first screen and runs before the records are there |
| `cover.js` | Lays what peep printed over the text of a page |
| `study.js` | The numbers of the earlier study, the guess, and all 16 sessions to read |
| `replays.js`, `replays.mjs` | The sessions as data, and the script that makes and compares them |
| `wordmark.svg`, `wordmark-dark.svg`, `favicon.svg` | The mark, for light and dark ground, and the icon with its two eyes. Drawn as curves, no font in it |
| `check.mjs`, `check-study.mjs`, `check-motion.mjs` | Check all of it |

```sh
bun site/check.mjs --files                # links, commands, anchors, the cover against the record, both studies against their data
bun site/check.mjs --shots ../peep-shots  # the same, then every case in headless Chrome at seven sizes, with pictures,
                                          # every way into a closed part, the page without a script, and every command
                                          # that the page shows for a checkout, run for real
bun site/check.mjs --only phone,run       # only some of it
```

Nothing has to be installed for any of them, and Node 22 or later does as well as Bun, except for the commands, which are run with Bun. A white box with `data-all` is a whole reply, so a “…” in it was printed by peep. In any other box it is our own cut, and the box needs one. The part `study` opens each of the 128 answers and compares what stands there with `study/replays.json`, letter for letter. The sizes need Chrome or Chromium. The network isn't used, only pages served from this folder to this computer.

The wordmark is one path and two circles, in one colour. The page has the same path inline, so a change in `wordmark.svg` belongs in `wordmark-dark.svg` and `index.html` too, and `--files` compares them. The circles are the pupils. They touch the line on purpose, up and to the right, and `site.js` moves both by the same amount and never out of their eyes. The slab over a page is the same idea: it is open where peep printed something.

The label before a reply says two things that must stay apart. The first is the estimate that the reader gave with its exit code. The second comes from the answer key in `benchmark/`, which no reader sees. Neither is part of what a command prints.

Steps that are copied together are one chain, with `&&` at the end of every line but the last. When the clone fails, because there is a folder `peep` already, nothing else may start in the folder of whoever pasted it. The part `odd` copies every such block with its button and lets each step fail once.

What moves says one thing: peep looks, and the page is open where the answer is. The eyes find the evidence once after the page has come. The cover comes off from below, the lines can be read as its edge passes them, and the eyes go down the page with it. They blink when it goes back, and open on the answer. In the examples the evidence is marked along the line, and one eye winks for a copied command. Nothing else moves by itself, the words of a part are there with the click, and another click turns everything round from where it is. With reduced motion all of it is there at once and the eyes rest. The parts `motion` (mouse) and `touch` watch this frame by frame.

In the sessions, whatever an agent, a tool or a page wrote goes in as text: no link, no picture, no button to copy it, and no page is opened. `[words removed]` and `[lines skipped]` stand for the two marks of the study, `[removed by hand]` and `[...]`.
