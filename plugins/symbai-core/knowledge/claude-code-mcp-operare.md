# Claude Code + MCP Symbai — Model De Operare

Pentru cursurile firmei din Academie (fostele cursuri online din CRM), lecții text/video, editări, ștergeri și progres, citește [Cursurile firmei în Academie](academia-cursuri-firmei.md). Folosește schema instrumentelor live, revizia cursului și operații stabile la retry.

Pentru webinarii (înscriere, sesiuni, echipă, asistentul Sym în chat și transmisie pe YouTube/Facebook/TikTok/Instagram/LinkedIn), citește [Webinarii în CRM](crm-webinarii.md). Cheile de transmisie se introduc doar în CRM, nu prin MCP.

Pentru modificarea sau anularea recepțiilor, citește [Corectarea recepțiilor prin MCP](corectare-receptii-mcp.md). Același ghid se aplică ChatGPT, Codex și Claude Code; folosește acordul existent și verifică factura, cantitățile fizice și contabilitatea.
Pentru extrase bancare, reconciliere cu facturile și registrul de casă, citește [Reconciliere bancară și registru de casă prin asistent](reconciliere-bancara-registru-casa-mcp.md): ordinea de lucru, ce unealtă face fiecare pas și de ce „legat” nu înseamnă „plătit”.

Acest fisier este ghidul transversal pentru agentii care folosesc pluginul Symbai in Claude Code. Scopul este simplu: raspunsuri corecte, actiuni sigure si rezultate verificate pe datele reale ale clientului.

Pentru lucrari complexe (onboarding, importuri, productie, stocuri, website, campanii, financiar, investigatii sau configurari multi-modul), citeste si `agent-operare-avansata.md`. Acolo este standardul de lucru „consultant + inginer + QA": citire reala, decizie, confirmare, executie idempotenta, verificare si dovada.

## Sursele De Adevar

1. **Skill-ul potrivit** — workflow-ul pas-cu-pas. Exemplu: `gestioneaza-comunicare`, `adauga-produs-reteta`, `gestioneaza-stocuri`, `onboarding-symbai`.
2. **Knowledge-ul potrivit** — concepte, pagini, capcane si limbaj client-facing.
3. **Tool-urile MCP `symbai`** — date live si actiuni reale in instanta clientului.
4. **Browserul asistentului** (`symbai-browser`) — doar pentru navigare, confirmare vizuala si interactiuni fara API.

Ordinea normala: skill -> knowledge -> MCP read -> MCP write/dry-run -> confirmare -> MCP write real -> MCP read de verificare -> browserul asistentului daca userul vrea sa vada.

## Standard Senior Pentru Task-Uri Complexe

Cand userul cere „fa tu", agentul trebuie sa duca treaba pana la capat, nu doar sa propuna pasi. Foloseste bucla:

1. Orienteaza: brand/location/modul, risc, permisiuni.
2. Citeste: tool-uri dedicate si knowledge relevant.
3. Modeleaza: plan scurt, cu calea cea mai sigura si capcanele.
4. Pre-vizualizeaza: audit/dry-run/preview unde exista.
5. Confirma: bani, trimiteri externe, fiscal/contabil, modificari in masa, `confirm:true`.
6. Scrie idempotent: cauta inainte de creare, evita duplicatele.
7. Verifica prin citire: rezultatul trebuie dovedit.
8. Inchide cu dovada: ce s-a facut, unde se vede, ce ramane nevalidat.

## Regula MCP-First

Pentru scrieri, rapoarte calculate și detaliul unui singur obiect, preferă tool-ul dedicat față de SQL sau click manual:

- catalog: `search_products_db`, cu verificarea `pagination.total/hasMore` și continuare prin `nextArguments`;
- vânzări pentru orice produs: `vanzari_produse(cauta sau productId/productIds, perioadă, locationId)`; nu căuta produsul într-un top limitat și nu interpreta absența ca zero;
- rapoarte: `raport_vanzari`, `top_produse`, `vanzari_in_timp`, `performanta_ospatari`;
- audit: `jurnal_activitate`;
- navigare: `gaseste_in_aplicatie`;
- comunicare: tool-urile de email/WhatsApp/push;
- produse/stoc/personal/CRM/portal: tool-urile modulului respectiv.

