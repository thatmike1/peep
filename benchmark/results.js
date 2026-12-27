// written by "bun benchmark/run.js --record". The replies are complete and unedited
globalThis.PEEP_BENCHMARK = {
 "schema": 1,
 "title": "Peep and Defuddle on the same pages",
 "invented": "Every page here was written for this benchmark. The places, people, shops, programs, prices and figures are invented.",
 "scope": [
  "23 questions on 22 short to medium pages, all written by the makers of peep for this benchmark. That is a set of examples to look into, not a survey of the web, and percentages from it mean little.",
  "These are development examples, not unseen ones. They were fixed before either reader was first run on them, and after that they could be seen while Peep was tuned further. So they show how the two behave, and they do not estimate how Peep does on pages it has not met.",
  "The two do different jobs. Defuddle takes the main part out of a page and knows of no question. Peep picks passages for one question. A whole-page reader is the better choice if you want all of a page.",
  "It shows if the words that answer a question are in the reply. It does not show if an agent then answers correctly, how much it costs, or which reader is better in general.",
  "Bytes are not tokens. How many tokens a reply has depends on the model.",
  "The pages are plain files without scripts, logins or refusals. How well either reader gets a page from the web is not tested here.",
  "Defuddle is one widely used whole-page reader. Others were not run in this benchmark."
 ],
 "rule": [
  "The pages, the questions, the expected evidence and this rule were fixed before either reader was run on them. lock.json holds their checksums.",
  "Both readers get the same file from disk. Peep also gets the question. Defuddle takes no question and prints the main part of the page as Markdown.",
  "Expected evidence is the page's own words that somebody needs in order to answer the question, exceptions included. If a table row can't be understood without the column names, the names are needed too.",
  "A piece of evidence is there if its words are in the reply. Case, line breaks and marks of Markdown or HTML don't matter. Cells of a row must be on one line. Where it matters who said something or which section it is from, the right name must be the last one before the words.",
  "full: all of the evidence is there. part: some of it. none: nothing of it. A fact that the page doesn't have is marked absent, and neither reader gets a mark for it.",
  "What a reader claims is kept apart from this. Peep's exit code says sure (0), unsure (3) or not found (1). Defuddle makes no claim about a question, and that isn't held against it.",
  "Bytes are the UTF-8 bytes of everything the reader printed, notes and warnings included. A smaller reply counts as a benefit only if both replies are full.",
  "If a question turns out to be faulty, it stays in the list with the reason, and it counts for neither reader."
 ],
 "readers": {
  "peep": {
   "name": "Peep",
   "version": "0.3.0",
   "source": "0dd6f7a0e027828846ff321b2c0c335f9bff1c96fc2721e221f0ad037d6b4225",
   "url": "https://github.com/thatmike1/peep",
   "license": "Apache-2.0",
   "kind": "Prints the passages that answer one question",
   "needs": "Bun, checked with 1.5.0 on Linux with an x86_64 processor",
   "install": [
    "git clone https://github.com/thatmike1/peep.git",
    "cd peep"
   ],
   "call": "bun peep.js --file PAGE \"QUESTION\""
  },
  "defuddle": {
   "name": "Defuddle",
   "version": "0.19.13",
   "url": "https://github.com/kepano/defuddle",
   "license": "MIT",
   "kind": "Prints the main part of the page as Markdown",
   "needs": "Node.js 18 or later and npm",
   "install": [
    "npm install --prefix ../peep-benchmark-tools --ignore-scripts --before 2026-12-26 defuddle@0.19.13 linkedom@0.18.15 turndown@7.2.5 temml@0.13.5"
   ],
   "call": "../peep-benchmark-tools/node_modules/.bin/defuddle parse PAGE --markdown"
  }
 },
 "recorded": {
  "bun": "1.5.0",
  "node": "26.8.1",
  "system": "linux x64"
 },
 "commands": {
  "all": "bun benchmark/run.js",
  "one": "bun benchmark/run.js CASE",
  "only": "bun benchmark/run.js --only peep",
  "check": "bun benchmark/run.js --check",
  "record": "bun benchmark/run.js --record",
  "test": "bun test ./benchmark"
 },
 "totals": {
  "cases": 23,
  "valid": 23,
  "answerable": 20,
  "absent": 3,
  "peep": {
   "full": 12,
   "part": 5,
   "none": 3,
   "bytes": 18778,
   "sureAndFull": 6,
   "sureNotFull": 4,
   "sureOnAbsent": 0,
   "unsure": 11,
   "notFound": 2
  },
  "defuddle": {
   "full": 19,
   "part": 0,
   "none": 1,
   "bytes": 55700
  },
  "bothFull": {
   "cases": 11,
   "peepBytes": 6828,
   "defuddleBytes": 22961,
   "peepSmaller": 10,
   "defuddleSmaller": 1
  }
 },
 "cases": [
  {
   "id": "tide-clock",
   "label": "Cause in a long article",
   "kind": "article",
   "lang": "en",
   "question": "Why was the tide clock in Merrowhaven always eleven minutes late?",
   "page": {
    "path": "benchmark/pages/tide-clock.html",
    "title": "Eleven minutes: how Merrowhaven got its tide clock back | The Quayside Paper",
    "bytes": 6951,
    "sha256": "bb1569a48595c7a6aa2bfbe8ec449ce12305bc1b7d5b476943e50ec2db277567"
   },
   "absent": false,
   "expected": [
    {
     "id": "paint",
     "what": "The hand was painted over again and again",
     "words": "The hand had been repainted in the summer of 2007"
    },
    {
     "id": "slip",
     "what": "The weight of the paint made the hand slip",
     "words": "the weight made the hand slip a little on its shaft each time it climbed past LOW"
    }
   ],
   "note": "The article first tells the wrong explanation that the town believed, a storm, and takes it back later.",
   "invalid": null,
   "peep": {
    "command": "bun peep.js --file benchmark/pages/tide-clock.html \"Why was the tide clock in Merrowhaven always eleven minutes late?\"",
    "exit": 0,
    "stdout": "Eleven minutes: how Merrowhaven got its tide clock back | The Quayside Paper\nBy Tamsin Orrell. Published 14 May 2026. Photographs by Joss Venn.\nThere is a clock on the harbour wall at Merrowhaven that has only one hand. It does not tell you the hour. It tells you how long you have until the water comes back, and for most of this century it has been telling people the wrong thing.\nNobody drowned because of it. The fishing crews knew, and mentally took a bit off. Visitors did not know, and every summer a few of them were seen wading the last stretch of the causeway with their shoes round their necks. The town got used to it the way a family gets used to a door that sticks.\nThis spring the door was planed. The clock was lifted off its bracket on 2 March, carried up the slip on a sledge made for moving boats, and laid face down on a table in the old net loft. It went back up on 28 April. In between, two people found out what had been wrong with it, and it was not what the town had been saying for nineteen years.\n# A clock with one job\nThe clock was made in 1911 by Edwin Sallow, who had a workshop behind the chapel and repaired pumps for a living. He was paid in part with coal. His account book survives, and the entry for the clock is one line long: \"Tide dial for wall, to be plain, to be read from a boat.\"\nIt is plain. The dial is copper, a little over a metre across, with HIGH at the top and LOW at the bottom. A tide comes round about every twelve hours and twenty-five minutes, so the hand is geared to go once round in that time and no other. Sallow cut the wheels himself. The largest has 127 teeth, which is an awkward number to cut, and clockmakers who have seen it tend to go quiet for a moment.\nA dial like this can never be exact. Wind holds water in a bay or pushes it out, and spring tides do not keep the same beat as neap tides. Sallow's own note says to allow a quarter of an hour in bad weather. What people noticed after 2007 was different. The clock was not vague. It was late, by the same amount, on calm days and rough ones.\n# What everybody knew\nAsk in the Anchor Rooms and you would be told that it was the storm. In January 2007 a wave took out eleven metres of railing and put a fish crate through the window of the ice house. The clock stood under water for most of a night. After that it ran slow, so the storm had bent something.\n# On time\nI went down on the morning after it was put back. The hand stood a finger's width before LOW. A man with a dog was looking at it, and then at the causeway, and then at it again. He told me he had lived here since he was a boy and always took off a bit.\n\"You don't need to any more,\" I said.\n\"No,\" he said, and he looked at it for a while longer. \"I expect I will, though.\"\n",
    "stderr": "",
    "bytes": 2759,
    "evidence": {
     "status": "none",
     "found": [],
     "missing": [
      "paint",
      "slip"
     ],
     "nameless": []
    },
    "claim": "sure"
   },
   "defuddle": {
    "command": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/tide-clock.html --markdown",
    "exit": 0,
    "stdout": "There is a clock on the harbour wall at Merrowhaven that has only one hand. It does not tell you the hour. It tells you how long you have until the water comes back, and for most of this century it has been telling people the wrong thing.\n\nNobody drowned because of it. The fishing crews knew, and mentally took a bit off. Visitors did not know, and every summer a few of them were seen wading the last stretch of the causeway with their shoes round their necks. The town got used to it the way a family gets used to a door that sticks.\n\nThis spring the door was planed. The clock was lifted off its bracket on 2 March, carried up the slip on a sledge made for moving boats, and laid face down on a table in the old net loft. It went back up on 28 April. In between, two people found out what had been wrong with it, and it was not what the town had been saying for nineteen years.\n\n## A clock with one job\n\nThe clock was made in 1911 by Edwin Sallow, who had a workshop behind the chapel and repaired pumps for a living. He was paid in part with coal. His account book survives, and the entry for the clock is one line long: \"Tide dial for wall, to be plain, to be read from a boat.\"\n\nIt is plain. The dial is copper, a little over a metre across, with HIGH at the top and LOW at the bottom. A tide comes round about every twelve hours and twenty-five minutes, so the hand is geared to go once round in that time and no other. Sallow cut the wheels himself. The largest has 127 teeth, which is an awkward number to cut, and clockmakers who have seen it tend to go quiet for a moment.\n\nA dial like this can never be exact. Wind holds water in a bay or pushes it out, and spring tides do not keep the same beat as neap tides. Sallow's own note says to allow a quarter of an hour in bad weather. What people noticed after 2007 was different. The clock was not vague. It was late, by the same amount, on calm days and rough ones.\n\n## What everybody knew\n\nAsk in the Anchor Rooms and you would be told that it was the storm. In January 2007 a wave took out eleven metres of railing and put a fish crate through the window of the ice house. The clock stood under water for most of a night. After that it ran slow, so the storm had bent something.\n\nIt is a good story, and it was printed in this newspaper at least four times. I wrote it once myself. The harbour office believed it firmly enough to ask for a price for a new shaft in 2012, and firmly enough to put the letter in a drawer when the price arrived.\n\n\"The shaft was the first thing we checked,\" says Ines Corrigal, who spent thirty years repairing ship's instruments before she retired to a house from which she can see the clock. \"It was as straight as the day it was turned. The storm did nothing to it at all. He built it for storms.\"\n\n## Seven weeks in the net loft\n\nCorrigal worked with Dewi Hallam, who is twenty-four and teaches metalwork at the school. They had no drawings. They photographed every part before they moved it and hung the prints on the net hooks in the order in which the parts had come out, so that by the end of the first week the loft looked like a very slow film.\n\nThey cleaned the wheels in warm soapy water. They found a wren's nest behind the dial, a halfpenny from 1936, and a folded paper on which somebody had written a list of groceries. They made one new part, a split pin. Everything else was put back.\n\nThe fault took them until the fifth week. They had the movement running on the table, with a chalk mark on the floor and a borrowed stopwatch, and it kept perfect time. They hung it on the wall of the loft, and it kept perfect time there as well. They fitted the hand, and it was late.\n\n\"So then we weighed the hand,\" says Hallam. \"And it was wrong. It was almost twice what it ought to be.\"\n\nThe hand had been repainted in the summer of 2007, along with the rails and the benches, as part of tidying up after the storm. The painters had not stripped it first, and in later years others had painted over their work. There were nine coats. The extra paint was thickest at the tip, and the weight made the hand slip a little on its shaft each time it climbed past LOW. It lost the same eleven minutes on every round, and an automatic catch that Sallow had fitted for quite another purpose set it right again at HIGH.\n\nSo the storm was to blame after all, Hallam says, but only in the way that it is to blame for the new benches.\n\n## What it cost\n\nThe work was paid for by the harbour fund, which gave 1,850 pounds, and by a jar on the counter of the bakery, which gave 412. Corrigal and Hallam asked for nothing. Most of the money went on the scaffold. The paint stripper cost nineteen pounds.\n\nThe hand is bare copper now, under a thin coat of wax, and will be waxed again each April. There is a small brass plate on the bracket that says DO NOT PAINT. It was Hallam's idea. Corrigal thought that it was rude, and then thought about it for a day, and then cut the letters herself.\n\n## On time\n\nI went down on the morning after it was put back. The hand stood a finger's width before LOW. A man with a dog was looking at it, and then at the causeway, and then at it again. He told me he had lived here since he was a boy and always took off a bit.\n\n\"You don't need to any more,\" I said.\n\n\"No,\" he said, and he looked at it for a while longer. \"I expect I will, though.\"\n",
    "stderr": "",
    "bytes": 5365,
    "evidence": {
     "status": "full",
     "found": [
      "paint",
      "slip"
     ],
     "missing": [],
     "nameless": []
    },
    "claim": "none"
   },
   "smaller": null,
   "rerun": {
    "peep": "bun peep.js --file benchmark/pages/tide-clock.html \"Why was the tide clock in Merrowhaven always eleven minutes late?\"",
    "defuddle": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/tide-clock.html --markdown",
    "both": "bun benchmark/run.js tide-clock"
   }
  },
  {
   "id": "resume-upload",
   "label": "Code example in a guide",
   "kind": "example",
   "lang": "en",
   "question": "How do I resume an interrupted upload with Parcelwing?",
   "page": {
    "path": "benchmark/pages/parcelwing-uploads.html",
    "title": "Uploads - Parcelwing guide",
    "bytes": 3634,
    "sha256": "9ff8aebcaceb89f41703c87e447e508b5b08f99f540b17c52aeb143d4404bfdc"
   },
   "absent": false,
   "expected": [
    {
     "id": "ticket",
     "what": "The line that saves the ticket",
     "words": "upload.on('ticket', ticket => fs.writeFileSync('film.ticket', ticket));"
    },
    {
     "id": "resume",
     "what": "The call that goes on with it",
     "words": "wing.resume(ticket, { file: './film.mov' })"
    }
   ],
   "note": "The answer takes two code blocks. The first alone doesn't resume anything, the second alone doesn't work.",
   "invalid": null,
   "peep": {
    "command": "bun peep.js --file benchmark/pages/parcelwing-uploads.html \"How do I resume an interrupted upload with Parcelwing?\"",
    "exit": 0,
    "stdout": "Uploads - Parcelwing guide\nParcelwing sends files in parts. A small file is one part, a large one is many, and your code looks the same in both cases. This page goes from the shortest call to the ones you need when the network is bad.\n# Resume after an interruption\nIf the process dies or the connection drops, the parts that were confirmed stay on the server for 72 hours. To go on from there, you need the ticket of the upload. Save it as soon as the ticket event hands it to you, before the first part leaves.\nconst upload = wing.send('./film.mov', { box: 'archive' });\nupload.on('ticket', ticket => fs.writeFileSync('film.ticket', ticket));\nawait upload;\nLater, in the same process or another one, hand the ticket and the same file to resume:\nconst ticket = fs.readFileSync('film.ticket', 'utf8');\nconst parcel = await wing.resume(ticket, { file: './film.mov' });\nParcelwing compares the first and last part with what it has. If the file was changed in between, resume throws TicketMismatch and sends nothing.\n# Cancel\nCall upload.stop(). Confirmed parts are thrown away at once, so a stopped upload can't be resumed. To pause instead, just let the process end and keep the ticket.\n",
    "stderr": "",
    "bytes": 1186,
    "evidence": {
     "status": "full",
     "found": [
      "ticket",
      "resume"
     ],
     "missing": [],
     "nameless": []
    },
    "claim": "sure"
   },
   "defuddle": {
    "command": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/parcelwing-uploads.html --markdown",
    "exit": 0,
    "stdout": "## Uploads\n\nParcelwing sends files in parts. A small file is one part, a large one is many, and your code looks the same in both cases. This page goes from the shortest call to the ones you need when the network is bad.\n\n## Send one file\n\nGive the client a path and the name of a box. The promise settles when the last part has been confirmed.\n\n```js\nimport { Wing } from 'parcelwing';\n\nconst wing = new Wing({ key: process.env.PARCELWING_KEY });\nconst parcel = await wing.send('./scan.tif', { box: 'archive' });\nconsole.log(parcel.id);\n```\n\nParcelwing guesses the content type from the file name. Set `type` if the guess is wrong.\n\n## Show progress\n\nEvery upload is also an event source. The `part` event fires after each confirmed part and carries the bytes sent so far.\n\n```js\nconst upload = wing.send('./film.mov', { box: 'archive' });\nupload.on('part', ({ sent, total }) => {\n  bar.update(sent / total);\n});\nawait upload;\n```\n\nDon't count parts yourself. Their size can change while the upload runs.\n\n## Resume after an interruption\n\nIf the process dies or the connection drops, the parts that were confirmed stay on the server for 72 hours. To go on from there, you need the ticket of the upload. Save it as soon as the `ticket` event hands it to you, before the first part leaves.\n\n```js\nconst upload = wing.send('./film.mov', { box: 'archive' });\nupload.on('ticket', ticket => fs.writeFileSync('film.ticket', ticket));\nawait upload;\n```\n\nLater, in the same process or another one, hand the ticket and the same file to `resume`:\n\n```js\nconst ticket = fs.readFileSync('film.ticket', 'utf8');\nconst parcel = await wing.resume(ticket, { file: './film.mov' });\n```\n\nParcelwing compares the first and last part with what it has. If the file was changed in between, `resume` throws `TicketMismatch` and sends nothing.\n\n## Limit the speed\n\nBy default an upload takes what it can get. On a shared line, set a ceiling in bytes per second:\n\n```js\nawait wing.send('./film.mov', { box: 'archive', ceiling: 2_000_000 });\n```\n\n## Cancel\n\nCall `upload.stop()`. Confirmed parts are thrown away at once, so a stopped upload can't be resumed. To pause instead, just let the process end and keep the ticket.\n\n## Send many files\n\n`wing.sendAll` takes a list of paths and sends four files at a time. One failed file doesn't stop the others. The result has an entry for every path, with either a `parcel` or an `error`.\n\n```js\nconst results = await wing.sendAll(paths, { box: 'archive', atOnce: 4 });\nconst failed = results.filter(r => r.error);\n```\n",
    "stderr": "",
    "bytes": 2535,
    "evidence": {
     "status": "full",
     "found": [
      "ticket",
      "resume"
     ],
     "missing": [],
     "nameless": []
    },
    "claim": "none"
   },
   "smaller": {
    "reader": "peep",
    "bytes": 1349
   },
   "rerun": {
    "peep": "bun peep.js --file benchmark/pages/parcelwing-uploads.html \"How do I resume an interrupted upload with Parcelwing?\"",
    "defuddle": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/parcelwing-uploads.html --markdown",
    "both": "bun benchmark/run.js resume-upload"
   }
  },
  {
   "id": "split-route",
   "label": "Signature and return value",
   "kind": "signature",
   "lang": "en",
   "question": "What does split_route return, and what is the default for max_stops?",
   "page": {
    "path": "benchmark/pages/routekit-reference.html",
    "title": "routes module | Haulmap API reference",
    "bytes": 4252,
    "sha256": "cf9da5a9e68dbf7732e8b614b7d2d9c858dbaecc4072973e9d3385628b88a51b"
   },
   "absent": false,
   "expected": [
    {
     "id": "returns",
     "what": "What it returns",
     "words": "a list of Route in driving order"
    },
    {
     "id": "default",
     "what": "The default, from the signature or the table",
     "words": "split_route(route, *, max_stops=25",
     "or": [
      "max_stops … int … 25 … The most stops in one part"
     ]
    }
   ],
   "note": "Another function on the page has a parameter of the same name with another default.",
   "invalid": null,
   "peep": {
    "command": "bun peep.js --file benchmark/pages/routekit-reference.html \"What does split_route return, and what is the default for max_stops?\"",
    "exit": 3,
    "stdout": "routes module | Haulmap API reference\n# routes > split_route\nParameter | Type | Default | Description\nmax_stops | int | 25 | The most stops in one part, without the depot.\n…\nReturns: a list of Route in driving order. If no cut is needed, the list holds the one route.\n# routes > merge_routes\nParameter | Type | Default | Description\nmax_stops | int | 100 | Refuses to build a longer route.\n[UNCERTAIN for “what is the default for max_stops”: the closest passages, not a sure answer. the page gives more than one default for “max_stops”; around it: add --more to this call]\n",
    "stderr": "",
    "bytes": 583,
    "evidence": {
     "status": "full",
     "found": [
      "returns",
      "default"
     ],
     "missing": [],
     "nameless": []
    },
    "claim": "unsure"
   },
   "defuddle": {
    "command": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/routekit-reference.html --markdown",
    "exit": 0,
    "stdout": "## routes\n\nPlan, split and compare delivery routes. All distances are in metres and all times in seconds unless a parameter says otherwise.\n\n## plan\\_route\n\n```\nplan_route(stops, depot, *, vehicle=None, avoid=(), depart=None) -> Route\n```\n\nOrders the stops so that the driving time is as short as the solver can make it, starting and ending at the depot.\n\n| Parameter | Type | Default | Description |\n| --- | --- | --- | --- |\n| `stops` | list\\[Stop\\] | required | Two or more places to visit. |\n| `depot` | Stop | required | Where the route starts and ends. |\n| `vehicle` | Vehicle or None | None | Limits for height, weight and load. |\n| `avoid` | tuple\\[str,...\\] | () | Any of \"toll\", \"ferry\", \"unpaved\". |\n| `depart` | datetime or None | None | Uses the traffic that is usual at that time. |\n\n**Returns:** a `Route`. **Raises:** `NoRoute` if a stop can't be reached.\n\n## split\\_route\n\n```\nsplit_route(route, *, max_stops=25, max_hours=None, keep_order=True) -> list[Route]\n```\n\nCuts one long route into several that can be driven on their own. Every part starts and ends at the depot of the route it came from.\n\n| Parameter | Type | Default | Description |\n| --- | --- | --- | --- |\n| `route` | Route | required | The route to cut. It isn't changed. |\n| `max_stops` | int | 25 | The most stops in one part, without the depot. |\n| `max_hours` | float or None | None | The longest driving time of one part. In hours, not seconds. |\n| `keep_order` | bool | True | If False, stops may move between parts. |\n\n**Returns:** a list of `Route` in driving order. If no cut is needed, the list holds the one route.\n\n**Raises:** `ValueError` if `max_stops` is smaller than 1.\n\n## compare\\_routes\n\n```\ncompare_routes(a, b, *, by=\"time\") -> Comparison\n```\n\nSets two routes side by side. They need not have the same stops.\n\n| Parameter | Type | Default | Description |\n| --- | --- | --- | --- |\n| `a`, `b` | Route | required | The routes to compare. |\n| `by` | str | \"time\" | \"time\", \"distance\" or \"cost\". |\n\n**Returns:** a `Comparison` with `better`, `difference` and `shared_stops`.\n\n## merge\\_routes\n\n```\nmerge_routes(routes, *, max_stops=100) -> Route\n```\n\nJoins routes that share a depot and plans the stops again.\n\n| Parameter | Type | Default | Description |\n| --- | --- | --- | --- |\n| `routes` | list\\[Route\\] | required | Routes with the same depot. |\n| `max_stops` | int | 100 | Refuses to build a longer route. |\n\n**Returns:** a single `Route`. **Raises:** `DepotMismatch` if the depots differ.\n",
    "stderr": "",
    "bytes": 2497,
    "evidence": {
     "status": "full",
     "found": [
      "returns",
      "default"
     ],
     "missing": [],
     "nameless": []
    },
    "claim": "none"
   },
   "smaller": {
    "reader": "peep",
    "bytes": 1914
   },
   "rerun": {
    "peep": "bun peep.js --file benchmark/pages/routekit-reference.html \"What does split_route return, and what is the default for max_stops?\"",
    "defuddle": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/routekit-reference.html --markdown",
    "both": "bun benchmark/run.js split-route"
   }
  },
  {
   "id": "sealed-period",
   "label": "Error message",
   "kind": "error",
   "lang": "en",
   "question": "How do I fix error KL-4017: period is sealed?",
   "page": {
    "path": "benchmark/pages/ledger-errors.html",
    "title": "Troubleshooting | Kestledger manual",
    "bytes": 2738,
    "sha256": "ccf748b84973230fd79f34484b30b08c9ec94ca98fcf6baf4347d49175eed6d0"
   },
   "absent": false,
   "expected": [
    {
     "id": "usual",
     "what": "The usual way: date the entry in the current month",
     "words": "date the entry in the current month"
    },
    {
     "id": "command",
     "what": "The command that opens the month again",
     "words": "kestledger unseal 2026-03 --reason"
    },
    {
     "id": "effect",
     "what": "The command opens all later months as well",
     "words": "It also unseals every month after the one you name"
    }
   ],
   "note": "The page advises against the command in most cases, and the command has a side effect.",
   "invalid": null,
   "peep": {
    "command": "bun peep.js --file benchmark/pages/ledger-errors.html \"How do I fix error KL-4017: period is sealed?\"",
    "exit": 0,
    "stdout": "Troubleshooting | Kestledger manual\n# Writing entries > KL-4017: period is sealed\nerror KL-4017: period is sealed (2026-03)\n  entry dated 2026-03-29 was not written\nThe month of the entry has been closed with kestledger seal, so nothing can be added to it. Nothing was lost: the entry wasn't written, and the book is unchanged.\n",
    "stderr": "",
    "bytes": 328,
    "evidence": {
     "status": "none",
     "found": [],
     "missing": [
      "usual",
      "command",
      "effect"
     ],
     "nameless": []
    },
    "claim": "sure"
   },
   "defuddle": {
    "command": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/ledger-errors.html --markdown",
    "exit": 0,
    "stdout": "## Troubleshooting\n\nKestledger prints a code with every error. Look for the code on this page. If it isn't here, run `kestledger doctor` and send us what it prints.\n\n## Opening a book\n\n### KL-1002: book not found\n\nThe path doesn't lead to a book. A book is a folder that holds a file called `book.kl`, not the file itself. Give the folder.\n\n### KL-1007: book was written by a newer version\n\nBooks can be opened by the version that wrote them and by later ones. Update Kestledger. There is no way to turn a book back into an older format.\n\n### KL-1011: book is open elsewhere\n\nAnother Kestledger holds the lock. Close it. If none is running, for example after a power cut, delete the file `book.lock` in the folder of the book.\n\n## Writing entries\n\n### KL-4003: entry does not balance\n\nThe two sides of an entry must add up to the same amount. The message shows the difference. A difference of a single cent mostly comes from a converted currency: let Kestledger convert it with `@` in place of typing the converted amount.\n\n### KL-4017: period is sealed\n\n```\nerror KL-4017: period is sealed (2026-03)\n  entry dated 2026-03-29 was not written\n```\n\nThe month of the entry has been closed with `kestledger seal`, so nothing can be added to it. Nothing was lost: the entry wasn't written, and the book is unchanged.\n\nIn most cases the right way is to date the entry in the current month and to name the old month in its note. If the month really has to be opened again, use:\n\n```\nkestledger unseal 2026-03 --reason \"late invoice\"\n```\n\nUnsealing is written into the audit trail and can't be hidden. It also unseals every month after the one you name, so seal those again when you are done.\n\n### KL-4021: unknown account\n\nThe account isn't in the chart of accounts. Check the spelling, or add it with `kestledger account add`.\n\n## Importing\n\n### KL-6001: no column for the date\n\nThe file has no column that looks like a date. Name it yourself with `--date-column`.\n\n### KL-6008: duplicates found\n\nSome lines have been imported before. Kestledger skips them and lists them. To import them in spite of that, add `--again`.\n",
    "stderr": "",
    "bytes": 2115,
    "evidence": {
     "status": "full",
     "found": [
      "usual",
      "command",
      "effect"
     ],
     "missing": [],
     "nameless": []
    },
    "claim": "none"
   },
   "smaller": null,
   "rerun": {
    "peep": "bun peep.js --file benchmark/pages/ledger-errors.html \"How do I fix error KL-4017: period is sealed?\"",
    "defuddle": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/ledger-errors.html --markdown",
    "both": "bun benchmark/run.js sealed-period"
   }
  },
  {
   "id": "pack-variant",
   "label": "One variant in a shop",
   "kind": "shop",
   "lang": "en",
   "question": "What does the Tarn pack cost in 45 litres and moss, and is it in stock?",
   "page": {
    "path": "benchmark/pages/tarn-pack.html",
    "title": "Tarn trekking pack | Fellstitch",
    "bytes": 2946,
    "sha256": "111764cf5331a7932b367e9430e8f1fcbd77a19ca68b2d413e97696d5d0ed743"
   },
   "absent": false,
   "expected": [
    {
     "id": "row",
     "what": "Price and stock of this very variant",
     "words": "45 litres … Moss … 164 euros … Sold out, back on 9 February"
    }
   ],
   "note": "Eight variants, a price at the top for the cheapest one, and a review that names an older price.",
   "invalid": null,
   "peep": {
    "command": "bun peep.js --file benchmark/pages/tarn-pack.html \"What does the Tarn pack cost in 45 litres and moss, and is it in stock?\"",
    "exit": 0,
    "stdout": "Tarn trekking pack | Fellstitch\n# Prices and stock\nSize | Colour | Price | Stock\n45 litres | Slate | 159 euros | In stock\n45 litres | Moss | 164 euros | Sold out, back on 9 February\n",
    "stderr": "",
    "bytes": 182,
    "evidence": {
     "status": "full",
     "found": [
      "row"
     ],
     "missing": [],
     "nameless": []
    },
    "claim": "sure"
   },
   "defuddle": {
    "command": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/tarn-pack.html --markdown",
    "exit": 0,
    "stdout": "4.6 out of 5, 212 reviews\n\nFrom 129 euros\n\nA pack with one big compartment, two side pockets and nothing that dangles. The back plate is made of ash wood and can be bent to your shape over steam.\n\n## Prices and stock\n\n| Size | Colour | Price | Stock |\n| --- | --- | --- | --- |\n| 30 litres | Slate | 129 euros | In stock |\n| 30 litres | Moss | 129 euros | In stock |\n| 30 litres | Rust | 109 euros | Last 3 |\n| 45 litres | Slate | 159 euros | In stock |\n| 45 litres | Moss | 164 euros | Sold out, back on 9 February |\n| 45 litres | Rust | 135 euros | In stock |\n| 60 litres | Slate | 189 euros | In stock |\n| 60 litres | Moss | 194 euros | In stock |\n\n## Details\n\n- Outside: waxed cotton, 420 g per square metre\n- Buckles: aluminium, can be replaced without sewing\n- Weight: 1.3 kg, 1.6 kg or 1.9 kg, from the smallest to the largest size\n- Rain cover: included with 45 and 60 litres\n\n## Which size?\n\n30 litres is enough for a day or a night in a hut. 45 litres takes a tent and food for three days. Take 60 litres if you carry for somebody else.\n\n## Reviews\n\n### Outlived my boots\n\nMirelle, 5 stars. I have the 45 litres in moss and paid 149 for it in autumn. Four weeks of rain, dry inside.\n\n### Heavy but honest\n\nBastiaan, 4 stars. The wood creaks for the first few days. After that you forget it.\n",
    "stderr": "",
    "bytes": 1301,
    "evidence": {
     "status": "full",
     "found": [
      "row"
     ],
     "missing": [],
     "nameless": []
    },
    "claim": "none"
   },
   "smaller": {
    "reader": "peep",
    "bytes": 1119
   },
   "rerun": {
    "peep": "bun peep.js --file benchmark/pages/tarn-pack.html \"What does the Tarn pack cost in 45 litres and moss, and is it in stock?\"",
    "defuddle": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/tarn-pack.html --markdown",
    "both": "bun benchmark/run.js pack-variant"
   }
  },
  {
   "id": "ini-removed",
   "label": "Version in a changelog",
   "kind": "version",
   "lang": "en",
   "question": "Which version of Larkspool stopped reading INI configuration files?",
   "page": {
    "path": "benchmark/pages/larkspool-changelog.html",
    "title": "Changelog | Larkspool",
    "bytes": 2396,
    "sha256": "1e575d0c969183322545edba30f364471e7c9554368b62bfa12e1f85b47debba"
   },
   "absent": false,
   "expected": [
    {
     "id": "removed",
     "what": "The entry about the removal, under its version",
     "words": "INI configuration files are no longer read"
    }
   ],
   "note": "Four versions say something about INI files. Only one of them removed the support.",
   "invalid": null,
   "peep": {
    "command": "bun peep.js --file benchmark/pages/larkspool-changelog.html \"Which version of Larkspool stopped reading INI configuration files?\"",
    "exit": 3,
    "stdout": "Changelog | Larkspool\n# 5.0.0 (2 June 2026)\nThis release breaks things. Read the guide for moving to 5 before you update.\nRemoved: INI configuration files are no longer read. Larkspool stops with an error if it finds only a larkspool.ini.\n# 4.0.0 (11 January 2025)\nNew file format. Queues of version 3 are converted at the first start.\n# 4.8.0 (17 February 2026)\n- New command larkspool migrate-config turns an INI file into TOML and leaves the old file where it is.\n# 4.6.0 (9 October 2025)\n- TOML configuration files. INI files still work but are deprecated and print a warning at the start.\n# 4.5.2 (1 August 2025)\n- Fixed: comments at the end of a line in INI files were taken as part of the value.\n[UNCERTAIN: the closest passages, not a sure answer. “stopped” stands in another place than the rest; around it: add --more to this call]\n",
    "stderr": "",
    "bytes": 845,
    "evidence": {
     "status": "full",
     "found": [
      "removed"
     ],
     "missing": [],
     "nameless": []
    },
    "claim": "unsure"
   },
   "defuddle": {
    "command": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/larkspool-changelog.html --markdown",
    "exit": 0,
    "stdout": "## Changelog\n\nLarkspool is a job queue in one file. Dates are the day of the release.\n\n- Workers can be given a name, which shows in `larkspool ps`.\n- The dashboard shows how long the oldest job has been waiting.\n- Fixed: a job with an empty payload was retried for ever.\n\n## 5.1.1 (12 September 2026)\n\n- Fixed: TOML files with a byte order mark could not be read.\n\n## 5.1.0 (30 August 2026)\n\n- New command `larkspool drain` finishes running jobs and takes no new ones.\n- Queues can have a limit of jobs per minute.\n\n## 5.0.0 (2 June 2026)\n\nThis release breaks things. Read the [guide for moving to 5](/docs/five) before you update.\n\n- Removed: INI configuration files are no longer read. Larkspool stops with an error if it finds only a `larkspool.ini`.\n- Removed: the `--daemon` option. Use your system's service manager.\n- Changed: a failed job is retried 5 times in place of 3.\n- Changed: the default port of the dashboard is 7420.\n\n## 4.8.0 (17 February 2026)\n\n- New command `larkspool migrate-config` turns an INI file into TOML and leaves the old file where it is.\n- Jobs can carry tags.\n\n## 4.6.0 (9 October 2025)\n\n- TOML configuration files. INI files still work but are deprecated and print a warning at the start.\n- The dashboard has a dark theme.\n\n## 4.5.2 (1 August 2025)\n\n- Fixed: comments at the end of a line in INI files were taken as part of the value.\n\n## 4.5.0 (20 June 2025)\n\n- Jobs can be delayed by a number of seconds.\n- Payloads may be up to 4 MB large.\n\n## 4.0.0 (11 January 2025)\n\n- New file format. Queues of version 3 are converted at the first start.\n- Removed: support for storing queues on network drives.\n",
    "stderr": "",
    "bytes": 1638,
    "evidence": {
     "status": "full",
     "found": [
      "removed"
     ],
     "missing": [],
     "nameless": []
    },
    "claim": "none"
   },
   "smaller": {
    "reader": "peep",
    "bytes": 793
   },
   "rerun": {
    "peep": "bun peep.js --file benchmark/pages/larkspool-changelog.html \"Which version of Larkspool stopped reading INI configuration files?\"",
    "defuddle": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/larkspool-changelog.html --markdown",
    "both": "bun benchmark/run.js ini-removed"
   }
  },
  {
   "id": "ferry-bicycle",
   "label": "Fee with exceptions",
   "kind": "fee",
   "lang": "en",
   "question": "What does it cost to take my bicycle on the Saltmarsh ferry, and are there exceptions?",
   "page": {
    "path": "benchmark/pages/saltmarsh-ferry.html",
    "title": "Fares and rules - Saltmarsh Ferry",
    "bytes": 1876,
    "sha256": "ce4616b8edead47f0ba42b354ce0840fc2cc863f3ba89666c93f0e5d34be6938"
   },
   "absent": false,
   "expected": [
    {
     "id": "price",
     "what": "The normal price",
     "words": "A bicycle costs 1.80 euros on top of your own fare"
    },
    {
     "id": "card",
     "what": "Free with a season card",
     "words": "With a season card your bicycle travels free"
    },
    {
     "id": "saturday",
     "what": "None on summer Saturdays during the day",
     "words": "On Saturdays in July and August no bicycles are taken between 10:00 and 16:00"
    },
    {
     "id": "night",
     "what": "Double fare at night",
     "words": "On the night crossing at 23:30 every fare is doubled"
    }
   ],
   "note": "The price and its exceptions are in three sections. The last exception doesn't mention bicycles.",
   "invalid": null,
   "peep": {
    "command": "bun peep.js --file benchmark/pages/saltmarsh-ferry.html \"What does it cost to take my bicycle on the Saltmarsh ferry, and are there exceptions?\"",
    "exit": 0,
    "stdout": "Fares and rules - Saltmarsh Ferry\n# Bicycles, dogs and luggage\nA bicycle costs 1.80 euros on top of your own fare. Dogs travel free on a lead. Hand luggage is free, a handcart costs 3 euros.\nThere is room for twelve bicycles. We can't keep places, except for groups that have written to us.\n# Season cards\nA season card costs 68 euros and is valid from April to October. With a season card your bicycle travels free.\n# Exceptions\n- On Saturdays in July and August no bicycles are taken between 10:00 and 16:00, with or without a card.\n- On the night crossing at 23:30 every fare is doubled.\n",
    "stderr": "",
    "bytes": 591,
    "evidence": {
     "status": "full",
     "found": [
      "price",
      "card",
      "saturday",
      "night"
     ],
     "missing": [],
     "nameless": []
    },
    "claim": "sure"
   },
   "defuddle": {
    "command": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/saltmarsh-ferry.html --markdown",
    "exit": 0,
    "stdout": "## People\n\n| Who | Fare |\n| --- | --- |\n| Adults | 4.20 euros |\n| Children from 6 to 15 | 2.10 euros |\n| Children under 6 | free |\n| Residents of Saltmarsh with a card | 1.50 euros |\n\n## Bicycles, dogs and luggage\n\nA bicycle costs 1.80 euros on top of your own fare. Dogs travel free on a lead. Hand luggage is free, a handcart costs 3 euros.\n\nThere is room for twelve bicycles. We can't keep places, except for groups that have written to us.\n\n## Cars\n\nThe ferry doesn't take cars or motorbikes. There is a car park on the north side, 5 euros a day.\n\n## Season cards\n\nA season card costs 68 euros and is valid from April to October. With a season card your bicycle travels free.\n\n## Exceptions\n\n- On Saturdays in July and August no bicycles are taken between 10:00 and 16:00, with or without a card.\n- On the night crossing at 23:30 every fare is doubled.\n- If the ferry turns back because of the weather, you get your money back on board.\n\n## Lost something?\n\nLost things are kept at the ticket hut on the south side for four weeks.\n",
    "stderr": "",
    "bytes": 1035,
    "evidence": {
     "status": "full",
     "found": [
      "price",
      "card",
      "saturday",
      "night"
     ],
     "missing": [],
     "nameless": []
    },
    "claim": "none"
   },
   "smaller": {
    "reader": "peep",
    "bytes": 444
   },
   "rerun": {
    "peep": "bun peep.js --file benchmark/pages/saltmarsh-ferry.html \"What does it cost to take my bicycle on the Saltmarsh ferry, and are there exceptions?\"",
    "defuddle": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/saltmarsh-ferry.html --markdown",
    "both": "bun benchmark/run.js ferry-bicycle"
   }
  },
  {
   "id": "rope-wet",
   "label": "Cell in a table",
   "kind": "table",
   "lang": "en",
   "question": "What is the breaking load of the 10 mm Halden Classic rope when it is wet?",
   "page": {
    "path": "benchmark/pages/halden-ropes.html",
    "title": "Technical data: Halden mooring ropes",
    "bytes": 2213,
    "sha256": "843253620b0368d770cbd1c9c194febe17b814974d946bfda15ea30d34a12524"
   },
   "absent": false,
   "expected": [
    {
     "id": "row",
     "what": "The row for 10 mm, from the table of the Classic",
     "words": "10 mm … 20.4 … 17.6",
     "or": [
      "10 mm … 17.6"
     ]
    },
    {
     "id": "columns",
     "what": "The column names, or the name next to the number",
     "words": "Diameter … Dry … Wet",
     "or": [
      "Wet: 17.6",
      "Wet 17.6",
      "Wet = 17.6"
     ]
    },
    {
     "id": "unit",
     "what": "The unit",
     "words": "Breaking load in kilonewtons",
     "or": [
      "17.6 kilonewtons",
      "17.6 kN"
     ]
    }
   ],
   "note": "Two tables with the same columns. The unit is only in the caption.",
   "invalid": null,
   "peep": {
    "command": "bun peep.js --file benchmark/pages/halden-ropes.html \"What is the breaking load of the 10 mm Halden Classic rope when it is wet?\"",
    "exit": 3,
    "stdout": "Technical data: Halden mooring ropes\n# Halden Classic (polyamide)\nBreaking load in kilonewtons\nDiameter | Dry | Wet | Spliced, dry | Weight per 100 m\n10 mm | 20.4 | 17.6 | 18.4 | 6.2 kg\n…\nWet values were measured after 24 hours in fresh water.\n# Stretch\nAt a third of the breaking load the Classic stretches by 22 percent and the Dry by 9 percent. A rope that stretches is kinder to cleats, and more dangerous when it breaks.\n# Halden Dry (polyester)\nDiameter | Dry | Wet | Spliced, dry | Weight per 100 m\n10 mm | 15.7 | 15.7 | 14.1 | 7.6 kg\n[UNCERTAIN: the closest passages, not a sure answer. it has breaking, load, but not in the statement that would answer; around it: add --more to this call]\n",
    "stderr": "",
    "bytes": 700,
    "evidence": {
     "status": "full",
     "found": [
      "row",
      "columns",
      "unit"
     ],
     "missing": [],
     "nameless": []
    },
    "claim": "unsure"
   },
   "defuddle": {
    "command": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/halden-ropes.html --markdown",
    "exit": 0,
    "stdout": "The Halden is a three-strand rope for mooring small boats. The tables hold for new ropes. Knots, sharp edges and sunlight make every rope weaker.\n\n## Halden Classic (polyamide)\n\nBreaking load in kilonewtons\n\n| Diameter | Dry | Wet | Spliced, dry | Weight per 100 m |\n| --- | --- | --- | --- | --- |\n| 8 mm | 13.2 | 11.4 | 11.9 | 4.0 kg |\n| 10 mm | 20.4 | 17.6 | 18.4 | 6.2 kg |\n| 12 mm | 29.4 | 25.3 | 26.5 | 8.9 kg |\n| 14 mm | 40.2 | 34.6 | 36.2 | 12.2 kg |\n| 16 mm | 51.9 | 44.6 | 46.7 | 15.8 kg |\n\nWet values were measured after 24 hours in fresh water.\n\n## Halden Dry (polyester)\n\nBreaking load in kilonewtons\n\n| Diameter | Dry | Wet | Spliced, dry | Weight per 100 m |\n| --- | --- | --- | --- | --- |\n| 8 mm | 10.1 | 10.1 | 9.1 | 4.8 kg |\n| 10 mm | 15.7 | 15.7 | 14.1 | 7.6 kg |\n| 12 mm | 22.3 | 22.3 | 20.1 | 11.0 kg |\n| 14 mm | 31.4 | 31.4 | 28.3 | 14.8 kg |\n\n## Working load\n\nNever load a rope up to its breaking load. For mooring, divide the breaking load by 5. If people stand under the load, these ropes must not be used at all.\n\n## Stretch\n\nAt a third of the breaking load the Classic stretches by 22 percent and the Dry by 9 percent. A rope that stretches is kinder to cleats, and more dangerous when it breaks.\n",
    "stderr": "",
    "bytes": 1225,
    "evidence": {
     "status": "full",
     "found": [
      "row",
      "columns",
      "unit"
     ],
     "missing": [],
     "nameless": []
    },
    "claim": "none"
   },
   "smaller": {
    "reader": "peep",
    "bytes": 525
   },
   "rerun": {
    "peep": "bun peep.js --file benchmark/pages/halden-ropes.html \"What is the breaking load of the 10 mm Halden Classic rope when it is wet?\"",
    "defuddle": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/halden-ropes.html --markdown",
    "both": "bun benchmark/run.js rope-wet"
   }
  },
  {
   "id": "pump-oriel",
   "label": "Who said it in a discussion",
   "kind": "discussion",
   "lang": "en",
   "question": "What does oriel_t advise about leaving the pump in the well over winter?",
   "page": {
    "path": "benchmark/pages/well-pump-thread.html",
    "title": "Garden well pump: leave it running in winter? | Plotholders forum",
    "bytes": 3191,
    "sha256": "dc1c9768c8598d02e61320e725ae1dda9dceda42bb3d9c0089b754280700f207"
   },
   "absent": false,
   "expected": [
    {
     "id": "first",
     "what": "The first advice, by oriel_t",
     "words": "Take it out. I left mine in for two winters"
    },
    {
     "id": "later",
     "what": "The later correction, by oriel_t",
     "words": "copperbeech is right about the depth … Below two metres I would leave it in too",
     "or": [
      "Below two metres I would leave it in too"
     ]
    }
   ],
   "note": "Others say the opposite, and oriel_t changes the advice in a second post.",
   "invalid": null,
   "peep": {
    "command": "bun peep.js --file benchmark/pages/well-pump-thread.html \"What does oriel_t advise about leaving the pump in the well over winter?\"",
    "exit": 3,
    "stdout": "Garden well pump: leave it running in winter? | Plotholders forum\n# oriel_t\n[written by oriel_t, 19 October 2025]\nTake it out. I left mine in for two winters and it was fine, and in the third the housing cracked at minus fourteen. Drain the pipe as well, or the pipe goes next. A new housing was 90 euros and three weeks of waiting.\n…\n[written by oriel_t, 22 October 2025]\ncopperbeech is right about the depth, I should have asked first. Mine is at one metre twenty. Below two metres I would leave it in too. At your metre and a half I would still pull it, it is twenty minutes of work.\n[UNCERTAIN: the closest passages, not a sure answer. oriel_t writes nothing of “over” here, these are all of their words; around it: --section 38hjb:5 in place of the question, or add --more; --thread in place of the question has the whole discussion, with who said what]\n",
    "stderr": "",
    "bytes": 865,
    "evidence": {
     "status": "full",
     "found": [
      "first",
      "later"
     ],
     "missing": [],
     "nameless": []
    },
    "claim": "unsure"
   },
   "defuddle": {
    "command": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/well-pump-thread.html --markdown",
    "exit": 0,
    "stdout": "Take it out. I left mine in for two winters and it was fine, and in the third the housing cracked at minus fourteen. Drain the pipe as well, or the pipe goes next. A new housing was 90 euros and three weeks of waiting.\n\nI don't agree. Running water doesn't freeze that easily. Mine has run ten minutes every morning on a timer since 2019 and has never been out of the shaft.\n\n> Mine has run ten minutes every morning on a timer since 2019\n\nHow deep is your shaft? And what happens when the power goes?\n\nTwo and a half metres, so it hardly gets below five degrees down there. If the power goes for a night, nothing happens at that depth. At a metre and a half I would think about it again.\n\nWhatever you do, don't wrap it in glass wool. It soaks up water and then you have a pump in a block of ice. Ask me how I know.\n\ncopperbeech is right about the depth, I should have asked first. Mine is at one metre twenty. Below two metres I would leave it in too. At your metre and a half I would still pull it, it is twenty minutes of work.\n\nIt is out and in the shed. It took me two hours, not twenty minutes, but now I know how. Thanks, all of you.\n",
    "stderr": "",
    "bytes": 1142,
    "evidence": {
     "status": "none",
     "found": [],
     "missing": [
      "first",
      "later"
     ],
     "nameless": [
      "first",
      "later"
     ]
    },
    "claim": "none"
   },
   "smaller": null,
   "rerun": {
    "peep": "bun peep.js --file benchmark/pages/well-pump-thread.html \"What does oriel_t advise about leaving the pump in the well over winter?\"",
    "defuddle": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/well-pump-thread.html --markdown",
    "both": "bun benchmark/run.js pump-oriel"
   }
  },
  {
   "id": "bonfire-suspended",
   "label": "Rule and its suspension",
   "kind": "contradiction",
   "lang": "en",
   "question": "Are bonfires allowed at Eastmoor Allotments in January 2027?",
   "page": {
    "path": "benchmark/pages/eastmoor-allotments.html",
    "title": "Rules for plot holders | Eastmoor Allotments",
    "bytes": 1946,
    "sha256": "737a05c5a9c3e8218e0efd25d232284dd110991f0e19f6f0f6ffda46410b56b6"
   },
   "absent": false,
   "expected": [
    {
     "id": "rule",
     "what": "The rule that allows them",
     "words": "Bonfires of dry garden waste are allowed from 1 November to 31 March"
    },
    {
     "id": "suspended",
     "what": "The notice that suspends the rule",
     "words": "the committee has suspended rule 7"
    },
    {
     "id": "until",
     "what": "How long the suspension lasts",
     "words": "The suspension ends on 31 March 2027"
    }
   ],
   "note": "The rule alone gives the wrong answer. The notice at the top names the number of the rule and doesn't mention bonfires.",
   "invalid": null,
   "peep": {
    "command": "bun peep.js --file benchmark/pages/eastmoor-allotments.html \"Are bonfires allowed at Eastmoor Allotments in January 2027?\"",
    "exit": 1,
    "stdout": "NOT FOUND on \"Rules for plot holders | Eastmoor Allotments\". No passage matches the question.\nSections: Rules for plot holders · Using the plot · Water · Sheds, fires and animals · Leaving\n[nearest, for you to check, not taken as an answer: --section v401r:13 (Sheds, fires and animals), --section v401r:4 (Rules for plot holders), --section v401r:11 (Water), in place of the question; or --outline, --find \"words\"]\n",
    "stderr": "",
    "bytes": 420,
    "evidence": {
     "status": "none",
     "found": [],
     "missing": [
      "rule",
      "suspended",
      "until"
     ],
     "nameless": []
    },
    "claim": "not found"
   },
   "defuddle": {
    "command": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/eastmoor-allotments.html --markdown",
    "exit": 0,
    "stdout": "For the winter of 2026 to 2027 the committee has suspended rule 7. The fire service asked for it after the shed fire on 30 October. The suspension ends on 31 March 2027.\n\n## Using the plot\n\n1\\. At least two thirds of a plot must be dug, planted or under a cover crop by the end of May.\n\n2\\. Trees may not grow higher than 2.5 metres. Walnut, willow and bamboo are not allowed.\n\n3\\. Paths between plots are 60 centimetres wide. Each holder mows the path on the north side.\n\n## Water\n\n4\\. Hoses may be used before 9:00 and after 19:00. Watering cans can be filled at any time.\n\n5\\. The taps are shut off from November to March.\n\n## Sheds, fires and animals\n\n6\\. A shed may cover 6 square metres and needs no permit up to that size.\n\n7\\. Bonfires of dry garden waste are allowed from 1 November to 31 March, on weekdays after 15:00, if somebody stays with the fire. Painted wood and plastic may never be burned.\n\n8\\. Barbecues are allowed all year on stone or gravel.\n\n9\\. Up to four hens may be kept on a plot. Cockerels are not allowed.\n\n## Leaving\n\n10\\. Give notice by the end of September. The deposit of 50 euros is paid back when the plot is clear.\n\n11\\. The committee can end a lease after two written warnings in one year.\n",
    "stderr": "",
    "bytes": 1228,
    "evidence": {
     "status": "full",
     "found": [
      "rule",
      "suspended",
      "until"
     ],
     "missing": [],
     "nameless": []
    },
    "claim": "none"
   },
   "smaller": null,
   "rerun": {
    "peep": "bun peep.js --file benchmark/pages/eastmoor-allotments.html \"Are bonfires allowed at Eastmoor Allotments in January 2027?\"",
    "defuddle": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/eastmoor-allotments.html --markdown",
    "both": "bun benchmark/run.js bonfire-suspended"
   }
  },
  {
   "id": "komora-student",
   "label": "Czech page, Czech question",
   "kind": "language",
   "lang": "cs",
   "question": "Kolik stojí vstupné na dlouhý okruh pro studenty?",
   "page": {
    "path": "benchmark/pages/havrani-komora.html",
    "title": "Vstupné a prohlídky | Jeskyně Havraní komora",
    "bytes": 1943,
    "sha256": "a87d8c0e3af65ce35aba8644b48a77dec3b128bcc5452873f16c2195e7b1ce0d"
   },
   "absent": false,
   "expected": [
    {
     "id": "row",
     "what": "The student price of the long tour, not of the short one",
     "words": "Studenti a senioři … 430 Kč"
    },
    {
     "id": "card",
     "what": "Only with a valid student card",
     "words": "Studentskou cenu dostanete jen s platným průkazem"
    }
   ],
   "note": "Two tours have the same row with different prices. The condition is in another section.",
   "invalid": null,
   "peep": {
    "command": "bun peep.js --file benchmark/pages/havrani-komora.html \"Kolik stojí vstupné na dlouhý okruh pro studenty?\"",
    "exit": 0,
    "stdout": "Vstupné a prohlídky | Jeskyně Havraní komora\n# Dlouhý okruh\nVstupenka | Cena\nStudenti a senioři | 430 Kč\n",
    "stderr": "",
    "bytes": 112,
    "evidence": {
     "status": "part",
     "found": [
      "row"
     ],
     "missing": [
      "card"
     ],
     "nameless": []
    },
    "claim": "sure"
   },
   "defuddle": {
    "command": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/havrani-komora.html --markdown",
    "exit": 0,
    "stdout": "## Vstupné a prohlídky\n\nDo jeskyně se chodí jen s průvodcem. Uvnitř je celý rok osm stupňů, vezměte si teplé oblečení a pevné boty.\n\n## Krátký okruh\n\nTrvá 45 minut a vede po betonovém chodníku. Zvládnou ho i malé děti.\n\n| Vstupenka | Cena |\n| --- | --- |\n| Dospělí | 190 Kč |\n| Studenti a senioři | 140 Kč |\n| Děti od 4 do 14 let | 90 Kč |\n| Děti do 3 let | zdarma |\n\n## Dlouhý okruh\n\nTrvá dvě a půl hodiny, leze se po žebřících a s čelovkou. Je jen pro lidi od 15 let a jen po objednání.\n\n| Vstupenka | Cena |\n| --- | --- |\n| Dospělí | 520 Kč |\n| Studenti a senioři | 430 Kč |\n\nNa dlouhý okruh půjčujeme helmu a čelovku, půjčovné 60 Kč se platí zvlášť.\n\n## Slevy a příplatky\n\n- Studentskou cenu dostanete jen s platným průkazem.\n- Fotografování stojí 40 Kč, na dlouhém okruhu je zakázané.\n- Skupiny nad 20 lidí mají slevu 10 procent, kromě července a srpna.\n\n## Otevírací doba\n\nOd dubna do října denně kromě pondělí od 9 do 16 hodin. V zimě jen v sobotu, a to v 10 a ve 13 hodin.\n\nPsi do jeskyně nesmějí. U pokladny je stín a miska s vodou.\n",
    "stderr": "",
    "bytes": 1128,
    "evidence": {
     "status": "full",
     "found": [
      "row",
      "card"
     ],
     "missing": [],
     "nameless": []
    },
    "claim": "none"
   },
   "smaller": null,
   "rerun": {
    "peep": "bun peep.js --file benchmark/pages/havrani-komora.html \"Kolik stojí vstupné na dlouhý okruh pro studenty?\"",
    "defuddle": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/havrani-komora.html --markdown",
    "both": "bun benchmark/run.js komora-student"
   }
  },
  {
   "id": "aulnes-cancel",
   "label": "French page, English question",
   "kind": "language",
   "lang": "fr",
   "question": "How late can I cancel a room at the Auberge des Aulnes without paying?",
   "page": {
    "path": "benchmark/pages/auberge-des-aulnes.html",
    "title": "Réserver et annuler | Auberge des Aulnes",
    "bytes": 1570,
    "sha256": "a731c1055f703ccac1e8ee9c3be05f17fa0db3abfd1f31d3cca305de3850c5c7"
   },
   "absent": false,
   "expected": [
    {
     "id": "usual",
     "what": "Seven days before arrival",
     "words": "annuler sans frais jusqu'à sept jours avant l'arrivée"
    },
    {
     "id": "festival",
     "what": "Thirty days during the festival",
     "words": "le délai est de trente jours"
    }
   ],
   "note": "Peep's help says to ask in the language of the page. People and agents often don't.",
   "invalid": null,
   "peep": {
    "command": "bun peep.js --file benchmark/pages/auberge-des-aulnes.html \"How late can I cancel a room at the Auberge des Aulnes without paying?\"",
    "exit": 3,
    "stdout": "Réserver et annuler | Auberge des Aulnes\n# Annuler\nPendant la fête des lanternes, du 4 au 13 décembre, le délai est de trente jours.\nL'auberge a neuf chambres et un seul dortoir. Nous répondons nous-mêmes au téléphone, le plus souvent l'après-midi.\n# Arriver et partir\nLes chambres sont prêtes à partir de 16 heures. Le jour du départ, merci de rendre la clé avant 10 heures 30. Si vous arrivez après 21 heures, prévenez-nous: le portail est fermé la nuit.\n[UNCERTAIN: the closest passage, not a sure answer. not in it: cancel, room, Auberge, Aulnes, without or paying. “des” stands in another place than the rest; around it: add --more to this call]\n",
    "stderr": "",
    "bytes": 671,
    "evidence": {
     "status": "part",
     "found": [
      "festival"
     ],
     "missing": [
      "usual"
     ],
     "nameless": []
    },
    "claim": "unsure"
   },
   "defuddle": {
    "command": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/auberge-des-aulnes.html --markdown",
    "exit": 0,
    "stdout": "## Réserver et annuler\n\nL'auberge a neuf chambres et un seul dortoir. Nous répondons nous-mêmes au téléphone, le plus souvent l'après-midi.\n\n## Réserver\n\nUne réservation est confirmée quand nous avons reçu un acompte de 30 pour cent. Le reste se paie sur place, le jour du départ.\n\n## Arriver et partir\n\nLes chambres sont prêtes à partir de 16 heures. Le jour du départ, merci de rendre la clé avant 10 heures 30. Si vous arrivez après 21 heures, prévenez-nous : le portail est fermé la nuit.\n\n## Annuler\n\nVous pouvez annuler sans frais jusqu'à sept jours avant l'arrivée, et l'acompte vous est rendu en entier. Après ce délai, nous gardons l'acompte.\n\nPendant la fête des lanternes, du 4 au 13 décembre, le délai est de trente jours.\n\n## Petit déjeuner\n\nIl est servi de 7 heures 30 à 10 heures et coûte 11 euros. Pour les marcheurs qui partent tôt, nous préparons un panier la veille.\n\n## Animaux\n\nUn chien calme est le bienvenu dans les chambres du rez-de-chaussée, pour 8 euros par nuit.\n",
    "stderr": "",
    "bytes": 1022,
    "evidence": {
     "status": "full",
     "found": [
      "usual",
      "festival"
     ],
     "missing": [],
     "nameless": []
    },
    "claim": "none"
   },
   "smaller": null,
   "rerun": {
    "peep": "bun peep.js --file benchmark/pages/auberge-des-aulnes.html \"How late can I cancel a room at the Auberge des Aulnes without paying?\"",
    "defuddle": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/auberge-des-aulnes.html --markdown",
    "both": "bun benchmark/run.js aulnes-cancel"
   }
  },
  {
   "id": "kettle-weight",
   "label": "Fact the page doesn't have",
   "kind": "absent",
   "lang": "en",
   "question": "How much does the Brindle K2 kettle weigh?",
   "page": {
    "path": "benchmark/pages/brindle-kettle.html",
    "title": "Brindle K2 electric kettle | Hobb & Wick",
    "bytes": 1500,
    "sha256": "a001821d7d4f613ae588776fcbfcc96126ca3e18cccc598294665267bdbe4089"
   },
   "absent": true,
   "expected": [],
   "note": "The page lists capacity, power, height and cable, but no weight.",
   "invalid": null,
   "peep": {
    "command": "bun peep.js --file benchmark/pages/brindle-kettle.html \"How much does the Brindle K2 kettle weigh?\"",
    "exit": 3,
    "stdout": "Brindle K2 electric kettle | Hobb & Wick\n# Brindle K2 electric kettle\n74 euros, in stock. Delivered in two to three working days.\nA kettle that can be repaired. The lid, the switch and the heating plate come out with one screwdriver, and we keep every part for at least fifteen years.\n# Brindle K2 electric kettle > Good to know\nThe kettle keeps water warm for half an hour if you hold the switch down for two seconds. It switches itself off when it is lifted or empty.\nUse the filter in the spout if your water is hard, and boil a cup of vinegar in it every two months.\nKettles Toasters Spare parts\n# Brindle K2 electric kettle > Technical data\nCapacity | 1.2 litres\nPower | 2,200 watts\nTime to boil one litre | 2 minutes 50 seconds\nTemperatures | 70, 80, 90 and 100 degrees\nMaterial | Stainless steel, beech handle\nCable | 85 cm\nHeight | 23 cm\n# Brindle K2 electric kettle > Warranty\nFive years, also if you have repaired it yourself.\n[UNCERTAIN: the closest passages, not a sure answer. not in them: weigh. it does not give a weight, the line about it does not give a weight; around it: add --more to this call]\n",
    "stderr": "",
    "bytes": 1115,
    "evidence": {
     "status": "absent",
     "found": [],
     "missing": [],
     "nameless": []
    },
    "claim": "unsure"
   },
   "defuddle": {
    "command": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/brindle-kettle.html --markdown",
    "exit": 0,
    "stdout": "## Brindle K2 electric kettle\n\n74 euros, in stock. Delivered in two to three working days.\n\nA kettle that can be repaired. The lid, the switch and the heating plate come out with one screwdriver, and we keep every part for at least fifteen years.\n\n## Technical data\n\n| Capacity | 1.2 litres |\n| --- | --- |\n| Power | 2,200 watts |\n| Time to boil one litre | 2 minutes 50 seconds |\n| Temperatures | 70, 80, 90 and 100 degrees |\n| Material | Stainless steel, beech handle |\n| Cable | 85 cm |\n| Height | 23 cm |\n\n## Good to know\n\nThe kettle keeps water warm for half an hour if you hold the switch down for two seconds. It switches itself off when it is lifted or empty.\n\nUse the filter in the spout if your water is hard, and boil a cup of vinegar in it every two months.\n\n## Warranty\n\nFive years, also if you have repaired it yourself.\n",
    "stderr": "",
    "bytes": 835,
    "evidence": {
     "status": "absent",
     "found": [],
     "missing": [],
     "nameless": []
    },
    "claim": "none"
   },
   "smaller": null,
   "rerun": {
    "peep": "bun peep.js --file benchmark/pages/brindle-kettle.html \"How much does the Brindle K2 kettle weigh?\"",
    "defuddle": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/brindle-kettle.html --markdown",
    "both": "bun benchmark/run.js kettle-weight"
   }
  },
  {
   "id": "keynote-2027",
   "label": "Fact for another year only",
   "kind": "absent",
   "lang": "en",
   "question": "Who gives the opening keynote at Quillmeet 2027?",
   "page": {
    "path": "benchmark/pages/quillmeet.html",
    "title": "Quillmeet: the meeting for people who make letters",
    "bytes": 1289,
    "sha256": "262a6a37b61b9d5afd81c52f765a7dd34c4d31594e544a56cfe62bdfac52fc8f"
   },
   "absent": true,
   "expected": [],
   "note": "The page names the keynote of 2026 and says that the programme for 2027 is still to come.",
   "invalid": null,
   "peep": {
    "command": "bun peep.js --file benchmark/pages/quillmeet.html \"Who gives the opening keynote at Quillmeet 2027?\"",
    "exit": 1,
    "stdout": "NOT FOUND on \"Quillmeet: the meeting for people who make letters\". What fits the words is said of “Looking back: Quillmeet 2026” and “Tickets for 2027”, not of “Quillmeet 2027”. No passage matches the question.\nSections: Quillmeet · Quillmeet 2027\n[nearest, for you to check, not taken as an answer: --section 1614k:4 (Quillmeet 2027), in place of the question; or --text (673 characters), --find \"words\"]\n",
    "stderr": "",
    "bytes": 419,
    "evidence": {
     "status": "absent",
     "found": [],
     "missing": [],
     "nameless": []
    },
    "claim": "not found"
   },
   "defuddle": {
    "command": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/quillmeet.html --markdown",
    "exit": 0,
    "stdout": "## Quillmeet\n\nTwo days of talks and workshops for people who draw, cut and print letters.\n\n## Tickets for 2027\n\nTickets go on sale on 1 February 2027. Both days cost 140 euros, one day costs 85 euros. Students pay half.\n\n## Looking back: Quillmeet 2026\n\nThe opening keynote in 2026 was given by Sunniva Drake, on the letters that sailors cut into whale teeth. Benedek Torma closed the second day with a talk on road signs.\n\nAll talks of 2026 were filmed. The films are free to watch.\n",
    "stderr": "",
    "bytes": 484,
    "evidence": {
     "status": "absent",
     "found": [],
     "missing": [],
     "nameless": []
    },
    "claim": "none"
   },
   "smaller": null,
   "rerun": {
    "peep": "bun peep.js --file benchmark/pages/quillmeet.html \"Who gives the opening keynote at Quillmeet 2027?\"",
    "defuddle": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/quillmeet.html --markdown",
    "both": "bun benchmark/run.js keynote-2027"
   }
  },
  {
   "id": "walks-dogs",
   "label": "Two conditions over many sections",
   "kind": "collect",
   "lang": "en",
   "question": "Which walks from Glen Harrach are shorter than 8 km and allow dogs?",
   "page": {
    "path": "benchmark/pages/corrie-walks.html",
    "title": "Six walks from Glen Harrach",
    "bytes": 2237,
    "sha256": "3e8e89caebad5446a3df13c3e6ccd75a21f92164ff56655a058b4dde2b34c6f5"
   },
   "absent": false,
   "expected": [
    {
     "id": "mill-length",
     "what": "Length of the Mill Loop",
     "words": "Length: 4.5 km"
    },
    {
     "id": "mill-dogs",
     "what": "Dogs on the Mill Loop",
     "words": "Dogs are welcome on a lead"
    },
    {
     "id": "peat-length",
     "what": "Length of the Peat Road",
     "words": "Length: 7.5 km"
    },
    {
     "id": "peat-dogs",
     "what": "Dogs on the Peat Road, not in spring",
     "words": "Dogs are allowed from August to March"
    }
   ],
   "note": "No single passage answers this. Somebody has to compare six sections.",
   "invalid": null,
   "peep": {
    "command": "bun peep.js --file benchmark/pages/corrie-walks.html \"Which walks from Glen Harrach are shorter than 8 km and allow dogs?\"",
    "exit": 3,
    "stdout": "Six walks from Glen Harrach\n# Harrach Falls\nLength: 3 km. Climb: 90 m. Time: one hour.\nShort, and loud after rain. A footbridge crosses right in front of the falls. Dogs are not allowed, because the bridge is an open grating that hurts their paws.\n# The Peat Road\nLength: 7.5 km. Climb: 150 m. Time: two and a half hours.\nThe old way to the peat banks, straight over the moor. Dogs are allowed from August to March. In spring curlews breed on the ground here and dogs must stay at home.\n# Lochan Round\nA long, easy walk on forest tracks to three small lochs. Dogs may run free outside the lambing season. There is a bothy at the second loch, always open.\n# Raven Crag\nLength: 7 km. Climb: 420 m. Time: three hours.\nA steep pull up the back of the crag, with the whole glen below you at the top. No dogs, because ravens and peregrines nest along the edge. The last part is wet after rain.\n[UNCERTAIN: the closest passages, not a sure answer. not in them: 8. nothing answers “Which walks from Glen Harrach are shorter than 8 km”, the page does not mention 8; around it: add --more to this call]\n",
    "stderr": "",
    "bytes": 1097,
    "evidence": {
     "status": "part",
     "found": [
      "peat-length",
      "peat-dogs"
     ],
     "missing": [
      "mill-length",
      "mill-dogs"
     ],
     "nameless": []
    },
    "claim": "unsure"
   },
   "defuddle": {
    "command": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/corrie-walks.html --markdown",
    "exit": 0,
    "stdout": "All of these walks start at the village hall and come back to it. The times are for people who stop to look at things.\n\n## The Mill Loop\n\nLength: 4.5 km. Climb: 60 m. Time: an hour and a half.\n\nFollows the lade to the ruined mill and returns through the birches. Dogs are welcome on a lead. The path is good for pushchairs as far as the mill.\n\n## Raven Crag\n\nLength: 7 km. Climb: 420 m. Time: three hours.\n\nA steep pull up the back of the crag, with the whole glen below you at the top. No dogs, because ravens and peregrines nest along the edge. The last part is wet after rain.\n\n## Lochan Round\n\nLength: 11 km. Climb: 190 m. Time: four hours.\n\nA long, easy walk on forest tracks to three small lochs. Dogs may run free outside the lambing season. There is a bothy at the second loch, always open.\n\n## The Peat Road\n\nLength: 7.5 km. Climb: 150 m. Time: two and a half hours.\n\nThe old way to the peat banks, straight over the moor. Dogs are allowed from August to March. In spring curlews breed on the ground here and dogs must stay at home.\n\n## Harrach Falls\n\nLength: 3 km. Climb: 90 m. Time: one hour.\n\nShort, and loud after rain. A footbridge crosses right in front of the falls. Dogs are not allowed, because the bridge is an open grating that hurts their paws.\n\n## The Shieling Path\n\nLength: 14 km. Climb: 510 m. Time: six hours.\n\nFor a whole day and a good forecast. You pass eleven summer huts, all without roofs. Dogs are welcome, but there is a high stile that you will have to lift them over.\n",
    "stderr": "",
    "bytes": 1503,
    "evidence": {
     "status": "full",
     "found": [
      "mill-length",
      "mill-dogs",
      "peat-length",
      "peat-dogs"
     ],
     "missing": [],
     "nameless": []
    },
    "claim": "none"
   },
   "smaller": null,
   "rerun": {
    "peep": "bun peep.js --file benchmark/pages/corrie-walks.html \"Which walks from Glen Harrach are shorter than 8 km and allow dogs?\"",
    "defuddle": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/corrie-walks.html --markdown",
    "both": "bun benchmark/run.js walks-dogs"
   }
  },
  {
   "id": "bridge-against",
   "label": "All arguments of one side",
   "kind": "collect",
   "lang": "en",
   "question": "What arguments were made against the Withy footbridge?",
   "page": {
    "path": "benchmark/pages/footbridge-minutes.html",
    "title": "Minutes of the open meeting on the Withy footbridge, 8 October 2026",
    "bytes": 2898,
    "sha256": "445fc9078d35b5f47dcaa69d9a7e21ec45c2beec800972359fd6c80b906c2cd8"
   },
   "absent": false,
   "expected": [
    {
     "id": "neighbour",
     "what": "The ramp next to a kitchen, and parked cars",
     "words": "The ramp would end six metres from his kitchen"
    },
    {
     "id": "rowers",
     "what": "The pillar stands where the boats turn",
     "words": "the pillar in the river stands where the boats turn"
    },
    {
     "id": "birds",
     "what": "Building in the breeding season",
     "words": "the building work would begin in the middle of the breeding season"
    },
    {
     "id": "money",
     "what": "The debts of the town",
     "words": "The town still owes 1.2 million euros for the swimming hall"
    }
   ],
   "note": "Four speakers, mixed with those who are in favour.",
   "invalid": null,
   "peep": {
    "command": "bun peep.js --file benchmark/pages/footbridge-minutes.html \"What arguments were made against the Withy footbridge?\"",
    "exit": 3,
    "stdout": "Minutes of the open meeting on the Withy footbridge, 8 October 2026\n# Open meeting on the Withy footbridge > 2. Statements\nMr Castellow spoke for the nature group and was against the plan. Kingfishers breed in the bank on the south side, and the building work would begin in the middle of the breeding season. He proposed to begin in September.\n[the page does not say \"arguments\", at least not in that word]\n[UNCERTAIN: it does not say which “arguments”; around it: --section 1eg1m:11 in place of the question, or add --more]\n",
    "stderr": "",
    "bytes": 530,
    "evidence": {
     "status": "part",
     "found": [
      "birds"
     ],
     "missing": [
      "neighbour",
      "rowers",
      "money"
     ],
     "nameless": []
    },
    "claim": "unsure"
   },
   "defuddle": {
    "command": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/footbridge-minutes.html --markdown",
    "exit": 0,
    "stdout": "## Open meeting on the Withy footbridge\n\n## 1\\. The plan\n\nThe town engineer, Mr Okonjer, showed the plan. A steel footbridge 38 metres long is to cross the Withy between Mill Lane and the sports field. It would cost 640,000 euros, of which the region pays half. Building would take five months from April 2027.\n\nAt present, people who want to reach the sports field on foot walk 1.4 kilometres by the road bridge. The town counted 210 people a day on that way in September.\n\n## 2\\. Statements\n\nMs Farrow, head of the school, was in favour. Three classes walk to the sports field every day and lose half of the lesson on the way.\n\nMr Dunmore, who lives at 4 Mill Lane, was against it. The ramp would end six metres from his kitchen, and the plan has no screen. He also expects cars to be parked in the lane by people who want to use the bridge.\n\nMs Ibarrola spoke for the rowing club. The club isn't against a bridge, but the pillar in the river stands where the boats turn. She asked for a bridge without a pillar.\n\nMr Okonjer answered that a bridge without a pillar is possible and costs 95,000 euros more.\n\nMr Castellow spoke for the nature group and was against the plan. Kingfishers breed in the bank on the south side, and the building work would begin in the middle of the breeding season. He proposed to begin in September.\n\nMs Underhay, who uses a wheelchair, was in favour. She reminded the meeting that the pavement on the road bridge is 80 centimetres wide and that she can't use it at all.\n\nMr Petrossian was against it because of the money. The town still owes 1.2 million euros for the swimming hall. He would rather widen the pavement on the road bridge, and he thinks that could be done for a quarter of the price.\n\nTwo pupils of the ninth class, Lene and Tariq, handed over 312 signatures for the bridge.\n\n## 3\\. Show of hands\n\nThe chair asked for a show of hands, which doesn't bind the council: 43 for the bridge, 19 against, 12 undecided.\n\n## 4\\. What happens next\n\nThe engineer will bring two versions to the council on 12 November, one with a pillar and one without. The nature group will be asked about the date. The minutes will be displayed in the town hall for four weeks.\n",
    "stderr": "",
    "bytes": 2199,
    "evidence": {
     "status": "full",
     "found": [
      "neighbour",
      "rowers",
      "birds",
      "money"
     ],
     "missing": [],
     "nameless": []
    },
    "claim": "none"
   },
   "smaller": null,
   "rerun": {
    "peep": "bun peep.js --file benchmark/pages/footbridge-minutes.html \"What arguments were made against the Withy footbridge?\"",
    "defuddle": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/footbridge-minutes.html --markdown",
    "both": "bun benchmark/run.js bridge-against"
   }
  },
  {
   "id": "boots-back",
   "label": "Question in other words",
   "kind": "paraphrase",
   "lang": "en",
   "question": "Can I get my money back if the boots just don't suit me?",
   "page": {
    "path": "benchmark/pages/boot-returns.html",
    "title": "Help with your order | Cobbold Boots",
    "bytes": 1557,
    "sha256": "06eb426a5bf505187b03f5e8d882dac2f55b01dc83e5ab18f622817afdbb1a57"
   },
   "absent": false,
   "expected": [
    {
     "id": "return",
     "what": "Unworn, within 30 days",
     "words": "Unworn boots can come back within 30 days of delivery"
    },
    {
     "id": "refund",
     "what": "The full price is paid back",
     "words": "We refund the full price"
    },
    {
     "id": "except",
     "what": "Not for boots made to measure or stamped",
     "words": "Boots made to measure and boots with a name stamped into them can't be sent back"
    }
   ],
   "note": "The page never says money back. Under gift cards it says that they can't be exchanged for money.",
   "invalid": null,
   "peep": {
    "command": "bun peep.js --file benchmark/pages/boot-returns.html \"Can I get my money back if the boots just don't suit me?\"",
    "exit": 3,
    "stdout": "Help with your order | Cobbold Boots\n# Sending boots back\nUnworn boots can come back within 30 days of delivery. We refund the full price to the card you paid with, usually within five working days. You pay the postage for the parcel.\nBoots made to measure and boots with a name stamped into them can't be sent back unless something is wrong with them.\n# Payment\nYou can pay by card or bank transfer. With a transfer we begin to pack once the money has arrived.\n# Gift cards\nGift cards are valid for five years. They can't be exchanged for money.\n# Sizes\nOur boots are cut wide. If you are between two sizes, take the smaller one. You can print a sheet to measure your foot.\n[UNCERTAIN: the closest passages, not a sure answer. not in them: suit. it does not mention suit; around it: add --more to this call]\n",
    "stderr": "",
    "bytes": 809,
    "evidence": {
     "status": "full",
     "found": [
      "return",
      "refund",
      "except"
     ],
     "missing": [],
     "nameless": []
    },
    "claim": "unsure"
   },
   "defuddle": {
    "command": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/boot-returns.html --markdown",
    "exit": 0,
    "stdout": "## Delivery\n\nWe send parcels on Tuesdays and Fridays. Delivery inside the country costs 6 euros and takes two days. Abroad it costs 15 euros and takes about a week.\n\n## Sizes\n\nOur boots are cut wide. If you are between two sizes, take the smaller one. You can print a sheet to measure your foot.\n\n## Sending boots back\n\nUnworn boots can come back within 30 days of delivery. We refund the full price to the card you paid with, usually within five working days. You pay the postage for the parcel.\n\nBoots made to measure and boots with a name stamped into them can't be sent back unless something is wrong with them.\n\n## Something is broken\n\nWrite to us with a photo. In the first two years we repair faults for free, and we pay the postage both ways. After that a new sole costs 48 euros.\n\n## Gift cards\n\nGift cards are valid for five years. They can't be exchanged for money.\n\n## Payment\n\nYou can pay by card or bank transfer. With a transfer we begin to pack once the money has arrived.\n",
    "stderr": "",
    "bytes": 989,
    "evidence": {
     "status": "full",
     "found": [
      "return",
      "refund",
      "except"
     ],
     "missing": [],
     "nameless": []
    },
    "claim": "none"
   },
   "smaller": {
    "reader": "peep",
    "bytes": 180
   },
   "rerun": {
    "peep": "bun peep.js --file benchmark/pages/boot-returns.html \"Can I get my money back if the boots just don't suit me?\"",
    "defuddle": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/boot-returns.html --markdown",
    "both": "bun benchmark/run.js boots-back"
   }
  },
  {
   "id": "pool-sunday",
   "label": "Very short page",
   "kind": "short",
   "lang": "en",
   "question": "Is Northgate Pool open on Sundays?",
   "page": {
    "path": "benchmark/pages/northgate-pool.html",
    "title": "Northgate Pool",
    "bytes": 471,
    "sha256": "b989fa00d3f00e45a8139a3594dd04f66b292337b96ff1260c7a1540f454c9b8"
   },
   "absent": false,
   "expected": [
    {
     "id": "sunday",
     "what": "The line about Sunday",
     "words": "Sunday: closed until the new roof is finished"
    }
   ],
   "note": "The whole page is a few lines. There is hardly anything to save.",
   "invalid": null,
   "peep": {
    "command": "bun peep.js --file benchmark/pages/northgate-pool.html \"Is Northgate Pool open on Sundays?\"",
    "exit": 3,
    "stdout": "Northgate Pool\nMonday to Friday: 6:30 to 21:00 Saturday: 8:00 to 18:00 Sunday: closed until the new roof is finished\nLast entry is 45 minutes before we close. Telephone: ask at the desk.\nAn invented pool, made up for a reading benchmark.\n[UNCERTAIN: the closest passages, not a sure answer. not in them: open. it does not mention open; around it: --section 3hkg7:1 in place of the question, or add --more]\n",
    "stderr": "",
    "bytes": 406,
    "evidence": {
     "status": "full",
     "found": [
      "sunday"
     ],
     "missing": [],
     "nameless": []
    },
    "claim": "unsure"
   },
   "defuddle": {
    "command": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/northgate-pool.html --markdown",
    "exit": 0,
    "stdout": "Monday to Friday: 6:30 to 21:00  \nSaturday: 8:00 to 18:00  \nSunday: closed until the new roof is finished\n\nLast entry is 45 minutes before we close. Telephone: ask at the desk.\n\nAn invented pool, made up for a reading benchmark.\n",
    "stderr": "",
    "bytes": 229,
    "evidence": {
     "status": "full",
     "found": [
      "sunday"
     ],
     "missing": [],
     "nameless": []
    },
    "claim": "none"
   },
   "smaller": {
    "reader": "defuddle",
    "bytes": 177
   },
   "rerun": {
    "peep": "bun peep.js --file benchmark/pages/northgate-pool.html \"Is Northgate Pool open on Sundays?\"",
    "defuddle": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/northgate-pool.html --markdown",
    "both": "bun benchmark/run.js pool-sunday"
   }
  },
  {
   "id": "slow-firing",
   "label": "Older claim taken back",
   "kind": "contradiction",
   "lang": "en",
   "question": "Does firing slowly prevent glaze from crawling?",
   "page": {
    "path": "benchmark/pages/glaze-kiln.html",
    "title": "Why did my glaze crawl? Notes from the Emberlane studio",
    "bytes": 3031,
    "sha256": "c4e6b2a3694715bd2e838cbd83a918478576b3b213d6a1202374828264e06404"
   },
   "absent": false,
   "expected": [
    {
     "id": "result",
     "what": "The result of the test",
     "words": "The speed of the firing makes no difference that we can see"
    },
    {
     "id": "older",
     "what": "The older claim is marked as outdated",
     "words": "An older version of these notes said that firing slowly prevents crawling"
    }
   ],
   "note": "An older claim and a reader's comment both say yes. The notes say no.",
   "invalid": null,
   "peep": {
    "command": "bun peep.js --file benchmark/pages/glaze-kiln.html \"Does firing slowly prevent glaze from crawling?\"",
    "exit": 0,
    "stdout": "Why did my glaze crawl? Notes from the Emberlane studio\n# Why did my glaze crawl? > What we no longer believe\nAn older version of these notes said that firing slowly prevents crawling. We tested it in spring 2025 with 48 tiles, half of them fired slowly. Fourteen of the slow ones crawled, and thirteen of the fast ones. The speed of the firing makes no difference that we can see.\n",
    "stderr": "",
    "bytes": 382,
    "evidence": {
     "status": "full",
     "found": [
      "result",
      "older"
     ],
     "missing": [],
     "nameless": []
    },
    "claim": "sure"
   },
   "defuddle": {
    "command": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/glaze-kiln.html --markdown",
    "exit": 0,
    "stdout": "## Why did my glaze crawl?\n\nCrawling is what we call it when the glaze pulls back during the firing and leaves bare clay, often in islands with thick, rounded edges. It looks like water on a greasy plate, and in many cases it is just that.\n\n## The usual reasons\n\n### Dust or grease on the pot\n\nThe most common reason by far. A biscuit-fired pot that stood on a shelf for two weeks has dust on it, and hands leave grease. Wipe every pot with a damp sponge and let it dry for an hour before you glaze it.\n\n### Glaze that is too thick\n\nA thick coat shrinks more while it dries, and it cracks. The cracks open up in the kiln. For our white glaze, three seconds in the bucket are enough. Count aloud.\n\n### Too much clay in the glaze\n\nRaw clay shrinks. If a recipe has more than about 15 percent of it, replace a part with the same clay after a biscuit firing. Our own recipes have been changed already.\n\n### Fired while still damp\n\nSteam lifts the glaze off the pot. A pot that feels cold against your cheek is still damp.\n\n## Can it be saved?\n\nOften. Warm the pot to about 80 degrees, dab fresh glaze on the bare places with a brush, and fire it again 10 to 15 degrees cooler than the first time. It works better with glossy glazes than with matt ones. Don't do it with anything that will hold food unless the bare places have closed completely.\n\n## What we no longer believe\n\nAn older version of these notes said that firing slowly prevents crawling. We tested it in spring 2025 with 48 tiles, half of them fired slowly. Fourteen of the slow ones crawled, and thirteen of the fast ones. The speed of the firing makes no difference that we can see.\n",
    "stderr": "",
    "bytes": 1645,
    "evidence": {
     "status": "full",
     "found": [
      "result",
      "older"
     ],
     "missing": [],
     "nameless": []
    },
    "claim": "none"
   },
   "smaller": {
    "reader": "peep",
    "bytes": 1263
   },
   "rerun": {
    "peep": "bun peep.js --file benchmark/pages/glaze-kiln.html \"Does firing slowly prevent glaze from crawling?\"",
    "defuddle": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/glaze-kiln.html --markdown",
    "both": "bun benchmark/run.js slow-firing"
   }
  },
  {
   "id": "chainsaw-late",
   "label": "Two rules far apart in a handbook",
   "kind": "fee",
   "lang": "en",
   "question": "How much is the late fee for a chainsaw at the Ravelin Street Tool Library?",
   "page": {
    "path": "benchmark/pages/toolshare-handbook.html",
    "title": "Member handbook | Ravelin Street Tool Library",
    "bytes": 9870,
    "sha256": "4669f57c5732a20c14bdbdd29eee0976a185de5f7b684d4279ad733d1f09e6c5"
   },
   "absent": false,
   "expected": [
    {
     "id": "fee",
     "what": "The fee for the red shelf, without a limit",
     "words": "For machines from the red shelf the fee is 5 euros per day and there is no upper limit"
    },
    {
     "id": "shelf",
     "what": "Chainsaws are on the red shelf",
     "words": "At present these are the chainsaws"
    }
   ],
   "note": "The normal fee is 1 euro. That a chainsaw is different follows from two chapters together.",
   "invalid": null,
   "peep": {
    "command": "bun peep.js --file benchmark/pages/toolshare-handbook.html \"How much is the late fee for a chainsaw at the Ravelin Street Tool Library?\"",
    "exit": 0,
    "stdout": "Member handbook | Ravelin Street Tool Library\n# 4. Late returns\nThe fee for a late tool is 1 euro per day and tool. It begins on the day after the loan ends, and days on which we are closed are not counted.\nThe fee stops at 20 euros for each tool. From the third week we also call you, and we do mean call.\nFor machines from the red shelf the fee is 5 euros per day and there is no upper limit, because somebody has usually taken a day off work to use them next.\nThere is no fee if you were ill or if somebody died. Send us a line when you can. We don't ask for a certificate.\nWhile a fee of more than 10 euros is open, you can bring things back but not take new ones.\n# 5. Broken and lost tools\nTools break. If one breaks while you use it in the normal way, tell us what happened and bring all of the pieces. You pay nothing.\n# 10. Where the money goes\nIn 2025 we took 58,400 euros. About half came from memberships, a quarter from the city, and the rest from the van, courses, late fees and gifts. The largest expenses were the salary of the coordinator with 24,000 euros and the rent with 13,200 euros.\nLate fees came to 1,130 euros. We would be glad to earn nothing with them.\n",
    "stderr": "",
    "bytes": 1181,
    "evidence": {
     "status": "part",
     "found": [
      "fee"
     ],
     "missing": [
      "shelf"
     ],
     "nameless": []
    },
    "claim": "sure"
   },
   "defuddle": {
    "command": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/toolshare-handbook.html --markdown",
    "exit": 0,
    "stdout": "## Member handbook\n\n## 1\\. Who we are\n\nWe are an association with about 900 members, one paid coordinator and some forty volunteers. In 2017 three neighbours noticed that they each owned the same hammer drill and had used it, all together, for less than an hour that year. They put the three drills on a shelf in a garage and hung a list next to them. The garage became a shop, and the shop has a cellar now.\n\nThe library owns around 2,300 tools. Most were given to us. We buy a tool when at least ten members have asked for it, or when an old one can't be repaired any more.\n\nThe desk is open on Tuesday and Thursday from 16:00 to 20:00 and on Saturday from 9:00 to 13:00. We are closed between Christmas and the first Saturday of January.\n\n## 2\\. Joining\n\nAnybody who is 18 or older and lives in the city can join. Bring a document that shows your address. Members under 18 can use the workshop together with a parent, but can't borrow.\n\nMembership costs 36 euros a year, or 18 euros for students, pensioners and people without work. We don't ask for proof. If 18 euros is too much, talk to the coordinator, and we will find a way that nobody else has to know about.\n\nYour year begins on the day you join. We send a letter four weeks before it ends. Membership doesn't renew itself: if you don't pay, it stops, and that is that.\n\nA company can join for 120 euros a year. Up to three people can borrow in its name, and one of them has to sign for all.\n\n## 3\\. Borrowing\n\nYou can have up to five things at home at the same time. A set, such as a box of drill bits, counts as one thing. Ladders longer than four metres count as two, since they block the corridor both here and at your place.\n\nA loan lasts one week. You can extend it twice, by a week each time, in your account or by telephone, as long as nobody is waiting for the tool. Garden tools can't be extended in April and May, when everybody wants the same three rotary tillers.\n\nReserve a tool up to two months ahead. We keep it at the desk until the end of the day on which you wanted to fetch it. After that it goes to the next person.\n\nLook at a tool before you take it home, and tell us if something is wrong with it. We note it on the card. What isn't on the card is taken to have happened at your place. That is a hard rule, and we have not found a better one.\n\nYou may lend a tool to somebody who helps you with the same job. You may not pass it on for a job of their own, and you may not charge money for it.\n\n## 4\\. Late returns\n\nThe fee for a late tool is 1 euro per day and tool. It begins on the day after the loan ends, and days on which we are closed are not counted.\n\nThe fee stops at 20 euros for each tool. From the third week we also call you, and we do mean call.\n\nFor machines from the red shelf the fee is 5 euros per day and there is no upper limit, because somebody has usually taken a day off work to use them next.\n\nThere is no fee if you were ill or if somebody died. Send us a line when you can. We don't ask for a certificate.\n\nWhile a fee of more than 10 euros is open, you can bring things back but not take new ones.\n\n## 5\\. Broken and lost tools\n\nTools break. If one breaks while you use it in the normal way, tell us what happened and bring all of the pieces. You pay nothing.\n\nIf it broke because it was used for something it isn't made for, you pay for the repair, up to 80 euros. The repair group decides which of the two it was. It meets on the first Monday of the month and would like to hear your side of the story.\n\nIf a tool is lost or stolen, you pay what a used one of the same kind costs. For a theft we need the number of the police report. If you find the tool again within a year, you get the money back.\n\nPlease don't repair tools yourself, however well you mean it. In 2022 a member glued the guard of a circular saw shut.\n\nBlades, sandpaper, drill bits up to 6 millimetres and other things that wear out are yours to use up. We ask for 2 euros in the tin for each sheet or blade, and we trust you.\n\n## 6\\. Dangerous tools\n\nThe tools on the red shelf can hurt you badly. At present these are the chainsaws, the angle grinders, the table saw, the nail guns, the floor sander and the wood chipper.\n\nTo borrow from the red shelf you need the red card. You get it after a safety evening, which takes three hours and is free. The card is valid for three years, and then you come again.\n\nFor a chainsaw the red card isn't enough. You also need the certificate of a two-day chainsaw course, from us or from somebody else. We take a copy.\n\nSafety shoes, ear protection and face shields are lent out free of charge and don't count towards your five things. We don't hand out a chainsaw without them, whatever you say you have at home.\n\nNever use tools from the red shelf alone. Somebody has to be close enough to hear you.\n\n## 7\\. The van\n\nThe library has an electric van with a load space of six cubic metres. Members who have held a driving licence for at least two years can borrow it.\n\nThe van costs 9 euros an hour or 45 euros a day. The first 60 kilometres are included, and every further kilometre costs 25 cents. Charging is included if you use the card in the glove box.\n\nThe van is insured. If you have an accident that is your fault, you pay the first 350 euros of the damage.\n\nBring it back empty, swept and plugged in. If it isn't plugged in, the next person can't drive, so we ask for 15 euros.\n\n## 8\\. The workshop\n\nThe workshop is in the cellar. It has four benches, a drill press, a band saw and an extraction fan that sounds like an aeroplane. It is open whenever the desk is open, and on Wednesday evenings for women and girls.\n\nAn hour at a bench costs 2 euros. Members with the red card can book it on days when the desk is closed and get a key for that. The key stays with you. Anybody who passes it on loses it for good.\n\nNo varnishing, spraying or welding in the cellar. There is one door and no window.\n\nClean up before you leave. Sawdust from oak and beech goes into the bin with the blue lid, since it is bad for the lungs, everything else goes into the sack.\n\n## 9\\. Courses\n\nThere are about thirty courses a year, from sharpening knives to laying tiles. The programme is published in January and in August. Members pay the price of the material, others pay 25 euros on top.\n\nIf you can't come, tell us three days ahead and you get your money back. After that you get it back only if somebody takes your place.\n\nIf you know how to do something, teach it. We pay teachers 30 euros an hour, and most of them put it into the tin.\n\n## 10\\. Where the money goes\n\nIn 2025 we took 58,400 euros. About half came from memberships, a quarter from the city, and the rest from the van, courses, late fees and gifts. The largest expenses were the salary of the coordinator with 24,000 euros and the rent with 13,200 euros.\n\nLate fees came to 1,130 euros. We would be glad to earn nothing with them.\n\nThe complete accounts hang in the corridor, next to the photograph of the three drills.\n\n## 11\\. Having a say\n\nThe members meet once a year, in March. Everybody who has been a member for three months has one vote, companies too. A change to the handbook needs two thirds of the votes.\n\nThe board has five people and is elected for two years. Between the meetings it can decide on expenses of up to 3,000 euros by itself.\n\nIf you are angry with us, write to the board and not to the volunteers at the desk. They give us their free evenings. You will get an answer within three weeks.\n\n## 12\\. Leaving\n\nYou can leave at any time by telling us. We don't pay back the rest of the year, but you can give it to somebody who isn't a member yet. Bring back your tools and the key.\n\nWe delete your data six months after you leave. The list of the tools that you borrowed is deleted at the end of every year in any case, because it is nobody's business.\n",
    "stderr": "",
    "bytes": 7859,
    "evidence": {
     "status": "full",
     "found": [
      "fee",
      "shelf"
     ],
     "missing": [],
     "nameless": []
    },
    "claim": "none"
   },
   "smaller": null,
   "rerun": {
    "peep": "bun peep.js --file benchmark/pages/toolshare-handbook.html \"How much is the late fee for a chainsaw at the Ravelin Street Tool Library?\"",
    "defuddle": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/toolshare-handbook.html --markdown",
    "both": "bun benchmark/run.js chainsaw-late"
   }
  },
  {
   "id": "tool-deposit",
   "label": "Absent from a long page",
   "kind": "absent",
   "lang": "en",
   "question": "What deposit do I pay when I borrow a tool from the Ravelin Street Tool Library?",
   "page": {
    "path": "benchmark/pages/toolshare-handbook.html",
    "title": "Member handbook | Ravelin Street Tool Library",
    "bytes": 9870,
    "sha256": "4669f57c5732a20c14bdbdd29eee0976a185de5f7b684d4279ad733d1f09e6c5"
   },
   "absent": true,
   "expected": [],
   "note": "The handbook has a dozen prices and fees and never speaks of a deposit.",
   "invalid": null,
   "peep": {
    "command": "bun peep.js --file benchmark/pages/toolshare-handbook.html \"What deposit do I pay when I borrow a tool from the Ravelin Street Tool Library?\"",
    "exit": 3,
    "stdout": "Member handbook | Ravelin Street Tool Library\n# Member handbook > 5. Broken and lost tools\nTools break. If one breaks while you use it in the normal way, tell us what happened and bring all of the pieces. You pay nothing.\n…\nIf a tool is lost or stolen, you pay what a used one of the same kind costs. For a theft we need the number of the police report. If you find the tool again within a year, you get the money back.\n# Member handbook > 1. Who we are\nThe library owns around 2,300 tools. Most were given to us. We buy a tool when at least ten members have asked for it, or when an old one can't be repaired any more.\n# Member handbook > 12. Leaving\nWe delete your data six months after you leave. The list of the tools that you borrowed is deleted at the end of every year in any case, because it is nobody's business.\n# Member handbook > 7. The van\nThe library has an electric van with a load space of six cubic metres. Members who have held a driving licence for at least two years can borrow it.\n# Member handbook > 6. Dangerous tools\nThe tools on the red shelf can hurt you badly. At present these are the chainsaws, the angle grinders, the table saw, the nail guns, the floor sander and the wood chipper.\nTo borrow from the red shelf you need the red card. You get it after a safety evening, which takes three hours and is free. The card is valid for three years, and then you come again.\nRavelin Street Tool Library\n# Member handbook > 4. Late returns\nThe fee for a late tool is 1 euro per day and tool. It begins on the day after the loan ends, and days on which we are closed are not counted.\n# Member handbook > 9. Courses\nIf you can't come, tell us three days ahead and you get your money back. After that you get it back only if somebody takes your place.\n# Member handbook > 4. Late returns\nWhile a fee of more than 10 euros is open, you can bring things back but not take new ones.\n# Member handbook > 5. Broken and lost tools\nIf it broke because it was used for something it isn't made for, you pay for the repair, up to 80 euros. The repair group decides which of the two it was. It meets on the first Monday of the month and would like to hear your side of the story.\n[UNCERTAIN: the closest passages, not a sure answer. not in them: deposit. the page tells this of others by name, and not of “deposit”, it does not mention deposit, it has borrow, but not in the statement that would answer; around it: add --more to this call]\n",
    "stderr": "",
    "bytes": 2453,
    "evidence": {
     "status": "absent",
     "found": [],
     "missing": [],
     "nameless": []
    },
    "claim": "unsure"
   },
   "defuddle": {
    "command": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/toolshare-handbook.html --markdown",
    "exit": 0,
    "stdout": "## Member handbook\n\n## 1\\. Who we are\n\nWe are an association with about 900 members, one paid coordinator and some forty volunteers. In 2017 three neighbours noticed that they each owned the same hammer drill and had used it, all together, for less than an hour that year. They put the three drills on a shelf in a garage and hung a list next to them. The garage became a shop, and the shop has a cellar now.\n\nThe library owns around 2,300 tools. Most were given to us. We buy a tool when at least ten members have asked for it, or when an old one can't be repaired any more.\n\nThe desk is open on Tuesday and Thursday from 16:00 to 20:00 and on Saturday from 9:00 to 13:00. We are closed between Christmas and the first Saturday of January.\n\n## 2\\. Joining\n\nAnybody who is 18 or older and lives in the city can join. Bring a document that shows your address. Members under 18 can use the workshop together with a parent, but can't borrow.\n\nMembership costs 36 euros a year, or 18 euros for students, pensioners and people without work. We don't ask for proof. If 18 euros is too much, talk to the coordinator, and we will find a way that nobody else has to know about.\n\nYour year begins on the day you join. We send a letter four weeks before it ends. Membership doesn't renew itself: if you don't pay, it stops, and that is that.\n\nA company can join for 120 euros a year. Up to three people can borrow in its name, and one of them has to sign for all.\n\n## 3\\. Borrowing\n\nYou can have up to five things at home at the same time. A set, such as a box of drill bits, counts as one thing. Ladders longer than four metres count as two, since they block the corridor both here and at your place.\n\nA loan lasts one week. You can extend it twice, by a week each time, in your account or by telephone, as long as nobody is waiting for the tool. Garden tools can't be extended in April and May, when everybody wants the same three rotary tillers.\n\nReserve a tool up to two months ahead. We keep it at the desk until the end of the day on which you wanted to fetch it. After that it goes to the next person.\n\nLook at a tool before you take it home, and tell us if something is wrong with it. We note it on the card. What isn't on the card is taken to have happened at your place. That is a hard rule, and we have not found a better one.\n\nYou may lend a tool to somebody who helps you with the same job. You may not pass it on for a job of their own, and you may not charge money for it.\n\n## 4\\. Late returns\n\nThe fee for a late tool is 1 euro per day and tool. It begins on the day after the loan ends, and days on which we are closed are not counted.\n\nThe fee stops at 20 euros for each tool. From the third week we also call you, and we do mean call.\n\nFor machines from the red shelf the fee is 5 euros per day and there is no upper limit, because somebody has usually taken a day off work to use them next.\n\nThere is no fee if you were ill or if somebody died. Send us a line when you can. We don't ask for a certificate.\n\nWhile a fee of more than 10 euros is open, you can bring things back but not take new ones.\n\n## 5\\. Broken and lost tools\n\nTools break. If one breaks while you use it in the normal way, tell us what happened and bring all of the pieces. You pay nothing.\n\nIf it broke because it was used for something it isn't made for, you pay for the repair, up to 80 euros. The repair group decides which of the two it was. It meets on the first Monday of the month and would like to hear your side of the story.\n\nIf a tool is lost or stolen, you pay what a used one of the same kind costs. For a theft we need the number of the police report. If you find the tool again within a year, you get the money back.\n\nPlease don't repair tools yourself, however well you mean it. In 2022 a member glued the guard of a circular saw shut.\n\nBlades, sandpaper, drill bits up to 6 millimetres and other things that wear out are yours to use up. We ask for 2 euros in the tin for each sheet or blade, and we trust you.\n\n## 6\\. Dangerous tools\n\nThe tools on the red shelf can hurt you badly. At present these are the chainsaws, the angle grinders, the table saw, the nail guns, the floor sander and the wood chipper.\n\nTo borrow from the red shelf you need the red card. You get it after a safety evening, which takes three hours and is free. The card is valid for three years, and then you come again.\n\nFor a chainsaw the red card isn't enough. You also need the certificate of a two-day chainsaw course, from us or from somebody else. We take a copy.\n\nSafety shoes, ear protection and face shields are lent out free of charge and don't count towards your five things. We don't hand out a chainsaw without them, whatever you say you have at home.\n\nNever use tools from the red shelf alone. Somebody has to be close enough to hear you.\n\n## 7\\. The van\n\nThe library has an electric van with a load space of six cubic metres. Members who have held a driving licence for at least two years can borrow it.\n\nThe van costs 9 euros an hour or 45 euros a day. The first 60 kilometres are included, and every further kilometre costs 25 cents. Charging is included if you use the card in the glove box.\n\nThe van is insured. If you have an accident that is your fault, you pay the first 350 euros of the damage.\n\nBring it back empty, swept and plugged in. If it isn't plugged in, the next person can't drive, so we ask for 15 euros.\n\n## 8\\. The workshop\n\nThe workshop is in the cellar. It has four benches, a drill press, a band saw and an extraction fan that sounds like an aeroplane. It is open whenever the desk is open, and on Wednesday evenings for women and girls.\n\nAn hour at a bench costs 2 euros. Members with the red card can book it on days when the desk is closed and get a key for that. The key stays with you. Anybody who passes it on loses it for good.\n\nNo varnishing, spraying or welding in the cellar. There is one door and no window.\n\nClean up before you leave. Sawdust from oak and beech goes into the bin with the blue lid, since it is bad for the lungs, everything else goes into the sack.\n\n## 9\\. Courses\n\nThere are about thirty courses a year, from sharpening knives to laying tiles. The programme is published in January and in August. Members pay the price of the material, others pay 25 euros on top.\n\nIf you can't come, tell us three days ahead and you get your money back. After that you get it back only if somebody takes your place.\n\nIf you know how to do something, teach it. We pay teachers 30 euros an hour, and most of them put it into the tin.\n\n## 10\\. Where the money goes\n\nIn 2025 we took 58,400 euros. About half came from memberships, a quarter from the city, and the rest from the van, courses, late fees and gifts. The largest expenses were the salary of the coordinator with 24,000 euros and the rent with 13,200 euros.\n\nLate fees came to 1,130 euros. We would be glad to earn nothing with them.\n\nThe complete accounts hang in the corridor, next to the photograph of the three drills.\n\n## 11\\. Having a say\n\nThe members meet once a year, in March. Everybody who has been a member for three months has one vote, companies too. A change to the handbook needs two thirds of the votes.\n\nThe board has five people and is elected for two years. Between the meetings it can decide on expenses of up to 3,000 euros by itself.\n\nIf you are angry with us, write to the board and not to the volunteers at the desk. They give us their free evenings. You will get an answer within three weeks.\n\n## 12\\. Leaving\n\nYou can leave at any time by telling us. We don't pay back the rest of the year, but you can give it to somebody who isn't a member yet. Bring back your tools and the key.\n\nWe delete your data six months after you leave. The list of the tools that you borrowed is deleted at the end of every year in any case, because it is nobody's business.\n",
    "stderr": "",
    "bytes": 7859,
    "evidence": {
     "status": "absent",
     "found": [],
     "missing": [],
     "nameless": []
    },
    "claim": "none"
   },
   "smaller": null,
   "rerun": {
    "peep": "bun peep.js --file benchmark/pages/toolshare-handbook.html \"What deposit do I pay when I borrow a tool from the Ravelin Street Tool Library?\"",
    "defuddle": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/toolshare-handbook.html --markdown",
    "both": "bun benchmark/run.js tool-deposit"
   }
  },
  {
   "id": "response-timeout",
   "label": "One setting among fifty",
   "kind": "table",
   "lang": "en",
   "question": "What is the default response timeout in Gatewren, and what do clients get when it runs out?",
   "page": {
    "path": "benchmark/pages/gatewren-settings.html",
    "title": "All settings | Gatewren documentation",
    "bytes": 9704,
    "sha256": "af66b45fe1615393384cf9507d50e69c8c428f6786ab8707af51df79959c73d7"
   },
   "absent": false,
   "expected": [
    {
     "id": "row",
     "what": "The row of this setting",
     "words": "timeout.response … 60s … Clients get a 504 when it runs out"
    },
    {
     "id": "columns",
     "what": "The column names, or the name next to the number",
     "words": "Setting … Default … Meaning",
     "or": [
      "Default: 60s",
      "Default 60s"
     ]
    }
   ],
   "note": "Three settings have the same default, and the list of changes names an older one.",
   "invalid": null,
   "peep": {
    "command": "bun peep.js --file benchmark/pages/gatewren-settings.html \"What is the default response timeout in Gatewren, and what do clients get when it runs out?\"",
    "exit": 0,
    "stdout": "All settings | Gatewren documentation\n# Timeouts\nSetting | Default | Meaning\ntimeout.response | 60s | Time until an upstream server sends its first byte. Clients get a 504 when it runs out.\ntimeout.read | 60s | Longest pause between two pieces of a response.\n# What changed in 2.4\n- The default of timeout.response went from 30s to 60s.\n- limit.body was called max_body. The old name still works and prints a warning.\n- New: log.hide_address and cache.ignore_query.\n",
    "stderr": "",
    "bytes": 466,
    "evidence": {
     "status": "full",
     "found": [
      "row",
      "columns"
     ],
     "missing": [],
     "nameless": []
    },
    "claim": "sure"
   },
   "defuddle": {
    "command": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/gatewren-settings.html --markdown",
    "exit": 0,
    "stdout": "## All settings\n\nGatewren is a small proxy that stands in front of your services. It reads `gatewren.toml` at the start and again when it gets the signal HUP. A setting that isn't in the file has the default from this page. Durations are written as `500ms`, `30s` or `5m`, sizes as `64k` or `10m`.\n\nSettings marked with \"restart\" aren't picked up by HUP.\n\n## General\n\n| Setting | Default | Meaning |\n| --- | --- | --- |\n| `workers` | one per core | Number of worker processes. Restart. |\n| `user` | nobody | The user that workers run as. Restart. |\n| `pid_file` | not set | Where to write the number of the main process. |\n| `include` | not set | More files to read, as a pattern. Later files win. |\n| `drain` | 30s | How long old workers may finish their requests after HUP. |\n\n## Listening\n\n| Setting | Default | Meaning |\n| --- | --- | --- |\n| `listen.address` | 0.0.0.0:8080 | Address and port. Can be a list. Restart. |\n| `listen.backlog` | 511 | How many connections may wait to be accepted. |\n| `listen.proxy_header` | false | Expect a line with the real address of the client before each connection. Turn it on only behind a balancer that sends it. |\n| `listen.http2` | true | Offer HTTP/2 on addresses with TLS. |\n| `listen.max_streams` | 128 | Streams at a time on one HTTP/2 connection. |\n\n## Upstreams\n\nAn upstream is a group of servers that answer the same requests. Give each group a name, as in `[upstream.shop]`.\n\n| Setting | Default | Meaning |\n| --- | --- | --- |\n| `upstream.NAME.servers` | required | List of addresses. |\n| `upstream.NAME.balance` | round\\_robin | `round_robin`, `least_busy` or `by_address`. |\n| `upstream.NAME.retries` | 1 | How many other servers to try after a failure. Requests that may change something, such as POST, are never retried. |\n| `upstream.NAME.keep_alive` | 32 | Idle connections kept open to each server. |\n| `upstream.NAME.check_path` | not set | Path that is asked regularly to see if a server is well. |\n| `upstream.NAME.check_every` | 10s | Time between two checks. |\n| `upstream.NAME.fall` | 3 | Failed checks in a row until a server is taken out. |\n| `upstream.NAME.rise` | 2 | Good checks in a row until it is taken in again. |\n\n## Timeouts\n\nAll of these can also be set inside a route, and then they hold for that route only.\n\n| Setting | Default | Meaning |\n| --- | --- | --- |\n| `timeout.client_header` | 10s | Time a client has to send all headers. |\n| `timeout.client_body` | 60s | Longest pause between two pieces of a request body. |\n| `timeout.client_idle` | 75s | How long a connection without a request stays open. |\n| `timeout.connect` | 5s | Time to reach an upstream server. |\n| `timeout.response` | 60s | Time until an upstream server sends its first byte. Clients get a 504 when it runs out. |\n| `timeout.read` | 60s | Longest pause between two pieces of a response. |\n| `timeout.websocket` | 1h | Longest silence on a WebSocket. |\n\nFor long polling or slow reports, raise `timeout.response` on that one route. If you raise it for everything, a hanging server blocks all of your workers.\n\n## Cache\n\n| Setting | Default | Meaning |\n| --- | --- | --- |\n| `cache.enabled` | false | Keep responses that may be kept. |\n| `cache.path` | /var/cache/gatewren | Folder for the cache. Restart. |\n| `cache.size` | 1g | Largest size of the folder. The oldest responses go first. |\n| `cache.max_item` | 10m | Larger responses aren't kept. |\n| `cache.stale` | 0s | How long an old response may be served while no upstream answers. |\n| `cache.ignore_query` | not set | Names of query parameters that make no difference, for example those of mail campaigns. |\n| `cache.key` | host and path | What tells two responses apart. |\n\n## Limits\n\n| Setting | Default | Meaning |\n| --- | --- | --- |\n| `limit.body` | 10m | Largest request body. Clients get a 413 when it is larger. 0 takes the limit away. |\n| `limit.headers` | 32k | Largest size of all request headers together. |\n| `limit.rate` | not set | Requests per second from one address, for example `20/s`. Clients get a 429 above that. |\n| `limit.burst` | twice the rate | How many requests may come at once before the rate counts. |\n| `limit.connections` | 10000 | Open connections in each worker. Restart. |\n| `limit.exempt` | not set | Networks that have no rate limit. |\n\n## Logging\n\n| Setting | Default | Meaning |\n| --- | --- | --- |\n| `log.access` | stdout | Where requests are logged. `off` logs none. |\n| `log.format` | text | `text` or `json`. |\n| `log.level` | info | `error`, `warn`, `info` or `debug`. |\n| `log.sample` | 1.0 | Share of the requests that are logged. Errors are always logged. |\n| `log.hide_address` | false | Cut off the last part of client addresses. |\n| `log.slow` | not set | Mark requests that took longer than this. |\n\n## TLS\n\n| Setting | Default | Meaning |\n| --- | --- | --- |\n| `tls.cert` | not set | File with the certificate and its chain. |\n| `tls.key` | not set | File with the private key. |\n| `tls.min_version` | 1.2 | `1.2` or `1.3`. Older versions can't be turned on. |\n| `tls.tickets` | true | Let clients come back without a full handshake. |\n| `tls.client_ca` | not set | If set, clients need a certificate from this authority. |\n| `tls.watch` | true | Load the certificate again when its file changes. |\n\n## Admin\n\n| Setting | Default | Meaning |\n| --- | --- | --- |\n| `admin.address` | 127.0.0.1:8081 | Address of the admin page. `off` turns it off. |\n| `admin.token` | not set | Word that has to be sent along. Needed for any address other than 127.0.0.1. |\n| `admin.metrics` | true | Serve numbers for monitoring under `/metrics`. |\n\n## What changed in 2.4\n\n- The default of `timeout.response` went from 30s to 60s.\n- `limit.body` was called `max_body`. The old name still works and prints a warning.\n- New: `log.hide_address` and `cache.ignore_query`.\n",
    "stderr": "",
    "bytes": 5818,
    "evidence": {
     "status": "full",
     "found": [
      "row",
      "columns"
     ],
     "missing": [],
     "nameless": []
    },
    "claim": "none"
   },
   "smaller": {
    "reader": "peep",
    "bytes": 5352
   },
   "rerun": {
    "peep": "bun peep.js --file benchmark/pages/gatewren-settings.html \"What is the default response timeout in Gatewren, and what do clients get when it runs out?\"",
    "defuddle": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/gatewren-settings.html --markdown",
    "both": "bun benchmark/run.js response-timeout"
   }
  },
  {
   "id": "second-shop",
   "label": "Reason given in an interview",
   "kind": "article",
   "lang": "en",
   "question": "Why did Ottoline Marsh close her second shop?",
   "page": {
    "path": "benchmark/pages/night-baker.html",
    "title": "\"The oven is the easy part\": a night with Ottoline Marsh | Crumb & Crust",
    "bytes": 5448,
    "sha256": "bd7ab63b148bf557300b82325e761729bf8204b9256e164fe43d41e3c3325df8"
   },
   "absent": false,
   "expected": [
    {
     "id": "reason",
     "what": "Her own reason, in her words",
     "words": "I closed it because I had stopped baking"
    }
   ],
   "note": "She first names the reason that other people believe.",
   "invalid": null,
   "peep": {
    "command": "bun peep.js --file benchmark/pages/night-baker.html \"Why did Ottoline Marsh close her second shop?\"",
    "exit": 0,
    "stdout": "\"The oven is the easy part\": a night with Ottoline Marsh | Crumb & Crust\nOttoline Marsh has baked at the corner of Tanner's Row for twenty-two years. She sells one kind of loaf, two on Fridays, and is sold out by ten. I asked if I could stand in a corner of her bakery for one night. She said yes, if I carried flour.\n# Two in the morning\nQuist: You had a second shop once.\n…\nQuist: Why did you close it?\nMarsh: People think it was the rent. The shop paid its rent every month. I closed it because I had stopped baking. I drove from one shop to the other and talked about shifts. One night I noticed that I had not touched dough for nine days. I gave notice in the same week.\n",
    "stderr": "",
    "bytes": 678,
    "evidence": {
     "status": "full",
     "found": [
      "reason"
     ],
     "missing": [],
     "nameless": []
    },
    "claim": "sure"
   },
   "defuddle": {
    "command": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/night-baker.html --markdown",
    "exit": 0,
    "stdout": "Ottoline Marsh has baked at the corner of Tanner's Row for twenty-two years. She sells one kind of loaf, two on Fridays, and is sold out by ten. I asked if I could stand in a corner of her bakery for one night. She said yes, if I carried flour.\n\n## Ten in the evening\n\n**Quist:** Most people are going to bed now.\n\n**Marsh:** Most people like bread in the morning. Somebody has to be on the wrong side of that. I sleep from noon to seven, in a room with no window. My sister says that I live like a mushroom.\n\n**Quist:** What are you doing first?\n\n**Marsh:** I smell the leaven. If it smells of apples, it is ready. If it smells of nail varnish, it has been hungry for too long, and I have to feed it and wait, and then everybody gets their bread an hour later. That happens three or four times a year. I put a sign in the window.\n\n## Midnight\n\n**Quist:** You weigh the water, but you touch the flour.\n\n**Marsh:** The water is the same every night. The flour isn't. It is drier in February than it is in September, and each sack is a little different. I hold back a tenth of the water and look at the dough. Then I know if it gets the rest.\n\n**Quist:** Is that written down anywhere?\n\n**Marsh:** For the apprentices, yes. A thousand grams of flour, seven hundred and twenty of water, two hundred of leaven, twenty-one of salt. They think that this is the recipe. It is the shopping list.\n\n## Two in the morning\n\n**Quist:** You had a second shop once.\n\n**Marsh:** For fourteen months. In 2014, by the station. Everybody told me to do it. The bank told me to do it, and when a bank is that friendly you should go home and lie down.\n\n**Quist:** Why did you close it?\n\n**Marsh:** People think it was the rent. The shop paid its rent every month. I closed it because I had stopped baking. I drove from one shop to the other and talked about shifts. One night I noticed that I had not touched dough for nine days. I gave notice in the same week.\n\n**Quist:** Did you lose money?\n\n**Marsh:** Some. Less than I would have lost if I had gone on being unhappy at that scale.\n\n## Four in the morning\n\nThe oven is from 1958 and has the size of a small bedroom. It was a coal oven and has burned wood pellets since 2019. She opens it, throws in a handful of flour, and counts. The flour goes brown at seven. She shakes her head and closes the door again.\n\n**Marsh:** Too hot. It has to be ten. Now we wait a bit, and you can tell me why you don't have a proper job.\n\n**Quist:** What is the hardest thing, then, if the oven is the easy part?\n\n**Marsh:** The shaping. You have got four seconds for a loaf. You want the skin tight and the inside left alone. You can't explain it. I tell them: as if you were putting a blanket over somebody who is asleep.\n\n## Six in the morning\n\n**Quist:** There are eleven people outside.\n\n**Marsh:** The first one is Mr Abelard. He doesn't even like bread. He likes being first.\n\n**Quist:** Your loaf costs 6 euros 80. The supermarket sells one for 1.90.\n\n**Marsh:** And I have nothing against it. If you have four children, buy that one, and don't let anybody make you feel bad about it. Mine has three wages in it, and flour from a farmer who gets a price he can live on. I am not going to apologise for the price, and I am not going to say that it makes you healthier. It tastes good and it is still fresh on Thursday.\n\n**Quist:** What happens to what is left over?\n\n**Marsh:** Nothing is left over. I bake 340 loaves. I could sell 500. Then I would have to buy a second oven, and we have talked about that.\n\n## Ten in the morning\n\nThe shelves are empty. She turns the sign round and sweeps the floor herself. The two apprentices have gone home. One of them, Isolde, will open her own bakery in the north next year.\n\n**Quist:** Does that worry you?\n\n**Marsh:** It is the only thing I am proud of. Bread is gone the next day. She is the ninth.\n\n**Quist:** And when will you stop?\n\n**Marsh:** When I can't lift the sacks. They used to weigh fifty kilos, now they weigh twenty-five, so the world is doing its best to keep me here.\n",
    "stderr": "",
    "bytes": 4049,
    "evidence": {
     "status": "full",
     "found": [
      "reason"
     ],
     "missing": [],
     "nameless": []
    },
    "claim": "none"
   },
   "smaller": {
    "reader": "peep",
    "bytes": 3371
   },
   "rerun": {
    "peep": "bun peep.js --file benchmark/pages/night-baker.html \"Why did Ottoline Marsh close her second shop?\"",
    "defuddle": "../peep-benchmark-tools/node_modules/.bin/defuddle parse benchmark/pages/night-baker.html --markdown",
    "both": "bun benchmark/run.js second-shop"
   }
  }
 ]
};
