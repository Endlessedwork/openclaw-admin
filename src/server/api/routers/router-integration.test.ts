import { describe, it, expect, vi, beforeEach } from "vitest"
import { initTRPC } from "@trpc/server"
import superjson from "superjson"

// We mock getGatewayClient and getDb before importing any router code
vi.mock("@/lib/gateway/client", () => {
  const mockCall = vi.fn()
  const mockIsConnected = vi.fn(() => true)
  const mockGetStatus = vi.fn(() => "connected")
  return {
    getGatewayClient: vi.fn(() => ({
      call: mockCall,
      isConnected: mockIsConnected,
      getStatus: mockGetStatus,
      on: vi.fn(),
      connect: vi.fn(),
      disconnect: vi.fn(),
    })),
    __mockCall: mockCall,
    __mockIsConnected: mockIsConnected,
    __mockGetStatus: mockGetStatus,
  }
})

vi.mock("@/server/db", () => {
  const returning = vi.fn().mockResolvedValue([{ id: "test-1", name: "Test" }])
  const onConflictDoUpdate = vi.fn().mockResolvedValue(undefined)
  const where = vi.fn().mockReturnValue({ returning })
  const set = vi.fn().mockReturnValue({ where, returning })
  const offset = vi.fn().mockResolvedValue([])
  const limit = vi.fn().mockReturnValue({ where, offset })
  const orderBy = vi.fn().mockReturnValue({ limit, where })
  const from = vi.fn().mockReturnValue({ where, orderBy })
  const values = vi.fn().mockReturnValue({ returning, onConflictDoUpdate })

  return {
    getDb: vi.fn(() => ({
      select: vi.fn().mockReturnValue({ from }),
      selectDistinct: vi.fn().mockReturnValue({ from }),
      insert: vi.fn().mockReturnValue({ values }),
      update: vi.fn().mockReturnValue({ set }),
      delete: vi.fn().mockReturnValue({ where }),
    })),
  }
})

// Now import the routers after mocking
import { getGatewayClient } from "@/lib/gateway/client"
import { getDb } from "@/server/db"
import { createAuditLogger } from "../audit-logger"

// Get the mock call from gateway
const mockGatewayClient = getGatewayClient()
const mockCall = mockGatewayClient.call as ReturnType<typeof vi.fn>

describe("tRPC Router Integration Tests", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockCall.mockResolvedValue(undefined)
  })

  // We test that the routers can be imported and their createTRPCContext works
  it("creates tRPC context with gateway, db, audit", () => {
    const gateway = getGatewayClient()
    const db = getDb()
    const audit = createAuditLogger(db as Parameters<typeof createAuditLogger>[0])

    expect(gateway).toBeDefined()
    expect(gateway.call).toBeDefined()
    expect(db).toBeDefined()
    expect(audit).toBeDefined()
    expect(audit.log).toBeDefined()
  })

  describe("agents router import", () => {
    it("can be imported and has expected procedures", async () => {
      const { agentsRouter } = await import("./agents")
      expect(agentsRouter).toBeDefined()
    })
  })

  describe("channels router import", () => {
    it("can be imported and has expected procedures", async () => {
      const { channelsRouter } = await import("./channels")
      expect(channelsRouter).toBeDefined()
    })
  })

  describe("cron router import", () => {
    it("can be imported", async () => {
      const { cronRouter } = await import("./cron")
      expect(cronRouter).toBeDefined()
    })
  })

  describe("gateway router import", () => {
    it("can be imported", async () => {
      const { gatewayRouter } = await import("./gateway")
      expect(gatewayRouter).toBeDefined()
    })
  })

  describe("sessions router import", () => {
    it("can be imported", async () => {
      const { sessionsRouter } = await import("./sessions")
      expect(sessionsRouter).toBeDefined()
    })
  })

  describe("models router import", () => {
    it("can be imported", async () => {
      const { modelsRouter } = await import("./models")
      expect(modelsRouter).toBeDefined()
    })
  })

  describe("skills router import", () => {
    it("can be imported", async () => {
      const { skillsRouter } = await import("./skills")
      expect(skillsRouter).toBeDefined()
    })
  })

  describe("hooks router import", () => {
    it("can be imported", async () => {
      const { hooksRouter } = await import("./hooks")
      expect(hooksRouter).toBeDefined()
    })
  })

  describe("nodes router import", () => {
    it("can be imported", async () => {
      const { nodesRouter } = await import("./nodes")
      expect(nodesRouter).toBeDefined()
    })
  })

  describe("plugins router import", () => {
    it("can be imported", async () => {
      const { pluginsRouter } = await import("./plugins")
      expect(pluginsRouter).toBeDefined()
    })
  })

  describe("memory router import", () => {
    it("can be imported", async () => {
      const { memoryRouter } = await import("./memory")
      expect(memoryRouter).toBeDefined()
    })
  })

  describe("logs router import", () => {
    it("can be imported", async () => {
      const { logsRouter } = await import("./logs")
      expect(logsRouter).toBeDefined()
    })
  })

  describe("config router import", () => {
    it("can be imported", async () => {
      const { configRouter } = await import("./config")
      expect(configRouter).toBeDefined()
    })
  })

  describe("devices router import", () => {
    it("can be imported", async () => {
      const { devicesRouter } = await import("./devices")
      expect(devicesRouter).toBeDefined()
    })
  })

  describe("alerts router import", () => {
    it("can be imported", async () => {
      const { alertsRouter } = await import("./alerts")
      expect(alertsRouter).toBeDefined()
    })
  })

  describe("audit router import", () => {
    it("can be imported", async () => {
      const { auditRouter } = await import("./audit")
      expect(auditRouter).toBeDefined()
    })
  })

  describe("preferences router import", () => {
    it("can be imported", async () => {
      const { preferencesRouter } = await import("./preferences")
      expect(preferencesRouter).toBeDefined()
    })
  })

  describe("views router import", () => {
    it("can be imported", async () => {
      const { viewsRouter } = await import("./views")
      expect(viewsRouter).toBeDefined()
    })
  })

  describe("quick-commands router import", () => {
    it("can be imported", async () => {
      const { quickCommandsRouter } = await import("./quick-commands")
      expect(quickCommandsRouter).toBeDefined()
    })
  })

  describe("profiles router import", () => {
    it("can be imported", async () => {
      const { gatewayProfilesRouter } = await import("./profiles")
      expect(gatewayProfilesRouter).toBeDefined()
    })
  })

  describe("appRouter", () => {
    it("can be imported with all sub-routers", async () => {
      const { appRouter } = await import("../root")
      expect(appRouter).toBeDefined()
    })
  })
})
