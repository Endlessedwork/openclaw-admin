import WebSocket from "ws"
import { createId } from "@/lib/utils/id"
import { RPC_TIMEOUT_MS, GATEWAY_DEFAULTS } from "@/lib/constants"
import type {
  GatewayClientConfig,
  GatewayMessage,
  RpcRequest,
  RpcResponse,
  GatewayEvent,
  ConnectionStatus,
} from "@/types/gateway"
import type { PendingRpc, EventHandler } from "./types"

/**
 * Singleton WebSocket client for communicating with the OpenClaw Gateway.
 * Handles RPC request/response, event subscriptions, and auto-reconnect.
 */
class GatewayClient {
  private ws: WebSocket | null = null
  private config: GatewayClientConfig
  private status: ConnectionStatus = "disconnected"
  private pendingRpcs = new Map<string, PendingRpc>()
  private eventListeners = new Map<string, Set<EventHandler>>()
  private reconnectAttempts = 0
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null
  private isShuttingDown = false

  constructor(config: GatewayClientConfig) {
    this.config = config
  }

  async connect(): Promise<void> {
    if (this.ws?.readyState === WebSocket.OPEN) {
      return
    }

    this.status = "connecting"
    this.isShuttingDown = false

    return new Promise((resolve, reject) => {
      try {
        this.ws = new WebSocket(this.config.url)

        this.ws.on("open", () => {
          this.sendConnectFrame()
          this.status = "connected"
          this.reconnectAttempts = 0
          resolve()
        })

        this.ws.on("message", (data) => {
          this.handleMessage(data.toString())
        })

        this.ws.on("close", () => {
          this.status = "disconnected"
          this.rejectAllPending("Connection closed")
          if (!this.isShuttingDown) {
            this.scheduleReconnect()
          }
        })

        this.ws.on("error", (err) => {
          this.status = "error"
          if (this.reconnectAttempts === 0) {
            reject(err)
          }
        })
      } catch (err) {
        this.status = "error"
        reject(err)
      }
    })
  }

  disconnect(): void {
    this.isShuttingDown = true
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
    this.rejectAllPending("Client disconnecting")
    if (this.ws) {
      this.ws.close()
      this.ws = null
    }
    this.status = "disconnected"
  }

  isConnected(): boolean {
    return this.status === "connected" && this.ws?.readyState === WebSocket.OPEN
  }

  getStatus(): ConnectionStatus {
    return this.status
  }

  /**
   * Send an RPC request and wait for the response.
   */
  async call<T = unknown>(
    method: string,
    params?: Record<string, unknown>
  ): Promise<T> {
    if (!this.isConnected()) {
      throw new Error("Gateway not connected")
    }

    const id = createId()
    const request: RpcRequest = {
      type: "req",
      id,
      method,
      ...(params ? { params } : {}),
    }

    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pendingRpcs.delete(id)
        reject(new Error(`RPC timeout: ${method} (${RPC_TIMEOUT_MS}ms)`))
      }, RPC_TIMEOUT_MS)

      this.pendingRpcs.set(id, {
        resolve: resolve as (value: unknown) => void,
        reject,
        timer,
      })

      this.ws!.send(JSON.stringify(request))
    })
  }

  /**
   * Subscribe to Gateway events. Returns an unsubscribe function.
   */
  on(event: string, handler: EventHandler): () => void {
    const listeners = this.eventListeners.get(event) ?? new Set()
    listeners.add(handler)
    this.eventListeners.set(event, listeners)

    return () => {
      listeners.delete(handler)
      if (listeners.size === 0) {
        this.eventListeners.delete(event)
      }
    }
  }

  private sendConnectFrame(): void {
    const connectFrame = {
      type: "connect",
      token: this.config.token,
      role: "operator",
      client: "openclaw-manager",
    }
    this.ws!.send(JSON.stringify(connectFrame))
  }

  private handleMessage(raw: string): void {
    let message: GatewayMessage
    try {
      message = JSON.parse(raw)
    } catch {
      return
    }

    if (message.type === "res") {
      this.handleRpcResponse(message as RpcResponse)
    } else if (message.type === "event") {
      this.handleEvent(message as GatewayEvent)
    }
  }

  private handleRpcResponse(res: RpcResponse): void {
    const pending = this.pendingRpcs.get(res.id)
    if (!pending) return

    clearTimeout(pending.timer)
    this.pendingRpcs.delete(res.id)

    if (res.ok) {
      pending.resolve(res.payload)
    } else {
      pending.reject(new Error(res.error ?? "RPC call failed"))
    }
  }

  private handleEvent(evt: GatewayEvent): void {
    // Emit to exact match listeners
    const exactListeners = this.eventListeners.get(evt.event)
    if (exactListeners) {
      for (const handler of exactListeners) {
        try {
          handler(evt.payload)
        } catch {
          // Swallow handler errors to protect the event loop
        }
      }
    }

    // Emit to wildcard listeners (e.g., "agent:*" matches "agent:lifecycle")
    for (const [pattern, listeners] of this.eventListeners) {
      if (pattern.endsWith(":*")) {
        const prefix = pattern.slice(0, -1)
        if (evt.event.startsWith(prefix) && pattern !== evt.event) {
          for (const handler of listeners) {
            try {
              handler(evt.payload)
            } catch {
              // Swallow handler errors
            }
          }
        }
      }
    }

    // Always emit to "*" (catch-all) listeners
    const catchAll = this.eventListeners.get("*")
    if (catchAll) {
      for (const handler of catchAll) {
        try {
          handler({ event: evt.event, payload: evt.payload })
        } catch {
          // Swallow handler errors
        }
      }
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectAttempts >= this.config.reconnect.maxRetries) {
      this.status = "error"
      return
    }

    const delay = Math.min(
      this.config.reconnect.baseDelay * Math.pow(2, this.reconnectAttempts),
      this.config.reconnect.maxDelay
    )

    this.reconnectAttempts++

    this.reconnectTimer = setTimeout(() => {
      this.connect().catch(() => {
        // Reconnect failed, will be retried by the close handler
      })
    }, delay)
  }

  private rejectAllPending(reason: string): void {
    for (const [id, pending] of this.pendingRpcs) {
      clearTimeout(pending.timer)
      pending.reject(new Error(reason))
    }
    this.pendingRpcs.clear()
  }
}

// --- Singleton Instance ---

let instance: GatewayClient | null = null

export function getGatewayClient(): GatewayClient {
  if (!instance) {
    const url = process.env.GATEWAY_URL ?? GATEWAY_DEFAULTS.url
    const token = process.env.GATEWAY_TOKEN ?? ""

    instance = new GatewayClient({
      url,
      token,
      reconnect: GATEWAY_DEFAULTS.reconnect,
    })
  }
  return instance
}

export function resetGatewayClient(): void {
  if (instance) {
    instance.disconnect()
    instance = null
  }
}

export type { GatewayClient }
