import type { AgentSummary, AgentDetail } from "@/types/agent"
import type { ChannelStatus } from "@/types/channel"
import type { CronJob, CronRunEntry } from "@/types/cron"
import type { LogEntry, LogLevel } from "@/types/log"
import type { ActivityEvent, ActivityEventType } from "@/types/activity"
import type { GatewayHealth, PresenceEntry } from "@/types/gateway"
import type { SessionSummary } from "@/types/session"

let counter = 0
function nextId(): string {
  return `test-${++counter}`
}

export function resetFactoryCounter(): void {
  counter = 0
}

export function buildAgent(overrides: Partial<AgentSummary> = {}): AgentSummary {
  const id = nextId()
  return {
    id,
    name: `Agent ${id}`,
    status: "idle",
    model: "openai/gpt-4o",
    workspace: "/workspace",
    isDefault: false,
    activeSessions: 0,
    ...overrides,
  }
}

export function buildAgentDetail(overrides: Partial<AgentDetail> = {}): AgentDetail {
  return {
    ...buildAgent(),
    config: {},
    tools: [],
    skills: [],
    ...overrides,
  }
}

export function buildChannel(overrides: Partial<ChannelStatus> = {}): ChannelStatus {
  return {
    channel: "telegram",
    accountId: nextId(),
    displayName: "Test Channel",
    connected: true,
    ...overrides,
  }
}

export function buildCronJob(overrides: Partial<CronJob> = {}): CronJob {
  return {
    id: nextId(),
    name: "Test Cron",
    schedule: { kind: "cron", expression: "*/5 * * * *" },
    message: "Test message",
    delivery: "none",
    enabled: true,
    runCount: 0,
    ...overrides,
  }
}

export function buildCronRun(overrides: Partial<CronRunEntry> = {}): CronRunEntry {
  return {
    id: nextId(),
    jobId: nextId(),
    startedAt: new Date().toISOString(),
    status: "success",
    ...overrides,
  }
}

export function buildLogEntry(overrides: Partial<LogEntry> = {}): LogEntry {
  return {
    id: nextId(),
    timestamp: new Date().toISOString(),
    level: "info" as LogLevel,
    message: "Test log message",
    ...overrides,
  }
}

export function buildActivityEvent(overrides: Partial<ActivityEvent> = {}): ActivityEvent {
  return {
    id: nextId(),
    type: "agent:run:start" as ActivityEventType,
    title: "Test event",
    timestamp: new Date().toISOString(),
    ...overrides,
  }
}

export function buildGatewayHealth(overrides: Partial<GatewayHealth> = {}): GatewayHealth {
  return {
    status: "healthy",
    uptime: 3600,
    version: "1.0.0",
    agents: 2,
    activeSessions: 5,
    channels: 3,
    cpu: 15.5,
    memory: 256000000,
    memoryTotal: 1024000000,
    ...overrides,
  }
}

export function buildPresenceEntry(overrides: Partial<PresenceEntry> = {}): PresenceEntry {
  return {
    clientId: nextId(),
    role: "operator",
    connectedAt: new Date().toISOString(),
    ...overrides,
  }
}

export function buildSession(overrides: Partial<SessionSummary> = {}): SessionSummary {
  return {
    key: nextId(),
    agentId: "agent-1",
    messageCount: 10,
    createdAt: new Date().toISOString(),
    lastMessageAt: new Date().toISOString(),
    status: "active",
    ...overrides,
  }
}
