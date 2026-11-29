import { expect, mock, test } from 'claude-code/testing'

const ME = 'symbai-roluri'
const FIRM = 'symbai-firma'
const BOOKS = 'symbai-accounting-16-firma-srl'
const PANE = 'symbai-roluri'
const START = Date.UTC(2026, 10, 29, 9, 0, 0)
const SITE = 'https://firma.symbai.app'
const DESK = `${SITE}/service-desk`
const READ = `mcp__${FIRM}__citeste_tool`

const PANE_PROPS = {
  title: 'Symbai',
  isFocused: true,
  bodyColumns: 70,
  placement: 'dock',
  scroll: { offset: 0, bodyRows: 40, contentRows: 0 },
  view: {},
} as any

const BAND_PROPS = {
  hasSurvey: false,
  isWorking: false,
  maxRows: 10,
  bodyColumns: 140,
  scroll: { offset: 0, bodyRows: 10, contentRows: 0 },
} as any

const ok = (body: unknown) => ({ value: { content: [{ type: 'text', text: JSON.stringify(body) }], isError: false } })
const refused = (message: string) => ({ value: { content: [{ type: 'text', text: message }], isError: true } })

const ticket = (id: number, over: Record<string, unknown> = {}) => ({
  id,
  number: `T-2026-00${id}`,
  subject: id === 78 ? 'PACS01: server deconectat de peste 15 minute' : 'Imprimanta de etichete nu mai citește ribonul',
  status: id === 78 ? 'open' : 'in_progress',
  priority: id === 78 ? 'urgent' : 'high',
  type: 'incident',
  customerName: id === 78 ? 'Spitalul Târgu Verde' : 'Componente Vulcan',
  assigneeName: 'Ana Pop',
  teamName: 'Teren București',
  resolutionSla: id === 78 ? 'breached' : 'on_track',
  resolutionDueAt: '2026-12-02T08:33:00.000Z',
  openedAt: '2026-11-27T09:33:00.000Z',
  major: false,
  ...over,
})

const TICKETS = { success: true, message: '2 tichete.', data: { tickets: [ticket(78), ticket(77)], link: DESK } }
const DEALS = {
  success: true,
  data: { deals: [{ id: 332, title: 'Helpdesk pentru 3 clinici', status: 'open', stage: 'Calificat', value: '50400.00', currency: 'EUR', agent: 'Monica Răducanu', expectedCloseDate: '2026-12-27T10:00:00.000Z' }], count: 1 },
}

type Call = { server: string; name: string; args: Record<string, any> }
type Firm = { role?: string; brands?: Record<string, unknown>[]; servers?: string[]; connect?: Record<string, unknown>; hasBooks?: boolean; activities?: string[] }

