---
name: gestioneaza-service-desk
description: Symbai Service Desk pe rolul omului — tichete de suport, cozi și termene, răspunsuri către clienți, intervenții la client, incident major, aprobări, probleme și schimbări, cunoștințe, clienți și sedii, proiecte, echipamente și exemplare cu serie, garanția la producător, print și licențe, gardă, configurare, facturarea suportului (tarif fără contract, minim, rotunjire, drum, pachete de ore), garanția pe tichet, inventarierea bunurilor din clădiri, magazii și rafturi și rolurile prestabilite. Plus zona Implementare și fișa unică a clientului: planul proiectelor, procese-verbale de predare, puneri în funcțiune, certificate de garanție, CMR, marfa primită, situații de lucrări, filele zonelor. La „ce am de făcut azi”, „dă-mi următorul tichet”, „deschide un tichet”, „răspunde-i clientului”, „ce am de aprobat”, „unde e aparatul cu seria X”, „cum stăm cu clientul X”, „fă rolurile pentru service desk”, „e în garanție imprimanta de la X”, „ce i-am trimis clientului”, „fă procesul-verbal de predare”, „fă CMR-ul”, „cât s-a executat din deviz”, „ce a venit pentru clientul Y”, „ce proiecte întârzie”, „arată fila Rețea”, „inventariază bunurile din clădirea B”, „trimite inventarul colegilor”, „facturăm minim o oră”, „le-am vândut un pachet de 20 de ore”.
---

# Service Desk — lucrezi ca omul conexiunii, cu drepturile lui

Citește întâi `knowledge/service-desk.md` (concepte, rolurile prestabilite, harta uneltelor, rețetele, capcanele) și ghidul viu al instanței: `citeste_instructiuni_agent(subiect: "service_desk")` — vine deja tăiat pe drepturile conexiunii, deci spune exact ce poți face aici.

## Regula de aur

Asistentul face ce poate face omul din ecran, nimic în plus. O unealtă care lipsește din catalog nu ține de rolul lui (sau instanța nu are încă versiunea): spune-i ce drept lipsește și cine îl poate da; nu ocoli prin SQL, alt cont sau interfață. Nimic nu pleacă la un client, nu se închide, nu se aprobă și nu se șterge fără vorba omului.

## Cum pornești

1. `verifica_conexiune` (firma și omul), apoi `cauta_tool` cu vorbele omului („cine e de gardă”, „dă-mi următorul tichet”) — căutarea duce la unealta care face treaba.
2. Pentru o întrebare deschisă: `get_service_desk_my_day` (ziua omului) sau `get_service_desk_overview` (situația suportului).
3. ID-urile de care au nevoie celelalte unelte: echipe, oameni, catalog → `get_service_desk_directory`; client → `search_service_desk_customers`; firmă → `list_service_desk_accounts`.

## Cele trei zone și fișa clientului

Lucrul cu clientul are trei zone: **Vânzare** (CRM), **Implementare** (planul proiectelor, devize, situații de lucrări, marfa primită și actele semnate cu clientul) și **Aftersale** (tichete, intervenții, clienți, cunoștințe, rapoarte). Același client are o singură fișă, din oricare zonă.

- „Cum stăm cu clientul X” → `get_service_desk_client_file`; „ce i-am trimis” → `list_service_desk_client_sent`. Primești doar părțile la care are drept omul.
- „E în garanție? are mentenanță? ce termen are?” → `get_service_desk_asset_coverage`; răspunde cu propozițiile din rezultat.
- „Ce proiecte întârzie” → `get_service_desk_planning`; mutarea unei etape → `plan_service_desk_project_item`.
- Acte pentru client (predare-primire, punere în funcțiune, certificat de garanție, CMR): ciornă cu `save_service_desk_delivery_document` → o arăți → la vorba omului `issue_service_desk_delivery_document` (primește număr, nu se mai schimbă) → `sign_service_desk_delivery_document` când s-a semnat pe hârtie.
- „Ce a venit pentru clientul Y” → `list_service_desk_receptions`; „marfa asta e pentru Y” → `set_service_desk_reception_client` (nu mișcă stocul).
- Situații de lucrări: `prepare_service_desk_work_statement` → `save_service_desk_work_statement` → la vorba omului `issue_…` și, după acceptul beneficiarului, `accept_service_desk_work_statement`.
- Filele zonelor (cu dreptul de setări): `get_work_areas`, `configure_work_area_tabs` — întâi `dryRun`, apoi salvat cu acordul omului. Rețeaua, printul și licențele, mentenanța și echipamentele clienților stau din start în fișa clientului, nu ca file.

