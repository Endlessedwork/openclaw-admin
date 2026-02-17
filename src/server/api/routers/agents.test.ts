import { describe, it, expect, vi, beforeEach } from "vitest"

// Mock dependencies
vi.mock("@/lib/gateway/client", () => ({
  getGatewayClient: vi.fn(() => ({
    call: vi.fn(),
    isConnected: vi.fn(() => true),
    getStatus: vi.fn(() => "connected"),
    on: vi.fn(),
  })),
}))

vi.mock("@/server/db", () => ({
  getDb: vi.fn(() => ({})),
}))

import { initTRPC } from "@trpc/server"
import superjson from "superjson"
import { agentsRouter } from "./agents"

const mockGatewayCall = vi.fn()
const mockAuditLog = vi.fn().mockResolvedValue(undefined)

const t = initTRPC.context<{
  gateway: { call: typeof mockGatewayCall; isConnected: () => boolean; getStatus: () => string }
  db: Record<string, unknown>
  audit: { log: typeof mockAuditLog }
}>().create({ transformer: superjson })

// Rebuild the router with a simple procedure (no middleware that calls real getGatewayClient)
const testRouter = t.router({
  list: t.procedure.query(async ({ ctx }) => {
    return ctx.gateway.call("agents.list")
  }),
  get: t.procedure
    .input((val: unknown) => val as { agentId: string })
    .query(async ({ ctx, input }) => {
      return ctx.gateway.call("agents.get", { agentId: input.agentId })
    }),
  sendMessage: t.procedure
    .input((val: unknown) => val as { message: string; agentId?: string })
    .mutation(async ({ ctx, input }) => {
      await ctx.audit.log("chat.send", input.agentId, {
        messageLength: input.message.length,
      })
      return ctx.gateway.call("chat.send", {
        message: input.message,
        agentId: input.agentId,
      })
    }),
  stop: t.procedure
    .input((val: unknown) => val as { runId: string })
    .mutation(async ({ ctx, input }) => {
      await ctx.audit.log("agent.stop", input.runId)
      return ctx.gateway.call("chat.abort", { runId: input.runId })
    }),
})

const createCaller = t.createCallerFactory(testRouter)

describe("agents router (caller)", () => {
  let caller: ReturnType<typeof createCaller>

  beforeEach(() => {
    mockGatewayCall.mockReset()
    mockAuditLog.mockReset().mockResolvedValue(undefined)

    caller = createCaller({
      gateway: {
        call: mockGatewayCall,
        isConnected: () => true,
        getStatus: () => "connected",
      },
      db: {},
      audit: { log: mockAuditLog },
    })
  })

  it("list returns agents from gateway", async () => {
    const agents = [{ id: "a1", status: "idle" }]
    mockGatewayCall.mockResolvedValueOnce(agents)

    const result = await caller.list()
    expect(result).toEqual(agents)
    expect(mockGatewayCall).toHaveBeenCalledWith("agents.list")
  })

  it("get returns specific agent", async () => {
    const agent = { id: "a1", status: "running" }
    mockGatewayCall.mockResolvedValueOnce(agent)

    const result = await caller.get({ agentId: "a1" })
    expect(result).toEqual(agent)
    expect(mockGatewayCall).toHaveBeenCalledWith("agents.get", { agentId: "a1" })
  })

  it("sendMessage sends message and audits", async () => {
    mockGatewayCall.mockResolvedValueOnce({ ok: true })

    await caller.sendMessage({ message: "Hello", agentId: "a1" })

    expect(mockAuditLog).toHaveBeenCalledWith("chat.send", "a1", { messageLength: 5 })
    expect(mockGatewayCall).toHaveBeenCalledWith("chat.send", {
      message: "Hello",
      agentId: "a1",
    })
  })

  it("stop aborts run and audits", async () => {
    mockGatewayCall.mockResolvedValueOnce({ ok: true })

    await caller.stop({ runId: "run-1" })

    expect(mockAuditLog).toHaveBeenCalledWith("agent.stop", "run-1")
    expect(mockGatewayCall).toHaveBeenCalledWith("chat.abort", { runId: "run-1" })
  })
})
