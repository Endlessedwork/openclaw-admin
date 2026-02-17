import { describe, it, expect, beforeEach } from "vitest"
import {
  buildAgent,
  buildAgentDetail,
  buildChannel,
  buildCronJob,
  buildCronRun,
  buildLogEntry,
  buildActivityEvent,
  buildGatewayHealth,
  buildPresenceEntry,
  buildSession,
  resetFactoryCounter,
} from "./factories"

describe("test factories", () => {
  beforeEach(() => {
    resetFactoryCounter()
  })

  describe("buildAgent", () => {
    it("creates agent with defaults", () => {
      const agent = buildAgent()
      expect(agent.id).toBeTruthy()
      expect(agent.status).toBe("idle")
      expect(agent.model).toBe("openai/gpt-4o")
    })

    it("accepts overrides", () => {
      const agent = buildAgent({ status: "running", activeSessions: 5 })
      expect(agent.status).toBe("running")
      expect(agent.activeSessions).toBe(5)
    })

    it("generates unique ids", () => {
      const a1 = buildAgent()
      const a2 = buildAgent()
      expect(a1.id).not.toBe(a2.id)
    })
  })

  describe("buildAgentDetail", () => {
    it("includes tools and skills arrays", () => {
      const detail = buildAgentDetail()
      expect(detail.tools).toEqual([])
      expect(detail.skills).toEqual([])
      expect(detail.config).toEqual({})
    })
  })

  describe("buildChannel", () => {
    it("creates connected channel", () => {
      const channel = buildChannel()
      expect(channel.channel).toBe("telegram")
      expect(channel.connected).toBe(true)
    })
  })

  describe("buildCronJob", () => {
    it("creates cron job with defaults", () => {
      const job = buildCronJob()
      expect(job.name).toBe("Test Cron")
      expect(job.enabled).toBe(true)
      expect(job.schedule.kind).toBe("cron")
    })
  })

  describe("buildCronRun", () => {
    it("creates successful run", () => {
      const run = buildCronRun()
      expect(run.status).toBe("success")
      expect(run.startedAt).toBeTruthy()
    })
  })

  describe("buildLogEntry", () => {
    it("creates info log entry", () => {
      const log = buildLogEntry()
      expect(log.level).toBe("info")
      expect(log.message).toBeTruthy()
    })
  })

  describe("buildActivityEvent", () => {
    it("creates activity event", () => {
      const event = buildActivityEvent()
      expect(event.type).toBe("agent:run:start")
      expect(event.timestamp).toBeTruthy()
    })
  })

  describe("buildGatewayHealth", () => {
    it("creates healthy gateway", () => {
      const health = buildGatewayHealth()
      expect(health.status).toBe("healthy")
      expect(health.uptime).toBe(3600)
    })
  })

  describe("buildPresenceEntry", () => {
    it("creates operator presence", () => {
      const presence = buildPresenceEntry()
      expect(presence.role).toBe("operator")
    })
  })

  describe("buildSession", () => {
    it("creates active session", () => {
      const session = buildSession()
      expect(session.status).toBe("active")
      expect(session.messageCount).toBe(10)
    })
  })
})
