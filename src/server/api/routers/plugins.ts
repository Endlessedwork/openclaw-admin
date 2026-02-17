import { createTRPCRouter, gatewayProcedure } from "../trpc"
import { RPC } from "@/lib/gateway/rpc-methods"
import { z } from "zod"

interface PluginEntry {
  readonly id: string
  readonly name: string
  readonly version?: string
  readonly description?: string
  readonly enabled: boolean
}

export const pluginsRouter = createTRPCRouter({
  list: gatewayProcedure.query(async ({ ctx }) => {
    return ctx.gateway.call<readonly PluginEntry[]>(RPC.PLUGINS_LIST)
  }),

  toggle: gatewayProcedure
    .input(
      z.object({
        pluginId: z.string().min(1),
        enabled: z.boolean(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await ctx.audit.log("plugins.toggle", input.pluginId, {
        enabled: input.enabled,
      })
      return ctx.gateway.call(RPC.PLUGINS_TOGGLE, {
        id: input.pluginId,
        enabled: input.enabled,
      })
    }),
})
