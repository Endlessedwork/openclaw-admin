import { createTRPCRouter, gatewayProcedure } from "../trpc"
import { RPC } from "@/lib/gateway/rpc-methods"

interface NodeEntry {
  readonly id: string
  readonly name?: string
  readonly status: string
  readonly lastSeen?: string
  readonly address?: string
}

export const nodesRouter = createTRPCRouter({
  list: gatewayProcedure.query(async ({ ctx }) => {
    return ctx.gateway.call<readonly NodeEntry[]>(RPC.NODES_LIST)
  }),
})
