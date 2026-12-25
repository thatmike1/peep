# Project history

A project remembers what was read into it, on this machine only. A later session finds a passage again, cites it word for word with its source, time and version, and sees what changed on the page since. No project is written to unless a call names one.

**That is not the same as keeping nothing.** Three things can stay on this machine after a read:

| | Kept by default | With `--project NAME` | With `--private` |
| --- | --- | --- | --- |
| A copy of the page, used for 15 minutes. After that it stays unused until a new read replaces it or `--clear` removes it | Yes | Yes, in a place of the project's own | No |
| The words of the page, for later sessions | No | Yes | No |
| That a site refused, and why, for 15 minutes or as long as the site asked. No word of the page. After a 429, a 503 or a bot check also the name of the site | Yes | Yes | **Yes** |

The last row holds on purpose for a private read too, so that no call asks a site again that has just said no.

## Help

```
peep ADDRESS "question" --project NAME     reads, and keeps the page's words
peep recall "words" --project NAME         finds them again
peep cite ID --project NAME                one passage, word for word. --more: with what stands around it
peep changes ADDRESS --project NAME        asks the site now, and shows what is new. --offline, --since DAY or VERSION
peep history [ADDRESS] --project NAME      pages, versions and links. --projects: the names of all projects
peep forget ADDRESS --project NAME         removes a page. --all: the project
```

`WEB_READER_PROJECT=NAME` stands for `--project` in a whole session. `--private` keeps no copy and no words of one read, `WEB_READER_PRIVATE=1` of all. Every command takes `--json`. The same text is in `peep --help history`. In a checkout without the program, write `bun read.js` in its place. Where peep is installed as `peep-reader`, that is the word, and all it prints says so.

## Who asks a site

| Call | Network |
| --- | --- |
| a read with a project | Like any read. The copy of the last 15 minutes is used, and `--fresh` asks again |
| `changes` | Asks the site now, with GET. Its first line says so |
| `changes --offline` | Never |
| `recall`, `cite`, `history`, `forget` | Never. They load no code that could |

When a site gave a page an `ETag` or `Last-Modified`, the next read asks whether that very copy still holds. A 304 costs no page and confirms the old words again. The mark goes only to the same final address, in the same project, asked for in the same way.

## Examples

Printed by the real command on 25 December 2026, from a small site on this machine. The days in between were made by setting the clock of the project back.

**Read, then find it again in a new process.**

```
$ peep http://127.0.0.1:46521/fees "How much does a tent cost?" --project camp
Fees | Lake camp
# Camping
A tent costs 9 euros per night.
[project camp: kept. cite d4nk6582f5:2]

$ peep recall "tent costs" --project camp
1 passage kept in project camp. Nothing was fetched.

> A tent costs 9 euros per night.
http://127.0.0.1:46521/fees#camp | Fees | Lake camp > Fees > Camping
[seen: on the page a moment ago, 2026-12-25 16:57 UTC. cite d4nk6582f5:2]
```

**Nine days later the same words are old, and say so.** Exit 3.

```
$ peep recall "tent costs" --project camp
> A tent costs 9 euros per night.
http://127.0.0.1:46521/fees#camp | Fees | Lake camp > Fees > Camping
[STALE: last seen 9 days ago, 2026-12-16 16:57 UTC. The site was not asked since. cite d4nk6582f5:2]

[UNCERTAIN: check before use, this is old, gone from the page or not confirmed. changes ADDRESS asks the site]
```

**What is new.** Between the two readings the menu changed its order and the view counter went on. Neither is listed as news.

```
$ peep changes http://127.0.0.1:46521/fees --project camp
Fees | Lake camp
http://127.0.0.1:46521/fees
[the site was asked now, project camp]
[1 changed, 1 new, 0 gone from version 1, read 2026-12-20 16:57 UTC, to version 2, read 2026-12-25 16:57 UTC]

# Fees > Camping
- A tent costs 9 euros per night.  (d4nk6582f5:2)
+ A tent costs 12 euros per night.  (gnqttjgwk9:2)
  numbers: 9 → 12
+ Dogs are free.  (gnqttjgwk9:4)

[not listed: 1 counter or clock went on (“1,391 views”)]
```

**The old reference still opens the old words.** Exit 3, because the page no longer has them.

```
$ peep cite d4nk6582f5:2 --project camp
> A tent costs 9 euros per night.

http://127.0.0.1:46521/fees#camp | Fees | Lake camp > Fees > Camping
read 2026-12-11 16:57 UTC and the same on 2026-12-20 16:57 UTC, version 1 of 2, project camp, d4nk6582f5:2
[GONE: last seen 5 days ago, 2026-12-20 16:57 UTC. The whole read of 2026-12-25 16:57 UTC no longer has it]
[the nearest to it there now, cite gnqttjgwk9:2]
> A tent costs 12 euros per night.
[from this machine, nothing was fetched]
```

**The site is down.** Exit 2. What is kept stays, and `recall` tells about the failed try.

```
$ peep changes http://127.0.0.1:46521/fees --project camp
NO PAGE: 127.0.0.1:46521 is not available (503).
[nothing new is known, so nothing was compared. Project camp has the page as read 2026-12-25 16:57 UTC. --offline compares what is kept]
```

**Versions, and links between kept pages.**

```
$ peep history http://127.0.0.1:46521/fees --project camp
http://127.0.0.1:46521/fees | Fees | Lake camp
version 2  gnqttjgwk9  2026-12-25 16:57 UTC
version 1  d4nk6582f5  2026-12-11 16:57 UTC to 2026-12-20 16:57 UTC
[fresh]
links to 1 address, 1 of them kept: http://127.0.0.1:46521/showers
linked from 1 kept page: http://127.0.0.1:46521/showers

Nothing was fetched.
```

