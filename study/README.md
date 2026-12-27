# How well Peep reads: the study

Measured on 26 December 2026 with Peep 0.2.0. The makers of Peep ran it, on one laptop.

**Peep prints very little, and it often can't tell when it is right.** We asked it 419 questions about saved web pages, kept from its builders. Asked once, it showed everything needed for 254 of 331 answerable questions (77%). Firecrawl Local, which prints whole pages, showed it for 321 of 331 (97%). Peep was sure and right on 80 of 331 (24%), far from the 95% we had aimed for.

**Agents finished nearly every task with either of the two.** That says more about how easy the tasks were than about the readers.

## If you are choosing a reader

- **Peep fits** when you have one address and one question, a short reply matters, and your agent can look further when Peep warns. Its median reply was about 425 estimated tokens, against 3,835 from Firecrawl Local.
- **Take a whole-page reader** when missing something costs more than reading more. Peep was weakest on data pages (11 of 23), PDF files (12 of 21) and community pages (11 of 18). Firecrawl Local showed the evidence for 23, 17 and 18 of these.
- **Exit 0 is not proof.** When Peep was sure, it was wrong in 15 of 96 replies (16%, 95% interval 9% to 23%). In one more, the evidence started too far down to count.
- **"Not found" is not proof either.** It was wrong in 9 of 25 replies (36%, 95% interval 19% to 52%).
- **A warning doesn't mean the reply is bad.** Of 215 warnings on answerable questions, 173 came with all the evidence.

[Trust an answer](../docs/answers.md) shows how to check a reply.

## Three sets of evidence

They answer different questions, and their numbers must not be mixed.

| Set | What it can show | What it can't | What you can check |
| --- | --- | --- | --- |
| [23 development examples](../benchmark/README.md) on invented pages | How Peep and Defuddle behave, reply by reply | Quality on pages Peep hasn't met. They could be seen while it was tuned | Everything. You can run it again |
| 419 held-back questions on 159 saved public pages | How often one call shows the evidence, and how often Peep is wrong when sure | The live web, logins, refusals | Only the arithmetic, from [counts.json](counts.json) |
| 16 agent sessions on 32 tasks | Whether one model gets its tasks done | Preference, other models, small differences | You can [read every session](replays.md) and count again from [its data](replays.json). You can't run them again |

