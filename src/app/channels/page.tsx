"use client"

import { useState } from "react"
import { Search, Plus, RefreshCw, LogOut, Settings } from "lucide-react"
import { trpc } from "@/lib/trpc/client"
import { toast } from "sonner"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { PageContainer } from "@/components/layout/page-container"
import { ChannelStatusGrid } from "@/components/channels/channel-status-grid"
import { ChannelIcon, getChannelLabel } from "@/components/channels/channel-icon"
import { ChannelLoginDialog } from "@/components/channels/channel-login-dialog"
import { ChannelConfigDialog } from "@/components/channels/channel-config-dialog"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import type { ChannelType, ChannelStatus } from "@/types/channel"

const allChannelTypes: ChannelType[] = [
  "whatsapp", "telegram", "discord", "slack", "signal", "line",
  "msteams", "googlechat", "imessage", "irc", "mattermost", "matrix",
  "feishu", "zalo", "nostr", "webchat", "email", "sms",
  "twitter", "instagram", "messenger", "viber", "wechat",
]

export default function ChannelsPage() {
  const [search, setSearch] = useState("")
  const [showAll, setShowAll] = useState(false)
  const [loginDialogOpen, setLoginDialogOpen] = useState(false)
  const [configDialog, setConfigDialog] = useState<{
    open: boolean
    channel: ChannelType
    channelName: string
    config?: Record<string, unknown>
  }>({ open: false, channel: "telegram", channelName: "" })
  const [logoutDialog, setLogoutDialog] = useState<{
    open: boolean
    channel: ChannelType
    accountId: string
    displayName: string
  }>({ open: false, channel: "telegram", accountId: "", displayName: "" })

  const { data: channels, isLoading, error, refetch } = trpc.channels.list.useQuery()
  const utils = trpc.useUtils()

  const logout = trpc.channels.logout.useMutation({
    onSuccess: () => {
      toast.success(`Disconnected from ${logoutDialog.displayName}`)
      utils.channels.list.invalidate()
      setLogoutDialog((prev) => ({ ...prev, open: false }))
    },
    onError: (err) => {
      toast.error(`Logout failed: ${err.message}`)
    },
  })

  const channelList = channels ?? []
  const connectedCount = channelList.filter((c) => c.connected).length

  const filteredChannels = channelList.filter((c) =>
    c.displayName.toLowerCase().includes(search.toLowerCase()) ||
    getChannelLabel(c.channel).toLowerCase().includes(search.toLowerCase())
  )

  const unconfiguredChannels = allChannelTypes.filter(
    (type) => !channelList.some((c) => c.channel === type)
  )

  if (error) {
    return (
      <DashboardShell>
        <PageContainer title="Channels" description="Messaging channels">
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-sm text-error mb-3">Failed to load channels: {error.message}</p>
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
        title="Channels"
        description={isLoading ? "Loading channels..." : `${connectedCount} of ${channelList.length} channels connected`}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" className="gap-1.5" onClick={() => refetch()}>
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </Button>
            <Button size="sm" className="gap-1.5" onClick={() => setLoginDialogOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              Add Channel
            </Button>
          </div>
        }
      >
        {/* Search */}
        <div className="flex items-center gap-3 mb-6">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-text-dim" />
            <Input
              placeholder="Search channels..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          {!isLoading && (
            <>
              <Badge variant="success">{connectedCount} Online</Badge>
              <Badge variant="error">{channelList.length - connectedCount} Offline</Badge>
            </>
          )}
        </div>

        {/* Loading */}
        {isLoading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="rounded-lg border border-border p-4 space-y-2">
                <div className="flex items-center gap-2">
                  <Skeleton className="h-8 w-8 rounded" />
                  <Skeleton className="h-4 w-24" />
                </div>
                <Skeleton className="h-3 w-16" />
              </div>
            ))}
          </div>
        )}

        {/* Connected Channels */}
        {!isLoading && (
          <>
            <ChannelStatusGrid channels={filteredChannels} />

            {/* Per-channel actions */}
            {filteredChannels.length > 0 && (
              <div className="mt-4 space-y-2">
                {filteredChannels.map((ch) => (
                  <div
                    key={`${ch.channel}-${ch.accountId}`}
                    className="flex items-center justify-between rounded-lg border border-border px-4 py-2"
                  >
                    <div className="flex items-center gap-2">
                      <ChannelIcon channel={ch.channel} size="sm" />
                      <span className="text-sm font-medium">{ch.displayName}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Configure"
                        onClick={() =>
                          setConfigDialog({
                            open: true,
                            channel: ch.channel,
                            channelName: ch.displayName,
                            config: ch.metadata,
                          })
                        }
                      >
                        <Settings className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Logout"
                        onClick={() =>
                          setLogoutDialog({
                            open: true,
                            channel: ch.channel,
                            accountId: ch.accountId,
                            displayName: ch.displayName,
                          })
                        }
                      >
                        <LogOut className="h-3.5 w-3.5 text-text-dim hover:text-error" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* Available Channels */}
        {!isLoading && (
          <div className="mt-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-text-muted">Available Channels ({unconfiguredChannels.length})</h2>
              <Button variant="ghost" size="sm" onClick={() => setShowAll(!showAll)}>
                {showAll ? "Hide" : "Show all"}
              </Button>
            </div>
            {showAll && (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
                {unconfiguredChannels.map((channel) => (
                  <button
                    key={channel}
                    className="flex items-center gap-2 rounded-lg border border-dashed border-border p-3 text-text-muted hover:border-border-hover hover:text-text hover:bg-surface-hover transition-all text-left"
                    onClick={() => setLoginDialogOpen(true)}
                  >
                    <ChannelIcon channel={channel} />
                    <span className="text-xs">{getChannelLabel(channel)}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </PageContainer>

      <ChannelLoginDialog open={loginDialogOpen} onOpenChange={setLoginDialogOpen} />

      <ChannelConfigDialog
        open={configDialog.open}
        onOpenChange={(isOpen) => setConfigDialog((prev) => ({ ...prev, open: isOpen }))}
        channel={configDialog.channel}
        channelName={configDialog.channelName}
        currentConfig={configDialog.config}
      />

      <ConfirmDialog
        open={logoutDialog.open}
        onOpenChange={(isOpen) => setLogoutDialog((prev) => ({ ...prev, open: isOpen }))}
        title="Disconnect Channel"
        description={`Are you sure you want to disconnect "${logoutDialog.displayName}"? You can reconnect later.`}
        onConfirm={() => logout.mutate({ channel: logoutDialog.channel, accountId: logoutDialog.accountId })}
        confirmLabel="Disconnect"
        isPending={logout.isPending}
      />
    </DashboardShell>
  )
}
