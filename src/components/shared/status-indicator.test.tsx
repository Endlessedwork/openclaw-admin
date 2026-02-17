import { describe, it, expect } from "vitest"
import { render, screen } from "@testing-library/react"
import { StatusIndicator } from "./status-indicator"

describe("StatusIndicator", () => {
  it("renders without label", () => {
    const { container } = render(<StatusIndicator status="success" />)
    const dot = container.querySelector("[aria-hidden='true']")
    expect(dot).toBeInTheDocument()
  })

  it("renders with label", () => {
    render(<StatusIndicator status="success" label="Online" />)
    expect(screen.getByText("Online")).toBeInTheDocument()
  })

  it("applies success color class", () => {
    const { container } = render(<StatusIndicator status="success" />)
    const dot = container.querySelector("[aria-hidden='true']")
    expect(dot?.className).toContain("bg-success")
  })

  it("applies error color class", () => {
    const { container } = render(<StatusIndicator status="error" />)
    const dot = container.querySelector("[aria-hidden='true']")
    expect(dot?.className).toContain("bg-error")
  })

  it("applies warning color class", () => {
    const { container } = render(<StatusIndicator status="warning" />)
    const dot = container.querySelector("[aria-hidden='true']")
    expect(dot?.className).toContain("bg-warning")
  })

  it("applies info color class", () => {
    const { container } = render(<StatusIndicator status="info" />)
    const dot = container.querySelector("[aria-hidden='true']")
    expect(dot?.className).toContain("bg-info")
  })

  it("applies default color class", () => {
    const { container } = render(<StatusIndicator status="default" />)
    const dot = container.querySelector("[aria-hidden='true']")
    expect(dot?.className).toContain("bg-text-dim")
  })

  it("applies pulse animation when pulse is true", () => {
    const { container } = render(<StatusIndicator status="success" pulse />)
    const dot = container.querySelector("[aria-hidden='true']")
    expect(dot?.className).toContain("animate-pulse-dot")
  })

  it("does not apply pulse by default", () => {
    const { container } = render(<StatusIndicator status="success" />)
    const dot = container.querySelector("[aria-hidden='true']")
    expect(dot?.className).not.toContain("animate-pulse-dot")
  })

  it("applies sm size", () => {
    const { container } = render(<StatusIndicator status="success" size="sm" />)
    const dot = container.querySelector("[aria-hidden='true']")
    expect(dot?.className).toContain("h-1.5")
    expect(dot?.className).toContain("w-1.5")
  })

  it("applies md size by default", () => {
    const { container } = render(<StatusIndicator status="success" />)
    const dot = container.querySelector("[aria-hidden='true']")
    expect(dot?.className).toContain("h-2")
    expect(dot?.className).toContain("w-2")
  })

  it("applies lg size", () => {
    const { container } = render(<StatusIndicator status="success" size="lg" />)
    const dot = container.querySelector("[aria-hidden='true']")
    expect(dot?.className).toContain("h-2.5")
    expect(dot?.className).toContain("w-2.5")
  })

  it("applies custom className", () => {
    const { container } = render(
      <StatusIndicator status="success" className="my-custom-class" />
    )
    const wrapper = container.firstChild as HTMLElement
    expect(wrapper.className).toContain("my-custom-class")
  })
})
