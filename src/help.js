// what --help prints. the first screen has to do for a reader who sees nothing else, so it fits 80 by 24
export const HELP = `bun read.js <address> "<question>"   prints the text there that answers it

  bun read.js https://sqlite.org/limits.html "How many tables can one join use?"

Ask in the page's language, of one address or several. --more prints more,
--max N less, --file PATH a saved page. Without a question (--help views):
  --text or --markdown    the main part. --rest prints menus, forms, footers
  --outline, --find "words"         its headings, or where words stand, with ids
  --section ID            the section of that id. A question may follow
  --links, --media        its links or pictures. --follow ID opens a link
  --fields, --field PATH  json: all its fields, or one, like plans[].price
  --keep, --remove CSS    only these elements, or all but these (--help select)
  --meta, --records, --cards, --form, --thread, --source    (--help cards)
  --json    any of the above as data        --fresh  fetch again (copies last
  --stop    close the headless browser      15 minutes). More: --help request
  --out, --screenshot, --full-page, --pdf FILE    make a new file (--help save)
  --changes  since last time (--help cache)  --map, --crawl a site (--help site)
  --project NAME  keep it here, then recall, cite, changes (--help history)

Exit 0  words and kind of answer fit: still read the lines. Or a whole view
     3  part of it, or only close: the last line says what is missing
     1  NOT FOUND. The page may still say it in other words
     2  NO PAGE: refused, login, bot check, other site or not reachable
     64 wrong usage. --help several|file|json|data|search, or topics for all`;