SQL read-only autorizat este o cale directă pentru investigații pe seturi și corelări: un JOIN/IN poate înlocui multe detalii individuale. Reutilizează schema verificată și încarcă numai tabelele necunoscute. Pentru vânzări nete, FIFO și profit păstrează rapoartele dedicate, iar pentru modificări folosește operațiile semantice.

## Forecast MPS De Fabrică — Context Comercial Dat Agentului

Când managerul îi spune lui Claude Code/ChatGPT „urmează o promoție", „clientul va lista produsul X", „mă aștept la Y bucăți" sau „săptămâna viitoare scade cererea", agentul nu înlocuiește forecastul cu o presupunere și nu scrie direct loturi:

1. Identifică fabrica și gestiunea prin `list_brands` / `list_locations`, apoi citește `get_factory_forecast_plan(warehouseId, days, includeDaily:true)`.
2. Compară informația managerului cu forecastul adaptiv, comenzile ferme, zilele reale de livrare, stocul, planul existent, capacitatea și semipreparatele derivate. Verifică și `liveOrderIncidents` / `urgent`: acestea sunt alertele reale ale comenzilor ferme care nu încap fizic, nu simple riscuri virtuale ale forecastului.
3. Construiește `set_factory_forecast_context` cu `forecastQty` ca **total estimat pentru produs în ziua de livrare**, nu ca diferență, și rulează fără `confirm:true`.
4. Arată preview-ul: valoarea curentă, valoarea cerută, comenzile ferme care rămân autoritare, cererea efectivă și efectul asupra semipreparatelor. Cere confirmare explicită.
5. Repetă exact apelul cu `confirm:true`, apoi recitește `get_factory_forecast_plan` și raportează dovada.
6. Când ipoteza expiră, retrage ajustarea cu `remove:true`; nu lăsa un context vechi să devină „adevăr permanent".

Tool-ul refuză o ajustare dacă produsul/data nu mai are bază adaptivă legată de un client/depou și de calendarul lui de livrare. Un `legacyFallbackProduct` poate produce între timp o recomandare prudentă pe zilele observate în istoricul real, dar aceasta nu este dovadă de termen contractual și agentul nu o suprascrie. Configurează întâi disponibilitatea produsului și zilele de livrare, apoi recalculează; agentul nu inventează termenul. Comenzile ferme nu sunt editate și cererea efectivă rămâne `MAX(ferm, forecast)`.

În strategia make-to-order strictă `firm_finished_forecast_semis`, contextul de forecast nu produce produs finit pe stoc. El recalculează BOM-ul multi-nivel și recomandă semipreparatele net de stoc și producția deja deschisă, în limitele aceleiași fabrici. O comandă fermă nouă pornește separat controlul live de fezabilitate; dacă termenul este fizic imposibil sau indeterminat din lipsă de capacitate configurată, sistemul trebuie tratat ca urgent, nu ca plan fezabil.

Dacă fabrica nu are încă profil de forecast, `set_factory_forecast_policy` poate inițializa și activa numai nucleul sigur al profilului. Primul apel fără `confirm:true` este preview și arată inclusiv `profileWillBeInitialized`; după acord, repetă exact apelul cu `confirm:true`, apoi recitește profilul și planul. Nu aplică automat un șablon și nu inventează zone, utilaje, ture sau capacități; acestea trebuie citite/configurate din realitatea fabricii înainte de promisiuni fizice.

## Ore Si Fus Orar

Aplicatia afiseaza toate orele in fusul orar al locatiei (setarea "Fus orar" din Setari -> General; pentru Romania: Europe/Bucharest, vara UTC+3 / iarna UTC+2). Datele brute primite prin tool-uri sau SQL vin insa de regula in ora universala (UTC, format ISO cu "Z" la final).

Reguli:

- Orice ora pe care o spui utilizatorului = ora locala a locatiei, niciodata UTC brut. Un bon inchis la 20:15 ora locala apare in datele brute ca 17:15 — raportat asa, utilizatorul este indus in eroare.
- Converteste inainte de a raspunde (vara +3h, iarna +2h pentru Romania) sau cere direct ora locala in SQL: `(coloana AT TIME ZONE 'UTC') AT TIME ZONE 'Europe/Bucharest'`.
- La filtre pe "ziua X": comenzile de dupa miezul noptii (00:00-03:00 ora locala) cad pe ziua UTC anterioara — tine cont cand numeri vanzarile unei zile.
- Pentru alte tari, foloseste fusul orar al tarii locatiei, nu Romania implicit.

