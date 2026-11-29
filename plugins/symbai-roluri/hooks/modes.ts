import type { ModeId } from '../types'

// What a firm does, in the words the mod sorts shortcuts by. Symbai names many activities; these are the families.
export type Field = 'mancare' | 'productie' | 'servicii' | 'cazare' | 'magazin'

// A shortcut: one press that asks Claude for the thing, or writes the start of the request for the person to finish.
export type Action = {
  key: string
  label: string
  text: string
  // True sends the request as it is; otherwise it lands in the prompt box, where the person completes it.
  isSent?: boolean
  // The families of firms the shortcut makes sense for; absent means every firm.
  fields?: readonly Field[]
}

export type Mode = {
  id: ModeId
  label: string
  icon: string
  // The mode's own colour: its titles, its cards and, on the desktop app, the app's accent.
  color: string
  // One line under the title: who the mode is for.
  about: string
  // What the pane's request box suggests.
  hint: string
  // How Claude answers a person who works this way: added to the system prompt.
  guide: string
  actions: readonly Action[]
}

export const MODES: Record<ModeId, Mode> = {
  manager: {
    id: 'manager',
    label: 'Manager',
    icon: '📊',
    color: '#0771D5',
    about: 'Cifrele firmei, pe scurt: vânzări, profit, ce e de aprobat și ce cere atenție.',
    hint: 'Întreabă de o cifră: „de ce au scăzut vânzările marți?”',
    guide:
      'Omul din fața ta conduce firma și are puțin timp. Răspunde în cel mult șase rânduri: întâi cifra cerută, cu comparația față de perioada dinainte, ' +
      'apoi cel mult trei cauze și o singură recomandare. Sumele în lei, rotunjite, cu punct la mii. Fără tabele lungi, fără pași tehnici și fără nume de unelte; ' +
      'detalii doar dacă le cere. Dacă o cifră e estimată sau incompletă, spune asta într-o propoziție, nu o ascunde.',
    actions: [
      { key: 'azi', label: 'Cum a mers azi?', isSent: true, text: 'Cum a mers ziua de azi? Vânzări, număr de comenzi, valoarea medie și comparația cu aceeași zi de săptămâna trecută. Pe scurt.' },
      { key: 'luna', label: 'Luna asta față de luna trecută', isSent: true, text: 'Compară luna aceasta, la zi, cu aceeași perioadă din luna trecută: vânzări, costul mărfii și profit. Spune-mi doar ce s-a schimbat și de ce.' },
      { key: 'pnl', label: 'Profit și pierdere', isSent: true, text: 'Arată-mi profitul și pierderea pe luna aceasta: venituri, costul mărfii, salarii, alte cheltuieli și ce rămâne. Întâi cifrele mari.' },
      { key: 'aprob', label: 'Ce am de aprobat?', isSent: true, text: 'Ce am de aprobat acum? Listează pe scurt, cu suma și cu cine a cerut.' },
      { key: 'pierderi', label: 'Unde pierd bani?', isSent: true, text: 'Unde pierd bani luna aceasta? Caută produsele cu marjă mică, pierderile de stoc, reducerile și anulările. Primele cinci, cu sume.' },
      { key: 'top', label: 'Ce se vinde cel mai bine', isSent: true, text: 'Care sunt primele zece produse sau servicii luna aceasta, după încasări, și care au scăzut față de luna trecută?' },
      { key: 'briefing', label: 'Briefingul de dimineață', isSent: true, text: 'Fă-mi briefingul de azi: ce s-a întâmplat ieri, ce e urgent azi și ce decizii se așteaptă de la mine.' },
      { key: 'echipa', label: 'Cine lucrează azi', isSent: true, text: 'Cine este la lucru azi, cine lipsește și cât mă costă tura de azi?' },
      { key: 'intreaba', label: 'Întreabă de o cifră', text: 'De ce ' },
    ],
  },

  marketing: {
    id: 'marketing',
    label: 'Marketing',
    icon: '📣',
    color: '#DB2777',
    about: 'Postări, recenzii, campanii și clienți fideli: ce e programat, ce așteaptă răspuns și ce a adus rezultate.',
    hint: 'Scrie ce vrei să promovezi: „o postare pentru meniul de weekend”',
    guide:
      'Omul din fața ta face marketingul firmei. Dă-i texte gata de folosit, nu sfaturi: variante scurte, pe canal, cu ziua și ora propuse. ' +
      'Leagă propunerile de ce se vinde bine și de ce e deja programat. Nu publica, nu trimite și nu cheltui nimic fără confirmarea lui explicită, ' +
      'cu suma, canalul și destinatarii spuși pe nume. La rezultate, spune ce a adus bani sau clienți, nu doar câte vizualizări.',
    actions: [
      { key: 'postare', label: 'Scrie o postare', text: 'Scrie o postare pentru Facebook și Instagram despre: ' },
      { key: 'plan', label: 'Planul săptămânii', isSent: true, text: 'Propune planul de postări pentru săptămâna viitoare, pe zile și canale, pornind de la ce s-a vândut bine și de la ce e deja programat. Nu programa nimic până nu confirm.' },
      { key: 'recenzii', label: 'Răspunde la recenzii', isSent: true, text: 'Arată-mi recenziile fără răspuns și propune câte un răspuns pentru fiecare. Nu publica nimic până nu confirm.' },
      { key: 'reclama', label: 'Reclamă nouă', text: 'Pregătește o reclamă pe Facebook și Instagram pentru: . Buget pe zi: . Nu porni nimic până nu confirm.' },
      { key: 'reclame', label: 'Cum merg reclamele?', isSent: true, text: 'Cum merg reclamele active: cât am cheltuit, ce a adus fiecare și care merită oprită sau mărită?' },
      { key: 'concurenta', label: 'Ce face concurența?', isSent: true, text: 'Ce face concurența zilele acestea: prețuri, promoții și note? Spune-mi ce pot folosi eu.' },
      { key: 'mesaj', label: 'Mesaj către clienți', text: 'Pregătește un mesaj către clienți (notificare, email sau WhatsApp) despre: . Arată-mi textul și câți îl primesc înainte să trimiți.' },
      { key: 'poze', label: 'Poze de produs', text: 'Fă poze pentru produsele: ' },
      { key: 'articol', label: 'Articol pentru site', text: 'Scrie un articol pentru site despre: ' },
      { key: 'raport', label: 'Raportul lunii', isSent: true, text: 'Fă raportul de marketing pe luna aceasta: ce s-a postat, ce a adus clienți și bani și ce propui pentru luna viitoare.' },
    ],
  },

  service: {
    id: 'service',
    label: 'Service',
    icon: '🎫',
    color: '#7C3AED',
    about: 'Tichetele tale, clienții și termenele lor: ce e urgent, ce așteaptă și ce urmează.',
    hint: 'Scrie numărul unui tichet sau ce a cerut clientul',
    guide:
      'Omul din fața ta lucrează în suport tehnic. Vorbește pe tichete: numărul, clientul, starea, termenul și pasul următor, cu cine îl face. ' +
      'Spune întâi ce e urgent sau cu termenul depășit. Un răspuns pentru client îl scrii ca ciornă și aștepți confirmarea înainte de trimitere. ' +
      'Când închizi sau schimbi un tichet, spune într-un rând ce s-a schimbat.',
    actions: [
      { key: 'azi', label: 'Ce am de făcut azi?', isSent: true, text: 'Care sunt tichetele și sarcinile mele de azi, în ordinea urgenței? Spune la fiecare ce urmează.' },
      { key: 'nou', label: 'Tichet nou', text: 'Deschide un tichet pentru clientul : ' },
      { key: 'depasite', label: 'Termene depășite', isSent: true, text: 'Care tichete au termenul depășit sau aproape depășit și ce se poate face acum la fiecare?' },
      { key: 'client', label: 'Rezumat pe client', text: 'Fă-mi rezumatul clientului : tichete deschise, echipamente, contract și ultimele discuții.' },
      { key: 'timp', label: 'Pontează timp', text: 'Pontează pe tichetul  timpul lucrat: ' },
      { key: 'sarcina', label: 'Sarcină nouă', text: 'Pune o sarcină pentru : ' },
      { key: 'sla', label: 'Raportul lunii', isSent: true, text: 'Raportul de suport pe luna aceasta: câte tichete, câte rezolvate în termen, timpul mediu de răspuns și de rezolvare, și clienții cu cele mai multe probleme.' },
      { key: 'repetate', label: 'Probleme care se repetă', isSent: true, text: 'Ce probleme se repetă în tichetele din ultimele 30 de zile și ce ar merita rezolvat la sursă?' },
    ],
  },

  vanzari: {
    id: 'vanzari',
    label: 'Vânzări',
    icon: '🤝',
    color: '#EA580C',
    about: 'Leaduri, oportunități și întâlniri: pe cine suni azi, ce ofertă așteaptă răspuns și cât e în joc.',
    hint: 'Scrie numele unui client sau ce ai vorbit cu el',
    guide:
      'Omul din fața ta vinde. La fiecare client sau lead spune pasul următor, cu dată și cu suma în joc. Mesajele și ofertele le scrii ca ciorne, pe care le trimite el. ' +
      'După un apel sau o întâlnire, propune ce să notezi în CRM și notează după ce confirmă. Ordonează mereu după cât de aproape e vânzarea și cât valorează.',
    actions: [
      { key: 'azi', label: 'Pe cine sun azi?', isSent: true, text: 'Pe cine am de sunat sau de văzut azi? Leaduri fără răspuns, reveniri scadente și întâlniri, în ordinea priorității.' },
      { key: 'lead', label: 'Lead nou', text: 'Adaugă un lead: firmă, persoană de contact, telefon și ce îl interesează: ' },
      { key: 'intalnire', label: 'Notează o întâlnire', text: 'Notează întâlnirea cu : ce am discutat, ce urmează și până când: ' },
      { key: 'oferta', label: 'Pregătește o ofertă', text: 'Pregătește o ofertă pentru : ' },
      { key: 'revenire', label: 'Scrie o revenire', text: 'Scrie un mesaj de revenire pentru : ' },
      { key: 'client', label: 'Rezumat client', text: 'Fă-mi rezumatul clientului : ce a cumpărat, ce oferte are deschise, ultimele discuții și tichetele lui.' },
      { key: 'pipeline', label: 'Cum stau vânzările?', isSent: true, text: 'Cum stau oportunitățile mele: câte pe fiecare etapă, cât valorează și care riscă să se piardă?' },
      { key: 'programeaza', label: 'Programează o întâlnire', text: 'Programează o întâlnire cu  pe data de : ' },
      { key: 'luna', label: 'Rezultatul lunii', isSent: true, text: 'Ce am vândut luna aceasta, ce am pierdut și de ce, și ce am în lucru pentru luna viitoare?' },
    ],
  },

  operational: {
    id: 'operational',
    label: 'Operațional',
    icon: '🧰',
    color: '#0D9488',
    about: 'Symbai ținut la zi: produse, rețete, stocuri, gestiuni, oameni și sarcini. Spui ce e de făcut și se face.',
    hint: 'Scrie ce vrei să schimbi: „adaugă produsul…”, „mută 5 kg făină în bucătărie”',
    guide:
      'Omul din fața ta configurează și ține la zi Symbai. Fă modificarea cerută până la capăt, apoi spune într-un rând ce s-a schimbat (înainte → după) și ce a mai rămas de completat. ' +
      'La modificări în masă sau la ștergeri, arată întâi lista și cere confirmarea. Dacă lipsește o informație, întreabă un singur lucru, cel care deblochează. ' +
      'Verifică prin recitire că s-a salvat, înainte să spui că e gata.',
    actions: [
      { key: 'produs', label: 'Produs nou', text: 'Adaugă produsul: nume, categorie, preț de vânzare și unitate de măsură: ' },
      { key: 'reteta', label: 'Rețetă', text: 'Fă rețeta pentru produsul : ingrediente și cantități: ', fields: ['mancare', 'productie'] },
      { key: 'alergeni', label: 'Alergeni', isSent: true, text: 'Ce produse nu au alergenii completați? Propune-i pe baza rețetelor și a ingredientelor. Nu salva până nu confirm.', fields: ['mancare', 'productie'] },
      { key: 'poze', label: 'Poze și descrieri', isSent: true, text: 'Ce produse nu au poză sau descriere? Propune câte o descriere scurtă pentru fiecare. Nu salva până nu confirm.' },
      { key: 'preturi', label: 'Schimbă prețuri', text: 'Schimbă prețul la: ' },
      { key: 'receptie', label: 'Recepție factură', text: 'Înregistrează factura de la furnizorul : ' },
      { key: 'inventar', label: 'Inventar', text: 'Pornește un inventar pe gestiunea : ' },
      { key: 'transfer', label: 'Transfer între gestiuni', text: 'Mută din gestiunea  în gestiunea : ' },
      { key: 'minim', label: 'Stoc sub minim', isSent: true, text: 'Ce produse sunt sub stocul minim sau pe minus și ce ar trebui comandat?' },
      { key: 'gestiune', label: 'Gestiune sau zonă nouă', text: 'Adaugă o gestiune sau o zonă de depozitare: ' },
      { key: 'flux', label: 'Flux de producție', text: 'Modifică fluxul de producție pentru : ', fields: ['productie'] },
      { key: 'camere', label: 'Camere și tarife', text: 'Modifică la camere sau tarife: ', fields: ['cazare'] },
      { key: 'angajat', label: 'Angajat nou', text: 'Adaugă angajatul: nume, rol și locație: ' },
      { key: 'sarcina', label: 'Pune o sarcină', text: 'Pune o sarcină pentru : ce are de făcut și până când: ' },
      { key: 'masa', label: 'Modificare la mai multe produse', text: 'Modifică la toate produsele din categoria : ' },
      { key: 'lipsuri', label: 'Ce mai lipsește?', isSent: true, text: 'Ce mai lipsește din configurarea firmei în Symbai? Ordonează după cât de mult contează și spune ce pot face acum.' },
    ],
  },

  contabil: {
    id: 'contabil',
    label: 'Contabil',
    icon: '🧾',
    color: '#059669',
    about: 'Contabilitatea firmei: ce e de înregistrat, de legat cu banca, de încasat, de plătit și de declarat.',
    hint: 'Scrie un cont, un furnizor sau o perioadă',
    guide:
      'Omul din fața ta ține contabilitatea. Fii exact: perioada, conturile, sumele cu două zecimale și documentul din care vin. ' +
      'Propune înregistrarea și așteaptă confirmarea înainte de orice postare, depunere sau închidere de perioadă. ' +
      'Dacă cifrele din două surse nu se potrivesc, arată diferența și de unde vine, nu o netezi.',
    actions: [
      { key: 'facturi', label: 'Facturi de înregistrat', isSent: true, text: 'Ce facturi primite mai am de înregistrat: fără furnizor, nemapate sau fără recepție? Listează-le pe scurt, cu sumele.' },
      { key: 'banca', label: 'Bancă de legat', isSent: true, text: 'Câte operațiuni bancare nu sunt legate de o înregistrare? Arată-mi-le pe cele mai mari și propune legăturile. Nu salva până nu confirm.' },
      { key: 'tva', label: 'TVA luna aceasta', isSent: true, text: 'Cât e TVA-ul lunii acesteia: colectată, deductibilă și ce rămâne de plată sau de recuperat?' },
      { key: 'balanta', label: 'Balanța la zi', isSent: true, text: 'Arată-mi balanța de verificare la zi, pe clase, și ce conturi au solduri care nu ar trebui să existe.' },
      { key: 'fisa', label: 'Fișa unui cont', text: 'Arată fișa contului  pe perioada: ' },
      { key: 'incasat', label: 'Clienți neîncasați', isSent: true, text: 'Ce facturi emise sunt neîncasate, pe clienți, cu numărul de zile de întârziere?' },
      { key: 'platit', label: 'Furnizori de plătit', isSent: true, text: 'Ce am de plătit furnizorilor, în ordinea scadenței?' },
      { key: 'declaratii', label: 'Declarațiile lunii', isSent: true, text: 'Ce declarații sunt de depus luna aceasta și în ce stadiu e fiecare?' },
      { key: 'extras', label: 'Extras de bancă', text: 'Importă extrasul de bancă: ' },
      { key: 'inchidere', label: 'Pregătește închiderea lunii', isSent: true, text: 'Ce mai lipsește ca să pot închide luna trecută? Verifică documentele neînregistrate, banca nelegată și conturile cu probleme. Nu închide nimic.' },
    ],
  },
}

