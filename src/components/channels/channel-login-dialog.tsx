"use client"

import { useState } from "react"
import { trpc } from "@/lib/trpc/client"
import { toast } from "sonner"
import { FormDialog } from "@/components/shared/form-dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { ChannelType } from "@/types/channel"

interface ChannelLoginDialogProps {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
}

const channelOptions: readonly ChannelType[] = [
  "whatsapp", "telegram", "discord", "slack", "signal", "line",
  "msteams", "googlechat", "irc", "matrix", "webchat", "email", "sms",
]

export function ChannelLoginDialog({ open, onOpenChange }: ChannelLoginDialogProps) {
  const [channel, setChannel] = useState<ChannelType>("telegram")
  const [accountId, setAccountId] = useState("")
  const utils = trpc.useUtils()

  const login = trpc.channels.login.useMutation({
    onSuccess: () => {
      toast.success(`Logged in to ${channel}`)
      utils.channels.list.invalidate()
      setChannel("telegram")
      setAccountId("")
      onOpenChange(false)
    },
    onError: (error) => {
      toast.error(`Login failed: ${error.message}`)
    },
  })

  const handleSubmit = () => {
    login.mutate({
      channel,
      ...(accountId.trim() ? { accountId: accountId.trim() } : {}),
    })
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          setChannel("telegram")
          setAccountId("")
        }
        onOpenChange(isOpen)
      }}
      title="Login to Channel"
      description="Connect a new messaging channel."
      onSubmit={handleSubmit}
      submitLabel="Login"
      isPending={login.isPending}
    >
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="channel">Channel</Label>
          <Select value={channel} onValueChange={(val) => setChannel(val as ChannelType)}>
            <SelectTrigger>
              <SelectValue placeholder="Select channel" />
            </SelectTrigger>
            <SelectContent>
              {channelOptions.map((ch) => (
                <SelectItem key={ch} value={ch} className="capitalize">
                  {ch}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="accountId">Account ID (optional)</Label>
          <Input
            id="accountId"
            placeholder="e.g., bot1, personal"
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
          />
        </div>
      </div>
    </FormDialog>
  )
}
