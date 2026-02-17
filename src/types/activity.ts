export type ActivityEventType =
  | "agent:run:start"
  | "agent:run:end"
  | "agent:error"
  | "channel:connected"
  | "channel:disconnected"
  | "cron:executed"
  | "config:updated"
  | "system:restart"

export interface ActivityEvent {
  readonly id: string
  readonly type: ActivityEventType
  readonly title: string
  readonly description?: string
  readonly timestamp: string
  readonly agentId?: string
  readonly metadata?: Record<string, unknown>
}
