"use client"

import Link from "next/link"
import { cn } from "@/lib/utils/cn"
import { Badge } from "@/components/ui/badge"
import { StatusIndicator } from "@/components/shared/status-indicator"
import type { AgentSummary, AgentStatus } from "@/types/agent"

const statusConfig: Record<AgentStatus, { color: "success" | "warning" | "error" | "default"; label: string; badgeVariant: "success" | "warning" | "error" | "secondary" }> = {
  idle: { color: "success", label: "Idle", badgeVariant: "success" },
  running: { color: "info" as "success", label: "Running", badgeVariant: "success" },
  error: { color: "error", label: "Error", badgeVariant: "error" },
  offline: { color: "default", label: "Offline", badgeVariant: "secondary" },
}

interface AgentStatusGridProps {
  readonly agents: readonly AgentSummary[]
}

export function AgentStatusGrid({ agents }: AgentStatusGridProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {agents.map((agent) => {
        const config = statusConfig[agent.status]
        return (
          <Link
            key={agent.id}
            href={`/agents?id=${agent.id}`}
            className="group rounded-lg border border-border p-4 hover:border-border-hover hover:bg-surface-hover transition-all"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2">
                {agent.identity?.emoji && (
                  <span className="text-lg">{agent.identity.emoji}</span>
                )}
                <div>
                  <p className="text-sm font-medium group-hover:text-primary transition-colors">
                    {agent.identity?.name ?? agent.id}
                  </p>
                  <p className="text-[10px] text-text-dim font-mono">{agent.id}</p>
                </div>
              </div>
              <Badge variant={config.badgeVariant} className="text-[10px]">
                <StatusIndicator status={config.color} size="sm" pulse={agent.status === "running"} />
                <span className="ml-1">{config.label}</span>
              </Badge>
            </div>
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs text-text-muted">
                <span>Model</span>
                <span className="font-mono text-text-dim">{agent.model.split("/").pop()}</span>
              </div>
              <div className="flex items-center justify-between text-xs text-text-muted">
                <span>Sessions</span>
                <span>{agent.activeSessions}</span>
              </div>
              {agent.isDefault && (
                <Badge variant="info" className="text-[10px] mt-1">Default</Badge>
              )}
            </div>
          </Link>
        )
      })}
    </div>
  )
}
