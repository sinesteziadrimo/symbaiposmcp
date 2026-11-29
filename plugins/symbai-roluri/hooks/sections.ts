import type { EngineInterface as Api } from 'claude-code'

import { DAY, Refusal, change, chip, count, counted, dayWord, errorOf, isoDay, lei, list, monthStart, num, oneLine, percent, span, spark, str, symbaiCall, symbaiRead, text, whole } from './base'
import type { Field } from './modes'
import { APPROVAL_TYPES, campaignRows, dealRows, emailRows, followUpRows, meetingRows, pageAt, postRows, projectRows, quoteRows, requestRows, stockRows, taskRows, ticketRow } from './rows'
import type { Where } from './rows'
import { VIEWS, remember, rememberPages, ticketsOf } from './tickets'
import type { Bar, Check, Counter, ModeId, Row, Section, Tile, Tone } from '../types'

// One load of a mode's pane: where it reads, for whom, and the answers already in hand.
export type Ctx = Where & {
  // The accounting connection, for the modes that read the books.
  books: string | null
  personId: number | null
  fields: readonly Field[]
  // The service queue's tab.
  view: string
  // The reads of this load, so two parts that need the same answer ask once.
  memo: Map<string, Promise<Record<string, any>>>
}

const brandOf = (ctx: Ctx): { brandId?: number } => (ctx.brandId ? { brandId: ctx.brandId } : {})

const isFood = (ctx: Ctx): boolean => ctx.fields.length === 0 || ctx.fields.includes('mancare') || ctx.fields.includes('productie')

async function reading($: Api, ctx: Ctx, tool: string, args: Record<string, unknown>): Promise<Record<string, any>> {
  const key = `${tool}:${JSON.stringify(args)}`
  let running = ctx.memo.get(key)
  if (!running) {
    running = symbaiRead($, ctx.server, tool, args)
    ctx.memo.set(key, running)
  }
  return running
}

// The same read where a refusal only means "nothing to show here": null instead of a throw.
async function maybe($: Api, ctx: Ctx, tool: string, args: Record<string, unknown>): Promise<Record<string, any> | null> {
  try {
    return await reading($, ctx, tool, args)
  } catch {
    return null
  }
}

async function books($: Api, ctx: Ctx, tool: string, args: Record<string, unknown>): Promise<Record<string, any>> {
  if (!ctx.books) throw new Refusal('Nicio conexiune de contabilitate.', true)
  return symbaiCall($, ctx.books, tool, args)
}

async function maybeBooks($: Api, ctx: Ctx, tool: string, args: Record<string, unknown>): Promise<Record<string, any> | null> {
  try {
    return await books($, ctx, tool, args)
  } catch {
    return null
  }
}

// A part the firm does not have is left out; one that failed for another reason says so in a line.
async function part(id: string, title: string, work: Promise<Section | null>): Promise<Section | null> {
  try {
    return await work
  } catch (cause) {
    if (cause instanceof Refusal && cause.isAbsent) return null
    return { id, title, note: `Nu am putut citi: ${oneLine(errorOf(cause), 160)}` }
  }
}

const light = (word: unknown): Tone | undefined => (word === 'rosu' ? 'bad' : word === 'galben' ? 'warn' : word === 'verde' ? 'good' : undefined)

const iso = (at: number): string => new Date(at).toISOString()

// ═══ Manager ═════════════════════════════════════════════════════════

async function managerToday($: Api, ctx: Ctx): Promise<Section | null> {
  const [day, week] = await Promise.all([
    reading($, ctx, 'raport_vanzari', { perioada: 'azi', ...brandOf(ctx) }),
    maybe($, ctx, 'vanzari_in_timp', { perioada: 'ultimele_7_zile', grupare: 'zi', ...brandOf(ctx) }),
  ])
  const total = day.total ?? {}
  const sales = num(total.venituri) ?? 0
  const receipts = count(total.bonuri)
  const series = list(week?.puncte).map(point => num(point.venituri) ?? 0)
  const weekSum = series.reduce((sum, value) => sum + value, 0)
  // A firm that does not sell through the till has nothing to read here.
  if (sales === 0 && receipts === 0 && weekSum === 0) return null

  const compare = day.comparatie ?? {}
  const moved = compare.comparabila === true ? change(sales, num(compare.venituriAnterior)) : null
  const tiles: Tile[] = [
    {
      key: 'vanzari',
      label: 'Vânzări azi',
      value: lei(sales),
      note: moved ? `${moved.text} față de ziua dinainte` : day.interval?.inCurs === true ? 'ziua e în curs' : undefined,
      tone: moved?.tone,
      ask: 'Cum a mers ziua de azi? Vânzări, număr de comenzi, valoarea medie și comparația cu aceeași zi de săptămâna trecută. Pe scurt.',
    },
    { key: 'comenzi', label: 'Comenzi', value: whole(receipts), note: receipts > 0 ? `în medie ${lei(num(total.bonMediu))}` : undefined },
  ]
  if (series.length > 1) tiles.push({ key: 'saptamana', label: 'Ultimele 7 zile', value: lei(weekSum), trend: spark(series), ask: 'Cum au mers ultimele 7 zile, zi cu zi, și care zi a ieșit din tipar?' })

  return { id: 'azi', title: 'Azi', tiles, counters: [{ key: 'vanzari', text: `${lei(sales)} azi` }] }
}

async function managerMonth($: Api, ctx: Ctx): Promise<Section | null> {
  const pnl = await reading($, ctx, 'get_pnl', { perioada: 'luna_aceasta', ...brandOf(ctx) })
  const revenue = num(pnl.venituriNete) ?? 0
  const goods = num(pnl.cogs) ?? 0
  const staff = num(pnl.costPersonal) ?? 0
  const other = num(pnl.opex) ?? 0
  const profit = num(pnl.profitNet) ?? 0
  if (revenue === 0 && goods === 0 && staff === 0 && other === 0) return null
  const lights = pnl.semafor ?? {}
  const tiles: Tile[] = [
    { key: 'venituri', label: 'Venituri', value: lei(revenue), ask: 'De unde vin veniturile lunii acesteia: pe canale, pe categorii și față de luna trecută?' },
    { key: 'marfa', label: 'Costul mărfii', value: lei(goods), note: revenue > 0 ? `${percent(num(pnl.foodCostPct))} din venituri` : undefined, tone: light(lights.foodCost), ask: 'De ce e costul mărfii cât e luna aceasta și ce produse îl trag în sus?' },
    { key: 'personal', label: 'Personal', value: lei(staff), note: revenue > 0 ? `${percent(num(pnl.laborCostPct))} din venituri` : undefined, tone: light(lights.personal), ask: 'Cât mă costă personalul luna aceasta și cum se compară cu vânzările?' },
  ]
  if (other !== 0) tiles.push({ key: 'alte', label: 'Alte cheltuieli', value: lei(other) })
  tiles.push({ key: 'profit', label: 'Profit', value: lei(profit), note: revenue > 0 ? `marjă ${percent(num(pnl.marjaNetaPct))}` : undefined, tone: profit < 0 ? 'bad' : (light(lights.marjaNeta) ?? 'good'), ask: 'Explică-mi profitul lunii acesteia: ce l-a făcut și ce l-a mâncat, în trei rânduri.' })

  return {
    id: 'luna',
    title: 'Luna aceasta',
    tiles,
    note: pnl.status === 'partial' ? 'Raport parțial: unele costuri nu sunt încă înregistrate.' : undefined,
    link: pageAt(ctx, '/reports/pnl'),
    linkLabel: 'Raportul de profit și pierdere ↗',
    counters: [{ key: 'profit', text: `profit ${lei(profit)} luna aceasta`, tone: profit < 0 ? 'bad' : undefined }],
  }
}

