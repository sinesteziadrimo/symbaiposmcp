---
name: gestioneaza-livrari
description: Livrarea hands-free — dispecerat cu flotă proprie, comenzi la telefon cu memoria clientului și dispecer comun pe piață, livratori și vehicule, zone și taxe, curieri externi (Glovo/Uber Direct/Bolt), AWB-uri, retururi RMA, alerte. La „ce comenzi de livrare am", „cui dau comanda / cel mai bun șofer", „de ce a eșuat livrarea / relivrează", „adaugă o zonă de livrare", „cere ofertă la Glovo", „urmărește coletul", „aprobă returul", „cine e clientul care sună / unde i-am livrat", „cine a sunat și n-a comandat", „telefon de comenzi / dispecer comun pe piață".
---

# Gestionează livrarea — dispecerat + flotă + curieri, prin MCP, click rar

Userul (proprietar/manager) vrea să VADĂ și să CONDUCĂ livrarea: cine livrează acum, ce comenzi sunt în lucru, cui dă o comandă, de ce a eșuat una, cât îl costă flota. **Aproape tot se face prin conexiune (tool-uri MCP `symbai`) — rapid și sigur.** Browserul asistentului îl folosești doar ca să NAVIGHEZI la pagina potrivită (link direct) și să-i ARĂȚI rezultatul (screenshot), nu ca să te chinui cu mouse-ul prin kanban și hărți. Dispeceratul (`/deliveries/dispatch`, Mission Control) e o pagină grea, cu drag-and-drop și hartă — o conduci prin tool-uri, nu prin click.

## Înainte de orice

Pentru colete și borderouri citește [depozit-colete-predare](../../knowledge/depozit-colete-predare.md), pentru GLS [gls-magazin-online](../../knowledge/gls-magazin-online.md), iar pentru vitrine cu mai multe restaurante [meniu-partajat-livrari](../../knowledge/meniu-partajat-livrari.md). Verifică pe ce conexiune sunt oferite uneltele; nu transfera identități între platforma de livrare și POS.

