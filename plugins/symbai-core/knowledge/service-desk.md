# Symbai Service Desk — suportul unei firme, pe roluri

> Pentru linkul exact către orice pagină folosește `gaseste_in_aplicatie`. Catalogul live (`cauta_tool`) spune ce unelte are conexiunea ta: ce lipsește de acolo nu ține de rolul omului sau de versiunea instanței.

## Pe scurt

Service Desk e locul unde o firmă de suport (IT, service tehnic, servicii administrate) își ține **tichetele**, **clienții**, **intervențiile**, **echipamentele**, **proiectele** și **facturarea suportului**. Pe telefon: fila **Suport** din Symbai Staff.

**Lucrul cu clientul are trei zone**, iar același client are o singură fișă, din oricare zonă:

- **Vânzare** — CRM-ul (`/sales-crm`): până semnează clientul. Ghid: `knowledge/crm-vanzari-pipeline.md`.
- **Implementare** — livrezi ce s-a vândut: `/implementare` (proiectele pe axa de timp; lucrul pe un proiect, cu sprinturi și tablă, la `/service-desk/projects`), `/construction/estimates` (devize), `/implementare/situatii` (situații de lucrări), `/implementare/documente` (marfa primită pentru client și actele semnate cu el), `/services/time` (ore lucrate).
- **Aftersale** — după predare: `/service-desk` (tichete, ca listă sau ca tablă `/service-desk/board`), `/service-desk/dispatch` (intervenții la client; întâlnirile video la `/service-desk/meetings`), `/service-desk/accounts` (clienți), `/service-desk/knowledge` (articole, cu problemele `/service-desk/problems` și schimbările `/service-desk/changes` ca vederi ale aceleiași file), `/service-desk/reports`, `/service-desk/settings`.

**File ascunse din start**, fiindcă datele lor stau în fișa clientului: `/service-desk/equipment` (toate echipamentele clienților, într-un tabel), `/service-desk/maintenance`, `/service-desk/network`, `/service-desk/contracts` (print, licențe), `/service-desk/migration`. Firma le poate arăta, redenumi și reordona din „Aranjează filele” (dreapta sus, cu dreptul de setări) sau prin asistent. Echipamentele și clădirile **firmei** sunt pe pagina separată `/facilities`; exemplarele cu serie la `/service-desk/inventory`.

**Șablonul firmei (pe domenii).** Nu orice firmă lucrează la fel după ce a vândut. Firma își alege un **șablon pe domeniu** — integrator IT și rețele; instalații electrice, sanitare și termice; climatizare și pompe de căldură; sisteme de securitate; fotovoltaice; echipamente profesionale cu instalare; mobilier la comandă și amenajări; construcții; distribuție și revânzare de echipamente; software și implementări; agenție; consultanță; servicii pe abonament; suport IT administrat; mentenanță și intervenții; service în atelier — și apoi schimbă orice alegere a lui. Șablonul hotărăște: cum numește firma ce livrează (proiect, lucrare, montaj, comandă, implementare, contract), dacă face **devize** (deloc, simple sau pe articole de lucrări), dacă ține **situații de lucrări**, dacă primește **marfă pentru client**, ce **acte** semnează cu clientul, **etapele propuse** la un proiect nou, garanția propusă și ce urmărește după predare (echipamentele clienților, mentenanță, rețea, print și licențe, probleme și schimbări). Filele din Implementare și Aftersale apar și dispar după aceste alegeri; ce ascunde sau readuce omul din „Aranjează filele” bate șablonul. În aplicație: butonul **„Șablonul firmei”** din bara de file a zonei (cu dreptul de setări). Aceleași șabloane apar și în vrăjitorul CRM (categoria „Montaj, echipamente & service”), cu etapele de vânzare ale domeniului.

**Înainte să propui un deviz, o situație de lucrări sau un act, citește șablonul firmei** (`get_work_profile`): o agenție nu face devize, un instalator de climatizare nu ține situații de lucrări, un service în atelier începe cu procesul-verbal de primire. Ce firma nu folosește nu se oferă din proprie inițiativă; dacă omul îl cere totuși, i se spune că nu e pornit în șablonul firmei și cine îl poate porni.