async function managerApprovals($: Api, ctx: Ctx): Promise<Section | null> {
  const [requests, leave, desk] = await Promise.all([
    maybe($, ctx, 'list_operation_requests', { status: 'pending', types: [...APPROVAL_TYPES], limit: 20, ...brandOf(ctx) }),
    maybe($, ctx, 'list_leave_requests', { status: 'pending', ...brandOf(ctx) }),
    maybe($, ctx, 'get_service_desk_overview', brandOf(ctx)),
  ])
  if (!requests && !leave && !desk) return null
  const shown = requests ? requestRows(requests, ctx).slice(0, 6) : []
  const waiting = Math.max(count(requests?.total), shown.length)
  const rows: Row[] = [...shown]
  const leaves = list(leave?.cereri).length
  if (leaves > 0) {
    rows.push({ key: 'concedii', lead: 'Concedii', title: `${counted(leaves, 'cerere așteaptă', 'cereri așteaptă')} răspuns`, ask: 'Arată-mi cererile de concediu care așteaptă aprobare și cine acoperă turele. Nu aproba nimic până nu confirm.' })
  }
  const tickets = count(desk?.queues?.approval)
  if (tickets > 0) {
    rows.push({ key: 'tichete', lead: 'Service Desk', title: `${counted(tickets, 'tichet așteaptă', 'tichete așteaptă')} aprobarea ta`, link: str(desk?.link), ask: 'Ce tichete din Service Desk așteaptă aprobarea mea și ce recomanzi la fiecare?' })
  }
  const total = waiting + leaves + tickets

  return {
    id: 'aprobari',
    title: 'De aprobat',
    rows,
    more: Math.max(0, waiting - shown.length),
    empty: 'Nimic de aprobat acum.',
    counters: total > 0 ? [{ key: 'aprobari', text: `${total} de aprobat`, tone: 'warn' }] : [],
  }
}

async function managerAttention($: Api, ctx: Ctx): Promise<Section | null> {
  const [stock, negative, day, tasks, desk] = await Promise.all([
    maybe($, ctx, 'get_inventory_dashboard', brandOf(ctx)),
    maybe($, ctx, 'list_negative_stock', brandOf(ctx)),
    maybe($, ctx, 'get_end_of_day_report', brandOf(ctx)),
    maybe($, ctx, 'get_task_dashboard', { ...brandOf(ctx), date: isoDay(ctx.now) }),
    maybe($, ctx, 'get_service_desk_overview', brandOf(ctx)),
  ])
  if (!stock && !negative && !day && !tasks && !desk) return null
  const rows: Row[] = []
  const major = count(desk?.queues?.major)
  if (major > 0) rows.push({ key: 'major', title: counted(major, 'incident major deschis', 'incidente majore deschise'), chips: [chip('Urgent', 'bad')], link: str(desk?.link), ask: 'Ce incidente majore sunt deschise, cine lucrează la ele și ce au nevoie de la mine?' })
  const breached = count(desk?.queues?.breached)
  if (breached > 0) rows.push({ key: 'depasite', title: `${counted(breached, 'tichet', 'tichete')} cu termenul depășit`, chips: [chip('Suport', 'bad')], link: str(desk?.link), ask: 'Care tichete au termenul depășit, la ce clienți și ce se poate face acum?' })
  const minus = count(negative?.counts?.negativeAtEnd)
  if (minus > 0) rows.push({ key: 'minus', title: `${counted(minus, 'produs', 'produse')} pe minus în stoc`, chips: [chip('Stoc', 'bad')], link: str(negative?.pageUrl), ask: 'Ce produse sunt pe minus în stoc și de ce: recepție lipsă, rețetă greșită sau inventar?' })
  const summary = stock?.result?.summary ?? {}
  const critical = count(summary.criticalCount)
  const low = count(summary.lowCount)
  if (critical + low > 0) rows.push({ key: 'minim', title: `${counted(critical + low, 'produs', 'produse')} sub stocul minim`, chips: [chip('Stoc', critical > 0 ? 'bad' : 'warn')], ask: 'Ce produse sunt sub stocul minim și ce ar trebui comandat azi?' })
  const open = count(day?.noteDeschise?.numar)
  if (open > 0) rows.push({ key: 'note', title: `${counted(open, 'notă deschisă', 'note deschise')}, ${lei(num(day?.noteDeschise?.deIncasat))} de încasat`, chips: [chip('Casă', 'warn')], ask: 'Ce note sunt deschise acum, de când și la cine?' })
  const fiscal = count(day?.audit?.bonuriFiscaleCuProbleme)
  if (fiscal > 0) rows.push({ key: 'fiscal', title: `${counted(fiscal, 'bon fiscal', 'bonuri fiscale')} cu probleme`, chips: [chip('Fiscal', 'bad')], ask: 'Ce bonuri fiscale au probleme azi și ce trebuie făcut cu fiecare?' })
  const late = count(tasks?.totaluri?.overdue)
  if (late > 0) rows.push({ key: 'sarcini', title: `${counted(late, 'sarcină întârziată', 'sarcini întârziate')}`, chips: [chip('Echipă', 'warn')], link: pageAt(ctx, '/my-tasks'), ask: 'Ce sarcini sunt întârziate, ale cui sunt și care contează cel mai mult?' })

  return {
    id: 'atentie',
    title: 'Cere atenție',
    rows,
    empty: 'Nimic urgent acum.',
    counters: rows.length > 0 ? [{ key: 'atentie', text: `${counted(rows.length, 'lucru', 'lucruri')} de văzut`, tone: 'warn' }] : [],
  }
}

// How support is doing, in four figures: the manager's and the technician's view of the same numbers.
async function supportQuality($: Api, ctx: Ctx): Promise<Section | null> {
  const desk = await reading($, ctx, 'get_service_desk_overview', brandOf(ctx))
  const metrics = desk.metrics ?? {}
  if (count(metrics.total) === 0) return null
  const onTime = num(metrics.resolutionSlaPercent)
  const happy = num(metrics.satisfactionAvg)
  const tiles: Tile[] = [
    { key: 'deschise', label: 'Tichete deschise', value: whole(count(desk.queues?.open)), note: count(desk.queues?.breached) > 0 ? `${count(desk.queues?.breached)} cu termenul depășit` : 'toate în termen', tone: count(desk.queues?.breached) > 0 ? 'bad' : 'good' },
    { key: 'termen', label: 'Rezolvate în termen', value: percent(onTime), tone: onTime === null ? undefined : onTime >= 90 ? 'good' : onTime >= 70 ? 'warn' : 'bad', ask: 'De ce nu sunt rezolvate în termen toate tichetele: pe echipe, pe clienți și pe tipuri de probleme?' },
    { key: 'raspuns', label: 'Primul răspuns', value: span(num(metrics.avgFirstResponseMinutes)), note: `rezolvare în ${span(num(metrics.avgResolutionMinutes))}` },
  ]
  if (happy !== null && count(metrics.satisfactionCount) > 0) {
    tiles.push({ key: 'multumire', label: 'Mulțumirea clienților', value: `${String(Math.round(happy * 10) / 10).replace('.', ',')} din 5`, note: counted(count(metrics.satisfactionCount), 'răspuns', 'răspunsuri'), tone: happy >= 4.3 ? 'good' : happy >= 3.5 ? 'warn' : 'bad' })
  }

  return { id: 'suport', title: `Suport, ultimele ${count(desk.lastDays) || 30} zile`, tiles, link: str(desk.link), linkLabel: 'Service Desk în Symbai ↗' }
}

