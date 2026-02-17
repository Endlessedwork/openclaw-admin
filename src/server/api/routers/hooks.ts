import { createTRPCRouter, gatewayProcedure } from "../trpc"
import { RPC } from "@/lib/gateway/rpc-methods"
import { z } from "zod"

interface HookEntry {
  readonly id: string
  readonly name: string
  readonly event?: string
  readonly enabled: boolean
}

export const hooksRouter = createTRPCRouter({
  list: gatewayProcedure.query(async ({ ctx }) => {
    return ctx.gateway.call<readonly HookEntry[]>(RPC.HOOKS_LIST)
  }),

  toggle: gatewayProcedure
    .input(
      z.object({
        hookId: z.string().min(1),
        enabled: z.boolean(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await ctx.audit.log("hooks.toggle", input.hookId, {
        enabled: input.enabled,
      })
      return ctx.gateway.call(RPC.HOOKS_TOGGLE, {
        id: input.hookId,
        enabled: input.enabled,
      })
    }),
})
