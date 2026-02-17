"use client"

import { useState } from "react"
import { Bot, Plus, Search } from "lucide-react"
import { trpc } from "@/lib/trpc/client"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { PageContainer } from "@/components/layout/page-container"
import { AgentCard } from "@/components/agents/agent-card"
import { AgentSendMessageDialog } from "@/components/agents/agent-send-message-dialog"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState } from "@/components/shared/empty-state"

export default function AgentsPage() {
  const [search, setSearch] = useState("")
  const [selectedAgent, setSelectedAgent] = useState<string | null>(null)
  const [sendDialogOpen, setSendDialogOpen] = useState(false)

  const { data: agents, isLoading, error, refetch } = trpc.agents.list.useQuery()

  const filteredAgents = (agents ?? []).filter((agent) =>
    (agent.identity?.name ?? agent.id).toLowerCase().includes(search.toLowerCase())
  )

  if (error) {
    return (
      <DashboardShell>
        <PageContainer title="Agents" description="Manage your AI agents">
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-sm text-error mb-3">Failed to load agents: {error.message}</p>
            <Button variant="secondary" size="sm" onClick={() => refetch()}>
              Retry
            </Button>
          </div>
        </PageContainer>
      </DashboardShell>
    )
  }

  return (
    <DashboardShell>
      <PageContainer
        title="Agents"
        description="Manage your AI agents"
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              className="gap-1.5"
              onClick={() => setSendDialogOpen(true)}
            >
              <Bot className="h-3.5 w-3.5" />
              Send Message
            </Button>
            <Button size="sm" className="gap-1.5">
              <Plus className="h-3.5 w-3.5" />
              Add Agent
            </Button>
          </div>
        }
      >
        {/* Filters */}
        <div className="flex items-center gap-3 mb-6">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-text-dim" />
            <Input
              placeholder="Search agents..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          {!isLoading && agents && (
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="cursor-pointer hover:bg-surface-hover">
                All ({agents.length})
              </Badge>
              <Badge variant="success" className="cursor-pointer hover:bg-surface-hover">
                Running ({agents.filter((a) => a.status === "running").length})
              </Badge>
              <Badge variant="error" className="cursor-pointer hover:bg-surface-hover">
                Error ({agents.filter((a) => a.status === "error").length})
              </Badge>
            </div>
          )}
        </div>

        {/* Loading Skeleton */}
        {isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rounded-lg border border-border p-4 space-y-3">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-10 w-10 rounded-lg" />
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Skeleton className="h-8 w-full" />
                  <Skeleton className="h-8 w-full" />
                </div>
                <Skeleton className="h-8 w-full" />
              </div>
            ))}
          </div>
        )}

        {/* Agent Grid */}
        {!isLoading && filteredAgents.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredAgents.map((agent) => (
              <AgentCard
                key={agent.id}
                agent={agent}
                selected={selectedAgent === agent.id}
                onSelect={setSelectedAgent}
              />
            ))}
          </div>
        )}

        {!isLoading && filteredAgents.length === 0 && (
          <EmptyState
            icon={Bot}
            title="No agents found"
            description="No agents match your search criteria. Try adjusting your search or add a new agent."
            action={
              <Button size="sm" className="gap-1.5">
                <Plus className="h-3.5 w-3.5" />
                Add Agent
              </Button>
            }
          />
        )}
      </PageContainer>

      {/* Global send message dialog */}
      <AgentSendMessageDialog
        open={sendDialogOpen}
        onOpenChange={setSendDialogOpen}
        agentId={selectedAgent ?? ""}
        agentName={
          agents?.find((a) => a.id === selectedAgent)?.identity?.name ?? selectedAgent ?? "Agent"
        }
      />
    </DashboardShell>
  )
}
