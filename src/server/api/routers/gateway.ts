import { createTRPCRouter, gatewayProcedure } from "../trpc"
import { RPC } from "@/lib/gateway/rpc-methods"
import { configPatchInput, configGetInput } from "@/validators/config"
import type { GatewayHealth, PresenceEntry } from "@/types/gateway"

export const gatewayRouter = createTRPCRouter({
  status: gatewayProcedure.query(async ({ ctx }) => {
    return ctx.gateway.call<GatewayHealth>(RPC.GATEWAY_HEALTH)
  }),

  config: gatewayProcedure
    .input(configGetInput)
    .query(async ({ ctx, input }) => {
      return ctx.gateway.call<Record<string, unknown>>(RPC.CONFIG_GET, {
        path: input.path,
      })
    }),

  updateConfig: gatewayProcedure
    .input(configPatchInput)
    .mutation(async ({ ctx, input }) => {
      await ctx.audit.log("gateway.config.update", undefined, {
        patchKeys: Object.keys(input.patch),
      })
      return ctx.gateway.call(RPC.CONFIG_PATCH, { patch: input.patch })
    }),

  restart: gatewayProcedure.mutation(async ({ ctx }) => {
    await ctx.audit.log("gateway.restart")
    return ctx.gateway.call(RPC.GATEWAY_RESTART)
  }),

  presence: gatewayProcedure.query(async ({ ctx }) => {
    return ctx.gateway.call<readonly PresenceEntry[]>(RPC.PRESENCE_LIST)
  }),

  connectionStatus: gatewayProcedure.query(async ({ ctx }) => {
    return {
      connected: ctx.gateway.isConnected(),
      status: ctx.gateway.getStatus(),
    }
  }),
})