// What a firm answers, tool by tool. Anything else is a tool this firm does not have.
const ANSWERS: Record<string, (args: Record<string, any>, firm: Firm) => unknown> = {
  list_brands: (_, firm) => firm.brands ?? [{ id: 44, name: 'NetPro Integrator · Demo', active: true, businessDomains: firm.activities ?? ['prestator_servicii'] }],
  get_staff_overview: (args, firm) =>
    args.collection === 'employees'
      ? { employees: [{ id: 7, name: 'Ana Pop', role: firm.role ?? 'Tehnician' }] }
      : { activeEmployees: 24, upcomingShifts: 1, selfServiceAttendanceDetails: [{ employeeName: 'david Tomos', endTime: null, status: 'active' }] },
  list_stock_count_schedules: () => ({ schedules: [], link: `${SITE}/inventory-check?tab=stocktake` }),
  // Service desk
  get_service_desk_overview: () => ({
    queues: { open: 36, mine: 2, unassigned: 1, waiting: 7, breached: 22, major: 0, approval: 1 },
    lastDays: 30,
    metrics: { total: 73, avgFirstResponseMinutes: 89, avgResolutionMinutes: 963, resolutionSlaPercent: 61, satisfactionAvg: 4.59, satisfactionCount: 17 },
    equipment: { total: 276, openAlerts: 18, silent: 1, expiring: [{ id: 1, name: 'Firewall Sediu', warrantyUntil: '2026-12-10' }] },
    link: DESK,
  }),
  list_service_desk_tickets: args => ({ tickets: args.search ? TICKETS.data.tickets.filter(one => one.number === args.search) : TICKETS.data.tickets, link: DESK }),
  get_service_desk_ticket: args => ({
    ...ticket(args.ticketId),
    description: 'Afișează „Ribbon out” deși ribonul e nou.',
    aiSummary: 'Linia 2 etichetează de mână.',
    messages: [
      { id: 1, body: 'Am sunat clientul.', isInternal: true, createdAt: '2026-11-27T09:40:00.000Z', byAi: false, byCustomer: false, authorName: 'Ana Pop' },
      { id: 2, body: 'Plecăm spre voi cu un senzor de rezervă.', isInternal: false, createdAt: '2026-11-27T09:45:00.000Z', byAi: false, byCustomer: false, authorName: 'Sorin Enache' },
    ],
    link: `${DESK}?ticket=${args.ticketId}`,
  }),
  get_task_dashboard: () => ({ totaluri: { todo: 9, inProgress: 0, done: 0, overdue: 2, total: 9 } }),
  list_tasks: () => ({ sarcini: [{ id: 535320, title: 'Igienizare băi — prânz', listTitle: 'Igienizare grupuri sanitare', dueLocal: '2026-11-29 12:00', overdue: true, priority: 'medium', assignedToName: null }], total: 1 }),
  list_service_projects: () => ({ projects: [{ id: 2, name: 'Cablare structurată Corp B', code: 'CAB-USDN', status: 'active', endDate: '2026-12-21T16:00:00.000Z', progress: 42, budget: 142000, currency: 'RON' }], total: 1 }),
  // Manager
  raport_vanzari: () => ({ total: { venituri: 12340, bonuri: 87, bonMediu: 141.84 }, interval: { inCurs: true }, comparatie: { comparabila: false } }),
  vanzari_in_timp: () => ({ puncte: [9000, 11000, 8000, 14000, 12340].map((venituri, index) => ({ eticheta: `${25 + index}.11`, venituri })) }),
  top_produse: () => ({ produse: [{ produs: 'Pizza Margherita', venituri: 5400, pondereVenituri: '12.3%' }] }),
  get_pnl: () => ({ venituriNete: 240000, cogs: 76800, costPersonal: 60000, opex: 20000, profitNet: 83200, marjaNetaPct: 34.7, foodCostPct: 32, laborCostPct: 25, semafor: { foodCost: 'galben', personal: 'verde', marjaNeta: 'verde' } }),
  list_operation_requests: () => ({ total: 1, requests: [{ id: 91, type: 'discount', status: 'pending', employeeName: 'Dan Ilie', tableName: '12', reason: 'Client fidel, a așteptat mult', createdAt: '2026-11-29T08:30:00.000Z' }] }),
  list_leave_requests: () => ({ cereri: [{ id: 1 }, { id: 2 }] }),
  get_inventory_dashboard: () => ({ result: { summary: { criticalCount: 1, lowCount: 3 } } }),
  list_negative_stock: () => ({ counts: { negativeAtEnd: 2 }, pageUrl: `${SITE}/stock-movements?tab=timeline` }),
  get_end_of_day_report: () => ({ noteDeschise: { numar: 0, deIncasat: 0 }, audit: {} }),
  // Sales
  get_crm_workspace: args =>
    args.section === 'report'
      ? {
          items: [
            { status: 'open', currency: 'RON', count: 3, value: '299800.00', stage_id: 33, stage_name: 'Ofertă' },
            { status: 'open', currency: 'EUR', count: 1, value: '50400.00', stage_id: 32, stage_name: 'Calificat' },
            { status: 'won', currency: 'RON', count: 2, value: '354563.80', stage_id: 35, stage_name: 'Câștigat' },
          ],
        }
      : { items: [{ id: 2380, deal_id: 321, title: 'Trimite varianta finală', due_at: '2026-11-29T08:00:00.000Z', priority: 'medium', deal_title: 'Licențe pentru 120 de posturi', owner_name: 'Monica Răducanu' }] },
  get_crm_meeting_agenda: () => ({ meetings: [] }),
  list_deals: () => DEALS.data,
  list_sales_quotes: () => ({
    quotes: [{ id: 1, number: 'Q-2026-0001', title: 'Cablare structurată', effectiveStatus: 'sent', total: '27563.80', currency: 'RON', customer: 'Universitatea Dimitrie Neagu', dealId: 324, validUntil: '2026-12-15T21:59:00.000Z', workspacePath: `${SITE}/sales-crm?dealId=324` }],
    count: 1,
  }),
  // Marketing
  list_social_posts: args =>
    args.approvalStatus ? [] : [{ id: 300, contentPlain: 'Tu conduci. Symbai lucrează.', platforms: ['facebook', 'instagram'], status: 'scheduled', approvalStatus: 'approved', postType: 'story', scheduledAtLocal: '2026-12-04 19:00' }],
  gbp_reviews_summary: () => ({ count: 120, averageRating: 4.6, unanswered: 3, responseRate: 82, recentUnanswered: [{ authorName: 'Ioana', rating: 2, comment: 'Am așteptat mult.' }] }),
  list_ad_campaigns: () => ({ campanii: [{ id: 18, nume: 'Meniul de weekend', status: 'active', livrare: { stare: 'active' }, bugetZilnicRon: 100, inceput: '2026-11-25' }], link: `${SITE}/ad-campaigns` }),
  get_marketing_scorecard: () => ({ totalAdSpend: 2262.08, totalAttributedRevenue: 9100, blendedRoas: 4.02 }),
  get_seo_overview: () => ({ gscConnected: true, totals: { clicks: 259, impressions: 5022 }, avgPosition: 14.2 }),
  list_email_campaigns: () => [{ id: 25, name: 'Reminder de seară', subject: 'Te așteptăm', status: 'sent', totalRecipients: 3, totalSent: 3, totalOpened: 2, sentAt: '2026-11-02T18:14:43.478Z' }],
  // Operations
  get_config_status: () => ({
    status: {
      overallPercent: 49,
      totalConfigured: 24,
      totalItems: 49,
      categories: [
        { id: 'products', label: 'Produse', completionPercent: 0, priority: 'critical', items: [{ configured: false }, { configured: false }] },
        { id: 'staff', label: 'Personal', completionPercent: 100, priority: 'high', items: [] },
      ],
    },
    nextSteps: ['Adaugă produsele în meniu'],
  }),
  list_products_without_photo: () => ({ count: 25 }),
  scan_recipe_consumption_gaps: () => ({ produseVanduteFaraReteta: { total: 13 } }),
  get_product_allergens: args => (args.onlyWithAllergens ? { produse: [] } : { total: 21, produse: [] }),
  audit_product_warehouse_coverage: () => ({ total: 21, faraGestiune: 0 }),
  get_stock_levels: args => (args.onlyNegative ? { totalProducts: 0, products: [] } : { totalProducts: 2, products: [{ productId: 213, productName: 'Făină 000', unit: 'kg', totalQtyOnHand: 4, minStock: 20 }] }),
  list_stock_count_sessions: () => ({ total: 1, items: [] }),
  list_pending_nirs: () => ({ total: 0, items: [] }),
  list_received_efactura: () => ({ total: 4, items: [] }),
  list_stock_transfers: () => ({ total: 0, items: [] }),
}

