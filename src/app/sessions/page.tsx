"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { MessageSquare, Search, Trash2, ExternalLink } from "lucide-react"
import { trpc } from "@/lib/trpc/client"
import { toast } from "sonner"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { PageContainer } from "@/components/layout/page-container"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState } from "@/components/shared/empty-state"
import { StatusIndicator } from "@/components/shared/status-indicator"
import { ChannelIcon } from "@/components/channels/channel-icon"
import { formatDistanceToNow } from "date-fns"

export default function SessionsPage() {
  const router = useRouter()
  const [search, setSearch] = useState("")
  const [deleteDialog, setDeleteDialog] = useState({ open: false, sessionKey: "", label: "" })

  const { data: sessions, isLoading, error, refetch } = trpc.sessions.list.useQuery({})
  const utils = trpc.useUtils()

  const deleteSession = trpc.sessions.delete.useMutation({
    onSuccess: () => {
      toast.success("Session deleted")
      utils.sessions.list.invalidate()
      setDeleteDialog((prev) => ({ ...prev, open: false }))
    },
    onError: (err) => {
      toast.error(`Failed to delete session: ${err.message}`)
    },
  })

  const sessionList = sessions ?? []
  const filteredSessions = sessionList.filter((s) =>
    s.key.toLowerCase().includes(search.toLowerCase()) ||
    s.agentId.toLowerCase().includes(search.toLowerCase()) ||
    (s.peer ?? "").toLowerCase().includes(search.toLowerCase())
  )

  if (error) {
    return (
      <DashboardShell>
        <PageContainer title="Sessions" description="Active sessions">
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-sm text-error mb-3">Failed to load sessions: {error.message}</p>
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
        title="Sessions"
        description={isLoading ? "Loading sessions..." : `${sessionList.length} active sessions`}
      >
        <div className="flex items-center gap-3 mb-6">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-text-dim" />
            <Input
              placeholder="Search sessions..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>

        {/* Loading */}
        {isLoading && (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="rounded-lg border border-border p-4">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-3 w-3 rounded-full" />
                  <div className="space-y-1.5 flex-1">
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-3 w-32" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Sessions list */}
        {!isLoading && (
          <div className="space-y-2">
            {filteredSessions.map((session) => (
              <Card
                key={session.key}
                className="hover:border-border-hover transition-colors cursor-pointer"
                onClick={() => router.push(`/sessions/${encodeURIComponent(session.key)}`)}
              >
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <StatusIndicator
                        status={session.status === "active" ? "success" : "default"}
                        pulse={session.status === "active"}
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-mono font-medium">{session.key}</p>
                          {session.channel && (
                            <ChannelIcon channel={session.channel as never} size="sm" />
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <Badge variant="info" className="text-[10px]">{session.agentId}</Badge>
                          <span className="text-xs text-text-muted">
                            {session.messageCount} messages
                          </span>
                          <span className="text-xs text-text-dim">
                            Last: {formatDistanceToNow(new Date(session.lastMessageAt), { addSuffix: true })}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="View session"
                        onClick={(e) => {
                          e.stopPropagation()
                          router.push(`/sessions/${encodeURIComponent(session.key)}`)
                        }}
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Delete session"
                        onClick={(e) => {
                          e.stopPropagation()
                          setDeleteDialog({ open: true, sessionKey: session.key, label: session.key })
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-text-dim hover:text-error" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}

            {filteredSessions.length === 0 && (
              <EmptyState
                icon={MessageSquare}
                title="No sessions found"
                description="No sessions match your search criteria."
              />
            )}
          </div>
        )}
      </PageContainer>

      <ConfirmDialog
        open={deleteDialog.open}
        onOpenChange={(isOpen) => setDeleteDialog((prev) => ({ ...prev, open: isOpen }))}
        title="Delete Session"
        description={`Are you sure you want to delete session "${deleteDialog.label}"? All messages will be lost.`}
        onConfirm={() => deleteSession.mutate({ sessionKey: deleteDialog.sessionKey })}
        confirmLabel="Delete"
        isPending={deleteSession.isPending}
      />
    </DashboardShell>
  )
}
