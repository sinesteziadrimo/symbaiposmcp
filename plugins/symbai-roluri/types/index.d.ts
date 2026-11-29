// The six ways of working. Each has its own pane, band, shortcuts, colour and way of answering.
export type ModeId = 'manager' | 'marketing' | 'service' | 'vanzari' | 'operational' | 'contabil'

export type Tone = 'info' | 'work' | 'good' | 'warn' | 'high' | 'bad' | 'plain'

export type Chip = { label: string; bg: string; fg: string }

export type Brand = { id: number; name: string }

// One Service Desk ticket, as the list and the ticket's own page both give it.
export type Ticket = {
  // The Symbai connection (MCP server) the ticket was read through.
  server: string
  brandId: number | null
  id: number
  // The number people say: "T-2026-0077".
  number: string
  subject: string
  status: string
  priority: string
  // incident | request
  kind: string
  customer: string | null
  requester: string | null
  assignee: string | null
  team: string | null
  asset: string | null
  responseSla: string | null
  resolutionSla: string | null
  resolutionDueAt: string | null
  openedAt: string | null
  isMajor: boolean
  // The ticket's own page in Symbai, when the answer it came from says where the service desk is.
  link: string | null
}

// A big figure with its name: "Vânzări azi · 12.340 lei · +8% față de marțea trecută".
export type Tile = {
  key: string
  label: string
  value: string
  note?: string
  tone?: Tone
  // A row of blocks drawn after the figure: the last days at a glance.
  trend?: string
  // What pressing the figure asks Claude.
  ask?: string
}

// One line of a list: something to do, to answer or to look at.
export type Row = {
  key: string
  // The number or the day the line starts with.
  lead?: string
  title: string
  chips?: Chip[]
  meta?: string
  amount?: string
  link?: string | null
  // What pressing the line asks Claude; a ticket opens its own page in the pane instead.
  ask?: string
  ticket?: Pick<Ticket, 'server' | 'brandId' | 'id' | 'number'>
}

// One length of a bar chart: a stage of the pipeline, a part of the setup. Pressing it asks Claude about it.
export type Bar = { key: string; label: string; value: number; text: string; tone?: Tone; ask?: string }

// One line of a checklist: what is complete and what still has gaps, with the request that fills them.
export type Check = { key: string; label: string; missing: number; of?: number; fix: string }

// One part of a mode's pane. A part the firm does not have is simply not there.
export type Section = {
  id: string
  title: string
  tiles?: Tile[]
  bars?: Bar[]
  checks?: Check[]
  rows?: Row[]
  // Rows the list holds beyond the ones shown.
  more?: number
  empty?: string
  note?: string
  link?: string | null
  linkLabel?: string
  // Tabs over the list, as the service queue has: the chosen one and what each is called.
  views?: { value: string; label: string }[]
  view?: string
  // What this part puts on the band above the prompt.
  counters?: Counter[]
}

// One figure of the band above the prompt: "3 de aprobat".
export type Counter = { key: string; text: string; tone?: Tone }

export type Board = {
  mode: ModeId
  // How the mode was chosen: by the person, from their role in Symbai, or the mod's own guess.
  source: 'ales' | 'rol' | 'implicit'
  // The firm's connection, and the accounting connection where the mode reads the books.
  server: string | null
  books: string | null
  brandId: number | null
  brandName: string | null
  firm: string | null
  person: string | null
  role: string | null
  activities: string[]
  // To choose from: the connections of this session, and the brands of a firm that has several.
  servers: string[]
  bookServers: string[]
  brands: Brand[]
  // The service queue's tab.
  view: string
  sections: Section[]
  counters: Counter[]
  loadedAt: number
  isLoading: boolean
  error: string | null
}

export type Message = {
  id: number
  author: string
  at: string | null
  body: string
  isInternal: boolean
  byCustomer: boolean
  byAi: boolean
}

export type Detail = {
  ticket: Ticket
  description: string
  summary: string
  messages: Message[]
  isLoading: boolean
  error: string | null
}

declare module 'claude-code' {
  interface PluginState {
    'symbai-roluri': {
      board: Board | null
      detail: Detail | null
      isBandHidden: boolean
      isChoosing: boolean
      askRound: number
    }
  }
}
