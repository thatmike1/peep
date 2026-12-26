# Get the page

What happens between an address and the text, and what to do when it doesn't come.

## How a page is fetched

peep asks the server with one GET, over HTTPS if you leave out the scheme. It stays within the site: a redirect inside it is followed, one to another site ends with exit 2. **The address it leads to is printed exactly or not at all.** Exactly means to the last slash, and in quotes where a shell needs them. An MCP client gets it without those quotes. In `--json` and in code they are still around it, so take them off there. With a query, a `#` part, a login, parameters after a `;`, a part of the path that may be a key or a name, or when it is very long, you get only the host and what was left out. Look up the exact one separately then, for example in the `Location` header. Letters that a site puts there as raw bytes are read as UTF-8. When they aren't that, nobody can be sure which address is meant, so peep doesn't follow it, even within the site, and names no address. Either way, give it in a call of its own only if you trust it. An address whose path begins with two slashes isn't asked for at all. The `fetch` of Bun 1.5.0 would make one slash of them, and that may be another page, so you get exit 2 and this reason. The same goes for what a page in Chrome loads for itself from such an address. When a script or data stays away for that reason, the reply says that something may be missing and names the path without its query. A screenshot or PDF also ends with exit 3 when a stylesheet of the site didn't come, and names it, unless the site has no such file. The text of a page is the same with or without its stylesheets. The version measured in the study shortened such an address without saying so: it left out a slash at the end and what follows a `?` or `#`, and joined repeated slashes in the path.

A copy is reused for 15 minutes. `--fresh` asks again. The plain request may take 10 seconds, and `--timeout SECONDS` sets one limit for the whole call, 300 at most.

**The site** is the registered domain with its subdomains, by a bundled copy of the [Public Suffix List](https://publicsuffix.org/list/). It can't tell apart two accounts on one host. A public name that leads to a private address is refused. An address on your own network that you type yourself is read, and [the MCP server](../MCP.md#options) needs `--allow-local` for that.

## Pages that are built by a script

When a page comes back empty without its script, or has a frame of its own site and doesn't fully answer, peep opens it in the Chrome or Chromium of your machine: headless, with its sandbox, without your profile.

Every page starts without cookies. What the site or its script sets while the page is open goes back to that site, as in any browser, since some pages load their text only then. It ends with that page, and no later read has it.

| Option | What it does |
| --- | --- |
| `--browser never` | Only what the server sends |
| `--browser always` | The page as a visitor sees it |
| `--wait "SELECTOR"` | Until that element is there. Name one that comes with the answer |
| `--wait ready`, `--wait 3s` | Until nothing loads any more, or that long |
| `--scroll N` | Down N screens first, for lists that load on the way |
| `--lang cs,en` | The languages to ask for |

**If you expect an answer and get "not found", try `--browser always` once.** A page with a little text of its own doesn't look empty, so peep may not have opened Chrome by itself. For a long list, try `--scroll 20`.

**What comes late is waited for, up to 3 seconds.** That is when the page, or a frame of its site, has set a timer. A sandboxed frame counts too. What is set for later ends a miss with exit 3 instead of "not found". So does a frame that doesn't answer, or a Chrome that is closed before peep has the whole page. `--wait 10s` waits longer.

**A short page that names another site is still read.** That may be a tracker, or the place its text comes from, and peep can't tell. You get the text that is there, and a miss ends with exit 3. Without any text of its own the page ends with exit 2.

**The step from a page to another program is blocked.** When a script, a frame or a redirect leads to an address that isn't of the web, such as `mailto:`, peep calls it off inside Chrome. On Linux, Chrome also gets no session bus and no working `xdg-open`. Both were in place in the tests, with Chrome 155 on Linux. macOS has only the first, untested. If the script that starts Chrome on your system undoes the second, peep doesn't use this Chrome and says "it could not be kept from opening other programs". `WEB_READER_CHROME` can name another one.

What stays out, and is told:

- **Pages that load their text by POST or over a socket**, such as many GraphQL apps, live chats and dashboards. peep sends neither, and no option changes that. You get exit 2 or 3 and the reason, never "not found".
- **Frames of other sites.** They are named, but without what follows a `?` or `#`. Look up the exact address in the page's source, and read it only if you trust it.
- **Frames that carry their text in their own address**, as in `src="data:text/html,…"`. No browser is opened for them. When Chrome has the page open anyway, as with `--browser always`, their text is read.
- **Closed shadow roots**, and text that needs a click.
- **Pictures, films and web fonts** aren't loaded.

On Linux this Chrome also has folders of its own for settings and caches, next to its profile. So it leaves nothing in yours, and it ignores what you may have set in `chrome-flags.conf`. Your fonts still work. On macOS this is not done, and what Chrome leaves there was not checked.

The browser closes itself after ten idle minutes, `peep --stop` closes it now. It doesn't run as root, as in many containers. Use an ordinary user there. If the system gives it no sandbox, it isn't started.

## Addresses that do something

**A site can act on a plain GET, and nobody can tell that from outside.** `/x7?u=1` may unsubscribe somebody. So give peep addresses that are meant for reading, and look at a link from a page before you open it. `--links` prints its whole address. Leave alone what confirms, orders, cancels, unsubscribes or signs in.

An address that says so by itself, like `/item/12/delete`, isn't asked for, exit 2. A followed link of that kind is exit 64. No option turns that off. [What is and isn't caught](../design-v2/safety.md).

