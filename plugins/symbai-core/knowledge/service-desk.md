# Symbai Service Desk — suportul unei firme, pe roluri

> Pentru linkul exact către orice pagină folosește `gaseste_in_aplicatie`. Catalogul live (`cauta_tool`) spune ce unelte are conexiunea ta: ce lipsește de acolo nu ține de rolul omului sau de versiunea instanței.

## Pe scurt

Service Desk e locul unde o firmă de suport (IT, service tehnic, servicii administrate) își ține **tichetele**, **clienții**, **intervențiile**, **echipamentele**, **proiectele** și **facturarea suportului**. Pagini: `/service-desk` (tichete), `/service-desk/board` (tabla), `/service-desk/dispatch` (dispecerat), `/service-desk/accounts` (clienți), `/service-desk/projects`, `/service-desk/inventory` (exemplare cu serie), `/service-desk/contracts` (print, licențe), `/service-desk/network`, `/service-desk/maintenance`, `/service-desk/problems`, `/service-desk/changes`, `/service-desk/knowledge`, `/service-desk/assets`, `/service-desk/reports`, iar pentru administrator `/service-desk/settings` și `/service-desk/migration`. Pe telefon: fila **Suport** din Symbai Staff.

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
- **Proiecte în sprinturi** — instalări și migrări, cu backlog, sprinturi și raport.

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

**Cine lucrează tichete**: `take_next_service_desk_ticket`, `create_service_desk_ticket`, `update_service_desk_ticket`, `reply_service_desk_ticket`, `log_service_desk_time`, `add_service_desk_task`, `schedule_service_desk_visit`, `update_service_desk_visit_status`, `complete_service_desk_visit`, `add_service_desk_material`, `link_service_desk_tickets`, `draft_service_desk_estimate`, `open_service_desk_ticket_room`, `declare_service_desk_major_incident`, `broadcast_service_desk_major_update`, `save_service_desk_site`, `set_service_desk_ticket_place`, proiectele (`save_service_desk_project`, `save_service_desk_project_item`, `save_service_desk_sprint`, `set_service_desk_sprint_state`), garanția la producător (`open_service_desk_oem_case`, `advance_service_desk_oem_case`), `record_service_desk_meter_reading`, `get_service_desk_team_load`.

**Cine aprobă**: `decide_service_desk_request` (cereri), `decide_service_desk_change` (votul pe schimbări).

**Cine conduce problemele și schimbările**: `create_service_desk_problem`, `update_service_desk_problem`, `create_service_desk_change`, `update_service_desk_change`, `transition_service_desk_change`, `save_service_desk_release`.

**Cine ține echipamentele**: `save_service_desk_asset`, `link_service_desk_assets`, `import_service_desk_computers`, `run_service_desk_monitoring`, `receive_service_desk_serials`, `move_service_desk_serials`, `count_service_desk_serials`, rețeaua (`save_service_desk_prefix`, `allocate_service_desk_address`, `add_service_desk_ports`, `save_service_desk_cable`, `set_service_desk_rack_position`).

**Cine scrie articole**: `save_service_desk_article` (publicarea pentru clienți cere dreptul de cunoștințe).

**Cine facturează** (dreptul *Facturare și contracte* sau administrarea): `list_service_desk_unbilled`, `mark_service_desk_invoiced`, `update_service_desk_material` (prețul unei piese și dacă se facturează), contractele de suport (`list_service_desk_config` cu `kind: support_plans`, `save_service_desk_support_plan`, `delete_service_desk_config` cu `kind: support_plan`), printul (`save_service_desk_print_contract`, `process_service_desk_print_bill`), licențele (`save_service_desk_subscription`, `record_service_desk_subscription_change`, `cancel_service_desk_subscription`, `import_service_desk_subscription_statement`).

**Administratorul** (are și tot ce are cine facturează): `list_service_desk_config`, `get_service_desk_settings`, `save_service_desk_team`, `save_service_desk_calendar`, `save_service_desk_sla_policy`, `save_service_desk_routing_rule`, `save_service_desk_catalog_item`, `save_service_desk_oncall_shift`, `save_service_desk_monitor_rule`, `save_service_desk_automation`, `save_service_desk_settings`, `delete_service_desk_config`; mentenanța și calificările (`save_service_desk_maintenance_plan`, `save_service_desk_certification`); migrarea (`get_service_desk_migration_status`, `preview_service_desk_migration`, `apply_service_desk_migration`).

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
- **Tichetele către Symbai** (probleme cu aplicația, numere SYM-…) sunt altceva: `trimite_ticket_symbai`.
- **Unelte noi.** Catalogul crește cu actualizările instanței. Dacă `cauta_tool` nu găsește o unealtă de aici, instanța nu are încă versiunea: dă calea din aplicație (pagina din lista de sus).
