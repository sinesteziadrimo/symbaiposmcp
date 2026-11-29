import { chip, count, dayWord, isPast, lei, list, num, oneLine, stamp, str, text, wholeId } from './base'
import { kindLabel, ticketChips, whoOf } from './tickets'
import type { Chip, Row, Ticket } from '../types'

// Where an answer came from: what a row needs to name its page and its day.
export type Where = { server: string; brandId: number | null; origin: string | null; now: number }

export const pageAt = (where: Pick<Where, 'origin'>, path: string): string | null => (where.origin ? `${where.origin}${path}` : null)

// A list answered bare reaches the mod as `{ rows }`, a named one as `{ deals: [...] }`, an untouched answer as an array.
function rowsIn(data: unknown, name: string): Record<string, any>[] {
  if (Array.isArray(data)) return list(data)
  if (!data || typeof data !== 'object') return []
  const one = data as Record<string, any>
  return list(one[name] ?? one.rows)
}

const money = (value: unknown, currency: unknown): string | undefined => {
  const sum = num(value)
  if (sum === null) return undefined
  const code = str(currency)?.toUpperCase() ?? 'RON'
  return lei(sum, code === 'RON' ? 'lei' : code)
}

// "2026-12-04 19:00", as Symbai writes a local moment, in the form a date reads.
const local = (value: unknown): string | null => {
  const written = str(value)
  return written ? written.replace(' ', 'T') : null
}

// "azi 12:00", "mâine 09:30", "04.12 19:00".
export function when(value: unknown, now: number): string {
  const written = local(value)
  if (!written) return ''
  const day = dayWord(written, now)
  const clock = /T(\d{2}:\d{2})/.exec(written)?.[1]
  return clock && clock !== '00:00' ? `${day} ${clock}` : day
}

const joined = (...parts: (string | null | undefined | false)[]): string => parts.filter((part): part is string => typeof part === 'string' && part.length > 0).join(' · ')

// ── Service desk ────────────────────────────────────────────────────

export function ticketMeta(ticket: Ticket, now: number): string {
  return joined(whoOf(ticket), ticket.assignee ? `Responsabil: ${ticket.assignee}` : 'Nerepartizat', ticket.team, kindLabel(ticket), ticket.openedAt ? `deschis ${stamp(ticket.openedAt, now)}` : null)
}

export const ticketRow = (ticket: Ticket, now: number): Row => ({
  key: `tichet-${ticket.id}`,
  lead: ticket.number,
  title: ticket.subject,
  chips: ticketChips(ticket),
  meta: ticketMeta(ticket, now),
  link: ticket.link,
  ticket: { server: ticket.server, brandId: ticket.brandId, id: ticket.id, number: ticket.number },
})

// ── Sales ───────────────────────────────────────────────────────────

export function dealRows(data: unknown, where: Where): Row[] {
  return rowsIn(data, 'deals').map(deal => {
    const id = wholeId(deal.id)
    const title = str(deal.title) ?? 'Oportunitate'
    const stage = str(deal.stage) ?? str(deal.stage_name)
    const amount = money(deal.value, deal.currency)
    const closing = str(deal.expectedCloseDate)
    const chips: Chip[] = stage ? [chip(stage, deal.status === 'won' ? 'good' : deal.status === 'lost' ? 'plain' : 'work')] : []
    if (closing && deal.status === 'open' && isPast(closing, where.now)) chips.push(chip('Termen trecut', 'warn'))
    return {
      key: `deal-${id}`,
      title,
      chips,
      amount,
      meta: joined(text(deal, 'agent', 'owner_name'), closing ? `închidere ${dayWord(closing, where.now)}` : null),
      link: id ? pageAt(where, `/sales-crm?dealId=${id}`) : null,
      ask: `Oportunitatea „${title}”${stage ? ` (etapa ${stage}${amount ? `, ${amount}` : ''})` : ''}: care e pasul următor și ce o poate bloca?`,
    }
  })
}

const QUOTE: Record<string, Chip> = {
  draft: chip('Ciornă'),
  sent: chip('Trimisă', 'info'),
  accepted: chip('Acceptată', 'good'),
  declined: chip('Refuzată', 'bad'),
  expired: chip('Expirată', 'warn'),
  converted: chip('Transformată în comandă', 'good'),
}

