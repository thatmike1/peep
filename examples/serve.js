#!/usr/bin/env bun
// serves the pages beside it to this machine alone, so that the examples in the guides can be typed as they stand:
//   bun examples/serve.js [PORT]        ends with Ctrl-C
const PAGES = { '/': 'fees.html', '/fees.html': 'fees.html', '/rules.html': 'rules.html', '/tarn.html': 'tarn.html', '/tarn-statuses.html': 'tarn-statuses.html' };
const site = Bun.serve({ hostname: '127.0.0.1', port: Number(process.argv[2] ?? 8321), fetch(q) { const f = PAGES[new URL(q.url).pathname]; return f ? new Response(Bun.file(`${import.meta.dir}/${f}`), { headers: { 'content-type': 'text/html; charset=utf-8' } }) : new Response('no such page', { status: 404 }); } });
console.log(`http://127.0.0.1:${site.port}/fees.html`);