async function managerTop($: Api, ctx: Ctx): Promise<Section | null> {
  const top = await reading($, ctx, 'top_produse', { perioada: 'luna_aceasta', limita: 5, ...brandOf(ctx) })
  const bars: Bar[] = list(top.produse).map((product, index) => {
    const name = str(product.produs) ?? 'Produs'
    const sales = num(product.venituri) ?? 0
    return { key: `top-${index}`, label: name, value: sales, text: [lei(sales), str(product.pondereVenituri)].filter(Boolean).join(' · '), ask: `Cum merge „${name}” luna aceasta: cantitate, încasări, marjă și față de luna trecută?` }
  })
  return bars.length > 0 ? { id: 'top', title: 'Ce se vinde cel mai bine luna aceasta', bars } : null
}

async function teamToday($: Api, ctx: Ctx): Promise<Section | null> {
  if (!ctx.brandId) return null
  const staff = await reading($, ctx, 'get_staff_overview', { brandId: ctx.brandId, collection: 'selfServiceAttendanceDetails', includeDetails: true, limit: 50 })
  const present = list(staff.selfServiceAttendanceDetails).filter(row => row.endTime === null || row.endTime === undefined || row.status === 'active')
  const active = count(staff.activeEmployees)
  if (active === 0) return null
  const names = present.map(row => str(row.employeeName)).filter((name): name is string => name !== null)
  const tiles: Tile[] = [
    { key: 'prezenti', label: 'La lucru acum', value: whole(present.length), note: names.length > 0 ? oneLine(names.slice(0, 3).join(', ') + (names.length > 3 ? ` și încă ${names.length - 3}` : ''), 60) : 'nimeni pontat', ask: 'Cine este la lucru acum, cine a întârziat și cine lipsește azi?' },
    { key: 'angajati', label: 'Angajați activi', value: whole(active) },
  ]
  const shifts = count(staff.upcomingShifts) + count(staff.upcomingScheduledRota)
  if (shifts > 0) tiles.push({ key: 'ture', label: 'Ture în 7 zile', value: whole(shifts) })
  return { id: 'echipa', title: 'Echipa', tiles }
}

// ═══ Service ═════════════════════════════════════════════════════════

async function serviceQueue($: Api, ctx: Ctx): Promise<Section | null> {
  const overview = await reading($, ctx, 'get_service_desk_overview', brandOf(ctx))
  const view = VIEWS.some(one => one.value === ctx.view) ? ctx.view : 'mine'
  const listed = await reading($, ctx, 'list_service_desk_tickets', { ...brandOf(ctx), view, limit: 30 })
  const tickets = ticketsOf(ctx.server, ctx.brandId, { data: listed })
  await remember($, tickets)
  const queues = overview.queues ?? {}
  const mine = count(queues.mine)
  const free = count(queues.unassigned)
  const breached = count(queues.breached)
  const major = count(queues.major)
  const tiles: Tile[] = [
    { key: 'mele', label: 'Ale mele', value: whole(mine), tone: mine > 0 ? 'info' : undefined },
    { key: 'libere', label: 'Nerepartizate', value: whole(free), tone: free > 0 ? 'warn' : undefined },
    { key: 'depasite', label: 'Termen depășit', value: whole(breached), tone: breached > 0 ? 'bad' : 'good' },
    { key: 'asteapta', label: 'Așteaptă clientul', value: whole(count(queues.waiting)) },
  ]
  if (major > 0) tiles.push({ key: 'majore', label: 'Incidente majore', value: whole(major), tone: 'bad' })
  const counters: Counter[] = [{ key: 'mele', text: mine > 0 ? `${mine} ale tale` : 'niciun tichet al tău', tone: mine > 0 ? 'info' : undefined }]
  if (free > 0) counters.push({ key: 'libere', text: `${free} nerepartizate` })
  if (breached > 0) counters.push({ key: 'depasite', text: `${breached} cu termenul depășit`, tone: 'bad' })
  if (major > 0) counters.push({ key: 'majore', text: counted(major, 'incident major', 'incidente majore'), tone: 'bad' })

  return {
    id: 'coada',
    title: 'Tichete',
    tiles,
    rows: tickets.map(ticket => ticketRow(ticket, ctx.now)),
    views: VIEWS.map(one => ({ value: one.value, label: one.label })),
    view,
    empty: VIEWS.find(one => one.value === view)?.empty ?? 'Niciun tichet.',
    link: str(overview.link) ?? str(listed.link),
    linkLabel: 'Service Desk în Symbai ↗',
    counters,
  }
}

async function tasksBoard($: Api, ctx: Ctx): Promise<Section | null> {
  const board = await reading($, ctx, 'get_task_dashboard', { ...brandOf(ctx), date: isoDay(ctx.now) })
  const totals = board.totaluri ?? {}
  const late = count(totals.overdue)
  if (count(totals.total) === 0 && late === 0) return null
  const overdue = late > 0 ? await maybe($, ctx, 'list_tasks', { overdueOnly: true }) : null
  const rows = overdue ? taskRows(overdue, ctx) : []
  const tiles: Tile[] = [
    { key: 'defacut', label: 'De făcut azi', value: whole(count(totals.todo)) },
    { key: 'inlucru', label: 'În lucru', value: whole(count(totals.inProgress)) },
    { key: 'facute', label: 'Făcute', value: whole(count(totals.done)), tone: count(totals.done) > 0 ? 'good' : undefined },
    { key: 'intarziate', label: 'Întârziate', value: whole(late), tone: late > 0 ? 'bad' : 'good' },
  ]

  return {
    id: 'sarcini',
    title: 'Sarcini',
    tiles,
    rows: rows.slice(0, 6),
    more: Math.max(0, rows.length - 6),
    link: pageAt(ctx, '/my-tasks'),
    linkLabel: 'Sarcinile în Symbai ↗',
    counters: late > 0 ? [{ key: 'sarcini', text: `${counted(late, 'sarcină întârziată', 'sarcini întârziate')}`, tone: 'warn' }] : [],
  }
}

async function serviceProjects($: Api, ctx: Ctx): Promise<Section | null> {
  const found = await reading($, ctx, 'list_service_projects', { ...brandOf(ctx), status: 'active', limit: 8 })
  const rows = projectRows(found, ctx)
  return rows.length > 0 ? { id: 'proiecte', title: 'Proiecte în lucru', rows, more: Math.max(0, count(found.total) - rows.length) } : null
}

