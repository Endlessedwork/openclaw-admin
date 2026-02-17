export interface SessionSummary {
  readonly key: string
  readonly agentId: string
  readonly channel?: string
  readonly peer?: string
  readonly messageCount: number
  readonly createdAt: string
  readonly lastMessageAt: string
  readonly status: "active" | "idle" | "expired"
}

export interface SessionMessage {
  readonly role: "user" | "assistant" | "system" | "tool"
  readonly content: string
  readonly timestamp: string
  readonly metadata?: Record<string, unknown>
}

export interface SessionDetail extends SessionSummary {
  readonly messages: readonly SessionMessage[]
}