1. Citește **`knowledge/agent-operare-avansata.md`** pentru confirm-first și verificare, **`knowledge/livrari-comenzi-online.md`** (conceptele: canal de livrare, livrator, schimb/tură, zonă, SLA, batching, curier extern, livrare eșuată, AWB, marketplace, tracking public — plus toate paginile modulului și fluxurile). Și **`knowledge/condu-chrome.md`** (doctrina „MCP întâi → deep-link → click pe element doar la nevoie; screenshot = livrabilul"). Nu repet aici regula de Chrome — o aplici de acolo.
2. **Context**: `list_brands` + `list_locations` ca să afli `brandId`/`locationId` (aproape toate tool-urile le acceptă ca filtru opțional; fără ele = toate brandurile/locațiile). Multe pagini filtrează după **unitatea activă** din browser — vezi capcana din `condu-chrome.md` (regula g) înainte să arăți ceva pe ecran.
3. **Conceptul-cheie pe care îl explici userului**: un angajat livrează doar dacă (a) e **marcat livrator** ȘI (b) are un **schimb deschis azi** (livrator + vehicul + km). Fără schimb deschis nu apare în dispecerat și nu i se poate aloca o comandă. Bifarea livratorului se face cu `set_employee_as_driver`; deschiderea schimbului **NU** are tool MCP — se face în aplicație (`/deliveries/fleet` → tab Schimburi), ghidează userul acolo.

## Fluxul hibrid — pe intenție: ce tool + unde navighezi + ce arăți

Pentru fiecare cerere: **(1) tool MCP** care face/citește treaba → **(2) deep-link** la pagina ei (`navigate(url)`) → **(3) screenshot** pentru user. Tabel intenție → tool → pagină:

| Userul cere | Tool MCP | Pagina (deep-link) |
|---|---|---|
| „ce comenzi de livrare am acum / ce e în curs" | `list_dispatch_orders` (`status:"all"` adaugă livrate+eșuate) | `/deliveries/dispatch` |
| „cine e pe teren / unde sunt livratorii" | `list_active_drivers` (GPS live, ultimele 15 min) | `/deliveries/dispatch` (hartă) sau `/dispatch/mission-control` |
| „ce livratori / șoferi am" | `list_drivers` | `/deliveries/fleet` (tab Livratori) |
| „ce vehicule am în flotă" | `list_vehicles` | `/deliveries/fleet` (tab Vehicule) |
| „ce zone de livrare am / taxe / praguri" | `list_delivery_zones` | `/deliveries/zones` |
| „ce alerte de livrare am / ce întârzie" | `list_delivery_alerts` (`includeResolved:true` pt. toate) | `/dispatch/mission-control` |
| „ce livrări au eșuat" | `list_failed_deliveries` (filtru `from`/`to`/`driverId`) | `/deliveries/failed` |
| „cui dau comanda asta / cel mai bun șofer pt. comanda X" | `suggest_driver_for_order(orderId)` (distanță+capacitate+încărcare, cu motiv) | `/deliveries/dispatch` |
| „cum merg livrările / rata de eșec / cât durează" | `get_dispatch_analytics(days)` | `/dispatch/analytics` |
| „cât m-a costat flota / consum pe mașină" | `get_vehicle_expenses(from,to)` (km, RON, RON/km, L/100km) | `/deliveries/vehicle-expenses` |
| „alocă comanda lui X / mai multe pe X" | `assign_orders_to_driver(orderIds,driverId)` · `batch_assign_orders` · `unassign_orders` | `/deliveries/dispatch` |
| „marchează comanda gata / eșuată / relivrează" | `mark_order_ready_for_delivery` · `mark_delivery_failed(reason)` · `retry_failed_delivery` | `/deliveries/dispatch` · `/deliveries/failed` |
| „comandă rapidă la telefon" | întâi `get_delivery_customer(phone)` (adresele știute), apoi `create_quick_delivery_order(customerName, customerPhone, deliveryAddress, …)` | `/dispatch/mission-control` (Comandă rapidă) |
| „cine e 0722… / unde i-am livrat / ce a comandat ultima dată / are o comandă pe drum?" | `get_delivery_customer(phone \| customerId)` (read-only; date personale) | `/deliveries/pos` (Centru de Comenzi) |
| „cine a sunat și n-a comandat / pe cine sun înapoi" | `list_delivery_calls(hours, onlyMissed:true)` | `/deliveries/pos` (butonul Apeluri) |
| „scoate adresa greșită a clientului" | `forget_delivery_customer_address(addressId, confirm:true)` după acord | `/deliveries/pos` |
| „suntem pe o piață comună? / unde notez comanda de la telefon?" | `get_market_phone_ordering` | `/deliveries/pos` („Comandă pe <piață>") |
| „adaugă/schimbă o zonă / taxa de livrare" | `create_delivery_zone` · `update_delivery_zone` | `/deliveries/zones` |
| „adaugă/modifică un vehicul" | `create_vehicle` · `update_vehicle` | `/deliveries/fleet` (tab Vehicule) |
| „marchează/scoate-l ca livrator" | `set_employee_as_driver(employeeId,isDriver)` | `/deliveries/fleet` (tab Livratori) |
| „confirmă/rezolvă o alertă" | `acknowledge_delivery_alert` · `resolve_delivery_alert` | `/dispatch/mission-control` |
| „cere ofertă la curieri externi / trimite la Glovo" | `quote_external_couriers(orderId)` → `dispatch_to_external_courier(orderId,provider,confirm:true)` | `/dispatch/mission-control` |
| „ce conturi de curier am / ce AWB-uri / urmărește coletul" | `list_courier_accounts` · `list_awb_shipments` · `track_awb(id)` | `/ecommerce/awb` |
| „configurează un cont de curier / anulează un AWB" | `create_courier_account` · `cancel_awb(id, confirm:true)` | `/ecommerce/awb` (tab Conturi curieri) |
| „ce retururi am / detaliile returului / KPI retururi" | `list_rma_requests` · `get_rma_details(id)` · `get_rma_kpi_summary` | `/ecommerce/returns` |
| „ce retururi am de rezolvat / ce colete de retur vin" | `list_returns_needing_action(brandId?)` — retururile grupate pe pasul următor (de aprobat, AWB de emis, pe drum, de inspectat, de rambursat) | `/ecommerce/returns` |
| „pot returna comanda asta? / aprobă / respinge / rambursează returul" | `check_rma_eligibility` · `approve_rma` · `reject_rma` · `process_rma_refund(id)` (doar verifică și dă linkul; rambursarea o face omul în pagină) | `/ecommerce/returns` |
| „conectează un canal Glovo/Wolt/Bolt" | `create_delivery_channel` (modul `setari`) | `/channels?tab=integrations` |
| „de ce nu merge integrarea Glovo/Wolt / nu vin comenzile / e online?" | `glovo_integration_status` (distinge Glovo direct vs puntea AppSmart) · `wolt_integration_status` — diagnostic cap-coadă read-only | `/channels?tab=integrations` |
| „acceptă/refuză comanda de platformă / marchez-o gata/livrată" | `accept_channel_order` · `reject_channel_order(reason)` · `mark_channel_order_ready` · `mark_channel_order_delivered` | `/channels?tab=orders` |
| „ce comenzi am pe Glovo/Wolt / găsește comanda de platformă" | `list_channel_orders(provider,status)` → `get_channel_order(id)` | `/channels?tab=orders` |
| „întârzie comanda Wolt/Glovo cu X minute" | `delay_channel_order(id,extraMinutes)` → `get_channel_order(id)` | `/channels?tab=orders` |
| „confirmă precomanda Wolt" | `confirm_channel_preorder(id)` → `get_channel_order(id)` | `/channels?tab=orders` |
| „înlocuiește produsul lipsă pe Glovo/Wolt" | `replace_channel_order_items(id,payload|modification,confirm:true)` → `get_channel_order(id)` | `/channels?tab=orders` |
| „rambursează/ajustează comanda de platformă" | `refund_channel_order(id,scope,items|newTotal,reason,confirm:true)` (modul `plati_terminal`) → `get_channel_order(id)` | `/channels?tab=orders` |
| „marchează garanția SGR returnată la Wolt" | `mark_channel_deposits_returned(id,confirm:true)` → `get_channel_order(id)` | `/channels?tab=orders` |
| „pauzează Wolt/Glovo 30 min, suntem aglomerați" | `snooze_delivery_channel(id,minutes,confirm:true)` | `/channels?tab=integrations` |
| „cât mă costă Wolt/Glovo / ce profit fac pe platforme" | `list_delivery_pnl_segments` → `get_delivery_pnl` (read-only) | `/reports/pnl-livrari` |
| „ce agenți de vânzări am / activează-l/dezactivează-l" | `list_sales_agents` · `toggle_sales_agent` (modul `setari`) | (creare agent nou = UI) |
| „pune QR de recenzie / un mesaj pe bonul de livrare / ascunde telefonul de pe nota din pungă" | `get_delivery_print_settings(locationId)` → `update_delivery_print_settings({ locationId, packingNoteDesign: {…doar ce schimbi} })`; arată omului `packingNote.preview` și `packingNote.reviewQr.problems` din răspuns | `/deliveries/pos` (butonul imprimantei → Tipărire & ambalare) |
| „ce note au dat clienții care au scanat punga" | `list_review_responses(channel:"delivery_qr")` · `get_review_report(section:"tables")` (zonele „Livrare Wolt/Glovo/Bolt”) | `/feedback` |

