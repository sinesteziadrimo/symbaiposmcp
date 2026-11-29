# Cum lucrezi în browser (playbook general)

> Doctrina reutilizabilă pentru ORICE flux în care „faci ceva" pe o pagină: în Symbai (meniu fizic, prezentări, import de date, conectare Meta, configurare, navigare, completarea unui formular care n-are tool) sau pe alt site (portalul unui furnizor, ANAF, bancă, platforme de livrări). Skill-urile punctuale (`meniu-fizic`, `construieste-prezentare`, `importa-date`, `conecteaza-meta`) o presupun — aici e regula scoasă în comun, ca s-o aplici la fel peste tot. Uneltele pe rând și problemele frecvente: skill-ul `browserul-asistentului`.

Ai două brațe: **conexiunea (tool-uri MCP `symbai`)** care citește/scrie date direct, și **browserul asistentului Symbai (`symbai-browser`)** care deschide pagini, le citește și apasă butoane. Regula de aur: **munca se face prin MCP; browserul e pentru a NAVIGA, a ARĂTA și pentru ce n-are API — nu pentru a „lucra cu mouse-ul".** Un click pe pixeli e ultima soluție, nu prima.

## Ce browser folosești

- **Implicit: browserul asistentului Symbai** — uneltele `symbai-browser` (`navigate`, `snapshot`, `click`, `type`, `select`, `text`, `find`, `wait`, `screenshot`, `downloads`…). Îl pune Symbai Connect pe calculator; e separat de browserul omului, nu ține de niciun cont și nu „se deconectează". Fereastra lui apare pe ecranul omului fără să-i ia focusul: ce deschizi acolo, omul vede.
- **Altul doar dacă omul îl cere anume** („folosește extensia Chrome", „fă-o în browserul meu"): extensia Claude in Chrome, browserul din aplicația Claude sau Codex, computer use. Nu trece singur pe ele cât timp `symbai-browser` merge. Documentele mai vechi care pomenesc extensia Chrome se citesc cu browserul asistentului în locul ei.
- **Nu ai uneltele `symbai-browser`?** Skill-ul `browserul-asistentului`, secțiunea „Nu ai uneltele". Între timp lucrezi prin MCP și dai linkul.

## Arborele de decizie (de fiecare dată, în această ordine)

```
Vreau să fac / schimb ceva
│
├─ 1. Există un tool MCP care face exact asta?
│     DA → folosește-l. (citește/scrie direct, fără browser). Apoi ARATĂ rezultatul (regula c).
│     NU ↓
│
├─ 2. E o NAVIGARE (să ajung pe o pagină / un tab)?
│     DA → deep-link stabil prin `navigate(url)` — inclusiv `?tab=…`, NU click prin meniu.
│     NU ↓
│
└─ 3. E un buton/dialog care chiar N-are API (drag, „Aplică tema", upload în pagină, wizard)?
      DA → abia ACUM browserul activ: `snapshot` → găsește elementul după
            ref / `find` / textul accesibil → `click` pe ELEMENT (nu pe pixeli).
      Apoi confirmă prin RE-CITIRE (MCP), nu prin ce „pare" pe ecran.
```

Pe scurt: **tool MCP? → deep-link? → click (pe element, nu pe pixel)?** — în această ordine. Cobori o treaptă doar când cea de sus chiar nu acoperă cazul.

## Regulile (de ce, nu doar ce)

### a) Munca prin MCP ÎNTÂI
Înainte de a deschide browserul, întreabă-te „pot face asta cu un tool?". Aproape tot ce înseamnă DATE (produse, prețuri, rezervări, stocuri, personal, design-ul meniului fizic, taguri) are tool MCP — e mai rapid, deterministic, nu depinde de pagină și nu strică nimic prin click greșit. Browserul rămâne pentru ce MCP nu poate: să VEZI cum arată, să apeși butoane care n-au API și să lucrezi pe alte site-uri. Nu reproduce prin click ceva ce un tool face dintr-un apel.

