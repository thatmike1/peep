# Keeping the owner of a fact

## How I measured it

I saved 30 public pages in Chromium on 31 December 2026. There are 27 rendered DOM copies (including script-built pages) and three original PDFs, 13 pages in Czech and 17 in English. I checked the facts in the browser, including the PDF pages, and wrote two questions and two literal searches per page. The set includes real prices, discussions, schedules, long tables and the W3C tutorial's example data. The split was by page during collection, with 20 to work on and ten set aside, not a random sample. The initial reading and writing of keys for the ten came before any code changes. I ran the old reader on them without displaying any scores or outputs.

The keys in `context-check/dev.json` and `context-check/hold.json` include URLs, capture times, byte lengths and SHA-256 checksums. The dated copies (about 13 MB) and full runs are local in `context-check/.local/`. This keeps third-party pages and live markup out of Git. A new fetch of the same URL can give different data.

- One trial is one full CLI reply. The score asks for every fact fragment on one line, with all owner fragments in that hit or in the focused passage's heading, title and two preceding lines. A gap resets the lead-in. All required conditions must also appear in the reply. Matching ignores case, spacing and most punctuation. Warnings repeating a question do not count.
- This measures evidence and proximity. It can miss a column heading more than two rows back and it cannot prove the price was read from the right column. I also check attribution against the browser copies. A wrong owner means showing the fact under an incompatible heading, column, speaker or date. A missing label is a miss. A repeated value under its own correct heading is fine. The runner flags possible collisions with other owners for review.
- Size includes all UTF-8 bytes printed on both streams, including Peep's local path, copy notices and warnings. I used Bun 1.5.0, local files, the default output limits and no model. Each run needs a fresh name.

```sh
bun context-check/run.js dev trial
bun context-check/run.js dev passages --json
bun context-check/run.js hold check
bun context-check/benchmark.js
```

The last command needs no private copies. It replays the 23 public questions against the original evidence checks and reports changed bytes, missing or added evidence, exit changes and differences on absent questions. The original benchmark record stays available for comparison.

I added a separate check after the development score reached 80. With `--json`, owner and conditions need to appear in the same hit or passage as the fact. A note printed separately only counts when it explicitly names the fact's source line in `applies_to`. `primary` counts whether a complete result has the value on an answer or closest line, which can still be uncertain. The first scoring rule stays unchanged.

## Attempts on the 20 development pages

Each search and focused column counts complete answers out of 40. The bytes cover all 80 calls.