**Regula care contează:** asistentul lucrează cu drepturile omului conexiunii. Tot ce poate face omul din ecran poate face și prin asistent — nimic în plus. Uneltele care nu țin de rolul lui lipsesc din catalog; nu se ocolesc prin SQL, alt cont sau interfață.

Citește și ghidul viu: `citeste_instructiuni_agent(subiect: "service_desk")` — vine deja tăiat pe drepturile conexiunii.

## Concepte, pe înțelesul omului

- **Tichet** — o solicitare: *incident* (ceva nu merge) sau *cerere* (cont nou, acces, echipament; poate veni din **catalogul de cereri**, cu formular și aprobare). Are număr (T-AAAA-NNNN), client, echipă, responsabil, prioritate.
- **Prioritate** — iese din *impact* (câți sunt afectați) × *urgență* (cât de repede trebuie). Nu o alegi tu dacă omul nu a spus-o.
- **Termene** — de *răspuns* și de *rezolvare*, calculate pe programul de lucru al echipei. Stadiul „așteaptă clientul” oprește ceasul de rezolvare până răspunde clientul.
- **Stadii** — deschis, în lucru, așteaptă clientul, rezolvat, închis, anulat. „Rezolvat” cere felul rezolvării și o notă pe înțelesul clientului (el o primește). Un client care scrie după rezolvare redeschide singur tichetul.
- **Echipe și cozi** — fiecare echipă are coada ei și un mod de repartizare. „Preia următorul” dă omului un tichet doar din cozile echipelor lui: un om fără echipă nu primește nimic.
- **Trierea automată (insight)** — la deschidere, sistemul caută tichete asemănătoare, probleme cunoscute, articole potrivite, ce lipsește din solicitare și propune un răspuns.
- **Incident major** — mai multe solicitări cu aceeași cauză. Are coordonator, tichete legate, cameră de discuții și anunțuri către toți cei afectați.
- **Problemă** — cauza din spatele mai multor incidente, cu *soluția de ocolire*. **Schimbare** — o intervenție planificată, cu risc, plan de revenire, aprobări și interval. **Lansare** — un grup de schimbări.
- **Lucrul pe tichet** — sarcini date oamenilor (cu dovadă foto), **intervenții la client** (programate, pe drum, la fața locului, încheiate cu raport), piese folosite, devize, ședințe, discuția echipei.
- **Firma clientului** — contul din CRM cu oamenii de contact, **sediile** (adresă, cum se intră), echipamentele și **contractul de suport** (ore incluse pe lună, tarif).
- **Echipamente** — registrul: ale firmei și ale clienților, cu garanții, licențe, alerte de supraveghere. **Exemplare cu serie**: stoc, livrare, retur, tranzit, împrumut, garanția la producător (RMA).
- **Print gestionat** — contoare citite, situația lunară pe pagini. **Licențe revândute** — abonamente, locuri, reînnoiri.
- **Mentenanță preventivă**, **calificările oamenilor** (cine poate merge la ce), **rețeaua clientului** (prefixe, adrese, porturi, cabluri, rack).
- **Proiecte în sprinturi** — instalări și migrări, cu backlog, sprinturi și raport. **Planificarea** le arată pe toate pe o axă de timp: etape cu început și termen, jaloane (o dată fixă, de pildă predarea), ce etapă vine după care. Șantierele de construcții se văd acolo, dar se replanifică din pagina lor.
- **Fișa clientului** — una singură, deschisă din CRM, dintr-un tichet, dintr-un echipament, dintr-un proiect sau dintr-un act. Are părțile *Vânzare* (oportunități, oferte, prețuri cerute la furnizori), *Implementare* (proiecte, devize, situații de lucrări, livrări și acte), *Aftersale* (tichete, contract de suport, echipamente, sedii, rețea, print, mentenanță) și *Trimise* (tot ce a plecat spre client). Fiecare om vede doar partea lui: vânzările din portofoliul lui, suportul cu dreptul lui, banii doar cine facturează.
- **Acoperirea unui echipament** — răspunsul scurt la „e în garanție? are mentenanță? în cât timp i se răspunde?”: garanția (până când, expiră curând, expirată), planul de revizii care îl cuprinde, contractul de suport al clientului și termenele de răspuns și rezolvare. Se vede în fișa echipamentului din aplicație și, pe telefon, în Symbai Staff → Suport → Echipamente (cardul „Acoperire”; aplicațiile mai vechi arată doar data garanției).
- **Actele semnate cu clientul** — *proces-verbal de predare-primire* (ce i-ai dat), *punere în funcțiune* (ce ai instalat și pornit, probele, instruirea), *certificat de garanție*, *CMR* (scrisoarea de transport) și, după domeniu: *proces-verbal de acceptanță* (clientul confirmă un livrabil sau o etapă), *recepție la terminarea lucrărilor* (comisie, obiecții, garanția lucrării), *instruire* (cine, despre ce, cât), *custodie* (bunuri lăsate la client fără să-i fie vândute) și *primire în service* (defectul reclamat, starea aparatului, accesoriile). Firma vede doar actele din șablonul ei. Se scriu ca **ciornă**; la **emitere** primesc număr (PV-, PIF-, CG-, CMR-, pe an) și nu se mai schimbă; apoi se **semnează** (pe ecran, în aplicație, sau pe hârtie) ori se **anulează** (numărul rămâne în serie). Sunt hârtii: nu scad stocul. Certificatul de garanție și punerea în funcțiune cu termen scriu data garanției pe echipamentele de pe rânduri.
- **Marfa primită pentru client** — facturile și avizele de la furnizori care au adus marfă într-o gestiune; recepția se face ca până acum, în Intrări de marfă, iar aici se alege doar pentru ce client și ce proiect a venit, pe tot documentul sau pe un rând.
- **Situație de lucrări** — cât s-a executat dintr-un **deviz emis** într-o perioadă: pe fiecare poziție, cantitatea din perioadă, ce se făcuse înainte și ce a rămas. „Executat anterior” se adună singur din situațiile emise. Emisă primește număr (SL-, pe an) și nu se mai schimbă; se trece apoi ca acceptată de beneficiar. Valorile în bani le vede doar cine facturează.