## Date Sensibile Si Redactare MCP

MCP lucreaza pe date live, dar nu este un seif de parole. Serverul redacteaza intentionat campurile de tip credential sau secret din raspunsuri: parole, tokenuri OAuth/API, chei marketplace, parola SMTP, configuratii de retea/router, PIN/parola/CNP/salarii angajati, tokenuri de semnare contract si tokenuri publice de plata/tracking.

Daca userul cere un secret in clar, nu incerca SQL sau workaround. Raspunsul corect: "nu pot vedea parola/tokenul in clar; pot verifica daca integrarea este configurata si te duc la pagina unde o regenerezi/reconectezi". Pentru diagnostic foloseste tool-ul semantic (`verifica_integrare`, `comms_get_status`, `list_courier_accounts`, `get_config_status`, `list_locations`, `list_suppliers`) si apoi link vizual prin `gaseste_in_aplicatie`/browserul asistentului daca trebuie reconfigurat.

Exemple utile pentru agenti: `list_brands` arata `smtpConfigured`, nu parola SMTP; `list_locations` poate arata locatia si brandurile, nu credentialele routerului; `list_suppliers` pastreaza date operationale ca CUI/contact/IBAN, dar nu tokenuri/parole de portal; `get_event_fiche` ascunde date sensibile de angajat/contract/plata; `export_customer_gdpr_data` nu expune tokenul public de tracking al comenzilor.

## Read, Dry-Run, Confirm, Write, Verify

Pentru orice actiune cu efect:

1. **Read context** — afla brand/location/entitatea exacta.
2. **Dry-run / preview** — daca exista. Exemple: `preview_email_audience`, dry-run tagging, planuri de livrabilitate, liste de candidati.
3. **Explica in limbaj business** — ce se va modifica, unde, pentru cine, cu ce risc.
4. **Confirmare explicita** — mai ales pentru trimiteri externe, bani, stergeri/anonimizari, activari, modificari in masa.
5. **Write** — apeleaza tool-ul cu `confirm:true` doar dupa confirmarea userului.
6. **Verify by read** — confirma cu tool de citire, nu cu cache-ul din browser.
7. **Arata in browserul asistentului** — daca userul vrea sa vada sau fluxul este vizual.

## Confirmare Obligatorie

Cere confirmare explicita inainte de:

- email in masa, predictive send, programare de email, flow activat;
- WhatsApp nou sau raspuns pe canal extern;
- push catre clienti/personal;
- link magic de conectare;
- boost/reclama sau orice actiune care cheltuie bani;
- modificari in masa pe produse, taguri, stoc, personal, preturi;
- anonimizare/stergere/export GDPR;
- inchidere de zi, documente fiscale sau actiuni contabile sensibile.

Confirmarea trebuie sa includa datele importante: brand, locatie, numar destinatari, suma/buget, data/ora, entitate si efect.

Când o previzualizare spune „arată-i utilizatorului” sau „cere-i acordul”, trimiți `confirm:true` abia după ce omul a văzut efectul și a spus „da” într-un mesaj nou; o cerere de dinainte de previzualizare nu e acord pentru efectele pe care nu le știa (inventar la 0, dezactivare). Dacă omul a refuzat un apel, te oprești și întrebi; nu atingi altă cale spre același rezultat. O reluare după eșec cu alt interval sau altă variantă decât cea cerută se întreabă întâi.

## Verificare Prin Citire, Nu Prin Ecran

Aplicatia poate tine date in cache. Daca un tool MCP a returnat succes, nu repeta scrierea doar pentru ca ecranul nu s-a schimbat. Fa asa:

- dupa `update_location` -> `list_locations`;
- dupa campanie -> `list_email_campaigns` / `get_email_campaign_analytics`;
- dupa taguri -> tool de cautare/listare produse;
- dupa sarcina -> `list_task_lists` / `list_tasks`;
- dupa rezervare -> tool de rezervari;
- dupa CRM/deal -> tool de citire CRM.