| Attempt | Search | Focused | Fact / with owner | Bytes | Median bytes |
|---|---:|---:|---:|---:|---:|
| Original `1433767` | 7 | 24 | 70 / 35 | 76,994 | 580.5 |
| Owners, table fields, list and post labels | 26 | 25 | 70 / 60 | 82,498 | 679 |
| Stop at main title, drop duplicate labels, accept blank table corner | 27 | 25 | 70 / 61 | 81,652 | 654 |
| Bring missing structural lines into both answer paths | 27 | 27 | 70 / 62 | 82,607 | 654 |
| Give the added labels their section's display order | 27 | 27 | 70 / 62 | 82,399 | 654 |
| Match explicit and local footnotes in both views | 30 | 27 | 70 / 62 | 84,636 | 714.5 |
| Match named eligibility rules and local restrictions | 32 | 27 | 70 / 62 | 84,843 | 714.5 |
| Keep filtered tables intact and expand wide hits by cell | 34 | 29 | 74 / 66 | 85,677 | 714.5 |
| Repeated price boxes and their local restrictions | 35 | 29 | 76 / 68 | 86,697 | 748 |
| Match a named price field and a rule about the same channel | 36 | 29 | 76 / 68 | 84,887 | 736.5 |
| Resolve named panels and separate fares from other purchases | 36 | 30 | 76 / 69 | 84,575 | 714 |
| Join a dated forum post to its adjacent profile | 37 | 30 | 76 / 70 | 85,653 | 714 |
| Treat the speaker, date and clarification as one question | 37 | 31 | 77 / 71 | 79,333 | 691 |
| Align PDF price columns, legends and supplements | 38 | 31 | 77 / 72 | 78,756 | 691 |
| Separate columns of notices, match a named row and column | 39 | 32 | 78 / 73 | 79,672 | 699 |
| Find a measured item in the named list | 39 | 33 | 80 / 74 | 77,888 | 699 |
| Use the selected definition or list label as a subheading across a gap | 39 | 36 | 80 / 77 | 78,026 | 699 |
| Answer a follow-up from the item and its matching note | 39 | 36 | 80 / 77 | 74,517 | 680.5 |
| Match dated introductions to a named table column | 40 | 37 | 80 / 77 | 75,326 | 680.5 |
| Match the requested row, column and group or caption together | 40 | 38 | 80 / 78 | 73,895 | 677.5 |
| Use strong existing word forms to match independent row and column names | 40 | 40 | 80 / 80 | 72,721 | 676.5 |
| Count only conditions printed on this search page when dropping duplicates | 40 | 40 | 80 / 80 | 72,721 | 676.5 |
| Repeat record headers and notes per group, isolate hidden runs | 40 | 40 | 80 / 80 | 72,721 | 676.5 |
| Stop a prompt or implicit label at visibility, speaker and quotation boundaries | 40 | 40 | 80 / 80 | 72,721 | 676.5 |
| Restore explicit links from buttons to folded answers | 40 | 40 | 80 / 80 | 72,721 | 676.5 |
| Recognise duration plus a second unit on a price card | 40 | 40 | 80 / 80 | 73,225 | 676.5 |
| Match panels to the actual control and carry the outer filter | 40 | 40 | 80 / 80 | 75,794 | 677.5 |
| Rank each matched filter level independently | 40 | 40 | 80 / 80 | 73,702 | 676.5 |
| Split a wrapped PDF price column by printed baselines | 40 | 39 | 79 / 80 | 73,797 | 676.5 |
| Keep a short table caption in the heading across rows | 40 | 40 | 80 / 80 | 73,939 | 676.5 |
| Print a restated section and year once | 40 | 40 | 80 / 80 | 73,675 | 676.5 |
| Use one named variant when both answers agree | 40 | 40 | 80 / 80 | 73,506 | 676.5 |
| Attach explicit column definitions and provisional warnings | 40 | 39 | 79 / 80 | 74,724 | 676.5 |
| Match a literal row code and column, compare their words together | 40 | 40 | 80 / 80 | 72,933 | 671 |
| Decline a code seen with a missing value in another table | 40 | 40 | 80 / 80 | 72,933 | 671 |
| Attach a time follow-up to the same observation | 40 | 40 | 80 / 80 | 71,785 | 671 |
| Pair wide rows with their fields in focused text | 40 | 40 | 80 / 80 | 71,821 | 671 |
| Require the named product or rate, and the price column actually matched | 40 | 40 | 80 / 80 | 71,821 | 671 |
| Keep proof options and the consequence of missing documents | 40 | 40 | 80 / 80 | 72,026 | 671 |
| Match marks and links to cells, including spans | 40 | 40 | 80 / 80 | 72,026 | 671 |
| Match a named audience and sales channel in a shared cell | 40 | 40 | 80 / 80 | 71,209 | 671 |
| Keep the key and column when a single cell exceeds the excerpt | 40 | 40 | 80 / 80 | 71,209 | 671 |
| Narrow a fare by a repeated table label and price class | 40 | 39 | 80 / 79 | 69,213 | 648 |
| Keep the caption over the gap and a blanket discount exclusion | 40 | 40 | 80 / 80 | 69,410 | 648 |
| Keep discussion subjects and precise times through a continuation | 40 | 40 | 80 / 80 | 69,410 | 648 |
| Stop row spans at body boundaries and retain long and zero spans | 40 | 40 | 80 / 80 | 69,410 | 648 |
| Keep the visible table open while reading a hidden grid | 40 | 40 | 80 / 80 | 69,410 | 648 |
| Keep a named follow-up column in the first answer’s row | 40 | 40 | 80 / 80 | 68,840 | 644.5 |
| Join a wrapped printed title and distinguish a rate from a clock time | 40 | 40 | 80 / 80 | 68,742 | 644.5 |
| Both readers point to the same paragraph | 40 | 40 | 80 / 80 | 67,114 | 635.5 |
| Keep other sections with booking rules | 40 | 40 | 80 / 80 | 67,114 | 635.5 |
| Find a named bullet under the section that owns it | 40 | 40 | 80 / 80 | 65,357 | 622 |
| Check the exact phrase, version and explicit scope of that bullet | 40 | 40 | 80 / 80 | 65,226 | 622 |
| End a group label at the end of its table body | 40 | 40 | 80 / 80 | 65,226 | 622 |
| Respect explicit row and column labels in HTML and ARIA grids | 40 | 40 | 80 / 80 | 65,226 | 622 |
| Take the date and named year from the same labelled table | 40 | 40 | 80 / 80 | 64,726 | 614 |
| Keep a selected table value when checking the noun in a caption | 40 | 40 | 80 / 80 | 64,726 | 614 |
| Find a dated, unquoted statement about a named project | 40 | 40 | 80 / 80 | 64,726 | 614 |
| Keep a short tariff when the service is named but the class is unclear | 40 | 40 | 80 / 80 | 64,726 | 614 |
| Keep conditions in their own passages and link shared ones by ID | 40 | 40 | 80 / 80 | 64,726 | 614 |
| Keep other eligibility groups in the same short list | 40 | 40 | 80 / 80 | 64,726 | 614 |
| Exclude a condition naming a different section from that list | 40 | 40 | 80 / 80 | 64,726 | 614 |
| Match a quantity written in words to the same row as both names | 40 | 40 | 80 / 80 | 64,726 | 614 |
| Warn when the named combination has a different quantity | 40 | 40 | 80 / 80 | 64,726 | 614 |
| Match a buyer and admission column before looking for proof | 40 | 40 | 80 / 80 | 64,726 | 614 |
| Keep the notes marked on the named price or channel | 40 | 40 | 80 / 80 | 63,984 | 614 |
| Keep short middle headings and both ends of a long heading | 40 | 40 | 80 / 80 | 63,984 | 614 |
| Narrow a repeated heading by group and words in its own paragraph | 40 | 40 | 80 / 80 | 62,073 | 597 |
| Require matching ancestors even for a uniquely named month | 40 | 40 | 80 / 80 | 62,073 | 597 |
| Match both sizes on a price card and keep its own fields | 40 | 40 | 80 / 80 | 62,073 | 597 |
| Match inflected durations and keep a named restriction on every eligible card | 40 | 40 | 80 / 80 | 62,073 | 597 |
| Reserve space for each alternative and all its own conditions | 40 | 40 | 80 / 80 | 62,073 | 597 |
| Check the other answer path when just one fare has a footnote | 40 | 40 | 80 / 80 | 62,073 | 597 |
| Match inflected names in a two-column tariff, requiring every word | 40 | 40 | 80 / 80 | 62,073 | 597 |
| Link a rule that was selected as its own passage to its source line | 40 | 40 | 80 / 80 | 62,073 | 597 |
| Print a heading spanning a run of values once | 40 | 40 | 80 / 80 | 61,533 | 597 |
| Use explicit cell references inside a single table header | 40 | 40 | 80 / 80 | 61,533 | 597 |
| Read declared heading levels, grid spans and the boundary of an inserted panel | 40 | 40 | 80 / 80 | 61,533 | 597 |
| Honour a lone bold or referenced label, keep hidden IDs with their text | 40 | 40 | 80 / 80 | 61,533 | 597 |
| Keep the list finishing a requirement or naming the preceding fare | 40 | 40 | 80 / 80 | 61,533 | 597 |
| Restore the parent after leaving a named group | 40 | 40 | 80 / 80 | 61,696 | 597 |
| Skip link-only navigation and share the rule with --more | 40 | 40 | 80 / 80 | 61,696 | 597 |
| Stop at a new table after an eligibility list | 40 | 40 | 80 / 80 | 61,696 | 597 |
| Match other service names in shared restrictions | 40 | 40 | 80 / 80 | 61,696 | 597 |
| Index local and shared rules by section | 40 | 40 | 80 / 80 | 61,696 | 597 |
| Let a marked note give a price column a second name | 40 | 40 | 80 / 80 | 61,696 | 597 |
| Keep a matching follow-up with the statement it qualifies | 40 | 40 | 80 / 80 | 61,696 | 597 |
| Index note targets and reject duplicate fragments | 40 | 40 | 80 / 80 | 61,696 | 597 |
| Link a note hit back to its sole source | 40 | 40 | 80 / 80 | 61,696 | 597 |
| Keep conditions within disclosure panels and fieldsets | 40 | 40 | 80 / 80 | 61,696 | 597 |
| Use the visible name of an explicitly labelled region | 40 | 40 | 80 / 80 | 61,696 | 597 |
| Inherit visible parent groups in nested summaries and definitions | 40 | 40 | 80 / 80 | 61,696 | 597 |
| Remember which passage brought each condition into an answer | 40 | 40 | 80 / 80 | 61,696 | 597 |
| Group leftover context by the section it came from | 40 | 40 | 80 / 80 | 61,696 | 597 |
| Try Czech age forms with a global child synonym (rejected) | 40 | 40 | 80 / 80 | 62,202 | 606.5 |
| Match inflected passenger names within age bands and check the class | 40 | 40 | 80 / 80 | 61,696 | 597 |
| Match a measured option under its own price heading | 40 | 40 | 80 / 80 | 61,696 | 597 |
| Keep the requested year and schedule when the event name is incomplete | 40 | 40 | 80 / 80 | 61,696 | 597 |
| Keep both flag branches and the version in the named method’s definition | 40 | 40 | 80 / 80 | 61,696 | 597 |
| Match a named list, measured amount and preparation or substitution together | 40 | 40 | 80 / 80 | 61,696 | 597 |
| Read singular Czech passenger names and the ages under a generic table header | 40 | 40 | 80 / 80 | 61,696 | 597 |
| Try combining an age heading with its proof list (too eager) | 40 | 40 | 80 / 80 | 61,452 | 597 |
| Require the named proof list, age band and distinguishing exception together | 40 | 40 | 80 / 80 | 61,120 | 597 |
| Keep proof options and their marked conditions together under a limit | 40 | 40 | 80 / 80 | 61,120 | 597 |
| Try boosting local labels during ranking and same-item checks (rejected) | 40 | 40 | 80 / 80 | 61,120 | 597 |
| Use local labels to filter extra prices only | 40 | 40 | 80 / 80 | 61,120 | 597 |
| Match a measured size and named field with the model and test conditions | 40 | 40 | 80 / 80 | 61,120 | 597 |
| Match a named price list and its item regardless of item order | 40 | 40 | 80 / 80 | 61,120 | 597 |
| Keep parallel fees for the named item when the group remains uncertain | 40 | 40 | 80 / 80 | 61,120 | 597 |
| Require evidence for missing filler words across sections | 40 | 40 | 80 / 80 | 61,120 | 597 |
| Keep weak words from attracting unrelated secondary passages | 40 | 40 | 80 / 80 | 61,120 | 597 |
| Stop gap filling at the label of a new list | 40 | 40 | 80 / 80 | 61,120 | 597 |
| Match timetables by name and keep notices with the right day | 40 | 40 | 80 / 80 | 61,120 | 597 |
| Match a named list and entry together, including non-price values | 40 | 40 | 80 / 80 | 61,120 | 597 |
| Use the current column headers and three matching labels for text cells | 40 | 40 | 80 / 80 | 61,120 | 597 |
| Keep a missing price or blank field with its own label | 40 | 40 | 80 / 80 | 61,120 | 597 |
| Recognise an empty list or a table with just headers | 40 | 40 | 80 / 80 | 61,120 | 597 |
| Index named timetable notices, allowing more than one place per notice | 40 | 40 | 80 / 80 | 61,120 | 597 |
| Keep conditions with digits under the named price list | 40 | 40 | 80 / 80 | 61,120 | 597 |
| Protect hidden fields, short expanded answers and independent departures | 40 | 40 | 80 / 80 | 61,120 | 597 |
| Use a parent heading to choose between repeated prices and preserve alternatives | 40 | 40 | 80 / 80 | 61,120 | 597 |
| Check the unchanged baseline again after midnight | 7 | 24 | 70 / 35 | 76,994 | 580.5 |

