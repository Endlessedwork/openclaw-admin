import { describe, it, expect } from "vitest"
import { render, screen } from "@testing-library/react"
import { StatCard } from "./stat-card"
import { Activity } from "lucide-react"

describe("StatCard", () => {
  it("renders title and value", () => {
    render(<StatCard title="Active Agents" value={5} />)
    expect(screen.getByText("Active Agents")).toBeInTheDocument()
    expect(screen.getByText("5")).toBeInTheDocument()
  })

  it("renders string value", () => {
    render(<StatCard title="Status" value="Healthy" />)
    expect(screen.getByText("Healthy")).toBeInTheDocument()
  })

  it("renders description when provided", () => {
    render(
      <StatCard title="CPU" value="15%" description="Average over 5 minutes" />
    )
    expect(screen.getByText("Average over 5 minutes")).toBeInTheDocument()
  })

  it("renders positive trend", () => {
    render(
      <StatCard
        title="Sessions"
        value={10}
        trend={{ value: 12, positive: true }}
      />
    )
    expect(screen.getByText("+12%")).toBeInTheDocument()
  })

  it("renders negative trend", () => {
    render(
      <StatCard
        title="Errors"
        value={3}
        trend={{ value: 5, positive: false }}
      />
    )
    expect(screen.getByText("5%")).toBeInTheDocument()
  })

  it("does not render description when not provided", () => {
    render(<StatCard title="Test" value={0} />)
    const descriptions = screen.queryAllByText(/Average|over|minutes/)
    expect(descriptions).toHaveLength(0)
  })
})
