import { createTRPCRouter, gatewayProcedure } from "../trpc"
import { RPC } from "@/lib/gateway/rpc-methods"
import { deviceApproveInput } from "@/validators/config"

interface DeviceEntry {
  readonly requestId: string
  readonly name?: string
  readonly deviceType?: string
  readonly status: string
  readonly createdAt?: string
}

export const devicesRouter = createTRPCRouter({
  list: gatewayProcedure.query(async ({ ctx }) => {
    return ctx.gateway.call<readonly DeviceEntry[]>(RPC.DEVICES_LIST)
  }),

  approve: gatewayProcedure
    .input(deviceApproveInput)
    .mutation(async ({ ctx, input }) => {
      await ctx.audit.log("devices.approve", input.requestId)
      return ctx.gateway.call(RPC.DEVICES_APPROVE, {
        requestId: input.requestId,
      })
    }),
})