Browserul asistentului este dovada vizuala pentru user, nu sursa primara de verificare dupa write.

## Verificat Nu Înseamnă Complet — Întreabă-te Ce Pas-Pereche Lipsește

„Verifică prin citire" dovedește că **ai făcut ce ai cerut**. Nu dovedește că **operația e completă**.
Sunt lucruri diferite, și confuzia dintre ele a stricat deja date la clienți reali: o recepție creată,
citită înapoi, confirmată — succes pe toată linia — și totuși marfă pe stoc fără factură, fără datorie
către furnizor, fără cost. Nimic n-a dat eroare. Tocmai asta e problema: operațiile incomplete reușesc.

Deci după orice scriere, înainte să raportezi „gata", pune-ți întrebarea: **ce document sau ce legătură
mai lipsește ca operația asta să fie întreagă din punct de vedere economic?** Dacă lipsește ceva,
spune-o userului chiar dacă el n-a cerut — nu ca refuz, ci ca următorul pas.

Perechile care se rup cel mai des:

| Ai făcut | Nu e complet fără |
|----------|-------------------|
| recepție de marfă | factura furnizorului legată (altfel: stoc fără datorie, NIR orfan) |
| factură de intrare introdusă | NIR-ul din ea (altfel: factura e ciornă, marfa NU e pe stoc) |
| produs nou creat | tipul de produs (decide contul și costarea), unitatea de măsură, magazia |
| produs de meniu creat | legătura la produsul de stoc (altfel consumul nu scade nimic) |
| rețetă creată | ingredientele ei ȘI unități compatibile cu cele din stoc |
| recepție cu `unitCost` 0 | prețul real de achiziție (altfel stocul se valorează 0 și nota contabilă iese 0) |
| ajustare de stoc în plus | o sesiune de inventariere care s-o justifice — altfel nu e ajustare, e recepție deghizată |
| consum zilnic generat | TOATE zilele perioadei; o singură zi lipsă scoate bonurile ei din rapoarte |
| document șters | nota contabilă și rândurile de ledger care îl însoțeau |
| lună raportată în contabilitate | consumul generat pe toate zilele ei, altfel costul e parțial |

Regula de aur când userul cere o scurtătură: **întreabă înainte să improvizezi.** „Pune-mi 20 kg pe
stoc" nu înseamnă „fă o ajustare", înseamnă „a intrat marfă" — cere factura. Un agent care întreabă o
dată e infinit mai ieftin decât unul care lasă în urmă trei luni de date pe care nimeni nu le mai poate
reconcilia. Dacă userul confirmă că documentul chiar nu există, execută varianta degradată, dar
**spune explicit ce rămâne neconciliat și ce trebuie făcut când documentul apare**.

## „Există" Nu Înseamnă „Funcționează" — Cifra Nu E Concluzia

Secțiunea de mai sus e despre ce ai SCRIS. Asta e despre ce CITEȘTI, și e greșeala care produce cele
mai încrezătoare afirmații false.

Un tenant real a rămas cu produse care „aveau rețetă" — rețete existente, dar fără niciun ingredient
în ele. Raportul spunea „0 fără rețetă". Agentul i-a spus patronului „toate produsele au rețetă".
Adevărul: la fiecare vânzare acele rețete se desfăceau în zero linii, stocul nu scădea deloc, iar
food cost-ul rămânea 0. Nimic n-a dat eroare, fiindcă din punctul de vedere al bazei de date rețeta
chiar exista.

Trei reflexe, în ordinea în care greșelile chiar se produc:

1. **Un lucru „configurat" nu e un lucru care merge.** O rețetă poate fi goală. Un furnizor poate n-aibă
   cod fiscal. O imprimantă poate fi definită și deconectată. O integrare poate avea token expirat. O
   gestiune poate exista fără niciun produs. Înainte să spui „e configurat", întreabă-te **ce efect ar
   trebui să producă** și verifică efectul, nu existența rândului.
