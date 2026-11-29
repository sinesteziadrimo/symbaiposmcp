# Symbai pe roluri

Claude Code făcut pentru omul care lucrează în Symbai. Același Claude Code arată și răspunde altfel pentru patron, pentru omul de la marketing, pentru tehnician, pentru agentul de vânzări, pentru cel care ține Symbai la zi și pentru contabil.

## Cele șase moduri

| Mod | Pentru cine | Ce pune în față |
| --- | --- | --- |
| 📊 Manager | cine conduce firma | vânzările zilei, profitul lunii, ce e de aprobat, ce cere atenție, suportul, echipa |
| 📣 Marketing | cine face marketingul | ce e programat, recenzii fără răspuns, reclame și cât aduc, site-ul, emailurile |
| 🎫 Service | suport tehnic | tichetele tale și termenele lor, sarcini, proiecte, echipamentele clienților |
| 🤝 Vânzări | agentul de vânzări | oportunități pe etape, ce ai de făcut azi, întâlniri, oferte care așteaptă răspuns |
| 🧰 Operațional | cine ține Symbai la zi | configurarea firmei, ce le lipsește produselor, stoc și documente, sarcini, oameni |
| 🧾 Contabil | cine ține contabilitatea | rezultatul lunii, ce e de înregistrat și de legat cu banca, TVA, ultimele luni |

Fiecare mod are panoul lui, banda de deasupra casetei de scris, scurtăturile lui (un clic cere lui Claude lucrul respectiv sau începe cererea pentru tine), culoarea lui și felul lui de a răspunde: managerul primește cifra în câteva rânduri, contabilul primește conturi și sume exacte.

O parte a panoului apare doar dacă firma o are: un restaurant nu vede fluxuri de fabrică, o firmă de servicii nu vede vânzări la casă.

## Cum se alege modul

1. Singur, după rolul tău din Symbai (un „Tehnician” pornește în Service, un „Contabil” în Contabil).
2. Din Symbai Connect, la **Modele AI → Modul de lucru în Claude Code**.
3. Din conversație, cu `/rol manager` (sau `marketing`, `service`, `vanzari`, `operational`, `contabil`, `auto`).

## Comenzi

- `/panou` deschide panoul modului tău.
- `/rol` alege modul.
- `/tichet T-2026-0077` deschide un tichet din Service Desk în panou.

## În orice mod

- Sub fiecare citire din Symbai apare un card cu ce a adus: tichete, oportunități, oferte, sarcini, produse, stoc, reclame.
- Numărul unui tichet sau al unei oferte scris într-un răspuns devine link către pagina lui din Symbai.
- Click dreapta pe un astfel de număr îl deschide, îl arată în panou sau începe o întrebare despre el.

## Ce îi trebuie

O conexiune Symbai a firmei în Claude Code (o pune Symbai Connect). Pentru modul Contabil, conexiunea Symbai Accounting a firmei. Modul doar citește; orice schimbare o face Claude, la cererea ta, cu drepturile tale din Symbai.
