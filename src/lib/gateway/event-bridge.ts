import { getGatewayClient } from "./client"
import { createId } from "@/lib/utils/id"

/**
 * Bridges Gateway WebSocket events to browser clients via SSE.
 * Maintains a map of SSE subscribers and filters events per client.
 */

export interface EventFilter {
  readonly eventType: string
  readonly agentId?: string
  readonly level?: string
}

interface Subscriber {
  readonly controller: ReadableStreamDefaultController
  readonly filters: readonly EventFilter[]
}

class EventBridge {
  private subscribers = new Map<string, Subscriber>()
  private unsubscribeFromGateway: (() => void) | null = null

  /**
   * Start listening to Gateway events.
   * Called once when the first SSE client connects.
   */
  private ensureGatewaySubscription(): void {
    if (this.unsubscribeFromGateway) return

    const client = getGatewayClient()
    this.unsubscribeFromGateway = client.on("*", (raw) => {
      const { event, payload } = raw as {
        event: string
        payload: unknown
      }
      this.broadcast(event, payload)
    })
  }

  /**
   * Create an SSE stream for a browser client.
   */
  subscribe(
    filters: readonly EventFilter[] = []
  ): { readonly stream: ReadableStream; readonly clientId: string } {
    const clientId = createId()

    this.ensureGatewaySubscription()

    const stream = new ReadableStream({
      start: (controller) => {
        this.subscribers.set(clientId, { controller, filters })

        // Send initial connection event
        const connectEvent = formatSSE("connected", { clientId })
        controller.enqueue(new TextEncoder().encode(connectEvent))
      },
      cancel: () => {
        this.unsubscribe(clientId)
      },
    })

    return { stream, clientId }
  }

  unsubscribe(clientId: string): void {
    const subscriber = this.subscribers.get(clientId)
    if (subscriber) {
      try {
        subscriber.controller.close()
      } catch {
        // Controller may already be closed
      }
      this.subscribers.delete(clientId)
    }

    // Stop Gateway subscription if no more clients
    if (this.subscribers.size === 0 && this.unsubscribeFromGateway) {
      this.unsubscribeFromGateway()
      this.unsubscribeFromGateway = null
    }
  }

  getSubscriberCount(): number {
    return this.subscribers.size
  }

  private broadcast(event: string, payload: unknown): void {
    const sseData = formatSSE(event, payload)
    const encoded = new TextEncoder().encode(sseData)

    for (const [clientId, subscriber] of this.subscribers) {
      if (!this.matchesFilters(event, payload, subscriber.filters)) {
        continue
      }

      try {
        subscriber.controller.enqueue(encoded)
      } catch {
        // Client disconnected — clean up
        this.subscribers.delete(clientId)
      }
    }
  }

  private matchesFilters(
    event: string,
    payload: unknown,
    filters: readonly EventFilter[]
  ): boolean {
    // No filters = receive everything
    if (filters.length === 0) return true

    return filters.some((filter) => {
      // Check event type match (supports wildcards like "agent:*")
      if (filter.eventType.endsWith(":*")) {
        const prefix = filter.eventType.slice(0, -1)
        if (!event.startsWith(prefix)) return false
      } else if (filter.eventType !== event) {
        return false
      }

      // Check agentId filter
      if (filter.agentId) {
        const p = payload as Record<string, unknown> | null
        if (p?.agentId !== filter.agentId) return false
      }

      // Check log level filter
      if (filter.level) {
        const p = payload as Record<string, unknown> | null
        if (p?.level !== filter.level) return false
      }

      return true
    })
  }
}

function formatSSE(event: string, data: unknown): string {
  const jsonData = JSON.stringify(data)
  return `event: ${event}\ndata: ${jsonData}\n\n`
}

// --- Singleton ---

let bridge: EventBridge | null = null

export function getEventBridge(): EventBridge {
  if (!bridge) {
    bridge = new EventBridge()
  }
  return bridge
}
