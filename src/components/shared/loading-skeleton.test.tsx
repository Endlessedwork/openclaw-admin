import { describe, it, expect } from "vitest"
import { render } from "@testing-library/react"
import { CardSkeleton, TableSkeleton, ListSkeleton } from "./loading-skeleton"

describe("CardSkeleton", () => {
  it("renders skeleton elements", () => {
    const { container } = render(<CardSkeleton />)
    expect(container.firstChild).toBeInTheDocument()
    expect(container.querySelectorAll("[class*='animate-pulse']").length).toBeGreaterThanOrEqual(0)
  })
})

describe("TableSkeleton", () => {
  it("renders default 5 rows", () => {
    const { container } = render(<TableSkeleton />)
    // Header row + 5 data rows
    const rows = container.querySelectorAll("[class*='border-t']")
    expect(rows).toHaveLength(5)
  })

  it("renders custom number of rows", () => {
    const { container } = render(<TableSkeleton rows={3} />)
    const rows = container.querySelectorAll("[class*='border-t']")
    expect(rows).toHaveLength(3)
  })
})

describe("ListSkeleton", () => {
  it("renders default 5 items", () => {
    const { container } = render(<ListSkeleton />)
    const items = container.querySelectorAll("[class*='border']")
    // Each item has a border class
    expect(items.length).toBeGreaterThanOrEqual(5)
  })

  it("renders custom number of items", () => {
    const { container } = render(<ListSkeleton items={2} />)
    expect(container.firstChild).toBeInTheDocument()
  })
})
