"use client"

import { useState } from "react"
import { Settings, RotateCcw, Shield, Key, Server, Plug } from "lucide-react"
import { trpc } from "@/lib/trpc/client"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { PageContainer } from "@/components/layout/page-container"
import { ConfigEditor } from "@/components/config/config-editor"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils/cn"

const tabs = [
  { id: "gateway", label: "Gateway", icon: Server },
  { id: "credentials", label: "Credentials", icon: Key },
  { id: "security", label: "Security", icon: Shield },
  { id: "plugins", label: "Plugins", icon: Plug },
] as const

type TabId = typeof tabs[number]["id"]

export default function ConfigPage() {
  const [activeTab, setActiveTab] = useState<TabId>("gateway")

  const { data: config, isLoading, error, refetch } = trpc.config.get.useQuery({ path: undefined })

  const configText = config ? JSON.stringify(config, null, 2) : "{}"

  if (error) {
    return (
      <DashboardShell>
        <PageContainer title="Configuration" description="Gateway and system configuration">
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-sm text-error mb-3">Failed to load configuration: {error.message}</p>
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
        title="Configuration"
        description="Gateway and system configuration"
        actions={
          <Button variant="secondary" size="sm" className="gap-1.5" onClick={() => refetch()}>
            <RotateCcw className="h-3.5 w-3.5" />
            Reload
          </Button>
        }
      >
        {/* Tabs */}
        <div className="flex items-center gap-1 border-b border-border mb-6 pb-px">
          {tabs.map((tab) => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-2 text-sm font-medium border-b-2 transition-colors -mb-px",
                  activeTab === tab.id
                    ? "border-primary text-primary"
                    : "border-transparent text-text-muted hover:text-text"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* Loading */}
        {isLoading && (
          <Card>
            <CardContent className="p-6">
              <div className="space-y-3">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-[300px] w-full rounded-lg" />
              </div>
            </CardContent>
          </Card>
        )}

        {/* Config Editor */}
        {!isLoading && (
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-4 w-4 text-primary" />
                  openclaw.json
                </CardTitle>
                <Badge variant="secondary" className="text-[10px]">JSON</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <ConfigEditor initialValue={configText} />
              <p className="text-xs text-text-dim mt-3">
                Edit the configuration above and click Save to apply changes. The gateway will hot-reload automatically.
              </p>
            </CardContent>
          </Card>
        )}
      </PageContainer>
    </DashboardShell>
  )
}
