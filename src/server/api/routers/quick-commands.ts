import { createTRPCRouter, publicProcedure } from "../trpc"
import { quickCommands } from "@/server/db/schema"
import { eq, asc } from "drizzle-orm"
import { z } from "zod"

const createCommandInput = z.object({
  name: z.string().min(1).max(100),
  command: z.string().min(1).max(10000),
  agentId: z.string().optional(),
  description: z.string().max(500).optional(),
  sortOrder: z.number().int().min(0).default(0),
})

const updateCommandInput = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(100).optional(),
  command: z.string().min(1).max(10000).optional(),
  agentId: z.string().optional(),
  description: z.string().max(500).optional(),
  sortOrder: z.number().int().min(0).optional(),
})

export const quickCommandsRouter = createTRPCRouter({
  list: publicProcedure.query(async ({ ctx }) => {
    return ctx.db
      .select()
      .from(quickCommands)
      .orderBy(asc(quickCommands.sortOrder))
  }),

  create: publicProcedure
    .input(createCommandInput)
    .mutation(async ({ ctx, input }) => {
      const [cmd] = await ctx.db
        .insert(quickCommands)
        .values({
          name: input.name,
          command: input.command,
          agentId: input.agentId ?? null,
          description: input.description ?? null,
          sortOrder: input.sortOrder,
        })
        .returning()
      return cmd
    }),

  update: publicProcedure
    .input(updateCommandInput)
    .mutation(async ({ ctx, input }) => {
      const { id, ...updates } = input
      const values: Record<string, unknown> = {}
      if (updates.name !== undefined) values.name = updates.name
      if (updates.command !== undefined) values.command = updates.command
      if (updates.agentId !== undefined) values.agentId = updates.agentId
      if (updates.description !== undefined) values.description = updates.description
      if (updates.sortOrder !== undefined) values.sortOrder = updates.sortOrder

      const [cmd] = await ctx.db
        .update(quickCommands)
        .set(values)
        .where(eq(quickCommands.id, id))
        .returning()
      return cmd
    }),

  delete: publicProcedure
    .input(z.object({ id: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.delete(quickCommands).where(eq(quickCommands.id, input.id))
      return { ok: true }
    }),
})
