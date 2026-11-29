---
name: gestioneaza-personal
description: Personalul — angajați (PIN/parolă), roluri & permisiuni, ture cu raionul corect pentru rutarea QR, Program Salon, contracte și salarizare, beneficii de masă cu buget, schimbarea unității. La „adaugă angajat", „programează tură", „pune ospătarul pe raion", „de ce nu intră comanda QR la ospătar", „fă contract", „masa personalului / beneficiu personal", „de ce nu se aplică beneficiul", „trimite programul pe categorii”.
---

# Gestionează personalul — angajați, roluri, ture, raioane, contracte

Citește întâi `knowledge/agent-operare-avansata.md` pentru standardul de execuție sigură, apoi `knowledge/personal-hr.md` (modal de tură câmp-cu-câmp, Program Salon, ladderul de rutare QR, unitatea) și secțiunea „⚠ De știut la scrieri prin MCP" din `knowledge/tools-mcp.md`. Pentru **beneficii de masă personal** (mâncare/băutură gratis/redus cu buget + de ce NU discount/din partea casei) citește `knowledge/beneficiu-personal.md` și vezi (g) mai jos. Pentru sarcini & checklist-uri vezi skill-ul separat `gestioneaza-sarcini`. Turele de **producție** (fabrică) sunt alt concept — nu le confunda.

**Tot ce e scriere cere modulul `personal` pe token și permisiunile nominale ale utilizatorului.** Context mereu întâi: `list_brands` + `list_locations` (ai nevoie de brandId/locationId). Roluri: `list_entities(entityType:"roles", brandId)`. Stare curentă pe brand/unitate: `get_staff_overview(brandId, locationId)`. Citește schema live înainte de apel: `list_employees` poate fi o citire de operatori pentru o gestiune, nu inventarul complet al personalului.

**Contracte/salarii/pontaj/concedii — tool-uri MCP live:** `create_employee_contract` / `update_employee_contract`, `upsert_employee_monthly_salary`, pontajul cu `record_manual_attendance` / `close_manual_attendance` / `correct_manual_attendance`, `create_leave_request` / `update_leave_request`, plus citirile `list_employee_contracts` / `list_leave_requests`. Se apelează direct. Detalii pe fiecare la (e).

## Regula de aur

ID-uri, nu nume (roleId, employeeId, floorConfigId). Caută înainte de a crea. După scriere verifică prin CITIRE. Pentru modificarea unei programări folosește `update_staff_schedule(scheduleId, ...)`. `delete_staff_schedule` permite ștergerea unei programări: citește întâi previzualizarea și folosește `confirm:true` în limitele acordului utilizatorului. Nu șterge programări legate de pontaje reale ca să ascunzi un conflict și nu confunda ștergerea programului cu ștergerea prezenței.

**Citire completă înainte de programare:** cere perioada exactă, personalul, programul existent, alocările de producție și concediile aprobate. La `get_staff_overview`, folosește `dateFrom`, `dateTo`, `query`/`employeeId`, `active` și `collection` dacă apar în schema live. Urmează `pagination.nextArguments` până la `hasMore:false`; prima pagină nu reprezintă toți angajații. Pentru un singur tip de detalii alege colecția respectivă. Dacă versiunea live oferă numai `includeDetails`, `limit` și `offset`, citește pagini mici și verifică totalurile și perioada efectiv întoarsă. Un răspuns `complete:false`/`dataOmitted` sau un interval mai scurt decât cel cerut nu dovedește că ai toate datele. Nu construi o programare completă dintr-un eșantion și nu transforma programul planificat în pontaj efectiv.

**Lucru eficient după citirea inițială:** grupează toate câmpurile cerute pentru aceeași persoană într-un singur `update_employee`. Pentru verificare colectivă folosește `get_staff_overview(collection:"employees", employeeIds:[...])` dacă schema live oferă lista. Păstrează ID-urile, perioada și rezultatele verificate. La recitirea aceleiași pagini poți trimite `ifNoneMatch` cu `revision` primit; `notModified:true` înseamnă că pagina a fost verificată și datele precedente pot fi refolosite. Nu trimite revizia la altă pagină și nu presupune că programul sau pontajul au rămas neschimbate doar pentru că fișa angajatului este identică.

