# What is inside peep

peep, the web reader for AI agents. Copyright 2026 the peep authors. Licensed under the Apache License 2.0, text below. That license covers the code, tests, guides and examples of peep. It doesn't cover the parts in this table, which keep their own terms.

| Part | Terms | Where it is from |
| --- | --- | --- |
| tldts 7.4.19, with tldts-core | MIT. Copyright 2017 Thomas Parisot, 2018 Rémi Berson. Text below | https://github.com/remusao/tldts |
| Public Suffix List, revision 52b71b3c of 17 October 2026, compiled into tldts | MPL 2.0. Text below. **Its source as used here**: `licenses --suffix-list` prints it | https://publicsuffix.org/list/ |
| Bun 1.5.0, inside only in the standalone program. With the npm package, npm fetches it from its makers | MIT. Its license file, below, lists what is linked into it and under which terms, among them LGPL-2 for JavaScriptCore and WebKit. It names those texts and doesn't hold them | https://github.com/oven-sh/bun/tree/bun-v1.5.0 |

Chrome, Poppler, Tesseract and iconv are not inside. When they are installed, peep starts them as programs of their own.
