"use client"

import { Sparkles, RefreshCw } from "lucide-react"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { PageContainer } from "@/components/layout/page-container"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Skeleton } from "@/components/ui/skeleton"
import { trpc } from "@/lib/trpc/client"
import { toast } from "sonner"

function SkillsSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} className="h-28" />
      ))}
    </div>
  )
}

export default function SkillsPage() {
  const skillsQuery = trpc.skills.list.useQuery()
  const utils = trpc.useUtils()

  const toggleMutation = trpc.skills.toggle.useMutation({
    onSuccess: () => {
      utils.skills.list.invalidate()
      toast.success("อัปเดตสถานะ Skill แล้วค่ะ")
    },
    onError: (error) => {
      toast.error(`เกิดข้อผิดพลาด: ${error.message}`)
    },
  })

  if (skillsQuery.isLoading) {
    return (
      <DashboardShell>
        <PageContainer title="Skills" description="Manage agent skills and capabilities">
          <SkillsSkeleton />
        </PageContainer>
      </DashboardShell>
    )
  }

  if (skillsQuery.isError) {
    return (
      <DashboardShell>
        <PageContainer title="Skills" description="Manage agent skills and capabilities">
          <Card className="p-8 text-center">
            <p className="text-sm text-text-muted mb-3">Failed to load skills</p>
            <p className="text-xs text-text-dim mb-4">{skillsQuery.error.message}</p>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => skillsQuery.refetch()}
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

  const skills = skillsQuery.data ?? []

  return (
    <DashboardShell>
      <PageContainer
        title="Skills"
        description="Manage agent skills and capabilities"
        actions={
          <Badge variant="secondary">{skills.length} skills</Badge>
        }
      >
        {skills.length === 0 ? (
          <Card className="p-8 text-center">
            <Sparkles className="h-8 w-8 text-text-dim mx-auto mb-3" />
            <p className="text-sm text-text-muted">No skills configured yet</p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {skills.map((skill) => (
              <Card key={skill.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Sparkles className="h-4 w-4 text-primary shrink-0" />
                      <h3 className="text-sm font-medium truncate">{skill.name}</h3>
                    </div>
                    {skill.description && (
                      <p className="text-xs text-text-muted line-clamp-2 ml-6">
                        {skill.description}
                      </p>
                    )}
                  </div>
                  <Switch
                    checked={skill.enabled}
                    onCheckedChange={(enabled) =>
                      toggleMutation.mutate({ skillId: skill.id, enabled })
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