async function serviceEquipment($: Api, ctx: Ctx): Promise<Section | null> {
  const desk = await reading($, ctx, 'get_service_desk_overview', brandOf(ctx))
  const equipment = desk.equipment ?? {}
  if (count(equipment.total) === 0) return null
  const alerts = count(equipment.openAlerts)
  const silent = count(equipment.silent)
  const rows: Row[] = list(equipment.expiring).slice(0, 5).map((item, index) => {
    const name = str(item.name) ?? 'Echipament'
    const warranty = str(item.warrantyUntil)
    const licence = str(item.licenseExpiresAt)
    return {
      key: `expira-${index}`,
      lead: dayWord(warranty ?? licence, ctx.now),
      title: name,
      meta: warranty ? 'expiră garanția' : 'expiră licența',
      ask: `Echipamentul „${name}”: ce expiră, la ce client este și ce ar trebui propus clientului?`,
    }
  })
  return {
    id: 'echipamente',
    title: 'Echipamentele clienților',
    tiles: [
      { key: 'urmarite', label: 'Urmărite', value: whole(count(equipment.total)) },
      { key: 'alerte', label: 'Cu alerte', value: whole(alerts), tone: alerts > 0 ? 'warn' : 'good', ask: 'Ce echipamente au alerte deschise acum și la care trebuie intervenit întâi?' },
      { key: 'tacute', label: 'Fără semnal', value: whole(silent), tone: silent > 0 ? 'bad' : 'good', ask: 'Ce echipamente nu mai dau semnal și de când?' },
    ],
    rows,
  }
}

// ═══ Vânzări ═════════════════════════════════════════════════════════

async function salesPipeline($: Api, ctx: Ctx): Promise<Section | null> {
  const report = await reading($, ctx, 'get_crm_workspace', { ...brandOf(ctx), section: 'report', from: iso(ctx.now - 365 * DAY), to: iso(ctx.now + DAY) })
  const stages = new Map<string, { order: number; deals: number; lei: number; other: Map<string, number> }>()
  let openLei = 0
  let wonLei = 0
  let lost = 0
  const openOther = new Map<string, number>()
  for (const item of list(report.items)) {
    const value = num(item.value) ?? 0
    const currency = (str(item.currency) ?? 'RON').toUpperCase()
    const deals = count(item.count)
    if (item.status === 'won') {
      if (currency === 'RON') wonLei += value
      continue
    }
    if (item.status === 'lost') {
      lost += deals
      continue
    }
    const name = str(item.stage_name) ?? 'Fără etapă'
    const stage = stages.get(name) ?? { order: num(item.stage_id) ?? 0, deals: 0, lei: 0, other: new Map<string, number>() }
    stage.deals += deals
    if (currency === 'RON') {
      stage.lei += value
      openLei += value
    } else {
      stage.other.set(currency, (stage.other.get(currency) ?? 0) + value)
      openOther.set(currency, (openOther.get(currency) ?? 0) + value)
    }
    stages.set(name, stage)
  }
  const inOther = (sums: Map<string, number>): string => [...sums].map(([currency, value]) => ` + ${lei(value, currency)}`).join('')
  const bars: Bar[] = [...stages]
    .sort((a, b) => a[1].order - b[1].order)
    .map(([name, stage]) => ({
      key: `etapa-${name}`,
      label: name,
      value: stage.lei,
      text: `${counted(stage.deals, 'oportunitate', 'oportunități')} · ${lei(stage.lei)}${inOther(stage.other)}`,
      ask: `Ce oportunități am pe etapa „${name}”, de cât timp stau acolo și ce le-ar muta mai departe?`,
    }))
  const tiles: Tile[] = [{ key: 'inlucru', label: 'În lucru', value: `${lei(openLei)}${inOther(openOther)}`, ask: 'Cum stau oportunitățile mele: câte pe fiecare etapă, cât valorează și care riscă să se piardă?' }]
  if (wonLei > 0) tiles.push({ key: 'castigat', label: 'Câștigat în ultimul an', value: lei(wonLei), tone: 'good' })
  if (lost > 0) tiles.push({ key: 'pierdute', label: 'Pierdute', value: whole(lost), ask: 'De ce am pierdut oportunitățile din ultimele luni și ce se repetă?' })

  return {
    id: 'pipeline',
    title: 'Oportunități pe etape',
    tiles,
    bars,
    empty: 'Nicio oportunitate deschisă. Apasă „Lead nou” ca să începi.',
    link: pageAt(ctx, '/sales-crm'),
    linkLabel: 'CRM în Symbai ↗',
    counters: openLei > 0 ? [{ key: 'pipeline', text: `${lei(openLei)} în lucru` }] : [],
  }
}

async function salesAgenda($: Api, ctx: Ctx): Promise<Section | null> {
  const found = await reading($, ctx, 'get_crm_workspace', { ...brandOf(ctx), section: 'tasks', from: iso(ctx.now - 30 * DAY), to: iso(ctx.now + 7 * DAY), limit: 40 })
  const items = list(found.items).sort((a, b) => String(a.due_at ?? '').localeCompare(String(b.due_at ?? '')))
  const rows = followUpRows({ items }, ctx)
  const late = items.filter(item => str(item.due_at) !== null && new Date(String(item.due_at)).getTime() < ctx.now).length
  const counters: Counter[] = []
  if (late > 0) counters.push({ key: 'reveniri', text: `${counted(late, 'revenire întârziată', 'reveniri întârziate')}`, tone: 'bad' })
  else if (rows.length > 0) counters.push({ key: 'reveniri', text: `${counted(rows.length, 'lucru', 'lucruri')} de făcut săptămâna asta` })

  return { id: 'agenda', title: 'De făcut', rows: rows.slice(0, 8), more: Math.max(0, rows.length - 8), empty: 'Nicio revenire scadentă în următoarele 7 zile.', counters }
}

async function salesMeetings($: Api, ctx: Ctx): Promise<Section | null> {
  const agenda = await reading($, ctx, 'get_crm_meeting_agenda', { ...brandOf(ctx), from: iso(ctx.now), to: iso(ctx.now + 7 * DAY), employeeId: 'all' })
  const rows = meetingRows(agenda, ctx)
  return {
    id: 'intalniri',
    title: 'Întâlniri în 7 zile',
    rows: rows.slice(0, 6),
    more: Math.max(0, rows.length - 6),
    empty: 'Nicio întâlnire programată.',
    counters: rows.length > 0 ? [{ key: 'intalniri', text: counted(rows.length, 'întâlnire', 'întâlniri') }] : [],
  }
}

async function salesDeals($: Api, ctx: Ctx): Promise<Section | null> {
  const found = await reading($, ctx, 'list_deals', { ...brandOf(ctx), status: 'open', limit: 50 })
  const deals = list(found.deals).sort((a, b) => (num(b.value) ?? 0) - (num(a.value) ?? 0))
  if (deals.length === 0) return null
  const rows = dealRows({ deals: deals.slice(0, 8) }, ctx)
  return { id: 'oportunitati', title: 'Cele mai mari oportunități', rows, more: Math.max(0, deals.length - rows.length) }
}

