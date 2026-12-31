import { test, expect } from 'bun:test';
import { read, search, hits } from './context-kit.js';

test('an author and a precise timestamp accompany each hit, with quoted words marked separately', () => {
  const post = (who, day, body) => `<article class="comment"><span class="author">${who}</span><time datetime="2026-02-0${day}T08:13:00Z">yesterday</time>${body}</article>`;
  const html = post('Lin', 1, '<p>At low tide leave early.</p>') + post('Kai', 2, '<blockquote>At low tide leave early.</blockquote><p>At low tide wait.</p>');
  const out = search(html, 'low tide'), found = hits(html, 'low tide');
  expect(out).toMatch(/Lin.*2026-02-01.*leave early/);
  expect(out).toMatch(/Kai.*2026-02-02.*wait/);
  expect(found[0].comment.author).toBe('Lin');
  expect(found[1].quote).toBe(true);
  expect(found[2].comment.author).toBe('Kai');
  expect(hits(html, 'early. At low')).toHaveLength(0);
});

test('a saved discussion keeps an exact date in place of a relative time', () => {
  const html = '<div class="comment"><span class="author">Ada</span><time datetime="2026-04-04">yesterday</time>' +
    '<p>The north quay reopens in May.</p></div><div class="comment"><span class="author">Bob</span><p>I was there.</p></div>';
  const answer = read(html, 'When did Ada say the north quay reopens?');
  expect(answer).toMatch(/Ada, 2026-04-04[^]*north quay reopens/);
});

test('a profile beside a post and the date above it travel with the post and each quotation', () => {
  const post = (who, time, body) => `<div class="post-wrap">
    <div class="poster"><h4><a href="/members/${who}">${who}</a></h4><p>114</p></div>
    <div><h5>Re: Crossing</h5><div>« <b>Odpověď #2 kdy:</b> 18. 11. 2026, ${time} »</div>
    <div class="post">${body}</div></div></div>`;
  const html = '<h2>Crossing</h2>' + post('Isla', '10:08:23', '<p>The return sailing is cancelled.</p>') +
    post('Jay', '11:40:00', '<blockquote>The return sailing is cancelled.</blockquote><p>The return sailing goes at noon.</p>');
  const rows = hits(html, 'return sailing');
  expect(rows.map(x => x.comment?.author)).toEqual(['Isla', 'Jay', 'Jay']);
  expect(rows[0].comment.date).toBe('18. 11. 2026, 10:08:23');
  expect(rows[1]).toMatchObject({ quote: true, comment: { date: '18. 11. 2026, 11:40:00' } });
  const reply = read(html, 'Who says the return sailing goes at noon?');
  expect(reply).toMatch(/Jay[^]*11:40:00[^]*goes at noon/);
});

test('one profile next to two separate messages cannot sign both', () => {
  const html = '<div><div class="poster"><h4><a href="/members/Bill">Bill</a></h4></div><p>Posted: 2026-03-01</p>' +
    '<div class="post">The old passage.</div><div class="post">An unsigned correction.</div></div>';
  expect(hits(html, 'unsigned correction')[0].comment?.author).toBeFalsy();
});

const comment = (who, day, body) => `<article class="comment" data-author="${who}"><time datetime="2026-03-0${day}">yesterday</time>${body}</article>`;

test('asking when an author corrected something keeps the dated clarification, without borrowing another reply', () => {
  const html = comment('Noor', 1, '<p>There are trains all night from Union Square.</p>') +
    Array.from({ length: 14 }, (_, k) => comment('Other' + k, 2, '<p>Was the claim about trains all night worded correctly for station ' + k + '?</p>')).join('') +
    comment('Nick', 2, '<p>Correction: late trains from Union Square only run on Thursdays.</p>') +
    comment('Noor', 3, '<p>I should have added "weekends".</p><p>On Mondays the last departure is at midnight.</p>');
  const out = read(html, 'When did Noor clarify the trains all night claim and which word was missing?');
  expect(out).toMatch(/Noor.*2026-03-03[^]*weekends/);
  expect(out).not.toContain('Thursdays');
  expect(read(html, 'When did Noor first mention trains all night?')).not.toContain('weekends');
});

test('a later quotation cannot change who made a dated statement', () => {
  const html = comment('Ani', 1, '<p>My favourite is the midnight kayak crossing.</p>') +
    comment('Kim', 2, '<blockquote>My favourite is the midnight kayak crossing.</blockquote><p>The last boat stops at the town pier.</p>');
  const out = read(html, 'Who recommended the midnight kayak crossing, and when?');
  expect(out).toMatch(/Ani.*2026-03-01[^]*midnight kayak crossing/);
  expect(out).not.toContain('the town pier');
});

