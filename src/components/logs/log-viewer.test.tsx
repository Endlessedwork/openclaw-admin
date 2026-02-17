import { describe, it, expect } from "vitest"
import { render, screen } from "@testing-library/react"
import { LogViewer } from "./log-viewer"
import { buildLogEntry } from "@/test/factories"

describe("LogViewer", () => {
  it("renders log entries", () => {
    const logs = [
      buildLogEntry({ message: "Server started" }),
      buildLogEntry({ message: "Request received" }),
    ]
    render(<LogViewer logs={logs} />)
    expect(screen.getByText("Server started")).toBeInTheDocument()
    expect(screen.getByText("Request received")).toBeInTheDocument()
  })

  it("renders log levels as badges", () => {
    const logs = [
      buildLogEntry({ level: "info", message: "info msg" }),
      buildLogEntry({ level: "error", message: "error msg" }),
    ]
    render(<LogViewer logs={logs} />)
    expect(screen.getByText("info")).toBeInTheDocument()
    expect(screen.getByText("error")).toBeInTheDocument()
  })

  it("renders source when provided", () => {
    const logs = [buildLogEntry({ source: "gateway", message: "msg" })]
    render(<LogViewer logs={logs} />)
    expect(screen.getByText("[gateway]")).toBeInTheDocument()
  })

  it("does not render source when not provided", () => {
    const logs = [buildLogEntry({ message: "no source" })]
    render(<LogViewer logs={logs} />)
    expect(screen.queryByText(/\[/)).not.toBeInTheDocument()
  })

  it("renders all log levels", () => {
    const levels = ["debug", "info", "warn", "error", "fatal"] as const
    const logs = levels.map((level) =>
      buildLogEntry({ level, message: `${level} message` })
    )
    render(<LogViewer logs={logs} />)

    for (const level of levels) {
      expect(screen.getByText(`${level} message`)).toBeInTheDocument()
    }
  })

  it("renders empty list without errors", () => {
    const { container } = render(<LogViewer logs={[]} />)
    expect(container.firstChild).toBeInTheDocument()
  })

  it("applies custom className", () => {
    const { container } = render(
      <LogViewer logs={[]} className="custom-log-viewer" />
    )
    expect(container.firstChild).toHaveClass("custom-log-viewer")
  })

  it("renders timestamps", () => {
    const logs = [
      buildLogEntry({
        timestamp: "2025-01-15T10:30:45Z",
        message: "timed msg",
      }),
    ]
    const { container } = render(<LogViewer logs={logs} />)
    // Should show HH:mm:ss format via <time> element
    const timeElements = container.querySelectorAll("time")
    expect(timeElements.length).toBeGreaterThan(0)
  })
})
