import { z } from "zod"

export const channelLoginInput = z.object({
  channel: z.string().min(1),
  accountId: z.string().optional(),
})

export const channelLogoutInput = z.object({
  channel: z.string().min(1),
  accountId: z.string().optional(),
})

export const channelConfigInput = z.object({
  channel: z.string().min(1),
  accountId: z.string().optional(),
  config: z.record(z.string(), z.unknown()),
})
