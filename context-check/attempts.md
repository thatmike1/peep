# What I tried

These are the 123 development runs in order, including the original reader, rejected variants and two repeat runs. The [main report](../KEEP-CONTEXT.md) gives the final results on the ten pages set aside.

- Find and Ask each count complete replies out of 40. Fact and Owned count replies out of 80, first with the fact and then with its owner too. Sizes are total bytes for the split and median bytes per call.
- Wrong counts replies with the specific incompatible headings confirmed by inspection. I checked for the research menu above the exchange rates and the school group heading over an equipment deposit in the PDF. These counts are lower bounds. The scorer’s review flag also catches legitimate repetitions.
- Reword covers 40 more questions on the same pages. Blank cells mean I didn't repeat that check. The original reader was also run on those questions once they existed.
- The run name is the prefix of the local reply files. I rechecked the scores and byte lengths of all 12,480 text replies against this log. A flat score often means the change was prompted by a different test. See the [smaller checks](#smaller-checks) below.

| Run | Change | Find | Ask | Fact | Owned | Wrong | Bytes | Median | Reword | Wrong | Bytes | Median |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `original` | Original `1433767` | 7 | 24 | 70 | 35 | 4 | 76,994 | 580.5 | 22 | 4 | 49,613 | 1,246 |
| `owners` | Owners, table fields, list and post labels | 26 | 25 | 70 | 60 | 6 | 82,498 | 679 |  |  |  |  |
| `boundaries` | Stop at main title, drop duplicate labels, accept blank table corner | 27 | 25 | 70 | 61 | 2 | 81,652 | 654 |  |  |  |  |
| `passages` | Bring missing structural lines into both answer paths | 27 | 27 | 70 | 62 | 2 | 82,607 | 654 |  |  |  |  |
| `ordered` | Give the added labels their section's display order | 27 | 27 | 70 | 62 | 2 | 82,399 | 654 |  |  |  |  |
| `notes` | Match explicit and local footnotes in both views | 30 | 27 | 70 | 62 | 2 | 84,636 | 714.5 |  |  |  |  |
| `rules` | Match named eligibility rules and local restrictions | 32 | 27 | 70 | 62 | 2 | 84,843 | 714.5 |  |  |  |  |
| `filters` | Keep filtered tables intact and expand wide hits by cell | 34 | 29 | 74 | 66 | 2 | 85,677 | 714.5 |  |  |  |  |
| `cards` | Repeated price boxes and their local restrictions | 35 | 29 | 76 | 68 | 2 | 86,697 | 748 |  |  |  |  |
| `channels` | Match a named price field and a rule about the same channel | 36 | 29 | 76 | 68 | 2 | 84,887 | 736.5 |  |  |  |  |
| `panels` | Resolve named panels and separate fares from other purchases | 36 | 30 | 76 | 69 | 2 | 84,575 | 714 |  |  |  |  |
| `people` | Join a dated forum post to its adjacent profile | 37 | 30 | 76 | 70 | 2 | 85,653 | 714 |  |  |  |  |
| `dated` | Treat the speaker, date and clarification as one question | 37 | 31 | 77 | 71 | 2 | 79,333 | 691 |  |  |  |  |
| `coordinates` | Align PDF price columns, legends and supplements | 38 | 31 | 77 | 72 | 0 | 78,756 | 691 |  |  |  |  |
| `notices` | Separate columns of notices, match a named row and column | 39 | 32 | 78 | 73 | 0 | 79,672 | 699 |  |  |  |  |
| `quantities` | Find a measured item in the named list | 39 | 33 | 80 | 74 | 0 | 77,888 | 699 |  |  |  |  |
| `subheads` | Use the selected definition or list label as a subheading across a gap | 39 | 36 | 80 | 77 | 0 | 78,026 | 699 |  |  |  |  |
| `entry` | Answer a follow-up from the item and its matching note | 39 | 36 | 80 | 77 | 0 | 74,517 | 680.5 |  |  |  |  |
| `dates` | Match dated introductions to a named table column | 40 | 37 | 80 | 77 | 0 | 75,326 | 680.5 |  |  |  |  |
| `axes` | Match the requested row, column and group or caption together | 40 | 38 | 80 | 78 | 0 | 73,895 | 677.5 |  |  |  |  |
| `fields` | Use strong existing word forms to match independent row and column names | 40 | 40 | 80 | 80 | 0 | 72,721 | 676.5 |  |  |  |  |
| `paging` | Count only conditions printed on this search page when dropping duplicates | 40 | 40 | 80 | 80 | 0 | 72,721 | 676.5 |  |  |  |  |
| `records` | Repeat record headers and notes per group, isolate hidden runs | 40 | 40 | 80 | 80 | 0 | 72,721 | 676.5 |  |  |  |  |
| `scope` | Stop a prompt or implicit label at visibility, speaker and quotation boundaries | 40 | 40 | 80 | 80 | 0 | 72,721 | 676.5 |  |  |  |  |
| `controls` | Restore explicit links from buttons to folded answers | 40 | 40 | 80 | 80 | 0 | 72,721 | 676.5 |  |  |  |  |
| `zones` | Recognise duration plus a second unit on a price card | 40 | 40 | 80 | 80 | 0 | 73,225 | 676.5 |  |  |  |  |
| `areas` | Match panels to the actual control and carry the outer filter | 40 | 40 | 80 | 80 | 0 | 75,794 | 677.5 |  |  |  |  |
| `panellabels` | Rank each matched filter level independently | 40 | 40 | 80 | 80 | 0 | 73,702 | 676.5 |  |  |  |  |
| `pdfrows` | Split a wrapped PDF price column by printed baselines | 40 | 39 | 80 | 79 | 0 | 73,797 | 676.5 |  |  |  |  |
| `captions` | Keep a short table caption in the heading across rows | 40 | 40 | 80 | 80 | 0 | 73,939 | 676.5 |  |  |  |  |
| `shortcaptions` | Print a restated section and year once | 40 | 40 | 80 | 80 | 0 | 73,675 | 676.5 |  |  |  |  |
| `oneprice` | Use one named variant when both answers agree | 40 | 40 | 80 | 80 | 0 | 73,506 | 676.5 |  |  |  |  |
| `tablewarnings` | Attach explicit column definitions and provisional warnings | 40 | 39 | 80 | 79 | 0 | 74,724 | 676.5 |  |  |  |  |
| `codetables` | Match a literal row code and column, compare their words together | 40 | 40 | 80 | 80 | 0 | 72,933 | 671 |  |  |  |  |
| `blankcode` | Decline a code seen with a missing value in another table | 40 | 40 | 80 | 80 | 0 | 72,933 | 671 |  |  |  |  |
| `measuredtime` | Attach a time follow-up to the same observation | 40 | 40 | 80 | 80 | 0 | 71,785 | 671 |  |  |  |  |
| `widepairs` | Pair wide rows with their fields in focused text | 40 | 40 | 80 | 80 | 0 | 71,821 | 671 |  |  |  |  |
| `specificrates` | Require the named product or rate, and the price column actually matched | 40 | 40 | 80 | 80 | 0 | 71,821 | 671 |  |  |  |  |
| `listproofs` | Keep proof options and the consequence of missing documents | 40 | 40 | 80 | 80 | 0 | 72,026 | 671 |  |  |  |  |
| `cellnotes` | Match marks and links to cells, including spans | 40 | 40 | 80 | 80 | 0 | 72,026 | 671 |  |  |  |  |
| `pairedprice` | Match a named audience and sales channel in a shared cell | 40 | 40 | 80 | 80 | 0 | 71,209 | 671 |  |  |  |  |
| `longcell` | Keep the key and column when a single cell exceeds the excerpt | 40 | 40 | 80 | 80 | 0 | 71,209 | 671 |  |  |  |  |
| `ferries` | Narrow a fare by a repeated table label and price class | 40 | 39 | 80 | 79 | 0 | 69,213 | 648 |  |  |  |  |
| `concessions` | Keep the caption over the gap and a blanket discount exclusion | 40 | 40 | 80 | 80 | 0 | 69,410 | 648 |  |  |  |  |
| `nestedposts` | Keep discussion subjects and precise times through a continuation | 40 | 40 | 80 | 80 | 0 | 69,410 | 648 |  |  |  |  |
| `rowspans` | Stop row spans at body boundaries and retain long and zero spans | 40 | 40 | 80 | 80 | 0 | 69,410 | 648 |  |  |  |  |
| `hiddenhead` | Keep the visible table open while reading a hidden grid | 40 | 40 | 80 | 80 | 0 | 69,410 | 648 |  |  |  |  |
| `sameevent` | Keep a named follow-up column in the first answer’s row | 40 | 40 | 80 | 80 | 0 | 68,840 | 644.5 |  |  |  |  |
| `pdfnames` | Join a wrapped printed title and distinguish a rate from a clock time | 40 | 40 | 80 | 80 | 0 | 68,742 | 644.5 |  |  |  |  |
| `onepassage` | Both readers point to the same paragraph | 40 | 40 | 80 | 80 | 0 | 67,114 | 635.5 |  |  |  |  |
| `oneguard` | Keep other sections with booking rules | 40 | 40 | 80 | 80 | 0 | 67,114 | 635.5 |  |  |  |  |
| `onebullet` | Find a named bullet under the section that owns it | 40 | 40 | 80 | 80 | 0 | 65,357 | 622 |  |  |  |  |
| `scopeitem` | Check the exact phrase, version and explicit scope of that bullet | 40 | 40 | 80 | 80 | 0 | 65,226 | 622 |  |  |  |  |
| `bodybands` | End a group label at the end of its table body | 40 | 40 | 80 | 80 | 0 | 65,226 | 622 |  |  |  |  |
| `scopehead` | Respect explicit row and column labels in HTML and ARIA grids | 40 | 40 | 80 | 80 | 0 | 65,226 | 622 | 33 | 0 | 47,197 | 1,174 |
| `calendars` | Take the date and named year from the same labelled table | 40 | 40 | 80 | 80 | 0 | 64,726 | 614 | 34 | 0 | 47,266 | 1,174 |
| `cellowner` | Keep a selected table value when checking the noun in a caption | 40 | 40 | 80 | 80 | 0 | 64,726 | 614 | 35 | 0 | 47,355 | 1,174 |
| `whosaid` | Find a dated, unquoted statement about a named project | 40 | 40 | 80 | 80 | 0 | 64,726 | 614 | 36 | 0 | 47,257 | 1,174 |
| `shortfares` | Keep a short tariff when the service is named but the class is unclear | 40 | 40 | 80 | 80 | 0 | 64,726 | 614 | 37 | 0 | 47,193 | 1,174 |
| `ties` | Keep conditions in their own passages and link shared ones by ID | 40 | 40 | 80 | 80 | 0 | 64,726 | 614 | 37 | 0 | 47,193 | 1,174 |
| `wholelist` | Keep other eligibility groups in the same short list | 40 | 40 | 80 | 80 | 0 | 64,726 | 614 | 37 | 0 | 47,226 | 1,174 |
| `listbound` | Exclude a condition naming a different section from that list | 40 | 40 | 80 | 80 | 0 | 64,726 | 614 | 37 | 0 | 47,219 | 1,174 |
| `statedunits` | Match a quantity written in words to the same row as both names | 40 | 40 | 80 | 80 | 0 | 64,726 | 614 | 38 | 0 | 46,428 | 1,105.5 |
| `unitsmissing` | Warn when the named combination has a different quantity | 40 | 40 | 80 | 80 | 0 | 64,726 | 614 | 38 | 0 | 46,428 | 1,105.5 |
| `admits` | Match a buyer and admission column before looking for proof | 40 | 40 | 80 | 80 | 0 | 64,726 | 614 | 39 | 0 | 46,456 | 1,105.5 |
| `priceproof` | Keep the notes marked on the named price or channel | 40 | 40 | 80 | 80 | 0 | 63,984 | 614 | 39 | 0 | 46,032 | 1,101.5 |
| `middlepaths` | Keep short middle headings and both ends of a long heading | 40 | 40 | 80 | 80 | 0 | 63,984 | 614 | 39 | 0 | 46,032 | 1,101.5 |
| `oneplace` | Narrow a repeated heading by group and words in its own paragraph | 40 | 40 | 80 | 80 | 0 | 62,073 | 597 | 39 | 0 | 43,551 | 1,002 |
| `oneowner` | Require matching ancestors even for a uniquely named month | 40 | 40 | 80 | 80 | 0 | 62,073 | 597 | 39 | 0 | 43,551 | 1,002 |
| `cardaxes` | Match both sizes on a price card and keep its own fields | 40 | 40 | 80 | 80 | 0 | 62,073 | 597 | 39 | 0 | 43,551 | 1,002 |
| `timecards` | Match inflected durations and keep a named restriction on every eligible card | 40 | 40 | 80 | 80 | 0 | 62,073 | 597 | 40 | 0 | 42,629 | 1,002 |
| `grouplimits` | Reserve space for each alternative and all its own conditions | 40 | 40 | 80 | 80 | 0 | 62,073 | 597 | 40 | 0 | 42,629 | 1,002 |
| `boundlimits` | Check the other answer path when just one fare has a footnote | 40 | 40 | 80 | 80 | 0 | 62,073 | 597 | 40 | 0 | 42,629 | 1,002 |
| `inflected` | Match inflected names in a two-column tariff, requiring every word | 40 | 40 | 80 | 80 | 0 | 62,073 | 597 | 40 | 0 | 42,558 | 1,002 |
| `links` | Link a rule that was selected as its own passage to its source line | 40 | 40 | 80 | 80 | 0 | 62,073 | 597 | 40 | 0 | 42,558 | 1,002 |
| `spanned` | Print a heading spanning a run of values once | 40 | 40 | 80 | 80 | 0 | 61,533 | 597 |  |  |  |  |
| `idheaders` | Use explicit cell references inside a single table header | 40 | 40 | 80 | 80 | 0 | 61,533 | 597 | 40 | 0 | 42,558 | 1,002 |
| `ariascope` | Read declared heading levels, grid spans and the boundary of an inserted panel | 40 | 40 | 80 | 80 | 0 | 61,533 | 597 | 40 | 0 | 42,558 | 1,002 |
| `listlinks` | Honour a lone bold or referenced label, keep hidden IDs with their text | 40 | 40 | 80 | 80 | 0 | 61,533 | 597 | 40 | 0 | 42,558 | 1,002 |
| `requirements` | Keep the list finishing a requirement or naming the preceding fare | 40 | 40 | 80 | 80 | 0 | 61,533 | 597 | 40 | 0 | 42,558 | 1,002 |
| `scopeend` | Restore the parent after leaving a named group | 40 | 40 | 80 | 80 | 0 | 61,696 | 597 | 40 | 0 | 42,804 | 1,002 |
| `scopebody` | Skip link-only navigation and share the rule with --more | 40 | 40 | 80 | 80 | 0 | 61,696 | 597 | 40 | 0 | 42,804 | 1,002 |
| `tarifflists` | Stop at a new table after an eligibility list | 40 | 40 | 80 | 80 | 0 | 61,696 | 597 | 40 | 0 | 42,804 | 1,002 |
| `peernames` | Match other service names in shared restrictions | 40 | 40 | 80 | 80 | 0 | 61,696 | 597 |  |  |  |  |
| `sectionsindex` | Index local and shared rules by section | 40 | 40 | 80 | 80 | 0 | 61,696 | 597 | 40 | 0 | 42,804 | 1,002 |
| `pricealias` | Let a marked note give a price column a second name | 40 | 40 | 80 | 80 | 0 | 61,696 | 597 | 40 | 0 | 42,576 | 1,002 |
| `samepassage` | Keep a matching follow-up with the statement it qualifies | 40 | 40 | 80 | 80 | 0 | 61,696 | 597 | 40 | 0 | 41,719 | 961.5 |
| `uniqueids` | Index note targets and reject duplicate fragments | 40 | 40 | 80 | 80 | 0 | 61,696 | 597 |  |  |  |  |
| `backlinks` | Link a note hit back to its sole source | 40 | 40 | 80 | 80 | 0 | 61,696 | 597 |  |  |  |  |
| `summaries` | Keep conditions within disclosure panels and fieldsets | 40 | 40 | 80 | 80 | 0 | 61,696 | 597 | 40 | 0 | 41,719 | 961.5 |
| `namedregions` | Use the visible name of an explicitly labelled region | 40 | 40 | 80 | 80 | 0 | 61,696 | 597 | 40 | 0 | 41,719 | 961.5 |
| `inherited` | Inherit visible parent groups in nested summaries and definitions | 40 | 40 | 80 | 80 | 0 | 61,696 | 597 | 40 | 0 | 41,719 | 961.5 |
| `boundsource` | Remember which passage brought each condition into an answer | 40 | 40 | 80 | 80 | 0 | 61,696 | 597 | 40 | 0 | 41,719 | 961.5 |
| `scopecontext` | Group leftover context by the section it came from | 40 | 40 | 80 | 80 | 0 | 61,696 | 597 | 40 | 0 | 41,719 | 961.5 |
| `czechages` | Try Czech age forms with a global child synonym (rejected) | 40 | 40 | 80 | 80 | 0 | 62,202 | 606.5 | 40 | 0 | 41,719 | 961.5 |
| `ageclasses` | Match inflected passenger names within age bands and check the class | 40 | 40 | 80 | 80 | 0 | 61,696 | 597 | 40 | 0 | 41,719 | 961.5 |
| `exactsize` | Match a measured option under its own price heading | 40 | 40 | 80 | 80 | 0 | 61,696 | 597 | 40 | 0 | 40,707 | 905.5 |
| `ownyear` | Keep the requested year and schedule when the event name is incomplete | 40 | 40 | 80 | 80 | 0 | 61,696 | 597 | 40 | 0 | 39,881 | 878.5 |
| `flagcase` | Keep both flag branches and the version in the named method’s definition | 40 | 40 | 80 | 80 | 0 | 61,696 | 597 | 40 | 0 | 38,114 | 872 |
| `weighed` | Match a named list, measured amount and preparation or substitution together | 40 | 40 | 80 | 80 | 0 | 61,696 | 597 | 40 | 0 | 35,419 | 769.5 |
| `singular` | Read singular Czech passenger names and the ages under a generic table header | 40 | 40 | 80 | 80 | 0 | 61,696 | 597 | 40 | 0 | 35,419 | 769.5 |
| `proofband` | Try combining an age heading with its proof list (too eager) | 40 | 40 | 80 | 80 | 0 | 61,452 | 597 | 40 | 0 | 34,061 | 769.5 |
| `proofowner` | Require the named proof list, age band and distinguishing exception together | 40 | 40 | 80 | 80 | 0 | 61,120 | 597 | 40 | 0 | 34,061 | 769.5 |
| `listmarks` | Keep proof options and their marked conditions together under a limit | 40 | 40 | 80 | 80 | 0 | 61,120 | 597 | 40 | 0 | 34,647 | 769.5 |
| `locallabel` | Try boosting local labels during ranking and same-item checks (rejected) | 40 | 40 | 80 | 80 | 0 | 61,120 | 597 | 40 | 0 | 34,678 | 769.5 |
| `sameitem` | Use local labels to filter extra prices only | 40 | 40 | 80 | 80 | 0 | 61,120 | 597 | 40 | 0 | 34,647 | 769.5 |
| `measurements` | Match a measured size and named field with the model and test conditions | 40 | 40 | 80 | 80 | 0 | 61,120 | 597 | 40 | 0 | 34,647 | 769.5 |
| `listprices` | Match a named price list and its item regardless of item order | 40 | 40 | 80 | 80 | 0 | 61,120 | 597 | 40 | 0 | 34,647 | 769.5 |
| `feegroups` | Keep parallel fees for the named item when the group remains uncertain | 40 | 40 | 80 | 80 | 0 | 61,120 | 597 | 40 | 0 | 34,174 | 705.5 |
| `keyword` | Require evidence for missing filler words across sections | 40 | 40 | 80 | 80 | 0 | 61,120 | 597 | 40 | 0 | 34,166 | 705.5 |
| `topics` | Keep weak words from attracting unrelated secondary passages | 40 | 40 | 80 | 80 | 0 | 61,120 | 597 | 40 | 0 | 34,071 | 705.5 |
| `listgaps` | Stop gap filling at the label of a new list | 40 | 40 | 80 | 80 | 0 | 61,120 | 597 | 40 | 0 | 34,071 | 705.5 |
| `hoursnotes` | Match timetables by name and keep notices with the right day | 40 | 40 | 80 | 80 | 0 | 61,120 | 597 | 40 | 0 | 34,071 | 705.5 |
| `listvalues` | Match a named list and entry together, including non-price values | 40 | 40 | 80 | 80 | 0 | 61,120 | 597 | 40 | 0 | 34,071 | 705.5 |
| `literalgrid` | Use the current column headers and three matching labels for text cells | 40 | 40 | 80 | 80 | 0 | 61,120 | 597 | 40 | 0 | 34,071 | 705.5 |
| `missingentry` | Keep a missing price or blank field with its own label | 40 | 40 | 80 | 80 | 0 | 61,120 | 597 | 40 | 0 | 34,071 | 705.5 |
| `emptyentry` | Recognise an empty list or a table with just headers | 40 | 40 | 80 | 80 | 0 | 61,120 | 597 | 40 | 0 | 34,071 | 705.5 |
| `noticenames` | Index named timetable notices, allowing more than one place per notice | 40 | 40 | 80 | 80 | 0 | 61,120 | 597 | 40 | 0 | 34,071 | 705.5 |
| `numberprice` | Keep conditions with digits under the named price list | 40 | 40 | 80 | 80 | 0 | 61,120 | 597 | 40 | 0 | 34,071 | 705.5 |
| `preserved` | Protect hidden fields, short expanded answers and independent departures | 40 | 40 | 80 | 80 | 0 | 61,120 | 597 | 40 | 0 | 34,071 | 705.5 |
| `layeredfees` | Use a parent heading to choose between repeated prices and preserve alternatives | 40 | 40 | 80 | 80 | 0 | 61,120 | 597 | 40 | 0 | 34,071 | 705.5 |
| `basecheck` | Check the unchanged baseline again after midnight | 7 | 24 | 70 | 35 | 4 | 76,994 | 580.5 | 22 | 4 | 49,613 | 1,246 |
| `final` | Repeat the frozen reader on the same development pages | 40 | 40 | 80 | 80 | 0 | 61,120 | 597 | 40 | 0 | 34,071 | 705.5 |

## Smaller checks

These are targeted tests, often synthetic variations of one layout. They are separate from the page scores. Timings are local observations on a shared machine.

| What I tested | What happened |
|---|---|
| Heading ancestry | The first pass raised the number of complete replies by 20 but spread the research-menu mistake to two more searches. Resetting at the main title fixed all four. Reading PDF rows by coordinates fixed the two remaining deposit errors. |
| Prices on cards | The first pass failed four of seven focused checks. After fixing a shadowed variable, one still mixed rules. Using both the area and the audience gave 14/14 Prague fare hits with named prices, up from 8. |
| PDF and table layout | An extra PDF marker broke the format check. Reusing the existing pair passed it. The PDF with five sizes and five prices initially still needed counting by hand. Matching the exact size and unit improved single-price answers from 2/8 to 8/8. |
| Repeated rules | Five pairs with the same first word caused five wrong attachments. Requiring a distinguishing term removed all five. With two ferries and a shared rule, each of the eight fares across four layouts kept its own rule and the shared one. |
| Headings across gaps | Shortening two cave answers by 1,996 bytes dropped one route label and a rule about combining discounts. Restored both. Two list continuations also needed their headings repeated. |
| Controls and hidden text | The first panel match extended to 71 blocks, 67 outside the panel. The fixed version names just its four blocks. Two false region names from empty anchors and partial spans fell to zero. |
| Reading across budgets | With two marked proof options and 41 character limits from 100 to 300, 36 complete pairs and 24 split pairs became 40 complete and no split pairs. |
| Structured evidence | The first strict check found 79/80 and 37/40 complete. Linking separately printed notes by source ID recovered the remaining four. Two misplaced qualifications and 24 context lines grouped with a different section in 60 ferry questions fell to zero. |
| Repeated tariff scans | A section index took 35 ms to associate rules with 1,200 tariffs. Median end-to-end search over three runs went from 1.687 s with the name index alone to 0.358 s with both indexes. |
| Czech ages | A global synonym fixed four questions but grew a regional fare reply from 556 to 1,062 bytes. Restricting it to age lookups restored 556. A first proof lookup chose a different pass when the named pass had a hidden rule. |
| Matching the same item | Boosting local labels during ranking lost the rope's 24-hour test condition, although the public evidence score still passed. I dropped the boost. Matching size, model and column kept the condition and cut 700 bytes to 447. |
| Weak additional matches | A display sentence joined an Ethernet answer in 24/48 variations. Requiring a shared subject removed it in all 48. |
| Eight parallel lists | Correct with no other office rose from 24/128 to 45 by stopping at list boundaries, to 73 with schedules, to 120 with explicit items and to 128 when the final answer check also read the label. Name matching alone found 32/32 timetables and included a second office in all 32. |
| Text-valued cells | Active header indexing alone stayed at 39/96 clean replies. Requiring all three labels under the same headers reached 96. The 48 explicit numeric lookups stayed correct. |
| Missing prices | Of 60 blank, pending, absent and free cases, 12 originally stayed under the right name. Nine gave another office’s price with confidence. Keeping the gap gave 56, then local free rates made 60. Removing every other row gave 8, 56, then 60/60 after recognizing empty lists and header-only tables. |
| Timetable notices | The longest name alone got 33/40. Keeping all distinct names gave 40/40 in both views. Looking up conditions for 1,440 rows fell from 13.26 s to 28 ms, excluding parsing. |
| Numbers without a price | Ages, dates and room numbers confused 36/66 questions. All 66 now stay in the right place. A second bilingual set went from 34/150 to 81, 134, then 150. The first 150 downgraded four clear prices. Preserving exact prices restored all four. Three near matches of “ticket” to “office” were rejected after requiring a common word stem. |
| Full suite at `8b9c13b` | 3,314 passed and three failed. Fixed an extra hidden workbook field, a displaced hit under `--more --max 200` and an exception attached to the wrong departure. The last fix removed wrong transfers in 44 of 48 cases, leaving none. The 26 positive timetable checks still passed. |
| Names and seasons | Ambiguous offers with both alternatives and a warning rose from 34/72 to 72. Specific ones without extras rose from 58/72 to 72. The first version still got only 28/48 summer and 20/48 winter cases right. Checking the parent heading gave 48/48 for each season and for the 48 unspecified questions. |
| Repeatability | The baseline archive matched all 154 files checked in the source and entry points at `1433767`. Both versions reproduced all 120 development and alternate replies in each format, including exits and byte counts, apart from the read timestamp. The reference check caught a deliberately broken match ID. |

## Where I stopped

I tried three more changes to presentation or ranking on the frozen development replies, before opening the reserved results. These were offline experiments on the saved outputs. I rejected all three.

| Change | Result |
|---|---|
| Print column names only on the first adjacent hit with the same headings and schema | The 40 searches shrank from 36,776 to 36,592 bytes. Eight labels vanished from two hits and complete searches fell from 40 to 39. |
| Keep the first answer or closest passage per part and any passages with notes linked directly to it | Compact JSON for the 80 questions, including rewordings, fell from 266,426 to 195,843 bytes. Complete evidence fell from 80 to 74, missing two original and four reworded answers. |
| Pick the closest line within a passage by shared words, giving more weight to terms rare in the reply and leaving certain answers intact | The value moved to the closest line once and off it 11 times. The facts on answer or closest lines fell from 78 to 68 out of 80. |
