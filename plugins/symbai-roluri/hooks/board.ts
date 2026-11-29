import { atom, read, update } from 'claude-code'
import type { EngineInterface as Api } from 'claude-code'

import { PLUGIN, accountingServers, bodyOf, companyOf, errorOf, firmServers, list, str, symbaiCall, symbaiRead, wholeId } from './base'
import { MODES, fieldsOf, isMode, modeOfFirm, modeOfRole } from './modes'
import { countersOf, sectionsOf } from './sections'
import type { Ctx } from './sections'
import { ensureLoaded, preferFirm, remember, ticketOf, ticketsOf } from './tickets'
import type { Board, Brand, Detail, Message, ModeId, Section, Ticket } from '../types'

const board = atom({ plugin: 'symbai-roluri', key: 'board' } as const, null)
const detail = atom({ plugin: 'symbai-roluri', key: 'detail' } as const, null)
const isBandHidden = atom({ plugin: 'symbai-roluri', key: 'isBandHidden' } as const, false)
const isChoosing = atom({ plugin: 'symbai-roluri', key: 'isChoosing' } as const, false)

const PIN_KEY = 'firma'
const BOOKS_KEY = 'contabilitate'
const CHOICE_KEY = 'mod:ales'
const BAND_KEY = 'banda-ascunsa'
const STALE_MS = 5 * 60_000
const IDENTITY_MS = 12 * 60 * 60_000

export type Target = { server: string; brandId: number | null; brandName: string | null }

// Who is connected to a firm and what the firm is: read once, kept half a day.
type Identity = {
  at: number
  person: string | null
  personId: number | null
  activities: string[]
  brands: { id: number; name: string; domains: string[] }[]
  role: string | null
  // The mode Symbai itself suggests for this person, once the firm's version sends one.
  suggested: string | null
  // Where the firm's Symbai opens in a browser: "https://firma.symbai.app".
  origin: string | null
}

// ── The mode the person set, in the config menu or from Symbai Connect ──

let optionRol = 'auto'
let wantsColor = true

export function setOptions(options: Readonly<Record<string, unknown>> | undefined): void {
  optionRol = typeof options?.rol === 'string' && (options.rol === 'auto' || isMode(options.rol)) ? options.rol : 'auto'
  wantsColor = options?.culoare !== false
}

export const colorWanted = (): boolean => wantsColor

// Where each firm's Symbai opens in a browser, as its answers showed: what a card's rows link to.
const origins = new Map<string, string>()

export const originFor = (server: string): string | null => origins.get(server) ?? null