## Rolurile prestabilite (firma care trăiește din suport)

Se creează din **Personal → Roluri** (apar singure la unitățile cu activitatea „Prestator servicii” și tipul de servicii „Suport IT”, alese de firmă în Setări → General → „Activitatea fiecărei unități” ori prin asistent: `set_unit_activity` cu activitatea `prestator_servicii` și tipServicii `it`) sau prin asistent: `plan_location_roles` (activitatea `service_desk`) și apoi rolurile alese. Rolurile se pot ajusta după creare.

| Rol | Ce vede | Ce poate schimba | Ce NU poate |
|---|---|---|---|
| **Manager Service Desk** | Tot, inclusiv costuri, tarife, marje | Tot: tichete, echipe, program, termene, rutare, catalog, gardă, contracte, facturare, migrare | — |
| **Șef Echipă Suport** | Tot, fără costuri | Tichete și repartizări, incident major, probleme și schimbări, aprobă cereri și schimbări, echipamente, articole | Configurare, facturare, costuri |
| **Dispecer Suport** | Tot, fără costuri | Deschide și repartizează tichete, programează intervenții, răspunde clienților, sedii | Echipamente, schimbări, configurare |
| **Operator Helpdesk** | Tot, fără costuri | Lucrează tichete, răspunde, își notează timpul, scrie ciorne de articole | Echipamente, schimbări, configurare |
| **Inginer Suport** | Tot, fără costuri | Tichete, probleme și schimbări (fără a le aproba), echipamente, articole | Aprobarea schimbărilor, configurare |
| **Tehnician de Teren** | Tot, fără costuri | Intervenții, piese din stoc, citiri de contoare, echipamente, raport de lucru | Schimbări, configurare |
| **Manager Schimbări și Probleme** | Tot, fără costuri | Probleme, schimbări, lansări, votul de aprobare, articole | Coada de tichete, configurare |
| **Gestionar Echipamente Suport** | Tot, fără costuri de achiziție | Registrul, exemplarele cu serie, recepții, împrumuturi, garanția la producător, rețeaua | Schimbări, configurare |
| **Manager Proiecte Suport** | Tot, fără costuri | Proiecte, sprinturi, elemente, tichete | Echipamente, configurare |
| **Manager de Cont** | Tot, fără costuri | Tichete în numele clientului, sedii, devize, CRM | Echipamente, configurare, facturare |
| **Responsabil Contracte și Facturare** | Tot, cu costuri, tarife și marje | Ore și piese de facturat (și prețul pieselor), contractele de suport, contractele și situațiile de print, licențele revândute | Lucrul pe tichete, configurare (echipe, program, termene, rutare, catalog, gardă, setări), migrare |
| **Aprobator Schimbări** | Tot, fără costuri | Doar votul pe schimbări și aprobarea cererilor trimise lui | Orice altceva |
| **Observator Service Desk** | Tot, fără costuri | Nimic | Orice modificare |

