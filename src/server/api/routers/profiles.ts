import { createTRPCRouter, publicProcedure } from "../trpc"
import { gatewayProfiles } from "@/server/db/schema"
import { eq, desc } from "drizzle-orm"
import { z } from "zod"

const createProfileInput = z.object({
  name: z.string().min(1).max(200),
  url: z.string().url().min(1),
  token: z.string().min(1),
  isDefault: z.boolean().default(false),
})

const updateProfileInput = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(200).optional(),
  url: z.string().url().optional(),
  token: z.string().min(1).optional(),
  isDefault: z.boolean().optional(),
})

export const gatewayProfilesRouter = createTRPCRouter({
  list: publicProcedure.query(async ({ ctx }) => {
    const profiles = await ctx.db
      .select({
        id: gatewayProfiles.id,
        name: gatewayProfiles.name,
        url: gatewayProfiles.url,
        isDefault: gatewayProfiles.isDefault,
        lastConnected: gatewayProfiles.lastConnected,
        createdAt: gatewayProfiles.createdAt,
      })
      .from(gatewayProfiles)
      .orderBy(desc(gatewayProfiles.createdAt))
    // Token is intentionally excluded from list for security
    return profiles
  }),

  create: publicProcedure
    .input(createProfileInput)
    .mutation(async ({ ctx, input }) => {
      const [profile] = await ctx.db
        .insert(gatewayProfiles)
        .values({
          name: input.name,
          url: input.url,
          token: input.token, // TODO: encrypt before storing
          isDefault: input.isDefault,
        })
        .returning()
      await ctx.audit.log("profiles.create", profile.id, { name: input.name })
      return { id: profile.id, name: profile.name }
    }),

  update: publicProcedure
    .input(updateProfileInput)
    .mutation(async ({ ctx, input }) => {
      const { id, ...updates } = input
      const values: Record<string, unknown> = {
        updatedAt: new Date().toISOString(),
      }
      if (updates.name !== undefined) values.name = updates.name
      if (updates.url !== undefined) values.url = updates.url
      if (updates.token !== undefined) values.token = updates.token
      if (updates.isDefault !== undefined) values.isDefault = updates.isDefault

      const [profile] = await ctx.db
        .update(gatewayProfiles)
        .set(values)
        .where(eq(gatewayProfiles.id, id))
        .returning()
      await ctx.audit.log("profiles.update", id)
      return { id: profile.id, name: profile.name }
    }),

  delete: publicProcedure
    .input(z.object({ id: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db
        .delete(gatewayProfiles)
        .where(eq(gatewayProfiles.id, input.id))
      await ctx.audit.log("profiles.delete", input.id)
      return { ok: true }
    }),
})
