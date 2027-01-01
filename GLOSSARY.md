# Peep

A reader can show the right price and an agent can still quote the wrong one. We give those two results different names.

## Language

### What we tested

**Study.** An investigation built around a question, such as “Does giving agents Peep save them a second read?” It can include several **comparisons**.

_Avoid_ switching between “study”, “experiment” and “trial” for the same work.

**Comparison.** Two or more things judged by the same rule. For example, we can compare how often two versions include a price in their **reader replies**.

**Benchmark.** A set of pages, questions and scoring rules we can reuse. Several **studies** can use the same **benchmark**.

**Run.** One time through a **comparison**. Repeating it on the same inputs to verify the result gives us a second **run** of the same **study**.

**Page replay.** Running a reader on a saved copy of a page. This lets two versions see exactly the same content.

**Session replay.** A record of a past **session** showing the agent’s calls and answers. Reading it adds no new choices to the results.

**Test.** A check that a particular behavior matches an expectation. For example, a **test** can catch a missing price label on a known page.

### Whose result it is

**Reader call.** One request to a reader. An agent can ask for two views of a page in the same step and make two **reader calls**.

**Reader reply.** What a reader returns from one **reader call**. A complete **reader reply** includes every fact and condition the question requires.

**Agent answer.** What the agent tells the user after working on a **task**. An agent can recover from an incomplete **reader reply** by looking again.

**Task.** One question for one agent to answer, however many calls it takes.

**Session.** One conversation with an agent. If it handles several **tasks**, its earlier experience can affect later choices.

**First pick.** The reader an agent chooses first on a **task** when it has a choice. Using the same reader first on a later **task** is a repeat choice.

**Recommendation.** The reader an agent advises someone to adopt. It may differ from the agent’s **first pick** for a particular **task**.

### What the agent asked for

**Web search.** Looking for pages about a topic.

**Page search.** Looking for particular words within one page. A **label** can explain what a match means.

_Avoid_ “search” alone when either meaning fits.

**Label.** The part that tells you what a fact belongs to, such as the column heading “Children” above a price or the name above a comment.

**Main text.** The main content the reader extracted from a page. It can leave out menus, footers and other parts of the page.

**Passages.** Excerpts the reader selects for a question. A passage can quote the price exactly and still leave out the weekend surcharge.