Drepturile din spate (Personal → Roluri → Service Desk): *Vizualizare*, *Lucru pe tichete*, *Probleme și schimbări*, *Aprobă schimbări*, *Registrul de echipamente*, *Bază de cunoștințe*, *Facturare și contracte*, *Administrare*. *Facturare și contracte* dă costurile, tarifele, marjele și tot lucrul cu banii, fără configurare; *Administrare* le cuprinde pe amândouă. „Nu văd unealta X” înseamnă aproape mereu că rolul omului nu are dreptul ei: spune-i ce drept lipsește și cine i-l poate da (administratorul, din Roluri).

## Harta uneltelor (caută-le cu `cauta_tool` în vorbele omului)

**Oricine vede service desk-ul**
- „Ce am de făcut azi” → `get_service_desk_my_day`. „Cum stăm cu suportul” → `get_service_desk_overview`.
- Cozi și tichete → `list_service_desk_tickets` (view: mine, unassigned, breached, major, approval; filtre pe om, client, firmă, termen), `get_service_desk_ticket`, `get_service_desk_ticket_work`, `get_service_desk_insight`.
- Echipe, oameni, catalog de cereri → `get_service_desk_directory`. Clientul după nume/telefon/email → `search_service_desk_customers`.
- Clienți → `list_service_desk_accounts`, `get_service_desk_account`, `list_service_desk_sites`.
- Intervenții și gardă → `list_service_desk_visits`, `get_service_desk_visit`, `get_service_desk_oncall`.
- Cunoștințe → `search_service_desk_knowledge`, `get_service_desk_article`, `list_service_desk_articles`.
- Probleme, schimbări, lansări → `list_service_desk_problems`, `get_service_desk_problem`, `list_service_desk_changes`, `get_service_desk_change`, `list_service_desk_releases`.
- Proiecte → `list_service_desk_projects`, `get_service_desk_project`, `get_service_desk_project_item`.
- Echipamente și serii → `list_service_desk_assets`, `get_service_desk_asset`, `list_service_desk_alerts`, `find_service_desk_serial`, `list_service_desk_serials`, `list_service_desk_loans`, `list_service_desk_transits`, `list_service_desk_oem_cases`.
- Print, licențe, mentenanță, calificări, rețea → `list_service_desk_print_bills`, `list_service_desk_subscriptions`, `list_service_desk_maintenance`, `find_service_desk_technicians`, `list_service_desk_certifications`, `list_service_desk_prefixes`, `list_service_desk_addresses`, `trace_service_desk_port`.
- Rapoarte → `get_service_desk_report`, `get_service_desk_flow_report`.
- Ce am de aprobat → `list_service_desk_approvals`.
- „E în garanție? are mentenanță? ce termen are?” → `get_service_desk_asset_coverage` (după nume, model, serie sau etichetă). Tabelul echipamentelor clienților, cu numărătorile lui (în garanție, expiră curând, fără mentenanță) → `list_service_desk_client_equipment`.
- Planul proiectelor (ce întârzie, ce se termină luna asta; cu un proiect ales, toate etapele lui) → `get_service_desk_planning`.
- Actele și marfa clientului → `list_service_desk_delivery_documents`, `get_service_desk_delivery_document`, `list_service_desk_receptions`, `get_service_desk_reception`.
- Situații de lucrări → `list_service_desk_work_statements`, `get_service_desk_work_statement`, `prepare_service_desk_work_statement` (pozițiile devizului și perioada propusă, înaintea unei situații noi).

