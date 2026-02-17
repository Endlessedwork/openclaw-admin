"use client"

import { useState } from "react"
import { Clock, Plus, Play, Pause, Trash2, History } from "lucide-react"
import { trpc } from "@/lib/trpc/client"
import { toast } from "sonner"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { PageContainer } from "@/components/layout/page-container"
import { CronCreateDialog } from "@/components/cron/cron-create-dialog"
import { CronHistoryDialog } from "@/components/cron/cron-history-dialog"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState } from "@/components/shared/empty-state"
import type { CronJob } from "@/types/cron"
import { formatDistanceToNow } from "date-fns"

function formatSchedule(schedule: CronJob["schedule"]): string {
  if (schedule.kind === "cron") return schedule.expression
  if (schedule.kind === "every") {
    const minutes = schedule.intervalMs / 60000
    return minutes >= 60 ? `Every ${Math.floor(minutes / 60)}h` : `Every ${minutes}m`
  }
  return `Once at ${schedule.timestamp}`
}

export default function CronPage() {
  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [historyDialog, setHistoryDialog] = useState({ open: false, jobId: "", jobName: "" })
  const [deleteDialog, setDeleteDialog] = useState({ open: false, jobId: "", jobName: "" })

  const { data: jobs, isLoading, error, refetch } = trpc.cron.list.useQuery()
  const utils = trpc.useUtils()

  const runNow = trpc.cron.runNow.useMutation({
    onSuccess: (_, vars) => {
      toast.success("Job triggered successfully")
      utils.cron.list.invalidate()
    },
    onError: (err) => {
      toast.error(`Failed to trigger job: ${err.message}`)
    },
  })

  const toggle = trpc.cron.toggle.useMutation({
    onSuccess: () => {
      utils.cron.list.invalidate()
    },
    onError: (err) => {
      toast.error(`Failed to toggle job: ${err.message}`)
    },
  })

  const deleteJob = trpc.cron.delete.useMutation({
    onSuccess: () => {
      toast.success(`Job "${deleteDialog.jobName}" deleted`)
      utils.cron.list.invalidate()
      setDeleteDialog((prev) => ({ ...prev, open: false }))
    },
    onError: (err) => {
      toast.error(`Failed to delete job: ${err.message}`)
    },
  })

  if (error) {
    return (
      <DashboardShell>
        <PageContainer title="Cron Jobs" description="Scheduled automation tasks">
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-sm text-error mb-3">Failed to load cron jobs: {error.message}</p>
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
        title="Cron Jobs"
        description="Scheduled automation tasks"
        actions={
          <Button size="sm" className="gap-1.5" onClick={() => setCreateDialogOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            Create Job
          </Button>
        }
      >
        {/* Loading */}
        {isLoading && (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="rounded-lg border border-border p-4">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-10 w-10 rounded-lg" />
                  <div className="space-y-1.5 flex-1">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-48" />
                  </div>
                  <Skeleton className="h-8 w-24" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Jobs List */}
        {!isLoading && jobs && jobs.length > 0 && (
          <div className="space-y-3">
            {jobs.map((job) => (
              <Card key={job.id} className={!job.enabled ? "opacity-60" : undefined}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-muted">
                        <Clock className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold">{job.name}</p>
                          <Badge variant={job.enabled ? "success" : "secondary"} className="text-[10px]">
                            {job.enabled ? "Active" : "Disabled"}
                          </Badge>
                          {job.agentId && (
                            <Badge variant="info" className="text-[10px]">
                              {job.agentId}
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-text-muted mt-0.5 max-w-md truncate">{job.message}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-6">
                      <div className="text-right hidden sm:block">
                        <p className="text-xs font-mono text-primary">{formatSchedule(job.schedule)}</p>
                        {job.lastRun && (
                          <p className="text-[10px] text-text-dim">
                            Last: {formatDistanceToNow(new Date(job.lastRun), { addSuffix: true })}
                          </p>
                        )}
                        <p className="text-[10px] text-text-dim">{job.runCount} runs</p>
                      </div>

                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label="Run now"
                          disabled={runNow.isPending}
                          onClick={() => runNow.mutate({ jobId: job.id })}
                        >
                          <Play className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={job.enabled ? "Disable" : "Enable"}
                          disabled={toggle.isPending}
                          onClick={() => toggle.mutate({ jobId: job.id, enabled: !job.enabled })}
                        >
                          <Pause className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label="View history"
                          onClick={() => setHistoryDialog({ open: true, jobId: job.id, jobName: job.name })}
                        >
                          <History className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label="Delete"
                          onClick={() => setDeleteDialog({ open: true, jobId: job.id, jobName: job.name })}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-text-dim hover:text-error" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {!isLoading && jobs && jobs.length === 0 && (
          <EmptyState
            icon={Clock}
            title="No cron jobs"
            description="Create your first scheduled automation task."
            action={
              <Button size="sm" className="gap-1.5" onClick={() => setCreateDialogOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                Create Job
              </Button>
            }
          />
        )}
      </PageContainer>

      <CronCreateDialog open={createDialogOpen} onOpenChange={setCreateDialogOpen} />

      <CronHistoryDialog
        open={historyDialog.open}
        onOpenChange={(isOpen) => setHistoryDialog((prev) => ({ ...prev, open: isOpen }))}
        jobId={historyDialog.jobId}
        jobName={historyDialog.jobName}
      />

      <ConfirmDialog
        open={deleteDialog.open}
        onOpenChange={(isOpen) => setDeleteDialog((prev) => ({ ...prev, open: isOpen }))}
        title="Delete Cron Job"
        description={`Are you sure you want to delete "${deleteDialog.jobName}"? This action cannot be undone.`}
        onConfirm={() => deleteJob.mutate({ jobId: deleteDialog.jobId })}
        confirmLabel="Delete"
        isPending={deleteJob.isPending}
      />
    </DashboardShell>
  )
}