The five original collision flags were two sets of bank holidays shared by several countries, the cake title on two frosting searches, and a nearby reference to another Python method. Those were missing or distant labels. Two focused currency replies also put the correct exchange-rate heading under a stray navigation heading, “Výzkum”.

Showing every ancestor extended the navigation error to both currency searches (four affected replies, up from two). Restarting the outline at the main title fixed all four. That pass also put the W3C contact under the second set of company names. The four remaining collision flags were two holiday searches, two different cells containing 43 on the W3C page, and the Python reference. I found no wrong assignments among them.

The first focused pass gained the exchange-rate date and the precise date of a book recommendation. On replies ordered by relevance it could leave a caption at the end of the answer. Giving it the rank of the section put it back above the row and saved 208 bytes. The two-row scoring window still misses a correct but more distant column heading in the Rome example. The extra flag there is the Paris apartment count, also 43.

The card pass put the 90-minute ticket and its exclusions together. Naming the channel recovered the separate SMS train restriction but still returned both discounted and adult tickets under the same heading. Matching the panels to visible controls distinguished the two. The focused adult reply fell from 1,908 bytes originally to 407 bytes. It still marks the applicability of the price as uncertain.

The forum profile pass gained one search and lengthened two responses. Matching a distinctive phrase in the original speaker’s words and keeping a named clarification together brought the Hacker News answer down from 3,562 to 1,310 bytes and recovered the missing word. An indirect link between a claim and a clarification is still marked uncertain.

