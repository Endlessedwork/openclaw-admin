import { describe, it, expect, vi, beforeEach } from "vitest"

// Mock deps
const mockCall = vi.fn()
const mockAuditLog = vi.fn().mockResolvedValue(undefined)

vi.mock("@/lib/gateway/client", () => ({
  getGatewayClient: vi.fn(() => ({
    call: mockCall,
    isConnected: vi.fn(() => true),
    getStatus: vi.fn(() => "connected"),
    on: vi.fn(),
  })),
}))

const mockReturning = vi.fn().mockResolvedValue([{ id: "r1", name: "Result" }])
const mockOnConflict = vi.fn().mockResolvedValue(undefined)
const mockOffset = vi.fn().mockResolvedValue([])
const mockLimit = vi.fn()
const mockOrderBy = vi.fn()
const mockWhere = vi.fn()

// Build a chainable mock that supports any call order and resolves to an array
function chainable(resolveValue: unknown[] = [{ id: "r1", name: "Result" }]) {
  const handler: ProxyHandler<Record<string, unknown>> = {
    get(_target, prop) {
      if (prop === "then") {
        // Make it awaitable - resolve to the value
        return (resolve: (val: unknown) => void) => resolve(resolveValue)
      }
      if (prop === "returning") {
        return mockReturning
      }
      // All other calls return a new chainable proxy
      return vi.fn(() => new Proxy({}, handler))
    },
  }
  return new Proxy({}, handler)
}

const mockSet = vi.fn().mockReturnValue({
  where: vi.fn().mockReturnValue({ returning: mockReturning }),
})
const mockFrom = vi.fn(() => chainable())
const mockValues = vi.fn().mockReturnValue({ returning: mockReturning, onConflictDoUpdate: mockOnConflict })
const mockSelect = vi.fn().mockReturnValue({ from: mockFrom })
const mockInsert = vi.fn().mockReturnValue({ values: mockValues })
const mockUpdate = vi.fn().mockReturnValue({ set: mockSet })
const mockDelete = vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) })

vi.mock("@/server/db", () => ({
  getDb: vi.fn(() => ({
    select: mockSelect,
    selectDistinct: mockSelect,
    insert: mockInsert,
    update: mockUpdate,
    delete: mockDelete,
  })),
}))

import { appRouter } from "../root"
import { createTRPCContext } from "../trpc"

const createCaller = () => {
  const ctx = createTRPCContext()
  ;(ctx as { audit: { log: typeof mockAuditLog } }).audit = { log: mockAuditLog }
  return appRouter.createCaller(ctx)
}