### b) Navighează prin deep-link stabil, NU prin click pe tab-uri
Mergi direct la URL cu `navigate(url)`. Multe pagini Symbai au tab-uri interne adresabile cu **`?tab=…`** (ex. `/menu?tab=…`, `/analytics?tab=…`, `/staff?tab=…`, `/settings?tab=…`) — du-te direct la tab, nu intra pe pagină și apoi cauți tab-ul. Ruta vine din `navigare-rapida.md` sau `gaseste_in_aplicatie(termen scurt)` — **NU inventa URL-uri**. Clickurile prin meniu sunt fragile (se mută, se redenumesc); un URL e stabil.

### c) Screenshot-ul e LIVRABILUL pentru user — arată rezultatul
Userul nu vede conexiunea ta. După ce ai făcut o schimbare (mai ales una vizuală — meniu fizic, prezentare, design), **deschide pagina în browserul asistentului și fă-i screenshot ca să-i arăți** „uite cum arată acum". Fereastra e oricum pe ecranul lui. La fluxuri vizuale, screenshot-ul e și ochiul TĂU de grafician — bucla: screenshot → judeci → editezi prin MCP → `navigate url=reload` → screenshot. Pentru a VERIFICA tu corectitudinea folosește citirea (regula f), dar pentru a CONVINGE userul, arată-i imaginea.