async function salesQuotes($: Api, ctx: Ctx): Promise<Section | null> {
  const found = await reading($, ctx, 'list_sales_quotes', { ...brandOf(ctx), status: 'sent', limit: 10 })
  const rows = quoteRows(found, ctx)
  await rememberPages($, ctx.server, rows.map(row => ({ code: row.lead ?? '', url: row.link ?? null })))
  return {
    id: 'oferte',
    title: 'Oferte care așteaptă răspuns',
    rows,
    empty: 'Nicio ofertă trimisă care așteaptă răspuns.',
    counters: rows.length > 0 ? [{ key: 'oferte', text: `${counted(rows.length, 'ofertă așteaptă', 'oferte așteaptă')} răspuns` }] : [],
  }
}

async function customerTickets($: Api, ctx: Ctx): Promise<Section | null> {
  const desk = await reading($, ctx, 'get_service_desk_overview', brandOf(ctx))
  const open = count(desk.queues?.open)
  if (open === 0) return null
  const breached = count(desk.queues?.breached)
  return {
    id: 'tichete-clienti',
    title: 'Tichetele clienților',
    tiles: [
      { key: 'deschise', label: 'Deschise', value: whole(open), ask: 'Ce tichete deschise au clienții mei și care ar putea strica o vânzare în lucru?' },
      { key: 'depasite', label: 'Cu termenul depășit', value: whole(breached), tone: breached > 0 ? 'bad' : 'good' },
    ],
    link: str(desk.link),
    linkLabel: 'Service Desk în Symbai ↗',
  }
}

// ═══ Marketing ═══════════════════════════════════════════════════════

async function marketingCalendar($: Api, ctx: Ctx): Promise<Section | null> {
  const [scheduled, pending] = await Promise.all([
    reading($, ctx, 'list_social_posts', { ...brandOf(ctx), status: 'scheduled', limit: 12 }),
    maybe($, ctx, 'list_social_posts', { ...brandOf(ctx), approvalStatus: 'pending', limit: 12 }),
  ])
  const rows = postRows(scheduled, ctx)
  const waiting = pending ? postRows(pending, ctx).length : 0
  const counters: Counter[] = [{ key: 'programate', text: rows.length > 0 ? counted(rows.length, 'postare programată', 'postări programate') : 'nimic programat', tone: rows.length === 0 ? 'warn' : undefined }]
  if (waiting > 0) counters.push({ key: 'aprobare', text: `${counted(waiting, 'postare', 'postări')} de aprobat`, tone: 'warn' })

  return {
    id: 'calendar',
    title: 'Ce e programat',
    rows: rows.slice(0, 8),
    more: Math.max(0, rows.length - 8),
    note: waiting > 0 ? `${counted(waiting, 'postare așteaptă', 'postări așteaptă')} aprobarea.` : undefined,
    empty: 'Nimic programat. Apasă „Planul săptămânii” ca să umpli calendarul.',
    counters,
  }
}

async function marketingReviews($: Api, ctx: Ctx): Promise<Section | null> {
  const reviews = await reading($, ctx, 'gbp_reviews_summary', brandOf(ctx))
  const total = Math.max(count(reviews.count), count(reviews.googleTotalCount))
  if (total === 0) return /conectat/i.test(String(reviews.message ?? '')) ? { id: 'recenzii', title: 'Recenzii', note: 'Recenziile de pe Google nu sunt conectate pentru această firmă.' } : null
  const rating = num(reviews.averageRating) ?? num(reviews.googleAverageRating)
  const unanswered = count(reviews.unanswered)
  const rows: Row[] = list(reviews.recentUnanswered).slice(0, 5).map((review, index) => {
    const author = text(review, 'authorName', 'reviewerName', 'author', 'name') ?? 'Un client'
    const stars = Math.max(0, Math.min(5, Math.round(num(review.rating ?? review.starRating ?? review.stars) ?? 0)))
    return {
      key: `recenzie-${index}`,
      lead: stars > 0 ? '★'.repeat(stars) : undefined,
      title: oneLine(text(review, 'comment', 'text', 'content', 'body'), 100) || '(fără text)',
      meta: author,
      ask: `Propune un răspuns la recenzia de ${stars > 0 ? `${stars} stele ` : ''}a lui ${author}. Nu publica nimic până nu confirm.`,
    }
  })
  return {
    id: 'recenzii',
    title: 'Recenzii',
    tiles: [
      { key: 'nota', label: 'Nota medie', value: rating === null ? '—' : String(Math.round(rating * 10) / 10).replace('.', ','), note: counted(total, 'recenzie', 'recenzii'), tone: rating === null ? undefined : rating >= 4.3 ? 'good' : rating >= 3.8 ? 'warn' : 'bad' },
      { key: 'fara', label: 'Fără răspuns', value: whole(unanswered), tone: unanswered > 0 ? 'warn' : 'good', ask: 'Arată-mi recenziile fără răspuns și propune câte un răspuns pentru fiecare. Nu publica nimic până nu confirm.' },
      { key: 'rata', label: 'Răspundem la', value: percent(num(reviews.responseRate)) },
    ],
    rows,
    counters: unanswered > 0 ? [{ key: 'recenzii', text: `${counted(unanswered, 'recenzie', 'recenzii')} fără răspuns`, tone: 'warn' }] : [],
  }
}

async function marketingAds($: Api, ctx: Ctx): Promise<Section | null> {
  const [campaigns, score] = await Promise.all([maybe($, ctx, 'list_ad_campaigns', { ...brandOf(ctx), status: 'active', limit: 10 }), maybe($, ctx, 'get_marketing_scorecard', { ...brandOf(ctx), days: 30 })])
  if (!campaigns && !score) return null
  const rows = campaigns ? campaignRows(campaigns, ctx) : []
  const spent = num(score?.totalAdSpend) ?? 0
  const earned = num(score?.totalAttributedRevenue) ?? 0
  if (rows.length === 0 && spent === 0 && earned === 0) return null
  const back = num(score?.blendedRoas)
  const tiles: Tile[] = [{ key: 'cheltuit', label: 'Cheltuit pe reclame în 30 de zile', value: lei(spent), ask: 'Cum merg reclamele: cât am cheltuit, ce a adus fiecare și care merită oprită sau mărită?' }]
  if (earned > 0) tiles.push({ key: 'adus', label: 'Vânzări aduse', value: lei(earned), tone: 'good' })
  if (back !== null && back > 0) tiles.push({ key: 'randament', label: 'La fiecare leu cheltuit', value: `${String(Math.round(back * 10) / 10).replace('.', ',')} lei`, tone: back >= 3 ? 'good' : back >= 1 ? 'warn' : 'bad' })

  return {
    id: 'reclame',
    title: 'Reclame',
    tiles,
    rows,
    empty: 'Nicio reclamă nu rulează acum.',
    link: str(campaigns?.link) ?? pageAt(ctx, '/ad-campaigns'),
    linkLabel: 'Reclamele în Symbai ↗',
    counters: rows.length > 0 ? [{ key: 'reclame', text: counted(rows.length, 'reclamă rulează', 'reclame rulează') }] : [],
  }
}