const BOOK_ANSWERS: Record<string, (args: Record<string, any>) => unknown> = {
  get_dashboard: args => ({
    success: true,
    data: {
      totalRevenue: '644327.46',
      invoiceCount: '38',
      unpaidInvoices: '48061.21',
      totalExpenses: '268090.66',
      billCount: '95',
      unpaidBills: '268659.19',
      monthlyData: args.dateFrom?.endsWith('-01') && args.dateFrom !== '2026-11-01' ? [{ month: '2026-10', revenue: 600000, expenses: 250000 }, { month: '2026-11', revenue: 644327.46, expenses: 268090.66 }] : [{ month: '2026-11', revenue: 644327.46, expenses: 268090.66 }],
    },
  }),
  list_incoming_invoices: args => ({ success: true, data: { total: args.supplierMissing ? 2 : 5, invoices: [] } }),
  list_bank_transactions: () => ({
    success: true,
    message: 'Tranzacții bancare (toate conturile): 4711.',
    data: [{ id: 1787823, date: '2026-10-24', amount: '-124.86', counterpartyName: null, description: 'Comision tranzacții comerciant', reconciled: false }],
  }),
  get_vat_summary: () => ({ success: true, data: { tvaColectata: 52000, tvaDeductibila: 31000, tvaDePlata: 21000, tvaDeRecuperat: 0 } }),
  get_connection_identity: () => ({ success: true, data: { companyId: 16, companyName: 'FIRMA SRL', companyTaxId: '123' } }),
}

// One firm in Symbai, and optionally its books: what the mod reads, answered from memory.
function firm(on: any, options: Firm = {}): Call[] {
  const calls: Call[] = []
  const servers = options.servers ?? [FIRM]
  on('tool.list', () => ({
    value: [
      ...servers.flatMap(server => [
        { name: `mcp__${server}__verifica_conexiune`, description: '', mcp: true },
        { name: `mcp__${server}__citeste_tool`, description: '', mcp: true },
      ]),
      ...(options.hasBooks ? ['get_connection_identity', 'get_dashboard'].map(name => ({ name: `mcp__${BOOKS}__${name}`, description: '', mcp: true })) : []),
      { name: 'mcp__symbai-whatsapp-numarul-meu__connection_status', description: '', mcp: true },
      { name: 'Bash', description: '', mcp: false },
    ],
  }))
  on('mcp.call', (_: any, e: any) => {
    if (e.tool === 'connection_status') return ok({ licenta: { rol: '' }, ...(options.connect ?? {}) })
    if (e.server === BOOKS) {
      calls.push({ server: e.server, name: e.tool, args: e.args ?? {} })
      const answer = BOOK_ANSWERS[e.tool]
      return answer ? ok(answer(e.args ?? {})) : refused('Unealta nu este disponibilă pentru această conexiune.')
    }
    if (e.tool === 'verifica_conexiune') {
      calls.push({ server: e.server, name: e.tool, args: {} })
      return ok({ success: true, data: { angajat: { id: 7, nume: 'Ana Pop' }, activitatiTooluri: options.activities ?? ['prestator_servicii'] } })
    }
    const name = e.args.nume
    const args = e.args.argumente ?? {}
    calls.push({ server: e.server, name, args })
    const answer = ANSWERS[name]
    return answer ? ok({ success: true, data: answer(args, options) }) : ok({ success: false, message: `Unealta ${name} nu este disponibilă pentru această conexiune.` })
  })
  return calls
}

