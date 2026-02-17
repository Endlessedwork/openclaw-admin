import { createTRPCRouter, publicProcedure } from "../trpc"
import { savedViews } from "@/server/db/schema"
import { eq, desc } from "drizzle-orm"
import { z } from "zod"

const createViewInput = z.object({
  name: z.string().min(1).max(200),
  type: z.enum(["dashboard", "logs", "metrics"]),
  config: z.record(z.string(), z.unknown()),
  isDefault: z.boolean().default(false),
})

const updateViewInput = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(200).optional(),
  config: z.record(z.string(), z.unknown()).optional(),
  isDefault: z.boolean().optional(),
})

export const viewsRouter = createTRPCRouter({
  list: publicProcedure
    .input(
      z
        .object({
          type: z.enum(["dashboard", "logs", "metrics"]).optional(),
        })
        .optional()
    )
    .query(async ({ ctx, input }) => {
      const query = ctx.db
        .select()
        .from(savedViews)
        .orderBy(desc(savedViews.createdAt))

      if (input?.type) {
        return query.where(eq(savedViews.type, input.type))
      }
      return query
    }),

  get: publicProcedure
    .input(z.object({ id: z.string().min(1) }))
    .query(async ({ ctx, input }) => {
      const [view] = await ctx.db
        .select()
        .from(savedViews)
        .where(eq(savedViews.id, input.id))
      return view ?? null
    }),

  create: publicProcedure
    .input(createViewInput)
    .mutation(async ({ ctx, input }) => {
      const [view] = await ctx.db
        .insert(savedViews)
        .values({
          name: input.name,
          type: input.type,
          config: input.config,
          isDefault: input.isDefault,
        })
        .returning()
      return view
    }),

  update: publicProcedure
    .input(updateViewInput)
    .mutation(async ({ ctx, input }) => {
      const { id, ...updates } = input
      const values: Record<string, unknown> = {
        updatedAt: new Date().toISOString(),
      }
      if (updates.name !== undefined) values.name = updates.name
      if (updates.config !== undefined) values.config = updates.config
      if (updates.isDefault !== undefined) values.isDefault = updates.isDefault

      const [view] = await ctx.db
        .update(savedViews)
        .set(values)
        .where(eq(savedViews.id, id))
        .returning()
      return view
    }),

  delete: publicProcedure
    .input(z.object({ id: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.delete(savedViews).where(eq(savedViews.id, input.id))
      return { ok: true }
    }),
})
