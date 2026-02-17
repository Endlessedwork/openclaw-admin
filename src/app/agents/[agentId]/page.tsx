"use client"

import { use, useState } from "react"
import { useRouter } from "next/navigation"
import { Bot, ArrowLeft, Settings, MessageSquare, Activity } from "lucide-react"
import { trpc } from "@/lib/trpc/client"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { PageContainer } from "@/components/layout/page-container"
import { AgentSendMessageDialog } from "@/components/agents/agent-send-message-dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Skeleton } from "@/components/ui/skeleton"
import { StatusIndicator } from "@/components/shared/status-indicator"

interface AgentDetailPageProps {
  readonly params: Promise<{ agentId: string }>
}

export default function AgentDetailPage({ params }: AgentDetailPageProps) {
  const { agentId } = use(params)
  const router = useRouter()
  const [messageDialogOpen, setMessageDialogOpen] = useState(false)

  const { data: agent, isLoading, error, refetch } = trpc.agents.get.useQuery({ agentId })

  if (error) {
    return (
      <DashboardShell>
        <PageContainer title="Agent Detail" description="">
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-sm text-error mb-3">Failed to load agent: {error.message}</p>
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
          <div className="space-y-4">
            <Skeleton className="h-8 w-48" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-32 w-full rounded-lg" />
              ))}
            </div>
          </div>
        </PageContainer>
      </DashboardShell>
    )
  }

  if (!agent) return null

  return (
    <DashboardShell>
      <PageContainer
        title=""
        description=""
        actions={
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => router.push("/agents")} className="gap-1.5">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </Button>
            <Button size="sm" className="gap-1.5" onClick={() => setMessageDialogOpen(true)}>
              <MessageSquare className="h-3.5 w-3.5" />
              Send Message
            </Button>
          </div>
        }
      >
        {/* Agent Header */}
        <div className="flex items-center gap-4 mb-6">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-surface-hover text-2xl">
            {agent.identity?.emoji ?? <Bot className="h-7 w-7 text-text-muted" />}
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-bold">{agent.identity?.name ?? agent.id}</h1>
              <Badge
                variant={agent.status === "running" ? "success" : agent.status === "error" ? "error" : "secondary"}
                className="capitalize"
              >
                <StatusIndicator
                  status={agent.status === "running" ? "success" : agent.status === "error" ? "error" : "default"}
                  size="sm"
                  pulse={agent.status === "running"}
                />
                <span className="ml-1">{agent.status}</span>
              </Badge>
              {agent.isDefault && <Badge variant="default">Default</Badge>}
            </div>
            <p className="text-sm text-text-muted font-mono mt-0.5">{agent.id}</p>
          </div>
        </div>

        <Tabs defaultValue="overview">
          <TabsList>
            <TabsTrigger value="overview">
              <Activity className="h-3.5 w-3.5 mr-1.5" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="config">
              <Settings className="h-3.5 w-3.5 mr-1.5" />
              Config
            </TabsTrigger>
            <TabsTrigger value="sessions">
              <MessageSquare className="h-3.5 w-3.5 mr-1.5" />
              Sessions
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="mt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Status</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold capitalize">{agent.status}</p>
                  <p className="text-xs text-text-muted mt-1">{agent.activeSessions} active sessions</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Model</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm font-mono">{agent.model}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Workspace</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm font-mono text-text-muted truncate">{agent.workspace}</p>
                </CardContent>
              </Card>
            </div>

            {/* Tools & Skills */}
            {"tools" in agent && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Tools ({(agent as { tools: readonly string[] }).tools.length})</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-1.5">
                      {(agent as { tools: readonly string[] }).tools.map((tool) => (
                        <Badge key={tool} variant="secondary" className="text-[10px]">{tool}</Badge>
                      ))}
                      {(agent as { tools: readonly string[] }).tools.length === 0 && (
                        <p className="text-xs text-text-dim">No tools configured</p>
                      )}
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Skills ({(agent as { skills: readonly string[] }).skills.length})</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-1.5">
                      {(agent as { skills: readonly string[] }).skills.map((skill) => (
                        <Badge key={skill} variant="secondary" className="text-[10px]">{skill}</Badge>
                      ))}
                      {(agent as { skills: readonly string[] }).skills.length === 0 && (
                        <p className="text-xs text-text-dim">No skills configured</p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </TabsContent>

          <TabsContent value="config" className="mt-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Agent Configuration</CardTitle>
              </CardHeader>
              <CardContent>
                {"config" in agent ? (
                  <pre className="text-xs font-mono text-text-muted bg-background rounded-lg border border-border p-4 overflow-auto max-h-[400px]">
                    {JSON.stringify((agent as { config: Record<string, unknown> }).config, null, 2)}
                  </pre>
                ) : (
                  <p className="text-xs text-text-dim">No configuration available</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="sessions" className="mt-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Active Sessions</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-text-muted">
                  {agent.activeSessions} active session{agent.activeSessions !== 1 ? "s" : ""}
                </p>
                {agent.lastActivity && (
                  <p className="text-xs text-text-dim mt-1">
                    Last activity: {new Date(agent.lastActivity).toLocaleString()}
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </PageContainer>

      <AgentSendMessageDialog
        open={messageDialogOpen}
        onOpenChange={setMessageDialogOpen}
        agentId={agentId}
        agentName={agent.identity?.name ?? agent.id}
      />
    </DashboardShell>
  )
}
