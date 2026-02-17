import { describe, it, expect, vi, beforeEach, afterEach } from "vitest"
import { gatewayHttp } from "./http-client"

describe("gatewayHttp", () => {
  const mockFetch = vi.fn()
  const originalEnv = { ...process.env }

  beforeEach(() => {
    vi.stubGlobal("fetch", mockFetch)
    process.env.GATEWAY_URL = "ws://localhost:18789"
    process.env.GATEWAY_TOKEN = "test-token"
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    process.env = { ...originalEnv }
  })

  describe("chatCompletions", () => {
    it("sends POST to /v1/chat/completions", async () => {
      const responseData = {
        id: "chat-1",
        choices: [{ message: { role: "assistant", content: "Hello" }, finish_reason: "stop" }],
      }
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(responseData),
      })

      const result = await gatewayHttp.chatCompletions({
        messages: [{ role: "user", content: "Hi" }],
      })

      expect(mockFetch).toHaveBeenCalledWith(
        "http://localhost:18789/v1/chat/completions",
        expect.objectContaining({
          method: "POST",
          headers: expect.objectContaining({
            "Content-Type": "application/json",
            Authorization: "Bearer test-token",
          }),
        })
      )
      expect(result.id).toBe("chat-1")
    })

    it("throws on non-ok response", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        text: () => Promise.resolve("Internal Server Error"),
      })

      await expect(
        gatewayHttp.chatCompletions({
          messages: [{ role: "user", content: "Hi" }],
        })
      ).rejects.toThrow("Gateway HTTP error 500: Internal Server Error")
    })
  })

  describe("toolsInvoke", () => {
    it("sends POST to /tools/invoke", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ ok: true, result: "done" }),
      })

      const result = await gatewayHttp.toolsInvoke({
        tool: "my-tool",
        action: "run",
        args: { key: "value" },
      })

      expect(mockFetch).toHaveBeenCalledWith(
        "http://localhost:18789/tools/invoke",
        expect.objectContaining({ method: "POST" })
      )
      expect(result.ok).toBe(true)
    })
  })

  describe("hooksWake", () => {
    it("sends POST to /hooks/wake", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(undefined),
      })

      await gatewayHttp.hooksWake({ message: "Wake up!" })

      expect(mockFetch).toHaveBeenCalledWith(
        "http://localhost:18789/hooks/wake",
        expect.objectContaining({ method: "POST" })
      )
    })
  })

  describe("hooksAgent", () => {
    it("sends POST to /hooks/agent", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ runId: "run-1" }),
      })

      const result = await gatewayHttp.hooksAgent({
        message: "Run agent",
        agentId: "agent-1",
      })

      expect(result.runId).toBe("run-1")
    })
  })

  describe("URL conversion", () => {
    it("converts ws:// to http://", async () => {
      process.env.GATEWAY_URL = "ws://example.com:8080"
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ ok: true }),
      })

      await gatewayHttp.toolsInvoke({ tool: "test" })

      expect(mockFetch).toHaveBeenCalledWith(
        "http://example.com:8080/tools/invoke",
        expect.anything()
      )
    })

    it("converts wss:// to https://", async () => {
      process.env.GATEWAY_URL = "wss://secure.example.com"
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ ok: true }),
      })

      await gatewayHttp.toolsInvoke({ tool: "test" })

      expect(mockFetch).toHaveBeenCalledWith(
        "https://secure.example.com/tools/invoke",
        expect.anything()
      )
    })
  })
})
