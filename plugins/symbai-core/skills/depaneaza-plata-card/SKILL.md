---
name: depaneaza-plata-card
description: Diagnostichează de ce nu merge plata cu cardul pe terminal (Card GP / GlobalPayments) și duce omul la butonul care deblochează. La „nu merge plata cu cardul", „butonul Card GP e gri", „nu s-a primit confirmarea, verificați terminalul", „am rămas blocat pe o plată", „plata a rămas în verificare", „am anulat plata cu cardul și nu a venit rezultatul", „nu știu dacă a trecut rambursarea pe card".
---

# Nu merge plata cu cardul (Card GP)

Scop: ospătarul spune „nu merge cardul" — tu afli **de ce** din date live, îi explici scurt și îl duci exact unde trebuie apăsat. Fără capturi de ecran, fără „mai încearcă", fără presupuneri.

## De ce se blochează (mecanismul, în cuvinte simple)

Când pornește o încasare pe terminal, aplicația deschide o „încasare în curs" și așteaptă răspunsul terminalului. Dacă terminalul nu răspunde niciodată — era stins, nu era conectat la contul potrivit, a rămas fără net — încasarea aceea **rămâne deschisă**.

Telefonul care a pornit-o o reia la fiecare deschidere a aplicației și, cât timp o consideră „în curs", **ține metoda Card GP blocată**. De aceea:

- la început butonul **Card GP apare gri și nu se apasă**;
- după câteva minute se activează, dar la apăsare apare scurt **„Nu s-a primit confirmarea — verificați terminalul GP"** și nu se întâmplă nimic;
- se întâmplă **pe toate mesele**, nu doar pe cea la care s-a blocat;
- se întâmplă chiar dacă nota aceea a fost între timp încasată altfel (cash, alt card).

Deblocarea = **închiderea acelei încasări rămase deschise**.

## Pasul 1 — Diagnostic (mereu primul; nu modifică nimic)

```
diagnose_card_gp()
```

Îți spune:
- dacă terminalul de card e configurat pe instanță și câte terminale active există;
- **lista încasărilor rămase fără răspuns**: suma, de câte minute stau, cine le-a pornit, ce notă au atașată și **dacă nota a fost între timp închisă cu altă metodă** (cazul cel mai frecvent — încasarea nu mai poate fi aplicată nicăieri, blochează degeaba);
- ce urmează pentru fiecare.

Spune-i userului concluzia, nu tabelul brut:
> „Am găsit o încasare pe card de acum două zile, de 12 lei, pornită de ospătarul Andrei, care nu a primit niciodată răspuns de la terminal. Ea ține butonul blocat pe telefonul lui. Nota a fost achitată între timp cu altă metodă, deci încasarea aceea nu mai are ce să închidă."

## Pasul 2 — Condu deblocarea în aplicație

Închiderea unei încasări de card e o **decizie financiară** — cere să știi dacă suma a fost sau nu debitată. Nu o poate lua niciun tool automat, pentru că terminalul poate să fi citit cardul fără ca noi să fi primit răspunsul. De aceea o duci omul, în doi pași:

1. **Finanțe → Control Card GP** → butonul **„Marchează restanțele"** — pregătește pentru verificare încasările mai vechi de 30 de minute. Nu declară nimic despre bani.
2. Pe fiecare rând apare butonul **„Verifică"**. Înainte de a-l apăsa, cere-i să se uite pe terminalul de card:

   > „Uită-te pe terminalul GP: apare încasată suma de X lei? (da / nu)"

   - **da** → alege „încasat": nota se închide ca plătită, cu toate efectele (bon fiscal, eliberare masă, bacșiș).
   - **nu** → alege „neîncasat": încasarea se poate relua.

După ce încasarea e închisă, telefonul se deblochează la următoarea încercare de plată.

⚠ **Regula de aur**: „neîncasat" permite o nouă încasare. Dacă de fapt cardul a fost debitat, **clientul plătește de două ori**. Nu-l lăsa să aleagă fără să se fi uitat efectiv pe terminal. Dacă ezită, mai bine lasă încasarea deschisă și spune-i să verifice cu managerul — o încasare rămasă deschisă e supărătoare, o dublă încasare e o problemă cu clientul.

