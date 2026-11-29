# CRM Vânzări — Pipeline, Lead-uri & Evenimente (`/sales-crm`)

> Pentru linkul exact către orice pagină folosește tool-ul `gaseste_in_aplicatie` — el e sursa autoritară de navigare (întoarce link direct pe subdomeniul tenantului).

## Pe scurt

**Sales CRM** (`/sales-crm`) e modulul de **management al vânzărilor și evenimentelor pe pâlnie (pipeline)** — de la prima cerere până la încasare. Aici proprietarul gestionează lead-uri/cereri ca pe „deal-uri" care avansează prin etape: o petrecere de copii la un parc, un eveniment la o sală/hotel, o rezervare mare la restaurant, o ofertă B2B. E **distinct** de CRM-ul de retenție/ciclu de viață (playbook-uri, win-back, Next Best Action — vezi `crm-automatizari-playbooks.md`).

Caracteristica-cheie: pagina e **„template-aware"** — vocabularul și taburile se adaptează după tipul de business ales (stilul CRM). Tabul „Pipeline" se redenumește automat: restaurant/cafenea/hotel → **Pipeline Rezervări**; sală/catering → **Pipeline Evenimente**; **parc de distracții → Pipeline Petreceri**; servicii → **Pipeline Vânzări**. Termenul „deal" devine în UI „rezervare/eveniment/petrecere/comandă" după vertical.

**Operarea MCP urmează catalogul live al tenantului.** Citește `list_deals` → `get_deal` și `list_sales_quotes` → `get_sales_quote`; pentru scrierile nominale folosește instrumentele disponibile descrise mai jos. Configurarea CRM, echipele, calendarul stil Calendly, Symbai Meet, materialele și Academia au [ghid dedicat](crm-configurare-calendar-training.md). Începe cu `get_crm_configuration_guide` dacă este disponibil. Documentația nu dovedește că tenantul are deja aceste funcții; nu utiliza nume legacy în locul celor descoperite live.

Rămân **UI-only** doar: regulile de capacitate și câmpurile custom de formular pe tipurile de rezervare (Setări → Sales CRM). Pentru prezentări există tool-uri separate — vezi `prezentare-vanzare-mcp.md`.

⚠ **Loc CRM nominal**: paginile de vânzări se văd DOAR de angajații nominalizați ca „User CRM" (locuri facturabile, în Setări → Sales CRM → Useri CRM). Regula se aplică inclusiv adminilor — fără nominalizare, nici adminul nu vede `/sales-crm`. „De ce nu văd CRM-ul?" = lipsă nominalizare, nu bug.

## Concepte

- **Lead / Deal** — o cerere/oportunitate cu valoare, etapă, probabilitate, agent alocat. „Won" = confirmat și a avut loc; „Lost" = pierdut.
- **Pipeline (Kanban)** — coloane = etape configurabile, carduri = lead-uri/evenimente trase drag-and-drop între etape. Pe card: **Lead Score 0-100**, Avans ✓/✗, Contract ✓/✗, buton „Avansează la etapa următoare".
- **Etapă (stage)** — coloană din Kanban: nume, culoare, probabilitate de câștig (%), marcaj „este etapa Won/Lost".
- **Ofertă comercială** — documentul cu linii, monedă, taxe, discount, valabilitate și termeni trimis clientului. Un deal poate avea mai multe variante, dar **o singură ofertă principală** conduce valoarea/moneda oportunității, split-urile și forecastul; variantele secundare nu se însumează.
- **Document emis, înghețat** — după trimitere, oferta nu se rescrie. Pentru alte condiții creezi o variantă nouă; PDF-ul istoric folosește datele înghețate la emitere.
- **Fișă de eveniment** — un deal de tip „eveniment" deschide o fișă cu până la 12 taburi (Deal, Sumar, Comunicare, Produse, Personal, Prep & Bucătărie, Producție, Cheltuieli, Contract, Recenzii, BEO, P&L). Mecanica completă (BEO, contract e-sign, avans, P&L per eveniment) e în `rezervari-clienti-evenimente.md`.
- **Tip de rezervare/eveniment** — configurabil; decide dacă e „eveniment" sau rezervare simplă și ce **capabilități** are: **Sală/Cameră, Personal, Jocuri/Atracții, Produse, Contract, Chestionar** (+ comutatoarele Producție/Cheltuieli/BEO). Capabilitatea „**Jocuri/Atracții**" e mecanismul prin care o petrecere include jocuri — esențial pentru parcuri.
- **Reguli de Capacitate** — limite (sloturi, săli, locuri) pe zi/perioadă; relevant pentru săli de evenimente și parcuri.
- **Stil CRM (per vertical)** — Restaurant / Parc de Distracții / Cafenea-Bar / Sală Evenimente-Hotel / Servicii Profesionale; schimbă vocabularul, taburile și modulele.