async function marketingSite($: Api, ctx: Ctx): Promise<Section | null> {
  const [search, visits] = await Promise.all([maybe($, ctx, 'get_seo_overview', { ...brandOf(ctx), days: 28 }), maybe($, ctx, 'get_google_analytics_report', { ...brandOf(ctx), days: 28 })])
  const tiles: Tile[] = []
  if (visits && num(visits.sessions) !== null) {
    tiles.push({ key: 'vizite', label: 'Vizite pe site', value: whole(num(visits.sessions)), note: `${whole(num(visits.activeUsers))} vizitatori`, ask: 'De unde vin vizitele pe site în ultimele 28 de zile și ce pagini aduc clienți?' })
  }
  if (search?.gscConnected === true) {
    tiles.push({ key: 'clickuri', label: 'Clickuri din Google', value: whole(num(search.totals?.clicks)), note: `${whole(num(search.totals?.impressions))} afișări` })
    const place = num(search.avgPosition)
    if (place !== null && place > 0) tiles.push({ key: 'pozitie', label: 'Poziția medie în Google', value: String(Math.round(place * 10) / 10).replace('.', ','), tone: place <= 10 ? 'good' : place <= 20 ? 'warn' : 'bad', ask: 'Pe ce căutări apare site-ul în Google și unde aș putea urca cel mai ușor?' })
  }
  return tiles.length > 0 ? { id: 'site', title: 'Site, ultimele 28 de zile', tiles } : null
}

async function marketingEmails($: Api, ctx: Ctx): Promise<Section | null> {
  const found = await reading($, ctx, 'list_email_campaigns', { ...brandOf(ctx), limit: 4 })
  const rows = emailRows(found, ctx)
  return rows.length > 0 ? { id: 'emailuri', title: 'Ultimele emailuri către clienți', rows } : null
}

// ═══ Operațional ═════════════════════════════════════════════════════

const PRIORITY_ORDER: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 }

async function opsSetup($: Api, ctx: Ctx): Promise<Section | null> {
  if (!ctx.brandId) return null
  const config = await reading($, ctx, 'get_config_status', { brandId: ctx.brandId })
  const status = config.status ?? {}
  const done = num(status.overallPercent)
  if (done === null) return null
  const bars: Bar[] = list(status.categories)
    .filter(category => (num(category.completionPercent) ?? 100) < 100)
    .sort((a, b) => (PRIORITY_ORDER[String(a.priority)] ?? 9) - (PRIORITY_ORDER[String(b.priority)] ?? 9) || (num(a.completionPercent) ?? 0) - (num(b.completionPercent) ?? 0))
    .slice(0, 7)
    .map(category => {
      const label = str(category.label) ?? 'Configurare'
      const share = Math.round(num(category.completionPercent) ?? 0)
      const missing = list(category.items).filter(item => item.configured === false).length
      return {
        key: `config-${String(category.id)}`,
        label,
        value: share,
        text: `${share}%${missing > 0 ? ` · ${counted(missing, 'punct lipsă', 'puncte lipsă')}` : ''}`,
        tone: category.priority === 'critical' && share < 50 ? 'bad' : undefined,
        ask: `Ce lipsește la „${label}” în configurarea firmei și ce pot completa acum? Fă pe rând ce se poate face din ce știi și întreabă-mă restul.`,
      }
    })
  const next = Array.isArray(config.nextSteps) ? str(config.nextSteps[0]) : null

  return {
    id: 'configurare',
    title: 'Configurarea firmei',
    tiles: [{ key: 'gata', label: 'Gata', value: `${Math.round(done)}%`, note: `${count(status.totalConfigured)} din ${count(status.totalItems)} puncte`, tone: done >= 85 ? 'good' : done >= 50 ? 'warn' : 'bad', ask: 'Ce mai lipsește din configurarea firmei în Symbai? Ordonează după cât de mult contează și spune ce pot face acum.' }],
    bars,
    note: next ? oneLine(`Urmează: ${next}`, 180) : undefined,
    counters: [{ key: 'configurare', text: `configurare ${Math.round(done)}%`, tone: done < 50 ? 'warn' : undefined }],
  }
}

async function opsGaps($: Api, ctx: Ctx): Promise<Section | null> {
  const [photo, recipe, every, withAllergens, routing] = await Promise.all([
    maybe($, ctx, 'list_products_without_photo', { limit: 1, ...brandOf(ctx) }),
    isFood(ctx) ? maybe($, ctx, 'scan_recipe_consumption_gaps', { includeProductsWithoutRecipe: true, limit: 1 }) : null,
    isFood(ctx) ? maybe($, ctx, 'get_product_allergens', { limit: 1 }) : null,
    isFood(ctx) ? maybe($, ctx, 'get_product_allergens', { onlyWithAllergens: true, limit: 1 }) : null,
    maybe($, ctx, 'audit_product_warehouse_coverage', { exampleLimit: 1 }),
  ])
  if (!photo && !recipe && !every && !routing) return null
  const checks: Check[] = []
  if (photo) checks.push({ key: 'poze', label: 'Produse cu poză', missing: count(photo.count), fix: 'Ce produse nu au poză? Arată-mi lista pe categorii și propune cum le facem rapid (poze generate sau încărcate).' })
  if (recipe) {
    checks.push({ key: 'retete', label: 'Produse vândute cu rețetă', missing: count(recipe.produseVanduteFaraReteta?.total), fix: 'Ce produse se vând fără rețetă? Ia-le pe rând și propune rețeta fiecăruia; salvează doar după ce confirm.' })
  }
  // Both reads, or no line at all: with only the first, every product would look as if it had no allergens.
  if (every && withAllergens) {
    const all = count(every.total)
    checks.push({ key: 'alergeni', label: 'Produse cu alergeni completați', missing: Math.max(0, all - count(withAllergens.total)), of: all, fix: 'Ce produse nu au alergenii completați? Propune-i pe baza rețetelor și a ingredientelor. Nu salva până nu confirm.' })
  }
  if (routing) checks.push({ key: 'gestiuni', label: 'Produse cu gestiune stabilită', missing: count(routing.faraGestiune), of: count(routing.total), fix: 'Ce produse nu au gestiunea stabilită? Propune gestiunea potrivită pentru fiecare categorie. Nu salva până nu confirm.' })
  const gaps = checks.reduce((sum, check) => sum + check.missing, 0)

  return {
    id: 'lipsuri',
    title: 'Produse: ce e complet și ce nu',
    checks,
    counters: gaps > 0 ? [{ key: 'lipsuri', text: `${counted(gaps, 'lipsă', 'lipsuri')} la produse`, tone: 'warn' }] : [],
  }
}

