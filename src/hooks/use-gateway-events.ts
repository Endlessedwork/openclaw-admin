"use client"

import { useEffect, useRef, useCallback } from "react"
import { useGatewayStore } from "@/stores/gateway-store"

interface EventFilter {
  readonly eventType: string
  readonly agentId?: string
  readonly level?: string
}

interface UseGatewayEventsOptions {
  readonly filters?: readonly EventFilter[]
  readonly enabled?: boolean
}

export function useGatewayEvents({ filters, enabled = true }: UseGatewayEventsOptions = {}) {
  const eventSourceRef = useRef<EventSource | null>(null)
  const setConnectionStatus = useGatewayStore((s) => s.setConnectionStatus)
  const pushActivity = useGatewayStore((s) => s.pushActivity)

  const connect = useCallback(() => {
    if (!enabled) return

    const params = new URLSearchParams()
    if (filters) {
      params.set("filters", JSON.stringify(filters))
    }

    const url = `/api/events${params.toString() ? `?${params.toString()}` : ""}`

    try {
      const eventSource = new EventSource(url)
      eventSourceRef.current = eventSource

      eventSource.onopen = () => {
        setConnectionStatus("connected")
      }

      eventSource.onerror = () => {
        setConnectionStatus("error")
        eventSource.close()

        // Reconnect after 5 seconds
        setTimeout(() => {
          connect()
        }, 5000)
      }

      eventSource.addEventListener("gateway:health", (event) => {
        try {
          const health = JSON.parse(event.data)
          useGatewayStore.getState().updateHealth(health)
        } catch {
          // Skip malformed events
        }
      })

      eventSource.addEventListener("agent:run:start", (event) => {
        try {
          const data = JSON.parse(event.data)
          pushActivity({
            id: crypto.randomUUID(),
            type: "agent:run:start",
            title: `Agent ${data.agentId} started processing`,
            timestamp: new Date().toISOString(),
            agentId: data.agentId,
          })
        } catch {
          // Skip malformed events
        }
      })

      eventSource.addEventListener("agent:run:end", (event) => {
        try {
          const data = JSON.parse(event.data)
          pushActivity({
            id: crypto.randomUUID(),
            type: "agent:run:end",
            title: `Agent ${data.agentId} completed run`,
            timestamp: new Date().toISOString(),
            agentId: data.agentId,
          })
        } catch {
          // Skip malformed events
        }
      })

      eventSource.addEventListener("log", (event) => {
        try {
          // Log events are handled by the log viewer directly
          JSON.parse(event.data)
        } catch {
          // Skip malformed events
        }
      })
    } catch {
      setConnectionStatus("error")
    }
  }, [enabled, filters, setConnectionStatus, pushActivity])

  useEffect(() => {
    setConnectionStatus("connecting")
    connect()

    return () => {
      eventSourceRef.current?.close()
      eventSourceRef.current = null
    }
  }, [connect, setConnectionStatus])
}
