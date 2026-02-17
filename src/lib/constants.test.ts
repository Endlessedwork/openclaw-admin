import { describe, it, expect } from "vitest"
import { GATEWAY_DEFAULTS, SSE_HEARTBEAT_INTERVAL_MS, RPC_TIMEOUT_MS, GATEWAY_EVENTS } from "./constants"

describe("constants", () => {
  describe("GATEWAY_DEFAULTS", () => {
    it("has default url", () => {
      expect(GATEWAY_DEFAULTS.url).toBe("ws://127.0.0.1:18789")
    })

    it("has reconnect config", () => {
      expect(GATEWAY_DEFAULTS.reconnect.maxRetries).toBe(10)
      expect(GATEWAY_DEFAULTS.reconnect.baseDelay).toBe(1000)
      expect(GATEWAY_DEFAULTS.reconnect.maxDelay).toBe(30000)
    })
  })

  describe("timing constants", () => {
    it("has SSE heartbeat interval", () => {
      expect(SSE_HEARTBEAT_INTERVAL_MS).toBe(15000)
    })

    it("has RPC timeout", () => {
      expect(RPC_TIMEOUT_MS).toBe(30000)
    })
  })

  describe("GATEWAY_EVENTS", () => {
    it("has all expected event types", () => {
      expect(GATEWAY_EVENTS.PRESENCE).toBe("presence")
      expect(GATEWAY_EVENTS.TICK).toBe("tick")
      expect(GATEWAY_EVENTS.AGENT_LIFECYCLE).toBe("agent:lifecycle")
      expect(GATEWAY_EVENTS.AGENT_ASSISTANT).toBe("agent:assistant")
      expect(GATEWAY_EVENTS.AGENT_TOOL).toBe("agent:tool")
      expect(GATEWAY_EVENTS.CHANNEL_STATUS).toBe("channel:status")
      expect(GATEWAY_EVENTS.CRON_RUN).toBe("cron:run")
      expect(GATEWAY_EVENTS.LOG).toBe("log")
    })
  })
})