Pentru „fă -25% pe Wolt la X", „pune reducerea pe Glovo" sau „de ce nu apare reducerea pe Wolt", reducerea pe produs se publică din Symbai. Pașii sunt: `create_offer` cu `channels:["delivery:wolt"]` (sau glovo/bolt), produsele și perioada. Apoi citești `data.platforme` din răspuns. Dacă starea este `blocked` pentru că promoțiile canalului sunt administrate de platformă, ceri acordul și rulezi `set_delivery_promotion_ownership(id, symbai)`. Pe Wolt poți folosi și `hybrid`, care păstrează campaniile create în Wolt. Urmează `sync_channel_menu(id)` și verificarea produsului în `get_channel_wolt_menu`. Nu spune omului că reducerea e pe platformă înainte să o vezi în meniul publicat. Pentru reducerile pe produs nu trimite omul în portal.

Campaniile Wolt ca în Wolt Merchant se fac cu `create_channel_portal_campaign`. Aici intră bulina roșie „X% reducere pentru articolele selectate”, cumperi X primești Y gratis, livrarea gratuită, reducerea la valoarea comenzii, plus audiența, limita per client, coșul minim, bugetul și programul. Reclamele „Sponsorizat” se fac cu `create_channel_portal_ad_campaign`. Ai două căi:
- `transport:"server"`: Symbai creează campania prin contul legat în **Canale → Conectare Delivery Merchant**. Contul poate fi al proprietarului (`accountKind:"owner"`, fără invitații) sau unul separat (`accountKind:"separate"`, invitat în echipa restaurantului). Verifici întâi cu `get_channel_portal_campaign_connection`, care arată și dacă ai acces (`canUse`). Conectarea se face cu `connect_channel_portal_campaigns`, linkul de logare primit pe email (nedeschis) și `consent:true` dat de titularul contului. Cine din firmă poate folosi conexiunea se stabilește cu `set_channel_portal_access`. Fără acces, ceri unui administrator; nu ocolești regula.
- `transport:"browser"`: primești linkul și câmpurile, ca să le completezi în portalul deja logat pe PC-ul clientului.