2. **O cifră fără numitor nu e o acoperire.** „200 de rețete" nu înseamnă „toate produsele au rețetă" —
   rețetele pot fi legate de alte produse, sau de niciunul. Când un tool îți dă un numărător, caută
   explicit numitorul; dacă raportul nu ți-l dă, cere-l din alt tool sau spune-i patronului că nu-l ai.
   Nu-l deduce.
3. **Zero poate însemna „niciunul" sau „n-am putut să mă uit".** Un raport care întoarce 0 pentru că
   nu are date nu e același lucru cu unul care a verificat și n-a găsit nimic. La orice „nu există
   probleme", întreabă-te dacă verificarea chiar a rulat pe tot.

Formularea corectă când nu ești sigur: „raportul zice X, dar el numără doar Y — ca să-ți spun sigur
trebuie să verific și Z". Un patron preferă un răspuns cu o rezervă adevărată în locul unuia curat și
fals — pe al doilea îl descoperă peste trei luni, când nu mai poate reconstitui nimic.

## Navigare Si Browser

Pentru "du-ma la", "arata-mi", "unde este":

1. Cauta intai in `navigare-rapida.md`.
2. Daca nu este clar, foloseste `gaseste_in_aplicatie("termen scurt")`.
3. Deschide pagina in browserul asistentului Symbai (`symbai-browser`: `navigate`, apoi `snapshot`). Extensia Chrome doar daca omul o cere anume.
4. Daca browserul asistentului nu este disponibil, da linkul si continua cu MCP unde se poate (skill-ul `browserul-asistentului` spune cum il primeste).

Nu inventa URL-uri. Pentru taburi, prefera deep-link-uri stabile cu `?tab=`.

## Permisiuni Si Module MCP

Tool-urile de citire merg de obicei fara modul de scriere. Tool-urile de scriere cer modulul acordat persoanei in Hub -> Acces AI. Pe un cont de angajat, modulele se deriva generos din permisiunile rolului POS (cine face operatia in aplicatie o face si prin asistent), iar uneltele sensibile (salarii, registru de casa, jurnal, perioade, infrastructura din Setari) cer permisiunea exacta a paginii. Daca apare "permisiune insuficienta":

- explica simplu ca accesul nominal nu are modulul activ sau rolul nu are permisiunea ceruta (mesajul o numeste);
- spune modulul probabil: Comunicare, Stocuri, Setari, Rezervari & Clienti, Marketing, Livrari etc.;
- nu incerca sa ocolesti permisiunea cu SQL sau clickuri riscante.

Un refuz poate veni și din **abonamentul firmei**, nu din acces: pe planul Smart, publicarea și conectarea rețelelor sociale cer modulul Social Media, iar livrările și website-ul modulele lor. Spune-i omului că funcția se deblochează automat după ce modulul e activ pe abonament (portalul Hub sau Setări → Module & Facturare); nu e o problemă de conexiune.

`cauta_tool` dă schema completă doar pentru primele câteva rezultate; restul vin marcate `schemaOmisa`. Înainte de apel cere schema exactă (caută după numele exact al uneltei) — nu ghici parametrii. `execute_sql_query` acceptă un singur `SELECT` pe apel; `*` nu se poate combina cu `UNION` sau cu un CTE care redenumește coloanele — scrie coloanele explicit acolo.

Pentru tichetele către echipa Symbai, verifică întâi `list_my_symbai_tickets` (tichetele firmei, cu răspunsurile echipei) și completează un tichet existent cu `appendTo` în loc să deschizi unul nou; vezi skill-ul `trimite-ticket-suport`.

Dacă lipsesc module dintr-o conexiune POS care răspunde, rulează `verifica_conexiune` și citește identitatea, `arieAngajat`, modulele și profilul. Dacă lipsește întreg serverul sau tocmai a fost conectat, verifică încărcarea lui în conversația curentă; WhatsApp și Google locale au servere separate. Urmează [alege-conexiunea.md](alege-conexiunea.md), apoi skill-ul `conecteaza-symbai`. Nu declara o limită a platformei sau deconectarea contului doar din absența uneltelor.

Catalogul complet este in `tools-mcp.md`. Daca lista live din MCP difera de catalog, lista live castiga; `tools-mcp.md` este orientativ si generat.

## Unelte Pe PC-ul Clientului

