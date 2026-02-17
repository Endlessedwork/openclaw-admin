import { create } from "zustand"
import type { ConnectionStatus, GatewayHealth, PresenceEntry } from "@/types/gateway"
import type { AgentSummary } from "@/types/agent"
import type { ChannelStatus } from "@/types/channel"
import type { ActivityEvent } from "@/types/activity"

const MAX_ACTIVITY_EVENTS = 100

interface GatewayState {
  readonly connectionStatus: ConnectionStatus
  readonly health: GatewayHealth | null
  readonly agents: readonly AgentSummary[]
  readonly channels: readonly ChannelStatus[]
  readonly presence: readonly PresenceEntry[]
  readonly recentActivity: readonly ActivityEvent[]
}

interface GatewayActions {
  readonly setConnectionStatus: (status: ConnectionStatus) => void
  readonly updateHealth: (health: GatewayHealth) => void
  readonly setAgents: (agents: readonly AgentSummary[]) => void
  readonly setChannels: (channels: readonly ChannelStatus[]) => void
  readonly setPresence: (presence: readonly PresenceEntry[]) => void
  readonly pushActivity: (event: ActivityEvent) => void
  readonly clearActivity: () => void
}

type GatewayStore = GatewayState & GatewayActions

export const useGatewayStore = create<GatewayStore>((set) => ({
  connectionStatus: "disconnected",
  health: null,
  agents: [],
  channels: [],
  presence: [],
  recentActivity: [],

  setConnectionStatus: (connectionStatus) => set({ connectionStatus }),

  updateHealth: (health) => set({ health }),

  setAgents: (agents) => set({ agents }),

  setChannels: (channels) => set({ channels }),

  setPresence: (presence) => set({ presence }),

  pushActivity: (event) =>
    set((state) => ({
      recentActivity: [event, ...state.recentActivity].slice(0, MAX_ACTIVITY_EVENTS),
    })),

  clearActivity: () => set({ recentActivity: [] }),
}))
