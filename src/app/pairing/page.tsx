"use client"

import { Link2, RefreshCw, Check } from "lucide-react"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { PageContainer } from "@/components/layout/page-container"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { trpc } from "@/lib/trpc/client"
import { toast } from "sonner"

function PairingSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="h-16" />
      ))}
    </div>
  )
}

export default function PairingPage() {
  const devicesQuery = trpc.devices.list.useQuery(undefined, {
    retry: false,
  })
  const utils = trpc.useUtils()

  const approveMutation = trpc.devices.approve.useMutation({
    onSuccess: () => {
      utils.devices.list.invalidate()
      toast.success("อนุมัติอุปกรณ์แล้วค่ะ")
    },
    onError: (error) => {
      toast.error(`อนุมัติไม่สำเร็จ: ${error.message}`)
    },
  })

  if (devicesQuery.isLoading) {
    return (
      <DashboardShell>
        <PageContainer title="Pairing" description="Device pairing and approval queue">
          <PairingSkeleton />
        </PageContainer>
      </DashboardShell>
    )
  }

  if (devicesQuery.isError) {
    return (
      <DashboardShell>
        <PageContainer title="Pairing" description="Device pairing and approval queue">
          <Card className="p-8 text-center">
            <Link2 className="h-8 w-8 text-text-dim mx-auto mb-3" />
            <p className="text-sm text-text-muted mb-3">
              Unable to load devices
            </p>
            <p className="text-xs text-text-dim mb-4">
              {devicesQuery.error.message}
            </p>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => devicesQuery.refetch()}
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

  const devices = devicesQuery.data ?? []

  return (
    <DashboardShell>
      <PageContainer
        title="Pairing"
        description="Device pairing and approval queue"
        actions={
          <div className="flex items-center gap-2">
            <Badge variant="secondary">{devices.length} devices</Badge>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => devicesQuery.refetch()}
              className="gap-1.5"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </Button>
          </div>
        }
      >
        {devices.length === 0 ? (
          <Card className="p-8 text-center">
            <Link2 className="h-8 w-8 text-text-dim mx-auto mb-3" />
            <p className="text-sm text-text-muted">No devices in the queue</p>
          </Card>
        ) : (
          <div className="space-y-3">
            {devices.map((device, index) => {
              const id = device.requestId ?? `device-${index}`
              const requestId = device.requestId ?? id
              const name = device.name ?? id
              const deviceStatus = device.status ?? "unknown"
              const isPending = deviceStatus === "pending"

              return (
                <Card key={id} className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Link2 className="h-4 w-4 text-primary shrink-0" />
                      <div>
                        <p className="text-sm font-medium">{name}</p>
                        <p className="text-xs text-text-muted font-mono">{id}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          deviceStatus === "approved"
                            ? "success"
                            : isPending
                              ? "warning"
                              : "secondary"
                        }
                        className="text-[10px] capitalize"
                      >
                        {deviceStatus}
                      </Badge>
                      {isPending && (
                        <Button
                          size="sm"
                          onClick={() => approveMutation.mutate({ requestId })}
                          disabled={approveMutation.isPending}
                          className="gap-1.5"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Approve
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              )
            })}
          </div>
        )}
      </PageContainer>
    </DashboardShell>
  )
}
