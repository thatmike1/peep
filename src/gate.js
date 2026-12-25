// the only way out. every request of this reader goes through this small proxy on this machine, and it lets a connection pass when it leads
// to the page's own site. it looks the name up itself and connects to the address it checked, so a public name that points into the local
// network is refused, and it stops when a page sends too much. the browser is not let out here at all: it gets a wall, further down
import net from 'net';
import { lookup } from 'dns/promises';
import { within, isPrivate, local } from './site.js';

export const INSIDE = 'leads to a private address on this network, which a public name may not';
export async function gate(home, { bytes = 90e6, resolve = h => lookup(h, { all: true }) } = {}) {
  const g = { refused: new Set(), trouble: '', full: false, spent: 0 }, open = new Set(), free = local(home);
  const names = new Map(), find = h => { if (!names.has(h)) names.set(h, net.isIP(h) ? Promise.resolve([{ address: h }]) : resolve(h)); return names.get(h); };
  const reach = async (host, port) => {
    let at; try { at = await find(host); } catch (e) { throw e.code === 'ENOTFOUND' || e.code === 'DNS_ENOTFOUND' ? 'no such host' : 'the name could not be looked up'; }
    if (!free && at.some(a => isPrivate(a.address))) throw INSIDE;
    let why = 'no connection';
    for (const { address } of [...at].sort((a, b) => net.isIP(a.address) - net.isIP(b.address)).slice(0, 4)) {
      const up = net.connect({ host: address, port }); open.add(up); up.on('close', () => open.delete(up));
      const ok = await new Promise(done => { const t = setTimeout(() => done(false), 3500); up.once('connect', () => { clearTimeout(t); done(true); }); up.once('error', e => { clearTimeout(t); why = /REFUSED/.test(e.code) ? 'connection refused' : why; done(false); }); });
      if (ok) return up; up.destroy();
    }
    throw why;
  };
  const server = net.createServer(down => {
    open.add(down); down.on('close', () => open.delete(down)); down.on('error', () => down.destroy()); let head = Buffer.alloc(0);
    const no = code => { if (!down.destroyed) down.end(`HTTP/1.1 ${code} No\r\nContent-Length: 0\r\nConnection: close\r\n\r\n`); };
    const first = async chunk => {
      head = Buffer.concat([head, chunk]); const end = head.indexOf('\r\n\r\n'); if (end < 0) { if (head.length > 65536) down.destroy(); return; }
      down.off('data', first); down.pause();
      const [line, ...fields] = head.subarray(0, end).toString('latin1').split('\r\n'), [method, target] = line.split(' '), tunnel = method === 'CONNECT'; let to;
      try { to = new URL(tunnel ? 'https://' + target : target); } catch { return no(400); }
      // a tunnel to port 80 is a plain socket
      if (tunnel && /:80$/.test(target)) to = new URL('ws://' + target);
      if (!within(home, to)) { g.refused.add(to.hostname); return no(403); }
      // nothing in this reader sends anything. where the request can be seen, it is held to that once more
      if (!tunnel && method !== 'GET') return no(405);
      let up; try { up = await reach(to.hostname.replace(/^\[|\]$/g, ''), +(to.port || (tunnel && to.protocol !== 'ws:' ? 443 : 80))); } catch (why) { g.trouble ||= String(why); return no(502); }
      up.on('error', () => down.destroy()); up.on('close', () => down.end()); down.on('close', () => up.destroy());
      up.on('data', d => { g.spent += d.length; if (g.spent > bytes) { g.full = true; for (const s of open) s.destroy(); } });
      if (tunnel) down.write('HTTP/1.1 200 OK\r\n\r\n');
      // one request per connection, so that none can follow it unchecked
      else up.write([`${method} ${to.pathname}${to.search} HTTP/1.1`, ...fields.filter(f => !/^(?:proxy-|connection:|keep-alive:)/i.test(f)), 'Connection: close', '', ''].join('\r\n'), 'latin1');
      if (tunnel) { if (head.length > end + 4) up.write(head.subarray(end + 4)); down.pipe(up); } else down.resume(); up.pipe(down);
    };
    down.on('data', first);
  });
  await new Promise((ok, no) => { server.once('error', no); server.listen(0, '127.0.0.1', ok); }); server.unref?.();
  g.address = `http://127.0.0.1:${server.address().port}`; g.close = () => { for (const s of open) s.destroy(); server.close(); };
  return g;
}

// what the browser gets in place of a way out. the reader makes the requests of a page itself and hands in what came, so whatever arrives here
// went past that: a socket, a report the browser makes on its own, a worker of the whole site. it is written down and refused, all of it
export async function wall() {
  const seen = [], open = new Set(), server = net.createServer(s => {
    open.add(s); s.on('close', () => open.delete(s)); s.on('error', () => s.destroy()); let head = '';
    s.on('data', d => { if (head === null) return; head += d.toString('latin1'); const end = head.indexOf('\r\n'); if (end < 0) { if (head.length > 65536) s.destroy(); return; } const [method, target = ''] = head.slice(0, end).split(' '); head = null; if (seen.length < 500) seen.push({ method, target }); s.end('HTTP/1.1 403 No\r\nContent-Length: 0\r\nConnection: close\r\n\r\n'); });
  });
  await new Promise((ok, no) => { server.once('error', no); server.listen(0, '127.0.0.1', ok); }); server.unref?.();
  return { seen, address: `http://127.0.0.1:${server.address().port}`, close() { for (const s of open) s.destroy(); server.close(); } };
}
