// one page read in every way there is: the command line, its --json, the import and the stdio server. what one of them says about
// how far to trust an answer, all of them have to say
import { mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
const ROOT = import.meta.dir + '/..';

export function ways(pages) {
  const home = mkdtempSync(tmpdir() + '/web-reader-wa-'), env = { ...process.env, WEB_READER_HOME: home, WEB_READER_NO_MODEL: '1', WEB_READER_CHROME: '/nowhere' }, type = p => /\.(json|txt|md|pdf)$/.exec(p)?.[1];
  const server = Bun.serve({ port: 0, fetch: q => { const p = new URL(q.url).pathname.slice(1), body = pages[p]; return body === undefined ? new Response('no', { status: 404 }) : new Response(body, { headers: { 'content-type': { json: 'application/json', txt: 'text/plain; charset=utf-8', md: 'text/plain; charset=utf-8', pdf: 'application/pdf' }[type(p)] || 'text/html; charset=utf-8' } }); } });
  const url = p => `http://localhost:${server.port}/${p}`, run = async (args, input) => { const c = Bun.spawn([process.execPath, ...args], { env, stdin: input === undefined ? 'ignore' : new TextEncoder().encode(input), stdout: 'pipe', stderr: 'pipe' }), out = await new Response(c.stdout).text(); return { out, exit: await c.exited }; };
  const flags = o => Object.entries(o).flatMap(([k, v]) => k === 'question' ? [v] : k === 'view' ? ['--' + v] : v === true ? ['--' + k] : ['--' + k, String(v)]);
  const cli = async (p, o, ...more) => run([ROOT + '/read.js', url(p), ...flags(o), ...more]), json = async (p, o) => { const r = await cli(p, o, '--json'); return { ...JSON.parse(r.out), code: r.exit }; };
  const api = async (p, o) => JSON.parse((await run(['-e', `import { read } from ${JSON.stringify(ROOT + '/api.js')}; console.log(JSON.stringify(await read(${JSON.stringify(url(p))}, ${JSON.stringify(o)})))`])).out);
  const mcp = async (p, o) => JSON.parse((await run([ROOT + '/mcp.js', '--allow-local'], JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'read_page', arguments: { url: url(p), ...o } } }) + '\n')).out).result;
  return { cli, json, api, mcp, url, async all(p, o) { const c = await cli(p, o), j = await json(p, o), a = await api(p, o), m = await mcp(p, o); return { text: c.out, exits: [c.exit, j.exit, a.exit, m.structuredContent.exit], json: j, api: a, mcp: m, printed: [c.out, a.text, m.content[0].text] }; }, async end() { server.stop(true); await run([ROOT + '/read.js', '--stop']); rmSync(home, { recursive: true, force: true }); } };
}
