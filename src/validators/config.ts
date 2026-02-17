import { z } from "zod"

export const configPatchInput = z.object({
  patch: z.record(z.string(), z.unknown()),
})

export const configApplyInput = z.object({
  config: z.record(z.string(), z.unknown()),
})

export const configGetInput = z.object({
  path: z.string().optional(),
})

export const sessionKeyInput = z.object({
  sessionKey: z.string().min(1),
})

export const sessionListInput = z.object({
  agentId: z.string().optional(),
  limit: z.number().int().min(1).max(100).default(50),
  offset: z.number().int().min(0).default(0),
})

export const memorySearchInput = z.object({
  query: z.string().min(1).max(1000),
  agentId: z.string().optional(),
  limit: z.number().int().min(1).max(50).default(10),
})

export const modelConfigInput = z.object({
  path: z.string().min(1),
  value: z.unknown(),
})

export const deviceApproveInput = z.object({
  requestId: z.string().min(1),
})

export const paginationInput = z.object({
  limit: z.number().int().min(1).max(100).default(50),
  offset: z.number().int().min(0).default(0),
})