Citește opțiunile cu `get_channel_portal_campaign_options` și produsele cu `list_channel_portal_menu_items`. Confirmă cu omul tipul, reducerea, bugetul și perioada, apoi verifică rezultatul în `list_channel_portal_campaigns`. Nu pune aceeași reducere și ca ofertă Symbai pe Wolt.

Bolt Food și Glovo se leagă din aceeași pagină, **Canale → Conectare Delivery Merchant**, cu contul proprietarului sau cu unul separat. Omul își scrie el emailul și parola portalului acolo. Parola se folosește o singură dată și nu se păstrează. Nu cere parola în chat: `connect_channel_portal_campaigns` merge doar pentru Wolt. La Glovo, la prima conectare vine un cod pe email, pe care omul îl scrie tot în pagină. Dacă contul vede mai multe locații, `get_channel_portal_campaign_connection` întoarce `needsProviderChoice` și `choices`, iar locația aleasă de om se leagă cu `choose_channel_portal_location`.
- **Bolt**: tipurile vin din arborele `get_channel_portal_campaign_options`, iar alegerea finală are `trait`. Campania se creează cu `create_channel_portal_bolt_campaign(traitSlug, startDate, endDate, boltItemIds?, discountPercentage?, consent)`. Pentru Smart Promotions citești propunerile și estimările cu `list_channel_portal_bolt_smart_offers`, apoi pornești cu `create_channel_portal_bolt_smart_promotion`. Bolt nu programează campanii pentru mai târziu. Oprirea se face cu `stop_channel_portal_campaign`, cu `kind` din listă.
- **Glovo**: promoțiile pornesc din șabloanele magazinului (`templates` din opțiuni). Tipurile sunt procent pe produse, tot meniul, livrare gratuită și 2+1, cu publicul, valorile, comanda minimă și bugetul permise. Le creezi cu `create_channel_portal_glovo_campaign` (zile AAAA-LL-ZZ) și le oprești cu `stop_channel_portal_campaign`. Dacă Glovo blochează cererea ca automată, campania se face în portalul Glovo, din browserul restaurantului.

**Toate campaniile dintr-o privire:** `list_all_portal_campaigns` citește toate canalele Wolt, Bolt și Glovo conectate și întoarce campaniile și reclamele într-o listă comună (stare, perioadă, rezultate). Folosește-l la „ce campanii am”, „ce rulează acum pe platforme”.

**Rezultatele și editarea:**
- Rezultatele unei campanii: `get_channel_portal_campaign_performance(id, campaignId, from?, to?)`. La Wolt primești vânzări, comenzi, costul restaurantului și al Wolt, clienți noi și recurenți, pe zile. La Glovo, comenzi, vânzări, costul reducerii și al reclamei. La Bolt, comenzi, cost și venit.
- Editarea unei campanii Wolt: `edit_channel_portal_campaign` (sfârșit, buget, nume). La Bolt și Glovo campania se oprește și se creează alta.
- Recomandările Wolt: `list_channel_portal_recommendations`.

**Reclamele pe toate trei platformele** (plătite de restaurant, confirmă mereu bugetul cu omul):
1. Citești ce se poate cu `get_channel_portal_ad_setup`:
   - Wolt: limitele bugetului săptămânal.
   - Bolt: bugetul lunar minim/maxim/recomandat, obiectivele și listările pe plasamente.
   - Glovo: bid-ul recomandat și treptele de buget cu comenzi și ROAS estimate, pe `product` și `segment`.
   - Bolt are și estimarea pentru un buget: `forecast_channel_portal_bolt_ad`.
