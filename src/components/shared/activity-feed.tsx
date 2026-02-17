"use client"

import {
  Bot,
  Radio,
  Clock,
  Settings,
  AlertTriangle,
  RefreshCw,
  type LucideIcon,
} from "lucide-react"
import { cn } from "@/lib/utils/cn"
import type { ActivityEvent, ActivityEventType } from "@/types/activity"
import { formatDistanceToNow } from "date-fns"

const eventConfig: Record<ActivityEventType, { icon: LucideIcon; color: string }> = {
  "agent:run:start": { icon: Bot, color: "text-info" },
  "agent:run:end": { icon: Bot, color: "text-success" },
  "agent:error": { icon: AlertTriangle, color: "text-error" },
  "channel:connected": { icon: Radio, color: "text-success" },
  "channel:disconnected": { icon: Radio, color: "text-warning" },
  "cron:executed": { icon: Clock, color: "text-primary" },
  "config:updated": { icon: Settings, color: "text-text-muted" },
  "system:restart": { icon: RefreshCw, color: "text-warning" },
}

interface ActivityFeedProps {
  readonly events: readonly ActivityEvent[]
  readonly maxItems?: number
  readonly className?: string
}

export function ActivityFeed({ events, maxItems = 20, className }: ActivityFeedProps) {
  const displayEvents = events.slice(0, maxItems)

  return (
    <div className={cn("space-y-1", className)}>
      {displayEvents.map((event) => {
        const config = eventConfig[event.type]
        const Icon = config.icon

        return (
          <div
            key={event.id}
            className="flex items-start gap-3 px-3 py-2 rounded-lg hover:bg-surface-hover transition-colors"
          >
            <Icon className={cn("h-4 w-4 mt-0.5 shrink-0", config.color)} />
            <div className="flex-1 min-w-0">
              <p className="text-sm text-text truncate">{event.title}</p>
              {event.description && (
                <p className="text-xs text-text-muted truncate">{event.description}</p>
              )}
            </div>
            <time className="text-xs text-text-dim whitespace-nowrap">
              {formatDistanceToNow(new Date(event.timestamp), { addSuffix: true })}
            </time>
          </div>
        )
      })}

      {displayEvents.length === 0 && (
        <p className="text-xs text-text-dim text-center py-8">No recent activity</p>
      )}
    </div>
  )
}
