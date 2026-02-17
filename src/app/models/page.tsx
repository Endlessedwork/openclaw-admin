"use client"

import { useState } from "react"
import { Cpu, ArrowDown, GripVertical, Settings } from "lucide-react"
import { trpc } from "@/lib/trpc/client"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { PageContainer } from "@/components/layout/page-container"
import { ModelConfigDialog } from "@/components/models/model-config-dialog"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { StatusIndicator } from "@/components/shared/status-indicator"

export default function ModelsPage() {
  const [configDialogOpen, setConfigDialogOpen] = useState(false)

  const { data: providers, isLoading: loadingProviders, error: providerError, refetch: refetchProviders } = trpc.models.list.useQuery()
  const { data: status, isLoading: loadingStatus } = trpc.models.status.useQuery()

  const isLoading = loadingProviders || loadingStatus
  const error = providerError

  const fallbackChain = status?.fallbacks
    ? [status.primary, ...status.fallbacks].filter(Boolean)
    : []

  if (error) {
    return (
      <DashboardShell>
        <PageContainer title="Models" description="Model providers and failover configuration">
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-sm text-error mb-3">Failed to load models: {error.message}</p>
            <Button variant="secondary" size="sm" onClick={() => refetchProviders()}>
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
        title="Models"
        description="Model providers and failover configuration"
        actions={
          <Button size="sm" className="gap-1.5" onClick={() => setConfigDialogOpen(true)}>
            <Settings className="h-3.5 w-3.5" />
            Configure
          </Button>
        }
      >
        {/* Loading */}
        {isLoading && (
          <div className="space-y-6">
            <Skeleton className="h-24 w-full rounded-lg" />
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-40 w-full rounded-lg" />
              ))}
            </div>
          </div>
        )}

        {!isLoading && (
          <>
            {/* Failover Chain */}
            {fallbackChain.length > 0 && (
              <Card className="mb-6">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2">
                    <ArrowDown className="h-4 w-4 text-primary" />
                    Failover Chain
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2 flex-wrap">
                    {fallbackChain.map((model, index) => (
                      <div key={model} className="flex items-center gap-2">
                        <div className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 bg-surface-hover">
                          <GripVertical className="h-3 w-3 text-text-dim cursor-grab" />
                          <span className="text-xs font-mono">{String(model).split("/").pop()}</span>
                          {index === 0 && <Badge variant="default" className="text-[9px]">Primary</Badge>}
                        </div>
                        {index < fallbackChain.length - 1 && (
                          <ArrowDown className="h-3 w-3 text-text-dim" />
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Providers */}
            {providers && Array.isArray(providers) && (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {providers.map((provider) => (
                  <Card key={provider.id}>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle className="flex items-center gap-2">
                          <Cpu className="h-4 w-4 text-primary" />
                          {provider.name}
                        </CardTitle>
                        <Badge variant="secondary" className="text-[10px]">
                          {provider.models.length} models
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {(provider.models as readonly { id: string; name: string; contextWindow?: number; maxOutput?: number }[]).map((model) => {
                          const isActive = status?.primary === model.id ||
                            status?.primary === `${provider.id}/${model.id}`
                          return (
                            <div
                              key={model.id}
                              className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-xs"
                            >
                              <div>
                                <p className="font-medium">{model.name}</p>
                                {model.contextWindow && (
                                  <p className="text-text-dim">{(model.contextWindow / 1000).toFixed(0)}K context</p>
                                )}
                              </div>
                              {isActive && (
                                <Badge variant="default" className="text-[9px]">Active</Badge>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </>
        )}
      </PageContainer>

      <ModelConfigDialog
        open={configDialogOpen}
        onOpenChange={setConfigDialogOpen}
        currentDefault={status?.primary as string | undefined}
        currentFallbacks={status?.fallbacks as readonly string[] | undefined}
      />
    </DashboardShell>
  )
}
