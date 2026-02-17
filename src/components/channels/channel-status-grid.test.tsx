import { describe, it, expect } from "vitest"
import { render, screen } from "@testing-library/react"
import { ChannelStatusGrid } from "./channel-status-grid"
import { buildChannel } from "@/test/factories"

describe("ChannelStatusGrid", () => {
  it("renders channel display names", () => {
    const channels = [
      buildChannel({ displayName: "My Telegram", channel: "telegram" }),
      buildChannel({ displayName: "Work Slack", channel: "slack" }),
    ]
    render(<ChannelStatusGrid channels={channels} />)
    expect(screen.getByText("My Telegram")).toBeInTheDocument()
    expect(screen.getByText("Work Slack")).toBeInTheDocument()
  })

  it("shows Online badge for connected channels", () => {
    const channels = [buildChannel({ connected: true, displayName: "Channel" })]
    render(<ChannelStatusGrid channels={channels} />)
    expect(screen.getByText("Online")).toBeInTheDocument()
  })

  it("shows Offline badge for disconnected channels", () => {
    const channels = [buildChannel({ connected: false, displayName: "Channel" })]
    render(<ChannelStatusGrid channels={channels} />)
    expect(screen.getByText("Offline")).toBeInTheDocument()
  })

  it("renders error message when present", () => {
    const channels = [
      buildChannel({
        connected: false,
        error: "Authentication failed",
        displayName: "Broken Channel",
      }),
    ]
    render(<ChannelStatusGrid channels={channels} />)
    expect(screen.getByText("Authentication failed")).toBeInTheDocument()
  })

  it("renders compact mode", () => {
    const channels = [
      buildChannel({ displayName: "Compact Channel", channel: "telegram" }),
    ]
    const { container } = render(<ChannelStatusGrid channels={channels} compact />)
    // Compact mode uses flex-wrap layout
    expect(container.querySelector("[class*='flex-wrap']")).toBeInTheDocument()
  })

  it("renders grid mode by default", () => {
    const channels = [
      buildChannel({ displayName: "Grid Channel", channel: "discord" }),
    ]
    const { container } = render(<ChannelStatusGrid channels={channels} />)
    expect(container.querySelector("[class*='grid']")).toBeInTheDocument()
  })

  it("renders empty without errors", () => {
    const { container } = render(<ChannelStatusGrid channels={[]} />)
    expect(container).toBeInTheDocument()
  })
})
