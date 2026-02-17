import { createTRPCRouter, publicProcedure } from "../trpc"
import { auditLogs } from "@/server/db/schema"
import { desc, eq, and, gte } from "drizzle-orm"
import { z } from "zod"

export const auditRouter = createTRPCRouter({
  list: publicProcedure
    .input(
      z.object({
        action: z.string().optional(),
        status: z.enum(["success", "error"]).optional(),
        since: z.string().optional(),
        limit: z.number().int().min(1).max(500).default(100),
        offset: z.number().int().min(0).default(0),
      })
    )
    .query(async ({ ctx, input }) => {
      const conditions = []

      if (input.action) {
        conditions.push(eq(auditLogs.action, input.action))
      }
      if (input.status) {
        conditions.push(eq(auditLogs.status, input.status))
      }
      if (input.since) {
        conditions.push(gte(auditLogs.createdAt, input.since))
      }

      const where = conditions.length > 0 ? and(...conditions) : undefined

      const items = await ctx.db
        .select()
        .from(auditLogs)
        .where(where)
        .orderBy(desc(auditLogs.createdAt))
        .limit(input.limit)
        .offset(input.offset)

      return items
    }),

  actions: publicProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db
      .selectDistinct({ action: auditLogs.action })
      .from(auditLogs)
      .orderBy(auditLogs.action)
    return rows.map((r) => r.action)
  }),
})
