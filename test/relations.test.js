// what a statement means depends on what stands around it. each control has a twin: the same words where they do answer, and
// where a heading, an empty cell, another row, a lapsed price or another subject means they do not.
import { test, expect } from 'bun:test';
import { fromHtml } from '../src/page.js';
import { answer } from '../src/answer.js';

const ask = (html, question) => { const d = fromHtml('<title>Guide</title>' + html); d.data = []; d.size = 5000; return answer(d, question); };
// name, page, question, exit codes that are right, and what has to be printed with it
const PAIRS = [
['anc+','<h1>Facts</h1><h2>Canal</h2><h3>Locks</h3><p>Boats may use the upper lock at night.</p>','May boats use the upper lock at night?',[0],['Facts','upper lock']],
['anc-','<h1>Common misconceptions</h1><h2>Canal</h2><h3>Locks</h3><p>Boats may use the upper lock at night.</p>','May boats use the upper lock at night?',[0,3],['Common misconceptions']],
['new+','<p>The depot no longer closes at 18:15.</p><p>It now closes at 20:45.</p>','What time does the depot close?',[0],['20:45']],
['new-','<p>The depot no longer closes at 18:15.</p>','What time does the depot close?',[1,3],[]],
['new2','<p>Until 2021 a berth cost £40.</p><p>The current price is £55.</p>','How much does a berth cost?',[0,3],['£55']],
['rel+','<p>Kayaks are free for guests.</p><p>The bar opens at six.</p>','Are kayaks free for guests?',[0],['free'],],
['rel-','<p>Kayaks are free for guests.</p><p>In August kayaks cost £4 an hour.</p>','Are kayaks free for guests?',[0,3],['In August']],
['rel--','<p>Kayaks are free for guests.</p><p>Between June and August they cost £4 an hour.</p>','Are kayaks free for guests?',[0,3],['Between June and August']],
['nest','<p>These lanes are shut:</p><ul><li>Dock Lane</li><li>Mill Lane<ul><li>between nos. 4 and 18</li><li>weekdays only</li></ul></li></ul>','Which lanes are shut?',[0],['Dock Lane','between nos. 4 and 18','weekdays only']],
['nest1','<ul><li>Sheds<ol><li>Key from the porter</li></ol></li><li>Barn is locked</li></ul>','Is the barn locked?',[0],['Barn is locked']],
['nestup','<ul><li>Not allowed on site<ul><li>Barbecues</li><li>Drones</li></ul></li></ul>','Are drones allowed on site?',[0,3],['Not allowed on site','Drones']],
['cap+','<table><caption>Fares from May</caption><tr><th>Zone</th><th>Single</th></tr><tr><td>B</td><td>£2.10</td></tr></table>','What does a single cost in zone B?',[0],['£2.10','Fares from May']],
['cap-','<table><caption>Draft fares, not yet in force</caption><tr><th>Zone</th><th>Single</th></tr><tr><td>B</td><td>£2.10</td></tr></table>','What does a single cost in zone B?',[3],['Draft fares']],
['cap=','<table><caption>Sample fares</caption><tr><th>Zone</th><th>Single</th></tr><tr><td>B</td><td>£2.10</td></tr></table>','What single fare does the sample give for zone B?',[0],['£2.10']],
['cell+','<table><tr><th>Route</th><th>Departs</th><th>Arrives</th></tr><tr><td>Red</td><td>09:05</td><td>10:40</td></tr><tr><td>Blue</td><td>11:20</td><td>12:10</td></tr></table>','When does the Red route arrive?',[0],['10:40']],
['cell-','<table><tr><th>Route</th><th>Departs</th><th>Arrives</th></tr><tr><td>Red</td><td>09:05</td><td>–</td></tr><tr><td>Blue</td><td>11:20</td><td>12:10</td></tr></table>','When does the Red route arrive?',[1,3],[]],
['cellmid','<table><tr><th>Route</th><th>Departs</th><th>Arrives</th></tr><tr><td>Red</td><td></td><td>10:40</td></tr></table>','When does the Red route depart?',[1,3],[]],
['cellmid+','<table><tr><th>Route</th><th>Departs</th><th>Arrives</th></tr><tr><td>Red</td><td></td><td>10:40</td></tr></table>','When does the Red route arrive?',[0],['Red |  | 10:40']],
['cols','<table><tr><th></th><th>Monday</th><th>Friday</th></tr><tr><th>Opens</th><td>07:00</td><td>08:00</td></tr><tr><th>Closes</th><td>19:00</td><td></td></tr></table>','What time does it close on Friday?',[1,3],[]],
['cols+','<table><tr><th></th><th>Monday</th><th>Friday</th></tr><tr><th>Opens</th><td>07:00</td><td>08:00</td></tr><tr><th>Closes</th><td>19:00</td><td>17:30</td></tr></table>','What time does it close on Friday?',[0],['17:30']],
['fact-','<table><tr><th>Height</th><td>12 m</td></tr><tr><th>Weight</th><td></td></tr></table>','What is the weight?',[1,3],[]],
['cmp-','<table><tr><th>Boat</th><th>Length</th><th>Price</th></tr><tr><td>Teal</td><td>4 m</td><td>£300</td></tr><tr><td>Wigeon</td><td>5 m</td><td>n/a</td></tr></table>','What is the difference in price between Teal and Wigeon?',[3],['£300']],
['cmp+','<table><tr><th>Boat</th><th>Length</th><th>Price</th></tr><tr><td>Teal</td><td>4 m</td><td>£300</td></tr><tr><td>Wigeon</td><td></td><td>£410</td></tr></table>','What is the difference in price between Teal and Wigeon?',[0],['£300','£410']],
['row','<table><tr><th>Plan</th><th>Seats</th></tr><tr><td>Team</td><td>8</td></tr><tr><td>Team Plus</td><td>20</td></tr></table>','How many seats does the Team Plus plan have?',[0],['Team Plus | 20']],
['by+','<p>The bridge was built by Karl Ness in 1902.</p>','Who built the bridge?',[0],['Karl Ness']],
['by-','<p>The bridge was built near Karl Ness Park in 1902.</p>','Who built the bridge?',[1,3],[]],
['by2','<p>Karl Ness built the bridge.</p>','Who built the bridge?',[0],['Karl Ness']],
['by3','<table><tr><th>Architect</th><td>Karl Ness</td></tr></table><p>The hall has a tower.</p>','Who was the architect of the hall?',[0,1,3],['Karl Ness']],
['by4','<p>The play was written for Ada Lund.</p>','Was the play written by Ada Lund?',[1,3],[]],
['by5','<p>The play was written by Ada Lund.</p>','Was the play written by Ada Lund?',[0],['by Ada Lund']],
['two+','<p>The course starts on 4 May and ends on 9 June.</p>','When does the course start and end?',[0],['4 May','9 June']],
['two-','<p>The course starts on 4 May and ends on a date to be announced.</p>','When does the course start and end?',[3],['4 May']],
['two=','<p>The course starts on 4 May and ends on a date to be announced.</p>','When does the course start?',[0],['4 May']],
['two~','<p>The course starts on a date to be announced and ends on 9 June.</p>','When does the course start?',[3,1],[]],
['who2','<p>Adults pay £12 and pensioners get a discount.</p>','How much do pensioners pay?',[1,3],[]],
['who2+','<p>Adults pay £12 and pensioners pay £9.</p>','How much do pensioners pay?',[0],['£9']],
['strk','<p>A day ticket costs <del>£5</del> £7.</p>','How much does a day ticket cost?',[0],['£7']],
['bk1','<p>Advance booking is essential.</p>','Do I have to reserve in advance?',[0,3],['booking']],
['bk2','<p>The guide book lists every advance in glass making.</p>','Do I need to book ahead?',[1,3],[]],
];
for (const [name, html, q, exits, has] of PAIRS) test(`${name}: ${q}`, () => { const r = ask(html, q); expect(exits, r.text).toContain(r.exit); if (r.exit !== 1) for (const x of has) expect(r.text).toContain(x); });