## Paginile

### `/sales-crm` — taburile (configurabile, se pot ascunde din setări)
1. **Dashboard** — KPI (lead-uri deschise, valoare câștigată RON, avansuri neîncasate), deal-uri recente, „Avansuri & Contracte de finalizat", card **Performanță Agenți** (per agent: deschise/câștigate, RON încasat vs pending).
2. **Pipeline** (Kanban) — etape, carduri cu Lead Score + Avans/Contract, drag-and-drop, marcaje Won/Lost, filtre brand/locație/dată.
3. **Calendar** — evenimentele și rezervările pe calendar (cu săli/jocuri).
4. **Prezentare** — pitch de vânzare live cu slide-uri dinamice, ecran complet, coach pe telefon (QR). Construcția e separată, în Setări → CRM. Vezi `prezentare-vanzare.md` + skill `construieste-prezentare`.
5. **Rezervări** — rezervările legate (vezi `rezervari-clienti-evenimente.md`).
6. **Clienți** — clienții din perspectiva vânzărilor: filtre Toți / Cu deal-uri / Neasignați / Zi de naștere în 30 zile.
7. **Mesaje** — inbox conversații (telefon/WhatsApp/Facebook/Instagram/Email/portal) cu **mod AI per conversație**: **Manual / Draft AI (AI pregătește, tu aprobi) / Auto Încrezător / Full Auto**.
8. **Task-uri** — coada de activități CRM (apel/email/întâlnire/follow-up/contract/plată), filtre Astăzi / Întârziate / Săptămâna / Toate / Finalizate.
9. **Analiză / Rapoarte** — analitice pe deal-uri și agenți pe interval.
10. **Reguli Capacitate** — limite de capacitate (sloturi/săli/locuri) pe zi/perioadă.
11. **WhatsApp** — configurarea canalului WhatsApp pentru conversații CRM.
12. **Oferte furnizori** (`?tab=supplier_offers`) — prețurile cerute la furnizori înainte de oferta către client (revânzare, integrare): ce ai cerut, de la cine, pentru ce oportunitate, dacă au răspuns, cu cât și până când e valabil prețul; cu două răspunsuri pe aceeași oportunitate, „Compară” le pune linie cu linie. Stări: ciornă → cerută → primită (cu preț) → acceptată sau respinsă; un preț primit a cărui valabilitate a trecut apare ca expirat. Nu mișcă stocul, nu e comandă și nu e factură. Fila e pornită din start la firmele de servicii, construcții și software; celelalte o pornesc din Setări → CRM → Vizibilitate.

Bara de taburi e grupată: **Vânzări**, **Clienți**, **Agendă**, **Marketing**; Materiale, Prezentare, Coduri promo și Setări sunt sub butonul **Unelte**. La firmele cu Service Desk, deasupra e comutatorul celor trei zone — Vânzare, Implementare, Aftersale (vezi `service-desk.md`).

**Fișa clientului.** Un clic pe un client (lista Clienți, cardul firmei din oportunitate) deschide fișa lui într-o fereastră, pe partea de vânzare: oportunități, oferte (oferta se deschide exact cum a plecat spre client), prețurile cerute la furnizori, cronologia și tot ce i s-a trimis. Aceeași fișă se deschide și din Implementare și din Aftersale; fiecare om vede doar partea la care are drept.

