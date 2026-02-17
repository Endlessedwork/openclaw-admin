import { create } from "zustand"

type Theme = "dark" | "light" | "system"

interface UIState {
  readonly sidebarCollapsed: boolean
  readonly theme: Theme
  readonly commandPaletteOpen: boolean
  readonly activeAgentId: string | null
}

interface UIActions {
  readonly toggleSidebar: () => void
  readonly setSidebarCollapsed: (collapsed: boolean) => void
  readonly setTheme: (theme: Theme) => void
  readonly toggleCommandPalette: () => void
  readonly setActiveAgent: (agentId: string | null) => void
}

type UIStore = UIState & UIActions

export const useUIStore = create<UIStore>((set) => ({
  sidebarCollapsed: false,
  theme: "dark",
  commandPaletteOpen: false,
  activeAgentId: null,

  toggleSidebar: () =>
    set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),

  setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),

  setTheme: (theme) => set({ theme }),

  toggleCommandPalette: () =>
    set((state) => ({ commandPaletteOpen: !state.commandPaletteOpen })),

  setActiveAgent: (activeAgentId) => set({ activeAgentId }),
}))