async function opsStock($: Api, ctx: Ctx): Promise<Section | null> {
  const [low, minus, counts, drafts, invoices, transfers] = await Promise.all([
    maybe($, ctx, 'get_stock_levels', { onlyLowStock: true, productStatus: 'active', limit: 5 }),
    maybe($, ctx, 'get_stock_levels', { onlyNegative: true, limit: 1 }),
    maybe($, ctx, 'list_stock_count_sessions', { status: 'in_progress', limit: 5, ...brandOf(ctx) }),
    maybe($, ctx, 'list_pending_nirs', brandOf(ctx)),
    maybe($, ctx, 'list_received_efactura', { hasNir: false, limit: 1, ...brandOf(ctx) }),
    maybe($, ctx, 'list_stock_transfers', { status: ['IN_TRANSIT'], limit: 1 }),
  ])
  if (!low && !minus && !counts && !drafts && !invoices && !transfers) return null
  const rows: Row[] = []
  const below = count(low?.totalProducts)
  const negative = count(minus?.totalProducts)
  if (negative > 0) rows.push({ key: 'minus', title: `${counted(negative, 'produs', 'produse')} pe minus`, chips: [chip('De lămurit', 'bad')], ask: 'Ce produse sunt pe minus în stoc și de ce: recepție lipsă, rețetă greșită sau inventar? Propune ce e de corectat.' })
  if (below > 0) rows.push({ key: 'minim', title: `${counted(below, 'produs', 'produse')} sub stocul minim`, chips: [chip('De comandat', 'warn')], ask: 'Ce produse sunt sub stocul minim și ce ar trebui comandat, de la ce furnizor?' })
  const waiting = count(invoices?.total)
  if (waiting > 0) rows.push({ key: 'facturi', title: `${counted(waiting, 'factură', 'facturi')} fără recepție`, chips: [chip('De recepționat', 'warn')], ask: 'Ce facturi de la furnizori nu au încă recepție? Ia-le pe rând și pregătește recepția; salvează doar după ce confirm.' })
  const open = count(drafts?.total)
  if (open > 0) rows.push({ key: 'receptii', title: `${counted(open, 'recepție neterminată', 'recepții neterminate')}`, chips: [chip('De finalizat', 'warn')], ask: 'Ce recepții sunt începute și nefinalizate și ce le lipsește?' })
  const moving = count(transfers?.total)
  if (moving > 0) rows.push({ key: 'transferuri', title: `${counted(moving, 'transfer', 'transferuri')} pe drum`, chips: [chip('De primit', 'info')], ask: 'Ce transferuri între gestiuni sunt pe drum și cine trebuie să le primească?' })
  const counting = count(counts?.total)
  if (counting > 0) rows.push({ key: 'inventare', title: `${counted(counting, 'inventar', 'inventare')} în lucru`, chips: [chip('În lucru', 'work')], link: pageAt(ctx, '/inventory-check?tab=stocktake'), ask: 'Ce inventare sunt în lucru, pe ce gestiuni și ce a mai rămas de numărat?' })
  const lowRows = low ? stockRows(low, ctx).slice(0, 5) : []

  return {
    id: 'stoc',
    title: 'Stoc și documente',
    rows: [...rows, ...lowRows],
    empty: 'Stocul e în ordine: nimic sub minim și nimic de primit.',
    counters: below + negative > 0 ? [{ key: 'stoc', text: `${counted(below + negative, 'produs', 'produse')} sub minim sau pe minus`, tone: negative > 0 ? 'bad' : 'warn' }] : [],
  }
}

async function opsProduction($: Api, ctx: Ctx): Promise<Section | null> {
  if (!ctx.fields.includes('productie')) return null
  const day = await reading($, ctx, 'get_daily_production_summary', { date: isoDay(ctx.now) })
  const total = count(day.totalBatches)
  return {
    id: 'productie',
    title: 'Producția de azi',
    tiles:
      total === 0
        ? undefined
        : [
            { key: 'planificate', label: 'Planificate', value: whole(count(day.plannedBatches)) },
            { key: 'inlucru', label: 'În lucru', value: whole(count(day.inProgressBatches)), tone: 'info' },
            { key: 'gata', label: 'Terminate', value: whole(count(day.completedBatches)), tone: 'good' },
            { key: 'calitate', label: 'Controale picate', value: whole(count(day.qcFailed)), tone: count(day.qcFailed) > 0 ? 'bad' : 'good' },
          ],
    note: total === 0 ? 'Nicio șarjă planificată azi.' : undefined,
  }
}

// ═══ Contabil ════════════════════════════════════════════════════════

async function booksMonth($: Api, ctx: Ctx): Promise<Section | null> {
  const board = await books($, ctx, 'get_dashboard', { dateFrom: monthStart(ctx.now), dateTo: isoDay(ctx.now) })
  const revenue = num(board.totalRevenue) ?? 0
  const spent = num(board.totalExpenses) ?? 0
  const owed = num(board.unpaidInvoices) ?? 0
  const owing = num(board.unpaidBills) ?? 0
  return {
    id: 'luna',
    title: 'Luna aceasta, din contabilitate',
    tiles: [
      { key: 'venituri', label: 'Venituri', value: lei(revenue), note: counted(count(board.invoiceCount), 'factură emisă', 'facturi emise') },
      { key: 'cheltuieli', label: 'Cheltuieli', value: lei(spent), note: counted(count(board.billCount), 'factură primită', 'facturi primite') },
      { key: 'rezultat', label: 'Rezultat', value: lei(revenue - spent), tone: revenue - spent < 0 ? 'bad' : 'good', ask: 'Arată-mi contul de profit și pierdere pe luna aceasta, pe conturi, cu ce diferă față de luna trecută.' },
      { key: 'incasat', label: 'De încasat', value: lei(owed), tone: owed > 0 ? 'warn' : undefined, ask: 'Ce facturi emise sunt neîncasate, pe clienți, cu numărul de zile de întârziere?' },
      { key: 'platit', label: 'De plătit', value: lei(owing), tone: owing > 0 ? 'warn' : undefined, ask: 'Ce am de plătit furnizorilor, în ordinea scadenței?' },
    ],
    counters: [{ key: 'rezultat', text: `rezultat ${lei(revenue - spent)} luna aceasta`, tone: revenue - spent < 0 ? 'bad' : undefined }],
  }
}

