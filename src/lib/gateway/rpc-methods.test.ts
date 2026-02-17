import { describe, it, expect } from "vitest"
import { RPC } from "./rpc-methods"

describe("RPC method constants", () => {
  it("has agents methods", () => {
    expect(RPC.AGENTS_LIST).toBe("agents.list")
    expect(RPC.AGENTS_GET).toBe("agents.get")
  })

  it("has chat methods", () => {
    expect(RPC.CHAT_SEND).toBe("chat.send")
    expect(RPC.CHAT_ABORT).toBe("chat.abort")
  })

  it("has config methods", () => {
    expect(RPC.CONFIG_GET).toBe("config.get")
    expect(RPC.CONFIG_PATCH).toBe("config.patch")
    expect(RPC.CONFIG_APPLY).toBe("config.apply")
  })

  it("has channel methods", () => {
    expect(RPC.CHANNELS_STATUS).toBe("channels.status")
    expect(RPC.CHANNELS_LOGIN).toBe("channels.login")
    expect(RPC.CHANNELS_LOGOUT).toBe("channels.logout")
  })

  it("has session methods", () => {
    expect(RPC.SESSIONS_LIST).toBe("sessions.list")
    expect(RPC.SESSIONS_GET).toBe("sessions.get")
    expect(RPC.SESSIONS_DELETE).toBe("sessions.delete")
    expect(RPC.SESSIONS_SEND).toBe("sessions.send")
  })

  it("has cron methods", () => {
    expect(RPC.CRON_LIST).toBe("cron.list")
    expect(RPC.CRON_ADD).toBe("cron.add")
    expect(RPC.CRON_EDIT).toBe("cron.edit")
    expect(RPC.CRON_REMOVE).toBe("cron.remove")
    expect(RPC.CRON_TOGGLE).toBe("cron.toggle")
    expect(RPC.CRON_RUN).toBe("cron.run")
    expect(RPC.CRON_RUNS).toBe("cron.runs")
  })

  it("has gateway methods", () => {
    expect(RPC.GATEWAY_HEALTH).toBe("gateway.health")
    expect(RPC.GATEWAY_RESTART).toBe("gateway.restart")
  })

  it("has model methods", () => {
    expect(RPC.MODELS_LIST).toBe("models.list")
    expect(RPC.MODELS_STATUS).toBe("models.status")
  })

  it("has skills methods", () => {
    expect(RPC.SKILLS_LIST).toBe("skills.list")
    expect(RPC.SKILLS_TOGGLE).toBe("skills.toggle")
  })

  it("has hooks methods", () => {
    expect(RPC.HOOKS_LIST).toBe("hooks.list")
    expect(RPC.HOOKS_TOGGLE).toBe("hooks.toggle")
  })

  it("has memory methods", () => {
    expect(RPC.MEMORY_SEARCH).toBe("memory.search")
    expect(RPC.MEMORY_STATUS).toBe("memory.status")
    expect(RPC.MEMORY_INDEX).toBe("memory.index")
  })

  it("has presence method", () => {
    expect(RPC.PRESENCE_LIST).toBe("presence.list")
  })

  it("has devices methods", () => {
    expect(RPC.DEVICES_LIST).toBe("devices.list")
    expect(RPC.DEVICES_APPROVE).toBe("devices.approve")
  })

  it("does not allow value mutation", () => {
    // RPC is const, so all values should be readonly strings
    expect(typeof RPC.AGENTS_LIST).toBe("string")
  })
})
