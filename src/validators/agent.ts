import { z } from "zod"

export const agentIdInput = z.object({
  agentId: z.string().min(1),
})

export const sendMessageInput = z.object({
  agentId: z.string().optional(),
  message: z.string().min(1).max(50000),
  sessionKey: z.string().optional(),
})

export const stopRunInput = z.object({
  runId: z.string().min(1),
})

export const updateConfigInput = z.object({
  path: z.string().min(1),
  value: z.unknown(),
})
