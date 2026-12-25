// pictures that move and voices: what is said in them only where the page already holds it, each line with its time, and the parts they are
// cut into. nothing is played or loaded. where a page names captions without holding them, that is told
import { zones } from './page.js';

const TIME = /^[[(]?(?:\d{1,2}:)?\d{1,2}:\d\d(?:[.,]\d{1,3})?[\])]?$/, parse = s => { try { return JSON.parse(s); } catch { return null; } };
const text = x => typeof x === 'string' ? x : x?.simpleText ?? x?.content ?? (Array.isArray(x?.runs) ? x.runs.map(r => r.text || '').join('') : '');
// an object that a script sets up: from its brace to the one that closes it
function given(body, name) { const at = body.search(new RegExp(`(?:var\\s+|window\\[["']|window\\.)?${name}(?:["']\\])?\\s*=\\s*\\{`)); if (at < 0) return null; const from = body.indexOf('{', at); let deep = 0, quote = ''; for (let i = from; i < body.length; i++) { const c = body[i]; if (quote) { if (c === '\\') i++; else if (c === quote) quote = ''; } else if (c === '"') quote = c; else if (c === '{' || c === '[') deep++; else if ((c === '}' || c === ']') && !--deep) return parse(body.slice(from, i + 1)); } return null; }
const all = (v, key, out = [], d = 0) => { if (!v || typeof v !== 'object' || d > 40 || out.length > 20000) return out; if (Array.isArray(v)) { for (const x of v) all(x, key, out, d + 1); return out; } for (const [k, x] of Object.entries(v)) { if (k === key && x && typeof x === 'object') out.push(x); else all(x, key, out, d + 1); } return out; };
const once = L => L.filter((r, i) => L.findIndex(x => JSON.stringify(x) === JSON.stringify(r)) === i);

