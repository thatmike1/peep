# Peep next to a whole-page reader

23 questions on 22 pages. For each one you get the complete reply of Peep and the complete reply of [Defuddle](https://github.com/kepano/defuddle), and a line that says if the words needed for the answer are in it. **[See the results](RESULTS.md)**, the misses included.

The two do different jobs. Defuddle takes the main part out of a page and prints all of it. Peep gets a question and prints a few passages. So the thing to look at is what you gain and what you risk by reading less: a smaller reply is worth nothing if the exception to the fee isn't in it.

Every page was written for this benchmark. The places, people, shops, programs, prices and figures are invented.

**This is a demonstration that you can repeat, not a blind test of quality.** The makers of Peep wrote the pages and questions, and fixed them before either reader was run on them. After the first run they were there to be seen while Peep was developed further. So take the results as examples of how the two behave, not as an estimate of how Peep does on pages it hasn't met.

## Run it yourself

You need this repository and [Bun](https://bun.sh/docs/installation). All commands start in the folder of the repository. This is what each of them needs:

| Command | Bun | Node.js | Defuddle |
| --- | --- | --- | --- |
| `bun benchmark/run.js --only peep` | yes | no | no |
| `bun benchmark/run.js --check` and `--list` | yes | no | no |
| `bun test ./benchmark` | yes | yes | no |
| `bun benchmark/run.js`, `--only defuddle` and `--record` | yes | yes | yes |

Peep alone, with nothing but Bun:

```sh
bun benchmark/run.js --only peep
```

For both, you also need Node.js 18 or later, which is what the packages ask for, and npm. Defuddle's recorded replies came out the same with Node.js 22, 24 and 26. This puts Defuddle into a folder next to the repository, where the runner looks for it:

```sh
npm install --prefix ../peep-benchmark-tools --ignore-scripts --before 2026-12-26 defuddle@0.19.13 linkedom@0.18.15 turndown@7.2.5 temml@0.13.5
bun benchmark/run.js
```

Nothing is installed globally. `--ignore-scripts` runs no code from the packages during the installation, and none of them needs it. `--before` keeps the packages that these four depend on at the versions of that day, so that a later release can't change a reply.

If you have that version somewhere else, name it with `--defuddle PATH` or in `DEFUDDLE`. The one in your `PATH` works too.

One case, with both replies in full:

```sh
bun benchmark/run.js ferry-bicycle
```

`bun benchmark/run.js --list` shows all the cases. After the installation, nothing here needs a network: both readers open the same file from `pages/`.

## Check it byte for byte

`run.js` compares every reply with the recorded one, and the exit code too. It ends with exit 0 if all are the same. If something differs, it shows the first line that does and ends with exit 1. Exit 2 means that a reader couldn't be run.

You don't have to trust the runner. The recorded replies are plain files:

```sh
bun peep.js --file benchmark/pages/northgate-pool.html "Is Northgate Pool open on Sundays?" | cmp - benchmark/outputs/pool-sunday/peep.txt
../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/northgate-pool.html --markdown | cmp - benchmark/outputs/pool-sunday/defuddle.txt
```

If `cmp` prints nothing, they are the same.

```sh
bun benchmark/run.js --check
bun test ./benchmark
```

The first runs no reader. It works out all the marks and totals again from the recorded replies. The second also damages copies of the record in different ways and makes sure that this gets noticed. It needs Node.js, because one test checks what the runner says about a wrong version of Defuddle. Without Node.js, that one test fails and says so. Defuddle itself isn't needed for it.

The strongest check is a fresh copy of the repository, a fresh installation as above, and then `bun benchmark/run.js`: it runs both readers on all 23 cases and compares all 46 replies.

## The rule

The pages, the questions, the evidence and the rule were fixed first, and only then was either reader run on them. [`lock.json`](lock.json) has their checksums, and the runner refuses to work with changed ones.

1. **Evidence** is the page's own words that you need to answer the question, exceptions included. [`cases.json`](cases.json) lists them for each case.
2. The words have to be in the reply. Case, line breaks and marks of Markdown don't matter. The cells of a table row must be on one line. Where it matters who said something, or which section or version it is from, the right name has to be the last one before the words. If only the name is missing, the results say so.
3. **full** means all of it is there, **part** some, **none** nothing.
4. **absent** marks a question about a fact that the page doesn't have. Nobody gets a mark for these. Look at what Peep claims, and at what you would have to read otherwise.
5. **What a reader claims is a separate matter.** Peep's exit code says sure (0), unsure (3) or not found (1). It can be sure and miss an exception, and it can be unsure and have everything. Defuddle doesn't get the question and claims nothing. That isn't a fault.
6. **Bytes** are everything a reader printed, notes and warnings included. A smaller reply counts as a benefit only where both are full.

The same function, [`score.js`](score.js), reads both replies and doesn't know whose they are. If a question turns out to be faulty, it goes into [`faulty.json`](faulty.json) as `"case": { "why": "...", "evidence": "..." }`. It stays in the tables and counts for neither.

## What it doesn't show

- **It is a small set, and the makers of Peep wrote it.** The pages are short to medium, clean and without scripts. Use it to look at how the two differ. Don't use it for percentages about the web.
- **It is not a test of agents.** Evidence in a reply doesn't mean that a model answers correctly, and a second call to Peep may bring the evidence that is missing. Neither was measured.
- **Bytes aren't tokens,** and they aren't money.
- **Peep is asked once, with its defaults.** Defuddle too. Better questions or other options may give other replies.
- **Fetching isn't tested,** and neither are logins, refusals or pages that build themselves in a browser.
- **The rule is strict about words.** It doesn't notice that a reply says the right thing in a confusing place, or that a long reply is hard to search.
- Defuddle is one popular whole-page reader. This says nothing about others.

## Files

| | |
| --- | --- |
| `RESULTS.md` | The results as a table, with links to the replies |
| `pages/`, `cases.json` | The pages, the questions and the evidence |
| `outputs/` | Every reply as it came. Standard error is in a file of its own if there was any |
| `results.js` | All of it in one file for a web page, as `globalThis.PEEP_BENCHMARK` |
| `run.js`, `score.js` | The runner and the rule |

After a change to Peep, `bun benchmark/run.js --record` runs everything and writes the results again. Read the difference before you commit it. The cases stay as they are.
