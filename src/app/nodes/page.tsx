"use client"

import { Server, RefreshCw } from "lucide-react"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { PageContainer } from "@/components/layout/page-container"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { StatusIndicator } from "@/components/shared/status-indicator"
import { trpc } from "@/lib/trpc/client"

function NodesSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="h-32" />
      ))}
    </div>
  )
}

function formatLastSeen(isoString: string): string {
  const diff = Date.now() - new Date(isoString).getTime()
  const seconds = Math.floor(diff / 1000)
  if (seconds < 60) return "Just now"
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}

function getNodeStatusColor(status: string) {
  if (status === "online" || status === "healthy") return "success" as const
  if (status === "connecting" || status === "degraded") return "warning" as const
  return "error" as const
}

export default function NodesPage() {
  const nodesQuery = trpc.nodes.list.useQuery()

  if (nodesQuery.isLoading) {
    return (
      <DashboardShell>
        <PageContainer title="Nodes" description="Connected gateway nodes">
          <NodesSkeleton />
        </PageContainer>
      </DashboardShell>
    )
  }

  if (nodesQuery.isError) {
    return (
      <DashboardShell>
        <PageContainer title="Nodes" description="Connected gateway nodes">
          <Card className="p-8 text-center">
            <p className="text-sm text-text-muted mb-3">Failed to load nodes</p>
            <p className="text-xs text-text-dim mb-4">{nodesQuery.error.message}</p>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => nodesQuery.refetch()}
              className="gap-1.5"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </Button>
          </Card>
        </PageContainer>
      </DashboardShell>
    )
  }

  const nodes = nodesQuery.data ?? []

  return (
    <DashboardShell>
      <PageContainer
        title="Nodes"
        description="Connected gateway nodes"
        actions={
          <div className="flex items-center gap-2">
            <Badge variant="secondary">{nodes.length} nodes</Badge>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => nodesQuery.refetch()}
              className="gap-1.5"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </Button>
          </div>
        }
      >
        {nodes.length === 0 ? (
          <Card className="p-8 text-center">
            <Server className="h-8 w-8 text-text-dim mx-auto mb-3" />
            <p className="text-sm text-text-muted">No nodes registered yet</p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {nodes.map((node) => (
              <Card key={node.id} className="p-4">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2">
                    <Server className="h-4 w-4 text-primary shrink-0" />
                    <h3 className="text-sm font-medium truncate">
                      {node.name ?? node.id}
                    </h3>
                  </div>
                  <StatusIndicator
                    status={getNodeStatusColor(node.status)}
                    label={node.status}
                  />
                </div>
                <div className="space-y-1.5 ml-6">
                  {node.address && (
                    <p className="text-xs text-text-muted font-mono">{node.address}</p>
                  )}
                  {node.lastSeen && (
                    <p className="text-xs text-text-dim">
                      Last seen: {formatLastSeen(node.lastSeen)}
                    </p>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </PageContainer>
    </DashboardShell>
  )
}
