import { createTRPCRouter, gatewayProcedure } from "../trpc"
import { RPC } from "@/lib/gateway/rpc-methods"
import {
  createCronInput,
  updateCronInput,
  cronJobIdInput,
  cronToggleInput,
  cronHistoryInput,
} from "@/validators/cron"
import type { CronJob, CronRunEntry } from "@/types/cron"

export const cronRouter = createTRPCRouter({
  list: gatewayProcedure.query(async ({ ctx }) => {
    return ctx.gateway.call<readonly CronJob[]>(RPC.CRON_LIST)
  }),

  create: gatewayProcedure
    .input(createCronInput)
    .mutation(async ({ ctx, input }) => {
      await ctx.audit.log("cron.create", input.name, {
        schedule: input.schedule,
      })
      return ctx.gateway.call(RPC.CRON_ADD, input)
    }),

  update: gatewayProcedure
    .input(updateCronInput)
    .mutation(async ({ ctx, input }) => {
      await ctx.audit.log("cron.update", input.jobId, input)
      return ctx.gateway.call(RPC.CRON_EDIT, input)
    }),

  delete: gatewayProcedure
    .input(cronJobIdInput)
    .mutation(async ({ ctx, input }) => {
      await ctx.audit.log("cron.delete", input.jobId)
      return ctx.gateway.call(RPC.CRON_REMOVE, { id: input.jobId })
    }),

  toggle: gatewayProcedure
    .input(cronToggleInput)
    .mutation(async ({ ctx, input }) => {
      await ctx.audit.log("cron.toggle", input.jobId, {
        enabled: input.enabled,
      })
      return ctx.gateway.call(RPC.CRON_TOGGLE, {
        id: input.jobId,
        enabled: input.enabled,
      })
    }),

  runNow: gatewayProcedure
    .input(cronJobIdInput)
    .mutation(async ({ ctx, input }) => {
      await ctx.audit.log("cron.runNow", input.jobId)
      return ctx.gateway.call(RPC.CRON_RUN, { id: input.jobId })
    }),

  history: gatewayProcedure
    .input(cronHistoryInput)
    .query(async ({ ctx, input }) => {
      return ctx.gateway.call<readonly CronRunEntry[]>(RPC.CRON_RUNS, {
        id: input.jobId,
        limit: input.limit,
      })
    }),
})
