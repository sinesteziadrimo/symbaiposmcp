---
name: conecteaza-domeniu-propriu
description: Pune site-ul Symbai pe domeniul propriu al firmei (www.firma.ro) cap-coadă — adaugă domeniul, configurează DNS-ul la registrar (și prin computer use / browser), verifică pe FIECARE server DNS al domeniului, urmărește certificatul HTTPS și publică site-ul pe domeniu. La „pune site-ul pe domeniul meu", „leagă www.firma.ro", „certificatul/HTTPS nu se emite", „SSL Validare DNS / pending_validation", „site-ul dă 404 pe domeniu", „Symbai zice că DNS-ul e corect dar nu merge", „configurează DNS la ROTLD / webagent / GoDaddy / Cloudflare / Namecheap".
---

# Conectează domeniul propriu al firmei la site-ul Symbai

Omul vrea ca site-ul lui să meargă pe `https://www.firma.ro`. Tu faci tot ce se poate prin conexiune, iar la registrar (firma de unde e cumpărat domeniul) îl ghidezi sau lucrezi tu în browser, cu el logat. Vorbește pe limba lui: „adresa site-ului", „lăcățelul https", „firma de domenii" — nu „hostname", „DCV", „zone file", decât dacă le explici într-o propoziție.

## Cum funcționează (ca să nu ghicești)

Symbai servește domeniile proprii prin Cloudflare. Sunt două înregistrări la registrar:

1. **TXT** `_cf-custom-hostname.www.firma.ro` = o valoare unică (dovada că firma deține domeniul).
2. **CNAME** `www.firma.ro` → `<adresa-firmei>.symbai.app` (trimite vizitatorii spre Symbai).

Valorile exacte vin din Symbai, nu le inventa: rezultatul `add_website_domain` (`dnsInstructions`) sau Setări → Domenii → ⓘ pe domeniu.

După ce le vede, Cloudflare confirmă domeniul („Verificare: Activ”) și emite certificatul HTTPS („SSL: Activ”). Pentru certificat, autoritatea de certificare întreabă **la întâmplare oricare dintre serverele DNS ale domeniului**. Dacă unul singur dă un răspuns vechi, validarea pică, chiar dacă Google DNS și verificarea din Symbai arată „corect”. Asta e cea mai frecventă cauză a unui certificat blocat (vezi „Diagnostic”).

## Pașii, în ordine

1. **Context:** `list_brands` → `list_websites(brandId)` → `websiteId`. `list_website_domains(brandId)` → domeniul e deja adăugat? Dacă da, nu-l adăuga a doua oară: sari la pasul 4.
2. **Adaugă:** `add_website_domain(hostname: "www.firma.ro", websiteId)`. Folosește **www** (sau un subdomeniu ca `comenzi.firma.ro`), nu domeniul simplu `firma.ro` (vezi „Domeniul fără www”). Rezultatul dă TXT-ul și CNAME-ul.
3. **La registrar** — secțiunea următoare.
4. **Verifică pe fiecare server DNS** al domeniului (secțiunea „Verificarea corectă”), apoi `verify_website_domain(domainId)`. Citește `dnsCheck` din rezultat, nu doar mesajul.
5. **Așteaptă certificatul.** De obicei apare în câteva minute după ce TOATE serverele DNS răspund corect, uneori până la câteva ore. `verify_website_domain` (sau butonul „Verifică acum”) cere și repornirea validării certificatului când acesta a rămas blocat, deci rulează-l din nou după fiecare corectură la registrar, nu în buclă.
6. **Publică:** când DNS și HTTPS sunt active, `assign_website_domain(websiteId, domainId)`. Fără pasul ăsta domeniul are certificat, dar site-ul nu e pus pe el.
7. **Arată rezultatul:** deschide `https://www.firma.ro` și verifică lăcățelul și pagina corectă.

## La registrar (manual sau cu computer use)

