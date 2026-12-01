---
name: configureaza-aplicatie-staff
description: Configurează Aplicația Staff (Symbai Staff) — cardul „În Aplicație Staff" din /menu/platforms, profiluri livrator/agent teren/CRM/task-uri/producție, preview telefon și legătura cu rolurile reale. La „configurează Aplicație Staff", „ce vede livratorul", „ascunde CRM pentru livratori", „container QR pe mobil", „unde descarc aplicația Staff".
---

# Configurează Aplicația Staff

Userul vrea să configureze sau să înțeleagă **Symbai Staff**: aplicația angajaților pentru livratori, agenți de teren, CRM/vânzări, task-uri, recepție, operare marfă și producție/fabrică cu containere QR. Configurarea se face în POS web pe **/menu/platforms**, prin cardul **„În Aplicație Staff"**.

Nu confunda:
- **Platforma Clienți / Portalul clienților** = ce vede clientul public → skill `configureaza-portal`, tool-uri `configure_portal_*`.
- **În Aplicație Staff / Symbai Staff** = ce vede angajatul în aplicația staff, profiluri și preview → acest skill.
- **Aplicația mobilă în sine** (cea instalată pe telefonul angajatului) se actualizează ca orice aplicație de telefon — nu se modifică din acest dialog.

## Unde se descarcă aplicația

- Android: https://play.google.com/store/apps/details?id=com.symbai.staff
- iPhone: https://apps.apple.com/ro/app/id6786682868

La prima pornire, angajatul scrie adresa firmei (aceeași ca în browser, de forma numefirma.symbai.app), apoi intră cu contul lui de angajat. Ce vede după login decid rolul lui și configurarea de mai jos. Dacă un link nu se deschide, caută „Symbai Staff” în magazin.

## Înainte de orice

1. Citește `knowledge/expo-aplicatii-mobile.md` pentru cum funcționează aplicația mobilă Symbai Staff.
2. Pentru roluri și permisiuni reale citește `knowledge/personal-hr.md`.
3. Pentru livratori și dispecerat citește `knowledge/livrari-comenzi-online.md`.
4. Pentru agenți de vânzări / CRM teren citește `knowledge/crm-vanzari-pipeline.md`.
5. Pentru producție/fabrică, containere QR și predări între stații citește `knowledge/productie-fabrica.md`.
6. Pentru navigare și screenshot citește `knowledge/condu-chrome.md`.

## Ce configurează dialogul

Dialogul **„În Aplicație Staff"** configurează prezentarea reală a aplicației angajaților, separat pentru fiecare rol:
- **profilul de lucru** al rolului (livrator, depozit, producție, HACCP, QC, manager etc.);
- **funcțiile de prezentare** per rol;
- **primul tab** deschis după login;
- **ordinea taburilor** autorizate;
- **densitatea**, hinturile pentru manager și profilul implicit din preview.

Important: această configurare **nu schimbă permisiunile rolului**. Permisiunile din **Personal → Roluri** (`/staff?tab=roles`) rămân limita de siguranță: un tab sau o funcție neautorizată este eliminată chiar dacă a fost cerută în prezentare. Configurarea decide ce apare prima dată și cum este organizată munca deja permisă.

## Catalogul profilurilor

Nu porni de la un tabel vechi sau de la un număr fix de preseturi. `get_staff_app_config.availableProfiles` este catalogul live și sursa de adevăr pentru versiunea instalată. Familiile curente sunt:

- lucru general: `tasks_basic`;
- stoc și ospitalitate: `stock_kitchen`, `warehouse_logistics`, `kitchen_staff`, `reception_stock`;
- livrare și expediție: `driver_basic`, `driver_sales`, `b2b_dispatcher`, `b2b_picker`, `b2b_loader`;
- fabrică: `factory_planner`, `factory_operator`, `factory_haccp`, `factory_qc`, `factory_quality_manager`, `factory_shift_lead`, `factory_production_manager`, `factory_executive`, `factory_maintenance`, `factory_engineer`;
- administrativ și comercial: `staff_hr`, `accounting_finance`, `sales_location`, `sales_field`.

Funcțiile configurabile curente acoperă: sarcini, recepție marfă, manipulare depozit, bucătărie/KDS, recepție hotel, reaprovizionare camere, livrări, vânzare pe livrare, dispecerat/picking/încărcare B2B, CRM, vizite teren, execuție și planificare fabrică, QC, etichete, mentenanță, HACCP, HR, financiar, mesaje, rapoarte și apeluri. Folosește cheile și descrierile din `availableFeatures`, returnate live; permisiunile rolului elimină automat orice funcție neautorizată.