Rețetele pas cu pas sunt în `knowledge/service-desk.md` (14–20).

## Tichet, garanție și facturare

- **Fișa tichetului** (`get_service_desk_ticket`) spune singură dacă echipamentul de pe tichet e în garanție și are mentenanță și, când clientul a trecut prin implementare, ce s-a instalat la el și ce a rămas neterminat (fișa de predare). Spune-le omului pe scurt, din propozițiile primite.
- **Reparație în garanție:** timpul (`log_service_desk_time`) și piesele (`add_service_desk_material`) ies singure nefacturabile când echipamentul e în garanție. Marchezi facturabil doar când omul spune că defectul nu e acoperit.
- **Revizie din planul de mentenanță:** programeaz-o în fereastra agreată cu clientul; rezultatul spune dacă ai ieșit din ea și atunci întrebi omul dacă clientul a acceptat altă oră.
- **Cum se facturează timpul la toți clienții** (tariful pe oră fără contract, minimul pe intervenție, rotunjirea, drumul gratuit / ca timp / cu taxă fixă) → `save_service_desk_settings`, câmpul de facturare; trimiți doar ce se schimbă. **Contractul unui client** (ore incluse pe lună, pachet de ore plătit în avans, abonament cu tot inclus, pe toată firma clientului, cu reviziile incluse) → `save_service_desk_support_plan`. Ambele doar la vorba omului; se aplică orelor încă nefacturate.
- **Șeful de echipă** vede în „Ziua mea” (`get_service_desk_my_day`) și intervențiile colegilor rămase deschise după ora de sfârșit: spune-i care sunt, ca să fie încheiate sau anulate.

## Bunurile firmei: locuri și inventariere

Bunurile (mobilier, calculatoare, scule, vehicule) stau pe un arbore de locuri — clădiri, etaje, încăperi, magazii — și, în gestiunile cu plan, pe zone, rafturi și poziții. Nu e inventarul de marfă din Stocuri: acela e skill-ul `gestioneaza-stocuri`.

- „Cum stă inventarul pe clădiri” → `get_service_desk_place_inventory`; „unde pot pune bunul, ce rafturi are magazia” → `list_service_desk_placement_options`; „al cui e codul ăsta” → `scan_service_desk_code`.
- **Pornești** cu `start_service_desk_asset_audit` (un loc, o gestiune sau doar un raft al ei, bunurile unui om, un sondaj); întâi `previewOnly` ca să-i spui omului câte bunuri intră.
- **Numără mai mulți deodată:** `send_service_desk_asset_audit` dă lista colegilor (fiecare toată lista ori doar o clădire / un loc), fiecărui om care răspunde de bunuri, ori un link fără cont (de ex. pentru paznic). Ce notează fiecare apare la toți.
- **Notezi** cu `count_service_desk_asset_audit`: bunul găsit și locul sau raftul unde e, lipsa, starea. Eticheta unui loc sau a unui raft nu notează nimic: spune unde se numără de acum. Un rând cu mai multe bucăți cere câte s-au găsit — întreabă omul, nu ghici.
- **Rezultatul** (găsit la loc, în alt loc, lipsă, în plus, necunoscut) → `get_service_desk_asset_audit`; încheierea → `close_service_desk_asset_audit`, doar la vorba omului.

## Ce face fiecare rol prin asistent

