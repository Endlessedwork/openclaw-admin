import { createTRPCRouter, gatewayProcedure } from "../trpc"
import { RPC } from "@/lib/gateway/rpc-methods"
import { memorySearchInput } from "@/validators/config"

interface MemorySearchResult {
  readonly id: string
  readonly content: string
  readonly score: number
  readonly metadata?: Record<string, unknown>
}

interface MemoryStatusResult {
  readonly indexed: number
  readonly lastIndexed?: string
  readonly provider?: string
  readonly agentCount?: number
}

export const memoryRouter = createTRPCRouter({
  search: gatewayProcedure
    .input(memorySearchInput)
    .query(async ({ ctx, input }) => {
      return ctx.gateway.call<readonly MemorySearchResult[]>(RPC.MEMORY_SEARCH, input)
    }),

  status: gatewayProcedure.query(async ({ ctx }) => {
    return ctx.gateway.call<MemoryStatusResult>(RPC.MEMORY_STATUS)
  }),

  reindex: gatewayProcedure.mutation(async ({ ctx }) => {
    await ctx.audit.log("memory.reindex")
    return ctx.gateway.call(RPC.MEMORY_INDEX)
  }),
})
