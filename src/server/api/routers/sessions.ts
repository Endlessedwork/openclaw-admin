import { createTRPCRouter, gatewayProcedure } from "../trpc"
import { RPC } from "@/lib/gateway/rpc-methods"
import { sessionKeyInput, sessionListInput } from "@/validators/config"
import { z } from "zod"
import type { SessionSummary, SessionDetail } from "@/types/session"

export const sessionsRouter = createTRPCRouter({
  list: gatewayProcedure
    .input(sessionListInput)
    .query(async ({ ctx, input }) => {
      return ctx.gateway.call<readonly SessionSummary[]>(
        RPC.SESSIONS_LIST,
        input
      )
    }),

  get: gatewayProcedure
    .input(sessionKeyInput)
    .query(async ({ ctx, input }) => {
      return ctx.gateway.call<SessionDetail>(RPC.SESSIONS_GET, {
        sessionKey: input.sessionKey,
      })
    }),

  delete: gatewayProcedure
    .input(sessionKeyInput)
    .mutation(async ({ ctx, input }) => {
      await ctx.audit.log("session.delete", input.sessionKey)
      return ctx.gateway.call(RPC.SESSIONS_DELETE, {
        sessionKey: input.sessionKey,
      })
    }),

  send: gatewayProcedure
    .input(
      z.object({
        sessionKey: z.string().min(1),
        message: z.string().min(1),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await ctx.audit.log("session.send", input.sessionKey, {
        messageLength: input.message.length,
      })
      return ctx.gateway.call(RPC.SESSIONS_SEND, {
        sessionKey: input.sessionKey,
        message: input.message,
      })
    }),
})