**Operatori în fabrică:** pentru alocări pe ture/utilaje/zone folosește `bulk_assign_operators_to_shifts` dacă apare în catalogul live. Trimite gestiunea verificată și `assignments` cu câte un `employeeId`, `shiftId`, lista `dates` și stația efectiv cerută. Maximum 1000 de alocări pe apel, inclusiv repetările pe zile. `preview:true` verifică întregul lot; la aplicare păstrează `expectedRevision` din previzualizare și acordul deja dat. Omiterea zonei/utilajului/rolului păstrează valoarea existentă; `null` o elimină explicit. Rezultatul colectiv include ID-urile și stațiile salvate, plus avertismentele de specializare. Verifică prin `list_shift_assignments` cu `compact:true`, intervalul sau `assignmentIds`, urmând `pagination.nextArguments` până la final, fără sute de apeluri individuale. Tabelele compacte păstrează câmpurile în `columns` și valorile fiecărei înregistrări în `rows`. `bulk_create_shift_assignments` simplu nu fixează utilaje și nu înlocuiește acest flux. Nu transforma alocarea de producție în pontaj real.

## (a) Adaugă angajat + parolă/PIN

**Un cont creat nu e încă un cont cu care se poate lucra.** „Fă-i cont de manager / ospătar / casier lui X" se termină abia când omul are: **rolul corect** (cu drepturile meseriei), **o cale de autentificare** (PIN și/sau parolă) și **cont de utilizator activ**. Ordinea de lucru:

