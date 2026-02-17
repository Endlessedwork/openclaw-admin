import { getEventBridge, type EventFilter } from "@/lib/gateway/event-bridge"
import { SSE_HEARTBEAT_INTERVAL_MS } from "@/lib/constants"

export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  const url = new URL(request.url)

  // Parse event filters from query params
  const filters = parseFilters(url.searchParams)

  const bridge = getEventBridge()
  const { stream, clientId } = bridge.subscribe(filters)

  // Create a TransformStream to inject heartbeats
  const heartbeatStream = new TransformStream()
  const writer = heartbeatStream.writable.getWriter()
  const reader = stream.getReader()

  // Heartbeat to keep connection alive
  const heartbeatInterval = setInterval(async () => {
    try {
      const heartbeat = `: heartbeat ${Date.now()}\n\n`
      await writer.write(new TextEncoder().encode(heartbeat))
    } catch {
      clearInterval(heartbeatInterval)
    }
  }, SSE_HEARTBEAT_INTERVAL_MS)

  // Pipe source stream to heartbeat stream
  void (async () => {
    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        await writer.write(value)
      }
    } catch {
      // Stream closed
    } finally {
      clearInterval(heartbeatInterval)
      bridge.unsubscribe(clientId)
      await writer.close().catch(() => {})
    }
  })()

  // Handle client disconnect
  request.signal.addEventListener("abort", () => {
    clearInterval(heartbeatInterval)
    bridge.unsubscribe(clientId)
    reader.cancel().catch(() => {})
  })

  return new Response(heartbeatStream.readable, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Client-Id": clientId,
    },
  })
}

function parseFilters(params: URLSearchParams): EventFilter[] {
  const filters: EventFilter[] = []

  const eventTypes = params.getAll("event")
  const agentId = params.get("agentId") ?? undefined
  const level = params.get("level") ?? undefined

  if (eventTypes.length > 0) {
    for (const eventType of eventTypes) {
      filters.push({ eventType, agentId, level })
    }
  }

  return filters
}
