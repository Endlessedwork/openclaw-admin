import { describe, it, expect, vi, beforeEach, afterEach } from "vitest"
import { renderHook, act } from "@testing-library/react"
import { useDebounce } from "./use-debounce"

describe("useDebounce", () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("returns initial value immediately", () => {
    const { result } = renderHook(() => useDebounce("hello", 500))
    expect(result.current).toBe("hello")
  })

  it("does not update value before delay", () => {
    const { result, rerender } = renderHook(
      ({ value, delay }) => useDebounce(value, delay),
      { initialProps: { value: "initial", delay: 500 } }
    )

    rerender({ value: "updated", delay: 500 })

    act(() => {
      vi.advanceTimersByTime(200)
    })

    expect(result.current).toBe("initial")
  })

  it("updates value after delay", () => {
    const { result, rerender } = renderHook(
      ({ value, delay }) => useDebounce(value, delay),
      { initialProps: { value: "initial", delay: 500 } }
    )

    rerender({ value: "updated", delay: 500 })

    act(() => {
      vi.advanceTimersByTime(500)
    })

    expect(result.current).toBe("updated")
  })

  it("debounces rapid changes", () => {
    const { result, rerender } = renderHook(
      ({ value, delay }) => useDebounce(value, delay),
      { initialProps: { value: "a", delay: 300 } }
    )

    rerender({ value: "b", delay: 300 })
    act(() => { vi.advanceTimersByTime(100) })

    rerender({ value: "c", delay: 300 })
    act(() => { vi.advanceTimersByTime(100) })

    rerender({ value: "d", delay: 300 })
    act(() => { vi.advanceTimersByTime(300) })

    expect(result.current).toBe("d")
  })

  it("works with numbers", () => {
    const { result, rerender } = renderHook(
      ({ value, delay }) => useDebounce(value, delay),
      { initialProps: { value: 0, delay: 200 } }
    )

    rerender({ value: 42, delay: 200 })
    act(() => { vi.advanceTimersByTime(200) })

    expect(result.current).toBe(42)
  })

  it("clears previous timer on new value", () => {
    const { result, rerender } = renderHook(
      ({ value, delay }) => useDebounce(value, delay),
      { initialProps: { value: "first", delay: 500 } }
    )

    rerender({ value: "second", delay: 500 })
    act(() => { vi.advanceTimersByTime(250) })

    rerender({ value: "third", delay: 500 })
    act(() => { vi.advanceTimersByTime(500) })

    // Only "third" should come through since "second" was cancelled
    expect(result.current).toBe("third")
  })
})
