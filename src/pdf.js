// the pages of a PDF that hold a picture and not one word of text: scans. pdftotext passes over them without a sound, so whoever
// reads the rest has to be told. a page with nothing on it at all is just a blank page. pdfimages comes in the same package
export async function scansOf(bytes, text, signal) {
  const pages = text.split('\f'); if (pages.length > 1 && !pages.at(-1).trim()) pages.pop(); const bare = pages.map((t, i) => /\p{L}/u.test(t) ? 0 : i + 1).filter(Boolean); if (!bare.length || bare.length === pages.length || !Bun.which('pdfimages')) return [];
  try { const p = Bun.spawn(['pdfimages', '-list', '-'], { stdin: bytes, stdout: 'pipe', stderr: 'ignore', signal, killSignal: 'SIGKILL' }), list = await new Response(p.stdout).text(); await p.exited; const big = new Set([...list.matchAll(/^\s*(\d+)\s+\d+\s+(?:image|stencil)\s+(\d+)\s+(\d+)/gm)].filter(m => m[2] * m[3] > 4e4).map(m => +m[1])); return bare.filter(n => big.has(n)); } catch { return []; }
}