test('a correction in a different branch by the same author does not qualify the original claim', async () => {
  const { fromHtml } = await import('../src/page.js');
  const { datedSpeech } = await import('../src/speaker.js');
  const html = comment('Noor', 1, '<p>There are trains all night from Union Square.</p>') +
    comment('Nick', 2, '<p>Lunch is three courses.</p>' + comment('Noor', 3, '<p>I should have added "soup".</p>'));
  const { blocks } = fromHtml(html);
  expect(datedSpeech(blocks, 'When did Noor clarify the trains all night claim?')).toBeNull();
});

test('two topics with the same author keep their subject, precise time and reply target', () => {
  const page = '<h2>East expedition</h2>' +
    '<article class="comment"><h3 class="author">Ann</h3><time datetime="2026-02-01T10:01:00Z">1 February 2026</time>' +
    '<p>Bring red tape.</p><article class="reply"><h4 class="author">Bob</h4>' +
    '<time datetime="2026-02-01T11:53:00Z">1 February 2026</time><p>The red tape stays here.</p></article>' +
    '<p>Leave the red tape in my rucksack.</p></article><h2>West expedition</h2>' +
    '<article class="comment"><h3 class="author">Ann</h3><time datetime="2026-02-02T18:01:00Z">2 February 2026</time>' +
    '<p>No red tape needed!</p></article>';
  const lines = search(page, 'red tape').split('\n').filter(l => l.includes('red tape'));
  expect(lines).toHaveLength(4);
  expect(lines[0]).toContain('# East expedition | Ann, 2026-02-01T10:01:00Z | Bring');
  expect(lines[1]).toContain('# East expedition | Bob, 2026-02-01T11:53:00Z, to Ann | The');
  expect(lines[2]).toContain('# East expedition | Ann, 2026-02-01T10:01:00Z | Leave');
  expect(lines[3]).toContain('# West expedition | Ann, 2026-02-02T18:01:00Z | No');
  expect(hits(page, 'red tape')[1].comment).toMatchObject({ date: '1 February 2026', at: '2026-02-01T11:53:00Z' });
  const thread = read(page, '--thread');
  expect(thread).toMatch(/# East expedition\n1  Ann \(2026-02-01T10:01:00Z\)/);
  expect(thread).toMatch(/Bob .*to 1 Ann[^]*# West expedition\n3  Ann/);
  const items = read(page, '--thread', '--json').comments;
  expect(items.map(x => x.topic)).toEqual(['East expedition', 'East expedition', 'West expedition']);
  expect(items[1].reply_to).toEqual({ n: 1, author: 'Ann' });
  const long = page.replace('Bring red tape.', 'Bring red tape. '.repeat(11));
  const first = read(long, '--thread', '--json', '--limit', '200');
  expect(first.comments).toHaveLength(1);
  expect(read(long, '--thread', '--from', first.next)).toMatch(/# East expedition\n +2  Bob/);
});

test('a project name and a distinctive word find the dated author even when repeated in a quotation', () => {
  const post = 'Přenosný panel ABC zatím nepovažuji za dokončený.';
  const page = comment('Jana', 1, '<p>' + post + '</p>') +
    comment('Pat', 2, '<blockquote>' + post + '</blockquote><p>Kde můžu ABC koupit?</p>');
  const q = 'Jak autor hodnotí dokončenost ABC? Uveď jméno a datum příspěvku.';
  const text = read(page, q);
  expect(text).toContain(post);
  expect(text).toMatch(/Jana.*2026-03-01/);
  expect(text).not.toContain('Pat');
  expect(text).not.toContain('2026-03-02');
});

test('a dated post fallback needs its own words and a single speaker', async () => {
  const { fromHtml } = await import('../src/page.js');
  const { indexOf } = await import('../src/seek.js');
  const { attributedPost } = await import('../src/speaker.js');
  const q = 'What about the stability of QLD? Give the author and date of the post.';
  const match = html => attributedPost(indexOf(fromHtml('<main>' + html + '</main>')), q);
  const a = comment('Jo', 1, '<p>I measured the stability of QLD this weekend.</p>');
  const b = comment('Val', 2, '<blockquote>I measured the stability of QLD this weekend.</blockquote><p>QLD looks great.</p>');
  expect(match(a + b)?.at).toHaveLength(1);
  expect(match(b)).toBeNull();
  expect(match(a + b + comment('Val', 3, '<p>QLD stability is a concern.</p>'))).toBeNull();
  expect(match(a.replace('QLD', 'QLD2') + b)).toBeNull();
  expect(match(a.replace('the stability', 'the quality') + b)).toBeNull();
});
