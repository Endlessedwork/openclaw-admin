"use client"

import {
  Bot,
  Radio,
  MessageSquare,
  Activity,
  Clock,
  Zap,
  ArrowUpRight,
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { PageContainer } from "@/components/layout/page-container"
import { StatCard } from "@/components/shared/stat-card"
import { StatusIndicator } from "@/components/shared/status-indicator"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useGatewayStore } from "@/stores/gateway-store"
import { AgentStatusGrid } from "@/components/agents/agent-status-grid"
import { ChannelStatusGrid } from "@/components/channels/channel-status-grid"
import { trpc } from "@/lib/trpc/client"

function DashboardSkeleton() {
  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Skeleton className="h-64" />
          <Skeleton className="h-48" />
        </div>
        <div className="space-y-6">
          <Skeleton className="h-64" />
          <Skeleton className="h-40" />
        </div>
      </div>
    </>
  )
}

export default function DashboardPage() {
  const router = useRouter()
  const connectionStatus = useGatewayStore((s) => s.connectionStatus)

  const agentsQuery = trpc.agents.list.useQuery()
  const channelsQuery = trpc.channels.list.useQuery()
  const gatewayQuery = trpc.gateway.status.useQuery(undefined, {
    refetchInterval: 15000,
  })
  const sessionsQuery = trpc.sessions.list.useQuery({})

  const agents = agentsQuery.data ?? []
  const channels = channelsQuery.data ?? []
  const sessions = sessionsQuery.data ?? []
  const health = gatewayQuery.data

  const isLoading = agentsQuery.isLoading || channelsQuery.isLoading || sessionsQuery.isLoading

  const runningAgents = agents.filter((a) => a.status === "running").length
  const idleAgents = agents.filter((a) => a.status === "idle").length
  const connectedChannels = channels.filter((c) => c.connected).length
  const sessionCount = Array.isArray(sessions) ? sessions.length : 0

  const uptime = health?.uptime
    ? (() => {
        const d = Math.floor(health.uptime / 86400)
        const h = Math.floor((health.uptime % 86400) / 3600)
        const m = Math.floor((health.uptime % 3600) / 60)
        return d > 0 ? `${d}d ${h}h ${m}m` : `${h}h ${m}m`
      })()
    : undefined

  return (
    <DashboardShell>
      <PageContainer
        title="Dashboard"
        description="OpenClaw Gateway overview"
        actions={
          <div className="flex items-center gap-2">
            <StatusIndicator
              status={connectionStatus === "connected" ? "success" : "error"}
              label="Gateway"
            />
          </div>
        }
      >
        {isLoading ? (
          <DashboardSkeleton />
        ) : (
          <>
            {/* Stats Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <StatCard
                title="Active Agents"
                value={agents.length}
                description={`${runningAgents} running, ${idleAgents} idle`}
                icon={Bot}
              />
              <StatCard
                title="Connected Channels"
                value={connectedChannels}
                description={`of ${channels.length} configured`}
                icon={Radio}
              />
              <StatCard
                title="Active Sessions"
                value={sessionCount}
                description={`${agents.length} agents available`}
                icon={MessageSquare}
              />
              <StatCard
                title="Uptime"
                value={uptime ?? "—"}
                description={health?.status ?? "Unknown"}
                icon={Activity}
              />
            </div>

            {/* Main Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Agent Status - 2 columns */}
              <div className="lg:col-span-2 space-y-6">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between pb-3">
                    <CardTitle className="flex items-center gap-2">
                      <Bot className="h-4 w-4 text-primary" />
                      Agents
                    </CardTitle>
                    <Link href="/agents">
                      <Button variant="ghost" size="sm" className="gap-1 text-xs">
                        View all <ArrowUpRight className="h-3 w-3" />
                      </Button>
                    </Link>
                  </CardHeader>
                  <CardContent>
                    {agents.length > 0 ? (
                      <AgentStatusGrid agents={agents} />
                    ) : (
                      <p className="text-sm text-text-muted text-center py-4">
                        No agents configured
                      </p>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between pb-3">
                    <CardTitle className="flex items-center gap-2">
                      <Radio className="h-4 w-4 text-primary" />
                      Channels
                    </CardTitle>
                    <Link href="/channels">
                      <Button variant="ghost" size="sm" className="gap-1 text-xs">
                        View all <ArrowUpRight className="h-3 w-3" />
                      </Button>
                    </Link>
                  </CardHeader>
                  <CardContent>
                    {channels.length > 0 ? (
                      <ChannelStatusGrid channels={channels} compact />
                    ) : (
                      <p className="text-sm text-text-muted text-center py-4">
                        No channels connected
                      </p>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Sidebar Column */}
              <div className="space-y-6">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2">
                      <Zap className="h-4 w-4 text-primary" />
                      System Status
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-text-muted">Gateway</span>
                        <StatusIndicator
                          status={health?.status === "healthy" ? "success" : "warning"}
                          label={health?.status ?? "unknown"}
                        />
                      </div>
                      {health?.cpu !== undefined && (
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-text-muted">CPU</span>
                          <span className="text-xs font-mono">{health.cpu.toFixed(1)}%</span>
                        </div>
                      )}
                      {health?.agents !== undefined && (
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-text-muted">Agents Active</span>
                          <span className="text-xs font-mono">{health.agents}</span>
                        </div>
                      )}
                      {health?.activeSessions !== undefined && (
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-text-muted">Sessions</span>
                          <span className="text-xs font-mono">{health.activeSessions}</span>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle>Quick Actions</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <Button
                      variant="secondary"
                      className="w-full justify-start gap-2"
                      size="sm"
                      onClick={() => router.push("/messaging")}
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      Send Message to Agent
                    </Button>
                    <Button
                      variant="secondary"
                      className="w-full justify-start gap-2"
                      size="sm"
                      onClick={() => router.push("/cron")}
                    >
                      <Clock className="h-3.5 w-3.5" />
                      Create Cron Job
                    </Button>
                    <Button
                      variant="secondary"
                      className="w-full justify-start gap-2"
                      size="sm"
                      onClick={() => router.push("/channels")}
                    >
                      <Radio className="h-3.5 w-3.5" />
                      Connect Channel
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>
          </>
        )}
      </PageContainer>
    </DashboardShell>
  )
}