**Fișa clientului** (o deschide cine vede service desk-ul, dar și omul de vânzări — el doar la clienții din portofoliul lui): `get_service_desk_client_file` (cine e clientul și, pe scurt, vânzarea, implementarea și aftersale) și `list_service_desk_client_sent` (tot ce i s-a trimis și ce s-a întâmplat cu fiecare: văzut, semnat, acceptat, n-a ajuns).

**Cine lucrează tichete**: `take_next_service_desk_ticket`, `create_service_desk_ticket`, `update_service_desk_ticket`, `reply_service_desk_ticket`, `log_service_desk_time`, `add_service_desk_task`, `schedule_service_desk_visit`, `update_service_desk_visit_status`, `complete_service_desk_visit`, `add_service_desk_material`, `link_service_desk_tickets`, `draft_service_desk_estimate`, `open_service_desk_ticket_room`, `declare_service_desk_major_incident`, `broadcast_service_desk_major_update`, `save_service_desk_site`, `set_service_desk_ticket_place`, proiectele (`save_service_desk_project`, `save_service_desk_project_item`, `save_service_desk_sprint`, `set_service_desk_sprint_state`), garanția la producător (`open_service_desk_oem_case`, `advance_service_desk_oem_case`), `record_service_desk_meter_reading`, `get_service_desk_team_load`. Tot ei, în Implementare: replanificarea unei etape (`plan_service_desk_project_item`: început, termen, după ce etapă vine), actele (`save_service_desk_delivery_document`, `issue_service_desk_delivery_document`, `sign_service_desk_delivery_document`, `cancel_service_desk_delivery_document`, `delete_service_desk_delivery_document`), pentru ce client a venit marfa (`set_service_desk_reception_client`, `clear_service_desk_reception_client`) și situațiile de lucrări (`save_service_desk_work_statement`, `issue_service_desk_work_statement`, `accept_service_desk_work_statement`, `cancel_service_desk_work_statement`).

**Cine aprobă**: `decide_service_desk_request` (cereri), `decide_service_desk_change` (votul pe schimbări).

**Cine conduce problemele și schimbările**: `create_service_desk_problem`, `update_service_desk_problem`, `create_service_desk_change`, `update_service_desk_change`, `transition_service_desk_change`, `save_service_desk_release`.

**Cine ține echipamentele**: `save_service_desk_asset`, `link_service_desk_assets`, `import_service_desk_computers`, `run_service_desk_monitoring`, `receive_service_desk_serials`, `move_service_desk_serials`, `count_service_desk_serials`, rețeaua (`save_service_desk_prefix`, `allocate_service_desk_address`, `add_service_desk_ports`, `save_service_desk_cable`, `set_service_desk_rack_position`).

**Cine scrie articole**: `save_service_desk_article` (publicarea pentru clienți cere dreptul de cunoștințe).

**Cine facturează** (dreptul *Facturare și contracte* sau administrarea): `list_service_desk_unbilled`, `mark_service_desk_invoiced`, `update_service_desk_material` (prețul unei piese și dacă se facturează), contractele de suport (`list_service_desk_config` cu `kind: support_plans`, `save_service_desk_support_plan`, `delete_service_desk_config` cu `kind: support_plan`), printul (`save_service_desk_print_contract`, `process_service_desk_print_bill`), licențele (`save_service_desk_subscription`, `record_service_desk_subscription_change`, `cancel_service_desk_subscription`, `import_service_desk_subscription_statement`).