The new castle collision is real repetition. On page 1, 300 Kč is both the main circuit’s discounted fare and the adult fare for the permanent exhibitions. Checking the coordinates confirmed both labels. The deposit was below the rental on the page but after all the guided tours in the text stream.

The PDF reader initially needed a ninth internal marker for the notices, which failed the marker-count test. Encoding ordinary text at the page edge with the two existing marks fixed it. The notice about student status is now attached to the discounted 300 Kč, with its own ID. The other 300 Kč occurrence has no such attachment.

Measured list items recovered the two ingredient amounts. The label on the last ingredient was separated from its line by a gap, and the second question about a substitution still brought several kilobytes of instructions.

Two Python definitions and one list now carry their names across a cut. A paragraph introducing a Czech list cost another 132 bytes as a heading. Long introductions stay in the body in subsequent runs.

The population date lives above a subheading and hundreds of rows away. I carry that dated statement with the table row when it names a column. This also costs a little space on a query about another column in the same row.

Two versions of the same accommodation table have the same prices. Keeping both matching Rome rows while dropping Paris and the tutorial text cut the focused reply from 1,895 to 464 bytes.

The inflection index already knows that “psa” can refer to “psi” and “indonéské” to “Indonesie”. Requiring independent row and column matches recovered those two lookups without a dictionary of venues or countries. The replies stay uncertain. All 80 development trials now pass the proximity test, so further checks concentrate on false attachments, omissions under limits and cost.

At a 200-character limit, a student rule could be deferred to the next page because it too matched the query. A failing two-page test now passes. Default-size practice replies did not change.

Two continuations lost the outer heading or the list’s name in records. The same view could use a hidden header and mix hidden names into a visible record. Four added record checks pass, as do the existing table, grid and feed checks.

Two reproductions showed an obsolete hidden question or a question in the menu attached to a public price. Neither can now supply its label. An open details summary still can.

The previous change broke three existing FAQ checks. An explicit control can label its own folded panel even when their visibility differs. All three are green again, and the new check confirms that the label ends with the panel.

Checking every Prague 90-minute hit found six with a second dimension between duration and price. All 14 now give named fares, up from 8. The first implementation failed four of seven focused card tests with a variable shadowing the rank map. After renaming it, one still mixed restrictions from adjacent zones. Excluding the neighbouring card from supporting evidence fixed that one too.

Matching control text anywhere on the page could expose a hidden filter. Using the source position prevents that. A panel name can include both an area and an audience. Counting a match against either equally grew one reply from 407 to 2,526 bytes by admitting other audiences. Preferring a match to both brought it down to 434 bytes. All 14 Prague hits now identify the area. A fare class behind a hidden control can still be missing.

One PDF had five memory sizes in a cell and five prices in the next. Even the old “complete” reply required counting to find the corresponding price. The baselines now give `8GB | $175` as one row. The focused answer still showed five separate rows. Its caption moved four lines away and the proximity check failed.

A redundant section title on UK holiday calendars cost 264 bytes over two replies. An incidental substring such as US in BONUS no longer suppresses its owner.

The two existing readers already chose the same size. Taking the short one when they agree and retain the same conditions cut the PDF reply from 346 to 177 bytes. It still reports the unreadable image page.

Both station searches now say that the readings are unverified and that the time is local and marks the end of the interval. One focused answer picked up two other rows and put the requested station too far from the headings.

Matching the code and field together removed the extra stations (1,627 to 985 bytes) and unrelated currency notes and menus (1,638 to 489). The replies still ask the reader to check the selected column.

