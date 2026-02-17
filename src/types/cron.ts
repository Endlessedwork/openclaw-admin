export interface CronJob {
  readonly id: string
  readonly name: string
  readonly schedule: CronSchedule
  readonly message: string
  readonly agentId?: string
  readonly delivery: "announce" | "webhook" | "none"
  readonly enabled: boolean
  readonly lastRun?: string
  readonly nextRun?: string
  readonly runCount: number
}

export type CronSchedule =
  | { readonly kind: "cron"; readonly expression: string; readonly timezone?: string }
  | { readonly kind: "every"; readonly intervalMs: number }
  | { readonly kind: "at"; readonly timestamp: string }

export interface CronRunEntry {
  readonly id: string
  readonly jobId: string
  readonly startedAt: string
  readonly finishedAt?: string
  readonly status: "success" | "error" | "timeout" | "running"
  readonly result?: string
  readonly error?: string
  readonly duration?: number
}
