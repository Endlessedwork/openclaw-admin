export interface AgentSummary {
  readonly id: string
  readonly name: string
  readonly status: AgentStatus
  readonly model: string
  readonly workspace: string
  readonly isDefault: boolean
  readonly activeSessions: number
  readonly lastActivity?: string
  readonly identity?: AgentIdentity
}

export type AgentStatus = "idle" | "running" | "error" | "offline"

export interface AgentIdentity {
  readonly name: string
  readonly emoji?: string
  readonly theme?: string
  readonly avatar?: string
}

export interface AgentDetail extends AgentSummary {
  readonly config: Record<string, unknown>
  readonly tools: readonly string[]
  readonly skills: readonly string[]
  readonly memoryStatus?: MemoryStatus
}

export interface MemoryStatus {
  readonly indexed: number
  readonly lastIndexed?: string
  readonly provider?: string
}
