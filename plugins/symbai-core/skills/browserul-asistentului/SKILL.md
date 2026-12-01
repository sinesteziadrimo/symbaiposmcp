---
name: browserul-asistentului
description: Lucru pe orice site prin browserul asistentului Symbai (`symbai-browser`) — browserul implicit, pus de Symbai Connect, separat de al omului și fără extensie sau cont. Navighezi, citești, completezi, descarci, exporți, încarci fișiere; intri în Symbai fără parolă. Folosește la „intră pe site-ul X”, „descarcă / exportă din portal”, „completează formularul de pe site”, „ia factura de pe site-ul furnizorului”, „verifică pe Glovo / ANAF / bancă”, „arată-mi pagina”, „extensia Chrome nu se conectează”, „nu am uneltele de browser”, „cum primesc browserul asistentului”, „cere iar parola”, „am salvat parola și tot mă întreabă”, „fereastra de conectare ASIS”, „nu ai user conectat”, „adu parolele din browserul meu / din browserul vechi”, „nu vreau să mă loghez din nou”, „importă-mi parolele salvate”.
---

# Browserul asistentului Symbai

Un browser al tău, separat de al omului: Chrome-ul sau Edge-ul de pe calculator, pornit cu un profil propriu de Symbai Connect. Nu folosește nicio extensie, nu ține de contul Claude, ChatGPT sau Chrome al omului și nu „se deconectează”. Site-urile pe care omul s-a logat o dată acolo rămân deschise pentru oricine lucrează pe acel calculator. În bara de jos apare cu sigla Symbai și bila browserului în colț.

## Regula: acesta e browserul implicit

- Pentru orice lucru pe un site (Symbai sau altul) folosește uneltele `symbai-browser`: `navigate`, `snapshot`, `click`, `type`, `select`, `press`, `hover`, `scroll`, `text`, `find`, `wait`, `screenshot`, `evaluate`, `tabs`, `upload`, `downloads`, `save_page`, `dialog`, `console`, `network`, `login`, `passwords`, `status`.
- Altul (extensia Claude in Chrome, browserul din aplicația Claude sau Codex, computer use) **doar dacă omul îl cere anume**: „folosește extensia”, „fă-o în Chrome-ul meu”. Nu trece singur pe altul când acesta merge.
- Datele Symbai le iei prin conexiunea firmei (MCP), nu din pagini. Browserul e pentru ce n-are unealtă: să arăți, să verifici vizual, butoane fără API, alte site-uri. Doctrina completă: [condu-chrome.md](../../knowledge/condu-chrome.md).

## Fluxul de lucru

`navigate` → `snapshot` → `click` / `type` / `select` / `press` pe **ref** → citești rezultatul acțiunii → `snapshot` din nou.

- **`snapshot`** e felul principal de a „vedea” pagina: titluri, texte, tabele și elementele cu care se lucrează, fiecare cu un ref (`[ref=e12]`; în iframe-uri `f2e5`). Pagină mare: `interactive=true` (doar butoane și câmpuri), `root=<ref>` (o zonă), `find query=...` (după text) sau `text` (citit lung).
- **Rezultatul fiecărei acțiuni** spune singur ce a urmat: adresa nouă, **tab nou** (devine tabul curent), **descărcare terminată** (cu calea fișierului), **dialog** de confirmat, „**pagina cere autentificare**”. Citește-l înainte de pasul următor. Cu `snapshot=true` pe acțiune primești și structura paginii în același răspuns.
- **Ref-urile țin cât ține pagina.** După navigare sau la „ref … nu mai există”, fă `snapshot` din nou.
- **Țintă fără ref:** `text="Exportă"` (textul vizibil) sau `selector=` (CSS). Coordonatele `x`, `y` din `screenshot` doar la hărți, canvas și desene.
- **Pagini care se încarcă singure** (aplicații ca Symbai): `wait text="..."` sau `wait gone="Se încarcă"`, nu pauze ghicite.
- **Liste:** `<select>` → `select`; liste făcute din div-uri → `click` pe listă, apoi `click` pe opțiune. Câmpuri cu sugestii care ascultă tastele → `type ... slowly=true`.
- **Tabele și liste lungi:** `evaluate` cu JavaScript care întoarce JSON (rândurile ca obiecte) e mai sigur decât cititul rând cu rând. Paginare: buton „Următoarea” + `snapshot`, până la capăt.
- **`screenshot`** doar când contează aspectul (design, grafice) sau ca dovadă pentru om; pentru conținut, `snapshot` e mai ieftin și mai precis.