// A page's address met in an answer says where that firm's Symbai lives.
export function sawLink(server: string, value: unknown): void {
  const url = typeof value === 'string' ? (/^https?:\/\/[^/?#]+/.exec(value)?.[0] ?? null) : null
  if (url && !origins.has(server)) origins.set(server, url)
}

// The session's last firm, as the model's own calls showed it: where a pane opened later starts.
let lastSeen: Target | null = null
// Loads run one after another: two at once would answer each other's questions.
let queue: Promise<void> = Promise.resolve()
// How many loads have finished: a load that waited behind another finds the pane already fresh.
let doneCount = 0
// What Symbai Connect says about the mode, asked at most every few minutes.
let connectSays: { at: number; chosen: string | null; chosenAt: number; role: string | null } | null = null

// ── Small readers ───────────────────────────────────────────────────

function asTarget(raw: unknown): Target | null {
  if (!raw || typeof raw !== 'object') return null
  const one = raw as Record<string, any>
  const server = str(one.server)
  return server ? { server, brandId: wholeId(one.brandId) || null, brandName: str(one.brandName) } : null
}

const originIn = (value: unknown): string | null => {
  const url = str(value)
  return url ? (/^https?:\/\/[^/?#]+/.exec(url)?.[0] ?? null) : null
}

export async function pinnedTarget($: Api): Promise<Target | null> {
  return asTarget(await $.store.get(PIN_KEY).catch(() => null))
}

async function identityOf($: Api, server: string, now: number): Promise<Identity> {
  const key = `identitate:${server}`
  const stored = (await $.store.get(key).catch(() => null)) as Identity | null
  if (stored && typeof stored === 'object' && typeof stored.at === 'number' && now - stored.at < IDENTITY_MS && Array.isArray(stored.brands)) return stored
  const [who, brands] = await Promise.all([symbaiCall($, server, 'verifica_conexiune', {}).catch(() => null), symbaiRead($, server, 'list_brands', {}).catch(() => null)])
  const identity: Identity = {
    at: who || brands ? now : 0,
    person: str(who?.angajat?.nume),
    personId: wholeId(who?.angajat?.id) || null,
    activities: Array.isArray(who?.activitatiTooluri) ? who.activitatiTooluri.filter((one: unknown): one is string => typeof one === 'string') : [],
    brands: list(brands?.rows)
      .filter(brand => brand.active !== false && wholeId(brand.id) > 0)
      .map(brand => ({
        id: wholeId(brand.id),
        name: str(brand.name) ?? `Brandul ${wholeId(brand.id)}`,
        domains: Array.isArray(brand.businessDomains) && brand.businessDomains.length > 0 ? brand.businessDomains.map(String) : [str(brand.vertical) ?? ''].filter(one => one.length > 0),
      })),
    role: str(who?.angajat?.rol),
    suggested: str(who?.modLucruSugerat),
    origin: originIn(who?.adresaAplicatie) ?? (stored && typeof stored === 'object' ? (stored.origin ?? null) : null),
  }
  if (identity.at > 0) await $.store.set(key, identity).catch(() => undefined)
  return identity
}

async function keepIdentity($: Api, server: string, identity: Identity): Promise<void> {
  if (identity.at > 0) await $.store.set(`identitate:${server}`, identity).catch(() => undefined)
}

// The person's role in Symbai, by its name: the firm's staff list knows it.
async function roleOf($: Api, server: string, identity: Identity, brandId: number | null): Promise<string | null> {
  if (identity.role || !identity.personId || !brandId) return identity.role
  try {
    const staff = await symbaiRead($, server, 'get_staff_overview', { brandId, employeeId: identity.personId, collection: 'employees', includeDetails: true, limit: 1 })
    // Only the person's own line: another employee's role would choose the wrong mode for half a day.
    const me = list(staff.employees).find(one => wholeId(one.id) === identity.personId)
    return str(me?.role) ?? str(me?.position)
  } catch {
    return null
  }
}

// Where the firm's Symbai opens: any answer that names a page of it says so.
async function originOf($: Api, server: string, identity: Identity): Promise<string | null> {
  if (identity.origin) return identity.origin
  for (const tool of ['list_stock_count_schedules', 'list_storage_warehouses']) {
    try {
      const found = originIn((await symbaiRead($, server, tool, {})).link)
      if (found) return found
    } catch {
      // The firm may not have this page; the next answer with a link will say.
    }
  }
  return null
}

// What Symbai Connect, on this computer, says the person chose there, and when.
async function askConnect($: Api, now: number): Promise<NonNullable<typeof connectSays>> {
  if (connectSays && now - connectSays.at < STALE_MS) return connectSays
  let said: NonNullable<typeof connectSays> = { at: now, chosen: null, chosenAt: 0, role: null }
  try {
    const server = (await $.tool.list())
      .map(tool => (tool.mcp && /^mcp__symbai-.+__connection_status$/.test(tool.name) ? tool.name.slice(5, tool.name.lastIndexOf('__')) : null))
      .find((name): name is string => name !== null)
    if (server) {
      const body = bodyOf(await $.mcp.call(server, 'connection_status', {}))
      const data = (body?.data ?? body ?? {}) as Record<string, any>
      const mode = data.modLucru ?? {}
      said = { at: now, chosen: str(mode.ales), chosenAt: Number(mode.alesLa) > 0 ? Number(mode.alesLa) : 0, role: str(mode.rolSymbai) ?? str(data.licenta?.rol) }
    }
  } catch {
    // An older Connect, or none: the mode comes from the role in Symbai.
  }
  connectSays = said
  return said
}

// A choice the person made here: the mode, when, and the value the menu held once the choice was written there.
type Choice = { mode: ModeId | 'auto'; over: string; at: number }

async function storedChoice($: Api): Promise<Choice | null> {
  const raw = (await $.store.get(CHOICE_KEY).catch(() => null)) as Choice | null
  if (!raw || typeof raw !== 'object' || typeof raw.over !== 'string' || !(raw.mode === 'auto' || isMode(raw.mode))) return null
  return { mode: raw.mode, over: raw.over, at: typeof raw.at === 'number' ? raw.at : 0 }
}

// The choice made in the chat, while the menu still holds the value that choice left there. Once the menu is
// changed by hand, the menu speaks and the older choice is forgotten.
const standing = (choice: Choice | null): Choice | null => (choice && choice.over === optionRol ? choice : null)

// The mode to work in. The menu's own value, when the person set it there by hand; else the last choice made,
// here or in Symbai Connect ("auto" is a choice too); else the person's role in Symbai; last, the kind of firm.
async function resolveMode($: Api, now: number, known: { role: string | null; suggested: string | null; domains: readonly string[]; hasFirm: boolean; hasBooks: boolean }): Promise<{ mode: ModeId; source: Board['source'] }> {
  const here = standing(await storedChoice($))
  if (!here && isMode(optionRol)) return { mode: optionRol, source: 'ales' }
  const connect = await askConnect($, now)
  const chosen = connect.chosen
  const there: { mode: ModeId | 'auto'; at: number } | null = connect.chosenAt > 0 && chosen !== null && (chosen === 'auto' || isMode(chosen)) ? { mode: chosen, at: connect.chosenAt } : null
  const last = here && there ? (there.at > here.at ? there : here) : (here ?? there)
  if (last && last.mode !== 'auto') return { mode: last.mode, source: 'ales' }
  if (isMode(known.suggested)) return { mode: known.suggested, source: 'rol' }
  const byRole = modeOfRole(known.role) ?? modeOfRole(connect.role)
  if (byRole) return { mode: byRole, source: 'rol' }
  if (!known.hasFirm && known.hasBooks) return { mode: 'contabil', source: 'implicit' }
  return { mode: modeOfFirm(known.domains), source: 'implicit' }
}

// The accounting company's own name, asked once and kept: what the accountant's pane and band are titled with.
async function booksName($: Api, server: string): Promise<string> {
  const key = `contabilitate:nume:${server}`
  const kept = str(await $.store.get(key).catch(() => null))
  if (kept) return kept
  try {
    const name = str((await symbaiCall($, server, 'get_connection_identity', {})).companyName)
    if (name) {
      await $.store.set(key, name).catch(() => undefined)
      return name
    }
  } catch {
    // The connection's own name will do.
  }
  return companyOf(server)
}

// The mode to tell Claude about before the firm has been read: what the mod already knows, with no call made.
// A thread's system prompt is written once, at its first turn, so this cannot wait for the pane to load.
export async function modeForPrompt($: Api): Promise<{ mode: ModeId; firm: string | null; role: string | null } | null> {
  const now = await read($, board)
  if (now && (now.loadedAt > 0 || now.source !== 'implicit')) return { mode: now.mode, firm: now.firm, role: now.role }
  const here = standing(await storedChoice($))
  if (here && here.mode !== 'auto') return { mode: here.mode, firm: null, role: null }
  if (!here && isMode(optionRol)) return { mode: optionRol, firm: null, role: null }
  const pinned = await pinnedTarget($)
  if (!pinned) return null
  const identity = (await $.store.get(`identitate:${pinned.server}`).catch(() => null)) as Identity | null
  if (!identity || typeof identity !== 'object') return null
  const byRole = isMode(identity.suggested) ? identity.suggested : modeOfRole(identity.role)
  return byRole ? { mode: byRole, firm: pinned.brandName, role: identity.role ?? null } : null
}

// ── One load of the pane ────────────────────────────────────────────

const EMPTY: Board = {
  mode: 'manager',
  source: 'implicit',
  server: null,
  books: null,
  brandId: null,
  brandName: null,
  firm: null,
  person: null,
  role: null,
  activities: [],
  servers: [],
  bookServers: [],
  brands: [],
  view: 'mine',
  sections: [],
  counters: [],
  loadedAt: 0,
  isLoading: false,
  error: null,
}

type Wanted = { view?: string; target?: Target; books?: string; isForced?: boolean }

// Reads the firm for the mode the person works in. A firm with several brands, or a session with several
// firms, answers with the list to choose from; the choice is then kept for the next sessions.
export async function loadBoard($: Api, wanted: Wanted = {}): Promise<void> {
  const seen = doneCount
  const isPlain = !wanted.view && !wanted.target && !wanted.books && !wanted.isForced
  const run = queue.then(async () => {
    // Asked for nothing in particular, and another load finished while this one waited: the pane is fresh.
    if (isPlain && doneCount > seen) return
    await readBoard($, wanted)
    doneCount += 1
  })
  queue = run.catch(() => undefined)
  return run
}

async function readBoard($: Api, wanted: Wanted): Promise<void> {
  const before = (await read($, board)) ?? EMPTY
  const now = await $.clock.now()
  const [servers, bookServers] = await Promise.all([firmServers($), accountingServers($)])
  const pinned = wanted.target ?? (await pinnedTarget($))
  const only = servers.length === 1 ? servers[0] : undefined
  let target: Target | null = pinned && servers.includes(pinned.server) ? pinned : lastSeen && servers.includes(lastSeen.server) ? lastSeen : only ? { server: only, brandId: null, brandName: null } : null
  const keptBooks = wanted.books ?? str(await $.store.get(BOOKS_KEY).catch(() => null))
  const books = keptBooks && bookServers.includes(keptBooks) ? keptBooks : bookServers.length === 1 ? (bookServers[0] ?? null) : null
  const view = wanted.view ?? before.view

  const identity = target ? await identityOf($, target.server, now) : null
  let brands: Brand[] = []
  if (target && identity && !target.brandId) {
    const first = identity.brands[0]
    if (identity.brands.length === 1 && first) target = { ...target, brandId: first.id, brandName: first.name }
    else if (identity.brands.length > 1) brands = identity.brands.map(brand => ({ id: brand.id, name: brand.name }))
  }
  const brand = identity?.brands.find(one => one.id === target?.brandId)
  const domains = brand && brand.domains.length > 0 ? brand.domains : (identity?.activities ?? [])
  const role = target && identity && brands.length === 0 ? await roleOf($, target.server, identity, target.brandId) : (identity?.role ?? null)
  const { mode, source } = await resolveMode($, now, { role, suggested: identity?.suggested ?? null, domains, hasFirm: servers.length > 0, hasBooks: bookServers.length > 0 })
  // A number met in two firms is read as the one of the firm the person works in.
  preferFirm(target?.server ?? null)
  // The accountant's figures are the accounting company's: it is that company the pane, the band and Claude name.
  const booksFirm = mode === 'contabil' && books ? await booksName($, books) : null

  const isSame = before.server === (target?.server ?? null) && before.brandId === (target?.brandId ?? null) && before.mode === mode && before.books === books
  const shell: Board = {
    mode,
    source,
    server: target?.server ?? null,
    books,
    brandId: target?.brandId ?? null,
    brandName: target?.brandName ?? brand?.name ?? null,
    firm: booksFirm ?? brand?.name ?? target?.brandName ?? null,
    person: identity?.person ?? null,
    role,
    activities: domains,
    servers,
    bookServers,
    brands,
    view,
    sections: isSame ? before.sections : [],
    counters: isSame ? before.counters : [],
    loadedAt: isSame ? before.loadedAt : 0,
    isLoading: false,
    error: null,
  }
  // The books alone are enough for the accountant; every other mode needs the firm, and its brand.
  const canRead = mode === 'contabil' ? books !== null || (target !== null && brands.length === 0) : target !== null && brands.length === 0
  await update($, board, () => ({ ...shell, isLoading: canRead }))
  if (!canRead) return

  try {
    const origin = target && identity ? (originFor(target.server) ?? (await originOf($, target.server, identity))) : null
    if (target && origin) sawLink(target.server, origin)
    const ctx: Ctx = {
      server: target?.server ?? '',
      brandId: target?.brandId ?? null,
      origin,
      now,
      books,
      personId: identity?.personId ?? null,
      fields: fieldsOf(domains),
      view,
      memo: new Map(),
    }
    const sections: Section[] = await sectionsOf($, mode, ctx)
    if (target && identity) {
      const learned = origin ?? sections.map(section => originIn(section.link)).find(found => found !== null) ?? null
      if (learned) sawLink(target.server, learned)
      if (learned !== identity.origin || role !== identity.role) await keepIdentity($, target.server, { ...identity, origin: learned, role })
      await $.store.set(PIN_KEY, target).catch(() => undefined)
    }
    if (books) await $.store.set(BOOKS_KEY, books).catch(() => undefined)
    await update($, board, () => ({ ...shell, sections, counters: countersOf(sections), loadedAt: now, isLoading: false }))
  } catch (cause) {
    const text = errorOf(cause).slice(0, 300)
    await update($, board, now2 => ({ ...(now2 ?? shell), isLoading: false, error: text }))
  }
}

export async function chooseServer($: Api, server: string): Promise<void> {
  await update($, detail, () => null)
  await loadBoard($, { target: { server, brandId: null, brandName: null } })
}

export async function chooseBrand($: Api, brand: Brand): Promise<void> {
  const now = await read($, board)
  if (!now?.server) return
  await loadBoard($, { target: { server: now.server, brandId: brand.id, brandName: brand.name } })
}

export async function chooseBooks($: Api, server: string): Promise<void> {
  await loadBoard($, { books: server })
}

// Back to choosing: the connection when there are several, else the brand on the one there is.
export async function forgetTarget($: Api): Promise<void> {
  lastSeen = null
  await $.store.set(PIN_KEY, null).catch(() => undefined)
  await update($, detail, () => null)
  const servers = await firmServers($)
  const only = servers.length === 1 ? servers[0] : undefined
  if (only) {
    await loadBoard($, { target: { server: only, brandId: null, brandName: null } })
    return
  }
  const before = (await read($, board)) ?? EMPTY
  await update($, board, () => ({ ...EMPTY, mode: before.mode, source: before.source, servers, bookServers: before.bookServers, books: before.books, view: before.view }))
}

// The person's own choice of a mode, made in the pane or with /rol. It lands in the mod's setting too, where
// the config menu shows it, so the next sessions start the same way.
export async function chooseMode($: Api, mode: ModeId | 'auto'): Promise<void> {
  const at = await $.clock.now()
  const before = optionRol
  // Written as the menu will hold it once the setting below lands; put back if the menu refuses the write.
  await $.store.set(CHOICE_KEY, { mode, over: mode, at } satisfies Choice).catch(() => undefined)
  optionRol = mode
  await update($, isChoosing, () => false)
  await update($, detail, () => null)
  await loadBoard($, { isForced: true })
  void writeMenu($, mode, before, at)
}

async function writeMenu($: Api, mode: ModeId | 'auto', before: string, at: number): Promise<void> {
  try {
    const written = (await $.config.set({ key: `${PLUGIN}.rol`, value: mode })) as { deny?: unknown } | undefined
    if (written && written.deny !== undefined) throw new Error('refuzat')
  } catch {
    // A session where the menu cannot be written: the choice stands against the value the menu still holds.
    optionRol = before
    await $.store.set(CHOICE_KEY, { mode, over: before, at } satisfies Choice).catch(() => undefined)
  }
}

export async function setChoosing($: Api, choosing: boolean): Promise<void> {
  await update($, isChoosing, () => choosing)
}

// The band's read: only for a firm the mod can tell without asking, and no more often than every few minutes.
// A forced read asked while another was running is not run again once that one has finished.
export async function wake($: Api, force = false): Promise<void> {
  const seen = doneCount
  const run = queue.then(() => wakeNow($, force, seen))
  queue = run.catch(() => undefined)
  return run
}

async function wakeNow($: Api, force: boolean, seen: number): Promise<void> {
  if (force && doneCount > seen) return
  const now = await read($, board)
  const at = await $.clock.now()
  if (now && (now.server || now.books)) {
    if (!force && at - now.loadedAt <= STALE_MS) return
  } else {
    // Nothing read yet: read only when there is no doubt which firm, and its connection is in this session.
    const servers = await firmServers($)
    const pinned = await pinnedTarget($)
    const isClear = pinned ? servers.includes(pinned.server) : servers.length === 1 || (servers.length === 0 && (await accountingServers($)).length === 1)
    if (!isClear) return
  }
  await readBoard($, {})
  doneCount += 1
}

export const modeOf = (now: Board | null): ModeId => now?.mode ?? (isMode(optionRol) ? optionRol : 'manager')

export const colorOf = (now: Board | null): string => MODES[modeOf(now)].color

// ── One ticket, in the pane ─────────────────────────────────────────

function toMessage(raw: unknown): Message | null {
  if (!raw || typeof raw !== 'object') return null
  const one = raw as Record<string, any>
  const body = str(one.body)
  if (!body) return null
  return {
    id: wholeId(one.id),
    author: str(one.authorName) ?? (one.byCustomer === true ? 'Clientul' : one.byAi === true ? 'Asistentul' : '—'),
    at: str(one.createdAt),
    body,
    isInternal: one.isInternal === true,
    byCustomer: one.byCustomer === true,
    byAi: one.byAi === true,
  }
}

const blank = (wanted: Pick<Ticket, 'server' | 'brandId' | 'id' | 'number'>): Ticket => ({
  ...wanted,
  subject: '',
  status: '',
  priority: '',
  kind: '',
  customer: null,
  requester: null,
  assignee: null,
  team: null,
  asset: null,
  responseSla: null,
  resolutionSla: null,
  resolutionDueAt: null,
  openedAt: null,
  isMajor: false,
  link: null,
})

// A ticket's own page in the pane: what is known is shown at once, the rest is read.
export async function openTicket($: Api, wanted: Pick<Ticket, 'server' | 'brandId' | 'id' | 'number'>): Promise<void> {
  await ensureLoaded($)
  const cached = ticketOf(wanted.number, wanted.server)
  const shown: Ticket = cached && cached.id === wanted.id ? cached : blank(wanted)
  await update($, detail, () => ({ ticket: shown, description: '', summary: '', messages: [], isLoading: true, error: null }))
  const isStill = (now: Detail | null): now is Detail => now !== null && now.ticket.server === wanted.server && now.ticket.id === wanted.id
  try {
    const data = await symbaiRead($, wanted.server, 'get_service_desk_ticket', { ticketId: wanted.id, ...(wanted.brandId ? { brandId: wanted.brandId } : {}) })
    const ticket = ticketsOf(wanted.server, wanted.brandId, { data })[0] ?? shown
    await remember($, [ticket])
    const messages = (Array.isArray(data.messages) ? data.messages : []).map(toMessage).filter((one: Message | null): one is Message => one !== null)
    await update($, detail, now => (isStill(now) ? { ticket, description: str(data.description) ?? '', summary: str(data.aiSummary) ?? '', messages, isLoading: false, error: null } : now))
  } catch (cause) {
    const text = errorOf(cause).slice(0, 300)
    await update($, detail, now => (isStill(now) ? { ...now, isLoading: false, error: text } : now))
  }
}

// A ticket the mod has not met, looked up by its number in the firm the person works in.
// The service desk reads a ticket by its id alone, so the number goes through the list's search.
export async function findTicket($: Api, number: string): Promise<Ticket | null> {
  await ensureLoaded($)
  const now = await read($, board)
  const target = now?.server ? { server: now.server, brandId: now.brandId } : ((await pinnedTarget($)) ?? lastSeen)
  // The same number may be another firm's ticket: only the one of the firm the person works in is theirs.
  const cached = ticketOf(number, target?.server)
  if (cached || !target) return cached
  const found = ticketsOf(target.server, target.brandId, {
    data: await symbaiRead($, target.server, 'list_service_desk_tickets', { ...(target.brandId ? { brandId: target.brandId } : {}), search: number, status: 'all', limit: 5 }),
  }).filter(one => one.number === number)
  await remember($, found)
  return found[0] ?? null
}

export async function closeTicket($: Api): Promise<void> {
  await update($, detail, () => null)
}

// The firm the model's own call worked in: where a pane opened later starts.
export function sawFirm(server: string, brandId: number | null): void {
  if (!server.includes('accounting')) lastSeen = { server, brandId, brandName: null }
}

// ── The band's own switch, the same in every chat ───────────────────

export async function syncBandHidden($: Api): Promise<void> {
  const hidden = (await $.store.get(BAND_KEY).catch(() => undefined)) === true
  if ((await read($, isBandHidden)) !== hidden) await update($, isBandHidden, () => hidden)
}

export async function setBandHidden($: Api, hidden: boolean): Promise<void> {
  await update($, isBandHidden, () => hidden)
  await $.store.set(BAND_KEY, hidden).catch(() => undefined)
}

// What a test starts from: nothing seen, nothing in flight.
export function resetBoardForTest(): void {
  origins.clear()
  lastSeen = null
  queue = Promise.resolve()
  doneCount = 0
  connectSays = null
  optionRol = 'auto'
  wantsColor = true
}