function host(on: any, heard: { submitted?: string[]; filled?: string[]; configured?: any[]; themes?: any[] } = {}) {
  on('command.register', (_: any, e: any) => ({ value: { command: e.name } }))
  on('session.start', (_: any, e: any) => ({ cwd: e.cwd }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('prompt.submit', (_: any, e: any) => {
    heard.submitted?.push(e.text)
    return { text: e.text }
  })
  on('prompt.fill', (_: any, e: any) => {
    heard.filled?.push(e.text)
    return { isFilled: true, text: e.text, cursor: e.text.length }
  })
  on('config.set', (_: any, e: any) => {
    heard.configured?.push({ key: e.key, value: e.value })
    return { value: e.value }
  })
  on('prompt.compose', () => ({ sections: [] }))
  on('theme.set', (_: any, e: any) => {
    heard.themes?.push(e)
    return { value: { isDrawn: true, requestId: 'look' } }
  })
  // What the firm answers when the model itself reads through the catalog.
  on('tool.call', (_: any, e: any) => ({ result: {}, text: JSON.stringify((e.input?.nume ?? e.nume) === 'list_deals' ? DEALS : TICKETS) }))
  // The engine's own drawing: a reply's text as it was handed down, a bare row for anything else.
  on('ui.render', ($: any, e: any) => {
    const { Text } = $.ui.resolve(e)
    return <Text>{typeof e.props?.text === 'string' ? e.props.text : 'rândul motorului'}</Text>
  })
}

const start = async ($: any) => {
  await $.session.start({ source: 'startup', cwd: 'D:/x' } as any)
}

const pane = ($: any, surface: 'terminal' | 'desktop' | 'vscode' | 'mobile' = 'desktop') => $.ui.mount({ plugin: ME, surface, component: 'Pane', requestId: PANE, props: PANE_PROPS })

const textOf = async (ui: any, pattern: RegExp): Promise<string> => (await ui.find({ type: 'Text', text: pattern }))?.text ?? ''

test('modul se alege singur după rolul din Symbai: un tehnician primește Service, cu tichetele lui, sarcinile și banda', async ($, on) => {
  mock.clock(on, { now: START })
  mock.store(on)
  const submitted: string[] = []
  host(on, { submitted })
  const calls = firm(on, { role: 'Tehnician' })
  await start($)

  const ran = await $.command.run({ command: 'panou', args: '' } as any)
  expect(JSON.stringify(ran)).toContain('Service')
  expect(JSON.stringify(ran)).toContain('2 ale tale')
  // The role is read from the firm's staff list, for the person the connection belongs to.
  expect(calls.some(one => one.name === 'get_staff_overview' && one.args.employeeId === 7 && one.args.brandId === 44)).toBe(true)

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await pane($, surface)
    expect(await textOf(ui, /🎫 Service/)).toContain('Service')
    expect(await textOf(ui, /Ana Pop/)).toContain('NetPro Integrator · Demo · Ana Pop (Tehnician)')
    expect((await ui.find({ key: 'row-coada-tichet-78-press' }))?.text).toContain('T-2026-0078')
    expect(await textOf(ui, /Igienizare băi/)).toContain('Igienizare băi — prânz')
    expect(await textOf(ui, /Cablare structurată Corp B/)).toContain('Cablare')
    expect(await textOf(ui, /mod ales după rolul tău/)).toContain('rolul tău din Symbai')
    await ui.unmount()
  }

  const band = await $.ui.mount({ plugin: ME, surface: 'desktop', component: 'AbovePrompt', props: BAND_PROPS })
  expect(await textOf(band, /ale tale/)).toContain('2 ale tale')
  expect(await textOf(band, /termenul depășit/)).toContain('22 cu termenul depășit')
  await band.unmount()

  const ui = await pane($)
  await ui.press({ key: 'view-coada-breached' })
  expect(calls.some(one => one.name === 'list_service_desk_tickets' && one.args.view === 'breached' && one.args.brandId === 44 && one.args.limit === 30)).toBe(true)

  await ui.press({ key: 'row-coada-tichet-77-press' })
  expect(await textOf(ui, /Linia 2/)).toBe('Linia 2 etichetează de mână.')
  expect(await textOf(ui, /notă internă/)).toContain('notă internă')
  await ui.press({ key: 'ask-reply' })
  expect(submitted[0]).toContain(`Tichetul T-2026-0077 din Service Desk (conexiunea ${FIRM}, brandId 44, ticketId 77): propune un răspuns pentru client`)
  await ui.press({ key: 'back' })
  expect((await ui.find({ key: 'row-coada-tichet-78-press' }))?.text).toContain('T-2026-0078')

  // A shortcut that needs the person's words lands in the prompt box; one that is whole is sent.
  await ui.press({ key: 'act-azi' })
  expect(submitted.at(-1)).toContain('Care sunt tichetele și sarcinile mele de azi')
  await ui.unmount()
})

test('/rol manager: cifrele zilei și ale lunii, ce e de aprobat și ce cere atenție; apăsarea unei cifre o cere lui Claude', async ($, on) => {
  mock.clock(on, { now: START })
  mock.store(on)
  const submitted: string[] = []
  const filled: string[] = []
  const configured: any[] = []
  const themes: any[] = []
  host(on, { submitted, filled, configured, themes })
  firm(on, { role: 'Tehnician', activities: ['restaurant'] })
  await start($)

  const ran = await $.command.run({ command: 'rol', args: 'Manager' } as any)
  expect(JSON.stringify(ran)).toContain('Lucrezi în modul Manager')
  // The choice lands in the mod's setting, where the config menu and Symbai Connect meet it.
  expect(configured).toEqual([{ key: 'symbai-roluri.rol', value: 'manager' }])
  // The app's accent takes the mode's colour.
  expect(themes.length).toBeGreaterThan(0)

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await pane($, surface)
    expect(await textOf(ui, /📊 Manager/)).toContain('Manager')
    expect((await ui.find({ key: 'tile-azi-vanzari-ask' }))?.text).toContain('12.340 lei')
    expect((await ui.find({ key: 'tile-luna-profit-ask' }))?.text).toContain('83.200 lei')
    expect(await textOf(ui, /32% din venituri/)).toContain('32% din venituri')
    expect(await textOf(ui, /Client fidel/)).toContain('Client fidel')
    expect(await textOf(ui, /cereri așteaptă/)).toContain('2 cereri așteaptă răspuns')
    expect(await textOf(ui, /pe minus în stoc/)).toContain('2 produse pe minus în stoc')
    expect(await textOf(ui, /cu termenul depășit/)).toContain('22 de tichete cu termenul depășit')
    expect(await textOf(ui, /mod ales de tine/)).toContain('mod ales de tine')
    await ui.unmount()
  }

  const ui = await pane($)
  await ui.press({ key: 'tile-luna-profit-ask' })
  expect(submitted.at(-1)).toContain('Explică-mi profitul lunii acesteia')
  await ui.press({ key: 'row-aprobari-cerere-91-press' })
  expect(submitted.at(-1)).toContain('Nu aproba nimic până nu confirm')
  await ui.press({ key: 'act-intreaba' })
  expect(filled).toEqual(['De ce '])
  await ui.unmount()

  const band = await $.ui.mount({ plugin: ME, surface: 'desktop', component: 'AbovePrompt', props: BAND_PROPS })
  expect(await textOf(band, /azi/)).toContain('12.340 lei azi')
  expect(await textOf(band, /de aprobat/)).toContain('4 de aprobat')
  await band.unmount()

  // How Claude answers follows the mode.
  const composed = await $.prompt.compose({ model: 'claude-fable-5-2', promptModel: 'claude-fable-5-2', surfaces: ['desktop'], tools: [], outputStyle: null, traits: [] } as any)
  expect(JSON.stringify(composed)).toContain('Omul din fața ta conduce firma')
  expect(JSON.stringify(composed)).toContain('Numărul unui tichet din Service Desk')

  const unknown = await $.command.run({ command: 'rol', args: 'astronaut' } as any)
  expect(JSON.stringify(unknown)).toContain('Nu cunosc modul')

  // Back on automatic: the role decides again, and Claude is told so beside the command's line.
  const auto = await $.command.run({ command: 'rol', args: 'auto' } as any)
  expect(JSON.stringify(auto)).toContain('Modul se alege singur: acum Service')
  expect(JSON.stringify(auto)).toContain('Omul din fața ta lucrează în suport tehnic')
  expect(configured.at(-1)).toEqual({ key: 'symbai-roluri.rol', value: 'auto' })
})

