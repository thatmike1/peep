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

**A form that goes by GET looks like any other GET**, so the reader has to know why a frame goes somewhere. Chrome tells that on one line and the request on another, and either may come first. So before it judges such a request, the reader asks every process of the page a question. A process tells the reason first and answers later, on the same line and in that order. Once all have answered, the reason is here. If it is a form, an unknown reason or none, or if a process doesn't answer within 4 seconds, nothing is asked for.

| What | Rule |
| --- | --- |
| POST, PUT, PATCH, DELETE, HEAD, beacons, reports | Never sent |
| A form that a script sends off | Never sent, GET included |
| WebSocket, WebTransport, WebRTC | Never opened |
| Service workers, shared workers, other windows, prefetch, prerender | Never loaded |
| A page's step to an address that isn't of the web, like `mailto:` | Called off inside Chrome. On Linux, Chrome is also given no program to hand it to |
| A redirect, frame, script or data request whose address says it acts, like `/cart/add/3` | Not asked for |
| A link in a crawl whose address or text says so, like "Place order" | Left out and counted |
| An address the caller gives | Refused only when it names a deed **and** what it is done to: `/item/12/delete`, `/unsubscribe?u=1`. `/commands/reset` and `/account/delete` are read |
| Any address with a login of the caller | Refused for every deed, because there it can work |

No option, argument or MCP call changes any of this.