async function booksWork($: Api, ctx: Ctx): Promise<Section | null> {
  const [noSupplier, unmapped, bank] = await Promise.all([
    maybeBooks($, ctx, 'list_incoming_invoices', { supplierMissing: true, limit: 1 }),
    maybeBooks($, ctx, 'list_incoming_invoices', { mappingStatus: 'unmapped', limit: 1 }),
    maybeBooks($, ctx, 'list_bank_transactions', { reconciled: false, compact: true, limit: 5 }),
  ])
  if (!noSupplier && !unmapped && !bank) return null
  const rows: Row[] = []
  const orphans = count(noSupplier?.total)
  if (orphans > 0) rows.push({ key: 'fara-furnizor', title: `${counted(orphans, 'factură primită', 'facturi primite')} fără furnizor`, chips: [chip('De completat', 'warn')], ask: 'Ce facturi primite nu au furnizor asociat? Propune furnizorul pentru fiecare, după CUI. Nu salva până nu confirm.' })
  const loose = count(unmapped?.total)
  if (loose > 0) rows.push({ key: 'nemapate', title: `${counted(loose, 'factură primită', 'facturi primite')} de înregistrat`, chips: [chip('De înregistrat', 'warn')], ask: 'Ce facturi primite mai am de înregistrat? Ia-le pe rând și propune conturile pentru fiecare linie; înregistrează doar după ce confirm.' })
  // The list answers its total only in words: "Tranzacții bancare (toate conturile): 4711."
  const unlinked = bank ? Number(/:\s*([\d.]+)\.?\s*$/.exec(String(bank.message ?? ''))?.[1]?.replace(/\./g, '') ?? list(bank.rows).length) || list(bank.rows).length : 0
  if (unlinked > 0) rows.push({ key: 'banca', title: `${counted(unlinked, 'operațiune bancară nelegată', 'operațiuni bancare nelegate')}`, chips: [chip('De legat', 'warn')], ask: 'Câte operațiuni bancare nu sunt legate de o înregistrare? Arată-mi-le pe cele mai mari și propune legăturile. Nu salva până nu confirm.' })
  for (const move of list(bank?.rows).slice(0, 4)) {
    const sum = num(move.amount) ?? 0
    rows.push({
      key: `miscare-${String(move.id)}`,
      lead: dayWord(str(move.date), ctx.now),
      title: oneLine(str(move.counterpartyName) ?? str(move.description), 70) || 'Operațiune',
      amount: lei(sum),
      ask: `Operațiunea bancară din ${str(move.date) ?? ''} de ${lei(sum)} (${oneLine(str(move.description), 60)}): cu ce document se leagă?`,
    })
  }
  const todo = orphans + loose

  return {
    id: 'delucru',
    title: 'De lucru',
    rows,
    empty: 'Totul e înregistrat și legat cu banca.',
    counters: [...(todo > 0 ? [{ key: 'facturi', text: `${counted(todo, 'factură', 'facturi')} de înregistrat`, tone: 'warn' as const }] : []), ...(unlinked > 0 ? [{ key: 'banca', text: `${whole(unlinked)} în bancă de legat` }] : [])],
  }
}

async function booksVat($: Api, ctx: Ctx): Promise<Section | null> {
  const today = new Date(ctx.now)
  const vat = await books($, ctx, 'get_vat_summary', { year: today.getFullYear(), month: today.getMonth() + 1 })
  const collected = num(vat.tvaColectata) ?? 0
  const deducted = num(vat.tvaDeductibila) ?? 0
  const toPay = num(vat.tvaDePlata) ?? 0
  const toRecover = num(vat.tvaDeRecuperat) ?? 0
  if (collected === 0 && deducted === 0) return null
  return {
    id: 'tva',
    title: 'TVA luna aceasta',
    tiles: [
      { key: 'colectata', label: 'Colectată', value: lei(collected) },
      { key: 'deductibila', label: 'Deductibilă', value: lei(deducted) },
      toRecover > toPay ? { key: 'recuperat', label: 'De recuperat', value: lei(toRecover), tone: 'good' } : { key: 'plata', label: 'De plată', value: lei(toPay), tone: toPay > 0 ? 'warn' : undefined, ask: 'Cum se ajunge la TVA-ul de plată al lunii acesteia și ce ar mai putea intra la deductibil?' },
    ],
    note: 'Calcul din rulajul conturilor; verifică cu decontul înainte de depunere.',
  }
}

async function booksTrend($: Api, ctx: Ctx): Promise<Section | null> {
  const back = new Date(ctx.now)
  back.setMonth(back.getMonth() - 5, 1)
  const board = await books($, ctx, 'get_dashboard', { dateFrom: isoDay(back.getTime()), dateTo: isoDay(ctx.now) })
  const months = list(board.monthlyData)
  if (months.length < 2) return null
  const bars: Bar[] = months.slice(-6).map(month => {
    const revenue = num(month.revenue) ?? 0
    const spent = num(month.expenses) ?? 0
    const name = str(month.month) ?? ''
    return { key: `luna-${name}`, label: name, value: revenue, text: `${lei(revenue)} venituri · ${lei(spent)} cheltuieli`, tone: revenue - spent < 0 ? 'bad' : undefined, ask: `Arată-mi luna ${name}: venituri, cheltuieli și ce conturi au crescut cel mai mult.` }
  })
  return { id: 'evolutie', title: 'Ultimele luni', bars }
}

// ═══ A mode's pane ═══════════════════════════════════════════════════

function partsOf($: Api, mode: ModeId, ctx: Ctx): Promise<Section | null>[] {
  switch (mode) {
    case 'manager':
      return [
        part('azi', 'Azi', managerToday($, ctx)),
        part('luna', 'Luna aceasta', managerMonth($, ctx)),
        part('aprobari', 'De aprobat', managerApprovals($, ctx)),
        part('atentie', 'Cere atenție', managerAttention($, ctx)),
        part('suport', 'Suport', supportQuality($, ctx)),
        part('top', 'Ce se vinde cel mai bine', managerTop($, ctx)),
        part('echipa', 'Echipa', teamToday($, ctx)),
      ]
    case 'service':
      return [
        part('coada', 'Tichete', serviceQueue($, ctx)),
        part('sarcini', 'Sarcini', tasksBoard($, ctx)),
        part('proiecte', 'Proiecte în lucru', serviceProjects($, ctx)),
        part('echipamente', 'Echipamentele clienților', serviceEquipment($, ctx)),
        part('suport', 'Suport', supportQuality($, ctx)),
      ]
    case 'vanzari':
      return [
        part('pipeline', 'Oportunități pe etape', salesPipeline($, ctx)),
        part('agenda', 'De făcut', salesAgenda($, ctx)),
        part('intalniri', 'Întâlniri în 7 zile', salesMeetings($, ctx)),
        part('oportunitati', 'Cele mai mari oportunități', salesDeals($, ctx)),
        part('oferte', 'Oferte care așteaptă răspuns', salesQuotes($, ctx)),
        part('tichete-clienti', 'Tichetele clienților', customerTickets($, ctx)),
      ]
    case 'marketing':
      return [
        part('calendar', 'Ce e programat', marketingCalendar($, ctx)),
        part('recenzii', 'Recenzii', marketingReviews($, ctx)),
        part('reclame', 'Reclame', marketingAds($, ctx)),
        part('site', 'Site', marketingSite($, ctx)),
        part('emailuri', 'Ultimele emailuri către clienți', marketingEmails($, ctx)),
      ]
    case 'operational':
      return [
        part('configurare', 'Configurarea firmei', opsSetup($, ctx)),
        part('lipsuri', 'Produse: ce e complet și ce nu', opsGaps($, ctx)),
        part('stoc', 'Stoc și documente', opsStock($, ctx)),
        part('productie', 'Producția de azi', opsProduction($, ctx)),
        part('sarcini', 'Sarcini', tasksBoard($, ctx)),
        part('echipa', 'Echipa', teamToday($, ctx)),
      ]
    case 'contabil':
      return [part('luna', 'Luna aceasta', booksMonth($, ctx)), part('delucru', 'De lucru', booksWork($, ctx)), part('tva', 'TVA luna aceasta', booksVat($, ctx)), part('evolutie', 'Ultimele luni', booksTrend($, ctx))]
  }
}

// Everything a mode shows for this firm, read at once. A part the firm does not have is not there.
export async function sectionsOf($: Api, mode: ModeId, ctx: Ctx): Promise<Section[]> {
  const parts = await Promise.all(partsOf($, mode, ctx))
  return parts.filter((one): one is Section => one !== null)
}

export const countersOf = (sections: readonly Section[]): Counter[] => sections.flatMap(section => section.counters ?? []).slice(0, 4)