export function quoteRows(data: unknown, where: Where): Row[] {
  return rowsIn(data, 'quotes').map(quote => {
    const number = str(quote.number) ?? `Oferta ${wholeId(quote.id)}`
    const status = str(quote.effectiveStatus) ?? str(quote.status) ?? ''
    const valid = str(quote.validUntil)
    const title = str(quote.title) ?? str(quote.dealTitle) ?? 'Ofertă'
    return {
      key: `oferta-${wholeId(quote.id)}`,
      lead: number,
      title,
      chips: QUOTE[status] ? [QUOTE[status] as Chip] : [],
      amount: money(quote.total, quote.currency),
      meta: joined(str(quote.customer), valid ? `valabilă până ${dayWord(valid, where.now)}` : null),
      link: str(quote.workspacePath) ?? (wholeId(quote.dealId) ? pageAt(where, `/sales-crm?dealId=${wholeId(quote.dealId)}`) : null),
      ask: `Oferta ${number} („${title}”): unde a rămas și ce revenire propui?`,
    }
  })
}

// The follow-ups and the things to do of the CRM: what a seller's day is made of.
export function followUpRows(data: unknown, where: Where): Row[] {
  return rowsIn(data, 'items')
    .filter(item => str(item.title) !== null && (item.due_at !== undefined || item.deal_title !== undefined))
    .map(item => {
      const due = str(item.due_at)
      const title = str(item.title) ?? ''
      const deal = str(item.deal_title)
      const chips: Chip[] = []
      if (due && isPast(due, where.now)) chips.push(chip('Întârziat', 'bad'))
      if (item.priority === 'high' || item.priority === 'urgent') chips.push(chip('Important', 'high'))
      return {
        key: `revenire-${wholeId(item.id)}`,
        lead: due ? when(due, where.now) : undefined,
        title,
        chips,
        meta: joined(deal, str(item.owner_name)),
        link: wholeId(item.deal_id) ? pageAt(where, `/sales-crm?dealId=${wholeId(item.deal_id)}`) : null,
        ask: `„${title}”${deal ? ` pentru ${deal}` : ''}: pregătește ce am de spus sau de trimis.`,
      }
    })
}

// The CRM's meetings. Their fields are read by every name Symbai is known to give them.
export function meetingRows(data: unknown, where: Where): Row[] {
  return rowsIn(data, 'meetings').map((meeting, index) => {
    const start = text(meeting, 'startAt', 'startsAt', 'start', 'scheduledAt', 'scheduled_at', 'date')
    const title = text(meeting, 'title', 'subject', 'dealTitle', 'deal_title', 'customerName', 'customer') ?? 'Întâlnire'
    return {
      key: `intalnire-${wholeId(meeting.id) || index}`,
      lead: start ? when(start, where.now) : undefined,
      title,
      meta: joined(text(meeting, 'customerName', 'accountName', 'contactName'), text(meeting, 'employeeName', 'ownerName', 'owner_name'), text(meeting, 'location', 'address')),
      ask: `Întâlnirea „${title}”${start ? ` de ${when(start, where.now)}` : ''}: pregătește-mă cu ce știm despre client și ce vreau să obțin.`,
    }
  })
}

// ── Tasks and projects ──────────────────────────────────────────────

export function taskRows(data: unknown, where: Where): Row[] {
  return rowsIn(data, 'sarcini').map(task => {
    const title = str(task.title) ?? 'Sarcină'
    const due = str(task.dueLocal) ?? str(task.dueDay)
    const chips: Chip[] = []
    if (task.overdue === true || task.missed === true) chips.push(chip('Întârziată', 'bad'))
    if (task.critical === true) chips.push(chip('Critică', 'bad'))
    else if (task.priority === 'high' || task.priority === 'urgent') chips.push(chip('Importantă', 'high'))
    if (task.status === 'completed') chips.push(chip('Făcută', 'good'))
    return {
      key: `sarcina-${wholeId(task.id)}`,
      lead: due ? when(due, where.now) : undefined,
      title,
      chips,
      meta: joined(str(task.listTitle), str(task.assignedToName) ?? 'nu e dată nimănui'),
      link: pageAt(where, '/my-tasks'),
      ask: `Sarcina „${title}”${str(task.listTitle) ? ` din lista ${task.listTitle}` : ''}: ce e de făcut și cine o poate prelua?`,
    }
  })
}