2. Creezi reclama:
   - Wolt: `create_channel_portal_ad_campaign`.
   - Bolt: `create_channel_portal_bolt_ad_campaign` (CPC, buget lunar, obiectiv) sau `create_channel_portal_bolt_sponsored_listing` (preț pe zi pe plasamente).
   - Glovo: `create_channel_portal_glovo_ad_campaign` (product: în listă, locul de sus sau la căutare; buget lunar sau zilnic; bid sau automat).
3. Urmărești și ajustezi:
   - lista și detaliile: `list_channel_portal_ad_campaigns`, `get_channel_portal_ad_campaign` (afișări, click-uri, comenzi, venit, cheltuit, ROAS, pe zile);
   - schimbarea bugetului sau a licitației: `update_channel_portal_ad_campaign`;
   - pauză sau reluare: `set_channel_portal_ad_campaign_running`;
   - încheierea definitivă (Bolt, Glovo): `end_channel_portal_ad_campaign`;
   - facturile reclamelor Bolt: `list_channel_portal_bolt_ad_invoices`;
   - raportul cumulat al reclamelor Glovo: `get_channel_portal_glovo_ads_report`;
   - bannerele Bolt (invitații la campanii speciale): `list_channel_portal_bolt_banners`.
4. Glovo Automate Growth (Glovo face singur reduceri și reclame cu un buget zilnic): citești cu `get_channel_portal_glovo_growth`. Intri, schimbi bugetul sau ieși cu `set_channel_portal_glovo_growth`.

Pentru „micul dejun doar dimineața", „meniul de noapte", „oprește categoria X în afara weekendului" sau „program pe Wolt/Glovo", nu folosi ofertele/discounturile. Flux corect: găsești ținta (`search_products_db` / `list_menu_categories` / `list_menus`) → `list_availability_schedules` → `create_availability_schedule` sau `update_availability_schedule` (modul `produse_meniu`) → recitești și dai linkul `/menu/promotions`, tab **Disponibilitate**. Asta setează vizibil/comandabil; prețul rămâne neschimbat.

> Rutele exacte le confirmi cu `gaseste_in_aplicatie("dispecerat" / "zone livrare" / "AWB" / "retururi")` — **nu inventa URL-uri**. Cheat-sheet în `navigare-rapida.md`. Multe pagini de livrare au sub-tab-uri adresabile cu `?tab=…` — du-te direct la tab.

## Comenzile la telefon și dispecerul comun

