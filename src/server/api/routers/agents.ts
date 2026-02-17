import { createTRPCRouter, gatewayProcedure } from "../trpc"
import { RPC } from "@/lib/gateway/rpc-methods"
import { agentIdInput, sendMessageInput, stopRunInput, updateConfigInput } from "@/validators/agent"
import { createId } from "@/lib/utils/id"
import type { AgentSummary, AgentDetail } from "@/types/agent"

export const agentsRouter = createTRPCRouter({
  list: gatewayProcedure.query(async ({ ctx }) => {
    return ctx.gateway.call<readonly AgentSummary[]>(RPC.AGENTS_LIST)
  }),

  get: gatewayProcedure
    .input(agentIdInput)
    .query(async ({ ctx, input }) => {
      return ctx.gateway.call<AgentDetail>(RPC.AGENTS_GET, {
        agentId: input.agentId,
      })
    }),

  getConfig: gatewayProcedure
    .input(agentIdInput)
    .query(async ({ ctx, input }) => {
      return ctx.gateway.call<Record<string, unknown>>(RPC.CONFIG_GET, {
        path: `agents.list`,
        agentId: input.agentId,
      })
    }),

  updateConfig: gatewayProcedure
    .input(updateConfigInput)
    .mutation(async ({ ctx, input }) => {
      await ctx.audit.log("config.update", input.path, {
        value: input.value,
      })
      return ctx.gateway.call(RPC.CONFIG_PATCH, {
        patch: { [input.path]: input.value },
      })
    }),

  sendMessage: gatewayProcedure
    .input(sendMessageInput)
    .mutation(async ({ ctx, input }) => {
      await ctx.audit.log("chat.send", input.agentId, {
        messageLength: input.message.length,
      })
      return ctx.gateway.call(RPC.CHAT_SEND, {
        message: input.message,
        agentId: input.agentId,
        sessionKey: input.sessionKey,
        idempotencyKey: createId(),
      })
    }),

  stop: gatewayProcedure
    .input(stopRunInput)
    .mutation(async ({ ctx, input }) => {
      await ctx.audit.log("agent.stop", input.runId)
      return ctx.gateway.call(RPC.CHAT_ABORT, { runId: input.runId })
    }),
})
