# OpenClaw Comprehensive Documentation Research

> Research conducted: 2026-02-17
> Total documentation pages analyzed: 262 across 20 categories
> Source: https://docs.openclaw.ai/llms.txt

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [Gateway](#2-gateway)
3. [Agent Runtime](#3-agent-runtime)
4. [Session Management](#4-session-management)
5. [Chat Channels](#5-chat-channels)
6. [Multi-Agent Routing](#6-multi-agent-routing)
7. [Memory System](#7-memory-system)
8. [Model Providers & Failover](#8-model-providers--failover)
9. [System Prompt](#9-system-prompt)
10. [Streaming & Chunking](#10-streaming--chunking)
11. [Tools & Capabilities](#11-tools--capabilities)
12. [Automation (Cron, Webhooks, Hooks)](#12-automation)
13. [Sandboxing](#13-sandboxing)
14. [Sub-Agents](#14-sub-agents)
15. [Skills & Plugins](#15-skills--plugins)
16. [Web Interfaces](#16-web-interfaces)
17. [CLI Reference](#17-cli-reference)
18. [Nodes & Devices](#18-nodes--devices)
19. [HTTP APIs](#19-http-apis)
20. [Configuration Reference](#20-configuration-reference)

---

## 1. Architecture Overview

### Core Design

OpenClaw is a **single long-lived Gateway daemon** that manages all messaging providers, AI agent runtime, and control interfaces. It operates as the central hub for:

- **Channel Connections**: WhatsApp (Baileys), Telegram (grammY), Discord, Slack, Signal, iMessage, MS Teams, Google Chat, LINE, Matrix, IRC, and more (23+ channels)
- **Agent Runtime**: Embedded pi-agent-core for LLM interactions
- **Control Plane**: WebSocket API for operators, nodes, and web UIs
- **HTTP APIs**: OpenAI-compatible completions, tool invocation, webhooks

### Connection Model

Three client types connect via WebSocket to configurable bind address (default `127.0.0.1:18789`):

| Client Type | Role | Description |
|-------------|------|-------------|
| **Operators** | `operator` | macOS app, CLI, web UI, automations |
| **Nodes** | `node` | macOS/iOS/Android/headless with capabilities |
| **WebChat** | Static UI | Consumes WS API directly |

### Wire Protocol

- Transport: WebSocket text frames with JSON payloads
- Mandatory first frame: `connect` (handshake)
- Request/Response: `{type:"req", id, method, params}` -> `{type:"res", id, ok, payload|error}`
- Events: `{type:"event", event, payload, seq?, stateVersion?}`
- Idempotency keys required for side-effecting methods (`send`, `agent`)

### Data Flow

```
Client -> connect -> Gateway -> hello-ok (presence + health snapshot)
Gateway -> event:presence, event:tick
Client -> req:agent -> Gateway -> stream acknowledgments -> final status
```

### Key Directories

```
~/.openclaw/                          # Root config & state
~/.openclaw/openclaw.json             # Main configuration (JSON5)
~/.openclaw/workspace/                # Default agent workspace
~/.openclaw/agents/<agentId>/         # Per-agent state
~/.openclaw/agents/<agentId>/sessions/# Session transcripts
~/.openclaw/credentials/              # Channel credentials
~/.openclaw/cron/                     # Cron job storage
~/.openclaw/logs/                     # Gateway logs
~/.openclaw/memory/                   # Memory index (sqlite)
~/.openclaw/skills/                   # Managed skills
~/.openclaw/extensions/               # Global plugins
~/.openclaw/sandboxes/                # Docker sandbox dirs
```

---

## 2. Gateway

### Overview

The Gateway is a single always-on process handling routing, control planes, and channel connections through one multiplexed port. Supports WebSocket control/RPC, HTTP APIs, and administrative interfaces.

### Configuration

| Setting | Default | Description |
|---------|---------|-------------|
| `gateway.mode` | `"local"` | `local` or `remote` |
| `gateway.port` | `18789` | WebSocket/HTTP port |
| `gateway.bind` | `"auto"` | `loopback`, `lan`, `tailnet`, `auto`, custom IP |
| `gateway.auth.mode` | `"token"` | `token`, `password`, `trusted-proxy` |
| `gateway.auth.token` | — | Authentication token |
| `gateway.auth.allowTailscale` | `true` | Allow Tailscale identity auth |
| `gateway.auth.rateLimit.maxAttempts` | `10` | Auth failure limit |
| `gateway.auth.rateLimit.windowMs` | `60000` | Rate limit window |
| `gateway.auth.rateLimit.lockoutMs` | `300000` | Lockout duration |
| `gateway.tailscale.mode` | `"off"` | `off`, `serve`, `funnel` |
| `gateway.controlUi.enabled` | `true` | Enable Control UI |
| `gateway.controlUi.basePath` | `"/openclaw"` | UI base path |
| `gateway.trustedProxies` | — | Proxy IP allowlist |

### Hot Reload

| Mode | Behavior |
|------|----------|
| `off` | Disabled |
| `hot` | Safe changes only |
| `restart` | Full reboot on breaking changes |
| `hybrid` (default) | Hot when possible, restart when needed |

### Remote Access

| Method | Description |
|--------|-------------|
| **Tailscale Serve** | Preferred; tokenless if configured |
| **SSH Tunnel** | `ssh -N -L 18789:127.0.0.1:18789 user@host` |
| **VPN** | Gateway on persistent host within VPN |

Remote config:
```json5
{
  gateway: {
    mode: "remote",
    remote: {
      url: "ws://127.0.0.1:18789",
      token: "<token>",
      tlsFingerprint: "<sha256>"
    }
  }
}
```

### Health Checks

- CLI: `openclaw status`, `openclaw status --all`, `openclaw status --deep`
- Gateway WS: `openclaw health --json`
- In-chat: `/status` command
- Key metrics: auth age, credential recency, session store, message filtering

### Security Model

- Auth required by default; non-loopback bindings refuse to start without credentials
- Device pairing with challenge-response for remote connections
- Device tokens issued per device + role
- TLS with optional cert pinning for remote
- Loopback connections enable auto-approval

---

## 3. Agent Runtime

### Core Architecture

Single embedded agent runtime derived from pi-mono. Workspace-based model where agents work within a designated directory.

### Agent Loop Lifecycle

```
Intake -> Context Assembly -> Model Inference -> Tool Execution -> Streaming Replies -> Persistence
```

**Phase 1 - Initialization**: Validate params, resolve session, persist metadata, return `{ runId, acceptedAt }`

**Phase 2 - Agent Command Processing**: Determine model/thinking settings, load skills, invoke pi-agent-core

**Phase 3 - Embedded Execution**: Serialization through queues, model/auth resolution, event subscription, timeout enforcement

**Phase 4 - Event Translation**: Map pi-agent-core events to OpenClaw streams (lifecycle, assistant, tool)

### Event Streams

| Stream | Content |
|--------|---------|
| `lifecycle` | `phase: "start" | "end" | "error"` |
| `assistant` | Streamed text deltas |
| `tool` | Tool invocation events (start, update, end) |

### Timeouts

| Setting | Default |
|---------|---------|
| `agent.wait` | 30 seconds (overridable via `timeoutMs`) |
| Agent runtime | 600 seconds (`agents.defaults.timeoutSeconds`) |

### Steering Modes

| Mode | Behavior |
|------|----------|
| `steer` | Inbound messages inject mid-run, skip remaining tool calls |
| `followup` / `collect` | Messages queue until turn completion |
| `queue` | Messages buffer in queue |
| `interrupt` | Interrupt current run |

### Configuration

```json5
{
  agents: {
    defaults: {
      workspace: "~/.openclaw/workspace",
      model: {
        primary: "anthropic/claude-opus-4-6",
        fallbacks: ["openai/gpt-5.2"]
      },
      contextTokens: 200000,
      maxConcurrent: 3,
      timeoutSeconds: 600,
      skipBootstrap: false,
      userTimezone: "auto",
      thinkingDefault: "low",
      verboseDefault: "off",
      elevatedDefault: "on"
    }
  }
}
```

### Workspace & Bootstrap

Default workspace: `~/.openclaw/workspace` (adjusts to `~/.openclaw/workspace-<profile>`)

**Bootstrap Files** (injected each session):

| File | Purpose |
|------|---------|
| `AGENTS.md` | Operating instructions and behavioral rules |
| `SOUL.md` | Persona, tone, and boundaries |
| `USER.md` | User identity and preferences |
| `IDENTITY.md` | Agent name and emoji |
| `TOOLS.md` | Local tool guidance (informational) |
| `HEARTBEAT.md` | Short checklist for periodic runs |
| `BOOT.md` | Startup checklist for gateway restarts |
| `BOOTSTRAP.md` | One-time initialization ritual |
| `MEMORY.md` | Curated long-term memory (private sessions only) |

Injection limits:
- Per-file max: 20,000 characters (configurable via `bootstrapMaxChars`)
- Total cap: 150,000 characters (configurable via `bootstrapTotalMaxChars`)
- Sub-agents: Only `AGENTS.md` + `TOOLS.md`

### Hook System

**Gateway Hooks:**
- `agent:bootstrap` — modify bootstrap files before prompt finalization

**Plugin Hooks:**
- `before_agent_start`, `agent_end` — run boundaries
- `before_tool_call`, `after_tool_call` — tool lifecycle
- `tool_result_persist` — transform results before logging
- `message_received`, `message_sending`, `message_sent` — message routing
- `before_compaction`, `after_compaction` — compaction observation

---

## 4. Session Management

### Session Keys

| Source | Key Format |
|--------|-----------|
| Direct messages | `agent:<agentId>:<mainKey>` |
| Groups | `agent:<agentId>:<channel>:group:<id>` |
| Channels | `agent:<agentId>:<channel>:channel:<id>` |
| Threads | Append `:thread:<threadId>` (Slack/Discord) |
| Telegram topics | Embed `:topic:<topicId>` |
| Cron jobs | `cron:<job.id>` |
| Webhooks | `hook:<uuid>` |
| Nodes | `node-<nodeId>` |
| Sub-agents | `agent:<id>:subagent:<uuid>` |

### DM Scope Options

| Mode | Behavior |
|------|----------|
| `main` | All DMs share one session (default) |
| `per-peer` | Isolate by sender across channels |
| `per-channel-peer` | Isolate by channel + sender |
| `per-account-channel-peer` | Isolate by account + channel + sender |

### Reset Triggers

- Daily reset at 4:00 AM (configurable via `session.reset.atHour`)
- Idle timeout (sliding window via `session.reset.idleMinutes`)
- Manual: `/new` or `/reset` commands
- Per-type and per-channel overrides available

### Configuration

```json5
{
  session: {
    scope: "per-sender",
    dmScope: "main",
    reset: {
      mode: "daily",
      atHour: 4,
      idleMinutes: null
    },
    store: "~/.openclaw/agents/{agentId}/sessions/sessions.json",
    maintenance: {
      mode: "warn",
      pruneAfter: "30d"
    },
    mainKey: "main"
  }
}
```

### Identity Links

Map provider-prefixed IDs to canonical identities, collapsing sessions across channels:
```json5
{
  identityLinks: {
    "telegram:123456": "canonical-user-id",
    "whatsapp:+15551234567": "canonical-user-id"
  }
}
```

### Send Policy

Block outbound messages by session type:
- Supports `channel`, `chatType`, `keyPrefix`, `rawKeyPrefix` matching
- Owner runtime overrides: `/send on|off|inherit`

---

## 5. Chat Channels

### Supported Channels (23+)

| Channel | Library/Method | Key Config |
|---------|---------------|------------|
| **WhatsApp** | Baileys Web (QR) | `dmPolicy`, `allowFrom`, `groups`, `textChunkLimit` |
| **Telegram** | grammY bot API | `botToken`, `dmPolicy`, `streamMode`, `historyLimit` |
| **Discord** | Bot API + Gateway | `token`, `guilds`, `reactionNotifications`, `maxLinesPerMessage` |
| **Slack** | Bolt SDK (Socket/HTTP) | `botToken`, `appToken`, `channels`, `thread.historyScope` |
| **Signal** | signal-cli | `account`, `cliPath`, `httpUrl`, `historyLimit` |
| **LINE** | Messaging API (plugin) | `channelAccessToken`, `channelSecret`, `dmPolicy` |
| **MS Teams** | Bot Framework (plugin) | `appId`, `appPassword`, `tenantId`, `webhook` |
| **Google Chat** | Service Account | `serviceAccountFile`, `spaces`, `actions` |
| **iMessage** | imsg CLI (macOS) | `cliPath`, `dbPath`, `remoteHost` |
| **IRC** | Classic servers | Standard IRC config |
| **Mattermost** | Plugin-based | `botToken`, `baseUrl`, `chatmode` |
| **Matrix** | Matrix protocol | `groups`, `groupAllowFrom` |
| **Feishu/Lark** | Feishu API | — |
| **Zalo** | Zalo API | — |
| **Nostr** | Decentralized | — |
| **WebChat** | Gateway WS | No separate config |

### DM Policy (All Channels)

| Policy | Behavior |
|--------|----------|
| `pairing` (default) | One-time codes, owner approves |
| `allowlist` | Only from `allowFrom` list |
| `open` | Allow all (requires `allowFrom: ["*"]`) |
| `disabled` | Ignore DMs |

### Group Policy (All Channels)

| Policy | Behavior |
|--------|----------|
| `allowlist` (default) | Match configured allowlist |
| `open` | Bypass allowlist restrictions |
| `disabled` | Block all group messages |

### WhatsApp Specifics

- **Authentication**: QR code pairing via `openclaw channels login --channel whatsapp`
- **Multi-account**: Per-account configs under `channels.whatsapp.accounts`
- **Credentials**: `~/.openclaw/credentials/whatsapp/<accountId>/creds.json`
- **Group activation**: `/activation mention` or `/activation always`
- **Media**: Image/video/audio/document with placeholders (`<media:image>`)
- **Text chunk limit**: 4000 chars default
- **Read receipts**: Configurable via `sendReadReceipts`
- **Ack reaction**: Emoji acknowledgment while processing (default: `"👀"`)
- **Requirement**: Node.js runtime (Bun incompatible)

### Telegram Specifics

- **Authentication**: BotFather token
- **Streaming**: Live preview via `streamMode` (`off`, `partial`, `block`)
- **Webhook mode**: Set `webhookUrl` + `webhookSecret`
- **Privacy mode**: Disable via `/setprivacy` in BotFather or make bot admin
- **Forum topics**: Thread isolation via `topic:<topicId>`
- **Media**: Voice notes, video notes, stickers (animated/video skipped)
- **Commands**: Native command menu support
- **Max 3 pending DM pairing requests**

### Discord Specifics

- **Required intents**: Message Content, Server Members
- **Role-based routing**: `bindings[].match.roles` with role IDs
- **Interactive components**: Buttons, select menus, modals (up to 5 fields)
- **Reactions**: Guild-level notification control (`off`, `own`, `all`, `allowlist`)
- **Reply threading**: `replyToMode` (`off`, `first`, `all`)
- **Voice messages**: Requires `ffmpeg` + `ffprobe`
- **PluralKit**: Member mapping support
- **Exec approvals**: Button-based in Discord
- **Custom UI accent color**: `ui.components.accentColor`

### Slack Specifics

- **Modes**: Socket Mode (App Token) or HTTP Events API (Signing Secret)
- **Three token types**: Bot (`xoxb-`), App (`xapp-`), User (`xoxp-`)
- **Threading**: `replyToMode` (`off`, `first`, `all`)
- **Native commands**: Disabled by default; enable `commands.native: true`
- **Events**: Message edits, deletions, reactions, member joins/leaves

### LINE Specifics

- **Installation**: Plugin (`openclaw plugins install @openclaw/line`)
- **Webhook**: HTTPS required at `https://gateway-host/line/webhook`
- **Rich messages**: Flex messages, template messages, quick replies
- **Text chunk limit**: 5000 chars
- **No reactions or threads support**

### MS Teams Specifics

- **Installation**: Plugin (`openclaw plugins install @openclaw/msteams`)
- **Azure Bot**: Required Azure Bot resource with App ID, Client Secret, Tenant ID
- **Reply styles**: `thread` or `top-level` per team/channel
- **File handling**: DMs work out-of-box; channels/groups need `sharePointSiteId`
- **RSC permissions**: Multiple required (ChannelMessage.Read.Group, etc.)
- **Tool policies**: Per-team and per-channel configuration

### Signal Specifics

- **Setup paths**: QR link (existing account) or SMS registration (new number)
- **Daemon**: Auto-spawned or external via `httpUrl`
- **Read receipts**: `sendReadReceipts` for approved DMs
- **Reactions**: Configurable levels (`off`, `ack`, `minimal`, `extensive`)

### Group Chat Behavior

- Default: `groupPolicy: "allowlist"` (groups blocked until configured)
- Mention gating: @mentions required by default in groups
- History injection: Up to 50 pending context messages
- Custom mention patterns: Case-insensitive regexes
- Per-group/per-sender tool restrictions
- Session isolation: Each group gets separate session

### Broadcast Groups

- Multiple agents process same message simultaneously
- Currently WhatsApp-only (Telegram, Discord, Slack planned)
- Strategies: `parallel` (default) or `sequential`
- Each agent maintains completely separate sessions, workspaces, memory
- Config takes priority over standard `bindings` routing
- Recommended: 5-10 agents max per group

---

## 6. Multi-Agent Routing

### Agent Isolation

Each agent has:
- Dedicated workspace (files, persona)
- State directory (`~/.openclaw/agents/<agentId>/agent/`)
- Separate session store
- Independent auth credentials

### Routing Precedence (Most-Specific Wins)

1. Exact peer match (specific user/group)
2. Parent peer match (thread inheritance)
3. Guild ID + roles (Discord)
4. Guild ID only (Discord)
5. Team ID (Slack)
6. Account ID match
7. Channel-level match (wildcard)
8. Default agent fallback

### Configuration

```json5
{
  agents: {
    list: [
      { id: "home", default: true, workspace: "~/.openclaw/workspace-home" },
      { id: "work", workspace: "~/.openclaw/workspace-work" }
    ]
  },
  bindings: [
    { agentId: "home", match: { channel: "whatsapp", accountId: "personal" } },
    { agentId: "work", match: { channel: "whatsapp", accountId: "biz" } }
  ]
}
```

### Per-Agent Features

- `workspace`: Isolated directory
- `model`: Override default LLM
- `identity`: Name, theme, emoji, avatar
- `sandbox`: Docker sandboxing config
- `tools`: Allow/deny specific capabilities
- `subagents.allowAgents`: Restrict spawnable agents
- `groupChat.mentionPatterns`: Custom triggers

### Agent-to-Agent Messaging

Disabled by default. Enable via `tools.agentToAgent.enabled: true` with explicit `allow` lists.

---

## 7. Memory System

### Architecture

Plain Markdown files in the agent workspace. Disk = source of truth.

### File Structure

| File | Purpose | Loading |
|------|---------|---------|
| `MEMORY.md` | Curated long-term facts | Auto-loaded (private sessions only) |
| `memory/YYYY-MM-DD.md` | Daily append-only logs | Session-start reads today + yesterday |

### Automatic Memory Flush

Before context compaction, OpenClaw triggers a silent agentic turn to persist durable memories. Respects `softThresholdTokens` (default 4000).

### Vector Memory Search

- Semantic indexing over Markdown files
- Providers: OpenAI, Gemini, Voyage (remote) or local GGUF models
- File watching with debounced reindex (~1.5s)
- Tools: `memory_search` (semantic query) and `memory_get` (file read)

### Configuration

```json5
{
  agents: {
    defaults: {
      memorySearch: {
        provider: "openai|gemini|local|voyage",
        enabled: true,
        cache: { enabled: true, maxEntries: 50000 }
      }
    }
  }
}
```

### QMD Backend (Experimental)

Optional sidecar combining BM25 + vectors + reranking. Runs fully local via Bun + node-llama-cpp.

### Storage

Index: `~/.openclaw/memory/<agentId>.sqlite`

---

## 8. Model Providers & Failover

### Built-in Providers

| Provider | Auth | Example Model |
|----------|------|---------------|
| **Anthropic** | API key / OAuth | `anthropic/claude-opus-4-6` |
| **OpenAI** | API key | `openai/gpt-5.2` |
| **Google Gemini** | API key | `google/gemini-3-pro-preview` |
| **OpenRouter** | API key | Various |
| **xAI** | API key | — |
| **Groq** | API key | — |
| **Cerebras** | API key | — |
| **Mistral** | API key | — |
| **Z.AI (GLM)** | API key | `zai/glm-4.7` |
| **GitHub Copilot** | OAuth | — |
| **Hugging Face** | API key | — |

### Custom Providers

Configure via `models.providers`:
```json5
{
  models: {
    providers: {
      "my-provider": {
        baseUrl: "https://api.example.com/v1",
        apiKey: "${MY_API_KEY}",
        api: "openai|anthropic",
        models: [{ id: "model-name", contextTokens: 128000 }]
      }
    }
  }
}
```

### Model Aliases (Built-in)

| Alias | Maps To |
|-------|---------|
| `opus` | `anthropic/claude-opus-4-6` |
| `sonnet` | `anthropic/claude-sonnet-4-5` |
| `gpt` | `openai/gpt-5.2` |
| `gemini` | `google/gemini-3-pro-preview` |

### Failover Strategy

**Two-stage failure handling:**

1. **Auth Profile Rotation**: Rotate through credentials within a provider
   - Priority: OAuth > API keys, oldest lastUsed first
   - Session stickiness (pinned per session)
   - Cooldowns: 1min -> 5min -> 25min -> 1hr (transient)
   - Disables: 5hr -> doubling -> 24hr cap (billing)

2. **Model Fallback Chain**: When all profiles fail, advance to next model in `agents.defaults.model.fallbacks`

### Configuration

```json5
{
  agents: {
    defaults: {
      model: {
        primary: "anthropic/claude-opus-4-6",
        fallbacks: ["openai/gpt-5.2", "google/gemini-3-pro-preview"]
      },
      imageModel: { primary: "anthropic/claude-sonnet-4-5" }
    }
  },
  auth: {
    profiles: {},
    order: {},
    cooldowns: {
      billingBackoffHours: 5,
      billingMaxHours: 24,
      failureWindowHours: 1
    }
  }
}
```

---

## 9. System Prompt

### Assembly (Per-Run)

| Section | Content |
|---------|---------|
| Tooling | Current tool inventory |
| Safety | Advisory guardrails |
| Skills (conditional) | Available skill list |
| Self-Update | Config/update guidance |
| Workspace | Default working directory |
| Documentation | Local docs path |
| Workspace Files | Bootstrap content |
| Sandbox (conditional) | Runtime constraints |
| Current Date & Time | Timezone info |
| Reply Tags | Provider-specific syntax |
| Heartbeats | ACK behavior |
| Runtime | Host, OS, Node, model info |
| Reasoning | Visibility settings |

### Prompt Modes

| Mode | Usage | Content |
|------|-------|---------|
| `full` (default) | Main agent | All sections |
| `minimal` | Sub-agents | Omits Skills, Self-Update, Reply Tags, Heartbeats |
| `none` | — | Identity line only |

---

## 10. Streaming & Chunking

### Block Streaming (Channels)

Delivers completed text blocks to channels.

| Setting | Default | Description |
|---------|---------|-------------|
| `blockStreamingDefault` | `"off"` | Enable/disable globally |
| `blockStreamingBreak` | `"text_end"` | `text_end` (stream as available) or `message_end` |
| `blockStreamingChunk.minChars` | `800` | Low bound |
| `blockStreamingChunk.maxChars` | `1200` | High bound |
| `blockStreamingCoalesce.idleMs` | `1000` | Buffer idle gap |

### Chunking Algorithm

Break hierarchy: Paragraph > newline > sentence > whitespace > force break
- Never splits inside Markdown fences
- Channel-specific caps override (e.g., Discord 17-line limit)

### Human-like Delays

| Mode | Behavior |
|------|----------|
| `off` | No delays |
| `natural` | 800-2500ms between blocks |
| `custom` | `minMs` / `maxMs` configurable |

### Telegram Preview Streaming

| Mode | Behavior |
|------|----------|
| `partial` | Edit preview with latest text |
| `block` | Edit with chunked blocks (200-800 char) |
| `off` | No preview |

---

## 11. Tools & Capabilities

### Built-in Tools

| Category | Tools |
|----------|-------|
| **Execution** | `exec`, `process` (list/poll/log/write/kill) |
| **File System** | `read`, `write`, `edit`, `apply_patch` |
| **Web** | `web_search` (Brave), `web_fetch` (50KB cap) |
| **Browser** | `browser` (snapshot/screenshot/act), `canvas` |
| **Communication** | `message` (send/react/poll/thread across channels) |
| **Automation** | `cron` (add/update/remove/runs), `gateway` (restart/update) |
| **Nodes** | `nodes` (discover/camera/screen/run/notify/location) |
| **Sessions** | `sessions_list`, `sessions_history`, `sessions_send`, `sessions_spawn`, `session_status` |
| **Memory** | `memory_search`, `memory_get` |
| **Image** | `image` (analyze with vision model) |
| **Agent List** | `agents_list` |

### Tool Profiles

| Profile | Access |
|---------|--------|
| `minimal` | `session_status` only |
| `coding` | File system, runtime, sessions, memory, image |
| `messaging` | Messaging channels + session tools |
| `full` | All tools (unrestricted) |

### Tool Groups

| Group | Tools |
|-------|-------|
| `group:runtime` | exec, process |
| `group:fs` | read, write, edit, apply_patch |
| `group:sessions` | sessions_list/history/send/spawn, session_status |
| `group:memory` | memory_search, memory_get |
| `group:web` | web_search, web_fetch |
| `group:ui` | browser, canvas |
| `group:automation` | cron, gateway |
| `group:messaging` | message |
| `group:nodes` | nodes |
| `group:openclaw` | All built-in tools |

### Exec Tool Details

| Parameter | Default | Description |
|-----------|---------|-------------|
| `command` | — | Required shell instruction |
| `yieldMs` | 10000 | Auto-background threshold |
| `timeout` | 1800s | Kill on expiry |
| `host` | `sandbox` | `sandbox`, `gateway`, `node` |
| `security` | — | `deny`, `allowlist`, `full` |
| `ask` | `on-miss` | `off`, `on-miss`, `always` |
| `elevated` | — | Request elevated privileges |

### Browser Tool

| Profile | Description |
|---------|-------------|
| `openclaw` | Managed Chromium instance |
| `chrome` | Extension relay to system browser |
| Custom | Remote CDP instances |

Capabilities: Tab management, screenshots, AI/ARIA snapshots, click/type/drag/scroll, cookies/storage/geolocation management, device emulation.

### Message Tool

Supports: `send`, `react`, `poll`, `thread`, `edit`, `delete`, `pin`, `search`, `timeout`, `kick`, `ban` across all channels.

---

## 12. Automation

### Cron Jobs

Built-in scheduler persisting jobs at `~/.openclaw/cron/jobs.json`.

**Schedule Types:**
- `at`: One-shot ISO 8601 timestamp
- `every`: Fixed interval (milliseconds)
- `cron`: 5-field expressions with IANA timezone

**Execution Models:**
- **Main session**: Enqueue system events via heartbeat
- **Isolated**: Dedicated agent turns in `cron:<jobId>` session

**Delivery Modes:**
| Mode | Behavior |
|------|----------|
| `announce` | Channel delivery + main session summary |
| `webhook` | HTTP POST to URL |
| `none` | Internal only |

**CLI:**
```bash
openclaw cron add --name "Morning brief" --cron "0 7 * * *" --tz "America/Los_Angeles" --session isolated --message "Content" --announce --channel slack --to "channel:C123"
openclaw cron list
openclaw cron run <jobId>
openclaw cron edit <jobId>
openclaw cron runs --id <jobId>
```

### Webhooks

**Endpoints:**

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `POST /hooks/wake` | System event | Enqueue for main session |
| `POST /hooks/agent` | Agent turn | Isolated run with optional delivery |
| `POST /hooks/<name>` | Custom mapped | Via `hooks.mappings` |

**Authentication**: `Authorization: Bearer <token>` (mandatory)

**`/hooks/agent` payload:**
```json
{
  "message": "Required prompt text",
  "name": "Optional label",
  "agentId": "Optional target agent",
  "sessionKey": "Optional (disabled by default)",
  "deliver": true,
  "channel": "slack|telegram|etc",
  "to": "channel:C123",
  "model": "anthropic/claude-3-5-sonnet",
  "thinking": "low|medium|high",
  "timeoutSeconds": 300
}
```

### Internal Hooks

**Lifecycle Events:**
| Event | Trigger |
|-------|---------|
| `command:new` | `/new` issued |
| `command:reset` | `/reset` issued |
| `command:stop` | `/stop` issued |
| `agent:bootstrap` | Before bootstrap injection |
| `gateway:startup` | After channels start |
| `tool_result_persist` | Before transcript persistence |

**Built-in Hooks:**
| Hook | Event | Purpose |
|------|-------|---------|
| `session-memory` | `command:new` | Save session context to memory |
| `bootstrap-extra-files` | `agent:bootstrap` | Inject additional files |
| `command-logger` | `command` | Audit logging (JSONL) |
| `boot-md` | `gateway:startup` | Execute BOOT.md instructions |

---

## 13. Sandboxing

### Modes

| Mode | Behavior |
|------|----------|
| `off` | Disabled |
| `non-main` | Only non-main sessions sandboxed |
| `all` | Every session sandboxed |

### Scope

| Scope | Containers |
|-------|------------|
| `session` (default) | One per session |
| `agent` | One per agent |
| `shared` | Single for all |

### Workspace Access

| Level | Behavior |
|-------|----------|
| `none` (default) | Isolated sandbox workspace |
| `ro` | Read-only mount at `/agent` |
| `rw` | Read-write mount at `/workspace` |

### Configuration

```json5
{
  agents: {
    defaults: {
      sandbox: {
        mode: "non-main",
        scope: "session",
        workspaceAccess: "none",
        docker: {
          image: "openclaw-sandbox:bookworm-slim",
          memory: "1g",
          cpus: 1,
          network: "none",
          binds: ["host:container:mode"]
        },
        browser: { enabled: true },
        prune: { idleHours: 24 }
      }
    }
  }
}
```

---

## 14. Sub-Agents

### Architecture

Background processes spawned from main agent, operating in isolated sessions.

### Spawning

**Via Tool (`sessions_spawn`):**
- Required: `task`
- Optional: `label`, `agentId`, `model`, `thinking`, `runTimeoutSeconds`, `cleanup`
- Returns: `{ status: "accepted", runId, childSessionKey }`

**Via Command (`/subagents`):**
- `list`, `kill`, `log`, `info`, `send`

### Configuration

```json5
{
  agents: {
    defaults: {
      subagents: {
        model: "anthropic/claude-sonnet-4-5",
        archiveAfterMinutes: 60,
        maxSpawnDepth: 2,
        maxChildrenPerAgent: 5,
        maxConcurrent: 8
      }
    }
  }
}
```

### Nested Architecture

| Depth | Role | Can Spawn |
|-------|------|-----------|
| 0 (main) | Entry point | Yes |
| 1 (orchestrator) | Gets spawn tools when `maxSpawnDepth >= 2` | Yes |
| 2 (workers) | Cannot spawn | No |

### Announce Mechanism

Results posted to requester's channel with:
- Status: `success`, `error`, `timeout`, `unknown`
- Result summary
- Stats: Runtime, token usage, estimated cost, session identifiers

---

## 15. Skills & Plugins

### Skills

**Structure**: Directories with `SKILL.md` containing YAML frontmatter (name, description, metadata).

**Loading Precedence:**
1. Workspace skills (`<workspace>/skills/`)
2. Managed skills (`~/.openclaw/skills/`)
3. Bundled skills

**Eligibility Gates** (via `metadata.openclaw`):
- `requires.bins`: Binaries on PATH
- `requires.env`: Environment variables
- `requires.config`: Config paths
- `os`: Platform restriction
- `always: true`: Skip all gates

**Token Cost**: ~24 tokens per skill in system prompt.

**Registry**: ClawHub (`clawhub.com`)

### Plugins

**Architecture**: TypeScript modules executing in-process with Gateway as trusted code.

**Capabilities:**
- Gateway RPC methods and HTTP handlers
- Agent tools
- CLI commands (top-level or subcommands)
- Background services with lifecycle hooks
- Skills via manifest declaration
- Auto-reply commands (execute without AI)
- Model provider auth flows
- Messaging channels

**Discovery Order:**
1. `plugins.load.paths`
2. Workspace extensions (`<workspace>/.openclaw/extensions/`)
3. Global extensions (`~/.openclaw/extensions/`)
4. Bundled extensions (disabled by default)

**Configuration:**
```json5
{
  plugins: {
    enabled: true,
    allow: ["plugin-a"],
    deny: ["plugin-b"],
    load: { paths: ["/custom/path"] },
    entries: {
      "plugin-id": { enabled: true, config: {} }
    }
  }
}
```

**Distribution**: npm under `@openclaw/*` namespace.

---

## 16. Web Interfaces

### Dashboard / Control UI

- **Tech**: Vite + Lit SPA served by Gateway
- **URL**: `http://<host>:18789/` (configurable via `gateway.controlUi.basePath`)
- **Auth**: Token/password via WebSocket handshake; stored in localStorage

**Features:**
- Chat & sessions with WebSocket communication
- Config editor with base-hash guard
- Live gateway log tail with filtering
- Channel management (status, QR login)
- Skills management
- Cron job management
- Exec approvals and allowlist editing
- Node listing
- Update management

### WebChat

- **Native chat UI** (SwiftUI on macOS/iOS)
- Direct WebSocket to Gateway
- Server-sourced history
- Deterministic routing
- Message injection via `chat.inject`
- Read-only mode when gateway unreachable

### TUI (Terminal UI)

- Interactive chat interface connected to Gateway
- Headers: URL, agent, session
- Footer: Connection status, model, toggles, token counts
- Keyboard shortcuts (Ctrl+L model picker, Ctrl+G agent picker, etc.)
- Local shell: `!` prefix for commands
- Slash commands: `/help`, `/status`, `/agent`, `/session`, `/model`, `/think`, `/new`, `/reset`

---

## 17. CLI Reference

### Global Flags

```
--dev         Isolate state under ~/.openclaw-dev
--profile <n> Isolate under ~/.openclaw-<name>
--no-color    Disable ANSI colors
-V, --version Print version
```

### Command Groups

#### Setup & Config
| Command | Description |
|---------|-------------|
| `setup` | Initialize config and workspace |
| `onboard` | Interactive setup wizard |
| `configure` | Interactive config for models, channels, skills, gateway |
| `config get/set/unset` | Non-interactive config helpers |
| `doctor` | Health checks and quick fixes |

#### Channels
| Command | Description |
|---------|-------------|
| `channels list` | List configured channels |
| `channels status --probe` | Status with permission audit |
| `channels logs` | Channel-specific logs |
| `channels add/remove` | Manage channel accounts |
| `channels login/logout` | Authenticate channels |

#### Gateway
| Command | Description |
|---------|-------------|
| `gateway` | Run WebSocket Gateway |
| `gateway status/install/uninstall` | Service management |
| `gateway start/stop/restart` | Daemon control |
| `gateway call <method>` | Gateway RPC |
| `gateway health/probe/discover` | Diagnostics |

#### Agents & Sessions
| Command | Description |
|---------|-------------|
| `agent --message <text>` | Run single agent turn |
| `agents list/add/delete` | Manage agents |
| `sessions` | List conversation sessions |
| `status` | Show linked session health |
| `health` | Fetch health from Gateway |

#### Models
| Command | Description |
|---------|-------------|
| `models list` | List available models |
| `models status --probe` | Check model availability |
| `models set/set-image` | Set default models |
| `models aliases` | Manage model aliases |
| `models fallbacks` | Manage fallback chain |
| `models auth add/order` | Auth management |
| `models scan` | Scan for local models |

#### Automation
| Command | Description |
|---------|-------------|
| `cron add/list/edit/rm/run` | Manage scheduled jobs |
| `cron enable/disable` | Toggle jobs |
| `cron runs` | View job history |

#### Messaging
| Command | Description |
|---------|-------------|
| `message send/react/poll/edit/delete` | Unified messaging |
| `message thread create/list/reply` | Thread management |
| `message pin/unpin/pins` | Pin management |
| `message search/permissions` | Search & perms |

#### Tools & Nodes
| Command | Description |
|---------|-------------|
| `browser` | Browser control CLI |
| `nodes status/list/describe` | Node management |
| `nodes camera/canvas/screen/location` | Node capabilities |
| `sandbox list/recreate/explain` | Sandbox management |

#### Skills & Plugins
| Command | Description |
|---------|-------------|
| `skills list/info/check` | Skill management |
| `plugins list/info/install/enable/disable` | Plugin management |
| `hooks list/info/enable/disable/install` | Hook management |

#### System
| Command | Description |
|---------|-------------|
| `system event` | Enqueue system event |
| `system heartbeat` | Heartbeat controls |
| `system presence` | List presence entries |
| `memory status/index/search` | Memory management |
| `logs --follow` | Tail gateway logs |
| `pairing list/approve` | DM pairing |
| `security audit` | Security auditing |
| `tui` | Terminal UI |
| `reset` | Reset config/state |
| `uninstall` | Uninstall services |
| `update` | Update OpenClaw |

---

## 18. Nodes & Devices

### Node Types

| Type | Platforms | Capabilities |
|------|-----------|-------------|
| **Companion** | macOS, iOS, Android | Canvas, camera, screen, location, system commands |
| **Headless** | Linux, Windows, macOS | `system.run`, `system.which` only |
| **Mac Menu Bar** | macOS | Direct Gateway connection |

### Capabilities by Device

| Capability | Mobile | Mac | Headless |
|------------|--------|-----|----------|
| Canvas/screenshots | Yes | Yes | No |
| Camera (photo/video) | Yes | No | No |
| Screen recording | Yes | Yes | No |
| Location services | Yes | No | No |
| SMS (Android) | Yes | No | No |
| System commands | No | Yes | Yes |
| Notifications | No | Yes | No |

### Pairing

- Nodes present device identity on connection
- Gateway creates pairing request for `role: node`
- Approve via CLI: `openclaw devices approve <requestId>`
- Exec approvals enforce command allowlists per node

---

## 19. HTTP APIs

### OpenAI-Compatible Chat Completions

- **Endpoint**: `POST /v1/chat/completions`
- **Status**: Disabled by default; enable via config
- **Auth**: Bearer token matching Gateway auth
- **Agent selection**: `model: "openclaw:<agentId>"`, or `x-openclaw-agent-id` header
- **Sessions**: Stateless by default; include `user` field for persistent sessions
- **Streaming**: SSE with `stream: true`

### Tools Invoke API

- **Endpoint**: `POST /tools/invoke`
- **Auth**: Bearer token
- **Payload**: `{ tool, action?, args?, sessionKey?, dryRun? }`
- **Policy**: Tools filtered through profiles, allow-lists, agent/group policies
- **Default deny-list**: `sessions_spawn`, `sessions_send`, `gateway`, `whatsapp_login`
- **Max payload**: 2 MB

### Webhook Endpoints

- `POST /hooks/wake` — System event for main session
- `POST /hooks/agent` — Isolated agent turn
- `POST /hooks/<name>` — Custom mapped routes

---

## 20. Configuration Reference

### Config File

- **Location**: `~/.openclaw/openclaw.json`
- **Format**: JSON5 (comments + trailing commas allowed)
- **Includes**: `$include` for splitting config into files
- **Environment substitution**: `${VAR_NAME}` in any string value

### Key Configuration Sections

```
agents.defaults.*          → Model, workspace, timeouts, sandboxing
agents.list[]              → Per-agent overrides
bindings[]                 → Multi-agent routing rules
channels.*                 → Per-channel configuration
session.*                  → Session management
messages.*                 → Response handling, queuing, TTS
tools.*                    → Tool profiles, filtering, exec config
skills.*                   → Skill configuration
plugins.*                  → Plugin configuration
gateway.*                  → Gateway bind, auth, hot reload
browser.*                  → Browser tool configuration
cron.*                     → Scheduled jobs
hooks.*                    → Webhook configuration
logging.*                  → Log levels and output
env.*                      → Environment variables
auth.*                     → Auth profile management
models.*                   → Custom model providers
talk.*                     → Voice/TTS configuration
discovery.*                → mDNS/wide-area discovery
canvasHost.*               → Canvas file serving
```

### Environment Variable Fallbacks

| Variable | Usage |
|----------|-------|
| `ANTHROPIC_API_KEY` | Anthropic auth |
| `OPENAI_API_KEY` | OpenAI auth |
| `GEMINI_API_KEY` | Google Gemini auth |
| `TELEGRAM_BOT_TOKEN` | Telegram |
| `DISCORD_BOT_TOKEN` | Discord |
| `SLACK_BOT_TOKEN` | Slack |
| `SLACK_APP_TOKEN` | Slack Socket Mode |
| `OPENCLAW_GATEWAY_PORT` | Gateway port override |
| `OPENCLAW_GATEWAY_TOKEN` | Gateway auth |
| `OPENCLAW_GATEWAY_PASSWORD` | Gateway password auth |
| `ELEVENLABS_API_KEY` | TTS voice |

### Important Defaults Summary

| Setting | Default |
|---------|---------|
| Gateway port | 18789 |
| Gateway bind | loopback |
| Max concurrent agents | 3 |
| Session reset | daily at 4am |
| Group history limit | 50 messages |
| DM policy | pairing |
| Group policy | allowlist |
| Thinking mode | low |
| Response prefix | lobster emoji |
| Ack reaction | eyes emoji |
| Context tokens | 200000 |
| Timeout | 600 seconds |
| Heartbeat interval | 30 minutes |
| Inbound debounce | 2000ms |

---

## Appendix: Documentation Index

Total: 262 documentation pages across 20 categories:

- **Automation**: 8 docs (cron, hooks, webhooks, polling, Gmail PubSub)
- **Channels**: 28 docs (WhatsApp, Telegram, Discord, Slack, Signal, LINE, Teams, iMessage, Matrix, IRC, etc.)
- **CLI Reference**: 31 docs (40+ commands with flags)
- **Concepts**: 32 docs (architecture, agent loop, memory, sessions, models, streaming, etc.)
- **Gateway**: 34 docs (auth, config, health, protocol, remote, sandboxing, security)
- **Getting Started**: 11 docs (bootstrapping, onboarding, setup, wizard)
- **Help & Support**: 7 docs (debugging, environment, FAQ, troubleshooting)
- **Installation**: 20 docs (Docker, Fly, GCP, Hetzner, Node, Railway, etc.)
- **Nodes**: 6 docs (audio, camera, images, location, talk, voicewake)
- **Platforms**: 30 docs (Android, iOS, Linux, macOS, Windows)
- **Model Providers**: 13 docs (Anthropic, OpenAI, Gemini, OpenRouter, etc.)
- **Reference**: 15 docs (RPC, templates, token use, releasing)
- **Security**: 1 doc (formal verification)
- **Tools**: 22 docs (browser, exec, subagents, skills, slash commands)
- **Web Interfaces**: 4 docs (Control UI, dashboard, TUI, WebChat)
