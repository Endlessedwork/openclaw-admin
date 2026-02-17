import { createTRPCRouter, gatewayProcedure } from "../trpc"
import { RPC } from "@/lib/gateway/rpc-methods"
import { configPatchInput, configApplyInput, configGetInput } from "@/validators/config"

export const configRouter = createTRPCRouter({
  get: gatewayProcedure
    .input(configGetInput)
    .query(async ({ ctx, input }) => {
      return ctx.gateway.call<Record<string, unknown>>(RPC.CONFIG_GET, {
        path: input.path,
      })
    }),

  patch: gatewayProcedure
    .input(configPatchInput)
    .mutation(async ({ ctx, input }) => {
      await ctx.audit.log("config.patch", undefined, {
        patchKeys: Object.keys(input.patch),
      })
      return ctx.gateway.call(RPC.CONFIG_PATCH, { patch: input.patch })
    }),

  applyFull: gatewayProcedure
    .input(configApplyInput)
    .mutation(async ({ ctx, input }) => {
      await ctx.audit.log("config.apply", undefined, {
        configKeys: Object.keys(input.config),
      })
      return ctx.gateway.call(RPC.CONFIG_APPLY, { config: input.config })
    }),
})