**In code.** The same from `api.js` in Bun and `node.mjs` in Node. `project` belongs to each call, so two projects can be used side by side in one program.

```js
import { read, recall, cite, changes, history, forget } from './api.js';
const o = { project: 'camp' };

const r = await read('https://example.com/fees', { question: 'How much does a tent cost?', ...o });
r.history;   // { project: 'camp', kept: true, page: 'new', version: 1, ref: 'rwpysmj8cp', whole: true, same_since: '2026-12-25T…', cite: { 'w7m66:3': 'rwpysmj8cp:2' } }
             // or { project, kept: false, why: '…' }. a read never fails because it could not be kept

const f = await recall('tent costs', o);
f.matches[0];   // { ref, text, url, title, path: ['Fees', 'Camping'], kind, version, versions, evidence: { state: 'seen', stale: false, first_seen, last_seen, last_asked, why: [] } }

const c = await cite(f.matches[0].ref, o);
if (c.status === 'ok') use(c.quote, c.url, c.evidence.last_seen);   // c.text is the printed form, c.quote the passage alone

await changes('https://example.com/fees', { ...o, offline: true });   // { status, offline, from, to, changed, added, removed, notes }
await history(o);   await forget('https://example.com/fees', o);   await forget({ ...o, all: true });
```

**From an MCP client.** The server is started with its project, and no call can name another one.

```json
{ "command": "/home/you/.local/bin/peep", "args": ["mcp", "--project", "camp"] }
```

That adds the tools `recall`, `cite`, `changes` and `history`, and reads are kept. A read with `private: true` leaves no copy and no words of the page, only a refusal if the site refused. There is no tool that forgets, because it can't be undone. A server without `--project` has the same tools as before, and one started with `--private` keeps no copies either.

## What the answer means

| Printed | JSON | Exit | Meaning |
| --- | --- | --- | --- |
| `seen` | `state: seen`, `stale: false` | 0 | The last whole read had it, not long ago |
| `STALE` | `state: seen`, `stale: true` | 3 | It is old, or a later try failed or got only part of the page. `why` has the reason |
| `GONE` | `state: gone` | 3 | A later whole read lacks it |
| `INCOMPLETE` | `state: incomplete` | 3 | It was only ever read on part of a page |
| `NOT FOUND` | `not_found` | 1 | The project lacks it. That says nothing about the web |
| `NO HISTORY`, `NO PAGE` | `no_history`, `no_page` | 2 | The file can't be used, or the site gave no page |

`recall` exits with 3 as soon as one passage it shows is not fresh. Each passage has its own state.

"Not long ago" is a tenth of the time the page was seen unchanged, at least 15 minutes and at most a day. This is a rule of thumb, not something the site promised.

## What counts as a change

- The same words again are no new version. The old one is confirmed, and its time moves on.
- Lines that only moved, counters like "1,204 views" and ages like "3 minutes ago" make a small version. It is counted, not listed.
- Any other number is news. "40 downloads per day" is a promise and no counter. In a table every number is news.
- Part of a page never replaces the whole one and never proves that something is gone.
- A redirect gives one page two addresses. When an address starts to lead elsewhere, that is said and not called a change.
- Another language, or the page after its scripts ran, is a page of its own.
- A slow read that ends after a later one is put where it belongs in time.

## What is never kept

- Reads with `--login`, `--file`, `--cache no`, or for a screenshot or PDF.
- Addresses with something like a key, an e-mail or a private link in them. This is told by shape, so a private link that looks like any other address is kept.
- Pages sent with `Cache-Control: no-store`. When a kept page starts to ask for that, it is no longer confirmed.
- Refusals, logins and bot checks. They count as a failed try.
- Pages of a crawl, and answers that came from the data of a site and not from its page.
- Questions.

A read that is not kept still answers, and says why it was not kept.

## Where it lies

One SQLite file for each project, `projects/NAME/history.db` under `WEB_READER_HOME`. Without that variable it is under `~/.local/share/peep`, because `--clear` empties the cache and must not take the history along. Folders are 0700 and files 0600. A link, or a file of another user, is left alone.

Copies of pages lie in a place of their own for each project. Its name is random, is printed nowhere, and `--space` refuses it. So nobody comes across the pages of one project from another one by way of `--cache only`, `--section` or `--changes`.

A project keeps 20 versions of a page, 2,000 pages and 256 MB, and drops pages nobody read for 180 days. Small versions go first. The newest whole version stays. A reference to a dropped version says that it was dropped and when, never "not found". `forget` removes the words from the search index and the file too, not only from sight.

The code is in [src/history](../src/history): `store.js` is the file and its rules, `reads.js` what is kept of a read, `look.js` everything offline, `meaning.js` what counts as a change, `cli.js` the commands. It uses no model and only the SQLite inside Bun. A program made with `bun build --compile` from the offline part ran without Bun, without a home folder and without a network.

## Limits

- **A refusal is shared.** "Do not ask this address again for 15 minutes" holds for all projects and is also left by a private read. It holds the reason and no word of the page. The file is named by a hash of the address, but a 429 or 503 also notes the name of the site.
- When several reads of a page that differs every time end in the same moment, the last is kept. The others say that they are not.
- Words are matched by their beginning, without accents. In languages without spaces between words, a whole run of characters has to match.
- After an update of peep the same page can be read a little differently, and that shows up as a change.
- Whoever can read the files of this user can read the history. It is private, not encrypted, and what the disk keeps of overwritten files is out of its hands.

## Check

```
bun test test/v2-history.test.js test/v2-history-apart.test.js test/v2-history-wire.test.js test/v2-history-clients.test.js test/v2-history-store.test.js
```

The tests start their own site and use a home of their own. The offline ones run the real command with every way to a network or another program replaced by one that fails and leaves a note.