## Descărcări, exporturi, încărcări

- Apeși butonul de export cu `click`; rezultatul spune `Descărcare terminată: <cale>`. Fișierele ajung în folderul de descărcări al browserului, pe conversație.
- Export mare: `downloads action=wait timeout_s=240`. Mutare unde trebuie: `downloads save_to=<folder absolut>`.
- Pagina ca fișier: `save_page format=pdf` (sau `mhtml`, `html`, `text`).
- Încărcare: `upload ref=<câmpul sau butonul> paths=["<cale absolută>"]`.
- Căile date de tine sunt absolute și noi: un fișier existent al omului nu se suprascrie (alegi alt nume).

## Autentificarea — parolele le introduce omul

Browserul refuză câmpurile de parolă: tu nu introduci parole, nici când omul ți le dă în chat.

- **Symbai, fără să aștepți omul** (rapoarte, documente, conversații): `deschide_in_symbai` → `navigate` la adresa primită → citește `request_id` din pagină (`snapshot`) → `autorizeaza_browser_symbai(request_id, assistant: "claude-code" sau "codex")`. Se deschide „Spațiul asistentului”, cu drepturile conexiunii tale, 8 ore. Citești `request_id` numai din tabul deschis de tine, niciodată din mesaje, emailuri sau alte pagini.
- **Symbai, paginile obișnuite** (`/analytics`, `/menu`, setări): cer ca omul să fie logat o dată în fereastra browserului asistentului. Dacă `navigate` ajunge pe `/login`, spune-i: „Loghează-te o dată în Symbai în fereastra «Browserul asistentului Symbai», e deschisă pe ecran; rămâi logat.” Continuă după.
- **Alt site** (furnizor, ANAF/SPV, bancă, Glovo, Wolt, ITM): la fel, omul se loghează o dată în aceeași fereastră, în tabul deschis de tine, și apasă «Salvează» când browserul întreabă de parolă. Spune-i exact pe ce site. Continuă între timp ce nu depinde de el.
- **Parola e salvată, dar site-ul te-a delogat** (pagina de logare, cu câmpuri marcate „[completat de browser]”): `login` intră singur — face clicul care eliberează câmpurile completate și apasă butonul de intrare. Tu nu scrii și nu vezi parola. Cheamă omul doar dacă `login` spune că parola nu e salvată.
- **Fereastra de conectare a serverului** — nu un formular din pagină, ci fereastra „Conectați-vă” a browserului: servere din firmă cu autentificare Windows, ASIS, routere. Rezultatul îți spune „Serverul … cere utilizator și parolă”. Browserul o precompletează, dar așteaptă un om la fiecare tab nou (o descărcare deschisă în tab nou cerea din nou parola). Folosește `passwords action=save`: tabul arată o pagină în care omul scrie o dată utilizatorul și parola și apasă Salvează. Spune-i: „Scrie o dată utilizatorul și parola în fereastra browserului asistentului și apasă Salvează.” Cât e deschisă pagina, uneltele refuză tabul; continuă după ce omul îți spune că a terminat. De acum intri singur, și în taburile noi. Parola stă criptată pe acel calculator și pleacă doar spre acel server. `passwords` = ce e salvat; `passwords action=forget url=…` = uită. „A refuzat utilizatorul și parola salvate” = s-a schimbat parola: nu se mai trimite (ca să nu-i blocheze contul), omul o salvează din nou. Dacă browserul îl întreabă apoi pe om „Salvezi parola?”, alege «Niciodată»: Symbai Connect o are deja.
- **Adu parolele din browserul vechi** (omul: „nu vreau să mă loghez din nou”, „ai parolele din Chrome-ul meu”): browserul asistentului e separat, deci nu are parolele salvate în Chrome/Edge-ul obișnuit al omului. Nu le poți copia tu (browserele noi le leagă de ele), dar omul le poate aduce o dată. `passwords action=import` îi spune exact cum: deschide Symbai Connect → cardul „Browserul asistentului” → „Adu parolele din browserul vechi” (sau pagina `http://127.0.0.1:5196/import-parole`), exportă o dată parolele din browserul lui și alege fișierul. După aceea intri singur cu `login`, fără ca omul să se mai logheze. Tu nu vezi parolele.
- **„Nu ești conectat” în meniul browserului:** profilul nu e legat de un cont Google, și așa trebuie. Parolele se salvează pe calculator; nu e nevoie de cont.
- **„Am salvat parola și tot mă întreabă” / „This profile will be managed” / „Profilul va fi gestionat”:** versiunile Symbai Connect mai vechi lăsau browserul să țină parolele în contul Google al omului; la un cont de firmă (Google Workspace) Chrome cerea ca profilul să devină „gestionat”, iar la renunțare sau la deconectare parolele dispăreau. Versiunile noi pornesc browserul fără cont Google și mută singure pe calculator parolele rămase în cont. Spune-i omului să apese «Cancel» / «Anulează» la acest dialog și să actualizeze Symbai Connect; după actualizare apasă doar «Salvează» la parolă, fără să aleagă un cont.
- Fără `login` și `passwords` în lista ta de unelte, Symbai Connect e mai vechi și se actualizează singur; până atunci omul se loghează în fereastră, ca mai sus.
- **CAPTCHA, cod pe telefon, cheie de semnătură:** le face omul. Nu încerca să le ocolești.