Logarea la registrar o face **omul**, în browserul lui (nu introduci parole, nu treci de coduri 2FA). După ce e logat, poți lucra tu în panoul DNS. Înainte să salvezi, arată-i ce schimbi.

Reguli care previn 90% din probleme:

- **Pe `www` rămâne DOAR CNAME-ul spre Symbai.** Șterge orice altă înregistrare pe același nume: A, AAAA, alt CNAME, redirect/„forward” pe www. Un CNAME nu poate sta lângă alte înregistrări pe același nume; un A vechi spre fostul site (Wix, Replit, hosting vechi) e cauza clasică.
- **Câmpul „Nume / Host”:** majoritatea panourilor vor numele **relativ** (`www` și `_cf-custom-hostname.www`), pentru că adaugă singure `.firma.ro`. Dacă scrii numele complet, unele îl dublează (`www.firma.ro.firma.ro`). Uită-te la înregistrările existente din panou ca să vezi convenția.
- **Valoarea CNAME:** doar `adresa.symbai.app`, fără `https://`, fără `/`. Punctul final (`adresa.symbai.app.`) doar dacă panoul îl cere.
- **TXT:** valoarea exactă, fără ghilimele în plus (unele panouri pun singure ghilimele).
- **Nu atinge** înregistrările de email (MX, SPF `v=spf1`, DKIM, DMARC) și nici pe ale altor subdomenii. Lucrezi doar pe `www` și `_cf-custom-hostname.www`.
- **Nu schimba serverele DNS (nameserverele) domeniului** ca să „repari” ceva: muți toată zona, inclusiv emailul. Dacă omul vrea totuși, întâi copiază toate înregistrările existente în noua zonă.
- **DNS-ul e la Cloudflare** (nameservere `*.ns.cloudflare.com`): CNAME-ul spre Symbai se pune cu **proxy oprit** („DNS only”, norul gri). Cu norul portocaliu, Symbai nu vede CNAME-ul și certificatul nu se emite.
- **Salvează / Publică zona.** Unele panouri (cPanel, Plesk, registrari românești) au un buton separat de „aplică modificările”.
- TTL mic (300–3600) dacă se poate; nu e obligatoriu.

## Verificarea corectă: pe FIECARE server DNS, nu doar pe Google

Verificarea din Symbai și serverele publice (1.1.1.1, 8.8.8.8) pot arăta „corect” din cache sau de la un singur server. Certificatul cere ca toate serverele domeniului să fie de acord. Rulează pe PC-ul omului (PowerShell sau cmd):

```
nslookup -type=NS firma.ro
```
→ lista serverelor DNS ale domeniului (ex. `ns1.registrar.ro`, `ns2.registrar.ro`). Apoi, pentru **fiecare** server din listă:

```
nslookup -type=CNAME www.firma.ro <server>
nslookup -type=TXT _cf-custom-hostname.www.firma.ro <server>
nslookup -type=SOA firma.ro <server>
```

Toate serverele trebuie să dea același CNAME (spre `.symbai.app`), același TXT și **același număr de serie (serial) în SOA**. Serial diferit sau răspuns diferit = serverele nu sunt sincronizate; asta se repară doar la firma care ține DNS-ul.

Verifică și **adresa fiecărui server**: `nslookup ns3.registrar.ro` → IP-ul la care duce numele lui. Compar-o cu adresa trecută pentru același server în panoul registrarului (lista „servere de nume” cu IP-uri). Dacă diferă, cine caută serverul după nume ajunge la o mașină veche, cu zona veche, chiar dacă în panou totul arată bine. Asta n-o poate repara omul din panoul domeniului: firma de DNS trebuie să schimbe adresa numelui serverului ei (sau să scoată zona de pe mașina veche). Spune-i omului exact fraza de trimis: „numele nsX.firma-dns.ro duce la <IP vechi>, iar zona bună e pe <IP nou>”.