## Ce vede efectiv angajatul în aplicație

- **Sarcini**: aplicația are ecran/tab propriu pentru sarcinile angajatului (`tasks` / „Azi/Sarcini”), cu prioritate, termen și dovada cerută. Pentru creare, atribuire și verificare folosește skill-ul `gestioneaza-sarcini`, apoi confirmă prin `get_my_tasks`.
- **Fabrică**: tabul **Fabrică** are subtaburi **Azi**, **Scan**, **QC**, **Etichete**, **Rețete**. Din lista de operații operatorul poate porni/finaliza operații și marca QC OK/blocat; scanarea QR returnează container/lot/șarjă și poate porni următoarea operație sau printa eticheta containerului scanat.
- **Etichete producție**: operatorul alege o imprimantă activă și printează eticheta pentru ultimul container scanat sau pentru containerele vizibile din operațiile zilei. Nu promite crearea unui container nou dacă nu vezi butonul în aplicație.
- **Container / QR**: nu trimite userul la linkuri directe de container. Pentru detalii/verificare, tu folosești `exec_scan_container` / `exec_get_container_info`; pentru acțiunea fizică operatorul scanează în tabul **Scan** din aplicație sau în scannerul web.
- **Pontaj**: ecranul **Pontaj** din Symbai Staff — pontare self-service cu GPS (opțional selfie) și pauze cu motiv; managerul vede prezența în `/staff` → tab „Pontaje (prezență)".
- **HACCP pe mobil**: temperaturile și sarcinile HACCP se pot loga direct din aplicație — nu-i spune userului că HACCP e doar pe web.
- **Telefon de comenzi (livrări)**: pe telefonul firmei care primește comenzi, Profil → Setări → „Telefon de comenzi". Android 10+, Symbai Staff aleasă ca aplicație de identificare a apelantului, notificări permise, clienții nesalvați în agenda telefonului. La apel apare „Sună un client” cu numele și ultima adresă, iar atingerea deschide comanda pentru acel număr. Rolul are nevoie de „Creare comenzi” și acces la Livrări. Detalii: `knowledge/livrari-telefon-memorie-clienti.md`.
- **Inventariere**: numărarea fizică de stoc (inventarierea) se poate face din Symbai Staff, direct din depozit.
- **Cockpit Manager + Marketing**: managerii au un cockpit dedicat în aplicație, iar tabul **Marketing** permite postarea pe rețelele sociale direct de pe telefon.
- **Limbă și aspect**: selector de limbă pe ecranul de login (24 de limbi în POS/Staff, 32 în Portal — util pentru angajați străini); tema Zi/Noapte per angajat (Auto/Zi/Noapte) și Modul Performanță pentru telefoane slabe se aleg din Symbai POS, ecranul Operațiuni → Afișaje.

⚠ Aceste ecrane EXISTĂ în versiunile curente — nu sugera că lipsesc; dacă userul nu le vede, cel mai probabil are aplicația neactualizată sau rolul fără permisiunile potrivite.

Important: acestea sunt acțiuni fizice în aplicația mobilă. Prin MCP poți crea/citi sarcini, producție, loturi, QC și predări, dar nu simulezi camera sau imprimanta din chat; trimite operatorul în Symbai Staff și verifică apoi prin citire.

**Regula PIN:** PIN-ul la operațiile de fabrică din Symbai Staff se alege per unitate, în cardul Aplicației Staff → „PIN la operațiile de fabrică” (MCP: `configure_staff_app_defaults` cu `deviceMode`; citire: `get_staff_app_config` → `deviceMode`):
- **Automat** (implicit): telefonul confirmat (o conectare cu parola + tura pornită din Pontaj) lucrează fără PIN; telefonul neconfirmat cere PIN-ul operatorului.
- **Telefon personal** (`personal`): fiecare angajat are aplicația lui — după conectare (PIN sau parolă) nu se mai cere PIN; semnează angajatul conectat.
- **Terminal comun** (`shared`): același telefon/terminal e folosit de mai mulți angajați — fiecare operație se confirmă cu PIN-ul celui care o face, chiar și pe telefonul confirmat.

Rolul, unitatea și calificarea autorizează în continuare operația; setarea decide doar dacă se cere PIN. La „nu mai vreau PIN pe telefoane” alege `personal`; la „mai mulți oameni folosesc același terminal” alege `shared`. Workstation Tablet rămâne oricum stație partajată, cu PIN.