## When a site says no

A refusal (401, 402, 403, 451), a login page, a rate limit (429) or a bot check ends the read with exit 2 and the reason. **Stop there.** peep has no second identity, no proxy and no way around a CAPTCHA, on purpose, and no option gets around it. If the page asked for a login (401 or a login form), `--login` may ask it again with cookies of yours. After 402, 403, 429, 451 or a bot check it doesn't ask either.

| The site said | Not asked again |
| --- | --- |
| 401, 402, 403, 451 or a login | That address, for 15 minutes. After a 401 or a login form, only `--login` asks. Leave its other pages alone yourself |
| 429 or a bot check | The whole host, for 15 minutes or as long as `Retry-After` says |
| 503 with `Retry-After` | The whole host until then |
| 503 without it | Lists and crawls, for 15 minutes |

A day is the most it waits. That holds for every way in: `--fresh`, `--private`, another project, the imports and MCP. A copy you already have can still be read.

404, 500, timeouts and a missing helper aren't kept, so you can try those again.

## What to use instead

peep is one way to read, and some pages need another:

| When | Try |
| --- | --- |
| The site refuses, or wants a login you don't have | Another public source: the official docs, the feed, the repository, an API the site offers |
| The text sits behind a POST or a socket | The site's own API or export, if it has one |
| Something has to be clicked, typed or sent | A browser tool, with the person who asked |
| You don't know the address | Your agent's own search, or `peep search` |
| You need the meaning of a picture | A model that can see it |

## A page behind your own login

Command line only, one HTTPS address at a time. **Write the file yourself and don't paste cookies into a chat.**

```sh
(umask 077; set -C; : > ~/site-login.json)      # then fill it in with your editor
peep https://example.com/account/usage "How much is left?" --login ~/site-login.json
```

```json
{ "origin": "https://example.com", "paths": ["/account/"], "expires": "2027-01-15T12:00:00Z", "cookies": { "NAME": "VALUE" } }
```

The cookies go to that exact host and those paths, for 31 days at most. They go with that one call and no other. The page isn't kept and isn't opened in the browser. It is printed, though, so whoever ran the command sees it. Delete the file afterwards, and sign out at the site to end the session.

## Find an address

Reading never searches. A second command does:

```sh
peep search "sqlite join limit"                    # sends these words to DuckDuckGo, once
peep search --in links.md "join"                   # looks in a list of yours, sends nothing
peep search --in https://example.com/feed "join"   # one request to that site, without the words
peep search --private "sqlite join limit"          # sends them too, and keeps nothing it finds
```

It prints titles, addresses and the text beside them, and opens none. A snippet is no evidence, so read the page before you cite it.

The same words are answered from a copy for 15 minutes, unless you add `--fresh`. With `--private`, or `WEB_READER_PRIVATE=1`, no copy is used or kept. DuckDuckGo still gets the words. [What is noted all the same](privacy.md#what-stays).

**Don't rely on the web search.** It reads DuckDuckGo's HTML page, which is no API, and can be refused or break at any time. When it is refused, it rests for 15 minutes and asks nobody else. If your agent has a search of its own, use that one.