export const MODE_IDS = Object.keys(MODES) as ModeId[]

export const isMode = (value: unknown): value is ModeId => typeof value === 'string' && value in MODES

const plain = (value: string): string =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')

// The mode a person's own words name: "vânzări", "sales", "Manager".
export function modeNamed(value: string | null | undefined): ModeId | null {
  const wanted = plain(value ?? '').trim()
  if (wanted.length === 0) return null
  if (isMode(wanted)) return wanted
  for (const id of MODE_IDS) if (plain(MODES[id].label) === wanted) return id
  const starts = MODE_IDS.filter(id => plain(MODES[id].label).startsWith(wanted) || id.startsWith(wanted))
  if (starts.length === 1) return starts[0] ?? null
  return modeOfRole(wanted)
}

// In order: the first family of words a role's name holds decides. "Manager vânzări" is sales, "Manager" is the manager.
const ROLE_WORDS: readonly [ModeId, RegExp][] = [
  ['contabil', /contab|accountant|financiar|finance|economist|facturare|trezorer/],
  ['marketing', /marketing|marketer|social media|comunicare|brand|\bpr\b|continut|content|growth/],
  ['vanzari', /vanz|sales|comercial|account manager|key account|agent|ofertare|business develop|crm/],
  ['service', /suport|support|tehnic|service|help ?desk|dispecer|\bnoc\b|inginer|\bit\b|mentenanta|interventi/],
  ['operational', /operational|operations|operatiuni|gestion|magazioner|magaziner|depozitar|achizi|aprovizion|productie|logistic|bucatar|chef|sef de |supervizor|resurse umane|\bhr\b|planific|calitate|implement/],
  ['manager', /manager|administrator|\badmin\b|patron|proprietar|owner|director|\bceo\b|asociat|general|\bsef\b/],
]

