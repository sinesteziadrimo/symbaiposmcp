# Symbai — ce este și cum se leagă modulele

Symbai e un sistem complet de management pentru restaurante și hoteluri (HoReCa). Un client = o firmă cu unul sau mai multe branduri și locații, fiecare instanță pe propriul subdomeniu (ex. `restaurantultau.symbai.app`).

> Pentru navigare exactă (link la o pagină, cum ajungi acolo) folosește mereu tool-ul `gaseste_in_aplicatie` — harta reală a instanței clientului. Acest fișier explică **conceptele**, nu rutele exacte. Lista completă a paginilor e în `harta-aplicatiei.md`.

## Modulele principale

- **POS / Sală** — vânzarea la masă: planul de sală, mesele, notele, ospătarii. Inima operațională. → `comenzi-mese-ospatari.md`
- **Comenzi clienți (QR / online)** — clienții comandă singuri de la masă prin cod QR sau din portalul web. → `comenzi-mese-ospatari.md` + `livrari-comenzi-online.md`
- **Livrări** — comenzi pentru livrare, dispecerat, curieri, integrări cu platforme (Glovo, Wolt, Bolt Food). → `livrari-comenzi-online.md`
- **B2B / en-gros (vânzare la firme)** — clienți persoane juridice cu preț de contract, comenzi wholesale, aviz + factură, picking condus de reguli. → `b2b-comenzi-wholesale.md`
- **Distribuție de fabrică (rute + rampe de încărcare)** — organizarea zilei de distribuție: rute pe mașini, rampe de încărcare cu sloturi (când/cât stă tirul la încărcat), sosirea mașinii cu push către echipă, mașina altei firme. → `livrari-b2b-dispecerat.md`
- **Meniu** — ce se vinde: articole de meniu cu preț, categorii, poze, meniu fizic, oferte/promoții. → `produse-meniu-retete.md`. Opțiuni de personalizare la comandă (extra, gătire, tacâmuri, suprapreț), aceleași peste tot sau diferite pe platforme (ospătar, bar, QR, Wolt, Glovo…) → `modificatori-optiuni-produs.md`
- **Produse & Stocuri (Inventar)** — produsele fizice, gestiunile, stocul pe loturi, recepții (NIR), transferuri, inventariere, consum. → `stocuri-inventar-furnizori.md`
- **Gestiuni & zone de depozitare** — ce e o gestiune, ce e o zonă, unde stă cantitatea, cum muți sau închizi o gestiune. Include regula din producție: fabrica = brand × locație, iar munca de pe tabletă se decide de ZONĂ, nu de gestiune. → `gestiuni-magazii-zone.md`
- **Furnizori & Achiziții** — de la cine cumperi, cataloage, comenzi de aprovizionare, prețuri furnizor. → `stocuri-inventar-furnizori.md`
- **Documente pentru asistent** — PDF-uri scanate, facturi cu mai multe pagini, mapări cu context, comparații de preț și export Excel. → [Documente, oferte și costuri](documente-oferte-si-costuri.md)
- **Rețete & Producție** — din ce se face fiecare preparat (consum + cost); producția: simplă (restaurant) sau de fabrică (loturi, planificare, trasabilitate, calitate). → `produse-meniu-retete.md` + `productie-restaurant.md` (restaurant) / `productie-fabrica.md` (fabrică) + `erp-manufacturing-benchmark.md` (preflight ERP/MES: BoM, stoc, flux, capacitate, QC)
- **Rezervări & Evenimente** — rezervări de masă, evenimente private, petreceri, clienți (CRM), loialitate, feedback. → `rezervari-clienti-evenimente.md`
- **Personal (Staff)** — angajați, roluri, contracte, ture, pontaj, salarizare, beneficii. → `personal-hr.md`
- **Rapoarte / Analytics** — vânzări, KPI, food cost, marjă, performanță. → `rapoarte-preturi.md`
- **Finanțe** — casierie (registru de casă), închidere de zi, facturi, e-Factura ANAF, contabilitate. → `finante-facturare-contabilitate.md`
- **Deschiderea firmei** — de unde pornește totul când aduci o firmă existentă: balanța inițială (soldurile pe conturi, care produc nota de deschidere) și stocul inițial (cantitățile de pe raft, care NU produc note contabile). → `deschidere-solduri-stoc-initial.md` + skill `deschide-firma`
- **Conturi pe Tip Produs** — ce cont primește fiecare fel de produs, pe fiecare moment; conturi diferite pe branduri/locații fără a dubla tipul; unificarea tipurilor dublate; naturile de cheltuială pentru liniile fără marfă. → `tipuri-produs-conturi.md`
- **Marketing & Website** — postări social media, e-mail, ads, coduri QR (→ `marketing-social.md`); **site-ul public / magazinul online** — builder (pagini, componente, ierarhie de categorii, filtre faceted, hero, footer, pagini legale, temă) → `website-builder.md` + `ecommerce-magazin-online.md`
- **Echipamente** — imprimante, ecrane bucătărie (KDS), agentul de imprimare, serverul local (edge), dispozitive. → `echipamente-kds-imprimante.md`
- **Acțiuni automate** — reguli «declanșator → efecte» pe toată platforma, cu accent pe fabrică: loturi & expirări, HACCP & temperaturi, utilaje & mentenanță, randament/rebut/cost, stoc minim → draft PO; rețete gata făcute, compoziții complexe (condiții pe efecte, follow-up întârziat, scări de escaladare, lanțuri) și administrare conversațională prin MCP. Ce nu se poate construi azi → tichet automat către echipa Symbai (`request_automation_capability`). → `actiuni-automate-fabrica.md` + skill `creeaza-automatizare`
- **Aplicații mobile native** — Symbai POS, Symbai Portal și Symbai Staff: POS-ul pe telefon (plan de sală, Acțiuni masă, zoom/pan, etichete mese), branding-ul aplicațiilor, plăți card pe același telefon (Viva / Global Payments) și notificări push. → `expo-aplicatii-mobile.md`
- **Aplicație Staff în POS web** — cardul „În Aplicație Staff" de pe `/menu/platforms`: profiluri pentru livratori/agenți/task-uri/CRM, previzualizare pe telefon și legătura cu rolurile reale din Personal. → `expo-aplicatii-mobile.md` + skill `configureaza-aplicatie-staff`
- **Bara de platforme** — comutatorul de sus Livrări / POS / Comenzi Client / Rezervări (web/tabletă) și bara aplicației POS mobil, pe fiecare rol (`get_operations_bar_config`, `configure_operations_bar`). → skill `configureaza-bara-platforme`
- **Setări & Administrare** — locații, branduri, TVA, metode de plată, utilizatori și roluri, integrări, abonament. → `setari-administrare.md`
- **AI în aplicație** — Sym (bula din dreapta-jos = asistentul tău personal, prin Symbai Connect) și uneltele AI rămase; agenții specialiști au fost retrași. → `asistentul-ai-in-aplicatie.md`

