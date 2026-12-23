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
};
