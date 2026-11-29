import type { EngineInterface as Api, McpToolResult } from 'claude-code'

import type { Brand, Chip, Tone } from '../types'

export const PLUGIN = 'symbai-roluri'
export const PANE = 'symbai-roluri'

// ── Small readers ───────────────────────────────────────────────────

export const str = (value: unknown): string | null => (typeof value === 'string' && value.trim().length > 0 ? value.trim() : null)

// A figure, as Symbai sends it: a number, or a decimal written as text ("1234.50").
export function num(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (typeof value !== 'string' || value.trim().length === 0) return null
  const parsed = Number(value.trim().replace(',', '.'))
  return Number.isFinite(parsed) ? parsed : null
}

export const wholeId = (value: unknown): number => {
  const id = Number(value)
  return Number.isSafeInteger(id) && id > 0 ? id : 0
}

export const count = (value: unknown): number => {
  const n = num(value)
  return n !== null && n > 0 ? Math.floor(n) : 0
}

export const list = (value: unknown): Record<string, any>[] =>
  Array.isArray(value) ? value.filter((one): one is Record<string, any> => one !== null && typeof one === 'object' && !Array.isArray(one)) : []

// The first of several spellings a field goes by that holds a value: `pick(row, 'customerName', 'customer')`.
export function pick(row: Record<string, any> | null | undefined, ...names: string[]): unknown {
  if (!row) return undefined
  for (const name of names) {
    let value: any = row
    for (const part of name.split('.')) value = value && typeof value === 'object' ? value[part] : undefined
    if (value !== undefined && value !== null && value !== '') return value
  }
  return undefined
}

export const text = (row: Record<string, any> | null | undefined, ...names: string[]): string | null => {
  const value = pick(row, ...names)
  return typeof value === 'number' ? String(value) : str(value)
}

export function errorOf(cause: unknown): string {
  return cause instanceof Error ? cause.message : String(cause)
}

function parse(source: string): Record<string, any> | null {
  const start = source.indexOf('{')
  if (start < 0) return null
  try {
    const body = JSON.parse(source.slice(start))
    return body && typeof body === 'object' && !Array.isArray(body) ? body : null
  } catch {
    return null
  }
}

const textOfBlocks = (blocks: readonly unknown[]): string =>
  blocks.map(block => (block && typeof block === 'object' && typeof (block as any).text === 'string' ? (block as any).text : '')).join('')

// A Symbai tool's answer, however it reached the mod: the text the model read, an MCP result, a stored row.
export function bodyOf(value: unknown): Record<string, any> | null {
  if (typeof value === 'string') return parse(value)
  if (Array.isArray(value)) return parse(textOfBlocks(value))
  if (!value || typeof value !== 'object') return null
  const one = value as Record<string, any>
  if (one.structuredContent && typeof one.structuredContent === 'object') return one.structuredContent
  if (Array.isArray(one.content)) return parse(textOfBlocks(one.content))
  if ('success' in one || 'data' in one) return one
  if (typeof one.text === 'string') return parse(one.text)
  return one
}

// ── Words, sums and days, the way a Romanian reader expects them ────

const grouped = (digits: string): string => digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.')

// "12.346 lei" from a thousand up, "845,50 lei" under it.
export function lei(value: number | null, currency = 'lei'): string {
  if (value === null) return '—'
  const sign = value < 0 ? '−' : ''
  const size = Math.abs(value)
  if (size >= 1000) return `${sign}${grouped(String(Math.round(size)))} ${currency}`
  const [whole = '0', cents = '00'] = size.toFixed(2).split('.')
  return `${sign}${whole}${cents === '00' ? '' : `,${cents}`} ${currency}`
}

export const whole = (value: number | null): string => (value === null ? '—' : grouped(String(Math.round(value))))

// "1 tichet", "3 tichete", "24 de tichete": a count with its noun, as Romanian says it.
export function counted(n: number, one: string, many: string): string {
  if (n === 1) return `1 ${one}`
  const tail = n % 100
  return `${grouped(String(n))} ${n >= 20 && (tail === 0 || tail >= 20) ? 'de ' : ''}${many}`
}

// "1 h 29 min" from minutes; "2 zile" once it is long.
export function span(minutes: number | null): string {
  if (minutes === null) return '—'
  const whole = Math.round(minutes)
  if (whole < 60) return `${whole} min`
  if (whole < 48 * 60) return `${Math.floor(whole / 60)} h ${whole % 60} min`
  return `${String(Math.round((whole / 1440) * 10) / 10).replace('.', ',')} zile`
}

