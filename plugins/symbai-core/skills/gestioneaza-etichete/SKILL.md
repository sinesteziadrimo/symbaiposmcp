---
name: gestioneaza-etichete
description: Etichetele (tagurile) produselor — creare, asignare în masă pe secții/categorii, rutare către imprimante/KDS, taguri de marketing (Vegan, Picant, Nou), audit și curățenie. La „pune tag pe produse", „rutează la bucătărie/bar", „taguri pentru imprimante/KDS", „ce produse n-au etichetă", „marchează produsele vegane".
---

# Gestionează etichete (taguri) — corect, sigur, vizibil

Citește întâi `knowledge/etichete-taguri.md` (cele 3 scopuri ale tagurilor, tool-urile, capcanele) și secțiunea „⚠ De știut la scrieri prin MCP" din `knowledge/tools-mcp.md`. Pentru rutare în onboarding: `knowledge/onboarding/03-etichete-rutare.md`; pentru legarea tag→imprimantă/ecran: `knowledge/echipamente-kds-imprimante.md`.

Toate scrierile cer modulul **`produse_meniu`** pe token; lipsă → „permisiune insuficientă" (activare din portal Hub → Acces AI). Citirile cer grantul `readModule` aferent pe token.

## Regula de aur

**Niciodată nu scrii în masă fără dry-run.** Înainte de orice `bulk_assign_tag`, rulează `search_products_for_tagging` cu EXACT aceleași filtre, arată utilizatorului numărul real de produse + 2–3 exemple, cere OK. Numărul real vine din dry-run, NU din `productCount`-ul lui `list_menu_categories` (acela numără articole de meniu și se dublează când un produs e în 2 meniuri).

## Inventarul de pornire (citește înainte să întrebi)

1. `list_brands` → `brandId`. **La `create_tag` e opțional**: fără el eticheta se aplică în TOATE unitățile (corect pentru atribute — Vegan, Lactate, alergeni, TVA), cu el eticheta e a acelui brand (corect pentru rutare — fiecare local are barul lui). La multi-brand, dacă cererea nu spune al cui e eticheta de rutare → întreabă o dată. Pe restul filtrelor (`list_*`, `bulk_assign_tag`) trimite-l peste tot unde e acceptat.
2. `list_tag_summary(brandId)` → ce etichete există + câte produse au. **Refolosește etichetele existente** (același nume, nu variante noi) — au deja reguli de rutare în spate. NU recrea „BAR" dacă există „BAR TERASĂ".
3. `list_menu_categories(brandId)` → structura REALĂ (ierarhică, cu path complet). Orice filtru pe categorie pleacă de aici — nu inventa ramuri.
4. `list_untagged_products(brandId)` → ce a rămas neetichetat.

## Rețeta 1 — Etichete de rutare la secții (Bar / Bucătărie / Grătar)

Scopul: fiecare produs vandabil are o etichetă de secție, ca bonul să ajungă la imprimanta/ecranul corect.

1. **Întreabă scurt posturile fizice**: „Ce posturi primesc comenzi — bucătărie și bar? Mai e grătar, pizzerie, patiserie? Fiecare cu imprimanta/ecranul lui?" → lista scurtă de etichete (2–4).
2. **Creează etichetele** lipsă cu `create_tag(name, brandId, color)` (idempotent pe nume+brand; reține id-ul). Aici `brandId` chiar contează: o etichetă de rutare aparține unui local — fără brand ar putea fi legată de imprimanta oricărei unități, cu brandul greșit nu poate fi legată de a ta. Culori sugestive: roșu bucătărie, albastru bar.
3. **Dry-run** per secție: `search_products_for_tagging(brandId, categoryName:"BAR")` (subtree rollup prinde toată ramura). Confirmă numărul cu utilizatorul.
4. **Asignează**: `bulk_assign_tag(tagId, brandId, categoryName:"BAR")` (sau `categoryNames` / `categoryPath` pentru ramuri exacte). Răspuns `{assigned, skipped, total}`.
5. **Rămășițe**: `list_untagged_products(brandId)` → `bulk_assign_tag` cu `nameContains`/`entityIds`, sau `assign_tag` pentru 1–2 cazuri.
6. **⚠ Tag NOU = bonuri pierdute.** Un tag de secție nou NU rutează nicăieri până nu există regula tag→imprimantă/KDS — produsele lui generează bonuri „unrouted" fără eroare. Regula se face prin conexiune (modul `setari`): `list_printers` + `list_kds_screens` (id-urile destinațiilor) → `set_tag_routing(tagId | tagName, printerId | printerName și/sau screenIds | screenNames, allZones:true | zoneIds:[...], locationId?)` — exact ce arată pagina Rutare Taguri, idempotent. Rutarea pe ZONĂ de sală (ce imprimante/ecrane primesc comenzile meselor dintr-o zonă) e `set_zone_routing(zoneId, ...)`. `create_tag_routing_rule` creează doar o regulă de rezervă la nivel de locație, invizibilă în pagină — nu e calea principală. Verificare: `list_tag_routing_rules(locationId)` + un bon de test real. Etichetele puse pe etichete deja-rutate (refolosite) merg imediat.

