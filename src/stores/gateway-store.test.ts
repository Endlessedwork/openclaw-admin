import { describe, it, expect, beforeEach } from "vitest"
import { useGatewayStore } from "./gateway-store"
import {
  buildAgent,
  buildChannel,
  buildPresenceEntry,
  buildActivityEvent,
  buildGatewayHealth,
  resetFactoryCounter,
} from "@/test/factories"

describe("useGatewayStore", () => {
  beforeEach(() => {
    resetFactoryCounter()
    useGatewayStore.setState({
      connectionStatus: "disconnected",
      health: null,
      agents: [],
      channels: [],
      presence: [],
      recentActivity: [],
    })
  })

  describe("initial state", () => {
    it("has disconnected status by default", () => {
      expect(useGatewayStore.getState().connectionStatus).toBe("disconnected")
    })

    it("has null health by default", () => {
      expect(useGatewayStore.getState().health).toBeNull()
    })

    it("has empty arrays by default", () => {
      const state = useGatewayStore.getState()
      expect(state.agents).toEqual([])
      expect(state.channels).toEqual([])
      expect(state.presence).toEqual([])
      expect(state.recentActivity).toEqual([])
    })
  })

  describe("setConnectionStatus", () => {
    it("updates connection status", () => {
      useGatewayStore.getState().setConnectionStatus("connected")
      expect(useGatewayStore.getState().connectionStatus).toBe("connected")
    })

    it("cycles through statuses", () => {
      const statuses = ["connecting", "connected", "disconnected", "error"] as const
      for (const status of statuses) {
        useGatewayStore.getState().setConnectionStatus(status)
        expect(useGatewayStore.getState().connectionStatus).toBe(status)
      }
    })
  })

  describe("updateHealth", () => {
    it("sets health data", () => {
      const health = buildGatewayHealth()
      useGatewayStore.getState().updateHealth(health)
      expect(useGatewayStore.getState().health).toEqual(health)
    })

    it("replaces previous health data", () => {
      const health1 = buildGatewayHealth({ status: "healthy" })
      const health2 = buildGatewayHealth({ status: "degraded" })
      useGatewayStore.getState().updateHealth(health1)
      useGatewayStore.getState().updateHealth(health2)
      expect(useGatewayStore.getState().health?.status).toBe("degraded")
    })
  })

  describe("setAgents", () => {
    it("sets agent list", () => {
      const agents = [buildAgent(), buildAgent({ status: "running" })]
      useGatewayStore.getState().setAgents(agents)
      expect(useGatewayStore.getState().agents).toEqual(agents)
      expect(useGatewayStore.getState().agents).toHaveLength(2)
    })

    it("replaces previous agents", () => {
      useGatewayStore.getState().setAgents([buildAgent()])
      useGatewayStore.getState().setAgents([])
      expect(useGatewayStore.getState().agents).toHaveLength(0)
    })
  })

  describe("setChannels", () => {
    it("sets channel list", () => {
      const channels = [buildChannel(), buildChannel({ channel: "discord" })]
      useGatewayStore.getState().setChannels(channels)
      expect(useGatewayStore.getState().channels).toHaveLength(2)
    })
  })

  describe("setPresence", () => {
    it("sets presence list", () => {
      const presence = [buildPresenceEntry(), buildPresenceEntry({ role: "node" })]
      useGatewayStore.getState().setPresence(presence)
      expect(useGatewayStore.getState().presence).toHaveLength(2)
    })
  })

  describe("pushActivity", () => {
    it("adds event to front of list", () => {
      const event1 = buildActivityEvent({ title: "First" })
      const event2 = buildActivityEvent({ title: "Second" })
      useGatewayStore.getState().pushActivity(event1)
      useGatewayStore.getState().pushActivity(event2)

      const activity = useGatewayStore.getState().recentActivity
      expect(activity[0].title).toBe("Second")
      expect(activity[1].title).toBe("First")
    })

    it("caps at 100 events", () => {
      for (let i = 0; i < 110; i++) {
        useGatewayStore.getState().pushActivity(buildActivityEvent({ title: `Event ${i}` }))
      }
      expect(useGatewayStore.getState().recentActivity).toHaveLength(100)
    })

    it("preserves newest events when capping", () => {
      for (let i = 0; i < 105; i++) {
        useGatewayStore.getState().pushActivity(buildActivityEvent({ title: `Event ${i}` }))
      }
      expect(useGatewayStore.getState().recentActivity[0].title).toBe("Event 104")
    })
  })

  describe("clearActivity", () => {
    it("clears all activity events", () => {
      useGatewayStore.getState().pushActivity(buildActivityEvent())
      useGatewayStore.getState().pushActivity(buildActivityEvent())
      useGatewayStore.getState().clearActivity()
      expect(useGatewayStore.getState().recentActivity).toHaveLength(0)
    })
  })
})