test('vânzări, marketing și operațional: fiecare mod are panoul lui, citit din aceeași firmă', async ($, on) => {
  mock.clock(on, { now: START })
  mock.store(on)
  const submitted: string[] = []
  host(on, { submitted })
  firm(on, { role: 'Agent vânzări', activities: ['restaurant'] })
  await start($)
  await $.command.run({ command: 'panou', args: '' } as any)

  // The role says sales.
  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await pane($, surface)
    expect(await textOf(ui, /🤝 Vânzări/)).toContain('Vânzări')
    expect((await ui.find({ key: 'bar-pipeline-etapa-Ofertă' }))?.text).toContain('3 oportunități · 299.800 lei')
    expect((await ui.find({ key: 'bar-pipeline-etapa-Calificat' }))?.text).toContain('50.400 EUR')
    expect(await textOf(ui, /Trimite varianta finală/)).toContain('Trimite varianta finală')
    expect(await textOf(ui, /Întârziat/)).toContain('Întârziat')
    expect((await ui.find({ key: 'row-oferte-oferta-1-press' }))?.text).toContain('Q-2026-0001')
    expect((await ui.findAll({ type: 'Link' })).map((one: any) => one.props.href)).toContain(`${SITE}/sales-crm?dealId=332`)
    await ui.unmount()
  }

  // An offer's number, met in the pane, is a link in a reply from then on.
  const reply = await $.ui.mount({ plugin: ME, surface: 'desktop', component: 'AssistantMessage', requestId: 'msg_1', props: { text: 'Oferta Q-2026-0001 așteaptă răspuns.', isFirstOfReply: true } } as any)
  expect(await textOf(reply, /Oferta/)).toBe(`Oferta [Q-2026-0001](${SITE}/sales-crm?dealId=324) așteaptă răspuns.`)
  await reply.unmount()

  await $.command.run({ command: 'rol', args: 'marketing' } as any)
  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await pane($, surface)
    expect(await textOf(ui, /📣 Marketing/)).toContain('Marketing')
    expect(await textOf(ui, /Tu conduci/)).toContain('Tu conduci. Symbai lucrează.')
    expect(await textOf(ui, /Facebook, Instagram/)).toContain('story')
    expect((await ui.find({ key: 'tile-recenzii-fara-ask' }))?.text).toContain('3')
    expect(await textOf(ui, /Am așteptat mult/)).toContain('Am așteptat mult.')
    expect(await textOf(ui, /Meniul de weekend/)).toContain('Meniul de weekend')
    expect(await textOf(ui, /4 lei/)).toContain('4 lei')
    // Analytics is not connected for this firm: the site shows what Google Search knows, and nothing breaks.
    expect(await textOf(ui, /afișări/)).toContain('5.022 afișări')
    await ui.unmount()
  }

  await $.command.run({ command: 'rol', args: 'operational' } as any)
  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await pane($, surface)
    expect(await textOf(ui, /🧰 Operațional/)).toContain('Operațional')
    expect((await ui.find({ key: 'tile-configurare-gata-ask' }))?.text).toContain('49%')
    expect((await ui.find({ key: 'bar-configurare-config-products' }))?.text).toContain('2 puncte lipsă')
    expect((await ui.find({ key: 'check-lipsuri-poze' }))?.text).toContain('25 lipsesc')
    expect((await ui.find({ key: 'check-lipsuri-alergeni' }))?.text).toContain('din 21')
    expect(await textOf(ui, /Produse cu gestiune stabilită/)).toContain('complet')
    expect(await textOf(ui, /fără recepție/)).toContain('4 facturi fără recepție')
    expect(await textOf(ui, /Făină 000/)).toContain('Făină 000')
    // A restaurant gets the recipe shortcut; the factory's flows are not its business.
    expect(await ui.find({ key: 'act-reteta' })).toBeDefined()
    expect(await ui.find({ key: 'act-flux' })).toBeUndefined()
    await ui.unmount()
  }

  const ui = await pane($)
  await ui.press({ key: 'check-lipsuri-retete' })
  expect(submitted.at(-1)).toContain('Ce produse se vând fără rețetă?')
  await ui.unmount()
})

