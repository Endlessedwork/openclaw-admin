import { describe, it, expect, vi, beforeEach } from "vitest"

const mockOn = vi.fn(() => vi.fn())

vi.mock("./client", () => ({
  getGatewayClient: () => ({
    on: mockOn,
  }),
}))

vi.mock("@/lib/utils/id", () => {
  let counter = 0
  return {
    createId: vi.fn(() => `test-client-${++counter}`),
  }
})

describe("EventBridge", () => {
  beforeEach(() => {
    vi.resetModules()
    mockOn.mockReturnValue(vi.fn())
  })

  it("can be imported", async () => {
    const { getEventBridge } = await import("./event-bridge")
    const bridge = getEventBridge()
    expect(bridge).toBeDefined()
  })

  it("returns singleton instance", async () => {
    const { getEventBridge } = await import("./event-bridge")
    const bridge1 = getEventBridge()
    const bridge2 = getEventBridge()
    expect(bridge1).toBe(bridge2)
  })

  it("starts with zero subscribers", async () => {
    const { getEventBridge } = await import("./event-bridge")
    const bridge = getEventBridge()
    expect(bridge.getSubscriberCount()).toBe(0)
  })

  it("creates a readable stream on subscribe", async () => {
    const { getEventBridge } = await import("./event-bridge")
    const bridge = getEventBridge()
    const { stream, clientId } = bridge.subscribe()

    expect(stream).toBeInstanceOf(ReadableStream)
    expect(clientId).toBeTruthy()
    expect(bridge.getSubscriberCount()).toBe(1)

    bridge.unsubscribe(clientId)
  })

  it("decrements subscriber count on unsubscribe", async () => {
    const { getEventBridge } = await import("./event-bridge")
    const bridge = getEventBridge()
    const { clientId } = bridge.subscribe()

    expect(bridge.getSubscriberCount()).toBe(1)
    bridge.unsubscribe(clientId)
    expect(bridge.getSubscriberCount()).toBe(0)
  })

  it("handles unsubscribe of non-existent client gracefully", async () => {
    const { getEventBridge } = await import("./event-bridge")
    const bridge = getEventBridge()
    expect(() => bridge.unsubscribe("non-existent")).not.toThrow()
  })

  it("sends connected event on subscribe", async () => {
    const { getEventBridge } = await import("./event-bridge")
    const bridge = getEventBridge()
    const { stream, clientId } = bridge.subscribe()

    const reader = stream.getReader()
    const { value } = await reader.read()
    const text = new TextDecoder().decode(value)

    expect(text).toContain("event: connected")
    expect(text).toContain("data: ")
    expect(text).toContain(clientId)

    reader.releaseLock()
    bridge.unsubscribe(clientId)
  })

  it("subscribes to gateway events on first client", async () => {
    const { getEventBridge } = await import("./event-bridge")
    const bridge = getEventBridge()
    const { clientId } = bridge.subscribe()

    // Should call gateway client.on("*", ...)
    expect(mockOn).toHaveBeenCalledWith("*", expect.any(Function))

    bridge.unsubscribe(clientId)
  })

  it("unsubscribes from gateway when last client disconnects", async () => {
    const mockUnsub = vi.fn()
    mockOn.mockReturnValue(mockUnsub)

    const { getEventBridge } = await import("./event-bridge")
    const bridge = getEventBridge()
    const { clientId } = bridge.subscribe()

    bridge.unsubscribe(clientId)

    expect(mockUnsub).toHaveBeenCalled()
  })

  it("broadcasts events to subscribers without filters", async () => {
    let gatewayHandler: ((raw: unknown) => void) | null = null
    mockOn.mockImplementation((_event: string, handler: (raw: unknown) => void) => {
      gatewayHandler = handler
      return vi.fn()
    })

    const { getEventBridge } = await import("./event-bridge")
    const bridge = getEventBridge()
    const { stream, clientId } = bridge.subscribe()

    const reader = stream.getReader()
    // Read the initial "connected" event
    await reader.read()

    // Broadcast an event via the gateway handler
    gatewayHandler!({ event: "agent:status", payload: { agentId: "a1" } })

    const { value } = await reader.read()
    const text = new TextDecoder().decode(value)

    expect(text).toContain("event: agent:status")
    expect(text).toContain('"agentId":"a1"')

    reader.releaseLock()
    bridge.unsubscribe(clientId)
  })

  it("filters events by exact eventType", async () => {
    let gatewayHandler: ((raw: unknown) => void) | null = null
    mockOn.mockImplementation((_event: string, handler: (raw: unknown) => void) => {
      gatewayHandler = handler
      return vi.fn()
    })

    const { getEventBridge } = await import("./event-bridge")
    const bridge = getEventBridge()
    const { stream, clientId } = bridge.subscribe([
      { eventType: "agent:status" },
    ])

    const reader = stream.getReader()
    await reader.read() // connected event

    // This event matches the filter
    gatewayHandler!({ event: "agent:status", payload: { id: "a1" } })

    const { value } = await reader.read()
    const text = new TextDecoder().decode(value)
    expect(text).toContain("agent:status")

    reader.releaseLock()
    bridge.unsubscribe(clientId)
  })

  it("filters events by wildcard eventType", async () => {
    let gatewayHandler: ((raw: unknown) => void) | null = null
    mockOn.mockImplementation((_event: string, handler: (raw: unknown) => void) => {
      gatewayHandler = handler
      return vi.fn()
    })

    const { getEventBridge } = await import("./event-bridge")
    const bridge = getEventBridge()
    const { stream, clientId } = bridge.subscribe([
      { eventType: "agent:*" },
    ])

    const reader = stream.getReader()
    await reader.read() // connected event

    // This event matches the wildcard filter
    gatewayHandler!({ event: "agent:lifecycle", payload: {} })

    const { value } = await reader.read()
    const text = new TextDecoder().decode(value)
    expect(text).toContain("agent:lifecycle")

    reader.releaseLock()
    bridge.unsubscribe(clientId)
  })

  it("filters events by agentId", async () => {
    let gatewayHandler: ((raw: unknown) => void) | null = null
    mockOn.mockImplementation((_event: string, handler: (raw: unknown) => void) => {
      gatewayHandler = handler
      return vi.fn()
    })

    const { getEventBridge } = await import("./event-bridge")
    const bridge = getEventBridge()
    const { stream, clientId } = bridge.subscribe([
      { eventType: "agent:status", agentId: "a1" },
    ])

    const reader = stream.getReader()
    await reader.read() // connected event

    // This matches eventType AND agentId
    gatewayHandler!({ event: "agent:status", payload: { agentId: "a1" } })

    const { value } = await reader.read()
    const text = new TextDecoder().decode(value)
    expect(text).toContain("agent:status")

    reader.releaseLock()
    bridge.unsubscribe(clientId)
  })

  it("filters events by level", async () => {
    let gatewayHandler: ((raw: unknown) => void) | null = null
    mockOn.mockImplementation((_event: string, handler: (raw: unknown) => void) => {
      gatewayHandler = handler
      return vi.fn()
    })

    const { getEventBridge } = await import("./event-bridge")
    const bridge = getEventBridge()
    const { stream, clientId } = bridge.subscribe([
      { eventType: "log", level: "error" },
    ])

    const reader = stream.getReader()
    await reader.read() // connected event

    gatewayHandler!({ event: "log", payload: { level: "error", message: "fail" } })

    const { value } = await reader.read()
    const text = new TextDecoder().decode(value)
    expect(text).toContain("log")

    reader.releaseLock()
    bridge.unsubscribe(clientId)
  })

  it("handles multiple subscribers", async () => {
    const { getEventBridge } = await import("./event-bridge")
    const bridge = getEventBridge()
    const sub1 = bridge.subscribe()
    const sub2 = bridge.subscribe()

    expect(bridge.getSubscriberCount()).toBe(2)

    bridge.unsubscribe(sub1.clientId)
    expect(bridge.getSubscriberCount()).toBe(1)

    bridge.unsubscribe(sub2.clientId)
    expect(bridge.getSubscriberCount()).toBe(0)
  })

  it("stream cancel triggers unsubscribe", async () => {
    const { getEventBridge } = await import("./event-bridge")
    const bridge = getEventBridge()
    const { stream } = bridge.subscribe()

    expect(bridge.getSubscriberCount()).toBe(1)

    // Cancel the stream (simulates client disconnect)
    await stream.cancel()

    expect(bridge.getSubscriberCount()).toBe(0)
  })
})
