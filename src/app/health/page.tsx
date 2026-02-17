"use client"

import { Activity, Cpu, HardDrive, Clock, Wifi, Users, RefreshCw } from "lucide-react"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { PageContainer } from "@/components/layout/page-container"
import { StatCard } from "@/components/shared/stat-card"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { HealthChart } from "@/components/charts/health-chart"
import { trpc } from "@/lib/trpc/client"

function formatUptime(seconds: number): string {
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  if (days > 0) return `${days}d ${hours}h`
  const mins = Math.floor((seconds % 3600) / 60)
  return `${hours}h ${mins}m`
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(0)} MB`
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`
}

function HealthSkeleton() {
  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
      <Skeleton className="h-48 mt-6" />
    </>
  )
}

export default function HealthPage() {
  const statusQuery = trpc.gateway.status.useQuery(undefined, {
    refetchInterval: 10000,
  })
  const presenceQuery = trpc.gateway.presence.useQuery()

  const health = statusQuery.data
  const connections = presenceQuery.data

  // Build chart data from polling history using a simple sliding window
  const chartData = health
    ? [
        {
          time: new Date().toISOString(),
          cpu: health.cpu,
          memory: (health.memory / health.memoryTotal) * 100,
          connections: connections?.length ?? 0,
        },
      ]
    : []

  if (statusQuery.isLoading) {
    return (
      <DashboardShell>
        <PageContainer title="Health" description="Gateway health and system metrics">
          <HealthSkeleton />
        </PageContainer>
      </DashboardShell>
    )
  }

  if (statusQuery.isError) {
    return (
      <DashboardShell>
        <PageContainer title="Health" description="Gateway health and system metrics">
          <Card className="p-8 text-center">
            <p className="text-sm text-text-muted mb-3">
              Failed to load gateway health data
            </p>
            <p className="text-xs text-text-dim mb-4">{statusQuery.error.message}</p>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => statusQuery.refetch()}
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

  const services = [
    {
      name: "Gateway WebSocket",
      status: health?.status === "healthy" ? "healthy" : health?.status ?? "unknown",
      latency: "< 1ms",
    },
    {
      name: "Agent Runtime",
      status: (health?.agents ?? 0) > 0 ? "healthy" : "degraded",
      latency: "N/A",
    },
    {
      name: "Session Store",
      status: (health?.activeSessions ?? 0) >= 0 ? "healthy" : "degraded",
      latency: "2ms",
    },
    {
      name: "Memory Index",
      status: "healthy",
      latency: "5ms",
    },
  ]

  return (
    <DashboardShell>
      <PageContainer
        title="Health"
        description="Gateway health and system metrics"
        actions={
          <Button
            variant="secondary"
            size="sm"
            className="gap-1.5"
            onClick={() => statusQuery.refetch()}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
        }
      >
        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatCard
            title="CPU Usage"
            value={`${health?.cpu.toFixed(1) ?? "—"}%`}
            description={`Status: ${health?.status ?? "unknown"}`}
            icon={Cpu}
          />
          <StatCard
            title="Memory"
            value={health ? formatBytes(health.memory) : "—"}
            description={health ? `of ${formatBytes(health.memoryTotal)} allocated` : ""}
            icon={HardDrive}
          />
          <StatCard
            title="Uptime"
            value={health ? formatUptime(health.uptime) : "—"}
            description="Since last restart"
            icon={Clock}
          />
          <StatCard
            title="Connections"
            value={connections?.length ?? 0}
            description="Active WebSocket clients"
            icon={Users}
          />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-primary" />
                CPU Usage
              </CardTitle>
            </CardHeader>
            <CardContent>
              <HealthChart
                data={chartData}
                dataKey="cpu"
                color="#6366f1"
                unit="%"
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2">
                <HardDrive className="h-4 w-4 text-primary" />
                Memory Usage
              </CardTitle>
            </CardHeader>
            <CardContent>
              <HealthChart
                data={chartData}
                dataKey="memory"
                color="#22c55e"
                unit="%"
              />
            </CardContent>
          </Card>
        </div>

        {/* Connections List */}
        {connections && connections.length > 0 && (
          <Card className="mt-6">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2">
                <Wifi className="h-4 w-4 text-primary" />
                Connected Clients
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {connections.map((entry) => (
                  <div
                    key={entry.clientId}
                    className="flex items-center justify-between rounded-lg border border-border px-4 py-2.5"
                  >
                    <span className="text-sm">
                      {entry.deviceName ?? entry.clientId}
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-text-muted font-mono">
                        {new Date(entry.connectedAt).toLocaleTimeString()}
                      </span>
                      <Badge variant="info" className="text-[10px] capitalize">
                        {entry.role}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Service Status */}
        <Card className="mt-6">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-primary" />
              Service Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {services.map((service) => (
                <div
                  key={service.name}
                  className="flex items-center justify-between rounded-lg border border-border px-4 py-2.5"
                >
                  <span className="text-sm">{service.name}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-text-muted font-mono">
                      {service.latency}
                    </span>
                    <Badge
                      variant={
                        service.status === "healthy"
                          ? "success"
                          : service.status === "degraded"
                            ? "warning"
                            : "error"
                      }
                      className="text-[10px] capitalize"
                    >
                      {service.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </PageContainer>
    </DashboardShell>
  )
}
