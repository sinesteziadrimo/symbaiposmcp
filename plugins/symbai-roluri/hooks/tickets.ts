import type { EngineInterface as Api } from 'claude-code'

import { chip, str, wholeId } from './base'
import type { Chip, Ticket } from '../types'

// "T-2026-0077", as Symbai numbers a ticket, and "Q-2026-0001", an offer: letters, the year, the count of that year.
const NUMBER = '[A-Z]{1,5}-\\d{4}-\\d{3,7}'
const ONE_NUMBER = new RegExp(`^${NUMBER}$`)
// A number standing by itself: not the tail of a longer word or code. The character before it is captured
// and written back, so no lookbehind is needed.
const STANDING = `(^|[^A-Za-z0-9-])(${NUMBER})(?![A-Za-z0-9-])`
const ANY_NUMBER = new RegExp(STANDING, 'g')
const FIRST_NUMBER = new RegExp(STANDING)
// What a reply's text must hold before it is worth a closer look.
const MAYBE_NUMBER = new RegExp(NUMBER)

const CACHE_KEY = 'tichete:cunoscute'
const LINKS_KEY = 'coduri:pagini'
const CACHE_MAX = 400

// ── Tickets out of an answer ────────────────────────────────────────

// The ticket's own page: the list answers only where the service desk is, so the ticket is named on it.
// The brand goes along: a person with several firms would otherwise land on the one they last used.
export function ticketUrl(base: string | null, id: number, brandId: number | null): string | null {
  if (!base || !/^https?:\/\//.test(base)) return null
  const page = (base.split('?')[0] ?? base).split('#')[0] ?? base
  return `${page}?ticket=${id}${brandId ? `&brand=${brandId}` : ''}`
}

export function toTicket(server: string, brandId: number | null, raw: unknown, listLink: string | null): Ticket | null {
  if (!raw || typeof raw !== 'object') return null
  const one = raw as Record<string, any>
  const id = wholeId(one.id)
  const number = str(one.number)
  if (!id || !number || !ONE_NUMBER.test(number) || typeof one.subject !== 'string') return null
  const brand = wholeId(one.brandId) || brandId
  return {
    server,
    brandId: brand,
    id,
    number,
    subject: str(one.subject) ?? '(fără subiect)',
    status: str(one.status) ?? '',
    priority: str(one.priority) ?? '',
    kind: str(one.type) ?? str(one.kind) ?? '',
    customer: str(one.customerName) ?? str(one.customer),
    requester: str(one.requesterName) ?? str(one.requesterEmail) ?? str(one.requester),
    assignee: str(one.assigneeName) ?? str(one.assignee),
    team: str(one.teamName) ?? str(one.team),
    asset: str(one.assetName) ?? str(one.asset),
    responseSla: str(one.responseSla),
    resolutionSla: str(one.resolutionSla),
    resolutionDueAt: str(one.resolutionDueAt),
    openedAt: str(one.openedAt),
    isMajor: one.major === true || one.isMajor === true,
    link: ticketUrl(str(one.link) ?? listLink, id, brand),
  }
}

// Every ticket an answer holds: a list's rows, a ticket's own page, one a write just made or changed.
export function ticketsOf(server: string, brandId: number | null, body: Record<string, any> | null): Ticket[] {
  if (!body || body.success === false) return []
  const data = body.data && typeof body.data === 'object' ? body.data : body
  const link = str(data.link)
  const rows: unknown[] = Array.isArray(data.tickets) ? data.tickets : [data, data.ticket]
  const found: Ticket[] = []
  for (const row of rows) {
    const ticket = toTicket(server, brandId, row, link)
    if (ticket && !found.some(one => one.id === ticket.id)) found.push(ticket)
  }
  return found
}

// ── What the mod has met so far, kept for the links ─────────────────

// Module values on purpose: every reply's row reads them while it is drawn, and a value in $.state would
// draw each of those rows again whenever one ticket is learned. $.store keeps them across reloads and sessions.
// Kept by firm and number: two firms number their tickets the same way, and one's must never be shown as the other's.
const known = new Map<string, Ticket>()
// Other things that go by such a number and have a page: an offer, a problem, a change.
const pages = new Map<string, string>()
let isLoaded = false
// The firm the person works in: whose ticket a bare number means when two firms have it.
let preferred: string | null = null

const keyOf = (server: string, number: string): string => `${server}|${number.trim().toUpperCase()}`

export function preferFirm(server: string | null): void {
  preferred = server
}

function asStored(raw: unknown): Ticket | null {
  if (!raw || typeof raw !== 'object') return null
  const one = raw as Ticket
  if (typeof one.server !== 'string' || typeof one.number !== 'string' || !ONE_NUMBER.test(one.number) || !wholeId(one.id)) return null
  return one
}

export async function ensureLoaded($: Api): Promise<void> {
  if (isLoaded) return
  isLoaded = true
  const stored = await $.store.get(CACHE_KEY).catch(() => null)
  if (Array.isArray(stored)) {
    for (const raw of stored) {
      const ticket = asStored(raw)
      if (ticket && !known.has(keyOf(ticket.server, ticket.number))) known.set(keyOf(ticket.server, ticket.number), ticket)
    }
  }
  const links = await $.store.get(LINKS_KEY).catch(() => null)
  if (links && typeof links === 'object' && !Array.isArray(links)) {
    for (const [key, url] of Object.entries(links as Record<string, unknown>)) {
      const cut = key.lastIndexOf('|')
      if (cut > 0 && ONE_NUMBER.test(key.slice(cut + 1)) && typeof url === 'string' && /^https?:\/\//.test(url) && !pages.has(key)) pages.set(key, url)
    }
  }
}

export async function remember($: Api, tickets: readonly Ticket[]): Promise<void> {
  if (tickets.length === 0) return
  await ensureLoaded($)
  for (const ticket of tickets) {
    // A list's row knows less than the ticket's own page did: keep the link already learned.
    const key = keyOf(ticket.server, ticket.number)
    const before = known.get(key)
    known.delete(key)
    known.set(key, ticket.link || !before ? ticket : { ...ticket, link: before.link })
  }
  while (known.size > CACHE_MAX) known.delete(known.keys().next().value as string)
  await $.store.set(CACHE_KEY, [...known.values()]).catch(() => undefined)
}

// A number with a page that is not a ticket: "Q-2026-0001" and where the offer opens, in the firm it was read from.
export async function rememberPages($: Api, server: string, found: readonly { code: string; url: string | null }[]): Promise<void> {
  const fresh = found.filter(one => one.url !== null && ONE_NUMBER.test(one.code) && pages.get(keyOf(server, one.code)) !== one.url)
  if (fresh.length === 0) return
  await ensureLoaded($)
  for (const one of fresh) {
    pages.delete(keyOf(server, one.code))
    pages.set(keyOf(server, one.code), one.url as string)
  }
  while (pages.size > CACHE_MAX) pages.delete(pages.keys().next().value as string)
  await $.store.set(LINKS_KEY, Object.fromEntries(pages)).catch(() => undefined)
}

// The one a bare number means: the only firm that has it, or the firm the person works in when several do.
function pickFirm<T>(found: readonly { server: string; value: T }[]): T | null {
  const only = found.length === 1 ? found[0] : undefined
  if (only) return only.value
  return found.find(one => one.server === preferred)?.value ?? null
}

// A ticket by its number: in the firm named, or, for a bare number, in the one firm it can mean.
export function ticketOf(number: string, server?: string | null): Ticket | null {
  const code = number.trim().toUpperCase()
  if (server) return known.get(keyOf(server, code)) ?? null
  const found: { server: string; value: Ticket }[] = []
  for (const ticket of known.values()) if (ticket.number === code) found.push({ server: ticket.server, value: ticket })
  return pickFirm(found)
}

export const pageOf = (number: string): string | null => {
  const code = number.trim().toUpperCase()
  const ticket = ticketOf(code)
  if (ticket) return ticket.link
  const found: { server: string; value: string }[] = []
  for (const [key, url] of pages) if (key.endsWith(`|${code}`)) found.push({ server: key.slice(0, key.lastIndexOf('|')), value: url })
  return pickFirm(found)
}

export const numberIn = (text: string | null | undefined): string | null => (text ? (FIRST_NUMBER.exec(text.toUpperCase())?.[2] ?? null) : null)

// The ticket a link to its page names: the same host and the same ?ticket= as a link the mod wrote.
export function ticketOfUrl(href: string | null | undefined): Ticket | null {
  if (!href) return null
  const match = /^(https?:\/\/[^/?#]+)[^?#]*\?(?:[^#]*&)?ticket=(\d+)/.exec(href)
  if (!match) return null
  const origin = match[1] ?? ''
  const id = Number(match[2])
  for (const ticket of known.values()) {
    if (ticket.id === id && origin.length > 0 && ticket.link?.startsWith(origin)) return ticket
  }
  return null
}

export const mayHoldNumber = (text: string): boolean => MAYBE_NUMBER.test(text)

// A reply's text with each number it names turned into a link to that thing's page. Code, links already written
// and bare addresses stay as they are; a number the mod has not met stays plain, since it has no page to go to.
export function linkify(text: string, urlOf: (number: string) => string | null = pageOf): string {
  const kept = /```[\s\S]*?(?:```|$)|`[^`\n]*`|!?\[[^\]\n]*\]\([^)\n]*\)|<https?:[^>\s]+>|https?:\/\/[^\s)>\]]+/g
  const linked = (part: string): string =>
    part.replace(ANY_NUMBER, (whole: string, lead: string, number: string) => {
      const url = urlOf(number)
      return url ? `${lead}[${number}](${url})` : whole
    })
  let out = ''
  let from = 0
  for (const match of text.matchAll(kept)) {
    out += linked(text.slice(from, match.index)) + match[0]
    from = (match.index ?? 0) + match[0].length
  }
  return out + linked(text.slice(from))
}

// ── Words and colours, as the service desk's own pages use them ─────

const STATUS: Record<string, Chip> = {
  open: chip('Nou', 'info'),
  in_progress: chip('În lucru', 'work'),
  waiting_customer: chip('Așteaptă clientul', 'warn'),
  resolved: chip('Rezolvat', 'good'),
  closed: chip('Închis', 'plain'),
  cancelled: chip('Anulat', 'plain'),
}

const PRIORITY: Record<string, Chip> = {
  urgent: chip('Urgentă', 'bad'),
  high: chip('Ridicată', 'high'),
  medium: { label: 'Medie', bg: '#F1F5F9', fg: '#334155' },
  low: { label: 'Scăzută', bg: '#F8FAFC', fg: '#64748B' },
}

const SLA: Record<string, Chip> = {
  breached: chip('Termen depășit', 'bad'),
  missed: chip('Termen ratat', 'bad'),
  at_risk: chip('Se apropie termenul', 'warn'),
  due_soon: chip('Se apropie termenul', 'warn'),
  on_track: chip('În grafic', 'good'),
  met: chip('Termen respectat', 'good'),
  paused: chip('Termen suspendat', 'plain'),
}

const MAJOR = chip('Incident major', 'bad')
const OPEN_STATUSES = new Set(['open', 'in_progress', 'waiting_customer'])

// A ticket's labels in the order the service desk shows them: major, status, priority, the deadline's state.
export function ticketChips(ticket: Ticket): Chip[] {
  const chips: Chip[] = []
  if (ticket.isMajor) chips.push(MAJOR)
  if (ticket.status) chips.push(STATUS[ticket.status] ?? chip(ticket.status))
  const priority = PRIORITY[ticket.priority]
  if (priority) chips.push(priority)
  // The resolution deadline's state, shown only while the ticket is still open, as the list does.
  const sla = OPEN_STATUSES.has(ticket.status) && ticket.resolutionSla ? SLA[ticket.resolutionSla] : undefined
  if (sla) chips.push(sla)
  return chips
}

export const kindLabel = (ticket: Ticket): string => (ticket.kind === 'incident' ? 'Incident' : ticket.kind === 'request' ? 'Cerere' : '')

export const whoOf = (ticket: Ticket): string => ticket.customer ?? ticket.requester ?? 'Fără client'

export const VIEWS: readonly { value: string; label: string; empty: string }[] = [
  { value: 'mine', label: 'Ale mele', empty: 'Nu ai niciun tichet deschis pe numele tău.' },
  { value: 'unassigned', label: 'Nerepartizate', empty: 'Niciun tichet nerepartizat.' },
  { value: 'breached', label: 'Termen depășit', empty: 'Niciun tichet cu termenul depășit.' },
  { value: 'all', label: 'Toate deschise', empty: 'Niciun tichet deschis.' },
]

// What a test starts from: nothing learned.
export function resetTicketsForTest(): void {
  known.clear()
  pages.clear()
  isLoaded = false
  preferred = null
}
