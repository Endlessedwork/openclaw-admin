export type LogLevel = "debug" | "info" | "warn" | "error" | "fatal"

export interface LogEntry {
  readonly id: string
  readonly timestamp: string
  readonly level: LogLevel
  readonly message: string
  readonly source?: string
  readonly agentId?: string
  readonly metadata?: Record<string, unknown>
}
