import { describe, it, expect } from "vitest"
import { render, screen } from "@testing-library/react"
import { ChannelIcon, getChannelLabel } from "./channel-icon"

describe("ChannelIcon", () => {
  it("renders icon for telegram", () => {
    const { container } = render(<ChannelIcon channel="telegram" />)
    expect(container.querySelector("svg")).toBeInTheDocument()
  })

  it("renders label when showLabel is true", () => {
    render(<ChannelIcon channel="whatsapp" showLabel />)
    expect(screen.getByText("WhatsApp")).toBeInTheDocument()
  })

  it("does not render label by default", () => {
    render(<ChannelIcon channel="telegram" />)
    expect(screen.queryByText("Telegram")).not.toBeInTheDocument()
  })

  it("renders all channel types", () => {
    const channels = [
      "whatsapp", "telegram", "discord", "slack", "signal", "line",
      "msteams", "googlechat", "imessage", "irc", "mattermost", "matrix",
      "feishu", "zalo", "nostr", "webchat", "email", "sms",
      "twitter", "instagram", "messenger", "viber", "wechat",
    ] as const

    for (const channel of channels) {
      const { container, unmount } = render(<ChannelIcon channel={channel} />)
      expect(container.querySelector("svg")).toBeInTheDocument()
      unmount()
    }
  })

  it("applies sm size", () => {
    const { container } = render(<ChannelIcon channel="discord" size="sm" />)
    const svg = container.querySelector("svg")
    expect(svg?.className).toContain("h-3.5")
  })

  it("applies lg size", () => {
    const { container } = render(<ChannelIcon channel="discord" size="lg" />)
    const svg = container.querySelector("svg")
    expect(svg?.className).toContain("h-5")
  })

  it("applies custom className", () => {
    const { container } = render(
      <ChannelIcon channel="telegram" className="custom" />
    )
    expect(container.firstChild).toHaveClass("custom")
  })
})

describe("getChannelLabel", () => {
  it("returns label for known channels", () => {
    expect(getChannelLabel("telegram")).toBe("Telegram")
    expect(getChannelLabel("whatsapp")).toBe("WhatsApp")
    expect(getChannelLabel("discord")).toBe("Discord")
  })

  it("returns all channel labels", () => {
    const labels = [
      ["whatsapp", "WhatsApp"],
      ["telegram", "Telegram"],
      ["discord", "Discord"],
      ["slack", "Slack"],
      ["line", "LINE"],
      ["email", "Email"],
      ["sms", "SMS"],
    ] as const

    for (const [channel, expected] of labels) {
      expect(getChannelLabel(channel)).toBe(expected)
    }
  })
})