## Preview-ul de telefon

Preview-ul e gândit ca un telefon real, în brandul Symbai. Butoanele sunt clickabile pentru simulare și îl ajută pe user să înțeleagă ce vede angajatul.

Pentru profilul **Livrator simplu**:
- primul tab este **Livrări**;
- apar **Sarcini** când rolul are `tasks_view`, plus **Pontaj** și **Mai mult**;
- CRM-ul este ascuns;
- vede tura activă, GPS live, numărul de comenzi active, ruta și cash-ul;
- vede următoarea oprire, coada de livrări și statusul comenzii;
- butoane de simulare: **Traseu**, **Sună**, **Problemă**, **Pornesc cursa**, **Am ajuns**, **Poză**, **Încasez**, **Marchez livrată**, **Reiau simularea**;
- „Marchez livrată" devine disponibil doar după dovada foto și încasarea cash în preview.

Pentru profiluri mixte:
- taburile se aleg din funcțiile active: Azi/Acasă, Fabrică, Livrări, Pipeline, Acțiuni, Mesaje, Mai mult;
- tabul **Azi/Sarcini** arată sarcinile proprii și dovada cerută;
- tabul **Fabrică** arată operațiile active, scanarea containerelor, QC/blocaje și etichetele QR;
- tabul **Livrări** are **Vezi ruta** și **Sună client**;
- tabul **Pipeline** arată lead-uri/deal-uri;
- tabul **Acțiuni** are apel rapid, check-in vizită, follow-up;
- tabul **Mesaje** arată WhatsApp/Portal/Intern;
- tabul **Mai mult** arată Profil, Rapoarte, Notificări.

## Denumiri corecte

Cu userul folosește numai denumirile oficiale: **Symbai Staff**, **Aplicație Staff**, **În Aplicație Staff**. „expo-sales" e doar un identificator tehnic de canal — nu-l folosi în conversația cu userul.

Dacă userul vede în aplicație un logo sau un nume vechi, cel mai probabil are o versiune veche a aplicației sau un cache vechi: recomandă-i să actualizeze aplicația Symbai Staff de pe telefon; dacă problema persistă, raportează cu `trimite_ticket_symbai`.

## Workflow

1. Identifică unitatea ca pereche **brand + locație**. Nu cere `warehouseId`: depozitul nu definește unitatea Staff.
2. Dacă nu este indicată unitatea, lasă selecția automată: singura unitate accesibilă sau, când sunt mai multe, prima pereche activă accesibilă în ordine deterministă.
3. Citește indexul cu `get_staff_app_config`, apoi cere `roleId` pentru fiecare rol vizat.
4. Pentru fiecare rol verifică ocupația principală, `effectiveHome`, `phoneTabBar`, `phoneWarnings`, `audit`, `recommendation` și eventualele override-uri ignorate de RBAC. Ce vede omul pe telefon este `phoneTabBar.bar` (cel mult 4 spații plus Profil); restul spațiilor stau în Profil → „Spațiile mele”. `effectiveTabs` listează toate spațiile autorizate, nu bara de jos. Spune-i utilizatorului avertismentele din `phoneWarnings` (filă în afara barei, Pontaj în Profil, filă proprie care nu apare, filă cu blocuri care cere o versiune mai nouă a aplicației Staff) înainte de confirmare. `setupSummary` spune direct ce roluri cer permisiuni și ce roluri cer doar reorganizare.
5. Dacă trebuie schimbate drepturile reale, folosește **Personal → Roluri** (`/staff?tab=roles`). Dacă trebuie doar organizată aplicația, păstrează permisiunile și configurează prezentarea Staff.
6. Pentru un rol obișnuit, preferă `configure_staff_app_role(roleId, applyRecommendedLayout:true, expectedConfigHash, confirm:false)`. Folosește `profileId/homeTab/tabOrder` manual numai când userul cere o organizare diferită și justificată.
7. Arată utilizatorului propunerea din preview și cere-i confirmarea explicită. Numai după acordul lui retrimite exact aceeași schimbare cu `confirm:true` și `expectedPreviewHash=proposedConfigHash`.
8. Recitește cu `get_staff_app_config` și `roleId`. Confirmă hash-ul nou, primul tab, bara de jos (`phoneTabBar`) și lipsa ecranelor neautorizate.
9. Pentru mai multe roluri folosește `configure_staff_app_roles`. Cu `roleIds`, orice rol inexistent, inactiv, din alt brand sau imposibil de prezentat oprește întreaga operație. Fără `roleIds`, tool-ul analizează toate rolurile active ale unității, aplică atomic rolurile valide și raportează separat rolurile sărite: `reason:"permissions"` se repară în Personal, iar `reason:"presentation_conflict"` în override-urile platformei.
10. Pentru setările generale folosește analog `configure_staff_app_defaults`, tot în doi pași (preview, apoi confirmare).
11. Dacă lucrezi vizual, deschide **/menu/platforms** → **„În Aplicație Staff"**, verifică telefonul de preview și salvează. Pentru cameră, QR și imprimare, verificarea finală se face pe un telefon cu Symbai Staff.

