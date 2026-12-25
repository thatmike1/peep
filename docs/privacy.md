# What leaves your machine, and what stays

## What leaves

| Call | Who hears what |
| --- | --- |
| A read | The site gets the address, the time and the name `web-reader/0.1` in the user agent. Your question isn't sent |
| A page that needs its script | The same site also gets the GET requests that the page's script makes |
| `peep search "words"` | DuckDuckGo gets the words, once |
| `peep search --in ADDRESS "words"` | That site gets one request, without the words. Only `{words}` in the address puts them in |
| `--login FILE` | One site gets the cookies you wrote into that file |
| `--file`, `recall`, `cite`, `history`, `changes --offline`, `--cache only` | Nobody |

There is no telemetry, no update check and no hosted service. Nothing goes to a model.

**The site sees the whole address.** So give peep addresses you would be happy to share. One with a password, or with a parameter named like a key, a token, a sign-in code or an invitation, is turned down with exit 64 before anything is sent. That goes by known names, so a secret in the path, or in a parameter called `ticket` or `pin`, passes.

**If an agent runs peep, its provider sees what is printed.** That is the agent's doing and not peep's, but it matters for a page from your own network or behind a login.

## What stays

| | Nothing said | `--project NAME` | `--private` |
| --- | --- | --- | --- |
| A copy of the page, reused for 15 minutes. Then it lies unused until a new read replaces it or `--clear` removes it | Yes | Yes, in a place of the project's own | No |
| The words of the page, for later sessions | No | Yes | No |
| That a site refused, and why, for 15 minutes or as long as the site asked | Yes | Yes | **Yes** |

**The last row holds for a private read too.** Otherwise the next call would ask a site again that has just said no. The note holds the reason and no word of the page. It is filed under a hash of the address. After a 429, a 503 or a bot check it also names the site.

`WEB_READER_PRIVATE=1` makes every read private. A crawl needs copies, so it is turned down then.

Copies lie in `~/.cache/web-reader`, together with the empty profile of peep's own browser. Projects lie in `~/.local/share/peep`. `WEB_READER_HOME` moves both. New folders and files are readable by you alone, and nothing is encrypted. If that place can't be written to, peep asks no site at all and says so.

Never kept: a read with `--login` or `--file`, an address with something like a key in it, and in a project also a page that the site marks with `no-store`.

```sh
peep --clear                 # removes all copies outside spaces. Not projects, and not refusals
peep --clear URL             # of one page
peep URL "question" --cache no       # reads no copy and keeps none
peep URL "question" --fresh          # asks again and replaces the copy
```

## Projects

A project keeps what was read in it, so that a later session can find and cite it. Nothing goes into one unless a call names it, or `WEB_READER_PROJECT` does for a whole session.

```sh
peep URL "question" --project camp   # reads, and keeps the page's words
peep recall "words" --project camp   # finds them again
peep cite ID --project camp          # one passage, with source, time and version
peep history --project camp          # which pages, which versions
peep changes URL --project camp      # asks the site now, and shows what is new
peep forget URL --project camp       # removes a page. --all removes the project
```

Of the last five, only `changes` asks a site. ["What changed since my last visit?" and "Did the rent change since last time?"](reading.md#since-your-last-visit) do the same. A project keeps up to 20 versions of a page and 2,000 pages, and drops a page that nobody read for 180 days. Projects don't see each other. Questions are never kept.

`recall` and `cite` say how fresh a passage is: `seen` ends with exit 0, `STALE`, `GONE` and `INCOMPLETE` with exit 3. [How that is decided, with examples](../design-v2/history.md).

**If the history can't be opened**, because the file is damaged or belongs to another user, a page is still read and answered, with a line that nothing was kept. `changes`, `recall` and whatever needs a kept copy, like `--cache only` or `--section`, end with exit 2 and `NO HISTORY`. No site is asked then, and no copy from elsewhere is used.

For one page without a project, `peep URL --changes` keeps two dated snapshots and prints the lines that came and went.
