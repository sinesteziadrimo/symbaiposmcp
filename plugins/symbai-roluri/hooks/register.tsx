import { atom, read, update } from 'claude-code'
import type { EngineInterface as Api, Register } from 'claude-code'

import { PANE, bar, bodyOf, companyOf, errorOf, oneLine, stamp, str, toneColor, whole, wholeId } from './base'
import {
  chooseBooks,
  chooseBrand,
  chooseMode,
  chooseServer,
  closeTicket,
  colorWanted,
  findTicket,
  forgetTarget,
  loadBoard,
  modeForPrompt,
  openTicket,
  originFor,
  sawFirm,
  sawLink,
  setBandHidden,
  setChoosing,
  setOptions,
  syncBandHidden,
  wake,
} from './board'
import { makeColors } from './make-colors.js'
import { MODES, MODE_IDS, SHARED_GUIDE, actionsFor, modeNamed } from './modes'
import type { Action } from './modes'
import { cardOf, ticketMeta } from './rows'
import type { Card } from './rows'
import { ensureLoaded, kindLabel, linkify, mayHoldNumber, numberIn, pageOf, remember, ticketChips, ticketOf, ticketOfUrl, ticketsOf, whoOf } from './tickets'
import type { Board, Chip, ModeId, Row, Section, Ticket } from '../types'

const board = atom({ plugin: 'symbai-roluri', key: 'board' } as const, null)
const detail = atom({ plugin: 'symbai-roluri', key: 'detail' } as const, null)
const isBandHidden = atom({ plugin: 'symbai-roluri', key: 'isBandHidden' } as const, false)
const isChoosing = atom({ plugin: 'symbai-roluri', key: 'isChoosing' } as const, false)
const askRound = atom({ plugin: 'symbai-roluri', key: 'askRound' } as const, 0)

// How many lines a card under a tool call lists before it says how many more there are.
const CARD_ROWS = 6
const THREAD_ROWS = 5
const PAINT_KEY = 'culoare:pusa'

// What each call of the model's brought, by the call's id: what its row in the transcript draws.
// Lost with a reload; the row then reads it again from the call's own stored result.
const ticketsByCall = new Map<string, { server: string; number: string }[]>()
const cardsByCall = new Map<string, Card>()
// True once the model changed something in Symbai this turn: the pane is read again when the turn ends, once.
let isDirty = false

type Elements = Record<'Box' | 'Text' | 'Button' | 'Link' | 'Input', any>

// ── A call the model made on a firm's Symbai ────────────────────────

// Straight, or through the catalog's citeste_tool / ruleaza_tool.
function callOf(tool: string, input: unknown): { server: string; name: string; args: Record<string, any>; isWrite: boolean } | null {
  if (!tool.startsWith('mcp__symbai')) return null
  const cut = tool.lastIndexOf('__')
  if (cut <= 5) return null
  const server = tool.slice(5, cut)
  const short = tool.slice(cut + 2)
  const given = input && typeof input === 'object' ? (input as Record<string, any>) : {}
  if (short === 'citeste_tool' || short === 'ruleaza_tool') {
    const name = str(given.nume)
    if (!name) return null
    const args = given.argumente && typeof given.argumente === 'object' ? given.argumente : {}
    return { server, name, args, isWrite: short === 'ruleaza_tool' }
  }
  // A change goes through `ruleaza_tool`; a tool called by its own name reads.
  return { server, name: short, args: given, isWrite: false }
}

function kept<T>(map: Map<string, T>, id: string, value: T): void {
  map.set(id, value)
  while (map.size > 200) map.delete(map.keys().next().value as string)
}

// ── Asking Claude, from a press ─────────────────────────────────────

async function send($: Api, text: string): Promise<void> {
  const wanted = text.trim()
  if (wanted.length > 0) await $.prompt.submit({ text: wanted })
}

async function act($: Api, action: Action): Promise<void> {
  if (action.isSent) await send($, action.text)
  else await $.prompt.fill({ text: action.text, mode: 'insert' })
}

async function showPane($: Api): Promise<void> {
  await $.ui.open({ id: PANE, title: 'Symbai', focus: true })
  await loadBoard($)
}

async function showTicket($: Api, ticket: Pick<Ticket, 'server' | 'brandId' | 'id' | 'number'>): Promise<void> {
  await $.ui.open({ id: PANE, title: 'Symbai', focus: true })
  await openTicket($, ticket)
}

async function backToBoard($: Api): Promise<void> {
  await closeTicket($)
  const now = await read($, board)
  if (!now || now.loadedAt === 0) await loadBoard($)
}

