import { describe, it, expect } from "vitest"
import { render, screen } from "@testing-library/react"
import { ActivityFeed } from "./activity-feed"
import { buildActivityEvent } from "@/test/factories"

describe("ActivityFeed", () => {
  it("renders activity events", () => {
    const events = [
      buildActivityEvent({ title: "Agent started" }),
      buildActivityEvent({ title: "Config updated", type: "config:updated" }),
    ]
    render(<ActivityFeed events={events} />)
    expect(screen.getByText("Agent started")).toBeInTheDocument()
    expect(screen.getByText("Config updated")).toBeInTheDocument()
  })

  it("renders description when provided", () => {
    const events = [
      buildActivityEvent({
        title: "Error",
        description: "Connection failed",
        type: "agent:error",
      }),
    ]
    render(<ActivityFeed events={events} />)
    expect(screen.getByText("Connection failed")).toBeInTheDocument()
  })

  it("shows empty message when no events", () => {
    render(<ActivityFeed events={[]} />)
    expect(screen.getByText("No recent activity")).toBeInTheDocument()
  })

  it("limits displayed events to maxItems", () => {
    const events = Array.from({ length: 10 }, (_, i) =>
      buildActivityEvent({ title: `Event ${i}` })
    )
    render(<ActivityFeed events={events} maxItems={3} />)
    expect(screen.getByText("Event 0")).toBeInTheDocument()
    expect(screen.getByText("Event 2")).toBeInTheDocument()
    expect(screen.queryByText("Event 3")).not.toBeInTheDocument()
  })

  it("renders all event types without error", () => {
    const types = [
      "agent:run:start",
      "agent:run:end",
      "agent:error",
      "channel:connected",
      "channel:disconnected",
      "cron:executed",
      "config:updated",
      "system:restart",
    ] as const

    const events = types.map((type) =>
      buildActivityEvent({ type, title: `${type} event` })
    )
    render(<ActivityFeed events={events} />)

    for (const type of types) {
      expect(screen.getByText(`${type} event`)).toBeInTheDocument()
    }
  })

  it("applies custom className", () => {
    const { container } = render(
      <ActivityFeed events={[]} className="my-feed" />
    )
    expect(container.firstChild).toHaveClass("my-feed")
  })
})
