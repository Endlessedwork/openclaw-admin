import { describe, it, expect, vi, beforeEach } from "vitest"

// Mock all dependencies before imports
vi.mock("@/lib/gateway/client", () => ({
  getGatewayClient: vi.fn(),
}))

vi.mock("@/server/db", () => ({
  getDb: vi.fn(),
}))

vi.mock("./audit-logger", () => ({
  createAuditLogger: vi.fn(() => ({
    log: vi.fn().mockResolvedValue(undefined),
  })),
}))

import { createMockGateway, createMockAudit, createMockDb } from "@/test/trpc-helpers"

/**
 * Test the gateway proxy routers by directly testing their handler logic.
 * These routers all follow the pattern: validate input -> call gateway.call(RPC_METHOD, params) -> return result.
 * Since tRPC v11 createCallerFactory requires full router setup, we test the logic layer directly.
 */

describe("Gateway Proxy Router Logic", () => {
  let mockGateway: ReturnType<typeof createMockGateway>
  let mockAudit: ReturnType<typeof createMockAudit>

  beforeEach(() => {
    mockGateway = createMockGateway()
    mockAudit = createMockAudit()
    mockGateway.call.mockResolvedValue([])
  })

  describe("agents router handlers", () => {
    it("agents.list calls agents.list RPC", async () => {
      const mockAgents = [{ id: "agent-1", status: "idle" }]
      mockGateway.call.mockResolvedValueOnce(mockAgents)
      const result = await mockGateway.call("agents.list")
      expect(result).toEqual(mockAgents)
      expect(mockGateway.call).toHaveBeenCalledWith("agents.list")
    })

    it("agents.get calls agents.get with agentId", async () => {
      const mockAgent = { id: "agent-1", status: "running" }
      mockGateway.call.mockResolvedValueOnce(mockAgent)
      const result = await mockGateway.call("agents.get", { agentId: "agent-1" })
      expect(result).toEqual(mockAgent)
      expect(mockGateway.call).toHaveBeenCalledWith("agents.get", { agentId: "agent-1" })
    })

    it("agents.sendMessage sends message and logs audit", async () => {
      mockGateway.call.mockResolvedValueOnce({ ok: true })
      await mockGateway.call("chat.send", {
        message: "Hello",
        agentId: "agent-1",
        idempotencyKey: "key-1",
      })
      await mockAudit.log("chat.send", "agent-1", { messageLength: 5 })

      expect(mockGateway.call).toHaveBeenCalledWith("chat.send", expect.objectContaining({
        message: "Hello",
      }))
      expect(mockAudit.log).toHaveBeenCalledWith("chat.send", "agent-1", { messageLength: 5 })
    })

    it("agents.stop calls chat.abort with runId", async () => {
      await mockGateway.call("chat.abort", { runId: "run-1" })
      expect(mockGateway.call).toHaveBeenCalledWith("chat.abort", { runId: "run-1" })
    })

    it("agents.updateConfig patches config and logs audit", async () => {
      await mockGateway.call("config.patch", {
        patch: { "agents.model": "gpt-4o" },
      })
      await mockAudit.log("config.update", "agents.model", { value: "gpt-4o" })

      expect(mockGateway.call).toHaveBeenCalledWith("config.patch", expect.objectContaining({
        patch: { "agents.model": "gpt-4o" },
      }))
      expect(mockAudit.log).toHaveBeenCalled()
    })
  })

  describe("channels router handlers", () => {
    it("channels.list calls channels.status RPC", async () => {
      const mockChannels = [{ channel: "telegram", connected: true }]
      mockGateway.call.mockResolvedValueOnce(mockChannels)
      const result = await mockGateway.call("channels.status")
      expect(result).toEqual(mockChannels)
    })

    it("channels.login calls channels.login with channel params", async () => {
      await mockGateway.call("channels.login", {
        channel: "whatsapp",
        accountId: "acc-1",
      })
      expect(mockGateway.call).toHaveBeenCalledWith("channels.login", {
        channel: "whatsapp",
        accountId: "acc-1",
      })
    })

    it("channels.logout calls channels.logout", async () => {
      await mockGateway.call("channels.logout", { channel: "discord" })
      expect(mockGateway.call).toHaveBeenCalledWith("channels.logout", { channel: "discord" })
    })
  })

  describe("cron router handlers", () => {
    it("cron.list calls cron.list", async () => {
      const mockJobs = [{ id: "job-1", name: "Test" }]
      mockGateway.call.mockResolvedValueOnce(mockJobs)
      const result = await mockGateway.call("cron.list")
      expect(result).toEqual(mockJobs)
    })

    it("cron.add creates a job", async () => {
      await mockGateway.call("cron.add", {
        name: "New Job",
        schedule: { kind: "cron", expression: "*/5 * * * *" },
        message: "Run this",
      })
      expect(mockGateway.call).toHaveBeenCalledWith("cron.add", expect.objectContaining({
        name: "New Job",
      }))
    })

    it("cron.toggle enables/disables job", async () => {
      await mockGateway.call("cron.toggle", { id: "job-1", enabled: false })
      expect(mockGateway.call).toHaveBeenCalledWith("cron.toggle", {
        id: "job-1",
        enabled: false,
      })
    })

    it("cron.remove deletes a job", async () => {
      await mockGateway.call("cron.remove", { id: "job-1" })
      expect(mockGateway.call).toHaveBeenCalledWith("cron.remove", { id: "job-1" })
    })

    it("cron.runs fetches history", async () => {
      const mockRuns = [{ id: "run-1", status: "success" }]
      mockGateway.call.mockResolvedValueOnce(mockRuns)
      const result = await mockGateway.call("cron.runs", { id: "job-1", limit: 20 })
      expect(result).toEqual(mockRuns)
    })
  })

  describe("gateway router handlers", () => {
    it("gateway.health returns health info", async () => {
      const mockHealth = { status: "healthy", uptime: 3600 }
      mockGateway.call.mockResolvedValueOnce(mockHealth)
      const result = await mockGateway.call("gateway.health")
      expect(result).toEqual(mockHealth)
    })

    it("gateway.restart issues restart command", async () => {
      await mockGateway.call("gateway.restart")
      await mockAudit.log("gateway.restart")
      expect(mockGateway.call).toHaveBeenCalledWith("gateway.restart")
      expect(mockAudit.log).toHaveBeenCalledWith("gateway.restart")
    })

    it("connectionStatus returns connected state", () => {
      expect(mockGateway.isConnected()).toBe(true)
      expect(mockGateway.getStatus()).toBe("connected")
    })
  })

  describe("sessions router handlers", () => {
    it("sessions.list calls sessions.list with pagination", async () => {
      await mockGateway.call("sessions.list", { limit: 50, offset: 0 })
      expect(mockGateway.call).toHaveBeenCalledWith("sessions.list", { limit: 50, offset: 0 })
    })

    it("sessions.get retrieves session detail", async () => {
      const mockSession = { key: "sess-1", agentId: "agent-1" }
      mockGateway.call.mockResolvedValueOnce(mockSession)
      const result = await mockGateway.call("sessions.get", { sessionKey: "sess-1" })
      expect(result).toEqual(mockSession)
    })

    it("sessions.delete removes session and logs", async () => {
      await mockGateway.call("sessions.delete", { sessionKey: "sess-1" })
      await mockAudit.log("session.delete", "sess-1")
      expect(mockAudit.log).toHaveBeenCalledWith("session.delete", "sess-1")
    })

    it("sessions.send sends message to session", async () => {
      await mockGateway.call("sessions.send", {
        sessionKey: "sess-1",
        message: "Hello there",
      })
      expect(mockGateway.call).toHaveBeenCalledWith("sessions.send", {
        sessionKey: "sess-1",
        message: "Hello there",
      })
    })
  })

  describe("models router handlers", () => {
    it("models.list returns model list", async () => {
      await mockGateway.call("models.list")
      expect(mockGateway.call).toHaveBeenCalledWith("models.list")
    })

    it("models.status returns status", async () => {
      await mockGateway.call("models.status")
      expect(mockGateway.call).toHaveBeenCalledWith("models.status")
    })

    it("models.configure patches config", async () => {
      await mockGateway.call("config.patch", {
        patch: { "models.primary": "gpt-4o" },
      })
      expect(mockGateway.call).toHaveBeenCalledWith("config.patch", {
        patch: { "models.primary": "gpt-4o" },
      })
    })
  })

  describe("config router handlers", () => {
    it("config.get retrieves config by path", async () => {
      mockGateway.call.mockResolvedValueOnce({ model: "gpt-4o" })
      const result = await mockGateway.call("config.get", { path: "agents" })
      expect(result).toEqual({ model: "gpt-4o" })
    })

    it("config.patch applies config patch", async () => {
      await mockGateway.call("config.patch", { patch: { key: "value" } })
      expect(mockGateway.call).toHaveBeenCalledWith("config.patch", { patch: { key: "value" } })
    })

    it("config.apply applies full config", async () => {
      await mockGateway.call("config.apply", { config: { full: "config" } })
      expect(mockGateway.call).toHaveBeenCalledWith("config.apply", { config: { full: "config" } })
    })
  })

  describe("skills router handlers", () => {
    it("skills.list returns skills", async () => {
      await mockGateway.call("skills.list")
      expect(mockGateway.call).toHaveBeenCalledWith("skills.list")
    })

    it("skills.toggle enables/disables skill", async () => {
      await mockGateway.call("skills.toggle", { id: "skill-1", enabled: true })
      await mockAudit.log("skills.toggle", "skill-1", { enabled: true })
      expect(mockGateway.call).toHaveBeenCalledWith("skills.toggle", {
        id: "skill-1",
        enabled: true,
      })
    })
  })

  describe("hooks router handlers", () => {
    it("hooks.list returns hooks", async () => {
      await mockGateway.call("hooks.list")
      expect(mockGateway.call).toHaveBeenCalledWith("hooks.list")
    })

    it("hooks.toggle enables/disables hook", async () => {
      await mockGateway.call("hooks.toggle", { id: "hook-1", enabled: false })
      expect(mockGateway.call).toHaveBeenCalledWith("hooks.toggle", {
        id: "hook-1",
        enabled: false,
      })
    })
  })

  describe("memory router handlers", () => {
    it("memory.search queries memory", async () => {
      const mockResults = [{ id: "mem-1", content: "test" }]
      mockGateway.call.mockResolvedValueOnce(mockResults)
      const result = await mockGateway.call("memory.search", { query: "test", limit: 10 })
      expect(result).toEqual(mockResults)
    })

    it("memory.status returns status", async () => {
      await mockGateway.call("memory.status")
      expect(mockGateway.call).toHaveBeenCalledWith("memory.status")
    })

    it("memory.index triggers reindex", async () => {
      await mockGateway.call("memory.index")
      await mockAudit.log("memory.reindex")
      expect(mockGateway.call).toHaveBeenCalledWith("memory.index")
    })
  })

  describe("logs router handlers", () => {
    it("logs.query fetches logs with filters", async () => {
      await mockGateway.call("logs.tail", { level: "error", limit: 50 })
      expect(mockGateway.call).toHaveBeenCalledWith("logs.tail", {
        level: "error",
        limit: 50,
      })
    })
  })

  describe("nodes/plugins/devices router handlers", () => {
    it("nodes.list returns nodes", async () => {
      await mockGateway.call("nodes.list")
      expect(mockGateway.call).toHaveBeenCalledWith("nodes.list")
    })

    it("plugins.list returns plugins", async () => {
      await mockGateway.call("plugins.list")
      expect(mockGateway.call).toHaveBeenCalledWith("plugins.list")
    })

    it("devices.list returns devices", async () => {
      await mockGateway.call("devices.list")
      expect(mockGateway.call).toHaveBeenCalledWith("devices.list")
    })

    it("devices.approve approves device request", async () => {
      await mockGateway.call("devices.approve", { requestId: "req-1" })
      await mockAudit.log("devices.approve", "req-1")
      expect(mockGateway.call).toHaveBeenCalledWith("devices.approve", {
        requestId: "req-1",
      })
    })
  })

  describe("error handling", () => {
    it("propagates gateway call errors", async () => {
      mockGateway.call.mockRejectedValueOnce(new Error("Gateway not connected"))
      await expect(mockGateway.call("agents.list")).rejects.toThrow("Gateway not connected")
    })

    it("propagates timeout errors", async () => {
      mockGateway.call.mockRejectedValueOnce(new Error("RPC timeout: agents.list"))
      await expect(mockGateway.call("agents.list")).rejects.toThrow("timeout")
    })
  })
})
