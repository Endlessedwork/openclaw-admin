import { describe, it, expect, vi, beforeEach } from "vitest"

// Mock deps
const mockCall = vi.fn()
const mockAuditLog = vi.fn().mockResolvedValue(undefined)
const mockIsConnected = vi.fn(() => true)
const mockGetStatus = vi.fn(() => "connected")

vi.mock("@/lib/gateway/client", () => ({
  getGatewayClient: vi.fn(() => ({
    call: mockCall,
    isConnected: mockIsConnected,
    getStatus: mockGetStatus,
    on: vi.fn(),
  })),
}))

vi.mock("@/server/db", () => {
  const returning = vi.fn().mockResolvedValue([{ id: "test-1", name: "Test" }])
  const onConflictDoUpdate = vi.fn().mockReturnValue({ returning: vi.fn().mockResolvedValue([]) })
  const where = vi.fn().mockResolvedValue([{ id: "test-1" }])
  const set = vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ returning }) })
  const offset = vi.fn().mockResolvedValue([])
  const limit = vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue([]), offset })
  const orderBy = vi.fn().mockReturnValue({ limit, where: vi.fn().mockResolvedValue([]) })
  const from = vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue([{ id: "test-1" }]), orderBy })

  return {
    getDb: vi.fn(() => ({
      select: vi.fn().mockReturnValue({ from }),
      selectDistinct: vi.fn().mockReturnValue({ from }),
      insert: vi.fn().mockReturnValue({
        values: vi.fn().mockReturnValue({ returning, onConflictDoUpdate }),
      }),
      update: vi.fn().mockReturnValue({ set }),
      delete: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue(undefined),
      }),
    })),
  }
})

// Import the real appRouter after mocking
import { appRouter } from "../root"
import { createTRPCContext } from "../trpc"

const createCaller = () => {
  const ctx = createTRPCContext()
  // Override audit with our mock
  ;(ctx as { audit: { log: typeof mockAuditLog } }).audit = { log: mockAuditLog }
  return appRouter.createCaller(ctx)
}

