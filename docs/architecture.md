# Openclaw Manager — System Architecture

> Version: 1.0 | Date: 2026-02-17
> Status: Draft — Pending team-lead approval

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [Tech Stack](#2-tech-stack)
3. [Gateway Integration Layer](#3-gateway-integration-layer)
4. [Database Schema](#4-database-schema)
5. [tRPC API Architecture](#5-trpc-api-architecture)
6. [Real-time Architecture](#6-real-time-architecture)
7. [Frontend Architecture](#7-frontend-architecture)
8. [File & Folder Structure](#8-file--folder-structure)
9. [Security](#9-security)
10. [Deployment](#10-deployment)

---

## 1. Architecture Overview

### Design Philosophy

Openclaw Manager is a **management proxy** — NOT a replacement for the OpenClaw Gateway. All agent runtime, channel connections, and session data live in the Gateway. Our application:

- **Reads** Gateway state via WebSocket RPC and HTTP APIs
- **Controls** the Gateway by sending RPC commands
- **Extends** with dashboard-specific features (alert rules, saved views, audit trail)
- **Bridges** real-time events from Gateway to browser clients via SSE

### System Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                     Browser (Client)                         │
│  Next.js App Router │ shadcn/ui │ Zustand │ SSE Client      │
└──────────┬──────────────────────────────┬───────────────────┘
           │ tRPC (HTTP/fetch)            │ SSE (EventSource)
           ▼                              ▼
┌─────────────────────────────────────────────────────────────┐
│                  Openclaw Manager Server                     │
│  Next.js API Routes │ tRPC Routers │ SSE Endpoint           │
│  ┌──────────────┐  ┌────────────────┐  ┌─────────────────┐ │
│  │ Gateway       │  │ Local DB       │  │ Event Bridge    │ │
│  │ Client (WS)   │  │ (Drizzle+SQL)  │  │ (WS→SSE)       │ │
│  └──────┬───────┘  └───────┬────────┘  └────────┬────────┘ │
└─────────┼──────────────────┼────────────────────┼──────────┘
          │ WebSocket RPC    │ SQLite/PostgreSQL   │ WebSocket
          │ + HTTP REST      │                     │ Events
          ▼                  ▼                     ▼
┌─────────────────┐  ┌──────────────┐   ┌─────────────────┐
│ OpenClaw Gateway │  │ Local DB     │   │ OpenClaw Gateway │
│ (port 18789)     │  │ File         │   │ Event Stream     │
└─────────────────┘  └──────────────┘   └─────────────────┘
```

### Connection Model

| Connection | Protocol | Purpose |
|------------|----------|---------|
| Browser → Manager | HTTP + SSE | tRPC calls + real-time events |
| Manager → Gateway | WebSocket | RPC commands + event subscription |
| Manager → Gateway | HTTP | `/v1/chat/completions`, `/tools/invoke`, `/hooks/*` |
| Manager → Local DB | SQL | Dashboard preferences, alert rules, audit logs |

---

## 2. Tech Stack

### Core Framework

| Layer | Technology | Version | Rationale |
|-------|-----------|---------|-----------|
| **Framework** | Next.js | 15 (App Router) | RSC, Server Actions, streaming |
| **Language** | TypeScript | 5.7+ | Type safety across stack |
| **API** | tRPC | v11 | End-to-end type safety, no codegen |
| **ORM** | Drizzle ORM | Latest | Lightweight, type-safe, SQL-first |
| **Database** | SQLite (dev) / PostgreSQL (prod) | — | Zero-config dev, scalable prod |
| **Runtime** | Node.js | 22+ | Required by OpenClaw |

### Frontend

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| **Styling** | Tailwind CSS v4 | Utility-first, no runtime |
| **Components** | shadcn/ui | Copy-paste, customizable, accessible |
| **State** | Zustand | Simple, performant, no boilerplate |
| **Charts** | Recharts | Composable, React-native charts |
| **Icons** | Lucide React | Consistent, tree-shakeable |
| **Forms** | React Hook Form + Zod | Performant forms with validation |
| **Tables** | TanStack Table | Headless, powerful data tables |
| **Date** | date-fns | Lightweight date utilities |
| **Code Editor** | Monaco Editor (react) | Config file editing |

### Infrastructure

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| **Package Manager** | pnpm | Fast, disk-efficient |
| **Bundler** | Turbopack (Next.js built-in) | Fast dev builds |
| **Linting** | Biome | Fast, all-in-one |
| **Testing** | Vitest + Playwright | Unit + E2E |
| **WebSocket** | ws (Node.js) | Gateway communication |

---

## 3. Gateway Integration Layer

### 3.1 Gateway Client Service

A singleton WebSocket client maintaining a persistent connection to the OpenClaw Gateway.

```typescript
// src/lib/gateway/client.ts

interface GatewayClientConfig {
  readonly url: string        // ws://127.0.0.1:18789
  readonly token: string      // Gateway auth token
  readonly reconnect: {
    readonly maxRetries: number
    readonly baseDelay: number
    readonly maxDelay: number
  }
}

interface GatewayClient {
  // Connection
  connect(): Promise<void>
  disconnect(): void
  isConnected(): boolean

  // RPC (request/response)
  call<T>(method: string, params?: Record<string, unknown>): Promise<T>

  // Events
  on(event: string, handler: (payload: unknown) => void): () => void

  // Health
  getHealth(): Promise<GatewayHealth>
}
```

### 3.2 RPC Methods Mapping

All Gateway operations go through WebSocket RPC. Key methods:

| Domain | RPC Method | Manager Usage |
|--------|-----------|---------------|
| **Agents** | `agents.list` | List all agents |
| **Agents** | `agents.get` | Get agent details |
| **Agents** | `config.get` | Read agent config |
| **Agents** | `config.patch` | Update agent config |
| **Chat** | `chat.send` | Send message to agent |
| **Chat** | `chat.abort` | Stop agent run |
| **Channels** | `channels.status` | Channel connection status |
| **Channels** | `channels.login` | Trigger channel auth (QR, etc.) |
| **Channels** | `channels.logout` | Disconnect channel |
| **Sessions** | `sessions.list` | List active sessions |
| **Sessions** | `sessions.get` | Get session history |
| **Sessions** | `sessions.delete` | End session |
| **Cron** | `cron.list` | List scheduled jobs |
| **Cron** | `cron.add` | Create cron job |
| **Cron** | `cron.edit` | Update cron job |
| **Cron** | `cron.remove` | Delete cron job |
| **Cron** | `cron.toggle` | Enable/disable |
| **Cron** | `cron.run` | Manual trigger |
| **Cron** | `cron.runs` | Job run history |
| **Gateway** | `gateway.health` | Health snapshot |
| **Gateway** | `gateway.restart` | Restart gateway |
| **Gateway** | `config.apply` | Full config replace |
| **Gateway** | `config.patch` | Partial config merge |
| **Skills** | `skills.list` | List skills |
| **Skills** | `skills.toggle` | Enable/disable skill |
| **Hooks** | `hooks.list` | List hooks |
| **Hooks** | `hooks.toggle` | Enable/disable hook |
| **Nodes** | `nodes.list` | List connected nodes |
| **Plugins** | `plugins.list` | List plugins |
| **Memory** | `memory.search` | Semantic search |
| **Memory** | `memory.status` | Index status |
| **Logs** | `logs.tail` | Live log streaming |
| **Models** | `models.list` | List configured models |
| **Models** | `models.status` | Provider health |
| **Presence** | `presence.list` | Connected clients |
| **Devices** | `devices.list` | Paired devices |
| **Devices** | `devices.approve` | Approve pairing request |

### 3.3 HTTP API Client

For REST endpoints that the Gateway exposes:

```typescript
// src/lib/gateway/http-client.ts

interface GatewayHttpClient {
  // OpenAI-compatible completions
  chatCompletions(params: ChatCompletionRequest): Promise<ChatCompletionResponse>
  chatCompletionsStream(params: ChatCompletionRequest): AsyncIterable<ChatCompletionChunk>

  // Tool invocation
  toolsInvoke(params: ToolInvokeRequest): Promise<ToolInvokeResponse>

  // Webhooks
  hooksWake(params: HookWakeRequest): Promise<void>
  hooksAgent(params: HookAgentRequest): Promise<HookAgentResponse>
}
```

### 3.4 Event Subscriptions

Gateway emits events via WebSocket. Key event types we consume:

| Event | Payload | Dashboard Usage |
|-------|---------|----------------|
| `presence` | Client join/leave | Online indicators |
| `tick` | Periodic health | Status badges |
| `agent:lifecycle` | Run start/end/error | Activity feed |
| `agent:assistant` | Streamed text | Live chat view |
| `agent:tool` | Tool invocations | Tool activity |
| `channel:status` | Channel connect/disconnect | Channel indicators |
| `cron:run` | Job execution | Cron monitoring |
| `log` | Gateway log entry | Log viewer |

---

## 4. Database Schema

The local database stores **manager-specific data only**. Gateway state (agents, sessions, channels) is always fetched live from the Gateway.

### 4.1 Schema Design

```typescript
// src/db/schema.ts (Drizzle ORM)

// Gateway connection profiles
export const gatewayProfiles = pgTable('gateway_profiles', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  name: text('name').notNull(),
  url: text('url').notNull(),                    // ws://host:port
  token: text('token').notNull(),                // encrypted
  isDefault: boolean('is_default').default(false),
  lastConnected: timestamp('last_connected'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

// Dashboard user preferences
export const userPreferences = pgTable('user_preferences', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  key: text('key').notNull().unique(),
  value: jsonb('value').notNull(),               // JSON value
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

// Alert rules (manager-specific feature)
export const alertRules = pgTable('alert_rules', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  name: text('name').notNull(),
  description: text('description'),
  condition: jsonb('condition').notNull(),        // { metric, operator, threshold }
  actions: jsonb('actions').notNull(),            // [{ type, config }]
  enabled: boolean('enabled').default(true),
  cooldownMinutes: integer('cooldown_minutes').default(5),
  lastTriggered: timestamp('last_triggered'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

// Alert history
export const alertHistory = pgTable('alert_history', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  ruleId: text('rule_id').notNull().references(() => alertRules.id, { onDelete: 'cascade' }),
  triggeredAt: timestamp('triggered_at').defaultNow().notNull(),
  condition: jsonb('condition').notNull(),
  resolved: boolean('resolved').default(false),
  resolvedAt: timestamp('resolved_at'),
})

// Audit log (tracks all manager actions)
export const auditLogs = pgTable('audit_logs', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  action: text('action').notNull(),              // e.g., 'agent.restart', 'config.update'
  target: text('target'),                        // e.g., agent ID, channel name
  details: jsonb('details'),                     // Action-specific metadata
  status: text('status').notNull(),              // 'success' | 'error'
  errorMessage: text('error_message'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

// Saved dashboard views / layouts
export const savedViews = pgTable('saved_views', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  name: text('name').notNull(),
  type: text('type').notNull(),                  // 'dashboard' | 'logs' | 'metrics'
  config: jsonb('config').notNull(),             // View-specific layout/filter config
  isDefault: boolean('is_default').default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

// Quick commands / bookmarks
export const quickCommands = pgTable('quick_commands', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  name: text('name').notNull(),
  agentId: text('agent_id'),
  command: text('command').notNull(),             // Message to send
  description: text('description'),
  sortOrder: integer('sort_order').default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})
```

### 4.2 Why Not Mirror Gateway Data?

The Gateway is the **single source of truth** for:
- Agent configurations (in `~/.openclaw/openclaw.json`)
- Session transcripts (in `~/.openclaw/agents/<id>/sessions/`)
- Channel credentials (in `~/.openclaw/credentials/`)
- Cron jobs (in `~/.openclaw/cron/jobs.json`)
- Memory files (in workspace `memory/`)

Duplicating this data would create sync issues. Instead, we fetch live data via RPC and cache briefly in Zustand on the frontend.

---

## 5. tRPC API Architecture

### 5.1 Router Structure

```typescript
// src/server/api/root.ts

export const appRouter = createTRPCRouter({
  // Gateway proxy routers (fetch from Gateway via RPC)
  agents: agentsRouter,
  channels: channelsRouter,
  sessions: sessionsRouter,
  gateway: gatewayRouter,
  cron: cronRouter,
  models: modelsRouter,
  skills: skillsRouter,
  hooks: hooksRouter,
  nodes: nodesRouter,
  plugins: pluginsRouter,
  memory: memoryRouter,
  logs: logsRouter,
  config: configRouter,
  devices: devicesRouter,

  // Local data routers (read/write local DB)
  alerts: alertsRouter,
  audit: auditRouter,
  preferences: preferencesRouter,
  views: viewsRouter,
  commands: quickCommandsRouter,
  profiles: gatewayProfilesRouter,
})
```

### 5.2 Gateway Proxy Router Pattern

Each gateway-facing router proxies calls to the Gateway RPC:

```typescript
// src/server/api/routers/agents.ts

export const agentsRouter = createTRPCRouter({
  list: publicProcedure
    .query(async ({ ctx }) => {
      const result = await ctx.gateway.call<AgentListResponse>('agents.list')
      return result
    }),

  get: publicProcedure
    .input(z.object({ agentId: z.string() }))
    .query(async ({ ctx, input }) => {
      const result = await ctx.gateway.call<AgentDetail>('agents.get', {
        agentId: input.agentId,
      })
      return result
    }),

  updateConfig: publicProcedure
    .input(z.object({
      path: z.string(),
      value: z.unknown(),
    }))
    .mutation(async ({ ctx, input }) => {
      await ctx.audit.log('config.update', input.path, { value: input.value })
      const result = await ctx.gateway.call('config.patch', {
        patch: { [input.path]: input.value },
      })
      return result
    }),

  sendMessage: publicProcedure
    .input(z.object({
      agentId: z.string().optional(),
      message: z.string().min(1),
      sessionKey: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const result = await ctx.gateway.call('chat.send', {
        message: input.message,
        agentId: input.agentId,
        sessionKey: input.sessionKey,
        idempotencyKey: createId(),
      })
      return result
    }),

  stop: publicProcedure
    .input(z.object({ runId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.audit.log('agent.stop', input.runId)
      return ctx.gateway.call('chat.abort', { runId: input.runId })
    }),
})
```

### 5.3 Key Router Definitions

**channels.ts**
```
channels.list      → channels.status (RPC)
channels.login     → channels.login (RPC) — triggers QR/auth flow
channels.logout    → channels.logout (RPC)
channels.configure → config.patch (RPC) — update channel config section
channels.test      → channels.status with --probe
```

**cron.ts**
```
cron.list          → cron.list (RPC)
cron.create        → cron.add (RPC)
cron.update        → cron.edit (RPC)
cron.delete        → cron.remove (RPC)
cron.toggle        → cron.toggle (RPC)
cron.runNow        → cron.run (RPC)
cron.history       → cron.runs (RPC)
```

**sessions.ts**
```
sessions.list      → sessions.list (RPC)
sessions.get       → sessions.get (RPC) — includes transcript
sessions.delete    → sessions.delete (RPC)
sessions.send      → sessions.send (RPC) — inject message
```

**gateway.ts**
```
gateway.status     → gateway.health (RPC)
gateway.config     → config.get (RPC)
gateway.updateConfig → config.patch (RPC)
gateway.restart    → gateway.restart (RPC)
gateway.presence   → presence.list (RPC)
```

**models.ts**
```
models.list        → models.list (RPC)
models.status      → models.status (RPC) — provider health
models.configure   → config.patch (RPC) — update model config
models.setDefault  → config.patch (RPC) — set primary model
models.setFallbacks → config.patch (RPC) — set fallback chain
```

**memory.ts**
```
memory.search      → memory.search (RPC)
memory.status      → memory.status (RPC)
memory.reindex     → memory.index (RPC)
```

**logs.ts**
```
logs.query         → Local endpoint that reads Gateway log files
logs.export        → Download logs as file
(Streaming handled via SSE, not tRPC)
```

---

## 6. Real-time Architecture

### 6.1 Event Bridge (Gateway WS → Browser SSE)

The server maintains a persistent WebSocket connection to the Gateway and bridges events to browser clients via Server-Sent Events.

```typescript
// src/lib/gateway/event-bridge.ts

interface EventBridge {
  // Subscribe browser client to filtered events
  subscribe(clientId: string, filters?: EventFilter[]): ReadableStream<ServerSentEvent>

  // Unsubscribe on disconnect
  unsubscribe(clientId: string): void

  // Get current subscriber count
  getSubscriberCount(): number
}

interface EventFilter {
  readonly eventType: string      // 'agent:*', 'channel:*', 'cron:*', 'log'
  readonly agentId?: string       // Filter by agent
  readonly level?: string         // For logs: 'error', 'warn', 'info'
}
```

### 6.2 SSE Endpoint

```typescript
// src/app/api/events/route.ts

export async function GET(request: Request) {
  const stream = eventBridge.subscribe(clientId, filters)

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  })
}
```

### 6.3 Event Types Streamed to Browser

| SSE Event | Data | UI Update |
|-----------|------|-----------|
| `gateway:health` | Health snapshot | Status bar, dashboard metrics |
| `agent:run:start` | runId, agentId | Activity indicator |
| `agent:run:end` | runId, status | Activity indicator |
| `agent:stream` | Text delta | Live chat view |
| `agent:tool` | Tool name, status | Tool activity feed |
| `channel:status` | Channel, connected | Channel status badges |
| `cron:executed` | jobId, status | Cron activity log |
| `log` | Level, message | Log viewer (live tail) |
| `presence:update` | Client list | Online indicators |

### 6.4 Frontend SSE Hook

```typescript
// src/hooks/use-gateway-events.ts

function useGatewayEvents(filters?: EventFilter[]) {
  // Returns reactive event stream
  // Auto-reconnects on disconnect
  // Updates Zustand store on events
}
```

---

## 7. Frontend Architecture

### 7.1 Page Structure (App Router)

```
src/app/
├── layout.tsx                    # Root layout with sidebar
├── page.tsx                      # Dashboard overview
├── agents/
│   ├── page.tsx                  # Agent list
│   └── [agentId]/
│       ├── page.tsx              # Agent detail
│       ├── chat/page.tsx         # Chat with agent
│       ├── config/page.tsx       # Agent configuration
│       ├── memory/page.tsx       # Agent memory browser
│       └── sessions/page.tsx     # Agent sessions
├── channels/
│   ├── page.tsx                  # Channel overview (all channels)
│   └── [channel]/page.tsx        # Channel detail + config
├── cron/
│   ├── page.tsx                  # Cron job list
│   └── [jobId]/page.tsx          # Job detail + run history
├── logs/
│   └── page.tsx                  # Live log viewer
├── models/
│   └── page.tsx                  # Model configuration + status
├── config/
│   └── page.tsx                  # Full config editor (Monaco)
├── sessions/
│   └── page.tsx                  # All sessions browser
├── nodes/
│   └── page.tsx                  # Connected nodes
├── skills/
│   └── page.tsx                  # Skills management
├── plugins/
│   └── page.tsx                  # Plugins management
├── alerts/
│   └── page.tsx                  # Alert rules (local feature)
├── settings/
│   └── page.tsx                  # Manager settings + gateway profiles
└── api/
    ├── trpc/[trpc]/route.ts      # tRPC handler
    └── events/route.ts           # SSE endpoint
```

### 7.2 Dashboard Overview Page

The main dashboard displays:

| Section | Data Source | Components |
|---------|-----------|------------|
| **Gateway Status** | `gateway.health` | StatusBadge, UptimeCounter |
| **Agent Cards** | `agents.list` | AgentCard with status, model, actions |
| **Channel Status** | `channels.list` | ChannelStatusGrid |
| **Recent Activity** | SSE events | ActivityFeed (agent runs, cron, errors) |
| **Quick Stats** | Aggregated | StatCards (sessions, messages, uptime) |
| **Health Metrics** | `gateway.health` | Sparkline charts |

### 7.3 Component Library

Built on shadcn/ui with domain-specific components:

```
src/components/
├── ui/                           # shadcn/ui base components
│   ├── button.tsx
│   ├── card.tsx
│   ├── dialog.tsx
│   ├── dropdown-menu.tsx
│   ├── input.tsx
│   ├── select.tsx
│   ├── table.tsx
│   ├── tabs.tsx
│   ├── toast.tsx
│   └── ...
├── layout/
│   ├── sidebar.tsx               # Main navigation sidebar
│   ├── header.tsx                # Top bar with status + search
│   ├── breadcrumb.tsx            # Page breadcrumb
│   └── page-container.tsx        # Standard page wrapper
├── agents/
│   ├── agent-card.tsx            # Agent overview card
│   ├── agent-status-badge.tsx    # Online/offline/error badge
│   ├── agent-actions.tsx         # Start/stop/restart buttons
│   └── agent-config-form.tsx     # Agent configuration form
├── channels/
│   ├── channel-status-grid.tsx   # Grid of channel cards
│   ├── channel-card.tsx          # Single channel status
│   ├── channel-qr-dialog.tsx     # QR code for WhatsApp login
│   └── channel-config-form.tsx   # Channel config editor
├── cron/
│   ├── cron-job-table.tsx        # Job list with actions
│   ├── cron-form.tsx             # Create/edit cron job
│   ├── cron-schedule-input.tsx   # Schedule builder UI
│   └── cron-run-history.tsx      # Execution history
├── logs/
│   ├── log-viewer.tsx            # Real-time log viewer
│   ├── log-filter-bar.tsx        # Level, agent, search filters
│   └── log-entry.tsx             # Single log entry row
├── sessions/
│   ├── session-list.tsx          # Session browser
│   ├── session-transcript.tsx    # Chat transcript viewer
│   └── session-meta.tsx          # Session metadata card
├── models/
│   ├── model-status-card.tsx     # Provider status
│   ├── model-selector.tsx        # Model dropdown with search
│   └── failover-chain.tsx        # Drag-and-drop failover order
├── memory/
│   ├── memory-browser.tsx        # File tree + content viewer
│   └── memory-search.tsx         # Semantic search UI
├── config/
│   ├── config-editor.tsx         # Monaco JSON5 editor
│   └── config-diff-view.tsx      # Before/after diff
├── shared/
│   ├── activity-feed.tsx         # Real-time event feed
│   ├── status-indicator.tsx      # Colored dot indicator
│   ├── stat-card.tsx             # Metric card with sparkline
│   ├── empty-state.tsx           # Empty state placeholder
│   ├── loading-skeleton.tsx      # Loading skeletons
│   ├── error-boundary.tsx        # Error boundary with retry
│   ├── confirm-dialog.tsx        # Confirmation modal
│   └── json-viewer.tsx           # Formatted JSON display
└── charts/
    ├── sparkline.tsx             # Inline sparkline chart
    ├── health-chart.tsx          # Health metrics over time
    └── usage-chart.tsx           # Token/cost usage chart
```

### 7.4 State Management (Zustand)

```typescript
// src/stores/gateway-store.ts
interface GatewayStore {
  // Connection
  readonly connectionStatus: 'connected' | 'connecting' | 'disconnected' | 'error'
  readonly health: GatewayHealth | null

  // Live data (updated via SSE)
  readonly agents: AgentSummary[]
  readonly channels: ChannelStatus[]
  readonly presence: PresenceEntry[]
  readonly recentActivity: ActivityEvent[]

  // Actions
  readonly setConnectionStatus: (status: ConnectionStatus) => void
  readonly updateHealth: (health: GatewayHealth) => void
  readonly pushActivity: (event: ActivityEvent) => void
}

// src/stores/ui-store.ts
interface UIStore {
  readonly sidebarCollapsed: boolean
  readonly theme: 'dark' | 'light' | 'system'
  readonly activeAgentId: string | null

  readonly toggleSidebar: () => void
  readonly setTheme: (theme: Theme) => void
  readonly setActiveAgent: (agentId: string | null) => void
}
```

### 7.5 Theme

Dark mode by default with elegant styling:

```typescript
// Design tokens
const theme = {
  colors: {
    background: '#0a0a0b',
    surface: '#141416',
    surfaceHover: '#1a1a1e',
    border: '#262630',
    text: '#e4e4e7',
    textMuted: '#71717a',
    primary: '#6366f1',    // Indigo
    success: '#22c55e',
    warning: '#eab308',
    error: '#ef4444',
    info: '#3b82f6',
  },
}
```

---

## 8. File & Folder Structure

```
openclaw-manager/
├── docs/
│   ├── architecture.md           # This document
│   └── openclaw-research.md      # Research findings
├── public/
│   └── favicon.ico
├── src/
│   ├── app/                      # Next.js App Router (see §7.1)
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── globals.css
│   │   ├── agents/
│   │   ├── channels/
│   │   ├── cron/
│   │   ├── logs/
│   │   ├── models/
│   │   ├── config/
│   │   ├── sessions/
│   │   ├── nodes/
│   │   ├── skills/
│   │   ├── plugins/
│   │   ├── alerts/
│   │   ├── settings/
│   │   └── api/
│   │       ├── trpc/[trpc]/route.ts
│   │       └── events/route.ts
│   ├── components/               # UI components (see §7.3)
│   │   ├── ui/
│   │   ├── layout/
│   │   ├── agents/
│   │   ├── channels/
│   │   ├── cron/
│   │   ├── logs/
│   │   ├── sessions/
│   │   ├── models/
│   │   ├── memory/
│   │   ├── config/
│   │   ├── shared/
│   │   └── charts/
│   ├── server/                   # Server-side code
│   │   ├── api/
│   │   │   ├── root.ts           # tRPC root router
│   │   │   ├── trpc.ts           # tRPC initialization
│   │   │   └── routers/
│   │   │       ├── agents.ts
│   │   │       ├── channels.ts
│   │   │       ├── sessions.ts
│   │   │       ├── gateway.ts
│   │   │       ├── cron.ts
│   │   │       ├── models.ts
│   │   │       ├── skills.ts
│   │   │       ├── hooks.ts
│   │   │       ├── nodes.ts
│   │   │       ├── plugins.ts
│   │   │       ├── memory.ts
│   │   │       ├── logs.ts
│   │   │       ├── config.ts
│   │   │       ├── devices.ts
│   │   │       ├── alerts.ts
│   │   │       ├── audit.ts
│   │   │       ├── preferences.ts
│   │   │       ├── views.ts
│   │   │       └── quick-commands.ts
│   │   └── db/
│   │       ├── index.ts          # Drizzle client
│   │       ├── schema.ts         # Schema definitions
│   │       └── migrations/       # SQL migrations
│   ├── lib/                      # Shared utilities
│   │   ├── gateway/
│   │   │   ├── client.ts         # WebSocket client
│   │   │   ├── http-client.ts    # HTTP API client
│   │   │   ├── event-bridge.ts   # WS→SSE bridge
│   │   │   ├── types.ts          # Gateway type definitions
│   │   │   └── rpc-methods.ts    # RPC method constants
│   │   ├── utils/
│   │   │   ├── id.ts             # ID generation (cuid2)
│   │   │   ├── date.ts           # Date formatting helpers
│   │   │   ├── json5.ts          # JSON5 parse/stringify
│   │   │   └── crypto.ts         # Token encryption
│   │   └── constants.ts          # App-wide constants
│   ├── hooks/                    # React hooks
│   │   ├── use-gateway-events.ts # SSE subscription hook
│   │   ├── use-gateway-health.ts # Health polling hook
│   │   └── use-debounce.ts       # Debounce hook
│   ├── stores/                   # Zustand stores
│   │   ├── gateway-store.ts
│   │   └── ui-store.ts
│   ├── types/                    # Shared TypeScript types
│   │   ├── gateway.ts            # Gateway response types
│   │   ├── agent.ts              # Agent types
│   │   ├── channel.ts            # Channel types
│   │   ├── cron.ts               # Cron types
│   │   ├── session.ts            # Session types
│   │   └── common.ts             # Shared types
│   └── validators/               # Zod schemas
│       ├── agent.ts
│       ├── channel.ts
│       ├── cron.ts
│       └── config.ts
├── tests/
│   ├── unit/
│   │   ├── gateway-client.test.ts
│   │   ├── event-bridge.test.ts
│   │   └── routers/
│   ├── integration/
│   │   ├── api/
│   │   └── db/
│   └── e2e/
│       ├── dashboard.spec.ts
│       ├── agents.spec.ts
│       └── channels.spec.ts
├── drizzle.config.ts             # Drizzle ORM config
├── next.config.ts                # Next.js config
├── tailwind.config.ts            # Tailwind config
├── tsconfig.json
├── biome.json                    # Linter/formatter config
├── vitest.config.ts              # Test config
├── playwright.config.ts          # E2E test config
├── package.json
├── pnpm-lock.yaml
├── .env.example                  # Environment template
├── .env.local                    # Local env (gitignored)
└── .gitignore
```

---

## 9. Security

### 9.1 Authentication

The Manager itself requires authentication to prevent unauthorized gateway control:

```typescript
// Simple token-based auth for the Manager dashboard
// Stored in .env.local

MANAGER_AUTH_TOKEN=<secure-random-token>  // Required to access the dashboard
GATEWAY_URL=ws://127.0.0.1:18789         // Gateway WebSocket URL
GATEWAY_TOKEN=<gateway-auth-token>        // Token for Gateway authentication
```

For MVP, we use a simple bearer token. Future versions can add:
- Multi-user auth (NextAuth.js)
- Role-based access control
- Session management with JWT

### 9.2 Gateway Token Security

- Gateway tokens stored encrypted in the local database
- Never exposed to the browser client
- All Gateway communication happens server-side only
- Token rotation support via gateway profiles

### 9.3 Input Validation

All tRPC inputs validated with Zod schemas:

```typescript
// Every mutation validates input
const createCronInput = z.object({
  name: z.string().min(1).max(200),
  schedule: z.union([
    z.object({ kind: z.literal('cron'), expression: z.string(), timezone: z.string().optional() }),
    z.object({ kind: z.literal('every'), intervalMs: z.number().positive() }),
    z.object({ kind: z.literal('at'), timestamp: z.string().datetime() }),
  ]),
  message: z.string().min(1).max(10000),
  delivery: z.enum(['announce', 'webhook', 'none']).default('none'),
  agentId: z.string().optional(),
})
```

### 9.4 Security Checklist

- [x] No hardcoded secrets — all in environment variables
- [x] Input validation on all endpoints (Zod)
- [x] Gateway tokens never sent to browser
- [x] CSRF protection via tRPC (no cookies, bearer token auth)
- [x] Rate limiting on auth endpoints
- [x] Content Security Policy headers
- [x] Audit logging for all destructive actions

---

## 10. Deployment

### 10.1 Development

```bash
pnpm install
cp .env.example .env.local        # Configure gateway URL + tokens
pnpm db:push                      # Create/migrate local SQLite DB
pnpm dev                          # Start dev server (port 3000)
```

### 10.2 Production

```bash
pnpm build                        # Build Next.js production bundle
pnpm db:migrate                   # Run PostgreSQL migrations
pnpm start                        # Start production server
```

### 10.3 Environment Variables

```bash
# Required
GATEWAY_URL=ws://127.0.0.1:18789
GATEWAY_TOKEN=your-gateway-auth-token
MANAGER_AUTH_TOKEN=your-dashboard-auth-token
DATABASE_URL=file:./data/manager.db   # SQLite for dev

# Production
DATABASE_URL=postgresql://user:pass@host/db
NODE_ENV=production

# Optional
ENCRYPTION_KEY=<32-byte-hex>          # For encrypting stored tokens
```

---

## Implementation Priority

### Phase 1: Foundation (Task #3 + #4 start)
1. Project setup (Next.js, tRPC, Drizzle, Tailwind, shadcn/ui)
2. Gateway client (WebSocket + HTTP)
3. Event bridge (SSE)
4. Base layout (sidebar, header, theme)
5. Dashboard overview page

### Phase 2: Core Features
6. Agent management (list, detail, chat, config)
7. Channel management (status, login, config)
8. Session browser (list, transcript)
9. Log viewer (live tail, filters)

### Phase 3: Automation & Config
10. Cron job management (CRUD, history)
11. Configuration editor (Monaco, diff view)
12. Model management (status, failover)
13. Memory browser + search

### Phase 4: Advanced Features
14. Alert system (rules, history)
15. Skills & plugins management
16. Nodes & devices
17. Audit log viewer

### Phase 5: Polish
18. Responsive design
19. Error states & loading states
20. Keyboard shortcuts
21. Performance optimization