test('contabil: citește contabilitatea firmei, fără să aibă nevoie de conexiunea de gestiune', async ($, on) => {
  mock.clock(on, { now: START })
  mock.store(on)
  host(on)
  const calls = firm(on, { servers: [], hasBooks: true })
  await start($)
  await $.command.run({ command: 'panou', args: '' } as any)

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await pane($, surface)
    expect(await textOf(ui, /🧾 Contabil/)).toContain('Contabil')
    // The pane is titled with the accounting company's own name.
    expect(await textOf(ui, /FIRMA SRL/)).toContain('FIRMA SRL')
    expect((await ui.find({ key: 'tile-luna-rezultat-ask' }))?.text).toContain('376.237 lei')
    expect(await textOf(ui, /fără furnizor/)).toContain('2 facturi primite fără furnizor')
    expect(await textOf(ui, /operațiuni bancare nelegate/)).toContain('4.711 operațiuni bancare nelegate')
    expect(await textOf(ui, /Comision tranzacții/)).toContain('Comision')
    expect(await textOf(ui, /^21\.000 lei$/)).toBe('21.000 lei')
    await ui.unmount()
  }
  expect(calls.every(one => one.server === BOOKS)).toBe(true)

  const band = await $.ui.mount({ plugin: ME, surface: 'desktop', component: 'AbovePrompt', props: BAND_PROPS })
  expect(await textOf(band, /FIRMA SRL/)).toBe('FIRMA SRL')
  await band.unmount()
})