A repeated code with a blank in one period used to choose the other period. The ambiguity test and six other checks on identifiers, missing fields and dates now pass.

The Holešovice question now keeps the reading and the time on one station row, cutting 2,335 bytes to 1,187. A repeat of the name, a missing time or a second named station blocks this shortcut.

Both 16-column observation replies now have the label directly beside each reading for 18 bytes each. A shared, repeated or incomplete head stays in its original grid. JSON still quotes the source row with its ID.

Additional checks found five wrong attachments in five pairs sharing an initial word, such as a student day pass and student parking permit. Now 0/5. Matching an adult price also no longer attaches a student-only rule from the other column. Losing accidental matches on a word after a comma dropped a real consequence on one unscored transit example.

The transit exception is recovered by the list structure. A search for the free trip now quotes both accepted IDs and what happens without proof, once each. The student hit also carries the inspection rule.

With a shared expiry note and two different price notes, each price previously carried all three. Now each has its own two. A row-spanning link survives on the next row and a linked note in one column no longer hides a plain star in another.

The zoo’s student e-ticket reply went from 2,201 to 1,384 bytes. It lost the parking and dog rates and kept the two ticket prices, the proof requirement and the time-limited discount at the box office. The annual ticket note still comes with the whole row.

Two tests with a very long cell or row name went from 0/2 to 2/2. Neither occurs in the development questions. The shortened values are marked separately from the original match text.

The two real cave questions lost 1,996 bytes of other rates and disclaimers. The first had an ellipsis between the route and the price, so it lost an owner in the score. It also lost a sentence about combining discounts outside the original rubric. I kept neither omission as a saving.

The two real cave replies are now 602 and 409 bytes, down from 1,349 and 1,562. The reduced price has the April–October season, eligibility, proof and the rule on combining offers. The other price has the high-water condition. The annual ticket note on the zoo row still shows.

In a four-hit discussion with two topics, all four hits had lost their subject. They now keep it. A continuation starting at the nested reply still shows its topic. The original book and hobby questions have only one page topic each and did not grow.

Three new span tests went green. A label used to leak from one body to another, and row 80 had lost its group. An extreme test keeps all 1,000 following cells and the next table intact, falling back to plain text in the oversized group.

Three intervening hidden runs lost the visible column names in search. Separating them fixed 3/3 but the hidden record could come last. Sorting by original position also fixed continuation order. The optional 744-case retrieval run still has exactly the original 130 known misses.

The cube reply went from 792 to 222 bytes. The field was present before, but JSON treated another event as an answer to the same follow-up too. In three invented tables the second answer pointed at another player or season in 3/3, now 0/3. A missing value stays empty. This required looking past the text score.

In a short fixture and the castle PDF, indexing the hyphenated word alone left 0/2 rental durations recognised. The price had been stripped out as a number from the question. Keeping the printed hyphen and recognising hours after the currency and slash fixed 2/2. The real first part now says answered, the deposit stays visible and uncertain. A clock time alone does not count.

The hearing loop reply went from 2,200 to 572 bytes and the second part points to the specific alternative. The first cut dropped a separate booking rule in 1/2 follow-up checks. Protecting restrictions kept both rules without bringing back unrelated sections on the theatre page.

The Firefox change now points at the bullet under Fixed, previously shown as context for a different entry under Changed. The first variant made a stated scope uncertain. Matching the scope as written kept the macOS follow-up answered. Separately, a split word in the index had made that check miss 1/2 explicit scopes.

On a separate table, a named body and a second body with no name used to get the same ferry label. Three layouts (including a footer) now keep the column headings without the wrong label in both search and records. Focused text repeats the table title at this boundary.

Two tests that failed on explicit headers now pass. For instance, a strongly marked blank "Adults" fare no longer makes the next Students fare appear to be for adults.

Added a secondary check of 40 alternate questions on development pages after the original prompts saturated. Same gold facts, owners and conditions. Original Peep got 22/40 on these (49,613 bytes, median 1,246), then 33/40 (47,197, median 1,174) on `79b51e3`. Requiring the actual date to be in the table for the requested year fixed a confident 2026 answer to a 2027 question. Now 34/40 (47,266, median 1,174), with the date marked for checking.

The second wording for a supplier lookup kept the caption and lost the contact row in a late answer check. It now shows the matched cell with the current column. Alternate prompts 35/40, 47,355 bytes, median 1,174.

A Czech forum question with the request for author and date at the end now finds the original comment, ignoring two later quotations. Alternate prompts 36/40, 47,257 bytes, median 1,174.

Both the eligibility list and the small fare table under the no-boat caption were needed. Alternate questions 37/40, 47,193 bytes, median 1,174. This first version put all four qualified lines in the first JSON passage, even though they belonged to the second or third fare.

Same alternate score and bytes. Four of four notes on that tariff now have the right parent. Two distinct marked footnotes used to be grouped under the first price. Each now stays with its own price, and one shared note points to both. The 100-character check drops a missing row’s note with it.

The child tariff had three groups, including cardholders over 15. Only two survived the original rules. All three are now under the same price. Alternate prompts 37/40, 47,226 bytes, median 1,174. Initially a condition naming another section could also get back in.

Four controls (neighbouring section, second price, hidden line, long paragraph) stay out. Alternate prompts 37/40, 47,219 bytes, median 1,174 after shortening the warning for a tariff.

