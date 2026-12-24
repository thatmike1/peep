// the pages of a PDF that hold a picture and not one word of text: scans. pdftotext passes over them without a sound, so whoever
// reads the rest has to be told. a page with nothing on it at all is just a blank page. pdfimages comes in the same package.
// without it nobody can tell the one from the other, and that is said as well: { scans } are pictures for sure, { bare } may be
export async function scansOf(bytes, text, signal) {
  const pages = text.split('\f'); if (pages.length > 1 && !pages.at(-1).trim()) pages.pop(); const bare = pages.map((t, i) => /\p{L}/u.test(t) ? 0 : i + 1).filter(Boolean); if (!bare.length || bare.length === pages.length) return {}; if (!Bun.which('pdfimages')) return { bare };
  try { const p = Bun.spawn(['pdfimages', '-list', '-'], { stdin: bytes, stdout: 'pipe', stderr: 'ignore', signal, killSignal: 'SIGKILL' }), list = await new Response(p.stdout).text(); await p.exited; const big = new Set([...list.matchAll(/^\s*(\d+)\s+\d+\s+(?:image|stencil)\s+(\d+)\s+(\d+)/gm)].filter(m => m[2] * m[3] > 4e4).map(m => +m[1])); if (p.exitCode) return { bare }; const scans = bare.filter(n => big.has(n)); return scans.length ? { scans } : {}; } catch { return { bare }; }
}