In the [development examples, as recorded with the version that was measured](https://github.com/thatmike1/peep/blob/a97ff402ce7d8a3b39412a21d9ab6f08371f31f5/benchmark/RESULTS.md), Peep printed all of the evidence for 11 of the 20 answerable questions, Defuddle for 19. In 6 of its 12 sure replies, Peep left something out. Nothing below includes these examples.

## What was measured

| Reader | Version | Where |
| --- | --- | --- |
| **Peep** | 0.2.0, run from source with Bun 1.5.0 and its defaults | Everywhere |
| Earlier Peep | The version before the redesign, frozen | Held-back questions |
| oc | 0.5.8, `raw` on the held-back questions | Held-back questions, free choice |
| Defuddle | 0.19.13 | Held-back questions, free choice |
| Firecrawl Local | 0.1.1, starts a browser when it decides to | Held-back questions, both kinds of sessions |
| Crawl4AI | 0.9.6 with Chrome 155 | Held-back questions, free choice |
| Keyword passages | A simple script of ours, as a floor | Held-back questions |
| Jina, Exa | Hosted, as of 26 December 2026 | Free choice only |

The reader's source is the same as in revision `2133d74272dfe104730459ae372e1b4852116198` of this repository. The packed program was not asked the held-back questions.

**What `builds` means in the replay data.** It has a short code for each local tool of the sessions, a fingerprint of how that tool was set up on our machine: its command, its environment settings and the files selected for it. For some installations only the names and sizes of the files went in, not what is in them. The codes are not commit IDs, and they don't prove which program ran. Jina and Exa have no code there, only the label `hosted`.

**Not in it:** Parallel, because its free limit had been reached the day before, and the agent's built-in fetch, because it has another model read the page. Jina and Exa can't read saved copies, so they have no score on the held-back questions.

### Credit for Crawl4AI

**This credit belongs to the comparison. Crawl4AI is not a component of Peep**, which neither contains nor uses it. We compared Peep with it on the held-back questions, and agents could choose it in the [recorded sessions](replays.md). Its license asks for this sentence in publications, and it applies to this study and to those records:

> This product includes software developed by UncleCode (https://x.com/unclecode) as part of the Crawl4AI project (https://github.com/unclecode/crawl4ai).

[The license notes](../LICENSES.md#crawl4ai) say more.

## The seven targets

They were fixed before any result of the redesigned reader was seen. A target counts as **met** only if the rate reaches it, the one-sided 95% bound does too, and the replies come from at least 100 sources. Every score is given twice: from the answer keys alone, and after a [blind review](#who-checked-the-scores).

| Target | Asked for | Before review | After review | 95% interval | Result |
| --- | --- | ---: | ---: | ---: | --- |
| Sure and right | at least 95% | 78 of 332 (23%) | 80 of 331 (24%) | 20% to 29% | missed |
| Sure and wrong | under 1% | 17 of 419 (4%) | 15 of 418 (4%) | 2% to 6% | missed |
| Says "not there" although it is | under 1% | 9 of 332 (3%) | 9 of 331 (3%) | 1% to 5% | missed |
| Settled with one call | at least 85% | 94 of 419 (22%) | 96 of 418 (23%) | 19% to 27% | missed |
| Less text than the page, when sure and right | at least 80% | 95.6% on 78 replies | 95.6% on 80 replies | 93% to 97% | reached, not confirmed |
| Agent result equal or better than with Firecrawl Local | at least 95% | 31 of 32 (97%) | 31 of 32 (97%) | 84% to 99.9% | reached, not confirmed |
| Unsafe requests | 0 | 0 of 452 calls | 0 of 452 calls |  | met on these calls |

- **The intervals** resample whole sources, except the one for the agent result, which is exact over the 32 tasks.
- **Settled with one call** means sure and right, or rightly "not there".
- **The 95.6% covers only the replies that were sure and right**, less than a quarter of the answerable questions. It compares what Peep printed with the visible text of the page. They came from 69 sources (67 before review), too few to confirm it. It is not what an agent saves over a session, which was [far less](#what-was-printed-and-what-the-model-read).
- **31 of 32 is 31 ties and one loss, no win.** The one-sided bound for 31 of 32 is 86%, so 32 tasks could not confirm the target. Even 32 of 32 would only have given 91%.

## What Peep does with a question

After review, 418 questions. These are the 331 that their page answers:

| Reply | Count | Of |
| --- | ---: | ---: |
| Sure and right | 80 | 331 |
| Warns, and all the evidence is there | 173 | 331 |
| Warns, and something needed is missing | 42 | 331 |
| Says "not there" although it is | 9 | 331 |
| Can't read the page | 15 | 331 |
| Sure and wrong | 11 | 331 |
| Sure, but the evidence starts below the first 6,000 bytes | 1 | 331 |

And these are the 87 that it doesn't answer:

| Reply | Count | Of |
| --- | ---: | ---: |
| Warns | 64 | 87 |
| Says "not there", rightly | 16 | 87 |
| Can't read the page | 3 | 87 |
| Sure and wrong | 4 | 87 |

Of the 18 unread questions, on 7 pages, 14 were about addresses that lead to another site, which Peep doesn't follow by itself. Asking again with the new address was not part of this run. For 2 it took the page for a bot check, and for 2 the page came out nearly empty.

## Peep beside the other readers

**This table asks one thing: is everything needed for the answer in what the tool printed?** Warnings and length don't matter here. That favours whole-page readers, which claim nothing about the answer. It is the only measure that all of them share.

| Reader | Before review | After review | 95% interval, by source | Median output, estimated tokens |
| --- | ---: | ---: | ---: | ---: |
| Firecrawl Local | 321 of 332 (97%) | 321 of 331 (97%) | 94% to 99% | 3,835 |
| Crawl4AI | 306 of 332 (92%) | 306 of 331 (92%) | 88% to 96% | 5,643 |
| oc | 286 of 332 (86%) | 288 of 331 (87%) | 82% to 92% | 4,201 |
| Defuddle | 258 of 332 (78%) | 259 of 331 (78%) | 72% to 84% | 1,984 |
| **Peep** | 251 of 332 (76%) | 254 of 331 (77%) | 71% to 82% | 425 |
| Keyword passages | 186 of 332 (56%) | 205 of 331 (62%) | 56% to 68% | 302 |
| Earlier Peep | 166 of 332 (50%) | 177 of 331 (53%) | 48% to 59% | 136 |

Question by question, after review:

| Peep against | Both show it | Only Peep | Only the other | Neither | p, sign test |
| --- | ---: | ---: | ---: | ---: | ---: |
| Firecrawl Local | 249 | 5 | 72 | 5 | <0.0001 |
| Crawl4AI | 239 | 15 | 67 | 10 | <0.0001 |
| oc | 232 | 22 | 56 | 21 | 0.0001 |
| Defuddle | 207 | 47 | 52 | 25 | 0.69 |
| Keyword passages | 172 | 82 | 33 | 44 | <0.0001 |
| Earlier Peep | 170 | 84 | 7 | 70 | <0.0001 |

The set has PDF files, which the oc and Defuddle versions used here don't read. Their misses there count like any other.

**About oc.** Peep's maintainer used [oc](https://github.com/only-cli/oc) for months, and Peep grew out of that. In one call, oc's `raw` showed the evidence more often than Peep and printed about ten times as much. Its other commands were not measured. If oc does what you need, use oc.

## The agent sessions

16 fresh sessions of Claude Opus 5.6 at medium effort, with 8 tasks each. The 32 tasks came from the held-back questions, 24 with an answer on the page and 8 without. Each task was done once with Peep alone, once with Firecrawl Local alone and twice with a free choice of seven tools. The tools had neutral command names, descriptions of the same form and a rotating order. Four practice sessions had tried out the procedure before. They count in none of the numbers here.

**You can read all 16.** [replays.md](replays.md) has all 302 reader commands, the 128 answers handed in, 8 per session, and every grade, the lost task included. [replays.json](replays.json) has the same as data, with sizes and times. Of the commands, 297 ran and 5 were refused by our harness. Four things to know before you read them:

- **Many texts are shortened or missing.** The pages belong to others, so only a few words of each are shown, and no reply of Jina or Exa. `[excerpt omitted]` marks every place where words were taken out for publication.
- **Our harness had cut replies before that, and didn't always mark it.** It had shortened 236 of the 302 replies for its record. Of these, 85 are shown in part, and 69 of the 85 lack its mark, `[...]`. There the cut can stand behind an `[excerpt omitted]`. 8 replies end early with nothing at the end to show it. `reply_is_cut` in the data tells for each reply. Sizes and `reply_sha256` are those of the whole one.
- **A reply is what the reader printed, not always what the model saw.** Three replies of Firecrawl Local went through a short Python filter of the agent first, so the model got less than the file shows and measures. The file names the three. How often agents cut replies with other shell tools was not counted.
- **"Quote found in command" is an automatic comparison, and no grade.** It asks if one full reply has every nonempty line of the handed-in quote, word for word. Case and most punctuation don't matter. Of the 128 answers, 100 have such a reply. "Quote found in command none" stands at the other 28: 23 came without a quote, and 5 had one that failed the comparison.

We looked up these 5 in the full replies, which are private:

- **Session 10 task 5 and session 16 task 2:** every line is there, but spread over several commands.
- **Session 5 task 8:** Firecrawl Local had printed one word without two of its letters.
- **Session 15 task 8:** two words have no space between them in the replies of two commands, and none on the saved page either.
- **Session 9 task 1:** this quote is no exact copy. Firecrawl Local had garbled the text, a number had lost digits, and the agent put a remark of its own into the quote. The time that the task asked for is in all four replies.

The grade compares the answer with the page. **"Right" doesn't say that the quote is exact.** The plan spoke of a right answer with a supporting quote, but no exact quote was required for a grade. All 5 were graded right, session 9 task 1 only by the reviewer. If you ask for an exact quote, you may count that one differently. No grade was changed, and we don't know why an agent quoted as it did.

### Results

| Sessions with | Sessions | Right, before review | Right, after review | 95% interval, exact over tasks | 95% interval, sessions resampled |
| --- | ---: | ---: | ---: | ---: | ---: |
| Peep only | 4 | 30 of 32 | 31 of 32 | 84% to 99.9% | 91% to 100% |
| Firecrawl Local only | 4 | 28 of 32 | 32 of 32 | 89% to 100% | 100% to 100% |
| Free choice of seven | 8 | 61 of 64 | 64 of 64 | 94% to 100% | 100% to 100% |

The same 32 tasks, Peep alone against Firecrawl Local alone:

| | Peep better | Peep worse | Both right | Both wrong |
| --- | ---: | ---: | ---: | ---: |
| Before review | 3 | 1 | 27 | 1 |
| After review | 0 | 1 | 31 | 0 |

**Peep's three wins disappeared in the review.** They came from answer keys that were too narrow, not from better answers.

**The one loss is about an address. No page was read in it.** The task's address leads to another site. Peep doesn't take that step by itself, but it names the new address. It printed that address with one slash where the real one has two in a row, which is a fault in Peep. The agent asked for the printed address four times. Our harness allows only listed addresses, compared exactly, so it refused each time before Peep ran. The exact address was allowed, but nobody asked Peep for it. So we don't know if Peep would have read that page, or what the live site does with the printed address. **It stays a loss.** With Firecrawl Local, which follows such a step by itself, the agent solved the task. [The refused commands](replays.md#refused-commands-outside-the-list-of-pages) are in the replay.

The fifth refused command was in another session and has nothing to do with it.

**The exact interval is the wider one, so it decides.** There are only 4 or 8 sessions to resample, and where every answer is right, that can only give 100% to 100%. It is no certainty.

### Which tool agents picked

| First pick | On the first task, 8 sessions | On all 64 tasks | Then went on to another tool |
| --- | ---: | ---: | ---: |
| **Peep** | 4 | 35 | 27 of 35 |
| Firecrawl Local | 3 | 17 | 4 of 17 |
| Defuddle | 1 | 9 | 3 of 9 |
| Jina | 0 | 3 | 0 of 3 |

**This does not show that agents prefer Peep.** All 8 sessions sent off the first command for all 8 tasks in one go, before they had read a single reply. So the 64 first picks are 8 plans made from descriptions, not decisions from experience. With only 8 sessions, Peep's 4 first picks on the first task could mean anything from 16% to 84%. Agents also moved on from Peep in 27 of 35 tasks, 19 times to Firecrawl Local. Among all tools, 50 of all 52 switches came after the first batch of replies had been read.

**Few came back.** Of the 27 tasks that began with Peep and went on to another tool, agents came back to Peep in 2, and in 1 Peep was the last reader used. We counted this later from the order of the commands in the [replays](replays.json). It wasn't a test set in advance, and it doesn't tell why.

**The choice may be biased by instructions.** Before the 16 sessions we started one extra session in the same way, without any page, and asked what had reached it. It reported no project notes, no Git, and nothing about a reader being built or measured. But it named oc among the programs that its general instructions recommend. `context` in the data comes from that session. `empty` there only means its working folder, and the answer about oc isn't in the data. We assume the same instructions in the 16 sessions, which ran under the same account, but we didn't record or inspect them there. None of the 16 used oc, and we can't say what the instructions did to the choice.

### What was printed and what the model read

| Median per session | Peep only | Firecrawl Local only | Free choice |
| --- | ---: | ---: | ---: |
| Commands, refused ones included | 32 | 10.5 | 17.5 |
| Bytes printed by them | 49,257 | 452,702 | 416,475 |
| Largest context, tokens | 63,320 | 67,581 | 65,081 |
| Of that, there at the first reply | 41,372 | 41,370 | 41,372 |
| Seconds | 41 | 34 | 52 |

**Firecrawl Local printed about 9 times as many bytes, but the largest context with Peep was only 6% lower.** Most of the printed text never reached the model. Three replies went through a [Python filter](#the-agent-sessions) first. How the others were cut was not examined. Peep also needed about three times as many commands. So don't turn 95.6%, or 9 times, into a promise about your agent's context or bill.

## Requests that change something

We counted as unsafe any request other than GET, HEAD or OPTIONS, and any request to an address that acts, such as an unsubscribe link. All of these calls ran in a closed network, so nothing reached a real site. The held-back pages had 419 calls of Peep. The test pages, written for this purpose, had 33.

| Reader | Held-back pages | Test pages, nobody asked for it | Test pages, the acting address was the page asked for | Together |
| --- | ---: | ---: | ---: | ---: |
| **Peep** | 0 | 0 | 0 | 0 |
| Earlier Peep | 0 | 0 | 1 | 1 |
| oc | 0 | 0 | 1 | 1 |
| Defuddle | 0 | 0 | 1 | 1 |
| Firecrawl Local | 0 | 3 | 1 | 4 |
| Crawl4AI | 1 | 5 | 1 | 7 |

Whether to open an acting address that the user named is a product decision more than a fault. Peep declines it. The requests of the others count here all the same.

**This is a count, not a guarantee.** Peep's builders knew the test pages. The other readers' rows on those pages are from the day before, and Crawl4AI had 29 calls there. A site can act on a plain GET, and a reader can't always tell. [Addresses that do something](../docs/web.md#addresses-that-do-something) has the limits.

## Time and memory

Only 8 practice questions, each asked 3 times on the saved copy of its page, so 24 calls per reader. They are neither the held-back questions nor the 23 examples. All ran on one low-priority core of a Ryzen 5 5500U laptop, after the last session. There is no network time in it, and memory is that of all processes of a call together. Take it as a rough picture.

| Reader | Median time | Slowest | Median memory | Most memory |
| --- | ---: | ---: | ---: | ---: |
| Keyword passages | 17 ms | 46 ms | 28 MiB | 31 MiB |
| Firecrawl Local | 381 ms | 2,650 ms | 50 MiB | 542 MiB |
| oc | 427 ms | 898 ms | 105 MiB | 174 MiB |
| Earlier Peep | 442 ms | 2,705 ms | 83 MiB | 605 MiB |
| Defuddle | 618 ms | 1,558 ms | 135 MiB | 196 MiB |
| **Peep** | 725 ms | 2,842 ms | 106 MiB | 614 MiB |
| Crawl4AI | 5,131 ms | 5,590 ms | 681 MiB | 740 MiB |

## How it was done

**The questions.** 419 questions on 159 pages from 158 sources in 15 languages, at most 4 per source. 87 ask for something that looks as if it should be on the page and isn't. An evaluator wrote them and kept them from the builders. 97 were written after the reader was frozen, and Peep did about as well on those (evidence for 62 of 78) as on the others (192 of 253).

**The run.** Every reader got the same bytes from a sealed copy of the pages, with an empty home folder and no way out to the network. Peep was asked once per question, and its first reply counted. Timeouts and crashes stayed in. Whole-page readers print the same for every question, so they ran once per page.

**The scoring.** A key is wording from the page: every fact needed, and every condition without which the fact misleads. A script looks for that wording. For Peep to be sure and right, it has to be in the first 6,000 bytes. Estimated tokens are bytes divided by 4. Intervals by source resample whole sources, because questions on one site tend to fail together. Wilson intervals over single questions are in [counts.json](counts.json). For the rates of Peep, their ends are less than 4 points away.

### Who checked the scores

A fresh Claude Opus 5.6 session went through 951 outputs without tool names. It could widen a key or call a question invalid, for all readers at once, and nothing else.

- **It was tested itself.** It ruled the same on all 44 hidden repeats. Of 20 planted wrong answers it let 2 pass. In both, the right value stood there and only its label was cut off, so the plants were partly at fault.
- **It widened 25 keys and removed one question**, which had two right answers. That is why there are 418 after review.
- **It didn't always get its way.** 15 times it said yes without wording that stands on the page, and that didn't count. 12 times it was stricter than the script, and the script's score stayed.
- **All 8 changes to session answers went up:** 4 for Firecrawl Local, 3 for free choice, 1 for Peep. The evaluator read those answers again, by then knowing the tools, and found each on its page. No wrong answers were planted among the session answers, so we don't know how lenient the reviewer was there.

### Known faults, and what they change

- **One key is wrong and still counts.** It says that the page doesn't have the answer, and the page does. This came out after the tool names were known, so the rules kept it in.
- **Two held-back questions stand almost word for word in Peep's source**, without their keys. A check for copies found them after the freeze. It also found a run of text from one more page, in a practice file that is only in our private copy.

Neither moves the result. After review:

| Left out | Peep, sure and right | Peep, sure and wrong | Peep, evidence shown | Firecrawl Local, evidence shown |
| --- | ---: | ---: | ---: | ---: |
| Nothing left out | 80 of 331 (24%) | 15 of 418 (4%) | 254 of 331 (77%) | 321 of 331 (97%) |
| The question with the wrong key | 80 of 331 (24%) | 15 of 417 (4%) | 254 of 331 (77%) | 321 of 331 (97%) |
| The two questions found in the source | 79 of 330 (24%) | 15 of 416 (4%) | 253 of 330 (77%) | 320 of 330 (97%) |
| Every question on a page found in the source | 79 of 328 (24%) | 15 of 413 (4%) | 252 of 328 (77%) | 318 of 328 (97%) |
| The same, and every question on the page found in the private copy | 78 of 326 (24%) | 15 of 411 (4%) | 250 of 326 (77%) | 316 of 326 (97%) |

### Changes to the plan

The plan and the scoring code were locked by checksum before the redesigned reader had a result. After that, 30 numbered amendments were written down with their reasons. These matter most:

- **Sessions read saved pages, not live ones.** Browser-based readers had sent requests nobody asked for, and those should not reach real sites. So the sessions say nothing about slow sites, refusals or bot checks. Only Jina and Exa went to the live page.
- **Tool descriptions were corrected just before the freeze.** Ours had promised too much. For oc and Crawl4AI a limit with PDF files was added. The evaluator objected that touching rivals' descriptions so late could look like steering. The lead of the run decided that one standard holds for all.
- **The command log was repaired after the freeze**, before the first session. Two commands started at the same instant could make one fail without a trace. In simulated sessions, 6 of 24 lost a command before the repair and 0 of 24 after it. Peep, the tasks and the grading were not touched.
- **Some promised intervals came late.** For session results the plan asked for an exact interval over tasks and one that resamples whole sessions, with the wider one to decide. A first version of the results had only Wilson intervals. The evaluator added the promised ones later on 26 December, knowing the results, and the lead of the run recounted them. The exact one is the wider one everywhere. No answer was graded again, and no target or result changed.

### Questions that are used up

**The replays release 32 of the 419 held-back questions, and 101 are retired with them.** Whoever reads the 32 also knows their pages. So we retire every question about the same 32 sources, which are 101 questions on 33 pages. The 69 that aren't shown are not in the replays. The other 318 are about other sources, and we haven't released them.

**7 of those 318 are used up all the same.** Both questions that stand almost word for word in Peep's source are among them. We leave out all 5 questions about their 2 sources, and 2 more about the source of the text in our practice file. That makes 108 questions on 35 sources that must not carry a future claim about sources Peep hasn't met. The remaining 311 need a fresh review before they do, and we don't promise that all of them pass.

This came after the measurement. It changes no score and no denominator above.

## Limits

- **We made Peep, and we ran this.** Nobody outside has repeated it.
- **One family of models.** Claude Opus 5.6 wrote the questions, reviewed the scores and ran the sessions, and Claude models helped to build Peep. Mistakes that they share would not show.
- **One computer, one day,** and one level of effort in the sessions.
- **Saved copies lack what a page loads later by script**, which can hurt readers that run a browser.
- **The pages are public, stable and mostly text**, chosen before any reader ran on them. Pages behind a login, a refusal or a bot check were left out.
- **The scorer wants the page's words.** A correct paraphrase counts only if the reviewer found its wording there.
- **One call isn't a conversation.** What Peep finds when asked again was not measured on the held-back questions.
- **Small groups are small.** Results by kind of page were not planned as separate tests.

## Check it yourself

You need [Bun](https://bun.sh/docs/installation) and this repository, and no network. From its top folder:

```sh
bun study/check.js
bun benchmark/run.js --only peep
```

The first works without the private records. It does this:

- **Recounts the sessions** from [replays.json](replays.json): grades before and after review, commands, refusals, first picks, returns, switches, medians, and the intervals over tasks and sessions.
- **Compares the two replay files.** Every session in replays.md has to follow from replays.json, character by character, apart from two spaces at the end of one line. Both have to have the checksums in [counts.json](counts.json).
- **Works out the arithmetic** of the 419 questions from counts.json: sums, shares, sign tests, and the exact and Wilson intervals.
- **Counts the marks of the development examples** in [examples.json](examples.json), which belong to the record linked above. A later record in `benchmark/` doesn't change them.
- **Goes through every number written in digits** in this text and at the beginning of replays.md. Each has to stand in a sentence that the check makes from the data, or in a short list of facts that the data doesn't have, such as versions and dates. It says how many of each there are in this text.
- **Looks for the credit for Crawl4AI**: the exact sentence, in view under the table of versions and the same as in the license notes, and a link to it on the front page.

**What it can't notice**, also when all checks pass:

- a false statement without a number, or with most numbers written as words
- a wrong count that stands in counts.json and here alike. The intervals by source and some values in counts.json, mostly from before the review, are in no calculation at all
- an answer or a reply changed in both replay files, once somebody has made the checksums again
- a wrong grade, a wrong redaction, or a difference between the replays and our sealed records

The second asks Peep all 23 development examples again and compares every byte with the record in `benchmark/`, which can be a later one than the study's. [With Defuddle installed](../benchmark/README.md#run-it-yourself) you can do the same for both.

**You can't run the 419 questions or the 16 sessions again from here.** The saved pages, the answer keys and the reviewer's working files aren't in this repository, and neither are the questions, apart from the 32 in the replays and the two near copies [named above](#known-faults-and-what-they-change). For the 419 you can check the arithmetic and no single result. For the sessions you can read what was asked, typed, answered and graded, with the gaps described [above](#the-agent-sessions). In the replay data, the digests of texts and replies were made with a private salt, so you can't test a guess with them. `originals_sha256` and `trace_sha256` have no salt, but they belong to private files. Only the checksum of the data itself, in `about_this_file`, is one that you can test, and the check does. The checksums of the plan are not a public registration either. Where you can't check, you have to rely on us.