Citește [livrari-telefon-memorie-clienti](../../knowledge/livrari-telefon-memorie-clienti.md) la „ține minte clienții", „telefonul de comenzi nu arată cine sună", „configurează Staff pe telefonul de comenzi" sau „dispecer comun pentru franciză". Regulile:
- Înainte de o comandă telefonică citești clientul cu `get_delivery_customer`. Nu ceri din nou adresa pe care o ai deja.
- Pe o piață comună (`get_market_phone_ordering` spune piața), comanda se notează pe site-ul pieței în mod dispecer, ca rutarea să aleagă restaurantul. Nu o crea cu `create_quick_delivery_order` pe unitatea care a răspuns, decât dacă userul cere explicit „doar la noi".
- Telefonul de comenzi se configurează în Symbai Staff (Profil → Setări → „Telefon de comenzi"). Nu există unealtă MCP care să pornească identificarea apelantului pe telefon.

## Cazurile rare unde chiar dai click (browserul activ)
Aproape nimic din dispecerat nu cere click — dar:
- **Deschiderea unui schimb de vehicul** (livrator + vehicul + km la plecare) NU are tool MCP → ghidează userul în `/deliveries/fleet` → tab Schimburi → „Deschide schimb", sau apeși tu butonul (citește pagina, găsește elementul după text — vezi `condu-chrome.md` regula d). Fără schimb deschis, `assign_orders_to_driver` refuză.
- **Desenul conturului unei zone pe hartă** — `create_delivery_zone`/`update_delivery_zone` acceptă `boundary` ca GeoJSON dacă îl ai, dar desenul liber pe hartă se face în `/deliveries/zones`. Taxa, pragul, comanda minimă, ora cutoff — toate prin tool, fără hartă.
- **Rambursarea și storno-ul fiscal la un retur** — `process_rma_refund(id)` NU mută bani: verifică returul (inclusiv plafonul de rambursare al asistentului) și întoarce linkul spre ecranul Retururi (`/ecommerce/returns`), unde omul procesează efectiv rambursarea (Viva / transfer / manual / credit magazin). Tot acolo rulează și storno-ul (factura de credit), decis în Control Operațional când returul are factură fiscală.
- **Drag-and-drop pe livrator / „Asignează celui mai potrivit"** din kanban — NU-l reproduce cu mouse-ul; folosește `suggest_driver_for_order` + `assign_orders_to_driver`. Mai rapid și deterministic.

## Reguli (cele care contează)
- **După predare nu anula și nu refuza direct comanda.** O notificare de anulare de la platformă poate privi banii, fără ca mâncarea să fi revenit. Citește detaliile și istoricul: dacă apare anulare după predare, păstrează nota și consumul; tratează separat rambursarea și orice retur fizic confirmat. Nu modifica statusul sau stocul ca să ascunzi neconcordanța. Verifică funcțiile disponibile în versiunea live.
- **Acțiunile care cheltuie bani sau cheamă API extern cer confirmare explicită — confirm-first.** `dispatch_to_external_courier` (plasează o livrare REALĂ cu cost), `cancel_awb` și `track_awb` (apel la curier) — întâi explică userului ce se întâmplă și cât costă, obține DA, abia apoi reapelezi cu `confirm: true`. La curieri externi: întâi `quote_external_couriers` (doar cotare), arată prețul + ETA, apoi `dispatch_to_external_courier`.
- **Schimb deschis = condiție de alocare.** Dacă `assign_orders_to_driver` refuză cu „nu are schimb deschis", nu insista — explică userului că livratorul trebuie să-și deschidă schimbul (vehicul + km) în `/deliveries/fleet`. Și că trebuie marcat livrator (`set_employee_as_driver`) dacă nu e.
- **Livratorii costă în plus.** Fiecare angajat bifat livrator se taxează nominal (modul Livrator), iar marcarea cu `set_employee_as_driver` se reflectă automat în facturarea abonamentului. Spune-i userului când marchezi pe cineva.
- **Agregatorii ≠ flota proprie.** Comenzile de pe Glovo/Wolt/Bolt se gestionează ca platforme în `/channels` și `/deliveries` (Centru Livrări) — aduc curierii LOR. Dispeceratul (tool-urile de aici) e pentru flota TA proprie + curierii externi comandați de tine. Nu le amesteca (vezi capcanele din `livrari-comenzi-online.md`).
- **Comenzile de platformă au propriul ciclu MCP.** Pentru Glovo/Wolt începi cu `list_channel_orders` → `get_channel_order`, apoi folosești `delay_channel_order`, `confirm_channel_preorder`, `replace_channel_order_items`, `mark_channel_deposits_returned` sau `snooze_delivery_channel` după caz. După orice scriere recitești `get_channel_order` și dai linkul `/channels?tab=orders` sau `/channels?tab=integrations`.
- **Refund-ul pe platformă nu este retur RMA.** `refund_channel_order` cere modulul `plati_terminal`, confirmarea explicită a sumei și respectă plafonul de refund din Hub. Pentru Glovo trebuie `newTotal`; pentru Wolt alegi `scope:"basket"` sau `scope:"items"`.
- **Produse nemapate de pe platforme** (vândute pe Wolt/Glovo/Bolt fără legătură cu un produs Symbai, deci fără scădere din stoc): `list_unmapped_delivery_products` → `list_unmapped_delivery_product_occurrences` → `list_delivery_channel_menu_products` → `map_delivery_product_alias` cu `productId` și, pentru comenzile deja primite, `applyToHistory:true`; `reprocessConsumption:true` numai dacă reprocesarea nu este oprită de proprietar. O legătură greșită se scoate cu `delete_delivery_product_alias`.
- **Snooze/pauză nu șterge comenzile.** Dacă userul spune „suntem aglomerați", `snooze_delivery_channel` pune canalul offline la sursă pentru perioada cerută și oprește auto-accept-ul; comenzile deja primite rămân în Symbai.
- **Profitul pe platforme nu se estimează din comisionul vizibil.** Pentru Wolt/Glovo/Bolt folosește `get_delivery_pnl` și citește `platformPnl`: comisioane, taxe, promoții suportate de firmă vs platformă, profit contribuție, comenzi nelegate și warninguri. La Wolt, setările financiare sunt în `/channels?tab=integrations` pe canal: baza de comision, finanțarea promoțiilor și maparea taxelor.
- **Meniu platforme: full sync rar, update mic când se poate.** Full sync-ul de meniu la Glovo are o limită de siguranță pe zi per canal (peste ea trebuie `force:true` — folosește-l doar justificat). Dacă totalurile Glovo par greșite, verifică setarea canalului Glovo privind interpretarea prețului (preț pe linie vs preț unitar) în `/channels?tab=integrations`. Pentru Wolt, meniul poate trimite alergeni și ferestrele de disponibilitate săptămânală din datele produselor/canalului.
- **Disponibilitatea programată are sursa ei separată.** Pentru ferestre zi+oră folosește programările de disponibilitate (`list_availability_schedules` / `create_availability_schedule`): Wolt primește fereastra nativă la următorul sync de meniu, iar Glovo este comutat prin update mic per fereastră. Nu retrimite tot meniul doar ca să închizi/deschizi un produs pe ore.
- **Confirmă prin re-citire, arată prin screenshot.** După o scriere (alocare, zonă, vehicul), tool-ul a întors `success` = e salvat — confirmă cu `list_*`/`get_*`, nu cu pixelul; și fă screenshot la pagină ca să-i arăți userului (spune-i să dea refresh dacă nu vede). Vezi `condu-chrome.md` regulile c și f.
- **Motivul de eșec e standardizat** — `mark_delivery_failed` cere un `reason` din lista fixă (client absent, adresă greșită, refuzată etc.); tool-ul îți spune valorile valide dacă greșești.
- **Ștergerea de entități întregi nu merge prin conexiune** — dezactivează (zonă `active:false`, vehicul `status:"inactive"`) sau ghidează userul să șteargă din aplicație.
- **Limbaj de restaurant, nu jargon** („cui dau comanda", „cât m-a costat mașina", „de ce a picat livrarea") — nu `assignedDriverId`/`slaDueAt`/`boundary`.

## Permisiuni (modul pe token)
- **Citirile** (toate `list_*` de dispecerat/flotă/zone/alerte/AWB/RMA, `get_dispatch_analytics`, `get_vehicle_expenses`, `suggest_driver_for_order`, `check_rma_eligibility`) cer grantul `readModule: livrari`; `readModules:null` este doar compatibilitatea tokenurilor legacy.
- **Scrierile de livrare** (alocări, marcări, comandă rapidă, zone, vehicule, livrator, alerte, curieri externi, AWB, aprobă/respinge RMA, delay/preorder/substituire/SGR/snooze pe platforme) cer modulul **`Livrări`** (`livrari`) pe token.
- **`process_rma_refund`** (doar verificare + link, nu mută bani) și **`refund_channel_order`** cer modulul **`Plăți Terminal`**. Au și plafon de refund din Hub când suma se poate estima.
- **`create_delivery_channel`, `list_sales_agents`, `toggle_sales_agent`** sunt sub modulul **`Setări & Configurare`** (`setari`), nu `livrari`.
- „Permisiune insuficientă" pe un tool → portal Hub → **Acces AI** → bifează modulul respectiv pe token. (Creare agent vânzări = doar din UI.)

## Legături
- Creșterea profitabilității, ponderea delivery, campanii native Wolt/Glovo/Bolt și asistent periodic → [condu-livrarile](../condu-livrarile/SKILL.md). Dispeceratul și alocarea curierilor rămân în acest skill.
- Concepte + toate paginile modulului + fluxuri + capcane (Glovo nu apare, livratorul „Offline", zone per locație, tracking public) + tabele SQL → `knowledge/livrari-comenzi-online.md`.
- Cum conduci Chrome (deep-link, screenshot = livrabil, click pe element doar la nevoie, fallback fără browserul asistentului, unitatea activă) → `knowledge/condu-chrome.md`.
- Rute exacte + sub-tab-uri `?tab=` → `gaseste_in_aplicatie(termen)` / `knowledge/navigare-rapida.md` (skill `gaseste-pagina`).
- Magazinul online ca modul (comenzi, fraudă, marketplace, transport) → `knowledge/ecommerce-magazin-online.md`. Marcarea livratorului + roluri + ture → skill-ul `gestioneaza-personal`. Reconcilierea plăților pe canale → skill-ul `rapoarte-preturi` (`/finance?tab=reconciliation`).
- Ceva ce nu se poate prin conexiune (deschis schimb, desen contur pe hartă, funcție lipsă) → ghidează în app + `trimite_ticket_symbai` (sugestie).