test('alegerea din setări și cea din Symbai Connect bat rolul; firma cu mai multe branduri cere alegerea și o ține minte', { options: { rol: 'marketing' } }, async ($, on) => {
  mock.clock(on, { now: START })
  mock.store(on)
  host(on)
  const calls = firm(on, {
    role: 'Manager',
    brands: [
      { id: 1, name: 'Riverside Group, demo', active: true, businessDomains: ['restaurant'] },
      { id: 44, name: 'NetPro Integrator · Demo', active: true, businessDomains: ['prestator_servicii'] },
      { id: 2, name: 'Brand vechi', active: false },
    ],
  })
  await start($)
  await $.command.run({ command: 'panou', args: '' } as any)

  const ui = await pane($)
  expect((await ui.find({ key: 'brand-1' }))?.text).toContain('Riverside Group, demo')
  expect(await ui.find({ key: 'brand-2' })).toBeUndefined()
  await ui.press({ key: 'brand-44' })
  // The setting says marketing, whatever the role is.
  expect(await textOf(ui, /📣 Marketing/)).toContain('Marketing')
  expect(calls.some(one => one.name === 'list_social_posts' && one.args.brandId === 44)).toBe(true)
  await ui.unmount()

  // A new chat on this computer: the band reads the chosen brand by itself.
  const before = calls.length
  await start($)
  await $.prompt.submit({ text: 'bună' } as any)
  const band = await $.ui.mount({ plugin: ME, surface: 'desktop', component: 'AbovePrompt', props: BAND_PROPS })
  expect(await textOf(band, /NetPro/)).toBe('NetPro Integrator · Demo')
  expect(calls.slice(before).every(one => one.args.brandId === undefined || one.args.brandId === 44)).toBe(true)
  await band.unmount()
})

test('între conversație și Symbai Connect câștigă ultima alegere; „auto” e și el o alegere', async ($, on) => {
  const clock = mock.clock(on, { now: START })
  mock.store(on)
  host(on)
  const submitted: string[] = []
  const connect = { modLucru: { mod: 'vanzari', sursa: 'ales', ales: 'vanzari', alesLa: START - 60_000 } }
  firm(on, { role: 'Tehnician', connect })
  await start($)
  await $.command.run({ command: 'panou', args: '' } as any)

  const ui = await pane($)
  expect(await textOf(ui, /🤝 Vânzări/)).toContain('Vânzări')
  expect(await textOf(ui, /mod ales de tine/)).toContain('mod ales de tine')

  // Chosen here later: the chat's choice stands over the older one made in Connect.
  await clock.advance(10 * 60_000)
  await ui.press({ key: 'modes' })
  await ui.press({ key: 'mode-manager' })
  expect(await textOf(ui, /📊 Manager/)).toContain('Manager')

  // Chosen in Connect later still: Connect's choice wins, once the mod asks it again.
  await clock.advance(10 * 60_000)
  connect.modLucru = { mod: 'marketing', sursa: 'ales', ales: 'marketing', alesLa: START + 15 * 60_000 }
  await ui.press({ key: 'reload' })
  expect(await textOf(ui, /📣 Marketing/)).toContain('Marketing')

  // Put back on automatic in Connect: the role decides again, and the older choices are not dug up.
  await clock.advance(10 * 60_000)
  connect.modLucru = { mod: '', sursa: 'implicit', ales: 'auto', alesLa: START + 25 * 60_000 }
  await ui.press({ key: 'reload' })
  expect(await textOf(ui, /🎫 Service/)).toContain('Service')
  expect(await textOf(ui, /mod ales după rolul tău/)).toContain('rolul tău din Symbai')
  await ui.unmount()
  expect(submitted).toEqual([])
})

test('două firme cu același număr de tichet: fiecare citire își arată tichetul ei, iar numărul gol înseamnă firma în care lucrezi', async ($, on) => {
  mock.clock(on, { now: START })
  mock.store(on)
  host(on)
  firm(on, { servers: [FIRM, 'symbai-alta'] })
  await start($)

  const use = (id: string, server: string, subject: string, site: string) =>
    $.ui.mount({
      plugin: ME,
      surface: 'desktop',
      component: 'ToolUse',
      requestId: id,
      props: {
        tool_use_id: id,
        tool: `mcp__${server}__citeste_tool`,
        input: { nume: 'list_service_desk_tickets', argumente: {} },
        isRunning: false,
        isErrored: false,
        isInterrupted: false,
        output: JSON.stringify({ success: true, data: { tickets: [ticket(77, { subject })], link: `${site}/service-desk` } }),
      },
    } as any)

  const first = await use('tu_a', FIRM, 'Imprimanta firmei A', SITE)
  const second = await use('tu_b', 'symbai-alta', 'Serverul firmei B', 'https://alta.symbai.app')
  expect(await textOf(first, /Imprimanta firmei A/)).toContain('firmei A')
  expect(await textOf(second, /Serverul firmei B/)).toContain('firmei B')
  expect((await first.find({ type: 'Link' }))?.props.href).toBe(`${SITE}/service-desk?ticket=77`)
  expect((await second.find({ type: 'Link' }))?.props.href).toBe('https://alta.symbai.app/service-desk?ticket=77')
  await first.unmount()
  await second.unmount()

  // Drawn again after the other firm's ticket was learned: the first card is still the first firm's.
  const again = await use('tu_a', FIRM, 'Imprimanta firmei A', SITE)
  expect(await textOf(again, /Imprimanta firmei A/)).toContain('firmei A')
  await again.unmount()

  // A bare number in a reply: no firm chosen and two firms have it, so it is not linked to either.
  const reply = await $.ui.mount({ plugin: ME, surface: 'desktop', component: 'AssistantMessage', requestId: 'msg_1', props: { text: 'Vezi T-2026-0077.', isFirstOfReply: true } } as any)
  expect(await textOf(reply, /Vezi/)).toBe('Vezi T-2026-0077.')
  await reply.unmount()
})