Alternate prompts 38/40, 46,428 bytes, median 1,105.5. The JPY reply shrank from 1,274 to 483 bytes. In a separate test, “one hundred” stopped choosing 700 when the 100 row was present. Removing it still let the reader claim 700 as an answer.

Same alternate score and bytes. A missing pack size now shows the actual quantities with a warning and no asserted answer. Two previous count follow-ups still pass.

Alternate prompts 39/40, 46,456 bytes, median 1,105.5. The Czech zoo price and proof replace guidance about a dog. Three English variants that asserted a pet vaccination requirement for a student now show that student’s own card requirement. A season-pass note still came too.

Alternate prompts 39/40, 46,032 bytes, median 1,101.5. The student e-ticket answer went from 1,384 to 799 bytes. In a split price field the first try fixed literal hits but not confident focused answers. Reusing the column when both readers pick the row fixed desk, e-ticket and season-pass replies. The 744-case comparison still has precisely the original 130 known misses.

Same alternate score and bytes. Two deep fares recover their season in search and records. The first attempt still cut December off during parsing. The HTML and Markdown paths now preserve the suffix inside the existing limit, with the original title available in full text.

Alternate prompts 39/40, 43,551 bytes, median 1,002. In two small examples the first pass selected 0/2 sections. Indexing the actual headings of the current view and applying the choice before adding neighbours fixed 2/2. July hours shrank from 1,109 to 500 bytes and the regional child fare from 1,858 to 556. This version could choose a month in another town.

Same alternate score and bytes. A question naming Bath and a month found only in Parma no longer singles out Parma. All 121 grouping tests passed.

Same alternate score and bytes. A 60-minute, two-zone request used to pick only the 30-minute fare. If there is no such combination, it shows the labelled alternatives with a warning. The first JSON result placed both durations in the second passage. Tying the existing labels to their fields fixed 2/2 card passages in the focused check.

Alternate prompts 40/40, 42,629 bytes, median 1,002. The last fare question went from 2,128 to 1,206 bytes. An ambiguous request now shows five labelled groups and their own rules. A two-part example initially returned nine mixed passages. Both parts now carry the same five IDs. The 744-case comparison still has precisely the original 130 known misses.

Ten limits from 100 to 400 on a five-price page kept 30 complete groups but showed 20 more without their rules. Reserving them together kept 30 complete and 0 detached. Alternate prompts 40/40, 42,629 bytes, median 1,002.

Same alternate scores and sizes. Dropping the requirement for a note on every fare alone failed the one-note ferry test. After passing row links to both limiters it and the two-note test pass.

Alternate prompts 40/40, 42,558 bytes, median 1,002. One tour went from 942 to 871 bytes. The earlier tariff lookup missed the inflected name. A single unmarked paragraph before a list still failed to introduce it, unlike one ending in a colon.

No change to the plain replies, including 40/40 alternate questions in 42,558 bytes. JSON went from 79 to 80/80 (231,269 to 231,510 bytes) and 37 to 40/40 alternate (211,512 to 211,857). First draft shadowed the section function and failed 5/5 checks. A second draft lost a date when duplicates were hidden (4/5). Corrected version passed 5/5. Six and seven notes gained links, all resolved to returned lines.

Two searches saved 240 and 300 bytes without changing a field, position or result count. Five focused tests passed after checking the original space normalization and column separator against actual CLI replies.

Alternate prompts unchanged at 40/40, 42,558 bytes. Two tests went from 1/2 to 2/2. A sparse or reordered row now keeps its declared columns and footnotes when all references resolve uniquely. Missing, duplicate or external IDs retain the source grid.

Alternate prompts unchanged. First grid check 0/2 before, 2/2 after. Two harder cases failed. A panel name on the saved discussion reached 71 blocks, of which 67 were outside. With the panel boundary and short-fragment fix, just its four blocks carry the name, 0 outside. All three checks and 88 existing adapter and PDF cases passed.

Both new checks failed at first. With an explicit reference, a hidden label’s ID migrated to the next visible label. This also put an unrelated restriction on a price in 2/2 footnote probes. Isolating hidden anchors fixed both, along with a direct bold label inside main. Three related tests passed. Alternate questions 40/40, 42,558 bytes.

Both new checks failed before and passed after. The student-card lead now brings its six fields and each field links back to the label. Of six unmarked candidate labels on development pages this picked up one real instruction. No checkbox, navigation or footer was added. Alternate prompts 40/40, 42,558 bytes. Extended retrieval has the same 130 misses.

Both passes returned 40/40 reworded, 42,804 bytes. A side panel no longer acquires the next regular departure. The first pass added two titles to navigation-only lines in absent replies. I removed those changes and used the same separator for extra passages. With that fix the benchmark is 13 full, 4 partial, 3 misses and 3 unchanged absent replies, 19,050 bytes.

Reword 40/40, 42,804 bytes. A repeated pair of tariff/list sections had one spurious rule in each of search and focus. Both now show one correct rule. Five saved seasonal prices still share one list.

Four layouts with two ferries each wrongly attached both service-specific rules to each price. All eight prices now get their own rule and the general booking rule, including the variant with overlapping service names. Mixed references to both ferries can now be omitted. On 1,200 synthetic tariffs, matching all their notes took 1,713 ms before and 660 ms with the name index, excluding parsing.

Reword 40/40, 42,804 bytes. Matching 1,200 tariffs took 35 ms with the section index. Full CLI search for € over all 1,200, median of three unpinned trials on the shared machine, 1.687 s with name indexing alone vs 0.358 s with section indexing. Same 1,200 lines with the same 1,200 conditions. This is a stress case, not a latency promise.

