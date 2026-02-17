import { createTRPCRouter, publicProcedure } from "../trpc"
import { userPreferences } from "@/server/db/schema"
import { eq } from "drizzle-orm"
import { z } from "zod"

export const preferencesRouter = createTRPCRouter({
  get: publicProcedure
    .input(z.object({ key: z.string().min(1) }))
    .query(async ({ ctx, input }) => {
      const [pref] = await ctx.db
        .select()
        .from(userPreferences)
        .where(eq(userPreferences.key, input.key))
      return pref?.value ?? null
    }),

  set: publicProcedure
    .input(
      z.object({
        key: z.string().min(1).max(200),
        value: z.unknown(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Upsert: insert or replace on conflict
      await ctx.db
        .insert(userPreferences)
        .values({
          key: input.key,
          value: input.value,
          updatedAt: new Date().toISOString(),
        })
        .onConflictDoUpdate({
          target: userPreferences.key,
          set: {
            value: input.value,
            updatedAt: new Date().toISOString(),
          },
        })
      return { ok: true }
    }),

  delete: publicProcedure
    .input(z.object({ key: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db
        .delete(userPreferences)
        .where(eq(userPreferences.key, input.key))
      return { ok: true }
    }),

  getAll: publicProcedure.query(async ({ ctx }) => {
    const prefs = await ctx.db.select().from(userPreferences)
    const result: Record<string, unknown> = {}
    for (const pref of prefs) {
      result[pref.key] = pref.value
    }
    return result
  }),
})
