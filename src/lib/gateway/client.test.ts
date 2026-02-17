import { describe, it, expect, vi, beforeEach, afterEach } from "vitest"

// Store references to created WebSocket instances
let lastWsInstance: MockWebSocket | null = null

class MockWebSocket {
  static OPEN = 1
  static CLOSED = 3

  readyState = 0
  url: string
  handlers = new Map<string, ((...args: unknown[]) => void)[]>()

  constructor(url: string) {
    this.url = url
    lastWsInstance = this
  }

  on(event: string, handler: (...args: unknown[]) => void) {
    const handlers = this.handlers.get(event) ?? []
    handlers.push(handler)
    this.handlers.set(event, handlers)
  }

  send = vi.fn()
  close = vi.fn()

  simulateOpen() {
    this.readyState = 1
    for (const handler of this.handlers.get("open") ?? []) {
      handler()
    }
  }

  simulateMessage(data: unknown) {
    for (const handler of this.handlers.get("message") ?? []) {
      handler(JSON.stringify(data))
    }
  }

  simulateClose() {
    this.readyState = 3
    for (const handler of this.handlers.get("close") ?? []) {
      handler()
    }
  }

  simulateError(err: Error) {
    for (const handler of this.handlers.get("error") ?? []) {
      handler(err)
    }
  }
}

vi.mock("ws", () => ({
  default: MockWebSocket,
  __esModule: true,
}))

let idCounter = 0
vi.mock("@/lib/utils/id", () => ({
  createId: vi.fn(() => `test-id-${++idCounter}`),
}))

