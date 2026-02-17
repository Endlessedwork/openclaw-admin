"use client"

import { useState } from "react"
import { Send } from "lucide-react"
import { trpc } from "@/lib/trpc/client"
import { toast } from "sonner"
import { FormDialog } from "@/components/shared/form-dialog"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"

interface AgentSendMessageDialogProps {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly agentId: string
  readonly agentName: string
}

export function AgentSendMessageDialog({
  open,
  onOpenChange,
  agentId,
  agentName,
}: AgentSendMessageDialogProps) {
  const [message, setMessage] = useState("")
  const utils = trpc.useUtils()

  const sendMessage = trpc.agents.sendMessage.useMutation({
    onSuccess: () => {
      toast.success(`Message sent to ${agentName}`)
      utils.agents.list.invalidate()
      setMessage("")
      onOpenChange(false)
    },
    onError: (error) => {
      toast.error(`Failed to send message: ${error.message}`)
    },
  })

  const handleSubmit = () => {
    if (!message.trim()) return
    sendMessage.mutate({ agentId, message: message.trim() })
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) setMessage("")
        onOpenChange(isOpen)
      }}
      title={`Send Message to ${agentName}`}
      description="Send a message directly to this agent's active session."
      onSubmit={handleSubmit}
      submitLabel="Send"
      isPending={sendMessage.isPending}
    >
      <div className="space-y-2">
        <Label htmlFor="message">Message</Label>
        <Textarea
          id="message"
          placeholder="Type your message..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={4}
          className="resize-none"
        />
      </div>
    </FormDialog>
  )
}
