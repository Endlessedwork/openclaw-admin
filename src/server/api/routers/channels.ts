import { createTRPCRouter, gatewayProcedure } from "../trpc"
import { RPC } from "@/lib/gateway/rpc-methods"
import { channelLoginInput, channelLogoutInput, channelConfigInput } from "@/validators/channel"
import type { ChannelStatus } from "@/types/channel"

export const channelsRouter = createTRPCRouter({
  list: gatewayProcedure.query(async ({ ctx }) => {
    return ctx.gateway.call<readonly ChannelStatus[]>(RPC.CHANNELS_STATUS)
  }),

  login: gatewayProcedure
    .input(channelLoginInput)
    .mutation(async ({ ctx, input }) => {
      await ctx.audit.log("channel.login", input.channel, {
        accountId: input.accountId,
      })
      return ctx.gateway.call(RPC.CHANNELS_LOGIN, {
        channel: input.channel,
        accountId: input.accountId,
      })
    }),

  logout: gatewayProcedure
    .input(channelLogoutInput)
    .mutation(async ({ ctx, input }) => {
      await ctx.audit.log("channel.logout", input.channel, {
        accountId: input.accountId,
      })
      return ctx.gateway.call(RPC.CHANNELS_LOGOUT, {
        channel: input.channel,
        accountId: input.accountId,
      })
    }),

  configure: gatewayProcedure
    .input(channelConfigInput)
    .mutation(async ({ ctx, input }) => {
      await ctx.audit.log("channel.configure", input.channel, {
        accountId: input.accountId,
      })
      return ctx.gateway.call(RPC.CONFIG_PATCH, {
        patch: {
          [`channels.${input.channel}${input.accountId ? `.accounts.${input.accountId}` : ""}`]:
            input.config,
        },
      })
    }),
})
