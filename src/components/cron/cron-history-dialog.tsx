"use client"

import { trpc } from "@/lib/trpc/client"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ui/button"
import { formatDistanceToNow } from "date-fns"

interface CronHistoryDialogProps {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly jobId: string
  readonly jobName: string
}

const statusVariant: Record<string, "success" | "error" | "warning" | "secondary"> = {
  success: "success",
  error: "error",
  timeout: "warning",
  running: "secondary",
}

export function CronHistoryDialog({
  open,
  onOpenChange,
  jobId,
  jobName,
}: CronHistoryDialogProps) {
  const { data: history, isLoading, error, refetch } = trpc.cron.history.useQuery(
    { jobId },
    { enabled: open }
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Run History: {jobName}</DialogTitle>
          <DialogDescription>Recent execution history for this cron job.</DialogDescription>
        </DialogHeader>

        <div className="max-h-[400px] overflow-auto space-y-2">
          {isLoading && (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full rounded" />
              ))}
            </div>
          )}

          {error && (
            <div className="text-center py-6">
              <p className="text-sm text-error mb-2">Failed to load history</p>
              <Button variant="secondary" size="sm" onClick={() => refetch()}>
                Retry
              </Button>
            </div>
          )}

          {!isLoading && !error && history && history.length === 0 && (
            <p className="text-sm text-text-muted text-center py-6">No run history yet.</p>
          )}

          {history?.map((run) => (
            <div
              key={run.id}
              className="flex items-center justify-between rounded-lg border border-border px-3 py-2"
            >
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant={statusVariant[run.status] ?? "secondary"} className="text-[10px] capitalize">
                    {run.status}
                  </Badge>
                  <span className="text-xs text-text-muted">
                    {formatDistanceToNow(new Date(run.startedAt), { addSuffix: true })}
                  </span>
                </div>
                {run.error && (
                  <p className="text-[10px] text-error mt-0.5 truncate max-w-[300px]">{run.error}</p>
                )}
              </div>
              {run.duration != null && (
                <span className="text-[10px] text-text-dim font-mono">
                  {run.duration}ms
                </span>
              )}
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