**Administratorul** (are și tot ce are cine facturează): `list_service_desk_config`, `get_service_desk_settings`, `save_service_desk_team`, `save_service_desk_calendar`, `save_service_desk_sla_policy`, `save_service_desk_routing_rule`, `save_service_desk_catalog_item`, `save_service_desk_oncall_shift`, `save_service_desk_monitor_rule`, `save_service_desk_automation`, `save_service_desk_settings`, `delete_service_desk_config`; mentenanța și calificările (`save_service_desk_maintenance_plan`, `save_service_desk_certification`); migrarea (`get_service_desk_migration_status`, `preview_service_desk_migration`, `apply_service_desk_migration`).

**Cine are dreptul de setări** (șablonul firmei și filele zonelor, pentru toată echipa): `get_work_profile` (șablonul pe domeniu al firmei, alegerile ei și catalogul de șabloane) și `set_work_profile` (alege un șablon sau schimbă o alegere: devize, situații, marfă pe client, acte, etape propuse, garanție, ce se urmărește după predare); `get_work_areas` (cele trei zone cu filele și vederile lor, ce e ascuns și unde stau datele unei file ascunse) și `configure_work_area_tabs` (arată sau ascunde file și vederi, le redenumește, le reordonează, readuce o zonă la filele de pornire; cu `dryRun` vezi întâi ce s-ar schimba). Fila pe care se deschide zona (Tichete, Proiecte) nu se ascunde. Filele din Vânzare sunt taburile CRM-ului: `update_crm_configuration` (changes.tabs).

## Rețete

