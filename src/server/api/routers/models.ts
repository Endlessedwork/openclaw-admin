import { createTRPCRouter, gatewayProcedure } from "../trpc"
import { RPC } from "@/lib/gateway/rpc-methods"
import { modelConfigInput } from "@/validators/config"

interface ModelProvider {
  readonly id: string
  readonly name: string
  readonly models: readonly ModelInfo[]
}

interface ModelInfo {
  readonly id: string
  readonly name: string
  readonly contextWindow?: number
  readonly maxOutput?: number
}

interface ModelStatusResult {
  readonly primary: string | null
  readonly fallbacks: readonly string[]
  readonly providers: readonly ModelProvider[]
}

export const modelsRouter = createTRPCRouter({
  list: gatewayProcedure.query(async ({ ctx }) => {
    return ctx.gateway.call<readonly ModelProvider[]>(RPC.MODELS_LIST)
  }),

  status: gatewayProcedure.query(async ({ ctx }) => {
    return ctx.gateway.call<ModelStatusResult>(RPC.MODELS_STATUS)
  }),

  configure: gatewayProcedure
    .input(modelConfigInput)
    .mutation(async ({ ctx, input }) => {
      await ctx.audit.log("models.configure", input.path, {
        value: input.value,
      })
      return ctx.gateway.call(RPC.CONFIG_PATCH, {
        patch: { [input.path]: input.value },
      })
    }),

  setDefault: gatewayProcedure
    .input(modelConfigInput)
    .mutation(async ({ ctx, input }) => {
      await ctx.audit.log("models.setDefault", undefined, {
        model: input.value,
      })
      return ctx.gateway.call(RPC.CONFIG_PATCH, {
        patch: { "agents.defaults.model.primary": input.value },
      })
    }),

  setFallbacks: gatewayProcedure
    .input(modelConfigInput)
    .mutation(async ({ ctx, input }) => {
      await ctx.audit.log("models.setFallbacks", undefined, {
        fallbacks: input.value,
      })
      return ctx.gateway.call(RPC.CONFIG_PATCH, {
        patch: { "agents.defaults.model.fallbacks": input.value },
      })
    }),
})
