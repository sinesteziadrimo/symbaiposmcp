---
name: configureaza-portal
description: Configurează portalul/aplicația clienților prin MCP — aspect (culori, fonturi, fonturi proprii, CSS propriu, bara de sus, banner cu poză/video, ordinea și iconițele taburilor, blocuri proprii pe Acasă, texte fixe rescrise), funcții (meniu, comenzi, rezervări, fidelitate, jocuri, chat), texte, tab-uri, formularul de cont nou, meniul public (alergeni, gramaj, filtre, categorii pe slider, nume categorii), QR de la masă (nivel, date cerute, plată online), jocuri/atracții, plus încărcarea pozelor/video-urilor/fonturilor pentru portal. La „configurează portalul", „schimbă culorile portalului", „portalul să arate ca site-ul", „pune poza/video-ul nostru în banner", „urcă fontul nostru", „schimbă textul X din portal", „ordinea taburilor", „activează rezervările pe portal", „de ce nu apare X în aplicația clienților", „pune barul / categoriile pe slider", „adaugă un joc".
---

# Configurează portalul clienților — prin conexiune, nu prin click pe dialog

Userul vrea să schimbe **platforma/portalul clienților** — aplicația web publică pe care o văd vizitatorii lui (scanează un QR la masă, intră de pe site, din parc): cum arată (culori, font, chips de categorie), ce module sunt pornite (meniu, comenzi, rezervări, fidelitate, jocuri, gamificare, chat), ce scrie pe pagina de bun venit, ce tab-uri și secțiuni apar, ce afișează meniul public (inclusiv butoane Fast Travel și modul de navigare), **cum funcționează comanda prin QR de la masă** (Nivel Configurare QR — ce date cere clientul, plată online, confirmare ospătar), plus jocurile/atracțiile (program, prețuri, rezervări). Pagina de configurare din aplicație e un **configurator pe pași** (General, Texte, Meniu & funcții, Aspect, QR, Timpi…) — fragil de operat prin mouse; are și „Previzualizare live” a portalului real. **Tot ce contează are tool MCP**: citești config-ul, scrii doar ce ceri, fără să te chinui prin tab-uri. Și poți deschide modala în browserul userului ca să VADĂ live ce schimbi (`spotlight_portal_tab`). Apoi îi arăți rezultatul.

**Nu folosi acest skill pentru "In Aplicatie Staff" / Symbai Staff / livratori / agenti teren.** Acelea se configureaza tot pe `/menu/platforms`, dar prin alt card si alt model: skill `configureaza-aplicatie-staff`, knowledge `expo-aplicatii-mobile.md`. Tool-urile `configure_portal_*` schimba doar portalul public al clientilor.