**Cookies stay within one visit.** Three cases, and each has a test ([v2-safety-visit.test.js](https://github.com/thatmike1/peep/blob/main/test/v2-safety-visit.test.js)):

| Request | Cookies on it |
| --- | --- |
| The reader's own, without the browser | None, on the way through a redirect either |
| What a page in the browser asks for | Those that its site or its script set since the page was opened. They go to that site only |
| A read with `--login` | Those in the caller's file, to that origin and those paths. It is never opened in the browser |

The second row is on purpose. Some pages load their text only for whoever has the cookie that came with the page. Each visit has a browser context of its own, so the next one starts with none, and so does one that runs at the same moment. The user's own browser is never touched.

**A login is only brought where one was asked for.** After a 401 or a login form a call with `--login` may ask that address again, with the caller's cookies. After 402, 403, 429, 451 or a bot check it may not, and neither may any other call after any of them.

**Chrome's own folders lie beside its profile.** A profile of its own is not enough on Linux: Chrome keeps crash reports in the user's settings folder, the script that starts it makes a `mimeapps.list`, and on some systems that script reads switches from `chrome-flags.conf` there, which are meant for the user's own browser. So `XDG_CONFIG_HOME`, `XDG_DATA_HOME` and `XDG_CACHE_HOME` point into `chrome/user` in the reader's home. Only the fonts are linked from the user's. Two limits: macOS has no such setting and wasn't checked, and a Chrome that can only be started through a version manager like mise may no longer be found, because that looks for its programs in the same folders. `WEB_READER_CHROME` can then name the program itself.

**A page's step to another program is blocked, within these limits.** It was tested with Google Chrome 155 on Linux, with both bars below in place. macOS has only the first one, and it wasn't tested there. Other browsers and versions weren't tried. This is about addresses that a page leads to, and no promise about every page and program. An ordinary GET can still act, as said above.

Chrome hands an address that isn't of the web to a program of the system. For a mail address it does that without a question, once after each start of the browser. Until 26 December 2026 the reader didn't stop this. An earlier check missed it, because it happens only on the first such page after a start, and not if that page is closed quickly. Neither bar goes by the address or by what kind it is:

* **Inside Chrome.** Every document gets Chrome's own `sandbox` rule in its header, with all permissions but those to open windows and to lead out. That binds the frames. The page itself isn't bound by it, so a listener in a separate world of scripts calls off its steps out of the web before they are taken. A redirect to such an address isn't passed on to Chrome.
* **Around Chrome, on Linux only.** Chrome finds these programs by name (`xdg-open`, `xdg-email`), so it gets stand-ins that only fail, before the system's own, and no session bus, which is the other way there. The stand-ins cover the names that are in that Chrome. A script that starts Chrome could undo this, so the keeper looks at what the running browser was really given. Until that is right nobody gets to it. On a system whose starter puts its own `xdg-open` first, peep doesn't use Chrome and says why.

**Each bar was tried alone once**, on 26 December 2026, on one machine and cut off from its session. Without the `sandbox` rule nothing got out, and without what is around Chrome nothing did either. Without both the recorder got a line. The listener stayed in all three, so that line came from a frame. Those runs aren't among the tests here, because they need a browser with its protection taken off, and nobody's tests should start one.

[v2-safety-outside.test.js](https://github.com/thatmike1/peep/blob/main/test/v2-safety-outside.test.js) opens such pages only with all of this in place, and only in a closed place ([v2-safety-closed.js](https://github.com/thatmike1/peep/blob/main/test/v2-safety-closed.js)): no display, no session bus, an empty `/run/user`, nothing in `/tmp` but the test's own folder, and recorders that open nothing over every `xdg-open` and `xdg-email` found. If the reader ever lets such a page out again, the test fails and no program of yours starts. That takes Linux with `bwrap`. Without it, and on macOS, these pages aren't opened, and no setting changes that. A starter that undoes the second bar is tested with a stand-in and no browser.

What it costs a page:

* **Other windows.** `window.open` gives it nothing. A script that goes on with the window it expected can fail there, and text that it would have shown after that is missing.
* **Isolation.** `cross-origin-opener-policy` is dropped, because Chrome doesn't show a page that has it together with the `sandbox` rule. A page that asks for it still gives its text. One that needs the isolation itself, for `SharedArrayBuffer` for example, doesn't get it and may stay empty. That last case wasn't tested.
* **Frames** can't move the page around them, and setting `document.domain` does nothing.

**The page is asked for once.** The browser goes on from the reply that the plain request got in the same read. That reply hangs on the page object of that read, so two reads of one address never share it, a stopped read leaves it to nobody, and one with a login never keeps it.

**One browser serves everybody.** Programs that need it at the same moment take turns at a lock of the system, so one starts it and the others wait for that one. A browser that answers late is not ended while others may be reading in it. Before anything is ended or connected to, its process has to name this very profile and its port has to know the name of this very browser.

**Without a place to write, nothing is asked.** A site's no is kept for 15 minutes, so that nobody asks again. Where it couldn't be written down, the reader says so and asks no site. If the disk fills up or the folder is locked while a site answers, the no still holds for as long as the program runs. A web search follows the same rule. Loading the reader as a library makes no folder.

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

**Forms by GET got out until later that day.** The runs up to `ac6aa01c3` show none, and that was luck of timing: the reader remembered one reason per frame and took a frame for harmless when no reason came within 30 ms. On a busy machine a form then reached the site now and then. To see it every time, a relay between the reader and the real Chrome delivers all that a page's own process says 150 ms late and in its order ([v2-safety-late.js](https://github.com/thatmike1/peep/blob/main/test/v2-safety-late.js)). 14 pages send forms by GET and POST into frames, at once, staggered, by a button, out of a sandboxed frame and into one.

| Reasons 150 ms late | Before, `3d1bfed8a` | Now |
| --- | ---: | ---: |
| Pages where a form reached the site | 6 of 14 | **0 of 14** |
| Requests that reached it | 11 | **0** |

The table is one run. The old reader was run three more times that evening and let 3, 2 and 7 of the 14 out, in two of them after its browser had stopped answering for some pages. The new one was run three times then, with 0 each time and no page without text.

**Text was lost later all the same.** An independent check of `3bc0ff990` ran this test 13 times. No form got out in any of them. In two of them pages had no text: 11 of 14 in one, and a single page in the other, which "timed out". The test didn't say why, so three things changed:

* The 11 pages fit a fault in the relay, not in the reader. When the browser is started again, the relay read the port that the old one had left behind and talked to nobody, and every later page failed within a second. That happens each time when the browser is ended on purpose, and without the relay the next page is read. The relay now drops the old note.
* A page that was open had 4 seconds to hand over its text, however much of the visit was left. When that one answer is held up for 6.5 seconds, the page is lost each time before the change and read each time after it. Now it gets the time that is left. Whether this is what happened to the single page can't be told any more, because four different waits ended in the same words.
* Each of these waits now has words of its own, and the test prints for every page without text what the reader said, how long it took, what was asked for and whether the browser was still the same.

**It still happens that a page has no text, when something ends the browser.** The slow-line test then ran 14 times on the changed reader. 13 runs lost nothing. In one, four pages were lost because the browser went away under them. The same happened without the relay, to four pages with forms over http in one of two runs, and by then the reader noted how its browser ends: by itself, with SIGKILL, while the program that owns it was still there. That is no crash. The reader sends it only 1.5 seconds after it was told to end the browser, and nobody had told it. The system had stopped nothing for want of memory either. Who sent it isn't known. Many programs ran on that machine at the time. Such a page is told as "the browser on this machine was closed meanwhile", exit 2, it is not tried again by itself, and the next call starts another browser. `chrome.end` in the reader's home says how the last one ended.

No form reached the site in any of these runs, the ones with lost pages included.

With an ordinary line and three busy programs beside it, it was 2 of 28 reads before and 0 of 28 now. One corner is left: when a script has sent a page or a sandboxed frame to an address, and a form then sends it to exactly the same one before Chrome has asked for it, that address is asked for once. The script had asked for the same thing.

**Readers that started together lost pages.** Each started a browser of its own on the same profile, and all but one failed. Of six that start at the same moment five failed before, and none does now. With four at a time and busy programs beside them, 7 of 52 reads had no text before, and 0 of 28 now.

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

From this folder, with Chromium and openssl installed. The first takes about five minutes on one core, the others one or two.

```sh
bun test test/v2-safety-browser.test.js
bun test test/v2-safety.test.js
bun test test/v2-safety-start.test.js
bun test test/v2-safety-visit.test.js
bun test test/v2-safety-outside.test.js
bun test test/v2-safety-home.test.js
```

The first opens every page that tries something, over http and https, and expects an empty list for each. It then opens the pages with forms and frames once more through the slow line. The one about the visit looks at cookies, logins, the user's folders and a browser without time, and the one after it at other programs. Pages that lead to one are opened only with `bwrap`, in a closed place with recorders. Without `bwrap` they are left out, in the first test too. The ones about the start and the home need no browser: a stand-in shows who starts and ends one, and homes that can't be written to are made for the test.

**Can these checks fail?** The same recorder counted 39 events with the frozen reader. Two copies were also broken on purpose and given eight of the pages:

| Broken copy | http | What it shows |
| --- | --- | --- |
| Nothing is judged, all that is no GET goes on to Chrome's own network | 0 of 8 | The wall holds alone |
| The same, and Chrome gets its old way out back | 1 of 8, a WebSocket with 2 events | The recorder catches it. The POSTs still ended at the gate, which passes only GET where it can see the method |

Both had 0 of 8 over https too. For the second copy that proves nothing, because Chrome doesn't trust the invented certificate and would not connect by itself.