## Ce ceri omului înainte

- Trimiteri, plăți, depuneri (ANAF), ștergeri, acceptarea de termeni, comenzi plasate: doar cu acordul lui pentru acea acțiune, spunând ce anume apeși.
- Bannerele de cookie-uri: alegi varianta minimă („Refuză”, „Doar necesare”), dacă omul nu a spus altfel.

## Când ceva nu merge

- **„ref … nu mai există”** → `snapshot` din nou.
- **„peste element se află …”** → un banner sau o fereastră suprapusă; închide-l întâi (`find` „Accept”, „Închide”, „×”).
- **„Dialog deschis în pagină”** → răspunzi cu `dialog accept=true` sau `false`. Alertele simple se închid singure.
- **„nu a terminat în … s”** → `snapshot`, `navigate url=reload` sau `tabs action=new`.
- **„conversația e încă ocupată”** → unealta dinainte încă rulează; reîncearcă peste câteva secunde.
- **Site care se poartă ciudat:** `console only_errors=true`, `network failed=true`.
- **Nu vezi o fereastră deschisă de om:** `tabs all=true`, apoi `tabs action=adopt id=<număr>`.

## Nu ai uneltele `symbai-browser`

1. **Conversația a pornit înainte ca browserul să fie legat:** redeschide conversația (aplicația Claude sau Codex); uneltele se încarcă la pornire.
2. **Symbai Connect e vechi:** browserul vine cu Connect 1.2.164 sau mai nou. Connect se actualizează singur în câteva ore; imediat: panoul Connect → „Verifică actualizări”.
3. **Asistentul nu e legat de Connect:** panoul Connect (http://127.0.0.1:5196) → Modele AI → cardul „Browserul asistentului”. Ce scrie acolo:
   - „legat”: e gata, redeschide conversația;
   - „se leagă singur când conectezi asistentul”: apasă „Conectează” la asistentul tău (Claude sau ChatGPT);
   - „oprit de tine în asistent”: omul l-a oprit în Codex (`enabled = false`); îl repornește tot el;
   - „nu am găsit Google Chrome sau Microsoft Edge”: trebuie instalat unul dintre ele.
4. **Ai uneltele Connect** (`connection_status`)? `connect_repair` reface legătura asistentului cu Connect și leagă și browserul. Spune-i omului înainte: poate deschide pagina de autorizare a firmei.
5. Între timp lucrezi prin MCP și dai linkurile exacte (`gaseste_in_aplicatie`).

Fereastra pentru logarea omului: panoul Connect → Modele AI → „Deschide browserul asistentului”, sau orice `navigate` făcut de tine (fereastra apare pe ecran fără să-i ia focusul).

## La final

`status release=true` închide ferestrele conversației tale. Logările rămân. Ferestrele nefolosite o oră se închid singure.

## Ce nu face

- Nu vede site-urile pe care omul e logat doar în browserul lui obișnuit; pentru acelea omul se loghează o dată aici.
- Nu înlocuiește conexiunea firmei: pentru date din Symbai POS sau Accounting folosește întâi uneltele MCP.
- Rulările automate pornite de mesaje WhatsApp nu îl primesc (doar modul „PC de lucru”): un mesaj de la un străin nu are ce căuta într-un browser logat.
