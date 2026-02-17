import { describe, it, expect } from "vitest"
import {
  configPatchInput,
  configApplyInput,
  configGetInput,
  sessionKeyInput,
  sessionListInput,
  memorySearchInput,
  modelConfigInput,
  deviceApproveInput,
  paginationInput,
} from "./config"

describe("configPatchInput", () => {
  it("accepts valid patch object", () => {
    const result = configPatchInput.safeParse({
      patch: { "agents.default.model": "gpt-4o" },
    })
    expect(result.success).toBe(true)
  })

  it("accepts empty patch", () => {
    const result = configPatchInput.safeParse({ patch: {} })
    expect(result.success).toBe(true)
  })

  it("rejects missing patch", () => {
    const result = configPatchInput.safeParse({})
    expect(result.success).toBe(false)
  })
})

describe("configApplyInput", () => {
  it("accepts valid config", () => {
    const result = configApplyInput.safeParse({
      config: { key: "value", nested: { a: 1 } },
    })
    expect(result.success).toBe(true)
  })
})

describe("configGetInput", () => {
  it("accepts with path", () => {
    const result = configGetInput.safeParse({ path: "agents.list" })
    expect(result.success).toBe(true)
  })

  it("accepts without path", () => {
    const result = configGetInput.safeParse({})
    expect(result.success).toBe(true)
  })
})

describe("sessionKeyInput", () => {
  it("accepts valid session key", () => {
    const result = sessionKeyInput.safeParse({ sessionKey: "sess-abc" })
    expect(result.success).toBe(true)
  })

  it("rejects empty session key", () => {
    const result = sessionKeyInput.safeParse({ sessionKey: "" })
    expect(result.success).toBe(false)
  })
})

describe("sessionListInput", () => {
  it("accepts defaults", () => {
    const result = sessionListInput.safeParse({})
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.limit).toBe(50)
      expect(result.data.offset).toBe(0)
    }
  })

  it("accepts custom values", () => {
    const result = sessionListInput.safeParse({
      agentId: "agent-1",
      limit: 10,
      offset: 20,
    })
    expect(result.success).toBe(true)
  })

  it("rejects limit below 1", () => {
    const result = sessionListInput.safeParse({ limit: 0 })
    expect(result.success).toBe(false)
  })

  it("rejects limit above 100", () => {
    const result = sessionListInput.safeParse({ limit: 101 })
    expect(result.success).toBe(false)
  })

  it("rejects negative offset", () => {
    const result = sessionListInput.safeParse({ offset: -1 })
    expect(result.success).toBe(false)
  })

  it("rejects float limit", () => {
    const result = sessionListInput.safeParse({ limit: 10.5 })
    expect(result.success).toBe(false)
  })
})

describe("memorySearchInput", () => {
  it("accepts valid query", () => {
    const result = memorySearchInput.safeParse({ query: "test search" })
    expect(result.success).toBe(true)
  })

  it("applies default limit", () => {
    const result = memorySearchInput.safeParse({ query: "test" })
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.limit).toBe(10)
    }
  })

  it("rejects empty query", () => {
    const result = memorySearchInput.safeParse({ query: "" })
    expect(result.success).toBe(false)
  })

  it("rejects query over 1000 chars", () => {
    const result = memorySearchInput.safeParse({ query: "a".repeat(1001) })
    expect(result.success).toBe(false)
  })

  it("rejects limit over 50", () => {
    const result = memorySearchInput.safeParse({ query: "test", limit: 51 })
    expect(result.success).toBe(false)
  })
})

describe("modelConfigInput", () => {
  it("accepts valid path and value", () => {
    const result = modelConfigInput.safeParse({
      path: "models.primary",
      value: "gpt-4o",
    })
    expect(result.success).toBe(true)
  })

  it("rejects empty path", () => {
    const result = modelConfigInput.safeParse({ path: "", value: "x" })
    expect(result.success).toBe(false)
  })
})

describe("deviceApproveInput", () => {
  it("accepts valid request id", () => {
    const result = deviceApproveInput.safeParse({ requestId: "req-1" })
    expect(result.success).toBe(true)
  })

  it("rejects empty request id", () => {
    const result = deviceApproveInput.safeParse({ requestId: "" })
    expect(result.success).toBe(false)
  })
})

describe("paginationInput", () => {
  it("applies defaults", () => {
    const result = paginationInput.safeParse({})
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.limit).toBe(50)
      expect(result.data.offset).toBe(0)
    }
  })

  it("accepts custom pagination", () => {
    const result = paginationInput.safeParse({ limit: 25, offset: 50 })
    expect(result.success).toBe(true)
  })

  it("rejects limit over 100", () => {
    const result = paginationInput.safeParse({ limit: 200 })
    expect(result.success).toBe(false)
  })
})
