import { describe, it, expect } from "vitest"
import { render, screen } from "@testing-library/react"
import { AgentStatusGrid } from "./agent-status-grid"
import { buildAgent } from "@/test/factories"

// Mock next/link
vi.mock("next/link", () => ({
  default: ({ children, href, ...props }: { children: React.ReactNode; href: string }) => (
    <a href={href} {...props}>{children}</a>
  ),
}))

describe("AgentStatusGrid", () => {
  it("renders agent cards", () => {
    const agents = [
      buildAgent({ id: "a1", identity: { name: "Bot Alpha" } }),
      buildAgent({ id: "a2", identity: { name: "Bot Beta" } }),
    ]
    render(<AgentStatusGrid agents={agents} />)
    expect(screen.getByText("Bot Alpha")).toBeInTheDocument()
    expect(screen.getByText("Bot Beta")).toBeInTheDocument()
  })

  it("renders agent id as link", () => {
    const agents = [buildAgent({ id: "a1", identity: { name: "TestBot" } })]
    render(<AgentStatusGrid agents={agents} />)
    const link = screen.getByRole("link")
    expect(link).toHaveAttribute("href", "/agents?id=a1")
  })

  it("shows agent status badges", () => {
    const agents = [
      buildAgent({ id: "a1", status: "running", identity: { name: "Runner" } }),
      buildAgent({ id: "a2", status: "error", identity: { name: "Broken" } }),
      buildAgent({ id: "a3", status: "idle", identity: { name: "Idler" } }),
      buildAgent({ id: "a4", status: "offline", identity: { name: "Gone" } }),
    ]
    render(<AgentStatusGrid agents={agents} />)
    expect(screen.getByText("Running")).toBeInTheDocument()
    expect(screen.getByText("Error")).toBeInTheDocument()
    expect(screen.getByText("Idle")).toBeInTheDocument()
    expect(screen.getByText("Offline")).toBeInTheDocument()
  })

  it("displays model info", () => {
    const agents = [buildAgent({ model: "openai/gpt-4o" })]
    render(<AgentStatusGrid agents={agents} />)
    expect(screen.getByText("gpt-4o")).toBeInTheDocument()
  })

  it("displays active sessions count", () => {
    const agents = [buildAgent({ activeSessions: 7 })]
    render(<AgentStatusGrid agents={agents} />)
    expect(screen.getByText("7")).toBeInTheDocument()
  })

  it("shows Default badge for default agent", () => {
    const agents = [buildAgent({ isDefault: true })]
    render(<AgentStatusGrid agents={agents} />)
    expect(screen.getByText("Default")).toBeInTheDocument()
  })

  it("renders emoji when present", () => {
    const agents = [buildAgent({ identity: { name: "Bot", emoji: "🤖" } })]
    render(<AgentStatusGrid agents={agents} />)
    expect(screen.getByText("🤖")).toBeInTheDocument()
  })

  it("renders empty grid without errors", () => {
    const { container } = render(<AgentStatusGrid agents={[]} />)
    expect(container).toBeInTheDocument()
  })
})