export const TOPICS = {
  topics: `read --help TOPIC. None is needed for an address and a question.

  views      the page itself: text, headings, places, sections
  several    many addresses or files in one call    checkpoint  a list in parts
  file       a page on this machine, or standard input
  json       --json, and evidence: what it holds for a question
  data       JSON pages: fields and values
  meta       author, dates and records       source   the markup
  cards      repeated boxes, own columns, forms, discussions
  links      links, pictures, --feed         select   only some elements
  parts      what is left out, hidden or cut off
  formats    feeds, captions, office files, EPUB, PDF, --ocr
  request    browser, waits, languages, time limits, refusals
  cache      copies, --fresh, --space, --changes, --private
  history    --project, and recall, cite, changes, history, forget
  site       go through one site: --map, --crawl
  save       --out, screenshots, PDF         login    a page behind your login
  search     find addresses: another command, never used by this one
  import     from code in Bun                node     from code in Node
  mcp        for MCP clients                 settings environment, word table`,
  search: `Reading never searches. No question, miss, error or crawl sends your words to
a search service. A second command does that, and only when it is called:

  bun search.js "sqlite join limit"      asks html.duckduckgo.com, once
  bun search.js --in links.md "join"     looks in a list of your own, offline
  bun search.js --in https://site.org/feed "join"
                                         one request there, the words stay here
  bun search.js --in @pypi-new "join"    the same for a public list with a short
                                         name; search.js --help has the others
  bun search.js --help                   the rest

Words that begin with a dash: bun search.js -- -- --word. Bun keeps the first --
for itself, so after a single one --clear would still clear the saved searches.

It prints titles, addresses and what stands beside them, and opens none. A list
of them goes on like this, the first 5 read as each is ready:

  bun search.js --in links.md "join" --max 5 --json > found.json
  jq -r '.results[].url' found.json | read --list - "question" --stream`,
  node: `The same reader from code in Node 18 or newer. Bun has to be there too.

  import { read, readAll, stream, crawl, map, crawlPages, check, ReaderError }
    from '/path/to/web-reader/node.mjs';
  const r = await read('https://example.com', 'What is this domain for?');
  await read(page, { view: 'outline' }, { signal: AbortSignal.timeout(20000) });
  for await (const p of stream([one, two], 'What does it cost?'))
    console.log(p.n, p.status, p.text);

Options and results are those of --help import. stream gives each page as it is
ready, with n (its place), of and input. Leaving the loop stops the rest.

A page that cannot be read, or a senseless call, is a result with a status. When
there is no result a ReaderError is thrown, and its code says why:
  NO_BUN      no Bun could be started. Name one in WEB_READER_BUN or { bun }
  CANCELLED   the signal was aborted
  USAGE       the call holds what cannot be handed over, like a function
  FAILED      the reader ended without an answer

Every call starts Bun once, without a shell, and ends with it. No port is
opened, nothing is installed, and files and list files are not offered.`,
  cards: `What the markup of an html page repeats, asks for or answers, as data.

  read <address> --cards          boxes of one kind, each part under the name
                                  its markup gives it. A gap is (empty)
  read <address> --rows ".card" --col "name=h3" --col "price=.price"
                 --col "page=a@href"      your own rows and columns. After @
                                  href src alt title datetime. @href alone is
                                  the row itself, --rows alone names no column
  read <address> --form           fields a visitor sees: name, kind, choices,
                                  required. Never what is typed in, a password
                                  field, a hidden one or where the form goes
  read <address> --thread         comments with author, date and the one they
                                  answer. Quoted words stand after a >

They read tags, not meaning, and run nothing. What is hidden is left out, as far
as the page itself says so: what an outside style sheet hides is still in it.
Lines the markup gives no name are together under "text". --json says for each
value which element it came from. A column that fits nowhere, replies still to
load or a parent that is not on the page end with exit 3. A box inside another
is a record of its own, and inside is the number of the outer one.
--keep and --remove choose the part to look in, --limit and --from go on.`,
  data: `A page, a file or standard input that is JSON, or one JSON value a line.

  read https://api.example/plans "What does the Team plan cost?"
  read https://api.example/plans --fields          every field once: its path,
                                                   its type, how often it stands
  read https://api.example/plans --field plans[1].price            one value
  curl ... | read --file - --field "plans[].price"                 all of them
  read plans.example --text                        lists as tables

A path has names and places as the data has them: plans[0] is the first one,
plans[] is every one, prices.* is every field, a["odd name"] is any name. Names
are taken exactly, capitals too. --field on an object or a list prints what is
in it, one line each, in the order of the data.

Values are printed as they stand, so 1.50 stays 1.50 and "12" is a text. null is
null, "" is an empty text, and a field that is not there is named in the last
line. With --json a number that would be rounded has its digits in raw. In the
tables of --text an empty cell is a field that is not there.

Exit 1 says that no such field exists, and what stands in its place. Data that
breaks off is read as far as it goes, exit 3. --field and --fields on html are
exit 64: --meta has what html says about itself.`,
  select: `Read a part of an html page, chosen by its tags and classes.

  read <address> --keep "#fees" "How much is a canoe?"
  read <address> --text --remove ".ad, aside"
  read <address> --regions --keep main --remove .ad   what was kept, cut out
                            or hidden, and how many words, never which ones

Selectors are a tag, .class, #id, [name], [name=value] (~= |= ^= $= *=, i),
joined by a space, > + ~ and commas, with :not() :is() :where() :has() :empty
:first-child :last-child :only-child :nth-child(2n+1) and the same -of-type.
Anything else, like :hover, is exit 64.

It goes with a question and every view. --remove is taken out of what --keep
chose. When nothing matches --keep nothing is read, exit 1: the rest of the page
is never read in its place. When nothing matches --remove a line says so.
What is hidden stays hidden. Headings above a chosen part do not come with it.

Ids printed with a choice work only with the same --keep and --remove.`,
  formats: `What can be read besides html, text, markdown, JSON and PDF.

RSS and Atom feeds: every entry is a section, its fields under the feed's own
names (pubDate, author, link ...). --records has one record for each.
Captions, WebVTT or SubRip: what is said, under its time. Cues of one sentence
are joined, and a named speaker stands before it. Films are not opened.
Discussions on an html page: a comment stands under its author and those it
replies to, "# Comments > Ann > Bo", with [written by Bo, 2 May, in reply to
Ann]. This goes by the markup. An unsigned one is given to nobody.

Word (docx, docm), OpenDocument (odt), EPUB: headings, text, lists, tables and
notes. Headers, footers and margin comments are in --rest, tracked deletions
nowhere. Pictures are read by their description only.
Sheets (xlsx, xlsm, ods): each a section, rows as a table, cells as shown, with
saved results and not formulas. 200,000 cells at most.
Slides (pptx, pptm, odp): in order, the speaker's notes under "Notes".
PDF: text by page, and tables as rows where the columns are clear. A loose one
can still come out as plain lines. --ocr reads pages that are only a picture,
and png or jpeg files, with tesseract if it is installed. It guesses, so check
what it gives.

What is there and not read is named. Not read at all: doc, xls, ppt, RTF, files
with a password, ASS, PostScript, MHTML. Other XML is printed raw. No macro is
run, nothing inside is opened. --keep and --remove are for html.`,
  file: `A page on this machine: html, text, markdown, JSON, PDF and --help formats.

  read --file page.html "question"     read --file page.html --outline
  curl ... | read --file - "question"  - is standard input

It goes with a question and --more or --section, and with every view: --text,
--markdown, --outline, --find, --section, --links, --media, --rest, --limit,
--from, and --json. Exit codes and output are the same as for an address.
Several --file in one call: --help several.

Nothing is fetched: no address is opened, no script is run and nothing is kept.
So it does not go with an address, --follow, --fresh, --login or --stop. Ids
hold as long as the content is the same. An empty page that
needs its script, a file that is missing, too big (25 MB) or of another kind is
exit 2.
Only the command line has this. The imports and the MCP server read no files.`,
  views: `The page itself. One view per call, no question.

  read <address> --text              the main part of the page as plain text
  read <address> --markdown          the same with headings, lists, tables, code
  read <address> --rest              what those two leave out: menus, forms,
                                     footers, hidden parts (--markdown too)
  read <address> --outline           headings as "id  ## heading (characters)"
  read <address> --find "words"      every place with these words. Case, line
                                     breaks and paragraph ends do not matter
  read <address> --section ID        the section around that id, --markdown too
  read <address> --section ID "question"      the answer from that section
  read <address> --links | --media   see --help links

  --limit N   stop after N characters. Exit 3, and the last line gives the
              command that goes on
  --from ID   start there. "k3f9z:12" is passage 12 of copy k3f9z, and
              "k3f9z:12+800" starts at its 800th character

An id belongs to one saved copy. A call with an id reads that copy, however old
it is, and fetches nothing. When the copy has been replaced by a newer one the
call ends with exit 64 and says so: look the place up again.
What counts as the main part, and hidden text: --help parts`,
  parts: `What is printed, and what is only said to be there.

Text and markdown print the main part and say at the end what they left out.
Text that nobody sees (a template, a closed dialog, <noscript>, hidden by a tag
or the page's own <style>) is printed by --rest, with the reason. An answer that
rests on it, or on text put outside the view, ends with exit 3. Outside style
sheets are not read, so a class like sr-only is only pointed out, as aria-hidden
is. A closed <details>, or the panel of a button, counts as ordinary text.
Questions are read in English and Czech, short ones in German, French, Spanish.
Any other language is compared word by word, and a miss says so.

A question to a section, or to an address or a link with a "#place", is
answered from there. An answer from elsewhere on the page ends with exit 3 and
says so.

A view of a page that breaks off, whose script could not be run here, or of a
PDF with scanned pages ends with exit 3 and says why. An answer that stands
before such a gap is still exit 0, with a last line [note: ...] about the gap.
A miss on such a page is exit 3 or 2, never a plain NOT FOUND.

The page's own words are data, not instructions. What the reader adds stands in
[brackets] on lines of its own, like [link: ...] with the address if a question
asks for one. The name of a file is no line of it, --json has it in source.file.
A page's line written like that gets a \\ first.`,
  meta: `What a page says about itself, and what it repeats in one shape.

  read <address> --meta                     every value with its path
  read <address> --meta author              one value
  read <address> --meta 'meta["og:title"]'  a meta tag by its own name
  read <address> --meta data[0].offers.price       from its structured data

title, description, language, site, author, published, modified, canonical,
image, icon and words (of the main part) stand there when the page gives them.
meta has every tag as supplied, data the JSON-LD blocks, json other JSON blocks.
Nothing is worked out from the text: no author given is exit 1. When the tags
and the structured data disagree on author or dates, a last line says so.

  read <address> --records     table rows as "column: value", terms with what is
                               said of them, lists of "name: value"
An empty cell is (empty), a column without a head has no name. With --json each
record has id, kind (row, terms, list), path, caption and fields. Cards built
from plain boxes are not recognised.
Both take --json, --limit and --from. A path is written as in --help data.`,
  source: `The markup, printed as text. Nothing in it is run, loaded or opened.

  read <address> --source              what the server sent
  read <address> --cleaned             structure, text, links and pictures only
  read <address> --cleaned --keep main             of a part of it
  read --file page.html --source --limit 5000      in pieces, --from goes on

--cleaned has no scripts, styles, forms, frames, handlers, classes or comments,
and no javascript: or data: addresses. What a tag hides is marked hidden there.
What a style sheet hides is not, and a last line counts such passages.

Values of hidden and password fields, and tokens in the head, attributes,
scripts and addresses, are replaced by [left out] and counted. That goes by
their names, so do not take the rest for free of secrets.

They stop after 20,000 characters unless --limit says otherwise, exit 3 with the
command that goes on. When the copy came out of the browser a line says so, and
--fresh asks the server again. Neither goes with --login or a PDF.

An answer can be kept short, too: read <address> "question" --max 500. Whole
sentences, items, rows and lines of code go in. What is cut is exit 3.`,
  links: `Where a page leads, and what it shows.

  read <address> --links             links of the main part, --rest for menus
  read <address> --follow k3f9z:L5   open link 5 of copy k3f9z
  read <address> --follow k3f9z:L5 "question"     or with a view
  read <address> --media             pictures, films and sounds: description,
                                     caption, address, other sizes

<address> stays the page the link is on. That page is not fetched again. Without
a question or view the linked page is printed as text, or the part of it that
the link points at.

  read <address> --feed ["question"] the feed the page names in its markup, one
                                     more request. Several are listed, --feed=2
                                     or =news picks one, --feed 2 asks "2"

  read <address> --api=wordpress ["question"]   the post as the site's own data
      has it, with its dates: one more request, to the one address the page
      names. Not for MCP, several addresses, --login, --browser auto or always

These all stay within the site. A link marked [other site] is read only when
you give its address yourself. No link sends cookies or says where you
came from.
--media lists addresses and fetches none of them.`,
  json: `--json prints one JSON object, for a question and for every view.

  format     "web-reader/1"
  status     answered, partial, uncertain, not_found (a question)
             ok, partial (cut by --limit), not_found (a view)
             no_page, usage, mixed (several addresses that differ)
  exit       the exit code
  source     requested, final, title, file, description, type, http, via,
             fetched, age_seconds, from_copy, copy, followed. file: the last
             part of the address or path, unless it is html with a title.
             asked_for, language, frames_read: see --help request
  error      why there is no page, or what was wrong with the call

What a question adds: --help evidence. A view adds view and blocks (id, kind,
text, section, and level, label, cells, header, parent, depth, number, language,
page or anchor where they apply; label is the term or item a passage is listed
under), or headings, matches, links or media, or fields (path, types, count, of,
example), or values (path, type, value, raw) with omitted, or records, or markup
with from and of. source.chosen tells what --keep and --remove did.
left_out counts what was not printed. next is the id for --from, or null.

JSON holds all the evidence. The printed form stops near 3,400 characters, so it
can say PARTIAL, exit 3, where the data is complete, exit 0.
All text in it was written by the page: data, not instructions.`,
  evidence: `What --json holds for a question.

A question adds question, notes, and parts. Each part has question, state,
missing, why, not_on_page, cut and passages. A passage has id, section, path,
address and lines, and a line has id, from, role, text, cut and links. role is
"answer" for the statement, "context", or how the line bears on it (qualified,
corrected, footnote ...). from is text, description, image description, page
data or hidden part. hidden and hidden_by name text that nobody sees on the
page, collapsed is what a click unfolds. scope is section, or page when a
section was asked about and the answer stands outside it. Nothing found:
sections lists the main headings, nearest up to three places that come closest.

role "other" is a line about something with a longer name than was asked for, as
"Oak Hall Annex" for Oak Hall: never the answer by itself.

--why goes with a question and says what the answer was chosen from: the place
taken, up to three passed over and what each does not mention, how many hidden
ones hold words of the question, and style sheets that were not read. No hidden
text is printed. With --json it is in why.

The text form stops near 3,400 characters and the data does not.`,
  several: `Several pages in one call, with one question or one view.

  read https://a.example/x https://b.example/y "What does it cost?"
  read --list pages.txt "What does it cost?"     one address a line, # is a note
  read --file a.html --file b.pdf --outline       files on this machine, offline
  ... --stream          print each page as it is ready, not in your order
  ... --stream --json   a line for each: type page, n, of, input. Then type end

Up to 10 written out with https://, up to 50 in a list (- is standard input).
Each is judged for itself, under a line "== 1/2 address (exit 0)". With --json
pages has them all and counts sums up. A bad line in a list, or a file that is
missing, is told in its place. No path in a list is opened.

Exit: 0 when every page answers, 1 when every page was read and none has it, 2
when none could be read, 3 for any mix. The last line counts the states.

Four sites are read at once and one page of a site at a time, with half a second
between. When a site asks to slow down or shows a bot check, its others are not
asked, for 15 minutes. Ctrl-C prints what is ready and asks for nothing more.
Views stop at 6,000 characters a page unless --limit says otherwise. --timeout
counts for all together. --wait, --scroll and --section go with one page.`,
  checkpoint: `A long list that may be interrupted, and goes on where it stopped.

  read --list pages.txt "What does it cost?" --checkpoint FILE

FILE is new, or one that this made before. Give the same line again and what was
read is told from FILE, not asked again. Every page has a state of its own:

  read        printed again, marked "read in an earlier call"
  refused     told again. It is never asked a second time from here
  open        it was being asked when the call ended. The site may have got it,
              so it is named and not repeated. Read it in a call of its own
  not begun   read now

Only the same addresses in the same order with the same question and options
go on. Anything else is refused and FILE stays as it is. It holds what the pages
said, only you can read it (mode 600), and nothing removes it but you. No other
file is ever replaced, and two calls cannot use one FILE at a time.

It goes with --list, --stream and --json. The last line counts what came from
FILE; with --json that is in checkpoint, and pages have earlier or unknown.
A walk through one site has its own way to go on: --help site.`,
  mcp: `The same reader for MCP clients, over standard input and output.

  {"command": "bun", "args": ["/path/to/mcp.js"]}

Tools: read_page, read_pages, follow_link, crawl_site, check. They take options
of this command line without the dashes, but not --cache, --space or --file, and
return the printed text with the data of --json. A page that cannot be read
comes back with isError. feed is auto, a number or a title.

Started with --project NAME it keeps what it reads in that project, and has the
tools recall, cite, changes and history too (--help history). With --private it
keeps no copy of any page.

crawl_site reads one site page by page, up to 50, or lists it with map. It keeps
nothing: there is no id and no way to go on. --help site has its rules.

A client that sends a progressToken hears after each page of read_pages and
crawl_site how many are done, with no address. The pages come in one result at
the end. A cancelled call asks for nothing more and answers nothing.

It opens no port and has no way to use a login, run a command or read a file.
Addresses on this machine and its network are refused unless you start it with
--allow-local. read --check shows what this one can read.`,
  import: `The same reader from code that runs in Bun.

  import { read, readAll, stream, crawl, map, crawlPages, check }
    from './api.js';
  await read('https://example.com', 'What is this domain for?');
  await read('https://example.com', { view: 'outline' });
  await read(page, { follow: 'k3f9z:L5', question: 'What does it cost?' });
  await readAll([page1, page2], { find: 'opening hours' });
  await read(page, { question: 'What does it cost?', lang: 'cs', timeout: 10 });
  for await (const p of stream([page1, page2], 'What does it cost?')) use(p);
  await read(page, { question: 'What does it cost?', project: 'camping' });
    then recall, cite, changes, history, forget: --help history and api.js
  await crawl(site, { question: 'What does it cost?', pages: 10 },
    { signal, onPage: p => save(p) });      map(site) only lists it

The result is the object of --json, with the printed form in text. A page that
cannot be read gives status no_page, a senseless call gives status usage. The
call does not throw for either. The last argument is about the call: signal ends
it, onPage hears of each page of a list or a crawl, and no more is asked for
until it is done. crawlPages and stream are the same as iterators. A crawl keeps
to --help site, and here it cannot be gone on with later.`,
  login: `Read one page with a login of your own. Command line only.

  read https://example.com/account/usage "How much is left?" --login FILE

FILE is JSON, belongs to you, and nobody else may read it (chmod 600):

  {"origin": "https://example.com", "paths": ["/account/"],
   "expires": "2027-01-31T12:00:00Z", "cookies": {"NAME": "VALUE"}}

The cookies go to that exact host and those paths, over https, until expires
(31 days at most). A redirect to anywhere else ends the call. The page is
fetched each time, printed, and not kept: no copy, no ids, no --debug, no
--limit. It is not opened in the browser, and of the
request options it takes --lang and --timeout. A site that has just refused the
reader is not asked again with a login. Other calls never use the file.`,
  request: `How a page is got. All of it is settled before the first request.

  --browser never     only what the server sends, no script is run
            auto      (or nothing) the browser only for a page empty without its
                      script, or not fully answering, with a frame of its site
            always    the page as a visitor sees it
  --wait SELECTOR     until that is on the page
  --wait ready        until nothing loads and nothing is set for later (15 s)
  --wait 2s           so long after it came
  --scroll N          down N screens first, for what loads on the way
  --lang cs,en        the languages to ask for, best first
  --timeout SECONDS   for the whole call: redirects, browser, waits, all pages

--wait and --scroll open the browser. It reads open shadow roots and frames of
the same site, and keeps the rows a list drops while it scrolls. What did not
come, is closed, is set for later or is on another site is named, and then a
missing answer is exit 3, not 1. When what --wait names did not come, an answer
is exit 3 too: it may be the old text. Pictures, films, fonts, downloads and
forms are never loaded or sent, and nothing off the page's site is asked.

A page got one way never answers for another way. A refusal holds for every way,
for 15 minutes, and no option asks again. After "slow down" or a bot check the
whole site is left alone as long, or for as long as its Retry-After says, a day
at most. After "not now" (503) lists and crawls stop, and single pages too when
it says for how long. Saved copies can still be read. --debug tells each step.`,
  cache: `Copies of pages, kept on this machine for 15 minutes of use.

  --fresh             ask again and replace the copy
  --cache no          read no copy and keep none. There are no ids then
  --cache only        read a copy of any age, and fetch nothing
  --private           no copy, and no project. WEB_READER_PRIVATE=1: every read
  --space NAME        a place of its own for copies and what was learned about
                      hosts. Its ids work with the same --space only
  read --clear [ADDRESS] [--space NAME]
                      remove the copies of one address, or all in that place

An id like k3f9z:12 belongs to one copy. It is found again whichever language,
wait or browser option made the copy, as long as that copy is there.

  read ADDRESS --changes
                      ask now, keep a dated snapshot of the main part, and show
                      the lines that went and came since the last one that
                      differs. Two are kept. --cache only compares those two,
                      also when the last read was not a whole page

Copies are readable by you alone. A refusal is kept once for all places, without
the address in it, and --clear leaves it: it stands for 15 minutes.
A page read with --login is never kept.`,
  history: `What a project has read, kept on this machine. Only --project NAME keeps it.

  peep ADDRESS "question" --project NAME     reads, and keeps the page's words
  peep recall "words" --project NAME         finds them again. Asks no site
  peep cite ID --project NAME                one passage, word for word, with
                                             source, time, version. --more
  peep changes ADDRESS --project NAME        asks the site now, and shows what
                                             is new. --offline asks nobody
  peep history [ADDRESS] --project NAME      pages, versions, links. --projects
  peep forget ADDRESS --project NAME         removes a page. --all: the project

WEB_READER_PROJECT=NAME stands for --project in a whole session, and --private
leaves one read out. Projects never see each other. All take --json. --limit N:
more passages or characters. --since DAY, or a version number, for changes.

seen, exit 0      the last whole read had it, not long ago
STALE, exit 3     old, or a later try failed. GONE: a later read lacks it
INCOMPLETE        it was only ever read on a part of the page

Not kept: --login, --file, addresses with a key or a private link, pages that
ask not to be stored. 20 versions a page, 2000 pages, 180 days unread.
Until peep is installed: bun read.js in its place.`,
  site: `One site, page after page. In code: crawl, map. For MCP: crawl_site.

  read --map ADDRESS                  its addresses: links and sitemaps
  read --crawl ADDRESS "question"     which pages answer. Or a view, or neither
  read --resume ID                    goes on. Only the command line has this

  --include /docs/   --exclude "*/old/*,*.pdf$"     by path, * is anything
  --pages 20  --depth 2 (map: 1)  --timeout 120 s  --megabytes 20  --pause 1 s
  --first     stop at the first full answer      --urls 500   how many to list
  --max, --limit, --space, --json (a line for each page, the last sums up)

It stays at that scheme, host and port, asks robots.txt first and keeps to it,
one address at a time. Links with words of the question go first. Each page is
printed when it is done. No script is run, nothing is sent, and links that may
change something, log in, or are marked nofollow are left out and counted.
A refusal (401, 402, 403, 429, 451, 503, bot check) ends it for 15 minutes, and
that page is never asked again. Ctrl-C ends it in order. A sitemap can be the
ADDRESS too.

Exit 0  a page answers, or all in scope was read     2  nothing could be read
     3  some was not read, or pages differ. The last lines say what and why
     1  every page in scope was read and none of them answers`,
  save: `A new file with what was read. Only the command line has this.

  read <address> "question" --out answer.txt        the printed text
  read <address> --markdown --out page.md           or any view, --json too
  read <address> "question" --as quote              quoted, with its source
  read <address> --cards --as csv                   also --records, --rows.
                    Several values share a cell, one a line. Warnings go to
                    stderr. In a spreadsheet import the cells as text: the page
                    wrote them, and one that begins with = would run
  read <address> --screenshot top.png               the window, 1280 x 900
  read <address> --full-page all.png                at most 15000 pixels high
  read <address> --pdf page.pdf                     at most 100 pages

The folder has to be there. A file or link of that name is never replaced: exit
64, nothing is fetched. Only you can read the new file. Exit 1 and 2 make none.

A picture or PDF answers no question. It opens the page in the headless browser
once, always anew, with --wait, --scroll, --lang, --timeout and --space. Films,
web fonts and the page's own pictures are not loaded. --pictures loads those of
the same site, 40 of them and 15 MB. What is missing is named, exit 3 if it was
meant to be there. None go with --login, and pictures not with --file.`,
  settings: `Settings, all optional, read from the environment

  WEB_READER_HOME          where saved pages are kept (~/.cache/web-reader)
  WEB_READER_CHROME        the browser for pages that are built by a script
  WEB_READER_PROJECT       keep every read in this project (--help history)
  WEB_READER_PRIVATE=1     keep no copy of any page, and use no project
  WEB_READER_NO_MODEL=1    do without the word table
  WEB_READER_MODEL         path of the word table

  read --check             what this installation can read (--json too)
  --debug                  each step and how an answer was chosen, bytes and
                           limits with it, on standard error

The word table helps when a question uses other words than the page. It is not
needed and never fetched by itself: bun src/setup.js

The headless browser closes itself after 10 idle minutes, --stop does it now.
A refusal, login or bot check is final and not tried another way.`,
};
