import { z } from "zod"

export const cronScheduleInput = z.union([
  z.object({
    kind: z.literal("cron"),
    expression: z.string().min(1),
    timezone: z.string().optional(),
  }),
  z.object({
    kind: z.literal("every"),
    intervalMs: z.number().positive(),
  }),
  z.object({
    kind: z.literal("at"),
    timestamp: z.string().datetime(),
  }),
])

export const createCronInput = z.object({
  name: z.string().min(1).max(200),
  schedule: cronScheduleInput,
  message: z.string().min(1).max(10000),
  delivery: z.enum(["announce", "webhook", "none"]).default("none"),
  agentId: z.string().optional(),
})

export const updateCronInput = z.object({
  jobId: z.string().min(1),
  name: z.string().min(1).max(200).optional(),
  schedule: cronScheduleInput.optional(),
  message: z.string().min(1).max(10000).optional(),
  delivery: z.enum(["announce", "webhook", "none"]).optional(),
  agentId: z.string().optional(),
})

export const cronJobIdInput = z.object({
  jobId: z.string().min(1),
})

export const cronToggleInput = z.object({
  jobId: z.string().min(1),
  enabled: z.boolean(),
})

export const cronHistoryInput = z.object({
  jobId: z.string().min(1),
  limit: z.number().int().min(1).max(100).default(20),
})
