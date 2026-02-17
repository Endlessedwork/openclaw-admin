"use client"

import { useState } from "react"
import { trpc } from "@/lib/trpc/client"
import { toast } from "sonner"
import { FormDialog } from "@/components/shared/form-dialog"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import type { ChannelType } from "@/types/channel"

interface ChannelConfigDialogProps {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly channel: ChannelType
  readonly channelName: string
  readonly currentConfig?: Record<string, unknown>
}

export function ChannelConfigDialog({
  open,
  onOpenChange,
  channel,
  channelName,
  currentConfig,
}: ChannelConfigDialogProps) {
  const [configText, setConfigText] = useState(
    JSON.stringify(currentConfig ?? {}, null, 2)
  )
  const [parseError, setParseError] = useState<string | null>(null)
  const utils = trpc.useUtils()

  const configure = trpc.channels.configure.useMutation({
    onSuccess: () => {
      toast.success(`${channelName} configuration updated`)
      utils.channels.list.invalidate()
      onOpenChange(false)
    },
    onError: (error) => {
      toast.error(`Failed to configure: ${error.message}`)
    },
  })

  const handleSubmit = () => {
    try {
      const parsed = JSON.parse(configText)
      setParseError(null)
      configure.mutate({ channel, config: parsed })
    } catch {
      setParseError("Invalid JSON. Please check your configuration.")
    }
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) setParseError(null)
        onOpenChange(isOpen)
      }}
      title={`Configure ${channelName}`}
      description="Edit the channel configuration as JSON."
      onSubmit={handleSubmit}
      submitLabel="Save Config"
      isPending={configure.isPending}
    >
      <div className="space-y-2">
        <Label htmlFor="config">Configuration (JSON)</Label>
        <Textarea
          id="config"
          value={configText}
          onChange={(e) => {
            setConfigText(e.target.value)
            setParseError(null)
          }}
          rows={10}
          className="font-mono text-xs resize-none"
          placeholder='{ "key": "value" }'
        />
        {parseError && (
          <p className="text-xs text-error">{parseError}</p>
        )}
      </div>
    </FormDialog>
  )
}