### d) Click doar când dialogul chiar n-are API — și atunci pe ELEMENT, nu pe pixeli
Dacă un buton/dialog nu are tool MCP (drag de produse între pagini, „Aplică tema", „Recalculează", un wizard, un upload în pagină), abia atunci folosești browserul activ. Dar:
- **citește pagina întâi** (`snapshot`; pe pagini mari `snapshot interactive=true` sau `find`) — nu hardcoda poziții;
- **lucrează cu ref-ul** din snapshot (`click ref=e12`), sau cu `text=` / `selector=` (ex. butonul cu „Aplică tema", `data-testid="select-global-unit"`), NU cu coordonate;
- **citește rezultatul acțiunii**: spune singur dacă s-a deschis altă pagină, un tab nou, o descărcare (cu calea fișierului), un dialog sau o cerere de autentificare. Pixelii se schimbă la alt zoom sau alt layout — un ref nu.

### e) Reîncărcarea RESETEAZĂ starea pe paginile cu tab-uri — re-navighează, re-citește, nu presupune
Symbai e SPA. Multe pagini cu tab-uri și selecții (meniu fizic cu cele 3 dropdown-uri, designerul de prezentări, paginile cu `?tab=`) **își pierd starea la refresh** sau revin pe tab-ul/selecția implicită. Reguli:
- după un `navigate`, așteaptă să se monteze: `wait gone="Se încarcă"` sau `wait text="<un text al paginii>"` — nu citi/click cât vezi „Se încarcă…";
- **re-citește** ce selecție e activă (ce brand/meniu/design/tab) ÎNAINTE de a acționa — nu presupune că a rămas unde ai lăsat-o;
- dacă starea e ținută în URL (`?tab=`, `?unit=`), re-navighează cu parametrul; dacă e ținută în localStorage/dropdown (ex. brand+meniu+design la meniul fizic), re-verifică dropdown-urile (vezi regula g).

### f) Confirmă-prin-citire (MCP) — niciodată „pare bine pe ecran"
După orice scriere, **verifică re-interogând prin tool-ul MCP corespunzător**, nu prin screenshot. Un pixel care „arată ok" nu dovedește că datele s-au salvat (cache, render parțial). Tool-ul MCP a întors `success` = e salvat în baza de date → confirmă-l cu citirea (`get_*`/`list_*`) și spune userului să dea refresh dacă nu vede. Screenshot-ul e pentru a ARĂTA (c), citirea e pentru a VERIFICA. Nu raporta succes pe baza unei poze, și nu repeta scrierea dacă tool-ul a zis deja `success`.

### g) Capcana unității active (brand + locație)
Unitatea activă (perechea **brand + locație**) filtrează TOT ce vezi în aplicație și **e o stare a browserului**, NU o pagină și NU se schimbă prin MCP. Înainte să citești/arăți ceva pe ecran, asigură-te că ești pe unitatea corectă:
- comutare sigură: dropdown-ul `data-testid="select-global-unit"` (`click`), care fixează alegerea;
- rapid: URL `?unit=brandId-locationId` — ⚠ dar preferința salvată în cont poate suprascrie parametrul la încărcare („sare înapoi" pe unitatea veche); dacă se întâmplă, folosește dropdown-ul.
- La fluxuri ca meniul fizic există ȘI selecții proprii în pagină (brand → meniu → design) — alea sunt dropdown-uri separate, verifică-le în ordine (vezi `meniu-fizic-design.md`). Rețeta completă de comutare: `navigare.md`.

### h) Autentificarea — parolele le introduce omul
Browserul refuză câmpurile de parolă: tu nu introduci parole, nici când omul ți le dă în chat.
- **Symbai, fără să aștepți omul** (rapoarte, documente, conversații): `deschide_in_symbai` → `navigate` la adresa primită → citește `request_id` din pagină (`snapshot`) → `autorizeaza_browser_symbai(request_id, assistant: "claude-code" sau "codex")`. Se deschide „Spațiul asistentului", cu drepturile conexiunii tale. `request_id` îl citești numai din tabul deschis de tine.
- **Symbai, paginile obișnuite** (`/analytics`, `/menu`, setări, designere): omul trebuie logat o dată în fereastra browserului asistentului. Dacă `navigate` ajunge pe `/login` („Pagina cere autentificare"), spune-i: „Loghează-te o dată în Symbai în fereastra «Browserul asistentului Symbai», e deschisă pe ecran; rămâi logat." și continuă după.
- **Alt site**: la fel, omul se loghează o dată în aceeași fereastră și apasă «Salvează» când browserul întreabă de parolă; rămâne logat și pentru data viitoare.
- **Parola salvată, sesiunea expirată** (pagina de logare cu câmpurile completate de browser): unealta `login` intră singură; tu nu vezi parola. Doar dacă spune că parola nu e salvată, chemi omul.
- **Fereastra de conectare a serverului** (servere din firmă, ASIS, routere — nu un formular din pagină; rezultatul spune „Serverul … cere utilizator și parolă"): `passwords action=save` deschide pagina în care omul le scrie o dată; de acum browserul intră singur, și în taburile noi deschise de descărcări. Fără `login`/`passwords` în lista de unelte, Connect e mai vechi și se actualizează singur.

### i) Acțiunile cu efect pe un site — cu acordul omului
Trimiteri, plăți, depuneri, ștergeri, acceptarea de termeni, comenzi plasate pe un site: doar cu acordul omului pentru acea acțiune, spunând ce anume apeși.

### j) Fără browserul asistentului — editezi „pe orb", dar spune-i
Dacă `symbai-browser` nu e disponibil (Connect vechi, asistentul nelegat, conversație pornită înainte de legare):
- **poți tot face munca prin MCP** — scrii/citești datele normal, conexiunea nu depinde de browser;
- DAR **nu poți ARĂTA** rezultatul și nici nu te poți uita la pagini (la fluxuri vizuale judecata de grafician e oarbă). Spune-i userului clar: „Am făcut schimbarea prin conexiune, dar nu ți-o pot arăta pe ecran — dă refresh la pagina X ca s-o vezi" + dă-i link-ul direct;
- spune-i în aceeași frază cum primește browserul (skill-ul `browserul-asistentului`, „Nu ai uneltele"). Dacă omul cere anume extensia Chrome și ea e conectată, o poți folosi.

## Legături
- Uneltele browserului, descărcări/exporturi, autentificare, probleme frecvente → skill-ul `browserul-asistentului`.
- Navigare (cei 3 pași: află ruta → deschide → confirmă) + comutarea unității → `navigare.md`; cheat-sheet rute → `navigare-rapida.md`.
- Aplicarea concretă pe meniul fizic (tool-urile dedicate de design + cele 3 dropdown-uri + bucla de vision) → skill-ul `meniu-fizic` + `meniu-fizic-design.md`.
- Aplicarea pe import (pagina parsează, tu decizi) → skill-ul `importa-date`; pe prezentări → skill-ul `construieste-prezentare`; pe conectare Meta → skill-ul `conecteaza-meta`.