## Rețeta 2 — Etichete de marketing / atribute

Pentru filtre de meniu/portal/campanii: „Recomandat", „Nou", „Vegan", „Picant", „Happy Hour".

1. `create_tag(name, color, description)` — **fără `brandId`**: un atribut („Vegan", „Picant") descrie produsul, care e comun pe firmă, deci eticheta trebuie să se aplice în toate unitățile. Aici poți avea oricâte — nu afectează rutarea.
2. Asignează țintit: rar pe categorie (un atribut e per produs), de obicei cu `nameContains` sau `entityIds` (lista de produse confirmată cu utilizatorul). Dry-run întâi.
3. Atributele nu rutează bonuri — nu te complica cu reguli de imprimantă.

## Rețeta 3 — Audit și curățenie

1. `list_tag_summary(brandId)` → vezi dubluri de nume („Bar" vs „bar" vs „BAR TERASĂ"), etichete goale (0 asignări), etichete fără brand asociat.
2. `list_untagged_products(brandId)` → produse fără rutare (= bonuri care nu ies). Etichetează-le sau confirmă cu utilizatorul că intenționat nu se trimit nicăieri.
3. **Scoate o etichetă greșită**: `bulk_remove_tag(tagId, ...aceleași filtre)` sau `bulk_remove_tag(tagId, entityIds:[...])`. (Pentru „scoate tagul de pe produse" NU e nevoie de ștergerea tagului.)
4. **Ștergerea tagului**: `delete_tag(tagId, confirm)` șterge tagul cu TOATE dependențele (asignări, reguli de rutare, rute către imprimante) — ireversibil; dacă tagul are rutare activă, fără `confirm:true` primești doar avertismentul. Cere acordul explicit al omului. Pentru „scoate tagul de pe produse” nu e nevoie de ștergere: `bulk_remove_tag`.
5. **Redenumire / reculoare**: `update_tag(tagId, name?, color?, description?)` — singura cale (NU `create_tag`, care nu suprascrie).

## Arată-i utilizatorului ce faci (browserul asistentului)

Clientul nu vede codul — vede aplicația. Cu browserul asistentului, DESCHIDE pagina de etichete ca să vadă rezultatul:
1. `gaseste_in_aplicatie("pagina de etichete produse")` → ruta (de regulă `/ai-tags`).
2. `navigate(<link>)` în browserul asistentului (la prima folosire creează singur fereastra conversației).
3. După o scriere, re-`navigate` (refresh) și confirmă vizual cu `find("eticheta X")` — datele apar în UI doar după refresh.
Fără browserul asistentului → dă-i link-ul și spune-i ce să vadă.

## Verifică prin CITIRE (nu prin UI, nu cu get_product_details)

După orice scriere:
- `list_tag_summary(brandId)` → eticheta există, are numărul de produse așteptat, fără dubluri.
- `search_products_db(tagNames:["bar"])` → spot-check că tagul întoarce produsele corecte. **Folosește asta, NU `get_product_details`** — `get_product_details` întoarce un răspuns foarte voluminos care umple contextul degeaba.
- `list_untagged_products(brandId)` → gol (sau doar ce intenționat nu se rutează).
Interfața se actualizează abia după refresh — succes la tool = salvat, nu repeta scrierea.

## Capcane (rezumat — detalii în `knowledge/etichete-taguri.md`)

- Numărul real de produse = dry-run, nu category counts (un produs în 2 meniuri se numără dublu).
- `categoryName` face match parțial + subtree → prinde toată ramura ȘI nume duplicate sub părinți diferiți; dezambiguizează cu `categoryPath` (acceptă `›`, `>`, `/` — lipește path-ul din `list_menu_categories`).
- `bulk_assign_tag(tagId, brandId)` fără alt filtru = TOATE produsele brandului. Confirmă scope-ul.
- `create_tag` re-creat = întoarce tagul vechi, ignoră noii parametri (folosește `update_tag`).
- `assign_tag` single nu e garantat idempotent; preferă `bulk_assign_tag` (idempotent + reversibil) peste 1–2 produse.
- Tag nou de rutare fără regula tag→imprimantă = bonuri „unrouted" fără eroare.
- Dacă tot dai de un perete (ceva ce userul poate face în aplicație dar tu nu prin conexiune), raportează cu `trimite_ticket_symbai` (tip „sugestie", cu `dedupeKey`).