0. **Rolul întâi, din șabloane — nu compus de mână.**
   - `list_roles` → dacă rolul cerut există deja, îl folosești (verifică-l cu `describe_role` când nu ești sigur ce permite).
   - Dacă nu există: `find_role_for_job(job)` cu cuvintele userului („manager", „manager de restaurant", „ospătar care încasează"). La `apply_preset` → `apply_role_presets(roleNames:[…], confirm:true)`; drepturile vin gata din șablon. **Nu crea un „Manager" cu `create_role` și chei alese de tine** — un rol compus de mână pierde exact ce face șablonul utilizabil (PIN, acces complet) și omul nu poate marca.
   - **Mai multe șabloane cu nume apropiat** (la hotel: „Manager Hotel" conduce recepția și NU marchează pe POS; „Manager Restaurant" și „Manager" marchează și încasează): alege după ce trebuie să FACĂ omul. Uită-te la `operationalAccess` din rezultat (marcare pe POS, încasare, PIN) sau la `ambiguousPresets`; dacă cererea nu spune, întreabă o singură dată: „Trebuie să poată marca și încasa pe POS?".
   - Userul vrea o variantă proprie („manager fără acces la finanțe") → pornește tot de la șablon și restrânge-l (vezi (b) și skill-ul `configureaza-roluri`), nu de la zero.
1. `create_employee(firstName*, lastName*, brandId*, roleId*, email, phone, locationId, hireDate, baseSalary, nickname, pin)`. Alege un **rol activ** din catalog; email-ul nu este obligatoriu. Citește schema live pentru câmpurile disponibile de salariu și unități. Poreclă = numele afișat peste tot.
   - Confirmă fișa și unitățile după creare. Un angajat fără brand este disponibil pe toate brandurile; fără locație, pe toate locațiile. Cele două axe sunt independente, iar permisiunile rolului rămân aplicabile. Nu atribui artificial un brand sau o locație doar ca să apară în listă. Dacă lipsește dintr-o citire, verifică filtrul, paginarea, starea activă și aria utilizatorului înainte să schimbi fișa.
2. **PIN-ul SE poate seta prin MCP** — `create_employee(..., pin:"4321")` sau `update_employee(employeeId, pin)` chiar funcționează (confirmă cu `get_staff_overview` → angajatul apare cu `pin:"setat"`). **Parola NU se trimite prin MCP**: din fișa angajatului → „Copiază link setare parolă" (48h) → i-l trimiți, și-o alege singur. Și PIN-ul are link similar dacă preferi ca el să-l aleagă.
3. ⚠ **PIN-ul cere ca rolul să permită autentificarea cu PIN** (`pin_login`, direct sau prin `all:staff` / `all`). Dacă primești „Rolul … nu permite autentificarea cu PIN", **nu crea contul fără PIN și nu raporta „gata"**: adaugă `pin_login` pe rol cu `set_role_permissions(roleId, addPermissions:["pin_login"])` (sau alege șablonul corect), apoi setează PIN-ul. Un om care lucrează pe POS fără PIN nu poate intra pe terminal.
4. **Cine intră cu parolă** (manageri, birou): `create_employee(..., email, sendPasswordLink:true)` — primește pe email linkul și își alege singur parola; pentru cine lucrează și pe POS adaugă `sendPinLink:true`. Asta îl face și utilizator activ.
5. **Verifică înainte să spui „gata".** Citește rezultatul lui `create_employee`: spune ce permite rolul (marcare pe POS, încasare, PIN) și avertizează dacă omul n-are încă nici PIN, nici parolă. Compară cu ce a cerut userul; dacă ceva lipsește, rezolvă acum. La îndoială, `describe_role(roleId)` → `operationalAccess` + `accessWarnings`.
6. Import în masă: `bulk_create_employees(brandId*, employees[], locationId)`.

## (b) Creează/editează rol + permisiuni

**Pentru roluri + permisiuni ai un skill dedicat, mai bogat: `configureaza-roluri`** (înțelege întâi ce vede fiecare rol, apoi acționează). Tool-urile de ÎNȚELEGERE cer citire pe modulul `personal`: `list_permission_catalog` (vocabularul complet de drepturi), `describe_role(roleId|roleName)` (ce permisiuni are un rol + **ce pagini vede** + câți angajați), `preview_role_access(permissions[])` (ce pagini ar da un set de chei, ÎNAINTE de creare), `list_role_presets`, `suggest_role_setup(description)` (schiță de rol dintr-o descriere), plus `find_role_for_job(job)` și `plan_location_roles(brandId)` — cele două cu care VERIFICI dacă rolul cerut există deja, înainte să creezi ceva. Folosește-le ca să nu bifezi orb și să nu duplici roluri.

0. **ÎNTÂI verifici dacă rolul cerut există deja: `find_role_for_job(job)`** (rol real ▸ rol prestabilit ▸ abia apoi custom). La o locație nouă, `plan_location_roles(brandId)` îți spune ce roluri îi lipsesc. Nu porni niciodată direct cu `create_role`.
1. Rapid, din prestabilite: `apply_role_presets(roleNames[]*, brandId?, confirm:true)` — creează exact rolurile cerute cu permisiunile gata setate, fără duplicate. Pentru TOT setul unei verticale: `seed_default_roles(brandId*, businessType*)` (restaurant|bar|cafenea|fast_food|hotel_restaurant|catering…), idempotent.
2. Rol chiar nou (verdict `create_custom`, sau o variantă restrânsă cerută explicit): `suggest_role_setup(description)` → `preview_role_access(permissions, roleName)` → `create_role(name*, brandId*, permissions[])`. `permissions` este **listă de chei** (nu obiect `{pos:true}`). Un rol pe care se lucrează pe POS are nevoie și de `pin_login`.
3. **Adaptezi un rol existent** (cel mai des întâlnit pe viitor: „dă-i managerului și X", „scoate-i ospătarului reducerile"): `describe_role` (ce are acum) → `set_role_permissions(roleId*, addPermissions[] | removePermissions[])` → `describe_role` din nou. Adaugi/scoți doar cheile cerute; `permissions[]` ÎNLOCUIEȘTE tot setul — folosește-l numai când chiar vrei să rescrii rolul. Modificarea se aplică tuturor angajaților de pe rol: dacă schimbarea e doar pentru un om, fă-i un rol propriu pornind de la setul actual.
4. **Chei reale, din catalogul live.** `list_permission_catalog` este sursa; cheile necunoscute sunt ignorate și raportate în rezultat (`unknownKeys` / „chei necunoscute ignorate") — citește mesajul, nu presupune că s-au aplicat. „Toate dintr-o categorie": `all:<categorie>`; `all` = acces complet (Admin / Proprietar și șabloanele de manager de unitate). Citește și avertismentele din rezultat (`accessWarnings`): îți spun când rolul poate marca dar nu permite PIN, sau când numele e al unui șablon iar setul e incomplet.
5. Pagina nepermisă îl redirecționează pe angajat la „Sarcinile Mele" — dacă „nu vede o pagină", adaugă permisiunea pe rol.
6. **„Nu poate marca / nu poate încasa / nu poate intra cu PIN"** → `describe_role(rolul omului)` și citește `operationalAccess`: `takeOrders` (cere `pos_access` + `create_order`), `takePayments` (`process_payment`), `pinLogin` (`pin_login`). Completezi ce lipsește pe rolul lui — **nu-l muta pe Admin / Proprietar ca să „meargă"**; asta îi dă acces la tot (finanțe, setări, roluri).

## (c) Programează tură cu raionul corect (ca să meargă rutarea QR)

1. **Verifică ÎNTÂI Program Salon pe ziua respectivă**: aranjamentul activ pe acea zi trebuie să conțină raionul pe care vrei să pui ospătarul. Dacă raionul nu există în aranjamentul zilei, nu-l poți programa și comanda QR nu va prinde. (Configurare Program Salon → (d).)
2. **⚠ DOUĂ evidențe de tură separate — alege corect:**
   - `create_shift(employeeId*, date*, startTime*, endTime*, locationId*, floorConfigId, sectionId, sectionName)` creează **tura de casă POS** a ospătarului (predarea turei, încasările ei, raionul pentru QR) — fără `brandId`. **NU e pontajul**: pontajul (Personal → Pontaj, din care se calculează orele și salarizarea) e altă evidență decât tura de casă: prezența unui om care a uitat să se ponteze se trece cu `record_manual_attendance(employeeId, startTime, endTime?, date?, locationId?)`, plecarea cu `close_manual_attendance(attendanceId | employeeId, endTime)`, iar orele unui pontaj existent (și închis) se corectează cu `correct_manual_attendance(attendanceId, startTime?, endTime?)`. Tura de casă **ARE raion** (`sectionName`, ex. „Terasă"; mai multe = „Terasă,Bar") → rutează QR-ul pentru ziua aia, **DAR NU apare în Planificator Ture** (planificatorul citește doar programul publicat).
   - `create_staff_schedule(employeeId*, scheduledStart*, scheduledEnd*, brandId, locationId, floorConfigId, sectionId, sectionName, status)` creează programarea din **Planificator Ture**, inclusiv raionul. Trimite unitatea și raionul cerute; brandul omis se poate deduce din angajat.
   - Pentru programul în planificator folosește `create_staff_schedule` sau `bulk_create_staff_schedules`, cu `status:"published"` când utilizatorul a cerut publicarea. Modifică programarea prin `update_staff_schedule(scheduleId, sectionId, sectionName, ...)`, fără ștergere și recreare. Numele raionului trebuie să corespundă exact celui de pe mese. Pentru tura POS folosește separat `create_shift`/`update_shift` și `bulk_create_shifts`.
   - **Ore locale:** pentru programările MCP trimite ora României cerută, de exemplu `2026-09-14T10:00`, conform schemei live. Nu scădea manual diferența de fus orar și nu adăuga `Z` unei ore locale. Un timestamp cu offset explicit trebuie să reprezinte același moment (de exemplu `2026-09-14T10:00:00+03:00`). Pentru o tură de noapte, sfârșitul programării este în ziua următoare. Recitește rezultatul și verifică afișarea în `Europe/Bucharest`, inclusiv la schimbarea orei.
   - **⚠ `dayOfWeek` (Program Salon):** 0=Duminică … 6=Sâmbătă — calculează ziua REALĂ a datei, nu presupune.
3. `create_staff_schedule` cu `status:"draft"` = ciornă (invizibilă); `"published"` = vizibilă angajatului. (Tura creată cu `create_shift` nu are draft/publish — există direct.)
4. Confirmă: `get_staff_overview(brandId, locationId)` arată turele viitoare cu raionul (`sectionName`); pentru detaliu fin poți folosi accesul SQL read-only. (`get_shift_detail` e pentru turele de **producție**, nu pentru turele de personal — nu-l folosi aici.)

### Aranjează grila Planificatorului după un tabel (grupe, culori, ordinea oamenilor)

Când omul trimite un tabel (poză sau text) cu grupe de tip „Tura 1 / Tura 2 / Tura 3" și oamenii de sub fiecare:

1. `get_staff_schedule_layout(brandId, locationId)` — vezi grila de acum pe grupe, cu id-urile angajaților care pot apărea în ea și `rowId`-urile rândurilor existente.
2. Potrivește numele din tabel cu angajații din răspuns. Un nume pe care nu-l găsești sau care se potrivește cu doi oameni îl întrebi, nu îl ghicești.
3. `update_staff_schedule_layout` cu grila ÎNTREAGĂ: `sections` de sus în jos, fiecare cu `label`, `bgColor` (#rrggbb) și `employeeIds` în ordine. Păstrează `rowId` la rândurile care rămân; rândurile pe care nu le trimiți se șterg. Pentru oamenii care nu sunt în tabel alege împreună cu omul: rămân la sfârșit (implicit) sau se ascund din grilă cu `unlistedEmployees:"hide"`.
4. Primul apel e doar previzualizare. Arată-i omului pe scurt ce se schimbă (rânduri șterse, cine se mută, cine se ascunde) și, după acord, reapelează cu `confirm:true` și `expectedVersion` din previzualizare.
5. Grila aranjează doar AFIȘAREA. Turele propriu-zise se creează separat (`bulk_create_staff_schedules`); un om ascuns reapare singur cât are o tură în perioada afișată.

## (d) Configurează Program Salon (aranjament per zi)

Pregătire aranjamente (dacă lipsesc): `create_floor_zone` → `bulk_create_floor_tables` → `create_floor_config(name, brandId, locationId, zoneIds)` → `add_sections_to_config(floorConfigId, sections:[{name,color}])` → `assign_tables_to_section(floorConfigId, sectionId, tableDbIds[])`. `assignedCount` de la asignare înseamnă mese DISTINCTE, nu desktop+mobile dublat; confirmă prin `get_floor_config(section:"tables")`. Apoi **ce aranjament pe ce zi**: `create_floor_config_schedule(brandId*, dayOfWeek* [0=Duminică…6=Sâmbătă], floorConfigId*, locationId*)` pentru fiecare zi de operare. Excepțiile pe dată și presetul QR per raion (Prenume / La scanare / Confirmare ospătar) se setează din tabul Program Salon în aplicație.

## (e) Contracte CIM/PFA/Zilier + alocări + bonusuri

**MCP live** (se apelează direct): `create_employee_contract(employeeId*, contractKind*` [cim|srl_pfa|zilier|fara_contract]`, monthlyGrossSalary | monthlyNetSalary | dailyRate` [zilier]`, allocations` [`allocationType` toate de același tip: percent ≤ 100 SAU fixed ≤ brut]`, bonuses` [`bonusType`: monthly_fixed|percent_sales|per_day|one_time]`)`; editare `update_employee_contract(contractId*, …)` — ⚠ `allocations`/`bonuses` ÎNLOCUIESC tot setul (trimite lista întreagă), lasă-le nesetate ca să le păstrezi. Salariul lunii: `upsert_employee_monthly_salary(employeeId*, year*, month*, grossSalary, netSalary, bonuses)` — unic pe (angajat, an, lună), reapelarea suprascrie. Pontaj (Personal → Pontaj, intră în salarizare): `record_manual_attendance(employeeId*, startTime*, endTime?, date?)` (nu dublează un pontaj deschis) → plecarea cu `close_manual_attendance(attendanceId | employeeId, endTime*)`; corecții pe un pontaj existent cu `correct_manual_attendance(attendanceId*, startTime?, endTime?)`. Concedii: `create_leave_request(employeeId*, type*` [concediu_odihna|medical|personal|fara_plata|eveniment_special]`, startDate*, endDate*)` → `update_leave_request(leaveRequestId*, status` [pending|approved|declined|cancelled]`, reviewedBy?, reviewNote?)`. Confirmă valorile cu userul înainte de scriere.

**Documentul de contract (de exportat și trimis la semnat)**: `create_employee_contract` înregistrează doar datele (tip, salariu, valabilitate). Documentul se face în `/contracts`: șablon reutilizabil cu `create_contract_template(name, bodyHtml, variables?, brandId?, locationId?)` (HTML cu `{{angajatNume}}`, `{{salariuBrut}}`, `{{dataContract}}`, `{{angajatorCui}}` etc.), apoi `generate_contract_document(employeeContractId | employeeId, templateId?, title?)` — creează o ciornă, gata de export și semnare din `/contracts`. Fiecare apel creează un document NOU: verifică întâi că nu există deja.

**Pontaj manual (Personal → Pontaj, intră în salarizare)**: omul care a uitat să se ponteze → `record_manual_attendance(employeeId, startTime, endTime?, date?, locationId?)` (fără `endTime` rămâne deschis); plecarea → `close_manual_attendance(attendanceId | employeeId, endTime)`; corecția orelor unui pontaj existent, și închis → `correct_manual_attendance(attendanceId, startTime?, endTime?)`. Orele sunt ora României (HH:mm). Nu e tura de casă POS (`create_shift`).

**Pontaj self-service (mobil):** pe lângă pontajul cu PIN, angajații se pot ponta singuri din aplicația **Symbai Staff**, ecranul Pontaj — intrare/ieșire cu GPS (opțional selfie) și pauze cu motiv; telefoanele folosite se înregistrează per angajat, cu politică de avertizare sau blocare la telefon necunoscut. Managerul vede prezența (cu comparație planificat-vs-real) în `/staff` → tab **„Pontaje (prezență)"**. Accesul se controlează din permisiunile `attendance_view` (vede pontajele) / `attendance_manage` (le administrează) — vezi (b).

## (f) Schimbă unitatea (brand/locație)

Selectorul de unitate (sus, valabil pe TOATE paginile, nu doar /staff) filtrează lista de personal și contextul. **Comutarea unității nu se face prin MCP** (e stare de browser) — rețeta canonică (dropdown prin browserul asistentului, recomandat; sau URL `?unit=brandId-locationId`; gotcha userMutated; id-uri din `list_brands`/`list_locations`) e în `knowledge/navigare.md`, secțiunea „Schimbarea unității active". Aici, doar contextul HR: ca să CITEȘTI personalul unei unități fără să comuți, `get_staff_overview(brandId, locationId)`.

## (g) Beneficii de masă pentru personal (mâncare/băutură gratis/redus)

Detaliile complete (discovery cu owner, configurare câmp-cu-câmp, cum aplică ospătarul, cum citești rapoartele) sunt în `knowledge/beneficiu-personal.md`. Esențialul:

1. **Întâi explică regula de aur:** consumul angajaților trece DOAR prin „Beneficiu personal", NU prin „Reducere" și NU prin „Din partea casei". Reducerea/comp scad VENITUL (sunt pentru clienți); beneficiul personal intră pe linia de **cost de personal**, cu registru per angajat și buget. Canalul greșit corupe P&L-ul și rapoartele (vânzări subevaluate, comp umflat, zero atribuire/buget).
2. **Fă discovery înainte de configurare:** cine consumă (toți/rol/nominal), ce produse (tot meniul/mâncare/categorie), ce excluderi clare există (alcool, produse scumpe, taguri/tipuri), cum (gratis cu buget / preț special / procent), cât (buget/perioadă + la depășire blochează/avertizează/permite), când (oricând / doar la lucru), cine aplică (self/manager) și dacă aplicarea cere **aprobare manager**. Apoi **propune** un setup și confirmă cifrele înainte să scrii.
3. **BENEFICIAR ≠ APLICATOR:** beneficiarul mănâncă, aplicatorul pune beneficiul pe notă. Confuzia asta e cea mai frecventă.
4. **MCP** (dacă tool-urile sunt active pe instanță): citire `list_staff_benefit_rules`, `diagnose_staff_benefit_rule` („de ce nu se aplică"), `get_staff_benefit_budget`, `get_staff_benefit_report`, `list_staff_benefit_usage(date | from+to, employeeId?, ruleId?, orderId?)` (rând cu rând: nota, masa, produsul, prețul dinainte și cel final, cine a aplicat și cine a aprobat — controlul zilnic) și `get_staff_benefit_usage_summary(date, employeeId?, ruleId?)` (pe angajat și regulă: consumat azi și în lună, plafon, rămas, depășit — „cine a depășit bugetul de masă”); scriere `create_staff_benefit_rule`, `update_staff_benefit_rule`, `set_staff_benefit_employee_budget`, `toggle_staff_benefits`, `set_staff_benefit_accounting_mode`. Regulile acceptă și excluderi (`excludedProductIds`, `excludedTagIds`, `excludedProductTypeCodes`) plus `requiresApproval`; aprobarea/respingerea unei cereri se face în POS/UI dacă nu vezi tool dedicat în sesiune. Înainte de `set_staff_benefit_accounting_mode`, explică owner-ului diferența: `internal_only` rămâne intern/P&L, `separate_benefit` trimite valoarea distinctă către contabilitate ca avantaj în natură, fără să dubleze COGS. Dacă tool-urile lipsesc din sesiune → **fallback la pagină** `/staff` → tab „Beneficii Personal" (vechiul `/settings/staff-benefits` doar redirecționează).
5. **Aplicarea pe o notă rămâne în POS** (acțiune de ospătar: masă → 3 puncte → „Beneficiu Personal"); prin conexiune o explici, n-o faci.
6. **„Nu se aplică" = aproape mereu CONFIG, nu defect.** Verifică în panoul „Stare regulă" / cu `diagnose_staff_benefit_rule`: rol beneficiar ∈ permise, la lucru dacă se cere, produs în scope și nu în excluderi, buget neepuizat, aplicator permis, iar dacă `requiresApproval` este activ vezi cererea în așteptare.

## (h) Programul trimis pe grup, pe categorii

Când managerul cere programul pe categorii, de ex. „ospătarii pe un rând, apoi ajutor ospătar, șef bar, barman, ajutor bar”:

1. **Categoria vine din fișa omului.** Folosești rolul lui din `get_staff_overview` sau grupa lui din grila Planificatorului (`get_staff_schedule_layout`), nu o ghicești din nume. Pe cine nu poți încadra îl pui la sfârșit, sub „Alții”, și întrebi o dată unde îl pui.
2. **Păstrezi ordinea cerută.** Categoriile vin exact în ordinea managerului, fiecare cu oamenii ei și ora lor. O categorie fără nimeni apare cu „nimeni”, ca să se vadă golul.
3. **Salvezi preferința înainte să spui „de acum fac așa”.** Preferința trebuie să ajungă acolo unde o citește rularea de mâine:
   - dacă programul îl trimite o sarcină sau o rutină, în instrucțiunile ei (`asistent_sarcina`, `update_routine`, din conversația proprietarului);
   - dacă îl trimite asistentul din grup, în memoria lui (`remember_lesson` cu mesajul managerului ca sursă sau, pe o monitorizare Connect, `note_watch`).

   Apoi îi spui managerului, într-un rând, unde ai salvat-o. Dacă lecția așteaptă aprobarea proprietarului, îi spui și asta. O promisiune fără salvare se pierde la următoarea rulare. Regula generală: [Reguli comune, 10](../../knowledge/monitorizare-whatsapp.md#reguli-comune-pentru-asistenții-care-scriu-oamenilor).
4. Programul arătat pe grup e cel din Planificator. Dacă lipsește o categorie întreagă (de ex. barul nu are ture), spui asta; nu completezi din presupuneri.

## Click-paths în aplicație (browserul asistentului, când MCP nu acoperă)

După ce omul s-a logat o dată în Symbai în fereastra browserului asistentului:
- Angajați: `/staff?tab=list` → „Adaugă Angajat" / „Editare" → link-uri parolă/PIN pe fișă.
- Roluri: `/staff?tab=roles` → „+" rol nou sau „✨" roluri prestabilite; comutatorul „Toate (N)" per categorie.
- Ture: `/staff` (Planificator Ture) → celulă goală → completezi Angajat/Dată/Ore/Aranjament Sală/**Secțiune Atribuită**/Status → „Salvează și Publică Program".
- Program Salon: `/staff?tab=floor-schedule` → per zi alegi aranjament + preset QR per raion; excepții pe dată.
- Contracte: `/staff?tab=contracts`.
- Beneficii Personal: `/staff` → tab „Beneficii Personal" (vechiul `/settings/staff-benefits` redirecționează) → comutator global + tab Reguli (creează/editează, inclusiv excluderi și „Doar cu aprobare") → la POS, aplicarea pe masă din „Acțiuni Masă" (3 puncte) → „Beneficiu Personal"; aprobările cererilor se fac în POS/UI dacă nu există tool dedicat în sesiune.
- Pontaje (prezență): `/staff` → tab „Pontaje (prezență)" — prezența din aplicația Symbai Staff (GPS, selfie, pauze, telefoane per angajat, planificat-vs-real).

## „De ce comanda QR nu intră la ospătarul corect?" — diagnostic

Mergi pe ladder (vezi `knowledge/personal-hr.md`), în ordine:
1. **Raion gol** pe tură/pontaj — managerul n-a pus Secțiune Atribuită, sau ospătarul a deschis tură din POS fără raion. (Cea mai frecventă.)
2. **Masa nu e în aranjamentul zilei** — adăugată după ce s-a făcut aranjamentul, sau nume diferit (majuscule/spațiere) → raionul mesei iese gol.
3. **Raion scris diferit** — „Terasă" vs „Terasa" (diacritice/majuscule) → nu se potrivesc.
4. **Niciun aranjament programat azi** în Program Salon → fallback pe alt aranjament care poate nu conține masa.
5. **Tura e ciornă** sau în afara intervalului orar → nu e „activă acum".
Verifică tura din Planificator (raion corect, publicată, interval) + aranjamentul zilei din Program Salon (masa e în el, raionul scris identic). Citește live cu `get_staff_overview(brandId, locationId)` (turele viitoare cu raionul) sau, la nevoie, cu accesul SQL read-only pe evidențele de ture/aranjamente. Nu presupune. (`get_shift_detail` e pentru turele de **producție**, nu de personal.)

## Verifică prin CITIRE (nu prin UI)

După orice scriere: `get_staff_overview` (angajați, roluri, ture viitoare, pontaje) / `list_entities` confirmă; pentru contracte `list_employee_contracts(employeeId?, active?)`, pentru concedii `list_leave_requests(employeeId?, brandId?, status?)`. Interfața se actualizează abia după refresh — succes la tool = salvat, nu repeta scrierea. Dacă modulul `personal` nu e pe token („permisiune insuficientă"), explică activarea din portal Hub → Acces AI. Audit pe un angajat: `jurnal_activitate(categorie:"STAFF", angajatId)`.