## Ce se poate prin MCP

Există patru tool-uri dedicate:

- `get_staff_app_config(brandId?, locationId?)` întoarce hash-ul, `setupSummary`, indexul rolurilor, `availableProfiles` și `availableFeatures`. Cu `roleId` primești taburile, auditul și recomandarea detaliată. Pentru scriere cere prin `section` catalogul necesar (`menuCatalog`, `homeCatalog`, `pageBlockCatalog`, `workspaceCatalog`). `section=config` citește setările salvate. Continuă un rezultat paginat cu `nextArguments`. Verifică parametrii expuși de versiunea instalată. Versiunile anterioare întorc direct cataloagele.
- `configure_staff_app_role(roleId, expectedConfigHash, ..., confirm)` — modifică numai prezentarea unui rol. `applyRecommendedLayout:true` deduce profilul, primul tab și ordinea din meserie + permisiuni; alternativ poți trimite manual `profileId`, `featureOverrides`, `homeTab`, `tabOrder` sau `resetRole`. Tot aici: ce apare în meniul din fila „Profil” (`menuItems` sau, cu categorii și titluri, `menuLayout`), numele filelor de jos (`tabLabels`) și **pagina principală Depozit** (`homeItems`): ce cozi, atenționări și scurtături vede rolul și în ce ordine, în patru zone (Antet, Ce ai de făcut, Necesită atenție, Lucrul cu marfa). Cheile posibile vin din `homeCatalog` în `get_staff_app_config`. Lista doar ascunde — o intrare apare numai dacă rolul are dreptul; `[]` = doar antetul, `null` = tot ce permit drepturile. Dacă abonamentul nu include vânzarea prin casa Symbai (`planExcludesSales`), ecranele de vânzare nu apar oricum.
  - **Meniul „Profil” cu descrieri**: în `menuLayout` fiecare pagină primește nume (`label`, max 60) și rândul mic de sub nume (`hint`, max 90) sau îl pierde (`hintHidden:true`; nu le trimite pe amândouă). Id-urile categoriilor și descrierile implicite vin din `menuCatalog` (`id`, `items[].hint`); pagina fără `hint` acolo n-are rând mic, dar poate primi unul.
  - **Ecranele de lucru alese pe părți** (`workspaceBlocks`): Fabrica (`factory_ops`/`factory_haccp`), Marketing, Bucătăria, Control stoc, Panoul (`manager`), Financiar, Lucrări (`construction_hub`), Șantiere (`worksites`) și Personal (`hr`). Părțile și piesele lor vin din `workspaceCatalog`: o parte (`type:"section"`) se mută, se redenumește (`label`), își schimbă explicația (`hint`, doar unde `hintable`) sau se ascunde (`hidden`, doar unde `hideable`); piesele ei (`items`) se ordonează, se redenumesc (max 24), primesc rând mic (max 80, doar piesele `hintable`) sau se ascund. Între părți se pun butoane, rapoarte și titluri ca la filele proprii. Panoul are `fixedOrder` (doar părți, fără blocuri proprii), iar indicatorii lui (`itemsHideOnly`) doar se ascund. Un ecran trimis își înlocuiește aranjarea; `null` îl readuce la implicit. Ecranele noi cer aplicația cel puțin `minAppVersion` (1.0.12); pe telefoane mai vechi rămâne ecranul implicit, semnalat în `phoneWarnings`.
  - **File proprii** (`customTabs`, pagini din blocuri — vezi `pageBlockCatalog`) și **pagini adăugate pe Depozit/Recepție** (`tabPages`). Totul doar aranjează: drepturile rolului rămân limita.
  - **Fila care deschide direct o pagină**: `customTabs[].page` = `team_schedule` («Programul echipei», cu «Programul meu» în aceeași pagină) sau `my_schedule` — fila arată programul de cum o apeși, fără butonul din mijloc (`customTabDirectPages` în `get_staff_app_config`). Echipa apare doar dacă rolul vede colegii (`update_role(roleId, seesTeamSchedule:true)`), fără `schedule_manage`.
  - **«Grupuri» scoasă din bara de jos**: `groupsInBar:false` — locul ei îl ia următoarea filă; grupurile rămân în Profil → „Spațiile mele”, cu notificările lor. `true`/`null` o readuce pe locul 2. Bara reală, cu ce rămâne pe dinafară, e în `phoneTabBar`.
  - Ambele cer Symbai Staff 1.0.12 sau mai nou; pe telefoanele mai vechi fila arată ca înainte și «Grupuri» rămâne pe locul 2 (semnalat în `phoneWarnings`).