export function projectRows(data: unknown, where: Where): Row[] {
  return rowsIn(data, 'projects').map(project => {
    const name = str(project.name) ?? 'Proiect'
    const end = str(project.endDate)
    const progress = num(project.progress)
    const chips: Chip[] = []
    if (end && project.status !== 'completed' && isPast(end, where.now)) chips.push(chip('Termen depășit', 'bad'))
    if (project.status === 'on_hold') chips.push(chip('În așteptare', 'warn'))
    return {
      key: `proiect-${wholeId(project.id)}`,
      lead: str(project.code) ?? undefined,
      title: name,
      chips,
      amount: money(project.budget, project.currency),
      meta: joined(progress !== null ? `${Math.round(progress)}% făcut` : null, end ? `termen ${dayWord(end, where.now)}` : null),
      ask: `Proiectul „${name}”: unde a rămas, ce urmează și ce îl poate întârzia?`,
    }
  })
}

// ── Marketing ───────────────────────────────────────────────────────

const PLATFORM: Record<string, string> = { facebook: 'Facebook', instagram: 'Instagram', tiktok: 'TikTok', google: 'Google', google_business: 'Google', linkedin: 'LinkedIn', youtube: 'YouTube' }

const POST: Record<string, Chip> = {
  draft: chip('Ciornă'),
  scheduled: chip('Programată', 'info'),
  publishing: chip('Se publică', 'work'),
  published: chip('Publicată', 'good'),
  failed: chip('Nu s-a publicat', 'bad'),
  cancelled: chip('Anulată'),
}

export function postRows(data: unknown, where: Where): Row[] {
  return rowsIn(data, 'posts')
    .filter(post => post.content !== undefined || post.contentPlain !== undefined)
    .map(post => {
      const words = oneLine(str(post.contentPlain) ?? str(post.content), 90) || '(fără text)'
      const at = str(post.scheduledAtLocal) ?? str(post.publishedAtLocal) ?? str(post.scheduledAt)
      const status = str(post.status) ?? ''
      const chips: Chip[] = POST[status] ? [POST[status] as Chip] : []
      if (post.approvalStatus === 'pending') chips.push(chip('De aprobat', 'warn'))
      if (post.approvalStatus === 'rejected') chips.push(chip('Respinsă', 'bad'))
      const platforms = Array.isArray(post.platforms) ? post.platforms.map((name: unknown) => PLATFORM[String(name)] ?? String(name)).join(', ') : ''
      return {
        key: `postare-${wholeId(post.id)}`,
        lead: at ? when(at, where.now) : undefined,
        title: words,
        chips,
        meta: joined(platforms, post.postType === 'story' ? 'story' : post.postType === 'reel' ? 'reel' : null),
        ask: `Postarea${at ? ` de ${when(at, where.now)}` : ''} („${oneLine(words, 50)}”): arată-mi-o întreagă și spune-mi ce ai îmbunătăți. Nu schimba nimic până nu confirm.`,
      }
    })
}

export function campaignRows(data: unknown, where: Where): Row[] {
  return rowsIn(data, 'campanii').map(campaign => {
    const name = str(campaign.nume) ?? str(campaign.name) ?? 'Reclamă'
    const state = str(campaign.livrare?.stare) ?? str(campaign.status) ?? ''
    const daily = num(campaign.bugetZilnicRon)
    return {
      key: `reclama-${wholeId(campaign.id) || wholeId(campaign.campaignId)}`,
      title: name,
      chips: [state === 'active' ? chip('Rulează', 'good') : state === 'paused' ? chip('Oprită', 'plain') : chip(str(campaign.livrare?.motiv) ?? state, 'warn')],
      amount: daily !== null ? `${lei(daily)} pe zi` : money(campaign.spend, campaign.currency),
      meta: joined(str(campaign.inceput) ? `din ${dayWord(str(campaign.inceput), where.now)}` : null, str(campaign.platform)),
      ask: `Reclama „${name}”: cât a cheltuit, ce a adus și merită continuată? Nu schimba nimic până nu confirm.`,
    }
  })
}

