# Extraction coverage and page adapters

Working notes of the extraction part of the second run. Status first, then how it is built. Times are Prague, 25 December 2026.

## The door for documents

```js
import { maybeDocument, documentOf } from './documents.js';
maybeDocument(contentType, address, { ocr })   // '' | 'pdf' | 'file': worth loading as a document?
await documentOf(bytes, { signal, most, ocr }) // null | { error, passing? } | { type, body, unread?, pictures?, scans?, bare?, told?, broken? }
```

`made(type)` in `src/office.js` is true for the kinds whose `body` is html made here: docx, epub, xlsx, pptx, odt, ods, odp.

`unread` names parts that hold something and were not read, so a miss is no proof of absence. `told` is a note to print as it is. `passing` says the trouble is on this machine and not in the file.