describe("Local DB Router Tests", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockCall.mockResolvedValue(undefined)
    mockAuditLog.mockResolvedValue(undefined)
    mockReturning.mockResolvedValue([{ id: "r1", name: "Result" }])
    mockWhere.mockResolvedValue([{ id: "r1" }])
  })

  describe("alerts", () => {
    it("list queries alert_rules", async () => {
      const caller = createCaller()
      await caller.alerts.list()
      expect(mockSelect).toHaveBeenCalled()
    })

    it("get queries by id", async () => {
      mockWhere.mockResolvedValueOnce([{ id: "a1", name: "Test Alert" }])
      const caller = createCaller()
      await caller.alerts.get({ id: "a1" })
      expect(mockSelect).toHaveBeenCalled()
    })

    it("create inserts alert rule", async () => {
      const caller = createCaller()
      await caller.alerts.create({
        name: "CPU Alert",
        condition: { metric: "cpu", operator: "gt", threshold: 90 },
        actions: [{ type: "notify", config: { channel: "slack" } }],
      })
      expect(mockInsert).toHaveBeenCalled()
    })

    it("update modifies alert rule", async () => {
      const caller = createCaller()
      await caller.alerts.update({ id: "a1", name: "Updated Alert" })
      expect(mockUpdate).toHaveBeenCalled()
    })

    it("delete removes alert rule", async () => {
      const caller = createCaller()
      const result = await caller.alerts.delete({ id: "a1" })
      expect(result).toEqual({ ok: true })
    })

    it("history queries alert_history", async () => {
      const caller = createCaller()
      await caller.alerts.history({})
      expect(mockSelect).toHaveBeenCalled()
    })
  })

  describe("audit", () => {
    it("list queries audit_logs", async () => {
      const caller = createCaller()
      await caller.audit.list({})
      expect(mockSelect).toHaveBeenCalled()
    })

    it("list with action filter", async () => {
      const caller = createCaller()
      await caller.audit.list({ action: "config.update" })
      expect(mockSelect).toHaveBeenCalled()
    })

    it("list with status filter", async () => {
      const caller = createCaller()
      await caller.audit.list({ status: "error" })
      expect(mockSelect).toHaveBeenCalled()
    })

    it("list with since filter", async () => {
      const caller = createCaller()
      await caller.audit.list({ since: "2024-01-01T00:00:00Z" })
      expect(mockSelect).toHaveBeenCalled()
    })

    it("list with all filters", async () => {
      const caller = createCaller()
      await caller.audit.list({
        action: "gateway.restart",
        status: "success",
        since: "2024-01-01",
        limit: 50,
        offset: 10,
      })
      expect(mockSelect).toHaveBeenCalled()
    })

    it("actions queries distinct actions", async () => {
      mockFrom.mockReturnValueOnce({ orderBy: vi.fn().mockResolvedValue([{ action: "config.update" }]) })
      const caller = createCaller()
      await caller.audit.actions()
      expect(mockSelect).toHaveBeenCalled()
    })
  })

  describe("preferences", () => {
    it("get queries by key", async () => {
      mockWhere.mockResolvedValueOnce([{ key: "theme", value: "dark" }])
      const caller = createCaller()
      await caller.preferences.get({ key: "theme" })
      expect(mockSelect).toHaveBeenCalled()
    })

    it("set upserts preference", async () => {
      const caller = createCaller()
      const result = await caller.preferences.set({
        key: "theme",
        value: "dark",
      })
      expect(result).toEqual({ ok: true })
      expect(mockInsert).toHaveBeenCalled()
    })

    it("delete removes preference", async () => {
      const caller = createCaller()
      const result = await caller.preferences.delete({ key: "theme" })
      expect(result).toEqual({ ok: true })
    })

    it("getAll returns all preferences", async () => {
      mockFrom.mockReturnValueOnce(Promise.resolve([
        { key: "theme", value: "dark" },
        { key: "lang", value: "en" },
      ]))
      const caller = createCaller()
      await caller.preferences.getAll()
      expect(mockSelect).toHaveBeenCalled()
    })
  })

  describe("views", () => {
    it("list queries saved_views", async () => {
      const caller = createCaller()
      await caller.views.list()
      expect(mockSelect).toHaveBeenCalled()
    })

    it("list with type filter", async () => {
      const caller = createCaller()
      await caller.views.list({ type: "dashboard" })
      expect(mockSelect).toHaveBeenCalled()
    })

    it("get queries by id", async () => {
      const caller = createCaller()
      await caller.views.get({ id: "v1" })
      expect(mockSelect).toHaveBeenCalled()
    })

    it("create inserts view", async () => {
      const caller = createCaller()
      await caller.views.create({
        name: "My Dashboard",
        type: "dashboard",
        config: { layout: "grid" },
      })
      expect(mockInsert).toHaveBeenCalled()
    })

    it("update modifies view with all fields", async () => {
      const caller = createCaller()
      await caller.views.update({
        id: "v1",
        name: "Updated View",
        config: { layout: "list" },
        isDefault: true,
      })
      expect(mockUpdate).toHaveBeenCalled()
    })

    it("delete removes view", async () => {
      const caller = createCaller()
      const result = await caller.views.delete({ id: "v1" })
      expect(result).toEqual({ ok: true })
    })
  })

  describe("commands (quick-commands)", () => {
    it("list queries quick_commands", async () => {
      const caller = createCaller()
      await caller.commands.list()
      expect(mockSelect).toHaveBeenCalled()
    })

    it("create inserts command", async () => {
      const caller = createCaller()
      await caller.commands.create({
        name: "Deploy",
        command: "npm run deploy",
      })
      expect(mockInsert).toHaveBeenCalled()
    })

    it("update modifies command with all fields", async () => {
      const caller = createCaller()
      await caller.commands.update({
        id: "c1",
        name: "Updated Cmd",
        command: "npm run build",
        agentId: "agent-1",
        description: "Build the project",
        sortOrder: 5,
      })
      expect(mockUpdate).toHaveBeenCalled()
    })

    it("delete removes command", async () => {
      const caller = createCaller()
      const result = await caller.commands.delete({ id: "c1" })
      expect(result).toEqual({ ok: true })
    })
  })

  describe("profiles (gateway profiles)", () => {
    it("list queries profiles without token", async () => {
      const caller = createCaller()
      await caller.profiles.list()
      expect(mockSelect).toHaveBeenCalled()
    })

    it("create inserts profile and audits", async () => {
      const caller = createCaller()
      await caller.profiles.create({
        name: "Production",
        url: "https://gw.example.com",
        token: "secret-token",
      })
      expect(mockInsert).toHaveBeenCalled()
      expect(mockAuditLog).toHaveBeenCalledWith("profiles.create", "r1", expect.any(Object))
    })

    it("update modifies profile with all fields and audits", async () => {
      const caller = createCaller()
      await caller.profiles.update({
        id: "p1",
        name: "Updated",
        url: "https://new-gateway.example.com",
        token: "new-token",
        isDefault: true,
      })
      expect(mockUpdate).toHaveBeenCalled()
      expect(mockAuditLog).toHaveBeenCalledWith("profiles.update", "p1")
    })

    it("delete removes profile and audits", async () => {
      const caller = createCaller()
      const result = await caller.profiles.delete({ id: "p1" })
      expect(result).toEqual({ ok: true })
      expect(mockAuditLog).toHaveBeenCalledWith("profiles.delete", "p1")
    })
  })

  describe("models (remaining handlers)", () => {
    it("setDefault patches config", async () => {
      const caller = createCaller()
      await caller.models.setDefault({ path: "model", value: "gpt-4o" })
      expect(mockCall).toHaveBeenCalledWith("config.patch", {
        patch: { "agents.defaults.model.primary": "gpt-4o" },
      })
    })

    it("setFallbacks patches config", async () => {
      const caller = createCaller()
      await caller.models.setFallbacks({ path: "model", value: ["gpt-3.5"] })
      expect(mockCall).toHaveBeenCalledWith("config.patch", {
        patch: { "agents.defaults.model.fallbacks": ["gpt-3.5"] },
      })
    })
  })
})
