import { describe, it, expect } from "vitest"
import { render, screen } from "@testing-library/react"
import { EmptyState } from "./empty-state"
import { Search } from "lucide-react"

describe("EmptyState", () => {
  it("renders title", () => {
    render(
      <EmptyState
        icon={Search}
        title="No results"
        description="Try a different search"
      />
    )
    expect(screen.getByText("No results")).toBeInTheDocument()
  })

  it("renders description", () => {
    render(
      <EmptyState
        icon={Search}
        title="No results"
        description="Try adjusting your filters"
      />
    )
    expect(screen.getByText("Try adjusting your filters")).toBeInTheDocument()
  })

  it("renders action when provided", () => {
    render(
      <EmptyState
        icon={Search}
        title="No results"
        description="desc"
        action={<button>Clear filters</button>}
      />
    )
    expect(screen.getByText("Clear filters")).toBeInTheDocument()
  })

  it("does not render action when not provided", () => {
    render(
      <EmptyState icon={Search} title="No results" description="desc" />
    )
    expect(screen.queryByRole("button")).not.toBeInTheDocument()
  })

  it("applies custom className", () => {
    const { container } = render(
      <EmptyState
        icon={Search}
        title="Test"
        description="desc"
        className="custom-class"
      />
    )
    expect(container.firstChild).toHaveClass("custom-class")
  })
})