## Anulare sau rambursare pe card rămasă fără rezultat

Și o **anulare** sau o **rambursare** pe card care n-a primit rezultatul ține nota blocată: banii pot fi deja întorși sau nu. `list_stuck_payments()` le arată (stările „Anulare în curs”, „Rambursare în curs”, „Rambursare incertă”) și spune pasul pentru fiecare:

- **Anulare fără rezultat** → nu interveni și nu încasa nota din nou. În cel mult un sfert de oră plata revine singură la starea de dinainte: dacă devine „incertă”, omul verifică pe terminal și dai verdictul ca mai sus; dacă rămâne „aprobată”, verifică pe bonul terminalului dacă banii s-au întors.
- **Rambursare fără rezultat** → nu o retrimite. O închizi cu `resolve_uncertain_card_refund(sessionId)`, ca butonul **Finanțe → Control Card GP → „Verifică rambursarea GP”**. Întâi fără `confirm`: vezi suma și ce e de verificat.
  - **Terminal fizic:** omul caută pe bon sau în istoricul terminalului rambursarea cu referința arătată. Îți spune ce a găsit: s-a făcut (cu numărul tranzacției de pe bon) sau nu există. Trimiți referința citită de el, `verifiedOnTerminal: true` și, cu acordul lui, `confirm: true`.
  - **GP prin cloud sau telefon:** serverul verifică singur la GP; dacă GP nu are încă rezultatul, nu se schimbă nimic.
  - Unealta cere un angajat cu drept de rambursare și nu trimite bani. Verdictul pe plata incertă nu închide rambursări.

**Nota s-a schimbat** după ce plata a plecat la terminal (s-a încasat altfel, s-a adăugat un produs, altă sumă): verdictul „încasat” e refuzat fără să se schimbe nimic, iar mesajul spune ce s-a schimbat și suma. Atunci omul caută plata pe terminal; dacă e aprobată, dă banii înapoi din terminal, plata se închide ca neîncasată, iar nota se încasează normal, cu suma ei de acum.

## Dacă diagnosticul spune că nu e nicio încasare blocată

Atunci butonul e blocat din configurare, nu dintr-un blocaj:

- **Verifică terminalele** → `list_card_terminals(locationId?)`: tip, TID sau adresa din rețea, PC-ul cu Print Agent și dacă e online, terminalul implicit al locației. Pentru un terminal fizic din rețea (`physical_ecr`), `test_card_terminal(id)` trimite un handshake fără nicio plată (cod `000` = OK) — nu-l rula în timpul unei încasări.
- **Terminal neconfigurat** → owner-ul adaugă terminalul de card în Setări → Integrări (are nevoie de TID-ul de la GlobalPayments și de contul de comerciant).
- **Terminal configurat, dar ospătarul nu l-a ales** → pe telefon: Operațiuni → „Terminal plată Card GP" → alege terminalul (sau „Acest telefon", dacă încasează cu aplicația de card de pe telefonul lui).
- **Pe iPhone**, varianta „Acest telefon" deschide aplicația de card cu suma și revine automat în Symbai — aplicația trebuie să fie instalată și logată.

## Ce NU faci

- Nu ceri userului să șteargă aplicația, să se delogheze sau să reinstaleze — blocajul e pe server, reinstalarea nu-l atinge.
- Nu recomanzi „mai încearcă o dată" înainte de diagnostic — butonul rămâne blocat.
- Nu declari singur că o încasare nu s-a făcut ca să deblochezi mai repede.
- Nu ceri capturi de ecran: `diagnose_card_gp` îți spune tot.

## Vezi și

- `investigheaza-masa` — dacă problema e nota/masa, nu terminalul.
- `investigheaza-printare` — dacă plata a trecut dar nu a ieșit bonul.
- `trimite-ticket-suport` — dacă diagnosticul arată ceva ce nu se poate repara din aplicație (ex. terminal respins constant de provider).
