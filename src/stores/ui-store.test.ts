import { describe, it, expect, beforeEach } from "vitest"
import { useUIStore } from "./ui-store"

describe("useUIStore", () => {
  beforeEach(() => {
    useUIStore.setState({
      sidebarCollapsed: false,
      theme: "dark",
      commandPaletteOpen: false,
      activeAgentId: null,
    })
  })

  describe("initial state", () => {
    it("has sidebar expanded", () => {
      expect(useUIStore.getState().sidebarCollapsed).toBe(false)
    })

    it("has dark theme", () => {
      expect(useUIStore.getState().theme).toBe("dark")
    })

    it("has command palette closed", () => {
      expect(useUIStore.getState().commandPaletteOpen).toBe(false)
    })

    it("has no active agent", () => {
      expect(useUIStore.getState().activeAgentId).toBeNull()
    })
  })

  describe("toggleSidebar", () => {
    it("toggles from expanded to collapsed", () => {
      useUIStore.getState().toggleSidebar()
      expect(useUIStore.getState().sidebarCollapsed).toBe(true)
    })

    it("toggles back to expanded", () => {
      useUIStore.getState().toggleSidebar()
      useUIStore.getState().toggleSidebar()
      expect(useUIStore.getState().sidebarCollapsed).toBe(false)
    })
  })

  describe("setSidebarCollapsed", () => {
    it("sets collapsed state directly", () => {
      useUIStore.getState().setSidebarCollapsed(true)
      expect(useUIStore.getState().sidebarCollapsed).toBe(true)
    })

    it("sets expanded state directly", () => {
      useUIStore.getState().setSidebarCollapsed(true)
      useUIStore.getState().setSidebarCollapsed(false)
      expect(useUIStore.getState().sidebarCollapsed).toBe(false)
    })
  })

  describe("setTheme", () => {
    it("sets light theme", () => {
      useUIStore.getState().setTheme("light")
      expect(useUIStore.getState().theme).toBe("light")
    })

    it("sets system theme", () => {
      useUIStore.getState().setTheme("system")
      expect(useUIStore.getState().theme).toBe("system")
    })

    it("sets dark theme", () => {
      useUIStore.getState().setTheme("light")
      useUIStore.getState().setTheme("dark")
      expect(useUIStore.getState().theme).toBe("dark")
    })
  })

  describe("toggleCommandPalette", () => {
    it("opens command palette", () => {
      useUIStore.getState().toggleCommandPalette()
      expect(useUIStore.getState().commandPaletteOpen).toBe(true)
    })

    it("closes command palette", () => {
      useUIStore.getState().toggleCommandPalette()
      useUIStore.getState().toggleCommandPalette()
      expect(useUIStore.getState().commandPaletteOpen).toBe(false)
    })
  })

  describe("setActiveAgent", () => {
    it("sets active agent id", () => {
      useUIStore.getState().setActiveAgent("agent-1")
      expect(useUIStore.getState().activeAgentId).toBe("agent-1")
    })

    it("clears active agent", () => {
      useUIStore.getState().setActiveAgent("agent-1")
      useUIStore.getState().setActiveAgent(null)
      expect(useUIStore.getState().activeAgentId).toBeNull()
    })
  })
})