1. **Tichet nou dintr-un telefon, email sau mesaj.** `search_service_desk_customers` (dacă știi clientul) → `create_service_desk_ticket` cu subiectul și descrierea în cuvintele omului, `customerId` sau `requesterEmail`/`requesterPhone`. Nu alege echipa, responsabilul sau prioritatea dacă omul nu le-a spus: le pun regulile firmei. Spune-i numărul tichetului, cui a ajuns și până când se răspunde.
2. **Răspuns către client.** `get_service_desk_ticket` → `search_service_desk_knowledge` și `get_service_desk_insight` → arată-i omului textul → `reply_service_desk_ticket` doar după acordul lui. Citește în rezultat pe unde a ajuns (email, WhatsApp, portal). Dacă nu a ajuns nicăieri, spune-i să-l sune; nu pretinde că s-a transmis.
3. **„Dă-mi următorul.”** `take_next_service_desk_ticket`. Dacă nu vine nimic: coada e goală sau omul nu e în nicio echipă (`get_service_desk_directory`); pe echipă îl pune administratorul cu `save_service_desk_team`.
4. **Rezolvare.** `update_service_desk_ticket` cu stadiul „rezolvat”, felul rezolvării și nota pe înțelesul clientului; `log_service_desk_time` cu minutele spuse de om. La o rezolvare care merită ținută minte: `save_service_desk_article(fromTicketId)` scrie ciorna.
5. **Intervenție la client.** `find_service_desk_technicians` (dacă cere o calificare) → `schedule_service_desk_visit`. Dacă rezultatul arată o suprapunere, spune-i celui care a cerut; nu alege tu alt om. Pe teren: `update_service_desk_visit_status`, piesele cu `add_service_desk_material` (din stoc doar cu dreptul omului și cu gestiunea aleasă în setări), apoi `complete_service_desk_visit` cu raportul. Semnătura clientului se ia pe telefon, în Symbai Staff.
6. **Incident major.** Trierea arată mai multe solicitări asemănătoare → propune-i omului `declare_service_desk_major_incident` cu tichetele legate. Anunțul (`broadcast_service_desk_major_update`) pleacă doar cu textul aprobat de coordonator.
7. **Aprobare.** `list_service_desk_approvals` → citește-i omului pe scurt ce i se cere → `decide_service_desk_request` sau `decide_service_desk_change` numai cu decizia și motivul spuse de el.
8. **Schimbare cap-coadă.** `create_service_desk_change` (ciornă: ce, de ce, planul, cum se revine, intervalul, riscul) → `update_service_desk_change` → `transition_service_desk_change` la aprobare → aprobatorii votează → programare, execuție, încheiere. Fiecare pas la cererea omului.
9. **„Unde e aparatul cu seria X?”** `find_service_desk_serial`: unde e, al cui, garanția, documentele, istoricul. Mutări (`move_service_desk_serials`) doar la cerere.
10. **Garanție la producător.** `open_service_desk_oem_case` → `advance_service_desk_oem_case` pas cu pas; termenele de returnare aproape depășite spune-le omului.
11. **Print lunar.** Citirile cu `record_service_desk_meter_reading` → cine facturează: `process_service_desk_print_bill` (calcul → aprobare → marcată facturată).
12. **„Pune-l pe David în echipa de Nivel 1.”** `get_service_desk_directory` (echipa și omul) → `save_service_desk_team` cu adăugarea lui. Doar administratorul.
13. **„Ce avem de facturat?”** (cine facturează) `list_service_desk_unbilled` (ore și piese, pe client) → o piesă fără preț se completează cu `update_service_desk_material` → după ce omul emite factura: `mark_service_desk_invoiced`.
14. **„Cum stăm cu clientul X?” / „Ce i-am trimis?”** `search_service_desk_customers` sau `list_service_desk_accounts` (găsești clientul) → `get_service_desk_client_file`: spune-i pe scurt vânzarea, implementarea și suportul, doar părțile pe care le primești. „Ce i-am trimis” → `list_service_desk_client_sent` (pe grupe: oferte, devize și contracte; predări și situații; materiale; emailuri și mesaje) și spune ce s-a întâmplat cu fiecare. O parte care lipsește din rezultat ține de dreptul omului, nu o completa din alte surse.
15. **„E în garanție imprimanta de la X?”** `get_service_desk_asset_coverage` cu numele, modelul sau seria → răspunde cu propozițiile din rezultat: garanția și până când, dacă are plan de revizii, contractul clientului și în cât timp i se răspunde. Mai multe potriviri → întreabă care.
16. **„Ce proiecte întârzie?” / „Mută montajul pe săptămâna viitoare.”** `get_service_desk_planning` (proiectele cu ce întârzie și ce se termină curând; cu proiectul ales, etapele lui) → la cererea omului `plan_service_desk_project_item` cu începutul, termenul sau etapa după care vine. Un șantier de construcții se replanifică din pagina lui: spune-i asta, nu încerca altă cale.
17. **„Fă procesul-verbal de predare” / „fă CMR-ul” / „dă-i certificatul de garanție”.** Clientul (și proiectul, dacă e) → `save_service_desk_delivery_document` face **ciorna**, cu rândurile spuse de om (ce se predă, cantitate, serie; un rând legat de un echipament din registru îi poartă seria) → arată-i ciorna și linkul de tipărit → doar la vorba lui `issue_service_desk_delivery_document`: actul primește număr și nu se mai schimbă, iar garanția se scrie pe echipamentele de pe rânduri → când clientul a semnat pe hârtie, `sign_service_desk_delivery_document` cu numele celui care a semnat. Semnătura pe ecran se ia în aplicație. Un act greșit se **anulează** (`cancel_service_desk_delivery_document`, cu motivul și cu acordul omului; numărul rămâne în serie) și se face altul; doar ciorna se șterge.
18. **„Ce a venit pentru clientul Y?” / „Marfa de pe factura asta e pentru Y.”** `list_service_desk_receptions` (pe client, proiect, furnizor, gestiune sau cele nepuse pe nimeni) → `set_service_desk_reception_client` pe tot documentul sau pe un rând. Nu mișcă stocul și nu schimbă recepția: doar spune pentru cine a venit. Recepția însăși se face în Intrări de marfă.
19. **„Fă situația de lucrări pe devizul Z” / „cât s-a executat?”** `prepare_service_desk_work_statement` (pozițiile devizului, ce s-a executat până acum și perioada propusă) → `save_service_desk_work_statement` cu cantitățile din perioadă spuse de om (peste deviz cere o observație pe linie) → la vorba lui `issue_service_desk_work_statement` (primește număr și îngheață) → după acceptul beneficiarului `accept_service_desk_work_statement` cu numele celui care a acceptat. O situație emisă greșit se anulează (`cancel_service_desk_work_statement`, cu acordul omului) și se face alta. Situația se face doar pe un deviz **emis**.
20. **„Arată fila Rețea” / „ascunde Rapoartele” / „redenumește Intervenții”.** (cu dreptul de setări) `get_work_areas` → `configure_work_area_tabs`, întâi cu `dryRun`, apoi salvat după acordul omului. Se schimbă pentru toată echipa și se vede și în meniul din stânga.
21. **„Ce șablon avem?” / „suntem firmă de instalații, ce ni se potrivește?” / „nu facem devize” / „adaugă procesul-verbal de custodie la actele noastre”.** `get_work_profile` (cu `withTemplates: true` vezi și catalogul: pentru cine e fiecare șablon și ce pregătește) → propui șablonul sau schimbarea pe înțelesul omului → `set_work_profile`, întâi cu `dryRun`, salvat doar la cererea celui cu drept de setări. Se schimbă pentru toată firma: filele din Implementare și Aftersale se așază singure. Etapele de vânzare din CRM se aleg separat, pe brand (șablonul CRM cu același nume).