### Fișa de Deal / Eveniment (click pe un card)
Butoane lifecycle (Avans / Contract / Won / Lost), quick actions (Sună / WhatsApp / Email / Adaugă activitate), tracking avans (cerut/plătit) + contract (semnat/nesemnat) + payment link. Cardul **Oferte comerciale** arată variantele și oferta principală; de aici creezi/editezi schița, trimiți, descarci PDF-ul, marchezi acceptată/refuzată și alegi varianta care conduce oportunitatea. Pentru **parcuri/petreceri**: jocuri (lasertag/VR), atracții, tort, mascotă, decorațiuni, defalcare adulți/copii, meniuri (adult/copil), chestionare (NPS), recenzii, cronologie petrecere. Pentru evenimente mari, taburile fișei: Deal, Sumar, Comunicare, Produse, Personal, Prep & Bucătărie, Producție, Cheltuieli, Contract, Recenzii, **BEO**, **P&L per eveniment**.

**Propunere publică de ofertă (mai multe variante, un singur link)**: din Oferte (oportunitatea selectată) → panoul de propunere publici una sau mai multe oferte la un link `/oferta/...`, protejat cu parolă sau cu un cod de 6 cifre (codul se vede o singură dată, la creare; clientul poate cere și un cod pe email). Linkul expiră în cel mult un an. Clientul vede variantele, descarcă PDF-ul și acceptă una; oferta acceptată devine principală și se aplică pe oportunitate și pe eveniment. Asistentul nu are încă unealtă pentru propuneri — se fac din aplicație. Cardul unei oportunități fără persoană de contact arată firma; la trimiterea contractului de pe el se cere semnatarul.

### Funcții AI (toggle din setări)
- **Lead Score** (0-100 pe valoare/urgență/avans), **AI Briefing pre-întâlnire**, **Generator AI propunere/BEO**, **AI Sale Creator** (agent autonom care vorbește cu clienții și creează deal-uri), **Smart Follow-ups** (creează automat task-uri pentru deal-uri fără activitate), **Next Best Action**.