const youtube = { name: 'youtube', might: h => /ytInitial(?:PlayerResponse|Data)/.test(h), read(p) {
  const S = p.pick('script').filter(e => /ytInitial(?:PlayerResponse|Data)\s*(?:["']\])?\s*=/.test(p.html.slice(e.start, Math.min(e.inside, e.start + 4000)))), rows = [], gaps = [], taken = []; let player = null, data = null; for (const e of S) { const body = p.html.slice(e.start, e.inside), a = given(body, 'ytInitialPlayerResponse'), b = given(body, 'ytInitialData'); player ||= a; data ||= b; if (a || b) taken.push(e); }
  const v = player?.videoDetails; if (!v && !data) return null; const more = player?.microformat?.playerMicroformatRenderer || {}, long = +v?.lengthSeconds;
  if (v) rows.push({ name: 'video', rows: [Object.fromEntries(Object.entries({ title: v.title, author: v.author, length: long ? [Math.floor(long / 3600), Math.floor(long / 60) % 60, long % 60].map((n, i) => i ? String(n).padStart(2, '0') : n || '').filter((n, i) => i || n).join(':') : '', viewCount: v.viewCount, publishDate: more.publishDate, category: more.category }).filter(([, x]) => x))] });
  for (const t of (v?.shortDescription || '').split(/\n\s*\n/)) if (t.trim()) rows.push({ name: 'description', text: t.trim() });
  const chapters = once(all(data, 'chapterRenderer').map(c => ({ time: c.timeRangeStartMillis !== undefined ? clock(c.timeRangeStartMillis / 1000) : '', title: text(c.title) })).concat(all(data, 'macroMarkersListItemRenderer').map(c => ({ time: text(c.timeDescription), title: text(c.title) })))).filter(c => c.title && c.time); if (chapters.length) rows.push({ name: 'chapters', rows: chapters });
  const said = all(data, 'transcriptSegmentRenderer').map(c => ({ time: text(c.startTimeText), text: text(c.snippet) })).filter(c => c.text); if (said.length) rows.push({ name: 'transcript', rows: said });
  const tracks = player?.captions?.playerCaptionsTracklistRenderer?.captionTracks || []; if (!said.length && !p.pick('ytd-transcript-segment-renderer').length) gaps.push(tracks.length ? `the video has captions (${tracks.slice(0, 8).map(t => text(t.name) || t.languageCode).join(', ')}${tracks.length > 8 ? ' and more' : ''}), but the page does not hold their words, so what is said in it is unknown here` : 'the page holds no transcript of the video, so what is said in it is unknown here');
  return { rows, gaps, taken, zones: zones(p.pick('ytd-transcript-segment-renderer, ytd-macro-markers-list-item-renderer'), { one: true }) }; } };
const clock = s => { const n = Math.floor(s), h = Math.floor(n / 3600), m = Math.floor(n / 60) % 60; return `${h ? h + ':' + String(m).padStart(2, '0') : m}:${String(n % 60).padStart(2, '0')}`; };

// facts about a film or a recording that a page keeps in linked data
const linked = { name: 'recording in linked data', might: h => /application\/ld\+json/.test(h) && /"(?:VideoObject|AudioObject|PodcastEpisode)"/.test(h), read(p) {
  const rows = [], parts = [], see = (v, d = 0) => { if (!v || typeof v !== 'object' || d > 8) return; if (Array.isArray(v)) { for (const x of v.slice(0, 500)) see(x, d + 1); return; } const t = [v['@type']].flat(); if (t.some(x => /^(?:VideoObject|AudioObject|PodcastEpisode)$/.test(x))) { const r = Object.fromEntries(['name', 'duration', 'uploadDate', 'datePublished', 'inLanguage'].map(k => [k, typeof v[k] === 'string' ? v[k] : '']).filter(x => x[1])); if (Object.keys(r).length > 1) rows.push(r); const C = [v.hasPart].flat().filter(c => c && [c['@type']].flat().includes('Clip')); if (C.length === 1) parts.push({ name: String(C[0].name || ''), startOffset: String(C[0].startOffset ?? ''), endOffset: String(C[0].endOffset ?? '') }); } for (const x of Object.values(v)) see(x, d + 1); };
  for (const e of p.pick('script[type="application/ld+json"]')) see(parse(p.html.slice(e.start, e.inside))); const out = [...(rows.length ? [{ name: 'recording', rows: once(rows).slice(0, 50) }] : []), ...(parts.length ? [{ name: 'chapters', rows: parts }] : [])]; return out.length ? { rows: out } : null; } };

// a line of a transcript is cut into its time and its words. the two belong together
const timed = { name: 'transcript', might: h => /(?:class|id)=["'][^"']*(?:transcript|chapters?|cue|caption-line|timestamp)/i.test(h) && /[>\s[(]\d{1,2}:\d\d[\])\s<]/.test(h), read(p) {
  const T = p.pick('[class*="transcript"], [id*="transcript"], [class*="Transcript"], [id*="Transcript"], [class*="chapter"], [id*="chapter"], [class*="Chapter"]'), spots = new Set(), rows = new Set(); for (const t of T) for (const e of p.inside(t, '*')) if (!e.kids.length && e.inside - e.start < 40 && TIME.test(p.text(e))) spots.add(e); if (spots.size < 2 || spots.size > 20000) return null;
  const count = new Map(); for (const e of spots) for (let u = e.up; u; u = u.up) count.set(u, (count.get(u) || 0) + 1);
  for (const e of spots) { let u = e.up; while (u && count.get(u) === 1 && p.text(u) === p.text(e)) u = u.up; if (u && count.get(u) === 1 && !/^(?:tr|table|tbody|body|main|html|dl|ul|ol)$/.test(u.tag) && p.text(u).length < 4000) rows.add(u); }
  return rows.size > 1 ? { zones: zones([...rows], { one: true }) } : null; } };

export const media = [youtube, linked, timed];
