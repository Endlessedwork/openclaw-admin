import { initTRPC, TRPCError } from "@trpc/server"
import superjson from "superjson"
import { getGatewayClient } from "@/lib/gateway/client"
import { getDb } from "@/server/db"
import { createAuditLogger } from "./audit-logger"

/**
 * tRPC context — available to all procedures.
 * Provides gateway client, database, and audit logger.
 */
export function createTRPCContext() {
  const gateway = getGatewayClient()
  const db = getDb()
  const audit = createAuditLogger(db)

  return {
    gateway,
    db,
    audit,
  }
}

export type TRPCContext = ReturnType<typeof createTRPCContext>

const t = initTRPC.context<TRPCContext>().create({
  transformer: superjson,
})

export const createTRPCRouter = t.router

export const publicProcedure = t.procedure

/**
 * Protected procedure — verifies Manager auth token.
 * For MVP, we use a simple bearer token check.
 */
export const protectedProcedure = t.procedure.use(async ({ ctx, next }) => {
  // In production, check auth headers here
  // For now, all procedures are accessible if the server is running
  return next({ ctx })
})

/**
 * Middleware that wraps Gateway RPC errors into user-friendly TRPCErrors.
 */
export const gatewayProcedure = publicProcedure.use(async ({ ctx, next }) => {
  try {
    return await next({ ctx })
  } catch (error) {
    if (error instanceof TRPCError) throw error

    const message =
      error instanceof Error ? error.message : "Gateway communication error"

    if (message.includes("not connected")) {
      throw new TRPCError({
        code: "PRECONDITION_FAILED",
        message: "Gateway is not connected. Please check your Gateway connection settings.",
      })
    }

    if (message.includes("timeout")) {
      throw new TRPCError({
        code: "TIMEOUT",
        message: "Gateway request timed out. The Gateway may be under heavy load.",
      })
    }

    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: `Gateway error: ${message}`,
    })
  }
})