export function emailRows(data: unknown, where: Where): Row[] {
  return rowsIn(data, 'campaigns')
    .filter(mail => mail.subject !== undefined || mail.totalRecipients !== undefined)
    .map(mail => {
      const name = str(mail.name) ?? str(mail.subject) ?? 'Email'
      const sent = count(mail.totalSent)
      const opened = count(mail.totalOpened)
      return {
        key: `email-${wholeId(mail.id)}`,
        lead: str(mail.sentAt) ? dayWord(str(mail.sentAt), where.now) : undefined,
        title: name,
        chips: [mail.status === 'sent' ? chip('Trimis', 'good') : mail.status === 'scheduled' ? chip('Programat', 'info') : chip(str(mail.status) ?? 'Ciornă')],
        meta: sent > 0 ? `${sent} trimise · ${opened} deschise (${Math.round((opened / sent) * 100)}%)` : `${count(mail.totalRecipients)} destinatari`,
        ask: `Emailul „${name}”: cum a mers și ce ai schimba la următorul?`,
      }
    })
}

// ── Approvals, stock, products ──────────────────────────────────────

const REQUEST: Record<string, string> = {
  return: 'Retur',
  house: 'Din partea casei',
  discount: 'Reducere',
  customer: 'Client pe notă',
  transfer_table: 'Mutare de masă',
  transfer_employee: 'Predare de mese',
  transfer_employee_request: 'Predare de mese',
  transfer_items_request: 'Mutare de produse',
  split_bill: 'Împărțire notă',
  cash_operation: 'Operațiune de numerar',
  unlock_table: 'Deblocare masă',
  storno_decision: 'Stornare',
  payment_confirmation: 'Confirmare plată',
}

// What a manager is asked to approve, without the stream of ordinary payments.
export const APPROVAL_TYPES = ['return', 'house', 'discount', 'transfer_table', 'transfer_employee_request', 'transfer_items_request', 'cash_operation', 'unlock_table', 'storno_decision'] as const

export function requestRows(data: unknown, where: Where): Row[] {
  return rowsIn(data, 'requests').map(request => {
    const kind = REQUEST[String(request.type)] ?? str(request.type) ?? 'Cerere'
    const who = str(request.employeeName)
    const table = str(request.tableName)
    const status = str(request.status)
    return {
      key: `cerere-${wholeId(request.id)}`,
      lead: kind,
      title: oneLine(str(request.reason), 80) || (table ? `Masa ${table}` : 'fără motiv scris'),
      chips: status === 'approved' ? [chip('Aprobată', 'good')] : status === 'rejected' ? [chip('Respinsă', 'bad')] : [],
      meta: joined(who, table ? `masa ${table}` : null, str(request.createdAt) ? stamp(str(request.createdAt), where.now) : null),
      ask: `Cererea de aprobare „${kind}”${who ? ` de la ${who}` : ''} (cererea ${wholeId(request.id)}): arată-mi ce cere și ce recomanzi. Nu aproba nimic până nu confirm.`,
    }
  })
}

export function stockRows(data: unknown, where: Where): Row[] {
  return rowsIn(data, 'products')
    .filter(product => product.productName !== undefined || product.totalQtyOnHand !== undefined)
    .map(product => {
      const name = str(product.productName) ?? str(product.name) ?? 'Produs'
      const have = num(product.totalQtyOnHand ?? product.qtyOnHand) ?? 0
      const least = num(product.minStock) ?? 0
      const unit = str(product.unit) ?? ''
      const chips: Chip[] = []
      if (have < 0) chips.push(chip('Pe minus', 'bad'))
      else if (least > 0 && have < least) chips.push(chip('Sub minim', 'warn'))
      return {
        key: `stoc-${wholeId(product.productId)}`,
        title: name,
        chips,
        amount: `${String(Math.round(have * 1000) / 1000).replace('.', ',')} ${unit}`.trim(),
        meta: least > 0 ? `minim ${String(least).replace('.', ',')} ${unit}`.trim() : undefined,
        link: wholeId(product.productId) ? pageAt(where, `/stock-movements?tab=timeline&timelineProducts=${wholeId(product.productId)}`) : null,
        ask: `Produsul „${name}” are ${have} ${unit} în stoc${least > 0 ? `, sub minimul de ${least}` : ''}: de ce și cât ar trebui comandat?`,
      }
    })
}

const PRODUCT_KIND: Record<string, string> = { raw_material: 'materie primă', finished_good: 'produs finit', wip: 'semipreparat', service: 'serviciu', merchandise: 'marfă' }

