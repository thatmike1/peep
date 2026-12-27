# What leaves your machine, and what stays

## What leaves

| Call | Who hears what |
| --- | --- |
| A read | The site gets the address, the time, your IP address, the languages asked for and the name `web-reader/0.1` in the user agent. Your question isn't sent |
| A page that needs its script | The same site also gets the GET requests that the page's script makes, with the cookies set during that visit |
| `peep search "words"` | DuckDuckGo gets the words, once. **`--private` doesn't change that** |
| `peep search --in ADDRESS "words"` | That site gets one request, without the words. Only `{words}` in the address puts them in |
| `--login FILE` | One site gets the cookies you wrote into that file |
| Installing the npm package, and each call of it with `npx` | npm asks its registry about the package, and gets what is missing: the package and Bun. If you made the package yourself, that is only Bun, the first time. All this is npm, before peep starts, and your address and question aren't sent |
| `--file`, `recall`, `cite`, `history`, `changes --offline`, `--cache only` | Nobody |

There is no telemetry, no update check and no hosted service. **No LLM and no remote model is asked.** Small learned weights that come with peep pick the answer on your machine. A [local reranker](../LICENSES.md#an-experiment-that-is-off) runs only if you set one up yourself, and it runs on your machine too.

**Every read starts without cookies.** While a page is open in Chrome, its site or its script can set some, and they go back to that site until the page is closed. The next read doesn't get them, and none are taken from your own browser.

**Cookies of yours go along only with `--login`**, from a file you name. After a refusal it may ask that address again only if the page asked for a login: a 401 or a login form. After 402, 403, 429, 451 or a bot check it doesn't ask either. [More on logins](web.md#a-page-behind-your-own-login).

**The site sees the whole address.** So give peep addresses you would be happy to share. One with a password, or with a parameter named like a key, a token, a sign-in code or an invitation, is turned down with exit 64 before anything is sent. That goes by known names, so a secret in the path, or in a parameter called `ticket` or `pin`, passes.

**If an agent runs peep, its provider sees what is printed.** That is the agent's doing and not peep's, but it matters for a page from your own network or behind a login.

**An address a site sends peep on to is printed whole or not at all.** With a login, a query, a `#` part, parameters after a `;` or a part of the path that may be a key or a name, or when it is very long, peep prints only the host and says what it left out. Keys are found by how they look, so an unusual one in the path can pass. `--crawl` prints more. It leaves out logins and values with a known name, such as `token`, and keeps the rest.

## What stays

| | Nothing said | `--project NAME` | `--private` |
| --- | --- | --- | --- |
| A copy of the page, reused for 15 minutes. Then it lies unused until a new read replaces it or `--clear` removes it | Yes | Yes, in a place of the project's own | No |
| The words of the page, for later sessions | No | Yes | No |
| The name of a site that needs its script, so that Chrome opens it at once next time | Yes | Yes, in the project's own place | No |
| What `peep search` found, used again for 15 minutes. Then it lies unused until another search or `peep search --clear` removes it | Yes | A search has no project | No |
| That a site refused, and why, for 15 minutes or as long as the site asked | Yes | Yes | **Yes** |

**The last row holds for a private read too.** Otherwise the next call would ask a site again that has just said no. The note holds the reason and no word of the page. It is filed under a hash of the address. After a 429, a 503 or a bot check it also names the site.

**This wait is shared.** A private read or search that is refused holds up your other calls to that address, in every project, and theirs hold up a private one. After a 429 or a bot check that goes for the whole host, and after any refusal by DuckDuckGo for every web search. [How long](web.md#when-a-site-says-no).

**A crawl that stops early keeps your question** and what it has read, so that `--resume` can go on. `--clear` removes that, and so does the next crawl once it is seven days old. A crawl also notes the `robots.txt` rules of a site by its name, and `--clear` leaves that note.

`WEB_READER_PRIVATE=1` makes every read private. A crawl needs copies, so it is turned down then.

**A private search** is `peep search --private`, or any search with `WEB_READER_PRIVATE=1`. It takes no copy that is here, so it asks again each time, and it keeps neither your words nor what it found. The same goes for the page that `--in ADDRESS` reads. Two things are noted: when the last web search was, in an empty file, because the next one waits a moment, and a refusal, as above. If a site refuses `--in` with `{words}` in the address, the hash is of the whole address, words included.

Copies lie in `~/.cache/web-reader`, together with the profile of peep's own Chrome. Projects lie in `~/.local/share/peep`. `WEB_READER_HOME` moves both. New folders and files are readable by you alone, and nothing is encrypted. If that place can't be written to, peep asks no site at all and says so.

Never kept: a read with `--login` or `--file`, an address with something like a key in it, and in a project also a page that the site marks with `no-store`.

### What Chrome hands on

Chrome hands some addresses, such as `mailto:`, to other programs. peep blocks that step when a page leads there. On Linux it has two bars, one inside Chrome and one around it, and both were in place when this was tested with Chrome 155. macOS has only the one inside, and it wasn't tested. This is about that one way out of Chrome, and no promise about every page and program.

### What Chrome leaves

peep never uses your own Chrome profile. Each page gets a fresh, separate session in peep's Chrome, which is thrown away when the page is closed.

- **On Linux**, the settings, crash reports and caches of that Chrome also stay in peep's folder. In a test with an invented page, a `--private` read in Chrome left the page's text, its address and its cookie in no file of peep's folder or of the user's home folder.
- **On macOS** Chrome may write to your own folders as well. That wasn't tested.

**Don't take `--private` as a promise of no traces.** Chrome keeps files of its own that show it ran. The test was one page on one machine, and it didn't look at swap or at what a disk keeps of deleted files.

### Remove it

```sh
peep --clear                 # removes all copies outside spaces, and unfinished crawls. Not projects, refusals or search results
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

Of the last five, only `changes` asks a site. ["What changed since my last visit?" and "Did the rent change since last time?"](reading.md#since-your-last-visit) do the same. A project keeps up to 20 versions of a page and 2,000 pages, and drops a page that nobody read for 180 days. Projects don't see each other. A project never keeps your questions.

`recall` and `cite` say how fresh a passage is: `seen` ends with exit 0, `STALE`, `GONE` and `INCOMPLETE` with exit 3. [How that is decided, with examples](../design-v2/history.md).

**If the history can't be opened**, because the file is damaged or belongs to another user, a page is still read and answered, with a line that nothing was kept. `changes`, `recall` and whatever needs a kept copy, like `--cache only` or `--section`, end with exit 2 and `NO HISTORY`. No site is asked then, and no copy from elsewhere is used.

For one page without a project, `peep URL --changes` keeps two dated snapshots and prints the lines that came and went.

## If you used the first public version

[Revision `a97ff40`](https://github.com/thatmike1/peep/tree/a97ff402ce7d8a3b39412a21d9ab6f08371f31f5) asked for `https://example.com//en/` as `https://example.com/en/` and didn't say so. It did the same when a site redirected to such an address, and for scripts and data that a page in Chrome loaded from one. So an answer could come from the wrong page. Only slashes at the start of the path were affected. `/en//` was sent as it stands.

**Restart a running MCP server first.** Until then it uses the old code. A restart removes no copies.

**`peep --clear` then removes all old copies at once**, with unfinished crawls and the snapshots of `--changes`. It leaves projects, spaces and checkpoint files. If you don't run it, this happens to what is there:

- **An address that begins with `//`** is refused, and no old copy of it is given. The site isn't asked, and nothing is deleted.
- **A page that ended at another address than the one you gave**, by a redirect or in Chrome: the old copy names only the last address, so peep can't tell whether a `//` address was on the way. That goes for every old redirect, also from `http` to `https`. An ordinary read or search asks the site again, once. `--cache only`, an ID and an old `--checkpoint` ask nobody, so they give no answer from it.
- **An unfinished crawl** goes on with `--resume` only if every page in it came from the site itself, or from a copy that is still here and came from that very address. peep refuses it if it
  - read a page or a sitemap at an address that begins with `//`,
  - took a page from a copy that ended at another address, that Chrome made, or that was removed or replaced since,
  - began at a sitemap, unless a good copy of that sitemap is here.

  Then the site isn't asked and the crawl's file stays. `--fresh` and `--clear URL` don't change such a crawl, so begin a new one with `--crawl` or `--map`. The first version can't go on with a crawl of this one.

  Any other old crawl reads `robots.txt` again before anything else, because the first version may have kept the rules of another file. If the rules are the same, or if everything the crawl did fits them, it goes on. Otherwise peep shows nothing of it and asks for nothing more. That happens if the crawl read a page or a sitemap they ask to leave alone, left out an address they allow or has a sitemap that neither they nor another sitemap named, also when the site changed its rules since. Begin a new crawl then. If the rules can't be read, neither the old crawl nor a new one goes on.

  A sitemap that another sitemap named and that wasn't read is no reason to stop. After more than one run the crawl's file can't always tell it from one that earlier rules named. Then peep goes on, counts it as not read and writes `[left out]` for its address. The file notes 50 unread sitemaps at most. If it was full before the crawl had its 10 sitemaps, nobody knows what is missing, so peep goes on only if the crawl had one run and the rules are the same.
- **A page in Chrome that loaded its data from such an address** can't be told from a good one. Its old copy is used for 15 minutes, and with `--cache only` or an ID for as long as it is there. `--fresh`, or `fresh` in MCP, reads the page again. An old `--checkpoint` repeats the answer even after that, so name a new file.
- **An old reply that names where a site led** may name it wrongly: the first version noted `https://example.com/en//x/` as `https://example.com/en/x`. A read, also with `--fresh`, `search --in`, a new crawl and an old `--checkpoint` give the reply without that address, and that page isn't asked for. To see the exact one, wait until the reply is 15 minutes old and read the page again, or name a new `--checkpoint` file after that. An unfinished crawl, `recall` and `history` still show it for as long as they keep the note, so don't rely on it there.
- **A project** keeps the old text as an earlier version, also after `--fresh`, and `recall` can find it. `peep forget URL --project NAME` removes that page with all its versions and leaves the others.
- **The first `--changes`** may list lines of the wrong page as gone.

An answer that you or an agent already took from an old session isn't corrected by any of this. Ask again if it matters.
