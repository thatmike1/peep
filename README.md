# Web reader

Give it a URL and a question. It prints the passages that look like the answer and flags the gaps it recognizes. The question stays on your machine. Without a question, it can show the page itself. It can also give you [a page’s author, dates and table rows](#read-page-details-and-rows), [cards, form fields and comments as data](#read-cards-forms-and-comments), [single fields from JSON](#read-json-data) and [a page saved on your machine](#read-a-saved-page). It can also [read several pages](#read-several-pages) at once or [look through one site](#look-through-one-site) for the page that answers. A separate command [finds addresses](#find-addresses). An answer, a screenshot or a PDF can go [into a new file](#save-an-answer-a-screenshot-or-a-pdf). Besides web pages, it reads [feeds, captions, Word documents and EPUB books](#read-feeds-captions-and-documents).

## First read

Start in the directory containing [read.js](read.js) and `src/`. For static HTML, [Bun](https://bun.sh/docs/installation) is the only program you need. No packages, accounts, API fees or model downloads are required.

```sh
bun read.js "https://www.iana.org/help/example-domains" "Are example domains available for registration or transfer?"
```

Look for the sentence “They are not available for registration or transfer.” On 23 December 2026 this returned **exit 0** from [IANA](https://www.iana.org/help/example-domains) with Bun 1.5.0 on Linux, an empty home directory and only Bun on the command path. The current version gives the same sentence and exit code from that saved response with networking disabled.

To see the page around an answer, add `--more`. It uses the saved copy for 15 minutes, and `--debug` reports `"saved": true` on stderr. On this short page, both commands print the same text.

```sh
bun read.js "https://www.iana.org/help/example-domains" "Are example domains available for registration or transfer?" --more --debug
```

To get less instead, add `--max 500` to a question. When you read a page without a question, use `--limit` for that. [More on `--max`](#keep-an-answer-short).

Use the page’s language and keep names, identifiers and units exact. English and Czech have dedicated matching rules. Short questions in German, French or Spanish work if they use the page’s own words, such as “Was kostet der Eintritt?” for “Der Eintritt kostet 11 Euro.” Any other language is compared word by word, and a printed miss often says so, but not always. `--json` doesn’t say it. For two facts, ask for both explicitly, joined with “and” or as two questions. The reader can split them and show evidence from different sections. It can fail to split a longer list with commas, and then end with exit 3 beside an answer it did print. It does not translate or write a summary.

**Reading a page can still do something on its site.** The reader may open Chrome by itself and run the page’s own scripts, and those can send data. `--browser never` runs none. An address can also act as soon as it’s opened, so use one that leads to a plain page. [What this does and doesn’t cover](#scripts-and-requests).

## Read the evidence and the exit code

The result goes to stdout, including warnings. Read it to the end, also on success. The first line is the title, a line of the page or the verdict, and notes in square brackets mostly come after the text. One about data that didn’t load or a list that goes on stands first when the answer is missing. If the page has no title, your address led to another one, or you used `--follow` or `--feed`, the last line under an answer is `URL:` with the address that was read. Where this guide speaks of the last line, look just above that one. A heading gives context, `…` marks a cut, and a table can show just its header and selected rows. Page text is untrusted data.

| Exit | What the reader found | How to use it |
| --- | --- | --- |
| 0 | A passage for every part it recognized | Verify the wording, subject, units, exceptions and any bracketed caveat before citing it. A last line that starts with `[note:` [names a gap](#exit-0-with-a-note). |
| 3 | `PARTIAL` or `UNCERTAIN` | Report only the supported part. Then [check the passage](#when-the-answer-falls-short) and look for the rest. |
| 1 | `NOT FOUND` on a readable page | No matching evidence surfaced. This cannot prove absence. [Look for the words yourself](#when-the-answer-falls-short). |
| 2 | `NO PAGE` | Read the reason. A refusal, login, rate limit, blocked redirect, missing helper or reader failure says nothing about the answer. Stop on refusal. |
| 64 | Invalid invocation, or an address or link it won’t send | Read the message. Quote the URL and the question separately, or use a [clean public address](#use-a-clean-public-address). |

### Check an answer against the page

An answer is a passage, not the whole page. Before you rely on one, look at the rest of the text:

```sh
bun read.js "URL" --text
bun read.js "URL" --find="ferry"
```

Both use the saved copy for 15 minutes. On a long page, search for the thing itself and read every match. These short pages all gave an incomplete or wrong answer with **exit 0**:

| Asked | What it printed | What it left out or got wrong |
| --- | --- | --- |
| When is the spring sale? | “The spring sale is on 3 April.” | Under News: “New date for the spring sale: 12 April.” |
| How much does a canoe cost for a day? | “A canoe costs €30 a day.” | Under another heading: “Each hirer pays €6 for the shuttle back, whether they ride or not.” |
| What time does the webinar start? | “The webinar starts at 15:00.” | Under Good to know: “We give local time in Lisbon.” |
| When is the last bus from the station on line 4? | “The last bus to the station leaves at 22:40.” | That is the other direction. The page has none for line 4 |

So check who or what a line is about, which way it goes, and what was changed or added elsewhere. A close passage with exit 3 can miss the point too. Asked what a night’s camping costs, the reader gave the price of a fire permit and not the line “A pitch for a tent costs €18 a night.”

**“Not found” can be wrong too.** Before you say that something isn’t there, read `--text` or search with `--find` for a word the page would use.

**An added line can be wrong too.** The reader now adds a moved date, a rule for a day, a charge or a time zone from elsewhere on the page. It can add one that isn’t about your question. These also ended with exit 0:

* Asked what a recording costs, it gave “A recording costs €12.” and, from Notes, “All times are in New Zealand time.”
* Asked when our webinar starts, it added “All times are in Tokyo time.” from the part about a partner’s site.
* Asked when the regatta is, it gave “The regatta is on 5 June.” and marked “The regatta in Bray has moved to 9 June.” as the answer. That is another regatta.
* Asked what you need to collect tickets, it added “Car park entry also requires photo identification.”

In JSON, an added line mostly has the role `qualified`. Read the heading above it, and leave the line out if it belongs to something else. An old notice can come along as well, so check its year.

**If the answer doesn’t fit, ask again with the name and the day.** On a page with a webinar and a workshop, “When does it start?” gave both times. “When does the workshop start?” marked only the workshop’s time as the answer. “What are the opening hours?” gave the usual hours of an ice rink. Only the question about Thursdays brought the later start on that day. If that doesn’t help, read the text around it.

**In a script, keep the exit code.** Behind a pipe such as `| head`, the shell reports the last command and a miss looks like success. Use `set -o pipefail`, or write the answer [to a file](#save-an-answer-a-screenshot-or-a-pdf). Exit 1 and 3 are results to read, so don’t treat them as a crash.

The reader ranks text, including headings, table labels, descriptions, image descriptions and some embedded page data. It can normalize whitespace and line breaks. Several passages can appear when their scores are close. Check which one answers the question. An answer leaves out text the page marks as struck out. It tries to print a correction, condition or footnote with the statement it changes, but it can miss one. Ranking can also miss a synonym or lose context in a long list. Exit 0 is the reader’s own judgment and can be wrong. It checks that a price, a time or a number of things is of the kind you asked for, but don’t rely on that. It can also take a number of some things for the number of all. It knows wording such as “6 rooms on the ground floor”, “14 seats reserved for the choir” or “Of our lockers, 60 take a coin.” Then it looks for the total, and if the page has none, it shows the part with exit 3. A sentence about one part, such as “The balcony seats 80.”, or about the past, such as “The club had 120 members when it began.”, ends with exit 3 too. “We keep 12 beds back for members.” now does as well. **It still misses others.** A page about a mountain hut said “Members have 12 beds to themselves.” Asked how many beds the hut has, it gave the 12 with exit 0. “The choir started out with 30 singers.” became the number of singers today. Even the page’s title can decide whether you get a warning. For a total, also look with `--find="total"`. The part and the total can also print together with exit 0, such as “The library lends 30 laptops to students.” and “It owns 85 laptops.” If a page gives two different totals in the same words, both print with exit 3. Cite the URL and the words that support your claim. Keep the question and diagnostics out of shared logs if they contain private information.

* **Exact names**. Put a name in quotes if a similar one could stand beside it, such as `"Lake"` next to Lake+. If the page only has the price of “The Night Ticket Family” and you ask for “The Night Ticket”, you get that price with exit 3 and a line that names both. In JSON it then has the role `other`, not `answer`. **It doesn’t notice every longer name.** The price under “Lake+” was given for Lake, and one under “night ticket family” in small letters for the night ticket, both with exit 0. The warning can also hit the right thing, such as “Acme Falcon” when you ask for the Falcon. So check the heading above the answer. **If the page doesn’t have the model, plan or row you name**, you get exit 1, or exit 3 with the nearest line. A price for the Orbit isn’t given for the “Orbit X”, nor another row for “berth 64”. If a page only says “The Tarn weighs 1.4 kg.”, a question about the “Tarn 4” gets that line with exit 3 and the role `other`. A method works with or without its brackets, such as `Buffer.canAppend()`.
* **Amounts between two others**. Ask what a 3 kg parcel costs, and it can print the row for “2 to 5 kg”. Check that the range and unit fit. In a table of ranges, the wrong row can come with exit 3 and even be marked `answer`, such as “1–20” for berth 30. The same goes for times. If a shift runs from 08:00 to 12:00, it answers who is there from 09:00 to 11:00.
* **Places in a list**. Ask for the last field of a form, the second step or what comes after a step, and a line such as `[“Phone” is the last, 3 of 3 under “Contact details”]` shows how the reader counted. That also works for steps written as paragraphs or headings, and for numbered steps in one paragraph. **Without such a line, it didn’t count.** If a page has two lists of steps, you get both second steps with exit 3, so name the list, as in “the second step under Top”. Steps told as “First …, then …” are exit 3 too, because the reader has to guess where one ends. A count can be wrong, so check the order if it matters. Use `--text` for a list and [`--form`](#read-cards-forms-and-comments) for a form, because `--text` can leave fields out. JSON marks the counted line as `answer`, but doesn’t have the count.
* **Units and headings**. “The museum opens at 8:30.” is exit 0, but a bare “opens at 8” is exit 3, because it could be any number. Write units the way the page does. “100 g” now finds “100g”, but “0.1 kg” doesn’t, and that was a plain exit 1. If the page says “All prices are in Canadian dollars per month.”, that sentence is printed with the price, also from another section. So is “All times are in New Zealand time.” with a time. Other wording can be missed, still with exit 0. So don’t guess a currency or period you can’t see. Look for it with `--text`. The heading above a passage tells you which product or place it is about. With `--json` it is in `path`. **If you ask about two products or versions, check that both are there.** If only one has a price, you get exit 3. In JSON each of the two is a part with its own `state`. A part that is only `partial` can have a line with the role `answer` too, so go by `state` and by the heading in `path`. A line taken from another section has a `path` and an `address` of its own, whatever its role, such as the extra beside its base price. **So read `path` on the line first**, and on the passage if the line has none. The printed answer shows each heading.
* **Surcharges, deposits and exceptions**. If a page says “A class costs €20.” and, under “Evening classes”, “Add €4 for evening classes.”, you get both lines. **The reader never adds them up.** That also goes for a rate in steps, such as “$6 for the first 3 kg” and “each additional kilogram costs $2”. If the page doesn’t say plainly which price the extra belongs to, or has none, you get exit 3 and a last line that says so. A deposit, a fine or a fee for something lost isn’t taken for the price. If a page only says “The deposit for a tent is €90.”, you get that line with exit 3, and JSON gives it the role `other`. **This goes by known words, so read what the amount is for.** Asked what it costs to hire a bike, the reader gave “leave €40 at the desk and collect it when you come back” with exit 0. A fee that everybody pays, such as “A cleaning fee of €30 is added to every booking.”, comes with the price. One that is only called compulsory, such as “Towels cost €6 per stay and are compulsory.”, comes too, with exit 3. So does “Every paddler must buy a €6 river pass.” It can still miss one in other words. An exception under a heading of its own, such as free postage for faulty goods, comes with the ordinary price and exit 3. Read both and decide which one applies.
* **Rules for a certain hour, age or day**. If a page says “Visitors may use the sauna from 8 am to 10 pm.” and “After 7 pm the sauna is reserved for members.”, a question about 8 pm gives both lines, with exit 3 and a note about the second rule. A question about 9 am gives only the first. The same goes for a rule for an age, a number, a day or a season. If “Admission is £8.” and “Children under 12 pay £3.” stand on a page, a question about a 10-year-old gives the second, usually with the first above it. Ask how late you can get in, and you get the last entry if the page gives one. If it doesn’t, you get the closing time with exit 3. If you name a date and a notice says that the place is closed then, you get the notice and not the usual hours. If a rink opens at 9:10 every day and another section says “On Thursdays the first session starts at 12:20.”, a question about Thursday gives both with exit 3. The same goes for “On the first Sunday of each month the museum is closed.” beside the Sunday hours. **The rule has to say so in figures or names.** “In winter the lido opens at 09:30.” is exit 3 when you ask about January, and “Late evenings belong to the members.” isn’t noticed at all when you ask about 9 pm.
* **A month or a day of purchase**. Ask when a lido closes on Mondays in August, and “In August we move the Monday closing to 14:00.” is the answer. If you don’t name the month, you get the usual hour, and nothing says that August differs. Read the heading too. Under the heading Sauna, “In July it closes at 15:00.” was given for the lido, with exit 0. A page can also say “A stove has a warranty of 5 years.” and “Stoves bought before 1 April 2025 have a warranty of 2 years.” For one bought in March 2025, the second is the answer, with the first above it. If you give only the year, you get both with exit 3.
* **The price for a child**. “How much is a ticket for a child of 5?” gave “For children under six the entry is free.” under the ordinary price. **In Czech and German the ordinary price can be marked as the answer.** Asked “Kolik stojí vstupné pro dítě 5 let?”, the reader gave “Vstupné je 140 Kč.” as the `answer`, then “Děti do šesti let neplatí nic.”, with exit 3 and a note that the page has a line for that age. So read the second line. On a French page it gave only the ordinary price, also with exit 3. Look for other prices with `--text`.
* **Something allowed, and then not**. “Bicycles are welcome on the ferry.” comes with “No bicycles can be carried before 1 May 2027.” from another section, and “Fishing is allowed on the pier.” with “Every angler must have a day permit.” Both are exit 3. So is “Visitors may pick apples in the lower field.” with “Only holders of a picking permit may take fruit.”, and “The ridge trail is open every day.” with “The ridge trail closes in high winds.” If a page says “Use the north gate after dark.” and elsewhere “The north gate has been bricked up. Use the ramp by the crane instead.”, you get both with exit 3. In JSON the ramp is then the `answer` and the old line has the role `before`. The same goes for “The pottery course is in the Birch Room.” and “The pottery course has moved to the Maple Room.” **That warning can be wrong.** “The kayak was removed from my wish list.” made a hire time look out of date. Other wording is missed. “Pottery now meets in the Maple Room.” was left out, with exit 0. “There is a wall where the north gate used to be.” was left out too, and so was “The bicycle deck is being rebuilt this winter, so please leave yours at home.”
* **Rules for a whole group**. “No animals are allowed in the bedrooms.” answers a question about a cat, and “Vehicles must be booked” one about a van. The reader knows a few such groups. The other way round you get exit 3, so a line about dogs is no answer for all pets.
* **Yes or no**. Read what the line is about. A shop’s page said “We repair rucksacks and boots.” and “We sell tents.” Asked whether they repair tents, the reader now prints both lines with exit 3, and says that “repair” is about something else. It does the same if a page has only the opening hours of the café and you ask about the museum. **It can still miss this.** “We service stoves, and radios are sold here.” was the answer to “Do you service radios?”, with exit 0. That is no yes. If you ask “Can I hire a boat without a licence?” and the page only says “You can hire a boat with a licence.”, you get that line with exit 3 and a note that it is for “with licence”. If the page has a line for each, you get the one you asked about. **Other wording can still give you the opposite.** “Dogs on a lead are welcome.” was the answer to “Are dogs without a lead welcome?”, with exit 0.
* **Instructions**. Ask how to do something, and if a heading names it, you usually get every step under it. If a step says “Leave it running” and the reader isn’t sure what “it” is, you get exit 3 and a line that says so.
* **Values in a form**. For number fields and sliders, you get the starting value and the limits, such as `[value 3, max 8]`. A value that could be somebody’s own, such as an age or a phone number, is left out. For the choices in a dropdown and other fields, use [`--form`](#read-cards-forms-and-comments).
* **Addresses**. Ask for a link, a URL or a download address, and an extra line such as `[link: summer → https://…]` gives it.
* **Comments and forum posts**. [Check who wrote each sentence](#discussions).

### Exit 0 with a note

The answer can be there while part of the page is not. You then get exit 0 and one more line:

```text
A berth costs 40 euros a night.
[note: the page breaks off in a sentence, so something may be missing at its end]
```

You can use the answer, but the missing part could hold an exception or a newer price. Say that the source was incomplete. The note can also name a script that couldn’t run, a PDF page that gave no text, a part of a document it doesn’t read, such as a chart or a big picture, a picture without a description beside the answer in a Word or EPUB file, or a login form. With `--json` it is in `notes`. No note doesn’t prove that the page is whole.

### When the answer falls short

Start with what the last line suggests. These steps use the saved copy when there is one.

* **The answer was cut**. Repeat the command with `--more`, or with a larger `--max` if you set one.
* **Something is missing or uncertain**. Read the passage first. The last line can name an ID, such as `k3f9z:12`. Read the section around it, and judge the text yourself. For example, if a page gives a price only per month and you ask for the monthly and the yearly price, you get exit 3 and a note that it is “given per month, not per year”. The same happens if you ask for a price with lunch and the page only has one without.
* **Nothing was found**. The last line can name the nearest sections. Open those first. Then search for exact words, or list the headings. Both print IDs you can open.

```sh
bun read.js "URL" --find="exact words"
bun read.js "URL" --outline
bun read.js "URL" --section ID
bun read.js "URL" --section ID "question"
```

With a question, `--section` looks in that section first. If the answer comes from elsewhere on the page, you get exit 3 and a last line that says so.

**A close match can be right or wrong.** The reader prints the closest passage with exit 3 when it can’t tell. Read it before you use it or throw it away. It can even be about the opposite, such as the quay where a boat arrives when you asked where it leaves. Here is one page that says “Adults pay £14. Under-fives go in without paying.” and, under Getting here, “Leave your car in the field behind the barn.”

| Question | What the reader does | What the page really says |
| --- | --- | --- |
| How much do children under five pay? | Exit 3, prints the ticket prices and says that the price isn’t in the statement that would answer | It answers. They go in free |
| How much is a family ticket? | Exit 3, prints the same ticket prices and says they don’t mention family | It doesn’t answer. £14 is the adult price |
| Where can I park? | Exit 0, prints the line about the field | It answers, in other words |
| What does entry cost for a baby? | Exit 1, names Tickets as the nearest section | It answers, in other words |
| Is there wheelchair access? | Exit 1, names no section | It doesn’t say |

The message is the same for a right and a wrong passage. A nearest section is only “for you to check”, and it can hold the answer, as for the baby in this table. A page can also answer in words the reader doesn’t connect. One said “The watch is splash-resistant.” Asked whether it is waterproof, the reader ended with exit 1. Another said of a smithy “A baker took it over in 2010.” Asked what it is used for now, the reader only gave the year it was built, with exit 3. For a few common pairs it does show the line, always with exit 3. Ask when a bus card expires, and you get “valid for 90 days from the first ride”. Ask whether a child can go in alone, and you get “must be accompanied by an adult”. Ask who a release is named after, and you get who it “pays tribute to”. The last line then often says that “it is said in other words than the question”. That comes from a short list of such pairs, not from understanding the page. If those steps turn up nothing, say that you found no answer on this page, not that there is none.

**Words that look like an option.** Write `--find="--map"` with the equals sign. Everything after `--` is read as words, as in `bun read.js "URL" -- "--crawl"`. Do both when the words come from a page or from somebody else, and quote them, so that your shell doesn’t run anything in them. **Put the address before the `--`.** Bun removes one that comes right after `read.js` or `search.js`, and then the next word still counts as an option. A mistyped option, such as `--limt=500`, ends with exit 64. If it belongs to your question, keep it inside the quotes.

`--find` ignores case and line breaks, and a match can run from one paragraph into the next. It can’t run from a heading into the text below it. Everything else has to match, so try a shorter piece of the wording. It searches the page’s text. If the words are only in a link address, an attribute or a script, it says so and still ends with exit 1.

If the read ended with exit 2, these views can’t get around a refusal, login or bot check, so stop there. One message is different. When a page has both public text and a login form, and the public text doesn’t answer the question, the message suggests `--text` to see the public part.

### See why it chose a passage

Add `--why` to a question. The answer and the exit code stay the same, and lines like these come after it:

```text
[taken k3f9z:2 under “Boat”: all that was asked for is in it]
[passed over k3f9z:9 under “Bus”: does not mention boat]
[left out: 1 hidden passage with words of the question, opacity:0]
[not read: 1 style sheet outside the page, so what it hides is not known]
```

It names up to three passages it passed over, each with a reason. Open their IDs with `--section` if the answer looks wrong. Hidden passages are only counted, so read them with `--rest`. With `--json`, all of this is in `why`.

* **It explains the choice, not the truth.** “All that was asked for is in it” is the reader’s own judgment, and it can be wrong.
* **It doesn’t name everything**. With `--keep` it only speaks of the part you chose. It doesn’t mention what the reader leaves out everywhere, such as a request to turn on scripts. [More on hidden text](#hidden-folded-and-image-text).
* **What it goes with**. A question, on the command line, in the imports and over MCP. Not with a view or `--as`.

### Keep an answer short

`--max N` limits a question to about N characters of page text, 100 or more:

```sh
bun read.js "URL" "What are the safety rules?" --max 100
```

It ends after a whole sentence, list item, table row or line of code. If something was cut, you get exit 3 and a last line that says so, also with `--json`. There is no ID to continue from, so ask again with a larger number. `--max` is for questions and `--limit` is for views. The wrong one ends with exit 64.

## Read the page itself

Leave out the question and choose one view.

| Option | What it prints |
| --- | --- |
| `--text` | The main part of the page as plain text |
| `--markdown` | The same with headings, lists, tables and code blocks |
| `--rest` | What those two leave out, such as menus, forms, footers and hidden text |
| `--outline` | Headings with IDs and the number of characters under each |
| `--find="words"` | Each passage that contains those words, with its ID |
| `--section ID` | The section around that ID. Add `--markdown`, or a question |
| `--links` | Numbered links with their addresses. Add `--rest` for menus and footers |
| `--media` | Pictures, films and sounds with descriptions, captions and addresses. It fetches none of them |
| `--fields`, `--field PATH` | For [JSON](#read-json-data), the list of fields, or the values of one |
| `--meta`, `--records` | [Author, dates, structured data and table rows](#read-page-details-and-rows) |
| `--cards`, `--rows`, `--form`, `--thread` | [Repeated boxes, form fields and comments](#read-cards-forms-and-comments) |
| `--feed` | [The feed the page names](#open-the-feed-of-a-page), with one more request |
| `--api=wordpress` | [A WordPress post from the site’s own data](#read-a-wordpress-post-as-data), with one more request |
| `--regions` | [What was kept, removed or hidden](#read-only-part-of-a-page), with word counts |
| `--source`, `--cleaned` | [The markup, as text](#look-at-the-markup) |

For a view, exit 0 means the view is complete. It doesn’t mean you have seen the whole page. The last line of `--text` and `--markdown` says how much was left out, and whether scripts hold data that only a question can reach.

`--limit N` stops after about N characters of page text, 200 or more. A cut ends with exit 3, and the last line gives the options that continue it with `--from`. Put them after the same URL. Without a limit, `--find` stops at 6,000 characters, `--links`, `--media`, `--meta`, `--fields`, `--field` and `--records` at 12,000, and `--source` and `--cleaned` at 20,000. Links and pictures have IDs of their own, such as `k3f9z:L5` and `k3f9z:M5`, so continue a list with the ID it gives and the same option. A question takes [`--max`](#keep-an-answer-short) or `--more` instead of `--limit`.

An ID belongs to one saved copy. A command with an ID reads that copy at any age and fetches nothing, so check the date at the top. Once a newer copy replaces it, the old ID ends with exit 64. Look the place up again with `--find` or `--outline`.

`--markdown` writes links with their full addresses and puts `>` before quotations and notes the page marks as such. `--text` prints only the words of a link. Struck-out text appears between `~~` marks. Check two things before you copy from Markdown:

* **Links**. A link that can’t be placed on its own words is left out, and the last line counts those. `--links` still lists them. Links inside code blocks are among those left out.
* **Formulas**. If the page supplies LaTeX, that is what you get, such as `\pi r^2`. If it only has MathML, you get one line, such as `1/2`, `r^2` or `sqrt(2)`. For a sum with limits or a matrix, the last line says that one line can’t show it in full. A formula that is a picture shows up only in `--media`.

**The reader puts its own notes in square brackets.** If the page has a line that looks like one, such as `[PARTIAL: …]`, `[written by …]` or `NO PAGE: …`, it is printed with a `\` in front. It goes by a list of known notes, and code blocks in Markdown stay as they are. If you need to be sure who wrote a line, use `--json`, which keeps page text and `notes` apart.

### Hidden, folded and image text

* **Hidden text it recognizes**. This covers templates, closed dialogs and popovers, the `hidden` attribute, text for browsers without scripts (`<noscript>`), and `display:none`, `visibility:hidden` or `opacity:0` written in the tag itself or in the page’s own `<style>`, also in rules such as `.box .old` or `.tab:not(.open)`, in cascade layers and through CSS variables. `--text` and `--markdown` leave it out, and `--rest` prints it with the reason. An answer that rests on it ends with exit 3 and says that it is hidden. It can be old or meant for later, so don’t report it as something the page tells visitors.
* **Hidden text it misses**. **The reader doesn’t load separate stylesheets**, and most sites use them. Text that such a file hides counts as ordinary text and can give exit 0. The answer only says that there was one if you add [`--why`](#see-why-it-chose-a-passage). Text hidden by a tiny size, by `transform` or behind another element counts as ordinary too. So does text with `opacity:0` and a transition.
* **Text put out of sight**. Text cut away with `clip-path` or moved far off the page by the tag or the page’s own `<style>` is often meant for screen readers. An answer that rests on it ends with exit 3. If another line that can be seen answers, you get that one with exit 0, and a last line names the other.
* **Text that may be hidden**. If the answer stands in a part marked `aria-hidden`, or under a class such as `sr-only` whose separate stylesheet wasn’t read, a last line says that it “may be on show or not”. The exit code stays 0. If such a line says something else than one without that mark, you get both with exit 3. A class with any other name brings no warning. In JSON these lines have the reason in `unseen`. **It doesn’t mean that the text is hidden**, so open the page if it matters. `--text` and `--markdown` print text of this kind and the one above without a word about it.
* **Rules for some browsers only**. If the reader can’t judge an `@supports` condition, text hidden there counts as hidden, and the last line names the condition. A rule for one make of browser, such as `-moz-…`, is ignored.
* **Text you never see**. A `<noscript>` passage that only asks to turn on scripts or change the browser is left out everywhere, also from `--rest`. `--source` has it.
* **Text that depends on the screen**. A rule that hides something only on narrow screens is ignored. If something shows only on some screens, an answer from it ends with exit 3 and says so.
* **Folded text**. A closed `<details>` or the panel of a button that opens it counts as ordinary text, because a visitor can open it. Text inside that is hidden on its own still counts as hidden. If an open and a folded line give two different prices or times, “free” and a price, or a yes and a no, you get both with exit 3. It can miss others. In JSON, its folded lines have `"collapsed": true`.
* **Images**. The reader never looks at a picture, but the description the page gives it can answer a question. Print doesn’t say that a line comes from one. In JSON it has `"from": "image description"`. It can miss one, and `--media` lists them all.

### Damaged pages

If HTML or JSON visibly breaks off, such as inside a tag, a comment or a table, a view ends with exit 3 and says where. A question that finds nothing on it also ends with exit 3, because the answer may be in the lost part. The reader doesn’t notice every cut.

* **An answer from before the break** can still end with exit 0, with [a note](#exit-0-with-a-note).
* **A page that stops after a full sentence** gives no warning, and one cut inside a sentence gives it only sometimes. Many pages leave tags open, so that alone proves nothing.
* **A hidden tag that is never closed** makes the text after it count as hidden.

**A PDF with scanned pages** is treated the same way. With `pdfimages` installed, the reader names the pages that are only a picture. Without it, it names the pages that gave no text and says it can’t tell a scan from a blank page. A question that finds nothing then ends with exit 3 in both cases.

If a page looks too short, compare it with the original. An HTML page without any text ends with exit 2, but `--meta` still works on it.

### Follow a link

List the links, then open one by its ID. Keep the address of the page the link is on.

```sh
bun read.js "URL" --links
bun read.js "URL" --follow k3f9z:L5 "What does it cost?"
```

Leave out the question to print the linked page, or add a view. A link marked `[other site]` isn’t followed. To read it, give its address yourself. The reader also turns down **some** links that seem to change something or end a session, such as `/logout`, `/account/delete`, `/basket/empty`, `/cart/add/kayak`, “Accept invitation”, “Apply changes” or “Mark all messages as read”. You then get exit 64 with its address, and nothing is asked. A help article such as `/help/delete` opens as usual. This goes by common words and by the shape of a short order, so **even a link that plainly names an action can be opened**. “Place order”, “Book now” and “Leave group” were, on a test site. In other tests it opened “Unsubscribe immediately” and “Reset password”, links to sign up or place a new order, and one that led on to an enrolment. All of them stood on invented sites. So is one that only says “More”, whatever it does. Look at the link before you follow it, and don’t let an agent follow links on a site you don’t know without you. If a link could do more than show a page, leave it and ask whoever you work for. Some plain titles are turned down too, such as “Water all plants at dawn”. If you are sure that it’s an ordinary page, give its address yourself. **An address you give yourself isn’t checked this way**, even if it is `/mark-all-as-read`. The first page isn’t fetched again, and the site isn’t told which page you came from.

A link can point to a place on a page, such as `#junior`. Your question is then answered from that place, whether you follow the link or paste its address:

```sh
bun read.js "https://club.example/fees#junior" "How much does membership cost?"
```

If the answer comes from elsewhere on the page, or the page has no such place, you get exit 3 and a last line that says so. The place also holds through a redirect, unless the redirect names one of its own. **To cite a place, use the `address` of the passage** in JSON, and check it against its heading in `path`. `source.final` and the address above a view name the place you asked for, even if the page has no such place. Views such as `--text` still show the whole page. To print just that part, follow the link without a question.

### Read only part of a page

`--keep` reads only the elements you name, and `--remove` leaves some out. Both take CSS selectors and work with a question or a view, on HTML pages only. `--regions` shows what a choice took.

```sh
bun read.js "URL" --keep "#fees" "How much is a canoe?"
bun read.js "URL" --keep "main" --remove ".ad, aside" --text
bun read.js "URL" --keep "main" --remove ".ad, aside" --regions
```

* **Selectors**. A tag, `.class`, `#id`, `[name]` or `[name=value]` (also `~=`, `|=`, `^=`, `$=` and `*=`), joined by a space, `>`, `+` or `~`, with commas between several. `:not()`, `:is()`, `:has()`, `:nth-child()`, `:first-child` and similar ones by position work too. Anything else, such as `:hover`, ends with exit 64.
* **No match**. If nothing matches `--keep`, you get exit 1 and the rest of the page isn’t read. If nothing matches `--remove`, the page is read in full and a line says so. With several selectors, it doesn’t say which one had no match.
* **Headings**. If `#fees` is the ID of a heading, `--keep "#fees"` keeps only that heading. For the text under it, use `--section` or put `#fees` in the address. Headings above the part you keep are left out, so check what a price belongs to.
* **What was taken**. `--regions` lists each element that was kept, removed or hidden, with the reason and a word count, but not its words. Without a choice it lists only what the page hides, and exit 1 means it found nothing of that kind.
* **What it proves**. `NOT FOUND` covers only the part you chose. Hidden text stays marked as hidden.
* **IDs**. An ID printed with a choice works only with the same `--keep` and `--remove`. Neither goes with `--follow`.

## Read page details and rows

`--meta` prints what the page says about itself. Add a path for one value.

```sh
bun read.js "URL" --meta
bun read.js "URL" --meta author
bun read.js "URL" --meta 'meta["og:title"]'
bun read.js "URL" --meta "data[0].offers.price"
```

* **What it lists**. Title, description, language, site, author, `published`, `modified`, canonical address, image, icon and word count, as far as the page has them. Below that, `meta` holds the page’s own tags, `data` its JSON-LD and `json` its other JSON blocks. JSON inside ordinary JavaScript isn’t included.
* **Nothing is guessed**. If the page names no author, you get exit 1, even when a byline stands in the text. Ask a question for that. If a data block is broken and could hold the value, you get exit 3.
* **When sources disagree**. If the tags and the structured data give different dates or authors, a last line shows both. The value on top is not proven right. Ask for `--meta published` and read that line.

`--records` prints table rows, terms with their descriptions, and lists of “name: value”, one per line and each with an ID:

```text
k3f9z:4  Size: Small | Price: €29
k3f9z:5  Size: Large | Price: (empty)
```

Add `--keep "#prices"` to read one table only, or `--json` for named fields. If the page uses boxes and no table, you get exit 1. Try `--cards`.

### Read cards, forms and comments

Four more views read what the markup of an HTML page repeats or asks for. They go by tags, not by meaning.

```sh
bun read.js "URL" --cards
bun read.js "URL" --rows ".card" --col "name=h3" --col "price=.price" --col "page=a@href"
bun read.js "URL" --form
bun read.js "URL" --thread
```

| Option | What it prints |
| --- | --- |
| `--cards` | Boxes of one kind, such as products, each value under the class or tag the page gives it |
| `--rows`, `--col` | The rows and columns you name. After `@` you can take `href`, `src`, `alt`, `title` or `datetime` |
| `--form` | The fields a visitor sees, with their kind, choices, limits and whether they are required |
| `--thread` | Comments with author, date and the comment each one answers. Quoted words stand after `>` |

A missing value leaves a gap and moves nothing:

```text
# 2 × div.card
1  title: Birch | price: €12 | stock: 4 left
2  title: Cedar | price: (empty) | stock: none left
```

* **Check the first rows against the page.** Names come from the page’s classes, so they can mean nothing, such as `text-lg`. Lines without a class stand together under `text`. In that case, name your own columns with `--rows` and `--col`.
* **More than one kind of box**. `--cards` lists every kind it finds, and comments count too. In CSV they all share one table, with blanks. Choose one kind with `--keep ".card"` or `--rows`.
* **Exit 3**. A column fits nothing in any row, the page offers more replies, or a reply answers something that isn’t there. The last line says which.
* **Several values in one column**. All are printed, as in `price: €28 ; €31`. With your own columns, `--json` has the first under `value` and the others under `more`. In CSV they share one cell, one on each line.
* **Boxes inside boxes**. A box inside another one of its kind is a row of its own, and the outer row doesn’t get its price. Only `--json` says so, with the number of the outer row in `inside`.
* **Exit 1**. No such thing was recognized. A single box isn’t a card, and names in bold in plain boxes aren’t comments, so look with `--text` before you say that the page has none.
* **Hidden parts**. What the page’s own `<style>` hides is left out. **What a separate stylesheet hides is still in the list**, and nothing says so.
* **Forms**. What is typed into a field, the value it starts with, hidden fields and the address the form goes to aren’t printed. A password field is only counted. If a page has several forms, the fields stand under `# form 1`, `# form 2` or `# in no form`, and `form` has the number in JSON.
* **From code**. In JSON, cards are in `records`, form fields in `form_fields` and comments in `comments`. Each value of a card has `from`, the element it came from.

`--keep` and `--remove` choose the part to look in. For a file to pass on, see [`--as csv`](#save-an-answer-a-screenshot-or-a-pdf).

## Read feeds, captions and documents

These need only Bun. Give an address or use `--file`, and ask a question or choose a view.

```sh
bun read.js "https://example.com/feed.xml" --records
bun read.js --file talk.vtt "When was the old bridge closed?"
bun read.js --file lease.docx --markdown
```

| What | What you get | What you don’t get |
| --- | --- | --- |
| RSS and Atom feeds | Each entry as its own section, with its text, date, author and links under the names the feed uses. `--records` has one record for each entry, with `title`, the fields the feed gives and `text` | The full article, if the feed only has a summary. Open its link for that |
| WebVTT and SubRip captions | The words under their time, and the speaker if the file names one. Two speakers in one caption each get their own words, under the same time | The film. `--find` prints no time, so open the ID it gives with `--section` |
| Word, `.docx` and `.docm` | Headings, text, lists, tables and notes. The description of a picture can answer a question, and `--media` lists it. `--rest` has headers, footers, margin comments and hidden text | What a picture shows, list numbers and page numbers. Text deleted with tracked changes is left out |
| EPUB books | The chapters in reading order. One without a heading goes by its name in the contents, or its own title. Descriptions of pictures, as in Word | What a picture shows, and links between chapters |

Captions that make up one sentence are joined, from the start of the first to the end of the last:

```text
00:00:01.000 --> 00:00:06.000
Anna Berg: Welcome. The old bridge was closed in 1987.
```

* **Nothing inside is opened**. Links, films, macros and embedded files stay closed. A document is unpacked in memory only. One part may take up to 25 MB unpacked and all parts together 40 MB. Anything bigger ends with exit 2.
* **What isn’t read**. Charts, embedded files, encrypted chapters, book pages with only a picture and big Word pictures without a description are named. A view then ends with exit 3, and an answer has [a note](#exit-0-with-a-note).
* **Smaller pictures**. If one without a description stands beside the answer, a last line says that it wasn’t read. The exit code stays 0. **A printed answer doesn’t mention one further away**, and a tiny one, such as 0.5 cm wide, is never mentioned. Views and misses only mention bigger ones. In JSON, `notes` also names one further away. The reader never looks at what a picture shows, so open the document if one could matter. On an HTML page, an answer never mentions such a picture.
* **Long feeds**. `--records` cuts a long list only between entries, so one long entry prints whole, even past the limit.
* **Broken files**. A damaged document ends with exit 2. A feed, caption file or document whose text breaks off gives you what came before, with exit 3 for a view.
* **Not supported**. Old `.doc` files, spreadsheets, presentations, OpenDocument files, RTF, ASS and SSA subtitles, PostScript, MHTML, files with a password and fully encrypted books end with exit 2. **Other XML and other text formats print as they are, with exit 0**. A last line often says so for XML, but not always, and never for a subtitle format such as LRC. Don’t take that as a proper read.
* **Options**. `--keep`, `--remove` and `--cleaned` are for HTML only. `--source` works for feeds and captions, not for documents. `--meta` has the title of all of them, and the author and dates a document gives. For the author of a feed entry, use `--records`.
* **From the web**. The site has to send a fitting file type, or the address has to end in `.docx`, `.docm` or `.epub`. Otherwise you get exit 2.

### Open the feed of a page

Many sites name a feed in their markup. `--feed` finds it and reads it in place of the page.

```sh
bun read.js "URL" --feed --records
bun read.js "URL" --feed "What changed in the last release?"
bun read.js "URL" --feed=2
```

* **Several feeds**. If more than one could be opened, they are listed with exit 3 and none is opened. Choose one by its number, or by a word from its title or address, as in `--feed=releases`. **Write the equals sign.** After a space, the 2 counts as your question, and a line on stderr says so.
* **What isn’t opened**. A feed on another site, one with a login, or with a token or a longer code in its address, and one whose address says that it changes something. You get the reason and exit 3 if you ask for it, or if there is no other. If there is exactly one it can open, it opens that one and doesn’t mention the rest.
* **The same site** means [the site, not the exact host](#what-counts-as-the-same-site). `feeds.example.com` belongs to `www.example.com`. Another port or plain `http` from an `https` page doesn’t.
* **No feed named**. You get exit 1. The reader doesn’t try usual addresses.
* **Something else came**. If the address gives a web page and not a feed, you get exit 3 and a line that says so.
* **Which feed it was**. A line such as `[the feed “Boat news” of https://…]` says so, under the answer to a question and above a view.
* **Requests**. One for the page and one for the feed. If your address is a feed already, that is the only one.
* **What it doesn’t go with**. `--follow`, `--section`, `--keep`, `--remove`, `--rows`, `--cache only`, `--file`, `--login` and several addresses.

### Read a WordPress post as data

A WordPress page can name an address where the site gives that same post as data. `--api=wordpress` reads the post from there. That helps if the page is empty without its script, or if you need the exact dates.

```sh
bun read.js "https://blog.example/plum-jam/" --api=wordpress
bun read.js "https://blog.example/plum-jam/" "How long do I simmer the fruit?" --api=wordpress
```

A line says where the text comes from. It stands under the answer to a question, and above a view:

```text
[from the site's own data, not from the page as shown: post 42, https://blog.example/wp-json/wp/v2/posts/42; published 2026-10-03T08:15:00Z; changed 2026-11-19T17:40:00Z]
```

* **What you get**. The title, the text and both dates, as far as the site gives them. The author, comments and everything around the post are left out. With `--json`, `source.api` has the number of the post, both addresses, the dates and the names of the fields that were used.
* **What it asks for**. The page, and then the one address in its `<head>`. It sends no cookies, and each is reused for 15 minutes. If the page names no such address, or more than one, you get exit 2 and nothing is guessed. The reason comes with it, and the page itself can still be read without `--api`.
* **What has to fit**. The page must be on `https`. The address must be on the same host and end in `/wp-json/wp/v2/posts/` and a number. What comes back must be that very post, with the page’s own address, published and without a password. Anything else is exit 2. WordPress pages, other kinds of entries and other systems aren’t supported.
* **Redirects**. A page that has moved within its site is followed. The address of the data has to answer itself, so a redirect there is exit 2.
* **If the site refuses the data**, you get exit 2, and that address isn’t asked for again for at least 15 minutes, also with `--fresh`. Stop there.
* **What it goes with**. A question, `--text`, `--markdown`, `--outline`, `--find`, `--links` and `--json`. In [Bun and Node](#import-it-in-bun) it is `{ question: '…', api: 'wordpress' }`, for one page. It doesn’t work over MCP, or with a file, several addresses, a login or the options that open Chrome. `--browser never` is allowed, because Chrome isn’t used here anyway. `auto` and `always` end with exit 64.
* **How far it was tried**. Live once, with an earlier revision, on one post of [wordpress.org](https://wordpress.org/news/2024/11/rollins/) on 24 December 2026. The page and its data both came, but the question who the release is named after ended with exit 1, although the post says so in other words. This revision finds such a line on an invented page, with exit 3. It wasn’t tried on the live post again. After exit 1, ask with words the post would use, or read it with `--text --api=wordpress`. Everything else in this list was checked on an invented site on this machine.

### Discussions

On an HTML page with comments, answers or posts, the reader puts the writer’s name above the words, if the page’s markup names one:

```text
# Comments > Lena Fox > Marek Dub
[written by Marek Dub, 2 February 2026, in reply to Lena Fox]
Marek Dub 2 February 2026
  - I stay below 180 degrees.
```

The line in brackets appears if there is a date or a reply. With `--json`, `comment` holds `author`, `date` and `reply_to`. If a comment has no name, the line says “written by somebody the page does not name”, and `author` is `null`. That also works if only one comment is signed, or none. It depends on how the page marks its comments, though. A link to a profile or “Ann Lee wrote:” is enough. **A name in bold or on a line of its own isn’t.** You then usually get the words below that name with exit 3 and a note that “the page does not mark who wrote it”. The words of the person before can stand above them. That also goes for a name with a date beside it. So read such a page with `--text` before you quote anyone. A name can also come from the description of a small picture of the person.

**Quoted words stay apart.** If somebody quotes another comment, the quoted lines stand after `>`, and in JSON they have the role `before`, not `answer`. A quotation inside a sentence keeps its marks, as in: I heard “the fee is 9 euros” but that was last year.

To get one person’s words, ask with the full name as the page writes it. A first name alone ends with exit 3 and a line with the full one. If that person wrote nothing about it, you usually get exit 1. **Exit 1 doesn’t prove it, though.** If the page doesn’t mark its comments as such, the reader can miss what that person wrote. Look with `--text` before you say so. If two writers share a first name, you get both. Read the name above each comment.

**Exit 0 is not enough here.** Check three things before you quote someone:

* **Whether the words answer**. The right name above a comment doesn’t mean that it answers your question.
* **Comments without a name**. They are marked, and a question such as “Who says …?” ends with exit 3 for one. On a page that doesn’t mark its comments, nothing tells you. Don’t give the words to the name above them then.
* **Whether others disagree**. If people give different figures or recommend different things, you can get exit 3 and a last line that says so. That also works for different days, and for different advice such as oil or lacquer. For “sand it” and “never sand it” the line says that they “do not agree”. **Don’t count on it.** Advice in quite different words can be missed. Read the thread with [`--thread`](#read-cards-forms-and-comments) or `--text` before you call something agreed.

## Look at the markup

`--source` prints the HTML the server sent, and `--cleaned` prints it without scripts, styles, forms, classes and comments. Both are text. Nothing in them is run or opened.

```sh
bun read.js "URL" --source --limit 5000
bun read.js "URL" --cleaned --keep main
```

* **Long pages**. A cut ends with exit 3, and the last line gives the `--from` that continues it, such as `k3f9z:0+5000`. The pieces join up without gaps.
* **It can still hold secrets**. Values are replaced by `[left out]` when their name looks like a token or password, or when they sit in a hidden or password field. The reader goes by names it knows. An email address in a form, a comment or `const pin = "…"` stays. Read the output before you share it.
* **Don’t trust it**. It is written by the page. Never open or run it as if it were safe, not even the cleaned version.
* **Where it came from**. If the saved copy came from the browser, a line says so. `--fresh` fetches the page again. `--source` works even if the page is empty without its script.
* **Limits**. `--source` covers the whole page, so it doesn’t go with `--keep` or `--remove`. Neither works on a PDF or with a login file. `--cleaned` needs HTML, and it marks text hidden by a tag but not by a stylesheet.

## Save an answer, a screenshot or a PDF

These write one new file. Only the command line has them.

```sh
bun read.js "URL" "What does it cost?" --out answer.txt
bun read.js "URL" --markdown --out page.md
bun read.js "URL" --screenshot top.png
bun read.js "URL" --full-page all.png
bun read.js "URL" --full-page all.png --pictures
bun read.js "URL" --pdf page.pdf
```

| Option | What goes into the file |
| --- | --- |
| `--out FILE` | What would have been printed for a question or a view. With `--json`, the object. |
| `--screenshot FILE` | What a browser window of 1280 by 900 pixels shows, as `.png`. The line on the screen says from where to where on a longer page |
| `--full-page FILE` | The page from top to bottom, at most 15,000 pixels high, as `.png`. A part that scrolls on its own is let out if it is as high as the window. If it can’t be, or if a list keeps only the rows in sight, you get exit 3 and a line that says so |
| `--pdf FILE` | The page laid out for paper, at most 100 pages, with text you can search |

* **The page’s pictures are missing unless you add `--pictures`**. Without it their places are empty, also in a PDF, and a last line counts them. A description can stand there instead. Drawings and pictures inside the markup itself do appear. Films and web fonts are never loaded.
* **What `--pictures` loads**. Pictures of the same site, at most 40 and about 15 MB, each with a request to that site. A last line counts those from another site, those over the limit and those that failed, with exit 3. One that loads only when you scroll to it needs `--scroll 5` or more. A picture whose address says that it changes something is left out, but that check knows only some forms. `--pictures` goes only with these three options. The reader still doesn’t look at what a picture shows.
* **Read the line on the screen**. It says where the file is and how big. For `--out` it also has the exit code of what’s inside. With exit 3 the file is there but something is missing, for example because the page was too long, or because a frame or the element you waited for didn’t come up. A frame from another site stays empty and is named, with exit 0.
* **No file**. After exit 1 or 2, nothing is written, and the last line says so.
* **For somebody else’s use**. `--as quote` prints an answer as a quotation with title, heading, address and date. `--as csv` prints `--records`, `--cards` or `--rows` as a table. Both also work without `--out`. See [below](#pass-on-a-quotation-or-a-table).
* **Nothing is replaced**. If the name is taken, even by a link, or the folder doesn’t exist, you get exit 64 before anything is fetched. Only you can read the new file.
* **What they need**. `--out` needs nothing more. The other three need Chrome or Chromium and open the page each time. They take `--wait`, `--scroll`, `--lang`, `--timeout` and `--space`.
* **What they don’t go with**. Screenshots and PDFs answer no question, so ask in a call of its own. They take one web address, and no view, `--file`, `--keep` or `--cache`. `--out` works with `--file` and with several pages, which all go into one file. None of the four works with `--login`.

### Pass on a quotation or a table

```sh
bun read.js "URL" "What does it cost?" --as quote
bun read.js "URL" --cards --as csv --out cards.csv
```

The exit code stays the same, and a warning stays under the quotation. An answer from two sections becomes two quotations, each with its own heading. For CSV, warnings go to stderr, so they don’t end up in the table. With `--out` they are on the screen. **Import CSV columns as text.** The page wrote the cells, and one that starts with `=`, `+`, `-` or `@` is written as it stands, so a spreadsheet may run it as a formula. A line on stderr counts such cells, but not plain negative numbers. A cell can hold several lines. `--as` takes one page, and doesn’t go with `--json`.

## Read JSON data

An address, a file or standard input can hold JSON, or one JSON value per line. You can ask a question, or print exact values. Say `plans.json` holds this:

```json
{"id": 12345678901234567890, "plans": [{"name": "Solo", "price": 7.50}, {"name": "Team", "price": null}, {"name": "Large", "price": ""}, {"name": "Custom"}]}
```

Start with the list of fields, then name one:

```sh
bun read.js --file plans.json --fields
bun read.js --file plans.json --field "plans[].price"
```

The second command ends with exit 0 and these lines:

```text
plans[0].price: 7.50
plans[1].price: null
plans[2].price: ""
[left out in 1 of 4 places: plans[3].price]
```

So `null`, an empty text and a missing field stay apart. **Read the last line even with exit 0**, because it names the entries that lack the field.

* **Paths**. `plans[0]` is the first entry, `plans[]` is all of them and `prices.*` is every field. Use `a["odd name"]` for names with other signs. Quote the path in the shell. Capitals count.
* **Digits**. Values print as they stand, so `id` stays `12345678901234567890`. With `--json`, `value` is a normal JSON number, so `7.50` becomes `7.5`. A number that would be rounded also has its exact digits in `raw`.
* **No such field**. Exit 1 lists the names that are there.
* **Damaged data**. If it stops in the middle, you get what came before, with exit 3. If it is broken in another way, it counts as plain text and `--field` ends with exit 64. `--field` doesn’t read HTML pages either. For JSON inside one, use [`--meta`](#read-page-details-and-rows).

From a program, use `curl ... | bun read.js --file - --field "plans[].price"`, or give the address directly.

## Read a saved page

Use `--file` with a path in place of the address, or `-` for standard input.

```sh
bun read.js --file page.html "What does it cost?"
bun read.js --file page.html --outline
cat page.html | bun read.js --file - "What does it cost?"
```

Each file can have up to 25 MB: HTML, plain text, Markdown, JSON, a text PDF, or [a feed, captions, a Word document or an EPUB book](#read-feeds-captions-and-documents). `--more`, `--section`, `--json` and every view work as they do for an address. For several files, [repeat `--file`](#read-several-pages). Standard input has no file name, so the reader tells HTML and JSON from the content.

* **Nothing is fetched**. No link is opened, no script is run and no copy is kept. That is why `--follow`, `--fresh`, `--login`, `--stop` and an address end with exit 64. If another program downloads the page for you, the reader’s limits don’t apply to that download.
* **IDs**. They work as long as the content stays the same.
* **Pages built by a script**. A file that is empty without its script ends with exit 2. So does a missing, empty or unreadable file. If a sparse file has some text beside its script, the reader uses that text. Views, and answers with exit 1 or 3, note that the script may add more. A complete answer doesn’t.
* **What is printed**. Views and JSON include the full path of the file. Remove it before you share the output if it is private. If the file has no title of its own, a printed answer starts with the text and doesn’t name the file. With `--json`, `source.file` has the name and `title` is empty. For standard input, `source.file` is empty too.

Only the command line can read files. The imports and the MCP server can’t.

## Read several pages

Put up to 10 full addresses before one question or one view. For up to 50, write them in a file, one a line, and use `--list`. Blank lines and lines that start with `#` are skipped, and `--list -` reads standard input.

```sh
bun read.js "https://a.example/x" "https://b.example/y" "What does it cost?"
bun read.js --list pages.txt "What does it cost?" --stream
bun read.js --file a.html --file b.pdf "What does it cost?"
```

Each page gets its own heading and exit code, and the last line counts the results. One failed page doesn’t stop the others. If you write the addresses out, a mistake in any of them stops the call before anything is fetched. In a list, or with `--stream`, only that line fails, with exit 64. A path in a list is never opened as a file. A wrong line is named by its number and not printed back. Keep passwords out of lists all the same.

| Exit for the whole call | What it means |
| --- | --- |
| 0 | Every page gave an answer, or every view is complete |
| 1 | Every page was read, and none had a match |
| 2 | No page could be read |
| 3 | Anything else, such as one answer and one page without a match, or a page that refused |

With exit 3, check the code beside each page. A page that couldn’t be read says nothing about the answer.

* **As they arrive**. `--stream` prints each page when it is ready, so the order can change. The number in `== 2/3` is its place in your order. With `--json` you get one object per line, `"type": "page"` with `n`, `of` and `input`, and last `"type": "end"` with the counts and all exit codes in your order. It needs more than one page, or a list, and doesn’t go with `--out`.
* **Stop early**. Ctrl-C prints what is ready, says which pages weren’t read and ends with exit 3. Pages it hadn’t got to aren’t asked for.
* **Several files**. Repeat `--file`, up to 10 times. They are read in your order and nothing is fetched. A missing file ends with exit 2 in its place. One of them can be `-`. Files and addresses don’t go together.
* **Limits**. `--timeout` counts for the whole call. `--wait`, `--scroll` and `--section` take one page only. Printed answers are shorter than in a single read, and views stop at 6,000 characters a page unless you set `--limit`.
* **Requests**. One site gets one request at a time, and four sites are read at once. If a site asks to slow down, is unavailable for now (HTTP 503) or shows a bot check, its other pages in the call are skipped, and [the site is left alone](#when-a-site-asks-for-a-pause) for 15 minutes, or for as long as it asks.

### Go on with a long list

Add `--checkpoint` and a file name, and a list that was interrupted can go on where it stopped:

```sh
bun read.js --list pages.txt "What does it cost?" --checkpoint progress.jsonl
```

Run the same command again. Every page has one of these states:

| Page | What happens the second time |
| --- | --- |
| Read, or refused | Printed again from the file, marked “read in an earlier call”. The site isn’t asked |
| Being asked when the call ended | Named with exit 2 and **not asked again**, because the site may have got the request. Read it alone if you need it |
| Not begun | Read now |

The last line counts them, such as `[checkpoint: 2 read in an earlier call and not asked again, 1 left open by it and not asked again]`. In `--json` that is in `checkpoint`, and each page has `earlier` or `unknown`.

* **The same list only**. With other addresses, another order, question or option you get exit 64, and the file stays as it is. For newer answers, use a new file.
* **The file**. It holds the addresses and what the pages said. The reader creates it so that only you can read it. If a copy can be read or changed by others, or belongs to somebody else, you get exit 64. The file stays as it is, and no site is asked. If you trust what is in it, run `chmod 600 progress.jsonl` and repeat the command. On Windows there is no such check. `--clear` doesn’t remove it, so delete it yourself. A file that isn’t such a checkpoint is never replaced, and two calls can’t use one at the same time.
* **What it goes with**. `--list` only. A crawl goes on [with `--resume`](#stop-a-crawl-and-go-on).

## Look through one site

Use this when you know the site but not the page. Try a single page first, because these options contact the site many times. From code there are [`crawl` and `map`](#import-it-in-bun), and over MCP [`crawl_site`](#connect-an-mcp-client). Only a crawl on the command line can go on later.

**Stay with it, and don’t run it unattended.** It can ask for an address that does something. It leaves out some links and redirects that look like that, such as `/add-to-cart` or `/account/delete`, and if a redirect leads to one, it doesn’t call the site fully read. **It only goes by common words and the shape of a short order.** On a test site it opened links called “Place order”, “Book now” and “Leave group”, and in other tests “Unsubscribe immediately” and “Reset password”. An address such as `/x7?u=1` says nothing about what it does, so the reader asks for that too. Start at a plain page such as the front page or the docs, not at an offer, shop or account link.

Reading a single page stops at such a redirect too, with exit 2 and the address it leads to. It only opens that address if you give it yourself, so don’t do that just to get past the message. A redirect to a login page is followed. In Chrome, the page’s own scripts are stopped at such an address too. Only a missing answer tells you, with exit 3.

```sh
bun read.js --map "https://docs.example.com/"
bun read.js --crawl "https://docs.example.com/auth/" "How long is a token valid?" --include "/auth/"
bun read.js --resume ID
```

`--map` lists addresses, from the page you gave and from the site’s own sitemaps. `--crawl` reads the pages one after another and prints each one when it’s done. It takes a question, a view such as `--markdown`, or neither. Then you get one line for each page.

| Option | What it sets | Usual | Most |
| --- | --- | --- | --- |
| `--pages N` | How many pages to read | 20 | 500 |
| `--depth N` | How many links away from your address | 2, for `--map` 1 | 10 |
| `--timeout N` | Seconds for the whole call | 120 | 3,600 |
| `--megabytes N` | How much to load | 20 | 500 |
| `--pause N` | Seconds between two requests | 1 | 60 |
| `--urls N` | How many addresses `--map` lists | 500 | 5,000 |
| `--include`, `--exclude` | Paths to keep to or leave out, such as `"/docs/"` or `"*/old/*,*.pdf$"` | | |
| `--first` | Stops at the first full answer | | |

`--max`, `--limit`, `--space` and `--json` work too. With `--json` there is one object per line, first the start, then each page, and last the summary. The other options for one page end with exit 64, for example `--lang`, `--out`, `--fresh`, `--wait`, `--keep` and `--login`.

* **What it asks for**. First the site’s `robots.txt`, which it follows, then your address, the sitemaps named in `robots.txt`, and page after page. Pages whose link shares words with your question come first. It makes one request at a time, and waits longer if `robots.txt` asks for that. Copies from the last 15 minutes are used without a request.
* **What it stays within**. The same scheme, host and port. So `www.example.com` and `docs.example.com` are two sites here. A sitemap or redirect that leads elsewhere is named and not followed.
* **What it leaves out**. Links that `robots.txt` or `nofollow` excludes, those links it recognizes as changing something or logging in or out, addresses with a session in them, and archives and office files. The last lines count them. It goes by common words in the address and in the link, such as `/logout`, `/account/close` or “Cancel booking”, also in German, Czech, French, Spanish and some other languages. It also leaves out some plain pages, such as one called “Bake my bread”. **It can’t know them all.** It asked for `/bye?u=1`. If a site has links like that, keep to one part with `--include` or name them with `--exclude`.
* **No script is run**. A page that needs one is named as unread. Read it alone with its address.
* **What a page prints**. A page that is only close gets one line with the reason. In a view, each page stops at `--limit`, which is 2,000 characters if you leave it out. A cut makes it exit 3.

| Exit | What it means |
| --- | --- |
| 0 | With a question, at least one page answers. **It doesn’t mean that all pages were read.** Without a question, everything within your limits was read |
| 1 | Everything was read, nothing was left out, and no page answers |
| 2 | Nothing could be read, for example because `robots.txt` was refused |
| 3 | Something was not read or listed, or two answers disagree. The last lines say what |

One link to log in or out, or to an archive such as a `.zip`, is enough for exit 3 instead of 1, also with `--exclude`. In `--json`, the last line has `gaps`, the list of what is missing.

**Compare the answers yourself.** If two pages give different figures, days, places or ways to do something, or one says yes and the other no, you get exit 3 and a line that names both. It doesn’t say which one is right. It goes by known wordings, so two pages with different advice can still both print with exit 0 and nothing to tell you.

### Stop a crawl and go on

Ctrl-C ends a crawl in order. Its name is in the first line, and `--resume ID` goes on from there. `--pages`, `--timeout` and `--megabytes` count anew. Everything else stays as it was, so you can’t change the question.

* **What is asked again**. The page that was under way when it stopped, and once more each page that failed with a server error or a lost connection. After an hour, `robots.txt` too. If another crawl on this machine has read newer rules since, it goes by those. Pages that were read are not asked for again.
* **What is printed again**. The answers of the earlier runs, but not their views.
* **What is kept**. One private file for each unfinished crawl, with your question in it. It goes when the crawl is finished, after 7 days or with `--clear`. Then `--resume` ends with exit 64. It also does if others can read or change the file, or if it belongs to somebody else. Nothing is asked for then, and the message gives the reason. The file is in `walks` in the [cache folder](#controls-and-helpers), under the ID. If you trust it, run `chmod 600` on it and repeat the command. On Windows there is no such check.
* **One at a time**. A second crawl of the same site on this machine ends with exit 2 while the first is running.

### When the site says no

A refusal ends the crawl. That is HTTP 401, 402, 403, 429, 451 or 503, or a bot check. For 15 minutes, or [longer if the site asks for it](#when-a-site-asks-for-a-pause), no crawl contacts that site, not even with `--resume` or in another space. Once the time is over, `--resume` leaves out the page that refused. If `robots.txt` is refused, broken or sent on to another site, nothing else is asked for.

#### When a site asks for a pause

What else stops, and for how long, depends on the reason:

| What the site said | Crawls, lists and several addresses | One other page, read alone | How long |
| --- | --- | --- | --- |
| 429, slow down | Not asked | **Not asked**. Exit 2 and “was not asked” | 15 minutes, or longer if `Retry-After` says so |
| A bot check | Not asked | **Not asked** | 15 minutes |
| 503 with `Retry-After` | Not asked | **Not asked** until that time | 15 minutes for lists and crawls, or longer if `Retry-After` says so |
| 503 without it | Not asked | Still asked for | 15 minutes |
| 401, 402, 403 or 451 for one page | A crawl that met it stops. A list only leaves out that page | Still asked for | 15 minutes |

* **It holds in every way of reading**. `--fresh`, `--cache no`, `--space`, `--lang`, `--browser`, `search.js --in`, the imports and MCP don’t change it. Pages you have already read still answer from their copies.
* **The site here is the exact scheme, host and port**. `docs.example.com` is asked although `www.example.com` said no. If they belong together, stop there yourself.
* **`Retry-After`** counts with 429 and 503, as seconds or as a date. The message then has the time, such as “asked for nothing more before 2026-12-25 03:10 UTC”. A shorter wait doesn’t shorten the 15 minutes after a 429, and a header that makes no sense is ignored.
* **It waits a day at most**. If the site asks for longer, the message says that the reader cut it to one day. Then keep to the site’s own time yourself.

Where the table says “still asked for”, stop yourself. Reading a single page never looks at `robots.txt`.

## Find addresses

[search.js](search.js) is a command of its own. The reader never calls it, not even when a question finds nothing. It prints titles, addresses and the text beside them, and opens none of them.

### In a list of your own

```sh
bun search.js --in links.md "tiller repair"
bun search.js --in "https://example.com/feed.xml" "tiller repair"
```

`--in` takes a file, `-` for standard input, one address, or [a short name](#short-names). It can be a Markdown file, addresses one a line, an HTML page of links, a feed or a sitemap. **Your words stay on this machine**. A file needs no network, and an address gets one request without the words in it. Results are ordered by how well the title, the address and the text beside it fit your words. It compares word forms, not meanings. Links to different places on one page, such as `port#wharves` and `port#cranes`, count separately.

**With `{words}` in the address, your words go to that site.** Use it for a site’s own search, and only if the site may see them. Quote the address, or the shell cuts it at the `&`:

```sh
bun search.js --in "https://example.com/find?q={words}&lang=en" "tiller repair"
```

#### Short names

| Name | What it stands for |
| --- | --- |
| `@node-releases` | `https://nodejs.org/en/feed/releases.xml` |
| `@go-blog` | `https://go.dev/blog/feed.atom` |
| `@python-stdlib` | `https://docs.python.org/3/library/index.html`, the contents page of the standard library |
| `@pypi-updates` | `https://pypi.org/rss/updates.xml`, new versions of packages |
| `@pypi-new` | `https://pypi.org/rss/packages.xml`, new packages |

There are no others. **The two PyPI lists hold only the latest entries**, so a package that isn’t there can still exist. From a feed you get its entries and not the feed’s own home page. Without words, `--max 2` gives two of them, with exit 3 because more would fit.

```sh
bun search.js --in @node-releases "security release"
```

This asks that site for its list and matches your words here. If the site refuses or has changed the address, you get exit 2, and nobody else is asked. Each list was read live once, on 24 December 2026, with an earlier revision. The three Python ones were asked for by their short names, and `--in @python-stdlib "sqlite3"` gave the right page. This revision was only tried with invented feeds. The Node and Go feeds were asked for by address, so for those two names we only checked offline what they stand for. A file called `@go-blog` is `./@go-blog`.

#### Read what you found

Pass the addresses on. This example uses [jq](https://jqlang.org/):

```sh
bun search.js --in links.md "tiller repair" --max 5 --json > found.json
jq -r '.results[].url' found.json | bun read.js --list - "What glue do I need?" --stream
```

### On the web, through DuckDuckGo

```sh
bun search.js "sqlite select syntax"      # sends these words to html.duckduckgo.com
```

Without `--in`, your words go to **DuckDuckGo**, at `html.duckduckgo.com`, in one request, without an account, key or cookie. Don’t search for anything you wouldn’t tell it. Words that look like a password or a key are refused, but the check knows only a few forms.

**Don’t rely on it.** It reads DuckDuckGo’s HTML results page, not an API, so a change to that page can break it at any time. It has been tried live once, on 24 December 2026. The search above returned 3 of 10 results with `--max 3` and exit 0. Everything else here was checked against an imitation on this machine. DuckDuckGo has nothing to do with this reader.

If the service refuses, asks for proof that you are a person or sends a page the command doesn’t know, you get exit 2 with the reason. Then no search is sent for 15 minutes, whatever the words, and `--fresh` and `--clear` don’t change that. **Leave it at that.** Don’t send the words to another service instead.

| Option | What it does |
| --- | --- |
| `--max N` | How many to print, usually 8. At most 30 from the web, and 500 from a source of your own. More never costs a second request |
| `--fresh` | Asks again. The same words are otherwise answered from a private copy for 15 minutes, and so is an address without `{words}` |
| `--clear` | Removes the copies of web searches |
| `--json` | `results` with `title`, `url` and `snippet`, and who was asked |
| `--` | Everything after it is a word, also if it starts with a dash. Put another option before it, as in `--max 8 -- "--join"`, because Bun removes a `--` that comes first. What follows then still works as an option, and `--clear` would delete the saved searches |

Exit 0 means there are results, 1 none, 2 no answer, 3 that more fit than were printed, or the source breaks off, and 64 wrong usage. From the web, exit 0 also stands when more came than were printed. A snippet is not evidence. Read the page before you cite it.

## JSON for programs

Add `--json` to a question or a view. The object holds the status, exit code, source addresses, fetch time and copy. Answers list each part of the question with its `state`, its passages, their IDs and what is missing. If a page couldn’t load its own data, `status` is `partial` while the part is `not_found`, and `notes` has the reason. **Read the `state` of each part, and never take a line by its role alone.** The role `answer` only marks the closest line, also in a part that is `partial`. Asked how to return a library book, a page that only said “To return a borrowed bike, ring the bell at the hut.” gave that sentence with the role `answer`. Its `state` was `partial`, and the exit code was 3. Asked whether you can eat in a reading room, a page gave “Drinks are not allowed in the reading room.” in the same way. A line with the role `other` is about something else, such as a longer name than you asked for, a neighbouring model or a deposit. A line with `unseen` may [not be on show](#hidden-folded-and-image-text). Each line says where it comes from, such as `text`, `image description` or `hidden part`. After exit 1, `nearest` holds the closest places. Errors come back as JSON too. `bun read.js --help json` lists the fields.

JSON isn’t held to the size limit of a printed answer. The same question can end with exit 3 in print because a passage didn’t fit, and with exit 0 in JSON because the passage is there. Use the exit code of the output you read. JSON can still be partial.

## Use it from code or an agent

`bun read.js --check` shows what this installation can read, such as PDFs, scanned pages it can name and pages built by a script. It contacts nobody. `bun read.js --help topics` lists the help by subject.

### Import it in Bun

```js
import { read, readAll, stream, crawl, map } from './api.js'

const page = await read('https://www.iana.org/help/example-domains', 'Are example domains available for registration or transfer?')
if (page.status === 'answered') console.log(page.text)

await read('https://example.com', { view: 'outline' })
await readAll(['https://a.example/x', 'https://b.example/y'], { find: 'opening hours' })
for await (const p of stream(['https://a.example/x', 'https://b.example/y'], 'What does it cost?')) console.log(p.n, p.status)

await map('https://docs.example.com/')
const site = await crawl('https://docs.example.com/auth/', { question: 'How long is a token valid?', pages: 10, include: ['/auth/'] })
console.log(site.status, site.ended, site.pages.length)
```

Options have the same names as on the command line, such as `{ field: 'plans[].price' }`, `{ meta: 'author' }`, `{ view: 'records' }`, `{ rows: '.card', col: ['name=h3'] }`, `{ question: '…', max: 500 }`, `{ question: '…', browser: 'never', timeout: 10 }`, `{ question: '…', why: true }`, `{ feed: true, view: 'records' }` or `{ view: 'changes' }`. `--list`, `--checkpoint`, `--resume`, `--file`, `--login`, `--clear`, `--as` and [the options that write a file](#save-an-answer-a-screenshot-or-a-pdf) have no counterpart. The result is the `--json` object with the printed form in `text`. A page that can’t be read returns the status `no_page`, and a wrong call returns `usage`. Neither throws. [api.js](api.js) needs Bun. For Node there is [node.mjs](#import-it-in-node).

**`crawl` and `map` read one site** [by the same rules](#look-through-one-site) as the command line. They take `pages`, `depth`, `include`, `exclude`, `timeout`, `megabytes` and `pause`, `crawl` also `question`, `view`, `find`, `max`, `limit` and `first`, and `map` also `urls`. Nothing is kept to go on with later. `crawlPages` gives the pages of a crawl one by one, as `stream` does for a list.

The last argument is about the call:

```js
const stop = new AbortController()
await crawl('https://docs.example.com/', { question: 'How long is a token valid?', pages: 10 }, { signal: stop.signal, onPage: async p => { console.log(p.url, p.status) } })
```

* **`onPage`** gets each page of `readAll`, `crawl` or `map` when it is done. No other page is asked for until it has finished. If it throws, the call ends with that error.
* **`signal`** stops the call. Pages that were still waiting aren’t asked for. A page that was loading has already been asked for, and in a list with several sites that can be one page from each of up to four sites. If the signal was aborted before the call began, nothing is asked for.
* **What a stopped call gives you**. In Node it throws `CANCELLED`. In Bun it depends on the call. `read` gives `no_page` with the reason in `error`, or still answers from a saved copy. `readAll` gives the status `stopped`, with the pages that were ready. The others have `no_page` there. `crawl` and `map` give `ended: 'interrupted'`. **Read `ended`**, because a stopped crawl with one answer still has exit 0.
* **Leaving the loop** of `stream` or `crawlPages` stops the rest too.

### Import it in Node

[node.mjs](node.mjs) offers the same calls to Node. **Bun has to be installed too**, because each call starts it once and ends with it. It opens no port and installs nothing.

```js
import { read, readAll, stream, crawl, check, ReaderError } from './node.mjs'

const page = await read('https://www.iana.org/help/example-domains', 'Are example domains available for registration or transfer?')
if (page.status === 'answered') console.log(page.text)

for await (const p of stream(['https://a.example/x', 'https://b.example/y'], 'What does it cost?')) console.log(p.n, p.status, p.text)
```

* **Calls, options and results** are those of the import in Bun, with `map`, `crawlPages` and `onPage` too. `stream` gives each page as it is ready, with its place in `n`.
* **Stopping a call**. The last argument takes a signal, as in `read(url, question, { signal: AbortSignal.timeout(20000) })`.
* **A wrong address in the list**. `readAll` then turns down the whole call with status `usage` and exit 64, and reads nothing. `stream` reports that one and still reads the others.
* **Errors**. A page that can’t be read is still a result with a status. A `ReaderError` is thrown only if there is no result. Its `code` is `NO_BUN`, `CANCELLED`, `USAGE` or `FAILED`.
* **Where Bun is**. It is looked up on the command path. Name another one with `WEB_READER_BUN` or `{ bun: '/path/to/bun' }`.
* **Not offered**. Files, list files, checkpoints, logins and options that write a file.

Checked with Node 22.23, 24.24 and 26.8. The file says Node 18 or newer, but 18 and 20 weren’t tried.

### Connect an MCP client

[mcp.js](mcp.js) is a local MCP server. Your client starts it and talks to it over standard input and output. Most clients take an entry like this one, with your own path:

```json
{ "command": "bun", "args": ["/path/to/web-reader/mcp.js"] }
```

For a setup you can copy, see [MCP Inspector and MCPorter on the command line](MCP.md). It also shows how to tell “not found” from a client that failed, and [how a call can end early](MCP.md#cancelling-a-call).

It offers five tools:

| Tool | What it does |
| --- | --- |
| `read_page` | One page. Also takes `wait`, `scroll` and `feed`, which is `auto`, a number or a title |
| `read_pages` | The same question or view for up to 10 pages |
| `follow_link` | A link of a page that was read before |
| `crawl_site` | [One site, page after page](MCP.md#read-one-site), or with `map` a list of its addresses |
| `check` | What this installation can read |

The first three take `field`, `meta`, `max`, `why`, `browser`, `lang`, `timeout` and the views above. `keep`, `remove`, `rows` and `col` work in the two read tools. No tool takes `cache`, `space`, `changes` or `api`, clears copies or writes a file. For text, Markdown and markup, the data also holds the printed text, under `text`. It reads public pages from your machine. It uses the same saved copies as the command line if your client passes on the same home folder and settings. It opens no port and gives the client no way to use a login, run a command or read a file.

It refuses IP addresses and local names such as `localhost`. If you start it with `--allow-local`, the client can read whatever your machine can open without a login, such as a router page or a development server. A page it reads could try to talk the agent into that, so leave it off unless you need it.

## Read one page with your own login

This works only on the command line, for one HTTPS address at a time. **Fill in the file yourself, and don’t paste cookies into a chat.** Create it empty and private, outside any repository, then open it in your editor:

```sh
(umask 077; set -C; : > ~/site-login.json)
```

If that file already exists, the command stops with an error and leaves it as it was. Keep it, or pick another name.

```json
{
  "origin": "https://example.com",
  "paths": ["/account/"],
  "expires": "2027-01-15T12:00:00Z",
  "cookies": { "NAME": "VALUE" }
}
```

```sh
bun read.js "https://example.com/account/usage" "How much is left?" --login ~/site-login.json
```

* **Where the cookies go**. Only to that exact origin and to the paths you list, until the time in `expires`. That can be at most 31 days away. Name the narrowest path that works.
* **The file**. It must be a regular file that belongs to you, and nobody else may read it. A link to a file is refused.
* **Redirects**. One within the listed paths is followed. Any other ends the read with exit 2.
* **What is kept**. The page is fetched each time and not saved, so there are no IDs to return to. It doesn’t open in Chrome, so a page built by a script can’t be read this way.
* **What works**. Questions, `--max`, `--meta`, `--records`, the text views, `--lang` and `--timeout`. `--source`, `--cleaned` and `--limit` end with exit 64, the first two because markup can hold keys.
* **What is printed**. The page’s text goes to your terminal, or to the agent that ran the command, and may stay in its logs.

The reader leaves the file in place. Delete it when you’re done. The cookies keep working until the site ends that session, so sign out there if you want to be sure. If the site has just refused the reader, a login file doesn’t get around that.

## Fetching and local state

This part is about web addresses. With `--file`, nothing is fetched or saved.

The reader normally makes a direct HTTP or HTTPS request. It assumes HTTPS if you omit the scheme. The direct request has a 10-second timeout, unless you set [`--timeout`](#choose-how-a-page-is-opened). The reader stops at 25 MB for a page, counted after decompression, and 60 MB for a PDF. A successful but sparse JavaScript page may need an installed Chrome or Chromium. If the browser is missing or fails, the reader uses the text the server sent and says that the script may add more. Views of it end with exit 3. An answer in the visible text can still have exit 0. If that text doesn’t answer, you get exit 2, because nobody can tell what the script would have added. If the direct response has a password field, the reader does not go on to open it in the browser. The reader remembers hosts where rendering helped and can start there next time. It uses the same `web-reader` identity in both paths and stops on a detected refusal. Do not retry under another identity.

Reading uses no external search, model API or hosted reader. Only [search.js](#find-addresses) can send words to a search service, and only when you run it. The direct request and each browser visit go through a [small proxy](src/gate.js) on your machine that only connects to the requested page’s site. A redirect to another site is reported with exit 2 and not followed. The muted browser gives each visit a separate context and skips images, media and fonts. Pages that depend on scripts or data from another site can be incomplete.

### Choose how a page is opened

You rarely need these. Reach for them when a page looks incomplete. They don’t go with `--file`.

```sh
bun read.js "URL" "What does a ticket cost?" --browser always
bun read.js "URL" "What does a ticket cost?" --wait "#prices"
bun read.js "URL" "At which pier is boat 45?" --scroll 20
```

| Option | What it does |
| --- | --- |
| `--browser never` | Reads only what the server sends. A page that is empty without its script ends with exit 2 |
| `--browser auto` | The default. It asks the server first, and opens Chrome if the page doesn’t answer and either looks empty without its script or has a frame of its own site. On a site where an empty page needed Chrome before, it can start there |
| `--browser always` | Opens the page in headless Chrome |
| `--wait "SELECTOR"` | Opens Chrome and waits until that element is there. Name one that comes with the answer |
| `--wait 3s` | Opens Chrome and waits that long, up to 60 seconds. `--wait ready` waits until nothing loads and no timer of the page or its frames is about to run, for up to 15 seconds |
| `--scroll N` | Opens Chrome and goes down up to N screens, at most 100 |
| `--lang cs,en` | Asks the site for these languages, best first |
| `--timeout N` | Ends the whole call after N seconds, 1 to 300 |

* **The default can miss something**. If the page has some text of its own, even a little, the reader may not open Chrome. It does open it for a frame of the same site, unless the page already answers in full. A longer list or a late price can still stay unread, with a plain “NOT FOUND” and exit 1. If you expect the answer to be there, try `--browser always`.
* **Late text**. Chrome waits for requests and for short timers. Text that a timer brought after 4 seconds was read, but not after 8. A missing answer is then exit 3, and the last line suggests a time, such as `--wait 9s`. That also goes for a timer in a frame, for one that repeats and hasn’t written anything yet, and for a wait that ended because the element was there before the answer. **Some late text is still missed without a word**, for example at the end of a counter that shows each number, or after more than two minutes. You then get a plain exit 1, so give `--wait` a time, or an element that only comes with the answer. If you name an element with `--wait` and it never comes, any answer is exit 3, because it may be the old text.
* **Frames and components**. In Chrome the reader takes in frames of the same site and open shadow roots. A frame from another site is named and never requested. If a frame wasn’t read, or a component is closed to readers, a missing answer is exit 3. After a failed frame, that also goes for a `--keep` that finds nothing. A small closed component can go unnoticed.
* **Long lists**. With `--scroll` you get what loads on the way down, and the rows that a list drops again while it scrolls. If the page goes on, a missing answer is exit 3. Without `--scroll`, the reader can often tell that a list shows only the rows in sight. A last line then says so, and a missing row is exit 3. If a script written into the page adds more on the way down, a missing answer is exit 3 too, and the first line suggests `--scroll 20`. A page showed moorings 1 to 20 and had 100 of them. Asked about mooring 100, the reader said that, and `--scroll 40` found it. **If that script is a separate file, you get a plain exit 1**. So if a list can be longer than what you got, read it again with `--scroll`.
* **Language**. The site may ignore your choice, so a last line says when the page names another language as its own.
* **What isn’t loaded or sent**. Films, fonts and downloads, and pictures unless you add [`--pictures`](#save-an-answer-a-screenshot-or-a-pdf). The reader fills in no form and sends none itself. If a page sends a form with POST by itself to go on, that isn’t done. One that uses GET can go through. [The page’s scripts can still send data](#scripts-and-requests). You get the page as it was, and a missing answer is exit 3 with that reason.
* **If Chrome doesn’t start**. It refuses to run as root, as in many containers, and the message says so. Use an ordinary user.

A page opened one way doesn’t answer for another, so changing the browser, wait, scroll or language option fetches the page again. No option gets around a refusal. `bun read.js --help request` has the short version.

### Scripts and requests

In Chrome the page’s own scripts run, and they can send requests to the page’s site, also with POST. On an invented page, opening `/beacon` was followed by a POST to `/do/track` and one to `/do/beacon`. That happened with `--browser always` and also with a plain `--fresh` read, because the default opens Chrome by itself when a page needs it.

To run no script on a fresh read, add `--browser never`:

```sh
bun read.js "URL" "What does a ticket cost?" --fresh --browser never
```

| Where | How to run no script |
| --- | --- |
| One or several addresses, and `--follow` | `--browser never` |
| Import in Bun or Node | `{ question: '…', browser: 'never' }` for `read`, `readAll` and `stream` |
| MCP | `"browser": "never"` for `read_page`, `read_pages` and `follow_link` |
| `--crawl`, `--map`, `crawl`, `map` and `crawl_site` | They never run one |
| A saved page with `--file` | Nothing is fetched and no script runs |

* **What you give up**. A page that is empty without its script ends with exit 2. `--wait`, `--scroll`, `--screenshot`, `--full-page` and `--pdf` need Chrome, so they don’t go with it.
* **Saved copies**. An answer from a copy usually asks the site nothing. A call with `--browser never` looks only for a copy that was read the same way, so it can ask the site again.
* **It doesn’t make a request harmless**. The reader still asks for the address, and that alone can sign someone up, place an order or cancel something. So can a link it follows, a redirect or a page in a crawl. The [check on links](#follow-a-link) knows only some of them. Keep to addresses that you know lead to a plain page.
* **The built-in help says too little here**. It says that forms are “never loaded or sent”, and that in a crawl “nothing is sent”. Both are only about what the reader fills in itself. The page’s scripts can still send data in Chrome, and each page of a crawl is a request to the site.

### Saved copies and changes

| Option | What it does |
| --- | --- |
| `--fresh` | Asks again and replaces the copy |
| `--cache no` | Reads no copy and keeps none, so there are no IDs |
| `--cache only` | Reads a copy of any age and fetches nothing. Without a copy you get exit 2 |
| `--space NAME` | Keeps copies apart under a name. Their IDs, also those of links, need the same `--space` |
| `--clear` | Removes all copies and snapshots outside spaces. Add an address for one page, or `--space NAME` for that space |
| `--changes` | Shows what changed on a page since you last asked this |

```sh
bun read.js "URL" --changes
bun read.js --clear "URL"
```

The first `--changes` keeps a dated snapshot of the main part and ends with exit 3, because there is nothing to compare yet. Later calls fetch the page and print the lines that went with `-` and those that came with `+`. If nothing changed, it says “no change since” and still prints the change before that, so read the line in brackets first. Two snapshots are kept. `--cache only` compares those two without a request.

* **Very long pages**. If a long stretch is too different to be lined up, you get exit 3 and a `PARTIAL` line. The same line can then stand there as gone and as new.
* **Incomplete reads**. If a read was incomplete, for example because a frame failed, it isn’t compared and you get exit 3. `--cache only` still compares the last two whole ones, and says so.
* **What it leaves out**. Menus, forms and hidden text aren’t compared. It takes one address, and no question, file, `--keep`, `--remove` or `--limit`.
* **Refusals stay**. A saved refusal holds for 15 minutes in every space, or longer if the site asked for that, and neither `--clear` nor `--cache no` removes it.
* **Where it works**. On the command line, and in the import except for `--clear`. The MCP server has none of these but `fresh`.

### Use a clean public address

Enter only addresses you would be happy to share. An address with a user name or password, or with a parameter that looks like a session, a key, a sign-in code or an invitation, ends with exit 64 before anything is sent. Such names are `sessionid`, `access_token`, `token`, `key`, `api_key`, `client_secret`, `password`, `signature`, `auth`, `otp`, `access_code` and `invite`, also when they are written with `%` codes. So does a question or `--find` with such an address in it. In a list, only that line is left out. The message doesn’t repeat the value. **It recognizes only known forms of an address.** A secret inside a path, under another name such as `code`, `pass` or `ticket`, or with no address around it is sent, saved and printed like any other word. So keep private values out of every part of a call. For a page that only you can open, see [reading with your own login](#read-one-page-with-your-own-login).

The check goes by names, so it errs both ways. It turns down a harmless `?key=blue`, and then you need another address for that page. Names for paging such as `page_token` and `page_key`, the name `keys`, an empty `key=` and plain words such as `auth=basic` or `invite=yes` are let through. So is everything it doesn’t know, such as `pin`. Links copied from a signed-in page or an email can carry a secret. **`--links` can print one too.** It hides values under the names above, and those of four characters or more under many names that end in `code` or `pin`, such as `door_code` and `gate_pin`. `--follow` and a crawl don’t open such a link. It showed `ticket`, `code`, `pin` and `promo_code`, and a `door_code` of three figures. Check a list before you share it. **A `door_code` in an address you give yourself is still sent.** Print leaves it out, but `--json` repeats it in `source.requested`, and it is in the saved copy.

**A site can still send the reader on to an address with such a key**, on the same site. That redirect is followed, so the site gets the value. Print and JSON show `[left out]` in its place. No copy of that page is kept, so it has no IDs, the next call asks the site again, and in JSON `source.not_kept` gives the reason. This works only for the names the reader knows. After a redirect to `?code=…`, the value was printed and saved. With `door_code` it wasn’t printed, but it was saved. Earlier revisions did keep such a page. `--clear` removes the copies, but not those in a `--space`.

### What counts as the same site

[The site check](src/site.js) uses a bundled copy of the [Public Suffix List](https://publicsuffix.org/list/). The comparison runs offline.

* **Listed domains**. A site is the registered domain and its subdomains. `docs.example.com` and `www.example.com` are one site. `north.k12.ca.us` and `south.k12.ca.us` are two, as are `one.eu.org` and `two.eu.org`.
* **Other names and IP addresses**. `localhost`, `printer.lan` or `192.168.1.5` match only themselves. A custom port must match too.
* **Ports and encryption**. A page can move between the standard web ports, 80 and 443, or stay on the port you gave. It cannot move from HTTPS to HTTP.
* **Your network**. A name under a listed domain is refused if it resolves to a private address. This also blocks intranet pages on a company domain and names under `home.arpa`. An IP address or unlisted name that you enter yourself can reach your network.

The check compares names, not owners. It cannot separate accounts that share a hostname, such as `example.com/alice` and `example.com/bob`, or accounts on subdomains of a host missing from the list. A subdomain run by another company still counts as the same site. The list is a snapshot from 17 October 2026 and changes only when the bundle is updated. Use URLs you trust.

### Controls and helpers

* **More context**. `--more` expands passages using the saved copy when available. It can fetch if the copy has expired.
* **Freshness**. Copies are reused for 15 minutes by URL, across questions. `--fresh` refreshes a readable copy. Expiry stops reuse, except for a command with an ID or `--cache only`, and does not erase the files. [`--clear`](#saved-copies-and-changes) does.
* **Saved refusals**. A refusal such as HTTP 403 or 429, a login page, a file type it can’t read or a redirect to another site also stands for 15 minutes, even with `--fresh`. After a 429 or 503 it can be [longer](#when-a-site-asks-for-a-pause). Only the reason and fetch details are saved, not the refused page. HTTP 404, 410, 500, 502 and 504, failed connections, timeouts and a missing or failing `pdftotext` are not saved, so you can fix the problem and try again.
* **A refused address isn’t asked for again** in that time, whatever leads to it: a redirect, a feed, a search source, a list, a crawl, or in Chrome a script or a picture of the page. `--cache no`, `--lang`, `--browser` and another `--space` don’t change that. You get exit 2, or a line that a part is missing. Several calls at once in one program share a refusal, but two commands started at the same moment can each ask once.
* **While Chrome shows a page**, a refusal counts at once. If one of the page’s own requests gets a 401, 403 or 429, the page can’t ask for that address again, whether by a script, a frame, a worker, a redirect or a reload. After a 429, a 503 or a bot check, nothing more of that site is loaded for this page, and [the site is left alone](#when-a-site-asks-for-a-pause).
* **If the page’s own data didn’t come**, a missing answer is exit 3, and the first line names the address, as in “(/prices answered 403)”. That covers data and scripts from the page’s own site that were refused, missing or broken off. An answer that stands on the page anyway keeps exit 0, with that line below it. **Nothing brings the data back in that call.** `--text` shows the same page without it. If the reason was a refusal, stop. After a server error, one try with `--fresh` later is fine.
* **Some failures stay silent**. A failed picture isn’t mentioned. Neither is a request with `POST`, or an error that the site sends as if all was well. Then you get a plain exit 1, so on a page built by a script that is no proof.
* **A 401 or 403 goes by the exact address**. Another page of that site is still asked for if you read it, and so is the same path with another ending such as `?m=1`. So stop there yourself.
* **A refusal after the page came**. The site can send the page and then refuse Chrome, which the reader opened for a frame. You then get exit 3 and a line that the frame “was not opened: the site refused (403)”. The refusal stands for 15 minutes in every space, and nothing is asked again. The page that came can still be read. `--fresh` gives exit 2. That also holds after `--cache no`, which keeps the refusal but not the page.
* **Storage**. `WEB_READER_HOME` defaults to `~/.cache/web-reader`. It holds readable page bodies, snapshots, saved refusals, host preferences, spaces and browser state. New folders and files there are for you only, but a folder that was there before keeps its permissions. Use a private directory. Bun itself adds a cache of its own under `~/.bun`. `--debug` writes timing, each step and why it was taken, bytes, size limits and ranking details to stderr.
* **Browser**. `WEB_READER_CHROME` selects a preferred executable. The reader also looks for common Chrome and Chromium names. Run `bun read.js --stop` with the same cache directory to close it early. It shuts down after about ten idle minutes.
* **Other formats**. Text PDFs need Poppler’s `pdftotext` on the command path. `pdfimages`, from the same package, tells pages that are only a picture from blank ones. Feeds, captions, Word documents and EPUB books need no helper. A PDF without any text ends with exit 2. Scanned pages need OCR elsewhere. `iconv` can help when Bun cannot decode the declared character set.

## Optional word matching

With no word table the reader uses local word forms, synonyms and scoring rules. An existing compatible word table is picked up automatically. Set `WEB_READER_NO_MODEL=1` to force the rules alone. Set `WEB_READER_MODEL` to use another compatible `words.bin` file.

For optional multilingual word matching, run this once. It contacts Hugging Face.

```sh
bun src/setup.js
```

[Setup](src/setup.js) downloads about **531 MB** of [tokenizer data and weights](https://huggingface.co/minishlab/potion-multilingual-128M/tree/main) into memory. It writes only **143 MB** to disk as `~/.cache/web-reader/model/words.bin` (142,674,692 bytes).

Rerunning setup normally downloads both inputs again. It reuses `tokenizer.json` or `model.safetensors` if you’ve placed either file in that same directory. `WEB_READER_HOME` does not change this directory. The reader works without any of these files and never downloads them during a read.

## Evidence and scope

[Agent instructions](SKILL.md) · [Dependency licenses and comparison credits](LICENSES.md)

The [reader tests](test/reader.test.js) use invented pages and a browser stand-in. The [file checks](test/file.test.js), [hidden text and section checks](test/places.test.js), [close match checks](test/contest.test.js), [JSON checks](test/data.test.js), [selector checks](test/select.test.js), [Markdown checks](test/markdown.test.js), [failed browser checks](test/renderer.test.js), [page detail and markup checks](test/about.test.js), [lost text checks](test/loss.test.js), [feed, caption, discussion and document checks](test/formats.test.js), [table and address checks](test/structure.test.js), [wording checks](test/proof.test.js), [checks on rules and charges elsewhere](test/beside.test.js), [checks on whose hours or work it is](test/whose.test.js), [checks on what a page takes back](test/undone.test.js), [checks on “with” and “without”, moved rooms and extra papers](test/sides.test.js), [position, method and file type checks](test/find.test.js), [checks on people, units and headings](test/bind.test.js), [checks on the kind of answer](test/asked.test.js), [checks on parts, totals and longer names](test/subset.test.js), [checks on extra charges, exceptions and steps](test/near.test.js), [stylesheet, card, form and comment checks](test/extract.test.js), [checks on the browser, cache and file options](test/request.test.js), [site checks](test/site.test.js), [redirect and citation checks](test/detour.test.js), [checks that wrong input isn’t repeated](test/echo.test.js), [list, file and stream checks](test/batch.test.js), [search checks](test/search.test.js) and [Node checks](test/node.test.js), and those on [which statement applies](test/holds.test.js), [whose statement a line is](test/applies.test.js), [WordPress posts](test/posts.test.js), [refusals while a page runs](test/render.test.js) and [the pause after a refusal](test/pause.test.js), also use invented pages. The [network checks](test/boundary.test.js) also exercise real Chrome when available on Linux. Practice replays saved responses. Live comparison is separate and can send public URLs or questions to named providers. No comparison tool is required for a normal read.
