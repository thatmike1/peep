// what something costs: in which size, with or without stock, sent for how much. a page shows one price and keeps the others in data,
// so those are taken from there, under the names the page gives them
import { zone } from './page.js';
import { decode } from '../page.js';

const MONEY = /(?:\p{Sc}|(?<![\p{L}\p{N}])(?:USD|EUR|GBP|CZK|SEK|NOK|DKK|PLN|CHF|CAD|AUD|JPY)(?![\p{L}]))\s?\d|\d\s?(?:\p{Sc}|(?:Kč|kr|zł|USD|EUR|GBP|CZK|SEK|NOK|DKK|PLN|CHF)(?!\p{L}))/u;
const list = x => Array.isArray(x) ? x : x === undefined || x === null ? [] : [x], text = x => typeof x === 'string' || typeof x === 'number' || typeof x === 'boolean' ? String(x).trim() : '';
const type = x => list(x?.['@type']).map(t => text(t).replace(/^.*\//, '')), bare = s => text(s).replace(/^https?:\/\/schema\.org\//i, '');
const only = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v !== undefined));
const parse = s => { try { return JSON.parse(s); } catch { return null; } };
const each = (v, see, d = 0) => { if (!v || typeof v !== 'object' || d > 8) return; if (Array.isArray(v)) { for (const x of v.slice(0, 5000)) each(x, see, d + 1); return; } if (see(v) === false) return; for (const x of Object.values(v)) each(x, see, d + 1); };

const span = t => { const f = x => x && (x.minValue ?? x.value) !== undefined ? `${x.minValue ?? x.value}${x.maxValue !== undefined && x.maxValue !== x.minValue ? '–' + x.maxValue : ''} ${text(x.unitCode || x.unitText)}`.trim() : ''; return [['handling', f(t?.handlingTime)], ['transit', f(t?.transitTime)]].filter(x => x[1]).map(x => x.join(' ')).join(', '); };
const sent = o => list(o.shippingDetails).slice(0, 12).map(s => { const r = s.shippingRate || {}, to = list(s.shippingDestination).flatMap(d => list(d?.addressCountry)).map(text).filter(Boolean).join(', '); return [text(r.value ?? r.maxValue) && `${text(r.value ?? r.maxValue)} ${text(r.currency)}`.trim(), to && 'to ' + to, span(s.deliveryTime)].filter(Boolean).join(', '); }).filter(Boolean).join('; ');
function offers(item, up = {}) {
  const name = text(item.name) || text(up.name), kind = ['size', 'color', 'material', 'pattern'].map(k => [k, text(item[k]?.name ?? item[k])]).filter(x => x[1]), out = [];
  for (const o of list(item.offers)) { if (!o || typeof o !== 'object') continue; if (type(o).includes('AggregateOffer') && list(o.offers).length) { for (const x of list(o.offers)) out.push(row(x)); continue; } out.push(row(o)); }
  function row(o) { const s = list(o.priceSpecification)[0] || {}; return only({ item: text(o.name) || name, ...Object.fromEntries(kind), sku: text(o.sku || item.sku), price: text(o.price ?? s.price), lowPrice: text(o.lowPrice), highPrice: text(o.highPrice), offerCount: text(o.offerCount), priceCurrency: text(o.priceCurrency || s.priceCurrency), priceValidUntil: text(o.priceValidUntil), availability: bare(o.availability), itemCondition: bare(o.itemCondition), seller: text(o.seller?.name), shipping: sent(o), returnDays: text(list(o.hasMerchantReturnPolicy)[0]?.merchantReturnDays) }); }
  return out;
}
const linked = { name: 'offers in linked data', might: h => /application\/ld\+json/.test(h) && /"offers"/.test(h), read(p) {
  const rows = []; for (const e of p.pick('script[type="application/ld+json"]')) each(parse(p.html.slice(e.start, e.inside)), v => { const t = type(v); if (!t.some(x => /^(?:Product|ProductGroup|ProductModel|IndividualProduct|Vehicle|Book|SoftwareApplication|WebApplication|MobileApplication|Event|MusicEvent|Course|Service|Hotel)$/.test(x))) return true; rows.push(...offers(v)); for (const x of list(v.hasVariant)) rows.push(...offers(x, v)); return false; });
  const own = rows.filter(r => r.price || r.lowPrice || r.availability).filter((r, i, L) => L.findIndex(x => JSON.stringify(x) === JSON.stringify(r)) === i).slice(0, 500); return own.length ? { rows: [{ name: 'offers', rows: own }] } : null; } };
// the same in the markup itself, where half of it stands in tags that nobody sees
const marked = { name: 'offers in the markup', might: h => /itemprop=["']?(?:price|lowPrice)\b/.test(h) && /schema\.org\/(?:Aggregate)?Offer\b/.test(h), read(p) {
  const kinds = '[itemtype$="schema.org/Offer"], [itemtype$="schema.org/AggregateOffer"]', set = new Set(p.pick(kinds)), rows = [];
  for (const o of set) { const get = k => { const e = p.inside(o, `[itemprop="${k}"]`)[0]; return e ? bare(e.a.content ?? e.a.href ?? p.text(e)) : ''; }; let u = o.up; while (u && !/schema\.org\/\w*Product/.test(u.a.itemtype || '')) u = u.up; const n = u && p.inside(u, '[itemprop="name"]')[0]; const r = only({ item: n ? n.a.content || p.text(n) : '', price: get('price'), lowPrice: get('lowPrice'), highPrice: get('highPrice'), priceCurrency: get('priceCurrency'), availability: get('availability'), priceValidUntil: get('priceValidUntil') }); if (r.price || r.lowPrice) rows.push(r); }
  return rows.length ? { rows: [{ name: 'offers', rows: rows.slice(0, 500) }] } : null; } };

