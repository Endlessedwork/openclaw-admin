import { describe, it, expect, vi } from "vitest"
import { TRPCError } from "@trpc/server"

// Mock gateway client
const mockCall = vi.fn()
vi.mock("@/lib/gateway/client", () => ({
  getGatewayClient: vi.fn(() => ({
    call: mockCall,
    isConnected: vi.fn(() => true),
    getStatus: vi.fn(() => "connected"),
    on: vi.fn(),
  })),
}))

// Mock DB
vi.mock("@/server/db", () => ({
  getDb: vi.fn(() => ({
    insert: vi.fn().mockReturnValue({
      values: vi.fn().mockResolvedValue(undefined),
    }),
  })),
}))

import {
  createTRPCContext,
  createTRPCRouter,
  publicProcedure,
  protectedProcedure,
  gatewayProcedure,
} from "./trpc"

describe("createTRPCContext", () => {
  it("returns context with gateway, db, and audit", () => {
    const ctx = createTRPCContext()
    expect(ctx.gateway).toBeDefined()
    expect(ctx.db).toBeDefined()
    expect(ctx.audit).toBeDefined()
    expect(typeof ctx.audit.log).toBe("function")
  })
})

describe("createTRPCRouter", () => {
  it("creates a valid tRPC router", () => {
    const router = createTRPCRouter({
      test: publicProcedure.query(() => "hello"),
    })
    expect(router).toBeDefined()
  })
})

describe("publicProcedure", () => {
  it("works as a base procedure", async () => {
    const router = createTRPCRouter({
      test: publicProcedure.query(() => "public"),
    })

    const ctx = createTRPCContext()
    const caller = router.createCaller(ctx)
    const result = await caller.test()
    expect(result).toBe("public")
  })
})

describe("protectedProcedure", () => {
  it("passes through for now (MVP)", async () => {
    const router = createTRPCRouter({
      test: protectedProcedure.query(() => "protected"),
    })

    const ctx = createTRPCContext()
    const caller = router.createCaller(ctx)
    const result = await caller.test()
    expect(result).toBe("protected")
  })
})

describe("gatewayProcedure middleware", () => {
  it("passes through successful calls", async () => {
    const router = createTRPCRouter({
      test: gatewayProcedure.query(({ ctx }) => {
        return ctx.gateway.call("test.method")
      }),
    })

    mockCall.mockResolvedValueOnce({ ok: true })

    const ctx = createTRPCContext()
    const caller = router.createCaller(ctx)
    const result = await caller.test()
    expect(result).toEqual({ ok: true })
  })

  it("passes through TRPCErrors unchanged", async () => {
    const router = createTRPCRouter({
      test: gatewayProcedure.query(() => {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Invalid input",
        })
      }),
    })

    const ctx = createTRPCContext()
    const caller = router.createCaller(ctx)

    try {
      await caller.test()
      expect.fail("Should have thrown")
    } catch (err) {
      expect(err).toBeInstanceOf(TRPCError)
      expect((err as TRPCError).code).toBe("BAD_REQUEST")
      expect((err as TRPCError).message).toBe("Invalid input")
    }
  })

  it("wraps rejected gateway calls as TRPCError", async () => {
    mockCall.mockRejectedValueOnce(new Error("Gateway not connected"))

    const router = createTRPCRouter({
      test: gatewayProcedure.query(async ({ ctx }) => {
        return ctx.gateway.call("test.method")
      }),
    })

    const ctx = createTRPCContext()
    const caller = router.createCaller(ctx)

    try {
      await caller.test()
      expect.fail("Should have thrown")
    } catch (err) {
      // The middleware wraps errors into TRPCError
      expect(err).toBeInstanceOf(TRPCError)
    }
  })

  it("wraps timeout errors into TRPCError", async () => {
    mockCall.mockRejectedValueOnce(new Error("RPC timeout: agents.list"))

    const router = createTRPCRouter({
      test: gatewayProcedure.query(async ({ ctx }) => {
        return ctx.gateway.call("agents.list")
      }),
    })

    const ctx = createTRPCContext()
    const caller = router.createCaller(ctx)

    try {
      await caller.test()
      expect.fail("Should have thrown")
    } catch (err) {
      expect(err).toBeInstanceOf(TRPCError)
    }
  })

  it("wraps non-Error thrown values", async () => {
    mockCall.mockRejectedValueOnce("string error")

    const router = createTRPCRouter({
      test: gatewayProcedure.query(async ({ ctx }) => {
        return ctx.gateway.call("test.method")
      }),
    })

    const ctx = createTRPCContext()
    const caller = router.createCaller(ctx)

    try {
      await caller.test()
      expect.fail("Should have thrown")
    } catch (err) {
      expect(err).toBeInstanceOf(TRPCError)
      expect((err as TRPCError).code).toBe("INTERNAL_SERVER_ERROR")
    }
  })
})
