// what a cell of a workbook shows for the number it holds. the file keeps 46016 and a format, and a person sees 2025-12-25. only what the
// format says for sure is applied: decimals, thousands, percent, a currency sign, a day and a time. days are written year first, because how a
// day looks there depends on the machine it is opened on. a format that is not understood leaves the number as the file holds it
const KNOWN = { 1: '0', 2: '0.00', 3: '#,##0', 4: '#,##0.00', 9: '0%', 10: '0.00%', 11: '0.00E+00', 12: '# ?/?', 13: '# ??/??', 14: 'yyyy-mm-dd', 15: 'yyyy-mm-dd', 16: 'mm-dd', 17: 'yyyy-mm', 18: 'h:mm', 19: 'h:mm:ss', 20: 'h:mm', 21: 'h:mm:ss', 22: 'yyyy-mm-dd h:mm', 37: '#,##0', 38: '#,##0', 39: '#,##0.00', 40: '#,##0.00', 45: 'mm:ss', 46: '[h]:mm:ss', 47: 'mm:ss', 48: '0.00E+00', 49: '@' };
const two = n => String(n).padStart(2, '0');
// fifteen digits are what the program that wrote it works with. more are left over from counting in twos
export const plain = v => { const n = Number(v); if (!Number.isFinite(n)) return String(v); const s = String(Number(n.toPrecision(15))); return /e/.test(s) && Math.abs(n) < 1e21 && Math.abs(n) >= 1e-15 ? n.toFixed(Math.min(20, Math.max(0, 15 - Math.ceil(Math.log10(Math.abs(n)))))).replace(/\.?0+$/, '') : s; };

// one part of a format without its quoted words, colours and conditions: { shape, before, after }
function partsOf(format) {
  let shape = '', said = ['', '']; const add = t => { said[/[0#?@]/.test(shape) ? 1 : 0] += t; };
  for (let i = 0; i < format.length; i++) { const c = format[i];
    if (c === '"') { const z = format.indexOf('"', i + 1); add(format.slice(i + 1, z < 0 ? undefined : z)); i = z < 0 ? format.length : z; }
    else if (c === '\\') add(format[++i] || ''); else if (c === '_') { i++; add(' '); } else if (c === '*') i++;
    else if (c === '[') { const z = format.indexOf(']', i), inside = format.slice(i + 1, z < 0 ? undefined : z), money = /^\$([^-\]]*)/.exec(inside)?.[1]; if (money) add(money); else if (/^(?:h+|m+|s+)$/i.test(inside)) shape += `[${inside}]`; i = z < 0 ? format.length : z; }
    else if (/\p{Sc}/u.test(c) || c === ' ' && !/[ymdhs?\/]/i.test(format.replace(/"[^"]*"|\[[^\]]*\]|\\./g, ''))) add(c); else shape += c; }
  return { shape, before: said[0], after: said[1] };
}
const DATED = s => /[ymdhs]/i.test(s.replace(/general/ig, '').replace(/E[+-]/g, '')), sections = f => f.match(/(?:"[^"]*"|\\.|\[[^\]]*\]|[^;])+|(?<=;|^)(?=;|$)/g) || [f];

function moment(n, shape, from1904) {
  const whole = Math.floor(n + 1e-9), secs = Math.round((n - whole) * 86400), hours = Math.floor(secs / 3600), clock = /[hs]/i.test(shape), day = /[yd]/i.test(shape) || /m/i.test(shape) && !clock;
  if (/\[h+\]/i.test(shape)) { const all = Math.round(n * 86400); return `${Math.floor(all / 3600)}:${two(Math.floor(all / 60) % 60)}${/s/i.test(shape) ? ':' + two(all % 60) : ''}`; }
  const time = !/h/i.test(shape) && /m/i.test(shape) ? `${two(Math.floor(Math.round(n * 86400) / 60))}:${two(secs % 60)}` : `${two(hours)}:${two(Math.floor(secs / 60) % 60)}${/s/i.test(shape) ? ':' + two(secs % 60) : ''}`;
  if (!day) return time; if (whole < 0 || whole > 2958465) return null;
  // the first of these calendars believes in a 29 February 1900
  const d = new Date(Date.UTC(from1904 ? 1904 : 1899, from1904 ? 0 : 11, from1904 ? 1 : whole < 60 ? 31 : 30) + whole * 864e5), date = `${d.getUTCFullYear()}-${two(d.getUTCMonth() + 1)}-${two(d.getUTCDate())}`;
  const shown = !/d/i.test(shape) && /y/i.test(shape) && /m/i.test(shape) ? date.slice(0, 7) : !/[md]/i.test(shape) ? date.slice(0, 4) : date; return clock ? `${shown} ${time}` : shown;
}
export function shown(raw, format, from1904 = false) {
  const n = Number(raw); if (raw === '' || !Number.isFinite(n)) return String(raw); if (!format || /^(?:general|@)$/i.test(format)) return plain(raw); const L = sections(format), own = n < 0 && L.length > 1 && L[1] ? L[1] : n === 0 && L.length > 2 && L[2] ? L[2] : L[0]; if (/^general$/i.test(own)) return plain(raw);
  const { shape, before, after } = partsOf(own); if (DATED(shape)) return moment(n, shape, from1904) ?? plain(raw);
  if (!/[0#?]/.test(shape)) return shape.trim() || before || after ? (before + shape.replace(/@|general/ig, plain(raw)) + after).trim() || plain(raw) : plain(raw); if (/[eE][+-]|\//.test(shape)) return plain(raw);
  // a comma at the end says thousands of something, and what of is only in the words beside it. the number stays as it is held
  if (/,(?=[^0#?]*$)/.test(shape.replace(/%.*$/, ''))) return plain(raw);
  const share = /%/.test(shape), digits = /\.([0#?]+)/.exec(shape)?.[1] || '', least = (digits.match(/0/g) || []).length, v = Math.abs(share ? n * 100 : n); let s = Number(v.toPrecision(15)).toFixed(Math.min(20, digits.length)); if (digits.length > least) s = s.replace(new RegExp(`(\\.\\d{${least}}\\d*?)0+$`), '$1').replace(/\.$/, '');
  const [int, frac] = s.split('.'), full = int.padStart((/^[^.]*/.exec(shape)[0].match(/0/g) || []).length, '0'), body = (/,/.test(shape) ? full.replace(/\B(?=(?:\d{3})+(?!\d))/g, ',') : full) + (frac ? '.' + frac : '') + (share ? '%' : ''), minus = n < 0 && own === L[0] && /[1-9]/.test(body), round = n < 0 && /\(/.test(shape) && /\)/.test(shape);
  // some formats show a loss by its colour alone. without colours it needs its sign
  return `${minus || n < 0 && own !== L[0] && !round && !/-/.test(shape + before) && /[1-9]/.test(body) ? '-' : ''}${round || /-/.test(shape.split(/[0#?]/)[0]) ? (round ? '(' : '-') : ''}${before.trim() ? before.trimStart() : ''}${body}${after.trimEnd()}${round ? ')' : ''}`.trim();
}
export const formatOf = (id, own) => own.get(+id) ?? KNOWN[+id] ?? '';
