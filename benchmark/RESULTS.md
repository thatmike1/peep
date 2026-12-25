# What both readers returned

This file is written by `bun benchmark/run.js --record`. [How to read it, and what it doesn't show](README.md).

Peep 0.2.0, Defuddle 0.19.13. 20 questions that the pages answer, 3 about facts that they don't have.

| | Peep | Defuddle |
| --- | --- | --- |
| All of the evidence | 10 | 19 |
| Some of it | 5 | 0 |
| None of it | 5 | 1 |
| Bytes in all 23 replies | 17630 | 55700 |
| Bytes in the 9 cases where both had all of it | 5347 | 20288 |

Peep also says how sure it is. With exit 0, which means sure, it had all of the evidence 6 times and did not have all of it 6 times. Defuddle makes no such claim. About the 3 facts that aren't there, Peep was sure 0 times.

Each link leads to the complete reply. The number after it is its size in bytes.

| Case | Question | Peep | Peep says | Defuddle |
| --- | --- | --- | --- | --- |
| [tide-clock](pages/tide-clock.html) | Why was the tide clock in Merrowhaven always eleven minutes late? | [none](outputs/tide-clock/peep.txt), 2759 | sure | [full](outputs/tide-clock/defuddle.txt), 5365 |
| [resume-upload](pages/parcelwing-uploads.html) | How do I resume an interrupted upload with Parcelwing? | [full](outputs/resume-upload/peep.txt), 1186 | sure | [full](outputs/resume-upload/defuddle.txt), 2535 |
| [split-route](pages/routekit-reference.html) | What does split_route return, and what is the default for max_stops? | [full](outputs/split-route/peep.txt), 1319 | sure | [full](outputs/split-route/defuddle.txt), 2497 |
| [sealed-period](pages/ledger-errors.html) | How do I fix error KL-4017: period is sealed? | [none](outputs/sealed-period/peep.txt), 328 | sure | [full](outputs/sealed-period/defuddle.txt), 2115 |
| [pack-variant](pages/tarn-pack.html) | What does the Tarn pack cost in 45 litres and moss, and is it in stock? | [full](outputs/pack-variant/peep.txt), 182 | sure | [full](outputs/pack-variant/defuddle.txt), 1301 |
| [ini-removed](pages/larkspool-changelog.html) | Which version of Larkspool stopped reading INI configuration files? | [none](outputs/ini-removed/peep.txt), 239 | unsure | [full](outputs/ini-removed/defuddle.txt), 1638 |
| [ferry-bicycle](pages/saltmarsh-ferry.html) | What does it cost to take my bicycle on the Saltmarsh ferry, and are there exceptions? | [part](outputs/ferry-bicycle/peep.txt), 409 | sure | [full](outputs/ferry-bicycle/defuddle.txt), 1035 |
| [rope-wet](pages/halden-ropes.html) | What is the breaking load of the 10 mm Halden Classic rope when it is wet? | [full](outputs/rope-wet/peep.txt), 494 | unsure | [full](outputs/rope-wet/defuddle.txt), 1225 |
| [pump-oriel](pages/well-pump-thread.html) | What does oriel_t advise about leaving the pump in the well over winter? | [full](outputs/pump-oriel/peep.txt), 745 | unsure | [none](outputs/pump-oriel/defuddle.txt), 1142 |
| [bonfire-suspended](pages/eastmoor-allotments.html) | Are bonfires allowed at Eastmoor Allotments in January 2027? | [none](outputs/bonfire-suspended/peep.txt), 394 | not found | [full](outputs/bonfire-suspended/defuddle.txt), 1228 |
| [komora-student](pages/havrani-komora.html) | Kolik stojí vstupné na dlouhý okruh pro studenty? | [part](outputs/komora-student/peep.txt), 112 | sure | [full](outputs/komora-student/defuddle.txt), 1128 |
| [aulnes-cancel](pages/auberge-des-aulnes.html) | How late can I cancel a room at the Auberge des Aulnes without paying? | [none](outputs/aulnes-cancel/peep.txt), 389 | unsure | [full](outputs/aulnes-cancel/defuddle.txt), 1022 |
| [kettle-weight](pages/brindle-kettle.html) | How much does the Brindle K2 kettle weigh? | [absent](outputs/kettle-weight/peep.txt), 1040 | unsure | [absent](outputs/kettle-weight/defuddle.txt), 835 |
| [keynote-2027](pages/quillmeet.html) | Who gives the opening keynote at Quillmeet 2027? | [absent](outputs/keynote-2027/peep.txt), 379 | not found | [absent](outputs/keynote-2027/defuddle.txt), 484 |
| [walks-dogs](pages/corrie-walks.html) | Which walks from Glen Harrach are shorter than 8 km and allow dogs? | [part](outputs/walks-dogs/peep.txt), 1247 | unsure | [full](outputs/walks-dogs/defuddle.txt), 1503 |
| [bridge-against](pages/footbridge-minutes.html) | What arguments were made against the Withy footbridge? | [part](outputs/bridge-against/peep.txt), 408 | sure | [full](outputs/bridge-against/defuddle.txt), 2199 |
| [boots-back](pages/boot-returns.html) | Can I get my money back if the boots just don't suit me? | [full](outputs/boots-back/peep.txt), 438 | unsure | [full](outputs/boots-back/defuddle.txt), 989 |
| [pool-sunday](pages/northgate-pool.html) | Is Northgate Pool open on Sundays? | [full](outputs/pool-sunday/peep.txt), 202 | unsure | [full](outputs/pool-sunday/defuddle.txt), 229 |
| [slow-firing](pages/glaze-kiln.html) | Does firing slowly prevent glaze from crawling? | [full](outputs/slow-firing/peep.txt), 382 | sure | [full](outputs/slow-firing/defuddle.txt), 1645 |
| [chainsaw-late](pages/toolshare-handbook.html) | How much is the late fee for a chainsaw at the Ravelin Street Tool Library? | [part](outputs/chainsaw-late/peep.txt), 1181 | sure | [full](outputs/chainsaw-late/defuddle.txt), 7859 |
| [tool-deposit](pages/toolshare-handbook.html) | What deposit do I pay when I borrow a tool from the Ravelin Street Tool Library? | [absent](outputs/tool-deposit/peep.txt), 2653 | unsure | [absent](outputs/tool-deposit/defuddle.txt), 7859 |
| [response-timeout](pages/gatewren-settings.html) | What is the default response timeout in Gatewren, and what do clients get when it runs out? | [full](outputs/response-timeout/peep.txt), 466 | sure | [full](outputs/response-timeout/defuddle.txt), 5818 |
| [second-shop](pages/night-baker.html) | Why did Ottoline Marsh close her second shop? | [full](outputs/second-shop/peep.txt), 678 | sure | [full](outputs/second-shop/defuddle.txt), 4049 |

## What was missing

- **tide-clock**, Peep: The hand was painted over again and again. The weight of the paint made the hand slip.
- **sealed-period**, Peep: The usual way: date the entry in the current month. The command that opens the month again. The command opens all later months as well.
- **ini-removed**, Peep: The entry about the removal, under its version.
- **ferry-bicycle**, Peep: Free with a season card. Double fare at night.
- **pump-oriel**, Defuddle: The first advice, by oriel_t (the words are there, the name is not). The later correction, by oriel_t (the words are there, the name is not).
- **bonfire-suspended**, Peep: The rule that allows them. The notice that suspends the rule. How long the suspension lasts.
- **komora-student**, Peep: Only with a valid student card.
- **aulnes-cancel**, Peep: Seven days before arrival. Thirty days during the festival.
- **walks-dogs**, Peep: Length of the Peat Road.
- **bridge-against**, Peep: The ramp next to a kitchen, and parked cars. The pillar stands where the boats turn. The debts of the town.
- **chainsaw-late**, Peep: Chainsaws are on the red shelf.
