import { describe, it, expect, vi } from "vitest"
import { createAuditLogger } from "./audit-logger"

function createMockDb() {
  const values = vi.fn().mockReturnThis()
  const insert = vi.fn().mockReturnValue({ values })

  return {
    insert,
    _values: values,
  }
}

describe("createAuditLogger", () => {
  it("creates an audit logger with log method", () => {
    const db = createMockDb()
    const logger = createAuditLogger(db as unknown as Parameters<typeof createAuditLogger>[0])
    expect(logger.log).toBeDefined()
    expect(typeof logger.log).toBe("function")
  })

  it("inserts an audit log entry", async () => {
    const db = createMockDb()
    const logger = createAuditLogger(db as unknown as Parameters<typeof createAuditLogger>[0])

    await logger.log("config.update", "agents.model", { value: "gpt-4o" })

    expect(db.insert).toHaveBeenCalled()
    expect(db._values).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "config.update",
        target: "agents.model",
        details: { value: "gpt-4o" },
        status: "success",
        errorMessage: null,
      })
    )
  })

  it("handles missing target and details", async () => {
    const db = createMockDb()
    const logger = createAuditLogger(db as unknown as Parameters<typeof createAuditLogger>[0])

    await logger.log("gateway.restart")

    expect(db._values).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "gateway.restart",
        target: null,
        details: null,
        status: "success",
      })
    )
  })

  it("logs error status", async () => {
    const db = createMockDb()
    const logger = createAuditLogger(db as unknown as Parameters<typeof createAuditLogger>[0])

    await logger.log("agent.stop", "run-1", undefined, "error", "Connection failed")

    expect(db._values).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "error",
        errorMessage: "Connection failed",
      })
    )
  })

  it("does not throw when db insert fails", async () => {
    const db = createMockDb()
    db._values.mockRejectedValueOnce(new Error("DB error"))
    const logger = createAuditLogger(db as unknown as Parameters<typeof createAuditLogger>[0])

    // Should not throw
    await expect(logger.log("test.action")).resolves.toBeUndefined()
  })
})
