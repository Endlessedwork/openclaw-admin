import { createTRPCRouter, gatewayProcedure } from "../trpc"
import { RPC } from "@/lib/gateway/rpc-methods"
import { z } from "zod"
import type { LogEntry } from "@/types/log"

export const logsRouter = createTRPCRouter({
  query: gatewayProcedure
    .input(
      z.object({
        level: z.enum(["debug", "info", "warn", "error", "fatal"]).optional(),
        source: z.string().optional(),
        agentId: z.string().optional(),
        limit: z.number().int().min(1).max(500).default(100),
        before: z.string().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      return ctx.gateway.call<readonly LogEntry[]>(RPC.LOGS_TAIL, input)
    }),
})