// A request about the ticket shown, handed to Claude with the ticket already named.
async function askAbout($: Api, text: string): Promise<void> {
  const now = await read($, detail)
  const wanted = text.trim()
  if (!now || wanted.length === 0) return
  const { number, server, brandId, id } = now.ticket
  await $.prompt.submit({ text: `Tichetul ${number} din Service Desk (conexiunea ${server}${brandId ? `, brandId ${brandId}` : ''}, ticketId ${id}): ${wanted}` })
  await update($, askRound, round => (round ?? 0) + 1)
}

async function pressRow($: Api, row: Row): Promise<void> {
  if (row.ticket) await showTicket($, row.ticket)
  else if (row.ask) await send($, row.ask)
}

// The app's accent takes the mode's colour, where the app draws a look: once per mode, and off when the person says so.
let painted: string | null = null

async function paint($: Api): Promise<void> {
  try {
    if (!colorWanted()) {
      if ((await $.store.get(PAINT_KEY)) === true) {
        await $.theme.clear()
        await $.store.set(PAINT_KEY, false)
      }
      painted = null
      return
    }
    const now = await read($, board)
    if (!now || (now.loadedAt === 0 && now.source === 'implicit')) return
    const mode = MODES[now.mode]
    if (painted === mode.id) return
    const set = await $.theme.set({ colors: makeColors({ label: `Symbai · ${mode.label}`, roles: { accent: mode.color } }).theme })
    painted = mode.id
    if (set.isDrawn) await $.store.set(PAINT_KEY, true)
  } catch {
    // A surface that draws no look keeps its own.
  }
}

async function refresh($: Api, force = false): Promise<void> {
  await wake($, force)
  await paint($)
}

async function pickMode($: Api, mode: ModeId | 'auto'): Promise<void> {
  await chooseMode($, mode)
  await paint($)
}

// How Claude is told to answer a person who works in this mode.
const guideOf = (mode: ModeId, firm: string | null, role: string | null): string =>
  `Modul de lucru al omului în Symbai: ${MODES[mode].label}${firm ? `, la ${firm}` : ''}${role ? ` (rol: ${role})` : ''}. ${MODES[mode].guide}`

// ── Drawing ─────────────────────────────────────────────────────────

function chipEl(ui: Elements, chip: Chip) {
  const { Text } = ui
  return (
    <Text backgroundColor={chip.bg} color={chip.fg}>
      {' '}
      {chip.label}{' '}
    </Text>
  )
}

const chipsEl = (ui: Elements, chips: readonly Chip[] | undefined) => (chips ?? []).map(chip => chipEl(ui, chip))

function rowEl(ui: Elements, $: Api, row: Row, key: string, color: string, room: number) {
  const { Box, Button, Link, Text } = ui
  const head = [
    row.lead ? (
      <Text color={color} bold>
        {row.lead}{' '}
      </Text>
    ) : (
      ''
    ),
    <Text bold>{oneLine(row.title, room)}</Text>,
    row.amount ? <Text> · {row.amount}</Text> : '',
  ]
  const hasSecond = (row.chips?.length ?? 0) > 0 || Boolean(row.meta) || Boolean(row.link)

  return (
    <Box key={key} flexDirection="column">
      {row.ticket || row.ask ? (
        <Button key={`${key}-press`} plain onPress={() => pressRow($, row)}>
          {head}
        </Button>
      ) : (
        <Text>{head}</Text>
      )}
      {hasSecond && (
        <Box flexDirection="row" gap={1} flexWrap="wrap">
          {chipsEl(ui, row.chips)}
          {row.meta ? <Text dimColor>{row.meta}</Text> : ''}
          {row.link ? <Link href={row.link}>deschide ↗</Link> : ''}
        </Box>
      )}
    </Box>
  )
}