const woo = { name: 'woocommerce variants', might: h => /data-product_variations=/.test(h), read(p) {
  const rows = [], gaps = []; for (const f of p.pick('form[data-product_variations]')) { const v = parse(decode(f.a['data-product_variations'])); if (!Array.isArray(v)) { gaps.push('the page has more variants than it lists: it asks its shop for each one that is chosen'); continue; }
    for (const x of v.slice(0, 500)) rows.push(only({ ...Object.fromEntries(Object.entries(x.attributes || {}).map(([k, t]) => [k.replace(/^attribute_(?:pa_)?/, ''), text(t) || 'any'])), sku: text(x.sku), display_price: text(x.display_price), ...(x.display_regular_price !== x.display_price ? { display_regular_price: text(x.display_regular_price) } : {}), is_in_stock: text(x.is_in_stock), max_qty: text(x.max_qty), availability: text(x.availability_html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() })); }
  return rows.length || gaps.length ? { gaps, rows: rows.length ? [{ name: 'variants', rows }] : [] } : null; } };
// shopify writes prices as a whole number of cents. printed like that, 19.99 would be read as 1999
const shopify = { name: 'shopify variants', might: h => /cdn\.shopify\.com|Shopify\.theme/.test(h) && /"compare_at_price"/.test(h), read(p) {
  const rows = [], taken = [], coin = n => (n / 100).toFixed(2); for (const e of p.pick('script[type="application/json"]')) { const v = parse(p.html.slice(e.start, e.inside)); let own = 0; each(v, x => { if (!Array.isArray(x.variants) || !x.variants.length || !x.variants.every(y => Number.isInteger(y?.price) && 'compare_at_price' in y)) return true; const opts = list(x.options).map(o => text(o?.name ?? o)); for (const y of x.variants.slice(0, 500)) { own++; rows.push(only({ item: text(x.title), ...(opts.length && !(opts.length === 1 && opts[0] === 'Title') ? Object.fromEntries(opts.map((o, i) => [o, text(y[`option${i + 1}`] ?? y.options?.[i])])) : {}), sku: text(y.sku), price: coin(y.price), ...(Number.isInteger(y.compare_at_price) && y.compare_at_price > y.price ? { compare_at_price: coin(y.compare_at_price) } : {}), available: text(y.available) })); } return false; }); if (own) taken.push(e); }
  return rows.length ? { taken, rows: [{ name: 'variants', rows }] } : null; } };

// a price crossed out by its style alone, beside the one that counts
const struck = { name: 'struck prices', might: h => /class=["'][^"']*(?:line-through|strikethrough|compare-at|price--compare|was-price|old-price|price-old|price__was)/.test(h), read(p) {
  const L = p.pick('[class*="line-through"], [class*="strikethrough"], [class*="compare-at"], [class*="price--compare"], [class*="was-price"], [class*="old-price"], [class*="price-old"], [class*="price__was"]').filter(e => { if (/^(?:del|s|strike|td|th|tr|table)$/.test(e.tag)) return false; const t = p.text(e); if (t.length > 24 || !MONEY.test(t) || /\p{L}{4,}/u.test(t)) return false; for (let u = e.up; u; u = u.up) if (/^(?:del|s|strike)$/.test(u.tag)) return false; return true; }); return L.length ? { struck: L } : null; } };

// cards side by side, one for each plan or period, whose names are no headings: the name goes with every line of its card
const cards = { name: 'price cards', might: h => /pric|tarif|plan|cen[iyaí]/i.test(h.slice(0, 20000)) && MONEY.test(h), read(p) {
  const out = [], rows = new Set(), said = e => p.text(e); for (const e of p.all) { if (!/^(?:div|li|article|section)$/.test(e.tag) || !e.row || rows.has(e.row) || e.row.length < 2 || e.inside - e.start > 20000) continue; rows.add(e.row);
    const L = e.row.filter(x => x.tag === e.tag && (x.a.class || '') === (e.a.class || '')); if (L.length < 2 || L.length > 12 || L.length < e.row.length * .6) continue; const T = L.map(said); if (!T.every(t => t && t.length < 1500 && MONEY.test(t))) continue;
    // the name is the first thing in the card, short, and no price itself. a card with a heading has its name already
    const names = L.map(x => { let u = x; while (u.kids.length && !p.html.slice(u.start, u.kids[0].at).trim()) u = u.kids[0]; const t = said(u); return /^h[1-6]$/.test(u.tag) || p.inside(x, 'h1, h2, h3, h4, h5, h6').length || !t || t.length > 40 || MONEY.test(t) || t === said(x) ? '' : t; }); if (names.some(n => !n) || new Set(names).size !== names.length) continue;
    L.forEach((x, i) => out.push(zone(x, { label: names[i] }))); if (out.length > 200) break; }
  return out.length ? { zones: out } : null; } };

export const shops = [linked, marked, woo, shopify, struck, cards];
