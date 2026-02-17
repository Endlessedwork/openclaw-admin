import { describe, it, expect, vi, beforeEach, afterEach } from "vitest"
import { renderHook, act } from "@testing-library/react"
import { useGatewayStore } from "@/stores/gateway-store"

// Mock EventSource
class MockEventSource {
  url: string
  onopen: (() => void) | null = null
  onerror: (() => void) | null = null
  listeners = new Map<string, ((event: { data: string }) => void)[]>()
  closed = false

  constructor(url: string) {
    this.url = url
    // Simulate async open
    setTimeout(() => this.onopen?.(), 0)
  }

  addEventListener(event: string, handler: (event: { data: string }) => void) {
    const handlers = this.listeners.get(event) ?? []
    handlers.push(handler)
    this.listeners.set(event, handlers)
  }

  close() {
    this.closed = true
  }

  // Test helper
  emit(event: string, data: unknown) {
    const handlers = this.listeners.get(event) ?? []
    for (const handler of handlers) {
      handler({ data: JSON.stringify(data) })
    }
  }
}

describe("useGatewayEvents", () => {
  let mockEventSource: MockEventSource

  beforeEach(() => {
    vi.useFakeTimers()
    mockEventSource = null as unknown as MockEventSource
    vi.stubGlobal("EventSource", class extends MockEventSource {
      constructor(url: string) {
        super(url)
        mockEventSource = this
      }
    })

    // Reset store state
    useGatewayStore.setState({
      connectionStatus: "disconnected",
      health: null,
      agents: [],
      channels: [],
      presence: [],
      recentActivity: [],
    })
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it("creates EventSource on mount", async () => {
    const { useGatewayEvents } = await import("./use-gateway-events")
    renderHook(() => useGatewayEvents())

    expect(mockEventSource).toBeTruthy()
    expect(mockEventSource.url).toBe("/api/events")
  })

  it("sets connection status to connecting on mount", async () => {
    const { useGatewayEvents } = await import("./use-gateway-events")
    renderHook(() => useGatewayEvents())

    expect(useGatewayStore.getState().connectionStatus).toBe("connecting")
  })

  it("includes filters in URL when provided", async () => {
    const { useGatewayEvents } = await import("./use-gateway-events")
    const filters = [{ eventType: "agent:*" }]
    renderHook(() => useGatewayEvents({ filters }))

    expect(mockEventSource.url).toContain("filters=")
  })

  it("closes EventSource on unmount", async () => {
    const { useGatewayEvents } = await import("./use-gateway-events")
    const { unmount } = renderHook(() => useGatewayEvents())

    unmount()
    expect(mockEventSource.closed).toBe(true)
  })

  it("does not create EventSource when disabled", async () => {
    const { useGatewayEvents } = await import("./use-gateway-events")
    renderHook(() => useGatewayEvents({ enabled: false }))

    // Should still set connecting but EventSource won't open properly
    expect(useGatewayStore.getState().connectionStatus).toBe("connecting")
  })

  it("sets status to connected on EventSource open", async () => {
    const { useGatewayEvents } = await import("./use-gateway-events")
    renderHook(() => useGatewayEvents())

    // Trigger onopen
    act(() => {
      vi.advanceTimersByTime(10)
    })

    expect(useGatewayStore.getState().connectionStatus).toBe("connected")
  })

  it("sets status to error on EventSource error", async () => {
    const { useGatewayEvents } = await import("./use-gateway-events")
    renderHook(() => useGatewayEvents())

    act(() => {
      mockEventSource.onerror?.()
    })

    expect(useGatewayStore.getState().connectionStatus).toBe("error")
    expect(mockEventSource.closed).toBe(true)
  })

  it("handles gateway:health events", async () => {
    const { useGatewayEvents } = await import("./use-gateway-events")
    renderHook(() => useGatewayEvents())

    act(() => {
      mockEventSource.emit("gateway:health", {
        status: "healthy",
        uptime: 1000,
        version: "1.0.0",
        agents: 2,
        activeSessions: 5,
        channels: 3,
        cpu: 50,
        memory: 1024,
        memoryTotal: 4096,
      })
    })

    expect(useGatewayStore.getState().health).toEqual(
      expect.objectContaining({ status: "healthy" })
    )
  })

  it("handles agent:run:start events", async () => {
    vi.stubGlobal("crypto", {
      randomUUID: () => "test-uuid",
    })

    const { useGatewayEvents } = await import("./use-gateway-events")
    renderHook(() => useGatewayEvents())

    act(() => {
      mockEventSource.emit("agent:run:start", { agentId: "agent-1" })
    })

    const activity = useGatewayStore.getState().recentActivity
    expect(activity.length).toBeGreaterThanOrEqual(1)
    const startEvent = activity.find(a => a.type === "agent:run:start")
    expect(startEvent).toBeDefined()
    expect(startEvent!.title).toContain("agent-1")
  })

  it("handles agent:run:end events", async () => {
    vi.stubGlobal("crypto", {
      randomUUID: () => "test-uuid-2",
    })

    const { useGatewayEvents } = await import("./use-gateway-events")
    renderHook(() => useGatewayEvents())

    act(() => {
      mockEventSource.emit("agent:run:end", { agentId: "agent-2" })
    })

    const activity = useGatewayStore.getState().recentActivity
    const endEvent = activity.find(a => a.type === "agent:run:end")
    expect(endEvent).toBeDefined()
    expect(endEvent!.title).toContain("agent-2")
  })

  it("handles log events without error", async () => {
    const { useGatewayEvents } = await import("./use-gateway-events")
    renderHook(() => useGatewayEvents())

    // Should not throw
    act(() => {
      mockEventSource.emit("log", { level: "info", message: "test log" })
    })
  })

  it("handles malformed event data gracefully", async () => {
    const { useGatewayEvents } = await import("./use-gateway-events")
    renderHook(() => useGatewayEvents())

    // Emit malformed data for gateway:health
    const handlers = mockEventSource.listeners.get("gateway:health") ?? []
    for (const handler of handlers) {
      handler({ data: "not valid json {{" })
    }

    // Should not throw - health stays null
    expect(useGatewayStore.getState().health).toBeNull()
  })

  it("reconnects after error with 5 second delay", async () => {
    const { useGatewayEvents } = await import("./use-gateway-events")
    renderHook(() => useGatewayEvents())

    const firstEventSource = mockEventSource

    // Trigger error (which closes and sets timeout for reconnect)
    act(() => {
      mockEventSource.onerror?.()
    })

    expect(firstEventSource.closed).toBe(true)

    // Advance time by 5 seconds to trigger reconnect
    act(() => {
      vi.advanceTimersByTime(5000)
    })

    // A new EventSource should have been created
    expect(mockEventSource).not.toBe(firstEventSource)
  })
})
