import { describe, it, expect } from "vitest"
import { agentIdInput, sendMessageInput, stopRunInput, updateConfigInput } from "./agent"

describe("agentIdInput", () => {
  it("accepts valid agent id", () => {
    const result = agentIdInput.safeParse({ agentId: "agent-1" })
    expect(result.success).toBe(true)
  })

  it("rejects empty agent id", () => {
    const result = agentIdInput.safeParse({ agentId: "" })
    expect(result.success).toBe(false)
  })

  it("rejects missing agent id", () => {
    const result = agentIdInput.safeParse({})
    expect(result.success).toBe(false)
  })
})

describe("sendMessageInput", () => {
  it("accepts valid message", () => {
    const result = sendMessageInput.safeParse({ message: "Hello" })
    expect(result.success).toBe(true)
  })

  it("accepts message with optional agentId and sessionKey", () => {
    const result = sendMessageInput.safeParse({
      message: "Hello",
      agentId: "agent-1",
      sessionKey: "sess-1",
    })
    expect(result.success).toBe(true)
  })

  it("rejects empty message", () => {
    const result = sendMessageInput.safeParse({ message: "" })
    expect(result.success).toBe(false)
  })

  it("rejects message exceeding 50000 chars", () => {
    const result = sendMessageInput.safeParse({ message: "a".repeat(50001) })
    expect(result.success).toBe(false)
  })

  it("accepts message at max length", () => {
    const result = sendMessageInput.safeParse({ message: "a".repeat(50000) })
    expect(result.success).toBe(true)
  })
})

describe("stopRunInput", () => {
  it("accepts valid run id", () => {
    const result = stopRunInput.safeParse({ runId: "run-123" })
    expect(result.success).toBe(true)
  })

  it("rejects empty run id", () => {
    const result = stopRunInput.safeParse({ runId: "" })
    expect(result.success).toBe(false)
  })
})

describe("updateConfigInput", () => {
  it("accepts valid path and value", () => {
    const result = updateConfigInput.safeParse({
      path: "agents.default.model",
      value: "gpt-4o",
    })
    expect(result.success).toBe(true)
  })

  it("accepts complex value", () => {
    const result = updateConfigInput.safeParse({
      path: "channels.telegram",
      value: { enabled: true, token: "abc" },
    })
    expect(result.success).toBe(true)
  })

  it("rejects empty path", () => {
    const result = updateConfigInput.safeParse({ path: "", value: "x" })
    expect(result.success).toBe(false)
  })

  it("rejects missing path", () => {
    const result = updateConfigInput.safeParse({ value: "x" })
    expect(result.success).toBe(false)
  })
})
