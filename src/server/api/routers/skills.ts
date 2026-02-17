import { createTRPCRouter, gatewayProcedure } from "../trpc"
import { RPC } from "@/lib/gateway/rpc-methods"
import { z } from "zod"

interface SkillEntry {
  readonly id: string
  readonly name: string
  readonly description?: string
  readonly enabled: boolean
}

export const skillsRouter = createTRPCRouter({
  list: gatewayProcedure.query(async ({ ctx }) => {
    return ctx.gateway.call<readonly SkillEntry[]>(RPC.SKILLS_LIST)
  }),

  toggle: gatewayProcedure
    .input(
      z.object({
        skillId: z.string().min(1),
        enabled: z.boolean(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await ctx.audit.log("skills.toggle", input.skillId, {
        enabled: input.enabled,
      })
      return ctx.gateway.call(RPC.SKILLS_TOGGLE, {
        id: input.skillId,
        enabled: input.enabled,
      })
    }),
})
