import { describe, it, expect } from "vitest"
import { channelLoginInput, channelLogoutInput, channelConfigInput } from "./channel"

describe("channelLoginInput", () => {
  it("accepts valid channel", () => {
    const result = channelLoginInput.safeParse({ channel: "telegram" })
    expect(result.success).toBe(true)
  })

  it("accepts channel with accountId", () => {
    const result = channelLoginInput.safeParse({
      channel: "whatsapp",
      accountId: "acc-1",
    })
    expect(result.success).toBe(true)
  })

  it("rejects empty channel", () => {
    const result = channelLoginInput.safeParse({ channel: "" })
    expect(result.success).toBe(false)
  })

  it("rejects missing channel", () => {
    const result = channelLoginInput.safeParse({})
    expect(result.success).toBe(false)
  })
})

describe("channelLogoutInput", () => {
  it("accepts valid channel", () => {
    const result = channelLogoutInput.safeParse({ channel: "discord" })
    expect(result.success).toBe(true)
  })

  it("accepts channel with optional accountId", () => {
    const result = channelLogoutInput.safeParse({
      channel: "slack",
      accountId: "acc-2",
    })
    expect(result.success).toBe(true)
  })

  it("rejects empty channel", () => {
    const result = channelLogoutInput.safeParse({ channel: "" })
    expect(result.success).toBe(false)
  })
})

describe("channelConfigInput", () => {
  it("accepts valid config", () => {
    const result = channelConfigInput.safeParse({
      channel: "telegram",
      config: { token: "abc", webhook: true },
    })
    expect(result.success).toBe(true)
  })

  it("accepts config with accountId", () => {
    const result = channelConfigInput.safeParse({
      channel: "whatsapp",
      accountId: "acc-3",
      config: { autoReply: false },
    })
    expect(result.success).toBe(true)
  })

  it("rejects empty channel", () => {
    const result = channelConfigInput.safeParse({
      channel: "",
      config: {},
    })
    expect(result.success).toBe(false)
  })

  it("rejects missing config", () => {
    const result = channelConfigInput.safeParse({ channel: "telegram" })
    expect(result.success).toBe(false)
  })

  it("accepts empty config object", () => {
    const result = channelConfigInput.safeParse({
      channel: "line",
      config: {},
    })
    expect(result.success).toBe(true)
  })
})