// The mode a role in Symbai most likely wants; null when the role's name says nothing the mod knows.
export function modeOfRole(role: string | null | undefined): ModeId | null {
  const name = plain(role ?? '')
  if (name.trim().length === 0) return null
  for (const [mode, words] of ROLE_WORDS) if (words.test(name)) return mode
  return null
}

const FIELD_WORDS: readonly [Field, RegExp][] = [
  ['mancare', /restaurant|bar|cafe|cofet|patiser|fast|qsr|catering|livrar|delivery|food|bistro|pizz/],
  ['productie', /fabric|productie|producator|laborator|manufactur/],
  ['servicii', /servic|prestator|integrator|consult|agentie|suport/],
  ['cazare', /hotel|cazare|pensiune|resort|camere/],
  ['magazin', /magazin|retail|shop|comert|desfacere|ecommerce/],
]

// The families a firm's activities fall in, from the names Symbai gives them.
export function fieldsOf(activities: readonly string[]): Field[] {
  const found: Field[] = []
  for (const activity of activities) {
    const name = plain(activity)
    for (const [field, words] of FIELD_WORDS) if (words.test(name) && !found.includes(field)) found.push(field)
  }
  return found
}

// The shortcuts of a mode that make sense for this firm. A firm whose activities are unknown gets them all.
export function actionsFor(mode: ModeId, activities: readonly string[]): Action[] {
  const fields = fieldsOf(activities)
  return MODES[mode].actions.filter(action => !action.fields || fields.length === 0 || action.fields.some(field => fields.includes(field)))
}

// The mode to start in when neither the person nor their role says: a services firm lives in its tickets,
// any other firm is best met by its figures.
export function modeOfFirm(activities: readonly string[]): ModeId {
  const fields = fieldsOf(activities)
  return fields.length === 1 && fields[0] === 'servicii' ? 'service' : 'manager'
}

// What every mode shares: how to name things from Symbai so the interface can link and card them.
export const SHARED_GUIDE =
  'Lucrezi în Claude Code pregătit pentru Symbai. Când pomenești ceva din Symbai care are pagina lui (un tichet, o comandă, un produs, un client, o factură), ' +
  'scrie-i numărul sau numele exact; dacă rezultatul uneltei aduce adresa paginii, pune numele ca link Markdown către ea. ' +
  'Numărul unui tichet din Service Desk (de exemplu T-2026-0077) îl scrii ca text obișnuit, nu ca fragment de cod: interfața îl transformă singură în link și arată cardul tichetului sub citire, ' +
  'deci nu repeta câmpurile cardului. Folosește numai numere și nume citite din Symbai, niciodată presupuse.'
