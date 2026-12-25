// everyday words that ask for the same thing. a question is seldom worded like the page, and this is what is known about that without
// a model: one line is one idea, and a match through it counts less than the word itself. nothing here knows a site or a subject.
import { stem } from './lex.js';
const LINES = `find found discover discovered discovery detect spot identify identified
arrive arrival reach introduce introduced bring brought enter came
free unpaid gratis complimentary nothing pay paid cost costs charge price fee
pay paid payment charge charged bill billed billing cost costs price priced fee fees pricing expense
expensive pricey costly dear
cheap cheaper cheapest low-cost inexpensive affordable discount discounted reduced save saving
refund refunded reimburse reimbursed money-back return returned
token credential authenticated authentication authorization key login
anonymous unauthenticated unauthorized logged-out guest
undo abort revert rollback reverse cancel restore reset
stop halt end ended terminate terminated abort quit cease finish kill exit
start begin launch commence initiate boot initial
happen occur occurs result effect consequence
break broken fail fails failure failed crash corrupt malfunction error
work works working supported compatible function functions operate runs
old outdated obsolete deprecated legacy former previous earlier
new newer newest latest current recent modern updated
replace replaced replacement substitute successor supersede superseded instead
big large huge size sized dimension dimensions
small tiny little minimal compact
fast quick quickly rapid speed speedy performance
slow slowly slower sluggish delay lag latency
many number count total amount quantity
most maximum max highest largest greatest top upper
least minimum min lowest smallest lower
exceed exceeded over above beyond surpass more
under below less fewer beneath
limit limits limited cap ceiling quota restriction restricted threshold
allow allowed permit permitted may can enable acceptable okay ok
forbid forbidden prohibit prohibited disallow banned must-not illegal refuse
required require mandatory must needed necessary obligatory compulsory
optional voluntary may-be-omitted not-required
own personal private individual self
company organisation organization firm business corporation vendor provider
staff employee employees worker workers personnel people team
boss head chief ceo director leader manager president chair chairman chairwoman chairperson
vede vedoucí ředitel ředitelka šéf předseda předsedkyně jednatel
leitet leiter leiterin leitung vorsitz vorsitzender vorsitzende vorstand chef chefin
carry carries load loads payload capacity hold holds
maintainer maintained maintain maintains looks responsible owner
author wrote written writer creator created by
status state condition progress stage
resolved solved closed fixed done completed settled
say said state stated claim claimed argue argued according comment commented
explain explained explanation describe described clarify
suggest suggested recommend recommended recommendation advise advice propose proposed should
recommend recommended recommendation pick choice verdict favourite favorite
disagree disagreement dispute disputed object objection criticise criticism against oppose
agree agreement support endorse favour favor
reason because cause caused why due motivation rationale
benefit benefits advantage advantages pro pros strength upside
drawback drawbacks disadvantage disadvantages con cons weakness downside limitation caveat catch
difference differ different differs distinction versus unlike compared contrast
same identical equal equivalent alike
part parts component components section piece element elements
keep kept retain retained preserve store stored hold remain
delete deleted remove removed erase erased wipe wiped drop purge destroy
hide hidden conceal invisible
show display shown appear visible
send sent transmit deliver delivered submit submitted dispatch post
receive received get obtain accept
buy purchase purchased order ordered acquire
sell sold sale sales
left remaining available availability stock remains leftover
copies copy units unit items item instances
make made build built construct constructed create created produce produced manufacture
change changed modify modified modification alter edit edited update updated adjust
add added insert include included append extra additional
choose choice select selected selection pick option
use used usage using utilise utilize
download downloading downloaded egress outbound outgoing fetch transfer
upload uploading uploaded ingress inbound incoming
storage store space disk capacity
memory ram
website site web webpage page homepage
traffic visitors visits hits requests load
visitor visitors guest guests tourist user users
customer customers client clients buyer subscriber subscribers user
kid kids child children minor minors young
adult adults grown grown-up mature
senior seniors elderly older pensioner
man men male
woman women female
car cars vehicle vehicles automobile
bike bicycle cycle
motorbike motorcycle scooter
plane aircraft flight airplane
drive driving drove motorist
live lives living reside inhabit home habitat
born birth birthplace
die died dies dead death deceased passed
married wife husband spouse marriage wed
parents mother father parent daughter son child
disease illness sick condition disorder
medicine drug drugs medication pill pills tablet tablets dose
doctor physician gp clinician
hurt pain painful harm injury injured
bite bitten bites bit
drink drinking alcohol beer wine
eat eating food meal
beach shore coast
mountain peak summit hill
tall height high elevation altitude
deep depth
wide width broad
long length duration lasts last lasting
heavy weight weigh weighs mass
hot warm temperature heat
cold cool freezing
open opens opening opened hours
close closes closed closing shut shuts
today now currently current present
soon shortly immediately right-away instantly promptly
yearly annual annually year years per-year
monthly month months per-month
weekly week weeks
daily day days per-day every-day
hourly hour hours per-hour
until till deadline expire expires expiry expiration end
support supported supports maintenance maintained security-support
version versions release releases released edition
publish published publication issue issued released
fix fixed fixes patch patched repair repaired bugfix resolve
bug defect issue problem fault
install installed installing installation setup set-up
run running execute executed launch invoke
command commands instruction cli
flag flags option options switch parameter argument
setting settings configuration config configure configured preference
default defaults by-default standard out-of-the-box preset
language languages tongue
write writes written writing
read reads reading
test tests testing check verify validate
password passwords passphrase secret pin
safe safety secure security protected protection
privacy private confidential
encrypt encrypted encryption
share shared sharing
law legal legally statute regulation
rule rules policy policies regulation guideline
fine penalty penalties punishment punished sanction
tax taxes taxation duty vat levy
rent lease hire rental
ticket tickets pass passes admission entry entrance
form forms application document paperwork
apply applying applied application request
photo photograph picture image
size-of dimensions measure measures measurement measuring
win won wins award awarded awards prize medal
study research paper trial experiment
result results outcome finding findings score
strong strength powerful intensity magnitude
earthquake quake tremor seismic
rank ranked ranking position place
city town municipality
country nation state countries
capital seat
money currency cash coins banknotes
card cards credit debit
bank banks banking
hardware machine machines gpu gpus processor cpu
train trained training
parallel concurrently simultaneously concurrent
wait waits waiting delay pause
retry again repeat repeated retries
skip skipped ignore ignored ignoring omit omitted bypass
silent silently quiet quietly suppress suppressed
match matches matching correspond
whitespace space spaces blank
empty blank null missing none zero
full filled exhausted out-of
twice double doubled two
half halves fifty-percent
once single one-time
hack hacked compromise compromised breach attack attacker
steal stolen theft lost
house building home apartment
road street route way
name named called title known
nickname alias codename codenamed
mean means meaning definition defined refers denotes
example examples instance sample e-g
picture-of diagram figure chart illustration
contact phone telephone email call reach
job work occupation profession career
school university college education
learn learned study
begin-with prefix leading starts start
end-with suffix trailing ends
order ordering sequence sorted sort sorting
unsorted disorder shuffle
random randomly randomised randomized
connect connection connected connecting link
disconnect disconnected disconnection
page pages sheet sheets
line lines row rows
column columns field fields
heading headings header headers title titles
signature syntax parameters arguments usage
example examples sample samples snippet demo illustration
disagree disagreement debate dispute controversy controversial criticism critics argue argued argument flame war oppose
agree agreement consensus support favour
reward incentive bonus prize payment
consist consists comprise comprises include includes contain contains made composed
left remaining remains rest
deadline due closes until latest
author written wrote writer by
found founded founder founders established started created
invent invented inventor created creator designed`;
const IDEAS = new Map();
for (const l of LINES.split('\n')) { const s = [...new Set(l.split(' ').filter(w => !w.includes('-')).map(w => stem(w)))]; for (const a of s) { if (!IDEAS.has(a)) IDEAS.set(a, new Set()); for (const b of s) if (a !== b) IDEAS.get(a).add(b); } }
const NONE = new Set();
export const concepts = key => IDEAS.get(key) || NONE;
// the same word written another way: a figure in letters, a unit or a word cut short. these count as the word itself
const WRITTEN = `kb kilobyte|mb megabyte|gb gigabyte|tb terabyte|pb petabyte|kib kibibyte|mib mebibyte|gib gibibyte|km kilometre kilometer|cm centimetre centimeter|mm millimetre millimeter|kg kilogram kilo|lb pound|hr hour|min minute|sec second|ms millisecond|yr year|ghz gigahertz|mhz megahertz|kwh kilowatt-hour|jan january|feb february|mar march|apr april|jun june|jul july|aug august|sep sept september|oct october|nov november|dec december|mon monday|tue tues tuesday|wed wednesday|thu thur thurs thursday|fri friday|sat saturday|sun sunday|1 one|2 two|3 three|4 four|5 five|6 six|7 seven|8 eight|9 nine|10 ten|11 eleven|12 twelve|20 twenty|100 hundred|1st first|2nd second|3rd third|4th fourth|5th fifth|config configuration|docs doc documentation|info information|max maximum|app application|repo repository|auth authentication|env environment|db database|js javascript|ts typescript|py python|k8s kubernetes|arg argument|param parameter|dir directory|pkg package|lib library|dev development developer|prod production|spec specification|admin administrator|ops operations|vs versus|approx approximately|est established|dept department|govt government|univ university|intl international|temp temperature|avg average|qty quantity|num number|tel telephone phone|addr address|photo photograph|bike bicycle|fridge refrigerator|usa us states|uk britain|eu european|percent percentage`, SAME = new Map();
for (const g of WRITTEN.split('|')) { const s = [...new Set(g.split(' ').map(w => /^\d+$/.test(w) ? w : stem(w)))]; for (const a of s) { if (!SAME.has(a)) SAME.set(a, new Set()); for (const b of s) if (a !== b) SAME.get(a).add(b); } }
export const written = key => SAME.get(key) || NONE;

// words that pick one case out of several: when, for whom, on what side, of what kind. a page that never uses the word tells of the cases
// it knows, and an "evening cruise" is not answered by the cruise at noon. a verb or a thing by another name is no such word
const NARROWS = new Set(`morning afternoon evening night nightly noon midnight weekend weekday holiday summer winter spring autumn season seasonal today tomorrow yesterday tonight early late worldwide global national regional abroad foreign online offline indoor outdoor child children kid baby infant toddler teenager adult senior pensioner student pupil member guest resident citizen tourist beginner pregnant disabled wheelchair group family couple single double triple private public commercial personal nonprofit business free paid used second-hand left right upper lower front rear back mobile desktop tablet male female kosher halal vegan vegetarian gluten accident emergency extra additional other another average median typical annual monthly weekly daily hourly cheque check cash card`.split(/\s+/).map(stem));
export const narrows = key => NARROWS.has(key);