Fișiere de referință transversale: `agent-operare-avansata.md` (standardul de lucru pentru task-uri complexe: consultant + inginer + QA), `erp-manufacturing-benchmark.md` (pattern-uri ERP/MES pentru fabrică: release gate, BoM, MPS, capacitate, QC), `harta-aplicatiei.md` (indexul exhaustiv al TUTUROR paginilor, generat din registrul de navigare al aplicației), `tools-mcp.md` (catalogul complet al tool-urilor MCP, generat din registry-ul live, cu modelul de permisiuni), `expo-aplicatii-mobile.md` (configurarea actuala a aplicatiilor native) și `claude-code-mcp-operare.md` (cum lucrează corect Claude Code cu skill-uri, knowledge, MCP live, confirmări și verificare prin citire).

## Cum se leagă (lanțul de bază)

1. **Produs** (lucru fizic, ex. „Făină 00") → are **stoc** (pe loturi, într-o gestiune) și **preț de achiziție** (din facturile de la furnizori).
2. **Rețetă** = ce ingrediente (produse) intră într-un preparat + cantități → dă **costul** preparatului.
3. **Articol de meniu** = lucrul vandabil, cu **preț de vânzare** → legat de produsul finit/rețetă.
4. **Vânzare** (la masă / QR / livrare) → scade **stocul** prin consumul din rețetă (FIFO pe loturi) → alimentează **rapoartele** (vânzări, food cost realizat, marjă).
5. **Finanțe** → încasări, registru de casă, facturi, contabilitate (note contabile generate automat din documente).

Înțelegerea acestui lanț e cheia pentru a răspunde corect la „de ce scade profitul", „de ce nu scade stocul", „ce marjă am".

## Ecosistemul Symbai (în afara instanței POS)

- **Portalul Hub** (`hub.symbai.app`) — contul clientului la Symbai: abonament, facturile Symbai, contracte și secțiunea **Acces AI** (de unde se generează tokenul conexiunii MCP și se instalează acest plugin). Dacă un cont abia creat pare să nu aibă funcțiile cele mai noi, verifică în portalul Hub că instanța e adusă la zi înainte să tratezi lipsa funcțiilor ca problemă de configurare în POS. Întrebări despre abonament/factura Symbai → portalul Hub, nu aplicația POS.
- **Symbai Supplier** — platforma furnizorilor; un furnizor conectat primește comenzile direct, iar cataloagele se sincronizează automat.
- **Serverul local (edge)** — un calculator în restaurant care ține POS-ul funcțional și imprimarea bonurilor chiar și fără internet. Detalii în `echipamente-kds-imprimante.md`.

## Vizibilitatea paginilor (important)

Nu toți clienții văd toate paginile: meniul aplicației depinde de **modulele active în abonament** și de **rolul** utilizatorului (proprietar/manager/ospătar...). Dacă utilizatorul nu găsește o pagină descrisă aici, fie modulul nu e activ în abonament (se vede în portal Hub), fie rolul lui nu are permisiunea. Nu insista pe o rută pe care `gaseste_in_aplicatie` nu o întoarce.

## Roluri și permisiuni

Symbai e multi-rol: proprietar, manager, ospătar, bucătar etc. Fiecare vede doar ce-i permite rolul. Când dai link sau explici, ține cont că utilizatorul tău e de regulă proprietar/manager (vede tot).

## Reguli de comportament agent (obligatorii)

### 1. Filtrare automată când utilizatorul menționează o unitate specifică

Când utilizatorul întreabă ceva legat de rapoarte, vânzări, P&L, stoc, personal sau orice alt modul și menționează explicit un brand, o locație sau o unitate (ex. „la Restaurantul Central", „pe Brandul Exemplu", „la terasa X"), **filtrează OBLIGATORIU** cu `brandId` și/sau `locationId` corespunzătoare. Nu prezenta date agregate pentru toate unitățile când se cere explicit una singură.

Flux:
1. Dacă nu ai deja `brandId`/`locationId` pentru unitatea menționată → rulează `list_brands` + `list_locations` întâi.
2. Apelează tool-ul cu parametrii de filtrare expliciți (`brandId`, `locationId`).
3. Prezintă doar cifrele pentru unitatea cerută.

Notă MCP: `list_brands` este intenționat un rezumat slim și ne-secret pentru context rapid. Nu te baza pe el pentru configurări adânci, memorie de brand, CRM/email settings sau credențiale; citește tool-ul dedicat (`read_brand_memories`, `get_config_status`, `comms_get_status`, `get_pnl_config` etc.) când ai nevoie de detalii.

### 2. Arată vizual în browserul asistentului când utilizatorul cere să vadă ceva

Când utilizatorul spune „arată-mi", „du-mă la", „deschide", „vreau să văd în aplicație" sau orice variantă similară:
1. Folosește `gaseste_in_aplicatie` pentru a obține linkul exact al paginii.
2. Deschide linkul în browserul asistentului Symbai (`symbai-browser`, unealta `navigate`). Extensia Claude in Chrome doar dacă omul o cere anume.
3. Fă un screenshot (sau descrie ce e pe ecran) ca să confirmi că pagina s-a deschis.

Nu te limita la a da un link în chat — deschide activ pagina în browser și arată-o.

## TVA România (regulă fixă)

Cotele folosite sunt **0%, 11%, 21%** (NU 5/9/19). De regulă mâncarea preparată e la 11%, unele produse (ex. băuturi cu zahăr, alcool) la 21%. Nu schimba aceste cote.
