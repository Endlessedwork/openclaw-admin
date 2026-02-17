import { describe, it, expect, vi, beforeEach } from "vitest"

// Mock deps
vi.mock("@/lib/gateway/client", () => ({
  getGatewayClient: vi.fn(() => ({
    call: vi.fn(),
    isConnected: vi.fn(() => true),
    getStatus: vi.fn(() => "connected"),
    on: vi.fn(),
  })),
}))

vi.mock("@/server/db", () => ({
  getDb: vi.fn(() => ({
    select: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  })),
}))

describe("createTRPCContext", () => {
  beforeEach(() => {
    vi.resetModules()
  })

  it("returns context with gateway, db, and audit", async () => {
    const { createTRPCContext } = await import("./trpc")

    const ctx = createTRPCContext()

    expect(ctx.gateway).toBeDefined()
    expect(ctx.db).toBeDefined()
    expect(ctx.audit).toBeDefined()
    expect(typeof ctx.audit.log).toBe("function")
  })

  it("gateway has call method", async () => {
    const { createTRPCContext } = await import("./trpc")
    const ctx = createTRPCContext()
    expect(typeof ctx.gateway.call).toBe("function")
  })

  it("audit logger is properly created", async () => {
    const { createTRPCContext } = await import("./trpc")
    const ctx = createTRPCContext()

    // Should not throw
    await ctx.audit.log("test.action", "test-target")
  })
})
