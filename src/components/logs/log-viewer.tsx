"use client"

import { useRef, useEffect } from "react"
import { cn } from "@/lib/utils/cn"
import { Badge } from "@/components/ui/badge"
import type { LogEntry, LogLevel } from "@/types/log"
import { format } from "date-fns"

const levelConfig: Record<LogLevel, { color: string; badgeVariant: "secondary" | "info" | "warning" | "error" | "default" }> = {
  debug: { color: "text-text-dim", badgeVariant: "secondary" },
  info: { color: "text-info", badgeVariant: "info" },
  warn: { color: "text-warning", badgeVariant: "warning" },
  error: { color: "text-error", badgeVariant: "error" },
  fatal: { color: "text-error", badgeVariant: "error" },
}

interface LogViewerProps {
  readonly logs: readonly LogEntry[]
  readonly autoScroll?: boolean
  readonly className?: string
}

export function LogViewer({ logs, autoScroll = true, className }: LogViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (autoScroll && containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight
    }
  }, [logs, autoScroll])

  return (
    <div
      ref={containerRef}
      className={cn(
        "rounded-lg border border-border bg-background font-mono text-xs overflow-auto",
        className
      )}
    >
      <div className="min-w-[600px]">
        {logs.map((log) => {
          const config = levelConfig[log.level]
          return (
            <div
              key={log.id}
              className="flex items-start gap-3 px-3 py-1.5 border-b border-border/50 hover:bg-surface-hover/50 transition-colors"
            >
              <time className="text-text-dim whitespace-nowrap shrink-0 w-20">
                {format(new Date(log.timestamp), "HH:mm:ss")}
              </time>
              <Badge variant={config.badgeVariant} className="text-[9px] uppercase w-12 justify-center shrink-0">
                {log.level}
              </Badge>
              {log.source && (
                <span className="text-primary/70 shrink-0 w-20 truncate">[{log.source}]</span>
              )}
              <span className={cn("flex-1", config.color)}>{log.message}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
