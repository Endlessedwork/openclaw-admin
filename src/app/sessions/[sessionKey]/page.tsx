"use client"

import { use, useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft, Send, Trash2, User, Bot, Wrench, Shield } from "lucide-react"
import { trpc } from "@/lib/trpc/client"
import { toast } from "sonner"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { PageContainer } from "@/components/layout/page-container"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Skeleton } from "@/components/ui/skeleton"
import { StatusIndicator } from "@/components/shared/status-indicator"
import { cn } from "@/lib/utils/cn"

interface SessionDetailPageProps {
  readonly params: Promise<{ sessionKey: string }>
}

const roleIcon = {
  user: User,
  assistant: Bot,
  system: Shield,
  tool: Wrench,
}

const roleBg = {
  user: "bg-primary-muted",
  assistant: "bg-surface-hover",
  system: "bg-warning-muted",
  tool: "bg-secondary-muted",
}

export default function SessionDetailPage({ params }: SessionDetailPageProps) {
  const { sessionKey } = use(params)
  const decodedKey = decodeURIComponent(sessionKey)
  const router = useRouter()
  const [message, setMessage] = useState("")
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)

  const { data: session, isLoading, error, refetch } = trpc.sessions.get.useQuery({ sessionKey: decodedKey })
  const utils = trpc.useUtils()

  const sendMessage = trpc.sessions.send.useMutation({
    onSuccess: () => {
      toast.success("Message sent")
      setMessage("")
      utils.sessions.get.invalidate({ sessionKey: decodedKey })
    },
    onError: (err) => {
      toast.error(`Failed to send: ${err.message}`)
    },
  })

  const deleteSession = trpc.sessions.delete.useMutation({
    onSuccess: () => {
      toast.success("Session deleted")
      router.push("/sessions")
    },
    onError: (err) => {
      toast.error(`Failed to delete: ${err.message}`)
    },
  })

  if (error) {
    return (
      <DashboardShell>
        <PageContainer title="Session" description="">
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-sm text-error mb-3">Failed to load session: {error.message}</p>
            <Button variant="secondary" size="sm" onClick={() => refetch()}>
              Retry
            </Button>
          </div>
        </PageContainer>
      </DashboardShell>
    )
  }

  if (isLoading) {
    return (
      <DashboardShell>
        <PageContainer title="" description="">
          <div className="space-y-3">
            <Skeleton className="h-8 w-64" />
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full rounded-lg" />
            ))}
          </div>
        </PageContainer>
      </DashboardShell>
    )
  }

  if (!session) return null

  return (
    <DashboardShell>
      <PageContainer
        title=""
        description=""
        actions={
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => router.push("/sessions")} className="gap-1.5">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </Button>
            <Button
              variant="secondary"
              size="sm"
              className="gap-1.5 text-error hover:text-error"
              onClick={() => setDeleteDialogOpen(true)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </Button>
          </div>
        }
      >
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <StatusIndicator
            status={session.status === "active" ? "success" : "default"}
            pulse={session.status === "active"}
          />
          <div>
            <h1 className="text-lg font-bold font-mono">{session.key}</h1>
            <div className="flex items-center gap-2 mt-0.5">
              <Badge variant="info" className="text-[10px]">{session.agentId}</Badge>
              <span className="text-xs text-text-muted">{session.messageCount} messages</span>
              <span className="text-xs text-text-dim capitalize">{session.status}</span>
            </div>
          </div>
        </div>

        {/* Messages */}
        <div className="space-y-3 mb-6 max-h-[500px] overflow-auto">
          {"messages" in session &&
            (session as { messages: readonly { role: string; content: string; timestamp: string }[] }).messages.map((msg, i) => {
              const Icon = roleIcon[msg.role as keyof typeof roleIcon] ?? User
              return (
                <div key={i} className={cn("rounded-lg p-3 text-sm", roleBg[msg.role as keyof typeof roleBg] ?? "bg-surface-hover")}>
                  <div className="flex items-center gap-2 mb-1">
                    <Icon className="h-3.5 w-3.5 text-text-muted" />
                    <span className="text-xs font-medium capitalize text-text-muted">{msg.role}</span>
                    <span className="text-[10px] text-text-dim">
                      {new Date(msg.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <p className="text-text whitespace-pre-wrap">{msg.content}</p>
                </div>
              )
            })}
        </div>

        {/* Send Message */}
        <Card>
          <CardContent className="p-4">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (!message.trim()) return
                sendMessage.mutate({ sessionKey: decodedKey, message: message.trim() })
              }}
              className="flex gap-3"
            >
              <Textarea
                placeholder="Type a message..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={2}
                className="resize-none flex-1"
              />
              <Button type="submit" disabled={sendMessage.isPending || !message.trim()} className="gap-1.5">
                <Send className="h-3.5 w-3.5" />
                Send
              </Button>
            </form>
          </CardContent>
        </Card>
      </PageContainer>

      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Delete Session"
        description={`Are you sure you want to delete session "${decodedKey}"? All messages will be permanently lost.`}
        onConfirm={() => deleteSession.mutate({ sessionKey: decodedKey })}
        confirmLabel="Delete"
        isPending={deleteSession.isPending}
      />
    </DashboardShell>
  )
}