// page, question, exit codes that are right, and what has to be printed with it
const MORE = [
['<h1>Trams</h1><h2>Lines suspended in winter</h2><ul><li>Line 4<li>Line 9</ul><h2>Lines running in winter</h2><ul><li>Line 2</ul>','Does line 9 run in winter?',[0,3],['suspended']],
['<table><caption>Fees before 2020</caption><tr><th>Item<th>Fee</tr><tr><td>Licence<td>£30</tr></table>','How much is a licence?',[0,3],['before 2020']],
['<table><tr><th>Room<th>Seats<th>Projector</tr><tr><td>Elm<td>40<td></tr><tr><td>Oak<td>25<td>yes</tr></table>','Does the Elm room have a projector?',[1,3],[]],
['<table><tr><th>Room<th>Seats<th>Projector</tr><tr><td>Elm<td>40<td></tr><tr><td>Oak<td>25<td>yes</tr></table>','Does the Oak room have a projector?',[0,3],['yes']],
['<table><tr><th>Room<th>Seats</tr><tr><td>Elm<td></tr><tr><td>Oak<td>25</tr></table>','How many seats does the Elm room have?',[1,3],[]],
['<table><tr><th rowspan=2>Room<th colspan=2>Price</tr><tr><th>Day<th>Night</tr><tr><td>Elm<td>£40<td>£90</tr></table>','How much is the Elm room at night?',[0,3],['Night','£90']],
['<p>Dogs are welcome on the terrace. Dogs are not allowed inside the hall.</p>','Are dogs allowed inside the hall?',[0],['not allowed']],
['<p>The lift is out of order. The escalator works.</p>','Does the lift work?',[0,3],['out of order']],
['<h2>What the pass does not cover</h2><ul><li>Parking<li>Lockers</ul>','Does the pass cover parking?',[0,3],['does not cover']],
['<h2>Included</h2><ul><li>Breakfast (except on Sundays)<li>Towels</ul>','Is breakfast included?',[0],['except on Sundays']],
['<p>Members get 10% off. Members of the press enter free.</p>','What discount do students get?',[1,3],[]],
['<p>The ferry leaves Brodick at 9:20 and Ardrossan at 11:05.</p>','When does the ferry leave Ardrossan?',[0],['11:05']],
['<p>Applications opened on 3 March. The deadline has not been set.</p>','When is the application deadline?',[0,1,3],['has not been set']],
['<p>If you are over 65, entry is free.</p>','Is entry free?',[0,3],['over 65']],
['<p>Entry is free.</p><p>This offer ended on 1 May.</p>','Is entry free?',[0,3],['ended on 1 May']],
['<p>Unlike the Pro plan, the Basic plan has no API access.</p>','Does the Basic plan have API access?',[0],['no API access']],
['<p>Unlike the Pro plan, the Basic plan has no API access.</p>','Does the Pro plan have API access?',[0,3],['Unlike the Pro plan']],
['<p>Anna Berg founded the club in 1950; Karl Lind led it from 1970.</p>','Who led the club?',[0],['Karl Lind']],
['<p>Anna Berg founded the club in 1950; Karl Lind led it from 1970.</p>','When did Anna Berg lead the club?',[1,3],[]],
['<p>The maximum upload is 20 MB. For attachments it is 5 MB.</p>','What is the maximum size of an attachment?',[0,3],['5 MB']],
['<dl><dt>timeout<dd>Seconds to wait. Default: 30.<dt>retries<dd>How often to try again.</dl>','What is the default of retries?',[1,3],[]],
['<dl><dt>timeout<dd>Seconds to wait. Default: 30.<dt>retries<dd>How often to try again.</dl>','What is the default timeout?',[0],['30']],
['<p>We ship to Norway and Sweden, but not to Iceland.</p>','Do you ship to Iceland?',[0],['not to Iceland']],
['<p>We ship to Norway and Sweden, but not to Iceland.</p>','Do you ship to Finland?',[1,3],[]],
['<p>Example: "Your parcel arrives on 5 June."</p>','When does my parcel arrive?',[1,3],[]],
['<p>The bridge was planned for 1930 but opened in 1934.</p>','When did the bridge open?',[0],['1934']],
['<p>Prices exclude VAT.</p><table><tr><th>Plan<th>Price</tr><tr><td>Solo<td>$12</tr></table>','How much is the Solo plan?',[0,3],['$12']],
['<p>Version 3 dropped support for Windows 7.</p>','Is Windows 7 supported?',[0,3],['dropped support']],
['<p>The pool is 25 m long and 2 m deep.</p>','How wide is the pool?',[1,3],[]],
['<p>Anna Berg founded the club in 1950; Karl Lind led it from 1970.</p>','When did Karl Lind lead the club?',[0],['1970']],
['<p>Anna Berg founded the club in 1950 and led it until 1970.</p>','Until when did Anna Berg lead the club?',[0],['1970']],
['<p>Anna Berg founded the club in 1950; she led it until 1970.</p>','Until when did Anna Berg lead the club?',[0],['1970']],
['<p>Oslo hosted the games in 1952 and Paris hosted them in 1924.</p>','When did Paris host the games?',[0],['1924']],
['<p>Oslo won the cup in 1952, but Paris lost it in 1960.</p>','When did Oslo lose the cup?',[1,3],[]],
['<p>Maria wrote the book in 2001; Peter translated it in 2005.</p>','Who translated the book?',[0],['Peter']],
['<p>Maria wrote the book in 2001; Peter translated it in 2005.</p>','When did Maria translate the book?',[1,3],[]],
['<p>Maria wrote the book in 2001; Peter translated it in 2005.</p>','Did Maria translate the book?',[1,3],[]],
['<p>Maria wrote the book in 2001; Peter translated it in 2005.</p>','When did Maria write the book?',[0],['2001']],
['<p>Example: 1 GB of traffic costs £2.</p>','How much does 1 GB of traffic cost?',[0,3],['£2']],
['<p>Sample message: “Your booking ends at 14:00.”</p>','When does my booking end?',[1,3],[]],
['<p>Your booking ends at 14:00.</p>','When does my booking end?',[0],['14:00']],
['<h2>Rooms closed to visitors</h2><table><tr><th>Room<th>Floor</tr><tr><td>Library<td>2</tr></table>','Is the library open to visitors?',[0,3],['closed to visitors']],
['<table><tr><th>Day<th>Opens<th>Closes</tr><tr><td>Mon<td>9:00<td>17:00</tr><tr><td>Tue<td colspan=2>closed</tr></table>','When does it open on Tuesday?',[0,3],['closed']],
['<table><tr><th>Size<th>Red<th>Blue</tr><tr><td>S<td>in stock<td>sold out</tr><tr><td>M<td>sold out<td>in stock</tr></table>','Is the blue one in stock in size S?',[0,3],['sold out']],
['<table><tr><th>Plan<th>Users<th>Price</tr><tr><td>Team<td>10<td>n/a</tr><tr><td>Solo<td>1<td>£4</tr></table>','What is the price of the Team plan?',[1,3],[]],
['<ul><li>Adults<ul><li>weekday £9<li>weekend £12</ul><li>Children<ul><li>weekday £4<li>weekend £6</ul></ul>','How much do children pay at the weekend?',[0],['Children','£6']],
['<ul><li>Adults<ul><li>weekday £9<li>weekend £12</ul><li>Children<ul><li>weekday £4</ul></ul>','How much do children pay at the weekend?',[1,3],[]],
['<p>The tower is 60 m high.</p><p>The figure includes the 12 m mast.</p>','How high is the tower?',[0],['60 m']],
['<p>The shop accepts cards.</p><p>Correction: the shop accepts cash only.</p>','Does the shop accept cards?',[0,3],['Correction']],
['<p>Tickets: £8*</p><p>* Not valid on bank holidays.</p>','How much is a ticket?',[0],['Not valid on bank holidays']],
['<h2>Myths</h2><p>The well is haunted.</p>','Is the well haunted?',[0,3],['Myths']],
['<p>It is not true that the bridge closes at night.</p>','Does the bridge close at night?',[0],['not true']],
['<p>Some say the lake is 90 m deep. It was measured at 41 m.</p>','How deep is the lake?',[0,3],['41 m']],
['<p>The trail takes 3 hours up and 2 hours down.</p>','How long does the trail take down?',[0],['2 hours']],
['<details><summary>Can I bring a dog?</summary><p>No, except guide dogs.</p></details>','Can I bring a dog?',[0],['except guide dogs']],
['<p>The terrace catches the sun. It opens at 9:00.</p>','When does the terrace open on Sunday?',[1,3],[]],
['<p>She sat by the door. The office opens at 9:00.</p>','When does the office open on Saturday?',[1,3],[]],
['<p>Office: Mon-Fri 9:00-17:00, Sat 9:00-12:00.</p>','When is the office open on Saturday?',[0,3],['Sat 9:00-12:00']],
['<p>Office: Mon-Fri 9:00-17:00, Sat 9:00-12:00.</p>','When is the office open on Tuesday?',[0,1,3],[]],
['<p>The fair opens on 5 Jan 2024.</p>','When in January does the fair open?',[0,3],['5 Jan']],
['<p>Office: Mon-Fri 9:00-17:00.</p>','Is the office open on Sunday?',[1,3],[]],
['<table><tr><th>Place<th>Heat</tr><tr><td>Surface of the Sun<td>5778 K</tr></table>','How hot is the surface of the Sun?',[0],['5778 K']],
['<p>It saved us a lot of money.</p><p>Mira Holt, Co-Founder of Larkfield</p>','Who founded the storage company?',[1,3],[]],
];
for (const [html, q, exits, has] of MORE) test(`${q} ${html.slice(0, 40)}`, () => { const r = ask(html, q); expect(exits, r.text).toContain(r.exit); if (r.exit !== 1) for (const x of has) expect(r.text).toContain(x); });

