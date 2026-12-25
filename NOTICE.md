# What is inside peep

The standalone program is one file made of peep and these parts. A checkout has the first two, and no Bun.

| Part | Terms | Where it is from |
| --- | --- | --- |
| tldts 7.4.19, with tldts-core | MIT. Copyright 2017 Thomas Parisot, 2018 Rémi Berson. Text below | https://github.com/remusao/tldts |
| Public Suffix List, revision 52b71b3c of 17 October 2026, compiled into tldts | MPL 2.0. Text below. **Its source as used here**: `licenses --suffix-list` prints it | https://publicsuffix.org/list/ |
| Bun, only in the standalone program | MIT. Its license file names further terms for what is linked into it, among them LGPL-2 for JavaScriptCore and WebKit | https://github.com/oven-sh/bun/blob/main/LICENSE.md |

Chrome, Poppler, Tesseract and iconv are not inside. When they are installed, peep starts them as programs of their own.
