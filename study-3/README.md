# Choosing a web reader: Peep, Firecrawl Local or oc

**If your agent can filter long output, start with a reader that prints whole pages.** Peep fits when you have one address, one question and little room for the reply. Keep a whole-page reader as a fallback.

We compared the three on 27 December 2026. Agents that had already used all of them began 80 of 84 free-choice tasks with Firecrawl Local, 4 with Peep and none with oc. Peep's exit 0 means that it is confident, but the answer keys disagreed with 20 of 67 such replies.

- **Check Peep's answer on the page,** even with exit 0, and also when it says "not there".
- **We don't recommend changing any defaults because of these results.**

We make Peep and ran this comparison ourselves. The scores are [automatic matches, not reviewed accuracy](#limits).

## Single replies

We asked 261 questions about 96 saved public pages, one call per question and reader. The pages answer 187 of them fully, 24 partly and 50 not at all. A full answer includes conditions such as surcharges and deadlines.

| Automatic matches | New Peep | Released Peep | Firecrawl Local | oc `raw` |
| --- | ---: | ---: | ---: | ---: |
| Everything needed was printed, of 187 | 123 (66%) | 126 (67%) | 185 (99%) | 163 (87%) |
| Same, questions with a condition, of 112 | 65 (58%) | 67 (60%) | 110 (98%) | 93 (83%) |
| Everything needed in the first 6,000 bytes, of 187 | 123 (66%) | 126 (67%) | 116 (62%) | 72 (39%) |
| Fact printed, but a condition missing | 15 of 153 | 15 of 156 | 0 of 207 | 0 of 178 |
| Exit 0 and the key agrees, of 187 | 47 (25%) | 51 (27%) | n/a | n/a |
| Same, questions with a condition, of 112 | 25 (22%) | 25 (22%) | n/a | n/a |
| Exit 0, but the key disagrees | 20 of 67 (30%) | 23 of 74 (31%) | n/a | n/a |
| Warning, but everything needed was printed | 76 of 173 | 75 of 166 | n/a | n/a |
| "Not there", but the key disagrees | 4 of 11 | 4 of 11 | n/a | n/a |
| Page couldn't be read, of 261 | 10 | 10 | 0 | 35 |
| Estimated tokens, one reply for each of 261 questions | 122,387 | 131,860 | 1,975,692 | 1,713,341 |
| Median time for the first question on a page | 893 ms | 804 ms | 257 ms | 523 ms |

Firecrawl Local and oc print the page without judging the answer, so some rows don't apply to them.

- **Whole pages held more.** Only Firecrawl Local printed everything needed on 63 questions, only the new Peep on 1. Within the first 6,000 bytes it was 38 and 45.
- **Peep printed far less.** On the 122 questions where both printed everything needed, the new Peep used 56,880 estimated tokens and Firecrawl Local 723,758.
- **The new Peep showed no gain.** It had a confident match on 1 question where the released version had none, and the reverse happened on 5. That doesn't show that the two perform equally.
- **A crude keyword script** gave 259 confident replies. The keys agreed with 85, more than for Peep, and disagreed with 174.

Tokens are estimated as bytes divided by 4. The table counts a whole page again for every question about it. With each page counted once, Firecrawl Local printed 718,694 tokens and oc 639,592. Times come from one run on one laptop, without network delays.

## Agent tasks

Claude Opus 5.6 worked on 200 tasks in 20 sessions. In some sessions it could use all three readers, under neutral names. It had to try each one on a set task before it could choose freely. In the other sessions it had only one reader. The Peep in these sessions was always the new version.

| Automatic matches | All three readers | Only Peep | Only Firecrawl Local |
| --- | ---: | ---: | ---: |
| Sessions | 12 | 4 | 4 |
| Answers that match the key | 117 of 120 | 38 of 40 | 39 of 40 |
| Reader commands | 282 | 226 | 48 |
| Reader commands per task | 2.4 | 5.7 | 1.2 |
| Bytes printed by the readers | 3,798,002 | 329,023 | 1,247,344 |
| Largest context per session, median tokens | 85,195 | 83,866 | 84,130 |
| Session time, median | 86 s | 108 s | 77 s |

Reader commands include one that was refused. Other commands, such as fetching the next task, aren't counted.

- **Each reader alone, on the same tasks:** 37 answers matched with both, 1 only with Peep and 2 only with Firecrawl Local. That is too little to rank them or call them equal.
- **Less output didn't bring a clearly smaller context.** Peep needed more commands, and agents seem to have filtered most of Firecrawl Local's pages.
- **Agents often added a second reader after Peep:** on 9 of 12 set tasks that began with it, against 1 of 12 for Firecrawl Local and 5 of 12 for oc.

## Limits

- **No reviewed scores.** Independent judges worked on a blind review. The original process couldn't substantiate one decision, and separate attempts to confirm the judgments still disagreed on one item. We stopped there and applied none of them. Automatic matches can be wrong in both directions.
- **No formal verdict.** Two of our targets were at least 19 more confident matches than the released Peep, and at least 42 of 84 free tasks begun with Peep. The unreviewed counts were 4 fewer and 4 of 84.
- **Few sessions.** The free choices come from only 12 sessions. The 95% interval for Peep's share is 0% to 11%. For confident replies that the keys disagree with, it is 20% to 42% for the new Peep and 22% to 42% for the released one.
- **One model family and one author's choice of pages.** Claude models wrote and checked the questions, helped to build Peep and did the tasks. The pages are mostly text.
- **Possible exposure.** Others working on Peep could have read a list of candidate addresses with 72 of the pages, but no questions or answers. We found no sign of use, but can't rule it out. The new Peep had confident matches on 31 of 137 questions from those pages and 16 of 50 from the other 24. The keys disagreed with 15 of 46 and 5 of 21 confident replies.
- **Void questions.** We dropped 3 of 264 after a check of the answer keys.

## Versions

| Reader | Measured version |
| --- | --- |
| New Peep | [`5b92260`](https://github.com/thatmike1/peep/tree/5b9226007f8aa42b01e305090fa84af95d84cc5d), run from source |
| Released Peep | [`86cc3d1`](https://github.com/thatmike1/peep/tree/86cc3d17cc4ef744fa77c3b6f71b4969cedd0d7a), run from source |
| Firecrawl Local | 0.1.1 |
| [oc](https://github.com/only-cli/oc) | 0.5.8, with `raw` for the single replies |

## Check the numbers

```sh
node study-3/check.mjs
```

This recalculates percentages and sums from [totals.json](totals.json) and compares every number on this page. It doesn't repeat the comparison or show that the totals are right. The pages, questions, answer keys and session records aren't public, and the agents' choices can't be reproduced.

You can rerun [23 open examples](../benchmark/README.md) and read every reply. They are a separate set, and we could see them while developing Peep.

The [earlier study](../study/README.md) is a frozen report with its own questions and its own version of Peep.
