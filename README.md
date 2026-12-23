# web reader

One call takes an address and a question and returns the passage on that page that answers it, or one line saying it isn't there.

```bash
bun read.js https://docs.python.org/3/library/argparse.html "What does parse_intermixed_args not support?"
```

- `--more` returns more of the page around the answer, from the saved copy
- `--fresh` ignores the saved copy (copies are kept for 15 minutes)
- `--stop` closes the headless Chrome, which otherwise closes itself after 10 idle minutes
- exit code: 0 answer, 1 not on the page, 2 the site refused or could not be reached

First time on a machine: `bun src/setup.js` downloads the word table (512 MB, packed to 143 MB in `~/.cache/web-reader/`). Without it the reader still works, matching words only, not meanings.

## How it works

1. `src/get.js`: saved copy, then a plain request, then a visit with the installed Chrome (headless, muted, own profile) when the plain copy is refused or empty. It remembers which sites needed Chrome. No disguise: it names itself `web-reader` in plain requests and stays `HeadlessChrome` in the browser.
2. `src/page.js`: turns the page into blocks that know their section, and reads data the page carries in its scripts.
3. `src/rank.js`: scores blocks by the question's words, words close in meaning (also between Czech and English), numbers beside the thing asked about, and negation. No model calls.
4. `src/answer.js`: cuts out the best passage, at most two more when they add something, and names any part of the question the text doesn't cover.

## What it uses

- [Bun](https://bun.sh) (MIT) and no npm packages
- [potion-multilingual-128M](https://huggingface.co/minishlab/potion-multilingual-128M) word vectors (MIT)
- already installed programs, called as programs: `pdftotext` from Poppler (GPL), Google Chrome, `iconv`