- `configure_staff_app_roles(roleIds?, expectedConfigHash, confirm)` — pregătește și aplică atomic prezentarea recomandată. Pentru o selecție explicită refuză tot lotul dacă un rol nu este valid; fără selecție aplică rolurile valide și raportează rolurile sărite. Nu schimbă permisiuni.
- `configure_staff_app_defaults(expectedConfigHash, ..., confirm)` — modifică `density`, `showManagerHints`, `defaultPreviewProfile` și `deviceMode` (PIN la operațiile de fabrică: `auto`, `personal`, `shared`) pentru unitate.

Scrierile cer `expectedConfigHash` din ultima citire. Cu `confirm:false` întorc `proposedConfigHash` fără salvare; confirmarea cere atât `confirm:true`, cât și `expectedPreviewHash=proposedConfigHash`, pentru exact aceeași unitate și propunere. Dacă oricare hash s-a schimbat, recitește și reaplică patch-ul. Pentru roluri reale și permisiuni folosește separat tool-urile de Personal.

Pentru orice acțiune reală de livrare (asignare șofer, status comandă, incident, flotă) folosește skill-ul `gestioneaza-livrari` și tool-urile de livrări. Dialogul **„În Aplicație Staff"** este preview/configurare de afișare, nu dispecerat operațional.

Pentru sarcini reale folosește skill-ul `gestioneaza-sarcini`. Pentru fabrici folosește `productie-flux` / `productie-fabrica`: prin MCP citești și scrii producția, dar acțiunile fizice pe containere (scanare cu camera, printare) se fac în Symbai Staff sau în scannerul web, apoi verifici prin `exec_scan_container` / `exec_get_container_info` / `exec_list_handovers`.

## Răspunsuri scurte utile

- „Ce vede livratorul?" → deschide „În Aplicație Staff", preset **Livrator simplu**, arată telefonul: Livrări, rută, sună, status, poză, încasare, marcare livrată.
- „Vreau livrator fără CRM" → profil `driver_basic`; verifică Livrări primul, Sarcini când are `tasks_view`, Pontaj și Mai mult, fără Pipeline sau Acțiuni comerciale.
- „Vreau livrator care poate vinde" → preset **Livrator cu vânzări**; are livrări + pipeline + mesaje + apeluri.
- „Ce vede operatorul de fabrică?" → profilul live `factory_operator`; arată spațiul Fabrică: operațiile zilei, Scan, QC, Etichete și Rețete.
- „Ce vede magazionerul?" → `stock_kitchen` pentru recepție/stoc de bază sau `warehouse_logistics` pentru recepție, amplasare, mutări, picking, încărcare și predare.
- „Ce vede bucătarul?" → `kitchen_staff`, cu sarcinile și comenzile KDS autorizate, fără ecrane de fabrică/depozit doar pentru că numele rolului conține „bucătar".
- „Vreau să printez eticheta unui container de pe telefon" → în Symbai Staff: Fabrică → Scan (scanează containerul) → Etichete → „Printează ultimul container scanat"; verifică apoi prin `exec_get_container_info`.
- „De ce nu vede agentul X CRM-ul?" → verifică rolul real în Personal și permisiunea de acces CRM; preview-ul nu acordă permisiuni.
- „De ce nu vede implementatorul fila Implementări / pornește pe alt ecran?" → `get_staff_app_config`: rezumatul numește oamenii care nu pot deschide primul ecran al rolului lor. Implementările cer un cont Avansat (implementatorul lucrează prin asistentul lui): tipul contului Avansat din Personal → fișa angajatului sau un drept de nivel Avansat pe rol. „Toate aliniate” la aspect nu înseamnă că omul poate intra.
- „De ce arată alt logo?" → versiune veche de aplicație sau cache — recomandă actualizarea aplicației; dacă persistă, trimite ticket.