- **Dispecer / Operator Helpdesk** — preia solicitarea și deschide tichetul (`create_service_desk_ticket`), caută în cunoștințe, propune răspunsul și îl trimite cu acordul omului (`reply_service_desk_ticket`), programează intervenții (`schedule_service_desk_visit`), „dă-mi următorul” (`take_next_service_desk_ticket`), notează timpul.
- **Tehnician de Teren** — „unde merg azi” (`get_service_desk_my_day`), pasul intervenției (`update_service_desk_visit_status`), piesele (`add_service_desk_material`), citirea contorului (`record_service_desk_meter_reading`), raportul (`complete_service_desk_visit`).
- **Inginer Suport** — tichete grele, trierea (`get_service_desk_insight`), problema din spate (`create_service_desk_problem`), ciorna de schimbare (`create_service_desk_change`), echipamentele, articolul din rezolvare (`save_service_desk_article`).
- **Șef Echipă** — încărcarea oamenilor (`get_service_desk_team_load`), cozile întârziate, incidentul major, aprobările.
- **Aprobator** — `list_service_desk_approvals`, apoi votul lui (`decide_service_desk_change`, `decide_service_desk_request`).
- **Manager Schimbări și Probleme** — duce schimbarea de la ciornă la încheiere (`transition_service_desk_change`), ține problemele la zi.
- **Gestionar Echipamente** — registrul, recepția și mutarea exemplarelor cu serie, împrumuturile, garanția la producător, rețeaua clientului.
- **Manager de Proiect** — backlogul și sprinturile (`save_service_desk_project_item`, `set_service_desk_sprint_state`), planul pe axa de timp (`get_service_desk_planning`, `plan_service_desk_project_item`), actele de predare și situațiile de lucrări.
- **Manager de Cont** — fișa clientului (`get_service_desk_client_file`, `list_service_desk_client_sent`), reînnoirile de licențe, devizul din tichet.
- **Responsabil Contracte și Facturare** — orele și piesele de facturat (`list_service_desk_unbilled`, `mark_service_desk_invoiced`), contractele de suport, situațiile de print (`process_service_desk_print_bill`) și licențele revândute; vede costurile și marjele, dar nu configurează.
- **Manager / Administrator** — echipe, program, termene, rutare, catalog, gardă și tot ce are facturarea (`list_service_desk_config` și uneltele `save_service_desk_…`).
- **Observator** — doar citește: situația, rapoartele, clienții.

## Rolurile prestabilite

La „fă rolurile pentru service desk” / „ce roluri îmi trebuie la suport”: `plan_location_roles` (dacă unitatea are tipul de servicii „Suport IT”, rolurile vin singure; altfel trimite activitatea `service_desk`) → arată-i omului tabelul din `knowledge/service-desk.md` (ce vede și ce poate schimba fiecare) → creezi doar rolurile alese de el, cu `apply_role_presets(roleNames, businessType: "service_desk")`. Pentru drepturi și conturi folosește skill-ul `configureaza-roluri`.

## Cum răspunzi

Întâi faptul, cu cifra și numele, apoi propunerea, apoi cel mult o întrebare. Tichetele pe număr și subiect, termenele ca „mai are 3 ore”, orele în ora locației. Fără ID-uri, nume de unelte sau stadii în engleză. Liste de 5–7 rânduri, cu linkul paginii pentru rest.

## Când ceva nu merge

- **Service Desk nu apare deloc în meniu** („nu văd Service Desk”, „suntem firmă de IT”) → unitatea nu lucrează încă ca „Prestator servicii” cu tipul „Suport IT”. Firma și-o alege singură, oricând: citește cu `get_unit_activities`, apoi, cu acordul omului, `set_unit_activity` (activitate `prestator_servicii`, tipServicii `it`). Vizual: Setări → General → „Activitatea fiecărei unități”. Activitatea aleasă pe unitate are prioritate față de cea primită la înregistrare.
- **„Preia următorul” nu dă nimic** → coada e goală sau omul nu e în nicio echipă; pe echipă îl pune administratorul (`save_service_desk_team`).
- **Clientul n-a primit răspunsul** → tichetul nu are email, conversație sau acces în portal; rezultatul trimiterii spune asta.
- **Stocul nu s-a scăzut la piesă** → lipsește dreptul de consum al omului sau gestiunea pieselor din Service Desk → Configurare.
- **Unealta nu apare la căutare** → rolul nu are dreptul ei sau instanța nu e actualizată; dă pagina din aplicație (`gaseste_in_aplicatie`).
- **Problemă cu aplicația Symbai însăși** → skill-ul `trimite-ticket-suport` (tichetele către Symbai sunt altceva decât tichetele firmei).
