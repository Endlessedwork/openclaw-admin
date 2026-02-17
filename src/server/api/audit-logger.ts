import { auditLogs } from "@/server/db/schema"
import type { Database } from "@/server/db"

/**
 * Creates an audit logger that records all manager actions to the local DB.
 */
export function createAuditLogger(db: Database) {
  return {
    async log(
      action: string,
      target?: string,
      details?: Record<string, unknown>,
      status: "success" | "error" = "success",
      errorMessage?: string
    ): Promise<void> {
      try {
        await db.insert(auditLogs).values({
          action,
          target: target ?? null,
          details: details ?? null,
          status,
          errorMessage: errorMessage ?? null,
        })
      } catch {
        // Audit logging should never break the main flow
      }
    },
  }
}

export type AuditLogger = ReturnType<typeof createAuditLogger>
