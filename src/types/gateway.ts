export type ConnectionStatus = "connected" | "connecting" | "disconnected" | "error"

export interface GatewayHealth {
  readonly status: "healthy" | "degraded" | "unhealthy"
  readonly uptime: number
  readonly version: string
  readonly agents: number
  readonly activeSessions: number
  readonly channels: number
  readonly cpu: number
  readonly memory: number
  readonly memoryTotal: number
}

export interface PresenceEntry {
  readonly clientId: string
  readonly role: "operator" | "node" | "webchat"
  readonly connectedAt: string
  readonly deviceName?: string
}

// --- RPC Wire Protocol Types ---

export interface RpcRequest {
  readonly type: "req"
  readonly id: string
  readonly method: string
  readonly params?: Record<string, unknown>
}

export interface RpcResponse {
  readonly type: "res"
  readonly id: string
  readonly ok: boolean
  readonly payload?: unknown
  readonly error?: string
}

export interface GatewayEvent {
  readonly type: "event"
  readonly event: string
  readonly payload: unknown
  readonly seq?: number
  readonly stateVersion?: number
}

export type GatewayMessage = RpcResponse | GatewayEvent

export interface GatewayClientConfig {
  readonly url: string
  readonly token: string
  readonly reconnect: {
    readonly maxRetries: number
    readonly baseDelay: number
    readonly maxDelay: number
  }
}
