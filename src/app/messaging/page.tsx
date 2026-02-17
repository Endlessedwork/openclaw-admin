"use client"

import { Send } from "lucide-react"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { PageContainer } from "@/components/layout/page-container"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { MessageComposer } from "@/components/messaging/message-composer"

export default function MessagingPage() {
  return (
    <DashboardShell>
      <PageContainer
        title="Messaging"
        description="Send messages directly to agents"
      >
        <div className="max-w-2xl">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2">
                <Send className="h-4 w-4 text-primary" />
                Compose Message
              </CardTitle>
            </CardHeader>
            <CardContent>
              <MessageComposer />
            </CardContent>
          </Card>
        </div>
      </PageContainer>
    </DashboardShell>
  )
}
