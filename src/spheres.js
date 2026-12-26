// words that belong to one sphere of life: "snack" and "kiosk", "wheelchair" and "lift", "deadline" and "by 30 april". they do not mean the
// same, so a line is never called an answer for that. they only tell which line of a short page a question may have been about when none
// uses its words. one line is one sphere, "*" stands for any ending. english, czech, german, french and spanish side by side
const LINES = `eat* ate food meal* breakfast* lunch* dinner* supper snack* hungry kiosk* caf[eé]* restaurant* canteen catering kitchen* sandwich* cake* menu bistro buffet pizza* bakery bread ice-cream refreshment* vegetarian* vegan* j[ií]dl* j[ií]st sn[ií]s* sníd* oběd* obč?erstven* bufet* restaurac* kavárn* hospod* kuchyn* essen frühstück* mittag* abendessen imbiss* küche* verpfleg* gaststätte* hunger manger repas petit-déjeuner déjeuner dîner restauration cuisine faim comer comida desayuno almuerzo cena cocina hambre
drink* thirst* water coffee tea beer wine juice lemonade bar pub tap-water drinkable kiosk* pít pití vod[aouy] káv[aouy] čaj* piv[oa] n[aá]poj* trink* getränk* wasser kaffee bier wein boire boisson* eau café vin beber bebida* agua
sleep* slept bed beds bunk* overnight accommodat* bedroom* mattress* sleeping-bag* hostel* hotel* cabin* dormitor* spát sp[ií]* postel* nocleh* ubytov* přespat přenoc* lůžk* schlaf* bett betten übernacht* unterkunft dormir fr:lit fr:lits hébergement couchage nuit* cama* aloj* noche*
toilet* restroom* bathroom* loo loos lavator* wc washroom* záchod* toalet* toilette* klo sanitär* toilettes sanitaires aseo* baño* servicios
shower* bath* wash* soap hair-dryer* sauna sprch* koupeln* umýt um[ýy]v* dusche* duschen waschen de:bad douche* laver ducha* lavar*
laundry washing-machine* tumble* launderette prádl* pračk* wäsche waschmaschine* lessive lave-linge lavandería lavadora
towel* linen* bedding sheets duvet* blanket* pillow* ručník* povlečen* lůžkovin* peřin* handtuch handtücher bettwäsche decke* kissen serviette* draps couverture* toalla* sábana* manta*
wear* wore clothes clothing dress* cloth* shoe* boot* sandal* trainers apron* jacket* coat* glove* hat hats helmet* trousers outfit* gear obleč* oblék* bot[ayu] obuv* přezůvk* anzieh* kleid* schuh* stiefel jacke* helm* fr:porter vêtement* chaussure* tenue casque ropa zapato* calzado casco
luggage leave-my-\\w+ bag bags suitcase* rucksack* backpack* locker* cloakroom* belongings valuables padlock* zavazad* kufr* batoh* skříňk* šatn* úschovn* gepäck* koffer rucksack schließfach schließfächer garderobe* bagage* valise* consigne casier* vestiaire* equipaje maleta* taquilla* consigna lock(?:s|er|ers|ing|ed)?
park parks parking parked car cars van vans vehicle* garage* driv* motorist* carpark* parkov* zaparkovat aut[oaeu] autem auty garáž* parkplatz parkplätze parken auto autos anfahrt stationne* voiture* aparca* coche* estaciona*
bus buses train trains tram* metro underground station* public-transport timetable* railway* taxi* get-there get-to-you autobus* vlak* tramvaj* zastávk* nádraž* mhd bahn* zug züge haltestelle* bahnhof* öffentliche* öpnv anfahrt gare arrêt* transports-en-commun tren* estación autobús parada* transporte*
bike* bicycl* cycl* kol[aoe] kolem cyklo* fahrrad* fahrräder de:rad räder vélo* bicyclette* bici* bicicleta*
walk* foot hike* hiking path* trail* on-foot pěš* chůz* stezk* zu-fuß fußweg* wander* à-pied marche* sentier* a-pie caminar* sendero*
boat* canoe* kayak* ferry ferries sail* harbour harbor row rowing lo[dď]* cs:lodi loď* kajak* trajekt* de:boot boote fähre* segel* bateau* canoë* barco* canoa*
fly flight* plane* airport* airline* cs:let cs:let[yu] leti[sš]t* letad* flug* flüge flughafen fr:vol fr:vols avion* aéroport vuelo* avión aeropuerto
wheelchair* accessib* disabled disabilit* step-free ramp ramps lift lifts elevator* stairs staircase* steps pram prams pushchair* stroller* buggy buggies mobility bezbariér* vozíčk* kočár* výtah* schod* rollstuhl* barrierefrei* kinderwagen aufzug fahrstuhl stufen treppe* fauteuil* handicap* ascenseur* poussette* escalier* silla-de-ruedas ascensor* cochecito* escalera*
pet pets dog dogs puppy puppies cat cats animal* muzzle* leash* on-a-lead on-the-lead guide-dog* pes ps[aieuů]* psem psy koč[ek]* zvíř* mazlíč* vodítk* hund* katze* de:tier de:tiere haustier* leine maulkorb chien* fr:chat fr:chats animaux animal laisse perro* gato* mascota* animales es:correa
hen hens chicken* cockerel* rooster* poultry duck ducks goose geese slepic* kohout* drůbež* huhn hühner hahn poule* coq gallina* gallo*
horse* pony ponies riding stable* saddle* kůň kon[ěií]* jízdárn* pferd* reiten cheval chevaux caballo*
child* kids son daughter* toddler* bab(?:y|ies) infant* under-?\\d+s? year-old* grandchild* family families minors nephew* niece* dít* dět* syn* dcer* rodin* de:kind kinder* sohn tochter baby* familie* enfant* fils fille* bébé* famille* niñ* hij[oa]s? bebé* familia* kid
teen* adolescent* school-age pupil* student* schoolchild* study studies studying universit* žák* schüler* jugendlich* étudiant* élève* estudiante* alumn*
senior* pensioner* retired elderly over-?6\\d older-people důchod* rentner* senioren retraité* jubilad* mayores
adult* grown-?up* accompan* supervis* unaccompanied alone on-(?:my|his|her|their)-own by-(?:my|him|her)self dospěl* doprovod* sám cs:sama cs:sam[iy] erwachsene* begleit* allein* adulte* accompagn* seul* solo sola adulto* acompañ*
group* party-of school-class* skupin* gruppe* groupe* grupo*
smok* cigarette* cigar* vape vaping tobacco kouř* cigaret* rauch* zigarette* fume* fumer fuma* cigarrillo*
fire fires bonfire* campfire* barbecue* bbq grill* firewood wood logs burn* stove* candle* matches oheň ohn[iě]* ohništ* táborák* gril* dřev* dříví spálit pálit svíč* feuer* lagerfeuer grillen holz kamin* kerze* feu feux bois bougie* fuego* hoguera* barbacoa* leña vela*
swim* swam bath* pool pools lido pond lake sea beach* lifeguard* armband* dip koup* plav* bazén* rybník* jezer* schwimm* baden bad de:see teich strand nage* nager baign* piscine* fr:lac fr:plage* nadar baña* piscina* lago playa*
photo* camera* picture* film* video* drone* selfie* foto* fotit fotk* natáč* dron* kamera* fotografier* bild bilder drohne* filmer photograph* appareil* cámara* grabar
music* sing* song* concert* instrument* notes choir* band audition* rehears* practise* practice* perform* hudb* zpív* zpěv* písn* koncert* cs:noty sbor* zkouš* musik* lied lieder konzert* noten chor probe* proben musique chant* chanson* répét* música cant* canción* concierto* ensay*
noise* nois* loud quiet* silen* hluk* hlučn* ticho tich[ýéá] klid* noční-klid lärm* de:laut leise ruhe* ruhig* bruit* calme silence ruid* silencio tranquil*
wi-?fi internet online offline signal network* connect* broadband reception hotspot* lan připojen* síť* síti wlan netz* empfang verbindung réseau* connexion hors-ligne es:red señal conexión sin-conexión
ios iphone* ipad* apple app-store
android* google-play samsung smartphone* phone phones mobile* telefon* handy handys téléphone* móvil*
windows pc laptop* desktop computer* mac macos linux počítač* notebook* rechner ordinateur* portable* ordenador*
electric* electricity power socket* plug* charg(?:e|er|ing)-(?:my|the|a|point|station)* charger* battery batteries usb voltage volt* zásuvk* elektř* proud nabíje* bateri* steckdose* strom akku* ladestation* prise* électricité batterie* recharge* enchufe* electricidad batería* cargador*
cash card cards credit* debit contactless cheque* paypal bank-transfer* invoice* pay pays paid payment* payable hotov* kart(?:a|ou|y) kartami platb* cs:plat[ií]* zaplat* převod* de:bar bargeld de:karte* kreditkarte* zahl* bezahl* überweis* rechnung espèces liquide fr:carte* paie* payer virement* efectivo tarjeta* es:pag[oau]* pagar transferencia*
refund* return* send-back send-it-back money-back give-back exchange* withdraw* vrát* vrac* vrácen* reklamac* rückgabe* zurück* umtausch* erstatt* rembours* retour* rendre échang* devol* reembols* cambi*
cancel* call-off called-off cannot-come can['’]t-come cannot-make-it can['’]t-make-it can-?['’]?t-come can-?['’]?t-make-it no-show* absent in-advance zruš* storn* odhlás* absag* stornier* abmeld* annul* décommand* anul*
late late(?:r|ness) miss missed misses delay* too-late pozdě zpožd* zmešk* nestih* verspät* verpass* retard* manqu* es:tarde retras* perder*
book* reserv* sign-?up sign-up signed-up regist* appointment* enrol* in-advance walk-?in* turn-up drop-?in* newcomer* rezerv* objedn* přihl[aá]* zapsat zaregistr* termín* buchen buchung* reservier* anmeld* termin* voranmeldung* réserv* inscri* rendez-vous sans-rendez-vous inscrib* cita* sin-cita
member* join* belong* newcomer* subscri* club* člen* vstoupit přidat-se mitglied* beitreten beitritt* verein* adhé* membre* socio* miembro*
move-in free-from vacant availab* from-when unoccupied nastěhov* volný-od k-dispozici einzieh* bezugsfrei frei-ab emménag* disponible* libre-à mudar*
lease* tenan* landlord* rent rents rental* let-out minimum-term contract* contractual notice-period nájem* nájm* pronaj* pronáj* smlouv* výpověd* miete* mieter* vermiet* mietvertrag* kündig* louer loyer* bail locat* alquil* contrato* inquilin*
hire* rent rents rental* borrow* lend* lent loan* equipment harness* půjč* vypůjč* výpůjč* leih* ausleih* verleih* miet* louer location* emprunt* prêt* alquil* prest*
deposit* bond security caution kauc[ei]* záloh* kaution* pfand* anzahlung* acompte* consigne fianza* depósito*
discount* reduc* concession* half-price voucher* coupon* slev* sníž* zlevn* ermäßig* rabatt* gutschein* réduc* demi-tarif fr:bon descuent* reducid* half-off pays?-half half-the-price cheaper
ticket* admission entry entrance* entrance-fee* fare fares get-in vstup* vstupn* lístek lístk* jízden* eintritt* karte* fahrkarte* entrée* billet* entrada* billete*
free-of-charge free gratis for-nothing donation* no-charge no-fee zdarma zadarmo bezplatn* dobrovoln* kostenlos* spende* umsonst gratuit* fr:don fr:dons donativo*
extra included includ* inclusive on-top additional* surcharge* materials utilities v-ceně zahrnut* příplat* navíc inklusiv* inbegriffen enthalten aufpreis zusätzlich* nebenkosten compris* inclus* supplément* en-sus incluid* suplement*
warrant* guarantee* guaranty záruk* garanc* garantie* gewährleist* garantía*
insur* cover-for liab* pojišt* pojist* versicher* haftpflicht assuran* segur[oa]s?
damag* broke* break* repair* mend* fix* faulty defect* restore* rozbi* poškoz* oprav* rozbit* kaputt* beschädig* reparier* reparatur* defekt* cassé* répar* abîm* panne* roto rota romp* repar* averi*
lost lose loses losing stolen theft misplace* forg[oe]t* left-behind lost-property replacement* ztra[tc]* ztrát* ukrad* zapomn* náhradn* verlor* verlier* gestohlen vergess* de:fund* ersatz* fr:perd* fr:vol[ée]* oubli* perdid* robad* olvid* perdí
key keys door doors gate gates door-code* access-code* unlock* let-in klíč* brán[aouy]* dveř* schlüssel* de:tor tür türen clé* clef* porte* portail llave* puerta* verja*
check-?in check-?out arriv* reception* late-arrival leave-the-room vacate příjezd* odjezd* přij(?:et|edu|íždí)* recepc* ubytovat anreise* abreise* rezeption* ankunft* arrivée* départ* réception llegada* salida* recepción
contact* get-in-touch reach-you call-you write-to call en:ring en:rings telephone phone-number* email e-mail address-for ask-at ask-for kontakt* napiš* zavol* volat volejte telefon* e-?mail* schreib* anruf* rufen melden fr:appel* écri* téléphon* joindre llam* escrib* teléfono correo
address* where-are-you where-is-it located location* find-you find-us street* road square lane directions situated adres[aeou]* ulic* náměst* sídl* adresse* straße* platz de:lage fr:rue fr:place adresse dirección calle plaza ubica*
help* support* staff assist* question* advice counter pomoc* pomůž* porad* obsluh* hilfe hilf* helfen beratung aide* assistance conseil* personnel ayud* asistencia
ill sick* illness* treat treats treated treatment* clinic* surgery vet vets veterinar* doctor* pain* ache* tooth* toothache hurt* injur* emergenc* ambulance* first-aid hospital* nurse* medic* medicine* weekend-duty nemoc* bolest* bolí* lékař* doktor* zubař* úraz* pohotovost* zraněn* krank* arzt ärzt* schmerz* notfall* notdienst* verletz* erste-hilfe malad* médecin* douleur* fr:mal urgence* bless* enferm* médic* dolor* urgencia* herid*
allerg* gluten nut nuts lactose intoleran* vegan* vegetarian* ingredient* alergen* alergi* lepek* bezlepk* ořech* zutat* nüsse allergi* ingrédient* noix alérg* alerg* ingrediente*
weather rain* storm* snow* wind* wet sun sunny bad-weather počas* déšť dešt* prš* bouřk* sníh sněh* vítr wetter* regen* regnet sturm schnee* météo pluie* pleut orage* neige* tiempo-malo lluvia* llueve tormenta* nieve*
warm* hot heat* cold* temperature* degrees celsius cool* tepl* vyhř* topen* stup(?:eň|ně|ňů) studen* heiz* beheizt kalt* temperatur* de:grad chaud* chauff* froid* température* degrés calient* calef* frí[oa]* temperatura* grados
big large small size sizes area square-met(?:er|re)s? m² spacious room-for fits holds seats capacit* velik* rozměr* rozloh* metr(?:ů|y)-čtver* kapacit* míst(?:a|o)-pro groß* größe* fläche* quadratmeter plätze fr:taille* surface* superficie* mètres-carrés fr:places grande* tamaño* superficie plazas
tall high height* higher highest vysok* výšk* hoch höhe* haut* hauteur* alt[oa] altura*
wide width breadth širok* šířk* breit* breite largeur* large anch[oa] anchura
deep depth* shallow hlubok* hloubk* tief* tiefe profond* hond[oa] profundidad*
heavy weigh* weight* load* carr(?:y|ies) kilogram* kilo kilos těžk* váž[ií]* hmotnost* nosnost* unes* schwer* gewicht* wieg* de:trag* lourd* poids pèse* fr:charge* pesad* pes[oa]
long-is length word-count words characters pages dlouh[áýé] délk* slov znak* länge* wörter zeichen longueur* mots caractères longitud* palabras caracteres
colo(?:u)?r* white black oak grey gray red blue green finish* barv* barev* bíl* čern* farbe* farben weiß schwarz couleur* blanc* noir* color* blanc[oa] negr[oa]
made-of material* wood wooden oak steel cotton leather wool plastic fabric materiál* dřevěn* kov* bavln* aus-holz stahl baumwoll* matière* bois acier coton madera acero algodón
assembl* put-together put-it-together build-it screwdriver* tools flat-pack* mount* smontov* sestav* montáž* šroubovák* aufbau* zusammenbau* montage* schraubendreher monter tournevis montar montaje destornillador
deliver* ship* postage courier* parcel* to-your-door dispatch* sent-to doruč* doprav* poštovn* zásilk* balík* zasíl* liefer* versand* paket* zustell* livr* expédi* colis envío* envi[aoe]* entrega*
collect* pick-?up pick-up picked-up pick-it-up fetch* uncollected vyzved* k-vyzvednutí abhol* bereit* récupér* retir* venir-chercher recog*
deadline* due by-when latest closing-date until-when no-later-than hand-in termín* uzávěrk* nejpozději do-kdy frist* einsendeschluss spätestens abgabe* date-limite délai* au-plus-tard fecha-límite plazo* a-más-tardar
result* winner* win wins won announce* hear-from notified notify prize* award* výsled* vítěz* vyhr* cen[au]-pro výher* ergebnis* gewinn* sieger* preis* bekannt* résultat* gagn* prix lauréat* resultad* gan[ao]* premio*
jury judge* judg* panel porot* porotc* hodnot* juroren bewert* juges jurado* juez jueces
submit* submission* entries enter entering take-part send-in apply appl(?:y|ies|ication)* participa* hand-in přihlás* soutěž* odesl* podat účast* einreich* einsend* bewerb* teilnehm* teilnahme* soumet* candidat* particip* envoy* present[ae]* solicit*
several multiple more-than-one two twice at-most how-many-times víc(?:e)? několik dva dvě dvakrát mehrere* zwei zweimal mehr-als plusieurs deux varios varias es:dos más-de
speak* language* english german french spanish czech polish translat* interpreter* mluv* jazyk* anglick* česky překlad* sprech* sprache* englisch* deutsch* übersetz* parl* langue* anglais français* habl* idioma* inglés español* traduc*
begin* beginner* novice* experience* never first-time newcomer* learn* learned know-how prior-knowledge začáteč* poprvé zkušenost* nikdy naučit anfänger* erfahrung* zum-ersten vorkenntn* débutant* expérience* première-fois principiante* experiencia* primera-vez
teach* teacher* instructor* trainer* coach coaches lesson* course* class classes workshop* explains učitel* uč[ií]* lektor* trenér* kurz* lekc* lehr* kurs* unterricht* zeig* enseign* professeur* moniteur* cours leçon* profesor* enseñ* es:monitor* clase* curso*
lead* leader* conductor* director* head-of boss chair* chairman run-by runs in-charge manag* vede vedou* ředitel* předsed* dirigent* leit* de:chef* vorsitz* dirig* directeur* directric* responsable* fr:chef jef[ea]*
made-by develop* creat* author* wrote written-by built-by founded founder* maker* designed-by programmer* vytvoř* autor* vyvinu* založ* tvůrc* entwick* gemacht-von gegründet créé* développ* fondé* auteur* cread* desarroll* fundad*
owner* belongs-to landlord* who-owns patř[ií]* majitel* vlastn[ií]* besitz* inhaber* eigentüm* gehört propriétaire* appartient* dueñ* propietari* pertenece*
volunteer* help-out how-can-(?:i|we)-help donate* lend-a-hand dobrovoln* zapojit* pomáhat ehrenamt* freiwillig* mithelfen bénévol* volontaire* voluntari* colabor*
sell* sold buy* bought shop* store stall* market* goods purchase* for-sale vegetables koup* nakoup* prodá* prodej* obchod* stán[ek]* stánk* trh* zboží kauf* verkauf* de:laden de:stand de:stände standplatz markt* ware* achet* vend* vente magasin* fr:stand* marché* compr* tienda* puesto* mercado*
open* clos* from-\\w+-(?:to|until)-\\w+ lock-up locked opening otevř* otevír* zavř* zavír* geöffnet öffn* schließ* geschlossen von-\\w+-bis-\\w+ ouvr* ouvert* ferm* horaire* abr* abiert* cierr* cerrad* horari* opening-hours opening-times
season* summer winter spring autumn from-(?:january|february|march|april|may|june|july|august|september|october|november|december) months months-of-the-year all-year year-round sezón* sezon* léto létě zim[aěuy]* od-dubna saison* sommer* winter* monate* ganzjährig été hiver printemps automne temporada* verano invierno primavera otoño
take-place takes-place happen* held event* venue* dates next-date* koná konat* pořád* akce* stattfind* findet veranstalt* termine fr:lieu a-lieu événement* tiene-lugar evento* fecha*
practi[sc]e* rehears* train trains training meet meets meeting* session* rides every-week scház* schůz* trén* probe* proben treff* treffen trainier* répét* entraîn* réuni* ensay* entren* reún*
data privacy track* tracking spy collect-my personal-data third-part* gdpr anonym* soukrom* osobní-údaj* sledu* datenschutz* daten verfolg* donnée* vie-privée suivi* datos privacidad rastre*
back-?up back-?ups back-up back-it-up cop(?:y|ies) export* restore* new-phone new-device transfer-my sync* zálohov* záloh[aouy] obnov* sicher(?:n|ung|ungskopie)* wiederherstell* sauvegard* restaur* copia-de-seguridad guardar
install* set-?up setup get-started download* npm pip apt brew docker-run instal* stáhn* nainstal* einricht* herunterlad* télécharg* installer descarg*
depend* dependenc* requires requirement* prerequisit* závisl* vyžaduj* abhängig* voraussetz* benötig* dépend* prérequis nécessit* dependen* requisito* requiere*
licen[cs]e* licens* copyright* open-?source* source-code commercial-use gpl apache licenc* zdrojov* lizenz* quelloffen* quellcode licence* code-source licencia* código-abierto mit-licen[cs]e
password* passcode* account* log-?in* log-in sign-in credential* api-key* token* authenticat* authoriz* hesl* účet účt* přihlášen* passwort* konto* anmeldedaten zugangsdaten mot-de-passe compte* connexion contraseña* cuenta*
share* sharing send-to-friends collaborat* publish* sdíl* teilen freigeb* partag* compart*
rubbish trash garbage waste litter bins bin recycl* dustbin* odpad* popelnic* tříd[ií]* müll* abfall* mülltonne* déchet* poubelle* tri basura* recicl* contenedor*
garden* plant* plot plots allotment* grow* compost* shed sheds hut huts greenhouse* zahrad* pěst* záhon* kůln* chat[aek]* garten* pflanz* de:beet* laube* schuppen* jardin* potager* cabane* abri* jardín* huert[oa]* caseta*
cook* oven* fridge* freezer* microwave* utensil* self-cater* vař* troub[aeuy]* lednic* mikrovln* koch* ofen kühlschrank mikrowelle* cuisin* fr:four frigo* réfrigérateur micro-ondes horno nevera cocin* microondas
seat* sit sits sitting chair* bench* sedadl* sedačk* židl* lavic* sitz* stuhl stühle siège* chaise* asiento* silla* es:banco*
balcon* terrace* view views yard patio* outdoor-space balkon* balkón* teras* výhled* terrasse* aussicht* vue balcón* terraza* vista*
wedding* birthday* party parties celebrat* private-event* function* event-hire svatb* narozenin* oslav* hochzeit* geburtstag* feier* mariage* anniversaire* fête* boda* cumpleaños fiesta*
id identification passport* driving-licen[cs]e* document* papers proof photo-id občank* doklad* průkaz* cs:pas cs:pasu ausweis* pass reisepass* unterlagen dokument* nachweis* pièce-d-identité passeport* papiers justificatif* dni pasaporte* documento*
post by-post letter* envelope* by-email mail-in postbox* poštou dopis* obálk* e-mailem de:brief de:briefe per-post umschlag* per-e-mail courrier* lettre* enveloppe* poste es:carta* es:sobre* correos
age old years-old under-?\\d+s? over-?\\d+s? year-old* minimum-age born věk* cs:let staří* de:alter jahre-alt ab-\\d+-jahren mindestalter âge fr:ans moins-de-\\d+-ans edad años menores-de
borrow* library librar* books lend* loan-period knih* půjč* vypůjč* büch* buch ausleih* bibliothek* livre* emprunt* bibliothèque* libro* prest* biblioteca*
tax* vat duty customs daň cs:dan[ěií]* dph clo steuer* mwst zoll taxe* tva impôt* douane impuesto* iva aduana*
speed fast slow performance benchmark* quick* rychl* pomal* výkon* schnell* langsam* leistung* rapide* vitesse* fr:lent* rápid* velocidad* es:lent[oa]*
limit* maximum at-most no-more-than up-to quota* too-many rate-limit* nejvýš* maximáln* höchst* maximal* grenze* limite* au-plus límite* máxim* como-máximo
error* fail* failed failure* wrong bug* not-working does-?n['’]?t-work crash* trouble* problem* chyb* nefung* selh* problém* fehler* fehlgeschlagen funktioniert-nicht störung* erreur* échou* problème* panne* fall[ao]* problema*
radio station* show shows programme* program* episode* podcast* broadcast* listen* tune frequenc* fm mhz series airs on-air poslouch* pořad* vysíl* frekvenc* sendung* hören programm* frequenz* émission* écout* fréquence* programa* emisión escuch* frecuencia*
news newsletter* announcement* update* changelog* release* what['’]?s-new novink* aktualit* změn* neuigkeit* neuerung* änderung* nouveauté* actualité* novedad* noticia*
job jobs work-with-us career* vacanc* hiring employ* salary wage* prác[ei]* zaměstn* kariér* nábor* volná-míst* arbeit* stelle stellen beruf* gehalt* emploi* travail* recrut* salaire* trabaj* empleo* sueldo*
night* evening* midnight morning* afternoon* noon dawn dusk dark overnight daytime late-at-night noc* večer* ráno ranní dopoledne odpoledne půlnoc* poledn* nacht* abend* mitternacht morgen* vormittag* nachmittag* nuit soir* matin* minuit midi noche* tarde mañana medianoche mediodía
weekend* saturday* sunday* weekday* bank-holiday* public-holiday* holiday* christmas easter new-year* víkend* sobot* neděl* svát* vánoc* velikono* wochenende* samstag* sonntag* feiertag* weihnacht* ostern jours?-férié* dimanche* samedi* noël pâques festiv* domingo* sábado* navidad
receipt* invoice* bill* proof-of-purchase statement* účtenk* faktur* účet doklad-o-koupi rechnung* quittung* beleg* kassenbon facture* reçu* ticket-de-caisse factura* recibo*
sun sunny sunlight shade shady shadow light bright dark indoors window* full-sun slunc* slunn* stín* polostín* světl* sonn* schatten* halbschatten de:hell* soleil ombr* mi-ombre lumi* es:sol sombra* luz
fruit* apple* pear* berr(?:y|ies) harvest* ripe* ripen* crop* pick yield* ovoc* jablk* úrod* sklízet sklizeň zral* obst apfel äpfel ernte* reif* beere* fruit* pomme* récolt* mûr* fruta* manzana* cosech* madur*
flower* bloom* blossom* pollinat* bee bees petal* bud buds seed* sow* kvě[tns]* kvet* opyl* včel* semen* blüh* blüte* bestäub* biene* samen fleur* flor* polin* abeill* flor[ae]* abeja* semilla*
soil earth compost fertili[sz]* manure peat drainage water-it watering prun* cut-back půd* hnoj* zalév* prořez* stříh* erde* dünge* gieß* schneid* fr:taille* engrais arros* terre abono* rieg* podar* es:suelo
grow* tall size-when-grown spread height-of metres-high slow-growing roste vyrost* wachs* wächst hoch pouss* crec*
headphone* earphone* earbud* audio-guide* speaker* sound volume listen* sluchát* zvuk* reproduktor* kopfhörer* lautsprecher* audioguide* fr:ton écouteur* fr:casque* haut-parleur* auricular* altavo* sonido
album* record records single singles track tracks en:ep lp vinyl cd cds released-by discograph* desk[auy] nahráv* singl* platte* aufnahme* disque* enregistr* disco*
band singer* sings vocal* voice* drum* guitar* bass piano* organ* violin* musician* player* kapel* zpěvá* kytar* bicí housl* klavír* sänger* stimme* schlagzeug* gitarre* geige* chanteu* voix batterie guitar* violon* cantante* voz batería*
break* drop* dropp* smash* damag* spill* accident* knock* rozbi[tj]* upust* nehod* kaputt zerbrech* zerbroch* unfall* cass* accident* tomb* romp* accidente*
steal* stole* stolen thief theft burglar* robber* break-in lock lock-up krád* ukrad* zloděj* dieb* gestohlen einbruch* vol voleur* cambriol* es:rob[oa]* ladr[oó]n*
poor afford* expensive hardship* low-income struggl* find-it-hard financial-help support-fund bursar* grant grants subsid* nemůže?-dovolit chud* příspěv* dotac* leisten zuschuss* sozial* förder* beihilf* aide-financière bourse* subvention* ayuda-económica beca* subvenci*
moving move moved relocat* new-address change-of-address removal* van stěhov* přestěhov* odstěhov* umzug* umzieh* umgezogen* déménag* mudanz*
water-meter meter* reading consumption cubic electricity-bill gas-bill supplier odečet odečt* měřič* spotřeb* zähler* verbrauch* ablesen compteur* consommation contador* consumo
instal?ments? monthly-payment* spread-the-cost split* pay-later parts-of splátk* de:rate de:raten ratenzahlung* échelonn* mensualité* plazos cuotas
debt* loan* mortgage* interest-rate* borrow-money credit-score půjčk* hypoték* úrok* dluh* kredit* darlehen* zins* schuld* prêt* crédit* intérêt* dette* préstamo* hipoteca* interés deuda*
savings account* deposit-money withdraw* cash-machine* atm atms transfer-money iban swift spořic* účt* bankomat* výběr* sparkonto* geldautomat* abheben überweis* épargne* distributeur* retrait* ahorro* cajero*
smell* odd strange funny taste* tastes discolou?r* cloudy brown-water odou?r* zápach* zapách* páchn* divn* chuť* riech* geruch* geschmack* seltsam odeur* goût* bizarre* olor* sabor* rar[oa]
outage* down running-normally up-and-running operational status incident* maintenance-window interruption* výpad* porouch* odstávk* ausfall* störung* wartung* panne* interruption* maintenance* caída* interrupci* mantenimiento
colleague* invite* team-member* coworker* co-worker* user-account* teammates seat* permission* role* admin* koleg* pozv* kolleg* einlad* mitarbeit* collègue* invit* coleg* compañer* invit*
exclude* ignore* leave-out leaving-out skip* filter* except* omit* vynech* ignor* vyjm* ausschließ* auslass* überspring* exclu* ignor* omettre exclu[iy]* omit*
sync* in-sync mirror* up-to-date keeps?-\\w+-folders synchroniz* stejn* synchronis* abgleich* synchronis* sincroniz*
upgrade* downgrade* change-(?:my|your)-plan switch-plan* tariff* tarif* přej[ií]t-na wechsel* changer-d['’]offre forfait* cambiar-de-plan
delete* remove* close-(?:my|your)-account deactivat* erase* unsubscribe* smaz* odstran* zruš*-účet lösch* entfern* supprim* effac* désabonn* elimin* borr* darse-de-baja
two-step two-factor 2fa mfa one-time-code* authenticator dvoufáz* dvoufaktor* zwei-faktor* double-authentification dos-pasos
edge-cases? tip* advice hint* recommend* suggest* best-time avoid* tip tipy doporuč* cs:rad[ay] tipp* empfehl* empfohlen conseil* recommand* consejo* recom*
queue* wait* waiting-list busy crowd* quiet-times peak* line-up de:front* ček[aá]* fronta frontě plno wart* warteliste schlange voll attend* file-d['’]attente affluence bondé espera* cola llen[oa]
spare* extra-one second-one backup-one duplicate* reserve náhradn* druh[ýá] ersatz* zweit* de-rechange double repuesto* otro
crowded maximum-number at-most-\\w+ how-many-people spaces places tables seats capacity small-groups people-per míst* osob kapacit* plätze leute personen teilnehmer* höchstens places personnes plazas personas
quick* fast how-fast minutes-only soon* speed-up urgent* express* priority same-day rychl* spěch* expres* naléhav* eilig* schnell* dringend* rapide* urgent* rápid* urgente*
guest* visitor* friend* stay-over staying host hosts návštěv* host[éůay]* kamarád* přítel* besuch* gast gäste freund* invité* fr:ami fr:amis visiteur* invitad* amig* visita*
quiet-hours rest rests from-\\w+-at-night no-noise drill* vacuum* neighbour* neighbor* soused* nachbar* bohr* ruhezeit* voisin* perceu* vecin* taladr*
caretaker* janitor* concierge* superintendent property-manager správc* domovník* hausmeister* gardien* portero* conserje*
basement* cellar* attic* loft storage-room hall hallway corridor sklep* půd[aěy] kolárn* keller* dachboden flur fr:cave fr:cour grenier couloir sótano* trastero* desván
neighbourhood area nearby close-to surroundings around-here okolí poblíž nedaleko nähe umgebung* quartier près-d* environs cerca barrio alrededores
view-from visit* en:tour en:tours guided-tour* sightsee* exhibition* exhibit* museum* gallery galleries výstav* prohlíd* muze* galeri* besichtig* führung* ausstellung* exposition* visite* musée* exposici* visita* museo*
climb* steps top-of tower* lighthouse* summit vylézt výstup* věž* maják* aufstieg* turm türme leuchtturm* mont(?:er|ée) en:tour phare* subi[rd]* torre* faro*
wind* windy storm-warning en:gale* rough-sea* waves vítr větr* vln* wind* sturm* wellen fr:vent* vague* viento* oleaj*
law* legal* illegal* permit* licence-needed police regulation* forbidden-by zákon* povolen* polici* úřad* gesetz* genehmig* polizei* erlaubnis* behörde* fr:loi* permis* police* es:ley* permiso* policía
vote* voting election* council* mayor* parliament* referend* volb* hlas* starost* cs:rad[ny]* wahl* abstimm* bürgermeister* gemeinderat vot* élection* maire* conseil* vot[oa]* elecci* alcald* ayuntamiento
marry marri* divorc* birth-certificate* register-office civil-ceremony svatb* oddav* rodn[ýé]-list* matrik* heirat* trauung* standesamt* geburtsurkunde* mariage* fr:mari* état-civil casar* matrimonio* registro-civil
pregnan* midwi* newborn* maternity birth breastfeed* nursing-room těhot* porod* kojen* kojit schwanger* hebamme* stillen geburt* enceinte* grossesse* sage-femme* allait* embaraz* part[oe]* lactancia
vaccinat* jab jabs inject* vaccine* immuni* flu očkov* vakcín* impf* spritze* vaccin* piqûre* vacun* inyecci*
prescription* pharmac* chemist* tablet* medication* dosage side-effect* recept* lékárn* lék[uyů]* rezept* apotheke* tablette* medikament* ordonnance* pharmacie* comprimé* médicament* receta* farmacia* pastilla* medicament*
diet* calor* sugar* salt* healthy nutrition* protein* fat-content cukr* sůl soli zdrav* kalor* zucker* salz* gesund* nährwert* sucre* fr:sel fr:sain* calorie* azúcar* sal saludable*
recipe* bake* baking oven-at dough flour yeast knead* ingredients serves portion* recept* péct peč[ete]* mouk* těst* droždí backen* gebacken teig mehl hefe portion* recette* cuire four-à farine* pâte* levure receta* horne* harina es:masa levadura
frozen freez* defrost* keep-for shelf-life best-before store-in fridge-for zmraz* zamraz* mrazá* trvanliv* vydrží haltbar* einfrieren* gefrier* congel* conserv* se-garde caduc* congel* conserv*
clean* dirt* stain* spotless dust* wipe* detergent* tidy mop* uklí[zd]* úklid* čist* špin* skvrn* putz* reinig* sauber* schmutz* de:fleck* nettoy* propre* fr:sale* tache* limpi* suci* mancha*
waterproof water-resistant rainproof ip6\\d splash* submers* vodotěsn* voděodoln* nepromok* wasserdicht* wasserfest* étanche* imperméab* impermeab* resistente-al-agua
instruction* how-it-works manual* user-guide step-by-step návod* postup* pokyn* anleitung* bedienung* mode-d['’]emploi instrucci*
warranty-claim returns-policy faulty-item complaint* complain* dissatisf* unhappy reklam* stížnost* nespokoj* beschwer* reklam* unzufrieden* réclam* plaint* mécontent* reclam* queja*
colour-choice* finish* version-in available-in comes-in sizes-from proveden* k-dostání-v ausführung* erhältlich-in disponible-en
second-hand used refurbished pre-owned z-druhé-ruky použit* repasovan* bazar* gebraucht* generalüberholt d['’]occasion reconditionn* segunda-mano usad[oa]* reacondicionad*
made-in origin* comes-from local-produce regional-product vyroben*-v původ* pochází* hergestellt-in herkunft* stammt-aus fabriqué-en origine* provien* hecho-en origen* procede*
environment* eco* sustainab* carbon organic recyclable packaging-free animal-testing cruelty-free tested-on životní-prostředí ekolog* udržiteln* bio umwelt* nachhaltig* ökolog* tierversuch* environnement* écolog* durable* testé*-sur-les-animaux medio-ambiente ecológic* sostenib*
certificate* certif* diploma* qualification* degree degrees exam exams test-at-the-end osvědčen* certifik* diplom* zkoušk* zertifikat* abschluss* prüfung* zeugnis* certificat* diplôme* examen* certificado* título*
homework* practise-at-home between-lessons material-to-study domácí-úkol* hausaufgabe* devoirs deberes
trip* excursion* outing* journey* return-on come-back back-on leave-on výlet* zájezd* odjížd* návrat* ausflug* fahrt* abfahrt* rückkehr* voyage* sortie* départ* excursi* viaje* vuelta
pack packing what-to-bring bring* take-with-you raincoat* torch* sleeping-bag* sbalit vzít-s-sebou s-sebou přines* einpack* mitbring* mitnehm* emport* apporter à-prévoir llevar* traer* equipaje-necesario
ski skis skiing snowboard* slope* piste* lift-pass* lyž* sjezdov* vlek* skipas* skifahr* piste* skilift* remontée* esquí* pistas
football* match* game games team teams player* score* goal* league* fotbal* zápas* utkán* hráč* gól* skóre* fußball* de:spiel* mannschaft* tor-schütz* de:tabelle football* match* équipe* joueur* but-marqu* fútbol* partido* equipo* jugador* gol*
gym fitness exercise* workout* yoga pilates weights-room posilovn* cvič* kruhov* fitness* sportstudio* turnen übung* salle-de-sport muscu* exercice* gimnasio* ejercicio*
run running-race race races marathon* start-line finish-line distance* km-race běh* závod* maraton* lauf* läuf* rennen strecke* fr:cours[ei]* marathon* arrivée* carrera* maratón* correr
fish fishing angl* rod permit-to-fish aquarium* tank ryb[aouy]* rybář* rybol* akvári* fisch* angel* aquarium* poisson* pêche* aquarium* pescad* pesca* pecera acuario*
hunt* insects? tick ticks mosquito* wasp* snake* bear-warning hmyz* klíšt* komár* vos[aouy]* hadi mücke* zecke* wespe* schlange* moustique* tique* guêpe* serpent* mosquito* garrapata* avispa*
hair haircut* cut cuts beard* shave* barber* colouring perm vlas* střih* stříhán* vous[yů]* holič* kadeřn* haar* friseur* bart* frisur* cheveu* coiff* fr:coupe* barbe* es:pelo corte* barba* peluquer*
massage* spa skin* beauty nail nails facial makeup masáž* pleť* neht* kosmeti* massage* haut-pflege nägel kosmetik* massage* peau ongle* beauté masaje* piel uñas belleza
furniture sofa* wardrobe* piano* heavy-items carry-up stairs-carry nábyt* pohovk* skří[nň]* klavír* möbel* sofa* schrank* klavier* meuble* canapé* armoire* piano* mueble* sofá* armario*
tool tools hammer* drill* saw ladder* screw* nářadí vrtačk* kladiv* pil[auy] žebřík* werkzeug* hammer bohrmaschine* säge* leiter* outil* marteau* perceuse* fr:scie échelle* herramient* martillo* taladro* sierra escalera-de-mano
tap taps pipe* leak* drain* plumb* flush* blocked boiler* kohout* potrub* prosak* teč[eo]* ucpan* instalat* bojler* kotel* wasserhahn* rohr* leck* undicht* abfluss* klempner* robinet* tuyau* fuite* fr:bouché* plombier* grifo* tuber* es:fuga* fontaner*
light-bulb* lamp* switch* fuse* wiring led leds lamp[auy]* žárovk* vypínač* pojistk* lampe* glühbirne* schalter* sicherung* leucht* ampoule* interrupteur* fusible* lampe* bombilla* interruptor* lámpara*
printer* print* scan* copier* photocop* paper-size ink toner tisk[an]* tiskárn* kopír* sken* druck* kopier* scann* imprim* photocopie* scanner* impresora* imprimir fotocop* escáner*
meeting-room* conference-room* office offices desk-space phone-booth* booth quiet-room kancelář* zasedac* büro* besprechungsraum* bureau* salle-de-réunion oficina* sala-de-reuniones
file files folder* directory directories document-folder path paths soubor* složk* adresář* datei* ordner* verzeichnis* fichier* dossier* répertoire* archivo* carpeta* directorio*
config* setting* option* parameter* environment-variable* yaml toml json-file nastaven* konfigur* volb[ay]* einstellung* konfigur* réglage* paramètre* configur* es:ajuste* configuraci*
deploy* server* hosting cloud container* kubernetes docker production nasad* server* kontejner* bereitstell* déploi* serveur* despleg* servidor*
database* table-schema query queries sql index-on migration* postgres* mysql sqlite databáz* dotaz* datenbank* abfrage* base-de-données requête* base-de-datos consulta*
api endpoint* request* response* webhook* call-the header* payload* status-code* rozhran* požadav* schnittstelle* anfrage* antwort* interface requête* réponse* solicitud* respuesta*
version* compat* support(?:s|ed)-version* works-with requires-at-least minimum-version kompatib* verz[eií]* versionen compatib* versión*
test-suite unit-test* coverage assert* mock* ci pipeline* github-actions build-server continuous testov* pipeline* tests-unitaires pruebas-unitarias
search* find-by look-up sort* order-by hled[aá]* vyhled* řazen* such* sortier* recherch* trier busc* orden*
import* export* convert* csv transfer-data migrate* převod* převést importov* umwandeln* übertrag* convert* transf[eé]r* convertir pasar-datos
notification* alert* reminder* notify* email-alerts upozorn* připom* benachrichtig* erinner* en:notif* rappel* fr:avis* recordatorio* notific*
language-settings translat*-interface locale* date-format timezone* časov*-pásm* zeitzone* fuseau* zona-horaria
history founded* founding origin-of since-when established began began-in how-old-is založen* vznik* histori* gegründet* gründung* geschicht* fondé* fondation* histoire* fundad* fundaci* historia*
population* inhabitant* people-live residents obyvatel* einwohner* bewohner* habitant* habitantes
king* queen* emperor* en:war en:wars battle* soldier* treaty král[eo]* válk* bitv* voják* könig* krieg* schlacht* soldat* fr:roi reine* guerre* bataille* es:rey reina guerra* batalla*
planet* star stars moon orbit* telescope* space-mission* astronaut* planet[aouy]* hvězd* měsíc-obíh* vesmír* stern* mond umlaufbahn* weltraum planète* étoile* lune orbite* espace-mission planeta* estrella* luna órbita*
species habitat* wild wildlife nest* feather* mammal* bird* druh[yů]* pták* hnízd* zvěř* vogel vögel nest* säugetier* oiseau* fr:nid fr:nids espèce* mammifère* es:ave es:aves nido* especie* mamífero*
temperature-setting oven-temp thermostat* degrees-for termostat* thermostat* termostato*
strike* union* wages working-hours overtime pay-rise stávk* odbor* mzd[aouy]* streik* gewerkschaft* lohn* löhne überstund* grève* syndicat* salaire* huelga* sindicato* salario*
interview* cv résumé* applicant* vacancy job-offer trial-day pohovor* životopis* uchazeč* vorstellungsgespräch* lebenslauf bewerber* entretien* candidature* entrevista* currículum*
volunteer-hours charit* donat* fundrais* proceeds charit* sbírk* dárc* wohltätig* spend* œuvre* caritatif* donateur* benéfic* donaci*
flat flats apartment* house houses room rooms bedroom* square-metres storey* floor* byt byty bytu dům dom[uy] pokoj* patr[aoe]* wohnung* haus häuser zimmer de:stock etage* appartement* maison* chambre* étage* piso* casa casas habitaci* planta-baja
heating* radiator* central-heating heat-pump* insulation fireplace* topen* radiátor* zatepl* krb* heizung* heizkörper* dämmung* wärmepumpe* chauffage* radiateur* isolation cheminée* calefacci* radiador* aislamiento chimenea*
fence* gate* hedge* boundary garden-gate plot-line plot* plot[uy] zaun* zäune hecke* clôture* fr:haie* valla* cerca-de seto*
road-works closed-road* detour* diversion* traffic-jam* bridge-closed objížďk* uzavírk* dopravn*-omezen* umleitung* sperrung* baustelle* stau déviation* travaux fr:bouchon* desvío* obras atasco*
petrol fuel* diesel refuel* charging-station* mileage consumption-per benzin* naft[auy]* palivo* tank* tanken* kraftstoff* verbrauch* essence carburant* consommation* gasolina* combustible* repostar`;
// a word that means something else in another language has that of its own in front, "de:kind" is a child and no kind
const esc = s => s.replace(/-(?!\?)/g, '[ -]').replace(/(?<![)\]}\\*])\*/g, '\\p{L}*').replace(/([)\]])\*/g, '$1\\p{L}*'), TAG = /^([a-z]{2}):/, form = W => `(?:${W.map(esc).join('|')})`;
const built = new Map(), build = lang => { let r = built.get(lang); if (!r) built.set(lang, r = LINES.split('\n').map(l => { const W = l.split(' ').filter(x => !TAG.test(x) || x.startsWith(lang + ':')).map(x => x.replace(TAG, '')), two = W.filter(x => /[^(?]-/.test(x)), one = W.filter(x => !two.includes(x)), re = L => L.length ? new RegExp(`(?<![\\p{L}\\p{N}])${form(L)}(?![\\p{L}\\p{N}])`, 'giu') : null; return { two: re(two), one: re(one) }; })); return r; };
const kept = new Map();
// the spheres a text belongs to: number -> the words that say so. what is said in two words, "open source", is not read as one of them as well
export function spheresOf(text, lang = 'en') {
  const key = lang + text; let r = kept.get(key); if (r) return r; r = new Map(); const S = build(lang), put = (n, m) => { if (m) r.set(n, [...new Set([...(r.get(n) || []), ...m.map(x => x.toLowerCase())])]); }; let left = text;
  S.forEach((s, n) => { const m = s.two && text.match(s.two); put(n, m); if (m) for (const x of m) left = left.replace(x, ' · '); }); S.forEach((s, n) => put(n, s.one && left.match(s.one))); if (kept.size > 4000) kept.clear(); kept.set(key, r); return r;
}
export const nameOf = n => LINES.split('\n')[n].split(' ')[0].replace(/\W/g, '');
