export const GATEWAY_DEFAULTS = {
  url: "ws://127.0.0.1:18789",
  reconnect: {
    maxRetries: 10,
    baseDelay: 1000,
    maxDelay: 30000,
  },
} as const

export const SSE_HEARTBEAT_INTERVAL_MS = 15000

export const RPC_TIMEOUT_MS = 30000

export const GATEWAY_EVENTS = {
  PRESENCE: "presence",
  TICK: "tick",
  AGENT_LIFECYCLE: "agent:lifecycle",
  AGENT_ASSISTANT: "agent:assistant",
  AGENT_TOOL: "agent:tool",
  CHANNEL_STATUS: "channel:status",
  CRON_RUN: "cron:run",
  LOG: "log",
} as const
