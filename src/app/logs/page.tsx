"use client"

import { useState, useMemo, useCallback } from "react"
import { ScrollText, Search, Download, Pause, Play, RefreshCw } from "lucide-react"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { PageContainer } from "@/components/layout/page-container"
import { LogViewer } from "@/components/logs/log-viewer"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { trpc } from "@/lib/trpc/client"
import { toast } from "sonner"
import type { LogEntry, LogLevel } from "@/types/log"

const logLevels: LogLevel[] = ["debug", "info", "warn", "error", "fatal"]

export default function LogsPage() {
  const [search, setSearch] = useState("")
  const [activeLevel, setActiveLevel] = useState<LogLevel | "all">("all")
  const [isPaused, setIsPaused] = useState(false)

  const logsQuery = trpc.logs.query.useQuery(
    {
      level: activeLevel === "all" ? undefined : activeLevel,
      limit: 100,
    },
    {
      refetchInterval: isPaused ? false : 5000,
    }
  )

  const logs = logsQuery.data as readonly LogEntry[] | undefined

  const filteredLogs = useMemo(() => {
    if (!logs) return []
    if (!search) return [...logs]
    const lowerSearch = search.toLowerCase()
    return logs.filter((log) =>
      log.message.toLowerCase().includes(lowerSearch)
    )
  }, [logs, search])

  const handleExport = useCallback(
    (format: "json" | "csv") => {
      if (!filteredLogs.length) {
        toast.error("No logs to export")
        return
      }

      let content: string
      let mimeType: string
      let extension: string

      if (format === "json") {
        content = JSON.stringify(filteredLogs, null, 2)
        mimeType = "application/json"
        extension = "json"
      } else {
        const headers = "timestamp,level,source,agentId,message"
        const rows = filteredLogs.map(
          (log) =>
            `${log.timestamp},${log.level},${log.source ?? ""},${log.agentId ?? ""},"${log.message.replace(/"/g, '""')}"`
        )
        content = [headers, ...rows].join("\n")
        mimeType = "text/csv"
        extension = "csv"
      }

      const blob = new Blob([content], { type: mimeType })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `logs-${new Date().toISOString().slice(0, 10)}.${extension}`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      toast.success(`Logs exported as ${extension.toUpperCase()}`)
    },
    [filteredLogs]
  )

  return (
    <DashboardShell>
      <PageContainer
        title="Logs"
        description="Real-time gateway log viewer"
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant={isPaused ? "default" : "secondary"}
              size="sm"
              className="gap-1.5"
              onClick={() => setIsPaused(!isPaused)}
            >
              {isPaused ? (
                <Play className="h-3.5 w-3.5" />
              ) : (
                <Pause className="h-3.5 w-3.5" />
              )}
              {isPaused ? "Resume" : "Pause"}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              className="gap-1.5"
              onClick={() => handleExport("json")}
              disabled={!filteredLogs.length}
            >
              <Download className="h-3.5 w-3.5" />
              JSON
            </Button>
            <Button
              variant="secondary"
              size="sm"
              className="gap-1.5"
              onClick={() => handleExport("csv")}
              disabled={!filteredLogs.length}
            >
              <Download className="h-3.5 w-3.5" />
              CSV
            </Button>
          </div>
        }
      >
        {/* Filters */}
        <div className="flex items-center gap-3 mb-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-text-dim" />
            <Input
              placeholder="Search logs..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex items-center gap-1">
            <Badge
              variant={activeLevel === "all" ? "default" : "secondary"}
              className="cursor-pointer"
              onClick={() => setActiveLevel("all")}
            >
              All
            </Badge>
            {logLevels.map((level) => (
              <Badge
                key={level}
                variant={
                  activeLevel === level
                    ? level === "error" || level === "fatal"
                      ? "error"
                      : level === "warn"
                        ? "warning"
                        : "info"
                    : "secondary"
                }
                className="cursor-pointer capitalize"
                onClick={() => setActiveLevel(level)}
              >
                {level}
              </Badge>
            ))}
          </div>
        </div>

        {/* Loading State */}
        {logsQuery.isLoading && (
          <Skeleton className="h-[calc(100vh-220px)]" />
        )}

        {/* Error State */}
        {logsQuery.isError && (
          <div className="flex flex-col items-center justify-center h-[calc(100vh-220px)] rounded-lg border border-border bg-background">
            <p className="text-sm text-text-muted mb-2">Failed to load logs</p>
            <p className="text-xs text-text-dim mb-4">
              {logsQuery.error.message}
            </p>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => logsQuery.refetch()}
              className="gap-1.5"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </Button>
          </div>
        )}

        {/* Log Viewer */}
        {logsQuery.isSuccess && (
          <LogViewer
            logs={filteredLogs}
            autoScroll={!isPaused}
            className="h-[calc(100vh-220px)]"
          />
        )}
      </PageContainer>
    </DashboardShell>
  )
}