## Cum răspunzi

- Întâi faptul, cu cifra și numele: „Ai 4 tichete deschise, unul întârziat de două ore: T-2026-0412, imprimanta de la Astra.” Apoi ce propui, apoi cel mult o întrebare.
- Tichetele pe număr și subiect, oamenii și clienții pe nume, termenele ca „mai are 3 ore” sau „întârziat de ieri”, orele în ora locației.
- Fără ID-uri, nume de unelte sau stadii în engleză. Liste scurte (5–7 rânduri), restul la cerere, cu linkul paginii.
- Nu inventa cauze tehnice, pași făcuți sau promisiuni către client.
- Când ceva ține de alt om (aprobare, configurare, cost, factură), spune simplu cine îl poate face.

## Capcane

- **Mesaj care nu a ajuns la client.** Un răspuns public salvat în fir nu înseamnă că a plecat: tichetul poate să nu aibă email, conversație sau acces în portal. Rezultatul spune.
- **Stocul nu s-a scăzut.** Piesa e pe tichet, dar stocul scade doar dacă omul are dreptul de consum și firma a ales gestiunea pieselor (Service Desk → Configurare → Piese și stoc).
- **Costuri.** Prețul de achiziție, costul pe pagină, tarifele și marjele apar doar celui care facturează sau administrează. Nu le calcula din alte surse pentru un om care nu le vede.
- **Chei de integrare** (adresa de email de suport, agentul de pe echipamente, anunțul livrărilor) se generează și se copiază din Service Desk → Configurare → Conectări, nu prin asistent.
- **Nu închide, nu anula și nu șterge** nimic din proprie inițiativă. Un articol depășit se retrage, nu se șterge.
- **Actul emis nu se mai schimbă.** Întâi ciorna, arătată omului; emiterea, semnarea și anularea doar la vorba lui. Nu emite „ca să vedem cum arată”: numărul rămâne în serie chiar și anulat.
- **Actele nu scad stocul.** Procesul-verbal și CMR-ul sunt hârtii; ieșirea din stoc se face cu avizul sau factura, din fluxul lor.
- **„Procesul-verbal de predare” poate însemna două lucruri**: actul către client (`save_service_desk_delivery_document`) sau predarea de bunuri între colegi (`hand_over_service_desk_assets`). Fără client în cerere, întreabă.
- **Fișa clientului pentru omul de vânzări** arată doar clienții și ofertele din portofoliul lui; „nu găsesc clientul” poate însemna că e al altui coleg.
- **Tichetele către Symbai** (probleme cu aplicația, numere SYM-…) sunt altceva: `trimite_ticket_symbai`.
- **Unelte noi.** Catalogul crește cu actualizările instanței. Dacă `cauta_tool` nu găsește o unealtă de aici, instanța nu are încă versiunea: dă calea din aplicație (pagina din lista de sus).