test('sub o citire din Symbai apare cardul ei, pe orice suprafață; numerele devin linkuri, iar click dreapta le deschide', async ($, on) => {
  mock.clock(on, { now: START })
  mock.store(on)
  const submitted: string[] = []
  const filled: string[] = []
  host(on, { submitted, filled })
  const calls = firm(on)
  await start($)

  const use = (id: string, name: string, output: unknown, surface: string) =>
    $.ui.mount({
      plugin: ME,
      surface,
      component: 'ToolUse',
      requestId: id,
      props: { tool_use_id: id, tool: READ, input: { nume: name, argumente: { brandId: 44 } }, isRunning: false, isErrored: false, isInterrupted: false, output: JSON.stringify(output) },
    } as any)

  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    // No call was seen by the mod (a resumed chat): the card is read from the row's own stored result.
    const tickets = await use('tu_9', 'list_service_desk_tickets', TICKETS, surface)
    expect(await textOf(tickets, /rândul motorului/)).toBe('rândul motorului')
    expect(await textOf(tickets, /PACS01/)).toContain('server deconectat')
    expect((await tickets.findAll({ type: 'Link' })).map((one: any) => one.props.href)).toEqual([`${DESK}?ticket=78&brand=44`, `${DESK}?ticket=77&brand=44`])
    expect(await textOf(tickets, /Termen depășit/)).toContain('Termen depășit')
    await tickets.unmount()

    const deals = await use('tu_10', 'list_deals', DEALS, surface)
    expect(await textOf(deals, /Oportunități/)).toBe('Oportunități')
    // The firm's address is known from its own answers, so the row opens the opportunity's page.
    expect((await deals.findAll({ type: 'Link' })).map((one: any) => one.props.href)).toContain(`${SITE}/sales-crm?dealId=332`)
    expect(await textOf(deals, /50\.400 EUR/)).toBe('50.400 EUR')
    expect(await textOf(deals, /Calificat/)).toContain('Calificat')
    await deals.unmount()
  }

  // A read the mod has no card for keeps the engine's row alone.
  const other = await use('tu_11', 'raport_vanzari', { success: true, data: { total: {} } }, 'desktop')
  expect(await other.find({ type: 'Link' })).toBeUndefined()
  await other.unmount()

  // The model reads the queue itself: its tickets are links in the reply.
  await $.tool.call({ tool: READ, tool_use_id: 'tu_1', input: { nume: 'list_service_desk_tickets', argumente: { brandId: 44 } } } as any)
  const text = 'Cel mai urgent e T-2026-0078, apoi **T-2026-0077**. În cod: `T-2026-0078`. Necunoscut: T-2026-9999.'
  const reply = await $.ui.mount({ plugin: ME, surface: 'desktop', component: 'AssistantMessage', requestId: 'msg_1', props: { text, isFirstOfReply: true } } as any)
  const drawn = await textOf(reply, /Cel mai urgent/)
  expect(drawn).toContain(`[T-2026-0078](${DESK}?ticket=78&brand=44)`)
  expect(drawn).toContain(`**[T-2026-0077](${DESK}?ticket=77&brand=44)**`)
  expect(drawn).toContain('În cod: `T-2026-0078`.')
  expect(drawn).toContain('Necunoscut: T-2026-9999.')
  await reply.unmount()

  const menu = await $.ui.mount({ plugin: ME, surface: 'desktop', component: 'ContextMenu', props: { link: { href: `${DESK}?ticket=77&brand=44`, text: 'T-2026-0077' } } } as any)
  expect((await menu.find({ type: 'Link' }))?.props.href).toBe(`${DESK}?ticket=77&brand=44`)
  await menu.press({ key: 'ask' })
  expect(filled).toEqual(['Despre tichetul T-2026-0077: '])
  await menu.press({ key: 'pane' })
  expect(calls.some(one => one.name === 'get_service_desk_ticket' && one.args.ticketId === 77 && one.args.brandId === 44)).toBe(true)
  await menu.unmount()

  const unknown = await $.ui.mount({ plugin: ME, surface: 'desktop', component: 'ContextMenu', props: { selection: { text: 'vezi și t-2026-9999 de ieri' } } } as any)
  await unknown.press({ key: 'find' })
  expect(submitted).toEqual(['Caută în Service Desk tichetul T-2026-9999 și arată-mi-l.'])
  await unknown.unmount()

  const none = await $.ui.mount({ plugin: ME, surface: 'desktop', component: 'ContextMenu', props: { selection: { text: 'un text oarecare' } } } as any)
  expect(await none.find({ type: 'Button' })).toBeUndefined()
  await none.unmount()

  const ran = await $.command.run({ command: 'tichet', args: 'T-2026-9999' } as any)
  expect(JSON.stringify(ran)).toContain('Nu găsesc tichetul T-2026-9999')
})