### `/settings/sales-crm` — Configurare CRM
Buton „**Wizard configurare rapidă**" (la prima deschidere: 3 pași cu ~20 șabloane de business, inclusiv unul dedicat **„Parc de Distracții"** — „petreceri complexe cu meniuri, săli, jocuri, mascotă"). Patru zone (taburi `general` / `pipelines` / `event-types` / `visibility`):
1. **General / Stilul CRM** — alegi verticalul (Restaurant / **Parc de Distracții** / Cafenea-Bar / Sală Evenimente-Hotel / Servicii) → schimbă vocabularul + modulele.
2. **Pipelines & Etape** (`?tab=pipelines`) — definești coloanele Kanban: nume, culoare, probabilitate %, marcaj Won/Lost, ordonare drag-and-drop.
3. **Tipuri rezervări/evenimente** (`?tab=event-types`) — tipurile (ex. „Petrecere copii", „Corporate", „Botez"), fiecare cu capabilitățile bifate (contract/jocuri/săli/personal/produse/chestionare) + **editor de șabloane de petrecere** (cronologia zilei: sosire, servire, tort… cu offset-uri de timp).
4. **Vizibilitate features** (`?tab=visibility`) — control granular cu toggle-uri: ce taburi apar în CRM, ce funcții AI, ce câmpuri/widget-uri pe fișa de Deal și pe Eveniment, ce câmpuri în formularul „Lead Nou", suita Servicii (proiecte/time tracking/tickets/retainers), integrări (Cvent, WhatsApp Business, Google/Outlook Calendar), canale de comunicare.
   Tot aici: **Useri CRM** (nominalizarea locurilor CRM facturabile).

## Fluxuri pas-cu-pas

1. **Configurezi CRM-ul pentru verticalul tău** (prima dată): `/settings/sales-crm` → „Wizard configurare rapidă" → alegi stilul (ex. **Parc de Distracții**) → wizardul setează pipeline-ul + tipurile de evenimente + vizibilitatea. Apoi rafinezi etapele (`?tab=pipelines`) și tipurile de petreceri + capabilitățile lor (`?tab=event-types`).
2. **Nominalizezi cine vede CRM-ul**: `/settings/sales-crm` → Useri CRM → adaugi angajații care vând (altfel nu văd `/sales-crm`, nici adminii).
3. **Lucrezi pipeline-ul**: `/sales-crm` → Pipeline → tragi cardurile între etape pe măsură ce avansează lead-ul; pe card vezi Lead Score, Avans, Contract; „Avansează la etapa următoare" sau marchezi Won/Lost.
4. **Deschizi o petrecere/eveniment**: click pe card → fișa cu taburi → adaugi Produse (meniul), Personal, jocuri/atracții (dacă tipul are capabilitatea), trimiți Contractul, ceri Avansul → în ziua evenimentului printezi BEO → vezi P&L. (Mecanica detaliată: `rezervari-clienti-evenimente.md`.)
5. **Prezinți oferta unui prospect**: de pe un lead → butonul „Prezentare" (sau tabul Prezentare) → datele se pre-completează din lead → rulezi prezentarea / pornești coach pe telefon. Construcția prezentării: `prezentare-vanzare.md`.
6. **Răspunzi la mesaje cu ajutor AI**: `/sales-crm` → Mesaje → alegi modul per conversație (Manual / Draft AI / Auto Încrezător / Full Auto).
7. **Vezi unde pleacă lead-urile**: pâlnia cu `get_crm_funnel` (lead-uri → confirmate → cu avans → evenimente → recenzii + rate de conversie + defalcare pe sursă).
8. **Cozile de lucru**: task-urile CRM cu `list_crm_tasks`; Next Best Action cu `list_nba_suggestions`.

## Tool-uri MCP utile

**Citire (read-only; cere grantul `readModule` al domeniului pe token):**
- `get_crm_funnel(brandId?, days?)` — pâlnia CRM + rate de conversie + defalcare pe sursă.
- `list_crm_tasks(brandId?, status?, assignedTo?, limit?)` — coada de task-uri CRM.
- `list_nba_suggestions(brandId?, limit?)` — Next Best Action (clienți de contactat acum, scor 0-100 + acțiune + motiv).
- `list_crm_playbooks` / `list_playbook_runs` — playbook-uri de ciclu de viață + istoricul rulărilor (detaliu în `crm-automatizari-playbooks.md`).
- `get_customer_timeline(customerId)` — cronologia unui client (comunicări, rezervări/evenimente, task-uri).
- `get_reservations_overview` — rezumat rezervări (setări + statistici + azi/mâine + tipuri configurate).

**Scriere — modul «Rezervări & Clienți» (`rezervari_clienti`):**
- `create_reservation` / `update_reservation` / `cancel_reservation` — rezervări.
- `create_game_reservation` — rezervare de joc/atracție (verifică ÎNTÂI disponibilitatea).
- `create_customer` / `create_customer_group` / `add_customer_group_member` — clienți & grupuri.
- `award_loyalty_points` / `create_loyalty_reward` / `create_loyalty_tier` — loialitate.

**Scriere — modul «Setări & Configurare» (`setari`):**
- `update_game_config` / `update_game_schedule` / `update_game_pricing` / `set_game_date_override` — configurarea jocurilor/atracțiilor.
- `configure_reservation_*` / `seed_reservation_settings` — sistemul de rezervări.

**Citire — modul «CRM & Automatizări Marketing» (`marketing_crm`):**
- `list_deals` / `get_deal` — listă compactă paginată, apoi fișa completă a unei oportunități.
- `list_sales_quotes(brandId?, dealId?, customerId?, status?, isPrimary?, limit?, cursor?)` — variantele comerciale, statusul efectiv, moneda, totalurile și marcajul principal; ofertele tehnice sunt semnalate separat.
- `get_sales_quote(quoteId, itemLimit?, itemCursor?)` — o ofertă cu linii paginate, note și termeni; fără snapshotul intern sau cheile tehnice.
- `get_sales_quote_summary(brandId?)` — număr și valori pe monedă/status. Numai oferta principală a deal-ului intră în pipeline/won, ca să nu dubleze forecastul.
- `get_crm_funnel`, `get_sales_analytics`, `get_crm_settings`, `list_enterprise_crm_records` — funnel, performanță, configurare și obiecte enterprise auditate.

**Scriere deal/activitate/ofertă (cont nominal prin Symbai Connect):** `create_deal` și `advance_deal` folosesc același serviciu tranzacțional ca `/sales-crm` și Symbai Staff — cer `brandId` exact și un `operationId` (UUID) pe care îl păstrezi la reîncercarea aceleiași intenții (fără dubluri), `value` doar împreună cu `currency` ISO, client existent sau `newCustomer` dedublat pe telefon/email, responsabilul implicit = persoana conectată; valoarea unei oportunități cu ofertă principală e refuzată (409) — se schimbă din ofertă. `log_deal_activity` / `mark_deal_activity_done` pentru pași și interacțiuni (cu `source` = referința mesajului din email/WhatsApp), `create_sales_quote_draft` pentru ciorna de ofertă nouă, `update_sales_quote_draft` pentru completarea unei ciorne existente (aceeași ofertă, fără variantă nouă; numai ciorne neemise). Pentru configurare folosește familia `list_crm_pipelines` / `create_crm_pipeline_stage` / `update_crm_pipeline_stage`, tipurile și regulile din [ghidul dedicat](crm-configurare-calendar-training.md), după verificarea catalogului live.

**Oferte cerute la furnizori** (cu dreptul de a lucra în CRM; aria e a oportunității — o cerere pusă pe o oportunitate o văd toți cei care o lucrează, una fără oportunitate e a celui care a făcut-o): `list_supplier_price_requests` (ce s-a cerut, cine a răspuns, ce întârzie, ce expiră), `get_supplier_price_request`, `compare_supplier_price_requests` (răspunsurile unei oportunități, cel mai mic preț pe linie și pe total; monede diferite nu se compară). Scriere, cu `operationId`: `save_supplier_price_request` face sau modifică ciorna (furnizor din listă sau scris de mână, liniile, până când e nevoie de răspuns, oportunitatea), `set_supplier_price_request_status` o duce la *cerută*, *primită* (cu prețul: total sau pe linii, valabilitate, numărul ofertei lor, termen de livrare), *acceptată*, *respinsă* sau *anulată*; `delete_supplier_price_request` șterge doar o ciornă, cu acordul omului. Acceptarea doar marchează răspunsul ales: nu comandă nimic, iar oferta către client se face tot din oportunitate. Fișa clientului, cu tot ce i s-a trimis: `get_service_desk_client_file`, `list_service_desk_client_sent` (omul de vânzări le primește pentru clienții din portofoliul lui). Taburile CRM pornite sau oprite: `update_crm_configuration` (changes.tabs — și `supplier_offers`, `materials`, `presentation`, `recordings`, `quote_insights`, `calls`, `landing`).

**Avans achitat și documente existente:** `advance_deal` schimbă numai avansul solicitat (`depositRequired`), nu încasarea. `create_event_from_deal` refolosește numai rezervarea deja legată de oportunitate. Pentru o rezervare existentă separată caută `link_existing_deal_reservation(dealId,reservationId)`; pentru o factură de avans deja emisă și integral încasată, `link_existing_event_advance_invoice(dealId,invoiceId)`. Ambele cer previzualizare și confirmarea asocierii exacte, verifică aria și clientul și sunt idempotente pe perechea de identificatori. Factura trebuie să fie activă, în RON, cu linii de avans pe 419 și încasare confirmată; asocierea nu emite alt document și nu încasează din nou. Verifică registrul și soldul cu `get_event_payment_status`. Folosește numai uneltele disponibile în catalogul live; lipsa lor cere actualizarea aplicației.

> Permisiunea exactă a fiecărui tool e în `tools-mcp.md`. „Permisiune insuficientă" → modulul `marketing_crm` nu e pe token → portal Hub → Acces AI.

⚠ **„Ofertă" înseamnă PATRU lucruri diferite — nu le confunda** (al patrulea: **oferta cerută la un furnizor**, adică prețul de achiziție pentru ce revinzi — `save_supplier_price_request`; „cere ofertă de la furnizorul X” merge acolo, nu la oferta comercială):
> 1. **Ofertă comercială pe un deal** (ce trimiți clientului) — are variante și o singură principală; se citește cu `list_sales_quotes`/`get_sales_quote` și se operează pe fișa deal-ului.
> 2. **Deviz tehnic / cotație de fabricație** — flux separat, cu versiuni și aprobări; tool-ul de listare îl marchează `technical`.
> 3. **`create_offer` = promoție/discount pe bonul de restaurant** (happy hour, 1+1). **NU** e ofertă comercială. Dacă userul cere „fă o ofertă pentru clientul X", `create_offer` e tool-ul GREȘIT — ar scrie o reducere în meniu.

## Întrebări frecvente

- **De ce nu văd pagina Sales CRM / Servicii?** → Lipsă **loc CRM nominal**. Nominalizează angajatul „User CRM" în Setări → Sales CRM → Useri CRM. Se aplică și adminilor.
- **De ce nu apare un tab pe fișa evenimentului (Producție/Contract/Jocuri)?** → Taburile depind de **capabilitățile tipului de rezervare** (Setări → Sales CRM → Tipuri rezervări). Bifează capabilitatea respectivă; există și un nivel per brand care poate ascunde taburi.
- **Cum fac ca o petrecere de parc să includă jocuri?** → Tipul de rezervare trebuie să aibă capabilitatea „**Jocuri/Atracții**" activată + lista de jocuri permise. Atunci pe fișă poți adăuga sesiuni de joc, cu meniu + sală + personal + contract, P&L consolidat.
- **Vocabularul nu se potrivește (zice „rezervări" dar eu am petreceri)** → Schimbă stilul CRM în `/settings/sales-crm` → General (alege Parc de Distracții) — taburile și termenii se rescriu.
- **Cardul nu avansează / Won nu se marchează** → Verifică etapele (`?tab=pipelines`): trebuie să existe etape marcate Won/Lost; trage cardul în coloana potrivită sau folosește „Avansează la etapa următoare".
- **Pot crea/avansa un deal prin Claude (MCP)?** → În profilul nominal auditat actual, **nu încă prin tool semantic**: Claude poate citi deal-ul și ofertele, iar operația se face în `/sales-crm`. Dacă instanța afișează explicit un tool de scriere, lista live câștigă și acel tool poate fi folosit conform confirmărilor lui.
- **De ce valoarea ofertelor nu este suma tuturor variantelor?** → Pentru că variantele sunt alternative. Doar oferta principală conduce deal-ul și forecastul; `get_sales_quote_summary` aplică aceeași regulă.
- **Pot modifica oferta după ce am trimis-o?** → Nu. Documentul emis rămâne dovadă comercială; creezi o variantă nouă și, dacă e cazul, o marchezi principală.

## Pentru acces SQL

Cu permisiunea SQL activă pe token poți răspunde, doar prin citire, la întrebări care nu au tool dedicat: descoperă întâi structura cu `list_database_tables` → `describe_database_table`, apoi interoghează cu `execute_sql_query`. Exemple de întrebări: „câte deal-uri deschise are fiecare agent?", „ce valoare are pipeline-ul pe fiecare etapă?", „câte evenimente de tip «Petrecere copii» au fost luna asta?".

## Cross-link-uri

- `rezervari-clienti-evenimente.md` — rezervări, evenimente/petreceri (fișa de 12 taburi, BEO, P&L, contract e-sign, avans), hotel — **mecanica detaliată** a ce gestionezi în pipeline.
- `jocuri-activitati.md` — atracții & jocuri rezervabile (parc de distracții): program, prețuri, sloturi, disponibilitate.
- `crm-automatizari-playbooks.md` — CRM de retenție: playbook-uri, automatizări declanșator→efect, NBA, pâlnie de ciclu de viață.
- `segmentare-clienti.md` — grupuri & segmente RFM, taguri, audiențe. `loialitate-fidelizare.md` — puncte, niveluri, recompense.
- `prezentare-vanzare.md` — tabul «Prezentare»: pitch de vânzare dinamic. Skill: `construieste-prezentare`.
- Skill dedicat: `gestioneaza-crm`.