describe("appRouter caller integration", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockCall.mockResolvedValue(undefined)
    mockAuditLog.mockResolvedValue(undefined)
  })

  describe("agents", () => {
    it("list calls gateway", async () => {
      mockCall.mockResolvedValueOnce([{ id: "a1" }])
      const caller = createCaller()
      const result = await caller.agents.list()
      expect(result).toEqual([{ id: "a1" }])
      expect(mockCall).toHaveBeenCalledWith("agents.list")
    })

    it("get calls gateway with agentId", async () => {
      mockCall.mockResolvedValueOnce({ id: "a1" })
      const caller = createCaller()
      const result = await caller.agents.get({ agentId: "a1" })
      expect(result).toEqual({ id: "a1" })
    })

    it("sendMessage calls chat.send", async () => {
      mockCall.mockResolvedValueOnce({ ok: true })
      const caller = createCaller()
      await caller.agents.sendMessage({ message: "Hello" })
      expect(mockCall).toHaveBeenCalledWith("chat.send", expect.objectContaining({
        message: "Hello",
      }))
      expect(mockAuditLog).toHaveBeenCalledWith("chat.send", undefined, expect.any(Object))
    })

    it("stop calls chat.abort", async () => {
      mockCall.mockResolvedValueOnce({ ok: true })
      const caller = createCaller()
      await caller.agents.stop({ runId: "run-1" })
      expect(mockCall).toHaveBeenCalledWith("chat.abort", { runId: "run-1" })
    })

    it("getConfig calls config.get", async () => {
      mockCall.mockResolvedValueOnce({ model: "gpt-4o" })
      const caller = createCaller()
      await caller.agents.getConfig({ agentId: "a1" })
      expect(mockCall).toHaveBeenCalledWith("config.get", expect.objectContaining({
        agentId: "a1",
      }))
    })

    it("updateConfig calls config.patch and audits", async () => {
      mockCall.mockResolvedValueOnce({ ok: true })
      const caller = createCaller()
      await caller.agents.updateConfig({ path: "model", value: "gpt-4o" })
      expect(mockAuditLog).toHaveBeenCalledWith("config.update", "model", expect.any(Object))
    })
  })

  describe("channels", () => {
    it("list calls channels.status", async () => {
      mockCall.mockResolvedValueOnce([])
      const caller = createCaller()
      await caller.channels.list()
      expect(mockCall).toHaveBeenCalledWith("channels.status")
    })

    it("login calls channels.login", async () => {
      const caller = createCaller()
      await caller.channels.login({ channel: "telegram" })
      expect(mockCall).toHaveBeenCalledWith("channels.login", expect.objectContaining({
        channel: "telegram",
      }))
    })

    it("logout calls channels.logout", async () => {
      const caller = createCaller()
      await caller.channels.logout({ channel: "discord" })
      expect(mockCall).toHaveBeenCalledWith("channels.logout", expect.objectContaining({
        channel: "discord",
      }))
    })

    it("configure calls config.patch", async () => {
      const caller = createCaller()
      await caller.channels.configure({
        channel: "telegram",
        config: { autoReply: true },
      })
      expect(mockCall).toHaveBeenCalledWith("config.patch", expect.any(Object))
    })

    it("configure with accountId calls config.patch with account path", async () => {
      const caller = createCaller()
      await caller.channels.configure({
        channel: "telegram",
        accountId: "acc-1",
        config: { autoReply: false },
      })
      expect(mockCall).toHaveBeenCalledWith("config.patch", expect.objectContaining({
        patch: expect.objectContaining({
          "channels.telegram.accounts.acc-1": { autoReply: false },
        }),
      }))
    })
  })

  describe("cron", () => {
    it("list calls cron.list", async () => {
      mockCall.mockResolvedValueOnce([])
      const caller = createCaller()
      await caller.cron.list()
      expect(mockCall).toHaveBeenCalledWith("cron.list")
    })

    it("create calls cron.add", async () => {
      const caller = createCaller()
      await caller.cron.create({
        name: "Test Job",
        schedule: { kind: "every", intervalMs: 5000 },
        message: "test",
      })
      expect(mockCall).toHaveBeenCalledWith("cron.add", expect.objectContaining({
        name: "Test Job",
      }))
    })

    it("update calls cron.edit", async () => {
      const caller = createCaller()
      await caller.cron.update({
        jobId: "j1",
        name: "Updated Job",
      })
      expect(mockCall).toHaveBeenCalledWith("cron.edit", expect.objectContaining({
        jobId: "j1",
        name: "Updated Job",
      }))
      expect(mockAuditLog).toHaveBeenCalledWith("cron.update", "j1", expect.any(Object))
    })

    it("toggle calls cron.toggle", async () => {
      const caller = createCaller()
      await caller.cron.toggle({ jobId: "j1", enabled: false })
      expect(mockCall).toHaveBeenCalledWith("cron.toggle", { id: "j1", enabled: false })
    })

    it("delete calls cron.remove", async () => {
      const caller = createCaller()
      await caller.cron.delete({ jobId: "j1" })
      expect(mockCall).toHaveBeenCalledWith("cron.remove", { id: "j1" })
    })

    it("runNow calls cron.run", async () => {
      const caller = createCaller()
      await caller.cron.runNow({ jobId: "j1" })
      expect(mockCall).toHaveBeenCalledWith("cron.run", { id: "j1" })
    })

    it("history calls cron.runs", async () => {
      mockCall.mockResolvedValueOnce([])
      const caller = createCaller()
      await caller.cron.history({ jobId: "j1" })
      expect(mockCall).toHaveBeenCalledWith("cron.runs", { id: "j1", limit: 20 })
    })
  })

  describe("gateway", () => {
    it("status calls gateway.health", async () => {
      mockCall.mockResolvedValueOnce({ status: "healthy" })
      const caller = createCaller()
      await caller.gateway.status()
      expect(mockCall).toHaveBeenCalledWith("gateway.health")
    })

    it("restart calls gateway.restart", async () => {
      const caller = createCaller()
      await caller.gateway.restart()
      expect(mockCall).toHaveBeenCalledWith("gateway.restart")
      expect(mockAuditLog).toHaveBeenCalledWith("gateway.restart")
    })

    it("connectionStatus returns status", async () => {
      const caller = createCaller()
      const result = await caller.gateway.connectionStatus()
      expect(result).toEqual({ connected: true, status: "connected" })
    })

    it("presence calls presence.list", async () => {
      mockCall.mockResolvedValueOnce([])
      const caller = createCaller()
      await caller.gateway.presence()
      expect(mockCall).toHaveBeenCalledWith("presence.list")
    })

    it("config calls config.get with path", async () => {
      mockCall.mockResolvedValueOnce({ key: "value" })
      const caller = createCaller()
      await caller.gateway.config({ path: "agents.defaults" })
      expect(mockCall).toHaveBeenCalledWith("config.get", expect.objectContaining({
        path: "agents.defaults",
      }))
    })

    it("updateConfig calls config.patch and audits", async () => {
      mockCall.mockResolvedValueOnce({ ok: true })
      const caller = createCaller()
      await caller.gateway.updateConfig({ patch: { "key": "value" } })
      expect(mockCall).toHaveBeenCalledWith("config.patch", expect.objectContaining({
        patch: { key: "value" },
      }))
      expect(mockAuditLog).toHaveBeenCalledWith("gateway.config.update", undefined, expect.any(Object))
    })
  })

  describe("sessions", () => {
    it("list calls sessions.list", async () => {
      mockCall.mockResolvedValueOnce([])
      const caller = createCaller()
      await caller.sessions.list({})
      expect(mockCall).toHaveBeenCalledWith("sessions.list", expect.any(Object))
    })

    it("get calls sessions.get", async () => {
      mockCall.mockResolvedValueOnce({ key: "s1" })
      const caller = createCaller()
      await caller.sessions.get({ sessionKey: "s1" })
      expect(mockCall).toHaveBeenCalledWith("sessions.get", { sessionKey: "s1" })
    })

    it("delete calls sessions.delete", async () => {
      const caller = createCaller()
      await caller.sessions.delete({ sessionKey: "s1" })
      expect(mockCall).toHaveBeenCalledWith("sessions.delete", { sessionKey: "s1" })
    })

    it("send calls sessions.send", async () => {
      const caller = createCaller()
      await caller.sessions.send({ sessionKey: "s1", message: "Hi" })
      expect(mockCall).toHaveBeenCalledWith("sessions.send", {
        sessionKey: "s1",
        message: "Hi",
      })
    })
  })

  describe("models", () => {
    it("list calls models.list", async () => {
      const caller = createCaller()
      await caller.models.list()
      expect(mockCall).toHaveBeenCalledWith("models.list")
    })

    it("status calls models.status", async () => {
      const caller = createCaller()
      await caller.models.status()
      expect(mockCall).toHaveBeenCalledWith("models.status")
    })

    it("configure calls config.patch", async () => {
      const caller = createCaller()
      await caller.models.configure({ path: "model.primary", value: "gpt-4o" })
      expect(mockCall).toHaveBeenCalledWith("config.patch", expect.any(Object))
    })
  })

  describe("config", () => {
    it("get calls config.get", async () => {
      mockCall.mockResolvedValueOnce({})
      const caller = createCaller()
      await caller.config.get({})
      expect(mockCall).toHaveBeenCalledWith("config.get", expect.any(Object))
    })

    it("patch calls config.patch", async () => {
      const caller = createCaller()
      await caller.config.patch({ patch: { key: "val" } })
      expect(mockCall).toHaveBeenCalledWith("config.patch", { patch: { key: "val" } })
    })

    it("applyFull calls config.apply", async () => {
      const caller = createCaller()
      await caller.config.applyFull({ config: { full: true } })
      expect(mockCall).toHaveBeenCalledWith("config.apply", { config: { full: true } })
    })
  })

  describe("skills", () => {
    it("list calls skills.list", async () => {
      const caller = createCaller()
      await caller.skills.list()
      expect(mockCall).toHaveBeenCalledWith("skills.list")
    })

    it("toggle calls skills.toggle", async () => {
      const caller = createCaller()
      await caller.skills.toggle({ skillId: "s1", enabled: true })
      expect(mockCall).toHaveBeenCalledWith("skills.toggle", { id: "s1", enabled: true })
    })
  })

  describe("hooks", () => {
    it("list calls hooks.list", async () => {
      const caller = createCaller()
      await caller.hooks.list()
      expect(mockCall).toHaveBeenCalledWith("hooks.list")
    })

    it("toggle calls hooks.toggle", async () => {
      const caller = createCaller()
      await caller.hooks.toggle({ hookId: "h1", enabled: false })
      expect(mockCall).toHaveBeenCalledWith("hooks.toggle", { id: "h1", enabled: false })
    })
  })

  describe("memory", () => {
    it("search calls memory.search", async () => {
      mockCall.mockResolvedValueOnce([])
      const caller = createCaller()
      await caller.memory.search({ query: "test" })
      expect(mockCall).toHaveBeenCalledWith("memory.search", expect.objectContaining({
        query: "test",
      }))
    })

    it("status calls memory.status", async () => {
      const caller = createCaller()
      await caller.memory.status()
      expect(mockCall).toHaveBeenCalledWith("memory.status")
    })

    it("reindex calls memory.index and audits", async () => {
      const caller = createCaller()
      await caller.memory.reindex()
      expect(mockCall).toHaveBeenCalledWith("memory.index")
      expect(mockAuditLog).toHaveBeenCalledWith("memory.reindex")
    })
  })

  describe("logs", () => {
    it("query calls logs.tail", async () => {
      mockCall.mockResolvedValueOnce([])
      const caller = createCaller()
      await caller.logs.query({ level: "error" })
      expect(mockCall).toHaveBeenCalledWith("logs.tail", expect.objectContaining({
        level: "error",
      }))
    })
  })

  describe("nodes", () => {
    it("list calls nodes.list", async () => {
      const caller = createCaller()
      await caller.nodes.list()
      expect(mockCall).toHaveBeenCalledWith("nodes.list")
    })
  })

  describe("plugins", () => {
    it("list calls plugins.list", async () => {
      const caller = createCaller()
      await caller.plugins.list()
      expect(mockCall).toHaveBeenCalledWith("plugins.list")
    })
  })

  describe("devices", () => {
    it("list calls devices.list", async () => {
      const caller = createCaller()
      await caller.devices.list()
      expect(mockCall).toHaveBeenCalledWith("devices.list")
    })

    it("approve calls devices.approve", async () => {
      const caller = createCaller()
      await caller.devices.approve({ requestId: "req-1" })
      expect(mockCall).toHaveBeenCalledWith("devices.approve", { requestId: "req-1" })
    })
  })

  describe("gateway error handling (gatewayProcedure middleware)", () => {
    it("wraps 'not connected' error to TRPCError", async () => {
      mockCall.mockRejectedValueOnce(new Error("Gateway not connected"))
      const caller = createCaller()

      await expect(caller.agents.list()).rejects.toThrow()
    })

    it("wraps timeout error to TRPCError", async () => {
      mockCall.mockRejectedValueOnce(new Error("RPC timeout: agents.list (30000ms)"))
      const caller = createCaller()

      await expect(caller.agents.list()).rejects.toThrow()
    })

    it("wraps generic error to TRPCError", async () => {
      mockCall.mockRejectedValueOnce(new Error("Unexpected gateway failure"))
      const caller = createCaller()

      await expect(caller.agents.list()).rejects.toThrow()
    })
  })
})