Reword 40/40, 42,576 bytes. The dog annual pass dropped from 1,554 to 1,326 bytes. It now includes only that pass and dog’s footnotes and goes from answered to closest. The first alias probe passed 11 checks, then I excluded repeated audience words and a count with no price question, 13 checks. The extra 744 retrieval cases stayed at 614 passes.

Reword 40/40, 41,719 bytes, median 961.5. Both readers picked the same two adjoining statements. Keeping just that passage cut the theatre reply from 1,580 to 723 bytes. It retains the training and insurance conditions. Both parts remain available and are marked uncertain.

A repeated HTML ID selected the first of two different conditions. Encoded and plain references now both fail closed. 4,000 independently linked rows retained 4,000 correct notes. Lookup took 30 ms, down from 298 ms. The first test used an invalid space in an HTML ID, then a valid URL-encoded accented ID.

Both reverse lookups originally gave the condition alone. Direct links and a labelled list now name the right ferry, the marked price and its column. Shared, removed and hidden references stay unassigned. On the saved zoo page, searching for the vaccination certificate points back to the dog row.

Reword 40/40, 41,719 bytes. In two synthetic price panels, asking about the north ferry also returned the south ferry’s sunset rule. Both details and fieldset variants now keep only the correct condition. A bare asterisk stops at these boundaries and a real link still works across them.

Reword 40/40, 41,719 bytes. Two unlabeled ferry prices now name both routes. The first version trusted empty anchors and partial spans (2/2 wrong). Matching the referenced words to the visible block rejected both. The first suppression also fell back to the preceding paragraph for a broken reference. The final version leaves it unlabeled. The repeated 744-case retrieval run had identical hits and misses.

Reword 40/40, 41,719 bytes. In the repeated routes fixture, search retained the full owner on 6/6 fares, up from 0/6. The first attempt still attached two unrelated wheelchair prices to “each” and passed on a previous hidden question. A separate set of visible group names and a scope check fixed both. 309 focused tests passed.

Reword 40/40, 41,719 bytes. In JSON, the Prague transit page printed a veteran coupon restriction with the first of four passages, despite its own heading. It now goes with the fourth. In 60 synthetic ferry questions, two misplaced qualifications fell to zero. JSON scored 80/80 (231,510 bytes) and 40/40 reworded (205,777 bytes). 339 focused tests passed.

Reword 40/40, 41,719 bytes. In 60 synthetic queries, 24 context lines grouped with a different section fell to zero. On reworded JSON, 23 such cases where a matching section was present fell to one (an unsigned forum footer, whose own path is still shown). JSON 80/80, 231,755 bytes and 40/40, 201,549 bytes. 340 focused tests passed.

Reword 40/40, 41,719 bytes. Treating the age as years of life alone still failed the first split question. Filtering the interrogative and treating every form of “dítě” as equivalent fixed the four constructed fare queries but expanded a Prague regional answer from 556 to 1,062 bytes and added irrelevant city rules.

Reword 40/40, 41,719 bytes. Restricting the normalization to age lookups restored the short Prague answer. Two conflicting class/age combinations were reported as certain. A 0.85 match cutoff caught one and 0.75 caught both. Four age lookups, four age grammar checks, four durations and both conflicts pass. No change in the 744-case retrieval run.

Reword 40/40, 40,707 bytes. The 8 GB PDF question went from 1,344 bytes to 332. Treating “pricing” as a money question everywhere left only 2/8 focused variants showing the one requested price (unchanged). Reading a named product, exact figure and case-sensitive unit in a price table brought that to 8/8. Eight conflicts and ambiguities stay out of this lookup. 301 focused tests passed.

Reword 40/40, 39,881 bytes. The UK holiday date for Wales now takes 347 bytes instead of 1,173 and identifies the word missing from the event title. Incorrect region, year, date, ambiguous title and competing exact match controls all reject the shortcut. 302 focused tests passed.

Reword 40/40, 38,114 bytes. The question about a named method with an explicit boolean argument shrank from 2,455 bytes to 688. JSON now shows the fact as a primary or closest line on 35/40 rewordings, up from 32/40 three changes ago. 303 focused tests passed.

Reword 40/40, 35,419 bytes. The two recipe replies together went from 3,397 to 702 bytes. In a separate fixture the line was still losing out to a mixing instruction until the list name and item were scored together. JSON primary or closest 36/40. 89 tests passed.

Reword 40/40, 35,419 bytes. On a new mixed-class table, 0/7 clear questions originally returned just the right row. Recognizing the labels alone got 5/7 but accepted an adult fare for a pupil. Limiting the Czech subject normalization to age statements gave 7/7 and left four conflicts or boundaries uncertain. 304 tests passed.

Reword 40/40, 34,061 bytes. First proof-list attempt chose the River pass when the named Harbour pass had a hidden rule. One new test also showed a consequence instead of the requested proof as the main line. Rejected despite better page scores.

Reword 40/40, 34,061 bytes. The explicit Prague question fell from 1,842 to 1,266 bytes. The rewording names a country the rule does not mention, so the list stays together and the closest line introduces it. JSON primary or closest 80/80 and 36/40. All 320 targeted tests passed.

