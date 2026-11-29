# Cursurile firmei în Academie — lecții, video și progres prin MCP

Cursurile interne ale echipei (lecții text și video, cu progresul fiecărui om) sunt în **Academia firmei**: în aplicație la **Academia mea → Cursurile firmei** (`/academie`), iar angajații le parcurg și pe **learn.symbai.app**, cu contul de la firmă. Până la 29.11.2026 erau în CRM → Materiale → Cursuri online; CRM-ul nu mai are cursuri. Cursurile, lecțiile și progresul făcute atunci au rămas neschimbate, acum în Academie. Fișierele din CRM → Materiale rămân în CRM: sunt altceva decât cursurile.

Același flux se aplică în Claude Code, Codex și ChatGPT. În **Symbai Staff** cursurile se deschid în continuare din ecranul de cursuri al aplicației; crearea și editarea se fac în aplicația web sau prin MCP.

## Cine ce poate

- **Orice angajat** parcurge cursurile publicate ale brandurilor lui și își vede progresul (fără arie de brand = om comun firmei, vede cursurile tuturor brandurilor).
- **Creează, editează, publică și șterge** cine are dreptul „Progres Academie echipă” sau „Gestionează personalul” (și administratorul firmei), pe brandurile lui. Schițele și arhiva le vede numai el.
- **Progresul echipei** îl vede cine deschide „Ce a învățat echipa” (aceleași drepturi, plus „Vezi personalul”): oamenii activi din aria lui care au acces la brandul cursului.
- Fiecare curs aparține unui **brand**. La firma cu mai multe branduri, cursul nou cere `brandId` (din `brands`, întors de `list_academy_courses`).

## Instrumente

Caută-le cu `cauta_tool` („cursurile firmei”, „fă un curs de instruire”, „cine a terminat cursul”) și citește schema live înainte de apel.

| Scop | Instrument și argumente |
| --- | --- |
| Caută cursuri | `list_academy_courses`: `search`, `status` (`all`, `draft`, `published`, `archived`), `offset`, `limit` (max. 30). Întoarce și `brands` celui care poate crea. |
| Cuprinsul și progresul | `get_academy_course`: `id`, `offset`, `limit`; opțional `employeeId` (un coleg din aria managerului). Continuarea cere `expectedRevision`. Cu `includeContent: true`, cursul întreg, pentru editare. |
| O lecție întreagă | `read_academy_course_lesson`: `id` lecție, `courseId`, `textOffset`, `textLimit` (max. 8000); continuarea cere `expectedRevision` al cursului. |
| Creează sau înlocuiește un curs întreg | `save_academy_course`: `brandId` (doar la curs nou, când sunt mai multe branduri) și `course` cu `id`, `expectedRevision` (0 = curs nou), `title`, `description`, `category`, `coverUrl`, `color`, `status`, `lessons`. Lecțiile omise dintr-un curs existent se șterg cu progresul lor. |
| Detalii / publicare / arhivare | `update_academy_course`: `id`, `expectedRevision`, `changes` numai cu ce se schimbă. |
| Adaugă o lecție | `add_academy_course_lesson`: `id` curs, `expectedRevision`, `lesson`; opțional `beforeLessonId`. |
| Modifică o lecție | `update_academy_course_lesson`: `id` lecție, `courseId`, `expectedRevision`, `changes`. |
| Reordonează | `reorder_academy_course_lessons`: `id` curs, `expectedRevision`, `lessonIds` cu TOATE lecțiile, fiecare o dată. |
| Șterge o lecție | `delete_academy_course_lesson`: `id` lecție, `courseId`, `expectedRevision`, `confirmDelete: true`. |
| Șterge un curs | `delete_academy_course`: `id`, `expectedRevision`, `confirmDelete: true`. Șterge și progresul oamenilor. |
| Progresul echipei | `list_academy_course_team_progress`: `id` curs, `offset`, `limit`; include și oamenii care n-au început. |

`revision` din curs e versiunea pentru toate scrierile și continuările; `revision` din lecție e altceva. Fiecare modificare reușită crește revizia cursului cu 1. La un rezultat incert, **recitește cursul** cu `get_academy_course` înainte să repeți: o scriere pe revizia veche e refuzată (conflict), nu dublată. Crearea repetată cu același `course.id` întoarce cursul existent (`replayed: true`).

## Creează și publică un curs

1. Caută înainte de creare, ca să nu dublezi un curs. Stabilește titlul, obiectivul și ordinea lecțiilor din cerere; întreabă doar ce lipsește cu adevărat.
2. Creează cursul `draft` cu `save_academy_course` (UUID nou, păstrat la retry, `expectedRevision: 0`), cu toate lecțiile sau `lessons: []`. Maximum 100 de lecții; culori `indigo`, `emerald`, `amber`, `rose`; coperta e un URL HTTPS sau șir gol.
3. O lecție are `id` UUID nou, `title`, `kind` (`text` sau `video`), `content`, `videoUrl`, `minutes` (1–600, estimare). Text: `content` nevid. Video: `videoUrl` nevid, cu explicații opționale în `content`.
4. Recitește cu `get_academy_course` și `read_academy_course_lesson`. Publică (`update_academy_course`, `status: "published"`) doar dacă publicarea face parte din cerere; un curs publicat are cel puțin o lecție.
5. Raportează ce ai făcut și ce lipsește; nu declara un video disponibil doar pentru că adresa a fost salvată.

## Video

- Lecția video folosește un fișier video direct (MP4/WebM) accesibil cursanților. O pagină YouTube, Vimeo sau Google Drive nu e fișier video. Instrumentele salvează adresa; nu încarcă fișierul. Nu inventa adrese și nu pune base64 în `videoUrl`.
- Schimbarea textului, a tipului sau a videoclipului cere reparcurgerea lecției; titlul, durata, ordinea și detaliile păstrează progresul.

## Implementatorii Symbai

Echipa de implementare Symbai poate pune cursuri direct în Academia firmei pe care o implementează (din hello.symbai.app → Academia mea → Cursuri la clienți), inclusiv o întâlnire Symbai Meet salvată ca un curs („Salvează ca și curs”). Cursul apare semnat de proprietarul firmei și e supus acordului acestuia pentru accesul tehnic al echipei Symbai. Lecțiile din întâlniri au un link video permanent, găzduit de Symbai; arhivarea sau ștergerea cursului îl scoate din Academie, iar linkul video se închide definitiv când echipa Symbai șterge cursul din „Cursuri la clienți”.

## Ștergere și progres

O cerere explicită de ștergere a cursului sau a lecției identificate autorizează instrumentul dedicat; recitește ID-ul și revizia și trimite `confirmDelete: true`. Dacă ținta e ambiguă, clarifică-o întâi. Pentru retragere reversibilă folosește `status: "archived"`.

Progresul se înregistrează din parcurgerea reală. Nu marca lecții ca vizionate și nu fabrica procente în numele oamenilor.
