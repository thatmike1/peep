// small pages written for the test suite. each is built around one way a reader can go wrong.
const page = (title, body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title></head><body><main>${body}</main></body></html>`;
const filler = n => Array.from({ length: n }, (_, i) => `<p>Paragraph ${i} talks about gardens, weather and the walk along the river without any figures worth noting.</p>`).join('\n');
const PLANS = Array.from({ length: 60 }, (_, i) => `<tr><td>Region ${i}</td><td>${i + 2} GB</td><td>$${i + 5}.50</td></tr>`).join('');

// q: question, exit: allowed codes, has/lacks: text that must / must not be printed
export const pages = {
  infobox: { html: page('Bolonka dog', `<table><tr><th colspan="2">Traits</th></tr><tr><th>Height</th><td>9 in (23 cm)</td></tr><tr><th>Weight</th><td>7–14 lb (3–6 kg)</td></tr><tr><th>Coat</th><td>soft</td></tr></table><p>The Bolonka is a small dog. A puppy needs company.</p>${filler(6)}`), ask: [
    { q: 'How much does an adult weigh?', exit: [0], has: ['7–14 lb (3–6 kg)'] },
    { q: 'What is the capital of Peru?', exit: [1] },
    { q: 'How much does a Bolonka cost?', exit: [1] },
    { q: 'How much does a puppy weigh?', exit: [3], has: ['7–14 lb', 'puppy'] },
  ] },
  terms: { html: page('copyDeep() method', `<h2>Exceptions</h2><dl><dt><code>CopyFault</code> <span>ScriptException</span></dt><dd><p>Thrown as soon as the value turns out to hold something that is not copyable.</p></dd></dl><h2>Options</h2><dl><dt>depth</dt><dd><p>How many levels are followed. Default is 4.</p></dd><dt>strict</dt><dd><p>Refuse unknown types. Default is false.</p></dd><dt>trace</dt><dd><p>Write each step to the log. Default is off.</p></dd></dl><h2>Description</h2><p>One call can copy several objects at once. Values that cannot be reached are skipped.</p>`), ask: [
    { q: 'Which exception is thrown when a value cannot be copied?', exit: [0], has: ['CopyFault', 'not copyable'] },
    { q: 'What does the strict option do?', exit: [0], has: ['strict', 'Refuse unknown types', 'Default is false'], lacks: ['Write each step'] },
  ] },
  settings: { html: page('Server settings', `<h2>Connections</h2><dl><dt>max_links (integer)</dt><dd><p>How many clients the server talks to at the same time. The default is typically 100, and a small machine starts with less.</p></dd><dt>spare_links (integer)</dt><dd><p>Slots kept back for administrators.</p><p>The default value is three. It has to stay below max_links, and a change waits for the next start.</p></dd><dt>-d, --drop</dt><dd><p>Remove files that are gone at the source.</p></dd><dt>--drop-before</dt><dd><p>Same as before, but ahead of the transfer.</p></dd></dl>`), ask: [
    { q: 'What is the default value of max_links?', exit: [0], has: ['max_links (integer)', 'typically 100'] },
    { q: 'What does --drop do?', exit: [0], has: ['--drop', 'Remove files that are gone'] },
  ] },
  template: { html: page('Singing portraits', `<p>A single picture is enough for a short clip that sings.</p><button>Start</button><template id="fine-print"><h3>Your files</h3><p>Choosing a photo sends it to our server. We keep it for at most a day, in case the crop needs a correction, and a new choice removes it early.</p></template><p>In the finished clip it is your dog that sings.</p>`), ask: [
    { q: "How long is my dog's photo kept?", exit: [0], has: ['at most a day', 'photo'] },
  ] },
  endless: { html: page('Club storage', `<p>For ${'returning club members and '.repeat(30)}storage limit is exactly 100 GB per account.</p>`), ask: [
    { q: 'What is the storage limit?', exit: [0, 3], has: ['exactly 100 GB per account', 'returning club members'] },
  ] },
  endlessLonger: { html: page('Club storage', `<p>For ${'returning club members and '.repeat(120)}storage limit is exactly 100 GB per account.</p>`), ask: [
    { q: 'What is the storage limit?', exit: [3], has: ['For returning club members', 'exactly 100 GB per account', 'PARTIAL'] },
  ] },
  teaser: { html: page('Moving bodies', `<h2>Overview</h2><p>A body is set in motion with push_body() or glide_body(). Each of the two has a job of its own, and later in this lesson push_body and glide_body are both put to work.</p>${filler(4)}`), ask: [
    { q: 'What is the difference between push_body and glide_body?', exit: [1, 3] },
  ] },
  compared: { html: page('Moving bodies', `<h2>Overview</h2><p>A body is set in motion with push_body() or glide_body(). Each of the two has a job of its own, and later in this lesson push_body and glide_body are both put to work.</p>${filler(5)}<h3>push_body</h3><p>Give this method a vector. When the body meets a wall it stops immediately, and you get the collision back and decide what follows.</p><h3>glide_body</h3><p>After a collision the glide_body() method slides along the wall without any help, which is what a jumping game wants.</p><h2>Examples</h2><pre>push_body(v)\nglide_body(v)</pre>`), ask: [
    { q: 'What is the difference between push_body and glide_body?', exit: [0], has: ['stops immediately', 'slides along the wall'] },
  ] },
  halfCompared: { html: page('Moving bodies', `<p>You can call push_body() or glide_body() here.</p><h3>push_body</h3><p>When the body meets a wall, push_body stops it immediately, and you get the collision back and decide what follows.</p>${filler(3)}`), ask: [
    { q: 'What is the difference between push_body and glide_body?', exit: [3], has: ['stops it immediately', 'glide_body'] },
  ] },
  plans: { html: page('Hosting plans', `<h2>Regions</h2><table><thead><tr><th>Region</th><th>Storage</th><th>Monthly price</th></tr></thead><tbody>${PLANS}<tr><td>Antarctica</td><td>3 GB</td><td>$912.75</td></tr></tbody></table><h2>Plans</h2><table><tr><th></th><th>Free</th><th>Pro</th></tr><tr><td>Projects</td><td>3</td><td>Unlimited</td></tr><tr><td>Log retention</td><td>7 days</td><td>90 days</td></tr></table>`), ask: [
    { q: 'What is the monthly price in Antarctica?', exit: [0], has: ['Region | Storage | Monthly price', 'Antarctica | 3 GB | $912.75'], lacks: ['Region 12 '] },
    { q: 'How long is the log retention on the Pro plan?', exit: [0], has: ['Free | Pro', '7 days | 90 days'] },
    { q: 'What is the difference between Free and Pro?', exit: [0], has: ['Projects | 3 | Unlimited', 'Log retention | 7 days | 90 days'] },
    { q: 'What is the monthly price in Atlantis?', exit: [1] },
  ] },
  licence: { html: page('quickhttp package', `<p>quickhttp is a small client that sends requests.</p><h2>Metadata</h2><ul><li>License: MIT OR Apache-2.0</li><li>Size: 187 KiB</li></ul>${filler(12)}<h2>Installing</h2><p>quickhttp needs Python 3.11 or newer.</p>`), ask: [
    { q: 'What license is quickhttp under and which Python version does it need?', exit: [0], has: ['MIT OR Apache-2.0', 'Python 3.11'] },
    { q: 'What are the license and Python version requirements?', exit: [0], has: ['MIT OR Apache-2.0', 'Python 3.11'] },
    { q: 'What license is quickhttp under and which Ruby version does it need?', exit: [3], has: ['MIT OR Apache-2.0', 'Ruby'] },
  ] },
  negation: { html: page('mixparse module', `<h2>mix_args</h2><p>mix_args() supports optional arguments, flags, defaults and files, and is supported on every platform.</p>${filler(3)}<p>mix_args() does not support every feature:</p><ul><li>nested commands</li><li>greedy positionals</li><li>exclusive groups that hold a positional</li></ul>`), ask: [
    { q: 'What does mix_args not support?', exit: [0], has: ['nested commands', 'greedy positionals', 'exclusive groups'] },
  ] },
  distractorTitle: { html: page('Storage limit and pricing', `<h1>Storage limit</h1><h2>Our team</h2><p>We have 500 employees in 12 offices.</p><p>The canteen opens at 11.</p>`), ask: [
    { q: 'What is the storage limit?', exit: [1] },
  ] },
  distractorAside: { html: page('Notes', `<aside><h3>Refund period</h3></aside><p>The museum is 30 days old and holds 40 paintings.</p>${filler(3)}`), ask: [
    { q: 'How long is the refund period?', exit: [1] },
  ] },
  distractorData: { html: `<!doctype html><title>Storage limit</title><script>var limits = [{"storage":"5 GB","limit":"demo","name":"sample a"},{"storage":"6 GB","limit":"demo","name":"sample b"},{"storage":"7 GB","limit":"demo","name":"sample c"}];</script><main><h2>Limits</h2><p>The storage limit is 250 GB per workspace.</p>${filler(3)}</main>`, ask: [
    { q: 'What is the storage limit?', exit: [0], has: ['250 GB per workspace'], lacks: ['5 GB', 'demo'] },
  ] },
  faqButtons: { html: page('Help', `<div class="faq"><h3><button aria-expanded="false">Can I pause my subscription?</button></h3><div hidden><p>Yes, for up to three months in a year.</p></div><h3><button>Do you ship abroad?</button></h3><div hidden><p>Only inside the European Union.</p></div></div>`), ask: [
    { q: 'How long can I pause my subscription?', exit: [0], has: ['pause my subscription', 'three months'] },
  ] },
  faqDetails: { html: page('Help', `<details><summary>What happens to unused credits?</summary><p>They expire after 60 days.</p></details><details><summary>What happens to unused vouchers?</summary><p>They never expire.</p></details>`), ask: [
    { q: 'What happens to unused credits?', exit: [0], has: ['unused credits', '60 days'], lacks: ['never expire'] },
  ] },
  faqData: { html: `<!doctype html><title>Shop</title><script type="application/ld+json">{"@type":"FAQPage","mainEntity":[{"@type":"Question","name":"How long does delivery take?","acceptedAnswer":{"@type":"Answer","text":"Delivery takes 4 to 6 working days."}}]}</script><main><h1>Shop</h1>${filler(20)}</main>`, ask: [
    { q: 'How long does delivery take?', exit: [0], has: ['4 to 6 working days'] },
  ] },
  boundaries: { html: page('Fees', `<p>${'The committee met again and talked about the garden path for a while. '.repeat(14)}The yearly membership fee is approx. 1 250.50 Kč per person. ${'The committee then talked about the fence and the gate and the hedge. '.repeat(14)}</p>`), ask: [
    { q: 'What is the yearly membership fee?', exit: [0], has: ['approx. 1 250.50 Kč per person'] },
  ] },
  exception: { html: page('Returns', `<p>You can return any item within 30 days for a full refund.</p><p>However, opened software cannot be returned.</p>${filler(3)}`), ask: [
    { q: 'How many days do I have to return an item?', exit: [0], has: ['within 30 days', 'opened software cannot be returned'] },
  ] },
  longList: { html: page('Codes', `<h2>Supported currencies</h2><p>These currencies are supported:</p><ul>${Array.from({ length: 300 }, (_, i) => `<li>Currency number ${i} of the long list</li>`).join('')}</ul>`), ask: [
    { q: 'Which currencies are supported?', exit: [3], has: ['Currency number 0 ', 'PARTIAL', 'more'] },
  ] },
  code: { html: page('Sending mail', `<h2>Send a message</h2><p>Create the client first.</p><pre>import { Mailer } from 'mailer'\nconst mailer = new Mailer({ region: 'eu' })</pre><p>Then send the message with an attachment:</p><pre>await mailer.send({ to, body, attach: ['a.pdf'] })</pre>`), ask: [
    { q: 'How do I send a message with an attachment?', exit: [0], has: ["mailer.send({ to, body, attach: ['a.pdf'] })", 'new Mailer('] },
  ] },
  cards: { html: page('Pricing', `<h3>Starter</h3><p>$9 / month</p><ul><li>5 projects</li></ul><h3>Growth</h3><p>$49 / month</p><ul><li>50 projects</li><li>20 GB of storage</li></ul><h3>Enterprise</h3><p>Contact sales</p><ul><li>Unlimited projects</li></ul>`), ask: [
    { q: 'How much does the Growth plan cost?', exit: [0], has: ['Growth', '$49 / month'], lacks: ['$9 '] },
    { q: 'How many projects does Starter include?', exit: [0], has: ['Starter', '5 projects'], lacks: ['50 projects'] },
    { q: 'How much does the Enterprise plan cost?', exit: [1, 3], lacks: ['$49'] },
    { q: 'What are the price and storage limit of the Growth plan?', exit: [0], has: ['$49 / month', '20 GB of storage'] },
  ] },
  spoken: { html: page('A tale', `<p>Anna walked into the white house. Her feet were cold.</p><p>The king bought brown boots for nobody. Anna laughed.</p>${filler(4)}`), ask: [
    { q: "What colour are Anna's shoes?", exit: [1, 3] },
  ] },
  foreign: { html: `<!doctype html><html lang="cs"><title>Ceny pohonných hmot</title><main><p>Za litr benzínu zaplatí řidiči od čtvrtka nejvýše 39,17 koruny, za litr nafty 40,92 koruny.</p><p>Podle ministerstva mají nové ceny platit do pondělí.</p></main></html>`, ask: [
    { q: 'Kolik bude stát benzín od čtvrtka?', exit: [0], has: ['39,17 koruny'] },
    { q: 'What will the petrol price be from Thursday?', exit: [0, 3], has: ['39,17 koruny'] },
  ] },
  // round 2. a name that stands only in the title, a value in quotes that is a question mark, letters whose case matters
  onlytitle: { html: '<title>Moorhen</title><h1>Pricing</h1><p>The setup fee is $41.</p>', ask: [{ q: 'What is the setup fee for Moorhen?', exit: [0], has: ['$41'] }, { q: 'What is the setup fee for Bittern?', exit: [1] }] },
  quoted: { html: '<title>Reference</title><h1>Reference</h1><p>Set confirm="?" to be asked before each upload.</p><p>Set confirm="*" to skip all questions.</p>', ask: [{ q: 'What does confirm="?" do?', exit: [0], has: ['asked before each upload'] }, { q: 'What does confirm="*" do?', exit: [0], has: ['skip all questions'] }] },
  lettercase: { html: '<title>tool(1)</title><h1>Options</h1><dl><dt>-Q</dt><dd>Quit after the first match.</dd><dt>-v</dt><dd>Print more.</dd></dl>', ask: [{ q: 'What does -q do?', exit: [1] }, { q: 'What does -Q do?', exit: [0], has: ['Quit after the first match'] }] },
  // the "not" belongs to the thing asked for
  polarity: { html: '<title>Import</title><h1>Import</h1><p>Supported encodings are UTF-8 and Latin-1. No account is needed.</p><p>Unsupported encodings include EBCDIC and UTF-7.</p>', ask: [{ q: 'Which encodings are not supported?', exit: [0], has: ['EBCDIC and UTF-7'] }] },
  eligible: { html: '<title>Returns</title><h1>Returns</h1><p>Shop orders can be returned within 30 days.</p><p>Gift cards are not eligible for a refund after activation.</p>', ask: [{ q: 'When are gift cards ineligible for a refund?', exit: [0], has: ['not eligible for a refund after activation'] }] },
  // the difference in weight is not told by the table about colours
  respect: { html: '<title>Tents</title><h1>Tents</h1><h2>Colours</h2><table><tr><th>Tent</th><th>Colour</th></tr><tr><td>Heron</td><td>Green</td></tr><tr><td>Plover</td><td>Red</td></tr></table><h2>Weights</h2><table><tr><th>Tent</th><th>Weight</th></tr><tr><td>Heron</td><td>2.1 kg</td></tr><tr><td>Plover</td><td>3.4 kg</td></tr></table>', ask: [{ q: 'What is the difference in weight between Heron and Plover?', exit: [0], has: ['2.1 kg', '3.4 kg'], lacks: ['Green'] }, { q: 'What is the difference in price between Heron and Plover?', exit: [1, 3] }] },
  because: { html: '<title>Changelog</title><h1>Changelog</h1><p>Shared folders were removed in 2021.</p><p>The reason was a string of sync failures.</p>', ask: [{ q: 'When were shared folders removed and why?', exit: [0], has: ['2021', 'sync failures'] }] },
  nobecause: { html: '<title>Changelog</title><h1>Changelog</h1><p>Shared folders were removed in 2021.</p>', ask: [{ q: 'When were shared folders removed and why?', exit: [3], has: ['2021', 'why'] }] },
  // two things in one question: each needs its own figure, and half an answer says which half
  both: { html: '<title>Ferry</title><h1>Fares</h1><h2>Bicycles</h2><p>A bicycle travels for 6 EUR.</p><h2>Cars</h2><p>A car travels for 38 EUR.</p>', ask: [{ q: 'How much are bicycle and car tickets?', exit: [0], has: ['6 EUR', '38 EUR'] }, { q: 'How much does it cost to bring a bicycle versus a car?', exit: [0], has: ['6 EUR', '38 EUR'] }] },
  onehalf: { html: '<title>Ferry</title><h1>Fares</h1><p>A car travels for 38 EUR.</p>', ask: [{ q: 'How much are the Car and Lorry tickets?', exit: [3], has: ['38 EUR', 'PARTIAL', 'Lorry'] }] },
  rows: { html: '<title>Kód</title><h1>Otevírací doba</h1><table><tr><th>Období</th><th>Otevřeno</th></tr><tr><td>Duben</td><td>9.00–16.30</td></tr><tr><td>Červen</td><td>8.00–19.30</td></tr><tr><td>Červenec</td><td>8.00–20.30</td></tr></table><h2>Pokladna</h2><p>Duben: pokladna je otevřena do 15.45.</p>', ask: [{ q: 'Kdy je otevřeno v dubnu a kdy v červnu?', exit: [0], has: ['9.00–16.30', '8.00–19.30'] }] },
  // the figure belongs to somebody else
  neighbour: { html: '<title>Lenses</title><h1>Lenses</h1><p>Corvid reaches a focal length of 85 mm. Magpie has a new strap.</p>', ask: [{ q: 'What is the focal length of Magpie?', exit: [1] }, { q: 'What is the focal length of Corvid?', exit: [0], has: ['85 mm'] }] },
  // how a question is put does not have to be on the page. what it asks about does
  wording: { html: '<title>Queue service</title><h1>Limits</h1><p>A worker does not accept jobs larger than 48 MB.</p><p>Reports are answered within 36 hours by email.</p><p>pip install quietqueue</p><table><tr><th>Plan</th><th>Age</th><th>Team</th></tr><tr><td>Ada Finch</td><td>52</td><td>Storage</td></tr></table>', ask: [{ q: 'How quickly are reports answered by email?', exit: [0], has: ['36 hours'] }, { q: 'Which pip command installs quietqueue itself?', exit: [0], has: ['pip install quietqueue'] }, { q: 'How old is Ada Finch and what team does the page list?', exit: [0], has: ['52', 'Storage'] }, { q: 'How quickly are weekend reports answered by phone?', exit: [1, 3] }] },
  mountain: { html: '<title>Mount Orrin</title><h1>Mount Orrin</h1><table><tr><th colspan=2>Highest point</th></tr><tr><th>Elevation</th><td>2,318 m (7,605 ft)</td></tr></table><h2>Routes</h2><p>The north route starts at 1,120 metres and climbs past a hut at 1,840 metres.</p>', ask: [{ q: 'What elevation does the infobox list for Mount Orrin in metres?', exit: [0], has: ['2,318 m'] }] },
  dotted: { html: '<title>Buffer (Library 4)</title><h1>Class Buffer</h1><h2>Methods</h2><dl><dt>drained()</dt><dd>Returns true once every byte has been written.</dd><dt>size()</dt><dd>Returns the number of bytes.</dd></dl>', ask: [{ q: 'When does Buffer.drained return true?', exit: [0], has: ['every byte has been written'] }, { q: 'When does Socket.drained return true?', exit: [1] }] },
  greater: { html: '<title>indent</title><h1>indent</h1><p>Lines move to the right when n &gt; 0: n tabs are put in front of every one.</p><p>When n is negative, tabs are taken away.</p>', ask: [{ q: 'What happens when n is greater than 0?', exit: [0], has: ['n tabs are put in front'] }] },
  fallback: { html: '<title>Cache</title><h1>Cache</h1><p>Used without arguments, the wrapper keeps its default value of 64 calls.</p>', ask: [{ q: 'How many calls does the wrapper keep by default?', exit: [0], has: ['64'] }] },
  entities: { html: '<title>Statek</title><h1>Otev&iacute;rac&iacute; doba</h1><table><tr><th>M&ecaron;s&iacute;c</th><th>Otev&rcaron;eno</th></tr><tr><td>z&aacute;&rcaron;&iacute;</td><td>7:15 &ndash; 17:45</td></tr></table><p>Gr&ouml;&szlig;e: &frac12; ha</p>', ask: [{ q: 'Od kolika do kolika je otevřeno v září?', exit: [0], has: ['září', '7:15 – 17:45'] }] },
  needphone: { html: '<title>Join</title><h1>Join</h1><p>You need a phone number to create an account.</p>', ask: [{ q: 'Do I need a phone number to create an account?', exit: [0], has: ['need a phone number'] }] },
  // nothing is printed that the page does not have: no keys of a data file, no heading twice
  faqdata: { html: '<title>Support</title><h1>Support</h1><p>Welcome.</p><script type="application/ld+json">{"@type":"FAQPage","mainEntity":[{"@type":"Question","name":"When can I remove the installer?","acceptedAnswer":{"@type":"Answer","text":"You can remove the installer once setup has finished."}},{"@type":"Question","name":"Is it free?","acceptedAnswer":{"@type":"Answer","text":"Yes, it is free."}}]}</script>', ask: [{ q: 'When can I remove the installer?', exit: [0], has: ['once setup has finished'], lacks: ['@type', 'acceptedAnswer'] }] },
  spans: { html: '<title>Releases</title><h1>Releases</h1><table><thead><tr><th>Name</th><th>Year</th><th colspan=2>Links</th></tr></thead><tbody><tr><td>Osprey 3.1</td><td>2014</td><td>Notes</td><td>Photos</td></tr><tr><td>Osprey 3.2</td><td>2016</td><td>Notes</td><td>Photos</td></tr></tbody></table>', ask: [{ q: 'In which year was Osprey 3.2 published?', exit: [0], has: ['Osprey 3.2 | 2016'], lacks: ['Links | Links'] }] },
  // the sentence that answers, not one that merely shares its words
  stems: { html: '<title>Limits of Marble</title><h1>Limits of Marble</h1><p>When memory gets short at run-time, a call to the marble_limit(vault) interface is how the number of open vaults is lowered.</p><p>The size of a vault is fixed when it is made.</p>', ask: [{ q: 'Which interface lowers the number of open vaults at run-time?', exit: [0], has: ['marble_limit(vault)'] }, { q: 'What is the size and range of a vault?', exit: [1, 3] }] },
  switchoff: { html: '<title>Options</title><h1>Options</h1><dl><dt>--prior-notice</dt><dd>Sends a notice first. To disable it again, pass --no-prior-notice.</dd><dt>--quiet</dt><dd>Prints nothing.</dd></dl>', ask: [{ q: 'How do I switch --prior-notice off again?', exit: [0], has: ['--no-prior-notice'] }] },
  modes: { html: '<title>Modes</title><h1>Modes</h1><ul><li>\'rx\': Open for reading, fail if it is locked.</li><li>\'rx+\': Open for reading and writing in step.</li></ul><p>The mode may be left out.</p>', ask: [{ q: "What does the 'rx+' mode do?", exit: [0], has: ['reading and writing in step'] }] },
  nameorigin: { html: '<title>Quillon</title><h1>Quillon</h1><p>Quillon can be installed from the package list.</p><p>Quillon prints one line per run.</p><h2>Origin of the name</h2><p>The name Quillon was chosen after the guard of a sword.</p>', ask: [{ q: 'Where does the name Quillon come from?', exit: [0], has: ['guard of a sword'] }] },
  buffers: { html: '<title>Pipes</title><h1>Pipes</h1><h2>Example</h2><pre>inbox = pipe(Buffer, 100)\nwhen inbox { full: wait() default: send(new Buffer) }</pre><h2>Pipes</h2><p>A number after the type, which may be left out, is the buffer size of the pipe. The default is zero, and such a pipe is unbuffered.</p>', ask: [{ q: 'What is the default buffer size of a pipe?', exit: [0], has: ['The default is zero'] }] },
  howold: { html: '<title>The Tea Table</title><h1>The Tea Table</h1><p>“That cost us two days!” groaned Barnaby, and put the watch away.</p><p>Olive, who was seven years old, said nothing.</p>', ask: [{ q: 'How old is Barnaby?', exit: [1, 3] }, { q: 'How old is Olive?', exit: [0], has: ['seven years old'] }] },
  whodid: { html: '<title>The Long Lunch</title><h1>The Long Lunch</h1><p>On most afternoons they had to nudge the sleepy clerk before he would answer.</p><p>“Somebody nudge the clerk!” the Baron called across the room.</p><p>The clerk had his head on the desk until, nudged by the Printer, he sat up and finished the sum.</p>', ask: [{ q: 'Who nudged the clerk?', exit: [0], has: ['nudged by the Printer'] }] },
  nobodysaid: { html: '<title>Vaultly storage</title><h1>Vaultly storage</h1><p>Built on the Vaultly foundation, plus faster disks.</p><p>Vaultly plans and builds its own racks.</p>', ask: [{ q: 'Who founded Vaultly?', exit: [1, 3] }] },
  productwide: { html: '<title>COMPACT</title><h1>COMPACT</h1><p>COMPACT writes the file of Pebble anew, without its gaps.</p><p>Removing rows from Pebble does not make its file smaller, since the empty pages stay.</p><p>The Pebble library copies everything to a new file first.</p><p>Version 4.12.0 brought the ability to compact attached files. Until then the name had no effect.</p>', ask: [{ q: 'Since which Pebble version can attached files be compacted?', exit: [0], has: ['4.12.0'] }] },
  acronym: { html: '<title>Automatic keys</title><h1>Automatic keys</h1><p>Sites inside the house need nobody from outside: Hatch is its own signing authority (SA) there and stores it on the disk.</p><p>For public names Hatch asks an outside SA for the keys, and that is Oakmark or Fernseal.</p>', ask: [{ q: 'Which signing authorities does Hatch use for public names?', exit: [0], has: ['Oakmark or Fernseal'] }] },
  syntaxrows: { html: '<title>Module relay</title><h1>Module relay</h1><table><tr><th>Syntax:</th><td>relay_spool path [level1 [level2]];</td></tr><tr><th>Default:</th><td>relay_spool spool;</td></tr></table><p>Names the place where files wait on their way. It can be split into subdirectories, up to three-level ones.</p><table><tr><th>Syntax:</th><td>relay_wait time;</td></tr><tr><th>Default:</th><td>relay_wait 60s;</td></tr></table><p>Sets how long a relay may take.</p>', ask: [{ q: 'How many levels of subdirectories can relay_spool use?', exit: [0], has: ['three-level'] }] },
  sectionnumber: { html: '<title>Number types</title><h1>8.1. Number types</h1><table><tr><th>Name</th><th>Size</th></tr><tr><td>tinyint</td><td>2 bytes</td></tr></table><h2>8.1.1. Whole numbers</h2><p>Generally the wider types are the better choice, and the tinyint type is used if disk space is short.</p>', ask: [{ q: 'When is the tinyint type generally used?', exit: [0], has: ['if disk space is short'] }] },
  scattered: { html: '<title>Murmur terms</title><h1>Murmur terms</h1><p>Murmur is for people of thirteen and older. When you sign up, one or more text messages bring you a code. Your number is kept with the account. Nothing of it is for sale. Your carrier may charge you. How all this works is written in our policy, which you should read.</p><h2>Privacy</h2><p>Murmur cannot read your messages.</p>', ask: [{ q: 'Can Murmur read my messages?', exit: [0], has: ['cannot read your messages'] }] },
  czforms: { html: '<title>Kamenná hora – Wikipedie</title><h1>Kamenná hora</h1><p>Z vrcholu Kamenné hory vybíhají čtyři hřebeny. V roce 1944 byla k obci připojena osada Lhotka a v roce 1960 osada Důl.</p><p>Cesta původní lanovkou na vrchol trvala 20 minut.</p><p>Na jednu vstupenku se dostanete do každé expozice, jen na výstavu Skřítci ne.</p>', ask: [{ q: 'Ve kterém roce byla k obci připojena Lhotka?', exit: [0], has: ['1944'] }, { q: 'Kolik hřebenů vybíhá z vrcholu?', exit: [0], has: ['čtyři hřebeny'] }, { q: 'Jak dlouho trvala cesta původní lanovkou na vrchol?', exit: [0], has: ['20 minut'] }] },
  breadcrumbs: { html: '<title>Renew a permit</title><h1>Renew a permit</h1><p>Send the old permit with your form.</p><script type="application/ld+json">{"@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"Home"},{"@type":"ListItem","position":3,"name":"Permits"}]}</script>', ask: [{ q: 'How many pages does a permit have?', exit: [1, 3], not: ['ListItem'] }] },
  atmost: { html: '<title>Shelf limits</title><h1>Shelf limits</h1><p>Shelf 4.0 holds 30 boxes in the sample store.</p><p>A shelf cannot have more than 1600 boxes.</p>', ask: [{ q: 'How many boxes can a shelf have at most?', exit: [0], has: ['1600'] }] },
  atleast: { html: '<title>Raccoon FAQ</title><h1>Raccoon FAQ</h1><p>With --cache 1G the memory cache is set to 1 GB, which does not mean Raccoon will need that memory.</p>', ask: [{ q: 'How much memory does Raccoon need at minimum?', exit: [1, 3] }] },
};
