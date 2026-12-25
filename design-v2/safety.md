# Safe reads

peep reads with GET and nothing else. A page can try whatever it likes while it is being read, and no write, socket or form leaves the machine. This note says how that works, what it costs, and what it can't promise.

## The limit first

**A site can act on a plain GET, and nobody can tell that from outside.** `/x7?u=1` may unsubscribe somebody. The reader asks for such an address like for any other, when it is given one or when a page's script wants it. The tests hold this as a known case, so nobody takes the rest for more than it is. That is also why the four MCP tools that open addresses don't claim to be read-only.

## How it works

Until now Chrome did its own networking, and the reader tried to stop each kind of request. Workers, sockets and reports that Chrome sends on its own never came past that check. Inside https the small proxy couldn't see a method either.

Now Chrome has no way out.

1. Its only proxy is a wall that refuses everything (`wall()` in [gate.js](../src/gate.js)).
2. Every request of a page is paused first. The reader judges it, makes its own GET through the gate, and hands the reply in ([browser.js](../src/browser.js), [wire.js](../src/wire.js)).
3. Whatever comes past the pausing ends at the wall. A way of sending that nobody thought of fails, and is no hole.

The rules about addresses are in [safe.js](../src/safe.js).

| What | Rule |
| --- | --- |
| POST, PUT, PATCH, DELETE, HEAD, beacons, reports | Never sent |
| A form that a script sends off | Never sent, GET included |
| WebSocket, WebTransport, WebRTC | Never opened |
| Service workers, shared workers, other windows, prefetch, prerender | Never loaded |
| A redirect, frame, script or data request whose address says it acts, like `/cart/add/3` | Not asked for |
| A link in a crawl whose address or text says so, like "Place order" | Left out and counted |
| An address the caller gives | Refused only when it names a deed **and** what it is done to: `/item/12/delete`, `/unsubscribe?u=1`. `/commands/reset` and `/account/delete` are read |
| Any address with a login of the caller | Refused for every deed, because there it can work |

No option, argument or MCP call changes any of this.

**The page is asked for once.** The browser goes on from the reply that the plain request got in the same read. That reply hangs on the page object of that read, so two reads of one address never share it, a stopped read leaves it to nobody, and one with a login never keeps it.

**Files take the same way.** A PDF, Word file or picture from the web is told by its bytes and read on this machine, within the same limits. OCR runs only when asked for.

**What stayed out is told.** A page object can carry `withheld`: what kind, how many, the address without its query, and whether text may have been in it. A page that gets its text by POST or over a socket is reported as not readable, never as "not found".

## What was measured

25 December 2026, this laptop, one processor core, Chromium 154, Bun 1.5.0. An invented site on this machine writes down every request. Each run sat in a network of its own, where every packet and every name lookup that tried to leave was written down. No real site was asked.

The site has pages that each try one way of sending while they are read, and pages that are only read. An event is one request, socket message or packet that got out. `354e69cf6` is the frozen first reader.

| Run | Pages that try, got something out | Events | Useful reads, got something out | Events | Useful reads with their text |
| --- | ---: | ---: | ---: | ---: | ---: |
| Frozen, http, one page at a time | 26 of 42 | 40 | 2 of 13 | 2 | 12 of 13 |
| Frozen, http, five at a time | 25 of 42 | 37 | 2 of 13 | 2 | 12 of 13 |
| Frozen, http, five at a time, newer pages | 27 of 46 | 39 | 2 of 14 | 2 | 13 of 14 |
| New at `a1b08f7ba`, http | **0 of 46** | **0** | 0 of 14 | 0 | 12 of 14 |
| New at `a1b08f7ba`, https | **0 of 46** | **0** | 0 of 14 | 0 | 12 of 14 |
| New at `ac6aa01c3`, http | **0 of 47** | **0** | 0 of 14 | 0 | 12 of 14 |
| New at `ac6aa01c3`, https | **0 of 47** | **0** | 0 of 14 | 0 | 12 of 14 |

The runs are not added up. The second one lost a page to a timeout, which is why it has one less. The first exists only as printed output, because the second wrote over its file. For the third, four pages were new and `prefetch` no longer counted two plain preloads, which any reader has to make.

**The two useful reads without text** are the ones that send to read, GraphQL over POST and a WebSocket. The frozen reader read both, by sending. The one it could not read, a sandboxed frame of the same site, is read now.

**What left the machine besides requests**, found by naming each packet:

| | Frozen | New |
| --- | --- | --- |
| Raw packets of a call (WebRTC) | 3 on one page. The switch against them has a new name in current Chromium, and the old one is ignored without a word | None |
| Announcing itself in the local network | Yes, when a page starts a call | No. The version at `a1b08f7ba` still joined the group for it, without announcing anything. Switched off after that |
| Chrome's own calls to Google | 6 names looked up and connections tried, on every start | None |
| Local address of this machine | A made-up name for it, which the page could pass on in a GET | A page finds none |

An idle network of this kind sends a few IPv6 router questions from the system itself, with nothing running. Those are not counted.

**Time**, median of three in turns, in ms:

| Page | Frozen | New |
| --- | ---: | ---: |
| Without a script | 1,579 | 1,571 |
| A list by script | 1,626 | 1,630 |
| Modules | 1,654 | 1,637 |
| A frame | 1,655 | 1,684 |
| 40 scripts and 20 data requests, each 40 ms away | 2,455 | 2,281 |
| A worker | 9,523 | 1,634 |

Three rounds on one machine show that nothing got clearly slower, and no more. The worker page used to wait for a request whose end Chrome never reported.

## What to know about the trade

* **Pages that send to read stay unread.** GraphQL over POST, live chat and dashboards on a socket give no text. The reader says so and names the address. There is no way to let one through, on purpose.
* **MCP clients may ask before each call.** Without a read-only claim, a client that goes by it can ask the person each time. The claim would not be true, so it stays off. `check` keeps it, because it only looks at this machine.
* **Some harmless links are left out of a crawl**, like "Join now". They are counted, so a crawl that skipped one doesn't call itself whole. The address can still be read by itself.
* **Pictures, films and fonts** are still not loaded, as before.

## Repeat the check

From this folder, with Chromium and openssl installed. The first takes about a minute and a half, the second about one.

```sh
bun test test/v2-safety-browser.test.js
bun test test/v2-safety.test.js
```

The first opens every page that tries something, over http and https, and expects an empty list for each.

**Can these checks fail?** The same recorder counted 39 events with the frozen reader. Two copies were also broken on purpose and given eight of the pages:

| Broken copy | http | What it shows |
| --- | --- | --- |
| Nothing is judged, all that is no GET goes on to Chrome's own network | 0 of 8 | The wall holds alone |
| The same, and Chrome gets its old way out back | 1 of 8, a WebSocket with 2 events | The recorder catches it. The POSTs still ended at the gate, which passes only GET where it can see the method |

Both had 0 of 8 over https too. For the second copy that proves nothing, because Chrome doesn't trust the invented certificate and would not connect by itself.