function sectionEl(ui: Elements, $: Api, section: Section, color: string, room: number) {
  const { Box, Button, Link, Text } = ui
  const id = section.id
  const top = Math.max(1, ...(section.bars ?? []).map(one => one.value))
  const wide = Math.max(8, Math.min(24, Math.max(...(section.bars ?? []).map(one => one.label.length), 8)))
  const isEmpty = !section.tiles?.length && !section.bars?.length && !section.checks?.length && !section.rows?.length

  return (
    <Box key={`part-${id}`} flexDirection="column">
      <Text color={color} bold>
        {section.title}
      </Text>

      {section.tiles && section.tiles.length > 0 && (
        <Box flexDirection="row" gap={1} flexWrap="wrap">
          {section.tiles.map(tile => {
            const figure = [
              <Text bold color={toneColor(tile.tone)}>
                {tile.value}
              </Text>,
              tile.trend ? <Text color={color}> {tile.trend}</Text> : '',
            ]
            return (
              <Box key={`tile-${id}-${tile.key}`} flexDirection="column" borderStyle="round" borderColor={color} paddingX={1}>
                <Text dimColor>{tile.label}</Text>
                {tile.ask ? (
                  <Button key={`tile-${id}-${tile.key}-ask`} plain onPress={() => send($, tile.ask ?? '')}>
                    {figure}
                  </Button>
                ) : (
                  <Text>{figure}</Text>
                )}
                {tile.note ? <Text dimColor>{tile.note}</Text> : ''}
              </Box>
            )
          })}
        </Box>
      )}

      {section.views && section.views.length > 0 && (
        <Box flexDirection="row" gap={1} flexWrap="wrap">
          {section.views.map(view => (
            <Button
              key={`view-${id}-${view.value}`}
              label={view.label}
              variant={view.value === section.view ? 'primary' : 'secondary'}
              dimColor={view.value !== section.view}
              onPress={() => loadBoard($, { view: view.value })}
            />
          ))}
        </Box>
      )}

      {(section.bars ?? []).map(one => {
        const line = [
          <Text>{oneLine(one.label, wide).padEnd(wide)} </Text>,
          <Text color={toneColor(one.tone) ?? color}>{bar(one.value, top, 12)}</Text>,
          <Text dimColor> {one.text}</Text>,
        ]
        return one.ask ? (
          <Button key={`bar-${id}-${one.key}`} plain onPress={() => send($, one.ask ?? '')}>
            {line}
          </Button>
        ) : (
          <Text>{line}</Text>
        )
      })}

      {(section.checks ?? []).map(check =>
        check.missing === 0 ? (
          <Text>
            <Text color="success">✓</Text> {check.label} <Text dimColor>complet</Text>
          </Text>
        ) : (
          <Button key={`check-${id}-${check.key}`} plain onPress={() => send($, check.fix)}>
            <Text color="warning">✗</Text> <Text>{check.label}</Text>{' '}
            <Text color="warning">
              {whole(check.missing)} {check.missing === 1 ? 'lipsește' : 'lipsesc'}
              {check.of ? ` din ${check.of}` : ''}
            </Text>
            <Text dimColor> · completează</Text>
          </Button>
        ),
      )}

      {section.rows && section.rows.length > 0 && (
        <Box flexDirection="column" gap={id === 'coada' ? 1 : 0}>
          {section.rows.map(row => rowEl(ui, $, row, `row-${id}-${row.key}`, color, room))}
        </Box>
      )}
      {(section.more ?? 0) > 0 && <Text dimColor>… și încă {section.more}</Text>}
      {isEmpty && section.empty ? <Text dimColor>{section.empty}</Text> : ''}
      {!isEmpty && section.rows && section.rows.length === 0 && section.empty && section.views ? <Text dimColor>{section.empty}</Text> : ''}
      {section.note ? <Text dimColor>{section.note}</Text> : ''}
      {section.link ? <Link href={section.link}>{section.linkLabel ?? 'Deschide în Symbai ↗'}</Link> : ''}
    </Box>
  )
}

const HOW: Record<Board['source'], string> = { ales: 'mod ales de tine', rol: 'mod ales după rolul tău din Symbai', implicit: 'mod ales după felul firmei' }

function modeButtons(ui: Elements, $: Api, current: ModeId | null) {
  const { Box, Button } = ui
  return (
    <Box flexDirection="row" gap={1} flexWrap="wrap">
      {MODE_IDS.map(id => (
        <Button key={`mode-${id}`} label={`${MODES[id].icon} ${MODES[id].label}`} variant={id === current ? 'primary' : 'secondary'} onPress={() => pickMode($, id)} />
      ))}
      <Button key="mode-auto" label="Automat, după rol" dimColor onPress={() => pickMode($, 'auto')} />
    </Box>
  )
}

