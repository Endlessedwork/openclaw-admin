import { describe, it, expect } from "vitest"
import { createId } from "./id"

describe("createId", () => {
  it("returns a string", () => {
    expect(typeof createId()).toBe("string")
  })

  it("returns unique ids", () => {
    const ids = new Set(Array.from({ length: 100 }, () => createId()))
    expect(ids.size).toBe(100)
  })

  it("returns non-empty string", () => {
    expect(createId().length).toBeGreaterThan(0)
  })
})