Reword 40/40, 34,647 bytes. The general Prague list now includes the pilot restriction for digital certificates, costing 586 bytes. Across 41 budgets from 100 to 300 characters on a fixture with two marked options, 36 complete pairs and 24 half pairs became 40 complete and no half pairs. 333 tests passed.

Reword 40/40, 34,678 bytes. The fee-group fixture improved, but the public rope question lost the 24-hour wet-test condition and acquired an 8 mm row. The automatic benchmark missed this regression. Discarded the ranking change.

Reword 40/40, 34,647 bytes. Restored the measured test conditions. The three named fee groups on the fixture now each give just the price under that group, and an ambiguous question still shows all three. 316 tests passed.

Reword 40/40, 34,647 bytes. The public rope answer keeps the right model, units and 24-hour condition, now 447 bytes against 700 at baseline. Added explicit guards for those details and an end-of-page crash caught by the Czech test. Benchmark totals now 18,739 bytes. 319 tests passed.

Reword 40/40, 34,647 bytes. Eight offices with two orderings gave the right price in 8/16 replies before, often alongside other offices. Now 16/16 show just the right rate. Duplicate matches remain uncertain. 321 tests passed.

Reword 40/40, 34,174 bytes. The Prague library answer went from 927 to 454 bytes. It retains all three fees under their proper groups, rather than claiming the wording uniquely identifies the fee. JSON primary or closest 37/40. 322 tests passed.

Reword 40/40, 34,166 bytes. JSON primary or closest 38/40, but the second pass still added an unrelated display sentence to an Ethernet answer. 24/48 variations also added it.

Reword 40/40, 34,071 bytes. The display line now stays out in 48/48 variations. A separate range condition named by a matching heading still survives. 323 tests passed.

Reword 40/40, 34,071 bytes. On 128 variations of eight offices and eight questions, the correct answer with no other office rose from 24 to 45. There were still 76 without the required fact. 300 tests passed.

Reword 40/40, 34,071 bytes. Timetables began at 4/32 clean matches. Grouping by name alone found all 32 but attached another timetable every time. Filtering those additions got 32/32 clean. Trying just the first reader’s slot headers did not settle duplicate names. On 26 extra checks with day and place restrictions, the first version missed four and attached eight in error. One revision missed four, then all 26 passed in both directions. 326 tests passed.

Reword 40/40, 34,071 bytes. Timetables brought the eight-office test to 73/128. Selecting by list and entry got 120/128, then using the same label when checking the final answer made it 128/128. A negative query had incorrectly got a confident answer. It now remains uncertain. 328 tests passed.

Reword 40/40, 34,071 bytes. On 96 questions with no explicit numeric type, only 39 of the original replies excluded other groups. Indexing the active headers alone still gave 39. Requiring all three labels in the same header group made that 96/96. Another 48 explicitly numerical questions stayed clean. 328 tests passed.

Reword 40/40, 34,071 bytes. On 60 variations with missing, pending or explicitly free rates, 12 originally excluded other prices and 9 confidently gave a price from a different group. Keeping the gap gave 56/60. Treating a free rate as local and preserving the explicit price wording got 60/60 and zero confident mistakes. 330 tests passed.

Reword 40/40, 34,071 bytes. On 60 harder variations without a second priced row in the requested group, 8 passed at first. Accepting single rows reached 56, then explicit empty structures reached 60. A repeated lookup over 1,600 groups now reuses the groups, dropping warm list lookups from 4–9 ms to about 1 ms. 331 tests passed.

Reword 40/40, 34,071 bytes. On 40 combinations with overlapping names, shared closures and all-day exceptions, both checks improved from 33/40 to 40/40. A 720-office example took 13,262 ms to attach notices to 1,440 rows. Indexing the names took 28 ms for those same attachments, with 1,440/1,440 correct in each run. These are one-off internal timings on a shared laptop. 333 tests passed.

Reword 40/40, 34,071 bytes. On 66 synthetic prices, ages, dates and room numbers, only 30 kept to the requested office. Now all 66 do. For a second bilingual set of 150, the clean count rose from 34 to 81, 134 and 150. The first 150 downgraded four clear prices. Preserving literal prices restored the original 18 confident replies. A synonym for “ticket” also matched “office” in three probes. Checking the beginning of a name as well as its ending removed all three. No additional confident errors in the 150. Five selected tests passed.

Reword 40/40, 34,071 bytes. A wider run on `8b9c13b` found three regressions in 3,317 active tests. I reproduced all three on this branch and checked they pass at `1433767`. A hidden row with a hidden column grew an empty field. Under `--more --max 200`, scene-setting paragraphs crowded out direct hits. “Daily except Sunday” was copied to the wrong departure. Treating a timed service as its own entry eliminated 44/48 transfers, leaving 0/48. All 26 positive timetable checks and eight selected tests passed.

Reword 40/40, 34,071 bytes. On 144 synthetic questions with overlapping names, the right alternatives were shown with a warning on 34/72 ambiguous cases, and only the requested entry on 58/72 specific ones. A first pass reached 72/72 on both but on 144 additional season variations still got only 28/48 summer and 20/48 winter cases, and all 48 unspecified. Checking the parent heading reached 144/144 on both sets. No new misses in the 744 extended tests. 142 focused tests passed.

Reword 22/40, 49,613 bytes. I matched the archived reader against the 154 source and entrypoint files at `1433767`. A second run of all 120 development and reworded replies in each format, after the date change, reproduced every mark and byte count. Only the time of the read changed.