Când instanța are verificarea pe servere, `verify_website_domain` întoarce în `dnsCheck.nameservers` răspunsul fiecărui server (adresă, ce dă, serial) și în `dnsCheck.nameserverMismatch` serverele greșite. Folosește-le direct, apoi confirmă cu `nslookup`.

Pentru domenii `.ro`, verifică și ce servere sunt trecute la registru (ROTLD), pentru că un server vechi rămas în listă poate servi o zonă veche:
```
nslookup -type=NS ro.
nslookup -type=NS firma.ro <unul din serverele de mai sus>
```
Serverele întoarse de registru sunt cele care contează; fiecare trebuie să răspundă corect.

## Diagnostic după simptom

- **„SSL: Validare DNS / pending_validation” de peste o oră, deși Symbai zice că DNS-ul e corect.** Aproape mereu un server DNS al domeniului dă încă zona veche. Rulează verificarea pe fiecare server (mai sus). Dacă unul trimite `www` spre un IP vechi sau are alt serial: omul cere firmei de domenii să șteargă zona veche de pe acel server sau să republice zona corectă cu un serial mai mare decât cel vechi (un serial mai mic nu înlocuiește automat o zonă cu serial mai mare). Dacă în panoul registrarului serverele au IP-uri bune, dar `nslookup <server>` dă alt IP, numele serverului duce la mașina veche (vezi „adresa fiecărui server”). Abia după ce toate serverele răspund la fel, rulează `verify_website_domain`.
- **CNAME „greșit”, cu adrese IP în loc de `.symbai.app`.** Un A/AAAA vechi pe `www`, un redirect pe `www`, sau proxy Cloudflare portocaliu. Șterge/oprește-le.
- **TXT lipsă, deși omul zice că l-a pus.** Numele e dublat (`_cf-custom-hostname.www.firma.ro.firma.ro`) sau pus pe domeniul simplu. Verifică cu `nslookup` exact numele.
- **Verificare „În așteptare” (nu doar SSL).** TXT-ul sau CNAME-ul nu se văd încă. Propagarea durează de la minute la câteva ore; dacă după 2 ore tot nu se vede nimic pe serverele domeniului, înregistrarea e greșită, nu „propagarea”.
- **Certificatul tot nu se emite, toate serverele sunt corecte.** Verifică `nslookup -type=CAA firma.ro`: dacă există înregistrări CAA, ele trebuie să permită autoritățile folosite de Cloudflare: `letsencrypt.org`, `pki.goog` și `ssl.com` (altfel șterge CAA-urile sau adaugă-le pe acestea).
- **HTTPS activ, dar pe domeniu apare altă pagină sau eroare 404.** Domeniul nu e publicat pe website: `assign_website_domain`. Dacă e publicat, verifică în `list_websites` că e website-ul bun.
- **`firma.ro` (fără www) duce tot la site-ul vechi.** Normal: CNAME se pune doar pe `www`. La registrar pune o redirecționare (forward 301) de la `firma.ro` spre `https://www.firma.ro`, sau un ALIAS/ANAME spre adresa Symbai dacă registrarul are așa ceva.

## Când e problema Symbai și când a registrarului

Nu spune „e de la Symbai” doar pentru că verificarea din Symbai arată „corect”. Înainte de un tichet:
1. ai rulat verificarea pe **fiecare** server DNS al domeniului și toate dau același CNAME, TXT și serial;
2. au trecut cel puțin 2 ore de la ultima modificare la registrar;
3. ai rulat `verify_website_domain` după ultima modificare și SSL-ul tot nu e activ.

Abia atunci deschide tichet ([trimite-ticket-suport](../trimite-ticket-suport/SKILL.md)) și pune în el rezultatul `nslookup` de pe fiecare server și ce arată Symbai la Verificare/SSL. Dacă un server dă alt răspuns, problema e la firma de domenii: spune-i omului exact ce să le ceară (ce server, ce dă acum, ce trebuie să dea).