export const register: Register = (on, options) => {
  setOptions(options)

  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'panou', description: 'Deschide panoul Symbai al modului tău de lucru: cifrele, listele și scurtăturile lui' })
    await $.command.register({ name: 'rol', description: 'Alege modul de lucru: manager, marketing, service, vânzări, operațional, contabil sau auto', argumentHint: 'manager' })
    await $.command.register({ name: 'tichet', description: 'Deschide în panou un tichet din Service Desk după numărul lui', argumentHint: 'T-2026-0077' })
    await ensureLoaded($).catch(() => undefined)
    await syncBandHidden($).catch(() => undefined)
    void refresh($).catch(() => undefined)

    return next(e)
  })

  on('command.run', { command: 'panou' }, async $ => {
    await showPane($)
    await paint($)
    const now = await read($, board)
    if (!now || (!now.server && !now.books)) return { text: 'Alege în panou firma cu care lucrezi.' }
    if (now.brands.length > 0) return { text: 'Firma are mai multe branduri: alege în panou unul.' }
    if (now.error) return { text: `Nu pot citi din Symbai: ${now.error}` }
    const mode = MODES[now.mode]
    const figures = now.counters.map(one => one.text).join(' · ')

    return { text: `${mode.icon} ${mode.label}${now.firm ? ` · ${now.firm}` : ''}${figures ? ` · ${figures}` : ''}` }
  })

  on('command.run', { command: 'rol' }, async ($, e) => {
    const wanted = (e.args ?? '').trim()
    if (wanted.length === 0) {
      await $.ui.open({ id: PANE, title: 'Symbai', focus: true })
      await setChoosing($, true)
      const now = await read($, board)
      if (!now || now.loadedAt === 0) await loadBoard($)

      return { text: `Modurile de lucru: ${MODE_IDS.map(id => MODES[id].label.toLowerCase()).join(', ')}, sau auto (după rolul tău din Symbai). Alege în panou sau scrie, de exemplu, /rol manager.` }
    }
    const mode = /^auto/i.test(wanted) ? 'auto' : modeNamed(wanted)
    if (!mode) return { text: `Nu cunosc modul „${wanted}”. Alege dintre: ${MODE_IDS.map(id => MODES[id].label.toLowerCase()).join(', ')} sau auto.` }
    await pickMode($, mode)
    const now = await read($, board)
    const chosen = MODES[now?.mode ?? 'manager']

    // A thread's system prompt is written at its first turn: in a chat already begun, the new way of answering
    // reaches Claude as a note beside the command's own line.
    return {
      text: mode === 'auto' ? `Modul se alege singur: acum ${chosen.label} (${HOW[now?.source ?? 'implicit']}).` : `${chosen.icon} Lucrezi în modul ${chosen.label}. ${chosen.about}`,
      context: [`De acum: ${guideOf(chosen.id, now?.firm ?? null, now?.role ?? null)}`],
    }
  })

  on('command.run', { command: 'tichet' }, async ($, e) => {
    const number = numberIn(e.args)
    if (!number) return { text: 'Scrie numărul tichetului, de exemplu: /tichet T-2026-0077' }
    try {
      const ticket = await findTicket($, number)
      if (!ticket) return { text: `Nu găsesc tichetul ${number} în firma în care lucrezi. Deschide /panou și alege firma, apoi încearcă din nou.` }
      await showTicket($, ticket)

      return { text: `${ticket.number} · ${ticket.subject} e deschis în panou.` }
    } catch (cause) {
      return { text: `Nu pot căuta tichetul ${number}: ${errorOf(cause)}` }
    }
  })

  // The servers may still be connecting when the session starts: the next prompt looks again.
  on('prompt.submit', async ($, e, next) => {
    void syncBandHidden($).catch(() => undefined)
    void refresh($).catch(() => undefined)

    return next(e)
  }).catch(($, e, next) => next(e))

  on('turn.complete', async ($, e, next) => {
    const done = await next(e)
    const changed = isDirty
    isDirty = false
    void refresh($, changed).catch(() => undefined)

    return done
  }).catch(($, e, next) => next(e))

  // How Claude answers: the same for every mode about naming things, then the mode's own way.
  on('prompt.compose', async ($, e, next) => {
    const composed = await next(e)
    const known = await modeForPrompt($)
    const sections = composed.sections.filter(one => one.id !== 'symbai-roluri:referinte' && one.id !== 'symbai-roluri:mod')
    sections.push({ id: 'symbai-roluri:referinte', scope: 'session', text: SHARED_GUIDE })
    if (known) sections.push({ id: 'symbai-roluri:mod', scope: 'session', text: guideOf(known.mode, known.firm, known.role) })

    return { sections }
  }).catch(($, e, next) => next(e))

  // What the model reads from Symbai, the mod reads too: tickets become links and cards, lists become cards.
  on('tool.call', async ($, e, next) => {
    const ran = await next(e)
    const tool = String(e.tool)
    if (!tool.startsWith('mcp__symbai') || ran.deny !== undefined || ran.isError === true) return ran
    // An MCP call's arguments lie on the event itself; some builds nest them under `input`.
    const nested = (e as unknown as Record<string, unknown>).input
    const call = callOf(tool, nested && typeof nested === 'object' ? nested : e)
    if (!call) return ran
    try {
      const body = bodyOf(ran.text ?? ran.result)
      const brandId = wholeId(call.args.brandId) || null
      const data = body?.data ?? null
      if (data && typeof data === 'object' && !Array.isArray(data)) sawLink(call.server, data.link ?? data.pageUrl)
      const tickets = call.name.includes('service_desk') ? ticketsOf(call.server, brandId, body) : []
      if (tickets.length > 0) {
        sawFirm(call.server, tickets[0]?.brandId ?? brandId)
        await remember($, tickets)
        kept(ticketsByCall, e.tool_use_id, tickets.map(one => ({ server: one.server, number: one.number })))
      } else if (body?.success !== false) {
        const card = cardOf(call.name, data, { server: call.server, brandId, origin: originFor(call.server), now: await $.clock.now() })
        if (card) kept(cardsByCall, e.tool_use_id, card)
        if (brandId) sawFirm(call.server, brandId)
      }
      if (call.isWrite) isDirty = true
    } catch {
      // A result the mod cannot read draws no card; the call itself is untouched.
    }

    return ran
  }).catch(($, e, next) => next(e))

  // A reply that names a ticket or an offer: the number becomes a link to its page.
  on('ui.render', { component: 'AssistantMessage' }, async ($, e, next) => {
    const text = e.props.text
    if (typeof text !== 'string' || !mayHoldNumber(text)) return next(e)
    await ensureLoaded($)
    const linked = linkify(text)

    return linked === text ? next(e) : next({ ...e, props: { ...e.props, text: linked } })
  }).catch(($, e, next) => next(e))

  // A read of Symbai: under its row, what it brought, as a card.
  on('ui.render', { component: 'ToolUse' }, async ($, e, next) => {
    const { tool, isRunning, isErrored, isInterrupted } = e.props
    if (isRunning || isErrored || isInterrupted || !tool.startsWith('mcp__symbai')) return next(e)
    const call = callOf(tool, e.props.input)
    if (!call) return next(e)
    await ensureLoaded($)
    const now = await $.clock.now()
    const brandId = wholeId(call.args.brandId) || null
    let tickets = (ticketsByCall.get(e.props.tool_use_id) ?? []).map(one => ticketOf(one.number, one.server)).filter((one): one is Ticket => one !== null)
    let card = cardsByCall.get(e.props.tool_use_id) ?? null
    if (tickets.length === 0 && !card) {
      const body = bodyOf(e.props.output)
      if (call.name.includes('service_desk')) {
        tickets = ticketsOf(call.server, brandId, body)
        if (tickets.some(one => ticketOf(one.number, one.server) === null)) void remember($, tickets).catch(() => undefined)
      } else if (body && body.success !== false) {
        card = cardOf(call.name, body.data ?? null, { server: call.server, brandId, origin: originFor(call.server), now })
      }
    }
    if (tickets.length === 0 && !card) return next(e)

    const ui = $.ui.resolve(e) as Elements
    const { Box, Button, Link, Text } = ui
    const row = await next(e)
    const color = MODES[(await read($, board))?.mode ?? 'service'].color
    const room = Math.max(24, (e.viewport?.columns ?? 100) - 16)

    if (tickets.length > 0) {
      const shown = tickets.slice(0, CARD_ROWS)
      const only = shown.length === 1 ? shown[0] : undefined
      return (
        <Box flexDirection="column">
          {row}
          <Box flexDirection="column" borderStyle="round" borderColor={color} paddingX={1}>
            {shown.map(ticket => (
              <Box key={`card-${ticket.id}`} flexDirection="column">
                <Box flexDirection="row" gap={1} flexWrap="wrap">
                  {ticket.link ? <Link href={ticket.link}>{ticket.number}</Link> : <Text bold>{ticket.number}</Text>}
                  <Text bold>{oneLine(ticket.subject, room)}</Text>
                </Box>
                <Box flexDirection="row" gap={1} flexWrap="wrap">
                  {chipsEl(ui, ticketChips(ticket))}
                  <Text dimColor>{ticketMeta(ticket, now)}</Text>
                </Box>
              </Box>
            ))}
            {tickets.length > shown.length && <Text dimColor>… și încă {tickets.length - shown.length}</Text>}
            <Box flexDirection="row" gap={1}>
              {only ? <Button key={`pane-${only.id}`} label="Arată în panou" dimColor onPress={() => showTicket($, only)} /> : <Button key="queue" label="Deschide panoul" dimColor onPress={() => showPane($)} />}
            </Box>
          </Box>
        </Box>
      )
    }

    const found = card as Card
    const shown = found.rows.slice(0, CARD_ROWS)
    return (
      <Box flexDirection="column">
        {row}
        <Box flexDirection="column" borderStyle="round" borderColor={color} paddingX={1}>
          <Text color={color} bold>
            {found.title}
          </Text>
          {shown.map(line => (
            <Box key={`line-${line.key}`} flexDirection="column">
              <Box flexDirection="row" gap={1} flexWrap="wrap">
                {line.lead ? (
                  <Text color={color} bold>
                    {line.lead}
                  </Text>
                ) : (
                  ''
                )}
                {line.link ? <Link href={line.link}>{oneLine(line.title, room)}</Link> : <Text bold>{oneLine(line.title, room)}</Text>}
                {line.amount ? <Text>{line.amount}</Text> : ''}
              </Box>
              {((line.chips?.length ?? 0) > 0 || line.meta) && (
                <Box flexDirection="row" gap={1} flexWrap="wrap">
                  {chipsEl(ui, line.chips)}
                  {line.meta ? <Text dimColor>{line.meta}</Text> : ''}
                </Box>
              )}
            </Box>
          ))}
          {found.rows.length > shown.length && <Text dimColor>… și încă {found.rows.length - shown.length}</Text>}
          {found.link ? <Link href={found.link}>Deschide în Symbai ↗</Link> : ''}
        </Box>
      </Box>
    )
  }).catch(($, e, next) => next(e))

  // Right-click on a ticket's link, or on a selection that names a ticket or an offer.
  on('ui.render', { component: 'ContextMenu' }, async ($, e, next) => {
    await ensureLoaded($)
    const byLink = ticketOfUrl(e.props.link?.href)
    const number = byLink?.number ?? numberIn(e.props.link?.text) ?? numberIn(e.props.selection?.text) ?? numberIn(e.props.code?.text)
    if (!number) return next(e)
    const ticket = byLink ?? ticketOf(number)
    const page = ticket?.link ?? pageOf(number)
    const isTicket = ticket !== null || /^(T|PRB|CHG|REL)-/.test(number)

    const { Box, Button, Link, Text } = $.ui.resolve(e) as Elements
    const rows = [
      page ? <Link href={page}>Deschide {number} în Symbai</Link> : null,
      ticket ? (
        <Button key="pane" onPress={() => showTicket($, ticket)}>
          Arată {number} în panou <Text dimColor>{oneLine(ticket.subject, 48)}</Text>
        </Button>
      ) : null,
      <Button key="ask" onPress={() => $.prompt.fill({ text: `Despre ${isTicket ? 'tichetul ' : ''}${number}: `, mode: 'insert' })}>
        Întreabă despre {number} <Text dimColor>Adaugă în casetă</Text>
      </Button>,
      page ? null : (
        <Button key="find" onPress={() => send($, isTicket ? `Caută în Service Desk tichetul ${number} și arată-mi-l.` : `Caută în Symbai ${number} și arată-mi-l.`)}>
          Caută {number} în Symbai <Text dimColor>Îl cere lui Claude</Text>
        </Button>
      ),
    ].filter(one => one !== null)

    return <Box flexDirection="column">{rows}</Box>
  })

  // The band above the prompt: the mode, the firm and the mode's two or three figures.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const now = await read($, board)
    if (!now || (!now.server && !now.books) || now.loadedAt === 0 || e.props.hasSurvey) return next(e)

    const { Box, Button, Text } = $.ui.resolve(e) as Elements
    const mode = MODES[now.mode]
    const first = now.counters[0]

    if (await read($, isBandHidden)) {
      return (
        <Box flexDirection="row">
          <Button key="show" plain dimColor onPress={() => setBandHidden($, false)}>
            <Text color={mode.color} bold>
              {mode.icon} {mode.label} ▸
            </Text>
            {first ? <Text color={toneColor(first.tone)}> {first.text}</Text> : ''}
          </Button>
        </Box>
      )
    }

    return (
      <Box flexDirection="row" gap={1} flexWrap="wrap">
        <Text color={mode.color} bold>
          {mode.icon} {mode.label}
        </Text>
        <Text dimColor>{now.firm ?? (now.server ? companyOf(now.server) : now.books ? companyOf(now.books) : '')}</Text>
        {now.counters.map(one => (
          <Text color={toneColor(one.tone)} bold={one.tone === 'bad' || one.tone === 'info'}>
            · {one.text}
          </Text>
        ))}
        <Button key="open" label="Deschide" variant={now.counters.some(one => one.tone === 'bad' || one.tone === 'warn') ? 'primary' : 'secondary'} onPress={() => showPane($)} />
        <Button key="hide" label="Ascunde" dimColor onPress={() => setBandHidden($, true)} />
      </Box>
    )
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const ui = $.ui.resolve(e) as Elements
    const { Box, Button, Input, Link, Text } = ui
    const one = await read($, detail)
    const now = await read($, board)
    const clock = await $.clock.now()
    const room = Math.max(24, (e.props.bodyColumns ?? 60) - 14)
    const mode = MODES[now?.mode ?? 'manager']
    const color = mode.color
    const round = await read($, askRound)

    // ── A glance, when the pane is minimized ────────────────────────────
    if (e.props.placement === 'widget') {
      return (
        <Box flexDirection="column">
          <Text color={color} bold>
            {mode.icon} {mode.label}
          </Text>
          {(now?.counters ?? []).map(count => (
            <Text color={toneColor(count.tone)}>
              {count.text}
            </Text>
          ))}
        </Box>
      )
    }

    // ── One ticket ──────────────────────────────────────────────────────
    if (one) {
      const ticket = one.ticket
      const newestFirst = [...one.messages].reverse().slice(0, THREAD_ROWS)
      const kind = kindLabel(ticket)

      return (
        <Box flexDirection="column" gap={1}>
          <Box flexDirection="column">
            <Text size="title" color={MODES.service.color} bold>
              🎫 {ticket.number}
            </Text>
            <Text bold>{ticket.subject || (one.isLoading ? 'Citesc tichetul…' : '(fără subiect)')}</Text>
          </Box>

          <Box flexDirection="row" gap={1} flexWrap="wrap">
            {chipsEl(ui, ticketChips(ticket))}
            {kind.length > 0 && <Text dimColor>{kind}</Text>}
          </Box>

          <Box flexDirection="column">
            <Text>Client: {whoOf(ticket)}</Text>
            <Text>
              Responsabil: {ticket.assignee ?? 'Nerepartizat'}
              {ticket.team ? ` · ${ticket.team}` : ''}
            </Text>
            {ticket.asset && <Text>Echipament: {ticket.asset}</Text>}
            {ticket.openedAt && (
              <Text dimColor>
                Deschis {stamp(ticket.openedAt, clock)}
                {ticket.resolutionDueAt ? ` · termen de rezolvare ${stamp(ticket.resolutionDueAt, clock)}` : ''}
              </Text>
            )}
          </Box>

          {one.error && <Text color="error">Nu pot citi tichetul: {one.error}</Text>}

          {(one.summary || one.description) && (
            <Box flexDirection="column">
              <Text dimColor>Pe scurt</Text>
              <Text>{oneLine(one.summary || one.description, 900)}</Text>
            </Box>
          )}

          {newestFirst.length > 0 && (
            <Box flexDirection="column" gap={1}>
              <Text dimColor>
                Ultimele mesaje{one.messages.length > newestFirst.length ? ` (${newestFirst.length} din ${one.messages.length})` : ''}
              </Text>
              {newestFirst.map(message => (
                <Box key={`m-${message.id}`} flexDirection="column">
                  <Text>
                    <Text bold>{message.author}</Text>
                    <Text dimColor>
                      {' '}
                      · {stamp(message.at, clock)}
                      {message.isInternal ? ' · notă internă' : message.byCustomer ? ' · client' : ''}
                    </Text>
                  </Text>
                  <Text>{oneLine(message.body, 600)}</Text>
                </Box>
              ))}
            </Box>
          )}

          <Box flexDirection="column">
            <Input key={`ask-${round}`} placeholder="Ce vrei să fac cu tichetul acesta?" rows={2} submitLabel="trimite lui Claude" onSubmit={(value: string) => askAbout($, value)} />
            <Text dimColor>Enter trimite cererea lui Claude, cu tichetul deja numit.</Text>
          </Box>

          <Box flexDirection="row" gap={1} flexWrap="wrap">
            <Button key="ask-sum" label="Rezumă-l" onPress={() => askAbout($, 'rezumă-l în câteva rânduri: ce s-a întâmplat, unde a rămas și cine așteaptă pe cine.')} />
            <Button key="ask-reply" label="Propune un răspuns" onPress={() => askAbout($, 'propune un răspuns pentru client, pe care îl trimit eu după ce îl citesc. Nu trimite nimic.')} />
            <Button key="ask-next" label="Ce e de făcut?" onPress={() => askAbout($, 'spune-mi ce e de făcut mai departe și ce termen are.')} />
          </Box>

          <Box flexDirection="row" gap={1} flexWrap="wrap">
            {ticket.link && <Link href={ticket.link}>Deschide în Symbai ↗</Link>}
            <Button key="ticket-reload" label={one.isLoading ? 'Se încarcă…' : 'Reîmprospătează'} dimColor onPress={() => openTicket($, ticket)} />
            <Button key="back" label="Înapoi la panou" dimColor onPress={() => backToBoard($)} />
          </Box>
        </Box>
      )
    }

    const title = (
      <Text size="title" color={color} bold>
        {mode.icon} {mode.label}
      </Text>
    )
    const needsBooks = now?.mode === 'contabil' && !now.books && now.bookServers.length > 1

    // ── Nothing chosen yet: the firm, among several ─────────────────────
    if (!now || (!now.server && !now.books && !needsBooks)) {
      const servers = now?.servers ?? []

      return (
        <Box flexDirection="column" gap={1}>
          <Box flexDirection="column">
            {title}
            <Text dimColor>
              {servers.length > 0
                ? 'Alege firma cu care lucrezi aici. Alegerea rămâne și pentru chaturile următoare.'
                : 'Nu văd nicio conexiune Symbai în chatul acesta. Dacă abia ai pornit, mai apasă o dată peste câteva secunde.'}
            </Text>
          </Box>
          {servers.map(server => (
            <Button key={`server-${server}`} label={companyOf(server)} onPress={() => chooseServer($, server)} />
          ))}
          <Box flexDirection="row" gap={1}>
            <Button key="find" label="Caută conexiunile" dimColor onPress={() => loadBoard($)} />
          </Box>
          <Text dimColor>Modul de lucru</Text>
          {modeButtons(ui, $, now?.mode ?? null)}
        </Box>
      )
    }

    // ── The accountant's company, among several ─────────────────────────
    if (needsBooks) {
      return (
        <Box flexDirection="column" gap={1}>
          <Box flexDirection="column">
            {title}
            <Text dimColor>Alege firma a cărei contabilitate o ții aici.</Text>
          </Box>
          {now.bookServers.map(server => (
            <Button key={`books-${server}`} label={companyOf(server)} onPress={() => chooseBooks($, server)} />
          ))}
          {modeButtons(ui, $, now.mode)}
        </Box>
      )
    }

    // ── A firm with several brands ──────────────────────────────────────
    if (now.brands.length > 0 && !(now.mode === 'contabil' && now.books)) {
      return (
        <Box flexDirection="column" gap={1}>
          <Box flexDirection="column">
            {title}
            <Text dimColor>„{now.server ? companyOf(now.server) : ''}” are mai multe branduri. Alege-l pe cel cu care lucrezi.</Text>
          </Box>
          {now.brands.map(brand => (
            <Button key={`brand-${brand.id}`} label={brand.name} onPress={() => chooseBrand($, brand)} />
          ))}
          {now.servers.length > 1 && (
            <Box flexDirection="row" gap={1}>
              <Button key="other" label="Altă firmă" dimColor onPress={() => forgetTarget($)} />
            </Box>
          )}
        </Box>
      )
    }

    // ── The mode's pane ─────────────────────────────────────────────────
    const choosing = await read($, isChoosing)
    const actions = actionsFor(now.mode, now.activities)
    const firm = now.firm ?? (now.server ? companyOf(now.server) : now.books ? companyOf(now.books) : '')

    return (
      <Box flexDirection="column" gap={1}>
        <Box flexDirection="column">
          {title}
          <Text dimColor>
            {firm}
            {now.person ? ` · ${now.person}` : ''}
            {now.role ? ` (${now.role})` : ''}
          </Text>
          <Text dimColor>{mode.about}</Text>
        </Box>

        {choosing && (
          <Box flexDirection="column">
            <Text dimColor>Alege cum lucrezi. Fiecare mod are panoul, scurtăturile și felul lui de a răspunde.</Text>
            {modeButtons(ui, $, now.mode)}
          </Box>
        )}

        <Input key={`cere-${round}`} placeholder={mode.hint} rows={2} submitLabel="trimite lui Claude" onSubmit={(value: string) => send($, value).then(() => update($, askRound, n => (n ?? 0) + 1))} />

        {now.error && <Text color="error">Nu pot citi din Symbai: {now.error}</Text>}
        {now.sections.length === 0 && !now.error && <Text dimColor>{now.isLoading ? 'Citesc din Symbai…' : 'Nu am găsit nimic de arătat pentru modul acesta la firma aleasă. Scurtăturile de mai jos merg oricum.'}</Text>}

        {now.sections.map(section => sectionEl(ui, $, section, color, room))}

        <Box flexDirection="column">
          <Text color={color} bold>
            Scurtături
          </Text>
          <Box flexDirection="row" gap={1} flexWrap="wrap">
            {actions.map(action => (
              <Button key={`act-${action.key}`} label={action.isSent ? action.label : `${action.label}…`} onPress={() => act($, action)} />
            ))}
          </Box>
        </Box>

        <Box flexDirection="column">
          <Box flexDirection="row" gap={1} flexWrap="wrap">
            <Button key="reload" label={now.isLoading ? 'Se încarcă…' : 'Reîmprospătează'} dimColor onPress={() => loadBoard($, { isForced: true })} />
            <Button key="modes" label={choosing ? 'Ascunde modurile' : 'Schimbă modul'} dimColor onPress={() => setChoosing($, !choosing)} />
            {(now.servers.length > 1 || now.brandName) && <Button key="other" label="Altă firmă" dimColor onPress={() => forgetTarget($)} />}
          </Box>
          <Text dimColor>
            {HOW[now.source]}
            {now.loadedAt > 0 ? ` · citit la ${stamp(new Date(now.loadedAt).toISOString(), clock)}` : ''}
          </Text>
        </Box>
      </Box>
    )
  })
}
