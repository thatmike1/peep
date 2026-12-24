// words that belong to one matter of everyday life, as a thesaurus files them. they do not mean the same: a stair is not a
// floor. so a match here only says that a passage may well be about what was asked, and never that it answers.
import { stem } from './lex.js';
const FIELDS = `pay free gratis toll cheap expensive price cost fee charge rate tariff fare bill invoice expense money amount rent payment paid
refund reimburse return repay compensate payout back release
discount reduce reduction concession cheaper off half voucher coupon sale
deposit advance block hold guarantee security
include free part extra additional supplement surcharge cover
misplace mislay lose lost find found missing
cancel withdraw terminate quit leave end stop notice revoke unsubscribe expire
pause freeze suspend interrupt hold resume break
join enrol enroll register registration signup sign subscribe subscription apply member membership admission enter participate participant attend attendee seat place
reserve book order arrange appointment schedule advance
buy purchase order shop sell sale store sold
rent hire borrow lend lease loan
open close shut hour start end begin finish until late last
enter entry entrance admission access gate door in
latest last until deadline late till
plan membership contract subscription tariff basic premium
visit visitor guest tourist customer client user
allow permit forbid ban prohibit permission may welcome rule restrict
child kid baby toddler infant minor junior son daughter young under age
adult senior pensioner elderly old age over
disabled wheelchair accessible accessibility step barrier lift ramp
stair step floor storey level ladder climb
job work profession occupation career employ trade engineer carpenter teacher doctor farmer
marry wife husband spouse wedding partner divorce widow
parent father mother son daughter brother sister child family
born birth birthplace native nationality citizen origin country
die death dead pass kill cause life lives illness disease cancer pneumonia heart buried funeral
study university school college degree graduate education student
award prize medal honour honor win won receive
publish appear release issue print edition book novel debut first
write author writer novel poem text
film movie direct director screen adapt cinema
found establish create set build start origin founder
build construct construction erect architect engineer design complete built finish
own owner belong property company
destroy demolish fire burn ruin collapse
animal dog cat pet horse puppy leash
feed food meal eat diet lunch dinner breakfast restaurant cafe snack drink
linen sheet towel bed blanket pillow
sleep night overnight bed room stay accommodation hotel camp tent
travel train bus tram metro station stop line transport public ferry route reach
car park parking garage drive vehicle motor
bike bicycle bicycl cycle rider helmet
walk hike path trail route foot
swim bath bathe pool beach shore water
boat ship canoe rowing sail harbour ferry
sick ill medical hospital doctor treatment injury injured hurt accident health
insurance insure cover claim policy damage loss
steal stolen theft thief lost lose loss missing
bag luggage baggage suitcase backpack belongings
reception desk front office counter staff lobby
checkout check-out check-in checkin check arrive arrival leave departure depart room key late
blind sight eye see glasses deaf hearing
freezer freeze frozen fridge cool
document identity id card passport licence proof certificate
photo picture photograph camera film image tripod drone
clean wash wipe dust hygiene maintain maintenance
repair fix broken fault defect damage warranty replace
throw waste garbage trash rubbish bin dispose recycle collect pickup empty
garden plant grow soil seed flower tree grass leaf
cook bake oven boil recipe heat
weather rain snow wind storm temperature cold warm
clothes wear shoe jacket dress coat equipment gear
size big large wide width height length depth dimension measure maximum
heavy weight weigh load kilogram
fast speed quick per minute rate
traffic vehicle car lorry truck van motor transport
hot heat warm temperature oven boil degree cold
fine penalty fee late charge punish
bring take carry need require wear own
long duration last take time minute hour week
many result item entry record page list
number count total maximum most limit up capacity
people person participant visitor passenger member guest group
send ship deliver delivery post parcel dispatch mail
contact phone call email reach address write number
location address find where situated street lane road near
complain complaint problem report support help issue
light lamp blink flash steady indicator led colour
power battery charge adapter voltage electric plug energy
connect connection wireless wifi wi-fi bluetooth usb network cable
install setup download run deploy launch
update upgrade version release change new migrate
remove delete drop erase uninstall purge
replace instead substitute successor alternative
save store keep write log directory folder file location path
require need must necessary minimum mandatory
support compatible work supported
parallel concurrent simultaneous together side once worker thread job
error fail failure crash message warning code
password login account sign user credential
secure security encrypt protect safety
license licence copyright open source
test check verify try inspect trial sandbox demo environment
teach teacher instructor trainer lecturer tutor lead course class lesson
course class lesson workshop training seminar
exam test pass grade certificate
rule condition term regulation policy
danger risk hazard safe warning
video film clip movie recording
short brief introduction intro overview
elsewhere another other different
gift present voucher card
area cover square surface size
deep depth deepest
high height tall altitude elevation metre
inhabitant population people live resident
language speak translate english
winter summer season spring autumn month
platit zdarma cena stát stojí poplatek ceník sazba účtovat zaplatit peníze
vrátit vrácení vracet storno zpět náhrada
sleva levnější zvýhodněný poloviční
záloha kauce jistina
zahrnout cena zdarma součást navíc příplatek
zrušit storno odhlásit ukončit výpověď
rezervovat rezervace objednat objednávka předem zamluvit
půjčit půjčovna zapůjčit pronájem pronajmout půjčovné
otevřít otevřeno zavřít zavírat zavřeno provoz hodina denně otevírací
dítě děti rodina junior mládež
senior důchodce dospělý
pes zvíře kočka mazlíček vodítko
dovolit povolit zakázat zákaz smět možno
doprava autobus vlak tramvaj zastávka linka spoj
parkovat parkoviště parkování auto
převézt převoz odvoz odvézt doprava dovoz doručit
zavazadlo batoh taška kufr
jídlo oběd večeře snídaně restaurace občerstvení
spát nocleh ubytování pokoj noc postel
narodit narození rodiště
zemřít smrt úmrtí zahynout
postavit výstavba stavba vybudovat architekt
adresa sídlo najít ulice kde nacházet
kontakt telefon zavolat volat email
přihlásit přihláška registrace zápis zapsat
ztratit ztráta ukrást krádež
poškodit oprava reklamace opravit závada
kapacita osoba účastník počet
délka trvat doba minuta hodina`.split('\n').map(l => l.split(' ').map(stem));
const BY = new Map(); FIELDS.forEach((f, i) => { for (const w of f) BY.set(w, [...(BY.get(w) || []), i]); });
// too general to say what something is about
const VAGUE = new Set('in off up over last first new new most open per other once live part set run work change cover start end stop take time number place hold under together old number together near'.split(' ').map(stem));
const memo = new Map();
export function field(key) { let r = memo.get(key); if (!r) { r = new Set((BY.get(key) || []).flatMap(i => FIELDS[i]).filter(w => w !== key && !VAGUE.has(w))); memo.set(key, r); } return r; }
