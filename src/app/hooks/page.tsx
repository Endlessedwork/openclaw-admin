"use client"

import { Webhook, RefreshCw } from "lucide-react"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { PageContainer } from "@/components/layout/page-container"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Skeleton } from "@/components/ui/skeleton"
import { trpc } from "@/lib/trpc/client"
import { toast } from "sonner"

function HooksSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} className="h-28" />
      ))}
    </div>
  )
}

export default function HooksPage() {
  const hooksQuery = trpc.hooks.list.useQuery()
  const utils = trpc.useUtils()

  const toggleMutation = trpc.hooks.toggle.useMutation({
    onSuccess: () => {
      utils.hooks.list.invalidate()
      toast.success("อัปเดตสถานะ Hook แล้วค่ะ")
    },
    onError: (error) => {
      toast.error(`เกิดข้อผิดพลาด: ${error.message}`)
    },
  })

  if (hooksQuery.isLoading) {
    return (
      <DashboardShell>
        <PageContainer title="Hooks" description="Event hooks and automation triggers">
          <HooksSkeleton />
        </PageContainer>
      </DashboardShell>
    )
  }

  if (hooksQuery.isError) {
    return (
      <DashboardShell>
        <PageContainer title="Hooks" description="Event hooks and automation triggers">
          <Card className="p-8 text-center">
            <p className="text-sm text-text-muted mb-3">Failed to load hooks</p>
            <p className="text-xs text-text-dim mb-4">{hooksQuery.error.message}</p>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => hooksQuery.refetch()}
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

  const hooks = hooksQuery.data ?? []

  return (
    <DashboardShell>
      <PageContainer
        title="Hooks"
        description="Event hooks and automation triggers"
        actions={
          <Badge variant="secondary">{hooks.length} hooks</Badge>
        }
      >
        {hooks.length === 0 ? (
          <Card className="p-8 text-center">
            <Webhook className="h-8 w-8 text-text-dim mx-auto mb-3" />
            <p className="text-sm text-text-muted">No hooks configured yet</p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {hooks.map((hook) => (
              <Card key={hook.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Webhook className="h-4 w-4 text-primary shrink-0" />
                      <h3 className="text-sm font-medium truncate">{hook.name}</h3>
                    </div>
                    {hook.event && (
                      <div className="ml-6">
                        <Badge variant="secondary" className="text-[10px]">
                          {hook.event}
                        </Badge>
                      </div>
                    )}
                  </div>
                  <Switch
                    checked={hook.enabled}
                    onCheckedChange={(enabled) =>
                      toggleMutation.mutate({ hookId: hook.id, enabled })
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
