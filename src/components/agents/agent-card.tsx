"use client"

import { useState } from "react"
import { Bot, Play, Square, RotateCcw, MoreVertical, MessageSquare } from "lucide-react"
import { cn } from "@/lib/utils/cn"
import { trpc } from "@/lib/trpc/client"
import { toast } from "sonner"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { StatusIndicator } from "@/components/shared/status-indicator"
import { AgentSendMessageDialog } from "./agent-send-message-dialog"
import type { AgentSummary, AgentStatus } from "@/types/agent"

const statusBadgeVariant: Record<AgentStatus, "success" | "warning" | "error" | "secondary"> = {
  idle: "success",
  running: "success",
  error: "error",
  offline: "secondary",
}

interface AgentCardProps {
  readonly agent: AgentSummary
  readonly onSelect?: (agentId: string) => void
  readonly selected?: boolean
}

export function AgentCard({ agent, onSelect, selected }: AgentCardProps) {
  const [messageDialogOpen, setMessageDialogOpen] = useState(false)
  const utils = trpc.useUtils()

  const stopAgent = trpc.agents.stop.useMutation({
    onSuccess: () => {
      toast.success(`Agent "${agent.identity?.name ?? agent.id}" stopped`)
      utils.agents.list.invalidate()
    },
    onError: (error) => {
      toast.error(`Failed to stop agent: ${error.message}`)
    },
  })

  return (
    <>
      <Card
        className={cn(
          "cursor-pointer transition-all hover:border-border-hover",
          selected && "border-primary ring-1 ring-primary/20"
        )}
        onClick={() => onSelect?.(agent.id)}
      >
        <CardContent className="p-4">
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface-hover text-lg">
                {agent.identity?.emoji ?? <Bot className="h-5 w-5 text-text-muted" />}
              </div>
              <div>
                <p className="text-sm font-semibold">{agent.identity?.name ?? agent.id}</p>
                <p className="text-xs text-text-muted font-mono">{agent.id}</p>
              </div>
            </div>
            <Badge variant={statusBadgeVariant[agent.status]} className="capitalize text-[10px]">
              <StatusIndicator
                status={agent.status === "running" ? "success" : agent.status === "error" ? "error" : "default"}
                size="sm"
                pulse={agent.status === "running"}
              />
              <span className="ml-1">{agent.status}</span>
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-y-2 text-xs mb-3">
            <div>
              <span className="text-text-dim">Model</span>
              <p className="text-text-muted font-mono">{agent.model.split("/").pop()}</p>
            </div>
            <div>
              <span className="text-text-dim">Sessions</span>
              <p className="text-text-muted">{agent.activeSessions} active</p>
            </div>
          </div>

          <div className="flex items-center gap-1 pt-2 border-t border-border">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Chat with agent"
              onClick={(e) => {
                e.stopPropagation()
                setMessageDialogOpen(true)
              }}
            >
              <MessageSquare className="h-3.5 w-3.5" />
            </Button>
            {agent.status === "running" ? (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Stop agent"
                disabled={stopAgent.isPending}
                onClick={(e) => {
                  e.stopPropagation()
                  stopAgent.mutate({ runId: agent.id })
                }}
              >
                <Square className="h-3.5 w-3.5" />
              </Button>
            ) : (
              <Button variant="ghost" size="icon-sm" aria-label="Start agent">
                <Play className="h-3.5 w-3.5" />
              </Button>
            )}
            <Button variant="ghost" size="icon-sm" aria-label="Restart agent">
              <RotateCcw className="h-3.5 w-3.5" />
            </Button>
            <div className="flex-1" />
            <Button variant="ghost" size="icon-sm" aria-label="More options">
              <MoreVertical className="h-3.5 w-3.5" />
            </Button>
          </div>
        </CardContent>
      </Card>

      <AgentSendMessageDialog
        open={messageDialogOpen}
        onOpenChange={setMessageDialogOpen}
        agentId={agent.id}
        agentName={agent.identity?.name ?? agent.id}
      />
    </>
  )
}
