import { describe, it, expect } from "vitest"
import {
  cronScheduleInput,
  createCronInput,
  updateCronInput,
  cronJobIdInput,
  cronToggleInput,
  cronHistoryInput,
} from "./cron"

describe("cronScheduleInput", () => {
  it("accepts cron expression schedule", () => {
    const result = cronScheduleInput.safeParse({
      kind: "cron",
      expression: "*/5 * * * *",
    })
    expect(result.success).toBe(true)
  })

  it("accepts cron with timezone", () => {
    const result = cronScheduleInput.safeParse({
      kind: "cron",
      expression: "0 9 * * *",
      timezone: "Asia/Bangkok",
    })
    expect(result.success).toBe(true)
  })

  it("accepts every interval schedule", () => {
    const result = cronScheduleInput.safeParse({
      kind: "every",
      intervalMs: 60000,
    })
    expect(result.success).toBe(true)
  })

  it("rejects negative interval", () => {
    const result = cronScheduleInput.safeParse({
      kind: "every",
      intervalMs: -1,
    })
    expect(result.success).toBe(false)
  })

  it("rejects zero interval", () => {
    const result = cronScheduleInput.safeParse({
      kind: "every",
      intervalMs: 0,
    })
    expect(result.success).toBe(false)
  })

  it("accepts at timestamp schedule", () => {
    const result = cronScheduleInput.safeParse({
      kind: "at",
      timestamp: "2025-12-31T23:59:59Z",
    })
    expect(result.success).toBe(true)
  })

  it("rejects invalid timestamp for at schedule", () => {
    const result = cronScheduleInput.safeParse({
      kind: "at",
      timestamp: "not-a-date",
    })
    expect(result.success).toBe(false)
  })

  it("rejects unknown schedule kind", () => {
    const result = cronScheduleInput.safeParse({
      kind: "weekly",
      day: "monday",
    })
    expect(result.success).toBe(false)
  })
})

describe("createCronInput", () => {
  it("accepts valid cron job creation", () => {
    const result = createCronInput.safeParse({
      name: "Test Job",
      schedule: { kind: "cron", expression: "*/10 * * * *" },
      message: "Run this task",
    })
    expect(result.success).toBe(true)
  })

  it("applies default delivery", () => {
    const result = createCronInput.safeParse({
      name: "Job",
      schedule: { kind: "every", intervalMs: 5000 },
      message: "test",
    })
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.delivery).toBe("none")
    }
  })

  it("accepts all delivery types", () => {
    for (const delivery of ["announce", "webhook", "none"] as const) {
      const result = createCronInput.safeParse({
        name: "Job",
        schedule: { kind: "every", intervalMs: 1000 },
        message: "msg",
        delivery,
      })
      expect(result.success).toBe(true)
    }
  })

  it("rejects empty name", () => {
    const result = createCronInput.safeParse({
      name: "",
      schedule: { kind: "every", intervalMs: 1000 },
      message: "test",
    })
    expect(result.success).toBe(false)
  })

  it("rejects name over 200 chars", () => {
    const result = createCronInput.safeParse({
      name: "a".repeat(201),
      schedule: { kind: "every", intervalMs: 1000 },
      message: "test",
    })
    expect(result.success).toBe(false)
  })

  it("rejects message over 10000 chars", () => {
    const result = createCronInput.safeParse({
      name: "Job",
      schedule: { kind: "every", intervalMs: 1000 },
      message: "a".repeat(10001),
    })
    expect(result.success).toBe(false)
  })

  it("rejects invalid delivery type", () => {
    const result = createCronInput.safeParse({
      name: "Job",
      schedule: { kind: "every", intervalMs: 1000 },
      message: "test",
      delivery: "email",
    })
    expect(result.success).toBe(false)
  })
})

describe("updateCronInput", () => {
  it("accepts partial update", () => {
    const result = updateCronInput.safeParse({
      jobId: "job-1",
      name: "Updated Name",
    })
    expect(result.success).toBe(true)
  })

  it("accepts full update", () => {
    const result = updateCronInput.safeParse({
      jobId: "job-1",
      name: "Updated",
      schedule: { kind: "cron", expression: "0 * * * *" },
      message: "Updated message",
      delivery: "webhook",
      agentId: "agent-1",
    })
    expect(result.success).toBe(true)
  })

  it("rejects missing jobId", () => {
    const result = updateCronInput.safeParse({ name: "Updated" })
    expect(result.success).toBe(false)
  })

  it("rejects empty jobId", () => {
    const result = updateCronInput.safeParse({ jobId: "" })
    expect(result.success).toBe(false)
  })
})

describe("cronJobIdInput", () => {
  it("accepts valid job id", () => {
    const result = cronJobIdInput.safeParse({ jobId: "job-123" })
    expect(result.success).toBe(true)
  })

  it("rejects empty job id", () => {
    const result = cronJobIdInput.safeParse({ jobId: "" })
    expect(result.success).toBe(false)
  })
})

describe("cronToggleInput", () => {
  it("accepts enable toggle", () => {
    const result = cronToggleInput.safeParse({ jobId: "job-1", enabled: true })
    expect(result.success).toBe(true)
  })

  it("accepts disable toggle", () => {
    const result = cronToggleInput.safeParse({ jobId: "job-1", enabled: false })
    expect(result.success).toBe(true)
  })

  it("rejects missing enabled", () => {
    const result = cronToggleInput.safeParse({ jobId: "job-1" })
    expect(result.success).toBe(false)
  })
})

describe("cronHistoryInput", () => {
  it("accepts with defaults", () => {
    const result = cronHistoryInput.safeParse({ jobId: "job-1" })
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.limit).toBe(20)
    }
  })

  it("accepts custom limit", () => {
    const result = cronHistoryInput.safeParse({ jobId: "job-1", limit: 50 })
    expect(result.success).toBe(true)
  })

  it("rejects limit over 100", () => {
    const result = cronHistoryInput.safeParse({ jobId: "job-1", limit: 101 })
    expect(result.success).toBe(false)
  })
})