## Înainte de orice
1. Citește **`knowledge/portal-config.md`** (ce e portalul, TOATE tool-urile de config + modelul lor, ce înseamnă fiecare grup de setări — aspect/funcționalități/texte/afișare/meniu/**QR** — Nivelul de configurare QR cu ghidul de recomandare, lanțul de rutare QR→ospătar, spotlight-ul, și ce e „doar din pagină"), **`knowledge/jocuri-activitati.md`** (jocuri & atracții) și **`knowledge/condu-chrome.md`** (cum conduci Chrome: MCP întâi, deep-link, screenshot = livrabil, click doar la nevoie). Pentru rutarea comenzilor QR la ospătar citește și **`knowledge/comenzi-mese-ospatari.md`** + **`knowledge/plan-sala-qr.md`**.
2. **Context**: `list_brands` + `list_locations` → afli `brandId` (și `locationId` dacă userul vrea un portal diferit pe o locație). Aproape toate tool-urile cer `brandId`.
3. **Citește ÎNTÂI starea curentă**: `get_portal_config(brandId)` întoarce TOATĂ configurarea (tip business, culori, texte, funcționalități, afișare, config meniu, **config QR**). Citește înainte de orice scriere — ca să nu strici ce e deja setat și ca să-i spui userului ce e acum vs. ce schimbi. Dacă vezi `warnings[]` despre portal/QR activ fără meniu asociat, rezolvarea este `assign_menu_to_channel` pe canalul corect, după ce confirmi meniul.

## Discovery — întreabă-l inteligent, nu turna tot dialogul peste el
Userul rareori știe toate opțiunile. **Nu-l copleși** cu „ce navStyle vrei?". Pornește de la business-ul lui, pune 3-5 întrebări țintite cu opțiuni concrete, iar când nu știe — **recomandă varianta simplă și mergi mai departe** (nu-l bloca). Întrebări utile:
1. **Ce fel de loc e?** (restaurant cu masă / fast-food / cafenea / bar / parc / hotel) → `businessType`.
2. **Cum ajung clienții pe portal?** QR la masă / link de pe site / din parc → dacă e QR la masă, intri pe fluxul QR.
3. **Ce vrei să POATĂ face clientul?** doar vede meniul / comandă / rezervă / puncte / joacă → `configure_portal_features`.
4. **Comandă online?** livrare / pickup / doar la masă? plătesc ei online sau cheamă ospătarul? → `allowDelivery`/`allowPickup` + QR `directPaymentMode`.
5. **Cum vrei să arate?** o culoare + un font; restul default. „Nu știu" → propune ceva curat pe baza brandului și arată-i.
La final rezumă în limbaj de business ce ai pus și arată-i (spotlight / screenshot). O întrebare clară pe rând.

## Fluxul hibrid — ce tool pentru ce intenție

Scrierile merg prin tool-ul dedicat (scriu DOAR câmpurile pe care le dai — merge server-side, nu șterg restul). Tabel intenție → tool:

| Userul cere… | Tool MCP |
|---|---|
| „schimbă culorile / pune violet / alt font / butoane rotunjite / carduri cu umbră / alt stil de chips de categorie" | `configure_portal_appearance` (primaryColor/secondary/accent/background/text hex, fontFamily = fontul textului (din lista uneltei sau un font propriu deja adăugat), borderRadius, buttonStyle, cardStyle, **categoryChipStyle**: filled/outline/soft/glass/gradient/minimal, **categoryChipColor** hex sau "" = culoarea principală). `navStyle` nu mai are efect — bara de sus e în `branding.topBar`. |
| „activează/oprește rezervările / comenzile / jocurile / fidelitatea / gamificarea / chatul AI / notificările / meniul" | `configure_portal_features` (menu, orders, reservations, qrCode, attractions, games, events, gamification, loyalty, social, chat, notifications, friends, messages — toate boolean) |
| „schimbă titlul de bun venit / subtitlul / textul butonului / textul de înregistrare" | `configure_portal_texts` (welcomeTitle, welcomeSubtitle, exploreButton, discoverText, signupButton, signupDescription) |
| „schimbă numele platformei / tipul de business / cere autentificare / permite livrare-pickup" | `configure_portal_general` (portalName, businessType: generic/restaurant/cafe/bar/qsr/amusement_park/hotel/magazin_*, requireLogin, requireDate, allowDelivery, allowPickup). La portal NOU, setează automat default-uri după businessType: ospitalitate = meniu/comenzi/rezervări/QR/profil/loialitate/notificări + `#2563eb`; parc = funcții complete + `#7c3aed`. Pe portal existent nu suprascrie alegerile clientului. |
| „ce tab-uri văd clienții / ascunde tab-ul X / redenumește tab-ul / ce secțiuni apar pe home / pe profil / butoane Fast Travel" | `configure_portal_display` (tabs{} incl. shop/hotel, tabLabels{}, homeSections{}, profileSections{}, **fastTravel** {enabled, fullLabels, buttons[≤5]: label/icon emoji/bgColor/textColor/targetCategoryId/enabled}) |
| „vreau portalul ca site-ul / font separat pentru titluri / fontul nostru / CSS propriu / bara de sus opacă, logo mai mare, fără casetă / poză sau video în banner, fără 👋 / ordinea și iconițele taburilor / blocuri proprii pe Acasă (hero, text+imagine, galerie, carduri, butoane) / schimbă un text fix (ex. „Comandă de acasă”, „SAU”) / numele categoriilor în portal, fără „KITCHEN/” / butoanele de categorie în culoarea brandului" | `configure_portal_display(brandId, locationId, branding:{fonts, customCss, topBar, welcomeBanner, tabs:{order, icons}, home:{layout, blocks}, texts, menu:{categoryLabels, parentInPath, chipInactive}})` — merge pe grupuri; listele (fonts.custom, tabs.order, home.layout, home.blocks) se trimit întregi; în texts/tabs.icons/categoryLabels null scoate cheia; `branding:null` = aspectul implicit. Detalii pe fiecare grup: `portal-config.md` → „Identitatea vizuală avansată”. Disponibil după actualizarea Symbai care îl include; pe o instanță neactualizată câmpul poate fi ignorat, deci verifică după scriere cu `get_portal_config` că `branding` apare salvat. În pagină: pașii Aspect, Meniu & funcții și Texte, cu „Previzualizare live”. Se aplică portalului web; aplicația nativă din magazine nu îl preia încă. |
| „pune poza / video-ul nostru în banner / pe Acasă / la meniu”, „urcă fontul nostru” (fișier primit pe WhatsApp sau de pe calculator) | `prepare_portal_media_transfer(kind: image/video/font, fileName)` → trimiți fișierul la `uploadURL` (din WhatsApp: `upload_media_to_symbai`; de pe calculator: PUT) → `attach_portal_media_transfer(uploadId)` întoarce `url` (`/uploads/website/…`). Portalul nu se schimbă singur: pui adresa cu `configure_portal_display` → branding (welcomeBanner, home.blocks, fonts.custom) sau `configure_portal_menu_config` → menuHeroImage. O poză deja publică (https) se pune direct. Nu afișa `uploadURL` în conversație. |
| „cere email și telefon la cont nou / bife GDPR și marketing / text de informare sub formular” | `configure_portal_display(brandId, signup:{requireEmail, requirePhone, loyaltyConsent, marketing:{email, sms, calls}, notice})` + `privacyPolicyUrl`. |
| „lasă clienții să plătească din sold / din credit / pornește intrarea părinte / schimbă prețul intrării" | `configure_portal_wallet` (brandId, locationId, walletPayments {enabled}, walletAdmission {enabled, name, price 0,01–10.000, description}) — doar câmpurile trimise; cere acordul (schimbă ce pot plăti clienții); starea în `get_portal_config` cu același `locationId` → `wallet` |
| „arată/ascunde alergenii / gramajul / descrierile / nutriția în meniul public / pune filtre dietetice / banner meniu / cum se navighează categoriile" | `configure_portal_menu_config` (showAllergens, showWeight, showDescription, showNutrition, showCategoryHeaders, dietaryFilters[], menuHeroImage, **categoryNavMode**: flat/two-level/drill-down) |
| „configurează QR-ul de la masă / ce date cere clientul la scanare / plată online de la masă / per brand sau per zonă / confirmare ospătar" | `configure_portal_qr` (qrLevel: brand/zona/raion, directPaymentMode: off/pay_on_order/pay_end_of_meal/pay_per_client, **directPayment** bool = poarta butonului de plată, nameVisible/phoneRequired/… , waiterConfirmation, clientFieldsPrompt, qrBrandPresetId) — **vezi secțiunea QR mai jos** |
| „pune barul / anumite categorii / tot meniul pe slider (lateral, carusel, rând orizontal) / carduri mai mari / pe două rânduri / înapoi în listă" | `configure_portal_menu_config(brandId, categoryLayouts:{"<idCategorie>"\|"all": {style:"slider"\|"list", cardSize:"small"\|"medium"\|"large", rows:1\|2} \| null})` — subcategoriile preiau setarea părintelui; ID-urile din `list_menu_categories`; starea în `get_portal_config` → `categoryLayouts`; locul: `highlight_portal_section(brandId, section:"category-layouts")`. Detalii: `portal-config.md` → „Listă sau slider pe categorii". |
| „arată-mi în browser ce faci / deschide-mi modala pe tab-ul X / uită-te aici" | `spotlight_portal_tab(brandId, tab, section?)` / `highlight_portal_section(brandId, section)` — deschide modala în browserul userului + comută tab/secțiune live |
| „ce am acum pe portal / cum e configurat / ce nivel QR am / de ce portalul e gol" | `get_portal_config` (citire — include config QR, portalMenuConfig și `warnings[]`; pentru readiness general vezi și `get_config_status`) |

**Jocuri & atracții** (când portalul e un parc/escape room/terenuri — `attractions`/`games` pornite în Funcționalități):

| Userul cere… | Tool MCP |
|---|---|
| „ce jocuri/atracții am" | `list_portal_games(brandId)` |
| „detalii la jocul X / program / prețuri / recenzii" | `get_game_details(gameId, date?)` |
| „avem loc pe data X ora Y pentru N persoane?" | `check_game_availability(gameId, date, time, partySize, exclusive?)` |
| „ce ore libere am pe data X" | `get_game_slots(gameId, date, partySize?)` |
| „rezervă jocul pentru un client" | `create_game_reservation(gameId, date, startTime, endTime, partySize, contactName, …)` — **întâi** `check_game_availability` ca să nu suprapui |
| „modifică jocul / nume / capacitate / vârstă / acceptă rezervări" | `update_game_config(gameId, …)` |
| „pune/schimbă program pe o zi (ore, durată slot, capacitate)" | `update_game_schedule(gameId, dayOfWeek, openTime, closeTime, …)` |
| „adaugă/schimbă prețul (per persoană/grup/exclusiv)" | `update_game_pricing(gameId, type, pricePerSession, …)` |
| „închide jocul pe 25 dec / program special într-o zi" | `set_game_date_override(gameId, date, closed?, customOpen?, …)` |

> Pentru jocuri, conceptele complete (slot, prep, label, exclusivitate, excepții care se „bat", overbooking) sunt în `jocuri-activitati.md` — nu le repeta, citește-le acolo. Aici e doar harta intenție→tool.

## QR de la masă — explică-i și recomandă simplu

Tab-ul „QR" controlează comanda prin scanarea codului de pe masă. Trei piese, plus o verigă de rutare:

**1. Nivelul (`qrLevel`) — unde definești ce date cere clientul:**
- **`brand`** (Per Brand) — aceleași setări peste tot, le configurezi AICI prin `configure_portal_qr`. **RECOMANDAT — cel mai simplu.** Dacă userul nu știe ce vrea, asta îi propui.
- **`zona`** (Per Zonă) — setări diferite pe fiecare zonă (salon vs terasă). Presetul se alege în **Personal → Program Salon**, nu aici. Doar dacă userul zice explicit „pe terasă vreau altceva".
- **`raion`** (Per Raion) — per secțiune de ospătar. Rar; doar la nevoie reală.
> Regula: **mai simplu = mai puține locuri de întreținut.** Întreabă „vrei aceleași reguli peste tot, sau diferite pe terasă/salon?". Dacă nu știe → `brand`. Spune-i clar: la zona/raion, presetul se face în Program Salon.

**2. Datele cerute clientului** (la nivel brand, prin `configure_portal_qr`): prenume/nume/email/telefon (vizibil + obligatoriu), `waiterConfirmation` (comanda trece pe la ospătar înainte de bucătărie), `clientFieldsPrompt` (când se cer: la scanare / înainte / după comandă).

**3. Plata online de la masă (`directPaymentMode`):** `off` (la ospătar — **recomandat, simplu**), `pay_on_order` (la comandă), `pay_end_of_meal` (nota la final), `pay_per_client` (fiecare ce a comandat). ⚠ Ca butonul de plată să APARĂ clientului trebuie **AMBELE**: mod ≠ off **ȘI** `directPayment:true` (la nivel brand) — altfel l-ai setat degeaba. La zona/raion, flag-ul de plată directă se activează pe presetul din Program Salon.

**Lanțul de rutare „cum ajunge comanda QR la ospătar"** (explică-l când userul întreabă „de ce ajunge la cine nu trebuie / la nimeni"): client scanează QR-ul mesei → comandă (cu datele din preset) → dacă `waiterConfirmation`, așteaptă confirmarea ospătarului → rutare automată în ordinea **masa blocată > comandă activă pe masă > zona atribuită > raionul din tura ospătarului**; dacă nimeni nu acceptă în 2 min, se difuzează la toți cei în tură. **Veriga critică:** comanda ajunge la ospătarul corect DOAR dacă tura lui e legată de raionul mesei — se face în **Program Salon / Planificator Ture** (`gestioneaza-personal`), NU din QR. Când termini config-ul QR, spune-i userului și de pasul ăsta.

## Spotlight — arată-i live în browser ce configurezi
`spotlight_portal_tab(brandId, tab, section?)` deschide modala „Configurare Platformă Clienți" în browserul userului și comută pe tab; `highlight_portal_section(brandId, section)` derulează + pulsează o secțiune. Tab-ul se deduce automat din `section`, deci nu trebuie să-l potrivești manual. Secțiuni: `portal-signup`, `portal-branding-texts`, `home-sections`, `portal-home-layout`, `profile-sections`, `menu-display`, `category-layouts` (listă sau slider pe categorii), `portal-category-labels`, `portal-tabs-order`, `fast-travel`, `portal-visual-identity`, `portal-branding-top-bar`, `portal-branding-welcome-banner`, `portal-branding-custom-fonts`, `category-chips`, `portal-custom-css`, `qr-level`, `qr-payment-mode`, `qr-ordering`, `qr-auto-cancel`, `eta-times` (cele noi apar după actualizarea Symbai care le include).
- Folosește-l ca un ghid: „uite, deschid tab-ul QR — aici alegem nivelul" → `spotlight_portal_tab(brandId, tab:"qr", section:"qr-level")`, apoi aplici schimbarea prin `configure_portal_qr`.
- **`brandId` e obligatoriu.** Userul trebuie să aibă aplicația de management deschisă în browser (pe brandul lui sau pe „toate"). Dacă nu vede nimic, roagă-l să deschidă aplicația — și oricum explică-i în text ce ai schimbat (nu te baza DOAR pe spotlight).

## Cum NAVIGHEZI (pentru a arăta userului)
- **Config portal** → `navigate("/menu/platforms")` (alias `/portal-config`). Configuratorul are pași (General / Texte / Meniu & funcții / Aspect / QR / Timpi…) și se deschide din cardul „Configurare Platformă Clienți"; îl poți deschide și comuta live cu `spotlight_portal_tab` ca userul să vadă exact ce configurezi. În dreapta are „Previzualizare live” (portalul real, telefon/desktop, cu modificările nesalvate). Modificările le faci tot prin MCP.
- **Jocuri / atracții** → `navigate("/portal-games")` (gestionare: liste, programe, prețuri, excepții) și `/portal-attractions` (ce văd clienții). Un joc anume: `/portal-games/:gameId`.
- **Program Salon** → `navigate("/staff?tab=floor-schedule")` — acolo se face presetul QR per zonă/raion (când `qrLevel` e zona/raion) și se decide aranjamentul de sală pe zi. Ospătarul se pune pe raion în `/staff?tab=scheduler` (modalul de tură → „Secțiune Atribuită").
- **Portalul public** (ce vede clientul) — userul îl deschide din QR/link; tu poți deschide pagina lui publică ca să-i arăți rezultatul aspectului.
- **Categorii pe slider** → `/menu/display?platform=portal-web&tab=features&section=category-layouts` (deschide configuratorul pe pasul Meniu & funcții și evidențiază secțiunea). Cu configuratorul deschis, `pagina_citeste` îți arată categoriile cu setarea efectivă; `pagina_actioneaza completeaza` pe câmpul „Listă sau slider: <categorie>" schimbă formularul sub ochii omului, iar „Salvează" doar după acordul lui.
- Linkul live exact: `gaseste_in_aplicatie("configurare portal")` / `gaseste_in_aplicatie("jocuri")` — sursa autoritară de navigare. **Nu inventa URL-uri.**

## Cum ARĂȚI rezultatul
Userul nu vede conexiunea ta. După o schimbare (mai ales de aspect — culori, font), deschide portalul în browserul asistentului și **fă screenshot** ca dovadă „uite cum arată acum" (ai nevoie de browserul asistentului (`symbai-browser`) + omul logat o dată în Symbai în fereastra lui). Schimbarea de aspect/texte e VIZUALĂ — un screenshot convinge mai mult decât o confirmare în text. Fără browserul asistentului: faci tot prin MCP, dar spune-i clar „am schimbat prin conexiune, dă refresh la portal ca să vezi" + dă-i link (vezi `condu-chrome.md`, fallback).

## Cazurile rare care cer click (în pagină, nu prin MCP)
- **Logoul portalului** — e logoul brandului (setările brandului), nu un câmp al portalului. Pozele, video-urile și fonturile portalului (banner, blocuri, copertă meniu, fonturi proprii) se urcă prin MCP cu `prepare_portal_media_transfer` → `attach_portal_media_transfer`; din pagină merg tot, cu butonul de încărcare de lângă fiecare câmp.
- **Generarea/tipărirea codurilor QR de masă** (`/qr-codes`) — generare/descărcare PNG/SVG/PDF e acțiune de pagină. (Setările de comportament QR — nivel, plată, câmpuri — le faci prin `configure_portal_qr`; preseturile per zonă/raion în Program Salon.)
- **Preseturi QR per zonă/raion** — când `qrLevel` e `zona`/`raion`, presetul efectiv se alege în Program Salon (`/staff?tab=floor-schedule`); `set_qr_field_preset_fields` editează un preset existent.
- **Misiuni & recompense / gamificare avansată** (`/portal-missions`) — pornești modulul (`gamification: true`); misiunile le poți crea și activa și prin `create_portal_mission` / `set_portal_mission_active` (inclusiv tipul „vizită”, numărat doar când personalul confirmă vizita la recepție, max o dată pe zi). Insignele și recompensele fine rămân în pagină.
- Pentru orice click: citește pagina întâi, găsește elementul după text/`data-testid`, click pe ELEMENT, nu pe pixeli (vezi `condu-chrome.md`).

## Reguli (cele care contează)
- **MCP întâi, configuratorul din pagină = ultima soluție.** Operatul prin mouse al dialogului e fragil; tool-urile scriu doar ce ceri și nu strică restul. Citește cu `get_portal_config` înainte, scrie cu tool-ul potrivit, confirmă re-citind.
- **Scrii doar ce-ți cere userul.** Fiecare `configure_portal_*` ia doar câmpurile date — restul rămân neatinse. Nu trimite valori pe care nu le-ai confirmat (ai pune default-uri peste setări existente).
- **Portal nou ≠ default de parc pentru toți.** La prima configurare, `configure_portal_general` pune default-uri potrivite tipului de business. Citește cu `get_portal_config` după creare și ajustează numai dacă userul vrea altceva.
- **Portal/QR activ fără meniu asociat = portal gol.** Dacă `get_portal_config` avertizează sau `get_config_status` arată `portal_menu_assignment` neconfigurat, nu recrea produse și nu schimba tema: citește meniurile, confirmă meniul potrivit și rulează `assign_menu_to_channel({ brandId, channel:"parc-distractii", sourceMenuIds:[...] })` pentru magazinul online web (numele tehnic al canalului „Platforma Clienți Web"; merge și aliasul `channel:"web"`) sau `channel:"table-clients"` pentru QR la masă.
- **Culorile = hex.** `#7c3aed` violet, `#2563eb` albastru, `#059669` verde, `#dc2626` roșu. Dacă userul zice „pune verde", propune un hex concret și confirmă.
- **Per brand (sau per locație).** Config-ul e pe `brandId`; dă `locationId` doar dacă userul vrea un portal diferit pe o anumită locație. Întreabă dacă are mai multe locații.
- **Confirmă prin re-citire, nu prin „pare bine pe ecran".** Tool-ul a întors `success` = salvat; verifică cu `get_portal_config` și spune-i userului să dea refresh dacă portalul arată încă vechiul (cache browser). Nu repeta scrierea.
- **QR: recomandă `brand` (simplu) + nu uita rutarea.** Dacă userul nu știe, nivel `brand`. Plata online cere AMBELE: `directPaymentMode != off` ȘI `directPayment:true`. Și spune-i mereu: comanda QR ajunge la ospătar doar dacă tura lui e legată de raionul mesei (Program Salon) — config-ul QR singur nu rutează.
- **Jocuri: verifică ÎNAINTE de a rezerva.** `check_game_availability` înainte de `create_game_reservation` — altfel suprapui două grupe pe același slot.
- **Limbaj de business**, nu jargon de editor: „pun rezervările pe portal", „schimb culoarea în verde", „arăt alergenii în meniul public" — nu `configure_portal_features({reservations:true})`.
- **Permisiune (modul pe token):**
  - Config portal + jocuri (config/program/preț/excepție) → **Setări & Configurare** (`setari`).
  - Rezervare de joc (`create_game_reservation`) → **Rezervări & Clienți** (`rezervari_clienti`).
  - „Permisiune insuficientă" → modulul nu e bifat pe token → portal Hub → Acces AI.
- **Nu inventa.** Imagini, texte de brand, prețuri — ce nu știi, întrebi userul.

## Legături
- Conceptele portalului (toate tool-urile + ce înseamnă aspect/funcționalități/texte/afișare/meniu public/QR, Nivelul QR cu ghid de recomandare, lanțul de rutare QR→ospătar, spotlight, ce e „doar din pagină") → `knowledge/portal-config.md`.
- Cum ajunge comanda QR la ospătar + raioane + cele două sisteme QR → `knowledge/comenzi-mese-ospatari.md` + `knowledge/plan-sala-qr.md` + skill-ul `gestioneaza-personal` (tura legată de raion).
- Jocuri & atracții complet (slot, prep, label, exclusivitate, excepții, prețuri pe label, FAQ + capcane) → `knowledge/jocuri-activitati.md`.
- Cum conduci Chrome (deep-link, screenshot = livrabil, click pe element nu pe pixel, fallback fără browserul asistentului) → `knowledge/condu-chrome.md`.
- Rezervări de masă, contracte, avansuri, evenimente/petreceri legate de portal → `knowledge/rezervari-clienti-evenimente.md` + skill-ul `gestioneaza-crm`.
- Meniul public arată produsele din meniul tău → produse/prețuri/categorii prin skill-ul `adauga-produs-reteta`; meniul TIPĂRIT (alt lucru) → skill-ul `meniu-fizic`.
- E pasul de onboarding „Website & portal clienți" — vezi `onboarding/12-website-portal-livrari.md` + `onboarding/harta-pasi-wizard.md`.
- Ceva ce nu se poate prin conexiune → `trimite_ticket_symbai` (sugestie) + ghidează userul în app.