export function productRows(data: unknown, where: Where): Row[] {
  return rowsIn(data, 'products')
    .filter(product => product.name !== undefined && (product.sku !== undefined || product.productType !== undefined))
    .map(product => {
      const name = str(product.name) ?? 'Produs'
      const price = num(product.receptionPrice)
      return {
        key: `produs-${wholeId(product.id)}`,
        lead: str(product.sku) && product.sku !== product.name ? (str(product.sku) as string) : undefined,
        title: name,
        chips: product.active === false || product.status === 'inactive' ? [chip('Inactiv')] : [],
        amount: price !== null && price > 0 ? lei(price) : undefined,
        meta: joined(str(product.categoryName), PRODUCT_KIND[String(product.productType)] ?? null, str(product.unit), str(product.supplierName)),
        ask: `Produsul „${name}”: arată-mi fișa lui (preț, rețetă, alergeni, stoc) și ce îi lipsește.`,
      }
    })
}

export function menuRows(data: unknown, where: Where): Row[] {
  return rowsIn(data, 'items')
    .filter(item => item.price !== undefined && item.name !== undefined)
    .map(item => ({
      key: `meniu-${wholeId(item.id)}`,
      title: str(item.name) ?? 'Articol',
      chips: item.available === false || item.status === 'sold_out' ? [chip('Epuizat', 'warn')] : item.active === false || item.status === 'inactive' ? [chip('Scos din meniu')] : [],
      amount: money(item.price, 'RON'),
      meta: joined(str(item.categoryName), str(item.gramaj)),
      ask: `Articolul „${str(item.name) ?? ''}” din meniu: arată-mi prețul, rețeta și cât s-a vândut luna aceasta.`,
    }))
}

export function supplierRows(data: unknown, where: Where): Row[] {
  return rowsIn(data, 'suppliers')
    .filter(supplier => supplier.name !== undefined && (supplier.taxId !== undefined || supplier.paymentTerms !== undefined))
    .map(supplier => ({
      key: `furnizor-${wholeId(supplier.id)}`,
      lead: str(supplier.taxId) ?? undefined,
      title: str(supplier.name) ?? 'Furnizor',
      chips: supplier.active === false ? [chip('Inactiv')] : [],
      meta: joined(str(supplier.category), str(supplier.city), str(supplier.paymentTerms), str(supplier.leadTime) ? `livrare ${supplier.leadTime}` : null),
      ask: `Furnizorul „${str(supplier.name) ?? ''}”: ce am cumpărat de la el, cât îi datorez și ce comenzi sunt deschise?`,
    }))
}

// ── A card under a Symbai read ──────────────────────────────────────

export type Card = { title: string; rows: Row[]; link: string | null }

const CARDS: Record<string, { title: string; rows: (data: unknown, where: Where) => Row[]; path?: string }> = {
  list_deals: { title: 'Oportunități', rows: dealRows, path: '/sales-crm' },
  list_sales_quotes: { title: 'Oferte', rows: quoteRows, path: '/sales-crm' },
  get_crm_workspace: { title: 'De făcut în vânzări', rows: followUpRows, path: '/sales-crm' },
  get_crm_meeting_agenda: { title: 'Întâlniri', rows: meetingRows, path: '/sales-crm' },
  list_tasks: { title: 'Sarcini', rows: taskRows, path: '/my-tasks' },
  list_service_projects: { title: 'Proiecte', rows: projectRows },
  list_social_posts: { title: 'Postări', rows: postRows },
  list_ad_campaigns: { title: 'Reclame', rows: campaignRows, path: '/ad-campaigns' },
  list_email_campaigns: { title: 'Emailuri către clienți', rows: emailRows },
  list_operation_requests: { title: 'Cereri de aprobat', rows: requestRows },
  get_stock_levels: { title: 'Stoc', rows: stockRows },
  search_products_db: { title: 'Produse', rows: productRows },
  list_menu_items: { title: 'Meniu', rows: menuRows },
  list_suppliers: { title: 'Furnizori', rows: supplierRows },
}

// What a read of Symbai brought, as the rows of a card; null for a tool the mod draws no card for.
export function cardOf(tool: string, data: unknown, where: Where): Card | null {
  const kind = CARDS[tool]
  if (!kind || data === null || data === undefined) return null
  const rows = kind.rows(data, where)
  if (rows.length === 0) return null
  const own = data && typeof data === 'object' && !Array.isArray(data) ? str((data as Record<string, any>).link) : null
  return { title: kind.title, rows, link: own ?? (kind.path ? pageAt(where, kind.path) : null) }
}
