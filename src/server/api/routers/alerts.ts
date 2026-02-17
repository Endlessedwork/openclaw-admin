import { createTRPCRouter, publicProcedure } from "../trpc"
import { alertRules, alertHistory } from "@/server/db/schema"
import { eq, desc } from "drizzle-orm"
import { z } from "zod"

const createAlertInput = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  condition: z.object({
    metric: z.string().min(1),
    operator: z.enum(["gt", "lt", "gte", "lte", "eq", "neq"]),
    threshold: z.number(),
  }),
  actions: z.array(
    z.object({
      type: z.string().min(1),
      config: z.record(z.string(), z.unknown()),
    })
  ),
  cooldownMinutes: z.number().int().min(1).max(1440).default(5),
})

const updateAlertInput = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(200).optional(),
  description: z.string().max(1000).optional(),
  condition: z
    .object({
      metric: z.string().min(1),
      operator: z.enum(["gt", "lt", "gte", "lte", "eq", "neq"]),
      threshold: z.number(),
    })
    .optional(),
  actions: z
    .array(
      z.object({
        type: z.string().min(1),
        config: z.record(z.string(), z.unknown()),
      })
    )
    .optional(),
  enabled: z.boolean().optional(),
  cooldownMinutes: z.number().int().min(1).max(1440).optional(),
})

export const alertsRouter = createTRPCRouter({
  list: publicProcedure.query(async ({ ctx }) => {
    return ctx.db.select().from(alertRules).orderBy(desc(alertRules.createdAt))
  }),

  get: publicProcedure
    .input(z.object({ id: z.string().min(1) }))
    .query(async ({ ctx, input }) => {
      const [rule] = await ctx.db
        .select()
        .from(alertRules)
        .where(eq(alertRules.id, input.id))
      return rule ?? null
    }),

  create: publicProcedure
    .input(createAlertInput)
    .mutation(async ({ ctx, input }) => {
      const [rule] = await ctx.db
        .insert(alertRules)
        .values({
          name: input.name,
          description: input.description ?? null,
          condition: input.condition,
          actions: input.actions,
          cooldownMinutes: input.cooldownMinutes,
        })
        .returning()
      await ctx.audit.log("alerts.create", rule.id, { name: input.name })
      return rule
    }),

  update: publicProcedure
    .input(updateAlertInput)
    .mutation(async ({ ctx, input }) => {
      const { id, ...updates } = input
      const values: Record<string, unknown> = {
        updatedAt: new Date().toISOString(),
      }
      if (updates.name !== undefined) values.name = updates.name
      if (updates.description !== undefined) values.description = updates.description
      if (updates.condition !== undefined) values.condition = updates.condition
      if (updates.actions !== undefined) values.actions = updates.actions
      if (updates.enabled !== undefined) values.enabled = updates.enabled
      if (updates.cooldownMinutes !== undefined) values.cooldownMinutes = updates.cooldownMinutes

      const [rule] = await ctx.db
        .update(alertRules)
        .set(values)
        .where(eq(alertRules.id, id))
        .returning()
      await ctx.audit.log("alerts.update", id)
      return rule
    }),

  delete: publicProcedure
    .input(z.object({ id: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.delete(alertRules).where(eq(alertRules.id, input.id))
      await ctx.audit.log("alerts.delete", input.id)
      return { ok: true }
    }),

  history: publicProcedure
    .input(
      z.object({
        ruleId: z.string().optional(),
        limit: z.number().int().min(1).max(100).default(50),
      })
    )
    .query(async ({ ctx, input }) => {
      const query = ctx.db
        .select()
        .from(alertHistory)
        .orderBy(desc(alertHistory.triggeredAt))
        .limit(input.limit)

      if (input.ruleId) {
        return query.where(eq(alertHistory.ruleId, input.ruleId))
      }
      return query
    }),
})
