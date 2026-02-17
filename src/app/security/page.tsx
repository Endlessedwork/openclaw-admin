"use client"

import { useState } from "react"
import { Shield, RefreshCw } from "lucide-react"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { PageContainer } from "@/components/layout/page-container"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { trpc } from "@/lib/trpc/client"

function AuditSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 8 }, (_, i) => (
        <Skeleton key={i} className="h-12" />
      ))}
    </div>
  )
}

export default function SecurityPage() {
  const [actionFilter, setActionFilter] = useState<string>("")
  const [statusFilter, setStatusFilter] = useState("")

  const actionsQuery = trpc.audit.actions.useQuery()

  const statusValue = statusFilter === "success" || statusFilter === "error" ? statusFilter : undefined
  const auditQuery = trpc.audit.list.useQuery({
    limit: 100,
    ...(actionFilter && actionFilter !== "__all__" ? { action: actionFilter } : {}),
    ...(statusValue ? { status: statusValue } : {}),
  })

  const actions = actionsQuery.data ?? []
  const logs = auditQuery.data ?? []

  return (
    <DashboardShell>
      <PageContainer
        title="Security"
        description="Audit logs and security events"
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => auditQuery.refetch()}
            className="gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
        }
      >
        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <div className="w-48">
            <Select value={actionFilter} onValueChange={setActionFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by action" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">All actions</SelectItem>
                {actions.map((action) => (
                  <SelectItem key={action} value={action}>
                    {action}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="w-48">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">All statuses</SelectItem>
                <SelectItem value="success">Success</SelectItem>
                <SelectItem value="error">Error</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Audit Table */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-primary" />
              Audit Logs
              {Array.isArray(logs) && (
                <Badge variant="secondary" className="ml-2">
                  {logs.length}
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {auditQuery.isLoading ? (
              <AuditSkeleton />
            ) : auditQuery.isError ? (
              <div className="text-center py-6">
                <p className="text-sm text-text-muted mb-3">Failed to load audit logs</p>
                <p className="text-xs text-text-dim mb-4">{auditQuery.error.message}</p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => auditQuery.refetch()}
                  className="gap-1.5"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Retry
                </Button>
              </div>
            ) : !Array.isArray(logs) || logs.length === 0 ? (
              <div className="text-center py-8">
                <Shield className="h-8 w-8 text-text-dim mx-auto mb-3" />
                <p className="text-sm text-text-muted">No audit logs found</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left">
                      <th className="pb-2 pr-4 text-xs font-medium text-text-muted">Timestamp</th>
                      <th className="pb-2 pr-4 text-xs font-medium text-text-muted">Action</th>
                      <th className="pb-2 pr-4 text-xs font-medium text-text-muted">Target</th>
                      <th className="pb-2 pr-4 text-xs font-medium text-text-muted">Status</th>
                      <th className="pb-2 text-xs font-medium text-text-muted">Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {logs.map((log, index) => (
                      <tr
                        key={log.id ?? index}
                        className="border-b border-border/50 last:border-0"
                      >
                        <td className="py-2.5 pr-4 text-xs text-text-muted font-mono whitespace-nowrap">
                          {log.createdAt
                            ? new Date(log.createdAt).toLocaleString()
                            : "—"}
                        </td>
                        <td className="py-2.5 pr-4">
                          <Badge variant="secondary" className="text-[10px]">
                            {log.action ?? "—"}
                          </Badge>
                        </td>
                        <td className="py-2.5 pr-4 text-xs text-text-muted truncate max-w-[200px]">
                          {log.target ?? "—"}
                        </td>
                        <td className="py-2.5 pr-4">
                          <Badge
                            variant={log.status === "success" ? "success" : "error"}
                            className="text-[10px]"
                          >
                            {log.status ?? "—"}
                          </Badge>
                        </td>
                        <td className="py-2.5 text-xs text-text-dim truncate max-w-[300px]">
                          {log.details
                            ? typeof log.details === "string"
                              ? log.details
                              : JSON.stringify(log.details)
                            : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </PageContainer>
    </DashboardShell>
  )
}