// 3: must not pass for an answer. a text: must be printed
const TRAPS = [
['<p>The kiosk sells stamps.</p><p>That was true until March; it no longer does.</p>','Does the kiosk sell stamps?','no longer'],
['<p>Myth: the well is haunted.</p><p>Tours start at noon.</p>','Is the well haunted?','Myth'],
['<p>Trams run from Oakley to Fenwick.</p>','Is there a tram from Fenwick to Oakley?',3],
['<p>The Finch Air weighs 900 g.</p><p>The Finch Pro lasts 12 hours.</p>','How long does the Finch Air last?',3],
['<p>Residents may park on Mill Lane.</p><p>Visitors pay £4 a day.</p>','May visitors park on Mill Lane?',3],
['<p>Refunds are possible within 14 days.</p><p>This does not apply to sale items.</p>','Can I get a refund within 14 days?','sale items'],
['<p>The library is open on Saturdays.</p><h2>Notes</h2><p>In August it closes at noon.</p>','Is the library open on Saturdays?','closes at noon'],
['<p>The east gate is open to walkers. The west gate is for deliveries.</p>','Is the west gate open to walkers?',3],
['<p>Rooms have a kettle.</p><p>Unless you booked the cabin, towels are included.</p>','Are towels included?','Unless you booked the cabin'],
['<table><tr><th>Pass</th><th>Bikes</th><th>Dogs</th></tr><tr><td>Day</td><td>yes</td><td>no</td></tr></table>','Are dogs allowed with the Day pass?','no'],
['<p>Annual members get 10% off.</p><p>Monthly members get a mug.</p>','What discount do monthly members get?',3],
['<p>The seminar was cancelled.</p><p>The workshop takes place on 4 May.</p>','When does the seminar take place?',3],
['<p>Do not feed the swans.</p>','Can I feed the swans?','Do not'],
['<p>The museum opened in 1931. The annex was closed in 1988.</p>','When was the annex opened?',3],
['<p>Kids under 6 travel free with an adult.</p>','Do kids under 12 travel free?',3]
];
for (const [html, q, want] of TRAPS) test(`trap: ${q}`, () => { const r = ask('<h1>Guide</h1>' + html, q); if (want === 3) expect(r.exit, r.text).not.toBe(0); else expect(r.text).toContain(want); });

test('a reason never calls a word absent that the passage shows', () => {
  const r = ask('<h1>Harbour</h1><p>The harbour has six gates. Ferries sail from the north pier.</p>', 'When do ferries sail from the harbour?'); expect(r.exit, r.text).not.toBe(0); expect(r.text).not.toMatch(/not mention[^\]]*(?:ferries|sail)/);
  expect(ask('<h1>Harbour</h1><p>The harbour opens at six.</p>', 'When does the harbour open?').exit).toBe(0);
  const s = ask('<h1>Harbour</h1><p>The harbour opens at six sites.</p>', 'When does the harbour open?'); expect(s.exit, s.text).toBe(3); expect(s.text).toContain('a time or a date');
});