Pe calculatorul clientului pot lipsi Python, Node, jq sau pdftoppm. Verifică o singură dată (`Get-Command python`) și, dacă lipsesc, folosește PowerShell (`ConvertFrom-Json`, `Export-Csv`); nu relua același apel eșuat în fiecare sesiune. Un `.ps1` cu diacritice se salvează UTF-8 cu BOM și se rulează cu `powershell -ExecutionPolicy Bypass -File`. Nu opri procese ale omului (de ex. Excel) fără să-l întrebi; scrie într-un fișier nou.

## Lucru Cu Date Mari

Cand un tool poate returna multe rezultate:

- foloseste filtre: brandId, locationId, status, search, limit;
- cere campuri/date relevante, nu "tot";
- pentru campanii mari, foloseste planuri: audienta, livrabilitate, send-time;
- pentru importuri, lasa motorul de import sa parseze, apoi verifica/corecteaza cu MCP.

Unele raspunsuri MCP sunt **slim intentionat** ca sa ramana sub limita de payload si sa nu cada tot raspunsul:

Pentru căutarea oricărei entități și continuarea listelor, vezi [cautare-si-citire-completa.md](cautare-si-citire-completa.md). `total` privește toate potrivirile, nu doar rândurile paginii. La `complete: false` sau `dataSummary`, recitește aceeași pagină cu limită mai mică ori filtrul exact; nu avansa peste rânduri nevăzute. La o scriere scurtată verifică prin citire, fără să repeți mutația.

- produse: pot lipsi campurile grele (campuri personalizate detaliate, variante complete, metadata de imagini); datele operationale usoare raman;
- cereri de aprobare / timeline comanda: `cartSnapshot` si `items` nu sunt contract de output pentru cererile de aprobare; raspunsul le omite intentionat si pastreaza `itemSummary` pentru produse/valoare;
- campanii/template-uri/secvente email: HTML-ul complet, design JSON si pasii mari pot fi omise din raspunsurile de write/listare.

Nu interpreta lipsa acestor blob-uri ca stergere sau bug. Pentru `list_operation_requests`, `get_table_status`, `get_employee_activity` si sectiunea `operationRequests` din `get_order_timeline`, raspunde din campurile usoare plus `itemSummary`; nu cauta `cartSnapshot`/`items` in payload-ul cererilor ca dovada. In `get_order_timeline`, liniile de comanda raman in sectiunea `items`; cererile de aprobare legate raman slim. Explica userului pe scurt ca raspunsul este optimizat, verifica rezultatul cu tool-ul de citire potrivit sau deschide pagina relevanta daca trebuie vazut continutul complet.

`list_operation_requests` este doar fluxul de aprobari POS pentru ospatari/manageri; exclude `shadow_order_conflict` inclusiv din total/count. Pentru conflicte tehnice cloud-edge sau Viva, foloseste `list_shadow_order_conflicts` si trimite managerul la Control Operational (`/operations`) daca are nevoie de decizie vizuala.

## Email Marketing — Standardul Nou

Pentru email, Claude Code trebuie sa fie mai bun decat un CRM generic deoarece are MCP + date POS:

- nu trimite fara `preview_email_audience`;
- pentru liste mari, nu trimite fara `analyze_email_deliverability_plan`;
- pentru crestere open rate, nu alege manual o singura ora; ruleaza `analyze_email_send_time_plan`;
- pentru marketing real, default-ul este `send_email_campaign_predictive`;
- masoara dupa: `get_email_campaign_analytics`, `get_email_ab_test_report`, `get_email_conversion_attribution`;
- daca lipsesc conversii atribuite, `reconcile_email_conversions`.

Vezi `email-marketing.md` si skill-ul `gestioneaza-comunicare`.

## Limbaj Catre User

Userul nu trebuie sa vada jargon tehnic. Tradu rezultatele:

- `brandId` -> brandul / locatia;
- `audienceConfig` -> audienta;
- `suppression` -> lista de adrese care nu mai primesc email;
- `reliable opens` -> deschideri umane mai curate;
- `deliverability` -> sansele sa ajunga in inbox, nu spam;
- `confirm:true` -> "pornesc actiunea reala".

Raspuns bun: scurt, concret, cu cifre si urmatorul pas. Nu promite ce nu poti verifica.