export const percent = (value: number | null): string => (value === null ? '—' : `${String(Math.round(value * 10) / 10).replace('.', ',')}%`)

// "+12%" against the figure before; nothing when there is nothing to compare with.
export function change(now: number | null, before: number | null): { text: string; tone: Tone } | null {
  if (now === null || before === null || before === 0) return null
  const share = ((now - before) / Math.abs(before)) * 100
  const rounded = Math.round(share)
  if (rounded === 0) return { text: 'la fel', tone: 'plain' }
  return { text: `${rounded > 0 ? '+' : '−'}${Math.abs(rounded)}%`, tone: rounded > 0 ? 'good' : 'bad' }
}

const BLOCKS = '▁▂▃▄▅▆▇█'

// A series as one row of blocks: the shape of a week at a glance.
export function spark(series: readonly number[]): string {
  if (series.length === 0) return ''
  const top = Math.max(...series)
  const low = Math.min(...series, 0)
  const span = top - low
  return series.map(value => BLOCKS[span <= 0 ? 0 : Math.min(7, Math.round(((value - low) / span) * 7))] ?? '▁').join('')
}

export function bar(value: number, top: number, cells: number): string {
  const filled = top <= 0 ? 0 : Math.max(value > 0 ? 1 : 0, Math.min(cells, Math.round((value / top) * cells)))
  return '█'.repeat(filled) + '░'.repeat(Math.max(0, cells - filled))
}

const two = (part: number): string => String(part).padStart(2, '0')

// "2026-11-29" for this computer's day: the form Symbai's reports take.
export function isoDay(at: number): string {
  const day = new Date(at)
  return `${day.getFullYear()}-${two(day.getMonth() + 1)}-${two(day.getDate())}`
}

export const DAY = 24 * 60 * 60_000

export function monthStart(at: number): string {
  const day = new Date(at)
  return `${day.getFullYear()}-${two(day.getMonth() + 1)}-01`
}

const sameDay = (a: Date, b: Date): boolean => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()

// "17:35" for today, "27.11 11:21" for another day, in this computer's time.
export function stamp(value: string | null, now: number): string {
  if (!value) return ''
  const at = new Date(value)
  if (Number.isNaN(at.getTime())) return value
  const time = `${two(at.getHours())}:${two(at.getMinutes())}`
  return sameDay(at, new Date(now)) ? time : `${two(at.getDate())}.${two(at.getMonth() + 1)} ${time}`
}

// "azi", "mâine", "ieri", else "02.12": a day as people say it.
export function dayWord(value: string | null, now: number): string {
  if (!value) return ''
  const at = new Date(value.length === 10 ? `${value}T12:00:00` : value)
  if (Number.isNaN(at.getTime())) return value
  if (sameDay(at, new Date(now))) return 'azi'
  if (sameDay(at, new Date(now + DAY))) return 'mâine'
  if (sameDay(at, new Date(now - DAY))) return 'ieri'
  return `${two(at.getDate())}.${two(at.getMonth() + 1)}`
}

// True for a day or moment already behind this computer's clock.
export function isPast(value: string | null, now: number): boolean {
  if (!value) return false
  const at = new Date(value.length === 10 ? `${value}T23:59:59` : value)
  return !Number.isNaN(at.getTime()) && at.getTime() < now
}

export function oneLine(source: string | null, room: number): string {
  const flat = (source ?? '').replace(/\s+/g, ' ').trim()
  return flat.length > room ? `${flat.slice(0, Math.max(1, room - 1))}…` : flat
}

// "symbai-firma" → "firma": the name the person gave the connection.
export const companyOf = (server: string): string => (server === 'symbai' ? 'Symbai' : server.replace(/^symbai-(accounting-\d+-)?/, '').replace(/-/g, ' '))

const TONES: Record<Tone, { bg: string; fg: string }> = {
  info: { bg: '#DBEAFE', fg: '#1E40AF' },
  work: { bg: '#E0E7FF', fg: '#3730A3' },
  good: { bg: '#D1FAE5', fg: '#065F46' },
  warn: { bg: '#FEF3C7', fg: '#92400E' },
  high: { bg: '#FFEDD5', fg: '#9A3412' },
  bad: { bg: '#FEE2E2', fg: '#991B1B' },
  plain: { bg: '#E2E8F0', fg: '#334155' },
}

export const chip = (label: string, tone: Tone = 'plain'): Chip => ({ label, ...TONES[tone] })

