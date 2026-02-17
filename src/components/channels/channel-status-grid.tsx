"use client"

import { cn } from "@/lib/utils/cn"
import { Badge } from "@/components/ui/badge"
import { StatusIndicator } from "@/components/shared/status-indicator"
import { ChannelIcon, getChannelLabel } from "./channel-icon"
import type { ChannelStatus } from "@/types/channel"

interface ChannelStatusGridProps {
  readonly channels: readonly ChannelStatus[]
  readonly compact?: boolean
}

export function ChannelStatusGrid({ channels, compact = false }: ChannelStatusGridProps) {
  if (compact) {
    return (
      <div className="flex flex-wrap gap-2">
        {channels.map((ch) => (
          <div
            key={`${ch.channel}-${ch.accountId}`}
            className={cn(
              "flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm",
              ch.connected
                ? "hover:border-border-hover"
                : "border-error/20 bg-error-muted/30"
            )}
          >
            <ChannelIcon channel={ch.channel} size="sm" />
            <span className="text-xs font-medium">{ch.displayName}</span>
            <StatusIndicator
              status={ch.connected ? "success" : "error"}
              size="sm"
              pulse={ch.connected}
            />
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {channels.map((ch) => (
        <div
          key={`${ch.channel}-${ch.accountId}`}
          className="rounded-lg border border-border p-4 hover:border-border-hover hover:bg-surface-hover transition-all"
        >
          <div className="flex items-start justify-between mb-2">
            <div className="flex items-center gap-2">
              <ChannelIcon channel={ch.channel} size="md" />
              <div>
                <p className="text-sm font-medium">{ch.displayName}</p>
                <p className="text-[10px] text-text-dim">{getChannelLabel(ch.channel)}</p>
              </div>
            </div>
            <Badge
              variant={ch.connected ? "success" : "error"}
              className="text-[10px]"
            >
              {ch.connected ? "Online" : "Offline"}
            </Badge>
          </div>
          {ch.error && (
            <p className="text-xs text-error mt-2 truncate">{ch.error}</p>
          )}
        </div>
      ))}
    </div>
  )
}
