// where one site ends. the public suffix list decides which part of a name one owner holds, and anything it does not know,
// a bare name, a number, a made-up ending, counts as exactly that host and port.
import { parse } from './vendor/tldts.js';
import { BlockList, isIP } from 'net';

const read = host => parse(host, { allowPrivateDomains: true });
const nameOf = u => u.hostname.toLowerCase().replace(/\.$/, '');
export const listed = host => { const p = read(host); return !p.isIp && !!(p.isIcann || p.isPrivate); };
export function siteOf(address) {
  const u = new URL(address), host = nameOf(u), p = read(host);
  return listed(host) && p.domain ? p.domain : listed(host) ? host : u.host;
}
const port = u => u.port || (u.protocol === 'https:' ? '443' : '80');
// the same owner, on the web's own ports or the port that was asked for, and never from https down to plain http
export function within(home, to) {
  const a = new URL(home), b = new URL(to); if (!/^(?:https?|wss?):$/.test(b.protocol)) return false; const safe = /s:$/.test(b.protocol);
  if (siteOf(a) !== siteOf(b) || (a.protocol === 'https:' && !safe)) return false;
  const usual = p => p === '80' || p === '443', [x, y] = [port(a), b.port || (safe ? '443' : '80')]; return x === y || (usual(x) && usual(y));
}

const PRIVATE = new BlockList();
for (const [net, bits] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 3]]) PRIVATE.addSubnet(net, bits, 'ipv4');
for (const [net, bits] of [['::', 127], ['100::', 64], ['2001:db8::', 32], ['fc00::', 7], ['fe80::', 9], ['ff00::', 8]]) PRIVATE.addSubnet(net, bits, 'ipv6');
// an address on this machine or its network, also when it is wrapped in an ipv6 one
export function isPrivate(ip) {
  ip = ip.replace(/^\[|\]$|%.*$/g, ''); const kind = isIP(ip); if (!kind) return true; if (kind === 4) return PRIVATE.check(ip, 'ipv4');
  const h = new URL(`http://[${ip}]`).hostname.slice(1, -1), [l, r = ''] = h.split('::'), a = l ? l.split(':') : [], z = r ? r.split(':') : [], w = (h.includes('::') ? [...a, ...Array(8 - a.length - z.length).fill('0'), ...z] : a).map(x => parseInt(x, 16));
  const v4 = (x, y) => [x >> 8, x & 255, y >> 8, y & 255].join('.'), zero = n => w.slice(0, n).every(x => !x);
  if ((zero(5) && w[5] === 0xffff) || (w[0] === 0x64 && w[1] === 0xff9b) || (zero(6) && (w[6] || w[7] > 1))) return isPrivate(v4(w[6], w[7]));
  if (w[0] === 0x2002) return isPrivate(v4(w[1], w[2]));
  return PRIVATE.check(ip, 'ipv6');
}
// localhost, 192.168.1.5, printer.lan: named on purpose, so it may be on this network. a public name may not
export const local = address => !listed(nameOf(new URL(address)));
// a place on a page (#fees) names no other page. what an app shows after its # may be another one, and yet the site is asked for the same
export const bare = url => url.replace(/#.*$/s, ''), pageAt = url => /#(?:[!/]|.*[=&/])/s.test(url) && !/#:~:/.test(url) ? url : bare(url);