// The colour a figure is written in, in the words every surface knows.
export const toneColor = (tone: Tone | undefined): string | undefined => (tone === 'good' ? 'success' : tone === 'bad' ? 'error' : tone === 'warn' || tone === 'high' ? 'warning' : undefined)

// ── Reading Symbai ──────────────────────────────────────────────────

export class Refusal extends Error {
  // True when Symbai says this firm or this person has no such thing: the part is left out, not shown as broken.
  readonly isAbsent: boolean
  constructor(message: string, isAbsent: boolean) {
    super(message)
    this.isAbsent = isAbsent
  }
}

// What Symbai says when a tool is not this connection's to use, or the firm does not have the module.
const ABSENT = /nu exist[ăa] (unealta|tool)|unealt[ăa] necunoscut|tool necunoscut|unknown tool|not found|nu ai (acces|permisiun|drept)|acces (refuzat|interzis)|permisiun|forbidden|nu este (activ|disponibil|permis)|nu e (activ|disponibil)|modulul|neactivat|dezactivat|not enabled|not allowed|nu face parte|nu se aplic[ăa]/i

function dataOf(result: McpToolResult): Record<string, any> {
  const body = bodyOf(result)
  if (result.isError || body?.success === false) {
    const message = str(body?.error) ?? str(body?.message) ?? (textOfBlocks(result.content).slice(0, 400) || 'Symbai a refuzat.')
    throw new Refusal(message, ABSENT.test(message) && !/brandId|locationId|Disponibile:/.test(message))
  }
  const data = body?.data ?? body ?? {}
  // A list answered bare is handed on as `{ rows, message }`, so every reader finds an object.
  return Array.isArray(data) ? { rows: data, message: str(body?.message) ?? '' } : { ...(data as Record<string, any>), message: (data as any).message ?? str(body?.message) ?? '' }
}

// One read through the firm's catalog: `citeste_tool` runs any read the connection is allowed.
// A few tools answer only when called by their own name, and say so: those are called again that way.
export async function symbaiRead($: Api, server: string, tool: string, args: Record<string, unknown>): Promise<Record<string, any>> {
  const answer = await $.mcp.call(server, 'citeste_tool', { nume: tool, argumente: args })
  if (answer.isError && /se apeleaz[ăa] DIRECT/i.test(textOfBlocks(answer.content))) return dataOf(await $.mcp.call(server, tool, args))
  return dataOf(answer)
}

// One read of a tool the connection lists by its own name (the accounting reports, the connection's identity).
export async function symbaiCall($: Api, server: string, tool: string, args: Record<string, unknown>): Promise<Record<string, any>> {
  return dataOf(await $.mcp.call(server, tool, args))
}

async function serversWith($: Api, needed: readonly string[], wanted: (server: string) => boolean): Promise<string[]> {
  const tools = new Map<string, Set<string>>()
  for (const tool of await $.tool.list()) {
    if (!tool.mcp || !tool.name.startsWith('mcp__symbai')) continue
    const cut = tool.name.lastIndexOf('__')
    if (cut <= 5) continue
    const server = tool.name.slice(5, cut)
    if (!tools.has(server)) tools.set(server, new Set())
    tools.get(server)!.add(tool.name.slice(cut + 2))
  }
  return [...tools].filter(([server, names]) => wanted(server) && needed.every(name => names.has(name))).map(([server]) => server)
}

const isAccounting = (server: string): boolean => server.includes('accounting')

// The firm connections of this session: Symbai servers that read catalog tools.
export async function firmServers($: Api): Promise<string[]> {
  return serversWith($, ['verifica_conexiune', 'citeste_tool'], server => !isAccounting(server))
}

// The accounting connections of this session, one per company.
export async function accountingServers($: Api): Promise<string[]> {
  return serversWith($, ['get_connection_identity', 'get_dashboard'], isAccounting)
}

// "Există mai multe branduri — trimite brandId. Disponibile: 1 = Una, 44 = Alta": the firms to choose from.
export function brandsOf(message: string): Brand[] {
  const cut = message.indexOf('Disponibile:')
  if (cut < 0) return []
  const found: Brand[] = []
  for (const match of message.slice(cut + 'Disponibile:'.length).matchAll(/(\d+)\s*=\s*(.+?)(?=,\s*\d+\s*=|$)/g)) {
    const id = wholeId(match[1])
    if (id) found.push({ id, name: (match[2] ?? '').trim().replace(/\.$/, '') })
  }
  return found
}
