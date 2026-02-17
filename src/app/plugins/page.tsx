"use client"

import { Puzzle, RefreshCw } from "lucide-react"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { PageContainer } from "@/components/layout/page-container"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Skeleton } from "@/components/ui/skeleton"
import { trpc } from "@/lib/trpc/client"
import { toast } from "sonner"

function PluginsSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} className="h-28" />
      ))}
    </div>
  )
}

export default function PluginsPage() {
  const pluginsQuery = trpc.plugins.list.useQuery()
  const utils = trpc.useUtils()

  const toggleMutation = trpc.plugins.toggle.useMutation({
    onSuccess: () => {
      utils.plugins.list.invalidate()
      toast.success("อัปเดตสถานะ Plugin แล้วค่ะ")
    },
    onError: (error) => {
      toast.error(`เกิดข้อผิดพลาด: ${error.message}`)
    },
  })

  if (pluginsQuery.isLoading) {
    return (
      <DashboardShell>
        <PageContainer title="Plugins" description="Installed plugins and extensions">
          <PluginsSkeleton />
        </PageContainer>
      </DashboardShell>
    )
  }

  if (pluginsQuery.isError) {
    return (
      <DashboardShell>
        <PageContainer title="Plugins" description="Installed plugins and extensions">
          <Card className="p-8 text-center">
            <p className="text-sm text-text-muted mb-3">Failed to load plugins</p>
            <p className="text-xs text-text-dim mb-4">{pluginsQuery.error.message}</p>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => pluginsQuery.refetch()}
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

  const plugins = pluginsQuery.data ?? []

  return (
    <DashboardShell>
      <PageContainer
        title="Plugins"
        description="Installed plugins and extensions"
        actions={
          <Badge variant="secondary">{plugins.length} plugins</Badge>
        }
      >
        {plugins.length === 0 ? (
          <Card className="p-8 text-center">
            <Puzzle className="h-8 w-8 text-text-dim mx-auto mb-3" />
            <p className="text-sm text-text-muted">No plugins installed yet</p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {plugins.map((plugin) => (
              <Card key={plugin.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Puzzle className="h-4 w-4 text-primary shrink-0" />
                      <h3 className="text-sm font-medium truncate">{plugin.name}</h3>
                      {plugin.version && (
                        <Badge variant="secondary" className="text-[10px] shrink-0">
                          v{plugin.version}
                        </Badge>
                      )}
                    </div>
                    {plugin.description && (
                      <p className="text-xs text-text-muted line-clamp-2 ml-6">
                        {plugin.description}
                      </p>
                    )}
                  </div>
                  <Switch
                    checked={plugin.enabled !== false}
                    onCheckedChange={(enabled) =>
                      toggleMutation.mutate({ pluginId: plugin.id, enabled })
                    }
                    disabled={toggleMutation.isPending}
                  />
                </div>
              </Card>
            ))}
          </div>
        )}
      </PageContainer>
    </DashboardShell>
  )
}