describe("GatewayClient", () => {
  const originalEnv = { ...process.env }

  beforeEach(() => {
    vi.resetModules()
    idCounter = 0
    lastWsInstance = null
    process.env.GATEWAY_URL = "ws://localhost:18789"
    process.env.GATEWAY_TOKEN = "test-token"
  })

  afterEach(() => {
    process.env = { ...originalEnv }
    vi.restoreAllMocks()
  })

  it("exports getGatewayClient function", async () => {
    const { getGatewayClient } = await import("./client")
    expect(getGatewayClient).toBeDefined()
  })

  it("creates a singleton client", async () => {
    const { getGatewayClient } = await import("./client")
    const client1 = getGatewayClient()
    const client2 = getGatewayClient()
    expect(client1).toBe(client2)
  })

  it("resetGatewayClient clears singleton", async () => {
    const { getGatewayClient, resetGatewayClient } = await import("./client")
    const client1 = getGatewayClient()
    resetGatewayClient()
    const client2 = getGatewayClient()
    expect(client1).not.toBe(client2)
  })

  it("client starts as disconnected", async () => {
    const { getGatewayClient } = await import("./client")
    const client = getGatewayClient()
    expect(client.isConnected()).toBe(false)
    expect(client.getStatus()).toBe("disconnected")
  })

  it("call throws when not connected", async () => {
    const { getGatewayClient } = await import("./client")
    const client = getGatewayClient()
    await expect(client.call("agents.list")).rejects.toThrow("Gateway not connected")
  })

  it("on returns unsubscribe function", async () => {
    const { getGatewayClient } = await import("./client")
    const client = getGatewayClient()
    const handler = vi.fn()
    const unsub = client.on("test", handler)
    expect(typeof unsub).toBe("function")
    unsub()
  })

  it("disconnect sets status to disconnected", async () => {
    const { getGatewayClient } = await import("./client")
    const client = getGatewayClient()
    client.disconnect()
    expect(client.getStatus()).toBe("disconnected")
  })

  it("connect resolves on WebSocket open", async () => {
    const { getGatewayClient } = await import("./client")
    const client = getGatewayClient()

    const connectPromise = client.connect()

    // Simulate the WebSocket opening
    lastWsInstance!.simulateOpen()

    await connectPromise

    expect(client.isConnected()).toBe(true)
    expect(client.getStatus()).toBe("connected")
    // Should send connect frame
    expect(lastWsInstance!.send).toHaveBeenCalledWith(
      expect.stringContaining('"type":"connect"')
    )

    client.disconnect()
  })

  it("connect skips if already connected", async () => {
    const { getGatewayClient } = await import("./client")
    const client = getGatewayClient()

    const p1 = client.connect()
    lastWsInstance!.simulateOpen()
    await p1

    // Second connect should return immediately
    await client.connect()
    expect(client.isConnected()).toBe(true)

    client.disconnect()
  })

  it("connect rejects on error", async () => {
    const { getGatewayClient } = await import("./client")
    const client = getGatewayClient()

    const connectPromise = client.connect()
    lastWsInstance!.simulateError(new Error("Connection refused"))

    await expect(connectPromise).rejects.toThrow("Connection refused")
    expect(client.getStatus()).toBe("error")
  })

  it("call sends RPC request and resolves on response", async () => {
    const { getGatewayClient } = await import("./client")
    const client = getGatewayClient()

    const p = client.connect()
    lastWsInstance!.simulateOpen()
    await p

    const callPromise = client.call("agents.list")

    // Get the sent request to extract the id
    const sentData = JSON.parse(lastWsInstance!.send.mock.calls[1][0])
    expect(sentData.type).toBe("req")
    expect(sentData.method).toBe("agents.list")

    // Simulate response
    lastWsInstance!.simulateMessage({
      type: "res",
      id: sentData.id,
      ok: true,
      payload: [{ id: "a1" }],
    })

    const result = await callPromise
    expect(result).toEqual([{ id: "a1" }])

    client.disconnect()
  })

  it("call sends params when provided", async () => {
    const { getGatewayClient } = await import("./client")
    const client = getGatewayClient()

    const p = client.connect()
    lastWsInstance!.simulateOpen()
    await p

    const callPromise = client.call("agents.get", { agentId: "a1" })

    const sentData = JSON.parse(lastWsInstance!.send.mock.calls[1][0])
    expect(sentData.params).toEqual({ agentId: "a1" })

    lastWsInstance!.simulateMessage({
      type: "res",
      id: sentData.id,
      ok: true,
      payload: { id: "a1" },
    })

    await callPromise
    client.disconnect()
  })

  it("call rejects on RPC error response", async () => {
    const { getGatewayClient } = await import("./client")
    const client = getGatewayClient()

    const p = client.connect()
    lastWsInstance!.simulateOpen()
    await p

    const callPromise = client.call("agents.get", { agentId: "invalid" })

    const sentData = JSON.parse(lastWsInstance!.send.mock.calls[1][0])

    lastWsInstance!.simulateMessage({
      type: "res",
      id: sentData.id,
      ok: false,
      error: "Agent not found",
    })

    await expect(callPromise).rejects.toThrow("Agent not found")

    client.disconnect()
  })

  it("call rejects with default error when no error message", async () => {
    const { getGatewayClient } = await import("./client")
    const client = getGatewayClient()

    const p = client.connect()
    lastWsInstance!.simulateOpen()
    await p

    const callPromise = client.call("test.method")
    const sentData = JSON.parse(lastWsInstance!.send.mock.calls[1][0])

    lastWsInstance!.simulateMessage({
      type: "res",
      id: sentData.id,
      ok: false,
    })

    await expect(callPromise).rejects.toThrow("RPC call failed")

    client.disconnect()
  })

  it("handles event messages and dispatches to exact listeners", async () => {
    const { getGatewayClient } = await import("./client")
    const client = getGatewayClient()

    const p = client.connect()
    lastWsInstance!.simulateOpen()
    await p

    const handler = vi.fn()
    client.on("agent:status", handler)

    lastWsInstance!.simulateMessage({
      type: "event",
      event: "agent:status",
      payload: { agentId: "a1", status: "running" },
    })

    expect(handler).toHaveBeenCalledWith({ agentId: "a1", status: "running" })

    client.disconnect()
  })

  it("handles wildcard event listeners", async () => {
    const { getGatewayClient } = await import("./client")
    const client = getGatewayClient()

    const p = client.connect()
    lastWsInstance!.simulateOpen()
    await p

    const handler = vi.fn()
    client.on("agent:*", handler)

    lastWsInstance!.simulateMessage({
      type: "event",
      event: "agent:lifecycle",
      payload: { id: "a1" },
    })

    expect(handler).toHaveBeenCalledWith({ id: "a1" })

    client.disconnect()
  })

  it("handles catch-all * listener", async () => {
    const { getGatewayClient } = await import("./client")
    const client = getGatewayClient()

    const p = client.connect()
    lastWsInstance!.simulateOpen()
    await p

    const handler = vi.fn()
    client.on("*", handler)

    lastWsInstance!.simulateMessage({
      type: "event",
      event: "some:event",
      payload: { data: "test" },
    })

    expect(handler).toHaveBeenCalledWith({
      event: "some:event",
      payload: { data: "test" },
    })

    client.disconnect()
  })

  it("swallows handler errors without breaking event loop", async () => {
    const { getGatewayClient } = await import("./client")
    const client = getGatewayClient()

    const p = client.connect()
    lastWsInstance!.simulateOpen()
    await p

    const throwingHandler = vi.fn(() => { throw new Error("Handler error") })
    const normalHandler = vi.fn()

    client.on("test:event", throwingHandler)
    client.on("test:event", normalHandler)

    lastWsInstance!.simulateMessage({
      type: "event",
      event: "test:event",
      payload: {},
    })

    expect(throwingHandler).toHaveBeenCalled()
    expect(normalHandler).toHaveBeenCalled()

    client.disconnect()
  })

  it("swallows errors in wildcard handlers", async () => {
    const { getGatewayClient } = await import("./client")
    const client = getGatewayClient()

    const p = client.connect()
    lastWsInstance!.simulateOpen()
    await p

    const throwingHandler = vi.fn(() => { throw new Error("Wildcard error") })
    client.on("test:*", throwingHandler)

    lastWsInstance!.simulateMessage({
      type: "event",
      event: "test:something",
      payload: {},
    })

    expect(throwingHandler).toHaveBeenCalled()

    client.disconnect()
  })

  it("swallows errors in catch-all handlers", async () => {
    const { getGatewayClient } = await import("./client")
    const client = getGatewayClient()

    const p = client.connect()
    lastWsInstance!.simulateOpen()
    await p

    const throwingHandler = vi.fn(() => { throw new Error("Catch-all error") })
    client.on("*", throwingHandler)

    lastWsInstance!.simulateMessage({
      type: "event",
      event: "any:event",
      payload: {},
    })

    expect(throwingHandler).toHaveBeenCalled()

    client.disconnect()
  })

  it("ignores malformed JSON messages", async () => {
    const { getGatewayClient } = await import("./client")
    const client = getGatewayClient()

    const p = client.connect()
    lastWsInstance!.simulateOpen()
    await p

    // Send raw invalid JSON directly
    for (const handler of lastWsInstance!.handlers.get("message") ?? []) {
      handler("not valid json {{{")
    }

    // Should not throw
    expect(client.isConnected()).toBe(true)

    client.disconnect()
  })

  it("ignores responses for unknown request ids", async () => {
    const { getGatewayClient } = await import("./client")
    const client = getGatewayClient()

    const p = client.connect()
    lastWsInstance!.simulateOpen()
    await p

    // Simulate response with unknown id
    lastWsInstance!.simulateMessage({
      type: "res",
      id: "unknown-id",
      ok: true,
      payload: {},
    })

    // Should not throw
    expect(client.isConnected()).toBe(true)

    client.disconnect()
  })

  it("unsubscribe removes the listener", async () => {
    const { getGatewayClient } = await import("./client")
    const client = getGatewayClient()

    const p = client.connect()
    lastWsInstance!.simulateOpen()
    await p

    const handler = vi.fn()
    const unsub = client.on("test:event", handler)

    unsub()

    lastWsInstance!.simulateMessage({
      type: "event",
      event: "test:event",
      payload: {},
    })

    expect(handler).not.toHaveBeenCalled()

    client.disconnect()
  })

  it("disconnect rejects pending RPCs", async () => {
    const { getGatewayClient } = await import("./client")
    const client = getGatewayClient()

    const p = client.connect()
    lastWsInstance!.simulateOpen()
    await p

    const callPromise = client.call("agents.list")
    client.disconnect()

    await expect(callPromise).rejects.toThrow("Client disconnecting")
  })

  it("disconnect clears reconnect timer", async () => {
    const { getGatewayClient } = await import("./client")
    const client = getGatewayClient()

    const p = client.connect()
    lastWsInstance!.simulateOpen()
    await p

    // Simulate close (which triggers scheduleReconnect)
    lastWsInstance!.simulateClose()

    // Now disconnect - should clear reconnect timer
    client.disconnect()
    expect(client.getStatus()).toBe("disconnected")
  })

  it("close event rejects pending RPCs", async () => {
    const { getGatewayClient } = await import("./client")
    const client = getGatewayClient()

    const p = client.connect()
    lastWsInstance!.simulateOpen()
    await p

    const callPromise = client.call("agents.list")

    // Simulate WebSocket close
    lastWsInstance!.simulateClose()

    await expect(callPromise).rejects.toThrow("Connection closed")

    client.disconnect()
  })

  it("uses default GATEWAY_URL when env not set", async () => {
    delete process.env.GATEWAY_URL
    delete process.env.GATEWAY_TOKEN

    const { getGatewayClient } = await import("./client")
    const client = getGatewayClient()
    expect(client).toBeDefined()
    expect(client.getStatus()).toBe("disconnected")
  })
})
