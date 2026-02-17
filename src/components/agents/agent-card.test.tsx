import { describe, it, expect, vi } from "vitest"
import { render, screen, fireEvent } from "@testing-library/react"
import { AgentCard } from "./agent-card"
import { buildAgent } from "@/test/factories"

describe("AgentCard", () => {
  it("renders agent name from identity", () => {
    const agent = buildAgent({
      identity: { name: "My Agent", emoji: "🤖" },
    })
    render(<AgentCard agent={agent} />)
    expect(screen.getByText("My Agent")).toBeInTheDocument()
  })

  it("renders agent id when no identity name", () => {
    const agent = buildAgent({ id: "agent-xyz" })
    render(<AgentCard agent={agent} />)
    // Agent id appears both as display name and as mono id
    const elements = screen.getAllByText("agent-xyz")
    expect(elements.length).toBeGreaterThanOrEqual(1)
  })

  it("renders agent id in mono font", () => {
    const agent = buildAgent({ id: "agent-123" })
    render(<AgentCard agent={agent} />)
    const elements = screen.getAllByText("agent-123")
    const monoElement = elements.find((el) => el.className.includes("font-mono"))
    expect(monoElement).toBeTruthy()
  })

  it("renders model name (last segment)", () => {
    const agent = buildAgent({ model: "openai/gpt-4o" })
    render(<AgentCard agent={agent} />)
    expect(screen.getByText("gpt-4o")).toBeInTheDocument()
  })

  it("renders active sessions count", () => {
    const agent = buildAgent({ activeSessions: 3 })
    render(<AgentCard agent={agent} />)
    expect(screen.getByText("3 active")).toBeInTheDocument()
  })

  it("renders status badge", () => {
    const agent = buildAgent({ status: "running" })
    render(<AgentCard agent={agent} />)
    expect(screen.getByText("running")).toBeInTheDocument()
  })

  it("shows stop button when agent is running", () => {
    const agent = buildAgent({ status: "running" })
    render(<AgentCard agent={agent} />)
    expect(screen.getByLabelText("Stop agent")).toBeInTheDocument()
  })

  it("shows start button when agent is idle", () => {
    const agent = buildAgent({ status: "idle" })
    render(<AgentCard agent={agent} />)
    expect(screen.getByLabelText("Start agent")).toBeInTheDocument()
  })

  it("calls onSelect with agent id when clicked", () => {
    const agent = buildAgent({ id: "agent-click-test" })
    const onSelect = vi.fn()
    const { container } = render(<AgentCard agent={agent} onSelect={onSelect} />)

    const card = container.firstChild as HTMLElement
    fireEvent.click(card)
    expect(onSelect).toHaveBeenCalledWith("agent-click-test")
  })

  it("applies selected styling", () => {
    const agent = buildAgent()
    const { container } = render(<AgentCard agent={agent} selected />)
    const card = container.firstChild as HTMLElement
    expect(card.className).toContain("border-primary")
  })

  it("renders emoji from identity", () => {
    const agent = buildAgent({
      identity: { name: "Bot", emoji: "🎯" },
    })
    render(<AgentCard agent={agent} />)
    expect(screen.getByText("🎯")).toBeInTheDocument()
  })

  it("renders action buttons", () => {
    const agent = buildAgent()
    render(<AgentCard agent={agent} />)
    expect(screen.getByLabelText("Chat with agent")).toBeInTheDocument()
    expect(screen.getByLabelText("Restart agent")).toBeInTheDocument()
    expect(screen.getByLabelText("More options")).toBeInTheDocument()
  })
})
